import React, { useEffect, useRef, useState } from 'react';
import { Shield, Zap } from 'lucide-react';
import { sound, triggerHaptic } from '../utils/audio';

export type BattleTimingMode = 'strike' | 'guard';

export interface BattleTimingEvent {
  id: number;
  mode: BattleTimingMode;
  durationMs: number;
  label: string;
}

interface BattleTimingBarProps {
  event: BattleTimingEvent | null;
  onResult: (mode: BattleTimingMode, quality: 'perfect' | 'good' | 'miss') => void;
}

export const BattleTimingBar: React.FC<BattleTimingBarProps> = ({ event, onResult }) => {
  const [cursorPct, setCursorPct] = useState<number>(0);
  const [outcome, setOutcome] = useState<'idle' | 'perfect' | 'good' | 'miss'>('idle');
  const outcomeRef = useRef<'idle' | 'perfect' | 'good' | 'miss'>('idle');
  const cursorRef = useRef<number>(0);

  // Sweet spot centered around 52%..78%
  const zoneStart = 48;
  const zoneEnd = 80;
  const perfectStart = 58;
  const perfectEnd = 72;

  useEffect(() => {
    if (!event) {
      setOutcome('idle');
      outcomeRef.current = 'idle';
      setCursorPct(0);
      cursorRef.current = 0;
      return;
    }

    setOutcome('idle');
    outcomeRef.current = 'idle';
    setCursorPct(0);
    cursorRef.current = 0;

    const start = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      if (outcomeRef.current !== 'idle') return;
      const pct = Math.min(100, ((now - start) / event.durationMs) * 100);
      cursorRef.current = pct;
      setCursorPct(pct);
      if (pct < 100) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [event]);

  const triggerHit = () => {
    if (!event || outcomeRef.current !== 'idle') return;
    const pct = cursorRef.current;
    let q: 'perfect' | 'good' | 'miss' = 'miss';
    if (pct >= perfectStart && pct <= perfectEnd) {
      q = 'perfect';
      sound.playArcadeSuccess();
      triggerHaptic('heavy');
    } else if (pct >= zoneStart && pct <= zoneEnd) {
      q = 'good';
      sound.playChirp();
      triggerHaptic('medium');
    } else {
      q = 'miss';
      sound.playButton();
      triggerHaptic('light');
    }
    outcomeRef.current = q;
    setOutcome(q);
    onResult(event.mode, q);
  };

  useEffect(() => {
    if (!event) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        triggerHit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);

  if (!event) return null;

  const isGuard = event.mode === 'guard';

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.stopPropagation();
        triggerHit();
      }}
      className={`w-full rounded-xl border-2 px-3 py-2 flex flex-col gap-1.5 cursor-pointer select-none transition-all active:scale-[0.99] ${
        outcome === 'perfect'
          ? 'bg-amber-950/90 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
          : outcome === 'good'
          ? 'bg-emerald-950/90 border-emerald-400'
          : outcome === 'miss'
          ? 'bg-slate-900/90 border-slate-700 opacity-75'
          : isGuard
          ? 'bg-cyan-950/90 border-cyan-400/80 hover:border-cyan-300 shadow-lg'
          : 'bg-amber-950/85 border-amber-400/80 hover:border-amber-300 shadow-lg'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-xs font-chakra font-bold">
        <span className="flex items-center gap-1.5 text-white">
          {isGuard ? (
            <Shield className="w-4 h-4 text-cyan-300 animate-pulse" />
          ) : (
            <Zap className="w-4 h-4 text-amber-300 animate-pulse" />
          )}
          <span>{event.label}</span>
        </span>
        <span
          className={`font-pixel text-[9px] uppercase ${
            outcome === 'perfect'
              ? 'text-amber-300'
              : outcome === 'good'
              ? 'text-emerald-300'
              : outcome === 'miss'
              ? 'text-slate-400'
              : isGuard
              ? 'text-cyan-200'
              : 'text-amber-200'
          }`}
        >
          {outcome === 'perfect'
            ? isGuard
              ? 'PERFECT GUARD! -35% DMG +6 MP'
              : 'PERFECT TIMING! +25% DMG'
            : outcome === 'good'
            ? isGuard
              ? 'GOOD GUARD! -18% DMG'
              : 'GOOD HIT! +12% DMG'
            : outcome === 'miss'
            ? 'NORMAL'
            : 'TAP BAR / SPACE!'}
        </span>
      </div>

      <div className="relative w-full h-3.5 rounded-full bg-slate-950 border border-white/15 overflow-hidden">
        {/* Good timing zone */}
        <div
          className={`absolute inset-y-0 ${isGuard ? 'bg-cyan-500/35' : 'bg-emerald-500/35'}`}
          style={{ left: `${zoneStart}%`, width: `${zoneEnd - zoneStart}%` }}
        />
        {/* Perfect center zone */}
        <div
          className="absolute inset-y-0 bg-amber-400/75"
          style={{ left: `${perfectStart}%`, width: `${perfectEnd - perfectStart}%` }}
        />
        {/* Moving cursor */}
        <div
          className="absolute inset-y-0 w-2 -translate-x-1/2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.95)]"
          style={{ left: `${cursorPct}%` }}
        />
      </div>
    </button>
  );
};
