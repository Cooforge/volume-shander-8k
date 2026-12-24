/**
 * Core pure logic for GPU Volume Shader BM.
 * Decoupled from React/DOM so it can be unit-tested with node:test.
 */

export type ModeId = '1080p' | '1440p' | '4k' | '8k';

export interface BenchmarkMode {
  id: ModeId;
  label: string;
  shortLabel: string;
  resolutionText: string;
  targetWidth: number;
  targetHeight: number;
  power: number;
  maxSteps: number;
  fractalIterations: number;
  volumeSamples: number;
  shadowSteps: number;
  aoSteps: number;
  softwareWidth: number;
  softwareHeight: number;
  softwareSteps: number;
  softwareIterations: number;
  requiresWarning: boolean;
  riskLevel: 'safe' | 'moderate' | 'danger' | 'extreme';
  warningTitle?: string;
  warningBody?: string;
}

export const HOLD_CONFIRM_DURATION_MS = 60_000;

export const BENCHMARK_MODES: readonly BenchmarkMode[] = [
  {
    id: '1080p',
    label: '1080p – Full HD',
    shortLabel: '1080p',
    resolutionText: '1920 × 1080',
    targetWidth: 1920,
    targetHeight: 1080,
    power: 3.0,
    maxSteps: 140,
    fractalIterations: 9,
    volumeSamples: 14,
    shadowSteps: 28,
    aoSteps: 5,
    softwareWidth: 480,
    softwareHeight: 480,
    softwareSteps: 92,
    softwareIterations: 8,
    requiresWarning: false,
    riskLevel: 'safe',
  },
  {
    id: '1440p',
    label: '1440p – 2K QHD',
    shortLabel: '1440p',
    resolutionText: '2560 × 1440',
    targetWidth: 2560,
    targetHeight: 1440,
    power: 4.7,
    maxSteps: 185,
    fractalIterations: 11,
    volumeSamples: 18,
    shadowSteps: 36,
    aoSteps: 5,
    softwareWidth: 480,
    softwareHeight: 480,
    softwareSteps: 86,
    softwareIterations: 9,
    requiresWarning: false,
    riskLevel: 'moderate',
  },
  {
    id: '4k',
    label: '4K – Ultra HD',
    shortLabel: '4K',
    resolutionText: '3840 × 2160',
    targetWidth: 3840,
    targetHeight: 2160,
    power: 6.3,
    maxSteps: 240,
    fractalIterations: 14,
    volumeSamples: 24,
    shadowSteps: 48,
    aoSteps: 6,
    softwareWidth: 520,
    softwareHeight: 520,
    softwareSteps: 96,
    softwareIterations: 10,
    requiresWarning: true,
    riskLevel: 'danger',
    warningTitle: 'Cảnh báo nguy hiểm: Chế độ 4K – Ultra HD',
    warningBody:
      'Chế độ này đẩy độ phân giải Volume Shader lên 3840 × 2160 với Bậc Mandelbulb 6.3 (240 bước raymarch). GPU, VRAM và nhiệt độ thiết bị có thể tăng đột biến, gây giật lag nặng hoặc sập trình duyệt/driver trên máy yếu hoặc thiết bị di động.',
  },
  {
    id: '8k',
    label: '8K – Ultra HD',
    shortLabel: '8K',
    resolutionText: '7680 × 4320',
    targetWidth: 7680,
    targetHeight: 4320,
    power: 8.0,
    maxSteps: 320,
    fractalIterations: 17,
    volumeSamples: 32,
    shadowSteps: 64,
    aoSteps: 6,
    softwareWidth: 560,
    softwareHeight: 560,
    softwareSteps: 104,
    softwareIterations: 12,
    requiresWarning: true,
    riskLevel: 'extreme',
    warningTitle: 'Cảnh báo cực kỳ nguy hiểm: Chế độ 8K – Ultra HD',
    warningBody:
      'Chế độ nặng nhất (7680 × 4320, Bậc Mandelbulb 8.0, 320 bước raymarch). Mức tiêu thụ GPU và VRAM cực cao, có nguy cơ treo cứng hệ thống, quá nhiệt GPU hoặc mất ngữ cảnh WebGL ngay lập tức. Chỉ tiếp tục nếu bạn chấp nhận rủi ro.',
  },
] as const;

