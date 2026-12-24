import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  BenchmarkMode,
  HOLD_CONFIRM_DURATION_MS,
  createHoldTimer,
  formatCountdownSeconds,
  releaseHold,
  startHold,
  tickHold,
} from '../core/benchmark';

interface DangerHoldModalProps {
  mode: BenchmarkMode | null;
  onCancel: () => void;
  onConfirm: (mode: BenchmarkMode) => void;
}

export function DangerHoldModal({ mode, onCancel, onConfirm }: DangerHoldModalProps) {
  const [holdState, setHoldState] = useState(() => createHoldTimer(HOLD_CONFIRM_DURATION_MS));
  const holdRef = useRef(holdState);
  const rafRef = useRef(0);
  const lastTickRef = useRef(0);
  const onConfirmRef = useRef(onConfirm);
  const modeRef = useRef(mode);

  useEffect(() => {
    onConfirmRef.current = onConfirm;
    modeRef.current = mode;
  }, [onConfirm, mode]);

  useEffect(() => {
    holdRef.current = holdState;
  }, [holdState]);

  // Reset cleanly whenever modal opens for a different mode or closes
  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    const fresh = createHoldTimer(HOLD_CONFIRM_DURATION_MS);
    holdRef.current = fresh;
    setHoldState(fresh);
    return () => cancelAnimationFrame(rafRef.current);
  }, [mode?.id]);

  const stopHoldingEarly = useCallback(() => {
    if (!holdRef.current.holding) return;
    cancelAnimationFrame(rafRef.current);
    const next = releaseHold(holdRef.current);
    holdRef.current = next;
    setHoldState(next);
  }, []);

  const beginHolding = useCallback(() => {
    if (!modeRef.current || holdRef.current.holding || holdRef.current.confirmed) return;
    const started = startHold(holdRef.current);
    holdRef.current = started;
    setHoldState(started);
    lastTickRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.max(0, now - lastTickRef.current);
      lastTickRef.current = now;
      const updated = tickHold(holdRef.current, dt);
      holdRef.current = updated;
      setHoldState(updated);

      if (updated.confirmed && modeRef.current) {
        onConfirmRef.current(modeRef.current);
        return;
      }
      if (updated.holding) {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    if (!mode) return;
    const onGlobalRelease = () => stopHoldingEarly();
    const onVisibilityChange = () => {
      if (document.hidden) stopHoldingEarly();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };

    window.addEventListener('mouseup', onGlobalRelease);
    window.addEventListener('touchend', onGlobalRelease);
    window.addEventListener('blur', onGlobalRelease);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('mouseup', onGlobalRelease);
      window.removeEventListener('touchend', onGlobalRelease);
      window.removeEventListener('blur', onGlobalRelease);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mode, onCancel, stopHoldingEarly]);

  if (!mode) return null;

  const isExtreme = mode.riskLevel === 'extreme';
  const countdownText = formatCountdownSeconds(holdState.remainingMs);

  let statusMessage =
    'Nhấn và giữ nút Xác nhận liên tục 60 giây. Nếu thả tay ra, bộ đếm tự động quay về 60 giây.';
  if (holdState.holding) {
    statusMessage = `Đang giữ xác nhận… còn ${countdownText}. Đừng thả tay.`;
  } else if (holdState.releasedEarly) {
    statusMessage = 'Đã thả tay sớm — bộ đếm đã tự động đặt lại về 60 giây. Hãy nhấn giữ liên tục.';
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="presentation"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="danger-dialog-title"
        aria-describedby="danger-dialog-desc"
        className={`w-full max-w-lg rounded-xl border bg-zinc-950 p-6 flex flex-col gap-4 ${
          isExtreme ? 'border-red-500/70' : 'border-amber-500/60'
        }`}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            className={`mt-0.5 h-5 w-5 shrink-0 ${
              isExtreme ? 'text-red-500' : 'text-amber-400'
            }`}
            aria-hidden="true"
          />
          <h2 id="danger-dialog-title" className="text-xl font-bold leading-tight text-white">
            {mode.warningTitle}
          </h2>
        </div>

        <p id="danger-dialog-desc" className="text-sm leading-relaxed text-zinc-300">
          {mode.warningBody}
        </p>

        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 font-mono text-xs tabular-nums text-amber-300">
          <span>{mode.resolutionText}</span>
          <span className="text-white/30" aria-hidden="true">·</span>
          <span>Bậc Mandelbulb {mode.power.toFixed(1)}</span>
          <span className="text-white/30" aria-hidden="true">·</span>
          <span>{mode.maxSteps} bước raymarch</span>
        </div>

        <p
          aria-live="polite"
          data-testid="hold-status-text"
          className={`text-sm leading-snug ${
            holdState.releasedEarly && !holdState.holding
              ? 'font-medium text-red-400'
              : holdState.holding
              ? 'font-medium text-amber-300'
              : 'text-zinc-400'
          }`}
        >
          {statusMessage}
        </p>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true">
          <div
            className={`h-full w-full origin-left ${
              isExtreme
                ? 'bg-gradient-to-r from-amber-500 to-red-600'
                : 'bg-gradient-to-r from-amber-400 to-orange-500'
            }`}
            style={{ transform: `scaleX(${holdState.progress})` }}
          />
        </div>

        <div className="mt-1 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1.65fr]">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-12 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-zinc-100 whitespace-nowrap transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Hủy
          </button>

          <button
            type="button"
            data-testid="confirm-hold-btn"
            aria-label={`Xác nhận nhấn giữ ${countdownText}`}
            onPointerDown={(e) => {
              e.preventDefault();
              beginHolding();
            }}
            onPointerUp={stopHoldingEarly}
            onPointerLeave={stopHoldingEarly}
            onPointerCancel={stopHoldingEarly}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                e.preventDefault();
                beginHolding();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                stopHoldingEarly();
              }
            }}
            className={`relative min-h-12 overflow-hidden rounded-lg border px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap select-none touch-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              isExtreme
                ? 'border-red-500/70 bg-red-950'
                : 'border-amber-500/70 bg-amber-950'
            }`}
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 origin-left ${
                isExtreme ? 'bg-red-600' : 'bg-amber-600'
              }`}
              style={{ transform: `scaleX(${holdState.progress})` }}
            />
            <span
              data-testid="confirm-countdown-label"
              className="relative z-10 font-mono tabular-nums"
            >
              Xác nhận (giữ {countdownText})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
