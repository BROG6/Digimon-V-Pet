import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useModalBack } from './ModalBackContext';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AttackElement,
  BattleDirectiveId,
  PetState,
  DigimonSpecies,
  BattleFighter,
  BattleLogEntry,
  BattleMove,
  BattleStats,
  DigiMemoryEntry,
  HallOfFameEntry,
  WeeklyRaidProgress,
} from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import {
  ATTACK_ELEMENT_META,
  AttackVisualSpec,
  BATTLE_TECHNIQUE_CATALOG,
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
import { getActivePartnerAura, getHardwareModBonuses } from '../utils/companionAddons';
import { rollBattleObedience } from '../utils/realWorldAwareness';
import {
  CombatStatusState,
  chooseSmartAiAction,
  computeBattleStatYield,
  computeColosseumOpponentStats,
  createInitialCombatStatus,
  determineOpeningTurn,
  formatStatYieldTags,
  getColosseumRewardValues,
  getEffectiveSpeed,
  getStageOrderIndex,
  getStatusHudPills,
  inferSignatureTacticalEffect,
  pickColosseumCpuOpponent,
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
import { PixelRecoveryDiskIcon } from './PixelItemIcons';
import { sound, triggerHaptic } from '../utils/audio';
import { computeWarpDigivolvePlan } from '../utils/warpDigivolve';
import { CrestFlashOverlay } from './CrestFlashOverlay';
import { getActiveLcdThemeSpec } from '../utils/legacyAndThemes';
import {
  BattleStreakState,
  consumePendulumCharge,
  getVictoryQuip,
  getWinStreakTitle,
  loadBattleStreak,
  recordBattleOutcome,
  recordWarpEvent,
} from '../utils/handheldExtras';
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
  GlobalWeeklyRaidBossState,
  RAID_DAMAGE_MILESTONES,
  RaidMilestoneReward,
  WeeklyRaidLeaderboardEntry,
  ensureWeeklyRaidProgress,
  fetchWeeklyRaidLeaderboard,
  getTodayColosseumMutator,
  getWeeklyRaidBossTemplate,
  subscribeGlobalWeeklyRaidBoss,
} from '../utils/raidAndMutators';
import { getCombinedCombatBonuses } from '../utils/digiChipsAndMastery';
import {
  ensureVirusOutbreak,
  getActiveMealBuffBonuses,
  getCrestOverdriveSpec,
  getQuirkCombatAndCareBonuses,
} from '../utils/tamerFeaturesEngine';
import {
  BATTLE_DIRECTIVES,
  getActiveBattleDirectives,
  getAssistAffinityInfo,
  getAssistStanceSpec,
  getBattleDirectiveModifiers,
  getCrestMasteryBonuses,
  getDiscountedMpCost,
  getXOverclockBonuses,
  isXOverclockActive,
  resolveEnhancedAssistStrike,
} from '../utils/tamerExpansionEngine';
import {
  applyElementalComboEffect,
  checkElementalChainCombo,
  getComboFollowupOptions,
  getEquippedRelicBonuses,
} from '../utils/tamerWave2Engine';
import type { User } from 'firebase/auth';
import {
  cancelWaitingBattleRoom,
  claimOnlineTimeoutVictory,
  createOnlineBattleRoom,
  findAndJoinPublicBattle,
  forfeitOnlineBattleRoom,
  formatOnlineBattleError,
  joinBattleRoomByPin,
  OnlineBattleAction,
  OnlineBattleFighter,
  OnlineBattleRoom,
  OnlineRole,
  OnlineRoomVisibility,
  sanitizeBattleAction,
  sendBattleRoomHeartbeat,
  serializeFighterForOnline,
  submitOnlineBattleTurn,
  subscribeToBattleRoom,
  toBattleFighter,
} from '../utils/onlineBattle';
import {
  is2DExclusiveSpecies,
  resolveSpeciesIdForSpriteMode,
  useSpriteArtMode,
} from '../utils/classic2dSprites';
import {
  Camera,
  Swords,
  Shield,
  Zap,
  Flame,
  HeartPulse,
  X,
  Trophy,
  Compass,
  Volume2,
  VolumeX,
  Globe,
  KeyRound,
  Search,
  Copy,
  Check,
  Clock,
  Users,
  LogIn,
  Sparkles,
  Skull,
  Layers,
  Award,
  Radio,
  ArrowLeft,
} from 'lucide-react';

export interface WeeklyRaidCompleteSummary {
  nextRaid: WeeklyRaidProgress;
  defeatedBoss: boolean;
  newlyClaimedMilestones: RaidMilestoneReward[];
  bitsRewarded: number;
  globalBossState?: GlobalWeeklyRaidBossState;
  globalSyncFailed?: boolean;
}

interface ColosseumBattleProps {
  pet: PetState;
  species?: DigimonSpecies;
  isOpen: boolean;
  onClose: () => void;
  onBattleEnd: (
    won: boolean,
    coinsReward: number,
    dpReward: number,
    opponentInfo?: { name: string; speciesId?: string },
    remainingHp?: number,
    statYield?: Partial<BattleStats>
  ) => void;
  onSyncHp?: (remainingHp: number) => void;
  onUseRecoveryItem?: (tier: HealItemTier, opts?: { inBattle?: boolean }) => boolean;
  onOpenAdventure?: () => void;
  authUser?: User | null;
  onSignInGoogle?: () => void;
  unlockedSpeciesIds?: string[];
  onSelectAssistPartner?: (speciesId: string | null) => void;
  onRaidComplete?: (payload: {
    damageDealt: number;
    weekKey: string;
    remainingHp: number;
    combosTriggered?: number;
    twinStrikesTriggered?: number;
    maxSingleHit?: number;
    lowestHpPct?: number;
    miracleUsed?: boolean;
  }) => Promise<WeeklyRaidCompleteSummary | null> | WeeklyRaidCompleteSummary | null;
  onOpenMemoryCard?: (entry: DigiMemoryEntry) => void;
  onOpenSpire?: () => void;
  onOpenGrandPrix?: () => void;
  onOpenTrials?: () => void;
  initialSparLegendId?: string | null;
  onConsumeInitialSparLegend?: () => void;
  initialOutbreakMode?: boolean;
  onConsumeInitialOutbreak?: () => void;
  onVirusOutbreakVictory?: () => void;
  onToggleBattleDirective?: (directiveId: BattleDirectiveId) => void;
  onRecordCombatStats?: (stats: {
    perfectHits?: number;
    assistUses?: number;
    moveUsageCounts?: Record<string, number>;
    won?: boolean;
    enemyName?: string;
    enemySpeciesId?: string;
    enemyAttribute?: string;
    recoveryUsed?: number;
    remainingHpPct?: number;
    combosTriggered?: number;
    twinStrikesTriggered?: number;
    maxSingleHit?: number;
    lowestHpPct?: number;
    miracleUsed?: boolean;
  }) => void;
  initialRivalSpeciesId?: string | null;
  onConsumeInitialRivalSpecies?: () => void;
  onWarpMilestone?: (info: {
    megaWarps: number;
    totalWarps: number;
    newlyUnlockedGoldCrest: boolean;
  }) => void;
  onPendulumConsumed?: (hits: number, bonusPct: number) => void;
  onBattleStreakUpdated?: (next: BattleStreakState) => void;
}

type ColosseumArenaId =
  | 'cyber-dome'
  | 'colosseum-ruins'
  | 'crimson-arena'
  | 'grand-prix'
  | 'wooden-dojo'
  | 'gallery-colosseum'
  | 'active-lcd';

interface ColosseumArenaTheme {
  id: ColosseumArenaId;
  name: string;
  imagePath: string;
  skyGradient: string;
  borderClass: string;
  accentLineColor: string;
}

const COLOSSEUM_ARENAS: ColosseumArenaTheme[] = [
  {
    id: 'cyber-dome',
    name: 'Cyber Octagon',
    imagePath: '/assets/backgrounds/arena/cyber-dome.webp',
    skyGradient: 'from-indigo-950 via-slate-900 to-slate-950',
    borderClass: 'border-cyan-400/45',
    accentLineColor: 'rgba(34, 211, 238, 0.28)',
  },
  {
    id: 'colosseum-ruins',
    name: 'Stone Colosseum',
    imagePath: '/assets/backgrounds/arena/colosseum-ruins.webp',
    skyGradient: 'from-stone-950 via-amber-950/70 to-slate-950',
    borderClass: 'border-amber-400/45',
    accentLineColor: 'rgba(251, 191, 36, 0.26)',
  },
  {
    id: 'crimson-arena',
    name: 'Crimson Hex Dome',
    imagePath: '/assets/backgrounds/arena/crimson-arena.webp',
    skyGradient: 'from-rose-950 via-red-950/80 to-slate-950',
    borderClass: 'border-rose-500/45',
    accentLineColor: 'rgba(244, 63, 94, 0.28)',
  },
  {
    id: 'grand-prix',
    name: 'D-1 Grand Prix',
    imagePath: '/assets/backgrounds/arena/grand-prix.webp',
    skyGradient: 'from-indigo-950 via-purple-950/80 to-slate-950',
    borderClass: 'border-indigo-400/45',
    accentLineColor: 'rgba(129, 140, 248, 0.28)',
  },
  {
    id: 'wooden-dojo',
    name: 'Wooden Martial Stage',
    imagePath: '/assets/backgrounds/arena/wooden-dojo.webp',
    skyGradient: 'from-stone-950 via-amber-950/60 to-slate-950',
    borderClass: 'border-orange-400/45',
    accentLineColor: 'rgba(251, 146, 60, 0.26)',
  },
  {
    id: 'gallery-colosseum',
    name: 'Grand Hall Arena',
    imagePath: '/assets/backgrounds/arena/gallery-colosseum.webp',
    skyGradient: 'from-slate-900 via-amber-950/65 to-slate-950',
    borderClass: 'border-emerald-400/40',
    accentLineColor: 'rgba(52, 211, 153, 0.25)',
  },
];

const ColosseumBackdropArt: React.FC<{ arena: ColosseumArenaTheme }> = ({ arena }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [arena.imagePath]);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {!imgFailed && (
        <img
          src={arena.imagePath}
          alt={arena.name}
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      )}

      {/* Readability Scrim over Arena Backdrop */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/55 via-slate-950/15 to-slate-950/65" />

      {/* Subtle Arena Ring Highlight */}
      <div
        className="absolute left-1/2 bottom-3 -translate-x-1/2 w-[82%] h-9 rounded-full border opacity-35"
        style={{ borderColor: arena.accentLineColor }}
      />
    </div>
  );
};