export const DEFAULT_MODE_ID: ModeId = '1080p';

export function getModeById(id: ModeId): BenchmarkMode {
  const found = BENCHMARK_MODES.find((m) => m.id === id);
  return found ?? BENCHMARK_MODES[0];
}

export interface HoldTimerState {
  durationMs: number;
  elapsedMs: number;
  remainingMs: number;
  progress: number;
  holding: boolean;
  confirmed: boolean;
  releasedEarly: boolean;
}

export function createHoldTimer(durationMs = HOLD_CONFIRM_DURATION_MS): HoldTimerState {
  return {
    durationMs,
    elapsedMs: 0,
    remainingMs: durationMs,
    progress: 0,
    holding: false,
    confirmed: false,
    releasedEarly: false,
  };
}

export function startHold(state: HoldTimerState): HoldTimerState {
  if (state.confirmed) return state;
  return {
    ...state,
    holding: true,
    releasedEarly: false,
  };
}

export function tickHold(state: HoldTimerState, deltaMs: number): HoldTimerState {
  if (!state.holding || state.confirmed) return state;
  const safeDelta = Math.max(0, deltaMs);
  const nextElapsed = Math.min(state.durationMs, state.elapsedMs + safeDelta);
  const remainingMs = Math.max(0, state.durationMs - nextElapsed);
  const progress = state.durationMs > 0 ? nextElapsed / state.durationMs : 1;
  const confirmed = nextElapsed >= state.durationMs;
  return {
    ...state,
    elapsedMs: nextElapsed,
    remainingMs,
    progress,
    holding: confirmed ? false : state.holding,
    confirmed,
  };
}

export function releaseHold(state: HoldTimerState): HoldTimerState {
  if (state.confirmed) return state;
  const hadProgress = state.holding || state.elapsedMs > 0;
  return {
    ...state,
    elapsedMs: 0,
    remainingMs: state.durationMs,
    progress: 0,
    holding: false,
    releasedEarly: hadProgress,
  };
}

export function formatCountdownSeconds(remainingMs: number): string {
  const clamped = Math.max(0, remainingMs);
  const seconds = clamped / 1000;
  return `${seconds.toFixed(1)}s`;
}

export function formatCountdownInteger(remainingMs: number): string {
  return `${Math.ceil(Math.max(0, remainingMs) / 1000)}`;
}

export interface RenderDimensions {
  width: number;
  height: number;
  cappedByHardware: boolean;
  isSoftwareMode: boolean;
}

/**
 * Computes WebGL internal framebuffer dimensions preserving aspect ratio
 * while honoring software-GL budgets and hardware MAX_RENDERBUFFER_SIZE.
 */
export function computeRenderDimensions(
  mode: BenchmarkMode,
  viewportWidth: number,
  viewportHeight: number,
  isSoftwareGl: boolean,
  maxRenderbufferSize = 8192
): RenderDimensions {
  const safeVw = Math.max(1, viewportWidth);
  const safeVh = Math.max(1, viewportHeight);
  const aspect = safeVw / safeVh;

  if (isSoftwareGl) {
    const baseMax = Math.max(mode.softwareWidth, mode.softwareHeight);
    let w: number;
    let h: number;
    if (aspect >= 1) {
      w = baseMax;
      h = Math.max(1, Math.round(baseMax / aspect));
    } else {
      h = baseMax;
      w = Math.max(1, Math.round(baseMax * aspect));
    }
    return { width: w, height: h, cappedByHardware: false, isSoftwareMode: true };
  }

  let targetW: number;
  let targetH: number;
  if (aspect >= 1) {
    targetW = mode.targetWidth;
    targetH = Math.max(1, Math.round(mode.targetWidth / aspect));
  } else {
    targetH = mode.targetWidth;
    targetW = Math.max(1, Math.round(mode.targetWidth * aspect));
  }

  const maxDim = Math.max(targetW, targetH);
  const safeLimit = Math.max(1024, maxRenderbufferSize);
  let capped = false;
  if (maxDim > safeLimit) {
    const scale = safeLimit / maxDim;
    targetW = Math.max(1, Math.floor(targetW * scale));
    targetH = Math.max(1, Math.floor(targetH * scale));
    capped = true;
  }

  return {
    width: targetW,
    height: targetH,
    cappedByHardware: capped,
    isSoftwareMode: false,
  };
}

