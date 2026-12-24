import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { ArrowLeft, Anchor, Sparkles, Trophy, Waves, X } from 'lucide-react';
import { DigimonSpecies, DigitalFishingResult, PetState } from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';
import { PixelFishingBobber } from './PixelArcadeSprites';
import { PixelFishIcon } from './PixelItemIcons';
import { PixelStageBackdrop } from './PixelStageBackdrop';
import digitalLakeFishingBg from '../assets/images/digital_lake_fishing_bg_1797706065916.jpg';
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
  fish: number;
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
    meat: 0,
    fish: 1,
    bits: 16,
    shards: 0,
    cores: 0,
    tagline: 'Fresh Digi-Fish & Wild Berry haul!',
  },
  {
    name: 'Shellmon Kelp Bundle',
    rarity: 'common',
    points: 55,
    sirloin: 0,
    mushroom: 1,
    berry: 1,
    meat: 0,
    fish: 1,
    bits: 14,
    shards: 0,
    cores: 0,
    tagline: 'Fresh Digi-Fish, Mushrooms & Berries!',
  },
  {
    name: 'Seadramon Scale Trout',
    rarity: 'common',
    points: 75,
    sirloin: 0,
    mushroom: 0,
    berry: 0,
    meat: 0,
    fish: 2,
    bits: 22,
    shards: 1,
    cores: 0,
    tagline: '+2 Fresh Digi-Fish & +1 Data Shard!',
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
    fish: 2,
    bits: 36,
    shards: 1,
    cores: 0,
    tagline: 'Rare Catch! +2 Digi-Fish, Bento Loot & Shard!',
  },
  {
    name: 'Chrome Coelamon',
    rarity: 'legend',
    points: 185,
    sirloin: 1,
    mushroom: 0,
    berry: 1,
    meat: 1,
    fish: 3,
    bits: 48,
    shards: 2,
    cores: 0,
    tagline: 'Legendary Catch! +3 Digi-Fish & +2 Shards!',
  },
];