export const ColosseumBattle: React.FC<ColosseumBattleProps> = ({
  pet,
  species,
  isOpen,
  onClose,
  onBattleEnd,
  onSyncHp,
  onUseRecoveryItem,
  onOpenAdventure,
  authUser = null,
  onSignInGoogle,
  unlockedSpeciesIds = [],
  onSelectAssistPartner,
  onRaidComplete,
  onOpenMemoryCard,
  onOpenSpire,
  onOpenGrandPrix,
  onOpenTrials,
  initialSparLegendId = null,
  onConsumeInitialSparLegend,
  initialOutbreakMode = false,
  onConsumeInitialOutbreak,
  onVirusOutbreakVictory,
  onToggleBattleDirective,
  onRecordCombatStats,
  initialRivalSpeciesId = null,
  onConsumeInitialRivalSpecies,
  onWarpMilestone,
  onPendulumConsumed,
  onBattleStreakUpdated,
}) => {
  const goBack = useModalBack();
  const spriteArtMode = useSpriteArtMode();
  const MAX_RAID_TURNS = 7;
  const prefersReducedMotion = useReducedMotion();
  const [matchState, setMatchState] = useState<
    'lobby' | 'matching' | 'waiting_room' | 'no_battles' | 'battling' | 'victory' | 'defeat'
  >('lobby');
  const [battleMode, setBattleMode] = useState<'offline_cpu' | 'online_pvp' | 'weekly_raid'>('offline_cpu');
  const [roomCode, setRoomCode] = useState<string>('');
  const [pinInput, setPinInput] = useState<string>('');
  const [copiedPin, setCopiedPin] = useState<boolean>(false);
  const [onlineRoomId, setOnlineRoomId] = useState<string | null>(null);
  const [onlineRole, setOnlineRole] = useState<OnlineRole | null>(null);
  const [onlineRoom, setOnlineRoom] = useState<OnlineBattleRoom | null>(null);
  const [onlineVisibility, setOnlineVisibility] = useState<OnlineRoomVisibility>('private');
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [isBusyAction, setIsBusyAction] = useState<boolean>(false);
  const [isSubmittingOnlineMove, setIsSubmittingOnlineMove] = useState<boolean>(false);
  const [turnIdleSec, setTurnIdleSec] = useState<number>(0);

  const [selectedArenaChoice, setSelectedArenaChoice] = useState<ColosseumArenaId | 'random'>('random');
  const [arenaTheme, setArenaTheme] = useState<ColosseumArenaTheme>(COLOSSEUM_ARENAS[0]);
  const [playerFighter, setPlayerFighter] = useState<BattleFighter | null>(null);
  const [opponentFighter, setOpponentFighter] = useState<BattleFighter | null>(null);
  const [cpuMatchMeta, setCpuMatchMeta] = useState<{
    stageGap: number;
    isCrossStage: boolean;
    tierLabel: string;
  } | null>(null);
  const [battleLogs, setBattleLogs] = useState<BattleLogEntry[]>([]);
  const [isPlayerTurn, setIsPlayerTurn] = useState<boolean>(true);
  const [playerActionAnim, setPlayerActionAnim] = useState<'idle' | 'attack' | 'attack_melee' | 'attack_ranged' | 'happy' | 'sick' | 'faint'>('idle');
  const [opponentActionAnim, setOpponentActionAnim] = useState<'idle' | 'attack' | 'attack_melee' | 'attack_ranged' | 'happy' | 'sick' | 'faint'>('idle');
  const [koPhase, setKoPhase] = useState<'victory' | 'defeat' | null>(null);
  const koPhaseRef = useRef<'victory' | 'defeat' | null>(null);
  const koTimersRef = useRef<number[]>([]);
  const [playerStatus, setPlayerStatus] = useState<CombatStatusState>(() => createInitialCombatStatus());
  const [opponentStatus, setOpponentStatus] = useState<CombatStatusState>(() => createInitialCombatStatus());
  const [turnTick, setTurnTick] = useState<number>(0);

  const isDefending = playerStatus.defending;
  const isCharged = playerStatus.charged;

  const [playerEffect, setPlayerEffect] = useState<'none' | 'lunge' | 'melee_rush' | 'ranged_cast' | 'hit' | 'shield' | 'charge'>('none');
  const [opponentEffect, setOpponentEffect] = useState<'none' | 'lunge' | 'melee_rush' | 'ranged_cast' | 'hit' | 'shield' | 'charge'>('none');
  const [activeVfx, setActiveVfx] = useState<ActiveBattleVfx | null>(null);
  const [arenaShake, setArenaShake] = useState<boolean>(false);
  const [damagePopups, setDamagePopups] = useState<{ id: number; target: 'player' | 'opponent'; text: string; color: string }[]>([]);
  const [battleVoiceEnabled, setBattleVoiceEnabled] = useState<boolean>(() => isBattleVoiceCriesEnabled());
  const [activeTimingEvent, setActiveTimingEvent] = useState<BattleTimingEvent | null>(null);
  const strikeTimingRef = useRef<'none' | 'good' | 'perfect'>('none');
  const guardTimingRef = useRef<'none' | 'good' | 'perfect'>('none');
  const [timingComboStreak, setTimingComboStreak] = useState<number>(0);
  const timingComboRef = useRef<number>(0);
  const perfectHitsRef = useRef<number>(0);
  const recoveryUsedCountRef = useRef<number>(0);
  const moveUsageCountsRef = useRef<Record<string, number>>({});
  const [warpedThisBattle, setWarpedThisBattle] = useState<boolean>(false);
  const [battleStreak, setBattleStreak] = useState<BattleStreakState>(() => loadBattleStreak());
  const isRivalDuelBattleRef = useRef<boolean>(false);
  const [photoFinishFlash, setPhotoFinishFlash] = useState<boolean>(false);
  const [warpCutscene, setWarpCutscene] = useState<{
    crest: string;
    headline: string;
    subline: string;
    isMega: boolean;
  } | null>(null);
  const chipBonuses = useMemo(
    () => getCombinedCombatBonuses(pet),
    [pet]
  );
  const modBonuses = useMemo(() => getHardwareModBonuses(pet), [pet]);
  const quirkBonuses = useMemo(() => getQuirkCombatAndCareBonuses(pet), [pet]);
  const mealBuff = useMemo(() => getActiveMealBuffBonuses(pet), [pet]);
  const overclockBonuses = useMemo(() => getXOverclockBonuses(pet), [pet]);
  const crestTreeBonuses = useMemo(() => getCrestMasteryBonuses(pet), [pet]);
  const activeDirectives = useMemo(() => getActiveBattleDirectives(pet), [pet]);
  const directiveMods = useMemo(
    () => getBattleDirectiveModifiers(activeDirectives),
    [activeDirectives]
  );
  const relicBonuses = useMemo(() => getEquippedRelicBonuses(pet), [pet]);
  const hopeSecondWindUsedRef = useRef<boolean>(false);
  const [primedElement, setPrimedElement] = useState<AttackElement | null>(null);
  const primedElementRef = useRef<AttackElement | null>(null);
  const combosCountRef = useRef<number>(0);
  const twinStrikesCountRef = useRef<number>(0);
  const maxSingleHitRef = useRef<number>(0);
  const lowestHpPctRef = useRef<number>(100);
  const resetHighlightRefs = (startHp: number, maxHp: number) => {
    primedElementRef.current = null;
    setPrimedElement(null);
    combosCountRef.current = 0;
    twinStrikesCountRef.current = 0;
    maxSingleHitRef.current = 0;
    lowestHpPctRef.current = maxHp > 0 ? Math.round((startHp / maxHp) * 100) : 100;
  };
  const [crestResonance, setCrestResonance] = useState<number>(0);
  const addCrestResonance = (baseGain: number) => {
    const mult = overclockBonuses.overdriveChargeMult * crestTreeBonuses.overdriveChargeMult;
    const scaled = Math.max(1, Math.round(baseGain * mult));
    setCrestResonance((r) => Math.min(100, r + scaled));
  };
  const [isOutbreakBattle, setIsOutbreakBattle] = useState<boolean>(false);

  // Daily Mutator, Tag-Team Assist & Weekly Raid Boss state
  const [mutatorEnabled, setMutatorEnabled] = useState<boolean>(true);
  const activeMutator = useMemo(() => getTodayColosseumMutator(), [isOpen]);
  const [assistUsedThisBattle, setAssistUsedThisBattle] = useState<boolean>(false);
  const [activeAssistFlash, setActiveAssistFlash] = useState<{
    species: DigimonSpecies;
    moveName: string;
    bonusLabel: string;
  } | null>(null);
  const assistCandidates = useMemo(() => {
    const base = getAssistPartnerCandidates(pet, unlockedSpeciesIds);
    const seen = new Set(base.map((s) => s.id));
    const farmIds = new Set((pet.companionSystems?.farmExpeditions || []).map((slot) => slot.speciesId));
    const extra: DigimonSpecies[] = [];
    for (const entry of pet.companionSystems?.hallOfFame || []) {
      if (seen.has(entry.speciesId) || entry.speciesId === pet.currentSpeciesId || farmIds.has(entry.speciesId)) {
        continue;
      }
      const sp = DIGIMON_DATABASE[entry.speciesId];
      if (sp && sp.stage !== 'egg') {
        seen.add(sp.id);
        extra.push(sp);
      }
    }
    return [...base, ...extra];
  }, [pet, unlockedSpeciesIds]);
  const assistSpecies = useMemo(() => getActiveBattleAssistSpecies(pet), [pet]);
  const expeditionBackupSpecies = useMemo(() => {
    const seen = new Set<string>();
    const list: DigimonSpecies[] = [];
    for (const slot of pet.companionSystems?.farmExpeditions || []) {
      if (seen.has(slot.speciesId)) continue;
      const sp = DIGIMON_DATABASE[slot.speciesId];
      if (sp && sp.stage !== 'egg') {
        seen.add(slot.speciesId);
        list.push(sp);
      }
    }
    return list;
  }, [pet.companionSystems?.farmExpeditions]);
  const expeditionTurnCountRef = useRef<number>(0);
  const expeditionRallyIndexRef = useRef<number>(0);
  const expeditionLastTurnTokenRef = useRef<string>('');

  const raidTemplate = useMemo(() => getWeeklyRaidBossTemplate(), [isOpen]);
  const raidProgress = useMemo(() => ensureWeeklyRaidProgress(pet), [pet]);
  const [globalRaidBoss, setGlobalRaidBoss] = useState<GlobalWeeklyRaidBossState | null>(null);
  const [syncingGlobalRaid, setSyncingGlobalRaid] = useState<boolean>(false);
  const [raidLeaderboard, setRaidLeaderboard] = useState<WeeklyRaidLeaderboardEntry[]>([]);
  const [loadingRaidBoard, setLoadingRaidBoard] = useState<boolean>(false);
  const [raidDamageDealt, setRaidDamageDealt] = useState<number>(0);
  const raidDamageRef = useRef<number>(0);
  const [raidPlayerTurnsUsed, setRaidPlayerTurnsUsed] = useState<number>(0);
  const raidTurnsRef = useRef<number>(0);
  const [raidSummary, setRaidSummary] = useState<WeeklyRaidCompleteSummary | null>(null);
  const raidReportedRef = useRef<boolean>(false);

  const isGlobalRaidActive = Boolean(authUser?.emailVerified && globalRaidBoss?.isLiveSynced);
  const effectiveRaidTier = isGlobalRaidActive ? globalRaidBoss!.tier : raidProgress.clears + 1;
  const effectiveRaidHp = isGlobalRaidActive ? globalRaidBoss!.remainingHp : raidProgress.remainingHp;
  const effectiveRaidMaxHp = isGlobalRaidActive ? globalRaidBoss!.maxHp : raidProgress.maxHp;

  const prevPlayerHpRef = useRef<number>(0);
  const prevOpponentHpRef = useRef<number>(0);
  const playerCriticalSpokenRef = useRef<boolean>(false);
  const opponentCriticalSpokenRef = useRef<boolean>(false);
  const criticalCryTimerRef = useRef<number | null>(null);
  const playerActionReadyAtRef = useRef<number>(0);
  const opponentTurnLockRef = useRef<boolean>(false);
  const openingFirstTurnRef = useRef<boolean>(true);
  const lastProcessedOnlineSeqRef = useRef<number>(0);
  const onlineRoomTimersRef = useRef<number[]>([]);
  const onlineTurnChangedAtRef = useRef<number>(Date.now());
  const activeWaitingRef = useRef<{ roomId: string | null; pin: string; role: OnlineRole | null; status: string | null }>({
    roomId: null,
    pin: '',
    role: null,
    status: null,
  });
  activeWaitingRef.current = {
    roomId: onlineRoomId,
    pin: roomCode,
    role: onlineRole,
    status: onlineRoom?.status || (matchState === 'waiting_room' ? 'waiting' : null),
  };
  const latestBattleRef = useRef<{
    playerFighter: BattleFighter | null;
    opponentFighter: BattleFighter | null;
    playerStatus: CombatStatusState;
    opponentStatus: CombatStatusState;
  }>({
    playerFighter: null,
    opponentFighter: null,
    playerStatus: createInitialCombatStatus(),
    opponentStatus: createInitialCombatStatus(),
  });
  latestBattleRef.current = { playerFighter, opponentFighter, playerStatus, opponentStatus };

  const effectiveStats = getEffectiveBattleStats(pet, species);
  const persistentMaxHp = effectiveStats.maxHp;
  const persistentCurrentHp = getEffectivePetCurrentHp(pet, persistentMaxHp);
  const hasEnoughEnergy = pet.energy >= BATTLE_ENERGY_COST;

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
    const syncVoicePref = () => setBattleVoiceEnabled(isBattleVoiceCriesEnabled());
    window.addEventListener(BATTLE_VOICE_CRIES_CHANGED_EVENT, syncVoicePref);
    return () => {
      window.removeEventListener(BATTLE_VOICE_CRIES_CHANGED_EVENT, syncVoicePref);
      clearPendingCriticalCry();
      digimonVoice.stopSpeaking();
    };
  }, []);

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

  const clearOnlineTimers = () => {
    onlineRoomTimersRef.current.forEach((id) => window.clearTimeout(id));
    onlineRoomTimersRef.current = [];
  };

  const clearKoTimers = () => {
    koTimersRef.current.forEach((id) => window.clearTimeout(id));
    koTimersRef.current = [];
  };

  const triggerBattleKoSequence = (won: boolean, startDelayMs = 420) => {
    const outcome: 'victory' | 'defeat' = won ? 'victory' : 'defeat';
    if (koPhaseRef.current === outcome) return;
    clearKoTimers();
    koPhaseRef.current = outcome;
    setKoPhase(outcome);
    setIsPlayerTurn(false);
    setActiveTimingEvent(null);
    clearPendingCriticalCry();
    digimonVoice.stopSpeaking();

    if (won) {
      setPhotoFinishFlash(true);
      const tFlash = window.setTimeout(() => setPhotoFinishFlash(false), 700);
      koTimersRef.current.push(tFlash);
      const nextStreak = recordBattleOutcome(true, isRivalDuelBattleRef.current);
      setBattleStreak(nextStreak);
      onBattleStreakUpdated?.(nextStreak);
      const quip = getVictoryQuip(nextStreak.currentStreak, warpedThisBattle);
      setBattleLogs((logs) => [
        {
          id: `quip-${Date.now()}`,
          text: `${quip} [${getWinStreakTitle(nextStreak.currentStreak)} • Streak ${nextStreak.currentStreak}]`,
          type: 'special',
        },
        ...logs,
      ]);
    } else {
      const nextStreak = recordBattleOutcome(false, false);
      setBattleStreak(nextStreak);
      onBattleStreakUpdated?.(nextStreak);
    }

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
    }, startDelayMs + (won ? 240 : 0));

    const t2 = window.setTimeout(() => {
      if (won) {
        setPlayerActionAnim('happy');
      } else {
        setOpponentActionAnim('happy');
      }
    }, startDelayMs + 720 + (won ? 240 : 0));

    const t3 = window.setTimeout(() => {
      if (won) sound.playVictory();
      koPhaseRef.current = null;
      setKoPhase(null);
      setMatchState(outcome);
    }, startDelayMs + 1480 + (won ? 260 : 0));

    koTimersRef.current.push(t1, t2, t3);
  };

  useEffect(() => {
    if (isOpen) {
      clearPendingCriticalCry();
      clearOnlineTimers();
      clearKoTimers();
      koPhaseRef.current = null;
      setKoPhase(null);
      digimonVoice.stopSpeaking();
      opponentTurnLockRef.current = false;
      playerActionReadyAtRef.current = 0;
      lastProcessedOnlineSeqRef.current = 0;
      setMatchState('lobby');
      setBattleMode('offline_cpu');
      setOnlineRoomId(null);
      setOnlineRole(null);
      setOnlineRoom(null);
      setRoomCode('');
      setOnlineError(null);
      setIsBusyAction(false);
      setIsSubmittingOnlineMove(false);
      setCopiedPin(false);
      setTurnIdleSec(0);
      setPlayerFighter(null);
      setOpponentFighter(null);
      setBattleLogs([]);
      setIsPlayerTurn(true);
      setTurnTick(0);
      setPlayerStatus(createInitialCombatStatus());
      setOpponentStatus(createInitialCombatStatus());
      setPlayerActionAnim('idle');
      setOpponentActionAnim('idle');
      setPlayerEffect('none');
      setOpponentEffect('none');
      setActiveVfx(null);
      setArenaShake(false);
      setDamagePopups([]);
      setActiveTimingEvent(null);
      strikeTimingRef.current = 'none';
      guardTimingRef.current = 'none';
      timingComboRef.current = 0;
      setTimingComboStreak(0);
      setAssistUsedThisBattle(false);
      setActiveAssistFlash(null);
      setCrestResonance(0);
      setIsOutbreakBattle(false);
      setWarpedThisBattle(false);
      setWarpCutscene(null);
      raidDamageRef.current = 0;
      setRaidDamageDealt(0);
      raidTurnsRef.current = 0;
      setRaidPlayerTurnsUsed(0);
      setRaidSummary(null);
      raidReportedRef.current = false;
      playerCriticalSpokenRef.current = false;
      opponentCriticalSpokenRef.current = false;
      if (authUser?.emailVerified) {
        setLoadingRaidBoard(true);
        void fetchWeeklyRaidLeaderboard(raidProgress.weekKey)
          .then((rows) => setRaidLeaderboard(rows))
          .catch(() => {})
          .finally(() => setLoadingRaidBoard(false));
      } else {
        setRaidLeaderboard([]);
      }
      if (species?.id) {
        preloadBattleVfxSheets([species.id]);
        const equippedMoves = getEquippedBattleMoves(pet, species);
        prewarmDigimonBattleCries({
          speciesId: species.id,
          stage: pet.stage,
          species,
          moveName: species.signatureMove.name,
          equippedMoveNames: equippedMoves.map((m) => m.name),
          basicAttackName: 'Strike',
        });
      }
    } else {
      clearPendingCriticalCry();
      clearOnlineTimers();
      clearKoTimers();
      koPhaseRef.current = null;
      setKoPhase(null);
      opponentTurnLockRef.current = false;
      digimonVoice.stopSpeaking();
      if (
        activeWaitingRef.current.roomId &&
        activeWaitingRef.current.role === 'host' &&
        activeWaitingRef.current.status === 'waiting'
      ) {
        void cancelWaitingBattleRoom(
          activeWaitingRef.current.roomId,
          activeWaitingRef.current.pin
        );
      }
    }
  }, [isOpen]);

  // Live subscription to Globally Shared Weekly Raid Boss HP
  useEffect(() => {
    if (!isOpen || !authUser?.emailVerified) {
      setGlobalRaidBoss(null);
      return;
    }
    const unsubscribe = subscribeGlobalWeeklyRaidBoss(
      raidProgress.weekKey,
      (state) => {
        setGlobalRaidBoss(state);
      },
      () => {
        // Silently degrade to local raid HP if live listener encounters permission/network errors
      }
    );
    return unsubscribe;
  }, [isOpen, authUser?.uid, authUser?.emailVerified, raidProgress.weekKey]);

  const setupFighters = (oppSpeciesId?: string) => {
    if (!species) return;

    const stats = getEffectiveBattleStats(pet, species);
    const chipMaxHp = Math.max(40, Math.round(stats.maxHp * chipBonuses.hpMult * quirkBonuses.hpMult));
    const chipMaxMp = Math.max(
      30,
      Math.round(stats.maxMp * chipBonuses.mpMult) + chipBonuses.startMpBonus + quirkBonuses.startMpBonus
    );
    const startingHp = Math.min(chipMaxHp, Math.max(1, getEffectivePetCurrentHp(pet, stats.maxHp)));
    const equippedMoves = getEquippedBattleMoves(pet, species);
    const playerEl = getSpeciesElementType(species);
    hopeSecondWindUsedRef.current = false;
    resetHighlightRefs(startingHp, chipMaxHp);

    const rawPlayer: BattleFighter = {
      id: 'player-fighter',
      name: pet.nickname || species.name,
      speciesId: species.id,
      stage: pet.stage,
      crest: species.crest || 'courage',
      element: playerEl,
      currentHp: startingHp,
      maxHp: chipMaxHp,
      mp: chipMaxMp,
      maxMp: chipMaxMp,
      sp: Math.min(100, quirkBonuses.startSpBonus + relicBonuses.startSpBonus),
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
    const { fighter: player, log: pendulumStartLog } = applyPendulumBonusIfCharged(rawPlayer);

    // Match against stage rival (with rare cross-stage challengers up to Mega!)
    let oppSpecies: DigimonSpecies;
    if (oppSpeciesId && DIGIMON_DATABASE[oppSpeciesId]) {
      oppSpecies = DIGIMON_DATABASE[oppSpeciesId];
      const gap = getStageOrderIndex(oppSpecies.stage) - getStageOrderIndex(pet.stage);
      setCpuMatchMeta({
        stageGap: gap,
        isCrossStage: gap !== 0,
        tierLabel:
          gap >= 3
            ? `SUPER RARE UPSET (+${gap})`
            : gap >= 1
            ? `HIGHER STAGE CHALLENGER (+${gap})`
            : gap < 0
            ? `LOWER STAGE BOUT (${gap})`
            : 'STAGE MATCH',
      });
    } else {
      const pick = pickColosseumCpuOpponent(pet.stage, species.id, DIGIMON_DATABASE);
      oppSpecies = pick.species;
      setCpuMatchMeta({
        stageGap: pick.stageGap,
        isCrossStage: pick.isCrossStage,
        tierLabel: pick.tierLabel,
      });
    }
    const oppEl = getSpeciesElementType(oppSpecies);
    const oppStats = computeColosseumOpponentStats({
      oppSpecies,
      playerEffective: stats,
      playerSpecies: species,
    });

    const opponent: BattleFighter = {
      id: 'opponent-fighter',
      name: oppSpecies.name,
      speciesId: oppSpecies.id,
      stage: oppSpecies.stage,
      crest: oppSpecies.crest,
      element: oppEl,
      currentHp: oppStats.maxHp,
      maxHp: oppStats.maxHp,
      mp: oppStats.maxMp,
      maxMp: oppStats.maxMp,
      sp: 15,
      atk: Math.round(oppStats.offense * directiveMods.enemyAtkMult),
      def: oppStats.defense,
      spd: Math.round(oppStats.speed * directiveMods.enemySpdMult),
      brains: oppStats.brains,
      signatureMove: {
        ...oppSpecies.signatureMove,
        power: oppStats.sigPower,
      },
      equippedMoves: oppStats.equippedMoves,
      isPlayer: false,
    };

    const chosenArena = resolveChosenArena();
    setArenaTheme(chosenArena);

    prevPlayerHpRef.current = player.currentHp;
    prevOpponentHpRef.current = opponent.currentHp;
    playerCriticalSpokenRef.current = false;
    opponentCriticalSpokenRef.current = false;

    const freshPlayerStatus = createInitialCombatStatus();
    const freshOppStatus = createInitialCombatStatus();
    setPlayerStatus(freshPlayerStatus);
    setOpponentStatus(freshOppStatus);
    setTurnTick(0);

    const opening = determineOpeningTurn(player.name, player.spd, opponent.name, opponent.spd);
    openingFirstTurnRef.current = opening.playerFirst;

    setPlayerFighter(player);
    setOpponentFighter(opponent);
    prewarmDigimonBattleCries({
      speciesId: player.speciesId,
      stage: player.stage,
      species,
      moveName: player.signatureMove.name,
      equippedMoveNames: (player.equippedMoves || []).map((m) => m.name),
      basicAttackName: 'Strike',
      opponent: {
        speciesId: opponent.speciesId,
        stage: opponent.stage,
        species: oppSpecies,
        moveName: opponent.signatureMove.name,
      },
    });
    preloadBattleVfxSheets([player.speciesId, opponent.speciesId]);
    setBattleLogs([
      {
        id: 'start-spd',
        text: opening.logText,
        type: 'special',
      },
      ...(pendulumStartLog
        ? [{ id: 'start-pend', text: pendulumStartLog, type: 'special' as const }]
        : []),
      {
        id: 'start-1',
        text: `Colosseum Match [${chosenArena.name}]: ${player.name} (${ATTACK_ELEMENT_META[playerEl].label} · ${player.spd} SPD) vs ${opponent.name} (${ATTACK_ELEMENT_META[oppEl].label} · ${opponent.spd} SPD)`,
        type: 'action',
      },
    ]);
  };

  const buildLocalBattleFighter = (): BattleFighter | null => {
    if (!species) return null;
    const stats = getEffectiveBattleStats(pet, species);
    const chipMaxHp = Math.max(40, Math.round(stats.maxHp * chipBonuses.hpMult * quirkBonuses.hpMult));
    const chipMaxMp = Math.max(
      30,
      Math.round(stats.maxMp * chipBonuses.mpMult) + chipBonuses.startMpBonus + quirkBonuses.startMpBonus
    );
    const startingHp = Math.min(chipMaxHp, Math.max(1, getEffectivePetCurrentHp(pet, stats.maxHp)));
    const equippedMoves = getEquippedBattleMoves(pet, species);
    const playerEl = getSpeciesElementType(species);
    return {
      id: 'player-fighter',
      name: pet.nickname?.trim() || species.name,
      speciesId: species.id,
      stage: pet.stage,
      crest: species.crest || 'courage',
      element: playerEl,
      currentHp: startingHp,
      maxHp: chipMaxHp,
      mp: chipMaxMp,
      maxMp: chipMaxMp,
      sp: Math.min(100, quirkBonuses.startSpBonus + relicBonuses.startSpBonus),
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
  };

  const applyPendulumBonusIfCharged = (fighter: BattleFighter): { fighter: BattleFighter; log?: string } => {
    const res = consumePendulumCharge();
    if (res.consumedHits <= 0) return { fighter };
    onPendulumConsumed?.(res.consumedHits, res.bonusPct);
    const mult = 1 + res.bonusPct / 100;
    return {
      fighter: {
        ...fighter,
        atk: Math.round(fighter.atk * mult),
      },
      log: `Pendulum Hit ×${res.consumedHits}! Opening surge boosted ATK by +${res.bonusPct}%!`,
    };
  };

  const buildActiveLcdArenaTheme = (): ColosseumArenaTheme => {
    const activeLcd = getActiveLcdThemeSpec(pet);
    return {
      id: 'active-lcd',
      name: `${activeLcd.name} (LCD)`,
      imagePath: activeLcd.bgImage || '/assets/backgrounds/arena/cyber-dome.webp',
      skyGradient: activeLcd.dayBgClass || 'from-slate-900 via-slate-950 to-black',
      borderClass: 'border-cyan-400/55',
      accentLineColor: activeLcd.previewHex || 'rgba(56, 189, 248, 0.35)',
    };
  };

  const resolveChosenArena = (): ColosseumArenaTheme => {
    if (selectedArenaChoice === 'active-lcd') {
      return buildActiveLcdArenaTheme();
    }
    if (selectedArenaChoice === 'random') {
      const otherArenas = COLOSSEUM_ARENAS.filter((a) => a.id !== arenaTheme.id);
      return (
        otherArenas[Math.floor(Math.random() * otherArenas.length)] ||
        COLOSSEUM_ARENAS[Math.floor(Math.random() * COLOSSEUM_ARENAS.length)]
      );
    }
    return COLOSSEUM_ARENAS.find((a) => a.id === selectedArenaChoice) || COLOSSEUM_ARENAS[0];
  };

  const isCpuMutatorActive = battleMode === 'offline_cpu' && mutatorEnabled;
  const sigSpCost = isCpuMutatorActive && activeMutator.id === 'soul_resonance' ? 35 : 50;
  const getEffectiveMoveMpCost = (move: BattleMove): number => {
    const mutCost =
      isCpuMutatorActive && activeMutator.id === 'overclock_surge'
        ? Math.max(1, Math.round(move.mpCost * 0.7))
        : move.mpCost;
    return getDiscountedMpCost(mutCost, crestTreeBonuses.mpCostMult);
  };

  const getMutatorCombatMods = (moveEl: BattleMove['element']) => {
    if (!isCpuMutatorActive) {
      return {
        damageScaleMult: 1.0,
        bonusCritChance: 0,
        extraSpOnAttack: 0,
        extraMpOnStrike: 0,
      };
    }
    let damageScaleMult = 1.0;
    if (activeMutator.id === 'blaze_protocol' && (moveEl === 'fire' || moveEl === 'hand')) {
      damageScaleMult *= 1.3;
    } else if (activeMutator.id === 'eclipse_duel' && (moveEl === 'holy' || moveEl === 'dark')) {
      damageScaleMult *= 1.35;
    }
    return {
      damageScaleMult,
      bonusCritChance: activeMutator.id === 'hyper_velocity' ? 0.15 : 0,
      extraSpOnAttack: activeMutator.id === 'hyper_velocity' ? 10 : 0,
      extraMpOnStrike: activeMutator.id === 'overclock_surge' ? 12 : 0,
    };
  };

  const addRaidDamage = (amount: number) => {
    if (battleMode !== 'weekly_raid' || amount <= 0) return;
    raidDamageRef.current += Math.round(amount);
    setRaidDamageDealt(raidDamageRef.current);
  };

  const recordRaidPlayerTurn = () => {
    if (battleMode !== 'weekly_raid') return;
    raidTurnsRef.current += 1;
    setRaidPlayerTurnsUsed(raidTurnsRef.current);
  };

  const handleTimingResult = (mode: BattleTimingMode, quality: 'perfect' | 'good' | 'miss') => {
    if (mode === 'strike') {
      strikeTimingRef.current = quality === 'miss' ? 'none' : quality;
    } else {
      guardTimingRef.current = quality === 'miss' ? 'none' : quality;
    }
    if (quality === 'perfect') {
      perfectHitsRef.current += 1;
      setCrestResonance((r) => Math.min(100, r + 12));
      const next = Math.min(6, timingComboRef.current + 1);
      timingComboRef.current = next;
      setTimingComboStreak(next);
    } else if (quality === 'miss') {
      timingComboRef.current = 0;
      setTimingComboStreak(0);
    }
  };

  const handleStartQuickMatch = (rivalSpeciesId?: string) => {
    if (persistentCurrentHp <= 0 || !hasEnoughEnergy) {
      sound.playAlert();
      return;
    }
    unlockVoiceAudio();
    sound.playButton();
    clearKoTimers();
    koPhaseRef.current = null;
    setKoPhase(null);
    isRivalDuelBattleRef.current = false;
    setPlayerActionAnim('idle');
    setOpponentActionAnim('idle');
    setBattleMode('offline_cpu');
    setIsOutbreakBattle(false);
    setCrestResonance(0);
    setOnlineRoomId(null);
    setOnlineRole(null);
    setOnlineRoom(null);
    setRoomCode('');
    setOnlineError(null);
    setActiveTimingEvent(null);
    timingComboRef.current = 0;
    perfectHitsRef.current = 0;
    recoveryUsedCountRef.current = 0;
    setTimingComboStreak(0);
    setAssistUsedThisBattle(false);
    setActiveAssistFlash(null);
    setupFighters(rivalSpeciesId);
    setMatchState('matching');
    setTimeout(() => {
      setMatchState('battling');
      if (!openingFirstTurnRef.current) {
        playerActionReadyAtRef.current = Date.now() + 250;
      }
      setIsPlayerTurn(openingFirstTurnRef.current);
    }, 1100);
  };

  const handleStartLegendSpar = (legend: HallOfFameEntry) => {
    if (!species || persistentCurrentHp <= 0 || !hasEnoughEnergy) {
      sound.playAlert();
      return;
    }
    const oppSpecies = DIGIMON_DATABASE[legend.speciesId];
    if (!oppSpecies) return;

    unlockVoiceAudio();
    sound.playButton();
    clearKoTimers();
    koPhaseRef.current = null;
    setKoPhase(null);
    setPlayerActionAnim('idle');
    setOpponentActionAnim('idle');
    setBattleMode('offline_cpu');
    setIsOutbreakBattle(false);
    setCrestResonance(0);
    setOnlineRoomId(null);
    setOnlineRole(null);
    setOnlineRoom(null);
    setRoomCode('');
    setOnlineError(null);
    setActiveTimingEvent(null);
    timingComboRef.current = 0;
    perfectHitsRef.current = 0;
    recoveryUsedCountRef.current = 0;
    setTimingComboStreak(0);
    setAssistUsedThisBattle(false);
    setActiveAssistFlash(null);

    const stats = getEffectiveBattleStats(pet, species);
    const chipMaxHp = Math.max(40, Math.round(stats.maxHp * chipBonuses.hpMult * quirkBonuses.hpMult));
    const chipMaxMp = Math.max(
      30,
      Math.round(stats.maxMp * chipBonuses.mpMult) + chipBonuses.startMpBonus + quirkBonuses.startMpBonus
    );
    const startingHp = Math.min(chipMaxHp, Math.max(1, getEffectivePetCurrentHp(pet, stats.maxHp)));
    const equippedMoves = getEquippedBattleMoves(pet, species);
    const playerEl = getSpeciesElementType(species);

    const player: BattleFighter = {
      id: 'player-fighter',
      name: pet.nickname || species.name,
      speciesId: species.id,
      stage: pet.stage,
      crest: species.crest || 'courage',
      element: playerEl,
      currentHp: startingHp,
      maxHp: chipMaxHp,
      mp: chipMaxMp,
      maxMp: chipMaxMp,
      sp: Math.min(100, quirkBonuses.startSpBonus + relicBonuses.startSpBonus),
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

    const recordedMoves = (legend.equippedAttackIds || [])
      .map((id) => BATTLE_TECHNIQUE_CATALOG.find((m) => m.id === id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
    const oppMoves =
      recordedMoves.length > 0 ? recordedMoves : getOpponentTechniquesForSpecies(oppSpecies);
    const oppEl = getSpeciesElementType(oppSpecies);
    const opponent: BattleFighter = {
      id: 'hall-of-fame-spar',
      name: `${legend.digimonName} [G${legend.generation}]`,
      speciesId: oppSpecies.id,
      stage: oppSpecies.stage,
      crest: oppSpecies.crest,
      element: oppEl,
      currentHp: Math.max(40, Math.round(legend.stats.maxHp)),
      maxHp: Math.max(40, Math.round(legend.stats.maxHp)),
      mp: Math.max(30, Math.round(legend.stats.maxMp)),
      maxMp: Math.max(30, Math.round(legend.stats.maxMp)),
      sp: 20,
      atk: Math.max(10, Math.round(legend.stats.offense)),
      def: Math.max(8, Math.round(legend.stats.defense)),
      spd: Math.max(8, Math.round(legend.stats.speed)),
      brains: Math.max(8, Math.round(legend.stats.brains)),
      signatureMove: oppSpecies.signatureMove,
      equippedMoves: oppMoves,
      isPlayer: false,
    };

    const gap = getStageOrderIndex(oppSpecies.stage) - getStageOrderIndex(pet.stage);
    setCpuMatchMeta({
      stageGap: gap,
      isCrossStage: gap !== 0,
      tierLabel: `HALL OF FAME SPAR · GEN ${legend.generation}`,
    });

    const chosenArena = resolveChosenArena();
    setArenaTheme(chosenArena);
    prevPlayerHpRef.current = player.currentHp;
    prevOpponentHpRef.current = opponent.currentHp;
    playerCriticalSpokenRef.current = false;
    opponentCriticalSpokenRef.current = false;
    hopeSecondWindUsedRef.current = false;
    resetHighlightRefs(player.currentHp, player.maxHp);
    setPlayerStatus(createInitialCombatStatus());
    setOpponentStatus(createInitialCombatStatus());
    setTurnTick(0);

    const opening = determineOpeningTurn(player.name, player.spd, opponent.name, opponent.spd);
    openingFirstTurnRef.current = opening.playerFirst;
    setPlayerFighter(player);
    setOpponentFighter(opponent);
    preloadBattleVfxSheets([player.speciesId, opponent.speciesId]);
    setBattleLogs([
      {
        id: 'hof-start-spd',
        text: opening.logText,
        type: 'special',
      },
      {
        id: 'hof-start-1',
        text: `Hall of Fame Spar [${chosenArena.name}]: ${player.name} vs retired Gen-${legend.generation} Legend ${legend.digimonName}!`,
        type: 'action',
      },
    ]);

    setMatchState('matching');
    setTimeout(() => {
      setMatchState('battling');
      if (!openingFirstTurnRef.current) {
        playerActionReadyAtRef.current = Date.now() + 250;
      }
      setIsPlayerTurn(openingFirstTurnRef.current);
    }, 1100);
  };

  useEffect(() => {
    if (!isOpen || !initialSparLegendId) return;
    const legend = (pet.companionSystems?.hallOfFame || []).find(
      (entry) => entry.id === initialSparLegendId
    );
    onConsumeInitialSparLegend?.();
    if (legend && persistentCurrentHp > 0 && hasEnoughEnergy) {
      handleStartLegendSpar(legend);
    }
  }, [isOpen, initialSparLegendId]);

  const handleStartOutbreakBoss = () => {
    if (!species || persistentCurrentHp <= 0 || !hasEnoughEnergy) {
      sound.playAlert();
      return;
    }
    const outbreak = ensureVirusOutbreak(pet);
    const safeOutbreakBossId = resolveSpeciesIdForSpriteMode(
      outbreak.bossSpeciesId,
      DIGIMON_DATABASE,
      spriteArtMode
    );
    const oppSpecies = DIGIMON_DATABASE[safeOutbreakBossId];
    if (!oppSpecies) return;

    unlockVoiceAudio();
    sound.playAlert();
    clearKoTimers();
    koPhaseRef.current = null;
    setKoPhase(null);
    isRivalDuelBattleRef.current = false;
    setPlayerActionAnim('idle');
    setOpponentActionAnim('idle');
    setBattleMode('offline_cpu');
    setIsOutbreakBattle(true);
    hopeSecondWindUsedRef.current = false;
    setCrestResonance(0);
    setOnlineRoomId(null);
    setOnlineRole(null);
    setOnlineRoom(null);
    setRoomCode('');
    setOnlineError(null);
    setActiveTimingEvent(null);
    timingComboRef.current = 0;
    perfectHitsRef.current = 0;
    recoveryUsedCountRef.current = 0;
    setTimingComboStreak(0);
    setAssistUsedThisBattle(false);
    setActiveAssistFlash(null);
    expeditionTurnCountRef.current = 0;
    expeditionRallyIndexRef.current = 0;
    expeditionLastTurnTokenRef.current = '';

    const player = buildLocalBattleFighter();
    if (!player) return;
    resetHighlightRefs(player.currentHp, player.maxHp);

    const stats = getEffectiveBattleStats(pet, species);
    const oppEl = getSpeciesElementType(oppSpecies);
    const oppStats = computeColosseumOpponentStats({
      oppSpecies,
      playerEffective: stats,
      playerSpecies: species,
    });
    const isOmega = outbreak.tierLabel === 'OMEGA ALERT';
    const bossHp = Math.max(
      Math.round(oppStats.maxHp * (isOmega ? 3.2 : 2.6)),
      Math.round(player.maxHp * (isOmega ? 3.4 : 2.8))
    );
    const bossAtk = Math.max(
      Math.round(oppStats.offense * (isOmega ? 1.48 : 1.32)),
      Math.round(player.atk * (isOmega ? 1.08 : 0.96))
    );
    const bossDef = Math.max(
      Math.round(oppStats.defense * (isOmega ? 1.55 : 1.38)),
      Math.round(player.def * (isOmega ? 1.15 : 1.02))
    );
    const bossSpd = Math.max(
      Math.round(oppStats.speed * (isOmega ? 1.18 : 1.1)),
      Math.round(player.spd * (isOmega ? 1.0 : 0.9))
    );
    const bossBrains = Math.max(oppStats.brains, Math.round(player.brains * 1.1));
    const opponent: BattleFighter = {
      id: 'virus-outbreak-boss',
      name: `${oppSpecies.name} [${outbreak.tierLabel}]`,
      speciesId: oppSpecies.id,
      stage: oppSpecies.stage,
      crest: oppSpecies.crest,
      element: oppEl,
      currentHp: bossHp,
      maxHp: bossHp,
      mp: oppStats.maxMp,
      maxMp: oppStats.maxMp,
      sp: 35,
      atk: Math.round(bossAtk * directiveMods.enemyAtkMult),
      def: bossDef,
      spd: Math.round(bossSpd * directiveMods.enemySpdMult),
      brains: bossBrains,
      signatureMove: {
        ...oppSpecies.signatureMove,
        power: Math.round(oppStats.sigPower * (isOmega ? 1.2 : 1.12)),
      },
      equippedMoves: oppStats.equippedMoves,
      isPlayer: false,
    };

    const gap = getStageOrderIndex(oppSpecies.stage) - getStageOrderIndex(pet.stage);
    setCpuMatchMeta({
      stageGap: gap,
      isCrossStage: true,
      tierLabel: `${outbreak.tierLabel} · OUTBREAK BOSS`,
    });

    const chosenArena = resolveChosenArena();
    setArenaTheme(chosenArena);
    prevPlayerHpRef.current = player.currentHp;
    prevOpponentHpRef.current = opponent.currentHp;
    playerCriticalSpokenRef.current = false;
    opponentCriticalSpokenRef.current = false;
    setPlayerStatus(createInitialCombatStatus());
    setOpponentStatus(createInitialCombatStatus());
    setTurnTick(0);

    const opening = determineOpeningTurn(player.name, player.spd, opponent.name, opponent.spd);
    openingFirstTurnRef.current = opening.playerFirst;
    setPlayerFighter(player);
    setOpponentFighter(opponent);
    preloadBattleVfxSheets([player.speciesId, opponent.speciesId]);
    const backupNames = expeditionBackupSpecies.map((s) => s.name);
    setBattleLogs([
      ...(backupNames.length > 0
        ? [
            {
              id: 'outbreak-backup',
              text: `🧭 Expedition Backup! ${backupNames.join(' & ')} ${backupNames.length === 1 ? 'is' : 'are'} rushing in from the Digi-Farm to help fight the boss!`,
              type: 'special' as const,
            },
          ]
        : []),
      {
        id: 'outbreak-spd',
        text: opening.logText,
        type: 'special',
      },
      {
        id: 'outbreak-1',
        text: `🚨 ${outbreak.tierLabel}: ${player.name} intercepted ${outbreak.title}! Win for +${outbreak.rewardCores} Boss Core, +${outbreak.rewardShards} Shards & +${outbreak.rewardBits} Bits!`,
        type: 'special',
      },
    ]);

    setMatchState('matching');
    setTimeout(() => {
      setMatchState('battling');
      if (!openingFirstTurnRef.current) {
        playerActionReadyAtRef.current = Date.now() + 250;
      }
      setIsPlayerTurn(openingFirstTurnRef.current);
    }, 1100);
  };

  useEffect(() => {
    if (!isOpen || !initialOutbreakMode) return;
    onConsumeInitialOutbreak?.();
    if (persistentCurrentHp > 0 && hasEnoughEnergy) {
      handleStartOutbreakBoss();
    }
  }, [isOpen, initialOutbreakMode]);

  // Automatic Expedition Backup Rally during random Boss Invasion fights
  useEffect(() => {
    if (
      !isOpen ||
      !isOutbreakBattle ||
      matchState !== 'battling' ||
      !isPlayerTurn ||
      koPhase ||
      expeditionBackupSpecies.length === 0 ||
      !playerFighter ||
      !opponentFighter ||
      playerFighter.currentHp <= 0 ||
      opponentFighter.currentHp <= 0
    ) {
      return;
    }

    const token = `${opponentFighter.id}-${turnTick}-${expeditionTurnCountRef.current}`;
    if (expeditionLastTurnTokenRef.current === token) return;
    expeditionLastTurnTokenRef.current = token;

    const currentTurnNum = expeditionTurnCountRef.current;
    expeditionTurnCountRef.current += 1;

    // Rush in on the opening turn and every 2nd player turn thereafter
    if (currentTurnNum % 2 !== 0) return;

    const helperSp =
      expeditionBackupSpecies[expeditionRallyIndexRef.current % expeditionBackupSpecies.length];
    expeditionRallyIndexRef.current += 1;

    const stageBonus = Math.min(4, Math.max(0, getStageOrderIndex(helperSp.stage) - 1));
    const rallyDmg = Math.max(
      18,
      Math.min(
        Math.max(24, Math.round(opponentFighter.currentHp * 0.45)),
        Math.round(opponentFighter.maxHp * (0.065 + stageBonus * 0.015))
      )
    );
    const rallyHeal = Math.max(6, Math.round(playerFighter.maxHp * 0.05));

    const timer = window.setTimeout(() => {
      const latest = latestBattleRef.current;
      if (!latest.opponentFighter || !latest.playerFighter || latest.opponentFighter.currentHp <= 0) {
        return;
      }
      setActiveAssistFlash({
        species: helperSp,
        moveName: `EXPEDITION · ${helperSp.signatureMove.name}`,
        bonusLabel: `+${rallyHeal} HP`,
      });
      setOpponentEffect('hit');
      triggerArenaShake();
      const helperSpec = classifyAttackVisual(helperSp.signatureMove, helperSp);
      battleSoundLibrary.playAttackSound({
        spec: helperSpec,
        isCrit: true,
        isSuperEffective: true,
        isResisted: false,
      });
      showDamagePopup('opponent', `FARM BACKUP! -${rallyDmg}`, 'text-emerald-300 font-black');
      showDamagePopup('player', `RALLY +${rallyHeal} HP`, 'text-amber-300 font-bold');

      setOpponentFighter((prev) =>
        prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - rallyDmg) } : null
      );
      setPlayerFighter((prev) =>
        prev ? { ...prev, currentHp: Math.min(prev.maxHp, prev.currentHp + rallyHeal) } : null
      );
      setBattleLogs((logs) => [
        {
          id: `exp-rally-${Date.now()}`,
          text: `🧭 ${helperSp.name} rushed in from its Digi-Farm expedition with ${helperSp.signatureMove.name} for ${rallyDmg} dmg! (+${rallyHeal} HP rally)`,
          type: 'special',
        },
        ...logs,
      ]);

      window.setTimeout(() => {
        setActiveAssistFlash((cur) => (cur?.species.id === helperSp.id ? null : cur));
      }, 1500);
    }, 320);

    return () => window.clearTimeout(timer);
  }, [isOpen, isOutbreakBattle, matchState, isPlayerTurn, koPhase, turnTick, expeditionBackupSpecies]);

  const handleStartRivalDuel = (rivalSpeciesId: string) => {
    if (!species || persistentCurrentHp <= 0 || !hasEnoughEnergy) {
      sound.playAlert();
      return;
    }
    const oppSpecies = DIGIMON_DATABASE[rivalSpeciesId];
    if (!oppSpecies) return;

    unlockVoiceAudio();
    sound.playAlert();
    clearKoTimers();
    koPhaseRef.current = null;
    setKoPhase(null);
    isRivalDuelBattleRef.current = true;
    setPlayerActionAnim('idle');
    setOpponentActionAnim('idle');
    setBattleMode('offline_cpu');
    setIsOutbreakBattle(false);
    hopeSecondWindUsedRef.current = false;
    setCrestResonance(25);
    setOnlineRoomId(null);
    setOnlineRole(null);
    setOnlineRoom(null);
    setRoomCode('');
    setOnlineError(null);
    setActiveTimingEvent(null);
    timingComboRef.current = 0;
    perfectHitsRef.current = 0;
    recoveryUsedCountRef.current = 0;
    setTimingComboStreak(0);
    setAssistUsedThisBattle(false);
    setActiveAssistFlash(null);

    const rawPlayer = buildLocalBattleFighter();
    if (!rawPlayer) return;
    const { fighter: player, log: pendLog } = applyPendulumBonusIfCharged(rawPlayer);
    resetHighlightRefs(player.currentHp, player.maxHp);

    const stats = getEffectiveBattleStats(pet, species);
    const oppEl = getSpeciesElementType(oppSpecies);
    const oppStats = computeColosseumOpponentStats({
      oppSpecies,
      playerEffective: stats,
      playerSpecies: species,
    });
    const opponent: BattleFighter = {
      id: `rival-ambush-${oppSpecies.id}`,
      name: `${oppSpecies.name} [RIVAL]`,
      speciesId: oppSpecies.id,
      stage: oppSpecies.stage,
      crest: oppSpecies.crest,
      element: oppEl,
      currentHp: oppStats.maxHp,
      maxHp: oppStats.maxHp,
      mp: oppStats.maxMp,
      maxMp: oppStats.maxMp,
      sp: 15,
      atk: Math.round(oppStats.offense * directiveMods.enemyAtkMult),
      def: oppStats.defense,
      spd: Math.round(oppStats.speed * directiveMods.enemySpdMult),
      brains: oppStats.brains,
      signatureMove: {
        ...oppSpecies.signatureMove,
        power: oppStats.sigPower,
      },
      equippedMoves: oppStats.equippedMoves,
      isPlayer: false,
    };

    const chosenArena = buildActiveLcdArenaTheme();
    setArenaTheme(chosenArena);
    prevPlayerHpRef.current = player.currentHp;
    prevOpponentHpRef.current = opponent.currentHp;
    playerCriticalSpokenRef.current = false;
    opponentCriticalSpokenRef.current = false;
    setPlayerStatus(createInitialCombatStatus());
    setOpponentStatus(createInitialCombatStatus());
    setTurnTick(0);
    const gap = getStageOrderIndex(oppSpecies.stage) - getStageOrderIndex(pet.stage);
    setCpuMatchMeta({
      stageGap: gap,
      isCrossStage: gap !== 0,
      tierLabel: 'TRAIL RIVAL DUEL',
    });

    const opening = determineOpeningTurn(player.name, player.spd, opponent.name, opponent.spd);
    openingFirstTurnRef.current = opening.playerFirst;
    setPlayerFighter(player);
    setOpponentFighter(opponent);
    preloadBattleVfxSheets([player.speciesId, opponent.speciesId]);
    setBattleLogs([
      { id: 'rival-spd', text: opening.logText, type: 'special' },
      ...(pendLog ? [{ id: 'rival-pend', text: pendLog, type: 'special' as const }] : []),
      {
        id: 'rival-start',
        text: `Walk-in Rival ${oppSpecies.name} challenged ${player.name} in ${chosenArena.name}! Win for bonus Bits & Bond!`,
        type: 'special',
      },
    ]);
    setMatchState('matching');
    setTimeout(() => {
      setMatchState('battling');
      if (!openingFirstTurnRef.current) {
        playerActionReadyAtRef.current = Date.now() + 250;
      }
      setIsPlayerTurn(openingFirstTurnRef.current);
    }, 900);
  };

  useEffect(() => {
    if (!isOpen || !initialRivalSpeciesId) return;
    onConsumeInitialRivalSpecies?.();
    if (persistentCurrentHp > 0 && hasEnoughEnergy) {
      handleStartRivalDuel(initialRivalSpeciesId);
    }
  }, [isOpen, initialRivalSpeciesId]);

  const handleStartWeeklyRaid = () => {
    if (!species || persistentCurrentHp <= 0 || !hasEnoughEnergy) {
      sound.playAlert();
      return;
    }
    const rawBossId =
      DIGIMON_DATABASE[raidProgress.bossSpeciesId]
        ? raidProgress.bossSpeciesId
        : DIGIMON_DATABASE[raidTemplate.speciesId]
        ? raidTemplate.speciesId
        : 'diablomon';
    const safeRaidBossId = resolveSpeciesIdForSpriteMode(
      rawBossId,
      DIGIMON_DATABASE,
      spriteArtMode
    );
    const bossSpecies = DIGIMON_DATABASE[safeRaidBossId] || DIGIMON_DATABASE['diablomon'];
    if (!bossSpecies) return;

    unlockVoiceAudio();
    sound.playButton();
    clearKoTimers();
    koPhaseRef.current = null;
    setKoPhase(null);
    setPlayerActionAnim('idle');
    setOpponentActionAnim('idle');
    setBattleMode('weekly_raid');
    setIsOutbreakBattle(false);
    setCrestResonance(0);
    setOnlineRoomId(null);
    setOnlineRole(null);
    setOnlineRoom(null);
    setRoomCode('');
    setOnlineError(null);
    setActiveTimingEvent(null);
    timingComboRef.current = 0;
    setTimingComboStreak(0);
    setAssistUsedThisBattle(false);
    setActiveAssistFlash(null);
    raidDamageRef.current = 0;
    setRaidDamageDealt(0);
    raidTurnsRef.current = 0;
    setRaidPlayerTurnsUsed(0);
    setRaidSummary(null);
    raidReportedRef.current = false;

    perfectHitsRef.current = 0;
    recoveryUsedCountRef.current = 0;
    const stats = getEffectiveBattleStats(pet, species);
    const chipMaxHp = Math.max(40, Math.round(stats.maxHp * chipBonuses.hpMult * quirkBonuses.hpMult));
    const chipMaxMp = Math.max(
      30,
      Math.round(stats.maxMp * chipBonuses.mpMult) + chipBonuses.startMpBonus + quirkBonuses.startMpBonus
    );
    const startingHp = Math.min(chipMaxHp, Math.max(1, getEffectivePetCurrentHp(pet, stats.maxHp)));
    const equippedMoves = getEquippedBattleMoves(pet, species);
    const playerEl = getSpeciesElementType(species);

    const player: BattleFighter = {
      id: 'player-fighter',
      name: pet.nickname || species.name,
      speciesId: species.id,
      stage: pet.stage,
      crest: species.crest || 'courage',
      element: playerEl,
      currentHp: startingHp,
      maxHp: chipMaxHp,
      mp: chipMaxMp,
      maxMp: chipMaxMp,
      sp: Math.min(100, quirkBonuses.startSpBonus + relicBonuses.startSpBonus),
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

    const bossBase = getBaseBattleStatsForSpecies(bossSpecies);
    const tierOffset = Math.max(0, effectiveRaidTier - 1);
    const bossScale = raidTemplate.statScale + tierOffset * 0.16;
    const bossEl = getSpeciesElementType(bossSpecies);
    const bossFighter: BattleFighter = {
      id: 'weekly-raid-boss',
      name: `${bossSpecies.name} [RAID]`,
      speciesId: bossSpecies.id,
      stage: bossSpecies.stage,
      crest: bossSpecies.crest,
      element: bossEl,
      currentHp: Math.max(1, effectiveRaidHp),
      maxHp: effectiveRaidMaxHp,
      mp: Math.round(bossBase.maxMp * bossScale * 1.5),
      maxMp: Math.round(bossBase.maxMp * bossScale * 1.5),
      sp: 35,
      atk: Math.round(bossBase.offense * bossScale * 1.12),
      def: Math.round(bossBase.defense * bossScale * 1.08),
      spd: Math.round(bossBase.speed * (1.15 + tierOffset * 0.06)),
      brains: Math.round(bossBase.brains * bossScale),
      signatureMove: {
        ...bossSpecies.signatureMove,
        power: Math.round(bossSpecies.signatureMove.power * (1.35 + tierOffset * 0.08)),
      },
      equippedMoves: getOpponentTechniquesForSpecies(bossSpecies),
      isPlayer: false,
    };

    const chosenArena = COLOSSEUM_ARENAS.find((a) => a.id === 'crimson-arena') || COLOSSEUM_ARENAS[0];
    setArenaTheme(chosenArena);
    setCpuMatchMeta({
      stageGap: Math.max(1, getStageOrderIndex(bossSpecies.stage) - getStageOrderIndex(pet.stage)),
      isCrossStage: true,
      tierLabel: `${isGlobalRaidActive ? 'GLOBAL' : 'SOLO'} RAID · TIER ${effectiveRaidTier}`,
    });

    prevPlayerHpRef.current = player.currentHp;
    prevOpponentHpRef.current = bossFighter.currentHp;
    playerCriticalSpokenRef.current = false;
    opponentCriticalSpokenRef.current = false;
    hopeSecondWindUsedRef.current = false;
    resetHighlightRefs(player.currentHp, player.maxHp);
    setPlayerStatus(createInitialCombatStatus());
    setOpponentStatus(createInitialCombatStatus());
    setTurnTick(0);
    openingFirstTurnRef.current = true;

    setPlayerFighter(player);
    setOpponentFighter(bossFighter);
    prewarmDigimonBattleCries({
      speciesId: player.speciesId,
      stage: player.stage,
      species,
      moveName: player.signatureMove.name,
      equippedMoveNames: (player.equippedMoves || []).map((m) => m.name),
      basicAttackName: 'Strike',
      opponent: {
        speciesId: bossFighter.speciesId,
        stage: bossFighter.stage,
        species: bossSpecies,
        moveName: bossFighter.signatureMove.name,
      },
    });
    preloadBattleVfxSheets([player.speciesId, bossFighter.speciesId]);
    setBattleLogs([
      {
        id: 'raid-start-1',
        text: `WEEKLY RAID: ${raidTemplate.eventTitle} — Deal maximum damage in ${MAX_RAID_TURNS} turns!`,
        type: 'special',
      },
    ]);

    setMatchState('matching');
    setTimeout(() => {
      setMatchState('battling');
      setIsPlayerTurn(true);
    }, 1000);
  };

  const enterOnlineRoomState = (roomId: string, role: OnlineRole, pin: string, vis: OnlineRoomVisibility) => {
    clearOnlineTimers();
    lastProcessedOnlineSeqRef.current = 0;
    setBattleMode('online_pvp');
    setOnlineRoomId(roomId);
    setOnlineRole(role);
    setRoomCode(pin);
    setOnlineVisibility(vis);
    setOnlineError(null);
    setIsSubmittingOnlineMove(false);
    setTurnIdleSec(0);
    onlineTurnChangedAtRef.current = Date.now();
  };

  const handleHostOnlineRoom = async (visibility: OnlineRoomVisibility) => {
    if (!authUser) {
      setOnlineError('Please sign in with Google to host an online battle.');
      sound.playAlert();
      return;
    }
    if (persistentCurrentHp <= 0 || !hasEnoughEnergy) {
      sound.playAlert();
      return;
    }
    const localFighter = buildLocalBattleFighter();
    if (!localFighter) return;

    unlockVoiceAudio();
    sound.playButton();
    setIsBusyAction(true);
    setOnlineError(null);

    try {
      const chosenArena = resolveChosenArena();
      setArenaTheme(chosenArena);
      const tamerName = pet.playerName?.trim() || authUser.displayName?.trim() || 'Tamer';
      const serialized = serializeFighterForOnline(authUser.uid, tamerName, localFighter);

      const created = await createOnlineBattleRoom({
        user: authUser,
        fighter: serialized,
        visibility,
        arenaId: chosenArena.id,
      });

      setPlayerFighter(localFighter);
      setOpponentFighter(null);
      setPlayerStatus(createInitialCombatStatus());
      setOpponentStatus(createInitialCombatStatus());
      enterOnlineRoomState(created.roomId, 'host', created.pin, visibility);
      setMatchState('waiting_room');
    } catch (err) {
      console.warn('Host online room error:', err);
      setOnlineError(
        formatOnlineBattleError(
          err,
          'Unable to create online battle room. Check your connection and try again.'
        )
      );
      setMatchState('lobby');
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleSearchOnlineBattle = async () => {
    if (!authUser) {
      setOnlineError('Please sign in with Google to search for online battles.');
      sound.playAlert();
      return;
    }
    if (persistentCurrentHp <= 0 || !hasEnoughEnergy) {
      sound.playAlert();
      return;
    }
    const localFighter = buildLocalBattleFighter();
    if (!localFighter) return;

    unlockVoiceAudio();
    sound.playButton();
    setIsBusyAction(true);
    setOnlineError(null);
    setBattleMode('online_pvp');
    setRoomCode('');
    setMatchState('matching');

    try {
      const tamerName = pet.playerName?.trim() || authUser.displayName?.trim() || 'Tamer';
      const serialized = serializeFighterForOnline(authUser.uid, tamerName, localFighter);

      const startedAt = Date.now();
      let result = await findAndJoinPublicBattle({ user: authUser, fighter: serialized });
      if (!result.found) {
        // Brief second sweep so simultaneous searchers don't miss a newly created lobby
        await new Promise((r) => window.setTimeout(r, 950));
        result = await findAndJoinPublicBattle({ user: authUser, fighter: serialized });
      }
      const elapsed = Date.now() - startedAt;
      if (!result.found && elapsed < 1100) {
        await new Promise((r) => window.setTimeout(r, 1100 - elapsed));
      }

      if (!result.found) {
        setMatchState('no_battles');
        return;
      }

      enterOnlineRoomState(result.room.roomId, 'guest', result.room.pin, result.room.visibility);
      setOnlineRoom(result.room);
    } catch (err) {
      console.warn('Search online battle error:', err);
      setOnlineError(
        formatOnlineBattleError(err, 'Unable to search online battles right now.')
      );
      setMatchState('lobby');
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleJoinByPin = async () => {
    if (!authUser) {
      setOnlineError('Please sign in with Google to join a PIN battle.');
      sound.playAlert();
      return;
    }
    if (persistentCurrentHp <= 0 || !hasEnoughEnergy) {
      sound.playAlert();
      return;
    }
    const cleanPin = pinInput.replace(/\D/g, '').slice(0, 4);
    if (cleanPin.length !== 4) {
      setOnlineError('Enter a 4-digit room PIN.');
      sound.playAlert();
      return;
    }
    const localFighter = buildLocalBattleFighter();
    if (!localFighter) return;

    unlockVoiceAudio();
    sound.playButton();
    setIsBusyAction(true);
    setOnlineError(null);

    try {
      const tamerName = pet.playerName?.trim() || authUser.displayName?.trim() || 'Tamer';
      const serialized = serializeFighterForOnline(authUser.uid, tamerName, localFighter);
      const joined = await joinBattleRoomByPin({
        pin: cleanPin,
        user: authUser,
        fighter: serialized,
      });

      if (!joined.ok) {
        setOnlineError('error' in joined ? joined.error : 'Could not join battle room.');
        sound.playAlert();
        return;
      }

      enterOnlineRoomState(joined.room.roomId, 'guest', cleanPin, 'private');
      setOnlineRoom(joined.room);
    } catch (err) {
      console.warn('Join by PIN error:', err);
      setOnlineError(
        formatOnlineBattleError(
          err,
          'Could not join room. Check the PIN and your connection.'
        )
      );
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleCancelWaitingRoom = async () => {
    sound.playButton();
    const idToCancel = onlineRoomId;
    const pinToCancel = roomCode;
    clearOnlineTimers();
    setOnlineRoomId(null);
    setOnlineRole(null);
    setOnlineRoom(null);
    setRoomCode('');
    setBattleMode('offline_cpu');
    setMatchState('lobby');
    if (idToCancel) {
      void cancelWaitingBattleRoom(idToCancel, pinToCancel);
    }
  };

  // Host lobby heartbeat every 15s while waiting so active rooms stay fresh in search
  useEffect(() => {
    if (!isOpen || battleMode !== 'online_pvp' || matchState !== 'waiting_room' || !onlineRoomId || onlineRole !== 'host') {
      return;
    }
    const interval = window.setInterval(() => {
      void sendBattleRoomHeartbeat(onlineRoomId);
    }, 15_000);
    return () => window.clearInterval(interval);
  }, [isOpen, battleMode, matchState, onlineRoomId, onlineRole]);

  // Track opponent turn elapsed seconds so player can claim victory if opponent disconnects (>45s)
  useEffect(() => {
    if (!isOpen || battleMode !== 'online_pvp' || matchState !== 'battling' || isPlayerTurn) {
      setTurnIdleSec(0);
      return;
    }
    const baseMs = onlineRoom?.serverUpdatedAtMs || onlineTurnChangedAtRef.current || Date.now();
    const tick = () => {
      setTurnIdleSec(Math.max(0, Math.floor((Date.now() - baseMs) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, battleMode, matchState, isPlayerTurn, onlineRoom?.turnNumber, onlineRoom?.serverUpdatedAtMs]);

  // Submit automatic stun-skip when it becomes our turn while stunned in Online PvP
  useEffect(() => {
    if (
      !isOpen ||
      battleMode !== 'online_pvp' ||
      matchState !== 'battling' ||
      !onlineRoom ||
      !onlineRole ||
      !authUser ||
      !isPlayerTurn ||
      isSubmittingOnlineMove
    ) {
      return;
    }
    const myCurStatus = onlineRole === 'host' ? onlineRoom.hostStatus : onlineRoom.guestStatus;
    if (!myCurStatus?.stunned) return;

    const timer = window.setTimeout(async () => {
      if (!onlineRoom || onlineRoom.status !== 'battling' || onlineRoom.activeTurn !== onlineRole) return;
      const myOnline = onlineRole === 'host' ? onlineRoom.hostFighter : onlineRoom.guestFighter;
      const oppOnline = onlineRole === 'host' ? onlineRoom.guestFighter : onlineRoom.hostFighter;
      if (!myOnline || !oppOnline) return;

      setIsSubmittingOnlineMove(true);
      setIsPlayerTurn(false);

      const cleared: CombatStatusState = { ...myCurStatus, stunned: false, defending: false };
      const dot = tickEndOfTurnStatuses(toBattleFighter(myOnline, true), cleared);
      const nextMyHp = Math.max(0, myOnline.currentHp - dot.totalDotDamage);
      const updatedMe: OnlineBattleFighter = { ...myOnline, currentHp: nextMyHp };
      const oppUid = onlineRole === 'host' ? onlineRoom.guestUid : onlineRoom.hostUid;
      const winnerUid = nextMyHp <= 0 ? oppUid : '';

      const action = sanitizeBattleAction({
        seq: (onlineRoom.lastAction?.seq || onlineRoom.turnNumber || 1) + 1,
        actorUid: authUser.uid,
        actorRole: onlineRole,
        kind: 'stun_skip',
        moveId: '',
        moveName: '',
        moveElement: '',
        movePower: 0,
        motion: 'none',
        damage: 0,
        healHp: 0,
        healMp: 0,
        dotDamage: dot.totalDotDamage,
        dodged: false,
        isCrit: false,
        typeMult: 1,
        shieldBroken: false,
        popupText: 'STUNNED!',
        logText: `${myOnline.name} is Stunned and misses their turn!${dot.logs.length ? ` (${dot.logs.join(' ')})` : ''}`,
        effectTags: [],
      });

      try {
        await submitOnlineBattleTurn({
          roomId: onlineRoom.roomId,
          myUid: authUser.uid,
          myRole: onlineRole,
          expectedTurnNumber: onlineRoom.turnNumber,
          hostFighter: onlineRole === 'host' ? updatedMe : oppOnline,
          guestFighter: onlineRole === 'guest' ? updatedMe : oppOnline,
          hostStatus: onlineRole === 'host' ? dot.nextStatus : onlineRoom.hostStatus,
          guestStatus: onlineRole === 'guest' ? dot.nextStatus : onlineRoom.guestStatus!,
          nextActiveTurn: onlineRole === 'host' ? 'guest' : 'host',
          action,
          winnerUid,
        });
      } catch (err) {
        console.warn('Stun skip sync error:', err);
        setIsSubmittingOnlineMove(false);
      }
    }, 650);

    return () => window.clearTimeout(timer);
  }, [isOpen, battleMode, matchState, onlineRoom, onlineRole, authUser, isPlayerTurn, isSubmittingOnlineMove]);

  // Real-time Firestore room listener for Online PvP
  useEffect(() => {
    if (!isOpen || battleMode !== 'online_pvp' || !onlineRoomId || !authUser) return;

    const trackOnlineTimer = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      onlineRoomTimersRef.current.push(id);
      return id;
    };

    const unsub = subscribeToBattleRoom(
      onlineRoomId,
      (room) => {
        if (!room) return;
        setOnlineRoom(room);
        const myRole: OnlineRole = room.hostUid === authUser.uid ? 'host' : 'guest';
        setOnlineRole(myRole);

        if (room.status === 'cancelled') {
          clearOnlineTimers();
          setOnlineRoomId(null);
          setMatchState('lobby');
          return;
        }

        if (room.status === 'waiting') {
          setMatchState('waiting_room');
          return;
        }

        const myOnline = myRole === 'host' ? room.hostFighter : room.guestFighter;
        const oppOnline = myRole === 'host' ? room.guestFighter : room.hostFighter;
        const myOnlineStatus = myRole === 'host' ? room.hostStatus : room.guestStatus;
        const oppOnlineStatus = myRole === 'host' ? room.guestStatus : room.hostStatus;
        if (!myOnline || !oppOnline || !myOnlineStatus || !oppOnlineStatus) return;

        const roomArena = COLOSSEUM_ARENAS.find((a) => a.id === room.arenaId) || COLOSSEUM_ARENAS[0];
        setArenaTheme(roomArena);

        const action = room.lastAction;
        if (!action || action.seq <= lastProcessedOnlineSeqRef.current) {
          return;
        }
        lastProcessedOnlineSeqRef.current = action.seq;
        onlineTurnChangedAtRef.current = Date.now();
        setIsSubmittingOnlineMove(false);

        const nextMyFighter = toBattleFighter(myOnline, true);
        const nextOppFighter = toBattleFighter(oppOnline, false);
        const oppSpecies = DIGIMON_DATABASE[oppOnline.speciesId];
        const mySpecies = species || DIGIMON_DATABASE[myOnline.speciesId];

        if (action.kind === 'match_start') {
          prevPlayerHpRef.current = nextMyFighter.currentHp;
          prevOpponentHpRef.current = nextOppFighter.currentHp;
          playerCriticalSpokenRef.current = false;
          opponentCriticalSpokenRef.current = false;
          setPlayerFighter(nextMyFighter);
          setOpponentFighter(nextOppFighter);
          setPlayerStatus(myOnlineStatus);
          setOpponentStatus(oppOnlineStatus);
          setIsPlayerTurn(room.activeTurn === myRole);
          setMatchState('battling');
          prewarmDigimonBattleCries({
            speciesId: nextMyFighter.speciesId,
            stage: nextMyFighter.stage,
            species: mySpecies,
            moveName: nextMyFighter.signatureMove.name,
            equippedMoveNames: (nextMyFighter.equippedMoves || []).map((m) => m.name),
            basicAttackName: 'Strike',
            opponent: {
              speciesId: nextOppFighter.speciesId,
              stage: nextOppFighter.stage,
              species: oppSpecies,
              moveName: nextOppFighter.signatureMove.name,
            },
          });
          preloadBattleVfxSheets([nextMyFighter.speciesId, nextOppFighter.speciesId]);
          setBattleLogs([
            {
              id: `online-start-spd-${action.seq}`,
              text: action.logText,
              type: 'special',
            },
            {
              id: `online-start-${action.seq}`,
              text: `Online PvP [${roomArena.name}]: ${nextMyFighter.name} (${myOnline.tamerName}) vs ${nextOppFighter.name} (${oppOnline.tamerName})`,
              type: 'action',
            },
          ]);
          return;
        }

        if (action.kind === 'forfeit' || action.kind === 'timeout_claim') {
          setBattleLogs((logs) => [
            { id: `online-end-${action.seq}`, text: action.logText, type: 'special' },
            ...logs,
          ]);
          const won = room.winnerUid === authUser.uid;
          trackOnlineTimer(() => {
            if (won) sound.playVictory();
            setMatchState(won ? 'victory' : 'defeat');
          }, 450);
          return;
        }

        const actorSide: 'player' | 'opponent' = action.actorRole === myRole ? 'player' : 'opponent';
        const targetSide: 'player' | 'opponent' = actorSide === 'player' ? 'opponent' : 'player';
        const actorFighter = actorSide === 'player' ? nextMyFighter : nextOppFighter;
        const actorSpecies = actorSide === 'player' ? mySpecies : oppSpecies;

        if (action.kind === 'stun_skip') {
          showDamagePopup(actorSide, 'STUNNED!', 'text-yellow-300 font-black');
          if (action.dotDamage > 0) {
            showDamagePopup(actorSide, `DOT -${action.dotDamage}`, 'text-orange-300 font-bold');
          }
          setPlayerFighter(nextMyFighter);
          setOpponentFighter(nextOppFighter);
          setPlayerStatus(myOnlineStatus);
          setOpponentStatus(oppOnlineStatus);
          setBattleLogs((logs) => [
            { id: `online-stun-${action.seq}`, text: action.logText, type: 'special' },
            ...logs,
          ]);
          trackOnlineTimer(() => {
            if (room.status === 'finished') {
              const won = room.winnerUid === authUser.uid;
              triggerBattleKoSequence(won, 0);
            } else {
              setIsPlayerTurn(room.activeTurn === myRole);
            }
          }, 760);
          return;
        }

        if (action.kind === 'shield' || action.kind === 'charge' || action.kind === 'recovery') {
          if (action.kind === 'shield') {
            sound.playButton();
            triggerHaptic('light');
            if (actorSide === 'player') setPlayerEffect('shield');
            else setOpponentEffect('shield');
            showDamagePopup(actorSide, 'SHIELD UP', 'text-cyan-300 font-bold');
          } else if (action.kind === 'charge') {
            sound.playMedicine();
            triggerHaptic('medium');
            if (actorSide === 'player') setPlayerEffect('charge');
            else setOpponentEffect('charge');
            showDamagePopup(actorSide, 'CHARGED!', 'text-amber-300 font-bold');
          } else {
            sound.playMedicine();
            triggerHaptic('medium');
            if (actorSide === 'player') setPlayerActionAnim('happy');
            else setOpponentActionAnim('happy');
            showDamagePopup(actorSide, action.popupText || `+${action.healHp} HP`, 'text-emerald-300 font-extrabold');
          }
          setPlayerFighter(nextMyFighter);
          setOpponentFighter(nextOppFighter);
          setPlayerStatus(myOnlineStatus);
          setOpponentStatus(oppOnlineStatus);
          setBattleLogs((logs) => [
            { id: `online-act-${action.seq}`, text: action.logText, type: 'action' },
            ...logs,
          ]);
          trackOnlineTimer(() => {
            setPlayerEffect('none');
            setOpponentEffect('none');
            if (room.status === 'finished') {
              const won = room.winnerUid === authUser.uid;
              triggerBattleKoSequence(won, 0);
            } else {
              setPlayerActionAnim('idle');
              setOpponentActionAnim('idle');
              setIsPlayerTurn(room.activeTurn === myRole);
            }
          }, 950);
          return;
        }

        // Combat Attack Sync ('strike' | 'signature' | 'technique')
        const isSignature = action.kind === 'signature';
        const isTechnique = action.kind === 'technique';
        const animDurationMs = isSignature ? 1750 : 1250;
        const hitDelayMs = isSignature ? 680 : 480;

        let atkSpec: AttackVisualSpec;
        if (isSignature) {
          atkSpec = classifyAttackVisual(actorFighter.signatureMove, actorSpecies);
        } else if (isTechnique) {
          const matchedMove = (actorFighter.equippedMoves || []).find((m) => m.id === action.moveId);
          atkSpec = classifyAttackVisual(
            matchedMove || {
              id: action.moveId || 'tech',
              name: action.moveName,
              element: (action.moveElement || 'neutral') as BattleMove['element'],
              power: action.movePower || 30,
              mpCost: 10,
              description: '',
              soundType: 'blast',
            },
            actorSpecies
          );
        } else {
          atkSpec = getBasicAttackVisual(
            (action.moveElement || actorFighter.element || 'neutral') as BattleMove['element'],
            actorSpecies
          );
        }

        battleSoundLibrary.playAttackSound({
          spec: atkSpec,
          isCrit: action.isCrit,
          isSuperEffective: action.typeMult > 1,
          isResisted: action.typeMult < 1,
        });
        playDigimonBattleCry({
          speciesId: actorFighter.speciesId,
          stage: actorFighter.stage,
          species: actorSpecies,
          kind: atkSpec.motion === 'melee' ? 'lunge' : 'cast',
          moveName: action.moveName || 'Strike',
          isSignatureOrSpecial: isSignature || isTechnique,
          actor: actorSide,
        });
        triggerHaptic(isSignature || action.isCrit ? 'heavy' : 'medium');

        const animVal = atkSpec.motion === 'melee' ? 'attack_melee' : 'attack_ranged';
        const effVal = atkSpec.motion === 'melee' ? 'melee_rush' : 'ranged_cast';
        if (actorSide === 'player') {
          setPlayerActionAnim(animVal);
          setPlayerEffect(effVal);
        } else {
          setOpponentActionAnim(animVal);
          setOpponentEffect(effVal);
        }

        triggerAttackVfx(actorSide, atkSpec, {
          attackerSpeciesId: actorFighter.speciesId,
          isCrit: action.isCrit,
          isSuperEffective: action.typeMult > 1,
          isResisted: action.typeMult < 1,
          isSignature,
          moveName: isSignature || isTechnique ? action.moveName : undefined,
        });

        setBattleLogs((logs) => [
          {
            id: `online-atk-${action.seq}`,
            text: action.logText,
            type: isSignature || action.isCrit || action.typeMult > 1 ? 'special' : 'damage',
          },
          ...logs,
        ]);

        trackOnlineTimer(() => {
          if (action.dodged) {
            showDamagePopup(targetSide, 'DODGED!', 'text-sky-300 font-black');
          } else {
            if (targetSide === 'player') setPlayerEffect('hit');
            else setOpponentEffect('hit');
            triggerArenaShake();
            showDamagePopup(
              targetSide,
              action.popupText || `-${action.damage}`,
              action.isCrit
                ? 'text-yellow-300 font-black text-sm'
                : action.typeMult > 1
                ? 'text-emerald-300 font-extrabold text-sm'
                : action.typeMult < 1
                ? 'text-slate-400 font-bold text-sm'
                : targetSide === 'player'
                ? 'text-rose-400 font-extrabold'
                : 'text-orange-400 font-extrabold text-sm'
            );
          }

          if (action.dotDamage > 0) {
            showDamagePopup(actorSide, `DOT -${action.dotDamage}`, 'text-orange-300 font-bold');
          }

          setPlayerFighter(nextMyFighter);
          setOpponentFighter(nextOppFighter);
          setPlayerStatus(myOnlineStatus);
          setOpponentStatus(oppOnlineStatus);
        }, hitDelayMs);

        trackOnlineTimer(() => {
          setPlayerEffect('none');
          setOpponentEffect('none');
          setActiveVfx(null);
          if (room.status === 'finished') {
            const won = room.winnerUid === authUser.uid;
            triggerBattleKoSequence(won, 0);
          } else {
            setPlayerActionAnim('idle');
            setOpponentActionAnim('idle');
            setIsPlayerTurn(room.activeTurn === myRole);
          }
        }, animDurationMs);
      },
      (err) => {
        console.warn('Online room subscription error:', err);
        setOnlineError(formatOnlineBattleError(err, 'Connection to battle room interrupted.'));
      }
    );

    return () => {
      unsub();
      clearOnlineTimers();
    };
  }, [isOpen, battleMode, onlineRoomId, authUser?.uid]);

  // Opponent AI Turn (Offline CPU & Weekly Raid modes — runs once per turn transition)
  useEffect(() => {
    if (
      (battleMode !== 'offline_cpu' && battleMode !== 'weekly_raid') ||
      matchState !== 'battling' ||
      isPlayerTurn
    ) {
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

      if (battleMode === 'weekly_raid' && raidTurnsRef.current >= MAX_RAID_TURNS) {
        opponentTurnLockRef.current = false;
        setBattleLogs((logs) => [
          {
            id: `raid-end-${Date.now()}`,
            text: `Raid Skirmish Complete! Dealt ${raidDamageRef.current.toLocaleString()} total damage across ${MAX_RAID_TURNS} turns.`,
            type: 'special',
          },
          ...logs,
        ]);
        triggerBattleKoSequence(true, 350);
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
      } = latestBattleRef.current;
      if (!pf || !of || pf.currentHp <= 0 || of.currentHp <= 0) {
        opponentTurnLockRef.current = false;
        return;
      }

      // Check Stun on opponent before acting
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

      const activeOppStatus: CombatStatusState = { ...oStatus, defending: false };
      const oppSpecies = DIGIMON_DATABASE[of.speciesId];
      const aiAction = chooseSmartAiAction({
        opponent: of,
        player: pf,
        oppStatus: activeOppStatus,
        playerStatus: pStatus,
        oppSpecies,
        preferSpecialBias: battleMode === 'weekly_raid' ? 0.28 : 0,
      });

      if (aiAction.kind === 'shield') {
        sound.playButton();
        triggerHaptic('light');
        const nextOpp: CombatStatusState = { ...activeOppStatus, defending: true };
        const dot = tickEndOfTurnStatuses(of, nextOpp);
        const oppMutHeal =
          isCpuMutatorActive && activeMutator.id === 'crystal_aegis'
            ? Math.max(8, Math.round(of.maxHp * 0.1))
            : 0;
        setOpponentStatus(dot.nextStatus);
        setOpponentEffect('shield');
        showDamagePopup(
          'opponent',
          oppMutHeal > 0 ? `SHIELD +${oppMutHeal} HP` : 'SHIELD UP',
          'text-cyan-300 font-bold'
        );
        if (dot.totalDotDamage > 0) addRaidDamage(dot.totalDotDamage);
        setOpponentFighter((prev) =>
          prev
            ? {
                ...prev,
                sp: Math.min(100, prev.sp + 10),
                mp: Math.min(prev.maxMp || 100, (prev.mp ?? 0) + 12),
                currentHp: Math.max(0, Math.min(prev.maxHp, prev.currentHp + oppMutHeal) - dot.totalDotDamage),
              }
            : null
        );
        setBattleLogs((logs) => [
          {
            id: `opp-${Date.now()}`,
            text: `${of.name} raised Digi-Shield (-60% incoming DMG, +12 MP${oppMutHeal > 0 ? `, +${oppMutHeal} HP` : ''}).${dot.logs.length ? ` ${dot.logs.join(' ')}` : ''}`,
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
        if (dot.totalDotDamage > 0) addRaidDamage(dot.totalDotDamage);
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
            text: `${of.name} gathered Digital Soul (+35 SP, +18 MP & amplified next hit).${dot.logs.length ? ` ${dot.logs.join(' ')}` : ''}`,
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
      const movePower = isSignature
        ? of.signatureMove.power
        : isTechnique
        ? aiAction.move.power
        : 0;
      const tacticalEff = isSignature
        ? inferSignatureTacticalEffect(of.signatureMove.type)
        : isTechnique
        ? aiAction.move.tacticalEffect
        : undefined;
      const oppMut = getMutatorCombatMods(moveEl);

      const raidDamageMult =
        battleMode === 'weekly_raid' ? 1.42 + Math.max(0, effectiveRaidTier - 1) * 0.1 : 1.0;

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
        damageScaleMult:
          oppMut.damageScaleMult *
          raidDamageMult *
          directiveMods.enemyDmgMult,
        bonusCritChance: oppMut.bonusCritChance + (battleMode === 'weekly_raid' ? 0.12 : 0),
      });

      const atkSpec = isSignature
        ? classifyAttackVisual(of.signatureMove, oppSpecies)
        : isTechnique
        ? classifyAttackVisual(aiAction.move, oppSpecies)
        : aiAction.ranged
        ? getRangedVolleyVisual(moveEl, `${of.name} Bolt`)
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
        if (isSignature) return { ...prev, sp: Math.max(0, prev.sp - sigSpCost) };
        if (isTechnique) {
          const oppMoveCost = getEffectiveMoveMpCost(aiAction.move);
          return {
            ...prev,
            mp: Math.max(0, (prev.mp ?? 0) - oppMoveCost),
            sp: Math.min(100, prev.sp + 15 + oppMut.extraSpOnAttack),
          };
        }
        return {
          ...prev,
          sp: Math.min(100, prev.sp + 20 + oppMut.extraSpOnAttack),
          mp: Math.min(prev.maxMp || 100, (prev.mp ?? 0) + 8 + oppMut.extraMpOnStrike),
        };
      });

      const dotOpp = tickEndOfTurnStatuses(of, res.nextAttackerStatus);
      const afterAttackPlayerStatus: CombatStatusState = { ...res.nextDefenderStatus, defending: false };

      const actionLabel = isSignature
        ? `unleashed ${of.signatureMove.name} (${ATTACK_ELEMENT_META[moveEl].label})`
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
        const guardMult = Math.max(
          0.35,
          baseGuardMult -
            comboGuardBonus -
            chipBonuses.shieldBonusPct -
            (crestTreeBonuses.guardPowerMult > 1 ? 0.08 : 0)
        );
        const finalOppDamage = res.dodged ? 0 : Math.max(1, Math.round(res.damage * guardMult));

        let triggeredSecondWind = false;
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
              ? 'text-cyan-300 font-black text-sm'
              : res.isCrit
              ? 'text-yellow-300 font-black text-sm'
              : guardQ === 'good' || (pStatus.defending && !res.shieldBroken)
              ? 'text-cyan-300'
              : res.typeMult < 1
              ? 'text-slate-300 font-bold'
              : 'text-rose-400 font-extrabold'
          );

          const bonusGuardSp = guardQ === 'perfect' ? 8 + Math.min(8, streakStacks * 2) : 0;
          const bonusGuardMp = guardQ === 'perfect' ? 6 + Math.min(6, streakStacks * 2) : 0;
          const wouldDie = pf.currentHp > 0 && pf.currentHp - finalOppDamage <= 0;
          if (
            wouldDie &&
            crestTreeBonuses.hasSecondWind &&
            !hopeSecondWindUsedRef.current
          ) {
            triggeredSecondWind = true;
            hopeSecondWindUsedRef.current = true;
            showDamagePopup('player', 'HOPE SECOND WIND! +ATK', 'text-amber-200 font-black text-sm');
          }
          setPlayerFighter((prev) => {
            if (!prev) return null;
            const rawHp = prev.currentHp - finalOppDamage;
            const survivedHp =
              triggeredSecondWind && rawHp <= 0
                ? Math.max(1, Math.round(prev.maxHp * 0.2))
                : Math.max(0, rawHp);
            return {
              ...prev,
              currentHp: survivedHp,
              mp:
                bonusGuardMp > 0
                  ? Math.min(prev.maxMp || 100, (prev.mp ?? 0) + bonusGuardMp)
                  : prev.mp,
              sp: bonusGuardSp > 0 ? Math.min(100, prev.sp + bonusGuardSp) : prev.sp,
            };
          });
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
        const streakGuardTag =
          streakStacks >= 1 && guardQ !== 'none' ? ` [${timingComboRef.current}x STREAK]` : '';
        setBattleLogs((logs) => [
          ...(triggeredSecondWind
            ? [
                {
                  id: `hope-${Date.now()}`,
                  text: `✨ MIRACLE OF HOPE: ${pf.name} survived the lethal hit at 20% HP and surged (+1 ATK Stage)!`,
                  type: 'special' as const,
                },
              ]
            : []),
          {
            id: `opp-${Date.now()}`,
            text: res.dodged
              ? `${of.name} ${actionLabel}, but ${pf.name} dodged with superior Speed!${dotText}`
              : `${of.name} ${actionLabel} for ${finalOppDamage} damage${guardQ === 'perfect' ? ' [PERFECT GUARD!]' : guardQ === 'good' ? ' [GUARDED]' : ''}${streakGuardTag}${res.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${res.typeMult > 1 ? ' [1.5x ADV!]' : res.typeMult < 1 ? ' [0.75x Resisted]' : ''}.${effectText}${dotText}`,
            type: isSignature || res.isCrit ? 'special' : 'damage',
          },
          ...logs,
        ]);
        setPlayerStatus(
          triggeredSecondWind
            ? {
                ...afterAttackPlayerStatus,
                atkStage: Math.min(3, afterAttackPlayerStatus.atkStage + 1),
              }
            : afterAttackPlayerStatus
        );
        setOpponentStatus(dotOpp.nextStatus);
        if (dotOpp.totalDotDamage > 0) {
          showDamagePopup('opponent', `DOT -${dotOpp.totalDotDamage}`, 'text-orange-300 font-bold');
          addRaidDamage(dotOpp.totalDotDamage);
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
  }, [isPlayerTurn, matchState, turnTick]);

  useEffect(() => {
    if (matchState !== 'battling' || !playerFighter || !opponentFighter) {
      clearPendingCriticalCry();
      return;
    }

    // In Online PvP, KO transition is handled cleanly right after the synced hit popup & VFX
    if (battleMode === 'offline_cpu' || battleMode === 'weekly_raid') {
      if (koPhaseRef.current !== null) return;
      if (playerFighter.maxHp > 0) {
        const curPct = Math.round((playerFighter.currentHp / playerFighter.maxHp) * 100);
        if (curPct < lowestHpPctRef.current) lowestHpPctRef.current = curPct;
      }
      if (opponentFighter.currentHp <= 0) {
        triggerBattleKoSequence(true, 420);
        return;
      } else if (playerFighter.currentHp <= 0) {
        triggerBattleKoSequence(false, 420);
        return;
      }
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

    if (playerFighter.currentHp < prevPlayerHpRef.current && battleMode !== 'online_pvp') {
      setCrestResonance((r) => Math.min(100, r + 15));
    }
    prevPlayerHpRef.current = playerFighter.currentHp;
    prevOpponentHpRef.current = opponentFighter.currentHp;
  }, [playerFighter?.currentHp, opponentFighter?.currentHp, matchState]);

  // Report Weekly Raid Boss progress once when transitioning into victory or defeat screen
  useEffect(() => {
    if (
      battleMode !== 'weekly_raid' ||
      (matchState !== 'victory' && matchState !== 'defeat') ||
      raidReportedRef.current
    ) {
      return;
    }
    raidReportedRef.current = true;
    setSyncingGlobalRaid(Boolean(authUser?.emailVerified));
    void Promise.resolve(
      onRaidComplete?.({
        damageDealt: raidDamageRef.current,
        weekKey: raidProgress.weekKey,
        remainingHp: playerFighter ? Math.max(0, playerFighter.currentHp) : 0,
        combosTriggered: combosCountRef.current,
        twinStrikesTriggered: twinStrikesCountRef.current,
        maxSingleHit: maxSingleHitRef.current,
        lowestHpPct: lowestHpPctRef.current,
        miracleUsed: hopeSecondWindUsedRef.current,
      })
    )
      .then((summary) => {
        if (summary) {
          setRaidSummary(summary);
          if (summary.globalBossState) {
            setGlobalRaidBoss(summary.globalBossState);
          }
        }
        if (authUser?.emailVerified) {
          window.setTimeout(() => {
            void fetchWeeklyRaidLeaderboard(raidProgress.weekKey)
              .then((rows) => setRaidLeaderboard(rows))
              .catch(() => {});
          }, 350);
        }
      })
      .finally(() => {
        setSyncingGlobalRaid(false);
      });
  }, [battleMode, matchState]);

  const dispatchOnlineCombatMove = async (params: {
    kind: 'strike' | 'signature' | 'technique' | 'shield' | 'charge' | 'recovery';
    move?: BattleMove;
    recoveryTier?: HealItemTier;
  }) => {
    if (
      !authUser ||
      !onlineRoom ||
      !onlineRole ||
      onlineRoom.status !== 'battling' ||
      onlineRoom.activeTurn !== onlineRole ||
      isSubmittingOnlineMove
    ) {
      return;
    }
    const myOnline = onlineRole === 'host' ? onlineRoom.hostFighter : onlineRoom.guestFighter;
    const oppOnline = onlineRole === 'host' ? onlineRoom.guestFighter : onlineRoom.hostFighter;
    const myOnlineStatus = onlineRole === 'host' ? onlineRoom.hostStatus : onlineRoom.guestStatus;
    const oppOnlineStatus = onlineRole === 'host' ? onlineRoom.guestStatus : onlineRoom.hostStatus;
    if (!myOnline || !oppOnline || !myOnlineStatus || !oppOnlineStatus) return;

    const myFighterLocal = toBattleFighter(myOnline, true);
    const oppFighterLocal = toBattleFighter(oppOnline, false);
    const myName = myOnline.name;
    const oppName = oppOnline.name;
    const oppUid = onlineRole === 'host' ? onlineRoom.guestUid : onlineRoom.hostUid;
    const nextSeq = (onlineRoom.lastAction?.seq || onlineRoom.turnNumber || 1) + 1;
    const nextTurnRole: OnlineRole = onlineRole === 'host' ? 'guest' : 'host';

    setIsSubmittingOnlineMove(true);
    setIsPlayerTurn(false);

    let nextMyFighter: OnlineBattleFighter = { ...myOnline };
    let nextOppFighter: OnlineBattleFighter = { ...oppOnline };
    let nextMyStatus: CombatStatusState = { ...myOnlineStatus };
    let nextOppStatus: CombatStatusState = { ...oppOnlineStatus };
    let actionPayload: OnlineBattleAction;

    if (params.kind === 'shield') {
      const dot = tickEndOfTurnStatuses(myFighterLocal, { ...myOnlineStatus, defending: true });
      const nextMyHp = Math.max(0, myOnline.currentHp - dot.totalDotDamage);
      nextMyFighter = {
        ...myOnline,
        sp: Math.min(100, myOnline.sp + 10),
        mp: Math.min(myOnline.maxMp, myOnline.mp + 12),
        currentHp: nextMyHp,
      };
      nextMyStatus = dot.nextStatus;
      actionPayload = sanitizeBattleAction({
        seq: nextSeq,
        actorUid: authUser.uid,
        actorRole: onlineRole,
        kind: 'shield',
        moveId: '',
        moveName: 'Digi-Shield',
        moveElement: 'neutral',
        movePower: 0,
        motion: 'none',
        damage: 0,
        healHp: 0,
        healMp: 12,
        dotDamage: dot.totalDotDamage,
        dodged: false,
        isCrit: false,
        typeMult: 1,
        shieldBroken: false,
        popupText: 'SHIELD UP',
        logText: `${myName} raised Digi-Shield (-60% incoming DMG, +12 MP).${dot.logs.length ? ` ${dot.logs.join(' ')}` : ''}`,
        effectTags: [],
      });
    } else if (params.kind === 'charge') {
      const dot = tickEndOfTurnStatuses(myFighterLocal, {
        ...myOnlineStatus,
        defending: false,
        charged: true,
      });
      const nextMyHp = Math.max(0, myOnline.currentHp - dot.totalDotDamage);
      nextMyFighter = {
        ...myOnline,
        sp: Math.min(100, myOnline.sp + 35),
        mp: Math.min(myOnline.maxMp, myOnline.mp + 18),
        currentHp: nextMyHp,
      };
      nextMyStatus = dot.nextStatus;
      actionPayload = sanitizeBattleAction({
        seq: nextSeq,
        actorUid: authUser.uid,
        actorRole: onlineRole,
        kind: 'charge',
        moveId: '',
        moveName: 'Digital Soul',
        moveElement: 'neutral',
        movePower: 0,
        motion: 'none',
        damage: 0,
        healHp: 0,
        healMp: 18,
        dotDamage: dot.totalDotDamage,
        dodged: false,
        isCrit: false,
        typeMult: 1,
        shieldBroken: false,
        popupText: 'CHARGED!',
        logText: `${myName} gathered Digital Soul (+35 SP, +18 MP & amplified next strike).${dot.logs.length ? ` ${dot.logs.join(' ')}` : ''}`,
        effectTags: [],
      });
    } else if (params.kind === 'recovery' && params.recoveryTier) {
      const tier = params.recoveryTier;
      if (getRecoveryStockCount(pet, tier) <= 0) {
        setIsSubmittingOnlineMove(false);
        setIsPlayerTurn(true);
        return;
      }
      const spec = HEAL_ITEM_SPECS[tier];
      if (myOnline.currentHp >= myOnline.maxHp && spec.mpPercent <= 0) {
        setIsSubmittingOnlineMove(false);
        setIsPlayerTurn(true);
        return;
      }
      if (onUseRecoveryItem && !onUseRecoveryItem(tier, { inBattle: true })) {
        setIsSubmittingOnlineMove(false);
        setIsPlayerTurn(true);
        return;
      }
      recoveryUsedCountRef.current += 1;
      const healHp = getHealAmountForTier(tier, myOnline.maxHp);
      const actualHeal = Math.max(0, Math.min(myOnline.maxHp, myOnline.currentHp + healHp) - myOnline.currentHp);
      const healMp = spec.mpPercent >= 1 ? myOnline.maxMp : Math.round(myOnline.maxMp * spec.mpPercent);
      const dot = tickEndOfTurnStatuses(myFighterLocal, { ...myOnlineStatus, defending: false });
      const nextMyHp = Math.max(0, Math.min(myOnline.maxHp, myOnline.currentHp + healHp) - dot.totalDotDamage);
      nextMyFighter = {
        ...myOnline,
        currentHp: nextMyHp,
        mp: healMp > 0 ? Math.min(myOnline.maxMp, myOnline.mp + healMp) : myOnline.mp,
      };
      nextMyStatus = dot.nextStatus;
      actionPayload = sanitizeBattleAction({
        seq: nextSeq,
        actorUid: authUser.uid,
        actorRole: onlineRole,
        kind: 'recovery',
        moveId: tier,
        moveName: spec.name,
        moveElement: 'holy',
        movePower: 0,
        motion: 'none',
        damage: 0,
        healHp,
        healMp,
        dotDamage: dot.totalDotDamage,
        dodged: false,
        isCrit: false,
        typeMult: 1,
        shieldBroken: false,
        popupText: `+${actualHeal > 0 ? actualHeal : healHp} HP`,
        logText: `${myName} used ${spec.name} (+${actualHeal > 0 ? actualHeal : healHp} HP${healMp > 0 ? `, +${healMp} MP` : ''})!${dot.logs.length ? ` ${dot.logs.join(' ')}` : ''}`,
        effectTags: [],
      });
    } else {
      const isSignature = params.kind === 'signature';
      const isTechnique = params.kind === 'technique';
      const move = params.move;
      if (isSignature && myOnline.sp < 50) {
        setIsSubmittingOnlineMove(false);
        setIsPlayerTurn(true);
        return;
      }
      if (isTechnique && (!move || myOnline.mp < move.mpCost)) {
        setIsSubmittingOnlineMove(false);
        setIsPlayerTurn(true);
        return;
      }

      const activeMyStatus: CombatStatusState = { ...myOnlineStatus, defending: false };
      const moveEl = isSignature
        ? mapMoveTypeToElement(myFighterLocal.signatureMove, species)
        : isTechnique && move
        ? move.element
        : myFighterLocal.element || 'neutral';
      const movePower = isSignature
        ? myFighterLocal.signatureMove.power
        : isTechnique && move
        ? move.power
        : 0;
      const tacticalEff = isSignature
        ? inferSignatureTacticalEffect(myFighterLocal.signatureMove.type)
        : isTechnique && move
        ? move.tacticalEffect
        : undefined;

      const res = resolveTacticalAttack({
        attacker: myFighterLocal,
        defender: oppFighterLocal,
        attackerStatus: activeMyStatus,
        defenderStatus: oppOnlineStatus,
        movePower,
        moveElement: moveEl,
        isSignature,
        isTechnique,
        tacticalEffect: tacticalEff,
      });

      const moveSpec = isSignature
        ? classifyAttackVisual(myFighterLocal.signatureMove, species)
        : isTechnique && move
        ? classifyAttackVisual(move, species)
        : getBasicAttackVisual(moveEl, species);

      const dot = tickEndOfTurnStatuses(myFighterLocal, res.nextAttackerStatus);
      const nextMyHp = Math.max(
        0,
        Math.min(myOnline.maxHp, myOnline.currentHp + res.drainHeal - res.recoilDamage) - dot.totalDotDamage
      );
      const nextOppHp = res.dodged ? oppOnline.currentHp : Math.max(0, oppOnline.currentHp - res.damage);

      nextMyFighter = {
        ...myOnline,
        currentHp: nextMyHp,
        mp: isTechnique && move
          ? Math.max(0, myOnline.mp - move.mpCost)
          : isSignature
          ? myOnline.mp
          : Math.min(myOnline.maxMp, myOnline.mp + 8),
        sp: isSignature
          ? Math.max(0, myOnline.sp - 50)
          : isTechnique
          ? Math.min(100, myOnline.sp + 15)
          : Math.min(100, myOnline.sp + 20),
      };
      nextOppFighter = {
        ...oppOnline,
        currentHp: nextOppHp,
      };
      nextMyStatus = dot.nextStatus;
      nextOppStatus = res.nextDefenderStatus;

      const moveName = isSignature
        ? myFighterLocal.signatureMove.name
        : isTechnique && move
        ? move.name
        : 'Strike';
      const tagSuffix = res.effectTags.length ? ` · ${res.effectTags[0]}` : '';
      const popupText = res.dodged
        ? 'DODGED!'
        : `${res.isCrit ? 'CRIT! ' : ''}${res.typeMult > 1 ? '1.5x ADV! ' : res.typeMult < 1 ? '0.75x RES ' : ''}-${res.damage}${tagSuffix}`;
      const effText = res.effectSummary ? ` [${res.effectSummary}]` : '';
      const dotText = dot.logs.length ? ` ${dot.logs.join(' ')}` : '';
      const logText = res.dodged
        ? `${myName} ${moveSpec.motion === 'melee' ? 'executed' : 'cast'} ${moveName}, but ${oppName} evaded!${dotText}`
        : isSignature
        ? `SIGNATURE: ${myName} ${moveSpec.motion === 'melee' ? 'unleashed' : 'fired'} ${moveName} (${ATTACK_ELEMENT_META[moveEl].label}) for ${res.damage} damage${res.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${res.typeMult > 1 ? ' [1.5x ADV!]' : res.typeMult < 1 ? ' [0.75x Resisted]' : ''}!${effText}${dotText}`
        : isTechnique && move
        ? `${myName} ${moveSpec.motion === 'melee' ? 'executed' : 'cast'} ${moveName} (${ATTACK_ELEMENT_META[moveEl].label}, -${move.mpCost} MP) for ${res.damage} damage${res.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${res.typeMult > 1 ? ' [1.5x ADV!]' : res.typeMult < 1 ? ' [0.75x Resisted]' : ''}!${effText}${dotText}`
        : `${myName} struck for ${res.damage} damage (+8 MP)${res.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${res.typeMult > 1 ? ' [1.5x Type Advantage!]' : res.typeMult < 1 ? ' [0.75x Resisted]' : ''}!${dotText}`;

      actionPayload = sanitizeBattleAction({
        seq: nextSeq,
        actorUid: authUser.uid,
        actorRole: onlineRole,
        kind: params.kind,
        moveId: isTechnique && move ? move.id : '',
        moveName,
        moveElement: moveEl,
        movePower,
        motion: moveSpec.motion,
        damage: res.dodged ? 0 : res.damage,
        healHp: res.drainHeal,
        healMp: 0,
        dotDamage: dot.totalDotDamage,
        dodged: res.dodged,
        isCrit: res.isCrit,
        typeMult: res.typeMult,
        shieldBroken: res.shieldBroken,
        popupText,
        logText,
        effectTags: res.effectTags,
      });
    }

    const winnerUid =
      nextOppFighter.currentHp <= 0
        ? authUser.uid
        : nextMyFighter.currentHp <= 0
        ? oppUid
        : '';

    try {
      const submitted = await submitOnlineBattleTurn({
        roomId: onlineRoom.roomId,
        myUid: authUser.uid,
        myRole: onlineRole,
        expectedTurnNumber: onlineRoom.turnNumber,
        hostFighter: onlineRole === 'host' ? nextMyFighter : nextOppFighter,
        guestFighter: onlineRole === 'guest' ? nextMyFighter : nextOppFighter,
        hostStatus: onlineRole === 'host' ? nextMyStatus : nextOppStatus,
        guestStatus: onlineRole === 'guest' ? nextMyStatus : nextOppStatus,
        nextActiveTurn: nextTurnRole,
        action: actionPayload,
        winnerUid,
      });
      if (!submitted) {
        setIsSubmittingOnlineMove(false);
        setIsPlayerTurn(onlineRoom.activeTurn === onlineRole);
      }
    } catch (err) {
      console.warn('Online turn submission error:', err);
      setIsSubmittingOnlineMove(false);
      setIsPlayerTurn(true);
      setOnlineError('Failed to send move. Please try again.');
    }
  };

  const checkPartnerObedience = () => {
    if (!playerFighter) return { obeyed: true, bonusDmgMult: 1.0 };
    const result = rollBattleObedience(pet, playerFighter.name);
    if (!result.obeyed) {
      playerActionReadyAtRef.current = Date.now() + 920;
      setIsPlayerTurn(false);
      sound.playAlert();
      triggerHaptic('light');
      showDamagePopup('player', result.popupText || 'IGNORED!', 'text-rose-300 font-black text-sm');
      setBattleLogs((logs) => [
        {
          id: `disobey-${Date.now()}`,
          text: result.logText || `${playerFighter.name} ignored the order!`,
          type: 'special',
        },
        ...logs,
      ]);
      return null;
    }
    if (result.bestFriendTriggered && result.popupText) {
      showDamagePopup('player', result.popupText, 'text-emerald-300 font-black text-xs');
      if (result.logText) {
        setBattleLogs((logs) => [
          {
            id: `bf-${Date.now()}`,
            text: result.logText!,
            type: 'special',
          },
          ...logs,
        ]);
      }
    }
    return result;
  };

  const handlePlayerAttack = () => {
    if (!isPlayerTurn || !playerFighter || !opponentFighter) return;
    if (battleMode === 'online_pvp') {
      void dispatchOnlineCombatMove({ kind: 'strike' });
      return;
    }
    const obedience = checkPartnerObedience();
    if (!obedience) {
      recordRaidPlayerTurn();
      return;
    }
    recordRaidPlayerTurn();
    const hitDelayMs = 640;
    const animDurationMs = 1380;
    playerActionReadyAtRef.current = Date.now() + animDurationMs;
    setIsPlayerTurn(false);

    const playerEl = playerFighter.element || 'neutral';
    const mutMods = getMutatorCombatMods(playerEl);
    const activePlayerStatus: CombatStatusState = { ...playerStatus, defending: false };
    const res = resolveTacticalAttack({
      attacker: playerFighter,
      defender: opponentFighter,
      attackerStatus: activePlayerStatus,
      defenderStatus: opponentStatus,
      movePower: 0,
      moveElement: playerEl,
      damageScaleMult: mutMods.damageScaleMult * directiveMods.playerDmgMult * obedience.bonusDmgMult,
      bonusCritChance: mutMods.bonusCritChance + chipBonuses.critChanceBonus,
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

    const atkSpec = getBasicAttackVisual(playerEl, species);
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
      moveName: 'Strike',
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

    const mpGain = 8 + mutMods.extraMpOnStrike;
    if (!res.dodged) {
      addCrestResonance(res.typeMult > 1 ? 26 : 18);
    }
    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            sp: Math.min(100, prev.sp + 20 + mutMods.extraSpOnAttack + chipBonuses.strikeSpBonus),
            mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + mpGain),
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
      const baseStrikeMult =
        isCpuMutatorActive && activeMutator.id === 'precision_duel'
          ? strikeQ === 'perfect'
            ? 1.45
            : strikeQ === 'good'
            ? 1.15
            : 0.9
          : strikeQ === 'perfect'
          ? 1.25
          : strikeQ === 'good'
          ? 1.12
          : 1.0;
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
      const finalBase = rawFinal;
      const chainCombo = !res.dodged ? checkElementalChainCombo(primedElementRef.current, playerEl) : null;
      const comboScaled = chainCombo ? Math.max(1, Math.round(finalBase * chainCombo.bonusDamageMult)) : finalBase;
      const comboStatusOut = chainCombo
        ? applyElementalComboEffect({
            combo: chainCombo,
            attackerStatus: dotPlayer.nextStatus,
            defenderStatus: res.nextDefenderStatus,
            playerMaxHp: playerFighter.maxHp,
          })
        : { nextAttackerStatus: dotPlayer.nextStatus, nextDefenderStatus: res.nextDefenderStatus, hpHeal: 0, mpHeal: 0 };
      const finalDamage = comboScaled;
      const twinStrikeDmg =
        !res.dodged && overclockBonuses.active && Math.random() * 100 < overclockBonuses.multiHitPct
          ? Math.max(4, Math.round(finalDamage * 0.34))
          : 0;
      const totalStrikeDmg = finalDamage + twinStrikeDmg;

      if (res.dodged) {
        showDamagePopup('opponent', 'DODGED!', 'text-sky-300 font-black');
      } else {
        if (twinStrikeDmg > 0) twinStrikesCountRef.current += 1;
        if (totalStrikeDmg > maxSingleHitRef.current) maxSingleHitRef.current = totalStrikeDmg;
        if (chainCombo) {
          combosCountRef.current += 1;
          primedElementRef.current = null;
          setPrimedElement(null);
          showDamagePopup('opponent', chainCombo.popupText, `${chainCombo.badgeClass} font-black text-xs`);
        } else {
          primedElementRef.current = playerEl;
          setPrimedElement(playerEl);
        }
        setOpponentEffect('hit');
        triggerArenaShake();
        const timingPrefix =
          strikeQ === 'perfect' ? 'PERFECT! ' : strikeQ === 'good' ? 'GOOD! ' : '';
        showDamagePopup(
          'opponent',
          `${timingPrefix}${res.isCrit ? 'CRIT! ' : ''}${res.typeMult > 1 ? '1.5x ADV! ' : res.typeMult < 1 ? '0.75x RES ' : ''}-${finalDamage}${res.isCrit ? '!' : ''}`,
          strikeQ === 'perfect'
            ? 'text-amber-300 font-black text-sm'
            : res.isCrit
            ? 'text-yellow-300 font-black text-sm'
            : res.typeMult > 1
            ? 'text-emerald-300 font-extrabold'
            : res.typeMult < 1
            ? 'text-slate-400 font-bold'
            : 'text-amber-300 font-bold'
        );
        if (twinStrikeDmg > 0) {
          showDamagePopup('opponent', `X-TWIN! -${twinStrikeDmg}`, 'text-rose-300 font-black');
        }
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

        addRaidDamage(totalStrikeDmg);
        setOpponentFighter((prev) =>
          prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - totalStrikeDmg) } : null
        );
      }
      const comboLogSuffix =
        streakStacks >= 1 && strikeQ !== 'none' ? ` [${timingComboRef.current}x STREAK]` : '';
      const chainLogSuffix = chainCombo ? ` · ⚡ ${chainCombo.name} (${chainCombo.shortDesc})` : '';
      const twinLogSuffix =
        twinStrikeDmg > 0 ? ` + ⚡ X-OVERCLOCK TWIN-STRIKE (${twinStrikeDmg} DMG)` : '';
      setBattleLogs((logs) => [
        {
          id: `pl-${Date.now()}`,
          text: res.dodged
            ? `${attackerName} struck, but ${defenderName} dodged! (+${mpGain} MP)${dotText}`
            : `${attackerName} struck for ${finalDamage} damage (+${mpGain} MP)${strikeQ === 'perfect' ? ' [PERFECT!]' : strikeQ === 'good' ? ' [GOOD]' : ''}${comboLogSuffix}${res.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${res.typeMult > 1 ? ' [1.5x Type Advantage!]' : res.typeMult < 1 ? ' [0.75x Resisted]' : ''}!${chainLogSuffix}${twinLogSuffix}${dotText}`,
          type: res.isCrit || strikeQ === 'perfect' || twinStrikeDmg > 0 || Boolean(chainCombo) ? 'special' : 'damage',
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
    if (!isPlayerTurn || !playerFighter || !opponentFighter || playerFighter.sp < sigSpCost) return;
    if (battleMode === 'online_pvp') {
      void dispatchOnlineCombatMove({ kind: 'signature' });
      return;
    }
    const obedience = checkPartnerObedience();
    if (!obedience) {
      recordRaidPlayerTurn();
      return;
    }
    recordRaidPlayerTurn();
    const hitDelayMs = 760;
    const animDurationMs = 1820;
    playerActionReadyAtRef.current = Date.now() + animDurationMs;
    setIsPlayerTurn(false);

    const activePlayerStatus: CombatStatusState = { ...playerStatus, defending: false };
    const moveEl = mapMoveTypeToElement(playerFighter.signatureMove, species);
    const mutMods = getMutatorCombatMods(moveEl);
    const res = resolveTacticalAttack({
      attacker: playerFighter,
      defender: opponentFighter,
      attackerStatus: activePlayerStatus,
      defenderStatus: opponentStatus,
      movePower: playerFighter.signatureMove.power,
      moveElement: moveEl,
      isSignature: true,
      tacticalEffect: inferSignatureTacticalEffect(playerFighter.signatureMove.type),
      damageScaleMult: mutMods.damageScaleMult * directiveMods.playerDmgMult * obedience.bonusDmgMult,
      bonusCritChance: mutMods.bonusCritChance + chipBonuses.critChanceBonus,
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

    addCrestResonance(15);
    setPlayerFighter((prev) => (prev ? { ...prev, sp: Math.max(0, prev.sp - sigSpCost) } : null));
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
      const baseStrikeMult =
        isCpuMutatorActive && activeMutator.id === 'precision_duel'
          ? strikeQ === 'perfect'
            ? 1.45
            : strikeQ === 'good'
            ? 1.15
            : 0.9
          : strikeQ === 'perfect'
          ? 1.25
          : strikeQ === 'good'
          ? 1.12
          : 1.0;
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
      const finalDamage = chainCombo ? Math.max(1, Math.round(rawFinal * chainCombo.bonusDamageMult)) : rawFinal;
      const comboStatusOut = chainCombo
        ? applyElementalComboEffect({
            combo: chainCombo,
            attackerStatus: dotPlayer.nextStatus,
            defenderStatus: res.nextDefenderStatus,
            playerMaxHp: playerFighter.maxHp,
          })
        : { nextAttackerStatus: dotPlayer.nextStatus, nextDefenderStatus: res.nextDefenderStatus, hpHeal: 0, mpHeal: 0 };
      const twinStrikeDmg =
        overclockBonuses.active && Math.random() * 100 < overclockBonuses.multiHitPct
          ? Math.max(4, Math.round(finalDamage * 0.34))
          : 0;
      const totalSigDmg = finalDamage + twinStrikeDmg;
      if (twinStrikeDmg > 0) twinStrikesCountRef.current += 1;
      if (totalSigDmg > maxSingleHitRef.current) maxSingleHitRef.current = totalSigDmg;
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
        `${timingPrefix}${res.isCrit ? 'CRIT! ' : ''}${res.typeMult > 1 ? '1.5x ADV! ' : res.typeMult < 1 ? '0.75x RES ' : ''}-${finalDamage}${tagSuffix}`,
        strikeQ === 'perfect'
          ? 'text-amber-300 font-black text-base'
          : res.isCrit
          ? 'text-yellow-300 font-black text-base'
          : res.typeMult > 1
          ? 'text-emerald-300 font-extrabold text-sm'
          : res.typeMult < 1
          ? 'text-slate-400 font-bold text-sm'
          : 'text-orange-400 font-extrabold text-sm'
      );
      if (twinStrikeDmg > 0) {
        showDamagePopup('opponent', `X-TWIN! -${twinStrikeDmg}`, 'text-rose-300 font-black');
      }

      addRaidDamage(totalSigDmg);
      setOpponentFighter((prev) =>
        prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - totalSigDmg) } : null
      );
      if (res.drainHeal > 0 || res.recoilDamage > 0 || comboStatusOut.hpHeal > 0 || comboStatusOut.mpHeal > 0) {
        setPlayerFighter((prev) =>
          prev
            ? {
                ...prev,
                currentHp: Math.max(
                  0,
                  Math.min(prev.maxHp, prev.currentHp + res.drainHeal + comboStatusOut.hpHeal - res.recoilDamage)
                ),
                mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + comboStatusOut.mpHeal),
              }
            : null
        );
      }
      const comboLogSuffix =
        streakStacks >= 1 && strikeQ !== 'none' ? ` [${timingComboRef.current}x STREAK]` : '';
      const chainLogSuffix = chainCombo ? ` · ⚡ ${chainCombo.name} (${chainCombo.shortDesc})` : '';
      const twinLogSuffix =
        twinStrikeDmg > 0 ? ` + ⚡ X-OVERCLOCK TWIN-STRIKE (${twinStrikeDmg} DMG)` : '';
      setBattleLogs((logs) => [
        {
          id: `pl-${Date.now()}`,
          text: `SIGNATURE: ${attackerName} ${moveSpec.motion === 'melee' ? 'unleashed' : 'fired'} ${sigName} (${ATTACK_ELEMENT_META[moveEl].label}) for ${finalDamage} damage${strikeQ === 'perfect' ? ' [PERFECT!]' : strikeQ === 'good' ? ' [GOOD]' : ''}${comboLogSuffix}${res.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${res.typeMult > 1 ? ' [1.5x ADV!]' : res.typeMult < 1 ? ' [0.75x Resisted]' : ''}!${chainLogSuffix}${twinLogSuffix}${effText}${dotText}`,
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
    if (!isPlayerTurn || !playerFighter || !opponentFighter) return;
    const currentMp = playerFighter.mp ?? 0;
    const effectiveCost = battleMode === 'online_pvp' ? move.mpCost : getEffectiveMoveMpCost(move);
    if (currentMp < effectiveCost) return;
    if (battleMode === 'online_pvp') {
      void dispatchOnlineCombatMove({ kind: 'technique', move });
      return;
    }
    const obedience = checkPartnerObedience();
    if (!obedience) {
      recordRaidPlayerTurn();
      return;
    }

    recordRaidPlayerTurn();
    const hitDelayMs = 640;
    const animDurationMs = 1380;
    playerActionReadyAtRef.current = Date.now() + animDurationMs;
    setIsPlayerTurn(false);

    const mutMods = getMutatorCombatMods(move.element);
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
      damageScaleMult: mutMods.damageScaleMult * directiveMods.playerDmgMult * obedience.bonusDmgMult,
      bonusCritChance: mutMods.bonusCritChance + chipBonuses.critChanceBonus,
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

    if (!res.dodged) {
      addCrestResonance(res.typeMult > 1 ? 28 : 20);
    }
    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            mp: Math.max(0, (prev.mp ?? 0) - effectiveCost),
            sp: Math.min(100, prev.sp + 15 + mutMods.extraSpOnAttack),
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
      const baseStrikeMult =
        isCpuMutatorActive && activeMutator.id === 'precision_duel'
          ? strikeQ === 'perfect'
            ? 1.45
            : strikeQ === 'good'
            ? 1.15
            : 0.9
          : strikeQ === 'perfect'
          ? 1.25
          : strikeQ === 'good'
          ? 1.12
          : 1.0;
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
      const finalDamage = chainCombo ? Math.max(1, Math.round(rawFinal * chainCombo.bonusDamageMult)) : rawFinal;
      const comboStatusOut = chainCombo
        ? applyElementalComboEffect({
            combo: chainCombo,
            attackerStatus: dotPlayer.nextStatus,
            defenderStatus: res.nextDefenderStatus,
            playerMaxHp: playerFighter.maxHp,
          })
        : { nextAttackerStatus: dotPlayer.nextStatus, nextDefenderStatus: res.nextDefenderStatus, hpHeal: 0, mpHeal: 0 };
      const twinStrikeDmg =
        !res.dodged && overclockBonuses.active && Math.random() * 100 < overclockBonuses.multiHitPct
          ? Math.max(4, Math.round(finalDamage * 0.34))
          : 0;
      const totalTechDmg = finalDamage + twinStrikeDmg;

      if (res.dodged) {
        showDamagePopup('opponent', 'DODGED!', 'text-sky-300 font-black');
      } else {
        if (twinStrikeDmg > 0) twinStrikesCountRef.current += 1;
        if (totalTechDmg > maxSingleHitRef.current) maxSingleHitRef.current = totalTechDmg;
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
          `${timingPrefix}${res.isCrit ? 'CRIT! ' : ''}${res.typeMult > 1 ? '1.5x ADV! ' : res.typeMult < 1 ? '0.75x RES ' : ''}-${finalDamage}${tagSuffix}`,
          strikeQ === 'perfect'
            ? 'text-amber-300 font-black text-sm'
            : res.isCrit
            ? 'text-yellow-300 font-black text-sm'
            : res.typeMult > 1
            ? 'text-emerald-300 font-extrabold text-sm'
            : res.typeMult < 1
            ? 'text-slate-400 font-bold text-sm'
            : 'text-cyan-300 font-bold'
        );
        if (twinStrikeDmg > 0) {
          showDamagePopup('opponent', `X-TWIN! -${twinStrikeDmg}`, 'text-rose-300 font-black');
        }

        addRaidDamage(totalTechDmg);
        setOpponentFighter((prev) =>
          prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - totalTechDmg) } : null
        );
        if (res.drainHeal > 0 || res.recoilDamage > 0 || comboStatusOut.hpHeal > 0 || comboStatusOut.mpHeal > 0) {
          setPlayerFighter((prev) =>
            prev
              ? {
                  ...prev,
                  currentHp: Math.max(
                    0,
                    Math.min(prev.maxHp, prev.currentHp + res.drainHeal + comboStatusOut.hpHeal - res.recoilDamage)
                  ),
                  mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + comboStatusOut.mpHeal),
                }
              : null
          );
        }
      }
      const comboLogSuffix =
        streakStacks >= 1 && strikeQ !== 'none' ? ` [${timingComboRef.current}x STREAK]` : '';
      const chainLogSuffix = chainCombo ? ` · ⚡ ${chainCombo.name} (${chainCombo.shortDesc})` : '';
      const twinLogSuffix =
        twinStrikeDmg > 0 ? ` + ⚡ X-OVERCLOCK TWIN-STRIKE (${twinStrikeDmg} DMG)` : '';
      setBattleLogs((logs) => [
        {
          id: `pl-tech-${Date.now()}`,
          text: res.dodged
            ? `${attackerName} ${moveSpec.motion === 'melee' ? 'executed' : 'cast'} ${move.name} (-${effectiveCost} MP), but ${defenderName} evaded!${dotText}`
            : `${attackerName} ${moveSpec.motion === 'melee' ? 'executed' : 'cast'} ${move.name} (${ATTACK_ELEMENT_META[move.element].label}, -${effectiveCost} MP) for ${finalDamage} damage${strikeQ === 'perfect' ? ' [PERFECT!]' : strikeQ === 'good' ? ' [GOOD]' : ''}${comboLogSuffix}${res.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${res.typeMult > 1 ? ' [1.5x ADV!]' : res.typeMult < 1 ? ' [0.75x Resisted]' : ''}!${chainLogSuffix}${twinLogSuffix}${effText}${dotText}`,
          type: res.isCrit || res.typeMult > 1 || strikeQ === 'perfect' || twinStrikeDmg > 0 || Boolean(chainCombo) ? 'special' : 'damage',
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
    if (battleMode === 'online_pvp') {
      void dispatchOnlineCombatMove({ kind: 'shield' });
      return;
    }
    recordRaidPlayerTurn();
    playerActionReadyAtRef.current = Date.now() + 950;
    setIsPlayerTurn(false);
    sound.playButton();
    triggerHaptic('light');
    const dotPlayer = tickEndOfTurnStatuses(playerFighter, { ...playerStatus, defending: true });
    const crystalHeal =
      isCpuMutatorActive && activeMutator.id === 'crystal_aegis'
        ? Math.max(8, Math.round(playerFighter.maxHp * 0.1))
        : 0;
    setPlayerStatus(dotPlayer.nextStatus);
    setPlayerEffect('shield');
    showDamagePopup(
      'player',
      crystalHeal > 0 ? `SHIELD +${crystalHeal} HP` : 'SHIELD UP',
      'text-cyan-300 font-bold'
    );

    const shieldMp = 12 + chipBonuses.shieldMpGain;
    addCrestResonance(24);
    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            sp: Math.min(100, prev.sp + 10),
            mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + shieldMp),
            currentHp: Math.max(0, Math.min(prev.maxHp, prev.currentHp + crystalHeal) - dotPlayer.totalDotDamage),
          }
        : null
    );

    setBattleLogs((logs) => [
      {
        id: `pl-${Date.now()}`,
        text: `${playerFighter.name} raised Digi-Shield (-60% incoming DMG, +12 MP${crystalHeal > 0 ? `, +${crystalHeal} HP` : ''}).${dotPlayer.logs.length ? ` ${dotPlayer.logs.join(' ')}` : ''}`,
        type: 'action',
      },
      ...logs,
    ]);

    setTimeout(() => setPlayerEffect('none'), 950);
  };

  const handlePlayerCharge = () => {
    if (!isPlayerTurn || !playerFighter) return;
    if (battleMode === 'online_pvp') {
      void dispatchOnlineCombatMove({ kind: 'charge' });
      return;
    }
    recordRaidPlayerTurn();
    playerActionReadyAtRef.current = Date.now() + 950;
    setIsPlayerTurn(false);
    sound.playMedicine();
    triggerHaptic('medium');
    const dotPlayer = tickEndOfTurnStatuses(playerFighter, { ...playerStatus, defending: false, charged: true });
    setPlayerStatus(dotPlayer.nextStatus);
    setPlayerEffect('charge');
    showDamagePopup('player', 'CHARGED!', 'text-amber-300 font-bold');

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
        text: `${playerFighter.name} gathered Digital Soul (+35 SP, +18 MP & amplified next strike).${dotPlayer.logs.length ? ` ${dotPlayer.logs.join(' ')}` : ''}`,
        type: 'action',
      },
      ...logs,
    ]);

    setTimeout(() => setPlayerEffect('none'), 950);
  };

  const handleWarpDigivolve = () => {
    if (
      battleMode === 'online_pvp' ||
      !isPlayerTurn ||
      Boolean(koPhase) ||
      !playerFighter ||
      !opponentFighter ||
      warpedThisBattle
    ) {
      return;
    }

    const plan = computeWarpDigivolvePlan(playerFighter.speciesId, pet, crestResonance);
    if (!plan.canWarp || !plan.targetSpecies) {
      sound.playAlert();
      return;
    }

    const target = plan.targetSpecies;
    const baseTarget = getBaseBattleStatsForSpecies(target);
    const statMult = plan.isMegaWarp ? 1.48 : 1 + 0.18 * plan.stepsUp;
    const hpRatio = Math.max(0.15, playerFighter.currentHp / Math.max(1, playerFighter.maxHp));
    const nextMaxHp = Math.max(Math.round(playerFighter.maxHp * statMult), Math.round(baseTarget.maxHp * 1.15));
    const nextHp = Math.min(nextMaxHp, Math.max(1, Math.round(nextMaxHp * hpRatio)));

    setWarpedThisBattle(true);
    setCrestResonance((prev) => Math.max(0, prev - 50));
    triggerHaptic('heavy');
    setWarpCutscene({
      crest: target.crest || playerFighter.crest,
      headline: plan.isMegaWarp ? 'WARP DIGIVOLVE!' : `WARP +${plan.stepsUp} STAGE!`,
      subline: `${playerFighter.name} → ${target.name} (${target.stage.toUpperCase()})`,
      isMega: plan.isMegaWarp,
    });

    setPlayerFighter((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        name: target.name,
        speciesId: target.id,
        stage: target.stage,
        crest: target.crest || prev.crest,
        maxHp: nextMaxHp,
        currentHp: nextHp,
        atk: Math.max(Math.round(prev.atk * statMult), baseTarget.offense),
        def: Math.max(Math.round(prev.def * statMult), baseTarget.defense),
        spd: Math.max(Math.round(prev.spd * (plan.isMegaWarp ? 1.25 : 1.12)), baseTarget.speed),
        sp: 100,
        mp: prev.maxMp,
        signatureMove: target.signatureMove
          ? {
              ...target.signatureMove,
              power: Math.round(target.signatureMove.power * (plan.isMegaWarp ? 1.3 : 1.12)),
              element: mapMoveTypeToElement(target.signatureMove, target),
              tacticalEffect: inferSignatureTacticalEffect(target.signatureMove.type),
            }
          : prev.signatureMove,
      };
    });

    const warpRes = recordWarpEvent(plan.stepsUp, plan.isMegaWarp);
    onWarpMilestone?.({
      megaWarps: warpRes.next.megaWarps,
      totalWarps: warpRes.next.totalWarps,
      newlyUnlockedGoldCrest: warpRes.newlyUnlockedGoldCrest,
    });

    setPlayerActionAnim('happy');
    setTimeout(() => setPlayerActionAnim('idle'), 1200);
    setBattleLogs((logs) => [
      ...(warpRes.newlyUnlockedGoldCrest
        ? [
            {
              id: `warp-badge-${Date.now()}`,
              text: `GOLD CREST MASTER UNLOCKED! Completed 3+ Mega Warps — bonus reward awarded!`,
              type: 'special' as const,
            },
          ]
        : []),
      {
        id: `warp-${Date.now()}`,
        text: plan.isMegaWarp
          ? `MEGA WARP! Bond ${plan.bondScore} shattered the limit — ${playerFighter.name} warped into ${target.name} for this battle! SP 100% — unleash ${target.signatureMove?.name || 'Signature'}!`
          : `Warp Digivolve! ${playerFighter.name} surged +${plan.stepsUp} stage(s) into ${target.name} for this battle! SP 100%!`,
        type: 'special',
      },
      ...logs,
    ]);
  };

  const handlePlayerCrestOverdrive = () => {
    if (
      battleMode === 'online_pvp' ||
      !isPlayerTurn ||
      !playerFighter ||
      !opponentFighter ||
      crestResonance < 100
    ) {
      return;
    }

    const spec = getCrestOverdriveSpec(playerFighter.crest);
    recordRaidPlayerTurn();
    const hitDelayMs = 740;
    const animDurationMs = 1750;
    playerActionReadyAtRef.current = Date.now() + animDurationMs;
    setIsPlayerTurn(false);
    setCrestResonance(0);

    const moveEl = spec.elementOverride || playerFighter.element || 'neutral';
    const mutMods = getMutatorCombatMods(moveEl);
    const cleansedBaseStatus: CombatStatusState = spec.cleanseStatuses
      ? {
          ...playerStatus,
          defending: spec.grantGuard,
          burnTurns: 0,
          poisonTurns: 0,
          stunned: false,
          atkStage: Math.max(0, playerStatus.atkStage),
          defStage: Math.max(0, playerStatus.defStage),
          spdStage: Math.max(0, playerStatus.spdStage),
        }
      : { ...playerStatus, defending: spec.grantGuard };

    const res = resolveTacticalAttack({
      attacker: playerFighter,
      defender: opponentFighter,
      attackerStatus: cleansedBaseStatus,
      defenderStatus: opponentStatus,
      movePower: spec.power,
      moveElement: moveEl,
      isSignature: true,
      tacticalEffect: spec.tacticalEffect,
      damageScaleMult:
        mutMods.damageScaleMult *
        crestTreeBonuses.overdriveDmgMult *
        directiveMods.playerDmgMult,
      bonusCritChance: spec.bonusCritPct + mutMods.bonusCritChance + chipBonuses.critChanceBonus,
    });

    const overdriveMove: BattleMove = {
      id: `crest-overdrive-${spec.crest}`,
      name: spec.name,
      power: spec.power,
      mpCost: 0,
      element: moveEl,
      soundType: 'blast',
      tacticalEffect: spec.tacticalEffect,
      description: spec.tagline,
    };
    const moveSpec = classifyAttackVisual(overdriveMove, species);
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
      kind: 'cast',
      moveName: spec.name,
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
      moveName: spec.name,
    });

    const healHpAmt = spec.healPct > 0 ? Math.round(playerFighter.maxHp * spec.healPct) : 0;
    if (healHpAmt > 0 || spec.mpRestore > 0) {
      setPlayerFighter((prev) =>
        prev
          ? {
              ...prev,
              currentHp: Math.min(prev.maxHp, prev.currentHp + healHpAmt),
              mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + spec.mpRestore),
            }
          : null
      );
      if (healHpAmt > 0) {
        showDamagePopup('player', `+${healHpAmt} HP`, 'text-emerald-300 font-black');
      }
    }

    const attackerName = playerFighter.name;
    setTimeout(() => {
      const finalDamage = Math.max(1, res.damage);
      setOpponentEffect('hit');
      triggerArenaShake();
      showDamagePopup(
        'opponent',
        `OVERDRIVE! -${finalDamage}`,
        'text-amber-300 font-black text-base'
      );
      addRaidDamage(finalDamage);
      setOpponentFighter((prev) =>
        prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - finalDamage) } : null
      );
      setPlayerStatus({
        ...res.nextAttackerStatus,
        defending: spec.grantGuard || res.nextAttackerStatus.defending,
        ...(spec.cleanseStatuses
          ? {
              burnTurns: 0,
              poisonTurns: 0,
              stunned: false,
              atkStage: Math.max(0, res.nextAttackerStatus.atkStage),
              defStage: Math.max(0, res.nextAttackerStatus.defStage),
              spdStage: Math.max(0, res.nextAttackerStatus.spdStage),
            }
          : {}),
      });
      setOpponentStatus(res.nextDefenderStatus);
      setBattleLogs((logs) => [
        {
          id: `overdrive-${Date.now()}`,
          text: `🌟 CREST OVERDRIVE: ${attackerName} unleashed ${spec.name} for ${finalDamage} DMG!${healHpAmt > 0 ? ` (+${healHpAmt} HP)` : ''}${spec.mpRestore > 0 ? ` (+${spec.mpRestore} MP)` : ''}${spec.grantGuard ? ' [GUARD]' : ''}`,
          type: 'special',
        },
        ...logs,
      ]);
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

  const handleUseBattleRecovery = (tier: HealItemTier) => {
    if (!isPlayerTurn || !playerFighter) return;
    if (battleMode !== 'online_pvp' && directiveMods.blockRecovery) {
      sound.playAlert();
      return;
    }
    if (battleMode === 'online_pvp') {
      void dispatchOnlineCombatMove({ kind: 'recovery', recoveryTier: tier });
      return;
    }
    if (getRecoveryStockCount(pet, tier) <= 0) return;
    const spec = HEAL_ITEM_SPECS[tier];
    if (playerFighter.currentHp >= playerFighter.maxHp && spec.mpPercent <= 0) return;

    if (onUseRecoveryItem && !onUseRecoveryItem(tier, { inBattle: true })) return;
    recoveryUsedCountRef.current += 1;

    recordRaidPlayerTurn();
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
      battleMode === 'online_pvp' ||
      !isPlayerTurn ||
      !playerFighter ||
      !opponentFighter ||
      assistUsedThisBattle ||
      !assistSpecies
    ) {
      return;
    }

    recordRaidPlayerTurn();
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

      addRaidDamage(outcome.damage);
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

  const activeStageGap = battleMode === 'online_pvp' ? 0 : (cpuMatchMeta?.stageGap ?? 0);
  const baseVictoryRewards = getColosseumRewardValues({
    won: true,
    isOnline: battleMode === 'online_pvp',
    stageGap: activeStageGap,
  });
  const victoryRewards = {
    bits: Math.round(
      baseVictoryRewards.bits *
        (battleMode === 'offline_cpu' && mutatorEnabled ? 1 + activeMutator.bonusBitsPct / 100 : 1) *
        chipBonuses.bitsMult *
        (battleMode !== 'online_pvp' ? directiveMods.bitsMult : 1)
    ),
    dp: baseVictoryRewards.dp,
  };
  const defeatRewards = getColosseumRewardValues({
    won: false,
    isOnline: battleMode === 'online_pvp',
    stageGap: activeStageGap,
  });
  const victoryStatYield =
    battleMode === 'weekly_raid'
      ? {}
      : computeBattleStatYield({
          enemySpecies: opponentFighter ? DIGIMON_DATABASE[opponentFighter.speciesId] : undefined,
          playerStage: pet.stage,
          won: true,
        });
  const victoryStatTags = formatStatYieldTags(victoryStatYield);

  const handleClaimVictory = () => {
    clearKoTimers();
    koPhaseRef.current = null;
    setKoPhase(null);
    sound.playEvolution();
    if (isOutbreakBattle) {
      onVirusOutbreakVictory?.();
    }
    if (battleMode !== 'weekly_raid') {
      onBattleEnd(
        true,
        victoryRewards.bits,
        victoryRewards.dp,
        {
          name: opponentFighter?.name || 'Colosseum Rival',
          speciesId: opponentFighter?.speciesId,
        },
        playerFighter ? Math.max(0, playerFighter.currentHp) : undefined,
        victoryStatYield
      );
    }
    onRecordCombatStats?.({
      perfectHits: perfectHitsRef.current,
      assistUses: assistUsedThisBattle ? 1 : 0,
      moveUsageCounts: { ...moveUsageCountsRef.current },
      won: true,
      enemyName: opponentFighter?.name,
      enemySpeciesId: opponentFighter?.speciesId,
      enemyAttribute: opponentFighter ? DIGIMON_DATABASE[opponentFighter.speciesId]?.attribute : undefined,
      recoveryUsed: recoveryUsedCountRef.current,
      remainingHpPct:
        playerFighter && playerFighter.maxHp > 0
          ? playerFighter.currentHp / playerFighter.maxHp
          : 1,
      combosTriggered: combosCountRef.current,
      twinStrikesTriggered: twinStrikesCountRef.current,
      maxSingleHit: maxSingleHitRef.current,
      lowestHpPct: lowestHpPctRef.current,
      miracleUsed: hopeSecondWindUsedRef.current,
    });
    moveUsageCountsRef.current = {};
    clearOnlineTimers();
    setMatchState('lobby');
    setOnlineRoomId(null);
    setOnlineRoom(null);
    setOnlineRole(null);
    setRoomCode('');
    setBattleMode('offline_cpu');
    setIsOutbreakBattle(false);
    setCpuMatchMeta(null);
    setPlayerFighter(null);
    setOpponentFighter(null);
    onClose();
  };

  const handleClaimDefeat = () => {
    clearKoTimers();
    koPhaseRef.current = null;
    setKoPhase(null);
    sound.playButton();
    if (battleMode !== 'weekly_raid') {
      onBattleEnd(
        false,
        defeatRewards.bits,
        defeatRewards.dp,
        {
          name: opponentFighter?.name || 'Colosseum Rival',
          speciesId: opponentFighter?.speciesId,
        },
        playerFighter ? Math.max(0, playerFighter.currentHp) : 0
      );
    }
    onRecordCombatStats?.({
      perfectHits: perfectHitsRef.current,
      assistUses: assistUsedThisBattle ? 1 : 0,
      moveUsageCounts: { ...moveUsageCountsRef.current },
      won: false,
      enemyName: opponentFighter?.name,
      enemySpeciesId: opponentFighter?.speciesId,
      enemyAttribute: opponentFighter ? DIGIMON_DATABASE[opponentFighter.speciesId]?.attribute : undefined,
      recoveryUsed: recoveryUsedCountRef.current,
      remainingHpPct: 0,
      combosTriggered: combosCountRef.current,
      twinStrikesTriggered: twinStrikesCountRef.current,
      maxSingleHit: maxSingleHitRef.current,
      lowestHpPct: lowestHpPctRef.current,
      miracleUsed: hopeSecondWindUsedRef.current,
    });
    moveUsageCountsRef.current = {};
    clearOnlineTimers();
    setMatchState('lobby');
    setOnlineRoomId(null);
    setOnlineRoom(null);
    setOnlineRole(null);
    setRoomCode('');
    setBattleMode('offline_cpu');
    setIsOutbreakBattle(false);
    setCpuMatchMeta(null);
    setPlayerFighter(null);
    setOpponentFighter(null);
    onClose();
  };

  const handleRematch = () => {
    clearKoTimers();
    koPhaseRef.current = null;
    setKoPhase(null);
    sound.playButton();
    const won = matchState === 'victory';
    if (isOutbreakBattle && won) {
      onVirusOutbreakVictory?.();
    }
    if (battleMode !== 'weekly_raid') {
      onBattleEnd(
        won,
        won ? victoryRewards.bits : defeatRewards.bits,
        won ? victoryRewards.dp : defeatRewards.dp,
        {
          name: opponentFighter?.name || 'Colosseum Rival',
          speciesId: opponentFighter?.speciesId,
        },
        won && playerFighter ? Math.max(0, playerFighter.currentHp) : 0,
        won ? victoryStatYield : undefined
      );
    }
    onRecordCombatStats?.({
      perfectHits: perfectHitsRef.current,
      assistUses: assistUsedThisBattle ? 1 : 0,
      moveUsageCounts: { ...moveUsageCountsRef.current },
      won,
      enemyName: opponentFighter?.name,
      enemySpeciesId: opponentFighter?.speciesId,
      enemyAttribute: opponentFighter ? DIGIMON_DATABASE[opponentFighter.speciesId]?.attribute : undefined,
      recoveryUsed: recoveryUsedCountRef.current,
      remainingHpPct:
        playerFighter && playerFighter.maxHp > 0
          ? playerFighter.currentHp / playerFighter.maxHp
          : won
          ? 1
          : 0,
      combosTriggered: combosCountRef.current,
      twinStrikesTriggered: twinStrikesCountRef.current,
      maxSingleHit: maxSingleHitRef.current,
      lowestHpPct: lowestHpPctRef.current,
      miracleUsed: hopeSecondWindUsedRef.current,
    });
    perfectHitsRef.current = 0;
    recoveryUsedCountRef.current = 0;
    moveUsageCountsRef.current = {};
    clearOnlineTimers();
    setMatchState('lobby');
    setOnlineRoomId(null);
    setOnlineRoom(null);
    setOnlineRole(null);
    setRoomCode('');
    setBattleMode('offline_cpu');
    setIsOutbreakBattle(false);
    setCrestResonance(0);
    setCpuMatchMeta(null);
    setPlayerFighter(null);
    setOpponentFighter(null);
    setBattleLogs([]);
  };

  const handleCloseModal = () => {
    clearPendingCriticalCry();
    clearOnlineTimers();
    clearKoTimers();
    digimonVoice.stopSpeaking();
    const activeOutcome = koPhaseRef.current;
    koPhaseRef.current = null;
    setKoPhase(null);
    if (matchState === 'victory' || activeOutcome === 'victory') {
      handleClaimVictory();
      return;
    }
    if (matchState === 'defeat' || activeOutcome === 'defeat') {
      handleClaimDefeat();
      return;
    }
    if (battleMode === 'online_pvp' && onlineRoomId) {
      if (matchState === 'waiting_room' && onlineRole === 'host') {
        void cancelWaitingBattleRoom(onlineRoomId, roomCode);
      } else if (
        matchState === 'battling' &&
        onlineRoom?.status === 'battling' &&
        authUser &&
        onlineRole &&
        playerFighter
      ) {
        void forfeitOnlineBattleRoom({
          roomId: onlineRoomId,
          myUid: authUser.uid,
          myRole: onlineRole,
          myName: playerFighter.name,
        });
      }
    }
    if (matchState === 'battling' && playerFighter) {
      onSyncHp?.(Math.max(0, playerFighter.currentHp));
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="colosseum-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/95 android-safe-modal"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-2xl bg-slate-900 border border-indigo-500/45 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col max-h-[95vh] overflow-y-auto"
          >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => goBack(handleCloseModal)}
              className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <Swords className="w-5 h-5 text-indigo-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-chakra font-bold text-white text-lg truncate">
                Digital Colosseum
              </h3>
              <p className="text-slate-400 text-xs truncate">
                Elemental Matchups (1.5x Adv / 0.75x Res) &amp; Persistent Battle HP
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                const next = toggleBattleVoiceCriesEnabled();
                setBattleVoiceEnabled(next);
              }}
              className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                battleVoiceEnabled
                  ? 'bg-indigo-500/15 border-indigo-400/35 text-indigo-200 hover:bg-indigo-500/25'
                  : 'bg-slate-800/70 border-slate-700 text-slate-400 hover:text-white'
              }`}
              title={battleVoiceEnabled ? 'Mute Battle Voice Cries' : 'Enable Battle Voice Cries'}
              aria-label={battleVoiceEnabled ? 'Mute Battle Voice Cries' : 'Enable Battle Voice Cries'}
            >
              {battleVoiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={handleCloseModal}
              className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Close Colosseum"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
        {/* LOBBY STATE */}
        {matchState === 'lobby' && (
          <motion.div
            key="colosseum-lobby"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="py-5 space-y-4"
          >
            {/* Persistent HP, Energy & Quick Recovery Status */}
            <div className={`p-3 rounded-2xl border flex flex-col gap-2.5 ${
              persistentCurrentHp <= 0 || !hasEnoughEnergy
                ? 'bg-rose-950/55 border-rose-500/50'
                : persistentCurrentHp < persistentMaxHp * 0.45
                ? 'bg-amber-950/45 border-amber-500/40'
                : 'bg-slate-950/80 border-slate-800'
            }`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-chakra font-bold text-xs sm:text-sm text-white">
                    <HeartPulse className={`w-4 h-4 ${persistentCurrentHp <= 0 ? 'text-rose-400' : 'text-emerald-400'}`} />
                    <span>
                      HP: {persistentCurrentHp} / {persistentMaxHp}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-chakra font-bold text-xs sm:text-sm text-white tabular-nums">
                    <Zap className={`w-4 h-4 ${!hasEnoughEnergy ? 'text-amber-400' : 'text-cyan-400'}`} />
                    <span>
                      Energy: {pet.energy} / 100 ({BATTLE_ENERGY_COST}/fight)
                    </span>
                  </span>
                </div>
                <span className="text-[11px] font-chakra text-slate-300">
                  {persistentCurrentHp <= 0
                    ? '0 HP — Heal before battling!'
                    : !hasEnoughEnergy
                    ? `Need ${BATTLE_ENERGY_COST} Energy — feed Mushrooms, take Vitamins, or rest!`
                    : persistentCurrentHp < persistentMaxHp
                    ? 'Damaged from previous fight (slowly regens out of battle)'
                    : 'Ready for Battle'}
                </span>
              </div>
              {persistentCurrentHp < persistentMaxHp && (
                <div className="flex flex-wrap items-center gap-2">
                  {HEAL_ITEM_ORDER.map((tier) => {
                    const spec = HEAL_ITEM_SPECS[tier];
                    const stock = getRecoveryStockCount(pet, tier);
                    if (stock <= 0) return null;
                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => {
                          sound.playMedicine();
                          triggerHaptic('medium');
                          onUseRecoveryItem?.(tier);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <PixelRecoveryDiskIcon tier={tier} className="w-4 h-4" />
                        <span>Use {spec.shortName} (x{stock})</span>
                      </button>
                    );
                  })}
                  {HEAL_ITEM_ORDER.every((t) => getRecoveryStockCount(pet, t) <= 0) && (
                    <span className="text-[11px] font-chakra text-amber-200/90">
                      No Recovery Disks in bag — buy some in the Shop or wait for passive HP regen.
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Arena Stage Picker */}
            <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-chakra">
                <span className="font-bold text-slate-200">Arena Stage</span>
                <span className="text-indigo-300 font-semibold">
                  {selectedArenaChoice === 'random'
                    ? 'Random Rotation (6 Stages)'
                    : selectedArenaChoice === 'active-lcd'
                    ? `Active LCD: ${getActiveLcdThemeSpec(pet).name}`
                    : COLOSSEUM_ARENAS.find((a) => a.id === selectedArenaChoice)?.name}
                </span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setSelectedArenaChoice('random');
                  }}
                  className={`h-12 rounded-xl border text-[11px] font-chakra font-bold flex items-center justify-center cursor-pointer transition-all ${
                    selectedArenaChoice === 'random'
                      ? 'bg-indigo-500/25 border-indigo-400 text-white'
                      : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  Random
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setSelectedArenaChoice('active-lcd');
                    setArenaTheme(buildActiveLcdArenaTheme());
                  }}
                  title={`Fight inside ${getActiveLcdThemeSpec(pet).name}`}
                  className={`relative h-12 rounded-xl border overflow-hidden cursor-pointer transition-all flex items-center justify-center ${
                    selectedArenaChoice === 'active-lcd'
                      ? 'border-cyan-400 ring-1 ring-cyan-400/70'
                      : 'border-slate-700/80 hover:border-cyan-400/60'
                  }`}
                >
                  {getActiveLcdThemeSpec(pet).bgImage && (
                    <img
                      src={getActiveLcdThemeSpec(pet).bgImage}
                      alt={getActiveLcdThemeSpec(pet).name}
                      className="absolute inset-0 w-full h-full object-cover [image-rendering:pixelated]"
                    />
                  )}
                  <div className="absolute inset-0 bg-slate-950/60" />
                  <span className="relative z-10 text-[9px] font-chakra font-bold text-cyan-200 px-1 text-center leading-tight">
                    My LCD
                  </span>
                </button>
                {COLOSSEUM_ARENAS.map((arena) => {
                  const active = selectedArenaChoice === arena.id;
                  return (
                    <button
                      key={arena.id}
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        setSelectedArenaChoice(arena.id);
                        setArenaTheme(arena);
                      }}
                      title={arena.name}
                      className={`relative h-12 rounded-xl border overflow-hidden cursor-pointer transition-all ${
                        active
                          ? 'border-amber-400 ring-1 ring-amber-400/70'
                          : 'border-slate-700/80 hover:border-slate-400'
                      }`}
                    >
                      <img
                        src={arena.imagePath}
                        alt={arena.name}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                      <span className="relative z-10 block px-1 pt-5 text-[9px] font-chakra font-bold text-white truncate">
                        {arena.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Daily Mutator & Tag-Team Assist Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                className={`p-3 rounded-2xl bg-slate-950/80 border ${
                  mutatorEnabled ? activeMutator.borderClass : 'border-slate-800'
                } flex flex-col justify-between gap-2`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-chakra font-bold text-xs uppercase tracking-wider text-slate-400">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Daily Arena Mutator</span>
                    </div>
                    <h5 className={`font-chakra font-bold text-sm mt-0.5 ${activeMutator.accentClass}`}>
                      {activeMutator.name}
                    </h5>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      setMutatorEnabled((prev) => !prev);
                    }}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg border font-chakra font-bold text-[11px] shrink-0 cursor-pointer transition-colors ${
                      mutatorEnabled
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    {mutatorEnabled ? `ON · +${activeMutator.bonusBitsPct}% Bits` : 'OFF'}
                  </button>
                </div>
                <p className="text-[11px] font-chakra text-slate-300 leading-snug">
                  {activeMutator.shortRule} — {activeMutator.description}
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2 text-xs font-chakra">
                  <span className="flex items-center gap-1.5 font-bold text-cyan-200">
                    <Users className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>
                      Tag-Team Assist:{' '}
                      <strong className="text-white">
                        {assistSpecies ? assistSpecies.name : 'None'}
                      </strong>
                    </span>
                  </span>
                  {assistSpecies && (
                    <span className="text-[10px] text-cyan-300/90 truncate">
                      {getAssistStanceSpec(pet.companionSystems?.assistStance).name} · Lv.{getAssistAffinityInfo(pet, assistSpecies.id).level}
                    </span>
                  )}
                </div>
                {assistCandidates.length > 0 && onSelectAssistPartner ? (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        onSelectAssistPartner(null);
                      }}
                      className={`min-h-[32px] px-2 rounded-lg border text-[11px] font-chakra font-semibold shrink-0 cursor-pointer ${
                        !assistSpecies
                          ? 'bg-slate-700 border-slate-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      None
                    </button>
                    {assistCandidates.slice(0, 10).map((sp) => {
                      const active = assistSpecies?.id === sp.id;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => {
                            sound.playButton();
                            onSelectAssistPartner(sp.id);
                          }}
                          className={`min-h-[32px] px-2 rounded-lg border text-[11px] font-chakra font-semibold shrink-0 cursor-pointer flex items-center gap-1 transition-colors ${
                            active
                              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                          }`}
                        >
                          <span>{sp.name}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] font-chakra text-slate-400">
                    Unlock another Digimon in your Digidex to summon them once per battle.
                  </p>
                )}
              </div>
            </div>

            {/* X-Overclock Active Strip & High-Stakes Battle Directives */}
            {(overclockBonuses.active || onToggleBattleDirective) && (
              <div className="p-3 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-2.5">
                {overclockBonuses.active && (
                  <div className="px-3 py-2 rounded-xl bg-gradient-to-r from-rose-950/75 via-amber-950/55 to-rose-950/75 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2 text-xs font-chakra">
                    <span className="flex items-center gap-1.5 font-bold text-amber-200">
                      <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>X-Overclock Active · {overclockBonuses.battlesRemaining} battle{overclockBonuses.battlesRemaining === 1 ? '' : 's'} left</span>
                    </span>
                    <span className="text-[11px] text-rose-200 font-semibold">
                      +18% ATK · +15% DEF · +16% SPD · {overclockBonuses.multiHitPct}% Twin-Strike
                    </span>
                  </div>
                )}

                {onToggleBattleDirective && (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="flex items-center gap-1.5 font-chakra font-bold text-xs uppercase tracking-wider text-amber-300">
                        <Skull className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span>High-Stakes Battle Directives (CPU / Raid / Spire)</span>
                      </span>
                      {activeDirectives.length > 0 && (
                        <span className="text-[11px] font-chakra font-bold text-emerald-300">
                          {Math.round(directiveMods.bitsMult * 100)}% Bits
                          {directiveMods.bonusShardsOnWin > 0 ? ` · +${directiveMods.bonusShardsOnWin} Shards` : ''}
                          {directiveMods.bonusCoreChanceOnWin > 0 ? ` · ${Math.round(directiveMods.bonusCoreChanceOnWin * 100)}% Core` : ''}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {BATTLE_DIRECTIVES.map((dir) => {
                        const enabled = activeDirectives.includes(dir.id);
                        return (
                          <button
                            key={dir.id}
                            type="button"
                            onClick={() => {
                              sound.playButton();
                              onToggleBattleDirective(dir.id);
                            }}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                              enabled
                                ? `${dir.borderClass} ring-1 ring-amber-400/40`
                                : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className={`font-chakra font-bold text-xs ${enabled ? dir.accentClass : 'text-slate-200'}`}>
                                {dir.name}
                              </span>
                              <span className={`text-[10px] font-chakra font-bold px-1.5 py-0.5 rounded ${enabled ? 'bg-amber-500/20 text-amber-200' : 'bg-slate-800 text-slate-400'}`}>
                                {enabled ? 'ACTIVE' : 'OFF'}
                              </span>
                            </div>
                            <p className="text-[10px] font-chakra text-slate-300 mt-0.5 leading-snug">{dir.ruleText}</p>
                            <p className="text-[10px] font-chakra text-emerald-300 mt-0.5 font-semibold">{dir.rewardText}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="text-center">
              <div className="text-xs text-emerald-300 font-chakra font-semibold mb-1">
                Elemental Cycle: Fire &gt; Nature &gt; Air &gt; Ice &gt; Fire (1.5x / 0.75x) · Holy ↔ Dark · Hand ↔ Weapon
              </div>
              <h4 className="font-chakra font-bold text-white text-xl">Arena &amp; Online Battles</h4>
            </div>

            {/* ARENA BATTLE & WORLD ADVENTURE */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                onClick={() => handleStartQuickMatch()}
                className={`p-3.5 bg-slate-950/80 border border-slate-700/80 rounded-2xl transition-all flex items-center justify-between gap-3 ${
                  persistentCurrentHp <= 0 || !hasEnoughEnergy ? 'opacity-50 cursor-not-allowed' : 'hover:border-indigo-400/70 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/35 flex items-center justify-center shrink-0">
                    <Swords className="w-5 h-5 text-indigo-300" />
                  </div>
                  <div className="min-w-0">
                    <h5 className="font-chakra font-bold text-white text-sm">Arena Battle</h5>
                    <p className="text-slate-400 text-[11px] truncate">
                      Colosseum rival ({BATTLE_ENERGY_COST} EN){mutatorEnabled ? ` · +${activeMutator.bonusBitsPct}% Bits` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={persistentCurrentHp <= 0 || !hasEnoughEnergy}
                  className="min-h-[40px] px-3.5 py-1.5 bg-slate-800 hover:bg-indigo-500 hover:text-slate-950 disabled:opacity-45 text-indigo-200 border border-indigo-500/40 font-chakra text-xs font-bold rounded-xl shrink-0 cursor-pointer"
                >
                  {persistentCurrentHp <= 0 ? '0 HP' : !hasEnoughEnergy ? 'Low EN' : 'Fight'}
                </button>
              </div>

              {onOpenAdventure && (
                <div
                  onClick={() => {
                    sound.playButton();
                    onOpenAdventure();
                  }}
                  className="p-3.5 bg-gradient-to-r from-emerald-950/90 to-slate-900 border border-emerald-500/40 hover:border-emerald-400 rounded-2xl cursor-pointer transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                      <Compass className="w-5 h-5 text-emerald-300" />
                    </div>
                    <div className="min-w-0">
                      <h5 className="font-chakra font-bold text-white text-sm">World Adventure</h5>
                      <p className="text-slate-300 text-[11px] truncate">7 Biomes · Boss Relics</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="min-h-[40px] px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-chakra text-xs font-bold rounded-xl shrink-0 cursor-pointer"
                  >
                    Explore
                  </button>
                </div>
              )}

              {onOpenSpire && (
                <div
                  onClick={() => {
                    sound.playButton();
                    onClose();
                    onOpenSpire();
                  }}
                  className="p-3.5 bg-gradient-to-r from-purple-950/90 to-slate-900 border border-purple-500/40 hover:border-purple-400 rounded-2xl cursor-pointer transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center shrink-0">
                      <Layers className="w-5 h-5 text-purple-300" />
                    </div>
                    <div className="min-w-0">
                      <h5 className="font-chakra font-bold text-white text-sm">Infinity Spire Gauntlet</h5>
                      <p className="text-slate-300 text-[11px] truncate">
                        Endless Climb · Floor 3/6/9 Relics · Best F{pet.companionSystems?.spireRecord?.bestFloor || 0}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="min-h-[40px] px-3 py-1.5 bg-purple-400 hover:bg-purple-300 text-slate-950 font-chakra text-xs font-bold rounded-xl shrink-0 cursor-pointer"
                  >
                    Climb
                  </button>
                </div>
              )}

              {onOpenGrandPrix && (
                <div
                  onClick={() => {
                    sound.playButton();
                    onClose();
                    onOpenGrandPrix();
                  }}
                  className="p-3.5 bg-gradient-to-r from-amber-950/90 to-slate-900 border border-amber-500/40 hover:border-amber-400 rounded-2xl cursor-pointer transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
                      <Award className="w-5 h-5 text-amber-300" />
                    </div>
                    <div className="min-w-0">
                      <h5 className="font-chakra font-bold text-white text-sm">Colosseum Grand Prix</h5>
                      <p className="text-slate-300 text-[11px] truncate">
                        4-Round Knockout · Shards &amp; Boss Core · {pet.companionSystems?.grandPrixTitlesWon || 0} Titles
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="min-h-[40px] px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-chakra text-xs font-bold rounded-xl shrink-0 cursor-pointer"
                  >
                    Enter Cup
                  </button>
                </div>
              )}

              {onOpenTrials && (
                <div
                  onClick={() => {
                    sound.playButton();
                    onClose();
                    onOpenTrials();
                  }}
                  className="p-3.5 bg-gradient-to-r from-rose-950/90 to-slate-900 border border-rose-500/40 hover:border-rose-400 rounded-2xl cursor-pointer transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0">
                      <Flame className="w-5 h-5 text-rose-300" />
                    </div>
                    <div className="min-w-0">
                      <h5 className="font-chakra font-bold text-white text-sm">Elemental Trials</h5>
                      <p className="text-slate-300 text-[11px] truncate">
                        Stake Handicaps · Multiplied Shards &amp; Scrolls · {pet.companionSystems?.trialsCleared || 0} Cleared
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="min-h-[40px] px-3 py-1.5 bg-rose-400 hover:bg-rose-300 text-slate-950 font-chakra text-xs font-bold rounded-xl shrink-0 cursor-pointer"
                  >
                    Enter Trial
                  </button>
                </div>
              )}
            </div>

            {/* WEEKLY RAID BOSS SECTOR */}
            {(() => {
              const rawBossId =
                DIGIMON_DATABASE[raidProgress.bossSpeciesId]
                  ? raidProgress.bossSpeciesId
                  : DIGIMON_DATABASE[raidTemplate.speciesId]
                  ? raidTemplate.speciesId
                  : 'diablomon';
              const safeBossId = resolveSpeciesIdForSpriteMode(
                rawBossId,
                DIGIMON_DATABASE,
                spriteArtMode
              );
              const bossSpecies = DIGIMON_DATABASE[safeBossId] || DIGIMON_DATABASE['diablomon'];
              const hpPct = Math.max(
                0,
                Math.min(100, (effectiveRaidHp / Math.max(1, effectiveRaidMaxHp)) * 100)
              );
              return (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-950/75 via-slate-950 to-amber-950/45 border border-rose-500/45 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {bossSpecies && (
                        <div className="w-16 h-16 rounded-xl bg-gradient-to-b from-rose-950/80 to-slate-950/95 border border-rose-500/50 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_0_16px_rgba(244,63,94,0.2)]">
                          <DigimonSprite
                            species={bossSpecies}
                            action="idle"
                            facing="left"
                            scale={0.86}
                            showMoodIndicator={false}
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-chakra font-bold uppercase tracking-wider text-rose-300">
                          {isGlobalRaidActive ? (
                            <Globe className="w-3.5 h-3.5 text-cyan-400" />
                          ) : (
                            <Skull className="w-3.5 h-3.5 text-rose-400" />
                          )}
                          <span>
                            {isGlobalRaidActive ? 'Global Shared Raid' : 'Weekly Raid'} · {raidProgress.weekKey}
                          </span>
                          <span className="text-amber-300">
                            · Tier {effectiveRaidTier}
                          </span>
                        </div>
                        <h5 className="font-chakra font-bold text-white text-base truncate mt-0.5">
                          {raidTemplate.eventTitle} — {bossSpecies?.name || 'Mega Boss'}
                        </h5>
                        <p className="text-[11px] font-chakra text-slate-300 truncate">
                          {raidTemplate.subtitle}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={persistentCurrentHp <= 0 || !hasEnoughEnergy}
                      onClick={handleStartWeeklyRaid}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-45 text-slate-950 font-chakra font-bold text-xs sm:text-sm shrink-0 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      {persistentCurrentHp <= 0
                        ? 'Need HP'
                        : !hasEnoughEnergy
                        ? `Need ${BATTLE_ENERGY_COST} EN`
                        : `Challenge Boss (${BATTLE_ENERGY_COST} EN)`}
                    </button>
                  </div>

                  {/* Persistent / Global Shared Raid Boss HP & Stats */}
                  <div className="space-y-1.5 tabular-nums font-chakra">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-rose-200 font-semibold">
                        {isGlobalRaidActive ? 'Global Boss HP' : 'Boss HP'}:{' '}
                        {effectiveRaidHp.toLocaleString()} / {effectiveRaidMaxHp.toLocaleString()}
                      </span>
                      <span className="text-amber-300 font-bold">
                        Your DMG: {raidProgress.totalDamage.toLocaleString()} · Clears: {raidProgress.clears}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-[width] duration-500"
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                    {isGlobalRaidActive && globalRaidBoss && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-cyan-200/90 pt-0.5">
                        <span>
                          Community DMG: {globalRaidBoss.totalGlobalDamage.toLocaleString()} ·{' '}
                          {globalRaidBoss.totalAttempts.toLocaleString()} runs
                        </span>
                        <span className="truncate">
                          {globalRaidBoss.lastStrikerName
                            ? `Last Hit: ${globalRaidBoss.lastStrikerName} (-${globalRaidBoss.lastStrikerDamage.toLocaleString()})`
                            : 'Be the first Tamer to strike this week!'}
                          {globalRaidBoss.lastFinisherName
                            ? ` · Last Finisher: ${globalRaidBoss.lastFinisherName}`
                            : ''}
                        </span>
                      </div>
                    )}
                    {!authUser?.emailVerified && (
                      <div className="text-[11px] text-slate-400 pt-0.5">
                        Sign in with Google above to join the live Globally Shared Raid Boss HP pool.
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {RAID_DAMAGE_MILESTONES.map((m) => {
                        const claimed = (raidProgress.claimedMilestones || []).includes(m.damageThreshold);
                        return (
                          <span
                            key={m.damageThreshold}
                            className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold ${
                              claimed
                                ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-300'
                                : 'bg-slate-900/90 border-slate-700 text-slate-400'
                            }`}
                          >
                            {claimed ? '✓ ' : ''}{m.label}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Shared Firestore Weekly Raid Leaderboard */}
                  <div className="pt-2 border-t border-rose-500/20">
                    <div className="flex items-center justify-between text-[11px] font-chakra text-slate-300 mb-1.5">
                      <span className="font-bold text-amber-200 flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                        <span>Weekly Raid Leaderboard</span>
                      </span>
                      {!authUser?.emailVerified && (
                        <span className="text-slate-400">Sign in to post &amp; view scores</span>
                      )}
                    </div>
                    {authUser?.emailVerified && (
                      loadingRaidBoard ? (
                        <div className="text-[11px] font-chakra text-slate-400">Loading rankings...</div>
                      ) : raidLeaderboard.length === 0 ? (
                        <div className="text-[11px] font-chakra text-slate-400">
                          No Tamers recorded yet this week — claim the #1 spot!
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-28 overflow-y-auto pr-1">
                          {raidLeaderboard.slice(0, 6).map((row, idx) => (
                            <div
                              key={row.entryId}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-chakra flex items-center justify-between gap-2 tabular-nums ${
                                row.uid === authUser.uid
                                  ? 'bg-amber-950/60 border-amber-400/50 text-amber-100'
                                  : 'bg-slate-900/80 border-slate-800 text-slate-300'
                              }`}
                            >
                              <span className="truncate">
                                <strong className="text-amber-300">#{idx + 1}</strong> {row.tamerName} ({row.digimonName})
                              </span>
                              <span className="font-bold text-rose-300 shrink-0">
                                {row.totalDamage.toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      )
                    )}
                  </div>
                </div>
              );
            })()}

            {/* HALL OF FAME SPARRING */}
            {(() => {
              const legends = (pet.companionSystems?.hallOfFame || []).slice(0, 6);
              if (legends.length === 0) return null;
              return (
                <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-950/35 via-slate-950/85 to-slate-950 border border-amber-500/35 space-y-2">
                  <div className="flex items-center justify-between text-xs font-chakra">
                    <span className="font-bold text-amber-200 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-amber-400" />
                      <span>Hall of Fame Sparring</span>
                    </span>
                    <span className="text-[11px] text-slate-400">Challenge your retired champions</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {legends.map((leg) => (
                      <button
                        key={leg.id}
                        type="button"
                        disabled={persistentCurrentHp <= 0 || !hasEnoughEnergy}
                        onClick={() => handleStartLegendSpar(leg)}
                        className="min-h-[36px] px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-amber-950/60 border border-amber-500/35 hover:border-amber-400/70 disabled:opacity-45 text-xs font-chakra flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span className="px-1 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold">
                          G{leg.generation}
                        </span>
                        <span className="font-bold text-white">{leg.digimonName}</span>
                        <span className="text-[10px] text-slate-300 tabular-nums">
                          {leg.stats.offense} ATK
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* REMATCH PAST RIVALS */}
            {(() => {
              const rivalEntries = Object.entries(pet.rivalRecords || {})
                .filter(([id, rec]) => Boolean(DIGIMON_DATABASE[id]) && (rec.wins + rec.losses > 0))
                .sort((a, b) => (b[1].lastFoughtAt || 0) - (a[1].lastFoughtAt || 0))
                .slice(0, 6);
              if (rivalEntries.length === 0) return null;
              return (
                <div className="p-3 rounded-2xl bg-slate-950/75 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-chakra">
                    <span className="font-bold text-amber-200 flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Rematch Past Rivals</span>
                    </span>
                    <span className="text-[11px] text-slate-400">Pick a defeated or rival foe</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {rivalEntries.map(([oppId, rec]) => {
                      const oppSp = DIGIMON_DATABASE[oppId];
                      if (!oppSp) return null;
                      return (
                        <button
                          key={oppId}
                          type="button"
                          disabled={persistentCurrentHp <= 0 || !hasEnoughEnergy}
                          onClick={() => handleStartQuickMatch(oppId)}
                          className="min-h-[36px] px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-indigo-950/70 border border-slate-700 hover:border-indigo-400/70 disabled:opacity-45 text-xs font-chakra flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <span className="font-bold text-white">{oppSp.name}</span>
                          <span className="text-[10px] text-slate-300 tabular-nums">
                            {rec.wins}W-{rec.losses}L
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* ONLINE PVP SECTION */}
            <div className="p-4 bg-gradient-to-br from-indigo-950/80 via-slate-900 to-cyan-950/60 border border-cyan-500/45 rounded-2xl space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
                  <h5 className="font-chakra font-bold text-white text-base">Online PvP Colosseum</h5>
                </div>
                <span className="text-[10px] font-chakra font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200">
                  REAL PLAYERS
                </span>
              </div>

              {!authUser ? (
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="text-xs font-chakra text-slate-300 leading-relaxed">
                    Sign in with Google to challenge friends using a 4-digit Room PIN or search for live online challengers.
                  </div>
                  {onSignInGoogle && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        onSignInGoogle();
                      }}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-chakra font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Sign in with Google</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {onlineError && (
                    <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs font-chakra">
                      {onlineError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Search for Battle */}
                    <div className="p-3.5 rounded-xl bg-slate-950/75 border border-indigo-500/35 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex items-center gap-1.5 font-chakra font-bold text-sm text-indigo-200">
                          <Search className="w-4 h-4 text-indigo-400" />
                          <span>Search for Battle</span>
                        </div>
                        <p className="text-[11px] font-chakra text-slate-400 mt-1">
                          Find an online Tamer currently waiting for a public match, or open a public lobby.
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          disabled={persistentCurrentHp <= 0 || !hasEnoughEnergy || isBusyAction}
                          onClick={handleSearchOnlineBattle}
                          className="w-full min-h-[42px] bg-indigo-500 hover:bg-indigo-400 disabled:opacity-45 text-slate-950 font-chakra text-xs sm:text-sm py-2 rounded-xl font-bold cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Search className="w-4 h-4" />
                          <span>
                            {persistentCurrentHp <= 0
                              ? 'Need HP to Battle'
                              : !hasEnoughEnergy
                              ? `Need ${BATTLE_ENERGY_COST} Energy`
                              : 'Search for Battle'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={persistentCurrentHp <= 0 || !hasEnoughEnergy || isBusyAction}
                          onClick={() => handleHostOnlineRoom('public')}
                          className="w-full py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-45 border border-slate-700 text-indigo-200 font-chakra text-[11px] font-semibold cursor-pointer"
                        >
                          Host Public Match (Wait for Challenger)
                        </button>
                      </div>
                    </div>

                    {/* Private Friend Room with 4-Digit PIN */}
                    <div className="p-3.5 rounded-xl bg-slate-950/75 border border-cyan-500/35 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex items-center gap-1.5 font-chakra font-bold text-sm text-cyan-200">
                          <KeyRound className="w-4 h-4 text-cyan-400" />
                          <span>Friend Room (PIN)</span>
                        </div>
                        <p className="text-[11px] font-chakra text-slate-400 mt-1">
                          Create a 4-digit PIN room for someone you know, or enter their PIN below.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <button
                          type="button"
                          disabled={persistentCurrentHp <= 0 || !hasEnoughEnergy || isBusyAction}
                          onClick={() => handleHostOnlineRoom('private')}
                          className="w-full min-h-[40px] bg-cyan-500 hover:bg-cyan-400 disabled:opacity-45 text-slate-950 font-chakra text-xs sm:text-sm py-2 rounded-xl font-bold cursor-pointer"
                        >
                          {persistentCurrentHp <= 0
                            ? 'Need HP to Battle'
                            : !hasEnoughEnergy
                            ? `Need ${BATTLE_ENERGY_COST} Energy`
                            : 'Create PIN Room'}
                        </button>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            value={pinInput}
                            onChange={(e) => {
                              setOnlineError(null);
                              setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                            }}
                            placeholder="4-digit PIN"
                            aria-label="4-digit room PIN"
                            className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-400 outline-none text-white font-pixel text-xs tracking-widest text-center"
                          />
                          <button
                            type="button"
                            disabled={persistentCurrentHp <= 0 || !hasEnoughEnergy || isBusyAction || pinInput.length !== 4}
                            onClick={handleJoinByPin}
                            className="h-10 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-slate-950 font-chakra font-bold text-xs cursor-pointer shrink-0"
                          >
                            Join
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* MATCHING / SEARCHING STATE */}
        {matchState === 'matching' && (
          <motion.div
            key="colosseum-matching"
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="py-16 flex flex-col items-center justify-center text-center"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
              className="w-14 h-14 rounded-full border-4 border-indigo-500 border-t-transparent mb-4"
            />
            <h4 className="font-chakra font-bold text-white text-xl">
              {battleMode === 'online_pvp'
                ? 'Searching for Online Battles...'
                : battleMode === 'weekly_raid'
                ? 'Entering Weekly Raid Sector...'
                : 'Connecting to Colosseum...'}
            </h4>
            <p className="text-slate-400 text-xs mt-1">
              {battleMode === 'online_pvp'
                ? 'Scanning live Colosseum lobbies for open Tamers...'
                : battleMode === 'weekly_raid'
                ? `${raidTemplate.eventTitle} · ${MAX_RAID_TURNS}-Turn Raid Skirmish`
                : cpuMatchMeta?.isCrossStage && opponentFighter
                ? `${cpuMatchMeta.tierLabel} · Facing ${opponentFighter.name} (${opponentFighter.stage.toUpperCase()})!`
                : 'Pairing against Colosseum challenger...'}
            </p>
            {(battleMode === 'offline_cpu' || battleMode === 'weekly_raid') && cpuMatchMeta && cpuMatchMeta.stageGap >= 1 && opponentFighter && (
              <div className="mt-3 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-300 font-pixel text-[9px] animate-pulse">
                {battleMode === 'weekly_raid'
                  ? `⚠️ WEEKLY RAID BOSS · TIER ${effectiveRaidTier}`
                  : `⚠️ ${opponentFighter.stage.toUpperCase()} STAGE ENCOUNTER!`}
              </div>
            )}
          </motion.div>
        )}

        {/* NO BATTLES FOUND STATE */}
        {matchState === 'no_battles' && (
          <motion.div
            key="colosseum-no-battles"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-4"
          >
            <div className="w-16 h-16 rounded-2xl bg-slate-800/90 border border-slate-700 flex items-center justify-center text-slate-400">
              <Search className="w-8 h-8" />
            </div>
            <div>
              <h4 className="font-chakra font-bold text-white text-2xl">No Battles Found</h4>
              <p className="text-slate-400 text-sm mt-1 max-w-sm">
                No other Tamers are waiting in the public Colosseum right now. Host a public lobby or invite a friend with a PIN!
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 w-full max-w-md pt-1">
              <button
                type="button"
                disabled={persistentCurrentHp <= 0 || !hasEnoughEnergy || isBusyAction}
                onClick={() => handleHostOnlineRoom('public')}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-45 text-slate-950 font-chakra font-bold text-sm cursor-pointer"
              >
                Host Public Battle
              </button>
              <button
                type="button"
                disabled={persistentCurrentHp <= 0 || !hasEnoughEnergy || isBusyAction}
                onClick={handleSearchOnlineBattle}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white font-chakra font-bold text-sm cursor-pointer"
              >
                Search Again
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setBattleMode('offline_cpu');
                  setMatchState('lobby');
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-chakra font-bold text-sm cursor-pointer"
              >
                Back
              </button>
            </div>
          </motion.div>
        )}

        {/* WAITING ROOM STATE (PIN OR PUBLIC LOBBY) */}
        {matchState === 'waiting_room' && (
          <motion.div
            key="colosseum-waiting-room"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="py-10 px-4 flex flex-col items-center justify-center text-center space-y-5"
          >
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-xs font-chakra font-bold">
              <Users className="w-4 h-4" />
              <span>{onlineVisibility === 'private' ? 'PRIVATE PIN BATTLE ROOM' : 'PUBLIC COLOSSEUM LOBBY'}</span>
            </div>

            {onlineVisibility === 'private' && roomCode ? (
              <div className="p-5 rounded-2xl bg-slate-950 border-2 border-cyan-500/60 space-y-3 w-full max-w-sm shadow-xl">
                <div className="text-xs font-chakra text-slate-400 uppercase tracking-wider">
                  Share Room PIN With Friend
                </div>
                <div className="font-pixel text-3xl sm:text-4xl text-cyan-300 tracking-[0.28em] pl-2">
                  {roomCode}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    if (typeof navigator !== 'undefined' && navigator.clipboard) {
                      void navigator.clipboard.writeText(roomCode).catch(() => {});
                    }
                    setCopiedPin(true);
                    window.setTimeout(() => setCopiedPin(false), 1800);
                  }}
                  className="mx-auto px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-cyan-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedPin ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPin ? 'PIN Copied!' : 'Copy PIN'}</span>
                </button>
              </div>
            ) : (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
                className="w-12 h-12 rounded-full border-4 border-cyan-400 border-t-transparent"
              />
            )}

            <div>
              <h4 className="font-chakra font-bold text-white text-xl">
                Waiting for Challenger...
              </h4>
              <p className="text-slate-400 text-xs mt-1 max-w-sm">
                {onlineVisibility === 'private'
                  ? `As soon as your friend enters PIN ${roomCode}, the match begins automatically.`
                  : 'Another Tamer using "Search for Battle" will pair with you automatically.'}
              </p>
              {playerFighter && (
                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-chakra text-slate-300">
                  <span className="text-cyan-300 font-bold">{playerFighter.name}</span>
                  <span>·</span>
                  <span>HP {playerFighter.currentHp}/{playerFighter.maxHp}</span>
                  <span>·</span>
                  <span>{playerFighter.spd} SPD</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleCancelWaitingRoom}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-rose-950/80 hover:border-rose-500/50 border border-slate-700 text-slate-200 font-chakra font-bold text-sm cursor-pointer"
            >
              Cancel Room
            </button>
          </motion.div>
        )}

        {/* BATTLING STATE */}
        {matchState === 'battling' && playerFighter && opponentFighter && (
          <motion.div
            key="colosseum-battling"
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col space-y-3 py-2"
          >
            {battleMode === 'weekly_raid' && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-rose-950/75 border border-rose-500/45 text-xs font-chakra tabular-nums">
                <span className="flex items-center gap-1.5 font-bold text-rose-200">
                  <Skull className="w-3.5 h-3.5 text-rose-400" />
                  <span>{raidTemplate.eventTitle} · Tier {effectiveRaidTier}</span>
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-amber-300 font-bold">
                    Raid DMG: {raidDamageDealt.toLocaleString()}
                  </span>
                  <span className="text-cyan-200 font-semibold">
                    Turns Left: {Math.max(0, MAX_RAID_TURNS - raidPlayerTurnsUsed)}/{MAX_RAID_TURNS}
                  </span>
                </div>
              </div>
            )}

            {isCpuMutatorActive && (
              <div className={`flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-slate-950/90 border ${activeMutator.borderClass} text-xs font-chakra`}>
                <span className={`font-bold flex items-center gap-1.5 ${activeMutator.accentClass}`}>
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Mutator: {activeMutator.name}</span>
                </span>
                <span className="text-slate-300 text-[11px]">
                  {activeMutator.shortRule} (+{activeMutator.bonusBitsPct}% Bits)
                </span>
              </div>
            )}

            {battleMode === 'online_pvp' && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-cyan-500/35 text-xs font-chakra">
                <div className="flex items-center gap-2 text-cyan-200 font-bold">
                  <Globe className="w-3.5 h-3.5 text-cyan-400" />
                  <span>
                    LIVE PVP · {roomCode ? `PIN #${roomCode}` : 'PUBLIC MATCH'}
                  </span>
                </div>
                {!isPlayerTurn && turnIdleSec >= 45 ? (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!authUser || !onlineRoomId || !onlineRole) return;
                      sound.playButton();
                      const res = await claimOnlineTimeoutVictory({
                        roomId: onlineRoomId,
                        myUid: authUser.uid,
                        myRole: onlineRole,
                        myName: playerFighter.name,
                      });
                      if (!res.ok && res.reason) {
                        setOnlineError(res.reason);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer flex items-center gap-1"
                  >
                    <Clock className="w-3 h-3" />
                    <span>Claim Win (Opponent Timed Out)</span>
                  </button>
                ) : !isPlayerTurn ? (
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    Waiting for {opponentFighter.name}... {turnIdleSec > 5 ? `(${turnIdleSec}s)` : ''}
                  </span>
                ) : (
                  <span className="text-[11px] text-emerald-300 font-semibold">
                    Your Turn!
                  </span>
                )}
              </div>
            )}

            {/* Arena Battle Stage */}
            <div
              className={`relative w-full ${
                battleMode === 'weekly_raid'
                  ? 'h-72 sm:h-80 items-end pt-10 pb-3 sm:pb-4'
                  : 'h-56 sm:h-64 items-center p-3.5 sm:p-4'
              } bg-gradient-to-b ${arenaTheme.skyGradient} rounded-2xl border ${arenaTheme.borderClass} px-3.5 sm:px-4 flex justify-between overflow-hidden transition-transform duration-300 [--battle-dash:125px] sm:[--battle-dash:260px] ${
                arenaShake ? 'battle-arena-shake' : ''
              } ${photoFinishFlash ? 'scale-[1.03] ring-2 ring-amber-300/80' : ''}`}
            >
              <ColosseumBackdropArt arena={arenaTheme} />
              <AnimatePresence>
                {photoFinishFlash && (
                  <motion.div
                    initial={{ opacity: 0.9 }}
                    animate={{ opacity: [0.9, 0.25, 0] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                    className={`absolute inset-0 pointer-events-none z-40 flex items-center justify-center ${
                      warpedThisBattle
                        ? 'bg-gradient-to-r from-amber-300/65 via-white/80 to-fuchsia-300/60'
                        : 'bg-amber-200/55'
                    }`}
                  >
                    <span className="font-pixel text-lg sm:text-xl text-slate-950 drop-shadow-[0_2px_0_rgba(255,255,255,0.9)] tracking-widest">
                      {warpedThisBattle ? 'MEGA FINISH!' : 'PHOTO FINISH!'}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              <BattleAttackVfx activeVfx={activeVfx} />

              {/* Tag-Team Assist Guest Entrance */}
              <AnimatePresence>
                {activeAssistFlash && (
                  <motion.div
                    key={`col-assist-${activeAssistFlash.species.id}`}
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

              {/* Expedition Backup Squad indicator during Boss Invasions */}
              {isOutbreakBattle && expeditionBackupSpecies.length > 0 && (
                <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/85 border border-emerald-400/50 backdrop-blur-sm pointer-events-none">
                  <div className="flex items-center -space-x-2">
                    {expeditionBackupSpecies.slice(0, 3).map((sp) => (
                      <div
                        key={`exp-bkp-${sp.id}`}
                        className="w-7 h-7 rounded-full bg-slate-900 border border-emerald-400/60 flex items-center justify-center overflow-hidden"
                      >
                        <DigimonSprite
                          species={sp}
                          action="idle"
                          facing="right"
                          scale={0.34}
                          showMoodIndicator={false}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="font-chakra leading-tight">
                    <div className="text-[10px] font-bold text-emerald-300">Expedition Backup</div>
                    <div className="text-[9px] text-slate-300">
                      {expeditionBackupSpecies.map((s) => s.name).join(' · ')}
                    </div>
                  </div>
                </div>
              )}

              {/* Subtle KO transition vignette before Victory/Defeat summary */}
              <AnimatePresence>
                {koPhase && (
                  <motion.div
                    key="colosseum-ko-vignette"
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

              <div className="absolute top-2 left-1/2 -translate-x-1/2 px-3 py-1 bg-slate-950/90 border border-slate-700 rounded-lg font-chakra text-xs font-semibold text-amber-300 z-20 whitespace-nowrap">
                {koPhase === 'victory'
                  ? `💥 ${opponentFighter.name} fainted!`
                  : koPhase === 'defeat'
                  ? `💥 ${playerFighter.name} fainted!`
                  : isPlayerTurn
                  ? 'Your Turn — Select Command'
                  : `${opponentFighter.name} Acting...`}
              </div>

              {/* Player Fighter Side */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                className={`flex flex-col items-center relative ${playerEffect === 'melee_rush' ? 'z-20' : 'z-10'}`}
              >
                <div className="w-36 sm:w-44 bg-slate-950/90 border border-cyan-500/40 rounded-xl p-2 mb-2 text-xs font-chakra tabular-nums">
                  <div className="flex justify-between items-center text-cyan-200 font-bold gap-1">
                    <span className="truncate">{playerFighter.name}</span>
                    <span className="text-[10px] text-slate-300 shrink-0">
                      {ATTACK_ELEMENT_META[playerFighter.element || 'neutral'].shortLabel} · {getEffectiveSpeed(playerFighter, playerStatus)} SPD
                    </span>
                  </div>
                  <div className="text-[9px] font-chakra font-bold text-amber-300/95 truncate">
                    {getWinStreakTitle(battleStreak.currentStreak)}
                    {battleStreak.currentStreak > 0 ? ` · ${battleStreak.currentStreak}W` : ''}
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-300 mt-0.5 mb-0.5">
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
                    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                        style={{ width: `${((playerFighter.mp ?? 0) / (playerFighter.maxMp || 1)) * 100}%` }}
                      />
                    </div>
                    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                        style={{ width: `${playerFighter.sp}%` }}
                      />
                    </div>
                  </div>
                  {battleMode !== 'online_pvp' && (
                    <div className="mt-1">
                      <div className="flex items-center justify-between text-[9px] font-chakra text-slate-300 mb-0.5 tabular-nums">
                        <span className={crestResonance >= 100 ? 'text-amber-300 font-bold animate-pulse' : ''}>
                          CREST OVERDRIVE
                        </span>
                        <span className={crestResonance >= 100 ? 'text-amber-300 font-bold' : 'text-indigo-300'}>
                          {crestResonance}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-[width] duration-500 ${
                            crestResonance >= 100 ? 'bg-amber-300 shadow-[0_0_8px_#fcd34d]' : 'bg-indigo-400'
                          }`}
                          style={{ width: `${Math.min(100, crestResonance)}%` }}
                        />
                      </div>
                    </div>
                  )}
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
                    scale={battleMode === 'weekly_raid' ? 0.92 : 1.0}
                    auraId={getActivePartnerAura(pet)}
                    isOverclocked={isXOverclockActive(pet)}
                    forceSpriteMode={spriteArtMode}
                    showMoodIndicator={false}
                  />
                  {battleMode === 'online_pvp' && (() => {
                    const oppOnline =
                      onlineRole === 'host' ? onlineRoom?.guestFighter : onlineRoom?.hostFighter;
                    const oppMode =
                      oppOnline?.spriteMode ||
                      (is2DExclusiveSpecies(opponentFighter?.speciesId) ? '2d' : 'hd');
                    if (oppMode === spriteArtMode) return null;
                    return (
                      <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-slate-950/90 border border-cyan-400/50 font-pixel text-[7px] text-cyan-200 pointer-events-none z-20">
                        {spriteArtMode.toUpperCase()}
                      </span>
                    );
                  })()}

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

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 0.55, scale: 1 }}
                transition={{ duration: 0.32, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="hidden sm:flex flex-col items-center self-center z-10"
              >
                <span className="font-chakra font-bold text-xl text-slate-300">VS</span>
                <span className="text-[10px] font-chakra uppercase tracking-wider text-slate-300/80">
                  {arenaTheme.name}
                </span>
              </motion.div>

              {/* Opponent Fighter Side */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                className={`flex flex-col items-center relative ${opponentEffect === 'melee_rush' ? 'z-20' : 'z-10'}`}
              >
                <div className="w-36 sm:w-44 bg-slate-950/90 border border-rose-500/40 rounded-xl p-2 mb-2 text-xs font-chakra tabular-nums">
                  <div className="flex justify-between items-center text-rose-200 font-bold gap-1">
                    <span className="truncate">{opponentFighter.name}</span>
                    <span className="text-[10px] text-slate-300 shrink-0">
                      {ATTACK_ELEMENT_META[opponentFighter.element || 'neutral'].shortLabel} · {getEffectiveSpeed(opponentFighter, opponentStatus)} SPD
                    </span>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-300 mt-0.5 mb-0.5">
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
                    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                        style={{ width: `${((opponentFighter.mp ?? 0) / (opponentFighter.maxMp || 1)) * 100}%` }}
                      />
                    </div>
                    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                        style={{ width: `${opponentFighter.sp}%` }}
                      />
                    </div>
                  </div>
                  {(modBonuses.scannerLevel >= 1 || battleMode === 'weekly_raid' || opponentFighter.stage !== playerFighter.stage || opponentFighter.sp >= 50 || getStatusHudPills(opponentStatus).length > 0 || (pet.rivalRecords?.[opponentFighter.speciesId]?.wins || 0) + (pet.rivalRecords?.[opponentFighter.speciesId]?.losses || 0) > 0) && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {modBonuses.scannerLevel >= 1 && (() => {
                        const radarWeaks = (
                          ['fire', 'nature', 'air', 'ice', 'holy', 'dark', 'hand', 'weapon', 'filth'] as const
                        )
                          .filter((el) => getElementDamageMultiplier(el, opponentFighter.element || 'neutral') > 1)
                          .map((el) => ATTACK_ELEMENT_META[el].shortLabel);
                        const spdDiff = getEffectiveSpeed(playerFighter, playerStatus) - getEffectiveSpeed(opponentFighter, opponentStatus);
                        return (
                          <>
                            <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded border border-cyan-400/60 bg-cyan-950/90 text-cyan-200 text-[9px] font-bold leading-none">
                              <Radio className="w-2.5 h-2.5" />
                              RADAR Lv.{modBonuses.scannerLevel}
                            </span>
                            {radarWeaks.length > 0 && (
                              <span className="px-1 py-0.5 rounded border border-emerald-500/50 bg-emerald-950/85 text-emerald-300 text-[9px] font-bold leading-none">
                                WEAK: {radarWeaks.slice(0, 2).join('/')}
                              </span>
                            )}
                            <span className={`px-1 py-0.5 rounded border text-[9px] font-bold leading-none ${
                              spdDiff >= 0
                                ? 'border-sky-500/45 bg-sky-950/80 text-sky-200'
                                : 'border-orange-500/45 bg-orange-950/80 text-orange-200'
                            }`}>
                              {spdDiff >= 0 ? `OUTSPD +${spdDiff}` : `SLOWER ${spdDiff}`}
                            </span>
                            {modBonuses.scannerLevel >= 2 && (
                              <span className={`px-1 py-0.5 rounded border text-[9px] font-bold leading-none ${
                                opponentFighter.sp >= sigSpCost
                                  ? 'border-rose-400/80 bg-rose-950/90 text-rose-200'
                                  : opponentStatus.charged
                                  ? 'border-amber-400/80 bg-amber-950/90 text-amber-200'
                                  : (opponentFighter.mp ?? 0) >= 24
                                  ? 'border-cyan-500/50 bg-slate-900 text-cyan-300'
                                  : 'border-slate-700 bg-slate-900 text-slate-400'
                              }`}>
                                {opponentFighter.sp >= sigSpCost
                                  ? 'INTENT: SIG'
                                  : opponentStatus.charged
                                  ? 'INTENT: CHARGED'
                                  : (opponentFighter.mp ?? 0) >= 24
                                  ? 'INTENT: TECH'
                                  : 'INTENT: STRIKE'}
                              </span>
                            )}
                            {modBonuses.scannerLevel >= 3 && (
                              <span className="px-1 py-0.5 rounded border border-violet-400/50 bg-violet-950/85 text-violet-200 text-[9px] font-bold leading-none">
                                {opponentFighter.atk}A/{opponentFighter.def}D
                              </span>
                            )}
                          </>
                        );
                      })()}
                      {battleMode === 'weekly_raid' && (
                        <span className="px-1 py-0.5 rounded border border-rose-400/70 bg-rose-950/90 text-rose-200 text-[9px] font-bold leading-none uppercase">
                          RAID BOSS
                        </span>
                      )}
                      {opponentFighter.stage !== playerFighter.stage && (
                        <span
                          className={`px-1 py-0.5 rounded border text-[9px] font-bold leading-none uppercase ${
                            getStageOrderIndex(opponentFighter.stage) > getStageOrderIndex(playerFighter.stage)
                              ? 'border-amber-400/70 bg-amber-950/90 text-amber-200'
                              : 'border-slate-600 bg-slate-900 text-slate-300'
                          }`}
                        >
                          {opponentFighter.stage}
                        </span>
                      )}
                      {opponentFighter.sp >= 50 && modBonuses.scannerLevel < 2 && (
                        <span className="px-1 py-0.5 rounded border border-amber-400/70 bg-amber-950/90 text-amber-300 text-[9px] font-bold leading-none">
                          SIG READY
                        </span>
                      )}
                      {(() => {
                        const rec = pet.rivalRecords?.[opponentFighter.speciesId];
                        if (!rec || rec.wins + rec.losses <= 0) return null;
                        const weakList =
                          modBonuses.scannerLevel >= 1
                            ? []
                            : (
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
                  {battleMode === 'weekly_raid' && (
                    <div
                      aria-hidden="true"
                      className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-32 sm:w-40 h-6 rounded-full bg-rose-600/30 blur-md pointer-events-none"
                    />
                  )}
                  {(() => {
                    const oppOnline =
                      battleMode === 'online_pvp' && onlineRoom
                        ? onlineRole === 'host'
                          ? onlineRoom.guestFighter
                          : onlineRoom.hostFighter
                        : undefined;
                    const oppForcedMode =
                      battleMode === 'online_pvp'
                        ? oppOnline?.spriteMode ||
                          (is2DExclusiveSpecies(opponentFighter.speciesId) ? '2d' : 'hd')
                        : spriteArtMode;
                    const showCrossBadge =
                      battleMode === 'online_pvp' && oppForcedMode !== spriteArtMode;
                    return (
                      <>
                        <DigimonSprite
                          species={DIGIMON_DATABASE[opponentFighter.speciesId]}
                          action={opponentActionAnim}
                          facing="left"
                          scale={battleMode === 'weekly_raid' ? 1.55 : 1.0}
                          forceSpriteMode={oppForcedMode}
                          showMoodIndicator={false}
                        />
                        {showCrossBadge && (
                          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-slate-950/90 border border-amber-400/55 font-pixel text-[7px] text-amber-200 pointer-events-none z-20">
                            {oppForcedMode.toUpperCase()}
                          </span>
                        )}
                      </>
                    );
                  })()}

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

            {(battleMode === 'offline_cpu' || battleMode === 'weekly_raid') && (
              <BattleTimingBar
                event={activeTimingEvent}
                comboStreak={timingComboStreak}
                onResult={handleTimingResult}
              />
            )}

            {/* Equipped Techniques Row (Up to 4 Learned Attacks using MP) */}
            {playerFighter.equippedMoves && playerFighter.equippedMoves.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-chakra text-slate-400 px-0.5 gap-2">
                  <span className="truncate">
                    {primedElement && battleMode !== 'online_pvp'
                      ? `Primed ${ATTACK_ELEMENT_META[primedElement].shortLabel} — Chain: ${
                          getComboFollowupOptions(primedElement)
                            .map((o) => `${ATTACK_ELEMENT_META[o.nextElement].shortLabel} (${o.combo.name})`)
                            .slice(0, 2)
                            .join(' / ') || 'Any combo element'
                        }`
                      : 'Equipped Techniques (1.5x Advantage · 0.75x Resisted)'}
                  </span>
                  <span className="text-cyan-300 font-semibold tabular-nums shrink-0">
                    MP {playerFighter.mp ?? 0}/{playerFighter.maxMp ?? 60}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {playerFighter.equippedMoves.map((move) => {
                    const effectiveCost =
                      battleMode === 'online_pvp' ? move.mpCost : getEffectiveMoveMpCost(move);
                    const hasMp = (playerFighter.mp ?? 0) >= effectiveCost;
                    const mult = getElementDamageMultiplier(
                      move.element,
                      opponentFighter.element || 'neutral'
                    );
                    const elMeta = ATTACK_ELEMENT_META[move.element];
                    const tacticMeta = move.tacticalEffect ? TACTICAL_EFFECT_META[move.tacticalEffect] : null;
                    const primedCombo =
                      battleMode !== 'online_pvp'
                        ? checkElementalChainCombo(primedElement, move.element)
                        : null;
                    return (
                      <button
                        key={move.id}
                        disabled={!isPlayerTurn || Boolean(koPhase) || !hasMp}
                        onClick={() => handleUseLearnedTechnique(move)}
                        className={`min-h-[54px] px-2.5 py-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer active:scale-95 disabled:opacity-40 ${
                          mult > 1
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
                            <span className="text-cyan-300 font-semibold">{effectiveCost}M</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Core Combat Actions */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                disabled={!isPlayerTurn || Boolean(koPhase)}
                onClick={handlePlayerAttack}
                className="min-h-[50px] px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-600 rounded-xl flex flex-col items-center justify-center font-chakra text-sm font-bold text-white cursor-pointer active:scale-95 transition-all"
              >
                <span className="flex items-center gap-1.5">
                  <Swords className="w-4 h-4 text-slate-200" /> Strike
                </span>
                <span className="text-[10px] font-normal text-slate-400">
                  +20 SP · +{8 + (isCpuMutatorActive && activeMutator.id === 'overclock_surge' ? 12 : 0)} MP
                </span>
              </button>

              <button
                disabled={!isPlayerTurn || Boolean(koPhase) || playerFighter.sp < sigSpCost}
                onClick={handlePlayerSpecial}
                className="min-h-[50px] px-3 py-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 border border-amber-300 rounded-xl flex flex-col items-center justify-center font-chakra text-sm font-bold cursor-pointer active:scale-95 transition-all"
              >
                <span className="flex items-center gap-1.5 max-w-full truncate">
                  <Flame className="w-4 h-4 shrink-0" />
                  <span className="truncate">{playerFighter.signatureMove.name}</span>
                </span>
                <span className="text-[10px] font-semibold opacity-80">{sigSpCost} SP Signature</span>
              </button>

              <button
                disabled={!isPlayerTurn || Boolean(koPhase)}
                onClick={handlePlayerDefend}
                className="min-h-[50px] px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-600 rounded-xl flex flex-col items-center justify-center font-chakra text-sm font-bold text-white cursor-pointer active:scale-95 transition-all"
              >
                <span className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-cyan-400" /> Shield
                </span>
                <span className="text-[10px] font-normal text-slate-400">
                  {isCpuMutatorActive && activeMutator.id === 'crystal_aegis'
                    ? 'Shield +10% HP · +12 MP'
                    : '-60% DMG · +12 MP'}
                </span>
              </button>

              <button
                disabled={!isPlayerTurn || Boolean(koPhase)}
                onClick={handlePlayerCharge}
                className="min-h-[50px] px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-600 rounded-xl flex flex-col items-center justify-center font-chakra text-sm font-bold text-white cursor-pointer active:scale-95 transition-all"
              >
                <span className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-400" /> Charge
                </span>
                <span className="text-[10px] font-normal text-slate-400">+35 SP · +18 MP</span>
              </button>
            </div>

            {battleMode !== 'online_pvp' && (() => {
              const odSpec = getCrestOverdriveSpec(playerFighter.crest);
              const odReady = crestResonance >= 100;
              return (
                <button
                  type="button"
                  disabled={!isPlayerTurn || Boolean(koPhase) || !odReady}
                  onClick={handlePlayerCrestOverdrive}
                  className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 font-chakra text-xs font-bold transition-all ${
                    odReady
                      ? 'bg-gradient-to-r from-amber-500/25 via-indigo-500/25 to-amber-500/25 hover:brightness-110 border-amber-400 text-amber-100 shadow-md shadow-amber-500/15 cursor-pointer active:scale-[0.99]'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 opacity-75 cursor-not-allowed'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Sparkles className={`w-4 h-4 shrink-0 ${odReady ? 'text-amber-300 animate-spin' : 'text-indigo-400'}`} />
                    <span className="truncate">
                      Crest Overdrive: {odSpec.name}
                    </span>
                  </span>
                  <span className="text-[11px] font-semibold shrink-0 tabular-nums">
                    {odReady ? 'UNLEASH (100%)' : `${crestResonance}% · ${odSpec.tagline.split('·')[0]}`}
                  </span>
                </button>
              );
            })()}

            {battleMode !== 'online_pvp' && (() => {
              const warpPlan = computeWarpDigivolvePlan(playerFighter.speciesId, pet, crestResonance);
              if (warpPlan.chainLength === 0 && !warpedThisBattle) return null;
              return (
                <button
                  type="button"
                  disabled={!isPlayerTurn || Boolean(koPhase) || warpedThisBattle || !warpPlan.canWarp}
                  onClick={handleWarpDigivolve}
                  title={warpPlan.reason}
                  className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border flex flex-col gap-1 font-chakra text-xs font-bold transition-all ${
                    warpedThisBattle
                      ? 'bg-emerald-950/45 border-emerald-500/45 text-emerald-200 cursor-default'
                      : warpPlan.canWarp
                      ? warpPlan.isMegaWarp
                        ? 'bg-gradient-to-r from-amber-400/30 via-fuchsia-500/25 to-cyan-400/30 hover:brightness-110 border-amber-300 text-amber-100 shadow-lg shadow-amber-500/20 cursor-pointer active:scale-[0.99]'
                        : 'bg-gradient-to-r from-cyan-500/25 to-indigo-500/25 hover:brightness-110 border-cyan-400 text-cyan-100 cursor-pointer active:scale-[0.99]'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 opacity-75 cursor-not-allowed'
                  }`}
                >
                  <div className="w-full flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Zap className={`w-3.5 h-3.5 shrink-0 ${warpPlan.isMegaWarp && !warpedThisBattle ? 'text-amber-300 animate-pulse' : 'text-cyan-300'}`} />
                      <span className="truncate">
                        {warpedThisBattle ? `Warped: ${playerFighter.name} (Battle Only)` : warpPlan.label}
                      </span>
                    </span>
                    <span className="text-[10px] font-semibold shrink-0 tabular-nums opacity-90">
                      {warpedThisBattle ? 'ACTIVE' : `Bond ${warpPlan.bondScore} · ${warpPlan.barPct}%`}
                    </span>
                  </div>
                  {!warpedThisBattle && (
                    <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          warpPlan.isMegaWarp
                            ? 'bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300'
                            : 'bg-gradient-to-r from-cyan-400 to-indigo-400'
                        }`}
                        style={{ width: `${warpPlan.barPct}%` }}
                      />
                    </div>
                  )}
                </button>
              );
            })()}

            {battleMode !== 'online_pvp' && assistSpecies && (() => {
              const stanceSpec = getAssistStanceSpec(pet.companionSystems?.assistStance);
              const affinity = getAssistAffinityInfo(pet, assistSpecies.id);
              return (
                <button
                  type="button"
                  disabled={!isPlayerTurn || Boolean(koPhase) || assistUsedThisBattle}
                  onClick={handleCallAssist}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-cyan-950/75 hover:bg-cyan-900/75 disabled:opacity-40 border border-cyan-400/55 flex items-center justify-between gap-2 font-chakra text-xs font-bold text-cyan-100 cursor-pointer transition-colors"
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
            {battleMode !== 'online_pvp' && directiveMods.blockRecovery ? (
              <div className="px-3 py-2 rounded-xl bg-amber-950/35 border border-amber-500/40 font-chakra text-xs font-semibold text-amber-200 flex items-center justify-between gap-2">
                <span>Ironman Protocol Active: Recovery Disks are locked this battle.</span>
                <span className="text-[11px] text-emerald-300 shrink-0">+55% Bits · +1 Shard</span>
              </div>
            ) : (
              HEAL_ITEM_ORDER.some((t) => getRecoveryStockCount(pet, t) > 0) && (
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
              )
            )}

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

        {/* VICTORY STATE */}
        {matchState === 'victory' && (
          <motion.div
            key="colosseum-victory"
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="relative overflow-hidden py-10 flex flex-col items-center justify-center text-center"
          >
            <PixelConfettiBurst />
            <motion.div
              initial={prefersReducedMotion ? false : { scale: 0.7, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mb-2"
            >
              {battleMode === 'weekly_raid' ? (
                <Skull className="w-16 h-16 text-rose-400" />
              ) : (
                <Trophy className="w-16 h-16 text-amber-400" />
              )}
            </motion.div>

            {battleMode === 'weekly_raid' ? (
              <>
                <h4 className="font-chakra font-bold text-white text-3xl">
                  {raidSummary?.defeatedBoss
                    ? raidSummary.globalBossState
                      ? 'Global Raid Boss Tier Slain!'
                      : 'Weekly Raid Boss Slain!'
                    : 'Raid Skirmish Complete!'}
                </h4>
                <p className="text-slate-300 text-sm mt-1 max-w-md">
                  {syncingGlobalRaid
                    ? 'Syncing your strike to the Global Raid Boss...'
                    : raidSummary?.defeatedBoss
                    ? `${raidTemplate.eventTitle} cleared! The Raid Boss respawned at Tier ${
                        raidSummary.globalBossState?.tier ?? (raidSummary.nextRaid.clears || 1) + 1
                      }.`
                    : `Dealt ${raidDamageDealt.toLocaleString()} damage against ${opponentFighter?.name || 'Raid Boss'}.`}
                </p>
                <div className="bg-slate-950 border border-rose-500/35 rounded-2xl p-4 my-5 flex flex-col items-center gap-3 font-chakra font-bold text-sm tabular-nums w-full max-w-md">
                  <div className="flex flex-wrap items-center justify-center gap-4">
                    <span className="text-rose-300">{raidDamageDealt.toLocaleString()} Run DMG</span>
                    <span className="text-amber-400">+{raidSummary?.bitsRewarded ?? 0} Bits</span>
                    <span className="text-cyan-300">
                      {raidSummary?.globalBossState ? 'Global HP' : 'Boss HP'}:{' '}
                      {(
                        raidSummary?.globalBossState?.remainingHp ??
                        raidSummary?.nextRaid.remainingHp ??
                        effectiveRaidHp
                      ).toLocaleString()}
                      {raidSummary?.globalBossState ? ` (Tier ${raidSummary.globalBossState.tier})` : ''}
                    </span>
                  </div>
                  {raidSummary && raidSummary.newlyClaimedMilestones.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1.5 pt-2 border-t border-slate-800 w-full">
                      {raidSummary.newlyClaimedMilestones.map((m) => (
                        <span
                          key={m.damageThreshold}
                          className="px-2 py-0.5 rounded-lg bg-emerald-950/80 border border-emerald-400/50 text-emerald-200 text-xs"
                        >
                          Unlocked: {m.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {raidSummary?.defeatedBoss && onOpenMemoryCard && species && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        onOpenMemoryCard({
                          id: `mem-raid-${Date.now()}`,
                          kind: 'raid_clear',
                          title: `${raidTemplate.eventTitle} Clear`,
                          subtitle: `Defeated ${opponentFighter?.name || 'Raid Boss'} (Tier ${
                            raidSummary.globalBossState
                              ? Math.max(1, raidSummary.globalBossState.tier - 1)
                              : raidSummary.nextRaid.clears
                          })`,
                          speciesId: species.id,
                          digimonName: pet.nickname || species.name,
                          stage: pet.stage,
                          timestamp: Date.now(),
                          statSummary: `${raidDamageDealt.toLocaleString()} DMG · +${raidSummary.bitsRewarded} Bits`,
                        });
                      }}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-cyan-950/75 border border-cyan-500/45 text-cyan-200 font-chakra font-bold text-sm flex items-center gap-1.5 cursor-pointer"
                    >
                      <Camera className="w-4 h-4 shrink-0" />
                      <span>Memory Card</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleStartWeeklyRaid}
                    disabled={syncingGlobalRaid || Boolean(playerFighter && playerFighter.currentHp <= 0) || !hasEnoughEnergy}
                    className="min-h-[44px] bg-rose-500 hover:bg-rose-400 disabled:opacity-45 text-slate-950 font-chakra text-sm px-5 py-3 rounded-xl font-bold cursor-pointer"
                  >
                    Challenge Again
                  </button>
                  <button
                    type="button"
                    onClick={handleRematch}
                    className="min-h-[44px] bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-chakra text-sm px-5 py-3 rounded-xl font-bold cursor-pointer"
                  >
                    Return to Colosseum
                  </button>
                </div>
              </>
            ) : (
              <>
                <h4 className="font-chakra font-bold text-white text-3xl">Victory Achieved!</h4>
                <p className="text-slate-300 text-sm mt-1 max-w-sm">
                  Your Digimon fought strategically and earned triumphant glory in the Digital Colosseum.
                </p>
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 my-5 flex flex-col items-center gap-3 font-chakra font-bold text-sm tabular-nums">
                  <div className="flex flex-wrap items-center justify-center gap-5">
                    <span className="text-amber-400">+{victoryRewards.bits} Bits</span>
                    <span className="text-cyan-400">+{victoryRewards.dp} DP</span>
                    <span className="text-emerald-400">+1 Battle Win</span>
                    {playerFighter && (
                      <span className="text-slate-200">
                        HP Carried Over: {playerFighter.currentHp}/{playerFighter.maxHp}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-chakra font-bold text-amber-200">
                    {getVictoryQuip(battleStreak.currentStreak, warpedThisBattle)}
                  </div>
                  {victoryStatTags.length > 0 && (
                    <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 border-t border-slate-800 w-full">
                      <span className="text-[11px] font-chakra font-semibold text-slate-400 mr-1">
                        {activeStageGap >= 1 ? '🔥 Upset Stat Yield:' : 'Battle Stat Yield:'}
                      </span>
                      {victoryStatTags.map((tag) => (
                        <span
                          key={tag}
                          className={`px-2 py-0.5 rounded-lg border text-xs font-bold ${
                            activeStageGap >= 1
                              ? 'bg-amber-950/75 border-amber-400/60 text-amber-200'
                              : 'bg-emerald-950/75 border-emerald-500/50 text-emerald-200'
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={handleRematch}
                    disabled={Boolean(playerFighter && playerFighter.currentHp <= 0)}
                    className="min-h-[44px] bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white font-chakra text-sm px-6 py-3 rounded-xl font-bold shadow-lg shadow-indigo-500/30 cursor-pointer"
                  >
                    {battleMode === 'online_pvp' ? 'Back to Colosseum' : 'Battle Another Rival'}
                  </button>
                  {battleMode === 'offline_cpu' && onOpenMemoryCard && species && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        onOpenMemoryCard({
                          id: `mem-col-${Date.now()}`,
                          kind: 'colosseum_streak',
                          title: `Colosseum Win vs ${opponentFighter?.name || 'Rival'}`,
                          subtitle: `${pet.nickname || species.name} triumphed at ${arenaTheme.name}`,
                          speciesId: species.id,
                          digimonName: pet.nickname || species.name,
                          stage: pet.stage,
                          timestamp: Date.now(),
                          statSummary: `Win Streak ${(pet.currentWinStreak ?? 0) + 1} · +${victoryRewards.bits} Bits`,
                        });
                      }}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-cyan-950/75 border border-cyan-500/45 text-cyan-200 font-chakra font-bold text-sm flex items-center gap-1.5 cursor-pointer"
                    >
                      <Camera className="w-4 h-4 shrink-0" />
                      <span>Memory Card</span>
                    </button>
                  )}
                  <button
                    onClick={handleClaimVictory}
                    className="min-h-[44px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-chakra text-sm px-6 py-3 rounded-xl font-bold cursor-pointer"
                  >
                    Claim Spoils &amp; Return
                  </button>
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* DEFEAT STATE */}
        {matchState === 'defeat' && (
          <motion.div
            key="colosseum-defeat"
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="py-10 flex flex-col items-center justify-center text-center"
          >
            {battleMode === 'weekly_raid' ? (
              <>
                <h4 className="font-chakra font-bold text-white text-3xl">Overwhelmed by Raid Boss</h4>
                <p className="text-slate-300 text-sm mt-1 max-w-md">
                  {syncingGlobalRaid
                    ? 'Syncing your damage to the Global Raid Boss...'
                    : `Your ${raidDamageDealt.toLocaleString()} damage still permanently weakened ${opponentFighter?.name || 'the Raid Boss'}!`}
                </p>
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 my-5 font-chakra text-sm text-slate-200 tabular-nums">
                  {raidDamageDealt.toLocaleString()} DMG Recorded · +{raidSummary?.bitsRewarded ?? 0} Bits ·{' '}
                  {raidSummary?.globalBossState ? 'Global HP Left' : 'Boss HP Left'}:{' '}
                  {(
                    raidSummary?.globalBossState?.remainingHp ??
                    raidSummary?.nextRaid.remainingHp ??
                    effectiveRaidHp
                  ).toLocaleString()}
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={handleRematch}
                    className="min-h-[44px] bg-slate-700 hover:bg-slate-600 text-white font-chakra text-sm px-6 py-3 rounded-xl font-bold cursor-pointer"
                  >
                    Return to Colosseum
                  </button>
                </div>
              </>
            ) : (
              <>
                <h4 className="font-chakra font-bold text-white text-3xl">Defeated in Combat</h4>
                <p className="text-slate-400 text-sm mt-1 max-w-sm">
                  {onlineRoom?.finishReason === 'timeout'
                    ? 'You ran out of time on your turn. Return to recover and try again!'
                    : 'Your partner fell in battle! Use Recovery Disks or rest outside battle to regenerate HP.'}
                </p>
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 my-5 font-chakra text-sm text-slate-300 tabular-nums">
                  +{defeatRewards.bits} Consolation Bits · +{defeatRewards.dp} DP · Remaining HP: {playerFighter?.currentHp ?? 0}/{playerFighter?.maxHp ?? persistentMaxHp}
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={handleClaimDefeat}
                    className="min-h-[44px] bg-slate-700 hover:bg-slate-600 text-white font-chakra text-sm px-6 py-3 rounded-xl font-bold cursor-pointer"
                  >
                    Return &amp; Recover
                  </button>
                </div>
              </>
            )}
          </motion.div>
        )}
        </AnimatePresence>
        <CrestFlashOverlay
          visible={Boolean(warpCutscene)}
          crest={warpCutscene?.crest || 'courage'}
          headline={warpCutscene?.headline || 'WARP DIGIVOLVE!'}
          subline={warpCutscene?.subline}
          isMega={warpCutscene?.isMega}
          onComplete={() => setWarpCutscene(null)}
        />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
