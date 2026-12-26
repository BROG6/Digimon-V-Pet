import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { motion } from 'motion/react';
import { DigimonSpecies } from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import { DigimonSprite } from './DigimonSprite';
import { getSpriteArtMode, isSpeciesAllowedInSpriteMode } from '../utils/classic2dSprites';
import {
  PixelCrestStar,
  PixelDarkSpireMeteor,
  PixelDataCoreOrb,
} from './PixelArcadeSprites';
import { PixelStageBackdrop } from './PixelStageBackdrop';
import sparringDojoBg from '../assets/images/sparring_dojo_bg_1797706063510.jpg';
import { sound, triggerHaptic } from '../utils/audio';
import { ArrowLeft, Clock, Play, Trophy, X, Zap } from 'lucide-react';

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

interface SparPopup {
  id: number;
  x: number;
  label: string;
  tone: 'cyan' | 'amber' | 'rose';
}

function pickSparringRival(playerSpecies?: DigimonSpecies): DigimonSpecies | undefined {
  const stage = playerSpecies?.stage || 'rookie';
  const preferredByStage: Record<string, string[]> = {
    fresh: ['tsunomon', 'koromon', 'pagumon'],
    'in-training': ['demidevimon', 'impmon', 'elecmon'],
    rookie: ['demidevimon', 'impmon', 'goblimon', 'veemon', 'guilmon'],
    champion: ['ogremon', 'devimon', 'greymon', 'angemon'],
    ultimate: ['metalgreymon', 'skullgreymon', 'myotismon', 'weregarurumon'],
    mega: ['piedmon', 'machinedramon', 'wargreymon', 'beelzemon'],
  };
  const mode = getSpriteArtMode();
  const candidates = preferredByStage[stage] || preferredByStage.rookie;
  for (const id of candidates) {
    const sp = DIGIMON_DATABASE[id];
    if (sp && sp.id !== playerSpecies?.id && isSpeciesAllowedInSpriteMode(sp, mode)) return sp;
  }
  const fallback = Object.values(DIGIMON_DATABASE).find(
    (sp) => sp.stage === stage && sp.id !== playerSpecies?.id && isSpeciesAllowedInSpriteMode(sp, mode)
  );
  const anyAllowed = Object.values(DIGIMON_DATABASE).find(
    (sp) => sp.stage !== 'egg' && sp.id !== playerSpecies?.id && isSpeciesAllowedInSpriteMode(sp, mode)
  );
  return fallback || anyAllowed || DIGIMON_DATABASE['devimon'] || DIGIMON_DATABASE['agumon'];
}

