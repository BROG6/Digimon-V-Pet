import React, { useState, useEffect, useRef } from 'react';
import { useModalBack } from './ModalBackContext';
import { motion } from 'motion/react';
import { DigimonSpecies, DigimonStage, PetState, TrainingStatKey } from '../types/digimon';
import {
  ATTACK_ELEMENT_META,
  GYM_STATIONS,
  MAX_EQUIPPED_ATTACKS,
  MAX_PENDULUM_SHAKES,
  PENDULUM_DURATION_MS,
  PendulumTrainingOutcome,
  STAGE_ORDER_INDEX,
  TACTICAL_EFFECT_META,
  calculatePendulumTrainingOutcome,
  checkMoveEquipEligibility,
  formatMoveStageLabel,
  getEffectiveBattleStats,
  getEquippedBattleMoves,
  getLearnedTechniqueIds,
  getScaledMoveMpCost,
  getStationPreferenceMultiplier,
  getTechniquePoolForLine,
} from '../data/battleTechniques';
import { TRAINING_ENERGY_COST } from '../utils/carePacing';
import { getMaxEquippedAttacksForPet } from '../utils/digiChipsAndMastery';
import { DigimonSprite } from './DigimonSprite';
import { TrainingGymMap } from './TrainingGymMap';
import {
  PixelBlackboardProp,
  PixelBookPencilOverhead,
  PixelDustPuff,
  PixelGymFloor,
  PixelGymSignpost,
  PixelImpactSparks,
} from './PixelGymProps';
import {
  SpriteBoulderProp,
  SpriteImpactStar,
  SpritePunchingBagProp,
  SpriteRocketPunchMachine,
  SpriteTreadmillStation,
  SpriteWaterfallBackdrop,
  SpriteWoodDummyProp,
  TrainingRoomBackdrop,
} from './TrainingGymSprites';
import { sound, triggerHaptic } from '../utils/audio';
import { formatWeatherBonusTag, getRoomWeatherSpec, normalizeRoomWeather } from '../utils/roomWeather';
import {
  SKILL_SCROLL_BY_MOVE_ID,
  SKILL_SCROLL_MAP,
  applyMasteryToMove,
  getMoveMasteryInfo,
  getMoveUsageCount,
  getOwnedSkillScrollCounts,
} from '../utils/techniqueMastery';
import { ensurePartnerWish } from '../utils/companionAddons';
import { getTrainingBonusSummary } from '../utils/realWorldAwareness';
import { ArrowLeft, Dumbbell, X, Flame, Check, Lock, Swords, Activity, Smartphone, Sparkles, ScrollText, Heart } from 'lucide-react';

interface GymStationVisualProps {
  statKey: TrainingStatKey;
  species?: DigimonSpecies;
  isExecuting: boolean;
  hitState: 'idle' | 'critical' | 'weak';
  hitNonce: number;
  round: number;
  actionSprite: 'idle' | 'attack' | 'happy';
  roundResult: { text: string; isCrit: boolean } | null;
  roomWeather?: PetState['roomWeather'];
  hyperZone?: boolean;
  critStreak?: number;
  boulderPush?: number;
}

const STATION_SIGN_LABELS: Record<TrainingStatKey, string> = {
  hp: 'HP',
  mp: 'MP',
  offense: 'OFF',
  defense: 'DEF',
  speed: 'SPD',
  brains: 'BRN',
};

