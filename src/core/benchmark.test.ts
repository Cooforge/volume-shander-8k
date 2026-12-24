import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BENCHMARK_MODES,
  HOLD_CONFIRM_DURATION_MS,
  DEFAULT_MODE_ID,
  getModeById,
  createHoldTimer,
  startHold,
  tickHold,
  releaseHold,
  formatCountdownSeconds,
  computeRenderDimensions,
  createIdentityQuat,
  createInitialFractalQuat,
  applyAutoRotateLeft,
  applyDragDelta,
  quatToMat3,
  clampZoom,
} from './benchmark';

test('benchmark modes cover 1080p to 8K with Mandelbulb power 3.0 to 8.0', () => {
  assert.equal(BENCHMARK_MODES.length, 4);
  assert.equal(DEFAULT_MODE_ID, '1080p');
  assert.equal(getModeById('1080p').label, '1080p – Full HD');
  assert.equal(getModeById('1080p').power, 3.0);
  assert.equal(getModeById('1080p').requiresWarning, false);

  assert.equal(getModeById('1440p').label, '1440p – 2K QHD');
  assert.equal(getModeById('1440p').requiresWarning, false);

  assert.equal(getModeById('4k').label, '4K – Ultra HD');
  assert.equal(getModeById('4k').requiresWarning, true);

  assert.equal(getModeById('8k').label, '8K – Ultra HD');
  assert.equal(getModeById('8k').power, 8.0);
  assert.equal(getModeById('8k').requiresWarning, true);

  // Powers strictly increase from 3.0 to 8.0
  for (let i = 1; i < BENCHMARK_MODES.length; i++) {
    assert.ok(BENCHMARK_MODES[i].power > BENCHMARK_MODES[i - 1].power);
  }
});

test('hold timer counts down from 60s and resets immediately on early release', () => {
  let state = createHoldTimer();
  assert.equal(state.durationMs, HOLD_CONFIRM_DURATION_MS);
  assert.equal(state.remainingMs, 60_000);
  assert.equal(state.progress, 0);
  assert.equal(state.confirmed, false);
  assert.equal(formatCountdownSeconds(state.remainingMs), '60.0s');

  // Tick while not holding does nothing
  state = tickHold(state, 5000);
  assert.equal(state.remainingMs, 60_000);

  // Start holding and advance 15.5 seconds
  state = startHold(state);
  state = tickHold(state, 15_500);
  assert.equal(state.holding, true);
  assert.equal(state.remainingMs, 44_500);
  assert.equal(formatCountdownSeconds(state.remainingMs), '44.5s');
  assert.equal(state.confirmed, false);

  // Release at 59.9s (early) -> resets immediately back to 60.0s
  state = tickHold(state, 44_400);
  assert.equal(state.remainingMs, 100);
  state = releaseHold(state);
  assert.equal(state.remainingMs, 60_000);
  assert.equal(state.elapsedMs, 0);
  assert.equal(state.progress, 0);
  assert.equal(state.holding, false);
  assert.equal(state.confirmed, false);
  assert.equal(state.releasedEarly, true);
});

test('hold timer confirms cleanly when held continuously for full 60 seconds', () => {
  let state = startHold(createHoldTimer());
  state = tickHold(state, 30_000);
  assert.equal(state.progress, 0.5);
  assert.equal(state.confirmed, false);

  state = tickHold(state, 30_500);
  assert.equal(state.elapsedMs, 60_000);
  assert.equal(state.remainingMs, 0);
  assert.equal(state.progress, 1);
  assert.equal(state.confirmed, true);
  assert.equal(state.holding, false);

  // Releasing after confirmation keeps confirmed state intact
  state = releaseHold(state);
  assert.equal(state.confirmed, true);
});

test('computeRenderDimensions handles real GPU, hardware cap, and software WebGL', () => {
  const mode8k = getModeById('8k');
  const gpuDims = computeRenderDimensions(mode8k, 1920, 1080, false, 8192);
  assert.equal(gpuDims.width, 7680);
  assert.equal(gpuDims.height, 4320);
  assert.equal(gpuDims.cappedByHardware, false);
  assert.equal(gpuDims.isSoftwareMode, false);

  const cappedDims = computeRenderDimensions(mode8k, 1920, 1080, false, 4096);
  assert.equal(cappedDims.width, 4096);
  assert.equal(cappedDims.cappedByHardware, true);

  const swDims = computeRenderDimensions(mode8k, 1440, 900, true, 8192);
  assert.equal(swDims.isSoftwareMode, true);
  assert.ok(swDims.width <= 600);
  assert.ok(swDims.height <= 600);
});

test('quaternion 360 rotation remains normalized and rotates left continuously', () => {
  let q = createInitialFractalQuat();
  const initialLen = Math.hypot(q.x, q.y, q.z, q.w);
  assert.ok(Math.abs(initialLen - 1) < 1e-6);

  // Auto-rotate left for 1 second
  const rotated = applyAutoRotateLeft(q, 1.0, 0.5);
  assert.notEqual(rotated.y, q.y);
  assert.ok(Math.abs(Math.hypot(rotated.x, rotated.y, rotated.z, rotated.w) - 1) < 1e-6);

  // Drag rotation across full 360° horizontally and vertically
  let dragged = createIdentityQuat();
  dragged = applyDragDelta(dragged, 320, -180, 0.01);
  const mat = quatToMat3(dragged);
  assert.equal(mat.length, 9);
  assert.ok(Number.isFinite(mat[0]) && Number.isFinite(mat[8]));

  // Zoom clamping stays within safe view bounds
  assert.equal(clampZoom(0.5), 2.15);
  assert.equal(clampZoom(10.0), 7.0);
  assert.equal(clampZoom(3.92), 3.92);
});
