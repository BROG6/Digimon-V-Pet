import React, { useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

interface OledBlackoutOverlayProps {
  isOpen: boolean;
  onExit: () => void;
  petName: string;
  stageLabel: string;
  hunger: number;
  energy: number;
  isSleeping: boolean;
  isFrozen: boolean;
  isDead: boolean;
  hasCareNeed: boolean;
  careNeedLabel?: string;
  canEvolve: boolean;
  crestColor?: string;
}

const BURN_IN_SHIFT_STEPS: Array<[number, number]> = [
  [0, 0],
  [-18, -26],
  [22, -18],
  [16, 28],
  [-24, 20],
  [0, -34],
  [26, 4],
  [-20, -4],
  [0, 32],
];

export const OledBlackoutOverlay: React.FC<OledBlackoutOverlayProps> = ({
  isOpen,
  onExit,
  petName,
  stageLabel,
  hunger,
  energy,
  isSleeping,
  isFrozen,
  isDead,
  hasCareNeed,
  careNeedLabel,
  canEvolve,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [shiftIndex, setShiftIndex] = useState<number>(0);
  const [ultraDim, setUltraDim] = useState<boolean>(true);
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);
  const lastTapAtRef = useRef<number>(0);
  const hideTimerRef = useRef<number | null>(null);

  const scheduleHideControls = () => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    setControlsVisible(true);
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
      hideTimerRef.current = null;
    }, 3500);
  };

  useEffect(() => {
    if (!isOpen) return;

    setNow(new Date());
    scheduleHideControls();

    // Update clock only once per 15s to minimize wakeups & battery draw
    const clockTimer = window.setInterval(() => {
      setNow(new Date());
    }, 15_000);

    // Subtle anti-burn-in drift every 45s
    const shiftTimer = window.setInterval(() => {
      setShiftIndex((prev) => (prev + 1) % BURN_IN_SHIFT_STEPS.length);
    }, 45_000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        onExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearInterval(clockTimer);
      window.clearInterval(shiftTimer);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onExit]);

  if (!isOpen) return null;

  const [shiftX, shiftY] = BURN_IN_SHIFT_STEPS[shiftIndex];
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const hungerDots = Math.min(4, Math.max(0, Math.ceil((hunger / 100) * 4)));
  const energyDots = Math.min(4, Math.max(0, Math.ceil((energy / 100) * 4)));

  const statusText = isDead
    ? 'DECEASED'
    : isFrozen
    ? 'FRIDGE · PAUSED'
    : isSleeping
    ? 'SLEEPING'
    : canEvolve
    ? 'READY TO EVOLVE'
    : hasCareNeed
    ? (careNeedLabel || 'NEEDS CARE').toUpperCase()
    : 'OK';

  const handleSurfaceClick = () => {
    const t = Date.now();
    if (t - lastTapAtRef.current < 340) {
      lastTapAtRef.current = 0;
      onExit();
      return;
    }
    lastTapAtRef.current = t;
    scheduleHideControls();
  };

  const baseTone = ultraDim ? 'text-zinc-600' : 'text-zinc-400';
  const strongTone = ultraDim ? 'text-zinc-500' : 'text-zinc-300';
  const subtleTone = ultraDim ? 'text-zinc-700' : 'text-zinc-500';
  const activeDot = ultraDim ? 'bg-zinc-600' : 'bg-zinc-400';
  const emptyDot = 'bg-zinc-900';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Low-power OLED black screen mode"
      onClick={handleSurfaceClick}
      className="fixed inset-0 z-[999] bg-black flex flex-col items-center justify-center select-none touch-manipulation overflow-hidden"
    >
      {/* Drifting minimal always-on cluster (burn-in safe) */}
      <div
        className="flex flex-col items-center gap-3 text-center transition-transform duration-[1800ms] ease-in-out pointer-events-none"
        style={{ transform: `translate3d(${shiftX}px, ${shiftY}px, 0)` }}
      >
        <div className={`font-pixel text-[9px] tracking-[0.22em] uppercase ${subtleTone}`}>
          {dateLabel}
        </div>

        <div
          className={`font-chakra text-6xl sm:text-7xl font-bold tracking-[0.06em] tabular-nums leading-none ${strongTone}`}
        >
          {hours}:{minutes}
        </div>

        <div className={`flex items-center gap-2 font-pixel text-[8px] tracking-widest uppercase ${baseTone}`}>
          <span>{petName}</span>
          <span className={subtleTone}>·</span>
          <span>{stageLabel}</span>
        </div>

        {/* Ultra-minimal vital dots (single color, no glow) */}
        <div className="flex items-center gap-4 pt-1">
          <div className="flex items-center gap-1.5">
            <span className={`font-pixel text-[7px] ${subtleTone}`}>H</span>
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={`h-${i}`}
                  className={`w-1.5 h-1.5 rounded-full ${i < hungerDots ? activeDot : emptyDot}`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className={`font-pixel text-[7px] ${subtleTone}`}>E</span>
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={`e-${i}`}
                  className={`w-1.5 h-1.5 rounded-full ${i < energyDots ? activeDot : emptyDot}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div
          className={`font-pixel text-[8px] tracking-[0.16em] uppercase pt-0.5 ${
            hasCareNeed || canEvolve
              ? ultraDim
                ? 'text-amber-700'
                : 'text-amber-500/80'
              : subtleTone
          }`}
        >
          {statusText}
        </div>
      </div>

      {/* Dim auto-hiding footer controls */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`fixed bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 transition-opacity duration-500 ${
          controlsVisible ? 'opacity-100' : 'opacity-15'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setUltraDim((prev) => !prev);
              scheduleHideControls();
            }}
            className="px-3 py-1.5 rounded-full bg-black border border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-600 font-pixel text-[8px] flex items-center gap-1.5 cursor-pointer transition-colors"
            title={ultraDim ? 'Switch to slightly brighter readout' : 'Switch to ultra-dim readout'}
          >
            {ultraDim ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
            <span>{ultraDim ? 'MIN' : 'LOW'}</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            className="px-4 py-1.5 rounded-full bg-black border border-zinc-700 text-zinc-300 hover:text-white hover:border-zinc-500 font-pixel text-[8px] tracking-wider cursor-pointer transition-colors"
          >
            WAKE SCREEN
          </button>
        </div>

        {controlsVisible && (
          <div className="font-chakra text-[11px] text-zinc-600 tracking-wide">
            Double-tap anywhere to wake · Auto-shifts to prevent burn-in
          </div>
        )}
      </div>
    </div>
  );
};