export const DigitalLakeFishingGame: React.FC<DigitalLakeFishingGameProps> = ({
  isOpen,
  onClose,
  pet,
  species,
  onComplete,
}) => {
  const goBack = useModalBack();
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
    fish: 0,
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
      fishGain: lootRef.current.fish,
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
      fish: 0,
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
      lootRef.current.fish += catchSpec.fish;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-3 sm:p-4 overflow-y-auto android-safe-modal">
      <div className="w-full max-w-xl bg-[#0d1626] border-2 border-cyan-400/70 rounded-2xl p-4 sm:p-5 shadow-[0_6px_0_rgba(2,6,23,0.9),0_0_32px_rgba(34,211,238,0.2)] relative my-auto space-y-4">
        <div className="flex items-start justify-between gap-2.5">
          <button
            type="button"
            onClick={() => goBack(() => {
              sound.playButton();
              onClose();
            })}
            aria-label="Back"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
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
            <div className="relative rounded-xl border-2 border-cyan-400/55 overflow-hidden p-4 sm:p-5 flex flex-col items-center text-center gap-3">
              <PixelStageBackdrop
                src={digitalLakeFishingBg}
                alt="File Island Digital Lake wooden pier"
                fallbackClassName="bg-gradient-to-b from-sky-900 to-cyan-950"
                scrimClassName="bg-slate-950/58"
              />
              <div className="relative z-20 [image-rendering:pixelated]">
                <DigimonSprite
                  species={species}
                  auraId={getActivePartnerAura(pet)}
                  isOverclocked={isXOverclockActive(pet)}
                  action="happy"
                  scale={2.0}
                />
              </div>
              <div className="relative z-20 space-y-1">
                <div className="font-pixel text-xs text-amber-300 tracking-wide drop-shadow-[0_2px_0_rgba(2,6,23,0.95)]">
                  HOW TO FISH
                </div>
                <p className="text-xs font-chakra text-slate-100 max-w-md leading-relaxed drop-shadow-[0_1px_2px_rgba(2,6,23,0.9)]">
                  1. Tap <strong className="text-cyan-300">Cast Line</strong> to drop your bobber.
                  <br />
                  2. Tap <strong className="text-amber-300">Hook Now!</strong> as soon as a fish bites.
                  <br />
                  3. Stop the marker inside the glowing center zone for{' '}
                  <strong className="text-emerald-300">Rare Fish + Shards</strong> &amp; the Sushi Bento!
                </p>
              </div>
              <div className="relative z-20 text-[10px] font-pixel text-amber-300 tabular-nums drop-shadow-[0_2px_0_rgba(2,6,23,0.95)]">
                BEST: {bestScore} PTS
              </div>
            </div>

            <button
              type="button"
              onClick={startGame}
              className="w-full min-h-[48px] rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-pixel text-xs border-2 border-cyan-200 shadow-[0_4px_0_#0e7490] active:translate-y-0.5 active:shadow-[0_2px_0_#0e7490] cursor-pointer transition-all whitespace-nowrap"
            >
              GRAB FISHING ROD ({FISHING_DURATION_SEC}S)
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
              className="relative h-56 rounded-xl overflow-hidden border-2 border-cyan-400/65 cursor-pointer select-none flex flex-col justify-between p-4"
            >
              <PixelStageBackdrop
                src={digitalLakeFishingBg}
                alt="File Island Digital Lake fishing cove"
                fallbackClassName="bg-gradient-to-b from-sky-900 via-cyan-900 to-slate-950"
                scrimClassName="bg-gradient-to-b from-slate-950/15 via-transparent to-slate-950/35"
              />
              <div className="relative z-20 flex items-center justify-between">
                <div className="scale-90 origin-left [image-rendering:pixelated] drop-shadow-[0_4px_0_rgba(2,6,23,0.55)]">
                  <DigimonSprite
                    species={species}
                    auraId={getActivePartnerAura(pet)}
                    isOverclocked={isXOverclockActive(pet)}
                    action={castPhase === 'caught' ? 'happy' : castPhase === 'reeling' ? 'attack_melee' : 'idle'}
                    scale={1.35}
                  />
                </div>
                <div className="text-right font-pixel">
                  <span
                    className={`inline-block px-2.5 py-1.5 rounded-sm border-2 text-[9px] shadow-[0_3px_0_rgba(2,6,23,0.85)] ${
                      castPhase === 'bite'
                        ? 'bg-amber-400 border-amber-100 text-slate-950 animate-bounce'
                        : castPhase === 'reeling'
                        ? 'bg-cyan-400 border-cyan-100 text-slate-950'
                        : castPhase === 'caught'
                        ? 'bg-emerald-400 border-emerald-100 text-slate-950'
                        : 'bg-[#071122]/90 text-cyan-200 border-cyan-400/60'
                    }`}
                  >
                    {castPhase === 'bite'
                      ? 'SPLASH! BITE!'
                      : castPhase === 'reeling'
                      ? 'REELING IN!'
                      : castPhase === 'waiting'
                      ? 'WATCHING...'
                      : castPhase === 'caught'
                      ? 'NICE CATCH!'
                      : 'READY TO CAST'}
                  </span>
                </div>
              </div>

              {/* Water & Pixel Bobber */}
              <div className="relative z-20 h-16 flex items-end justify-end pr-12 pb-1">
                {castPhase !== 'idle' && (
                  <div className="relative flex flex-col items-center">
                    {/* Pixel fishing line connecting from pier direction */}
                    <svg
                      viewBox="0 0 120 48"
                      className="w-28 h-12 absolute -left-24 -top-10 pointer-events-none opacity-80"
                      aria-hidden="true"
                    >
                      <line x1="0" y1="2" x2="108" y2="44" stroke="#f8fafc" strokeWidth="1.5" strokeDasharray="3 2" />
                    </svg>
                    {castPhase === 'waiting' && (
                      <div className="absolute -bottom-1 w-12 h-3 rounded-full border-2 border-cyan-200/75 animate-ping" />
                    )}
                    {castPhase === 'bite' && (
                      <div className="absolute -bottom-1.5 w-16 h-4 rounded-full border-2 border-amber-300 animate-ping" />
                    )}
                    <div
                      className={`transition-transform ${
                        castPhase === 'bite'
                          ? 'scale-125 -translate-y-1'
                          : castPhase === 'caught'
                          ? '-translate-y-6 scale-110'
                          : castPhase === 'waiting'
                          ? 'translate-y-0.5'
                          : ''
                      }`}
                    >
                      <PixelFishingBobber className="w-8 h-8" />
                    </div>
                  </div>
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
              className={`w-full min-h-[50px] rounded-lg border-2 font-pixel text-xs cursor-pointer active:translate-y-0.5 transition-all flex items-center justify-center gap-2 whitespace-nowrap ${
                castPhase === 'bite'
                  ? 'bg-amber-400 hover:bg-amber-300 border-amber-200 shadow-[0_4px_0_#92400e] active:shadow-[0_2px_0_#92400e] text-slate-950'
                  : castPhase === 'reeling'
                  ? 'bg-emerald-400 hover:bg-emerald-300 border-emerald-200 shadow-[0_4px_0_#065f46] active:shadow-[0_2px_0_#065f46] text-slate-950'
                  : 'bg-cyan-400 hover:bg-cyan-300 border-cyan-200 shadow-[0_4px_0_#0e7490] active:shadow-[0_2px_0_#0e7490] text-slate-950'
              }`}
            >
              <Anchor className="w-4 h-4" />
              <span>
                {castPhase === 'idle' || castPhase === 'caught'
                  ? 'CAST LINE'
                  : castPhase === 'waiting'
                  ? 'WAITING FOR BITE...'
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
                {(summary.fishGain ?? 0) > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-400/45 text-sky-200 inline-flex items-center gap-1">
                    <PixelFishIcon className="w-4 h-4" />
                    +{summary.fishGain} Digi-Fish
                  </span>
                )}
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