const GymStationVisual: React.FC<GymStationVisualProps> = ({
  statKey,
  species,
  isExecuting,
  hitState,
  hitNonce,
  round,
  actionSprite,
  roundResult,
  roomWeather,
  hyperZone = false,
  critStreak = 0,
  boulderPush = 0,
}) => {
  const weatherTheme = normalizeRoomWeather(roomWeather);
  return (
    <div
      className={`relative w-full h-56 rounded-2xl border-2 overflow-hidden flex items-end justify-center pb-4 px-4 select-none shadow-inner bg-slate-950 transition-all ${
        hyperZone
          ? 'border-amber-400 shadow-[0_0_24px_rgba(251,146,60,0.6)] ring-2 ring-orange-500/45'
          : 'border-emerald-700/60'
      }`}
    >
      {/* Authentic Digi-Gym Backdrop (Indoor Dojo / Outdoor Waterfall Clearing) */}
      <TrainingRoomBackdrop statKey={statKey} />

      {/* Subtle DigiRoom Weather Ambience in Gym */}
      {weatherTheme === 'sunny' && (
        <div className="absolute inset-0 bg-gradient-to-br from-amber-300/18 via-transparent to-transparent pointer-events-none z-[1]" />
      )}
      {weatherTheme === 'rainy' && (
        <div className="absolute inset-0 bg-sky-950/35 pointer-events-none z-[1]" />
      )}
      {weatherTheme === 'snowy' && (
        <div className="absolute inset-0 bg-cyan-100/15 shadow-[inset_0_0_24px_rgba(186,230,253,0.28)] pointer-events-none z-[1]" />
      )}

      {/* Gym Station Signpost planted firmly on the ground / indoor tile floor */}
      <div
        className={`absolute left-2.5 sm:left-3 z-[6] opacity-95 ${
          statKey === 'hp' || statKey === 'mp' ? 'bottom-[24px]' : 'bottom-[14px]'
        }`}
      >
        <PixelGymSignpost
          label={STATION_SIGN_LABELS[statKey]}
          indoor={statKey !== 'hp' && statKey !== 'mp'}
        />
      </div>

      {/* Top Left Round HUD */}
      <div className="absolute top-2.5 left-3 flex items-center gap-1.5 z-30">
        <div className="px-2.5 py-1 rounded-lg bg-slate-950/85 border border-slate-700/80 font-pixel text-[9px] text-amber-300">
          ROUND {round}/3
        </div>
        {hyperZone ? (
          <div className="px-2 py-1 rounded-lg bg-gradient-to-r from-orange-500 to-amber-400 border border-yellow-200 font-pixel text-[8px] text-slate-950 font-bold flex items-center gap-1 animate-pulse shadow-lg">
            <Flame className="w-3 h-3 fill-slate-950" />
            <span>HYPER x{critStreak}</span>
          </div>
        ) : critStreak > 0 ? (
          <div className="px-2 py-1 rounded-lg bg-slate-950/85 border border-orange-500/45 font-pixel text-[8px] text-orange-300">
            STREAK {critStreak}/3
          </div>
        ) : null}
      </div>

      {/* Round Result Popup (CRITICAL!! / NICE HIT) */}
      {roundResult && (
        <motion.div
          key={`res-${hitNonce}-${round}`}
          initial={{ y: 8, opacity: 0, scale: 0.85 }}
          animate={{ y: -4, opacity: 1, scale: 1 }}
          className={`absolute top-2.5 right-3 z-30 font-pixel text-[10px] px-2.5 py-1 rounded-lg border shadow-lg ${
            roundResult.isCrit
              ? 'bg-amber-400 text-slate-950 border-amber-200 font-bold'
              : 'bg-slate-900 text-slate-200 border-slate-600'
          }`}
        >
          {roundResult.text}
        </motion.div>
      )}

      {/* Outdoor HP uses pixel dirt floor with grass; indoor dojo stations show the background's smooth shiny tiles directly */}
      {statKey === 'hp' && <PixelGymFloor showGrassTrim />}

      {/* Full-bleed MP Waterfall Mountain Backdrop rising directly from bottom edge */}
      {statKey === 'mp' && <SpriteWaterfallBackdrop isExecuting={isExecuting} />}

      {/* Screen-flash pulse on Critical Impact */}
      {isExecuting && hitState === 'critical' && (
        <motion.div
          key={`flash-${hitNonce}`}
          initial={{ opacity: 0.35 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          className="absolute inset-0 bg-amber-200 pointer-events-none z-20"
        />
      )}

      {/* 1. HP: HEAVY BOULDER PUSH (Traning_Out_Rock) */}
      {statKey === 'hp' && (() => {
        const clampedPush = Math.max(0, Math.min(100, boulderPush));
        const isLaunchedOffScreen = clampedPush >= 100;
        const rowLeftPct = isLaunchedOffScreen
          ? 60
          : 42 + (Math.min(82, clampedPush) / 82) * 34;
        const trailWidthPct = isLaunchedOffScreen
          ? 64
          : Math.max(0, (Math.min(82, clampedPush) / 82) * 38);

        return (
          <div className="relative w-full h-full flex items-end z-10">
            {/* Scraped dirt trail showing cumulative boulder push distance */}
            {clampedPush > 0 && (
              <motion.div
                initial={{ opacity: 0, width: '0%' }}
                animate={{ opacity: 1, width: `${trailWidthPct}%` }}
                transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                className="absolute bottom-1 left-[44%] h-2 rounded-full bg-stone-950/45 border-b border-amber-200/15 pointer-events-none z-0"
              />
            )}

            <motion.div
              initial={{ left: '42%', x: '-50%' }}
              animate={{ left: `${rowLeftPct}%`, x: '-50%' }}
              transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
              className="absolute bottom-0 inline-flex items-end gap-1 z-10"
            >
              <motion.div
                key={`boulder-mon-${hitNonce}`}
                animate={
                  isExecuting
                    ? isLaunchedOffScreen
                      ? { x: [0, 18, 8] }
                      : hitState === 'critical'
                      ? { x: [0, 14, 0] }
                      : { x: [0, 7, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.56, ease: 'easeOut' }}
                className="relative flex flex-col items-center shrink-0"
              >
                {isExecuting && <PixelDustPuff nonce={hitNonce} direction="left" className="absolute -left-5 bottom-1" />}
                <DigimonSprite
                  species={species}
                  action={isExecuting ? 'attack' : actionSprite}
                  facing="right"
                  scale={1.06}
                />
                <div className="w-14 h-2.5 -mt-1.5 rounded-full bg-black/45 blur-[1px]" />
              </motion.div>

              <motion.div
                initial={{ x: 0, rotate: 0 }}
                animate={{
                  x: isLaunchedOffScreen ? 380 : 0,
                  rotate: isLaunchedOffScreen ? 8 : 0,
                }}
                transition={{
                  duration: isLaunchedOffScreen ? 0.72 : 0.45,
                  ease: isLaunchedOffScreen ? [0.22, 1, 0.36, 1] : 'easeOut',
                }}
                className="relative flex flex-col items-center shrink-0"
              >
                <SpriteBoulderProp
                  cracked={isExecuting && hitState === 'critical'}
                  isExecuting={isExecuting}
                  hitNonce={hitNonce}
                />
                <div className="w-24 h-2.5 -mt-1 rounded-full bg-black/50 blur-[1px]" />
              </motion.div>
            </motion.div>
          </div>
        );
      })()}

      {/* 2. MP: WATERFALL MEDITATION (Traning_Out_Falls + Fx_Traning_Falls_Water) */}
      {statKey === 'mp' && (
        <div className="relative w-full h-full flex items-end justify-center z-10">

          <motion.div
            animate={
              isExecuting
                ? { y: [0, -4, 0], scale: [1, 1.05, 1] }
                : { y: [0, -1.5, 0] }
            }
            transition={{ repeat: Infinity, duration: isExecuting ? 0.5 : 2.0, ease: 'easeInOut' }}
            className="relative z-20 flex flex-col items-center mb-0.5"
          >
            {isExecuting && (
              <>
                <PixelImpactSparks nonce={hitNonce} variant="cyan" className="absolute -top-3 left-1/2 -translate-x-1/2 z-30" />
                <motion.div
                  initial={{ opacity: 0.4, scale: 0.85 }}
                  animate={{ opacity: [0.85, 0.2, 0.85], scale: [0.95, 1.3, 1] }}
                  transition={{ repeat: Infinity, duration: 0.65 }}
                  className="absolute -inset-3 rounded-full border-2 border-cyan-300/80 shadow-[0_0_14px_rgba(34,211,238,0.65)] pointer-events-none"
                />
              </>
            )}
            <DigimonSprite
              species={species}
              action={isExecuting ? 'happy' : 'sit'}
              facing="right"
              scale={1.06}
            />
            <svg
              viewBox="0 0 28 8"
              shapeRendering="crispEdges"
              className="w-14 h-4 -mt-2 pointer-events-none"
              style={{ imageRendering: 'pixelated' }}
              aria-hidden="true"
            >
              <rect x="6" y="1" width="16" height="1" fill="#0d3550" opacity="0.55" />
              <rect x="3" y="2" width="22" height="3" fill="#0d3550" opacity="0.6" />
              <rect x="6" y="5" width="16" height="1" fill="#0d3550" opacity="0.55" />
            </svg>
          </motion.div>
        </div>
      )}

      {/* 3. OFFENSE: DIGITAL-CREST HEAVY BAG + DOJO POST (Traning_SandBack + Traning_Out_Arts) */}
      {statKey === 'offense' && (
        <div className="relative w-full h-full flex items-end justify-center gap-3 z-10">
          <motion.div
            key={`bag-mon-${hitNonce}`}
            animate={
              isExecuting
                ? { x: [0, 30, -4, 0] }
                : { x: 0 }
            }
            transition={{ duration: 0.48, ease: 'easeOut' }}
            className="relative flex flex-col items-center"
          >
            {isExecuting && <PixelDustPuff nonce={hitNonce} direction="left" className="absolute -left-4 bottom-1" />}
            <DigimonSprite
              species={species}
              action={isExecuting ? 'attack' : actionSprite}
              facing="right"
              scale={1.06}
            />
            <div className="w-14 h-2.5 -mt-1.5 rounded-full bg-black/45 blur-[1px]" />
          </motion.div>

          <SpritePunchingBagProp
            isExecuting={isExecuting}
            hitState={hitState}
            hitNonce={hitNonce}
          />

          <div className="hidden sm:flex flex-col items-center ml-2 opacity-90">
            <SpriteWoodDummyProp />
            <div className="w-12 h-2 -mt-1 rounded-full bg-black/45 blur-[1px]" />
          </div>
        </div>
      )}

      {/* 4. DEFENSE: ROCKET-FIST CANNON LAUNCHER (Traning_Punch) */}
      {statKey === 'defense' && (
        <div className="relative w-full h-full flex items-end justify-center gap-4 z-10">
          <motion.div
            key={`def-mon-${hitNonce}`}
            animate={
              isExecuting
                ? hitState === 'critical'
                  ? { x: [0, -6, 2, 0] }
                  : { x: [0, -14, 0] }
                : { x: 0 }
            }
            transition={{ duration: 0.42, delay: 0.14 }}
            className="relative flex flex-col items-center"
          >
            <DigimonSprite
              species={species}
              action={actionSprite}
              facing="right"
              scale={1.06}
            />
            <div className="w-14 h-2.5 -mt-1.5 rounded-full bg-black/45 blur-[1px]" />
            {isExecuting && (
              <SpriteImpactStar
                nonce={hitNonce}
                className="absolute -right-6 top-1 z-30"
              />
            )}
          </motion.div>

          <div className="relative flex flex-col items-end mb-1">
            <SpriteRocketPunchMachine
              isFiring={isExecuting}
              hitState={hitState}
              hitNonce={hitNonce}
            />
            <div className="w-20 h-2.5 -mt-1 rounded-full bg-black/50 blur-[1px]" />
          </div>
        </div>
      )}

      {/* 5. SPEED: CYBER TREADMILL SPRINT (Traning_Run_Front + Fx_Traning_Run_Rush) */}
      {statKey === 'speed' && (
        <SpriteTreadmillStation
          isExecuting={isExecuting}
          hitState={hitState}
          hitNonce={hitNonce}
        >
          <DigimonSprite
            species={species}
            action={isExecuting ? 'walk' : actionSprite}
            facing="right"
            scale={1.02}
          />
          <div className="w-12 h-2 -mt-1.5 rounded-full bg-black/55 blur-[1px]" />
        </SpriteTreadmillStation>
      )}

      {/* 6. BRAINS: GREEN GYM BLACKBOARD + OVERHEAD BOOK & PENCIL */}
      {statKey === 'brains' && (
        <div className="relative w-full h-full flex items-end justify-center gap-3 sm:gap-4 z-10">
          <div className="relative flex flex-col items-center">
            <PixelBlackboardProp className="w-36 sm:w-40 h-auto" />
            <div className="w-32 h-2.5 -mt-1 rounded-full bg-black/50 blur-[1px]" />
          </div>

          <div className="relative flex flex-col items-center">
            <motion.div
              animate={
                isExecuting
                  ? { y: [-2, -6, -2] }
                  : { y: [0, -2, 0] }
              }
              transition={{ repeat: Infinity, duration: isExecuting ? 0.45 : 1.8 }}
              className="mb-1"
            >
              <PixelBookPencilOverhead isExecuting={isExecuting} />
            </motion.div>

            {isExecuting && hitState === 'critical' && (
              <PixelImpactSparks nonce={hitNonce} variant="cyan" className="absolute -top-6 right-0 z-30" />
            )}

            <DigimonSprite
              species={species}
              action={isExecuting ? 'happy' : 'idle'}
              facing="left"
              scale={1.04}
            />
            <div className="w-14 h-2.5 -mt-1.5 rounded-full bg-black/45 blur-[1px]" />
          </div>
        </div>
      )}
    </div>
  );
};

interface TrainingArenaProps {
  pet: PetState;
  species?: DigimonSpecies;
  isOpen: boolean;
  onClose: () => void;
  onTrainingComplete: (success: boolean, statKey: TrainingStatKey, hits: number, hyperZoneBoost?: boolean) => void;
  onPendulumTrainingComplete?: (outcome: PendulumTrainingOutcome) => void;
  onToggleEquipAttack?: (moveId: string) => void;
  onUseSkillScroll?: (scrollId: string) => void;
}

export const TrainingArena: React.FC<TrainingArenaProps> = ({
  pet,
  species,
  isOpen,
  onClose,
  onTrainingComplete,
  onPendulumTrainingComplete,
  onToggleEquipAttack,
  onUseSkillScroll,
}) => {
  const goBack = useModalBack();
  const [activeTab, setActiveTab] = useState<'menu' | 'punch' | 'pendulum' | 'moves'>('menu');
  const [stationViewMode, setStationViewMode] = useState<'map' | 'list'>('map');
  const [selectedStat, setSelectedStat] = useState<TrainingStatKey>('offense');
  const [meterVal, setMeterVal] = useState<number>(0);
  const [round, setRound] = useState<number>(1);
  const [hits, setHits] = useState<number>(0);
  const [critStreak, setCritStreak] = useState<number>(0);
  const [isPunching, setIsPunching] = useState<boolean>(false);
  const [actionSprite, setActionSprite] = useState<'idle' | 'attack' | 'happy'>('idle');
  const [roundResult, setRoundResult] = useState<{ text: string; isCrit: boolean } | null>(null);
  const [bagHitState, setBagHitState] = useState<'idle' | 'critical' | 'weak'>('idle');
  const [bagHitNonce, setBagHitNonce] = useState<number>(0);
  const [boulderPush, setBoulderPush] = useState<number>(0);
  const meterDirectionRef = useRef<number>(1);
  const meterLoopRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);

  // Pendulum Shake Training State
  const [pendulumPhase, setPendulumPhase] = useState<'ready' | 'shaking' | 'result'>('ready');
  const [pendulumShakes, setPendulumShakes] = useState<number>(0);
  const [pendulumTimeLeftMs, setPendulumTimeLeftMs] = useState<number>(PENDULUM_DURATION_MS);
  const [pendulumResult, setPendulumResult] = useState<PendulumTrainingOutcome | null>(null);
  const [pendulumSwingNonce, setPendulumSwingNonce] = useState<number>(0);
  const pendulumShakesRef = useRef<number>(0);
  const pendulumFinishedRef = useRef<boolean>(false);
  const pendulumStartRef = useRef<number>(0);
  const pendulumRafRef = useRef<number | null>(null);
  const lastAccelRef = useRef<{ x: number; y: number; z: number } | null>(null);
  const lastMotionAtRef = useRef<number>(0);

  const petRef = useRef(pet);
  petRef.current = pet;
  const speciesRef = useRef(species);
  speciesRef.current = species;
  const onPendulumCompleteRef = useRef(onPendulumTrainingComplete);
  onPendulumCompleteRef.current = onPendulumTrainingComplete;

  const clearTrainingTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    if (pendulumRafRef.current) {
      cancelAnimationFrame(pendulumRafRef.current);
      pendulumRafRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTrainingTimers();
  }, []);

  useEffect(() => {
    if (isOpen) {
      setActiveTab('menu');
      setStationViewMode('map');
      setCritStreak(0);
      setPendulumPhase('ready');
      setPendulumShakes(0);
      setPendulumTimeLeftMs(PENDULUM_DURATION_MS);
      setPendulumResult(null);
      pendulumShakesRef.current = 0;
      pendulumFinishedRef.current = false;
    } else {
      clearTrainingTimers();
    }
  }, [isOpen]);

  // Meter oscillation with delta-time normalization
  useEffect(() => {
    if (activeTab !== 'punch' || isPunching || round > 3) return;

    let lastTime = performance.now();

    const animateMeter = (timestamp: number) => {
      const deltaMs = Math.min(50, Math.max(8, timestamp - lastTime));
      lastTime = timestamp;
      const step = (deltaMs / 16.667) * 4.2;

      setMeterVal((prev) => {
        let next = prev + meterDirectionRef.current * step;
        if (next >= 100) {
          next = 100;
          meterDirectionRef.current = -1;
        } else if (next <= 0) {
          next = 0;
          meterDirectionRef.current = 1;
        }
        return next;
      });
      meterLoopRef.current = requestAnimationFrame(animateMeter);
    };

    meterLoopRef.current = requestAnimationFrame(animateMeter);
    return () => {
      if (meterLoopRef.current) cancelAnimationFrame(meterLoopRef.current);
    };
  }, [activeTab, isPunching, round]);

  const hasEnoughEnergy = pet.energy >= TRAINING_ENERGY_COST;

  const handleStartStationTraining = (statKey: TrainingStatKey) => {
    if (pet.energy < TRAINING_ENERGY_COST) {
      sound.playAlert();
      return;
    }
    clearTrainingTimers();
    sound.playButton();
    setSelectedStat(statKey);
    setRound(1);
    setHits(0);
    setMeterVal(0);
    setRoundResult(null);
    setIsPunching(false);
    setActionSprite('idle');
    setBagHitState('idle');
    setBoulderPush(0);
    setActiveTab('punch');
  };

  const handleExecutePunch = () => {
    if (isPunching) return;
    clearTrainingTimers();
    setIsPunching(true);
    if (selectedStat === 'mp' || selectedStat === 'brains') {
      sound.playButton();
    } else {
      sound.playPunch();
    }
    setActionSprite('attack');

    const isSuccess = meterVal >= 75;
    const nextHits = hits + (isSuccess ? 1 : 0);
    const nextCritStreak = isSuccess ? critStreak + 1 : 0;
    const reachedHyperZone = nextCritStreak >= 3;
    setCritStreak(nextCritStreak);

    if (selectedStat === 'hp') {
      if (nextHits >= 3) {
        setBoulderPush(100);
      } else {
        const gain = isSuccess
          ? 29 + Math.round(((meterVal - 75) / 25) * 5)
          : Math.max(4, Math.round((meterVal / 75) * 14));
        setBoulderPush((prev) => Math.min(82, prev + gain));
      }
    }

    if (isSuccess) {
      if (reachedHyperZone) {
        sound.playArcadeSuccess();
        triggerHaptic('heavy');
      } else {
        sound.playBlast();
      }
      setHits(nextHits);
      const launchedOffScreen = selectedStat === 'hp' && nextHits >= 3;
      setRoundResult({
        text: launchedOffScreen
          ? 'KNOCKED OFF SCREEN!'
          : reachedHyperZone
          ? `HYPER ZONE!! x${nextCritStreak}`
          : 'GREAT TIMING! +1',
        isCrit: true,
      });
      setBagHitState('critical');
    } else {
      setRoundResult({ text: 'GLANCING HIT', isCrit: false });
      setBagHitState('weak');
    }
    setBagHitNonce((n) => n + 1);

    const animDurationMs = selectedStat === 'speed' ? 1380 : 950;
    const tRound = window.setTimeout(() => {
      setActionSprite('idle');
      setBagHitState('idle');
      if (round < 3) {
        setRound((r) => r + 1);
        setIsPunching(false);
        setRoundResult(null);
      } else {
        const totalSuccess = nextHits >= 2;
        if (totalSuccess) {
          sound.playVictory();
          setActionSprite('happy');
        }
        const tDone = window.setTimeout(() => {
          onTrainingComplete(totalSuccess, selectedStat, nextHits, reachedHyperZone);
          setActiveTab('menu');
        }, 650);
        timersRef.current.push(tDone);
      }
    }, animDurationMs);
    timersRef.current.push(tRound);
  };

  const registerPendulumShake = () => {
    if (pendulumFinishedRef.current) return;
    if (pendulumShakesRef.current >= MAX_PENDULUM_SHAKES) {
      setPendulumSwingNonce((n) => n + 1);
      return;
    }
    const next = pendulumShakesRef.current + 1;
    pendulumShakesRef.current = next;
    setPendulumShakes(next);
    setPendulumSwingNonce((n) => n + 1);
    if (next === MAX_PENDULUM_SHAKES) {
      sound.playBlast();
      triggerHaptic('medium');
    } else {
      sound.playButton();
      triggerHaptic('light');
    }
  };

  const handleStartPendulum = async () => {
    if (petRef.current.energy < TRAINING_ENERGY_COST) {
      sound.playAlert();
      return;
    }

    // Request iOS 13+ DeviceMotion permission inside direct tap gesture when required
    try {
      const motionCtor = window.DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      } | undefined;
      if (motionCtor && typeof motionCtor.requestPermission === 'function') {
        await motionCtor.requestPermission();
      }
    } catch {
      // Fall back smoothly to manual SHAKE button / Spacebar
    }

    sound.playButton();
    pendulumShakesRef.current = 0;
    pendulumFinishedRef.current = false;
    pendulumStartRef.current = performance.now();
    lastAccelRef.current = null;
    lastMotionAtRef.current = 0;
    setPendulumShakes(0);
    setPendulumTimeLeftMs(PENDULUM_DURATION_MS);
    setPendulumResult(null);
    setPendulumSwingNonce(0);
    setPendulumPhase('shaking');
  };

  // Active Pendulum countdown + DeviceMotion + Spacebar listeners
  useEffect(() => {
    if (!isOpen || activeTab !== 'pendulum' || pendulumPhase !== 'shaking') return;

    const finishSession = () => {
      if (pendulumFinishedRef.current) return;
      pendulumFinishedRef.current = true;
      if (pendulumRafRef.current) {
        cancelAnimationFrame(pendulumRafRef.current);
        pendulumRafRef.current = null;
      }
      const outcome = calculatePendulumTrainingOutcome(
        petRef.current,
        speciesRef.current,
        pendulumShakesRef.current
      );
      sound.playVictory();
      triggerHaptic('success');
      setPendulumTimeLeftMs(0);
      setPendulumResult(outcome);
      setPendulumPhase('result');
      onPendulumCompleteRef.current?.(outcome);
    };

    const tick = (now: number) => {
      const elapsed = now - pendulumStartRef.current;
      const remaining = Math.max(0, PENDULUM_DURATION_MS - elapsed);
      setPendulumTimeLeftMs(remaining);
      if (remaining <= 0) {
        finishSession();
        return;
      }
      pendulumRafRef.current = requestAnimationFrame(tick);
    };
    pendulumRafRef.current = requestAnimationFrame(tick);

    const handleDeviceMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc) return;
      const x = acc.x ?? 0;
      const y = acc.y ?? 0;
      const z = acc.z ?? 0;
      const prev = lastAccelRef.current;
      lastAccelRef.current = { x, y, z };
      if (!prev) return;

      const delta = Math.abs(x - prev.x) + Math.abs(y - prev.y) + Math.abs(z - prev.z);
      const now = performance.now();
      if (delta >= 14 && now - lastMotionAtRef.current >= 115) {
        lastMotionAtRef.current = now;
        registerPendulumShake();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !event.repeat) {
        event.preventDefault();
        registerPendulumShake();
      }
    };

    window.addEventListener('devicemotion', handleDeviceMotion);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (pendulumRafRef.current) {
        cancelAnimationFrame(pendulumRafRef.current);
        pendulumRafRef.current = null;
      }
      window.removeEventListener('devicemotion', handleDeviceMotion);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, activeTab, pendulumPhase]);

  if (!isOpen) return null;

  const stats = getEffectiveBattleStats(pet, species);
  const maxEquippedAttacks = getMaxEquippedAttacksForPet(pet);
  const linePool = getTechniquePoolForLine(pet, species);
  const learnedIds = getLearnedTechniqueIds(pet, species);
  const equippedMoves = getEquippedBattleMoves(pet, species);
  const equippedIds = new Set(equippedMoves.map((m) => m.id));
  const activeStation = GYM_STATIONS.find((s) => s.id === selectedStat) || GYM_STATIONS[2];
  const activeWeatherSpec = getRoomWeatherSpec(pet.roomWeather);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/88 backdrop-blur-md android-safe-modal">
      <div className="relative w-full max-w-xl bg-slate-900 border border-cyan-500/45 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => goBack(() => {
                clearTrainingTimers();
                onClose();
              })}
              className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h3 className="font-chakra font-bold text-white text-lg truncate">
                Digi-Training Gym
              </h3>
              <p className="text-slate-400 text-xs truncate">
                6 Core Stats · Brains Unlocks Techniques (Max {maxEquippedAttacks} Equipped)
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              clearTrainingTimers();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close Training Gym"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 6 Core Stat Strip */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 my-3 p-2.5 bg-slate-950/85 rounded-2xl border border-slate-800 text-center tabular-nums">
          <div>
            <div className="text-[10px] text-slate-400 font-chakra">HP</div>
            <div className="text-emerald-300 font-chakra font-bold text-sm">{stats.maxHp}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-chakra">MP</div>
            <div className="text-cyan-300 font-chakra font-bold text-sm">{stats.maxMp}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-chakra">Offense</div>
            <div className="text-rose-300 font-chakra font-bold text-sm">{stats.offense}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-chakra">Defense</div>
            <div className="text-sky-300 font-chakra font-bold text-sm">{stats.defense}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-chakra">Speed</div>
            <div className="text-amber-300 font-chakra font-bold text-sm">{stats.speed}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-chakra">Brains</div>
            <div className="text-violet-300 font-chakra font-bold text-sm">{stats.brains}</div>
          </div>
        </div>

        {/* Sub-navigation Tabs (Stations vs Pendulum Shake vs Technique Loadout) */}
        {activeTab !== 'punch' && !(activeTab === 'pendulum' && pendulumPhase === 'shaking') && (
          <div className="flex items-center gap-1.5 p-1 bg-slate-950/90 border border-slate-800 rounded-xl mb-3">
            <button
              onClick={() => {
                sound.playButton();
                setActiveTab('menu');
              }}
              className={`flex-1 min-h-[40px] rounded-lg font-chakra text-xs font-bold transition-colors cursor-pointer whitespace-nowrap px-2 ${
                activeTab === 'menu'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Gym Stations
            </button>
            <button
              onClick={() => {
                sound.playButton();
                setPendulumPhase('ready');
                setPendulumShakes(0);
                setPendulumResult(null);
                setActiveTab('pendulum');
              }}
              className={`flex-1 min-h-[40px] rounded-lg font-chakra text-xs font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 px-2 ${
                activeTab === 'pendulum'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Pendulum</span>
            </button>
            <button
              onClick={() => {
                sound.playButton();
                setActiveTab('moves');
              }}
              className={`flex-1 min-h-[40px] rounded-lg font-chakra text-xs font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 px-2 ${
                activeTab === 'moves'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>Loadout ({equippedMoves.length}/{maxEquippedAttacks})</span>
            </button>
          </div>
        )}

        {/* VIEW 1: 6 GYM STATIONS + MEAT CATCH */}
        {activeTab === 'menu' && (
          <div className="space-y-3">
            {/* Training Energy Strip */}
            <div
              className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-chakra ${
                hasEnoughEnergy
                  ? 'bg-slate-950/85 border-cyan-500/35 text-cyan-200'
                  : 'bg-rose-950/55 border-rose-500/50 text-rose-200'
              }`}
            >
              <span className="font-semibold">
                {hasEnoughEnergy
                  ? `⚡ Energy: ${pet.energy}/100 · -${TRAINING_ENERGY_COST} Energy per session`
                  : `⚡ Low Energy (${pet.energy}/100) — Need ${TRAINING_ENERGY_COST} Energy! Rest or wait for passive regen.`}
              </span>
              <span className="text-[11px] opacity-80 shrink-0 tabular-nums">
                +1 / 2m awake
              </span>
            </div>

            {/* Active Birthday & Partner Trust Training Multipliers */}
            {(() => {
              const trainBonus = getTrainingBonusSummary(pet);
              if (!trainBonus.isBirthday && trainBonus.trust.tier === 'friendly') return null;
              return (
                <div className="space-y-1.5">
                  {trainBonus.isBirthday && (
                    <div className="px-3 py-2 rounded-xl border bg-gradient-to-r from-amber-500/20 via-pink-500/20 to-cyan-500/20 border-amber-400/55 flex items-center justify-between gap-2 text-xs font-chakra text-amber-100">
                      <span className="font-bold">🎂 Happy Birthday, {pet.playerName?.trim() || 'Tamer'}!</span>
                      <span className="text-[11px] font-bold text-amber-300 shrink-0">+35% Training XP Today</span>
                    </div>
                  )}
                  {trainBonus.trust.tier !== 'friendly' && (
                    <div
                      className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-chakra ${trainBonus.trust.accentClass}`}
                    >
                      <span className="font-bold">
                        {trainBonus.trust.emoji} Mood: {trainBonus.trust.label}
                      </span>
                      <span className="text-[11px] font-bold shrink-0">
                        {trainBonus.trust.tier === 'best_friend'
                          ? '+20% Gains · 100% Obey'
                          : trainBonus.trust.tier === 'wary'
                          ? '-15% Effort · 84% Obey'
                          : '-30% Effort · 70% Obey'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Active DigiRoom Weather Modifier Banner */}
            <div
              className={`px-3 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs font-chakra ${activeWeatherSpec.badgeClasses}`}
            >
              <span className="font-bold flex items-center gap-1.5">
                <span>{activeWeatherSpec.icon}</span>
                <span>Room Weather: {activeWeatherSpec.label}</span>
              </span>
              <span className="text-[11px] font-semibold">
                {activeWeatherSpec.trainingEffectLabel} · {activeWeatherSpec.happinessEffectLabel.split('·')[1]?.trim() || activeWeatherSpec.happinessEffectLabel}
              </span>
            </div>

            {(() => {
              const wish = ensurePartnerWish(pet);
              if (wish.claimed) return null;
              return (
                <div className="px-3 py-2 rounded-xl border bg-pink-950/35 border-pink-500/35 flex items-center justify-between gap-2 text-xs font-chakra text-pink-100">
                  <span className="flex items-center gap-1.5 min-w-0 truncate">
                    <Heart className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                    <span className="truncate">
                      <strong>Partner Wish:</strong> {wish.title}
                    </span>
                  </span>
                  <span className="text-[11px] font-bold text-pink-300 shrink-0 tabular-nums">
                    {wish.progress}/{wish.target}
                  </span>
                </div>
              );
            })()}

            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="font-chakra font-bold text-xs uppercase tracking-wider text-emerald-300">
                {stationViewMode === 'map' ? 'Green Gym Map' : 'Training Stations'}
              </span>
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-950 border border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setStationViewMode('map');
                  }}
                  className={`px-2.5 py-1 rounded-md font-chakra font-bold text-[11px] transition-colors cursor-pointer ${
                    stationViewMode === 'map'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Map
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setStationViewMode('list');
                  }}
                  className={`px-2.5 py-1 rounded-md font-chakra font-bold text-[11px] transition-colors cursor-pointer ${
                    stationViewMode === 'list'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  List
                </button>
              </div>
            </div>

            {stationViewMode === 'map' ? (
              <TrainingGymMap
                species={species}
                partnerName={species?.name || 'Your partner'}
                roomWeather={pet.roomWeather}
                hasEnoughEnergy={hasEnoughEnergy}
                onSelectStation={handleStartStationTraining}
              />
            ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {GYM_STATIONS.map((station) => {
                const pref = getStationPreferenceMultiplier(station.id, species);
                const weatherTag = formatWeatherBonusTag(pet.roomWeather, station.id);
                return (
                  <button
                    key={station.id}
                    disabled={!hasEnoughEnergy}
                    onClick={() => handleStartStationTraining(station.id)}
                    className={`text-left p-3 rounded-2xl border transition-all flex flex-col justify-between min-h-[106px] ${
                      hasEnoughEnergy
                        ? `cursor-pointer hover:brightness-110 active:scale-[0.98] ${station.accentColor}`
                        : 'opacity-45 cursor-not-allowed bg-slate-950/70 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-chakra font-bold text-white text-sm">
                          {station.statLabel} · {station.stationName}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {weatherTag && (
                            <span className="text-[10px] font-chakra font-bold px-1.5 py-0.5 rounded bg-slate-950/60 border border-white/15 whitespace-nowrap">
                              {weatherTag}
                            </span>
                          )}
                          {pref.multiplier !== 1.0 && (
                            <span className="text-[11px] font-chakra font-semibold opacity-90 whitespace-nowrap">
                              {pref.label}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-300/90 mt-1 leading-snug">
                        {station.description}
                      </p>
                    </div>
                    <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] font-chakra text-slate-200">
                      <span>+{station.primaryLabel} / +{station.secondaryLabel}</span>
                      <span className="font-bold text-white whitespace-nowrap">
                        {hasEnoughEnergy ? `Train (-${TRAINING_ENERGY_COST}⚡) »` : 'Rest Needed'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            )}
          </div>
        )}

        {/* VIEW 1B: DIGIVICE PENDULUM SHAKE TRAINING */}
        {activeTab === 'pendulum' && (() => {
          const isMaxCap = pendulumShakes >= MAX_PENDULUM_SHAKES;
          const shakeRatio = Math.min(100, Math.round((pendulumShakes / MAX_PENDULUM_SHAKES) * 100));
          const timeRatio = Math.max(0, Math.min(100, Math.round((pendulumTimeLeftMs / PENDULUM_DURATION_MS) * 100)));
          const swingAngle =
            pendulumPhase === 'shaking'
              ? pendulumSwingNonce === 0
                ? 0
                : pendulumSwingNonce % 2 === 1
                ? -28
                : 28
              : 0;
          const rolledGain = pendulumResult
            ? pendulumResult.deltas.maxHp ||
              pendulumResult.deltas.maxMp ||
              pendulumResult.deltas.offense ||
              pendulumResult.deltas.defense ||
              pendulumResult.deltas.speed ||
              pendulumResult.deltas.brains
            : 0;

          return (
            <div className="space-y-3">
              {/* Energy Strip */}
              <div
                className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-chakra ${
                  hasEnoughEnergy
                    ? 'bg-slate-950/85 border-emerald-500/35 text-emerald-200'
                    : 'bg-rose-950/55 border-rose-500/50 text-rose-200'
                }`}
              >
                <span className="font-semibold">
                  {hasEnoughEnergy
                    ? `⚡ Energy: ${pet.energy}/100 · -${TRAINING_ENERGY_COST} Energy per Pendulum count`
                    : `⚡ Low Energy (${pet.energy}/100) — Need ${TRAINING_ENERGY_COST} Energy!`}
                </span>
                <span className="text-[11px] opacity-85 shrink-0 tabular-nums">
                  Cap: {MAX_PENDULUM_SHAKES} Shakes
                </span>
              </div>

              {/* Pendulum Visual Stage */}
              <div
                className="relative w-full h-56 rounded-2xl border-2 border-emerald-500/45 overflow-hidden flex flex-col items-center justify-between p-3 select-none shadow-inner"
                style={{
                  background: 'linear-gradient(180deg, #0b1b1c 0%, #102a27 58%, #16382b 100%)',
                }}
              >
                {/* Top HUD Row */}
                <div className="w-full flex items-center justify-between z-20">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-950/85 border border-emerald-500/40 font-pixel text-[9px] text-emerald-300 tabular-nums">
                    SHAKES: {pendulumShakes}/{MAX_PENDULUM_SHAKES}
                  </span>
                  {isMaxCap ? (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 border border-amber-200 font-pixel text-[9px] font-bold shadow">
                      MAX CAP REACHED!
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950/85 border border-slate-700 font-pixel text-[9px] text-cyan-200 tabular-nums">
                      {(pendulumTimeLeftMs / 1000).toFixed(1)}s
                    </span>
                  )}
                </div>

                {/* Swinging Pendulum Arm + Digimon Sprite */}
                <div className="relative flex-1 w-full flex items-center justify-center">
                  {/* Pendulum Pivot & Weight */}
                  <div className="absolute top-0 right-6 flex flex-col items-center pointer-events-none">
                    <div className="w-2.5 h-2.5 rounded-full bg-slate-300 border border-slate-600 shadow" />
                    <motion.div
                      animate={{ rotate: swingAngle }}
                      transition={{ type: 'spring', stiffness: 360, damping: 16 }}
                      style={{ transformOrigin: 'top center' }}
                      className="flex flex-col items-center"
                    >
                      <div className="w-1 h-20 bg-gradient-to-b from-slate-300 to-slate-500" />
                      <div
                        className={`w-7 h-7 rounded-full border-2 shadow-lg flex items-center justify-center ${
                          isMaxCap
                            ? 'bg-amber-400 border-amber-200 shadow-amber-400/50'
                            : 'bg-cyan-400 border-cyan-200 shadow-cyan-400/40'
                        }`}
                      >
                        <div className="w-2.5 h-2.5 rounded-full bg-white/75" />
                      </div>
                    </motion.div>
                  </div>

                  {/* Digimon Reacting to Shakes */}
                  <motion.div
                    key={`pendulum-mon-${pendulumSwingNonce}`}
                    animate={
                      pendulumPhase === 'shaking' && pendulumSwingNonce > 0
                        ? { y: [-8, 0], scale: [1.06, 1] }
                        : { y: 0, scale: 1 }
                    }
                    transition={{ duration: 0.16 }}
                    className="relative flex flex-col items-center z-10"
                  >
                    <DigimonSprite
                      species={species}
                      action={
                        pendulumPhase === 'result'
                          ? 'happy'
                          : pendulumPhase === 'shaking'
                          ? 'attack'
                          : 'idle'
                      }
                      facing="right"
                      scale={1.08}
                    />
                    <div className="w-14 h-2.5 -mt-1.5 rounded-full bg-black/45 blur-[1px]" />
                  </motion.div>
                </div>

                {/* Bottom Result Banner OR Shake Meter */}
                {pendulumPhase === 'result' && pendulumResult ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950/90 border border-amber-400/60 flex items-center justify-between gap-2 z-20"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                      <span className="font-chakra text-xs text-slate-200 truncate">
                        Rolled <strong className="text-amber-300">{pendulumResult.statLabel}</strong> ({pendulumResult.clampedShakes}/{pendulumResult.maxShakes} shakes)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {Math.abs(pendulumResult.weatherMultiplier - 1) >= 0.001 && (
                        <span className="font-chakra text-[11px] text-sky-300 font-semibold">
                          {pendulumResult.weatherIcon}{' '}
                          {pendulumResult.weatherMultiplier > 1
                            ? `+${Math.round((pendulumResult.weatherMultiplier - 1) * 100)}%`
                            : `${Math.round((pendulumResult.weatherMultiplier - 1) * 100)}%`}
                        </span>
                      )}
                      <span className="font-pixel text-[11px] text-emerald-300 font-bold">
                        +{rolledGain} {pendulumResult.statLabel.toUpperCase()}
                      </span>
                    </div>
                  </motion.div>
                ) : (
                  <div className="w-full space-y-1.5 z-20">
                    <div className="w-full h-2.5 bg-slate-950/90 rounded-full overflow-hidden border border-emerald-500/40">
                      <div
                        className={`h-full transition-all duration-100 ${
                          isMaxCap
                            ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                            : 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                        }`}
                        style={{ width: `${shakeRatio}%` }}
                      />
                    </div>
                    {pendulumPhase === 'shaking' && (
                      <div className="w-full h-1.5 bg-slate-950/90 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-cyan-400 transition-none"
                          style={{ width: `${timeRatio}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Pendulum Info & Controls */}
              {pendulumPhase === 'ready' && (
                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs font-chakra text-slate-300 space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-300 font-bold">
                      <Smartphone className="w-4 h-4 shrink-0" />
                      <span>1998 Digimon Pendulum Shake Counter</span>
                    </div>
                    <p className="text-slate-400 leading-relaxed">
                      Shake your phone (or tap <strong className="text-white">SHAKE!</strong> / press <strong className="text-white">Space</strong>) for 4 seconds. Boosts 1 random stat by a modest capped amount (max +{20} HP / +{11} MP / +{5} core stat at {MAX_PENDULUM_SHAKES} shakes).
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!hasEnoughEnergy}
                    onClick={handleStartPendulum}
                    className="w-full min-h-[48px] bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-chakra text-base py-3 rounded-2xl font-bold shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Activity className="w-5 h-5" />
                    <span>
                      {hasEnoughEnergy
                        ? `Start Pendulum Count (-${TRAINING_ENERGY_COST}⚡)`
                        : 'Rest Needed'}
                    </span>
                  </button>
                </div>
              )}

              {pendulumPhase === 'shaking' && (
                <div className="space-y-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={registerPendulumShake}
                    className="w-full min-h-[58px] bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 hover:brightness-105 text-slate-950 font-chakra text-lg py-3.5 rounded-2xl font-extrabold shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Activity className="w-5 h-5" />
                    <span>{isMaxCap ? 'MAX CAP REACHED (25/25)' : 'SHAKE PENDULUM!'}</span>
                  </motion.button>
                  <p className="text-center text-[11px] font-chakra text-slate-400">
                    Motion sensor active on mobile · Tap button or press Spacebar anytime
                  </p>
                </div>
              )}

              {pendulumPhase === 'result' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      setPendulumPhase('ready');
                      setActiveTab('menu');
                    }}
                    className="min-h-[48px] px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-chakra text-sm font-semibold cursor-pointer"
                  >
                    Back to Gym
                  </button>
                  <button
                    type="button"
                    disabled={!hasEnoughEnergy}
                    onClick={handleStartPendulum}
                    className="flex-1 min-h-[48px] bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-chakra text-sm py-3 rounded-2xl font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Activity className="w-4 h-4" />
                    <span>
                      {hasEnoughEnergy
                        ? `Shake Again (-${TRAINING_ENERGY_COST}⚡)`
                        : 'Low Energy'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* VIEW 2: LEARNABLE EVOLUTION-LINE ATTACK LOADOUT & SKILL SCROLLS */}
        {activeTab === 'moves' && (() => {
          const currentStage: DigimonStage = species?.stage || pet.stage || 'rookie';
          const currentStageRank = STAGE_ORDER_INDEX[currentStage] ?? 3;
          const canEquipMore = equippedMoves.length < maxEquippedAttacks;
          const ownedScrolls = getOwnedSkillScrollCounts(pet);
          const unlearnedScrollEntries = Object.entries(ownedScrolls).filter(([scrollId, qty]) => {
            const spec = SKILL_SCROLL_MAP[scrollId];
            return qty > 0 && Boolean(spec) && !learnedIds.includes(spec.moveId);
          });

          const equippedTechItems = equippedMoves
            .map((eq) => linePool.find((m) => m.id === eq.id) || null)
            .filter((m): m is typeof linePool[number] => Boolean(m));

          const nonScrollUnequipped = linePool.filter(
            (tech) => !equippedIds.has(tech.id) && !SKILL_SCROLL_BY_MOVE_ID[tech.id]
          );
          const learnedScrollMoves = linePool.filter(
            (tech) =>
              !equippedIds.has(tech.id) &&
              Boolean(SKILL_SCROLL_BY_MOVE_ID[tech.id]) &&
              learnedIds.includes(tech.id)
          );

          const stageOrderDesc: DigimonStage[] = [
            'mega',
            'ultimate',
            'champion',
            'rookie',
            'in-training',
            'fresh',
          ];

          const stageSections: Array<{
            stage: DigimonStage;
            isCurrent: boolean;
            moves: typeof linePool;
            unlockedCount: number;
          }> = [];

          const currentStageMoves = nonScrollUnequipped.filter((m) => m.minStage === currentStage);
          stageSections.push({
            stage: currentStage,
            isCurrent: true,
            moves: currentStageMoves,
            unlockedCount: currentStageMoves.filter((m) => learnedIds.includes(m.id)).length,
          });

          for (const stg of stageOrderDesc) {
            if (stg === currentStage) continue;
            const stageMoves = nonScrollUnequipped.filter((m) => m.minStage === stg);
            const unlockedInStage = stageMoves.filter((m) => learnedIds.includes(m.id));
            if (unlockedInStage.length > 0) {
              stageSections.push({
                stage: stg,
                isCurrent: false,
                moves: unlockedInStage,
                unlockedCount: unlockedInStage.length,
              });
            }
          }

          const renderTechCard = (tech: typeof linePool[number], isEquippedCard: boolean) => {
            const isLearned = learnedIds.includes(tech.id);
            const isEquipped = isEquippedCard || equippedIds.has(tech.id);
            const elMeta = ATTACK_ELEMENT_META[tech.element];
            const tacticMeta = tech.tacticalEffect ? TACTICAL_EFFECT_META[tech.tacticalEffect] : null;
            const elig = checkMoveEquipEligibility(tech, pet, species);
            const stageLabel = formatMoveStageLabel(tech.minStage);
            const uses = getMoveUsageCount(pet, tech.id);
            const masteryInfo = getMoveMasteryInfo(uses);
            const scaledMove = applyMasteryToMove(tech, uses);
            const scaledMpCost = getScaledMoveMpCost(scaledMove, stats.maxMp);
            const isScrollMove = Boolean(SKILL_SCROLL_BY_MOVE_ID[tech.id]);
            const scrollSpec = SKILL_SCROLL_BY_MOVE_ID[tech.id];
            const buttonDisabled = !isEquipped && (!canEquipMore || !elig.canEquip);

            return (
              <div
                key={`${isEquippedCard ? 'eq-' : ''}${tech.id}`}
                className={`p-2.5 sm:p-3 rounded-2xl border flex items-center justify-between gap-2.5 ${
                  isEquipped
                    ? 'bg-amber-950/35 border-amber-400/60'
                    : isLearned && elig.canEquip
                    ? 'bg-slate-950/80 border-slate-700/80'
                    : 'bg-slate-950/45 border-slate-800/75 opacity-80'
                }`}
              >
                <div className="min-w-0 flex-1">
                  {!isLearned ? (
                    <>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-chakra font-bold text-slate-300 text-sm tracking-wide">
                          ??? Mystery Technique
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-pixel text-violet-300">
                          {stageLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                        Study at the Blackboard to unlock this hidden {species?.name || 'Digimon'} technique.
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-chakra font-bold text-white text-sm">
                          {tech.name}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded border text-[10px] font-chakra font-bold tabular-nums ${masteryInfo.badgeClass}`}>
                          {masteryInfo.label}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded border text-[10px] font-chakra font-bold ${elMeta.badgeClass}`}>
                          {elMeta.shortLabel}
                        </span>
                        {tacticMeta && (
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-chakra font-bold ${tacticMeta.badgeClass}`}>
                            {tacticMeta.shortLabel}
                          </span>
                        )}
                        {isEquippedCard && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-[10px] font-chakra font-bold text-slate-200">
                            {isScrollMove ? 'SCROLL' : stageLabel}
                          </span>
                        )}
                        {scrollSpec && (
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-chakra font-bold tabular-nums ${
                              elig.canEquip
                                ? 'bg-emerald-950/50 border-emerald-500/45 text-emerald-300'
                                : 'bg-rose-950/50 border-rose-500/45 text-rose-300'
                            }`}
                          >
                            Req {scrollSpec.requiredBrains} BRN / {scrollSpec.requiredOffense} ATK
                          </span>
                        )}
                        <span className="text-[11px] font-chakra font-semibold text-slate-300 tabular-nums">
                          PWR {scaledMove.power} · {scaledMpCost} MP
                          {masteryInfo.nextThreshold ? ` (${uses}/${masteryInfo.nextThreshold} hits)` : ''}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                        {tech.description}
                        {!isEquipped && !elig.canEquip && elig.reason && (
                          <span className="text-rose-300/95 font-semibold"> · {elig.reason}</span>
                        )}
                      </p>
                    </>
                  )}
                </div>

                <div className="shrink-0">
                  {!isLearned ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/90 border border-slate-800 text-xs font-chakra text-violet-300/80 whitespace-nowrap">
                      <Lock className="w-3.5 h-3.5" />
                      <span>??? Brains</span>
                    </div>
                  ) : onToggleEquipAttack ? (
                    <button
                      type="button"
                      disabled={buttonDisabled}
                      onClick={() => {
                        sound.playButton();
                        onToggleEquipAttack(tech.id);
                      }}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl font-chakra font-bold text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                        isEquipped
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : !elig.canEquip
                          ? 'bg-rose-950/45 text-rose-300/85 border border-rose-500/35 cursor-not-allowed'
                          : canEquipMore
                          ? 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-600'
                          : 'bg-slate-800/60 text-slate-500 border border-slate-800 cursor-not-allowed'
                      }`}
                    >
                      {isEquipped ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : !elig.canEquip ? (
                        <Lock className="w-3 h-3" />
                      ) : null}
                      <span>
                        {isEquipped
                          ? 'Unequip'
                          : !elig.canEquip
                          ? elig.shortReason || 'Locked'
                          : canEquipMore
                          ? 'Equip'
                          : 'Full'}
                      </span>
                    </button>
                  ) : null}
                </div>
              </div>
            );
          };

          const hasScrollSection = unlearnedScrollEntries.length > 0 || learnedScrollMoves.length > 0;

          return (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-chakra text-slate-300 px-1 gap-2">
              <span>
                Train <strong className="text-violet-300">Blackboard</strong> to unlock moves · Scrolls need Mega-tier <strong className="text-amber-300">BRN &amp; ATK</strong>.
              </span>
              <span className="font-bold text-amber-300 tabular-nums shrink-0">
                {equippedMoves.length}/{maxEquippedAttacks}
              </span>
            </div>

            <div className="space-y-3 max-h-[54vh] overflow-y-auto pr-1">
              {/* 1. Currently Equipped */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-1 pb-1 border-b border-amber-500/35">
                  <span className="text-[11px] font-chakra font-bold uppercase tracking-wider text-amber-300">
                    Currently Equipped ({equippedTechItems.length}/{maxEquippedAttacks})
                  </span>
                  <span className="text-[10px] font-chakra text-slate-400">Active in battle</span>
                </div>
                {equippedTechItems.length === 0 ? (
                  <div className="px-3 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-xs font-chakra text-slate-400">
                    No attacks equipped yet. Choose from your unlocked techniques below.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {equippedTechItems.map((tech) => renderTechCard(tech, true))}
                  </div>
                )}
              </div>

              {/* 2. Current Stage first, then other stages with unlocked attacks */}
              {stageSections.map((section) => {
                const label = formatMoveStageLabel(section.stage);
                const isHigherStage = (STAGE_ORDER_INDEX[section.stage] ?? 1) > currentStageRank;
                if (section.moves.length === 0 && !section.isCurrent) return null;
                return (
                  <div key={section.stage} className="space-y-1.5">
                    <div
                      className={`flex items-center justify-between px-1 pb-1 border-b ${
                        section.isCurrent
                          ? 'border-cyan-500/45'
                          : isHigherStage
                          ? 'border-rose-500/35'
                          : 'border-slate-700/80'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-chakra font-bold uppercase tracking-wider ${
                          section.isCurrent
                            ? 'text-cyan-300'
                            : isHigherStage
                            ? 'text-rose-300'
                            : 'text-slate-300'
                        }`}
                      >
                        {label} {section.isCurrent ? '· Current Stage' : isHigherStage ? '· Higher Stage' : ''}
                      </span>
                      <span className="text-[10px] font-chakra text-slate-400 tabular-nums">
                        {section.isCurrent && section.moves.length === 0
                          ? 'All equipped'
                          : `${section.unlockedCount} unequipped`}
                      </span>
                    </div>
                    {section.moves.length === 0 ? (
                      <div className="px-3 py-2 rounded-xl bg-slate-950/45 border border-slate-800/70 text-xs font-chakra text-slate-400">
                        All {label} attacks are currently equipped.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {section.moves.map((tech) => renderTechCard(tech, false))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* 3. Separate Skill Scrolls header */}
              {hasScrollSection && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-1 pb-1 border-b border-fuchsia-500/40">
                    <span className="flex items-center gap-1.5 text-[11px] font-chakra font-bold uppercase tracking-wider text-fuchsia-300">
                      <ScrollText className="w-3.5 h-3.5 shrink-0" />
                      <span>Skill Scrolls</span>
                    </span>
                    <span className="text-[10px] font-chakra text-slate-400 tabular-nums">
                      You: {stats.brains} BRN / {stats.offense} ATK
                    </span>
                  </div>

                  {unlearnedScrollEntries.length > 0 && (
                    <div className="space-y-1.5">
                      {unlearnedScrollEntries.map(([scrollId, qty]) => {
                        const spec = SKILL_SCROLL_MAP[scrollId];
                        if (!spec) return null;
                        const meetsStats =
                          stats.brains >= spec.requiredBrains && stats.offense >= spec.requiredOffense;
                        return (
                          <div
                            key={scrollId}
                            className="p-2.5 rounded-2xl bg-amber-950/25 border border-amber-500/40 flex items-center justify-between gap-2.5 text-xs font-chakra"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-white">
                                  {spec.name} <span className="text-amber-300 tabular-nums">x{qty}</span>
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded border text-[10px] font-bold tabular-nums ${
                                    meetsStats
                                      ? 'bg-emerald-950/50 border-emerald-500/45 text-emerald-300'
                                      : 'bg-rose-950/50 border-rose-500/45 text-rose-300'
                                  }`}
                                >
                                  Req {spec.requiredBrains} BRN / {spec.requiredOffense} ATK
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-300 mt-0.5">{spec.description}</div>
                            </div>
                            <button
                              type="button"
                              disabled={!meetsStats || !onUseSkillScroll}
                              onClick={() => {
                                sound.playVictory();
                                onUseSkillScroll?.(scrollId);
                              }}
                              className="min-h-[36px] px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-rose-950/50 disabled:text-rose-300/80 disabled:border disabled:border-rose-500/35 text-slate-950 font-bold text-xs shrink-0 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                            >
                              {meetsStats ? 'Learn' : 'Locked'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {learnedScrollMoves.length > 0 && (
                    <div className="space-y-1.5">
                      {learnedScrollMoves.map((tech) => renderTechCard(tech, false))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          );
        })()}

        {/* VIEW 3: PUNCH TIMING DRILL FOR SELECTED STATION */}
        {activeTab === 'punch' && (
          <div className="flex flex-col items-center py-1">
            <div className="flex items-center justify-between w-full px-1 mb-2 text-xs font-chakra text-slate-300">
              <span className="font-bold text-cyan-300">
                {activeStation.stationName} ({activeStation.primaryLabel} / +{activeStation.secondaryLabel})
              </span>
              <span className="tabular-nums">
                Round {round}/3 · Hits {hits}
              </span>
            </div>

            {critStreak >= 3 && (
              <div className="w-full mb-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-500/20 via-amber-500/20 to-orange-500/20 border border-amber-400/60 flex items-center justify-between text-xs font-chakra text-amber-200 font-bold">
                <span className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-300 animate-pulse" />
                  <span>HYPER ZONE ACTIVE! (+35% Stat Gain &amp; +20 Bits)</span>
                </span>
                <span className="text-amber-300">x{critStreak}</span>
              </div>
            )}

            <GymStationVisual
              statKey={selectedStat}
              species={species}
              isExecuting={isPunching}
              hitState={bagHitState}
              hitNonce={bagHitNonce}
              round={round}
              actionSprite={actionSprite}
              roundResult={roundResult}
              roomWeather={pet.roomWeather}
              hyperZone={critStreak >= 3}
              critStreak={critStreak}
              boulderPush={boulderPush}
            />

            <div className="w-full mt-3.5">
              <div className="flex justify-between text-xs font-chakra text-slate-400 mb-1">
                <span>Timing Gauge</span>
                <span className="text-amber-300 font-semibold">Sweet Spot: 75% – 100%</span>
              </div>
              <div className="relative w-full h-7 bg-slate-800 border-2 border-slate-600 rounded-full overflow-hidden">
                <div className="absolute right-0 top-0 bottom-0 w-[25%] bg-amber-400/40 border-l-2 border-amber-300 flex items-center justify-center font-chakra text-[10px] font-bold text-amber-200">
                  TARGET
                </div>
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 via-sky-400 to-amber-400 transition-none"
                  style={{ width: `${meterVal}%` }}
                />
              </div>
            </div>

            <div className="w-full flex gap-2 mt-4">
              <button
                type="button"
                disabled={isPunching}
                onClick={() => {
                  clearTrainingTimers();
                  setActiveTab('menu');
                }}
                className="min-h-[48px] px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-chakra text-sm font-semibold cursor-pointer disabled:opacity-40"
              >
                Back
              </button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                disabled={isPunching}
                onClick={handleExecutePunch}
                className="flex-1 min-h-[48px] bg-gradient-to-r from-red-500 to-amber-500 hover:from-red-400 hover:to-amber-400 text-slate-950 font-chakra text-base py-3 rounded-2xl font-bold shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Flame className="w-5 h-5 fill-slate-950" />
                <span>
                  {selectedStat === 'hp'
                    ? 'Push Boulder'
                    : selectedStat === 'mp'
                    ? 'Meditate'
                    : selectedStat === 'offense'
                    ? 'Strike Bag'
                    : selectedStat === 'defense'
                    ? 'Brace Impact'
                    : selectedStat === 'speed'
                    ? 'Sprint Treadmill'
                    : 'Study Tactics'}
                </span>
              </motion.button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
