import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  comboStreak?: number;
  autoPlay?: boolean;
  autoMissOnEnd?: boolean;
}

export const BattleTimingBar: React.FC<BattleTimingBarProps> = ({
  event,
  onResult,
  comboStreak = 0,
  autoPlay = false,
  autoMissOnEnd = false,
}) => {
  const [cursorPct, setCursorPct] = useState<number>(0);
  const [outcome, setOutcome] = useState<'idle' | 'perfect' | 'good' | 'miss'>('idle');
  const outcomeRef = useRef<'idle' | 'perfect' | 'good' | 'miss'>('idle');
  const cursorRef = useRef<number>(0);
  const barRef = useRef<HTMLButtonElement | null>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const challenge = useMemo(() => {
    if (!event) {
      return {
        zoneStart: 48,
        zoneEnd: 80,
        perfectStart: 58,
        perfectEnd: 72,
        direction: 'ltr' as 'ltr' | 'rtl',
        sweepMs: 1200,
      };
    }

    const direction: 'ltr' | 'rtl' = Math.random() < 0.5 ? 'ltr' : 'rtl';
    const zoneWidth = 26 + Math.floor(Math.random() * 6); // 26..31% good zone
    const perfectWidth = 10 + Math.floor(Math.random() * 4); // 10..13% perfect sweet spot
    // Keep at least ~34% lead-in distance from the starting edge so reactions stay fair
    const minCenter = direction === 'ltr' ? 36 : 16;
    const maxCenter = direction === 'ltr' ? 84 : 64;
    const perfectCenter = minCenter + Math.random() * (maxCenter - minCenter);

    const perfectStart = Math.max(
      6,
      Math.min(94 - perfectWidth, Math.round(perfectCenter - perfectWidth / 2))
    );
    const perfectEnd = perfectStart + perfectWidth;
    const idealZoneStart = Math.round(perfectCenter - zoneWidth / 2);
    const zoneStart = Math.max(4, Math.min(perfectStart - 3, idealZoneStart));
    const zoneEnd = Math.min(96, Math.max(perfectEnd + 3, zoneStart + zoneWidth));
    const speedFactor = 0.78 + Math.random() * 0.2;
    const sweepMs = Math.max(650, Math.round(event.durationMs * speedFactor));

    return {
      zoneStart,
      zoneEnd,
      perfectStart,
      perfectEnd,
      direction,
      sweepMs,
    };
  }, [event]);

  useEffect(() => {
    if (!event) {
      setOutcome('idle');
      outcomeRef.current = 'idle';
      setCursorPct(0);
      cursorRef.current = 0;
      return;
    }

    const startCursor = challenge.direction === 'rtl' ? 100 : 0;
    setOutcome('idle');
    outcomeRef.current = 'idle';
    setCursorPct(startCursor);
    cursorRef.current = startCursor;

    const start = performance.now();
    let rafId = 0;
    let missTimerId: number | undefined;

    const step = (now: number) => {
      if (outcomeRef.current !== 'idle') return;
      const progress = Math.min(1, (now - start) / challenge.sweepMs);
      const pct = challenge.direction === 'rtl' ? (1 - progress) * 100 : progress * 100;
      cursorRef.current = pct;
      setCursorPct(pct);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else if (autoMissOnEnd && outcomeRef.current === 'idle') {
        missTimerId = window.setTimeout(() => {
          if (outcomeRef.current !== 'idle') return;
          outcomeRef.current = 'miss';
          setOutcome('miss');
          onResultRef.current(event.mode, 'miss');
        }, 90);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (missTimerId !== undefined) window.clearTimeout(missTimerId);
    };
  }, [event, challenge, autoMissOnEnd]);

  const triggerHit = useCallback(() => {
    if (!event || outcomeRef.current !== 'idle') return;
    const pct = cursorRef.current;
    let q: 'perfect' | 'good' | 'miss' = 'miss';
    if (pct >= challenge.perfectStart && pct <= challenge.perfectEnd) {
      q = 'perfect';
      sound.playArcadeSuccess();
      triggerHaptic('heavy');
    } else if (pct >= challenge.zoneStart && pct <= challenge.zoneEnd) {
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
  }, [event, challenge, onResult]);

  useEffect(() => {
    if (!event || !autoPlay) return;
    // Aim for good zone (~65%) or perfect sweet spot (~35%) while allowing manual tap earlier
    const hitPerfect = Math.random() < 0.35;
    const targetPct = hitPerfect
      ? (challenge.perfectStart + challenge.perfectEnd) / 2
      : challenge.zoneStart +
        (challenge.zoneEnd - challenge.zoneStart) * (Math.random() < 0.5 ? 0.18 : 0.82);
    const progressNeeded =
      challenge.direction === 'rtl' ? (100 - targetPct) / 100 : targetPct / 100;
    const delayMs = Math.max(120, Math.round(challenge.sweepMs * progressNeeded));
    const timer = window.setTimeout(() => {
      triggerHit();
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [event, autoPlay, challenge, triggerHit]);

  useEffect(() => {
    if (!event) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        triggerHit();
      }
    };
    const onGlobalPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.isPrimary === false) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        !barRef.current?.contains(target) &&
        target.closest(
          'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [role="button"]:not([aria-disabled="true"])'
        )
      ) {
        return;
      }
      triggerHit();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onGlobalPointerDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onGlobalPointerDown, { capture: true });
    };
  }, [event, triggerHit]);

  if (!event) return null;

  const isGuard = event.mode === 'guard';
  const dirArrow = challenge.direction === 'rtl' ? '◀' : '▶';
  const nextStreakLabel =
    comboStreak >= 1 ? ` · ${comboStreak}x STREAK` : '';

  return (
    <button
      ref={barRef}
      type="button"
      onClick={() => triggerHit()}
      className={`w-full rounded-xl border-2 px-3 py-2 flex flex-col gap-1.5 cursor-pointer select-none transition-all active:scale-[0.99] ${
        outcome === 'perfect'
          ? 'bg-amber-950/90 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.45)] scale-[1.01]'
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
        <span className="flex items-center gap-1.5 text-white min-w-0">
          {isGuard ? (
            <Shield className="w-4 h-4 text-cyan-300 animate-pulse shrink-0" />
          ) : (
            <Zap className="w-4 h-4 text-amber-300 animate-pulse shrink-0" />
          )}
          <span className="truncate">{event.label}</span>
        </span>
        <span
          className={`font-pixel text-[9px] uppercase shrink-0 ${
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
              ? `PERFECT GUARD! -35% DMG +6 MP${nextStreakLabel}`
              : `PERFECT TIMING! +25% DMG${nextStreakLabel}`
            : outcome === 'good'
            ? isGuard
              ? 'GOOD GUARD! -18% DMG'
              : 'GOOD HIT! +12% DMG'
            : outcome === 'miss'
            ? 'NORMAL'
            : `${dirArrow} TAP ANYWHERE / SPACE!${nextStreakLabel}`}
        </span>
      </div>

      <div className="relative w-full h-3.5 rounded-full bg-slate-950 border border-white/15 overflow-hidden">
        {/* Good timing zone */}
        <div
          className={`absolute inset-y-0 ${isGuard ? 'bg-cyan-500/35' : 'bg-emerald-500/35'}`}
          style={{
            left: `${challenge.zoneStart}%`,
            width: `${challenge.zoneEnd - challenge.zoneStart}%`,
          }}
        />
        {/* Randomized Perfect sweet-spot zone */}
        <div
          className="absolute inset-y-0 bg-amber-400/80 border-x border-amber-100/75"
          style={{
            left: `${challenge.perfectStart}%`,
            width: `${challenge.perfectEnd - challenge.perfectStart}%`,
          }}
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

