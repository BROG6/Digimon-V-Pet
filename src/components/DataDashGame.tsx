import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flame, Heart, Play, Sparkles, Trophy, X, Zap } from 'lucide-react';
import { DigimonSpecies } from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';
import { sound, triggerHaptic } from '../utils/audio';

export interface DataDashResult {
  score: number;
  orbsCollected: number;
  bitsEarned: number;
  effortGain: number;
  speedGain: number;
  offenseGain: number;
  battleExpGain: number;
}

interface DataDashGameProps {
  isOpen: boolean;
  onClose: () => void;
  species?: DigimonSpecies;
  bestScore?: number;
  onGameComplete: (result: DataDashResult) => void;
}

type LaneIndex = 0 | 1 | 2;
type DashItemKind = 'data_orb' | 'bit_coin' | 'fever_prism' | 'glitch';

interface DashEntity {
  id: number;
  lane: LaneIndex;
  y: number; // 0 (top) to 100 (bottom)
  kind: DashItemKind;
}

const RUN_DURATION_SEC = 35;

export const DataDashGame: React.FC<DataDashGameProps> = ({
  isOpen,
  onClose,
  species,
  bestScore = 0,
  onGameComplete,
}) => {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [lane, setLane] = useState<LaneIndex>(1);
  const [score, setScore] = useState<number>(0);
  const [orbsCollected, setOrbsCollected] = useState<number>(0);
  const [hearts, setHearts] = useState<number>(3);
  const [timeLeft, setTimeLeft] = useState<number>(RUN_DURATION_SEC);
  const [feverSec, setFeverSec] = useState<number>(0);
  const [entities, setEntities] = useState<DashEntity[]>([]);
  const [hitFlash, setHitFlash] = useState<boolean>(false);
  const [finalResult, setFinalResult] = useState<DataDashResult | null>(null);

  const laneRef = useRef<LaneIndex>(1);
  const scoreRef = useRef<number>(0);
  const orbsRef = useRef<number>(0);
  const heartsRef = useRef<number>(3);
  const feverRef = useRef<number>(0);
  const timeLeftRef = useRef<number>(RUN_DURATION_SEC);
  const entitiesRef = useRef<DashEntity[]>([]);
  const nextIdRef = useRef<number>(1);
  const spawnAccumRef = useRef<number>(0);
  const completedRef = useRef<boolean>(false);

  const resetRunState = useCallback(() => {
    laneRef.current = 1;
    scoreRef.current = 0;
    orbsRef.current = 0;
    heartsRef.current = 3;
    feverRef.current = 0;
    timeLeftRef.current = RUN_DURATION_SEC;
    entitiesRef.current = [];
    spawnAccumRef.current = 0;
    completedRef.current = false;
    setLane(1);
    setScore(0);
    setOrbsCollected(0);
    setHearts(3);
    setTimeLeft(RUN_DURATION_SEC);
    setFeverSec(0);
    setEntities([]);
    setHitFlash(false);
    setFinalResult(null);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setPhase('ready');
      resetRunState();
    }
  }, [isOpen, resetRunState]);

  const finishRun = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    const finalScore = Math.max(0, Math.round(scoreRef.current));
    const collected = orbsRef.current;
    const bitsEarned = Math.max(15, Math.min(180, Math.round(finalScore / 8) + collected * 2));
    const effortGain = finalScore >= 450 ? 2 : finalScore >= 160 ? 1 : 0;
    const speedGain = Math.max(1, Math.min(8, Math.floor(finalScore / 130) + 1));
    const offenseGain = Math.max(1, Math.min(5, Math.floor(collected / 5)));
    const battleExpGain = Math.max(8, Math.round(finalScore / 18));

    const res: DataDashResult = {
      score: finalScore,
      orbsCollected: collected,
      bitsEarned,
      effortGain,
      speedGain,
      offenseGain,
      battleExpGain,
    };
    setFinalResult(res);
    setPhase('summary');
    sound.playSuccess();
    onGameComplete(res);
  }, [onGameComplete]);

  const shiftLane = useCallback((dir: -1 | 1) => {
    if (phase !== 'playing') return;
    const next = Math.max(0, Math.min(2, laneRef.current + dir)) as LaneIndex;
    if (next !== laneRef.current) {
      laneRef.current = next;
      setLane(next);
      sound.playButton();
    }
  }, [phase]);

  const jumpToLane = useCallback((target: LaneIndex) => {
    if (phase !== 'playing') return;
    if (target !== laneRef.current) {
      laneRef.current = target;
      setLane(target);
      sound.playButton();
    }
  }, [phase]);

  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        shiftLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        shiftLane(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, phase, shiftLane]);

  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;

    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dtSec = Math.min(0.06, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;

      timeLeftRef.current = Math.max(0, timeLeftRef.current - dtSec);
      if (feverRef.current > 0) {
        feverRef.current = Math.max(0, feverRef.current - dtSec);
      }

      const elapsed = RUN_DURATION_SEC - timeLeftRef.current;
      const speedPctPerSec = 42 + elapsed * 1.15;
      const spawnIntervalSec = Math.max(0.32, 0.72 - elapsed * 0.009);

      spawnAccumRef.current += dtSec;
      if (spawnAccumRef.current >= spawnIntervalSec) {
        spawnAccumRef.current = 0;
        const lanePick = Math.floor(Math.random() * 3) as LaneIndex;
        const roll = Math.random();
        const kind: DashItemKind =
          roll < 0.38
            ? 'glitch'
            : roll < 0.72
            ? 'data_orb'
            : roll < 0.92
            ? 'bit_coin'
            : 'fever_prism';

        entitiesRef.current.push({
          id: nextIdRef.current++,
          lane: lanePick,
          y: -8,
          kind,
        });
      }

      const nextList: DashEntity[] = [];
      let hurt = false;
      for (const ent of entitiesRef.current) {
        const nextY = ent.y + speedPctPerSec * dtSec;
        const hitsPlayer = ent.lane === laneRef.current && nextY >= 72 && nextY <= 91;
        if (hitsPlayer) {
          if (ent.kind === 'glitch') {
            heartsRef.current = Math.max(0, heartsRef.current - 1);
            feverRef.current = 0;
            hurt = true;
            sound.playAlert();
            triggerHaptic('heavy');
          } else {
            const mult = feverRef.current > 0 ? 2 : 1;
            const pts =
              ent.kind === 'fever_prism' ? 45 * mult : ent.kind === 'bit_coin' ? 30 * mult : 20 * mult;
            scoreRef.current += pts;
            orbsRef.current += 1;
            if (ent.kind === 'fever_prism') {
              feverRef.current = 6;
            }
            sound.playArcadeSuccess();
            triggerHaptic('light');
          }
          continue;
        }
        if (nextY < 104) {
          nextList.push({ ...ent, y: nextY });
        }
      }

      // Passive distance score
      scoreRef.current += dtSec * (feverRef.current > 0 ? 12 : 6);
      entitiesRef.current = nextList;

      if (hurt) {
        setHitFlash(true);
        window.setTimeout(() => setHitFlash(false), 180);
      }

      setEntities([...nextList]);
      setScore(Math.round(scoreRef.current));
      setOrbsCollected(orbsRef.current);
      setHearts(heartsRef.current);
      setFeverSec(Math.ceil(feverRef.current));
      setTimeLeft(Math.ceil(timeLeftRef.current));

      if (heartsRef.current <= 0 || timeLeftRef.current <= 0) {
        finishRun();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, phase, finishRun]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-slate-900 border border-cyan-500/45 rounded-3xl p-4 sm:p-6 shadow-2xl relative my-auto space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-cyan-300 text-xs font-chakra font-bold">
              <Zap className="w-4 h-4 shrink-0" />
              <span>Arcade Mini-Game</span>
            </div>
            <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl">
              Data Dash Runner
            </h3>
            <p className="text-slate-400 text-xs font-chakra">
              Tap lanes or use arrows to collect Data Orbs and dodge corrupted glitches.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            aria-label="Close Data Dash"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* HUD Bar */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-slate-950/85 border border-slate-800 text-xs font-chakra tabular-nums">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Heart
                key={idx}
                className={`w-4 h-4 ${
                  idx < hearts ? 'text-rose-400 fill-rose-400' : 'text-slate-700'
                }`}
              />
            ))}
          </div>
          <div className="text-amber-300 font-bold">
            Score: {score.toLocaleString()}
          </div>
          {feverSec > 0 ? (
            <div className="text-pink-300 font-bold flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" />
              <span>2x {feverSec}s</span>
            </div>
          ) : (
            <div className="text-cyan-300 font-semibold">{timeLeft}s left</div>
          )}
        </div>

        {phase === 'ready' && (
          <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 text-center space-y-4">
            <div className="flex justify-center">
              <DigimonSprite species={species} action="walk" scale={2.4} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-chakra font-semibold text-white">
                High Score: {bestScore.toLocaleString()} pts
              </p>
              <p className="text-xs font-chakra text-slate-400">
                Cyan Orbs (+20), Gold Coins (+30), and Prism Crystals (2x Score Fever) boost your Speed &amp; Effort. Avoid red glitch blocks!
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                resetRunState();
                setPhase('playing');
              }}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-chakra font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Start Data Dash</span>
            </button>
          </div>
        )}

        {phase === 'playing' && (
          <div className="space-y-3">
            <div
              className={`relative h-80 rounded-2xl border overflow-hidden select-none transition-colors ${
                hitFlash
                  ? 'bg-rose-950/60 border-rose-500'
                  : feverSec > 0
                  ? 'bg-indigo-950/90 border-pink-400/70'
                  : 'bg-slate-950 border-slate-800'
              }`}
            >
              {/* 3 Clickable Lanes */}
              <div className="grid grid-cols-3 h-full">
                {([0, 1, 2] as LaneIndex[]).map((laneIdx) => (
                  <button
                    key={laneIdx}
                    type="button"
                    onClick={() => jumpToLane(laneIdx)}
                    aria-label={`Move to lane ${laneIdx + 1}`}
                    className={`relative h-full border-r last:border-r-0 border-slate-800/70 cursor-pointer focus:outline-none ${
                      lane === laneIdx ? 'bg-cyan-500/5' : 'hover:bg-slate-900/40'
                    }`}
                  />
                ))}
              </div>

              {/* Entities */}
              {entities.map((ent) => {
                const leftPct = ent.lane * 33.333 + 16.666;
                return (
                  <div
                    key={ent.id}
                    style={{ left: `${leftPct}%`, top: `${ent.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                  >
                    {ent.kind === 'glitch' ? (
                      <div className="w-9 h-9 rounded-lg bg-rose-600/90 border-2 border-rose-300 shadow-lg flex items-center justify-center text-white font-pixel text-[10px]">
                        !
                      </div>
                    ) : ent.kind === 'fever_prism' ? (
                      <div className="w-8 h-8 rounded-full bg-pink-500/90 border-2 border-pink-200 shadow-lg flex items-center justify-center text-white">
                        <Sparkles className="w-4 h-4" />
                      </div>
                    ) : ent.kind === 'bit_coin' ? (
                      <div className="w-8 h-8 rounded-full bg-amber-400 border-2 border-yellow-100 shadow-lg flex items-center justify-center text-slate-950 font-chakra font-bold text-xs">
                        B
                      </div>
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-cyan-400 border-2 border-cyan-100 shadow-lg flex items-center justify-center text-slate-950">
                        <Zap className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Player Sprite */}
              <div
                style={{ left: `${lane * 33.333 + 16.666}%`, top: '82%' }}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-100"
              >
                <DigimonSprite species={species} action="walk" scale={1.75} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => shiftLane(-1)}
                className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-chakra font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Left Lane</span>
              </button>
              <button
                type="button"
                onClick={() => shiftLane(1)}
                className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-chakra font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Right Lane</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {phase === 'summary' && finalResult && (
          <div className="p-5 rounded-2xl bg-slate-950/85 border border-emerald-500/40 text-center space-y-4">
            <div className="flex justify-center">
              <Trophy className="w-10 h-10 text-amber-400" />
            </div>
            <div>
              <h4 className="font-chakra font-bold text-white text-xl tabular-nums">
                {finalResult.score.toLocaleString()} Points
              </h4>
              <p className="text-xs font-chakra text-slate-400 mt-0.5">
                {finalResult.orbsCollected} Data Orbs collected ·{' '}
                {finalResult.score > bestScore ? 'New Personal Best!' : `Best: ${bestScore.toLocaleString()}`}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-chakra tabular-nums">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-amber-300 font-bold">
                +{finalResult.bitsEarned} Bits
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-cyan-300 font-bold">
                +{finalResult.speedGain} SPD · +{finalResult.offenseGain} OFF
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-emerald-300 font-bold">
                +{finalResult.effortGain} Effort
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-indigo-300 font-bold">
                +{finalResult.battleExpGain} Battle EXP
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  resetRunState();
                  setPhase('playing');
                }}
                className="min-h-[44px] rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-chakra font-bold text-sm cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  onClose();
                }}
                className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-chakra font-bold text-sm cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
