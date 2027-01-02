import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AttackElement,
  AdventureBattleResult,
  AdventureFoodKind,
  AdventureWave,
  AdventureZone,
  BattleFighter,
  BattleLogEntry,
  BattleMove,
  DigiMemoryEntry,
  DigimonSpecies,
  PetState,
} from '../types/digimon';
import {
  ADVENTURE_ZONES,
  TrailForkChoice,
  TrailForkEvent,
  buildBossRematchWave,
  generateAllRandomizedZoneWaves,
  generateRandomizedZoneWaves,
  getStageTierCombatModifiers,
  rollBattleFoodDrops,
  rollTrailForkEvent,
  rollWalkFoodDiscoveries,
} from '../data/adventureZones';
import { DIGIMON_DATABASE, SPECIAL_ITEMS } from '../data/digidex';
import { resolveSpeciesIdForSpriteMode, useSpriteArtMode } from '../utils/classic2dSprites';
import { getActivePartnerAura } from '../utils/companionAddons';
import {
  ATTACK_ELEMENT_META,
  AttackVisualSpec,
  TACTICAL_EFFECT_META,
  classifyAttackVisual,
  getBaseBattleStatsForSpecies,
  getBasicAttackVisual,
  getEffectiveBattleStats,
  getElementDamageMultiplier,
  getEquippedBattleMoves,
  getOpponentTechniquesForSpecies,
  getRangedVolleyVisual,
  getSpeciesElementType,
  mapMoveTypeToElement,
} from '../data/battleTechniques';
import {
  CombatStatusState,
  chooseSmartAiAction,
  computeBattleStatYield,
  createInitialCombatStatus,
  determineOpeningTurn,
  formatStatYieldTags,
  getEffectiveSpeed,
  getStatusHudPills,
  inferSignatureTacticalEffect,
  resolveTacticalAttack,
  tickEndOfTurnStatuses,
} from '../utils/battleMechanics';
import {
  BATTLE_ENERGY_COST,
  HEAL_ITEM_ORDER,
  HEAL_ITEM_SPECS,
  HealItemTier,
  getEffectivePetCurrentHp,
  getHealAmountForTier,
  getRecoveryStockCount,
} from '../utils/carePacing';
import { DigimonSprite } from './DigimonSprite';
import { BattleAttackVfx, ActiveBattleVfx } from './BattleAttackVfx';
import { BattleTimingBar, BattleTimingEvent, BattleTimingMode } from './BattleTimingRing';
import { preloadBattleVfxSheets } from '../data/vfxSpriteCatalog';
import {
  PixelBananaIcon,
  PixelBerryIcon,
  PixelBroccoliIcon,
  PixelCarrotIcon,
  PixelFishIcon,
  PixelMeatIcon,
  PixelMelonIcon,
  PixelMushroomIcon,
  PixelRecoveryDiskIcon,
  PixelRelicIcon,
  PixelSirloinIcon,
  PixelSupplyCacheIcon,
  PixelVitaminIcon,
} from './PixelItemIcons';
import { sound, triggerHaptic } from '../utils/audio';
import { battleSoundLibrary } from '../utils/battleSoundLibrary';
import {
  BATTLE_VOICE_CRIES_CHANGED_EVENT,
  digimonVoice,
  isBattleVoiceCriesEnabled,
  playDigimonBattleCry,
  prewarmDigimonBattleCries,
  toggleBattleVoiceCriesEnabled,
  unlockVoiceAudio,
} from '../utils/digimonVoice';
import { PixelConfettiBurst } from './PixelConfettiBurst';
import {
  getActiveBattleAssistSpecies,
  getAssistPartnerCandidates,
} from '../utils/digiFarm';
import {
  getAssistAffinityInfo,
  getAssistStanceSpec,
  getCrestMasteryBonuses,
  getDiscountedMpCost,
  getXOverclockBonuses,
  isXOverclockActive,
  resolveEnhancedAssistStrike,
} from '../utils/tamerExpansionEngine';
import {
  applyElementalComboEffect,
  checkElementalChainCombo,
  getEquippedRelicBonuses,
} from '../utils/tamerWave2Engine';
import {
  AdventureTimePreference,
  TIME_OF_DAY_META,
  TimeOfDayPhase,
  loadAdventureTimePref,
  resolveAdventureTimeOfDay,
  saveAdventureTimePref,
} from '../utils/dayNightCycle';
import { getCombinedCombatBonuses } from '../utils/digiChipsAndMastery';
import { getActiveMealBuffBonuses, getQuirkCombatAndCareBonuses } from '../utils/tamerFeaturesEngine';
import {
  AlertTriangle,
  Bot,
  Camera,
  Clock,
  Compass,
  FastForward,
  Flame,
  Footprints,
  HeartPulse,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
  ArrowLeft,
} from 'lucide-react';

interface AdventureModalProps {
  pet: PetState;
  species?: DigimonSpecies;
  isOpen: boolean;
  onClose: () => void;
  onAdventureComplete: (result: AdventureBattleResult) => void;
  onSyncHp?: (remainingHp: number) => void;
  onUseRecoveryItem?: (tier: HealItemTier, opts?: { inBattle?: boolean }) => boolean;
  unlockedSpeciesIds?: string[];
  onSelectAssistPartner?: (speciesId: string | null) => void;
  onOpenMemoryCard?: (entry: DigiMemoryEntry) => void;
}

type ScreenView = 'zones' | 'walking' | 'battling' | 'victory' | 'defeat';

interface BiomeStyleConfig {
  skyGradient: string;
  trailColor: string;
  trailEdge: string;
  silhouetteFill: string;
  ambientLabel: string;
  props: 'jungle' | 'ocean' | 'tundra' | 'spire' | 'caldera' | 'factory' | 'citadel';
}

const BIOME_SCENES: Record<string, BiomeStyleConfig> = {
  'emerald-jungle': {
    skyGradient: 'from-emerald-950 via-teal-900/90 to-emerald-950',
    trailColor: 'bg-gradient-to-b from-amber-900/75 via-emerald-950/90 to-slate-950',
    trailEdge: 'border-t-2 border-emerald-500/50',
    silhouetteFill: 'bg-emerald-900/55',
    ambientLabel: 'Sunlit Canopy Trail',
    props: 'jungle',
  },
  'net-ocean': {
    skyGradient: 'from-sky-950 via-blue-900/85 to-cyan-950',
    trailColor: 'bg-gradient-to-b from-cyan-900/70 via-blue-950/90 to-slate-950',
    trailEdge: 'border-t-2 border-cyan-400/50',
    silhouetteFill: 'bg-cyan-900/45',
    ambientLabel: 'Abyssal Reef Current',
    props: 'ocean',
  },
  'frost-tundra': {
    skyGradient: 'from-cyan-950 via-indigo-900/80 to-slate-950',
    trailColor: 'bg-gradient-to-b from-sky-200/20 via-slate-900/90 to-slate-950',
    trailEdge: 'border-t-2 border-sky-300/60',
    silhouetteFill: 'bg-sky-800/45',
    ambientLabel: 'Glacier Ridge Path',
    props: 'tundra',
  },
  'tempest-spire': {
    skyGradient: 'from-violet-950 via-indigo-900/80 to-slate-950',
    trailColor: 'bg-gradient-to-b from-violet-900/55 via-slate-900/90 to-slate-950',
    trailEdge: 'border-t-2 border-violet-400/50',
    silhouetteFill: 'bg-violet-800/45',
    ambientLabel: 'Cloud Citadel Walkway',
    props: 'spire',
  },
  'pyro-caldera': {
    skyGradient: 'from-rose-950 via-orange-950/90 to-stone-950',
    trailColor: 'bg-gradient-to-b from-stone-800/85 via-red-950/90 to-slate-950',
    trailEdge: 'border-t-2 border-orange-500/60',
    silhouetteFill: 'bg-red-900/50',
    ambientLabel: 'Volcanic Basalt Ridge',
    props: 'caldera',
  },
  'cyber-factory': {
    skyGradient: 'from-slate-950 via-cyan-950/85 to-slate-900',
    trailColor: 'bg-gradient-to-b from-slate-700/80 via-slate-900/95 to-slate-950',
    trailEdge: 'border-t-2 border-cyan-400/60',
    silhouetteFill: 'bg-cyan-900/40',
    ambientLabel: 'Automated Sector Catwalk',
    props: 'factory',
  },
  'dark-citadel': {
    skyGradient: 'from-purple-950 via-fuchsia-950/80 to-slate-950',
    trailColor: 'bg-gradient-to-b from-purple-950/85 via-slate-950/95 to-black',
    trailEdge: 'border-t-2 border-fuchsia-500/50',
    silhouetteFill: 'bg-purple-900/50',
    ambientLabel: 'Obsidian Fortress Causeway',
    props: 'citadel',
  },
};

const ADVENTURE_FOOD_META: Record<
  AdventureFoodKind,
  { label: string; colorClass: string }
> = {
  mushroom: { label: 'Digi-Mushroom', colorClass: 'text-amber-300' },
  berry: { label: 'Digi-Berry', colorClass: 'text-rose-300' },
  carrot: { label: 'Digi-Carrot', colorClass: 'text-orange-300' },
  broccoli: { label: 'Digi-Broccoli', colorClass: 'text-emerald-300' },
  banana: { label: 'Digi-Banana', colorClass: 'text-yellow-300' },
  melon: { label: 'Digi-Melon', colorClass: 'text-lime-300' },
  fish: { label: 'Digi-Fish', colorClass: 'text-cyan-300' },
};

function renderAdventureFoodIcon(kind: AdventureFoodKind, className = 'w-5 h-5') {
  switch (kind) {
    case 'fish':
      return <PixelFishIcon className={className} />;
    case 'banana':
      return <PixelBananaIcon className={className} />;
    case 'melon':
      return <PixelMelonIcon className={className} />;
    case 'carrot':
      return <PixelCarrotIcon className={className} />;
    case 'broccoli':
      return <PixelBroccoliIcon className={className} />;
    case 'mushroom':
      return <PixelMushroomIcon className={className} />;
    case 'berry':
    default:
      return <PixelBerryIcon className={className} />;
  }
}

const ZONE_HILL_PALETTES: Record<
  string,
  { far: string; mid: string; fore: string; ridge: string; phase: number; amp: number }
> = {
  'emerald-jungle': { far: 'rgba(6, 78, 59, 0.55)', mid: 'rgba(5, 46, 22, 0.78)', fore: 'rgba(63, 41, 18, 0.88)', ridge: 'rgba(52, 211, 153, 0.55)', phase: 0.4, amp: 11 },
  'net-ocean': { far: 'rgba(7, 89, 133, 0.48)', mid: 'rgba(12, 74, 110, 0.72)', fore: 'rgba(8, 47, 73, 0.90)', ridge: 'rgba(56, 189, 248, 0.62)', phase: 1.5, amp: 10 },
  'frost-tundra': { far: 'rgba(51, 65, 85, 0.55)', mid: 'rgba(30, 58, 138, 0.65)', fore: 'rgba(15, 23, 42, 0.90)', ridge: 'rgba(186, 230, 253, 0.70)', phase: 2.3, amp: 13 },
  'tempest-spire': { far: 'rgba(67, 56, 202, 0.45)', mid: 'rgba(49, 46, 129, 0.72)', fore: 'rgba(30, 27, 75, 0.90)', ridge: 'rgba(196, 181, 253, 0.65)', phase: 3.1, amp: 14 },
  'pyro-caldera': { far: 'rgba(124, 45, 18, 0.55)', mid: 'rgba(69, 10, 10, 0.78)', fore: 'rgba(28, 25, 23, 0.92)', ridge: 'rgba(251, 146, 60, 0.62)', phase: 0.9, amp: 13 },
  'cyber-factory': { far: 'rgba(30, 41, 59, 0.58)', mid: 'rgba(15, 23, 42, 0.80)', fore: 'rgba(9, 16, 28, 0.94)', ridge: 'rgba(34, 211, 238, 0.58)', phase: 2.0, amp: 8 },
  'dark-citadel': { far: 'rgba(88, 28, 135, 0.52)', mid: 'rgba(59, 7, 100, 0.76)', fore: 'rgba(17, 7, 29, 0.94)', ridge: 'rgba(232, 121, 249, 0.55)', phase: 4.2, amp: 12 },
};

/** Returns ground height offset in px (positive = down valley, negative = up hill). */
function getTrailElevationOffset(progressPct: number, screenXFrac: number, zoneId: string): number {
  const pal = ZONE_HILL_PALETTES[zoneId] || ZONE_HILL_PALETTES['emerald-jungle'];
  const worldT = progressPct * 0.085 + screenXFrac * 4.4 + pal.phase;
  const wave = Math.sin(worldT) * pal.amp + Math.sin(worldT * 0.52 + 1.1) * (pal.amp * 0.45);
  return Math.round(wave);
}

function buildHillSvgPath(
  progressPct: number,
  speedMult: number,
  baseY: number,
  amp: number,
  phase: number,
  freq: number
): string {
  const pts: string[] = [`M 0 100`];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const xPct = (i / steps) * 100;
    const xFrac = i / steps;
    const t = progressPct * 0.085 * speedMult + xFrac * freq + phase;
    const y = baseY + Math.sin(t) * amp + Math.sin(t * 0.52 + 1.1) * (amp * 0.45);
    pts.push(`L ${xPct.toFixed(1)} ${y.toFixed(1)}`);
  }
  pts.push(`L 100 100 Z`);
  return pts.join(' ');
}

function buildHillRidgePath(
  progressPct: number,
  speedMult: number,
  baseY: number,
  amp: number,
  phase: number,
  freq: number
): string {
  const pts: string[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const xPct = (i / steps) * 100;
    const xFrac = i / steps;
    const t = progressPct * 0.085 * speedMult + xFrac * freq + phase;
    const y = baseY + Math.sin(t) * amp + Math.sin(t * 0.52 + 1.1) * (amp * 0.45);
    pts.push(`${i === 0 ? 'M' : 'L'} ${xPct.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

const BiomeBackdropArt: React.FC<{
  zoneId: string;
  timePhase: TimeOfDayPhase;
  biome: BiomeStyleConfig;
  animatedWalk?: boolean;
}> = ({ zoneId, timePhase, biome, animatedWalk = false }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const bgSrc = `/assets/backgrounds/adventure/${zoneId}-${timePhase}.webp`;

  useEffect(() => {
    setImgFailed(false);
  }, [bgSrc]);

  const renderGroundSlice = (keyPrefix: string) => (
    <div key={keyPrefix} className="w-1/2 flex justify-around items-center opacity-45 px-2">
      <span className="w-8 h-1 rounded-full bg-white/40" />
      <span className="w-11 h-1 rounded-full bg-white/25" />
      <span className="w-7 h-1 rounded-full bg-white/40" />
      <span className="w-10 h-1 rounded-full bg-white/25" />
      <span className="w-8 h-1 rounded-full bg-white/40" />
    </div>
  );

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Real Biome Time-of-Day Background Artwork */}
      {!imgFailed && (
        <img
          src={bgSrc}
          alt={`${biome.ambientLabel} (${timePhase})`}
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ${
            animatedWalk ? 'scale-105' : 'scale-100'
          }`}
        />
      )}

      {/* Readability & Time-of-Day Atmospheric Scrim */}
      <div className={`absolute inset-0 ${TIME_OF_DAY_META[timePhase].scrimClass}`} />

      {/* Subtle Ambient Particles */}
      <div className="absolute inset-0">
        {biome.props === 'jungle' && (
          <>
            <span className="absolute top-10 left-[18%] w-1.5 h-1.5 rounded-full bg-lime-300/75 animate-pulse" />
            <span className="absolute top-16 left-[58%] w-1.5 h-1.5 rounded-full bg-emerald-300/75 animate-pulse" />
            <span className="absolute top-8 left-[80%] w-1 h-1 rounded-full bg-amber-300/75 animate-pulse" />
          </>
        )}
        {biome.props === 'ocean' && (
          <>
            <span className="absolute top-14 left-[24%] w-2.5 h-2.5 rounded-full border border-cyan-300/65 animate-bounce" />
            <span className="absolute top-10 left-[62%] w-2 h-2 rounded-full border border-sky-200/65 animate-pulse" />
            <span className="absolute top-20 left-[82%] w-3 h-3 rounded-full border border-cyan-300/45 animate-bounce" />
          </>
        )}
        {biome.props === 'tundra' && (
          <>
            <span className="absolute top-8 left-[20%] w-1.5 h-1.5 rounded-full bg-white/85 animate-bounce" />
            <span className="absolute top-14 left-[50%] w-1.5 h-1.5 rounded-full bg-sky-100/85 animate-pulse" />
            <span className="absolute top-6 left-[75%] w-2 h-2 rounded-full bg-white/75 animate-bounce" />
          </>
        )}
        {biome.props === 'caldera' && (
          <>
            <span className="absolute top-16 left-[28%] w-1.5 h-1.5 rounded-full bg-orange-400/90 animate-pulse" />
            <span className="absolute top-10 left-[65%] w-1.5 h-1.5 rounded-full bg-amber-400/85 animate-pulse" />
          </>
        )}
        {(biome.props === 'spire' || biome.props === 'factory' || biome.props === 'citadel') && (
          <>
            <span className="absolute top-12 left-[22%] w-6 h-[1px] bg-white/35 animate-pulse" />
            <span className="absolute top-16 left-[64%] w-8 h-[1px] bg-cyan-300/40 animate-pulse" />
          </>
        )}
      </div>

      {/* Scrolling trail ground dashes during walking expedition */}
      {animatedWalk && (
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950/85 to-transparent overflow-hidden">
          <div className="absolute left-0 bottom-3 flex w-[200%] adv-scroll-near">
            {renderGroundSlice('ground-1')}
            {renderGroundSlice('ground-2')}
          </div>
        </div>
      )}
    </div>
  );
};