export const ReflexSparringGame: React.FC<ReflexSparringGameProps> = ({
  species,
  isOpen,
  onClose,
  onGameComplete,
}) => {
  const goBack = useModalBack();
  const [playerX, setPlayerX] = useState<number>(50);
  const [rivalX, setRivalX] = useState<number>(50);
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [isStunned, setIsStunned] = useState<boolean>(false);
  const [entities, setEntities] = useState<SparringEntity[]>([]);
  const [popups, setPopups] = useState<SparPopup[]>([]);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(20);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [hitFlash, setHitFlash] = useState<boolean>(false);

  const sparringRival = useMemo(() => pickSparringRival(species), [species]);

  const playerXRef = useRef<number>(50);
  const entitiesRef = useRef<SparringEntity[]>([]);
  const nextIdRef = useRef<number>(1);
  const popupIdRef = useRef<number>(1);
  const comboRef = useRef<number>(0);
  const bestComboRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const spawnAccRef = useRef<number>(0);
  const phaseTimeRef = useRef<number>(0);
  const moveStopRef = useRef<number | null>(null);
  const stunUntilRef = useRef<number>(0);
  const stunTimerRef = useRef<number | null>(null);

  const pushPopup = useCallback((x: number, label: string, tone: SparPopup['tone']) => {
    const pid = popupIdRef.current++;
    setPopups((prev) => [...prev.slice(-4), { id: pid, x, label, tone }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== pid));
    }, 560);
  }, []);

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
    phaseTimeRef.current = 0;
    setTimeLeft(20);
    setRivalX(50);
    entitiesRef.current = [];
    setEntities([]);
    setPopups([]);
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
      phaseTimeRef.current += deltaMs * 0.0022;

      const currentRivalX = 50 + Math.sin(phaseTimeRef.current) * 32;
      setRivalX(currentRivalX);

      const working = [...entitiesRef.current];
      spawnAccRef.current += deltaMs;
      if (spawnAccRef.current >= 290) {
        spawnAccRef.current = 0;
        const roll = Math.random();
        const kind: SparringEntity['kind'] =
          roll < 0.44 ? 'orb' : roll < 0.56 ? 'star' : 'meteor';
        // Occasionally fire straight from the sparring rival's position!
        const spawnX =
          Math.random() < 0.45
            ? Math.max(10, Math.min(90, currentRivalX + (Math.random() - 0.5) * 26))
            : Math.random() * 80 + 10;
        working.push({
          id: nextIdRef.current++,
          x: spawnX,
          y: 12,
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
        if (nextY >= 72 && nextY <= 86 && Math.abs(ent.x - px) < 12) {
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
            const gain = 15 + Math.min(15, nextCombo * 2);
            deltaScore += gain;
            pushPopup(ent.x, `+${gain}`, 'cyan');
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
            const gain = 35 + Math.min(20, nextCombo * 2);
            deltaScore += gain;
            pushPopup(ent.x, `CREST +${gain}!`, 'amber');
          } else {
            sound.playPunch();
            triggerHaptic('heavy');
            comboRef.current = 0;
            setCombo(0);
            deltaScore -= 12;
            gotHit = true;
            pushPopup(ent.x, 'STUN -12', 'rose');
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
  }, [isPlaying, pushPopup]);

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
      <div className="relative w-full max-w-lg bg-[#0d1626] border-2 border-cyan-400/70 rounded-2xl p-4 sm:p-5 shadow-[0_6px_0_rgba(2,6,23,0.9),0_0_32px_rgba(8,145,178,0.28)] flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => goBack(() => {
                sound.playButton();
                onClose();
              })}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="font-pixel text-[9px] text-cyan-300 uppercase tracking-wider">
                Cyber Colosseum Dojo
              </div>
              <h3 className="font-chakra font-bold text-white text-lg truncate">
                Reflex Sparring vs {sparringRival?.name || 'Rival'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close Reflex Sparring"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pixel Digivice HUD Bar */}
        <div className="grid grid-cols-3 gap-2 my-3 px-3 py-2.5 rounded-xl bg-[#071122] border-2 border-cyan-500/35 font-pixel tabular-nums text-center">
          <div>
            <div className="text-[9px] text-slate-400">SCORE</div>
            <div className="text-sm font-bold text-cyan-300 mt-0.5">{score}</div>
          </div>
          <div>
            <div className="text-[9px] text-slate-400">CHAIN</div>
            <div className="text-sm font-bold text-amber-300 mt-0.5">{combo}x</div>
          </div>
          <div>
            <div className="text-[9px] text-slate-400 flex items-center justify-center gap-1">
              <Clock className="w-3 h-3" /> TIME
            </div>
            <div className="text-sm font-bold text-white mt-0.5">{timeLeft}S</div>
          </div>
        </div>

        {/* Playfield */}
        {!isPlaying && !isGameOver && (
          <div className="relative rounded-xl border-2 border-amber-400/55 overflow-hidden p-4 sm:p-5 flex flex-col items-center text-center space-y-4">
            <PixelStageBackdrop
              src={sparringDojoBg}
              alt="File Island wooden pixel dojo courtyard"
              fallbackClassName="bg-gradient-to-b from-amber-950 via-slate-900 to-slate-950"
              scrimClassName="bg-slate-950/55"
            />
            <div className="relative z-20 flex items-center justify-center gap-6 py-1 [image-rendering:pixelated]">
              <div className="flex flex-col items-center">
                <DigimonSprite species={species} action="happy" facing="right" scale={1.15} />
                <span className="text-[10px] font-pixel text-cyan-200 mt-1 drop-shadow-[0_2px_0_rgba(2,6,23,0.95)]">
                  {species?.name || 'Partner'}
                </span>
              </div>
              <span className="font-pixel text-xs text-amber-300 drop-shadow-[0_2px_0_rgba(2,6,23,0.95)]">VS</span>
              <div className="flex flex-col items-center">
                <DigimonSprite species={sparringRival} action="idle" facing="left" scale={1.1} />
                <span className="text-[10px] font-pixel text-rose-200 mt-1 drop-shadow-[0_2px_0_rgba(2,6,23,0.95)]">
                  {sparringRival?.name || 'Rival'}
                </span>
              </div>
            </div>

            <div className="relative z-20 w-full grid grid-cols-3 gap-2 text-left">
              <div className="p-2 rounded-lg bg-[#071122]/90 border-2 border-cyan-400/45 flex items-center gap-2">
                <PixelDataCoreOrb className="w-6 h-6 shrink-0" />
                <div className="text-[10px] font-chakra">
                  <div className="font-bold text-cyan-200">Holo-Orb</div>
                  <div className="text-slate-300">+15 Combo</div>
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#071122]/90 border-2 border-amber-400/45 flex items-center gap-2">
                <PixelCrestStar className="w-6 h-6 shrink-0" />
                <div className="text-[10px] font-chakra">
                  <div className="font-bold text-amber-200">Crest Star</div>
                  <div className="text-slate-300">+35 &amp; +2x</div>
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#071122]/90 border-2 border-rose-400/45 flex items-center gap-2">
                <PixelDarkSpireMeteor className="w-6 h-6 shrink-0" />
                <div className="text-[10px] font-chakra">
                  <div className="font-bold text-rose-200">Fire Virus</div>
                  <div className="text-slate-300">Stun &amp; -12</div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={startGame}
              className="relative z-20 w-full min-h-[46px] bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-pixel text-xs rounded-lg border-2 border-cyan-200 shadow-[0_4px_0_#0e7490] active:translate-y-0.5 active:shadow-[0_2px_0_#0e7490] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>START SPARRING (20S)</span>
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
            className={`relative w-full h-80 rounded-xl border-2 overflow-hidden select-none touch-none cursor-crosshair ${
              hitFlash ? 'border-rose-400 ring-2 ring-rose-500/60' : 'border-amber-400/60'
            }`}
          >
            <PixelStageBackdrop
              src={sparringDojoBg}
              alt="File Island wooden pixel dojo arena"
              fallbackClassName="bg-[#060d1f]"
              scrimClassName={hitFlash ? 'bg-rose-950/55' : 'bg-slate-950/28'}
            />

            {/* Top Sparring Rival firing projectiles */}
            <div
              className="absolute top-1.5 -translate-x-1/2 pointer-events-none z-10 [image-rendering:pixelated]"
              style={{ left: `${rivalX}%` }}
            >
              <DigimonSprite
                species={sparringRival}
                action="walk"
                facing={rivalX < playerX ? 'right' : 'left'}
                scale={0.75}
              />
            </div>

            {/* HD Pixel Targets & Virus Fireballs */}
            {entities.map((ent) => (
              <div
                key={ent.id}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 pointer-events-none [image-rendering:pixelated]"
                style={{ left: `${ent.x}%`, top: `${ent.y}%` }}
              >
                {ent.kind === 'orb' && <PixelDataCoreOrb className="w-8 h-8" />}
                {ent.kind === 'star' && <PixelCrestStar className="w-9 h-9" />}
                {ent.kind === 'meteor' && <PixelDarkSpireMeteor className="w-10 h-10" />}
              </div>
            ))}

            {/* Floating Pixel Combat Callouts */}
            {popups.map((pop) => (
              <div
                key={pop.id}
                style={{ left: `${pop.x}%`, top: '62%' }}
                className={`absolute z-30 -translate-x-1/2 font-pixel text-[10px] pointer-events-none whitespace-nowrap drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] ${
                  pop.tone === 'rose'
                    ? 'text-rose-400'
                    : pop.tone === 'amber'
                    ? 'text-amber-300'
                    : 'text-cyan-300'
                }`}
              >
                {pop.label}
              </div>
            ))}

            {/* Pixel Dojo Tiled Floor */}
            <div
              className="absolute inset-x-0 bottom-0 h-10 bg-slate-950/55 border-t-2 border-amber-400/65 pointer-events-none"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(to right, rgba(251,191,36,0.12) 0px, rgba(251,191,36,0.12) 16px, transparent 16px, transparent 32px)',
              }}
            />

            {/* Player Digimon */}
            <div
              className="absolute z-20 bottom-2 -translate-x-1/2 pointer-events-none transition-[left] duration-75 [image-rendering:pixelated]"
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
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border-2 border-amber-400/45 flex items-center justify-center">
              <Trophy className="w-8 h-8 text-amber-300" />
            </div>
            <div>
              <h4 className="font-chakra font-bold text-white text-2xl">
                Sparring Complete!
              </h4>
              <p className="text-xs font-chakra text-slate-300 mt-1 tabular-nums">
                Score {score} · Best Combo {bestCombo}x
              </p>
            </div>
            <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3 font-chakra tabular-nums text-xs">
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
              className="w-full min-h-[46px] bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-chakra font-bold text-sm rounded-xl cursor-pointer shadow-lg"
            >
              Claim Training Gains
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};
