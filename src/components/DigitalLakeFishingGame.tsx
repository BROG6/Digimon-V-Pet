import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Anchor, Sparkles, Trophy, Waves, X } from 'lucide-react';
import { DigimonSpecies, DigitalFishingResult, PetState } from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';
import { getActivePartnerAura } from '../utils/companionAddons';
import { isXOverclockActive } from '../utils/tamerExpansionEngine';
import { getAccountTitleAndDigidexPerks } from '../utils/tamerWave2Engine';
import { sound, triggerHaptic } from '../utils/audio';

interface DigitalLakeFishingGameProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  species?: DigimonSpecies;
  onComplete: (result: DigitalFishingResult) => void;
}

type CastPhase = 'idle' | 'waiting' | 'bite' | 'reeling' | 'caught';

interface CatchSpec {
  name: string;
  rarity: 'common' | 'rare' | 'legend';
  points: number;
  sirloin: number;
  mushroom: number;
  berry: number;
  meat: number;
  bits: number;
  shards: number;
  cores: number;
  tagline: string;
}

const FISHING_DURATION_SEC = 24;

const COMMON_CATCHES: CatchSpec[] = [
  {
    name: 'Digi-Carp',
    rarity: 'common',
    points: 60,
    sirloin: 0,
    mushroom: 0,
    berry: 1,
    meat: 1,
    bits: 16,
    shards: 0,
    cores: 0,
    tagline: 'Fresh Big Meat & Wild Berry haul!',
  },
  {
    name: 'Shellmon Kelp Bundle',
    rarity: 'common',
    points: 55,
    sirloin: 0,
    mushroom: 1,
    berry: 1,
    meat: 0,
    bits: 14,
    shards: 0,
    cores: 0,
    tagline: 'Foraged Digi-Mushrooms & Berries!',
  },
  {
    name: 'Seadramon Scale Trout',
    rarity: 'common',
    points: 75,
    sirloin: 1,
    mushroom: 0,
    berry: 0,
    meat: 0,
    bits: 22,
    shards: 1,
    cores: 0,
    tagline: 'Prime Sirloin + 1 Data Shard!',
  },
];

const RARE_CATCHES: CatchSpec[] = [
  {
    name: 'Golden Whamon Fin',
    rarity: 'rare',
    points: 145,
    sirloin: 1,
    mushroom: 1,
    berry: 1,
    meat: 0,
    bits: 36,
    shards: 1,
    cores: 0,
    tagline: 'Rare Catch! Full Bento Ingredients + Shard!',
  },
  {
    name: 'Chrome Coelamon',
    rarity: 'legend',
    points: 185,
    sirloin: 2,
    mushroom: 0,
    berry: 1,
    meat: 1,
    bits: 48,
    shards: 2,
    cores: 0,
    tagline: 'Legendary Catch! +2 Sirloin & +2 Shards!',
  },
];