export const AdventureModal: React.FC<AdventureModalProps> = ({
  pet,
  species,
  isOpen,
  onClose,
  onAdventureComplete,
  onSyncHp,
  onUseRecoveryItem,
  unlockedSpeciesIds = [],
  onSelectAssistPartner,
  onOpenMemoryCard,
}) => {
  const goBack = useModalBack();
  const spriteArtMode = useSpriteArtMode();
  const prefersReducedMotion = useReducedMotion();
  const [view, setView] = useState<ScreenView>('zones');
  const [encounterTransitioning, setEncounterTransitioning] = useState<boolean>(false);
  const encounterTimerRef = useRef<number | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string>(ADVENTURE_ZONES[0].id);
  const [zoneWavesMap, setZoneWavesMap] = useState<Record<string, AdventureWave[]>>(() =>
    generateAllRandomizedZoneWaves()
  );
  const [activeWave, setActiveWave] = useState<AdventureWave | null>(null);

  // Walking expedition state
  const [walkProgress, setWalkProgress] = useState<number>(0);
  const [walkLoot, setWalkLoot] = useState<AdventureFoodKind[]>([]);
  const [walkLootClaimedIndex, setWalkLootClaimedIndex] = useState<number>(0);
  const [walkDiscoveryBanner, setWalkDiscoveryBanner] = useState<string | null>(null);
  const walkLootRef = useRef<AdventureFoodKind[]>([]);
  const [trailForkEvent, setTrailForkEvent] = useState<TrailForkEvent | null>(null);
  const [forkChoiceResolved, setForkChoiceResolved] = useState<boolean>(false);
  const forkEffectRef = useRef<{
    bonusSp: number;
    bonusCrit: number;
    bonusDmg: number;
    bonusBits: number;
    extraMushroom: number;
    extraBerry: number;
    hpBoost: number;
  }>({ bonusSp: 0, bonusCrit: 0, bonusDmg: 0, bonusBits: 0, extraMushroom: 0, extraBerry: 0, hpBoost: 0 });
  const [activeTimingEvent, setActiveTimingEvent] = useState<BattleTimingEvent | null>(null);
  const strikeTimingRef = useRef<'none' | 'good' | 'perfect'>('none');
  const guardTimingRef = useRef<'none' | 'good' | 'perfect'>('none');
  const [timingComboStreak, setTimingComboStreak] = useState<number>(0);
  const timingComboRef = useRef<number>(0);
  const perfectHitsRef = useRef<number>(0);
  const chipBonuses = useMemo(
    () => getCombinedCombatBonuses(pet),
    [pet]
  );
  const quirkBonuses = useMemo(() => getQuirkCombatAndCareBonuses(pet), [pet]);
  const mealBuff = useMemo(() => getActiveMealBuffBonuses(pet), [pet]);
  const overclockBonuses = useMemo(() => getXOverclockBonuses(pet), [pet]);
  const crestTreeBonuses = useMemo(() => getCrestMasteryBonuses(pet), [pet]);
  const hopeSecondWindUsedRef = useRef<boolean>(false);
  const [autoBattle, setAutoBattle] = useState<boolean>(false);
  const [assistUsedThisBattle, setAssistUsedThisBattle] = useState<boolean>(false);
  const [activeAssistFlash, setActiveAssistFlash] = useState<{
    species: DigimonSpecies;
    moveName: string;
    bonusLabel: string;
  } | null>(null);

  // Combat State
  const [playerFighter, setPlayerFighter] = useState<BattleFighter | null>(null);
  const [opponentFighter, setOpponentFighter] = useState<BattleFighter | null>(null);
  const [battleLogs, setBattleLogs] = useState<BattleLogEntry[]>([]);
  const [isPlayerTurn, setIsPlayerTurn] = useState<boolean>(true);
  const [playerActionAnim, setPlayerActionAnim] = useState<'idle' | 'attack' | 'attack_melee' | 'attack_ranged' | 'happy' | 'sick' | 'faint'>('idle');
  const [opponentActionAnim, setOpponentActionAnim] = useState<'idle' | 'attack' | 'attack_melee' | 'attack_ranged' | 'happy' | 'sick' | 'faint'>('idle');
  const [koPhase, setKoPhase] = useState<'victory' | 'defeat' | null>(null);
  const koPhaseRef = useRef<'victory' | 'defeat' | null>(null);
  const koTimersRef = useRef<number[]>([]);
  const pendingResultRef = useRef<AdventureBattleResult | null>(null);
  const [playerStatus, setPlayerStatus] = useState<CombatStatusState>(() => createInitialCombatStatus());
  const [opponentStatus, setOpponentStatus] = useState<CombatStatusState>(() => createInitialCombatStatus());
  const [turnTick, setTurnTick] = useState<number>(0);

  const isDefending = playerStatus.defending;
  const isCharged = playerStatus.charged;

  // Animations & Popups
  const [playerEffect, setPlayerEffect] = useState<'none' | 'lunge' | 'melee_rush' | 'ranged_cast' | 'hit' | 'shield' | 'charge'>('none');
  const [opponentEffect, setOpponentEffect] = useState<'none' | 'lunge' | 'melee_rush' | 'ranged_cast' | 'hit' | 'shield' | 'charge'>('none');
  const [activeVfx, setActiveVfx] = useState<ActiveBattleVfx | null>(null);
  const [arenaShake, setArenaShake] = useState<boolean>(false);
  const [damagePopups, setDamagePopups] = useState<{ id: number; target: 'player' | 'opponent'; text: string; color: string }[]>([]);

  // Field supplies used in the current encounter
  const [meatUsed, setMeatUsed] = useState<number>(0);
  const [vitaminsUsed, setVitaminsUsed] = useState<number>(0);
  const [lastResult, setLastResult] = useState<AdventureBattleResult | null>(null);
  const completionReportedRef = useRef<boolean>(false);
  const moveUsageCountsRef = useRef<Record<string, number>>({});
  const relicBonuses = useMemo(() => getEquippedRelicBonuses(pet), [pet]);
  const [primedElement, setPrimedElement] = useState<AttackElement | null>(null);
  const primedElementRef = useRef<AttackElement | null>(null);
  const combosCountRef = useRef<number>(0);
  const twinStrikesCountRef = useRef<number>(0);
  const maxSingleHitRef = useRef<number>(0);
  const lowestHpPctRef = useRef<number>(100);
  const [battleVoiceEnabled, setBattleVoiceEnabled] = useState<boolean>(() => isBattleVoiceCriesEnabled());
  const [timePref, setTimePref] = useState<AdventureTimePreference>(() => loadAdventureTimePref());
  const [clockTick, setClockTick] = useState<number>(0);

  const assistCandidates = useMemo(
    () => getAssistPartnerCandidates(pet, unlockedSpeciesIds),
    [pet, unlockedSpeciesIds]
  );
  const assistSpecies = useMemo(() => getActiveBattleAssistSpecies(pet), [pet]);

  const prevPlayerHpRef = useRef<number>(0);
  const prevOpponentHpRef = useRef<number>(0);
  const playerCriticalSpokenRef = useRef<boolean>(false);
  const opponentCriticalSpokenRef = useRef<boolean>(false);
  const criticalCryTimerRef = useRef<number | null>(null);
  const playerActionReadyAtRef = useRef<number>(0);
  const opponentTurnLockRef = useRef<boolean>(false);
  const latestBattleRef = useRef<{
    playerFighter: BattleFighter | null;
    opponentFighter: BattleFighter | null;
    playerStatus: CombatStatusState;
    opponentStatus: CombatStatusState;
    activeWave: AdventureWave | null;
  }>({
    playerFighter: null,
    opponentFighter: null,
    playerStatus: createInitialCombatStatus(),
    opponentStatus: createInitialCombatStatus(),
    activeWave: null,
  });
  latestBattleRef.current = { playerFighter, opponentFighter, playerStatus, opponentStatus, activeWave };

  const clearKoTimers = () => {
    koTimersRef.current.forEach((id) => window.clearTimeout(id));
    koTimersRef.current = [];
  };

  const clearEncounterTimer = () => {
    if (encounterTimerRef.current !== null) {
      window.clearTimeout(encounterTimerRef.current);
      encounterTimerRef.current = null;
    }
    setEncounterTransitioning(false);
  };

  const clearPendingCriticalCry = () => {
    if (criticalCryTimerRef.current !== null) {
      window.clearTimeout(criticalCryTimerRef.current);
      criticalCryTimerRef.current = null;
    }
  };

  const scheduleCriticalCryWhenQuiet = (
    opts: Parameters<typeof playDigimonBattleCry>[0]
  ) => {
    clearPendingCriticalCry();
    const startedWaitAt = Date.now();
    const attempt = () => {
      if (digimonVoice.isSpeaking() && Date.now() - startedWaitAt < 1800) {
        criticalCryTimerRef.current = window.setTimeout(attempt, 150);
        return;
      }
      criticalCryTimerRef.current = window.setTimeout(() => {
        criticalCryTimerRef.current = null;
        playDigimonBattleCry(opts);
      }, 180);
    };
    criticalCryTimerRef.current = window.setTimeout(attempt, 180);
  };

  useEffect(() => {
    if (!isOpen) return;
    const id = window.setInterval(() => setClockTick((t) => t + 1), 60_000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  const activeTimePhase: TimeOfDayPhase = useMemo(() => {
    void clockTick;
    return resolveAdventureTimeOfDay(timePref);
  }, [timePref, clockTick]);

  const handleSelectTimePref = (next: AdventureTimePreference) => {
    sound.playButton();
    setTimePref(next);
    saveAdventureTimePref(next);
  };

  useEffect(() => {
    const syncVoicePref = () => setBattleVoiceEnabled(isBattleVoiceCriesEnabled());
    window.addEventListener(BATTLE_VOICE_CRIES_CHANGED_EVENT, syncVoicePref);
    return () => {
      window.removeEventListener(BATTLE_VOICE_CRIES_CHANGED_EVENT, syncVoicePref);
      clearPendingCriticalCry();
      digimonVoice.stopSpeaking();
    };
  }, []);

  const clearedMap = pet.adventureClearedWave || {};
  const selectedZone: AdventureZone = useMemo(
    () => ADVENTURE_ZONES.find((z) => z.id === selectedZoneId) || ADVENTURE_ZONES[0],
    [selectedZoneId]
  );

  const activeZoneWaves = useMemo(
    () => zoneWavesMap[selectedZone.id] || selectedZone.waves,
    [selectedZone, zoneWavesMap]
  );

  const rerollZoneWaves = (zoneId: string) => {
    const targetZone = ADVENTURE_ZONES.find((z) => z.id === zoneId);
    if (!targetZone) return;
    setZoneWavesMap((prev) => ({
      ...prev,
      [zoneId]: generateRandomizedZoneWaves(targetZone),
    }));
  };

  const activeBiome = BIOME_SCENES[selectedZone.id] || BIOME_SCENES['emerald-jungle'];

  const totalClearedWaves = useMemo(
    () => ADVENTURE_ZONES.reduce((acc, z) => acc + Math.min(z.waves.length, clearedMap[z.id] ?? 0), 0),
    [clearedMap]
  );
  const totalPossibleWaves = ADVENTURE_ZONES.reduce((acc, z) => acc + z.waves.length, 0);

  const remainingMeat = Math.max(0, pet.bigMeatStock - meatUsed);
  const remainingVitamins = Math.max(0, pet.vitaminStock - vitaminsUsed);
  const persistentMaxHp = getEffectiveBattleStats(pet, species).maxHp;
  const persistentCurrentHp = getEffectivePetCurrentHp(pet, persistentMaxHp);

  // Reset modal view & roll fresh element-matched waves when opened
  useEffect(() => {
    if (isOpen) {
      clearPendingCriticalCry();
      clearKoTimers();
      clearEncounterTimer();
      koPhaseRef.current = null;
      setKoPhase(null);
      pendingResultRef.current = null;
      digimonVoice.stopSpeaking();
      opponentTurnLockRef.current = false;
      playerActionReadyAtRef.current = 0;
      setView('zones');
      setZoneWavesMap(generateAllRandomizedZoneWaves());
      setActiveWave(null);
      setPlayerFighter(null);
      setOpponentFighter(null);
      setBattleLogs([]);
      setIsPlayerTurn(true);
      setTurnTick(0);
      setPlayerStatus(createInitialCombatStatus());
      setOpponentStatus(createInitialCombatStatus());
      setPlayerEffect('none');
      setOpponentEffect('none');
      setActiveVfx(null);
      setArenaShake(false);
      setDamagePopups([]);
      setMeatUsed(0);
      setVitaminsUsed(0);
      setLastResult(null);
      timingComboRef.current = 0;
      setTimingComboStreak(0);
      setAssistUsedThisBattle(false);
      setActiveAssistFlash(null);
      setAutoBattle(false);
      setWalkProgress(0);
      setWalkLoot([]);
      setWalkLootClaimedIndex(0);
      setWalkDiscoveryBanner(null);
      walkLootRef.current = [];
      completionReportedRef.current = false;
      playerCriticalSpokenRef.current = false;
      opponentCriticalSpokenRef.current = false;
      if (species?.id) {
        preloadBattleVfxSheets([species.id]);
        const equippedMoves = getEquippedBattleMoves(pet, species);
        prewarmDigimonBattleCries({
          speciesId: species.id,
          stage: pet.stage,
          species,
          moveName: species.signatureMove.name,
          equippedMoveNames: equippedMoves.map((m) => m.name),
          basicAttackName: 'Attack',
        });
      }
    } else {
      clearPendingCriticalCry();
      clearKoTimers();
      clearEncounterTimer();
      koPhaseRef.current = null;
      setKoPhase(null);
      pendingResultRef.current = null;
      opponentTurnLockRef.current = false;
      digimonVoice.stopSpeaking();
    }
  }, [isOpen]);

  const triggerAttackVfx = (
    attacker: 'player' | 'opponent',
    spec: AttackVisualSpec,
    opts?: {
      attackerSpeciesId?: string;
      isCrit?: boolean;
      isSuperEffective?: boolean;
      isResisted?: boolean;
      isSignature?: boolean;
      moveName?: string;
    }
  ) => {
    const resolvedSpeciesId =
      opts?.attackerSpeciesId ??
      (attacker === 'player' ? playerFighter?.speciesId : opponentFighter?.speciesId);
    setActiveVfx({
      id: Date.now() + Math.random(),
      attacker,
      attackerSpeciesId: resolvedSpeciesId,
      spec,
      isCrit: opts?.isCrit,
      isSuperEffective: opts?.isSuperEffective,
      isResisted: opts?.isResisted,
      isSignature: opts?.isSignature,
      moveName: opts?.moveName,
    });
  };

  const showDamagePopup = (target: 'player' | 'opponent', text: string, color: string) => {
    const id = Date.now() + Math.random();
    setDamagePopups((prev) => [...prev, { id, target, text, color }]);
    setTimeout(() => {
      setDamagePopups((prev) => prev.filter((p) => p.id !== id));
    }, 1400);
  };

  const triggerArenaShake = () => {
    setArenaShake(true);
    setTimeout(() => setArenaShake(false), 560);
  };

  const estimateOpponentStats = (wave: AdventureWave) => {
    const safeId = resolveSpeciesIdForSpriteMode(wave.speciesId, DIGIMON_DATABASE, spriteArtMode);
    const oppSpecies = DIGIMON_DATABASE[safeId] || DIGIMON_DATABASE['agumon'];
    const base = getBaseBattleStatsForSpecies(oppSpecies);
    const mult = wave.statMultiplier;
    return {
      oppSpecies,
      hp: Math.round(base.maxHp * mult),
      mp: Math.round(base.maxMp * (0.9 + (mult - 0.8) * 0.35)),
      atk: Math.round(base.offense * mult),
      def: Math.round(base.defense * mult),
      spd: Math.round(base.speed * (0.94 + (mult - 0.8) * 0.35)),
      brains: Math.round(base.brains * (0.92 + (mult - 0.8) * 0.35)),
    };
  };

  const beginBattleEncounter = (zone: AdventureZone, wave: AdventureWave) => {
    if (!species || pet.stage === 'egg') return;

    perfectHitsRef.current = 0;
    const stats = getEffectiveBattleStats(pet, species);
    const chipMaxHp = Math.max(40, Math.round(stats.maxHp * chipBonuses.hpMult * quirkBonuses.hpMult));
    const chipMaxMp = Math.max(
      30,
      Math.round(stats.maxMp * chipBonuses.mpMult) + chipBonuses.startMpBonus + quirkBonuses.startMpBonus
    );
    const startingHp = Math.min(
      chipMaxHp,
      Math.max(1, getEffectivePetCurrentHp(pet, stats.maxHp) + forkEffectRef.current.hpBoost)
    );
    const equippedMoves = getEquippedBattleMoves(pet, species);
    const playerEl = getSpeciesElementType(species);

    const player: BattleFighter = {
      id: 'adv-player',
      name: pet.nickname || species.name,
      speciesId: species.id,
      stage: pet.stage,
      crest: species.crest || 'courage',
      element: playerEl,
      currentHp: startingHp,
      maxHp: chipMaxHp,
      mp: chipMaxMp,
      maxMp: chipMaxMp,
      sp: Math.min(100, forkEffectRef.current.bonusSp + quirkBonuses.startSpBonus + relicBonuses.startSpBonus),
      atk: Math.round(stats.offense * chipBonuses.atkMult * quirkBonuses.atkMult * mealBuff.atkMult * overclockBonuses.atkMult),
      def: Math.round(stats.defense * chipBonuses.defMult * quirkBonuses.defMult * mealBuff.defMult * overclockBonuses.defMult * crestTreeBonuses.defMult),
      spd: Math.round(stats.speed * chipBonuses.spdMult * quirkBonuses.spdMult * overclockBonuses.spdMult * crestTreeBonuses.spdMult),
      brains: Math.round(stats.brains * chipBonuses.brainsMult * quirkBonuses.brainsMult),
      signatureMove: {
        ...species.signatureMove,
        power: Math.round(species.signatureMove.power * quirkBonuses.sigMult * relicBonuses.sigPowerMult),
      },
      equippedMoves,
      isPlayer: true,
    };

    const { oppSpecies, hp, mp: oppMp, atk: oppAtk, def: oppDef, spd, brains: oppBrains } = estimateOpponentStats(wave);
    const oppEl = getSpeciesElementType(oppSpecies);
    const opponent: BattleFighter = {
      id: `adv-opp-${wave.waveNumber}`,
      name: oppSpecies.name,
      speciesId: oppSpecies.id,
      stage: oppSpecies.stage,
      crest: oppSpecies.crest,
      element: oppEl,
      currentHp: hp,
      maxHp: hp,
      mp: oppMp,
      maxMp: oppMp,
      sp: wave.waveNumber >= 4 ? 35 : 15,
      atk: oppAtk,
      def: oppDef,
      spd,
      brains: oppBrains,
      signatureMove: oppSpecies.signatureMove,
      equippedMoves: getOpponentTechniquesForSpecies(oppSpecies),
      isPlayer: false,
    };

    clearKoTimers();
    koPhaseRef.current = null;
    setKoPhase(null);
    hopeSecondWindUsedRef.current = false;
    primedElementRef.current = null;
    setPrimedElement(null);
    combosCountRef.current = 0;
    twinStrikesCountRef.current = 0;
    maxSingleHitRef.current = 0;
    lowestHpPctRef.current = player.maxHp > 0 ? Math.round((player.currentHp / player.maxHp) * 100) : 100;
    pendingResultRef.current = null;
    completionReportedRef.current = false;
    clearPendingCriticalCry();
    prevPlayerHpRef.current = player.currentHp;
    prevOpponentHpRef.current = opponent.currentHp;
    playerCriticalSpokenRef.current = false;
    opponentCriticalSpokenRef.current = false;
    setSelectedZoneId(zone.id);
    setActiveWave(wave);
    setPlayerFighter(player);
    setOpponentFighter(opponent);
    prewarmDigimonBattleCries({
      speciesId: player.speciesId,
      stage: player.stage,
      species,
      moveName: player.signatureMove.name,
      equippedMoveNames: (player.equippedMoves || []).map((m) => m.name),
      basicAttackName: 'Attack',
      opponent: {
        speciesId: opponent.speciesId,
        stage: opponent.stage,
        species: oppSpecies,
        moveName: opponent.signatureMove.name,
      },
    });
    preloadBattleVfxSheets([player.speciesId, opponent.speciesId]);

    const opening = determineOpeningTurn(player.name, player.spd, opponent.name, opponent.spd);
    setPlayerStatus(createInitialCombatStatus());
    setOpponentStatus(createInitialCombatStatus());
    setTurnTick(0);
    if (!opening.playerFirst) {
      playerActionReadyAtRef.current = Date.now() + 250;
    }
    setIsPlayerTurn(opening.playerFirst);

    setPlayerActionAnim('idle');
    setOpponentActionAnim('idle');
    setPlayerEffect('none');
    setOpponentEffect('none');
    setActiveVfx(null);
    setDamagePopups([]);
    setMeatUsed(0);
    setVitaminsUsed(0);
    setLastResult(null);
    timingComboRef.current = 0;
    setTimingComboStreak(0);
    setAssistUsedThisBattle(false);
    setActiveAssistFlash(null);
    setBattleLogs([
      {
        id: 'adv-spd',
        text: opening.logText,
        type: 'special',
      },
      {
        id: 'adv-start',
        text: `${zone.name} · Wave ${wave.waveNumber}: ${wave.bossFlavor}`,
        type: 'action',
      },
    ]);
    setView('battling');
  };

  const triggerEncounterIntoBattle = (zone: AdventureZone, wave: AdventureWave) => {
    if (encounterTimerRef.current !== null) return;
    if (prefersReducedMotion) {
      beginBattleEncounter(zone, wave);
      return;
    }
    setEncounterTransitioning(true);
    encounterTimerRef.current = window.setTimeout(() => {
      encounterTimerRef.current = null;
      setEncounterTransitioning(false);
      beginBattleEncounter(zone, wave);
    }, 340);
  };

  // Start Walking Expedition along the styled Biome Trail before Combat
  const startWaveBattle = (zone: AdventureZone, wave: AdventureWave) => {
    if (!species || pet.stage === 'egg') return;
    if (getEffectivePetCurrentHp(pet, persistentMaxHp) <= 0 || pet.energy < BATTLE_ENERGY_COST) {
      sound.playAlert();
      return;
    }

    unlockVoiceAudio();
    sound.playButton();
    triggerHaptic('medium');

    const rolledWalkLoot = rollWalkFoodDiscoveries(zone.id);
    walkLootRef.current = rolledWalkLoot;
    const safeWaveId = resolveSpeciesIdForSpriteMode(wave.speciesId, DIGIMON_DATABASE, spriteArtMode);
    const safeWave: AdventureWave =
      safeWaveId === wave.speciesId ? wave : { ...wave, speciesId: safeWaveId };
    const oppSpecies = DIGIMON_DATABASE[safeWave.speciesId] || DIGIMON_DATABASE['agumon'];
    const equippedMoves = getEquippedBattleMoves(pet, species);
    prewarmDigimonBattleCries({
      speciesId: species.id,
      stage: pet.stage,
      species,
      moveName: species.signatureMove.name,
      equippedMoveNames: equippedMoves.map((m) => m.name),
      basicAttackName: 'Attack',
      opponent: {
        speciesId: oppSpecies.id,
        stage: oppSpecies.stage,
        species: oppSpecies,
        moveName: oppSpecies.signatureMove.name,
      },
    });
    preloadBattleVfxSheets([species.id, safeWave.speciesId]);
    setSelectedZoneId(zone.id);
    setActiveWave(safeWave);
    setWalkLoot(rolledWalkLoot);
    setWalkLootClaimedIndex(0);
    setWalkDiscoveryBanner(null);
    setTrailForkEvent(rollTrailForkEvent());
    setForkChoiceResolved(false);
    forkEffectRef.current = {
      bonusSp: 0,
      bonusCrit: 0,
      bonusDmg: 0,
      bonusBits: 0,
      extraMushroom: 0,
      extraBerry: 0,
      hpBoost: 0,
    };
    setActiveTimingEvent(null);
    setWalkProgress(0);
    setView('walking');
  };

  const handleResolveTrailFork = (choice: TrailForkChoice) => {
    sound.playArcadeSuccess();
    triggerHaptic('medium');
    const eff = forkEffectRef.current;
    if (choice.effectKind === 'heal_hp_mp') {
      eff.hpBoost += Math.max(15, Math.round(persistentMaxHp * 0.3));
      eff.bonusSp += 10;
      setWalkDiscoveryBanner('Crystal Spring! +30% HP & +10 SP ready!');
    } else if (choice.effectKind === 'campfire_rest') {
      eff.hpBoost += Math.max(12, Math.round(persistentMaxHp * 0.25));
      eff.bonusDmg = 0.08;
      setWalkDiscoveryBanner('Cozy Campfire! +25% HP & +8% Strike Focus!');
    } else if (choice.effectKind === 'bits_cache') {
      eff.bonusBits += 45;
      eff.extraBerry += 1;
      setWalkDiscoveryBanner('Found Supply Crate: +45 Bits & +1 Berry!');
    } else if (choice.effectKind === 'berry_cache') {
      eff.extraBerry += 1;
      eff.extraMushroom += 1;
      setWalkDiscoveryBanner('Harvested +1 Digi-Berry & +1 Digi-Mushroom!');
    } else if (choice.effectKind === 'ambush_sp') {
      eff.bonusSp += 35;
      eff.bonusBits += 30;
      setWalkDiscoveryBanner('High Shortcut! +35 Opening SP & +30 Bits!');
    } else if (choice.effectKind === 'focus_crit') {
      eff.bonusCrit = 0.15;
      eff.bonusDmg = 0.12;
      setWalkDiscoveryBanner('Altar Focus! +15% Crit & +12% Damage!');
    }
    setForkChoiceResolved(true);
  };

  const handleTimingResult = (mode: BattleTimingMode, quality: 'perfect' | 'good' | 'miss') => {
    if (mode === 'strike') {
      strikeTimingRef.current = quality === 'miss' ? 'none' : quality;
    } else {
      guardTimingRef.current = quality === 'miss' ? 'none' : quality;
    }
    if (quality === 'perfect') {
      perfectHitsRef.current += 1;
      const next = Math.min(6, timingComboRef.current + 1);
      timingComboRef.current = next;
      setTimingComboStreak(next);
    } else if (quality === 'miss') {
      timingComboRef.current = 0;
      setTimingComboStreak(0);
    }
  };

  // Walking Expedition Timer Loop (pauses smoothly at 48% when a Trail Fork event occurs)
  useEffect(() => {
    if (view !== 'walking' || !activeWave) return;
    const isPausedAtFork = Boolean(trailForkEvent && !forkChoiceResolved && walkProgress >= 48);
    if (isPausedAtFork) return;

    const interval = window.setInterval(() => {
      setWalkProgress((prevPct) => {
        const nextPct = Math.min(100, prevPct + 2.5);
        if (trailForkEvent && !forkChoiceResolved && nextPct >= 48) {
          sound.playChirp();
          return 48;
        }
        const pct = Math.round(nextPct);

        if (pct >= 42 && walkLootRef.current.length >= 1) {
          setWalkLootClaimedIndex((prev) => {
            if (prev < 1) {
              sound.playEat();
              triggerHaptic('light');
              const item = walkLootRef.current[0];
              setWalkDiscoveryBanner(
                `Found +1 ${ADVENTURE_FOOD_META[item]?.label || 'Item'} on the trail!`
              );
              return 1;
            }
            return prev;
          });
        }

        if (pct >= 100) {
          window.clearInterval(interval);
          sound.playAlert();
          triggerHaptic('medium');
          triggerEncounterIntoBattle(selectedZone, activeWave);
        }
        return pct;
      });
    }, 65);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, activeWave, selectedZone, trailForkEvent, forkChoiceResolved, walkProgress >= 48]);

  // Enemy Turn Loop (runs once per turn transition & waits cleanly for player anim + voice)
  useEffect(() => {
    if (view !== 'battling' || isPlayerTurn) {
      opponentTurnLockRef.current = false;
      return;
    }
    if (opponentTurnLockRef.current) return;
    opponentTurnLockRef.current = true;

    let cancelled = false;
    const timers: number[] = [];
    const trackTimer = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(id);
      return id;
    };

    const applyPlayerTurnSkipOrReturn = (curPlayerStatus: CombatStatusState) => {
      const latestPf = latestBattleRef.current.playerFighter;
      const latestOf = latestBattleRef.current.opponentFighter;
      if (!latestPf || !latestOf || latestPf.currentHp <= 0 || latestOf.currentHp <= 0) {
        opponentTurnLockRef.current = false;
        return;
      }

      if (curPlayerStatus.stunned) {
        const clearedStatus: CombatStatusState = { ...curPlayerStatus, stunned: false, defending: false };
        const dot = tickEndOfTurnStatuses(latestPf, clearedStatus);
        setPlayerStatus(dot.nextStatus);
        showDamagePopup('player', 'STUNNED!', 'text-yellow-300 font-black');
        if (dot.totalDotDamage > 0) {
          setPlayerFighter((prev) =>
            prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - dot.totalDotDamage) } : null
          );
        }
        setBattleLogs((logs) => [
          {
            id: `stun-p-${Date.now()}`,
            text: `${latestPf.name} is Stunned and misses their turn!${dot.logs.length ? ` (${dot.logs.join(' ')})` : ''}`,
            type: 'special',
          },
          ...logs,
        ]);
        trackTimer(() => {
          opponentTurnLockRef.current = false;
          setTurnTick((t) => t + 1);
        }, 760);
        return;
      }

      opponentTurnLockRef.current = false;
      setIsPlayerTurn(true);
    };

    const executeOpponentTurn = () => {
      const {
        playerFighter: pf,
        opponentFighter: of,
        playerStatus: pStatus,
        opponentStatus: oStatus,
        activeWave: wave,
      } = latestBattleRef.current;
      if (!pf || !of || !wave || pf.currentHp <= 0 || of.currentHp <= 0) {
        opponentTurnLockRef.current = false;
        return;
      }

      if (oStatus.stunned) {
        const clearedOpp: CombatStatusState = { ...oStatus, stunned: false, defending: false };
        const dot = tickEndOfTurnStatuses(of, clearedOpp);
        setOpponentStatus(dot.nextStatus);
        showDamagePopup('opponent', 'STUNNED!', 'text-yellow-300 font-black');
        if (dot.totalDotDamage > 0) {
          setOpponentFighter((prev) =>
            prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - dot.totalDotDamage) } : null
          );
        }
        setBattleLogs((logs) => [
          {
            id: `stun-o-${Date.now()}`,
            text: `${of.name} is Stunned and couldn't move!${dot.logs.length ? ` (${dot.logs.join(' ')})` : ''}`,
            type: 'special',
          },
          ...logs,
        ]);
        trackTimer(() => {
          applyPlayerTurnSkipOrReturn({ ...pStatus, defending: false });
        }, 850);
        return;
      }

      const stageMods = getStageTierCombatModifiers(pet.stage, wave.stageLabel);
      const activeOppStatus: CombatStatusState = { ...oStatus, defending: false };
      const oppSpecies = DIGIMON_DATABASE[of.speciesId];
      const enemyBossCritBonus = wave.waveNumber >= 6 ? 0.06 : wave.waveNumber >= 4 ? 0.03 : 0;
      const aiAction = chooseSmartAiAction({
        opponent: of,
        player: pf,
        oppStatus: activeOppStatus,
        playerStatus: pStatus,
        oppSpecies,
        preferSpecialBias: wave.waveNumber >= 4 ? 0.14 : 0,
      });

      if (aiAction.kind === 'shield') {
        sound.playButton();
        triggerHaptic('light');
        const nextOpp: CombatStatusState = { ...activeOppStatus, defending: true };
        const dot = tickEndOfTurnStatuses(of, nextOpp);
        setOpponentStatus(dot.nextStatus);
        setOpponentEffect('shield');
        showDamagePopup('opponent', 'SHIELD UP', 'text-cyan-300 font-bold');
        setOpponentFighter((prev) =>
          prev
            ? {
                ...prev,
                sp: Math.min(100, prev.sp + 10),
                mp: Math.min(prev.maxMp || 100, (prev.mp ?? 0) + 12),
                currentHp: Math.max(0, prev.currentHp - dot.totalDotDamage),
              }
            : null
        );
        setBattleLogs((logs) => [
          {
            id: `opp-${Date.now()}`,
            text: `${of.name} raised Digi-Shield (-60% incoming DMG, +12 MP).${dot.logs.length ? ` ${dot.logs.join(' ')}` : ''}`,
            type: 'action',
          },
          ...logs,
        ]);
        trackTimer(() => {
          setOpponentEffect('none');
          applyPlayerTurnSkipOrReturn({ ...pStatus, defending: false });
        }, 950);
        return;
      }

      if (aiAction.kind === 'charge') {
        sound.playMedicine();
        triggerHaptic('medium');
        const nextOpp: CombatStatusState = { ...activeOppStatus, charged: true };
        const dot = tickEndOfTurnStatuses(of, nextOpp);
        setOpponentStatus(dot.nextStatus);
        setOpponentEffect('charge');
        showDamagePopup('opponent', 'CHARGED!', 'text-amber-300 font-bold');
        setOpponentFighter((prev) =>
          prev
            ? {
                ...prev,
                sp: Math.min(100, prev.sp + 35),
                mp: Math.min(prev.maxMp || 100, (prev.mp ?? 0) + 18),
                currentHp: Math.max(0, prev.currentHp - dot.totalDotDamage),
              }
            : null
        );
        setBattleLogs((logs) => [
          {
            id: `opp-${Date.now()}`,
            text: `${of.name} gathered battle energy (+35 SP, +18 MP & amplified next hit).${dot.logs.length ? ` ${dot.logs.join(' ')}` : ''}`,
            type: 'action',
          },
          ...logs,
        ]);
        trackTimer(() => {
          setOpponentEffect('none');
          applyPlayerTurnSkipOrReturn({ ...pStatus, defending: false });
        }, 950);
        return;
      }

      const isSignature = aiAction.kind === 'signature';
      const isTechnique = aiAction.kind === 'technique';
      const animDurationMs = isSignature ? 1820 : 1380;
      const hitDelayMs = isSignature ? 760 : 640;

      const moveEl = isSignature
        ? mapMoveTypeToElement(of.signatureMove, oppSpecies)
        : isTechnique
        ? aiAction.move.element
        : of.element || 'neutral';
      const scaledSigPower = Math.round(
        of.signatureMove.power * (0.76 + wave.statMultiplier * 0.2)
      );
      const movePower = isSignature
        ? scaledSigPower
        : isTechnique
        ? aiAction.move.power
        : 0;
      const tacticalEff = isSignature
        ? inferSignatureTacticalEffect(of.signatureMove.type)
        : isTechnique
        ? aiAction.move.tacticalEffect
        : undefined;

      const res = resolveTacticalAttack({
        attacker: of,
        defender: pf,
        attackerStatus: activeOppStatus,
        defenderStatus: pStatus,
        movePower,
        moveElement: moveEl,
        isSignature,
        isTechnique,
        tacticalEffect: tacticalEff,
        damageScaleMult: stageMods.enemyDamageMult,
        bonusCritChance: enemyBossCritBonus,
      });

      const atkSpec = isSignature
        ? classifyAttackVisual(of.signatureMove, oppSpecies)
        : isTechnique
        ? classifyAttackVisual(aiAction.move, oppSpecies)
        : aiAction.ranged
        ? getRangedVolleyVisual(moveEl, `${of.name} Shot`)
        : getBasicAttackVisual(moveEl, oppSpecies);

      const spokenMoveName = isSignature
        ? of.signatureMove.name
        : isTechnique
        ? aiAction.move.name
        : aiAction.ranged
        ? 'Energy Shot'
        : 'Strike';

      guardTimingRef.current = 'none';
      if (!res.dodged) {
        setActiveTimingEvent({
          id: Date.now() + Math.random(),
          mode: 'guard',
          durationMs: hitDelayMs,
          label: `INCOMING ${spokenMoveName.toUpperCase()} — GUARD NOW!`,
        });
      }

      battleSoundLibrary.playAttackSound({
        spec: atkSpec,
        isCrit: res.isCrit,
        isSuperEffective: res.typeMult > 1,
        isResisted: res.typeMult < 1,
      });
      playDigimonBattleCry({
        speciesId: of.speciesId,
        stage: of.stage,
        species: oppSpecies,
        kind: atkSpec.motion === 'melee' ? 'lunge' : 'cast',
        moveName: spokenMoveName,
        isSignatureOrSpecial: isSignature || isTechnique,
        actor: 'opponent',
      });
      triggerHaptic(isSignature || res.isCrit ? 'heavy' : 'medium');
      setOpponentActionAnim(atkSpec.motion === 'melee' ? 'attack_melee' : 'attack_ranged');
      setOpponentEffect(atkSpec.motion === 'melee' ? 'melee_rush' : 'ranged_cast');
      triggerAttackVfx('opponent', atkSpec, {
        attackerSpeciesId: of.speciesId,
        isCrit: res.isCrit,
        isSuperEffective: res.typeMult > 1,
        isResisted: res.typeMult < 1,
        isSignature,
        moveName: isSignature || isTechnique ? spokenMoveName : undefined,
      });

      setOpponentFighter((prev) => {
        if (!prev) return null;
        if (isSignature) return { ...prev, sp: Math.max(0, prev.sp - 50) };
        if (isTechnique) {
          return {
            ...prev,
            mp: Math.max(0, (prev.mp ?? 0) - aiAction.move.mpCost),
            sp: Math.min(100, prev.sp + 15),
          };
        }
        return {
          ...prev,
          sp: Math.min(100, prev.sp + (wave.waveNumber >= 4 ? 22 : 18)),
          mp: Math.min(prev.maxMp || 100, (prev.mp ?? 0) + 8),
        };
      });

      const dotOpp = tickEndOfTurnStatuses(of, res.nextAttackerStatus);
      const afterAttackPlayerStatus: CombatStatusState = { ...res.nextDefenderStatus, defending: false };

      const actionLabel = isSignature
        ? `${atkSpec.motion === 'melee' ? 'unleashed' : 'fired'} ${of.signatureMove.name} (${ATTACK_ELEMENT_META[moveEl].label})`
        : isTechnique
        ? `used ${aiAction.move.name} (${ATTACK_ELEMENT_META[moveEl].label})`
        : aiAction.ranged
        ? 'fired an energy shot'
        : 'attacked';
      const effectText = res.effectSummary ? ` [${res.effectSummary}]` : '';
      const dotText = dotOpp.logs.length ? ` ${dotOpp.logs.join(' ')}` : '';

      trackTimer(() => {
        setActiveTimingEvent(null);
        const guardQ = guardTimingRef.current;
        guardTimingRef.current = 'none';
        if (!res.dodged && guardQ === 'none') {
          timingComboRef.current = 0;
          setTimingComboStreak(0);
        }
        const streakStacks = guardQ === 'none' ? 0 : Math.max(0, timingComboRef.current - 1);
        const comboGuardBonus = Math.min(0.2, streakStacks * 0.04);
        const baseGuardMult = guardQ === 'perfect' ? 0.65 : guardQ === 'good' ? 0.82 : 1.0;
        const guardReduction = (1 - baseGuardMult) * crestTreeBonuses.guardPowerMult + comboGuardBonus;
        const guardMult = Math.max(0.35, 1 - guardReduction);
        const finalOppDamage = res.dodged ? 0 : Math.max(1, Math.round(res.damage * guardMult));
        let miracleRevive = false;
        let resolvedAfterStatus = afterAttackPlayerStatus;
        if (
          !res.dodged &&
          finalOppDamage >= pf.currentHp &&
          crestTreeBonuses.hasSecondWind &&
          !hopeSecondWindUsedRef.current
        ) {
          hopeSecondWindUsedRef.current = true;
          miracleRevive = true;
          resolvedAfterStatus = {
            ...afterAttackPlayerStatus,
            atkStage: Math.min(3, afterAttackPlayerStatus.atkStage + 1),
          };
        }

        if (res.dodged) {
          showDamagePopup('player', 'DODGED!', 'text-sky-300 font-black');
        } else {
          setPlayerEffect('hit');
          triggerArenaShake();
          const tagSuffix = res.effectTags.length ? ` · ${res.effectTags[0]}` : '';
          const guardPrefix =
            guardQ === 'perfect' ? 'PERFECT GUARD! ' : guardQ === 'good' ? 'GUARD! ' : '';
          showDamagePopup(
            'player',
            `${guardPrefix}${res.isCrit ? 'CRIT! ' : ''}${res.typeMult > 1 ? '1.5x ' : res.typeMult < 1 ? '0.75x RES ' : ''}-${finalOppDamage}${tagSuffix}`,
            guardQ === 'perfect'
              ? 'text-cyan-300 font-black'
              : res.isCrit
              ? 'text-yellow-300 font-black'
              : guardQ === 'good' || (pStatus.defending && !res.shieldBroken)
              ? 'text-cyan-300'
              : res.typeMult < 1
              ? 'text-slate-300 font-bold'
              : 'text-rose-400 font-extrabold'
          );
          if (miracleRevive) {
            showDamagePopup('player', 'MIRACLE OF HOPE!', 'text-amber-300 font-black');
          }
          const bonusGuardSp = guardQ === 'perfect' ? 8 + Math.min(8, streakStacks * 2) : 0;
          const bonusGuardMp = guardQ === 'perfect' ? 6 + Math.min(6, streakStacks * 2) : 0;
          setPlayerFighter((prev) =>
            prev
              ? {
                  ...prev,
                  currentHp: miracleRevive
                    ? Math.max(1, Math.round(prev.maxHp * 0.2))
                    : Math.max(0, prev.currentHp - finalOppDamage),
                  mp:
                    bonusGuardMp > 0
                      ? Math.min(prev.maxMp || 100, (prev.mp ?? 0) + bonusGuardMp)
                      : prev.mp,
                  sp: bonusGuardSp > 0 ? Math.min(100, prev.sp + bonusGuardSp) : prev.sp,
                }
              : null
          );
          if (res.drainHeal > 0 || res.recoilDamage > 0) {
            setOpponentFighter((prev) =>
              prev
                ? {
                    ...prev,
                    currentHp: Math.max(0, Math.min(prev.maxHp, prev.currentHp + res.drainHeal - res.recoilDamage)),
                  }
                : null
            );
          }
        }
        const streakGuardTag = streakStacks >= 1 && guardQ !== 'none' ? ` [${timingComboRef.current}x STREAK]` : '';
        setBattleLogs((logs) => [
          {
            id: `opp-${Date.now()}`,
            text: res.dodged
              ? `${of.name} ${actionLabel}, but ${pf.name} dodged with superior Speed!${dotText}`
              : `${of.name} ${actionLabel} for ${finalOppDamage} damage${guardQ === 'perfect' ? ' [PERFECT GUARD!]' : guardQ === 'good' ? ' [GUARDED]' : ''}${streakGuardTag}${res.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${res.typeMult > 1 ? ' [1.5x ADV!]' : res.typeMult < 1 ? ' [0.75x Resisted]' : ''}!${miracleRevive ? ' [Miracle of Hope endured at 20% HP + ATK Up!]' : ''}${effectText}${dotText}`,
            type: isSignature || res.isCrit || miracleRevive ? 'special' : 'damage',
          },
          ...logs,
        ]);
        setPlayerStatus(resolvedAfterStatus);
        setOpponentStatus(dotOpp.nextStatus);
        if (dotOpp.totalDotDamage > 0) {
          showDamagePopup('opponent', `DOT -${dotOpp.totalDotDamage}`, 'text-orange-300 font-bold');
          setOpponentFighter((prev) =>
            prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - dotOpp.totalDotDamage) } : null
          );
        }
      }, hitDelayMs);

      trackTimer(() => {
        if (!koPhaseRef.current) {
          setOpponentActionAnim('idle');
        }
        setOpponentEffect('none');
        setPlayerEffect('none');
        setActiveVfx(null);

        const waitFinishAt = Date.now();
        const returnControlWhenQuiet = () => {
          if (koPhaseRef.current) {
            opponentTurnLockRef.current = false;
            return;
          }
          if (digimonVoice.isSpeaking() && Date.now() - waitFinishAt < 900) {
            trackTimer(returnControlWhenQuiet, 100);
            return;
          }
          applyPlayerTurnSkipOrReturn(afterAttackPlayerStatus);
        };
        trackTimer(returnControlWhenQuiet, 140);
      }, animDurationMs);
    };

    const initialWaitMs = Math.max(0, playerActionReadyAtRef.current - Date.now()) + 680;
    trackTimer(() => {
      const voiceWaitStart = Date.now();
      const waitForPlayerVoice = () => {
        if (digimonVoice.isSpeaking() && Date.now() - voiceWaitStart < 1400) {
          trackTimer(waitForPlayerVoice, 100);
          return;
        }
        trackTimer(executeOpponentTurn, 160);
      };
      waitForPlayerVoice();
    }, initialWaitMs);

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      opponentTurnLockRef.current = false;
    };
  }, [isPlayerTurn, view, pet.stage, turnTick]);

  // Detect Battle Completion & Critical HP Battle Cries
  useEffect(() => {
    if (view !== 'battling' || !playerFighter || !opponentFighter || !activeWave) {
      clearPendingCriticalCry();
      return;
    }
    if (completionReportedRef.current) {
      clearPendingCriticalCry();
      return;
    }

    const walkCounts: Record<AdventureFoodKind, number> = {
      mushroom: forkEffectRef.current.extraMushroom,
      berry: forkEffectRef.current.extraBerry,
      carrot: 0,
      broccoli: 0,
      banana: 0,
      melon: 0,
      fish: 0,
    };
    for (const f of walkLootRef.current) {
      walkCounts[f] = (walkCounts[f] || 0) + 1;
    }
    const forkBonusBits = forkEffectRef.current.bonusBits;

    const triggerAdventureKoSequence = (
      won: boolean,
      result: AdventureBattleResult,
      zoneIdForReroll?: string
    ) => {
      const outcome: 'victory' | 'defeat' = won ? 'victory' : 'defeat';
      clearKoTimers();
      koPhaseRef.current = outcome;
      setKoPhase(outcome);
      pendingResultRef.current = result;
      setIsPlayerTurn(false);
      setActiveTimingEvent(null);
      clearPendingCriticalCry();
      digimonVoice.stopSpeaking();

      const startDelayMs = 420;
      const t1 = window.setTimeout(() => {
        setPlayerEffect('none');
        setOpponentEffect('none');
        setActiveVfx(null);
        sound.playFaint();
        triggerHaptic('medium');
        if (won) {
          setOpponentActionAnim('faint');
          setPlayerActionAnim('idle');
          showDamagePopup('opponent', 'K.O.!', 'text-rose-300 font-black text-sm');
        } else {
          setPlayerActionAnim('faint');
          setOpponentActionAnim('idle');
          showDamagePopup('player', 'FAINTED!', 'text-rose-400 font-black text-sm');
        }
      }, startDelayMs);

      const t2 = window.setTimeout(() => {
        if (won) {
          setPlayerActionAnim('happy');
        } else {
          setOpponentActionAnim('happy');
        }
      }, startDelayMs + 720);

      const t3 = window.setTimeout(() => {
        if (won) sound.playVictory();
        if (!won && zoneIdForReroll) {
          rerollZoneWaves(zoneIdForReroll);
        }
        pendingResultRef.current = null;
        koPhaseRef.current = null;
        setKoPhase(null);
        setLastResult(result);
        onAdventureComplete(result);
        setView(outcome);
      }, startDelayMs + 1480);

      koTimersRef.current.push(t1, t2, t3);
    };

    if (playerFighter.maxHp > 0) {
      const pct = Math.round((playerFighter.currentHp / playerFighter.maxHp) * 100);
      if (pct < lowestHpPctRef.current) lowestHpPctRef.current = pct;
    }
    if (opponentFighter.currentHp <= 0) {
      completionReportedRef.current = true;

      const prevCleared = clearedMap[selectedZone.id] ?? 0;
      const isFirstClearOfWave = activeWave.waveNumber > prevCleared;
      const isBossWave = activeWave.waveNumber === selectedZone.waves.length;
      const ownedRelics = pet.ownedSpecialItems || [];
      const unlockedRelicId =
        isBossWave &&
        selectedZone.firstClearRelicId &&
        !ownedRelics.includes(selectedZone.firstClearRelicId)
          ? selectedZone.firstClearRelicId
          : undefined;

      // Net Ocean Boss special supply bonus if no Crest relic attached
      const supplyCacheBonusBits = isBossWave && isFirstClearOfWave && !selectedZone.firstClearRelicId ? 200 : 0;
      const supplyCacheBonusMeat = isBossWave && isFirstClearOfWave && !selectedZone.firstClearRelicId ? 3 : 0;
      const supplyCacheBonusVit = isBossWave && isFirstClearOfWave && !selectedZone.firstClearRelicId ? 2 : 0;

      // Sparse biome-themed food drops (e.g. fish in water zones); Prime Sirloin strictly Ultimate/Mega only
      const battleFood = rollBattleFoodDrops(activeWave.stageLabel, selectedZone.id);
      const enemySpecies = DIGIMON_DATABASE[opponentFighter.speciesId] || DIGIMON_DATABASE[activeWave.speciesId];
      const statYield = computeBattleStatYield({
        enemySpecies,
        playerStage: pet.stage,
        won: true,
      });

      const result: AdventureBattleResult = {
        zoneId: selectedZone.id,
        waveNumber: activeWave.waveNumber,
        won: true,
        strengthGained: activeWave.strengthReward + (isFirstClearOfWave ? 2 : 0),
        dpGained: activeWave.dpReward + (isFirstClearOfWave ? 5 : 0),
        effortGained: activeWave.effortReward,
        bitsGained: Math.round(
          (activeWave.bitsReward + supplyCacheBonusBits + (isFirstClearOfWave ? 20 : 0) + forkBonusBits) *
            chipBonuses.bitsMult
        ),
        meatGained: activeWave.meatDrop + supplyCacheBonusMeat,
        vitaminsGained: activeWave.vitaminDrop + supplyCacheBonusVit,
        mushroomGained: walkCounts.mushroom + battleFood.mushroom,
        berryGained: walkCounts.berry + battleFood.berry,
        carrotGained: walkCounts.carrot + battleFood.carrot,
        broccoliGained: walkCounts.broccoli + battleFood.broccoli,
        bananaGained: walkCounts.banana + battleFood.banana,
        melonGained: walkCounts.melon + battleFood.melon,
        fishGained: walkCounts.fish + battleFood.fish,
        sirloinGained: battleFood.sirloin,
        walkFoodFound: walkLootRef.current,
        unlockedRelicId,
        meatUsed,
        vitaminsUsed,
        remainingHp: Math.max(0, playerFighter.currentHp),
        isFirstClearOfWave,
        opponentName: opponentFighter.name,
        opponentSpeciesId: opponentFighter.speciesId,
        statYield,
        perfectHits: perfectHitsRef.current,
        assistUses: assistUsedThisBattle ? 1 : 0,
        moveUsageCounts: { ...moveUsageCountsRef.current },
        combosTriggered: combosCountRef.current,
        twinStrikesTriggered: twinStrikesCountRef.current,
        maxSingleHit: maxSingleHitRef.current,
        lowestHpPct: lowestHpPctRef.current,
        miracleUsed: hopeSecondWindUsedRef.current,
      };

      moveUsageCountsRef.current = {};
      triggerAdventureKoSequence(true, result);
      return;
    } else if (playerFighter.currentHp <= 0) {
      completionReportedRef.current = true;
      const result: AdventureBattleResult = {
        zoneId: selectedZone.id,
        waveNumber: activeWave.waveNumber,
        won: false,
        strengthGained: 2,
        dpGained: 5,
        effortGained: 1,
        bitsGained: 15 + forkBonusBits,
        meatGained: 0,
        vitaminsGained: 0,
        mushroomGained: walkCounts.mushroom,
        berryGained: walkCounts.berry,
        carrotGained: walkCounts.carrot,
        broccoliGained: walkCounts.broccoli,
        bananaGained: walkCounts.banana,
        melonGained: walkCounts.melon,
        fishGained: walkCounts.fish,
        sirloinGained: 0,
        walkFoodFound: walkLootRef.current,
        meatUsed,
        vitaminsUsed,
        remainingHp: 0,
        isFirstClearOfWave: false,
        opponentName: opponentFighter.name,
        opponentSpeciesId: opponentFighter.speciesId,
        perfectHits: perfectHitsRef.current,
        assistUses: assistUsedThisBattle ? 1 : 0,
        moveUsageCounts: { ...moveUsageCountsRef.current },
        combosTriggered: combosCountRef.current,
        twinStrikesTriggered: twinStrikesCountRef.current,
        maxSingleHit: maxSingleHitRef.current,
        lowestHpPct: lowestHpPctRef.current,
        miracleUsed: hopeSecondWindUsedRef.current,
      };

      moveUsageCountsRef.current = {};
      triggerAdventureKoSequence(false, result, selectedZone.id);
      return;
    }

    const playerCritThreshold = Math.max(1, Math.round(playerFighter.maxHp * 0.3));
    const playerHealResetThreshold = Math.round(playerFighter.maxHp * 0.4);
    if (playerFighter.currentHp > playerHealResetThreshold) {
      playerCriticalSpokenRef.current = false;
    } else if (
      playerFighter.currentHp <= playerCritThreshold &&
      playerFighter.currentHp < prevPlayerHpRef.current &&
      !playerCriticalSpokenRef.current
    ) {
      playerCriticalSpokenRef.current = true;
      scheduleCriticalCryWhenQuiet({
        speciesId: playerFighter.speciesId,
        stage: playerFighter.stage,
        species,
        kind: 'critical',
        actor: 'player',
      });
    }

    const oppCritThreshold = Math.max(1, Math.round(opponentFighter.maxHp * 0.3));
    const oppSpecies = DIGIMON_DATABASE[opponentFighter.speciesId];
    if (
      opponentFighter.currentHp <= oppCritThreshold &&
      opponentFighter.currentHp < prevOpponentHpRef.current &&
      !opponentCriticalSpokenRef.current
    ) {
      opponentCriticalSpokenRef.current = true;
      if (criticalCryTimerRef.current === null) {
        scheduleCriticalCryWhenQuiet({
          speciesId: opponentFighter.speciesId,
          stage: opponentFighter.stage,
          species: oppSpecies,
          kind: 'critical',
          actor: 'opponent',
        });
      }
    }

    prevPlayerHpRef.current = playerFighter.currentHp;
    prevOpponentHpRef.current = opponentFighter.currentHp;
  }, [
    playerFighter?.currentHp,
    opponentFighter?.currentHp,
    view,
    activeWave,
    selectedZone,
    clearedMap,
    pet.ownedSpecialItems,
    meatUsed,
    vitaminsUsed,
    onAdventureComplete,
  ]);

  // Player Combat Actions
  const handlePlayerAttack = () => {
    if (!isPlayerTurn || !playerFighter || !opponentFighter || !activeWave) return;
    const hitDelayMs = 640;
    const animDurationMs = 1380;
    playerActionReadyAtRef.current = Date.now() + animDurationMs;
    setIsPlayerTurn(false);

    const stageMods = getStageTierCombatModifiers(pet.stage, activeWave.stageLabel);
    const activePlayerStatus: CombatStatusState = { ...playerStatus, defending: false };
    const res = resolveTacticalAttack({
      attacker: playerFighter,
      defender: opponentFighter,
      attackerStatus: activePlayerStatus,
      defenderStatus: opponentStatus,
      movePower: 0,
      moveElement: playerFighter.element || 'neutral',
      damageScaleMult: stageMods.playerDamageMult * (1 + forkEffectRef.current.bonusDmg),
      bonusCritChance: forkEffectRef.current.bonusCrit + chipBonuses.critChanceBonus,
    });

    strikeTimingRef.current = 'none';
    if (!res.dodged) {
      setActiveTimingEvent({
        id: Date.now() + Math.random(),
        mode: 'strike',
        durationMs: hitDelayMs,
        label: 'STRIKE TIMING — TAP TO BOOST!',
      });
    }

    const atkSpec = getBasicAttackVisual(playerFighter.element || 'neutral', species);
    battleSoundLibrary.playAttackSound({
      spec: atkSpec,
      isCrit: res.isCrit,
      isSuperEffective: res.typeMult > 1,
      isResisted: res.typeMult < 1,
    });
    playDigimonBattleCry({
      speciesId: playerFighter.speciesId,
      stage: playerFighter.stage,
      species,
      kind: 'lunge',
      moveName: 'Attack',
      actor: 'player',
    });
    triggerHaptic(res.isCrit ? 'heavy' : 'medium');
    setPlayerActionAnim('attack_melee');
    setPlayerEffect('melee_rush');
    triggerAttackVfx('player', atkSpec, {
      isCrit: res.isCrit,
      isSuperEffective: res.typeMult > 1,
      isResisted: res.typeMult < 1,
    });

    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            sp: Math.min(100, prev.sp + 20),
            mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + 8),
          }
        : null
    );
    const dotPlayer = tickEndOfTurnStatuses(playerFighter, res.nextAttackerStatus);
    const dotText = dotPlayer.logs.length ? ` ${dotPlayer.logs.join(' ')}` : '';
    const attackerName = playerFighter.name;
    const defenderName = opponentFighter.name;

    setTimeout(() => {
      setActiveTimingEvent(null);
      const strikeQ = strikeTimingRef.current;
      strikeTimingRef.current = 'none';
      if (!res.dodged && strikeQ === 'none') {
        timingComboRef.current = 0;
        setTimingComboStreak(0);
      }
      const streakStacks = strikeQ === 'none' ? 0 : Math.max(0, timingComboRef.current - 1);
      const baseStrikeMult = strikeQ === 'perfect' ? 1.25 : strikeQ === 'good' ? 1.12 : 1.0;
      const strikeMult =
        baseStrikeMult +
        Math.min(0.3, streakStacks * 0.06) +
        (strikeQ === 'perfect' ? chipBonuses.perfectTimingBonus : 0);
      let rawFinal = res.dodged ? 0 : Math.max(1, Math.round(res.damage * strikeMult));
      if (!res.dodged && res.isCrit && chipBonuses.critDamageBonus > 0) {
        rawFinal = Math.round(rawFinal * (1 + chipBonuses.critDamageBonus));
      }
      if (!res.dodged && res.typeMult > 1.05 && chipBonuses.superEffectiveBonus > 0) {
        rawFinal = Math.round(rawFinal * (1 + chipBonuses.superEffectiveBonus));
      }
      const chainCombo = !res.dodged ? checkElementalChainCombo(primedElementRef.current, playerFighter.element || 'neutral') : null;
      if (chainCombo) rawFinal = Math.max(1, Math.round(rawFinal * chainCombo.bonusDamageMult));
      const comboStatusOut = chainCombo
        ? applyElementalComboEffect({
            combo: chainCombo,
            attackerStatus: dotPlayer.nextStatus,
            defenderStatus: res.nextDefenderStatus,
            playerMaxHp: playerFighter.maxHp,
          })
        : { nextAttackerStatus: dotPlayer.nextStatus, nextDefenderStatus: res.nextDefenderStatus, hpHeal: 0, mpHeal: 0 };
      let twinStrikeBonus = 0;
      if (!res.dodged && overclockBonuses.multiHitPct > 0 && Math.random() * 100 < overclockBonuses.multiHitPct) {
        twinStrikeBonus = Math.max(4, Math.round(rawFinal * 0.34));
        rawFinal += twinStrikeBonus;
        twinStrikesCountRef.current += 1;
      }
      const finalDamage = rawFinal;

      if (res.dodged) {
        showDamagePopup('opponent', 'DODGED!', 'text-sky-300 font-black');
      } else {
        if (finalDamage > maxSingleHitRef.current) maxSingleHitRef.current = finalDamage;
        const atkEl = playerFighter.element || 'neutral';
        if (chainCombo) {
          combosCountRef.current += 1;
          primedElementRef.current = null;
          setPrimedElement(null);
          showDamagePopup('opponent', chainCombo.popupText, `${chainCombo.badgeClass} font-black text-xs`);
        } else {
          primedElementRef.current = atkEl;
          setPrimedElement(atkEl);
        }
        setOpponentEffect('hit');
        triggerArenaShake();
        const timingPrefix =
          strikeQ === 'perfect' ? 'PERFECT! ' : strikeQ === 'good' ? 'GOOD! ' : '';
        showDamagePopup(
          'opponent',
          `${timingPrefix}${res.isCrit ? 'CRIT! ' : ''}${res.typeMult > 1 ? '1.5x ADV! ' : res.typeMult < 1 ? '0.75x RES ' : ''}-${finalDamage}${res.isCrit ? '!' : ''}${twinStrikeBonus > 0 ? ' · X-TWIN!' : ''}`,
          strikeQ === 'perfect'
            ? 'text-amber-300 font-black'
            : res.isCrit
            ? 'text-yellow-300 font-black'
            : res.typeMult > 1
            ? 'text-emerald-300 font-extrabold'
            : res.typeMult < 1
            ? 'text-slate-400 font-bold'
            : 'text-amber-300 font-bold'
        );
        if (comboStatusOut.hpHeal > 0 || comboStatusOut.mpHeal > 0) {
          setPlayerFighter((prev) =>
            prev
              ? {
                  ...prev,
                  currentHp: Math.min(prev.maxHp, prev.currentHp + comboStatusOut.hpHeal),
                  mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + comboStatusOut.mpHeal),
                }
              : null
          );
        }
        setOpponentFighter((prev) =>
          prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - finalDamage) } : null
        );
      }
      const comboLogSuffix = streakStacks >= 1 && strikeQ !== 'none' ? ` [${timingComboRef.current}x STREAK]` : '';
      const chainLogSuffix = chainCombo ? ` · ⚡ ${chainCombo.name} (${chainCombo.shortDesc})` : '';
      setBattleLogs((logs) => [
        {
          id: `pl-${Date.now()}`,
          text: res.dodged
            ? `${attackerName} struck ${defenderName}, but it dodged! (+8 MP)${dotText}`
            : `${attackerName} struck ${defenderName} for ${finalDamage} damage (+8 MP)${twinStrikeBonus > 0 ? ` [X-Twin +${twinStrikeBonus}!]` : ''}${strikeQ === 'perfect' ? ' [PERFECT +25%!]' : strikeQ === 'good' ? ' [GOOD +12%]' : ''}${comboLogSuffix}${chainLogSuffix}${res.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${res.typeMult > 1 ? ' [1.5x ADV!]' : res.typeMult < 1 ? ' [0.75x Resisted]' : ''}!${dotText}`,
          type: res.isCrit || strikeQ === 'perfect' || twinStrikeBonus > 0 || Boolean(chainCombo) ? 'special' : 'damage',
        },
        ...logs,
      ]);
      setPlayerStatus(comboStatusOut.nextAttackerStatus);
      setOpponentStatus(comboStatusOut.nextDefenderStatus);
      if (dotPlayer.totalDotDamage > 0) {
        showDamagePopup('player', `DOT -${dotPlayer.totalDotDamage}`, 'text-orange-300 font-bold');
        setPlayerFighter((prev) =>
          prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - dotPlayer.totalDotDamage) } : null
        );
      }
    }, hitDelayMs);

    setTimeout(() => {
      if (!koPhaseRef.current) {
        setPlayerActionAnim('idle');
      }
      setPlayerEffect('none');
      setOpponentEffect('none');
      setActiveVfx(null);
    }, animDurationMs);
  };

  const handlePlayerSpecial = () => {
    if (!isPlayerTurn || !playerFighter || !opponentFighter || !activeWave || playerFighter.sp < 50) return;
    const hitDelayMs = 760;
    const animDurationMs = 1820;
    playerActionReadyAtRef.current = Date.now() + animDurationMs;
    setIsPlayerTurn(false);

    const stageMods = getStageTierCombatModifiers(pet.stage, activeWave.stageLabel);
    const activePlayerStatus: CombatStatusState = { ...playerStatus, defending: false };
    const moveEl = mapMoveTypeToElement(playerFighter.signatureMove, species);
    const res = resolveTacticalAttack({
      attacker: playerFighter,
      defender: opponentFighter,
      attackerStatus: activePlayerStatus,
      defenderStatus: opponentStatus,
      movePower: playerFighter.signatureMove.power,
      moveElement: moveEl,
      isSignature: true,
      tacticalEffect: inferSignatureTacticalEffect(playerFighter.signatureMove.type),
      damageScaleMult: stageMods.playerDamageMult * (1 + forkEffectRef.current.bonusDmg),
      bonusCritChance: forkEffectRef.current.bonusCrit + chipBonuses.critChanceBonus,
    });

    strikeTimingRef.current = 'none';
    setActiveTimingEvent({
      id: Date.now() + Math.random(),
      mode: 'strike',
      durationMs: hitDelayMs,
      label: `CHARGE ${playerFighter.signatureMove.name.toUpperCase()}!`,
    });

    const moveSpec = classifyAttackVisual(playerFighter.signatureMove, species);
    battleSoundLibrary.playAttackSound({
      spec: moveSpec,
      isCrit: res.isCrit,
      isSuperEffective: res.typeMult > 1,
      isResisted: res.typeMult < 1,
    });
    playDigimonBattleCry({
      speciesId: playerFighter.speciesId,
      stage: playerFighter.stage,
      species,
      kind: moveSpec.motion === 'melee' ? 'lunge' : 'cast',
      moveName: playerFighter.signatureMove.name,
      isSignatureOrSpecial: true,
      actor: 'player',
    });
    triggerHaptic('heavy');
    setPlayerActionAnim(moveSpec.motion === 'melee' ? 'attack_melee' : 'attack_ranged');
    setPlayerEffect(moveSpec.motion === 'melee' ? 'melee_rush' : 'ranged_cast');
    triggerAttackVfx('player', moveSpec, {
      isCrit: res.isCrit,
      isSuperEffective: res.typeMult > 1,
      isResisted: res.typeMult < 1,
      isSignature: true,
      moveName: playerFighter.signatureMove.name,
    });

    setPlayerFighter((prev) => (prev ? { ...prev, sp: Math.max(0, prev.sp - 50) } : null));
    const dotPlayer = tickEndOfTurnStatuses(playerFighter, res.nextAttackerStatus);
    const effText = res.effectSummary ? ` [${res.effectSummary}]` : '';
    const dotText = dotPlayer.logs.length ? ` ${dotPlayer.logs.join(' ')}` : '';
    const attackerName = playerFighter.name;
    const sigName = playerFighter.signatureMove.name;

    setTimeout(() => {
      setActiveTimingEvent(null);
      const strikeQ = strikeTimingRef.current;
      strikeTimingRef.current = 'none';
      if (strikeQ === 'none') {
        timingComboRef.current = 0;
        setTimingComboStreak(0);
      }
      const streakStacks = strikeQ === 'none' ? 0 : Math.max(0, timingComboRef.current - 1);
      const baseStrikeMult = strikeQ === 'perfect' ? 1.25 : strikeQ === 'good' ? 1.12 : 1.0;
      const strikeMult =
        baseStrikeMult +
        Math.min(0.3, streakStacks * 0.06) +
        (strikeQ === 'perfect' ? chipBonuses.perfectTimingBonus : 0);
      let rawFinal = Math.max(1, Math.round(res.damage * strikeMult));
      if (res.isCrit && chipBonuses.critDamageBonus > 0) {
        rawFinal = Math.round(rawFinal * (1 + chipBonuses.critDamageBonus));
      }
      if (res.typeMult > 1.05 && chipBonuses.superEffectiveBonus > 0) {
        rawFinal = Math.round(rawFinal * (1 + chipBonuses.superEffectiveBonus));
      }
      const chainCombo = checkElementalChainCombo(primedElementRef.current, moveEl);
      if (chainCombo) rawFinal = Math.max(1, Math.round(rawFinal * chainCombo.bonusDamageMult));
      const comboStatusOut = chainCombo
        ? applyElementalComboEffect({
            combo: chainCombo,
            attackerStatus: dotPlayer.nextStatus,
            defenderStatus: res.nextDefenderStatus,
            playerMaxHp: playerFighter.maxHp,
          })
        : { nextAttackerStatus: dotPlayer.nextStatus, nextDefenderStatus: res.nextDefenderStatus, hpHeal: 0, mpHeal: 0 };
      let twinStrikeBonus = 0;
      if (overclockBonuses.multiHitPct > 0 && Math.random() * 100 < overclockBonuses.multiHitPct) {
        twinStrikeBonus = Math.max(4, Math.round(rawFinal * 0.34));
        rawFinal += twinStrikeBonus;
        twinStrikesCountRef.current += 1;
      }
      const finalDamage = rawFinal;
      if (finalDamage > maxSingleHitRef.current) maxSingleHitRef.current = finalDamage;
      if (chainCombo) {
        combosCountRef.current += 1;
        primedElementRef.current = null;
        setPrimedElement(null);
        showDamagePopup('opponent', chainCombo.popupText, `${chainCombo.badgeClass} font-black text-xs`);
      } else {
        primedElementRef.current = moveEl;
        setPrimedElement(moveEl);
      }

      setOpponentEffect('hit');
      triggerArenaShake();
      const tagSuffix = res.effectTags.length ? ` · ${res.effectTags[0]}` : '';
      const timingPrefix =
        strikeQ === 'perfect' ? 'PERFECT! ' : strikeQ === 'good' ? 'GOOD! ' : '';
      showDamagePopup(
        'opponent',
        `${timingPrefix}${res.isCrit ? 'CRIT! ' : ''}${res.typeMult > 1 ? '1.5x ADV! ' : res.typeMult < 1 ? '0.75x RES ' : ''}-${finalDamage}${tagSuffix}${twinStrikeBonus > 0 ? ' · X-TWIN!' : ''}`,
        strikeQ === 'perfect'
          ? 'text-amber-300 font-black'
          : res.isCrit
          ? 'text-yellow-300 font-black'
          : res.typeMult > 1
          ? 'text-emerald-300 font-extrabold'
          : res.typeMult < 1
          ? 'text-slate-400 font-bold'
          : 'text-orange-400 font-extrabold'
      );
      setOpponentFighter((prev) =>
        prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - finalDamage) } : null
      );
      if (res.drainHeal > 0 || res.recoilDamage > 0 || comboStatusOut.hpHeal > 0 || comboStatusOut.mpHeal > 0) {
        setPlayerFighter((prev) =>
          prev
            ? {
                ...prev,
                currentHp: Math.max(0, Math.min(prev.maxHp, prev.currentHp + res.drainHeal + comboStatusOut.hpHeal - res.recoilDamage)),
                mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + comboStatusOut.mpHeal),
              }
            : null
        );
      }
      const comboLogSuffix = streakStacks >= 1 && strikeQ !== 'none' ? ` [${timingComboRef.current}x STREAK]` : '';
      const chainLogSuffix = chainCombo ? ` · ⚡ ${chainCombo.name} (${chainCombo.shortDesc})` : '';
      setBattleLogs((logs) => [
        {
          id: `pl-${Date.now()}`,
          text: `${attackerName} unleashed ${sigName} (${ATTACK_ELEMENT_META[moveEl].label}) for ${finalDamage} damage${twinStrikeBonus > 0 ? ` [X-Twin +${twinStrikeBonus}!]` : ''}${strikeQ === 'perfect' ? ' [PERFECT +25%!]' : strikeQ === 'good' ? ' [GOOD +12%]' : ''}${comboLogSuffix}${chainLogSuffix}${res.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${res.typeMult > 1 ? ' [1.5x ADV!]' : res.typeMult < 1 ? ' [0.75x Resisted]' : ''}!${effText}${dotText}`,
          type: 'special',
        },
        ...logs,
      ]);
      setPlayerStatus(comboStatusOut.nextAttackerStatus);
      setOpponentStatus(comboStatusOut.nextDefenderStatus);
      if (dotPlayer.totalDotDamage > 0) {
        showDamagePopup('player', `DOT -${dotPlayer.totalDotDamage}`, 'text-orange-300 font-bold');
        setPlayerFighter((prev) =>
          prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - dotPlayer.totalDotDamage) } : null
        );
      }
    }, hitDelayMs);

    setTimeout(() => {
      if (!koPhaseRef.current) {
        setPlayerActionAnim('idle');
      }
      setPlayerEffect('none');
      setOpponentEffect('none');
      setActiveVfx(null);
    }, animDurationMs);
  };

  const handleUseLearnedTechnique = (move: BattleMove) => {
    if (!isPlayerTurn || !playerFighter || !opponentFighter || !activeWave) return;
    const effectiveMpCost = getDiscountedMpCost(move.mpCost, crestTreeBonuses.mpCostMult);
    const currentMp = playerFighter.mp ?? 0;
    if (currentMp < effectiveMpCost) return;

    const hitDelayMs = 640;
    const animDurationMs = 1380;
    playerActionReadyAtRef.current = Date.now() + animDurationMs;
    setIsPlayerTurn(false);
    const stageMods = getStageTierCombatModifiers(pet.stage, activeWave.stageLabel);
    const activePlayerStatus: CombatStatusState = { ...playerStatus, defending: false };
    const res = resolveTacticalAttack({
      attacker: playerFighter,
      defender: opponentFighter,
      attackerStatus: activePlayerStatus,
      defenderStatus: opponentStatus,
      movePower: move.power,
      moveElement: move.element,
      isTechnique: true,
      tacticalEffect: move.tacticalEffect,
      damageScaleMult: stageMods.playerDamageMult * (1 + forkEffectRef.current.bonusDmg),
      bonusCritChance: forkEffectRef.current.bonusCrit + chipBonuses.critChanceBonus,
    });

    if (!res.dodged) {
      moveUsageCountsRef.current[move.id] = (moveUsageCountsRef.current[move.id] || 0) + 1;
    }

    strikeTimingRef.current = 'none';
    if (!res.dodged) {
      setActiveTimingEvent({
        id: Date.now() + Math.random(),
        mode: 'strike',
        durationMs: hitDelayMs,
        label: `AMPLIFY ${move.name.toUpperCase()}!`,
      });
    }

    const moveSpec = classifyAttackVisual(move, species);
    battleSoundLibrary.playAttackSound({
      spec: moveSpec,
      isCrit: res.isCrit,
      isSuperEffective: res.typeMult > 1,
      isResisted: res.typeMult < 1,
    });
    playDigimonBattleCry({
      speciesId: playerFighter.speciesId,
      stage: playerFighter.stage,
      species,
      kind: moveSpec.motion === 'melee' ? 'lunge' : 'cast',
      moveName: move.name,
      isSignatureOrSpecial: true,
      actor: 'player',
    });
    triggerHaptic('heavy');
    setPlayerActionAnim(moveSpec.motion === 'melee' ? 'attack_melee' : 'attack_ranged');
    setPlayerEffect(moveSpec.motion === 'melee' ? 'melee_rush' : 'ranged_cast');
    triggerAttackVfx('player', moveSpec, {
      isCrit: res.isCrit,
      isSuperEffective: res.typeMult > 1,
      isResisted: res.typeMult < 1,
      moveName: move.name,
    });

    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            mp: Math.max(0, (prev.mp ?? 0) - effectiveMpCost),
            sp: Math.min(100, prev.sp + 15),
          }
        : null
    );
    const dotPlayer = tickEndOfTurnStatuses(playerFighter, res.nextAttackerStatus);
    const effText = res.effectSummary ? ` [${res.effectSummary}]` : '';
    const dotText = dotPlayer.logs.length ? ` ${dotPlayer.logs.join(' ')}` : '';
    const attackerName = playerFighter.name;
    const defenderName = opponentFighter.name;

    setTimeout(() => {
      setActiveTimingEvent(null);
      const strikeQ = strikeTimingRef.current;
      strikeTimingRef.current = 'none';
      if (!res.dodged && strikeQ === 'none') {
        timingComboRef.current = 0;
        setTimingComboStreak(0);
      }
      const streakStacks = strikeQ === 'none' ? 0 : Math.max(0, timingComboRef.current - 1);
      const baseStrikeMult = strikeQ === 'perfect' ? 1.25 : strikeQ === 'good' ? 1.12 : 1.0;
      const strikeMult =
        baseStrikeMult +
        Math.min(0.3, streakStacks * 0.06) +
        (strikeQ === 'perfect' ? chipBonuses.perfectTimingBonus : 0);
      let rawFinal = res.dodged ? 0 : Math.max(1, Math.round(res.damage * strikeMult));
      if (!res.dodged && res.isCrit && chipBonuses.critDamageBonus > 0) {
        rawFinal = Math.round(rawFinal * (1 + chipBonuses.critDamageBonus));
      }
      if (!res.dodged && res.typeMult > 1.05 && chipBonuses.superEffectiveBonus > 0) {
        rawFinal = Math.round(rawFinal * (1 + chipBonuses.superEffectiveBonus));
      }
      const chainCombo = !res.dodged ? checkElementalChainCombo(primedElementRef.current, move.element) : null;
      if (chainCombo) rawFinal = Math.max(1, Math.round(rawFinal * chainCombo.bonusDamageMult));
      const comboStatusOut = chainCombo
        ? applyElementalComboEffect({
            combo: chainCombo,
            attackerStatus: dotPlayer.nextStatus,
            defenderStatus: res.nextDefenderStatus,
            playerMaxHp: playerFighter.maxHp,
          })
        : { nextAttackerStatus: dotPlayer.nextStatus, nextDefenderStatus: res.nextDefenderStatus, hpHeal: 0, mpHeal: 0 };
      let twinStrikeBonus = 0;
      if (!res.dodged && overclockBonuses.multiHitPct > 0 && Math.random() * 100 < overclockBonuses.multiHitPct) {
        twinStrikeBonus = Math.max(4, Math.round(rawFinal * 0.34));
        rawFinal += twinStrikeBonus;
        twinStrikesCountRef.current += 1;
      }
      const finalDamage = rawFinal;

      if (res.dodged) {
        showDamagePopup('opponent', 'DODGED!', 'text-sky-300 font-black');
      } else {
        if (finalDamage > maxSingleHitRef.current) maxSingleHitRef.current = finalDamage;
        if (chainCombo) {
          combosCountRef.current += 1;
          primedElementRef.current = null;
          setPrimedElement(null);
          showDamagePopup('opponent', chainCombo.popupText, `${chainCombo.badgeClass} font-black text-xs`);
        } else {
          primedElementRef.current = move.element;
          setPrimedElement(move.element);
        }
        setOpponentEffect('hit');
        triggerArenaShake();
        const tagSuffix = res.effectTags.length ? ` · ${res.effectTags[0]}` : '';
        const timingPrefix =
          strikeQ === 'perfect' ? 'PERFECT! ' : strikeQ === 'good' ? 'GOOD! ' : '';
        showDamagePopup(
          'opponent',
          `${timingPrefix}${res.isCrit ? 'CRIT! ' : ''}${res.typeMult > 1 ? '1.5x ADV! ' : res.typeMult < 1 ? '0.75x RES ' : ''}-${finalDamage}${tagSuffix}${twinStrikeBonus > 0 ? ' · X-TWIN!' : ''}`,
          strikeQ === 'perfect'
            ? 'text-amber-300 font-black'
            : res.isCrit
            ? 'text-yellow-300 font-black'
            : res.typeMult > 1
            ? 'text-emerald-300 font-extrabold'
            : res.typeMult < 1
            ? 'text-slate-400 font-bold'
            : 'text-cyan-300 font-bold'
        );
        setOpponentFighter((prev) =>
          prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - finalDamage) } : null
        );
        if (res.drainHeal > 0 || res.recoilDamage > 0 || comboStatusOut.hpHeal > 0 || comboStatusOut.mpHeal > 0) {
          setPlayerFighter((prev) =>
            prev
              ? {
                  ...prev,
                  currentHp: Math.max(0, Math.min(prev.maxHp, prev.currentHp + res.drainHeal + comboStatusOut.hpHeal - res.recoilDamage)),
                  mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + comboStatusOut.mpHeal),
                }
              : null
          );
        }
      }
      const comboLogSuffix = streakStacks >= 1 && strikeQ !== 'none' ? ` [${timingComboRef.current}x STREAK]` : '';
      const chainLogSuffix = chainCombo ? ` · ⚡ ${chainCombo.name} (${chainCombo.shortDesc})` : '';
      setBattleLogs((logs) => [
        {
          id: `pl-tech-${Date.now()}`,
          text: res.dodged
            ? `${attackerName} ${moveSpec.motion === 'melee' ? 'executed' : 'cast'} ${move.name} (-${effectiveMpCost} MP), but ${defenderName} evaded!${dotText}`
            : `${attackerName} ${moveSpec.motion === 'melee' ? 'executed' : 'cast'} ${move.name} (${ATTACK_ELEMENT_META[move.element].label}, -${effectiveMpCost} MP) for ${finalDamage} damage${twinStrikeBonus > 0 ? ` [X-Twin +${twinStrikeBonus}!]` : ''}${strikeQ === 'perfect' ? ' [PERFECT +25%!]' : strikeQ === 'good' ? ' [GOOD +12%]' : ''}${comboLogSuffix}${chainLogSuffix}${res.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${res.typeMult > 1 ? ' [1.5x ADV!]' : res.typeMult < 1 ? ' [0.75x Resisted]' : ''}!${effText}${dotText}`,
          type: res.isCrit || res.typeMult > 1 || strikeQ === 'perfect' || twinStrikeBonus > 0 || Boolean(chainCombo) ? 'special' : 'damage',
        },
        ...logs,
      ]);
      setPlayerStatus(comboStatusOut.nextAttackerStatus);
      setOpponentStatus(comboStatusOut.nextDefenderStatus);
      if (dotPlayer.totalDotDamage > 0) {
        showDamagePopup('player', `DOT -${dotPlayer.totalDotDamage}`, 'text-orange-300 font-bold');
        setPlayerFighter((prev) =>
          prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - dotPlayer.totalDotDamage) } : null
        );
      }
    }, hitDelayMs);

    setTimeout(() => {
      if (!koPhaseRef.current) {
        setPlayerActionAnim('idle');
      }
      setPlayerEffect('none');
      setOpponentEffect('none');
      setActiveVfx(null);
    }, animDurationMs);
  };

  const handlePlayerDefend = () => {
    if (!isPlayerTurn || !playerFighter) return;
    playerActionReadyAtRef.current = Date.now() + 950;
    setIsPlayerTurn(false);
    sound.playButton();
    triggerHaptic('light');
    const dotPlayer = tickEndOfTurnStatuses(playerFighter, { ...playerStatus, defending: true });
    setPlayerStatus(dotPlayer.nextStatus);
    setPlayerEffect('shield');
    showDamagePopup('player', 'SHIELD', 'text-cyan-300 font-bold');

    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            sp: Math.min(100, prev.sp + 15),
            mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + 12 + chipBonuses.shieldMpGain),
            currentHp: Math.max(0, prev.currentHp - dotPlayer.totalDotDamage),
          }
        : null
    );

    setBattleLogs((logs) => [
      {
        id: `pl-${Date.now()}`,
        text: `${playerFighter.name} braced with Digi-Shield (-60% incoming damage, +12 MP).${dotPlayer.logs.length ? ` ${dotPlayer.logs.join(' ')}` : ''}`,
        type: 'action',
      },
      ...logs,
    ]);

    setTimeout(() => setPlayerEffect('none'), 950);
  };

  const handlePlayerCharge = () => {
    if (!isPlayerTurn || !playerFighter) return;
    playerActionReadyAtRef.current = Date.now() + 950;
    setIsPlayerTurn(false);
    sound.playMedicine();
    triggerHaptic('medium');
    const dotPlayer = tickEndOfTurnStatuses(playerFighter, { ...playerStatus, defending: false, charged: true });
    setPlayerStatus(dotPlayer.nextStatus);
    setPlayerEffect('charge');
    showDamagePopup('player', 'CHARGED', 'text-amber-300 font-bold');

    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            sp: Math.min(100, prev.sp + 35),
            mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + 18),
            currentHp: Math.max(0, prev.currentHp - dotPlayer.totalDotDamage),
          }
        : null
    );

    setBattleLogs((logs) => [
      {
        id: `pl-${Date.now()}`,
        text: `${playerFighter.name} focused battle energy (+35 SP, +18 MP & boosted next strike).${dotPlayer.logs.length ? ` ${dotPlayer.logs.join(' ')}` : ''}`,
        type: 'action',
      },
      ...logs,
    ]);

    setTimeout(() => setPlayerEffect('none'), 950);
  };

  const handleUseMeatInBattle = () => {
    if (!isPlayerTurn || !playerFighter || remainingMeat <= 0) return;
    if (playerFighter.currentHp >= playerFighter.maxHp) return;

    playerActionReadyAtRef.current = Date.now() + 900;
    setIsPlayerTurn(false);
    sound.playEat();
    triggerHaptic('medium');
    setMeatUsed((m) => m + 1);
    const healAmount = Math.max(25, Math.round(playerFighter.maxHp * 0.45));
    const dotPlayer = tickEndOfTurnStatuses(playerFighter, { ...playerStatus, defending: false });
    setPlayerStatus(dotPlayer.nextStatus);
    setPlayerActionAnim('happy');
    showDamagePopup('player', `+${healAmount} HP`, 'text-emerald-300 font-extrabold');

    setPlayerFighter((prev) =>
      prev ? { ...prev, currentHp: Math.max(0, Math.min(prev.maxHp, prev.currentHp + healAmount) - dotPlayer.totalDotDamage) } : null
    );

    setBattleLogs((logs) => [
      {
        id: `pl-heal-${Date.now()}`,
        text: `${playerFighter.name} ate Big Meat and restored ${healAmount} HP!${dotPlayer.logs.length ? ` ${dotPlayer.logs.join(' ')}` : ''}`,
        type: 'action',
      },
      ...logs,
    ]);

    setTimeout(() => setPlayerActionAnim('idle'), 900);
  };

  const handleUseVitaminInBattle = () => {
    if (!isPlayerTurn || !playerFighter || remainingVitamins <= 0) return;

    playerActionReadyAtRef.current = Date.now() + 900;
    setIsPlayerTurn(false);
    sound.playMedicine();
    triggerHaptic('medium');
    setVitaminsUsed((v) => v + 1);
    const healAmount = Math.max(18, Math.round(playerFighter.maxHp * 0.3));
    const mpRecover = Math.max(15, Math.round((playerFighter.maxMp || 60) * 0.35));
    const dotPlayer = tickEndOfTurnStatuses(playerFighter, { ...playerStatus, defending: false });
    setPlayerStatus(dotPlayer.nextStatus);
    setPlayerActionAnim('happy');
    showDamagePopup('player', `+${healAmount} HP · +${mpRecover} MP`, 'text-purple-300 font-extrabold');

    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            currentHp: Math.max(0, Math.min(prev.maxHp, prev.currentHp + healAmount) - dotPlayer.totalDotDamage),
            mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + mpRecover),
            sp: Math.min(100, prev.sp + 30),
          }
        : null
    );

    setBattleLogs((logs) => [
      {
        id: `pl-vit-${Date.now()}`,
        text: `${playerFighter.name} took a Vitamin (+${healAmount} HP, +${mpRecover} MP & +30 SP)!${dotPlayer.logs.length ? ` ${dotPlayer.logs.join(' ')}` : ''}`,
        type: 'action',
      },
      ...logs,
    ]);

    setTimeout(() => setPlayerActionAnim('idle'), 900);
  };

  const handleUseBattleRecovery = (tier: HealItemTier) => {
    if (!isPlayerTurn || !playerFighter) return;
    if (getRecoveryStockCount(pet, tier) <= 0) return;
    const spec = HEAL_ITEM_SPECS[tier];
    if (playerFighter.currentHp >= playerFighter.maxHp && spec.mpPercent <= 0) return;

    if (onUseRecoveryItem && !onUseRecoveryItem(tier, { inBattle: true })) return;

    playerActionReadyAtRef.current = Date.now() + 900;
    setIsPlayerTurn(false);
    sound.playMedicine();
    triggerHaptic('medium');
    const healHp = getHealAmountForTier(tier, playerFighter.maxHp);
    const actualHeal = Math.max(0, Math.min(playerFighter.maxHp, playerFighter.currentHp + healHp) - playerFighter.currentHp);
    const maxMp = playerFighter.maxMp || 60;
    const healMp = spec.mpPercent >= 1 ? maxMp : Math.round(maxMp * spec.mpPercent);
    const dotPlayer = tickEndOfTurnStatuses(playerFighter, { ...playerStatus, defending: false });
    setPlayerStatus(dotPlayer.nextStatus);

    setPlayerActionAnim('happy');
    showDamagePopup(
      'player',
      `+${actualHeal > 0 ? actualHeal : healHp} HP`,
      'text-emerald-300 font-extrabold'
    );

    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            currentHp: Math.max(0, Math.min(prev.maxHp, prev.currentHp + healHp) - dotPlayer.totalDotDamage),
            mp: healMp > 0 ? Math.min(maxMp, (prev.mp ?? 0) + healMp) : prev.mp,
          }
        : null
    );

    setBattleLogs((logs) => [
      {
        id: `pl-rec-${Date.now()}`,
        text: `${playerFighter.name} used ${spec.name} (+${healHp} HP${healMp > 0 ? `, +${healMp} MP` : ''})!${dotPlayer.logs.length ? ` ${dotPlayer.logs.join(' ')}` : ''}`,
        type: 'action',
      },
      ...logs,
    ]);

    setTimeout(() => setPlayerActionAnim('idle'), 900);
  };

  const handleCallAssist = () => {
    if (
      !isPlayerTurn ||
      !playerFighter ||
      !opponentFighter ||
      assistUsedThisBattle ||
      !assistSpecies
    ) {
      return;
    }

    const hitDelayMs = 640;
    const animDurationMs = 1520;
    playerActionReadyAtRef.current = Date.now() + animDurationMs;
    setIsPlayerTurn(false);
    setAssistUsedThisBattle(true);

    const outcome = resolveEnhancedAssistStrike({
      pet,
      assistSpecies,
      playerFighter,
      opponentFighter,
      playerStatus,
      opponentStatus,
    });
    const assistSpec = classifyAttackVisual(assistSpecies.signatureMove, assistSpecies);

    battleSoundLibrary.playAttackSound({
      spec: assistSpec,
      isCrit: true,
      isSuperEffective: outcome.typeMult > 1,
      isResisted: outcome.typeMult < 1,
    });
    playDigimonBattleCry({
      speciesId: assistSpecies.id,
      stage: assistSpecies.stage,
      species: assistSpecies,
      kind: 'cast',
      moveName: assistSpecies.signatureMove.name,
      isSignatureOrSpecial: true,
      actor: 'player',
    });
    triggerHaptic('heavy');
    setActiveAssistFlash({
      species: assistSpecies,
      moveName: assistSpecies.signatureMove.name,
      bonusLabel: outcome.bonusLabel,
    });
    triggerAttackVfx('player', assistSpec, {
      attackerSpeciesId: assistSpecies.id,
      isSignature: true,
      isSuperEffective: outcome.typeMult > 1,
      isResisted: outcome.typeMult < 1,
      moveName: `${assistSpecies.name}: ${assistSpecies.signatureMove.name}`,
    });

    window.setTimeout(() => {
      setOpponentEffect('hit');
      triggerArenaShake();
      showDamagePopup(
        'opponent',
        `TAG ASSIST! -${outcome.damage}`,
        outcome.typeMult > 1 ? 'text-emerald-300 font-black' : 'text-cyan-300 font-black'
      );
      showDamagePopup('player', outcome.bonusLabel, 'text-amber-300 font-bold');

      setOpponentFighter((prev) =>
        prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - outcome.damage) } : null
      );
      setPlayerFighter((prev) =>
        prev
          ? {
              ...prev,
              currentHp: Math.min(prev.maxHp, prev.currentHp + outcome.healHp),
              mp: Math.min(prev.maxMp || 100, (prev.mp ?? 0) + outcome.restoreMp),
              sp: Math.min(100, prev.sp + outcome.restoreSp),
            }
          : null
      );
      setPlayerStatus(outcome.nextPlayerStatus);
      setOpponentStatus(outcome.nextOpponentStatus);
      setBattleLogs((logs) => [
        {
          id: `assist-${Date.now()}`,
          text: `TAG ASSIST: ${assistSpecies.name} jumped in with ${assistSpecies.signatureMove.name} for ${outcome.damage} DMG (${outcome.bonusLabel})!`,
          type: 'special',
        },
        ...logs,
      ]);
    }, hitDelayMs);

    window.setTimeout(() => {
      setActiveAssistFlash(null);
      setOpponentEffect('none');
      setActiveVfx(null);
    }, animDurationMs);
  };

  // Auto-Battle AI command loop when AUTO is toggled ON
  useEffect(() => {
    if (
      !autoBattle ||
      view !== 'battling' ||
      !isPlayerTurn ||
      koPhase ||
      !playerFighter ||
      !opponentFighter ||
      !activeWave
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      const pf = latestBattleRef.current.playerFighter;
      const of = latestBattleRef.current.opponentFighter;
      if (!pf || !of || pf.currentHp <= 0 || of.currentHp <= 0) return;

      if (pf.currentHp <= pf.maxHp * 0.34) {
        const usableTier = HEAL_ITEM_ORDER.find((t) => getRecoveryStockCount(pet, t) > 0);
        if (usableTier && onUseRecoveryItem) {
          handleUseBattleRecovery(usableTier);
          return;
        }
        if (remainingMeat > 0) {
          handleUseMeatInBattle();
          return;
        }
      }

      if (!assistUsedThisBattle && assistSpecies && of.currentHp > of.maxHp * 0.25) {
        handleCallAssist();
        return;
      }

      if (pf.sp >= 50) {
        handlePlayerSpecial();
        return;
      }

      const affordable = (pf.equippedMoves || []).filter(
        (m) => (pf.mp ?? 0) >= getDiscountedMpCost(m.mpCost, crestTreeBonuses.mpCostMult)
      );
      if (affordable.length > 0) {
        const bestMove = [...affordable].sort((a, b) => {
          const scoreA =
            a.power * getElementDamageMultiplier(a.element, of.element || 'neutral');
          const scoreB =
            b.power * getElementDamageMultiplier(b.element, of.element || 'neutral');
          return scoreB - scoreA;
        })[0];
        if (bestMove) {
          handleUseLearnedTechnique(bestMove);
          return;
        }
      }

      handlePlayerAttack();
    }, 440);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoBattle, view, isPlayerTurn, koPhase, playerFighter?.currentHp, opponentFighter?.currentHp, assistUsedThisBattle]);

  const handleCloseModal = () => {
    clearPendingCriticalCry();
    clearKoTimers();
    clearEncounterTimer();
    digimonVoice.stopSpeaking();
    sound.playButton();
    if (pendingResultRef.current) {
      const pending = pendingResultRef.current;
      pendingResultRef.current = null;
      if (!pending.won) {
        rerollZoneWaves(pending.zoneId);
      }
      onAdventureComplete(pending);
    } else if (view === 'battling' && playerFighter) {
      onSyncHp?.(Math.max(0, playerFighter.currentHp));
    }
    koPhaseRef.current = null;
    setKoPhase(null);
    onClose();
  };

  const hasEnoughEnergy = pet.energy >= BATTLE_ENERGY_COST;

  const handleEnterAdventureZone = (zone: AdventureZone) => {
    if (!species || pet.stage === 'egg' || persistentCurrentHp <= 0 || !hasEnoughEnergy) {
      if (persistentCurrentHp <= 0 || !hasEnoughEnergy) sound.playAlert();
      return;
    }
    const zoneCleared = Math.min(zone.waves.length, clearedMap[zone.id] ?? 0);
    let zoneWaves = zoneWavesMap[zone.id] || zone.waves;
    let startIdx = zoneCleared;
    if (zoneCleared >= zone.waves.length) {
      zoneWaves = generateRandomizedZoneWaves(zone);
      setZoneWavesMap((prev) => ({
        ...prev,
        [zone.id]: zoneWaves,
      }));
      startIdx = 0;
    }
    const targetWave = zoneWaves[startIdx] || zoneWaves[0];
    if (targetWave) {
      startWaveBattle(zone, targetWave);
    }
  };

  const nextWaveAfterVictory =
    activeWave && activeWave.waveNumber < activeZoneWaves.length
      ? activeZoneWaves[activeWave.waveNumber]
      : null;
  const activeStageMods = activeWave
    ? getStageTierCombatModifiers(pet.stage, activeWave.stageLabel)
    : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="adventure-modal-backdrop"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="dv-modal-backdrop fixed inset-0 z-[60] flex items-center justify-center p-2.5 sm:p-4 bg-slate-950 android-safe-modal"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            data-dv-accent="emerald" className="dv-modal-card relative w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-3xl p-4 sm:p-6 shadow-2xl flex flex-col max-h-[94vh] overflow-hidden"
          >
        {/* Top Modal Header */}
        <div className="dv-modal-header flex items-center justify-between gap-2 pb-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (view !== 'zones' && !pendingResultRef.current) {
                  clearPendingCriticalCry();
                  clearKoTimers();
                  clearEncounterTimer();
                  digimonVoice.stopSpeaking();
                  sound.playButton();
                  if (view === 'battling' && playerFighter) {
                    onSyncHp?.(Math.max(0, playerFighter.currentHp));
                  }
                  koPhaseRef.current = null;
                  setKoPhase(null);
                  setView('zones');
                  return;
                }
                goBack(handleCloseModal);
              }}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="font-chakra font-bold text-white text-lg sm:text-xl truncate">
                {view === 'zones'
                  ? 'Digital World Adventure'
                  : `${selectedZone.name} · Wave ${activeWave?.waveNumber || 1}`}
              </h2>
              <p className="text-xs text-slate-400 truncate tabular-nums">
                {pet.nickname || species?.name || 'Partner'} · HP {persistentCurrentHp}/{persistentMaxHp} · ⚡{' '}
                {pet.energy}/100 ({BATTLE_ENERGY_COST}/fight) · Cleared {totalClearedWaves}/{totalPossibleWaves} Waves
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {view === 'battling' && (
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setAutoBattle((prev) => !prev);
                }}
                className={`min-h-[44px] px-3 rounded-xl border font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  autoBattle
                    ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white'
                }`}
                title="Toggle Auto-Battle AI"
              >
                <Bot className="w-4 h-4 shrink-0" />
                <span>{autoBattle ? 'AUTO ON' : 'AUTO'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                const next = toggleBattleVoiceCriesEnabled();
                setBattleVoiceEnabled(next);
              }}
              className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                battleVoiceEnabled
                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25'
                  : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
              }`}
              title={battleVoiceEnabled ? 'Mute Battle Voice Cries' : 'Enable Battle Voice Cries'}
              aria-label={battleVoiceEnabled ? 'Mute Battle Voice Cries' : 'Enable Battle Voice Cries'}
            >
              {battleVoiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={handleCloseModal}
              className="dv-modal-close min-h-[44px] min-w-[44px] rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Close Adventure Mode"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Egg Guard Warning */}
        {pet.stage === 'egg' && (
          <div className="mt-3 p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 text-xs font-chakra">
            Your Digi-Egg needs to hatch before entering Adventure expeditions. Tap your Digivice egg or wait a few moments to hatch!
          </div>
        )}

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto pt-4 pr-0.5">
          <AnimatePresence mode="wait">
          {/* VIEW 1: ENVIRONMENT SELECTION */}
          {view === 'zones' && (
            <motion.div
              key="adv-zones"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              {/* Partner Readiness Strip */}
              <div className={`border rounded-2xl p-3.5 flex flex-col gap-2.5 ${
                persistentCurrentHp <= 0 || !hasEnoughEnergy
                  ? 'bg-rose-950/55 border-rose-500/50'
                  : 'bg-slate-950/80 border-slate-800'
              }`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {species && (
                      <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700/80 flex items-center justify-center overflow-hidden shrink-0">
                        <DigimonSprite species={species} action="idle" scale={0.62} auraId={getActivePartnerAura(pet)} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-chakra font-bold text-white text-sm truncate flex flex-wrap items-center gap-2">
                        <span>{pet.nickname || species?.name} ({species?.stage || pet.stage})</span>
                        <span className={`inline-flex items-center gap-1 text-xs tabular-nums ${
                          persistentCurrentHp <= 0 ? 'text-rose-300' : 'text-emerald-300'
                        }`}>
                          <HeartPulse className="w-3.5 h-3.5" />
                          {persistentCurrentHp}/{persistentMaxHp} HP
                        </span>
                        <span className={`inline-flex items-center gap-1 text-xs tabular-nums ${
                          !hasEnoughEnergy ? 'text-amber-300' : 'text-cyan-300'
                        }`}>
                          <Zap className="w-3.5 h-3.5" />
                          {pet.energy}/100 EN
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 tabular-nums">
                        Strength {pet.strength} · Effort {pet.effort ?? 0}/10 · {BATTLE_ENERGY_COST} EN/fight (6 waves = 96 EN)
                      </div>
                    </div>
                  </div>
                  <div className={`text-xs font-chakra ${persistentCurrentHp <= 0 || !hasEnoughEnergy ? 'text-amber-200' : 'text-emerald-300'}`}>
                    {persistentCurrentHp <= 0
                      ? '0 HP — Use a Recovery Disk or wait for passive HP regen!'
                      : !hasEnoughEnergy
                      ? `Need ${BATTLE_ENERGY_COST} Energy to fight — feed Mushrooms, take Vitamins, or rest!`
                      : 'Damage carries over across battles · Full 100 EN clears all 6 waves!'}
                  </div>
                </div>
                {persistentCurrentHp < persistentMaxHp && HEAL_ITEM_ORDER.some((t) => getRecoveryStockCount(pet, t) > 0) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
                    {HEAL_ITEM_ORDER.map((tier) => {
                      const stock = getRecoveryStockCount(pet, tier);
                      if (stock <= 0) return null;
                      const spec = HEAL_ITEM_SPECS[tier];
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => {
                            sound.playMedicine();
                            triggerHaptic('medium');
                            onUseRecoveryItem?.(tier);
                          }}
                          className="px-2.5 py-1 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <PixelRecoveryDiskIcon tier={tier} className="w-4 h-4" />
                          <span>Use {spec.shortName} (x{stock})</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Time-of-Day Cycle Bar */}
              <div className="bg-slate-950/75 border border-slate-800 rounded-2xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-chakra text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>
                    Sky Cycle:{' '}
                    <strong className="text-white">{TIME_OF_DAY_META[activeTimePhase].label}</strong>
                    {timePref === 'auto' ? ' (Auto Clock)' : ''}
                  </span>
                </div>
                <div className="flex items-center gap-1" role="group" aria-label="Adventure time of day">
                  {(
                    [
                      { id: 'auto', label: 'Auto', Icon: Clock },
                      { id: 'dawn', label: 'Dawn', Icon: Sunrise },
                      { id: 'day', label: 'Day', Icon: Sun },
                      { id: 'sunset', label: 'Sunset', Icon: Sunset },
                      { id: 'night', label: 'Night', Icon: Moon },
                    ] as const
                  ).map(({ id, label, Icon }) => {
                    const active = timePref === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectTimePref(id)}
                        className={`min-h-[32px] px-2.5 py-1 rounded-lg border font-chakra font-semibold text-xs flex items-center gap-1 cursor-pointer transition-colors ${
                          active
                            ? 'bg-amber-400/20 border-amber-400/70 text-amber-200'
                            : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-500'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tag-Team Assist Partner Selector */}
              {assistCandidates.length > 0 && onSelectAssistPartner && (
                <div className="bg-slate-950/75 border border-slate-800 rounded-2xl px-3.5 py-2.5 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-chakra">
                    <span className="flex items-center gap-1.5 text-cyan-200 font-bold">
                      <Users className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>
                        Tag-Team Assist:{' '}
                        <strong className="text-white">
                          {assistSpecies ? assistSpecies.name : 'None'}
                        </strong>
                      </span>
                    </span>
                    {assistSpecies && (
                      <span className="text-[11px] text-cyan-300/90">
                        {getAssistStanceSpec(pet.companionSystems?.assistStance).name} · Lv.{getAssistAffinityInfo(pet, assistSpecies.id).level}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        onSelectAssistPartner(null);
                      }}
                      className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-chakra font-semibold shrink-0 cursor-pointer ${
                        !assistSpecies
                          ? 'bg-slate-700 border-slate-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      None
                    </button>
                    {assistCandidates.slice(0, 12).map((sp) => {
                      const active = assistSpecies?.id === sp.id;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => {
                            sound.playButton();
                            onSelectAssistPartner(sp.id);
                          }}
                          className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-chakra font-semibold shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors ${
                            active
                              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                          }`}
                        >
                          <span>{sp.name}</span>
                          <span className="text-[10px] text-slate-400">{sp.stage}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Environment Biome Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {ADVENTURE_ZONES.map((zone) => {
                  const zoneCleared = Math.min(zone.waves.length, clearedMap[zone.id] ?? 0);
                  const isBossDefeated = zoneCleared >= zone.waves.length;
                  const relic = zone.firstClearRelicId ? SPECIAL_ITEMS[zone.firstClearRelicId] : undefined;
                  const hasRelic = zone.firstClearRelicId
                    ? (pet.ownedSpecialItems || []).includes(zone.firstClearRelicId)
                    : false;

                  return (
                    <div
                      key={zone.id}
                      className={`relative overflow-hidden text-left rounded-2xl border p-4 transition-all bg-gradient-to-br ${zone.backdropClass} flex flex-col justify-between gap-3 ${
                        isBossDefeated
                          ? 'border-emerald-400/50'
                          : 'border-slate-700/80'
                      }`}
                    >
                      <img
                        src={`/assets/backgrounds/adventure/${zone.id}-${activeTimePhase}.webp`}
                        alt={`${zone.name} ${activeTimePhase} preview`}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover object-center opacity-75 pointer-events-none"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-slate-950/45 pointer-events-none" />

                      <div className="relative z-10 flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-chakra font-semibold text-slate-200">
                            Zone {String(zone.order).padStart(2, '0')} · {zone.environmentTag}
                          </div>
                          <h3 className="font-chakra font-bold text-white text-lg mt-0.5 truncate">
                            {zone.name}
                          </h3>
                          <p className="text-xs text-slate-200/90 mt-1 line-clamp-2">{zone.subtitle}</p>
                        </div>

                        {/* Digi Relic Thumbnail (blanked-out silhouette until unlocked; no boss sprite spoilers) */}
                        <div
                          className={`relative w-16 h-16 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden ${
                            (relic && hasRelic) || (!relic && isBossDefeated)
                              ? 'bg-slate-950/85 border-amber-400/50 shadow-inner'
                              : 'bg-slate-950/85 border-white/15'
                          }`}
                          title={
                            relic
                              ? hasRelic
                                ? `${relic.name} (Unlocked)`
                                : `${relic.shortName} (Locked)`
                              : isBossDefeated
                              ? 'Deep Sea Supply Cache (Unlocked)'
                              : 'Deep Sea Supply Cache (Locked)'
                          }
                        >
                          {relic ? (
                            <>
                              <div
                                className={
                                  hasRelic
                                    ? ''
                                    : 'brightness-0 blur-[6px] opacity-40 scale-90 pointer-events-none select-none'
                                }
                              >
                                <PixelRelicIcon relicId={relic.id} className="w-10 h-10" />
                              </div>
                              {!hasRelic && (
                                <span className="absolute inset-0 flex items-center justify-center font-pixel text-sm text-slate-400/85 pointer-events-none select-none">
                                  ?
                                </span>
                              )}
                            </>
                          ) : (
                            <>
                              <div
                                className={
                                  isBossDefeated
                                    ? ''
                                    : 'brightness-0 blur-[6px] opacity-40 scale-90 pointer-events-none select-none'
                                }
                              >
                                <PixelSupplyCacheIcon className="w-10 h-10" />
                              </div>
                              {!isBossDefeated && (
                                <span className="absolute inset-0 flex items-center justify-center font-pixel text-sm text-slate-400/85 pointer-events-none select-none">
                                  ?
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      <div className="relative z-10 pt-2.5 border-t border-white/15 space-y-2.5">
                        <div className="text-xs text-slate-100 font-chakra tabular-nums">
                          Cleared {zoneCleared}/{zone.waves.length} · Rec. STR {zone.recommendedStrength}+
                          {relic && (
                            <span className="text-amber-300">
                              {' '}
                              · {relic.shortName} {hasRelic ? '(Owned)' : '(Boss Drop)'}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={pet.stage === 'egg' || persistentCurrentHp <= 0 || !hasEnoughEnergy}
                            onClick={() => handleEnterAdventureZone(zone)}
                            className="flex-1 min-w-[140px] min-h-[42px] px-4 py-2 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-white/25 hover:border-amber-300/70 text-white font-chakra font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            <Footprints className="w-4 h-4 text-emerald-300 shrink-0" />
                            <span className="truncate">
                              {persistentCurrentHp <= 0
                                ? 'Heal HP Before Entering'
                                : !hasEnoughEnergy
                                ? `Need ${BATTLE_ENERGY_COST} Energy (${pet.energy}/100)`
                                : `Enter ${zone.name}`}
                            </span>
                          </button>
                          {isBossDefeated && (
                            <button
                              type="button"
                              disabled={pet.stage === 'egg' || persistentCurrentHp <= 0 || !hasEnoughEnergy}
                              onClick={() => startWaveBattle(zone, buildBossRematchWave(zone))}
                              className="min-h-[42px] px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                              title="Challenge powered-up Zone Boss immediately for 1.5x spoils"
                            >
                              <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                              <span>Boss Rematch (1.5x)</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* VIEW 2.5: BIOME WALKING PATH & FOOD DISCOVERY */}
          {view === 'walking' && activeWave && species && (
            <motion.div
              key="adv-walking"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4 py-1"
            >
              <div
                className={`relative w-full h-64 sm:h-72 rounded-2xl border border-slate-700 bg-gradient-to-b ${activeBiome.skyGradient} overflow-hidden flex flex-col justify-between p-4`}
              >
                <BiomeBackdropArt
                  zoneId={selectedZone.id}
                  timePhase={activeTimePhase}
                  biome={activeBiome}
                  animatedWalk
                />

                {/* Battle Encounter Flash Sweep */}
                <AnimatePresence>
                  {encounterTransitioning && !prefersReducedMotion && (
                    <motion.div
                      key="adv-encounter-flash"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: [0, 0.85, 0.35], scale: [0.85, 1.15, 1.3] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                      style={{
                        background:
                          'radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(251,191,36,0.45) 45%, rgba(15,23,42,0.85) 85%)',
                      }}
                      className="absolute inset-0 pointer-events-none z-40"
                    />
                  )}
                </AnimatePresence>

                {/* Top Path Banner */}
                <div className="relative z-20 flex items-center justify-between gap-2">
                  <div className="px-3 py-1 rounded-xl bg-slate-950/85 border border-white/15 font-chakra text-xs text-slate-200 flex items-center gap-1.5">
                    <Footprints className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
                    <span>
                      {selectedZone.name} · {TIME_OF_DAY_META[activeTimePhase].label}
                    </span>
                  </div>
                  <div className="px-2.5 py-1 rounded-xl bg-slate-950/85 border border-white/15 font-pixel text-[9px] text-amber-300 tabular-nums">
                    TRAIL {walkProgress}%
                  </div>
                </div>

                {/* Mid-Walk Discovery Toast */}
                <AnimatePresence>
                  {walkDiscoveryBanner && (
                    <motion.div
                      key={walkDiscoveryBanner}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: -6, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="relative z-20 self-center px-3.5 py-1.5 rounded-full bg-amber-950/90 border border-amber-400/70 text-amber-200 font-chakra font-bold text-xs flex items-center gap-1.5 shadow-lg"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>{walkDiscoveryBanner}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Trail Fork Choice Overlay (pauses walk cleanly at 48%) */}
                {trailForkEvent && !forkChoiceResolved && walkProgress >= 48 && (
                  <div className="relative z-30 self-center w-full max-w-md rounded-2xl bg-slate-950/95 border-2 border-amber-400/75 p-3 sm:p-3.5 shadow-2xl">
                    <div className="text-[11px] font-chakra font-bold text-amber-300 uppercase tracking-wider">
                      {trailForkEvent.title}
                    </div>
                    <div className="text-xs text-slate-200 font-chakra mt-0.5 mb-2.5">
                      {trailForkEvent.prompt}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {trailForkEvent.choices.map((choice) => (
                        <button
                          key={choice.id}
                          type="button"
                          onClick={() => handleResolveTrailFork(choice)}
                          className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-600 hover:border-emerald-400 text-left flex flex-col justify-center cursor-pointer transition-all active:scale-[0.98]"
                        >
                          <span className="font-chakra font-bold text-xs text-white">{choice.label}</span>
                          <span className="font-chakra text-[10px] text-emerald-300">{choice.sublabel}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Layered Rolling Hills Parallax Terrain for Depth */}
                {(() => {
                  const pal = ZONE_HILL_PALETTES[selectedZone.id] || ZONE_HILL_PALETTES['emerald-jungle'];
                  const farPath = buildHillSvgPath(walkProgress, 0.35, 62, pal.amp * 0.55, pal.phase + 0.8, 3.2);
                  const midPath = buildHillSvgPath(walkProgress, 0.65, 71, pal.amp * 0.7, pal.phase + 2.1, 3.8);
                  const forePath = buildHillSvgPath(walkProgress, 1.0, 81, pal.amp * 0.48, pal.phase, 4.4);
                  const foreRidge = buildHillRidgePath(walkProgress, 1.0, 81, pal.amp * 0.48, pal.phase, 4.4);
                  return (
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full pointer-events-none z-[2]"
                    >
                      <path d={farPath} fill={pal.far} />
                      <path d={midPath} fill={pal.mid} />
                      <path d={forePath} fill={pal.fore} />
                      <path d={foreRidge} fill="none" stroke={pal.ridge} strokeWidth="0.9" opacity="0.85" />
                    </svg>
                  );
                })()}

                {/* Walking Actors riding the rolling hill elevation */}
                {(() => {
                  const playerElev = getTrailElevationOffset(walkProgress, 0.16, selectedZone.id);
                  const lootElev = getTrailElevationOffset(walkProgress, 0.5, selectedZone.id);
                  const enemyElev = getTrailElevationOffset(walkProgress, 0.84, selectedZone.id);
                  const oppSpecies = DIGIMON_DATABASE[activeWave.speciesId];
                  const showEnemy = walkProgress >= 55 && Boolean(oppSpecies);
                  return (
                    <div className="relative z-10 h-36 w-full flex items-end justify-between px-4 sm:px-10 pb-3">
                      {/* Player walking smoothly along rolling hills */}
                      <div
                        className="flex flex-col items-center transition-transform duration-100 ease-linear"
                        style={{ transform: `translateY(${playerElev}px)` }}
                      >
                        <DigimonSprite species={species} action="walk" facing="right" scale={0.95} auraId={getActivePartnerAura(pet)} />
                        <div className="w-10 h-2 -mt-1 rounded-full bg-black/45 blur-[1px]" />
                      </div>

                      {/* Rare biome-themed trail pickup riding the hill contour */}
                      {walkLoot.length > 0 && walkProgress < 70 && (
                        <div
                          style={{ transform: `translateY(${lootElev + (walkLootClaimedIndex > 0 ? -16 : 0)}px)` }}
                          className={`mb-2 flex items-center gap-1.5 px-2 py-1 rounded-xl bg-slate-950/85 border border-amber-400/55 shadow-lg transition-all duration-300 ${
                            walkLootClaimedIndex > 0 ? 'opacity-35 scale-90' : 'animate-bounce'
                          }`}
                        >
                          {renderAdventureFoodIcon(walkLoot[0], 'w-6 h-6')}
                        </div>
                      )}

                      {/* Incoming enemy slides smoothly onto the rolling trail from ~55% onwards */}
                      <div
                        className="transition-transform duration-100 ease-linear"
                        style={{ transform: `translateY(${enemyElev}px)` }}
                      >
                        <AnimatePresence>
                          {showEnemy && oppSpecies && (
                            <motion.div
                              key={`walk-enemy-${oppSpecies.id}`}
                              initial={prefersReducedMotion ? false : { opacity: 0, x: 42, scale: 0.94 }}
                              animate={{ opacity: 1, x: 0, scale: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
                              className="flex flex-col items-center"
                            >
                              <span className="mb-1 px-2 py-0.5 rounded bg-rose-950/90 border border-rose-500/50 font-pixel text-[8px] text-rose-200">
                                {oppSpecies.name} AHEAD!
                              </span>
                              <DigimonSprite species={oppSpecies} action="idle" facing="left" scale={0.95} />
                              <div className="w-10 h-2 -mt-1 rounded-full bg-black/45 blur-[1px]" />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Progress Bar & Skip Button */}
              <div className="bg-slate-950/85 border border-slate-800 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs font-chakra text-slate-300 mb-1.5">
                    <span>
                      {walkProgress < 55
                        ? `Scanning ${selectedZone.name} trail (${activeWave.stageLabel} Wave)...`
                        : `${DIGIMON_DATABASE[activeWave.speciesId]?.name || 'Wild Digimon'} appeared along the path!`}
                    </span>
                    {walkLootClaimedIndex > 0 && (
                      <span className="text-emerald-300 font-semibold flex items-center gap-1">
                        Picked up{' '}
                        {walkLoot.slice(0, walkLootClaimedIndex).map((item, idx) => (
                          <span key={idx} className="inline-flex">
                            {renderAdventureFoodIcon(item, 'w-4 h-4')}
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-[width] duration-150 ease-linear"
                      style={{ width: `${walkProgress}%` }}
                    />
                  </div>
                </div>

                <button
                  disabled={encounterTransitioning}
                  onClick={() => {
                    sound.playButton();
                    triggerEncounterIntoBattle(selectedZone, activeWave);
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-55 border border-slate-600 text-slate-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <FastForward className="w-3.5 h-3.5" /> Skip Walk to Battle
                </button>
              </div>
            </motion.div>
          )}

          {/* VIEW 3: ENVIRONMENT COMBAT STAGE */}
          {view === 'battling' && playerFighter && opponentFighter && activeWave && (
            <motion.div
              key="adv-battling"
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3.5"
            >
              {/* Stage Disadvantage Warning if fighting higher tier */}
              {activeStageMods?.label && (
                <div className="px-3 py-2 rounded-xl bg-rose-950/65 border border-rose-500/50 text-rose-200 text-xs font-chakra flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>
                      Tier Disadvantage ({pet.stage.toUpperCase()} vs {activeWave.stageLabel.toUpperCase()}):{' '}
                      {activeStageMods.label} & Enemy hits {activeStageMods.enemyDamageMult}x harder!
                    </span>
                  </span>
                </div>
              )}

              {/* Arena Canvas */}
              <div
                className={`relative w-full h-56 sm:h-64 rounded-2xl border border-slate-700 bg-gradient-to-b ${activeBiome.skyGradient} p-3.5 sm:p-5 flex justify-between items-center overflow-hidden [--battle-dash:125px] sm:[--battle-dash:275px] md:[--battle-dash:360px] ${
                  arenaShake ? 'battle-arena-shake' : ''
                }`}
              >
                <BiomeBackdropArt
                  zoneId={selectedZone.id}
                  timePhase={activeTimePhase}
                  biome={activeBiome}
                />

                <BattleAttackVfx activeVfx={activeVfx} />

                {/* Tag-Team Assist Guest Entrance */}
                <AnimatePresence>
                  {activeAssistFlash && (
                    <motion.div
                      key={`adv-assist-${activeAssistFlash.species.id}`}
                      initial={prefersReducedMotion ? false : { opacity: 0, x: -36, scale: 0.9 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -24, scale: 0.9 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute left-1/4 bottom-4 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none"
                    >
                      <span className="px-2 py-0.5 mb-1 rounded-md bg-cyan-950/95 border border-cyan-400/70 font-chakra font-bold text-[10px] text-cyan-200 whitespace-nowrap shadow-lg">
                        ASSIST · {activeAssistFlash.moveName}
                      </span>
                      <DigimonSprite
                        species={activeAssistFlash.species}
                        action="attack_ranged"
                        facing="right"
                        scale={0.86}
                        showMoodIndicator={false}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Subtle KO transition vignette before Victory/Defeat summary */}
                <AnimatePresence>
                  {koPhase && (
                    <motion.div
                      key="adv-ko-vignette"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className={`absolute inset-0 pointer-events-none z-20 ${
                        koPhase === 'victory'
                          ? 'bg-gradient-to-t from-amber-500/15 via-transparent to-slate-950/35'
                          : 'bg-gradient-to-t from-rose-950/55 via-slate-950/25 to-slate-950/55'
                      }`}
                    />
                  )}
                </AnimatePresence>

                {/* Turn Status Banner */}
                <div className="absolute top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 bg-slate-950/90 border border-slate-700 rounded-lg font-chakra font-semibold text-xs text-amber-300 z-20 whitespace-nowrap">
                  {koPhase === 'victory'
                    ? `💥 ${opponentFighter.name} fainted!`
                    : koPhase === 'defeat'
                    ? `💥 ${playerFighter.name} fainted!`
                    : isPlayerTurn
                    ? 'Your Turn — Choose Command'
                    : `${opponentFighter.name} (${activeWave.stageLabel}) Acting...`}
                </div>

                {/* Player Fighter */}
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex flex-col items-center relative ${playerEffect === 'melee_rush' ? 'z-20' : 'z-10'}`}
                >
                  <div className="w-36 sm:w-44 bg-slate-950/90 border border-cyan-500/40 rounded-xl p-2 mb-2 text-xs font-chakra tabular-nums">
                    <div className="flex justify-between text-cyan-200 font-bold mb-0.5 gap-1">
                      <span className="truncate">{playerFighter.name}</span>
                      <span className="text-[10px] text-slate-300 shrink-0">
                        {ATTACK_ELEMENT_META[playerFighter.element || 'neutral'].shortLabel} · {getEffectiveSpeed(playerFighter, playerStatus)} SPD
                      </span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-300 mb-0.5">
                      <span>HP {playerFighter.currentHp}/{playerFighter.maxHp}</span>
                      <span className="text-cyan-300">MP {playerFighter.mp ?? 0}/{playerFighter.maxMp ?? 60}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                        style={{ width: `${(playerFighter.currentHp / playerFighter.maxHp) * 100}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1 mt-1">
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-cyan-400 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                          style={{ width: `${((playerFighter.mp ?? 0) / (playerFighter.maxMp || 1)) * 100}%` }}
                        />
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                          style={{ width: `${playerFighter.sp}%` }}
                        />
                      </div>
                    </div>
                    {getStatusHudPills(playerStatus).length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {getStatusHudPills(playerStatus).map((pill) => (
                          <span
                            key={pill.label}
                            className={`px-1 py-0.5 rounded border text-[9px] font-bold leading-none ${pill.className}`}
                          >
                            {pill.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    className={`relative flex items-center justify-center ${
                      playerEffect === 'melee_rush'
                        ? 'battle-melee-right'
                        : playerEffect === 'ranged_cast'
                        ? 'battle-cast-right'
                        : playerEffect === 'lunge'
                        ? 'battle-lunge-right'
                        : playerEffect === 'hit'
                        ? 'battle-shake-hit'
                        : ''
                    }`}
                  >
                    <DigimonSprite
                      species={DIGIMON_DATABASE[playerFighter.speciesId]}
                      action={playerActionAnim}
                      facing="right"
                      scale={1.0}
                      auraId={getActivePartnerAura(pet)}
                      isOverclocked={isXOverclockActive(pet)}
                      showMoodIndicator={false}
                    />

                    {activeVfx?.isSignature && activeVfx.attacker === 'player' && (
                      <div
                        className="absolute inset-0 -m-3 rounded-full border-2 animate-pulse pointer-events-none z-20 opacity-65"
                        style={{ borderColor: activeVfx.spec.colorHex }}
                      />
                    )}

                    {(isDefending || playerEffect === 'shield') && (
                      <div className="absolute inset-0 -m-3 rounded-full border-2 border-cyan-400 bg-cyan-400/20 battle-shield-aura pointer-events-none z-20 flex items-center justify-center">
                        <Shield className="w-7 h-7 text-cyan-300" />
                      </div>
                    )}

                    {(isCharged || playerEffect === 'charge') && (
                      <div className="absolute inset-0 -m-3 rounded-full border-2 border-amber-400 bg-amber-400/20 battle-charge-aura pointer-events-none z-20 flex items-center justify-center">
                        <Zap className="w-7 h-7 text-amber-300" />
                      </div>
                    )}

                    {damagePopups
                      .filter((p) => p.target === 'player')
                      .map((p) => (
                        <div
                          key={p.id}
                          className={`absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-pixel text-xs [text-shadow:0_2px_4px_rgba(0,0,0,0.95)] pointer-events-none z-40 battle-damage-float ${p.color}`}
                        >
                          {p.text}
                        </div>
                      ))}
                  </div>
                </motion.div>

                {/* VS Indicator */}
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 0.5, scale: 1 }}
                  transition={{ duration: 0.32, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="hidden sm:flex flex-col items-center z-10"
                >
                  <span className="font-chakra font-bold text-xl text-slate-300">VS</span>
                  <span className="text-[11px] text-slate-400">{activeWave.stageLabel}</span>
                </motion.div>

                {/* Opponent Fighter */}
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex flex-col items-center relative ${opponentEffect === 'melee_rush' ? 'z-20' : 'z-10'}`}
                >
                  <div className="w-36 sm:w-44 bg-slate-950/90 border border-rose-500/40 rounded-xl p-2 mb-2 text-xs font-chakra tabular-nums">
                    <div className="flex justify-between text-rose-200 font-bold mb-0.5 gap-1">
                      <span className="truncate">{opponentFighter.name}</span>
                      <span className="text-[10px] text-slate-300 shrink-0">
                        {ATTACK_ELEMENT_META[opponentFighter.element || 'neutral'].shortLabel} · {getEffectiveSpeed(opponentFighter, opponentStatus)} SPD
                      </span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-300 mb-0.5">
                      <span>HP {opponentFighter.currentHp}/{opponentFighter.maxHp}</span>
                      <span className="text-cyan-300">MP {opponentFighter.mp ?? 0}/{opponentFighter.maxMp ?? 60}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-rose-400 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                        style={{ width: `${(opponentFighter.currentHp / opponentFighter.maxHp) * 100}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1 mt-1">
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-cyan-400 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                          style={{ width: `${((opponentFighter.mp ?? 0) / (opponentFighter.maxMp || 1)) * 100}%` }}
                        />
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                          style={{ width: `${opponentFighter.sp}%` }}
                        />
                      </div>
                    </div>
                    {(opponentFighter.sp >= 50 || getStatusHudPills(opponentStatus).length > 0 || (pet.rivalRecords?.[opponentFighter.speciesId]?.wins || 0) + (pet.rivalRecords?.[opponentFighter.speciesId]?.losses || 0) > 0) && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {opponentFighter.sp >= 50 && (
                          <span className="px-1 py-0.5 rounded border border-amber-400/70 bg-amber-950/90 text-amber-300 text-[9px] font-bold leading-none">
                            SIG READY
                          </span>
                        )}
                        {(() => {
                          const rec = pet.rivalRecords?.[opponentFighter.speciesId];
                          if (!rec || rec.wins + rec.losses <= 0) return null;
                          const weakList = (
                            ['fire', 'nature', 'air', 'ice', 'holy', 'dark', 'hand', 'weapon', 'filth'] as const
                          )
                            .filter((el) => getElementDamageMultiplier(el, opponentFighter.element || 'neutral') > 1)
                            .map((el) => ATTACK_ELEMENT_META[el].shortLabel);
                          return (
                            <>
                              <span className="px-1 py-0.5 rounded border border-slate-600 bg-slate-900 text-slate-200 text-[9px] font-bold leading-none">
                                VS {rec.wins}W-{rec.losses}L
                              </span>
                              {weakList.length > 0 && (
                                <span className="px-1 py-0.5 rounded border border-emerald-500/45 bg-emerald-950/80 text-emerald-300 text-[9px] font-bold leading-none">
                                  WEAK: {weakList.slice(0, 2).join('/')}
                                </span>
                              )}
                            </>
                          );
                        })()}
                        {getStatusHudPills(opponentStatus).map((pill) => (
                          <span
                            key={pill.label}
                            className={`px-1 py-0.5 rounded border text-[9px] font-bold leading-none ${pill.className}`}
                          >
                            {pill.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    className={`relative flex items-center justify-center ${
                      opponentEffect === 'melee_rush'
                        ? 'battle-melee-left'
                        : opponentEffect === 'ranged_cast'
                        ? 'battle-cast-left'
                        : opponentEffect === 'lunge'
                        ? 'battle-lunge-left'
                        : opponentEffect === 'hit'
                        ? 'battle-shake-hit'
                        : ''
                    }`}
                  >
                    <DigimonSprite
                      species={DIGIMON_DATABASE[opponentFighter.speciesId]}
                      action={opponentActionAnim}
                      facing="left"
                      scale={1.0}
                      showMoodIndicator={false}
                    />

                    {activeVfx?.isSignature && activeVfx.attacker === 'opponent' && (
                      <div
                        className="absolute inset-0 -m-3 rounded-full border-2 animate-pulse pointer-events-none z-20 opacity-65"
                        style={{ borderColor: activeVfx.spec.colorHex }}
                      />
                    )}

                    {(opponentStatus.defending || opponentEffect === 'shield') && (
                      <div className="absolute inset-0 -m-3 rounded-full border-2 border-cyan-400 bg-cyan-400/20 battle-shield-aura pointer-events-none z-20 flex items-center justify-center">
                        <Shield className="w-7 h-7 text-cyan-300" />
                      </div>
                    )}

                    {(opponentStatus.charged || opponentEffect === 'charge') && (
                      <div className="absolute inset-0 -m-3 rounded-full border-2 border-amber-400 bg-amber-400/20 battle-charge-aura pointer-events-none z-20 flex items-center justify-center">
                        <Zap className="w-7 h-7 text-amber-300" />
                      </div>
                    )}

                    {damagePopups
                      .filter((p) => p.target === 'opponent')
                      .map((p) => (
                        <div
                          key={p.id}
                          className={`absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-pixel text-xs [text-shadow:0_2px_4px_rgba(0,0,0,0.95)] pointer-events-none z-40 battle-damage-float ${p.color}`}
                        >
                          {p.text}
                        </div>
                      ))}
                  </div>
                </motion.div>
              </div>

              <BattleTimingBar
                event={activeTimingEvent}
                onResult={handleTimingResult}
                comboStreak={timingComboStreak}
                autoPlay={autoBattle}
              />

              {/* Equipped Techniques (Max 4 MP Attacks) */}
              {playerFighter.equippedMoves && playerFighter.equippedMoves.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {playerFighter.equippedMoves.map((move) => {
                    const effectiveMpCost = getDiscountedMpCost(move.mpCost, crestTreeBonuses.mpCostMult);
                    const hasMp = (playerFighter.mp ?? 0) >= effectiveMpCost;
                    const mult = getElementDamageMultiplier(
                      move.element,
                      opponentFighter.element || 'neutral'
                    );
                    const elMeta = ATTACK_ELEMENT_META[move.element];
                    const tacticMeta = move.tacticalEffect ? TACTICAL_EFFECT_META[move.tacticalEffect] : null;
                    const primedCombo = checkElementalChainCombo(primedElement, move.element);
                    return (
                      <button
                        key={move.id}
                        disabled={!isPlayerTurn || Boolean(koPhase) || !hasMp}
                        onClick={() => handleUseLearnedTechnique(move)}
                        className={`min-h-[54px] px-2.5 py-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer active:scale-95 disabled:opacity-40 ${
                          primedCombo
                            ? 'bg-amber-950/60 hover:bg-amber-900/60 border-amber-400/80'
                            : mult > 1
                            ? 'bg-emerald-950/60 hover:bg-emerald-900/60 border-emerald-400/70'
                            : mult < 1
                            ? 'bg-slate-900/90 hover:bg-slate-800 border-slate-700/75 opacity-85'
                            : 'bg-slate-800/90 hover:bg-slate-700 border-slate-600/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          <span className="font-chakra font-bold text-xs text-white truncate">
                            {move.name}
                          </span>
                          {primedCombo ? (
                            <span className="text-[9px] font-chakra font-bold text-amber-300 shrink-0">
                              CHAIN
                            </span>
                          ) : mult > 1 ? (
                            <span className="text-[10px] font-chakra font-bold text-emerald-300 shrink-0">
                              1.5x
                            </span>
                          ) : mult < 1 ? (
                            <span className="text-[10px] font-chakra font-bold text-slate-400 shrink-0">
                              0.75x
                            </span>
                          ) : null}
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-chakra text-slate-300 w-full mt-0.5 gap-1">
                          <span className="truncate">{elMeta.shortLabel} · {move.power}P</span>
                          <div className="flex items-center gap-1 shrink-0">
                            {tacticMeta && (
                              <span className={`px-1 py-0.5 rounded border text-[9px] font-bold leading-none ${tacticMeta.badgeClass}`}>
                                {tacticMeta.shortLabel}
                              </span>
                            )}
                            <span className="text-cyan-300 font-semibold">{effectiveMpCost}M</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Combat Action Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  disabled={!isPlayerTurn || Boolean(koPhase)}
                  onClick={handlePlayerAttack}
                  className="min-h-[54px] px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-600 rounded-xl flex flex-col items-center justify-center font-chakra text-sm font-bold text-white cursor-pointer active:scale-95 transition-all"
                >
                  <span className="flex items-center gap-1.5">
                    <Swords className="w-4 h-4 text-slate-200" /> Attack
                  </span>
                  <span className="text-[11px] font-normal text-slate-400">+20 SP · +8 MP</span>
                </button>

                <button
                  disabled={!isPlayerTurn || Boolean(koPhase) || playerFighter.sp < 50}
                  onClick={handlePlayerSpecial}
                  className="min-h-[54px] px-3 py-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 border border-amber-300 rounded-xl flex flex-col items-center justify-center font-chakra text-sm font-bold cursor-pointer active:scale-95 transition-all"
                >
                  <span className="flex items-center gap-1.5 max-w-full truncate">
                    <Flame className="w-4 h-4 shrink-0" />
                    <span className="truncate">{playerFighter.signatureMove.name}</span>
                  </span>
                  <span className="text-[11px] font-semibold opacity-80">50 SP</span>
                </button>

                <button
                  disabled={!isPlayerTurn || Boolean(koPhase)}
                  onClick={handlePlayerDefend}
                  className="min-h-[54px] px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-600 rounded-xl flex flex-col items-center justify-center font-chakra text-sm font-bold text-white cursor-pointer active:scale-95 transition-all"
                >
                  <span className="flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-cyan-400" /> Shield
                  </span>
                  <span className="text-[11px] font-normal text-slate-400">-60% DMG · +12 MP</span>
                </button>

                <button
                  disabled={!isPlayerTurn || Boolean(koPhase)}
                  onClick={handlePlayerCharge}
                  className="min-h-[54px] px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-600 rounded-xl flex flex-col items-center justify-center font-chakra text-sm font-bold text-white cursor-pointer active:scale-95 transition-all"
                >
                  <span className="flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-400" /> Charge
                  </span>
                  <span className="text-[11px] font-normal text-slate-400">+35 SP · +18 MP</span>
                </button>
              </div>

              {assistSpecies && (() => {
                const stanceSpec = getAssistStanceSpec(pet.companionSystems?.assistStance);
                const affinity = getAssistAffinityInfo(pet, assistSpecies.id);
                return (
                  <button
                    type="button"
                    disabled={!isPlayerTurn || Boolean(koPhase) || assistUsedThisBattle}
                    onClick={handleCallAssist}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-cyan-950/75 hover:bg-cyan-900/75 disabled:opacity-40 border border-cyan-400/55 flex items-center justify-between gap-2 font-chakra text-xs font-bold text-cyan-100 cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Users className="w-4 h-4 text-cyan-300 shrink-0" />
                      <span className="truncate">
                        Assist: {assistSpecies.name} ({stanceSpec.name} · Lv.{affinity.level})
                      </span>
                    </span>
                    <span className="text-[11px] font-semibold text-cyan-300 shrink-0">
                      {assistUsedThisBattle ? 'Called' : stanceSpec.shortLabel}
                    </span>
                  </button>
                );
              })()}

              {/* In-Battle Recovery Disks Pouch */}
              {HEAL_ITEM_ORDER.some((t) => getRecoveryStockCount(pet, t) > 0) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {HEAL_ITEM_ORDER.map((tier) => {
                    const stock = getRecoveryStockCount(pet, tier);
                    if (stock <= 0) return null;
                    const spec = HEAL_ITEM_SPECS[tier];
                    const canHeal = playerFighter.currentHp < playerFighter.maxHp || spec.mpPercent > 0;
                    return (
                      <button
                        key={tier}
                        disabled={!isPlayerTurn || Boolean(koPhase) || !canHeal}
                        onClick={() => handleUseBattleRecovery(tier)}
                        className="min-h-[38px] px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-emerald-500/35 rounded-xl flex items-center gap-1.5 font-chakra text-xs font-semibold text-emerald-200 cursor-pointer tabular-nums"
                      >
                        <PixelRecoveryDiskIcon tier={tier} className="w-4 h-4" />
                        <span>
                          {spec.shortName} (+{spec.hpPercent >= 1 ? '100%' : getHealAmountForTier(tier, playerFighter.maxHp)}) · x{stock}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Field Supply Pouch + Retreat */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  disabled={!isPlayerTurn || Boolean(koPhase) || remainingMeat <= 0 || playerFighter.currentHp >= playerFighter.maxHp}
                  onClick={handleUseMeatInBattle}
                  className="min-h-[44px] px-3 py-2 bg-slate-950 hover:bg-slate-800 disabled:opacity-45 border border-amber-500/35 rounded-xl flex items-center justify-center gap-2 font-chakra text-xs font-semibold text-amber-200 cursor-pointer tabular-nums"
                >
                  <PixelMeatIcon className="w-4 h-4" />
                  <span>Use Big Meat (+45% HP · {remainingMeat})</span>
                </button>

                <button
                  disabled={!isPlayerTurn || Boolean(koPhase) || remainingVitamins <= 0}
                  onClick={handleUseVitaminInBattle}
                  className="min-h-[44px] px-3 py-2 bg-slate-950 hover:bg-slate-800 disabled:opacity-45 border border-purple-500/35 rounded-xl flex items-center justify-center gap-2 font-chakra text-xs font-semibold text-purple-200 cursor-pointer tabular-nums"
                >
                  <PixelVitaminIcon className="w-4 h-4" />
                  <span>Use Vitamin (+30% HP/+30 SP · {remainingVitamins})</span>
                </button>

                <button
                  disabled={Boolean(koPhase)}
                  onClick={() => {
                    sound.playButton();
                    if (playerFighter) {
                      onSyncHp?.(Math.max(0, playerFighter.currentHp));
                    }
                    setView('zones');
                  }}
                  className="min-h-[44px] px-3 py-2 bg-slate-950 hover:bg-slate-800 disabled:opacity-45 border border-slate-700 rounded-xl font-chakra text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  Retreat
                </button>
              </div>

              {/* Combat Log */}
              <div className="h-24 bg-slate-950 border border-slate-800 rounded-xl p-2.5 overflow-y-auto font-chakra text-xs space-y-1">
                {battleLogs.map((log) => (
                  <div
                    key={log.id}
                    className={
                      log.type === 'special'
                        ? 'text-amber-300 font-semibold'
                        : log.type === 'damage'
                        ? 'text-rose-300'
                        : 'text-slate-300'
                    }
                  >
                    {log.text}
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* VIEW 4: VICTORY & SPOILS */}
          {view === 'victory' && lastResult && activeWave && (
            <motion.div
              key="adv-victory"
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="relative overflow-hidden py-6 flex flex-col items-center text-center"
            >
              <PixelConfettiBurst />
              <motion.div
                initial={prefersReducedMotion ? false : { scale: 0.72, rotate: -6 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
                className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mb-3"
              >
                <Trophy className="w-9 h-9 text-amber-300" />
              </motion.div>
              <h3 className="font-chakra font-bold text-white text-2xl sm:text-3xl">
                Wave {activeWave.waveNumber} Cleared!
              </h3>
              <p className="text-slate-300 text-sm mt-1 max-w-md">
                {pet.nickname || species?.name} defeated {DIGIMON_DATABASE[activeWave.speciesId]?.name} ({activeWave.stageLabel}) in{' '}
                {selectedZone.name}.
              </p>

              {/* Battle Experience & Item Drops */}
              <div className="w-full max-w-lg bg-slate-950 border border-slate-800 rounded-2xl p-4 my-5 grid grid-cols-2 sm:grid-cols-3 gap-3 text-left tabular-nums">
                <div>
                  <div className="text-xs text-slate-400">Strength Exp</div>
                  <div className="font-chakra font-bold text-lg text-emerald-300">+{lastResult.strengthGained} STR</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Battle Power</div>
                  <div className="font-chakra font-bold text-lg text-cyan-300">+{lastResult.dpGained} DP</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Effort</div>
                  <div className="font-chakra font-bold text-lg text-amber-300">+{lastResult.effortGained} EF</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">DigiBits</div>
                  <div className="font-chakra font-bold text-lg text-amber-200">+{lastResult.bitsGained} Bits</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Big Meat Drop</div>
                  <div className="font-chakra font-bold text-lg text-orange-300 flex items-center gap-1.5">
                    <PixelMeatIcon className="w-5 h-5" /> +{lastResult.meatGained}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Vitamin Drop</div>
                  <div className="font-chakra font-bold text-lg text-purple-300 flex items-center gap-1.5">
                    <PixelVitaminIcon className="w-5 h-5" /> +{lastResult.vitaminsGained}
                  </div>
                </div>

                {(
                  [
                    ['mushroom', lastResult.mushroomGained ?? 0],
                    ['berry', lastResult.berryGained ?? 0],
                    ['carrot', lastResult.carrotGained ?? 0],
                    ['broccoli', lastResult.broccoliGained ?? 0],
                    ['banana', lastResult.bananaGained ?? 0],
                    ['melon', lastResult.melonGained ?? 0],
                    ['fish', lastResult.fishGained ?? 0],
                  ] as [AdventureFoodKind, number][]
                )
                  .filter(([, amt]) => amt > 0)
                  .map(([kind, amt]) => (
                    <div key={`win-food-${kind}`}>
                      <div className="text-xs text-slate-400">{ADVENTURE_FOOD_META[kind].label}</div>
                      <div className={`font-chakra font-bold text-lg flex items-center gap-1.5 ${ADVENTURE_FOOD_META[kind].colorClass}`}>
                        {renderAdventureFoodIcon(kind, 'w-5 h-5')} +{amt}
                      </div>
                    </div>
                  ))}

                {(lastResult.sirloinGained ?? 0) > 0 && (
                  <div>
                    <div className="text-xs text-amber-300">Prime Sirloin (2x Meat!)</div>
                    <div className="font-chakra font-bold text-lg text-rose-200 flex items-center gap-1.5">
                      <PixelSirloinIcon className="w-5 h-5" /> +{lastResult.sirloinGained}
                    </div>
                  </div>
                )}

                {formatStatYieldTags(lastResult.statYield).length > 0 && (
                  <div className="col-span-2 sm:col-span-3 pt-2 mt-1 border-t border-slate-800 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-chakra text-slate-400 mr-1">
                      Battle Stat Yield:
                    </span>
                    {formatStatYieldTags(lastResult.statYield).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-lg bg-emerald-950/80 border border-emerald-500/45 text-emerald-200 font-chakra font-bold text-xs"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {lastResult.unlockedRelicId && SPECIAL_ITEMS[lastResult.unlockedRelicId] && (
                <div className="w-full max-w-lg mb-5 p-3.5 rounded-2xl bg-amber-950/50 border border-amber-400/50 text-amber-200 text-sm font-chakra">
                  Special Relic Unlocked: <strong className="text-white">{SPECIAL_ITEMS[lastResult.unlockedRelicId].name}</strong> added to your Relic Vault!
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                {nextWaveAfterVictory ? (
                  <button
                    onClick={() => startWaveBattle(selectedZone, nextWaveAfterVictory)}
                    disabled={persistentCurrentHp <= 0 || !hasEnoughEnergy}
                    className="min-h-[44px] px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-chakra font-bold text-sm cursor-pointer whitespace-nowrap"
                  >
                    {!hasEnoughEnergy
                      ? `Low Energy (${pet.energy}/${BATTLE_ENERGY_COST} needed)`
                      : `Continue to Wave ${nextWaveAfterVictory.waveNumber} (${nextWaveAfterVictory.stageLabel})`}
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      sound.playButton();
                      setView('zones');
                    }}
                    className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-chakra font-bold text-sm cursor-pointer whitespace-nowrap"
                  >
                    Back to Adventures
                  </button>
                )}

                {onOpenMemoryCard && species && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      onOpenMemoryCard({
                        id: `mem-adv-${Date.now()}`,
                        kind: 'adventure_clear',
                        title: `${selectedZone.name} · Wave ${activeWave.waveNumber}`,
                        subtitle: `Defeated ${lastResult.opponentName || activeWave.stageLabel} with ${pet.nickname || species.name}`,
                        speciesId: species.id,
                        digimonName: pet.nickname || species.name,
                        stage: pet.stage,
                        timestamp: Date.now(),
                        statSummary: `STR +${lastResult.strengthGained} · DP +${lastResult.dpGained} · ${lastResult.bitsGained} Bits`,
                      });
                    }}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-cyan-950/75 border border-cyan-500/45 text-cyan-200 font-chakra font-bold text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                    <span>Memory Card</span>
                  </button>
                )}

                {nextWaveAfterVictory && (
                  <button
                    onClick={() => {
                      sound.playButton();
                      setView('zones');
                    }}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-chakra font-bold text-sm cursor-pointer whitespace-nowrap"
                  >
                    Return to Adventures
                  </button>
                )}
              </div>
              {playerFighter && (
                <div className="mt-3 text-xs font-chakra text-slate-300 tabular-nums">
                  HP Carried Over: <strong className="text-emerald-300">{playerFighter.currentHp}/{playerFighter.maxHp}</strong> · Energy:{' '}
                  <strong className={hasEnoughEnergy ? 'text-cyan-300' : 'text-amber-300'}>{pet.energy}/100</strong>
                </div>
              )}
            </motion.div>
          )}

          {/* VIEW 5: DEFEAT & RESET AREA TO WAVE 1 */}
          {view === 'defeat' && lastResult && activeWave && (
            <motion.div
              key="adv-defeat"
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="py-6 flex flex-col items-center text-center"
            >
              <h3 className="font-chakra font-bold text-white text-2xl sm:text-3xl">
                Defeated by {opponentFighter?.name || DIGIMON_DATABASE[activeWave.speciesId]?.name || 'Wild Digimon'}
              </h3>
              <p className="text-rose-300 font-chakra font-semibold text-xs mt-1.5">
                Area progress reset to Wave 1 · Partner HP is 0/{playerFighter?.maxHp ?? persistentMaxHp}!
              </p>
              <p className="text-slate-300 text-sm mt-1 max-w-md">
                {activeStageMods?.label
                  ? `That ${activeWave.stageLabel} Digimon out-tiered your ${pet.stage}! Evolve higher or train your stats in the Dojo, and heal HP before challenging again.`
                  : 'Use Recovery Disks from your Bag/Shop or wait outside battle for slow HP regeneration before restarting!'}
              </p>

              <div className="w-full max-w-md bg-slate-950 border border-slate-800 rounded-2xl p-4 my-5 flex flex-wrap items-center justify-around gap-3 font-chakra tabular-nums">
                <div>
                  <div className="text-xs text-slate-400">Battle Exp</div>
                  <div className="font-bold text-emerald-300">+{lastResult.strengthGained} STR</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Power</div>
                  <div className="font-bold text-cyan-300">+{lastResult.dpGained} DP</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Bits</div>
                  <div className="font-bold text-amber-300">+{lastResult.bitsGained}</div>
                </div>
                {(
                  [
                    ['mushroom', lastResult.mushroomGained ?? 0],
                    ['berry', lastResult.berryGained ?? 0],
                    ['carrot', lastResult.carrotGained ?? 0],
                    ['broccoli', lastResult.broccoliGained ?? 0],
                    ['banana', lastResult.bananaGained ?? 0],
                    ['melon', lastResult.melonGained ?? 0],
                    ['fish', lastResult.fishGained ?? 0],
                  ] as [AdventureFoodKind, number][]
                )
                  .filter(([, amt]) => amt > 0)
                  .map(([kind, amt]) => (
                    <div key={`loss-food-${kind}`}>
                      <div className="text-xs text-slate-400">Trail {ADVENTURE_FOOD_META[kind].label}</div>
                      <div className={`font-bold flex items-center justify-center gap-1 ${ADVENTURE_FOOD_META[kind].colorClass}`}>
                        {renderAdventureFoodIcon(kind, 'w-4 h-4')} +{amt}
                      </div>
                    </div>
                  ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => {
                    sound.playButton();
                    setView('zones');
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-chakra font-bold text-sm cursor-pointer whitespace-nowrap"
                >
                  Return to Adventures
                </button>
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
