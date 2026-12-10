import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { DigimonSpecies } from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';
import { sound, triggerHaptic } from '../utils/audio';
import { Clock, Flame, Sparkles, Trophy, X, Zap } from 'lucide-react';

export interface ReflexSparringResult {
  score: number;
  speedGain: number;
  offenseGain: number;
  bitsEarned: number;
  happinessGain: number;
  effortGain: number;
  bestCombo: number;
}

interface ReflexSparringGameProps {
  species?: DigimonSpecies;
  isOpen: boolean;
  onClose: () => void;
  onGameComplete: (result: ReflexSparringResult) => void;
}

interface SparringEntity {
  id: number;
  x: number;
  y: number;
  kind: 'orb' | 'star' | 'meteor';
  speed: number;
}

export const ReflexSparringGame: React.FC<ReflexSparringGameProps> = ({
  species,
  isOpen,
  onClose,
  onGameComplete,
}) => {
  const [playerX, setPlayerX] = useState<number>(50);
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [isStunned, setIsStunned] = useState<boolean>(false);
  const [entities, setEntities] = useState<SparringEntity[]>([]);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(20);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [hitFlash, setHitFlash] = useState<boolean>(false);

  const playerXRef = useRef<number>(50);
  const entitiesRef = useRef<SparringEntity[]>([]);
  const nextIdRef = useRef<number>(1);
  const comboRef = useRef<number>(0);
  const bestComboRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const spawnAccRef = useRef<number>(0);
  const moveStopRef = useRef<number | null>(null);
  const stunUntilRef = useRef<number>(0);
  const stunTimerRef = useRef<number | null>(null);

  useEffect(() => {
    playerXRef.current = playerX;
  }, [playerX]);

  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      setIsGameOver(false);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (moveStopRef.current !== null) window.clearTimeout(moveStopRef.current);
      if (stunTimerRef.current !== null) window.clearTimeout(stunTimerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const movePlayerTo = (targetX: number) => {
    if (performance.now() < stunUntilRef.current) return;
    const clamped = Math.max(10, Math.min(90, targetX));
    const delta = clamped - playerXRef.current;
    if (Math.abs(delta) > 0.2) {
      setFacing(delta > 0 ? 'right' : 'left');
      setIsMoving(true);
      if (moveStopRef.current !== null) window.clearTimeout(moveStopRef.current);
      moveStopRef.current = window.setTimeout(() => {
        setIsMoving(false);
        moveStopRef.current = null;
      }, 140);
    }
    playerXRef.current = clamped;
    setPlayerX(clamped);
  };

  const endGame = () => {
    setIsPlaying(false);
    setIsMoving(false);
    setIsStunned(false);
    setIsGameOver(true);
    sound.playVictory();
    triggerHaptic('success');
  };

  const startGame = () => {
    sound.playButton();
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    comboRef.current = 0;
    bestComboRef.current = 0;
    setTimeLeft(20);
    entitiesRef.current = [];
    setEntities([]);
    stunUntilRef.current = 0;
    setIsStunned(false);
    setHitFlash(false);
    setIsPlaying(true);
    setIsGameOver(false);
  };

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          endGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  useEffect(() => {
    if (!isPlaying) return;

    lastTimeRef.current = performance.now();
    spawnAccRef.current = 0;

    const loop = (now: number) => {
      const deltaMs = Math.min(64, Math.max(8, now - lastTimeRef.current));
      lastTimeRef.current = now;
      const factor = deltaMs / 16.667;

      const working = [...entitiesRef.current];
      spawnAccRef.current += deltaMs;
      if (spawnAccRef.current >= 290) {
        spawnAccRef.current = 0;
        const roll = Math.random();
        const kind: SparringEntity['kind'] =
          roll < 0.44 ? 'orb' : roll < 0.56 ? 'star' : 'meteor';
        working.push({
          id: nextIdRef.current++,
          x: Math.random() * 80 + 10,
          y: -6,
          kind,
          speed:
            kind === 'star'
              ? 1.15 + Math.random() * 0.25
              : kind === 'meteor'
              ? 0.92 + Math.random() * 0.38
              : 0.8 + Math.random() * 0.25,
        });
      }

      const remaining: SparringEntity[] = [];
      const px = playerXRef.current;
      let deltaScore = 0;
      let gotHit = false;

      for (const ent of working) {
        const nextY = ent.y + ent.speed * factor;
        if (nextY >= 74 && nextY <= 86 && Math.abs(ent.x - px) < 12) {
          if (ent.kind === 'orb') {
            sound.playChirp();
            triggerHaptic('light');
            const nextCombo = comboRef.current + 1;
            comboRef.current = nextCombo;
            setCombo(nextCombo);
            if (nextCombo > bestComboRef.current) {
              bestComboRef.current = nextCombo;
              setBestCombo(nextCombo);
            }
            deltaScore += 15 + Math.min(15, nextCombo * 2);
          } else if (ent.kind === 'star') {
            sound.playArcadeSuccess();
            triggerHaptic('medium');
            const nextCombo = comboRef.current + 2;
            comboRef.current = nextCombo;
            setCombo(nextCombo);
            if (nextCombo > bestComboRef.current) {
              bestComboRef.current = nextCombo;
              setBestCombo(nextCombo);
            }
            deltaScore += 35 + Math.min(20, nextCombo * 2);
          } else {
            sound.playPunch();
            triggerHaptic('heavy');
            comboRef.current = 0;
            setCombo(0);
            deltaScore -= 12;
            gotHit = true;
          }
          continue;
        }
        if (nextY < 102) {
          remaining.push({ ...ent, y: nextY });
        }
      }

      entitiesRef.current = remaining;
      setEntities(remaining);

      if (deltaScore !== 0) {
        setScore((s) => Math.max(0, s + deltaScore));
      }

      if (gotHit) {
        stunUntilRef.current = performance.now() + 450;
        setIsStunned(true);
        setHitFlash(true);
        if (stunTimerRef.current !== null) window.clearTimeout(stunTimerRef.current);
        stunTimerRef.current = window.setTimeout(() => {
          setIsStunned(false);
          setHitFlash(false);
          stunTimerRef.current = null;
        }, 450);
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying]);

  useEffect(() => {
    if (!isPlaying) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        movePlayerTo(playerXRef.current - 11);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        movePlayerTo(playerXRef.current + 11);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPlaying]);

  if (!isOpen) return null;

  const computedResult: ReflexSparringResult = {
    score,
    speedGain: Math.max(1, Math.min(8, Math.floor(score / 45) + 1)),
    offenseGain: Math.max(1, Math.min(5, Math.floor(bestCombo / 4) + 1)),
    bitsEarned: Math.max(15, Math.round(score * 0.9)),
    happinessGain: Math.min(18, 6 + Math.floor(score / 30)),
    effortGain: score >= 80 ? 2 : 1,
    bestCombo,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/90 backdrop-blur-md android-safe-modal">
      <div className="relative w-full max-w-lg bg-slate-900 border border-cyan-500/45 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 text-cyan-300" />
            </div>
            <div className="min-w-0">
              <h3 className="font-chakra font-bold text-white text-lg truncate">
                Reflex Dodge Sparring
              </h3>
              <p className="text-slate-400 text-xs truncate">
                Collect Holo-Orbs &amp; dodge Glitch Meteors (SPD + OFF)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close Reflex Sparring"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* HUD Bar */}
        <div className="grid grid-cols-3 gap-2 my-3 px-3 py-2 rounded-2xl bg-slate-950/85 border border-slate-800 font-chakra tabular-nums text-center">
          <div>
            <div className="text-[10px] text-slate-400">Score</div>
            <div className="text-base font-bold text-cyan-300">{score}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">Combo</div>
            <div className="text-base font-bold text-amber-300">{combo}x</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
              <Clock className="w-3 h-3" /> Time
            </div>
            <div className="text-base font-bold text-white">{timeLeft}s</div>
          </div>
        </div>

        {/* Playfield */}
        {!isPlaying && !isGameOver && (
          <div className="py-8 px-4 flex flex-col items-center text-center space-y-4">
            <DigimonSprite species={species} action="happy" scale={1.15} />
            <div className="space-y-1 max-w-sm">
              <h4 className="font-chakra font-bold text-white text-lg">
                Dodge Meteors &amp; Chain Orbs!
              </h4>
              <p className="text-xs font-chakra text-slate-300 leading-relaxed">
                Slide or tap anywhere on the stage (or use Arrow keys / A &amp; D) to catch cyan Holo-Orbs and Gold Stars while dodging red Glitch Meteors.
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="w-full max-w-xs min-h-[48px] bg-gradient-to-r from-cyan-400 to-sky-400 hover:brightness-105 text-slate-950 font-chakra font-bold text-base rounded-2xl shadow-lg cursor-pointer"
            >
              Start 20s Sparring Drill
            </button>
          </div>
        )}

        {isPlaying && (
          <div
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              movePlayerTo(((e.clientX - rect.left) / rect.width) * 100);
            }}
            onPointerMove={(e) => {
              if (e.buttons > 0 || e.pointerType === 'touch') {
                const rect = e.currentTarget.getBoundingClientRect();
                movePlayerTo(((e.clientX - rect.left) / rect.width) * 100);
              }
            }}
            className={`relative w-full h-72 rounded-2xl border-2 overflow-hidden select-none touch-none cursor-crosshair bg-gradient-to-b from-slate-950 via-indigo-950/80 to-slate-950 ${
              hitFlash ? 'border-rose-500 bg-rose-950/40' : 'border-cyan-500/45'
            }`}
          >
            {/* Subtle cyber grid */}
            <div
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(34,211,238,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.22) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />

            {/* Entities */}
            {entities.map((ent) => (
              <div
                key={ent.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={{ left: `${ent.x}%`, top: `${ent.y}%` }}
              >
                {ent.kind === 'orb' && (
                  <div className="w-7 h-7 rounded-full bg-cyan-400/25 border-2 border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.85)] flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-200" />
                  </div>
                )}
                {ent.kind === 'star' && (
                  <div className="w-8 h-8 rounded-lg rotate-45 bg-amber-400/30 border-2 border-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.95)] flex items-center justify-center">
                    <Zap className="w-4 h-4 -rotate-45 text-amber-200" />
                  </div>
                )}
                {ent.kind === 'meteor' && (
                  <div className="w-8 h-8 rounded-xl bg-rose-600/80 border-2 border-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.85)] flex items-center justify-center">
                    <Flame className="w-4 h-4 text-yellow-200" />
                  </div>
                )}
              </div>
            ))}

            {/* Floor */}
            <div className="absolute inset-x-0 bottom-0 h-10 bg-slate-900/90 border-t border-cyan-500/40 pointer-events-none" />

            {/* Player Digimon */}
            <div
              className="absolute bottom-2 -translate-x-1/2 pointer-events-none transition-[left] duration-75"
              style={{ left: `${playerX}%` }}
            >
              <DigimonSprite
                species={species}
                action={isStunned ? 'sick' : isMoving ? 'walk' : 'idle'}
                facing={facing}
                scale={0.95}
              />
            </div>
          </div>
        )}

        {isGameOver && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="py-5 px-2 flex flex-col items-center text-center space-y-4"
          >
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/45 flex items-center justify-center">
              <Trophy className="w-8 h-8 text-amber-300" />
            </div>
            <div>
              <h4 className="font-chakra font-bold text-white text-2xl">
                Sparring Complete!
              </h4>
              <p className="text-xs font-chakra text-slate-300 mt-1">
                Score {score} · Best Combo {bestCombo}x
              </p>
            </div>
            <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-950 border border-slate-800 rounded-2xl p-3 font-chakra tabular-nums text-xs">
              <div>
                <div className="text-slate-400">Speed</div>
                <div className="font-bold text-amber-300 text-sm">+{computedResult.speedGain} SPD</div>
              </div>
              <div>
                <div className="text-slate-400">Offense</div>
                <div className="font-bold text-rose-300 text-sm">+{computedResult.offenseGain} OFF</div>
              </div>
              <div>
                <div className="text-slate-400">Bits</div>
                <div className="font-bold text-amber-200 text-sm">+{computedResult.bitsEarned}</div>
              </div>
              <div>
                <div className="text-slate-400">Effort &amp; Mood</div>
                <div className="font-bold text-emerald-300 text-sm">
                  +{computedResult.effortGain} EF · +{computedResult.happinessGain}%
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playArcadeSuccess();
                onGameComplete(computedResult);
                onClose();
              }}
              className="w-full min-h-[48px] bg-gradient-to-r from-emerald-400 to-cyan-400 hover:brightness-105 text-slate-950 font-chakra font-bold text-base rounded-2xl cursor-pointer"
            >
              Claim Training Gains
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};
