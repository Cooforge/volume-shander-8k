import { useCallback, useEffect, useState } from 'react';
import { Code2, Maximize2, Minimize2, Pause, Play } from 'lucide-react';
import {
  BENCHMARK_MODES,
  BenchmarkMode,
  DEFAULT_MODE_ID,
  ModeId,
  getModeById,
} from './core/benchmark';
import { MandelbulbCanvas } from './components/MandelbulbCanvas';
import { DangerHoldModal } from './components/DangerHoldModal';
import { GithubFilesModal } from './components/GithubFilesModal';

export default function App() {
  const [activeModeId, setActiveModeId] = useState<ModeId>(DEFAULT_MODE_ID);
  const [pendingWarningMode, setPendingWarningMode] = useState<BenchmarkMode | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFilesModal, setShowFilesModal] = useState(false);

  const activeMode = getModeById(activeModeId);

  useEffect(() => {
    document.body.dataset.mode = activeMode.id;
    document.body.dataset.power = activeMode.power.toFixed(1);
    document.body.dataset.autorotate = autoRotate ? '1' : '0';
  }, [activeMode, autoRotate]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleSelectMode = useCallback(
    (mode: BenchmarkMode) => {
      if (mode.id === activeModeId) return;
      if (mode.requiresWarning) {
        setPendingWarningMode(mode);
      } else {
        setActiveModeId(mode.id);
      }
    },
    [activeModeId]
  );

  const handleConfirmWarning = useCallback((mode: BenchmarkMode) => {
    setPendingWarningMode(null);
    setActiveModeId(mode.id);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black text-zinc-100">
      <MandelbulbCanvas mode={activeMode} autoRotate={autoRotate} />

      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4">
        <h1 className="pointer-events-auto text-sm font-semibold tracking-tight text-white whitespace-nowrap shrink-0 sm:text-base">
          GPU Volume Shader BM
        </h1>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            aria-pressed={autoRotate}
            aria-label={autoRotate ? 'Tạm dừng tự động xoay trái' : 'Tiếp tục tự động xoay trái'}
            className={`flex min-h-10 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              autoRotate
                ? 'border-emerald-500/50 bg-zinc-950/90 text-zinc-100'
                : 'border-white/15 bg-zinc-950/90 text-zinc-400 hover:text-white'
            }`}
          >
            {autoRotate ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">Tự xoay trái</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFilesModal(true)}
            aria-label="Xem và tải 3 file GitHub Pages"
            className="flex min-h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-950/90 px-3 py-2 text-xs font-medium text-zinc-200 whitespace-nowrap transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>3 File GitHub</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-white/15 bg-zinc-950/90 px-2.5 py-2 text-xs font-medium text-zinc-200 whitespace-nowrap transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <main
        className="fixed bottom-3 left-1/2 z-20 flex w-[calc(100vw-20px)] max-w-fit -translate-x-1/2 flex-col items-center gap-2 sm:bottom-5 sm:gap-2.5"
        aria-label="Bảng điều khiển độ phân giải và bậc Mandelbulb"
      >
        <div
          aria-live="polite"
          className="flex items-center gap-2 font-mono text-xs tabular-nums text-zinc-200/85 whitespace-nowrap"
        >
          <span data-testid="active-power-text">Bậc {activeMode.power.toFixed(1)}</span>
          <span className="text-white/35" aria-hidden="true">·</span>
          <span data-testid="active-res-text">{activeMode.resolutionText}</span>
          <span className="hidden text-white/35 sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">Kéo xoay 360°</span>
        </div>

        <div
          role="group"
          aria-label="Chọn chế độ độ phân giải"
          className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-white/15 bg-zinc-950/90 p-1"
        >
          {BENCHMARK_MODES.map((m) => {
            const isActive = m.id === activeMode.id;
            const isDanger = m.riskLevel === 'danger';
            const isExtreme = m.riskLevel === 'extreme';

            let toneClass = 'text-zinc-400 hover:bg-white/5 hover:text-white';
            if (isActive && isExtreme) {
              toneClass = 'bg-red-600 text-white font-semibold';
            } else if (isActive && isDanger) {
              toneClass = 'bg-amber-500 text-black font-semibold';
            } else if (isActive) {
              toneClass = 'bg-zinc-100 text-black font-semibold';
            } else if (isExtreme) {
              toneClass = 'text-red-400 hover:bg-red-500/10 hover:text-red-300';
            } else if (isDanger) {
              toneClass = 'text-amber-300 hover:bg-amber-500/10 hover:text-amber-200';
            }

            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectMode(m)}
                className={`min-h-11 shrink-0 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-10 sm:px-3.5 sm:text-sm ${toneClass}`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </main>

      <DangerHoldModal
        mode={pendingWarningMode}
        onCancel={() => setPendingWarningMode(null)}
        onConfirm={handleConfirmWarning}
      />

      <GithubFilesModal open={showFilesModal} onClose={() => setShowFilesModal(false)} />
    </div>
  );
}