// Quaternion math for gimbal-lock-free 360-degree rotation
export interface Quat {
  x: number;
  y: number;
  z: number;
  w: number;
}

export function createIdentityQuat(): Quat {
  return { x: 0, y: 0, z: 0, w: 1 };
}

export function normalizeQuat(q: Quat): Quat {
  const len = Math.hypot(q.x, q.y, q.z, q.w) || 1;
  return {
    x: q.x / len,
    y: q.y / len,
    z: q.z / len,
    w: q.w / len,
  };
}

export function quatFromAxisAngle(ax: number, ay: number, az: number, angleRad: number): Quat {
  const len = Math.hypot(ax, ay, az) || 1;
  const half = angleRad * 0.5;
  const s = Math.sin(half) / len;
  return normalizeQuat({
    x: ax * s,
    y: ay * s,
    z: az * s,
    w: Math.cos(half),
  });
}

export function quatMultiply(a: Quat, b: Quat): Quat {
  return normalizeQuat({
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  });
}

/**
 * Initial orientation carefully tuned to display the frontal multi-lobed
 * Mandelbulb vista with the slicing ridge fin slightly right of center,
 * matching the attached reference composition.
 */
export function createInitialFractalQuat(): Quat {
  const yaw = quatFromAxisAngle(0, 1, 0, -0.34);
  const pitch = quatFromAxisAngle(1, 0, 0, 0.24);
  const roll = quatFromAxisAngle(0, 0, 1, 0.14);
  return quatMultiply(roll, quatMultiply(pitch, yaw));
}

/**
 * Rotates the fractal smoothly toward the left around the screen-vertical Y axis.
 */
export function applyAutoRotateLeft(current: Quat, deltaSeconds: number, speedRadPerSec = 0.28): Quat {
  const safeDt = Math.max(0, Math.min(deltaSeconds, 0.25));
  const step = quatFromAxisAngle(0, 1, 0, -speedRadPerSec * safeDt);
  return quatMultiply(step, current);
}

/**
 * Applies pointer drag deltas in screen space so dragging feels direct at any 360° angle.
 */
export function applyDragDelta(current: Quat, dxPx: number, dyPx: number, sensitivity = 0.0065): Quat {
  const qYaw = quatFromAxisAngle(0, 1, 0, dxPx * sensitivity);
  const qPitch = quatFromAxisAngle(1, 0, 0, dyPx * sensitivity);
  return quatMultiply(qYaw, quatMultiply(qPitch, current));
}

/**
 * Converts quaternion to a column-major 3×3 matrix (Float32Array length 9) for GLSL uniforms.
 */
export function quatToMat3(q: Quat, out?: Float32Array): Float32Array {
  const m = out ?? new Float32Array(9);
  const x = q.x, y = q.y, z = q.z, w = q.w;
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;

  // Column 0
  m[0] = 1 - (yy + zz);
  m[1] = xy + wz;
  m[2] = xz - wy;
  // Column 1
  m[3] = xy - wz;
  m[4] = 1 - (xx + zz);
  m[5] = yz + wx;
  // Column 2
  m[6] = xz + wy;
  m[7] = yz - wx;
  m[8] = 1 - (xx + yy);
  return m;
}

export function clampZoom(zoom: number): number {
  return Math.max(2.15, Math.min(7.0, zoom));
}
