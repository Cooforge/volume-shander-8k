import { useEffect, useRef, useState } from 'react';
import {
  BenchmarkMode,
  applyAutoRotateLeft,
  applyDragDelta,
  clampZoom,
  computeRenderDimensions,
  createInitialFractalQuat,
  quatToMat3,
} from '../core/benchmark';
import {
  FRAGMENT_SHADER_SOURCE,
  VERTEX_SHADER_SOURCE,
  detectSoftwareWebGL,
} from '../core/mandelbulbShader';

interface MandelbulbCanvasProps {
  mode: BenchmarkMode;
  autoRotate: boolean;
  onWebGLUnsupported?: () => void;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error('Could not allocate WebGL shader');
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

export function MandelbulbCanvas({
  mode,
  autoRotate,
  onWebGLUnsupported,
}: MandelbulbCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<BenchmarkMode>(mode);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const unsupportedCbRef = useRef(onWebGLUnsupported);
  const [contextLost, setContextLost] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Keep refs updated so WebGL context is mounted once and never torn down on mode switch
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    unsupportedCbRef.current = onWebGLUnsupported;
  }, [onWebGLUnsupported]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      setErrorMessage(
        'Trình duyệt không hỗ trợ WebGL 2. Hãy dùng Chrome, Edge, Firefox hoặc Safari mới nhất.'
      );
      unsupportedCbRef.current?.();
      return;
    }

    let program: WebGLProgram | null = null;
    let vao: WebGLVertexArrayObject | null = null;

    try {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
      program = gl.createProgram();
      if (!program) throw new Error('Could not create WebGL program');
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || 'Shader link error');
      }
      gl.useProgram(program);
      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Lỗi khởi tạo Shader.');
      return;
    }

    const uResolution = gl.getUniformLocation(program, 'uResolution');
    const uRotation = gl.getUniformLocation(program, 'uRotation');
    const uZoom = gl.getUniformLocation(program, 'uZoom');
    const uPower = gl.getUniformLocation(program, 'uPower');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uMaxSteps = gl.getUniformLocation(program, 'uMaxSteps');
    const uIterations = gl.getUniformLocation(program, 'uIterations');
    const uVolumeSamples = gl.getUniformLocation(program, 'uVolumeSamples');
    const uShadowSteps = gl.getUniformLocation(program, 'uShadowSteps');
    const uAoSteps = gl.getUniformLocation(program, 'uAoSteps');

    const isSoftwareGl = detectSoftwareWebGL(gl);
    const maxRb = Number(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 8192);

    let activeModeId = '';
    let lastVw = 0;
    let lastVh = 0;

    function syncResolution(force = false) {
      if (!canvas || !gl) return;
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const m = modeRef.current;
      if (!force && m.id === activeModeId && vw === lastVw && vh === lastVh) return;

      activeModeId = m.id;
      lastVw = vw;
      lastVh = vh;
      const dims = computeRenderDimensions(m, vw, vh, isSoftwareGl, maxRb);
      canvas.width = dims.width;
      canvas.height = dims.height;
      gl.viewport(0, 0, dims.width, dims.height);
      canvas.dataset.renderWidth = String(dims.width);
      canvas.dataset.renderHeight = String(dims.height);
      canvas.dataset.softwareGl = isSoftwareGl ? '1' : '0';
    }

    let rotation = createInitialFractalQuat();
    const rotMat = new Float32Array(9);
    let zoom = 4.35;
    let currentPower = modeRef.current.power;
    let velX = 0;
    let velY = 0;

    const pointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist: number | null = null;

    const onPointerDown = (e: PointerEvent) => {
      canvas.setPointerCapture?.(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      velX = 0;
      velY = 0;
      setIsDragging(true);
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1) {
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        rotation = applyDragDelta(rotation, dx, dy, 0.0065);
        velX = dx;
        velY = dy;
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist !== null) {
          zoom = clampZoom(zoom - (dist - lastPinchDist) * 0.008);
        }
        lastPinchDist = dist;
      }
    };

    const onPointerEnd = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) lastPinchDist = null;
      if (pointers.size === 0) setIsDragging(false);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom = clampZoom(zoom + e.deltaY * 0.0022);
    };

    const onResize = () => syncResolution(true);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };

    const onContextRestored = () => {
      setContextLost(false);
      syncResolution(true);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerEnd);
    canvas.addEventListener('pointercancel', onPointerEnd);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('resize', onResize);

    syncResolution(true);

    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const frame = (now: number) => {
      if (disposed || !gl) return;
      const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      syncResolution(false);
      const m = modeRef.current;

      if (pointers.size === 0) {
        if (Math.abs(velX) > 0.08 || Math.abs(velY) > 0.08) {
          rotation = applyDragDelta(rotation, velX, velY, 0.0065);
          velX *= 0.88;
          velY *= 0.88;
        } else if (autoRotateRef.current) {
          rotation = applyAutoRotateLeft(rotation, dt, 0.28);
        }
      }

      // Smoothly transition Mandelbulb power when switching modes
      currentPower += (m.power - currentPower) * Math.min(1, dt * 6.5);
      canvas.dataset.currentPower = currentPower.toFixed(2);
      canvas.dataset.rotY = rotation.y.toFixed(4);

      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniformMatrix3fv(uRotation, false, quatToMat3(rotation, rotMat));
      gl.uniform1f(uZoom, zoom);
      gl.uniform1f(uPower, currentPower);
      gl.uniform1f(uTime, now * 0.001);
      gl.uniform1i(uMaxSteps, isSoftwareGl ? m.softwareSteps : m.maxSteps);
      gl.uniform1i(uIterations, isSoftwareGl ? m.softwareIterations : m.fractalIterations);
      gl.uniform1i(uVolumeSamples, isSoftwareGl ? 10 : m.volumeSamples);
      gl.uniform1i(uShadowSteps, isSoftwareGl ? 18 : m.shadowSteps);
      gl.uniform1i(uAoSteps, isSoftwareGl ? 4 : m.aoSteps);

      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (isSoftwareGl) {
        // Yield between heavy CPU software frames so UI clicks and screenshots stay instant
        timerId = window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(frame);
        }, 120);
      } else {
        rafId = requestAnimationFrame(frame);
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerEnd);
      canvas.removeEventListener('pointercancel', onPointerEnd);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('resize', onResize);
      if (vao) gl.deleteVertexArray(vao);
      if (program) gl.deleteProgram(program);
    };
  }, []);

  if (errorMessage) {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black p-6 text-center">
        <div className="max-w-md space-y-2 border border-white/15 bg-zinc-950 p-6 rounded-xl">
          <h2 className="text-lg font-semibold text-white">Không thể khởi động WebGL 2</h2>
          <p className="text-sm text-zinc-400">{errorMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        data-testid="shader-canvas"
        aria-label="Mô hình 3D Mandelbulb Volume Shader"
        className={`fixed inset-0 h-screen w-screen bg-black block ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      />
      {contextLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/90 p-6 text-center">
          <div className="max-w-sm space-y-2 border border-red-500/40 bg-zinc-950 p-6 rounded-xl">
            <h2 className="text-base font-semibold text-red-400">Đã mất ngữ cảnh GPU</h2>
            <p className="text-sm text-zinc-300">
              Trình duyệt tạm ngắt WebGL do tải shader quá nặng. Đang chờ khôi phục…
            </p>
          </div>
        </div>
      )}
    </>
  );
}