export const DigitalLakeFishingGame: React.FC<DigitalLakeFishingGameProps> = ({
  isOpen,
  onClose,
  pet,
  species,
  onComplete,
}) => {
  const [screen, setScreen] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [timeLeft, setTimeLeft] = useState<number>(FISHING_DURATION_SEC);
  const [castPhase, setCastPhase] = useState<CastPhase>('idle');
  const [reelPos, setReelPos] = useState<number>(50);
  const [statusBanner, setStatusBanner] = useState<string>('Cast your line into Digital Lake!');
  const [summary, setSummary] = useState<DigitalFishingResult | null>(null);

  const scoreRef = useRef<number>(0);
  const catchesRef = useRef<number>(0);
  const rareCatchesRef = useRef<number>(0);
  const biggestRef = useRef<{ name: string; points: number }>({ name: 'Digi-Carp', points: 0 });
  const lootRef = useRef({
    sirloin: 0,
    mushroom: 0,
    berry: 0,
    meat: 0,
    bits: 0,
    shards: 0,
    cores: 0,
  });

  const castPhaseRef = useRef<CastPhase>('idle');
  const reelPosRef = useRef<number>(50);
  const reelDirRef = useRef<number>(1);
  const biteTimerRef = useRef<number | null>(null);
  const missTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const finishedRef = useRef<boolean>(false);

  const bestScore = pet.companionSystems?.fishingRecord?.bestScore ?? 0;

  const clearCastTimers = useCallback(() => {
    if (biteTimerRef.current !== null) {
      window.clearTimeout(biteTimerRef.current);
      biteTimerRef.current = null;
    }
    if (missTimerRef.current !== null) {
      window.clearTimeout(missTimerRef.current);
      missTimerRef.current = null;
    }
  }, []);

  const finishSession = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearCastTimers();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const totalScore = scoreRef.current;
    const bonusCore = totalScore >= 420 && lootRef.current.cores === 0 ? 1 : 0;
    const unlockedSecret =
      !pet.companionSystems?.fishingRecord?.unlockedSecretBento &&
      (rareCatchesRef.current >= 1 || catchesRef.current >= 2);

    const result: DigitalFishingResult = {
      score: totalScore,
      catches: catchesRef.current,
      rareCatches: rareCatchesRef.current,
      biggestCatchName: catchesRef.current > 0 ? biggestRef.current.name : 'None',
      sirloinGain: lootRef.current.sirloin,
      mushroomGain: lootRef.current.mushroom,
      berryGain: lootRef.current.berry,
      meatGain: lootRef.current.meat,
      bitsGain: Math.max(12, lootRef.current.bits),
      shardsGain: lootRef.current.shards,
      coresGain: lootRef.current.cores + bonusCore,
      unlockedSecretBento: unlockedSecret,
    };
    setSummary(result);
    setScreen('summary');
    sound.playSuccess();
    onComplete(result);
  }, [clearCastTimers, onComplete, pet.companionSystems?.fishingRecord?.unlockedSecretBento]);

  const startGame = () => {
    clearCastTimers();
    finishedRef.current = false;
    scoreRef.current = 0;
    catchesRef.current = 0;
    rareCatchesRef.current = 0;
    biggestRef.current = { name: 'Digi-Carp', points: 0 };
    lootRef.current = {
      sirloin: 0,
      mushroom: 0,
      berry: 0,
      meat: 0,
      bits: 0,
      shards: 0,
      cores: 0,
    };
    setTimeLeft(FISHING_DURATION_SEC);
    setCastPhase('idle');
    castPhaseRef.current = 'idle';
    setReelPos(50);
    reelPosRef.current = 50;
    setStatusBanner('Tap CAST LINE to drop your bobber!');
    setSummary(null);
    setScreen('playing');
    sound.playButton();
  };

  useEffect(() => {
    if (!isOpen) {
      clearCastTimers();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      setScreen('ready');
      return;
    }
  }, [isOpen, clearCastTimers]);

  useEffect(() => {
    if (!isOpen || screen !== 'playing') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          finishSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, screen, finishSession]);

  // Reel slider animation loop
  useEffect(() => {
    if (!isOpen || screen !== 'playing' || castPhase !== 'reeling') {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const speed = 138;
      let next = reelPosRef.current + reelDirRef.current * speed * dt;
      if (next >= 96) {
        next = 96;
        reelDirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        reelDirRef.current = 1;
      }
      reelPosRef.current = next;
      setReelPos(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isOpen, screen, castPhase]);

  const handleActionPress = () => {
    if (screen !== 'playing') return;
    const phase = castPhaseRef.current;

    if (phase === 'idle' || phase === 'caught') {
      clearCastTimers();
      castPhaseRef.current = 'waiting';
      setCastPhase('waiting');
      setStatusBanner('Bobber in the water... watch for ripples!');
      sound.playButton();

      const waitMs = 700 + Math.random() * 1100;
      biteTimerRef.current = window.setTimeout(() => {
        if (finishedRef.current || castPhaseRef.current !== 'waiting') return;
        castPhaseRef.current = 'bite';
        setCastPhase('bite');
        setStatusBanner('SPLASH! BITE ON THE LINE — HOOK NOW!');
        sound.playAlert();
        triggerHaptic('medium');

        missTimerRef.current = window.setTimeout(() => {
          if (finishedRef.current || castPhaseRef.current !== 'bite') return;
          castPhaseRef.current = 'idle';
          setCastPhase('idle');
          setStatusBanner('The fish slipped away! Cast again!');
        }, 1650);
      }, waitMs);
      return;
    }

    if (phase === 'waiting') {
      clearCastTimers();
      castPhaseRef.current = 'idle';
      setCastPhase('idle');
      setStatusBanner('Pulled too early! Wait for a BITE first.');
      sound.playAlert();
      return;
    }

    if (phase === 'bite') {
      clearCastTimers();
      reelPosRef.current = 15 + Math.random() * 20;
      reelDirRef.current = 1;
      setReelPos(reelPosRef.current);
      castPhaseRef.current = 'reeling';
      setCastPhase('reeling');
      setStatusBanner('Stop the marker inside the glowing center zone!');
      sound.playSuccess();
      return;
    }

    if (phase === 'reeling') {
      const pos = reelPosRef.current;
      const inSweetSpot = pos >= 34 && pos <= 66;
      const inGoldSpot = pos >= 44 && pos <= 56;

      if (!inSweetSpot) {
        castPhaseRef.current = 'idle';
        setCastPhase('idle');
        setStatusBanner('Line snapped! Aim inside the cyan sweet zone!');
        sound.playAlert();
        return;
      }

      const rareLuckBonus = getAccountTitleAndDigidexPerks(pet).rareFindLuckBonus;
      const rolledRare = inGoldSpot || (rareLuckBonus > 0 && Math.random() < rareLuckBonus);
      const catchSpec = rolledRare
        ? RARE_CATCHES[Math.floor(Math.random() * RARE_CATCHES.length)]
        : COMMON_CATCHES[Math.floor(Math.random() * COMMON_CATCHES.length)];

      catchesRef.current += 1;
      if (catchSpec.rarity !== 'common') {
        rareCatchesRef.current += 1;
      }
      scoreRef.current += catchSpec.points + (inGoldSpot ? 25 : 0);
      if (catchSpec.points > biggestRef.current.points) {
        biggestRef.current = { name: catchSpec.name, points: catchSpec.points };
      }
      lootRef.current.sirloin += catchSpec.sirloin;
      lootRef.current.mushroom += catchSpec.mushroom;
      lootRef.current.berry += catchSpec.berry;
      lootRef.current.meat += catchSpec.meat;
      lootRef.current.bits += catchSpec.bits;
      lootRef.current.shards += catchSpec.shards;

      castPhaseRef.current = 'caught';
      setCastPhase('caught');
      setStatusBanner(`Caught ${catchSpec.name}! ${catchSpec.tagline}`);
      sound.playSuccess();
      triggerHaptic(inGoldSpot ? 'heavy' : 'medium');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-xl bg-slate-900 border border-cyan-500/45 rounded-3xl p-4 sm:p-6 shadow-2xl relative my-auto space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-cyan-300 text-xs font-chakra font-bold">
              <Waves className="w-4 h-4 shrink-0" />
              <span>File Island Shoreline</span>
            </div>
            <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl mt-0.5">
              Digital Lake Fishing
            </h3>
            <p className="text-slate-400 text-xs font-chakra">
              Reel in Kitchen Bento ingredients, Bits, Data Shards, and rare aquatic trophies.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            aria-label="Close Digital Lake Fishing"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {screen === 'ready' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-gradient-to-b from-sky-950/80 to-cyan-950/70 border border-cyan-500/35 flex flex-col items-center text-center gap-3">
              <DigimonSprite
                species={species}
                auraId={getActivePartnerAura(pet)}
                isOverclocked={isXOverclockActive(pet)}
                action="happy"
                scale={2.0}
              />
              <div className="space-y-1">
                <div className="font-chakra font-bold text-white text-base">
                  How to Fish
                </div>
                <p className="text-xs font-chakra text-slate-300 max-w-md leading-relaxed">
                  1. Tap <strong className="text-cyan-300">Cast Line</strong> to drop your bobber.
                  <br />
                  2. Tap <strong className="text-amber-300">Hook Now!</strong> as soon as a fish bites.
                  <br />
                  3. Stop the reel bar inside the glowing center zone! Gold center catches yield{' '}
                  <strong className="text-emerald-300">Rare Fish + Shards</strong> and unlock a secret Sushi Bento!
                </p>
              </div>
              <div className="text-xs font-chakra text-amber-300 font-bold tabular-nums">
                Personal Best Score: {bestScore} pts
              </div>
            </div>

            <button
              type="button"
              onClick={startGame}
              className="w-full min-h-[48px] rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-chakra font-bold text-base cursor-pointer active:scale-95 transition-all"
            >
              Grab Fishing Rod ({FISHING_DURATION_SEC}s)
            </button>
          </div>
        )}

        {screen === 'playing' && (
          <div className="space-y-4">
            {/* Top HUD */}
            <div className="grid grid-cols-3 gap-2 text-center font-chakra">
              <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Time</div>
                <div className="text-lg font-black text-amber-300 tabular-nums">{timeLeft}s</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Catches</div>
                <div className="text-lg font-black text-cyan-300 tabular-nums">{catchesRef.current}</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Score</div>
                <div className="text-lg font-black text-emerald-300 tabular-nums">{scoreRef.current}</div>
              </div>
            </div>

            {/* Lake Scene */}
            <div
              onClick={handleActionPress}
              className="relative h-48 rounded-2xl overflow-hidden border border-cyan-500/40 bg-gradient-to-b from-sky-900 via-cyan-900 to-slate-950 cursor-pointer select-none flex flex-col justify-between p-4"
            >
              <div className="flex items-center justify-between">
                <div className="scale-90 origin-left">
                  <DigimonSprite
                    species={species}
                    auraId={getActivePartnerAura(pet)}
                    isOverclocked={isXOverclockActive(pet)}
                    action={castPhase === 'caught' ? 'happy' : castPhase === 'reeling' ? 'attack_melee' : 'idle'}
                    scale={1.35}
                  />
                </div>
                <div className="text-right font-chakra">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${
                      castPhase === 'bite'
                        ? 'bg-amber-400 text-slate-950 animate-bounce'
                        : castPhase === 'reeling'
                        ? 'bg-cyan-400 text-slate-950'
                        : castPhase === 'caught'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-slate-900/80 text-cyan-200 border border-cyan-500/35'
                    }`}
                  >
                    {castPhase === 'bite'
                      ? 'SPLASH! BITE!'
                      : castPhase === 'reeling'
                      ? 'REELING IN!'
                      : castPhase === 'waiting'
                      ? 'Watching...'
                      : castPhase === 'caught'
                      ? 'NICE CATCH!'
                      : 'Ready to Cast'}
                  </span>
                </div>
              </div>

              {/* Water & Bobber */}
              <div className="relative h-14 flex items-center justify-center">
                <div className="w-full h-1 bg-cyan-300/25 rounded-full" />
                {castPhase !== 'idle' && (
                  <div
                    className={`absolute w-5 h-5 rounded-full border-2 border-white shadow-lg transition-transform ${
                      castPhase === 'bite'
                        ? 'bg-amber-400 scale-125 animate-ping'
                        : castPhase === 'caught'
                        ? 'bg-emerald-400 -translate-y-4'
                        : 'bg-rose-500 animate-pulse'
                    }`}
                  />
                )}
              </div>
            </div>

            {/* Reel Tension Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-chakra">
                <span className="text-slate-300 font-semibold">{statusBanner}</span>
                {castPhase === 'reeling' && (
                  <span className="text-amber-300 font-bold">Gold Center = Rare!</span>
                )}
              </div>
              <div className="relative h-6 rounded-xl bg-slate-950 border border-slate-700 overflow-hidden">
                {/* Sweet spot */}
                <div
                  className="absolute top-0 bottom-0 bg-cyan-500/30 border-x border-cyan-400/60"
                  style={{ left: '34%', width: '32%' }}
                />
                {/* Gold center */}
                <div
                  className="absolute top-0 bottom-0 bg-amber-400/45 border-x border-amber-300"
                  style={{ left: '44%', width: '12%' }}
                />
                {/* Moving cursor */}
                <div
                  className="absolute top-0.5 bottom-0.5 w-2 rounded bg-white shadow-[0_0_8px_#fff]"
                  style={{ left: `calc(${reelPos}% - 4px)` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleActionPress}
              className={`w-full min-h-[50px] rounded-2xl font-chakra font-bold text-base cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-2 ${
                castPhase === 'bite'
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  : castPhase === 'reeling'
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                  : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
              }`}
            >
              <Anchor className="w-5 h-5" />
              <span>
                {castPhase === 'idle' || castPhase === 'caught'
                  ? 'Cast Line'
                  : castPhase === 'waiting'
                  ? 'Waiting for Bite...'
                  : castPhase === 'bite'
                  ? 'HOOK NOW!'
                  : 'REEL IN!'}
              </span>
            </button>
          </div>
        )}

        {screen === 'summary' && summary && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-950/90 border border-cyan-500/45 text-center space-y-2">
              <div className="flex items-center justify-center gap-1.5 text-amber-300 font-chakra font-bold text-sm">
                <Trophy className="w-4 h-4" />
                <span>Fishing Haul Complete!</span>
              </div>
              <div className="text-3xl font-black font-chakra text-white tabular-nums">
                {summary.score} pts
              </div>
              <p className="text-xs font-chakra text-slate-300">
                Catches: <strong>{summary.catches}</strong> · Rare/Legend: <strong>{summary.rareCatches}</strong> · Biggest: <strong className="text-cyan-300">{summary.biggestCatchName}</strong>
              </p>
              {summary.unlockedSecretBento && (
                <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs font-chakra font-bold flex items-center justify-center gap-1.5">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Unlocked Kitchen Recipe: Lakefront Sushi Platter!</span>
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-2 pt-2 text-xs font-chakra font-bold tabular-nums">
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-200">
                  +{summary.bitsGain} Bits
                </span>
                {summary.sirloinGain > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-400/40 text-rose-200">
                    +{summary.sirloinGain} Sirloin
                  </span>
                )}
                {summary.meatGain > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-orange-500/15 border border-orange-400/40 text-orange-200">
                    +{summary.meatGain} Big Meat
                  </span>
                )}
                {summary.mushroomGain > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200">
                    +{summary.mushroomGain} Mushroom
                  </span>
                )}
                {summary.berryGain > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-pink-500/15 border border-pink-400/40 text-pink-200">
                    +{summary.berryGain} Berry
                  </span>
                )}
                {summary.shardsGain > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-200">
                    +{summary.shardsGain} Shards
                  </span>
                )}
                {summary.coresGain > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-violet-500/20 border border-violet-400/50 text-violet-200">
                    +{summary.coresGain} Boss Core!
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={startGame}
                className="min-h-[44px] rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-chakra font-bold text-sm cursor-pointer"
              >
                Fish Again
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
