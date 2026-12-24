(() => {
  'use strict';

  const HOLD_DURATION_MS = 60000;

  const MODES = {
    '1080p': {
      id: '1080p',
      label: '1080p – Full HD',
      resText: '1920 × 1080',
      width: 1920,
      height: 1080,
      power: 3.0,
      steps: 140,
      iters: 9,
      volSamples: 14,
      shadowSteps: 28,
      aoSteps: 5,
      swSize: 480,
      swSteps: 92,
      swIters: 8,
      requiresWarning: false,
    },
    '1440p': {
      id: '1440p',
      label: '1440p – 2K QHD',
      resText: '2560 × 1440',
      width: 2560,
      height: 1440,
      power: 4.7,
      steps: 185,
      iters: 11,
      volSamples: 18,
      shadowSteps: 36,
      aoSteps: 5,
      swSize: 500,
      swSteps: 98,
      swIters: 9,
      requiresWarning: false,
    },
    '4k': {
      id: '4k',
      label: '4K – Ultra HD',
      resText: '3840 × 2160',
      width: 3840,
      height: 2160,
      power: 6.3,
      steps: 240,
      iters: 14,
      volSamples: 24,
      shadowSteps: 48,
      aoSteps: 6,
      swSize: 520,
      swSteps: 104,
      swIters: 10,
      requiresWarning: true,
    },
    '8k': {
      id: '8k',
      label: '8K – Ultra HD',
      resText: '7680 × 4320',
      width: 7680,
      height: 4320,
      power: 8.0,
      steps: 320,
      iters: 17,
      volSamples: 32,
      shadowSteps: 64,
      aoSteps: 6,
      swSize: 560,
      swSteps: 112,
      swIters: 12,
      requiresWarning: true,
    },
  };

  const I18N = {
    vi: {
      langLabel: 'Chọn ngôn ngữ',
      canvasLabel: 'Mô hình 3D Mandelbulb Volume Shader',
      panelLabel: 'Bảng điều khiển',
      modeLabel: 'Chọn chế độ độ phân giải',
      fallback: 'Trình duyệt không hỗ trợ WebGL 2. Hãy dùng Chrome, Edge, Firefox hoặc Safari phiên bản mới nhất.',
      cancel: 'Hủy',
      confirm: (s) => `Xác nhận (giữ ${s}s)`,
      hint: 'Nhấn và giữ nút Xác nhận liên tục 60 giây. Nếu thả tay ra, bộ đếm tự động quay về 60 giây.',
      reset: 'Đã thả tay sớm — bộ đếm đã đặt lại về 60 giây. Hãy nhấn giữ liên tục.',
      holding: (s) => `Đang giữ xác nhận… còn ${s} giây. Đừng thả tay.`,
      power: (p) => `Bậc Mandelbulb ${p}`,
      steps: (n) => `${n} bước raymarch`,
      warn: {
        '4k': ['Cảnh báo nguy hiểm: Chế độ 4K – Ultra HD', 'Chế độ này đẩy độ phân giải Volume Shader lên 3840 × 2160 với Bậc Mandelbulb 6.3 (240 bước raymarch). GPU, VRAM và nhiệt độ thiết bị có thể tăng đột biến, gây giật lag nặng hoặc sập trình duyệt/driver trên máy yếu hoặc thiết bị di động.'],
        '8k': ['Cảnh báo cực kỳ nguy hiểm: Chế độ 8K – Ultra HD', 'Chế độ nặng nhất (7680 × 4320, Bậc Mandelbulb 8.0, 320 bước raymarch). Mức tiêu thụ GPU và VRAM cực cao, có nguy cơ treo cứng hệ thống, quá nhiệt GPU hoặc mất ngữ cảnh WebGL ngay lập tức. Chỉ tiếp tục nếu bạn chấp nhận rủi ro.'],
      },
    },
    en: {
      langLabel: 'Choose a language',
      canvasLabel: '3D Mandelbulb volume shader',
      panelLabel: 'Control panel',
      modeLabel: 'Choose a resolution mode',
      fallback: 'This browser does not support WebGL 2. Use the latest version of Chrome, Edge, Firefox or Safari.',
      cancel: 'Cancel',
      confirm: (s) => `Confirm (hold ${s}s)`,
      hint: 'Press and hold Confirm for 60 seconds. If you let go, the countdown returns to 60 seconds.',
      reset: 'Released too early — the countdown is back to 60 seconds. Hold without letting go.',
      holding: (s) => `Holding… ${s} seconds left. Don’t let go.`,
      power: (p) => `Mandelbulb power ${p}`,
      steps: (n) => `${n} raymarch steps`,
      warn: {
        '4k': ['Danger: 4K – Ultra HD mode', 'This mode raises the volume shader to 3840 × 2160 at Mandelbulb power 6.3 (240 raymarch steps). GPU load, VRAM use and temperature can spike, causing severe lag or a browser or driver crash on weak or mobile devices.'],
        '8k': ['Extreme danger: 8K – Ultra HD mode', 'The heaviest mode (7680 × 4320, Mandelbulb power 8.0, 320 raymarch steps). GPU and VRAM use is extremely high, with a risk of a system freeze, GPU overheating or immediate loss of the WebGL context. Continue only if you accept the risk.'],
      },
    },
    zh: {
      langLabel: '选择语言',
      canvasLabel: 'Mandelbulb 三维体积着色器',
      panelLabel: '控制面板',
      modeLabel: '选择分辨率模式',
      fallback: '此浏览器不支持 WebGL 2。请使用最新版的 Chrome、Edge、Firefox 或 Safari。',
      cancel: '取消',
      confirm: (s) => `确认(按住 ${s} 秒)`,
      hint: '请持续按住“确认”按钮 60 秒。松手后倒计时将重置为 60 秒。',
      reset: '松手过早,倒计时已重置为 60 秒。请持续按住。',
      holding: (s) => `正在确认… 还剩 ${s} 秒,请勿松手。`,
      power: (p) => `Mandelbulb 阶数 ${p}`,
      steps: (n) => `${n} 步光线步进`,
      warn: {
        '4k': ['危险警告:4K – Ultra HD 模式', '此模式会将体积着色器提升到 3840 × 2160、Mandelbulb 阶数 6.3(240 步光线步进)。GPU 负载、显存占用和设备温度可能急剧上升,在性能较弱的设备或手机上会导致严重卡顿,甚至浏览器或驱动崩溃。'],
        '8k': ['极度危险:8K – Ultra HD 模式', '最高负载模式(7680 × 4320、Mandelbulb 阶数 8.0、320 步光线步进)。GPU 和显存占用极高,可能导致系统死机、GPU 过热或 WebGL 上下文立即丢失。请仅在接受风险的情况下继续。'],
      },
    },
  };

  const VERTEX_SHADER = `#version 300 es
precision highp float;
const vec2 QUAD[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));
void main() { gl_Position = vec4(QUAD[gl_VertexID], 0.0, 1.0); }`;

  const FRAGMENT_SHADER = `#version 300 es
precision highp float;
out vec4 fragColor;

uniform vec2 uResolution;
uniform mat3 uRotation;
uniform float uZoom;
uniform float uPower;
uniform float uTime;
uniform int uMaxSteps;
uniform int uIterations;
uniform int uVolumeSamples;
uniform int uShadowSteps;
uniform int uAoSteps;

const float BAILOUT = 3.6;
const float BOUND_RADIUS = 1.42;

vec3 fractalPalette(float t, float radial, float ridge, float fold) {
  float h = clamp(t, 0.0, 1.0);
  vec3 cEmeraldDeep = vec3(0.02, 0.24, 0.08);
  vec3 cLime        = vec3(0.18, 0.62, 0.04);
  vec3 cChartreuse  = vec3(0.50, 0.68, 0.02);
  vec3 cOrange      = vec3(0.76, 0.25, 0.01);
  vec3 cCrimson     = vec3(0.68, 0.03, 0.24);
  vec3 cMagenta     = vec3(0.56, 0.03, 0.50);
  vec3 cViolet      = vec3(0.22, 0.04, 0.62);
  vec3 cCobalt      = vec3(0.03, 0.16, 0.64);
  vec3 cTeal        = vec3(0.02, 0.42, 0.36);
  vec3 cTipGreen    = vec3(0.05, 0.56, 0.18);

  vec3 col;
  if (h < 0.14) col = mix(cEmeraldDeep, cLime, h / 0.14);
  else if (h < 0.28) col = mix(cLime, cChartreuse, (h - 0.14) / 0.14);
  else if (h < 0.46) col = mix(cChartreuse, cOrange, (h - 0.28) / 0.18);
  else if (h < 0.60) col = mix(cOrange, cCrimson, (h - 0.46) / 0.14);
  else if (h < 0.72) col = mix(cCrimson, cMagenta, (h - 0.60) / 0.12);
  else if (h < 0.83) col = mix(cMagenta, cViolet, (h - 0.72) / 0.11);
  else if (h < 0.91) col = mix(cViolet, cCobalt, (h - 0.83) / 0.08);
  else if (h < 0.96) col = mix(cCobalt, cTeal, (h - 0.91) / 0.05);
  else col = mix(cTeal, cTipGreen, (h - 0.96) / 0.04);

  float outerCrown = smoothstep(0.88, 1.18, radial);
  vec3 crownTint = mix(cCobalt, mix(cTeal, cTipGreen, smoothstep(0.96, 1.18, radial)), clamp(ridge * 0.85 + 0.15, 0.0, 1.0));
  col = mix(col, crownTint, outerCrown * 0.72);

  float finMask = smoothstep(0.45, 0.88, fold) * (1.0 - outerCrown * 0.55);
  col = mix(col, mix(cMagenta, cViolet, 0.52), finMask * 0.55);
  return col;
}

vec4 mapFractal(vec3 p) {
  vec3 z = p;
  float dr = 1.0;
  float r = 0.0;
  float trapRadial = 100.0;
  float trapPlane = 100.0;
  float trapRidge = 0.0;
  float trapIter = 0.0;

  float uNorm = clamp((uPower - 3.0) / 5.0, 0.0, 1.0);
  float blendP = mix(6.5, 8.0, uNorm);
  float phaseOffset = mix(0.24, 0.0, uNorm);

  for (int i = 0; i < 20; i++) {
    if (i >= uIterations) break;
    r = length(z);
    if (r > BAILOUT) break;

    float safeR = max(r, 0.0001);
    float theta = acos(clamp(z.z / safeR, -1.0, 1.0));
    float phi = atan(z.y, z.x);

    float powR = pow(safeR, blendP - 1.0);
    dr = powR * blendP * dr + 1.0;

    float zr = powR * safeR;
    theta = theta * blendP + phaseOffset * sin(phi * 2.0);
    phi = phi * blendP;

    float sinT = sin(theta);
    z = zr * vec3(sinT * cos(phi), sin(phi) * sinT, cos(theta));

    float crest = mix(0.032, 0.012, uNorm);
    z.x += crest * sin(z.y * 2.1) / (float(i) + 1.8);
    z += p;

    trapRadial = min(trapRadial, r);
    trapPlane = min(trapPlane, abs(z.y * 0.55 + z.x * 0.35));
    trapRidge = max(trapRidge, abs(sin(theta * 1.4 + phi)));
    trapIter = float(i + 1);
  }

  float dist = 0.5 * log(max(r, 0.0001)) * r / max(dr, 0.0001);
  float iterNorm = trapIter / max(float(uIterations), 1.0);
  return vec4(dist, trapRadial, trapPlane, mix(iterNorm, trapRidge, 0.45));
}

float mapDE(vec3 p) { return mapFractal(p).x; }

vec3 calcNormal(vec3 p, float eps) {
  vec2 e = vec2(eps, -eps);
  return normalize(
    e.xyy * mapDE(p + e.xyy) +
    e.yyx * mapDE(p + e.yyx) +
    e.yxy * mapDE(p + e.yxy) +
    e.xxx * mapDE(p + e.xxx)
  );
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 6; i++) {
    if (i >= uAoSteps) break;
    float h = 0.014 + 0.058 * float(i);
    float d = mapDE(pos + h * nor);
    occ += (h - d) * sca;
    sca *= 0.70;
  }
  return clamp(1.0 - 2.6 * occ, 0.02, 1.0);
}

float calcSoftShadow(vec3 ro, vec3 rd, float mint, float maxt) {
  float res = 1.0;
  float t = mint;
  for (int i = 0; i < 64; i++) {
    if (i >= uShadowSteps) break;
    float h = mapDE(ro + rd * t);
    if (h < 0.001) return 0.12;
    res = min(res, 9.0 * h / t);
    t += clamp(h * 0.85, 0.01, 0.12);
    if (t > maxt) break;
  }
  return clamp(res, 0.12, 1.0);
}

vec2 intersectSphere(vec3 ro, vec3 rd, float radius) {
  float b = dot(ro, rd);
  float c = dot(ro, ro) - radius * radius;
  float h = b * b - c;
  if (h < 0.0) return vec2(1.0, -1.0);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / min(uResolution.x, uResolution.y);
  uv.y -= 0.095;
  vec3 ro = vec3(0.0, 0.0, uZoom);
  vec3 rd = normalize(vec3(uv, -1.62));
  mat3 invRot = transpose(uRotation);
  ro = invRot * ro;
  rd = normalize(invRot * rd);

  vec2 hit = intersectSphere(ro, rd, BOUND_RADIUS);
  if (hit.x > hit.y) {
    fragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  float t = max(hit.x, 0.0);
  float tEnd = hit.y;
  vec4 lastMap = vec4(1.0);
  bool found = false;
  vec3 volAccum = vec3(0.0);
  float epsBase = 0.00085 * (uZoom / 4.35);

  for (int i = 0; i < 360; i++) {
    if (i >= uMaxSteps) break;
    vec3 p = ro + rd * t;
    vec4 m = mapFractal(p);
    float d = m.x;

    if (i < uVolumeSamples * 3 && d < 0.045) {
      float density = exp(-d * 48.0) * 0.005;
      float vt = clamp((length(p) - 0.56) / 0.72, 0.0, 1.0);
      volAccum += fractalPalette(vt, length(p), m.w, 0.35) * density;
    }

    float hitEps = epsBase * max(0.85, t * 0.42);
    if (d < hitEps) {
      lastMap = m;
      found = true;
      break;
    }

    t += max(d * 0.52, hitEps * 0.65);
    if (t > tEnd) break;
  }

  if (!found) {
    fragColor = vec4(clamp(volAccum * 0.20, 0.0, 0.05), 1.0);
    return;
  }

  vec3 pos = ro + rd * t;
  float normEps = epsBase * max(1.4, t * 0.62);
  vec3 nor = calcNormal(pos, normEps);
  float ao = calcAO(pos, nor);

  float radial = length(pos);
  float rNorm = clamp((radial - 0.64) / 0.56, 0.0, 1.0);
  float trapNorm = clamp((lastMap.y - 0.42) / 0.58, 0.0, 1.0);
  float planeWave = 0.5 + 0.5 * sin(pos.x * 2.8 - pos.y * 2.0 + lastMap.z * 2.2);
  float colorIndex = clamp(0.44 * rNorm + 0.34 * trapNorm + 0.14 * planeWave - 0.12 * (1.0 - ao), 0.0, 1.0);
  float foldAmount = 1.0 - clamp(abs(dot(nor, normalize(pos + 0.0001))), 0.0, 1.0);
  vec3 albedo = fractalPalette(colorIndex, radial, lastMap.w, foldAmount);

  vec3 canyonGreen = mix(vec3(0.05, 0.48, 0.14), vec3(0.32, 0.72, 0.06), smoothstep(0.60, 0.90, radial));
  float canyonMask = smoothstep(0.95, 0.72, radial) * smoothstep(0.28, 0.78, colorIndex < 0.7 ? 1.0 - foldAmount : 0.2);
  albedo = mix(albedo, canyonGreen, canyonMask * 0.62);

  float orangeShelf = smoothstep(0.76, 0.88, radial) * smoothstep(1.02, 0.88, radial) * smoothstep(0.30, 0.65, abs(nor.y));
  albedo = mix(albedo, vec3(0.78, 0.28, 0.02), orangeShelf * 0.48);

  vec3 keyDir = normalize(invRot * normalize(vec3(0.38, 0.72, 0.58)));
  vec3 fillDir = normalize(invRot * normalize(vec3(-0.76, -0.22, 0.42)));
  vec3 rimDir = normalize(invRot * normalize(vec3(-0.18, 0.52, -0.82)));

  float shadow = calcSoftShadow(pos + nor * normEps * 2.2, keyDir, 0.014, 0.68);
  float diffKey = max(dot(nor, keyDir), 0.0);
  float diffFill = max(dot(nor, fillDir), 0.0);
  float fresnel = pow(clamp(1.0 - max(dot(nor, -rd), 0.0), 0.0, 1.0), 3.0);
  float rimLight = max(dot(nor, rimDir), 0.0) * 0.35 + fresnel * 0.65;
  vec3 halfVec = normalize(keyDir - rd);
  float spec = pow(max(dot(nor, halfVec), 0.0), 26.0) * 0.14;
  float coreBounce = smoothstep(0.95, 0.48, radial) * (0.35 + 0.65 * ao);

  vec3 col = vec3(0.0);
  col += albedo * (0.24 + 1.08 * diffKey * shadow) * vec3(1.03, 0.99, 0.95);
  col += albedo * 0.34 * diffFill;
  col += albedo * 0.16 * ao;
  col += albedo * coreBounce * 0.38;
  col += albedo * rimLight * 0.30;
  col += mix(albedo, vec3(1.0), 0.25) * spec * shadow;
  col += volAccum * 0.22 * ao;
  col *= mix(0.18, 1.18, ao);

  col = max(col, vec3(0.0));
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(luma), col, 1.28);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 1.38));
  fragColor = vec4(col, 1.0);
}`;

  function normQ(q) {
    const l = Math.hypot(q.x, q.y, q.z, q.w) || 1;
    return { x: q.x / l, y: q.y / l, z: q.z / l, w: q.w / l };
  }
  function axisQ(ax, ay, az, rad) {
    const l = Math.hypot(ax, ay, az) || 1;
    const h = rad * 0.5;
    const s = Math.sin(h) / l;
    return normQ({ x: ax * s, y: ay * s, z: az * s, w: Math.cos(h) });
  }
  function mulQ(a, b) {
    return normQ({
      x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
      y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
      z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
      w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    });
  }
  function qToMat3(q, m) {
    const x = q.x, y = q.y, z = q.z, w = q.w;
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2;
    const yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;
    m[0] = 1 - (yy + zz); m[1] = xy + wz;       m[2] = xz - wy;
    m[3] = xy - wz;       m[4] = 1 - (xx + zz); m[5] = yz + wx;
    m[6] = xz + wy;       m[7] = yz - wx;       m[8] = 1 - (xx + yy);
    return m;
  }

  const canvas = document.getElementById('shader-canvas');
  const fallbackBox = document.getElementById('fallback-box');
  const modeButtons = Array.from(document.querySelectorAll('.mode-btn'));

  const statFps = document.getElementById('stat-fps');
  const statMs = document.getElementById('stat-ms');
  const STAT_INTERVAL_MS = 500;
  let statStart = 0;
  let statFrames = 0;

  function resetStats() {
    statStart = 0;
    statFrames = 0;
    statFps.textContent = '--';
    statMs.textContent = '--';
  }

  // FPS và thời gian mỗi khung hình (ms), lấy trung bình mỗi 0,5 giây
  function updateStats(now) {
    if (!statStart) {
      statStart = now;
      return;
    }
    statFrames++;
    const elapsed = now - statStart;
    if (elapsed < STAT_INTERVAL_MS) return;
    const ms = elapsed / statFrames;
    const fps = 1000 / ms;
    const lost = gl.isContextLost();
    statFps.textContent = lost ? '--' : fps.toFixed(fps < 10 ? 1 : 0);
    statMs.textContent = lost ? '--' : ms.toFixed(1);
    statStart = now;
    statFrames = 0;
  }

  const backdrop = document.getElementById('danger-backdrop');
  const dangerTitle = document.getElementById('danger-title');
  const dangerDesc = document.getElementById('danger-desc');
  const dangerSpecRes = document.getElementById('danger-spec-res');
  const dangerSpecPower = document.getElementById('danger-spec-power');
  const dangerSpecSteps = document.getElementById('danger-spec-steps');
  const holdStatus = document.getElementById('hold-status');
  const holdFill = document.getElementById('hold-fill');
  const btnCancel = document.getElementById('btn-cancel');
  const btnConfirm = document.getElementById('btn-confirm-hold');
  const btnConfirmFill = document.getElementById('btn-confirm-fill');
  const btnConfirmLabel = document.getElementById('btn-confirm-label');

  const langButtons = Array.from(document.querySelectorAll('.lang-btn'));
  let lang = 'vi';
  let pendingModeId = null;
  const t = () => I18N[lang];

  function setLang(next) {
    lang = I18N[next] ? next : 'vi';
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t()[el.dataset.i18n]; });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t()[el.dataset.i18nAria]));
    langButtons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang)));
    try { localStorage.setItem('lang', lang); } catch {}
    if (pendingModeId) openDangerModal(pendingModeId);
  }

  langButtons.forEach((btn) => btn.addEventListener('click', () => setLang(btn.dataset.lang)));
  let savedLang = 'vi';
  try { savedLang = localStorage.getItem('lang') || 'vi'; } catch {}
  setLang(savedLang);

  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) {
    fallbackBox.hidden = false;
    return;
  }

  function isSoftwareGL() {
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
      const base = String(gl.getParameter(gl.RENDERER) || '');
      return /swiftshader|llvmpipe|software|mesa offscreen/i.test(name + ' ' + base);
    } catch {
      return false;
    }
  }

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile error');
    }
    return sh;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    fallbackBox.hidden = false;
    return;
  }
  gl.useProgram(prog);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const uRes = gl.getUniformLocation(prog, 'uResolution');
  const uRot = gl.getUniformLocation(prog, 'uRotation');
  const uZoom = gl.getUniformLocation(prog, 'uZoom');
  const uPower = gl.getUniformLocation(prog, 'uPower');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uMaxSteps = gl.getUniformLocation(prog, 'uMaxSteps');
  const uIterations = gl.getUniformLocation(prog, 'uIterations');
  const uVolumeSamples = gl.getUniformLocation(prog, 'uVolumeSamples');
  const uShadowSteps = gl.getUniformLocation(prog, 'uShadowSteps');
  const uAoSteps = gl.getUniformLocation(prog, 'uAoSteps');

  const swGl = isSoftwareGL();
  const maxRb = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 8192;

  let currentMode = MODES['1080p'];
  let currentPower = currentMode.power;
  let zoom = 4.35;
  let rotation = mulQ(axisQ(0, 0, 1, 0.14), mulQ(axisQ(1, 0, 0, 0.24), axisQ(0, 1, 0, -0.34)));
  const mat3 = new Float32Array(9);

  const pointers = new Map();
  let lastPinchDist = null;
  let velX = 0;
  let velY = 0;

  function resizeCanvas() {
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const aspect = vw / vh;
    let w, h;
    if (swGl) {
      if (aspect >= 1) { w = currentMode.swSize; h = Math.max(1, Math.round(w / aspect)); }
      else { h = currentMode.swSize; w = Math.max(1, Math.round(h * aspect)); }
    } else {
      if (aspect >= 1) { w = currentMode.width; h = Math.max(1, Math.round(w / aspect)); }
      else { h = currentMode.width; w = Math.max(1, Math.round(h * aspect)); }
      const mx = Math.max(w, h);
      if (mx > maxRb) {
        const s = maxRb / mx;
        w = Math.max(1, Math.floor(w * s));
        h = Math.max(1, Math.floor(h * s));
      }
    }
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
  }

  function applyMode(modeId) {
    currentMode = MODES[modeId] || MODES['1080p'];
    document.body.dataset.mode = currentMode.id;
    document.body.dataset.power = currentMode.power.toFixed(1);
    modeButtons.forEach((btn) => {
      const active = btn.dataset.modeId === currentMode.id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    resizeCanvas();
    resetStats();
  }

  let holdActive = false;
  let holdStartAt = 0;
  let holdRaf = 0;

  function setHoldUI(progress, remainingMs, message, isReset) {
    const clamped = Math.max(0, Math.min(1, progress));
    holdFill.style.transform = `scaleX(${clamped})`;
    btnConfirmFill.style.transform = `scaleX(${clamped})`;
    btnConfirmLabel.textContent = t().confirm((Math.max(0, remainingMs) / 1000).toFixed(1));
    holdStatus.textContent = message;
    holdStatus.classList.toggle('is-reset', Boolean(isReset));
  }

  function resetHold(releasedEarly) {
    holdActive = false;
    cancelAnimationFrame(holdRaf);
    const msg = releasedEarly ? t().reset : t().hint;
    setHoldUI(0, HOLD_DURATION_MS, msg, releasedEarly);
  }

  function openDangerModal(modeId) {
    pendingModeId = modeId;
    const mode = MODES[modeId];
    [dangerTitle.textContent, dangerDesc.textContent] = t().warn[modeId];
    dangerSpecRes.textContent = mode.resText;
    dangerSpecPower.textContent = t().power(mode.power.toFixed(1));
    dangerSpecSteps.textContent = t().steps(mode.steps);
    resetHold(false);
    backdrop.hidden = false;
  }

  function closeDangerModal() {
    holdActive = false;
    cancelAnimationFrame(holdRaf);
    pendingModeId = null;
    backdrop.hidden = true;
  }

  function stepHold() {
    if (!holdActive) return;
    const elapsed = performance.now() - holdStartAt;
    const remaining = Math.max(0, HOLD_DURATION_MS - elapsed);
    const progress = Math.min(1, elapsed / HOLD_DURATION_MS);
    setHoldUI(
      progress,
      remaining,
      t().holding((remaining / 1000).toFixed(1)),
      false
    );
    if (elapsed >= HOLD_DURATION_MS) {
      const target = pendingModeId;
      holdActive = false;
      closeDangerModal();
      if (target) applyMode(target);
      return;
    }
    holdRaf = requestAnimationFrame(stepHold);
  }

  function beginHold(ev) {
    if (ev) ev.preventDefault();
    if (holdActive || !pendingModeId) return;
    holdActive = true;
    holdStartAt = performance.now();
    holdRaf = requestAnimationFrame(stepHold);
  }

  function cancelHoldEarly() {
    if (!holdActive) return;
    resetHold(true);
  }

  btnConfirm.addEventListener('pointerdown', beginHold);
  btnConfirm.addEventListener('pointerup', cancelHoldEarly);
  btnConfirm.addEventListener('pointerleave', cancelHoldEarly);
  btnConfirm.addEventListener('pointercancel', cancelHoldEarly);
  btnConfirm.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) beginHold(e);
  });
  btnConfirm.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') cancelHoldEarly();
  });
  window.addEventListener('mouseup', cancelHoldEarly);
  window.addEventListener('touchend', cancelHoldEarly);
  window.addEventListener('blur', cancelHoldEarly);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelHoldEarly();
  });
  btnCancel.addEventListener('click', closeDangerModal);

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.modeId;
      if (id === currentMode.id) return;
      if (MODES[id].requiresWarning) openDangerModal(id);
      else applyMode(id);
    });
  });

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.classList.add('is-dragging');
    velX = 0;
    velY = 0;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      rotation = mulQ(axisQ(0, 1, 0, dx * 0.0065), mulQ(axisQ(1, 0, 0, dy * 0.0065), rotation));
      velX = dx * 0.0065;
      velY = dy * 0.0065;
    } else if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist !== null) {
        zoom = Math.max(2.15, Math.min(7.0, zoom - (dist - lastPinchDist) * 0.008));
      }
      lastPinchDist = dist;
    }
  });
  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinchDist = null;
    if (pointers.size === 0) canvas.classList.remove('is-dragging');
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom = Math.max(2.15, Math.min(7.0, zoom + e.deltaY * 0.0022));
  }, { passive: false });

  window.addEventListener('resize', resizeCanvas);
  document.addEventListener('visibilitychange', resetStats);
  applyMode('1080p');

  let lastFrame = performance.now();
  function renderLoop(now) {
    updateStats(now);
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;

    if (pointers.size === 0) {
      if (Math.abs(velX) > 0.0001 || Math.abs(velY) > 0.0001) {
        rotation = mulQ(axisQ(0, 1, 0, velX), mulQ(axisQ(1, 0, 0, velY), rotation));
        velX *= 0.9;
        velY *= 0.9;
      } else {
        rotation = mulQ(axisQ(0, 1, 0, -0.28 * dt), rotation);
      }
    }

    currentPower += (currentMode.power - currentPower) * Math.min(1, dt * 6.0);

    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniformMatrix3fv(uRot, false, qToMat3(rotation, mat3));
    gl.uniform1f(uZoom, zoom);
    gl.uniform1f(uPower, currentPower);
    gl.uniform1f(uTime, now * 0.001);
    gl.uniform1i(uMaxSteps, swGl ? currentMode.swSteps : currentMode.steps);
    gl.uniform1i(uIterations, swGl ? currentMode.swIters : currentMode.iters);
    gl.uniform1i(uVolumeSamples, swGl ? 10 : currentMode.volSamples);
    gl.uniform1i(uShadowSteps, swGl ? 18 : currentMode.shadowSteps);
    gl.uniform1i(uAoSteps, swGl ? 4 : currentMode.aoSteps);

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (swGl) {
      setTimeout(() => requestAnimationFrame(renderLoop), 120);
    } else {
      requestAnimationFrame(renderLoop);
    }
  }

  requestAnimationFrame(renderLoop);
})();
