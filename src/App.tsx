import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ModalBackContext } from './components/ModalBackContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PetState, 
  DigimonSpecies, 
  DigiEggInfo, 
  FurnitureItem, 
  DigimonStage,
  SpecialItemId,
  AdventureBattleResult,
  BattleHistoryEntry,
  BattleStats,
  TrainingStatKey,
  ShopItemId,
  TamerBondProfile,
  RoomWeatherTheme,
  VisitorGiftReward,
  KeychainCharmId,
  CapsuleRewardResult,
  SpriteMicroMood,
  DigiFarmMissionId,
  DigiMemoryEntry,
  DigiChipId,
  HardwareModId,
  PartnerAuraId,
  RhythmBlitzResult,
  TamerTitleId,
  TamerGuestbookGift,
  BentoRecipeId,
  FirewallBreakerResult,
  ScrapbookCardEntry,
  AssistStanceId,
  BattleDirectiveId,
  CrestMasteryNodeId,
  DigitalFishingResult,
  JukeboxTrackId,
  AncientExcavationResult,
} from './types/digimon';
import {
  appendBondMemory,
  bumpBondScore,
  FoodKind,
  FOOD_LABELS,
  FurnitureTapReward,
  getSpeciesFoodAffinity,
} from './utils/livingCompanion';
import { getTrainingBonusSummary, isTamerBirthdayToday } from './utils/realWorldAwareness';
import { formatStatYieldTags } from './utils/battleMechanics';
import { usePolishPrefs } from './utils/polishPrefs';
import {
  DIGI_EGGS,
  DIGIMON_DATABASE,
  FURNITURE_SHOP,
  resolveValidSpeciesId,
  ROOM_THEMES,
  SPECIAL_ITEMS,
} from './data/digidex';
import {
  BATTLE_TECHNIQUE_CATALOG,
  calculateTrainingOutcome,
  checkMoveEquipEligibility,
  getBaseBattleStatsForSpecies,
  getEffectiveBattleStats,
  getEquippedBattleMoves,
  getLearnedTechniqueIds,
  getOpponentTechniquesForSpecies,
  getStarterTechniqueIdsForSpecies,
  PendulumTrainingOutcome,
} from './data/battleTechniques';
import { DigiviceHUD } from './components/DigiviceHUD';
import {
  PixelMeatIcon,
  PixelSirloinIcon,
  PixelMushroomIcon,
  PixelBerryIcon,
  PixelVitaminIcon,
  PixelPoopIcon,
} from './components/PixelItemIcons';
import { EggSelectionModal } from './components/EggSelectionModal';
import { TrainingArena } from './components/TrainingArena';
import { FoodCatchGame } from './components/FoodCatchGame';
import { ColosseumBattle, WeeklyRaidCompleteSummary } from './components/ColosseumBattle';
import { AdventureModal } from './components/AdventureModal';
import { ADVENTURE_ZONES } from './data/adventureZones';
import { DigiFarmModal } from './components/DigiFarmModal';
import { DigiMemoryModal } from './components/DigiMemoryModal';
import { EvolutionModal } from './components/EvolutionModal';
import { DigiRoom } from './components/DigiRoom';
import { DigidexModal } from './components/DigidexModal';
import { StatsModal } from './components/StatsModal';
import { ShopModal } from './components/ShopModal';
import { TamerRankModal } from './components/TamerRankModal';
import { InventoryModal } from './components/InventoryModal';
import { PwaInstallModal } from './components/PwaInstallModal';
import { NativePipOverlay } from './components/NativePipOverlay';
import { FloatingOverlay, FloatInvasionResult } from './components/FloatingOverlay';
import { DigiChat } from './components/DigiChat';
import { DigimonTalkModal } from './components/DigimonTalkModal';
import {
  digimonVoice,
  resolveDigimonVoiceProfile,
  unlockVoiceAudio,
  VOICE_OVERRIDE_CHANGED_EVENT,
} from './utils/digimonVoice';
import { DigimonGallery } from './components/DigimonGallery';
import { AppUpdateModal } from './components/AppUpdateModal';
import { GridAlignmentModal } from './components/GridAlignmentModal';
import { SettingsModal } from './components/SettingsModal';
import { OledBlackoutOverlay } from './components/OledBlackoutOverlay';
import { FreePlayDigidexModal } from './components/FreePlayDigidexModal';
import { FirstLaunchSetupModal } from './components/FirstLaunchSetupModal';
import {
  SpriteArtMode,
  is2DExclusiveEgg,
  setSpriteArtMode,
  useSpriteArtMode,
} from './utils/classic2dSprites';
import { DailyBountiesModal } from './components/DailyBountiesModal';
import { ReflexSparringGame, ReflexSparringResult } from './components/ReflexSparringGame';
import { DataDashGame, DataDashResult } from './components/DataDashGame';
import { RhythmBlitzGame } from './components/RhythmBlitzGame';
import { FirewallBreakerGame } from './components/FirewallBreakerGame';
import { DigitalLakeFishingGame } from './components/DigitalLakeFishingGame';
import { AncientRuinsExcavationGame } from './components/AncientRuinsExcavationGame';
import { MasteryAndChipsModal } from './components/MasteryAndChipsModal';
import { PartnerDigestModal } from './components/PartnerDigestModal';
import { InfinitySpireModal, InfinitySpireFinishResult } from './components/InfinitySpireModal';
import { GrandPrixModal, GrandPrixFinishResult } from './components/GrandPrixModal';
import { ColosseumTrialsModal, TrialFinishResult } from './components/ColosseumTrialsModal';
import { TamerPlazaModal, GhostSparWinInfo } from './components/TamerPlazaModal';
import {
  GridLayoutPresetId,
  GRID_RATIOS_CHANGED_EVENT,
  getSavedGridPreset,
  hasCustomRowRatios,
} from './utils/petOverlayEngine';
import {
  checkForUpdate,
  UpdateManifest,
  UpdateCheckResult,
  getAutoCheckEnabled,
  markUpdateNotified,
  dismissUpdateVersion,
} from './utils/appUpdater';
import { getHideGalleryButtonPref, syncOverridesToRepository } from './utils/customSpriteManager';
import { Capacitor } from '@capacitor/core';
import { 
  requestOverlayPermission,
  startNativeFloatingOverlay, 
  stopNativeFloatingOverlay,
  departNativeOverlayForBattle,
  getNativeOverlayStatus,
  isNativeOverlayActive,
  onNativeOverlayStateChanged,
  consumeNativeOverlayEvolution,
  consumeNativeOverlayCareActions,
  PedometerStatus,
  getNativePedometerStatus,
  setNativePedometerEnabled,
  consumeNativePendingSteps,
  subscribeNativeSteps,
  subscribeNativePedometerState,
} from './utils/nativeOverlay';
import {
  applyEvolutionToPetState,
  buildNativeOverlayPayload,
  checkEvolutionEligibility,
  computeNaturalEvoTiming,
  formatDurationMs,
  loadUnlockedSpeciesIds,
  recordUnlockedSpeciesId,
  saveUnlockedSpeciesIds,
} from './utils/evolutionEngine';
import {
  BATTLE_ENERGY_COST,
  HEAL_ITEM_SPECS,
  HealItemTier,
  TRAINING_ENERGY_COST,
  VITAMIN_ENERGY_GAIN,
  VITAMIN_OVERUSE_HAPPINESS_PENALTY,
  advanceCareState,
  applySleepDisturbanceToPet,
  applyVitaminDoseToPet,
  clearVitaminHistoryProfile,
  computeFutureCareAlertSchedule,
  evaluateCareNeeds,
  formatEarlyBedtimeLabel,
  getEffectivePetCurrentHp,
  getEffectivePetCurrentMp,
  getHealAmountForTier,
  getRecoveryStockCount,
  getStageBedtimeHour,
  isWithinEarlyOrSleepWindow,
} from './utils/carePacing';
import {
  getCareAlertsEnabled,
  requestCareNotificationPermission,
  sendCareSystemNotification,
  setCareAlertsEnabled,
  syncBackgroundCareAlarms,
} from './utils/careNotifications';
import {
  DayNightPreference,
  DARK_ROOM_THEME_IDS,
  loadDayNightPref,
  resolveNightMode,
  saveDayNightPref,
  saveDaytimeTheme,
  syncRoomThemeForLightCycle,
} from './utils/dayNightCycle';
import {
  computeTamerRankProgress,
  getLifetimeBattlesWon,
  getTamerRankTier,
  isRankRequirementMet,
} from './utils/tamerRank';
import {
  advanceDynamicWeather,
  advanceWeatherHappiness,
  canSpawnWeatherCrystal,
  getRoomFurnitureSynergies,
  getRoomWeatherSpec,
  getWeatherCrystalRewardSpec,
  normalizeRoomWeather,
  rollNextWeatherChangeIntervalMs,
} from './utils/roomWeather';
import {
  advanceDailyBountyState,
  applyDailyBountyClaim,
  ensureTodayDailyBounties,
  getLocalDateKey,
} from './utils/dailyBounties';
import { PixelConfettiBurst } from './components/PixelConfettiBurst';
import { CloudSaveModal, CloudSyncStatus, GoogleGLogo } from './components/CloudSaveModal';
import { extractTamerProfileFacts } from './utils/digimonPersonality';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import {
  areSavesEquivalent,
  cancelPendingGoogleSignIn,
  CloudSaveSnapshot,
  consumeWebRedirectSignIn,
  ensureUserProfileDoc,
  formatCloudErrorMessage,
  getLastSyncedMeta,
  hydrateCloudPetToLocal,
  isStarterUntouchedPet,
  loadCloudSaveDoc,
  savePetToCloud,
  setLastSyncedMeta,
  signInWithGoogleAccount,
  signOutGoogleAccount,
  subscribeToCloudSave,
} from './utils/cloudSave';
import {
  clearLocalSaveCache,
  flushLocalSaves,
  registerLocalSaveLifecycleListeners,
  scheduleLocalSave,
  writeLocalSaveImmediate,
} from './utils/localSaveSync';
import { sound, triggerHaptic } from './utils/audio';
import { battleSoundLibrary, BATTLE_SFX_CHANGED_EVENT } from './utils/battleSoundLibrary';
import { 
  Sparkles, 
  Home, 
  Swords, 
  Dumbbell, 
  BookOpen, 
  MessageSquare, 
  Volume2, 
  VolumeX, 
  Maximize2, 
  RotateCcw,
  Plus,
  Shield,
  Layers,
  Heart,
  Activity,
  ShoppingBag,
  Smartphone,
  Menu,
  X,
  ChevronUp,
  Utensils,
  ExternalLink,
  Download,
  SlidersHorizontal,
  Compass,
  Bell,
  BellOff,
  Moon,
  Sun,
  EyeOff,
  Backpack,
  Award,
  Camera,
  ChefHat,
  Sprout,
  Settings,
  Cloud,
  ScrollText,
  Globe,
  Radio,
  ShieldAlert,
  Anchor,
  Radar,
  ArrowLeft,
  Zap,
  Smile,
  Syringe,
  AlertTriangle,
  Flame,
  Snowflake,
} from 'lucide-react';
import {
  claimAllFarmExpeditions,
  claimFarmExpedition,
  dispatchFarmExpedition,
  isSpeciesOnDigiFarm,
  recallFarmExpeditionWithLoss,
} from './utils/digiFarm';
import {
  DailyMiniGameId,
  getClaimedMiniGamesToday,
  hasClaimedMiniGameToday,
  markMiniGameClaimedToday,
  scaleMiniGameReward,
} from './utils/dailyMiniGameLimits';
import { appendDigiMemory } from './utils/digiMemories';
import {
  applyGlobalRaidDamageTransaction,
  applyRaidRunProgressToPet,
  getWeeklyRaidBossTemplate,
  submitWeeklyRaidScore,
} from './utils/raidAndMutators';
import {
  DIGI_CHIP_MAP,
  TAMER_TITLE_MAP,
  MASTERY_CHALLENGES,
  DismantleRecipe,
  getAvailableChipSlots,
  getMasteryState,
  applyMasteryDelta,
  claimMasteryChallengeOnPet,
  getMaxEquippedAttacksForPet,
  getCombinedCombatBonuses,
  getChipFamilyRoot,
  craftDigiChipOnPet,
  dismantleItemForShardsOnPet,
} from './utils/digiChipsAndMastery';
import {
  JUKEBOX_TRACK_MAP,
  getActiveJukeboxBuffs,
  jukeboxSynth,
} from './utils/jukeboxAudio';
import {
  completeExcavationRunOnPet,
  evaluateAndRecordBattleHighlight,
  getAccountTitleAndDigidexPerks,
  temperRelicOnPet,
} from './utils/tamerWave2Engine';
import {
  isValidHatchTrait,
  rollRandomHatchTrait,
  resolvePetHatchTrait,
} from './utils/hatchTraits';
import { isDigestUnreadToday } from './utils/partnerDigest';
import { publishTamerSnapshot } from './utils/tamerPlaza';
import {
  SKILL_SCROLL_MAP,
  craftSkillScrollOnPet,
  grantSkillScrollOnPet,
  recordMoveProficiencyOnPet,
  useSkillScrollOnPet,
} from './utils/techniqueMastery';
import {
  DIGIVICE_SHELL_SPECS,
  LCD_THEME_SPECS,
  LcdThemeSpec,
  buildNextLegacySparks,
  getActiveBiomeBonus,
  getActiveLcdThemeSpec,
  getLegacyBonusExpMult,
  isLcdThemeUnlocked,
  isShellThemeUnlocked,
} from './utils/legacyAndThemes';
import {
  DigiviceBezelVariant,
  lcdAmbience,
  loadDigiviceBezelVariant,
  loadLcdAmbienceEnabled,
  loadSeenUnlockedLcdIds,
  saveDigiviceBezelVariant,
  saveLcdAmbienceEnabled,
  saveSeenUnlockedLcdIds,
} from './utils/lcdAmbience';
import {
  type DigiviceModelId,
  loadDigiviceModel,
  loadDigiviceModelColors,
  saveDigiviceModel,
  saveDigiviceModelColor,
} from './utils/digiviceModels';
import { DigiviceExtrasModal } from './components/DigiviceExtrasModal';
import { SoundTestModal } from './components/SoundTestModal';
import { CrestFlashOverlay } from './components/CrestFlashOverlay';
import {
  BattleStreakState,
  FavoritesDiscoveryState,
  HandheldScreenPrefs,
  MoodDiaryEntry,
  PendulumChargeState,
  StampCardState,
  StepCounterState,
  TrainingStreakState,
  WarpMilestoneState,
  addPendulumHit,
  addSteps,
  claimTodayStamp,
  consumePendulumCharge,
  ensureTodayDiaryEntry,
  getSpeciesFavorites,
  loadBattleStreak,
  loadFavoritesDiscovery,
  loadMoodDiary,
  loadPedometerEnabled,
  loadPendulumCharge,
  loadSceneJukeboxPins,
  loadScreenPrefs,
  loadStampState,
  loadStepState,
  loadTrainingStreak,
  loadWarpMilestones,
  recordFavoriteDiscovery,
  recordTrainingStreak,
  recordTravelStop,
  savePedometerEnabled,
  saveSceneJukeboxPin,
  saveScreenPrefs,
} from './utils/handheldExtras';
import {
  advancePartnerWish,
  advanceWantedContractsFromBattle,
  appendHallOfFameEntry,
  claimPartnerWishOnPet,
  claimWantedContractOnPet,
  craftOrUnlockAuraOnPet,
  createHallOfFameEntry,
  ensureTodayWantedContracts,
  getActivePartnerAura,
  getHardwareModBonuses,
  purchaseBlackMarketOfferOnPet,
  rerollPartnerWishOnPet,
  upgradeHardwareModOnPet,
} from './utils/companionAddons';
import {
  bumpRaisingHabit,
  buildVirusOutbreak,
  consumeMealBuffBattleCharge,
  cookBentoOnPet,
  deleteScrapbookCardOnPet,
  getEarnedRaisingQuirks,
  getQuirkCombatAndCareBonuses,
  resolveVirusOutbreakVictoryOnPet,
  saveScrapbookCardOnPet,
} from './utils/tamerFeaturesEngine';
import {
  consumeXOverclockBattleCharge,
  getActiveBattleDirectives,
  getAssistStanceSpec,
  getBattleDirectiveModifiers,
  getCrestMasteryBonuses,
  OVERCLOCK_COST,
  recordAssistBondOnPet,
  replyToPostcardOnPet,
  toggleBattleDirectiveOnPet,
  triggerXOverclockOnPet,
  unlockCrestNodeOnPet,
} from './utils/tamerExpansionEngine';

const STORAGE_KEY = 'digipet_vpet_save_v1';
const FIRST_LAUNCH_SETUP_KEY = 'digipet_first_launch_setup_v1';
const FREEPLAY_BACKUP_KEY = 'digipet_freeplay_backup_v1';
const FREEPLAY_ACTIVE_KEY = 'digipet_freeplay_active_v1';

function readInitialFreePlayBootstrap(): {
  active: boolean;
  backupPet: PetState | null;
  activePet: PetState | null;
} {
  try {
    const activeRaw = localStorage.getItem(FREEPLAY_ACTIVE_KEY);
    const backupRaw = localStorage.getItem(FREEPLAY_BACKUP_KEY);
    if (activeRaw && backupRaw) {
      const activeParsed = JSON.parse(activeRaw);
      const backupParsed = JSON.parse(backupRaw);
      if (activeParsed?.currentSpeciesId && DIGIMON_DATABASE[activeParsed.currentSpeciesId]) {
        return {
          active: true,
          backupPet: backupParsed as PetState,
          activePet: activeParsed as PetState,
        };
      }
    }
  } catch {}
  return { active: false, backupPet: null, activePet: null };
}

export default function App() {
  const [polishPrefs] = usePolishPrefs();
  const [dayNightPref, setDayNightPref] = useState<DayNightPreference>(() => loadDayNightPref());
  const [isNightMode, setIsNightMode] = useState<boolean>(() => resolveNightMode(loadDayNightPref()));
  const [bezelVariant, setBezelVariant] = useState<DigiviceBezelVariant>(() => loadDigiviceBezelVariant());
  const [deviceModel, setDeviceModel] = useState<DigiviceModelId>(() => loadDigiviceModel());
  const [deviceModelColors, setDeviceModelColors] = useState<
    Partial<Record<Exclude<DigiviceModelId, 'brick'>, string>>
  >(() => loadDigiviceModelColors());
  const [lcdAmbienceEnabled, setLcdAmbienceEnabled] = useState<boolean>(() => loadLcdAmbienceEnabled());
  const [newlyUnlockedLcd, setNewlyUnlockedLcd] = useState<LcdThemeSpec | null>(null);
  const [isExtrasOpen, setIsExtrasOpen] = useState<boolean>(false);
  const [screenPrefs, setScreenPrefs] = useState<HandheldScreenPrefs>(() => loadScreenPrefs());
  const [stepState, setStepState] = useState<StepCounterState>(() => loadStepState());
  const [pedometerEnabled, setPedometerEnabled] = useState<boolean>(() => loadPedometerEnabled());
  const [pedometerBusy, setPedometerBusy] = useState<boolean>(false);
  const [pedometerStatus, setPedometerStatus] = useState<PedometerStatus | null>(null);
  const lastWebStepShakeRef = useRef<number>(0);
  const [stampState, setStampState] = useState<StampCardState>(() => loadStampState());
  const [diaryEntries, setDiaryEntries] = useState<MoodDiaryEntry[]>(() => loadMoodDiary());
  const [trainingStreak, setTrainingStreak] = useState<TrainingStreakState>(() => loadTrainingStreak());
  const [pendulumState, setPendulumState] = useState<PendulumChargeState>(() => loadPendulumCharge());
  const [warpMilestones, setWarpMilestones] = useState<WarpMilestoneState>(() => loadWarpMilestones());
  const [pendingRivalSpeciesId, setPendingRivalSpeciesId] = useState<string | null>(null);
  const [isSoundTestOpen, setIsSoundTestOpen] = useState<boolean>(false);
  const [bootFlashNonce, setBootFlashNonce] = useState<number>(0);
  const [battleStreak, setBattleStreak] = useState<BattleStreakState>(() => loadBattleStreak());
  const [favoritesDiscovery, setFavoritesDiscovery] = useState<FavoritesDiscoveryState>(() =>
    loadFavoritesDiscovery()
  );
  const [sceneJukeboxPins, setSceneJukeboxPins] = useState<Record<string, JukeboxTrackId | null>>(() =>
    loadSceneJukeboxPins()
  );
  const [evoCrestFlash, setEvoCrestFlash] = useState<{
    crest: string;
    headline: string;
    subline: string;
    isMega: boolean;
  } | null>(null);
  const initialFreePlayRef = useRef<ReturnType<typeof readInitialFreePlayBootstrap> | null>(null);
  if (initialFreePlayRef.current === null) {
    initialFreePlayRef.current = readInitialFreePlayBootstrap();
  }
  const [isFreePlayActive, setIsFreePlayActive] = useState<boolean>(
    () => Boolean(initialFreePlayRef.current?.active)
  );
  const [freePlayBackupPet, setFreePlayBackupPet] = useState<PetState | null>(
    () => initialFreePlayRef.current?.backupPet || null
  );
  const [isFreePlayDigidexOpen, setIsFreePlayDigidexOpen] = useState<boolean>(false);

  // Master Pet State
  const [pet, setPet] = useState<PetState>(() => {
    const initialNight = resolveNightMode(loadDayNightPref());
    if (initialFreePlayRef.current?.active && initialFreePlayRef.current.activePet) {
      const fp = initialFreePlayRef.current.activePet;
      const validSpeciesId = resolveValidSpeciesId(fp.currentSpeciesId);
      const resolvedSpecies = DIGIMON_DATABASE[validSpeciesId];
      return {
        ...fp,
        currentSpeciesId: validSpeciesId,
        stage: fp.stage === 'egg' ? 'egg' : (resolvedSpecies?.stage || fp.stage),
        evolutionLocked: true,
        activeRoomTheme: syncRoomThemeForLightCycle(
          fp.activeRoomTheme || 'file-island',
          initialNight
        ),
        roomWeather: normalizeRoomWeather(fp.roomWeather),
      };
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const validSpeciesId = resolveValidSpeciesId(parsed.currentSpeciesId);
        const resolvedSpecies = DIGIMON_DATABASE[validSpeciesId];
        const seedUnlocked = [
          ...(Array.isArray(parsed.unlockedSpeciesIds) ? parsed.unlockedSpeciesIds : []),
          ...(parsed.stage && parsed.stage !== 'egg' ? [validSpeciesId] : []),
        ];
        const unlockedSpeciesIds = saveUnlockedSpeciesIds(loadUnlockedSpeciesIds(seedUnlocked));
        const syncedTheme = syncRoomThemeForLightCycle(
          parsed.activeRoomTheme || 'file-island',
          initialNight
        );
        return {
          playerName: '',
          effort: 0,
          stageBattlesWon: parsed.battlesWon ?? 0,
          stageBattlesTotal: parsed.battlesTotal ?? 0,
          stageTrainingCount: parsed.trainingCount ?? 0,
          equippedSpecialItem: null,
          ownedSpecialItems: [],
          adventureClearedWave: {},
          battleExp: 0,
          isDead: false,
          neglectTicks: 0,
          sirloinStock: 0,
          mushroomStock: 0,
          berryStock: 0,
          carrotStock: 0,
          broccoliStock: 0,
          bananaStock: 0,
          melonStock: 0,
          fishStock: 0,
          recoverySmallStock: 0,
          recoveryMediumStock: 0,
          recoveryLargeStock: 0,
          recoveryMaxStock: 0,
          rivalRecords: {},
          ...parsed,
          stage: parsed.stage === 'egg' ? 'egg' : (resolvedSpecies?.stage || parsed.stage),
          evolutionLocked:
            (parsed.stage === 'egg' ? 'egg' : (resolvedSpecies?.stage || parsed.stage)) === 'ultimate' &&
            parsed.evolutionLocked &&
            Date.now() - (parsed.stageEnteredAt ?? parsed.birthTimestamp ?? Date.now()) < 72 * 3_600_000
              ? false
              : Boolean(parsed.evolutionLocked),
          currentHp: typeof parsed.currentHp === 'number' ? Math.max(0, Math.round(parsed.currentHp)) : undefined,
          lastHpRegenAt: parsed.lastHpRegenAt || parsed.lastCareCheck || Date.now(),
          currentMp: typeof parsed.currentMp === 'number' ? Math.max(0, Math.round(parsed.currentMp)) : undefined,
          lastMpRegenAt: parsed.lastMpRegenAt || parsed.lastCareCheck || Date.now(),
          lifetimeBattlesWon: Math.max(parsed.lifetimeBattlesWon ?? 0, parsed.battlesWon ?? 0),
          battleHistory: Array.isArray(parsed.battleHistory) ? parsed.battleHistory.slice(0, 10) : [],
          currentWinStreak: typeof parsed.currentWinStreak === 'number' ? Math.max(0, parsed.currentWinStreak) : 0,
          dailyBounties: ensureTodayDailyBounties(parsed.dailyBounties),
          unlockedCharms:
            Array.isArray(parsed.unlockedCharms) && parsed.unlockedCharms.length > 0
              ? parsed.unlockedCharms
              : parsed.stage && parsed.stage !== 'egg'
              ? ['crest', 'egg']
              : ['crest'],
          equippedCharm: parsed.equippedCharm || 'crest',
          capsuleSpins: typeof parsed.capsuleSpins === 'number' ? parsed.capsuleSpins : 0,
          activeRoomTheme: syncedTheme,
          roomWeather: normalizeRoomWeather(parsed.roomWeather),
          lastWeatherHappinessAt: parsed.lastWeatherHappinessAt || parsed.lastCareCheck || Date.now(),
          nextWeatherChangeAt:
            typeof parsed.nextWeatherChangeAt === 'number'
              ? parsed.nextWeatherChangeAt
              : Date.now() + rollNextWeatherChangeIntervalMs(),
          stageEnteredAt: parsed.stageEnteredAt || Date.now(),
          lastHungerDropAt: parsed.lastHungerDropAt || parsed.lastCareCheck || Date.now(),
          lastPoopAt: parsed.lastPoopAt || parsed.lastCareCheck || Date.now(),
          currentSpeciesId: validSpeciesId,
          unlockedSpeciesIds,
        };
      }
    } catch (e) {}

    // Default starting state (Egg 01: Dragon / Fire incubating on Digivice)
    return {
      eggId: 'egg-courage',
      currentSpeciesId: 'botamon',
      stage: 'egg',
      nickname: '',
      playerName: '',
      birthTimestamp: Date.now(),
      stageEnteredAt: Date.now(),
      hunger: 90,
      energy: 100,
      happiness: 100,
      discipline: 60,
      weight: 12,
      strength: 15,
      dpPoints: 20,
      effort: 0,
      isSick: false,
      isSleeping: false,
      lightsOff: false,
      poopCount: 0,
      careMistakes: 0,
      battlesWon: 0,
      battlesTotal: 0,
      lifetimeBattlesWon: 0,
      trainingCount: 0,
      stageBattlesWon: 0,
      stageBattlesTotal: 0,
      stageTrainingCount: 0,
      equippedSpecialItem: null,
      ownedSpecialItems: [],
      digiBits: 150,
      bigMeatStock: 8,
      sirloinStock: 0,
      mushroomStock: 0,
      berryStock: 0,
      carrotStock: 0,
      broccoliStock: 0,
      bananaStock: 0,
      melonStock: 0,
      fishStock: 0,
      recoverySmallStock: 0,
      recoveryMediumStock: 0,
      recoveryLargeStock: 0,
      recoveryMaxStock: 0,
      vitaminStock: 5,
      activeRoomTheme: syncRoomThemeForLightCycle('file-island', initialNight),
      roomWeather: 'sunny',
      lastWeatherHappinessAt: Date.now(),
      nextWeatherChangeAt: Date.now() + rollNextWeatherChangeIntervalMs(),
      placedFurniture: [
        { instanceId: 'init-1', furnitureId: 'meat-grill', x: 28, y: 68 },
        { instanceId: 'init-2', furnitureId: 'cozy-cushion', x: 74, y: 72 },
      ],
      lastCareCheck: Date.now(),
      lastHungerDropAt: Date.now(),
      lastPoopAt: Date.now(),
      lastHpRegenAt: Date.now(),
      evolutionLocked: false,
      isDead: false,
      neglectTicks: 0,
      adventureClearedWave: {},
      battleExp: 0,
      battleHistory: [],
      currentWinStreak: 0,
      rivalRecords: {},
      dailyBounties: ensureTodayDailyBounties(undefined),
      unlockedCharms: ['crest'],
      equippedCharm: 'crest',
      capsuleSpins: 0,
      unlockedSpeciesIds: loadUnlockedSpeciesIds(),
    };
  });

  // Active species & egg info
  const currentSpecies: DigimonSpecies | undefined = DIGIMON_DATABASE[pet.currentSpeciesId];
  const currentEgg: DigiEggInfo = DIGI_EGGS.find((e) => e.id === pet.eggId) || DIGI_EGGS[0];

  // Active UI Views & Modals
  const [isEggModalOpen, setIsEggModalOpen] = useState<boolean>(false);
  const [isTrainingOpen, setIsTrainingOpen] = useState<boolean>(false);
  const [isSparringOpen, setIsSparringOpen] = useState<boolean>(false);
  const [isFoodGameOpen, setIsFoodGameOpen] = useState<boolean>(false);
  const [isColosseumOpen, setIsColosseumOpen] = useState<boolean>(false);
  const [isAdventureOpen, setIsAdventureOpen] = useState<boolean>(false);
  const [isRoomOpen, setIsRoomOpen] = useState<boolean>(false);
  const [isDigidexOpen, setIsDigidexOpen] = useState<boolean>(false);
  const [isStatsOpen, setIsStatsOpen] = useState<boolean>(false);
  const [isShopOpen, setIsShopOpen] = useState<boolean>(false);
  const [isBountiesOpen, setIsBountiesOpen] = useState<boolean>(false);
  const [isTamerRankOpen, setIsTamerRankOpen] = useState<boolean>(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState<boolean>(false);
  const [inventoryInitialTab, setInventoryInitialTab] = useState<'items' | 'kitchen' | 'relics'>('items');
  const [isDigiFarmOpen, setIsDigiFarmOpen] = useState<boolean>(false);
  const [bossInvasionAlert, setBossInvasionAlert] = useState<{
    bossName: string;
    bossSpeciesId: string;
    tierLabel: string;
    rewardBits: number;
    rewardShards: number;
    rewardCores: number;
    expiresAt: number;
  } | null>(null);
  const [bossInvasionSecsLeft, setBossInvasionSecsLeft] = useState<number>(30);
  const appOpenedAtRef = useRef<number>(Date.now());
  const [isMemoriesOpen, setIsMemoriesOpen] = useState<boolean>(false);
  const [activeMemoryPreview, setActiveMemoryPreview] = useState<DigiMemoryEntry | null>(null);
  const [isDataDashOpen, setIsDataDashOpen] = useState<boolean>(false);
  const [isRhythmBlitzOpen, setIsRhythmBlitzOpen] = useState<boolean>(false);
  const [isFirewallBreakerOpen, setIsFirewallBreakerOpen] = useState<boolean>(false);
  const [isFishingOpen, setIsFishingOpen] = useState<boolean>(false);
  const [isExcavationOpen, setIsExcavationOpen] = useState<boolean>(false);
  const [pendingSparLegendId, setPendingSparLegendId] = useState<string | null>(null);
  const [pendingOutbreakBattle, setPendingOutbreakBattle] = useState<boolean>(false);
  const [isMasteryModalOpen, setIsMasteryModalOpen] = useState<boolean>(false);
  const [masteryInitialTab, setMasteryInitialTab] = useState<'chips' | 'lab' | 'mods' | 'crest'>('chips');
  const [isDigestOpen, setIsDigestOpen] = useState<boolean>(false);
  const [isSpireOpen, setIsSpireOpen] = useState<boolean>(false);
  const [isGrandPrixOpen, setIsGrandPrixOpen] = useState<boolean>(false);
  const [isTrialsOpen, setIsTrialsOpen] = useState<boolean>(false);
  const [isPlazaOpen, setIsPlazaOpen] = useState<boolean>(false);
  const [isPwaModalOpen, setIsPwaModalOpen] = useState<boolean>(false);
  const [isNativePipOpen, setIsNativePipOpen] = useState<boolean>(false);
  const [voiceSyncRev, setVoiceSyncRev] = useState<number>(0);
  const spriteArtMode = useSpriteArtMode();
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [isTalkModalOpen, setIsTalkModalOpen] = useState<boolean>(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState<boolean>(false);
  const [isGalleryHidden, setIsGalleryHidden] = useState<boolean>(() => getHideGalleryButtonPref());
  const [isCareSheetOpen, setIsCareSheetOpen] = useState<boolean>(false);
  const [isMoreSheetOpen, setIsMoreSheetOpen] = useState<boolean>(false);
  const [moreSheetCategory, setMoreSheetCategory] = useState<
    'all' | 'battle' | 'partner' | 'social' | 'system'
  >('all');
  const [isGridModalOpen, setIsGridModalOpen] = useState<boolean>(false);
  const [isGridCustom, setIsGridCustom] = useState<boolean>(() => hasCustomRowRatios(getSavedGridPreset()));
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [oledModeEnabled, setOledModeEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('digipet_oled_mode') === 'true';
    } catch {
      return false;
    }
  });
  const [isOledBlackoutOpen, setIsOledBlackoutOpen] = useState<boolean>(false);
  const [isCloudModalOpen, setIsCloudModalOpen] = useState<boolean>(false);
  const [isFirstLaunchSetupOpen, setIsFirstLaunchSetupOpen] = useState<boolean>(() => {
    try {
      const done = localStorage.getItem(FIRST_LAUNCH_SETUP_KEY);
      if (done) return false;
      const hasExistingSave = Boolean(localStorage.getItem(STORAGE_KEY));
      if (hasExistingSave || initialFreePlayRef.current.active) return false;
      return true;
    } catch {
      return false;
    }
  });

  // Automatic modal/screen back-navigation history stack
  const openScreenIds = [
    isExtrasOpen && 'extras',
    isSoundTestOpen && 'soundTest',
    isFreePlayDigidexOpen && 'freePlayDigidex',
    isEggModalOpen && 'egg',
    isTrainingOpen && 'training',
    isSparringOpen && 'sparring',
    isFoodGameOpen && 'foodGame',
    isColosseumOpen && 'colosseum',
    isAdventureOpen && 'adventure',
    isRoomOpen && 'room',
    isDigidexOpen && 'digidex',
    isStatsOpen && 'stats',
    isShopOpen && 'shop',
    isBountiesOpen && 'bounties',
    isTamerRankOpen && 'tamerRank',
    isInventoryOpen && 'inventory',
    isDigiFarmOpen && 'digiFarm',
    isMemoriesOpen && 'memories',
    isDataDashOpen && 'dataDash',
    isRhythmBlitzOpen && 'rhythmBlitz',
    isFirewallBreakerOpen && 'firewallBreaker',
    isFishingOpen && 'fishing',
    isExcavationOpen && 'excavation',
    isMasteryModalOpen && 'mastery',
    isDigestOpen && 'digest',
    isSpireOpen && 'spire',
    isGrandPrixOpen && 'grandPrix',
    isTrialsOpen && 'trials',
    isPlazaOpen && 'plaza',
    isPwaModalOpen && 'pwa',
    isChatOpen && 'chat',
    isTalkModalOpen && 'talk',
    isGalleryOpen && 'gallery',
    isCareSheetOpen && 'care',
    isMoreSheetOpen && 'more',
    isGridModalOpen && 'grid',
    isUpdateModalOpen && 'update',
    isSettingsOpen && 'settings',
    isCloudModalOpen && 'cloud',
  ].filter(Boolean) as string[];

  const openScreenIdsKey = openScreenIds.join('|');
  const openScreenIdsRef = useRef<string[]>(openScreenIds);
  openScreenIdsRef.current = openScreenIds;

  const prevOpenIdsRef = useRef<string[]>(openScreenIds);
  const backStackRef = useRef<string[]>([]);
  const isRestoringBackRef = useRef<boolean>(false);
  const colosseumSubTimerRef = useRef<number | null>(null);

  const screenSettersRef = useRef<Record<string, React.Dispatch<React.SetStateAction<boolean>>>>({
    extras: setIsExtrasOpen,
    soundTest: setIsSoundTestOpen,
    freePlayDigidex: setIsFreePlayDigidexOpen,
    egg: setIsEggModalOpen,
    training: setIsTrainingOpen,
    sparring: setIsSparringOpen,
    foodGame: setIsFoodGameOpen,
    colosseum: setIsColosseumOpen,
    adventure: setIsAdventureOpen,
    room: setIsRoomOpen,
    digidex: setIsDigidexOpen,
    stats: setIsStatsOpen,
    shop: setIsShopOpen,
    bounties: setIsBountiesOpen,
    tamerRank: setIsTamerRankOpen,
    inventory: setIsInventoryOpen,
    digiFarm: setIsDigiFarmOpen,
    memories: setIsMemoriesOpen,
    dataDash: setIsDataDashOpen,
    rhythmBlitz: setIsRhythmBlitzOpen,
    firewallBreaker: setIsFirewallBreakerOpen,
    fishing: setIsFishingOpen,
    excavation: setIsExcavationOpen,
    mastery: setIsMasteryModalOpen,
    digest: setIsDigestOpen,
    spire: setIsSpireOpen,
    grandPrix: setIsGrandPrixOpen,
    trials: setIsTrialsOpen,
    plaza: setIsPlazaOpen,
    pwa: setIsPwaModalOpen,
    chat: setIsChatOpen,
    talk: setIsTalkModalOpen,
    gallery: setIsGalleryOpen,
    care: setIsCareSheetOpen,
    more: setIsMoreSheetOpen,
    grid: setIsGridModalOpen,
    update: setIsUpdateModalOpen,
    settings: setIsSettingsOpen,
    cloud: setIsCloudModalOpen,
  });

  useEffect(() => {
    const prev = prevOpenIdsRef.current;
    const curr = openScreenIdsRef.current;
    prevOpenIdsRef.current = curr;

    if (isRestoringBackRef.current) {
      isRestoringBackRef.current = false;
      return;
    }

    if (curr.length === 0) {
      backStackRef.current = [];
      return;
    }

    const added = curr.filter((id) => !prev.includes(id));
    const removed = prev.filter((id) => !curr.includes(id));

    if (added.length > 0 && removed.length > 0) {
      for (const rem of removed) {
        if (backStackRef.current[backStackRef.current.length - 1] !== rem) {
          backStackRef.current.push(rem);
        }
      }
      if (backStackRef.current.length > 12) {
        backStackRef.current = backStackRef.current.slice(-12);
      }
    }
  }, [openScreenIdsKey]);

  const openColosseumSubMode = useCallback(
    (target: 'adventure' | 'spire' | 'grandPrix' | 'trials') => {
      if (colosseumSubTimerRef.current !== null) {
        window.clearTimeout(colosseumSubTimerRef.current);
        colosseumSubTimerRef.current = null;
      }
      const fromColosseum = openScreenIdsRef.current.includes('colosseum');
      if (fromColosseum) {
        if (backStackRef.current[backStackRef.current.length - 1] !== 'colosseum') {
          backStackRef.current.push('colosseum');
          if (backStackRef.current.length > 12) {
            backStackRef.current = backStackRef.current.slice(-12);
          }
        }
      }
      if (target === 'adventure') {
        setIsAdventureOpen(true);
      } else if (target === 'spire') {
        setIsSpireOpen(true);
      } else if (target === 'grandPrix') {
        setIsGrandPrixOpen(true);
      } else if (target === 'trials') {
        setIsTrialsOpen(true);
      }
      if (fromColosseum) {
        colosseumSubTimerRef.current = window.setTimeout(() => {
          colosseumSubTimerRef.current = null;
          setIsColosseumOpen(false);
        }, 260);
      }
    },
    []
  );

  const handleModalBack = useCallback((closeCurrent?: () => void) => {
    // If a Colosseum -> sub-mode handoff timer is still pending, cancel it so
    // Colosseum stays open underneath instead of vanishing after Back.
    if (colosseumSubTimerRef.current !== null) {
      window.clearTimeout(colosseumSubTimerRef.current);
      colosseumSubTimerRef.current = null;
      if (
        openScreenIdsRef.current.includes('colosseum') &&
        backStackRef.current[backStackRef.current.length - 1] === 'colosseum'
      ) {
        backStackRef.current.pop();
      }
    }
    // If another modal is already open underneath, just close the topmost one.
    if (openScreenIdsRef.current.length > 1) {
      closeCurrent?.();
      return;
    }
    const prevId = backStackRef.current.pop();
    if (prevId && screenSettersRef.current[prevId]) {
      isRestoringBackRef.current = true;
      closeCurrent?.();
      screenSettersRef.current[prevId](true);
    } else {
      closeCurrent?.();
    }
  }, []);

  useEffect(() => {
    const win = window as Window & { __digipetHandleBackButton?: () => boolean };
    win.__digipetHandleBackButton = () => {
      const openIds = openScreenIdsRef.current;
      if (openIds.length === 0) return false;
      const topId = openIds[openIds.length - 1];
      const setter = screenSettersRef.current[topId];
      if (!setter) return false;
      handleModalBack(() => setter(false));
      return true;
    };
    return () => {
      delete win.__digipetHandleBackButton;
    };
  }, [handleModalBack]);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('idle');
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [cloudSnapshot, setCloudSnapshot] = useState<CloudSaveSnapshot | null>(null);
  const [cloudHasConflict, setCloudHasConflict] = useState<boolean>(false);
  const [cloudSyncListenerReady, setCloudSyncListenerReady] = useState<boolean>(false);
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<number | null>(() => {
    const meta = getLastSyncedMeta();
    return meta.clientUpdatedAt > 0 ? meta.clientUpdatedAt : null;
  });
  const [updateManifest, setUpdateManifest] = useState<UpdateManifest | null>(null);
  const [hasUpdateAvailable, setHasUpdateAvailable] = useState<boolean>(false);
  const [isFloatOverlayActive, setIsFloatOverlayActive] = useState<boolean>(false);
  const [isWebFloatActive, setIsWebFloatActive] = useState<boolean>(false);
  const [overlayPermGranted, setOverlayPermGranted] = useState<boolean>(() => !Capacitor.isNativePlatform());
  const [holdFloatHiddenForBattle, setHoldFloatHiddenForBattle] = useState<boolean>(false);
  const [holdFloatLaunchHidden, setHoldFloatLaunchHidden] = useState<boolean>(false);
  const [hudExitAction, setHudExitAction] = useState<{
    type: 'float' | 'training';
    nonce: number;
    bubbleText?: string;
    exitToRight?: boolean;
  } | null>(null);
  const [floatRoomExitTrigger, setFloatRoomExitTrigger] = useState<{
    nonce: number;
    speechText?: string;
  } | null>(null);
  const [celebrationBurst, setCelebrationBurst] = useState<{ key: number; colors?: string[] } | null>(null);
  const pendingFloatLaunchRef = useRef<{ presetId: GridLayoutPresetId; nonce: number } | null>(null);
  const pendingTrainingNonceRef = useRef<number | null>(null);
  const pendingRoomExitNonceRef = useRef<number | null>(null);
  const roomExitSafetyTimerRef = useRef<number | null>(null);
  const exitSafetyTimerRef = useRef<number | null>(null);
  const webPipWindowRef = useRef<Window | null>(null);

  const cloudSyncEnabledRef = useRef<boolean>(false);
  const cloudDocExistsRef = useRef<boolean>(false);
  const cloudSaveInFlightRef = useRef<Promise<boolean> | null>(null);
  const lastWrittenClientAtRef = useRef<number>(0);
  const lastLocalMutationAtRef = useRef<number>(Date.now());
  const lastCloudFingerprintRef = useRef<string>('');
  const dirtyCloudSaveRef = useRef<boolean>(false);
  const isApplyingCloudRef = useRef<boolean>(false);
  const isFreePlayActiveRef = useRef<boolean>(isFreePlayActive);
  isFreePlayActiveRef.current = isFreePlayActive;
  const petRef = useRef<PetState>(pet);
  petRef.current = pet;

  const triggerCelebrationBurst = (colors?: string[]) => {
    const key = Date.now();
    setCelebrationBurst({ key, colors });
    window.setTimeout(() => {
      setCelebrationBurst((cur) => (cur?.key === key ? null : cur));
    }, 1550);
  };

  useEffect(() => {
    const syncGridFlag = () => setIsGridCustom(hasCustomRowRatios(getSavedGridPreset()));
    window.addEventListener(GRID_RATIOS_CHANGED_EVENT, syncGridFlag);
    return () => window.removeEventListener(GRID_RATIOS_CHANGED_EVENT, syncGridFlag);
  }, []);

  useEffect(() => {
    if (isWebFloatActive && (pet.stage === 'egg' || pet.isDead || pet.isFrozen)) {
      setIsWebFloatActive(false);
    }
  }, [isWebFloatActive, pet.stage, pet.isDead, pet.isFrozen]);

  // Day/Night Cycle: auto-evaluate evening hours on resume/focus/minute tick
  const manualThemeOverrideRef = useRef<boolean>(false);
  useEffect(() => {
    const evaluateCycle = () => {
      const nextNight = resolveNightMode(dayNightPref);
      setIsNightMode((prevNight) => {
        if (prevNight !== nextNight) {
          manualThemeOverrideRef.current = false;
        }
        return nextNight;
      });
      if (!manualThemeOverrideRef.current) {
        setPet((prev) => {
          const synced = syncRoomThemeForLightCycle(
            prev.activeRoomTheme || 'file-island',
            nextNight
          );
          return synced !== prev.activeRoomTheme
            ? { ...prev, activeRoomTheme: synced }
            : prev;
        });
      }
    };

    evaluateCycle();
    const timer = window.setInterval(evaluateCycle, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        evaluateCycle();
      }
    };
    window.addEventListener('focus', evaluateCycle);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', evaluateCycle);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [dayNightPref]);

  // Background Auto-Updater check on startup (Native APK builds only — Web app is always up to date)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    if (!getAutoCheckEnabled()) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      checkForUpdate()
        .then((res) => {
          if (cancelled) return;
          if (res.updateAvailable && res.manifest) {
            setUpdateManifest(res.manifest);
            setHasUpdateAvailable(res.shouldShowBanner);
            if (res.shouldNotify) {
              markUpdateNotified(res.manifest.versionName);
              setStatusNotification(`New update v${res.manifest.versionName} available! Tap UPDATE NOW to install.`);
              setTimeout(() => setStatusNotification(null), 5000);
            }
          } else {
            setHasUpdateAvailable(false);
          }
        })
        .catch(() => {});
    }, 2400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  // Listen for hide gallery button preference changes
  useEffect(() => {
    const handleVisChange = (e: any) => {
      if (typeof e.detail?.hide === 'boolean') {
        setIsGalleryHidden(e.detail.hide);
      }
    };
    window.addEventListener('digipet-gallery-visibility-changed', handleVisChange);
    return () => window.removeEventListener('digipet-gallery-visibility-changed', handleVisChange);
  }, []);

  // Global keyboard shortcut ('G') to open Sprite Studio
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      if (e.key === 'g' || e.key === 'G') {
        setIsGalleryOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Automatically flush any browser-calibrated sprite fixes to repository files on disk
  useEffect(() => {
    syncOverridesToRepository(true).catch(() => {});
  }, []);

  // Evolution & Egg Hatching Transition State
  const [isEvolutionModalOpen, setIsEvolutionModalOpen] = useState<boolean>(false);
  const [prevEvoSpecies, setPrevEvoSpecies] = useState<DigimonSpecies | undefined>(undefined);
  const [nextEvoSpecies, setNextEvoSpecies] = useState<DigimonSpecies>(DIGIMON_DATABASE['agumon']);
  const [isHatchingEgg, setIsHatchingEgg] = useState<boolean>(false);
  const eggHatchInProgressRef = useRef<boolean>(false);

  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());
  const [battleSfxEnabled, setBattleSfxEnabled] = useState<boolean>(() => battleSoundLibrary.isEnabled());
  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(() => getCareAlertsEnabled());

  useEffect(() => {
    const onBattleSfxChanged = (e: Event) => {
      const custom = e as CustomEvent<{ enabled?: boolean }>;
      if (typeof custom.detail?.enabled === 'boolean') {
        setBattleSfxEnabled(custom.detail.enabled);
      } else {
        setBattleSfxEnabled(battleSoundLibrary.isEnabled());
      }
    };
    const onMasterSoundChanged = (e: Event) => {
      const custom = e as CustomEvent<{ muted?: boolean }>;
      if (typeof custom.detail?.muted === 'boolean') {
        setIsMuted(custom.detail.muted);
      } else {
        setIsMuted(sound.getMuted());
      }
    };
    window.addEventListener(BATTLE_SFX_CHANGED_EVENT, onBattleSfxChanged);
    window.addEventListener('digipet-master-sound-changed', onMasterSoundChanged);
    return () => {
      window.removeEventListener(BATTLE_SFX_CHANGED_EVENT, onBattleSfxChanged);
      window.removeEventListener('digipet-master-sound-changed', onMasterSoundChanged);
    };
  }, []);
  const [statusNotification, setStatusNotification] = useState<string | null>(null);
  const [hudAction, setHudAction] = useState<{
    pose: 'standing' | 'eating' | 'happy' | 'flushing';
    nonce: number;
    eatItem?: 'meat' | 'vitamin' | 'sirloin' | 'mushroom' | 'berry' | 'carrot' | 'broccoli' | 'banana' | 'melon' | 'fish';
    microMood?: SpriteMicroMood;
    speech?: string;
  } | null>(null);
  const [refusedFood, setRefusedFood] = useState<{ food: FoodKind; refusedAt: number } | null>(null);

  // Android Safe Area & Status Bar Clearance Custom Offset
  const [extraTopPad, setExtraTopPad] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('digipet_top_pad_offset') || '0', 10);
    } catch {
      return 0;
    }
  });

  const toggleExtraTopPad = () => {
    sound.playButton();
    const next = extraTopPad === 0 ? 14 : extraTopPad === 14 ? 28 : 0;
    setExtraTopPad(next);
    try {
      localStorage.setItem('digipet_top_pad_offset', next.toString());
    } catch {}
    setStatusNotification(
      next === 0
        ? 'Status bar clearance: Standard Android (44px)'
        : `Status bar clearance: Extended (+${next}px safe padding)`
    );
    setTimeout(() => setStatusNotification(null), 3000);
  };

  // Top-bar OVER APPS button acts as a direct ON/OFF toggle; full float menu lives in Settings
  const handleLaunchFloatOverApps = async () => {
    sound.playButton();
    try {
      if (pendingFloatLaunchRef.current || pendingTrainingNonceRef.current) return;

      if (Capacitor.isNativePlatform()) {
        const status = await getNativeOverlayStatus();
        setOverlayPermGranted(status.permissionGranted);

        if (status.active || isFloatOverlayActive || holdFloatHiddenForBattle) {
          await stopNativeFloatingOverlay();
          setIsFloatOverlayActive(false);
          setHoldFloatHiddenForBattle(false);
          setHoldFloatLaunchHidden(false);
          return;
        }

        if (!requireAliveAndHatched()) return;

        if (!status.permissionGranted) {
          await requestOverlayPermission();
          showNotification('Enable "Display over other apps", then tap FLOAT again.');
          return;
        }

        handleLaunchFloatWithTransition(getSavedGridPreset());
        return;
      }

      // PC / Web: toggle interactive screen float or close active Desktop PiP window
      if (isWebFloatActive || isFloatOverlayActive) {
        if (webPipWindowRef.current) {
          try {
            webPipWindowRef.current.close();
          } catch {}
          webPipWindowRef.current = null;
        }
        if (typeof document !== 'undefined' && document.pictureInPictureElement) {
          await document.exitPictureInPicture().catch(() => {});
        }
        setIsWebFloatActive(false);
        setIsFloatOverlayActive(false);
        return;
      }

      if (!requireAliveAndHatched()) return;
      setIsWebFloatActive(true);
    } catch (err: any) {
      console.error('handleLaunchFloatOverApps error:', err);
      showNotification('Unable to toggle floating companion.');
    }
  };

  // Register lifecycle listeners so pending local saves flush synchronously on hide/unload
  const lowPriorityLocalSaveRef = useRef<boolean>(false);
  useEffect(() => registerLocalSaveLifecycleListeners(), []);

  // Debounced, idle-scheduled localStorage save (isolated while Free-Play Sandbox is active)
  useEffect(() => {
    const targetKey = isFreePlayActive ? FREEPLAY_ACTIVE_KEY : STORAGE_KEY;
    const isIdleTick = lowPriorityLocalSaveRef.current;
    lowPriorityLocalSaveRef.current = false;
    scheduleLocalSave(
      targetKey,
      pet,
      isIdleTick ? { debounceMs: 5000, maxWaitMs: 15000 } : undefined
    );
  }, [pet, isFreePlayActive]);

  const buildCloudSaveFingerprint = (p: PetState) =>
    JSON.stringify({
      eggId: p.eggId,
      currentSpeciesId: p.currentSpeciesId,
      stage: p.stage,
      nickname: p.nickname,
      playerName: p.playerName,
      tamerProfile: p.tamerProfile,
      birthTimestamp: p.birthTimestamp,
      hunger: Math.round(p.hunger),
      energy: Math.round(p.energy),
      happiness: Math.round(p.happiness),
      discipline: Math.round(p.discipline),
      weight: p.weight,
      strength: p.strength,
      dpPoints: p.dpPoints,
      effort: p.effort,
      isSick: p.isSick,
      isSleeping: p.isSleeping,
      lightsOff: p.lightsOff,
      poopCount: p.poopCount,
      careMistakes: p.careMistakes,
      battlesWon: p.battlesWon,
      battlesTotal: p.battlesTotal,
      lifetimeBattlesWon: p.lifetimeBattlesWon,
      trainingCount: p.trainingCount,
      stageBattlesWon: p.stageBattlesWon,
      stageBattlesTotal: p.stageBattlesTotal,
      stageTrainingCount: p.stageTrainingCount,
      equippedSpecialItem: p.equippedSpecialItem,
      ownedSpecialItems: p.ownedSpecialItems,
      digiBits: p.digiBits,
      bigMeatStock: p.bigMeatStock,
      sirloinStock: p.sirloinStock,
      mushroomStock: p.mushroomStock,
      berryStock: p.berryStock,
      lastFedFood: p.lastFedFood,
      vitaminStock: p.vitaminStock,
      recoverySmallStock: p.recoverySmallStock,
      recoveryMediumStock: p.recoveryMediumStock,
      recoveryLargeStock: p.recoveryLargeStock,
      recoveryMaxStock: p.recoveryMaxStock,
      activeRoomTheme: p.activeRoomTheme,
      roomWeather: p.roomWeather,
      placedFurniture: p.placedFurniture,
      evolutionLocked: p.evolutionLocked,
      isDead: p.isDead,
      isFrozen: p.isFrozen,
      adventureClearedWave: p.adventureClearedWave,
      battleExp: p.battleExp,
      unlockedSpeciesIds: p.unlockedSpeciesIds,
      battleStats: p.battleStats,
      currentHp: p.currentHp,
      currentMp: p.currentMp,
      learnedAttackIds: p.learnedAttackIds,
      equippedAttackIds: p.equippedAttackIds,
      currentWinStreak: p.currentWinStreak,
      rivalRecords: p.rivalRecords,
      dailyBounties: p.dailyBounties,
      unlockedCharms: p.unlockedCharms,
      equippedCharm: p.equippedCharm,
      capsuleSpins: p.capsuleSpins,
      companionSystems: p.companionSystems,
      dayNightPref,
      alertsEnabled,
      battleSfxEnabled,
    });

  const applyCloudSnapshotToDevice = (snap: CloudSaveSnapshot, uid: string) => {
    isApplyingCloudRef.current = true;
    const prefs = snap.preferences;
    if (prefs) {
      if (prefs.dayNightPref === 'auto' || prefs.dayNightPref === 'day' || prefs.dayNightPref === 'night') {
        setDayNightPref(prefs.dayNightPref);
        saveDayNightPref(prefs.dayNightPref);
        setIsNightMode(resolveNightMode(prefs.dayNightPref));
      }
      if (prefs.savedDaytimeTheme) {
        saveDaytimeTheme(prefs.savedDaytimeTheme);
      }
      if (typeof prefs.alertsEnabled === 'boolean') {
        setAlertsEnabled(prefs.alertsEnabled);
        setCareAlertsEnabled(prefs.alertsEnabled);
      }
      if (typeof prefs.battleSfxEnabled === 'boolean') {
        setBattleSfxEnabled(prefs.battleSfxEnabled);
        battleSoundLibrary.setEnabled(prefs.battleSfxEnabled);
      }
    }
    const nextNight = prefs ? resolveNightMode(prefs.dayNightPref) : isNightMode;
    const hydrated = hydrateCloudPetToLocal(snap.pet, nextNight);
    lastCloudFingerprintRef.current = buildCloudSaveFingerprint(hydrated);
    lastWrittenClientAtRef.current = snap.clientUpdatedAt || Date.now();
    dirtyCloudSaveRef.current = false;
    setPet(hydrated);
    writeLocalSaveImmediate(STORAGE_KEY, hydrated);
    const syncTs = snap.serverUpdatedAtMs || snap.clientUpdatedAt || Date.now();
    setLastCloudSyncAt(syncTs);
    setLastSyncedMeta(uid, snap.clientUpdatedAt || syncTs);
    window.setTimeout(() => {
      isApplyingCloudRef.current = false;
    }, 300);
  };

  const performCloudSave = async (uid: string, overridePet?: PetState): Promise<boolean> => {
    if (isFreePlayActiveRef.current && !overridePet) {
      return false;
    }
    if (cloudSaveInFlightRef.current) {
      try {
        await cloudSaveInFlightRef.current;
      } catch {}
      if (!overridePet && !dirtyCloudSaveRef.current) {
        return true;
      }
    }

    const runSave = async (): Promise<boolean> => {
      const targetPet = overridePet || petRef.current;
      const targetFingerprint = buildCloudSaveFingerprint(targetPet);
      const nextClientAt = Math.round(Math.max(Date.now(), lastWrittenClientAtRef.current + 1));
      setCloudSyncStatus('syncing');
      setCloudSyncError(null);
      try {
        const res = await savePetToCloud(
          uid,
          {
            clientUpdatedAt: nextClientAt,
            unlockedSpeciesIds: targetPet.unlockedSpeciesIds || loadUnlockedSpeciesIds(),
            preferences: {
              dayNightPref,
              savedDaytimeTheme: targetPet.activeRoomTheme || 'file-island',
              alertsEnabled,
              battleSfxEnabled,
            },
            pet: targetPet,
          },
          cloudDocExistsRef.current
        );
        cloudDocExistsRef.current = true;
        lastWrittenClientAtRef.current = res.clientUpdatedAt;
        lastCloudFingerprintRef.current = targetFingerprint;
        if (!overridePet) {
          dirtyCloudSaveRef.current = buildCloudSaveFingerprint(petRef.current) !== targetFingerprint;
        }
        setLastCloudSyncAt(res.clientUpdatedAt);
        setCloudSyncStatus('synced');
        return true;
      } catch (err) {
        setCloudSyncStatus('error');
        setCloudSyncError(formatCloudErrorMessage(err));
        return false;
      }
    };

    const promise = runSave();
    cloudSaveInFlightRef.current = promise;
    try {
      return await promise;
    } finally {
      if (cloudSaveInFlightRef.current === promise) {
        cloudSaveInFlightRef.current = null;
      }
    }
  };

  // Firebase Google Auth listener & initial cloud sync handshake
  useEffect(() => {
    let cancelled = false;
    void consumeWebRedirectSignIn();
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (cancelled) return;
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        cloudSyncEnabledRef.current = false;
        cloudDocExistsRef.current = false;
        setCloudSyncListenerReady(false);
        setCloudSnapshot(null);
        setCloudHasConflict(false);
        setCloudSyncStatus('idle');
        setCloudSyncError(null);
        return;
      }

      setCloudSyncStatus('syncing');
      setCloudSyncError(null);
      try {
        await ensureUserProfileDoc(user);
        const existingCloud = await loadCloudSaveDoc(user.uid);
        if (cancelled) return;

        if (isFreePlayActiveRef.current) {
          cloudDocExistsRef.current = Boolean(existingCloud.exists && existingCloud.data);
          if (existingCloud.data) setCloudSnapshot(existingCloud.data);
          cloudSyncEnabledRef.current = false;
          setCloudHasConflict(false);
          setCloudSyncStatus('idle');
          setCloudSyncListenerReady(true);
          return;
        }

        if (!existingCloud.exists || !existingCloud.data) {
          cloudDocExistsRef.current = false;
          cloudSyncEnabledRef.current = true;
          setCloudHasConflict(false);
          const ok = await performCloudSave(user.uid);
          if (ok) {
            showNotification('☁️ Signed in with Google & backed up your Digimon!');
          }
          setCloudSyncListenerReady(true);
        } else {
          cloudDocExistsRef.current = true;
          setCloudSnapshot(existingCloud.data);
          const localPet = petRef.current;
          const localUnlocked = localPet.unlockedSpeciesIds || [];
          const syncedMeta = getLastSyncedMeta();
          const sameDeviceSync =
            syncedMeta.uid === user.uid &&
            syncedMeta.clientUpdatedAt >= existingCloud.data.clientUpdatedAt;

          if (isStarterUntouchedPet(localPet, localUnlocked)) {
            applyCloudSnapshotToDevice(existingCloud.data, user.uid);
            cloudSyncEnabledRef.current = true;
            setCloudHasConflict(false);
            setCloudSyncStatus('synced');
            setCloudSyncListenerReady(true);
            showNotification('☁️ Loaded your saved Digimon from Google Cloud!');
          } else if (areSavesEquivalent(localPet, existingCloud.data.pet) || sameDeviceSync) {
            cloudSyncEnabledRef.current = true;
            setCloudHasConflict(false);
            setCloudSyncStatus('synced');
            setCloudSyncListenerReady(true);
            if (!areSavesEquivalent(localPet, existingCloud.data.pet)) {
              await performCloudSave(user.uid);
            }
          } else {
            cloudSyncEnabledRef.current = false;
            setCloudHasConflict(true);
            setCloudSyncStatus('conflict');
            setCloudSyncListenerReady(true);
            setIsCloudModalOpen(true);
          }
        }
      } catch (err) {
        if (cancelled) return;
        setCloudSyncStatus('error');
        setCloudSyncError(formatCloudErrorMessage(err));
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  // Live Firestore listener (only attached when authenticated & profile ready)
  useEffect(() => {
    if (!authUser || !cloudSyncListenerReady) return;
    const unsub = subscribeToCloudSave(
      authUser.uid,
      (snap, fromPendingWrites) => {
        if (!snap) return;
        setCloudSnapshot(snap);
        cloudDocExistsRef.current = true;
        if (fromPendingWrites) return;
        if (
          !isFreePlayActiveRef.current &&
          cloudSyncEnabledRef.current &&
          !cloudHasConflict &&
          snap.clientUpdatedAt > lastWrittenClientAtRef.current &&
          snap.clientUpdatedAt > lastLocalMutationAtRef.current + 1500 &&
          !areSavesEquivalent(petRef.current, snap.pet)
        ) {
          applyCloudSnapshotToDevice(snap, authUser.uid);
          setCloudSyncStatus('synced');
        }
      },
      (err) => {
        setCloudSyncStatus('error');
        setCloudSyncError(formatCloudErrorMessage(err));
      }
    );
    return () => unsub();
  }, [authUser, cloudSyncListenerReady, cloudHasConflict]);

  // Debounced Cloud Auto-Save whenever meaningful gameplay state or preferences change
  useEffect(() => {
    if (
      isFreePlayActive ||
      !authUser ||
      !cloudSyncEnabledRef.current ||
      cloudHasConflict ||
      isApplyingCloudRef.current
    ) {
      return;
    }
    const nextFingerprint = buildCloudSaveFingerprint(pet);
    if (nextFingerprint === lastCloudFingerprintRef.current) {
      return;
    }
    lastLocalMutationAtRef.current = Date.now();
    dirtyCloudSaveRef.current = true;

    const timer = window.setTimeout(() => {
      if (
        !isFreePlayActiveRef.current &&
        authUser &&
        cloudSyncEnabledRef.current &&
        !cloudHasConflict &&
        dirtyCloudSaveRef.current
      ) {
        void performCloudSave(authUser.uid);
      }
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [pet, dayNightPref, alertsEnabled, battleSfxEnabled, authUser, cloudHasConflict, isFreePlayActive]);

  // Flush any pending cloud save when the app moves to background
  useEffect(() => {
    const onHiddenFlush = () => {
      if (
        !isFreePlayActiveRef.current &&
        document.visibilityState === 'hidden' &&
        authUser &&
        cloudSyncEnabledRef.current &&
        !cloudHasConflict &&
        dirtyCloudSaveRef.current
      ) {
        void performCloudSave(authUser.uid);
      }
    };
    document.addEventListener('visibilitychange', onHiddenFlush);
    return () => document.removeEventListener('visibilitychange', onHiddenFlush);
  }, [authUser, cloudHasConflict]);

  const handleSignInGoogle = async () => {
    setIsSigningIn(true);
    setCloudSyncError(null);
    try {
      await signInWithGoogleAccount();
    } catch (err) {
      setCloudSyncError(formatCloudErrorMessage(err));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleCancelSignInGoogle = () => {
    cancelPendingGoogleSignIn();
    setIsSigningIn(false);
  };

  const handleSignOutGoogle = async () => {
    try {
      if (
        !isFreePlayActiveRef.current &&
        authUser &&
        cloudSyncEnabledRef.current &&
        !cloudHasConflict &&
        dirtyCloudSaveRef.current
      ) {
        await performCloudSave(authUser.uid);
      }
      await signOutGoogleAccount();
      showNotification('Signed out of Google Cloud Save (local save kept on device).');
    } catch (err) {
      setCloudSyncError(formatCloudErrorMessage(err));
    }
  };

  const handleSaveNowToCloud = async () => {
    if (!authUser) return;
    if (isFreePlayActiveRef.current) {
      showNotification('Exit Free Play or make it permanent in Settings before syncing to Cloud.');
      return;
    }
    const ok = await performCloudSave(authUser.uid);
    if (ok) {
      if (!cloudHasConflict) {
        cloudSyncEnabledRef.current = true;
        setCloudSyncListenerReady(true);
      }
      showNotification('☁️ Saved Digimon progress to Google Cloud!');
    }
  };

  const handleRestoreFromCloud = async () => {
    if (!authUser || !cloudSnapshot) return;
    if (isFreePlayActiveRef.current) {
      showNotification('Exit Free Play first before restoring a Cloud Save.');
      return;
    }
    applyCloudSnapshotToDevice(cloudSnapshot, authUser.uid);
    setCloudSyncStatus('synced');
    showNotification('☁️ Restored your Digimon save from Google Cloud!');
  };

  const handleResolveUseCloud = () => {
    if (!authUser || !cloudSnapshot) return;
    if (isFreePlayActiveRef.current) {
      showNotification('Exit Free Play first before loading a Cloud Save.');
      return;
    }
    applyCloudSnapshotToDevice(cloudSnapshot, authUser.uid);
    cloudSyncEnabledRef.current = true;
    setCloudHasConflict(false);
    setCloudSyncStatus('synced');
    setIsCloudModalOpen(false);
    showNotification('☁️ Loaded your Google Cloud save onto this device!');
  };

  const handleResolveKeepLocal = async () => {
    if (!authUser) return;
    if (isFreePlayActiveRef.current) {
      showNotification('Exit Free Play or make it permanent before saving to Cloud.');
      return;
    }
    cloudSyncEnabledRef.current = true;
    setCloudHasConflict(false);
    const ok = await performCloudSave(authUser.uid);
    if (ok) {
      setIsCloudModalOpen(false);
      showNotification('☁️ Saved this device’s Digimon to Google Cloud!');
    }
  };

  // Stage-accurate Virtual Pet Care Loop (Hunger, Toilet, 10m Care Grace, Dynamic Weather & Death)
  const lastStepEventsRef = useRef<ReturnType<typeof advanceCareState>['events'] | null>(null);
  const lastNotifiedWeatherRef = useRef<RoomWeatherTheme>(normalizeRoomWeather(pet.roomWeather));
  useEffect(() => {
    const runCareTick = () => {
      const now = Date.now();
      setPet((prev) => {
        const effBattleStats = getEffectiveBattleStats(
          prev,
          DIGIMON_DATABASE[prev.currentSpeciesId]
        );
        const effectiveMaxHp = effBattleStats.maxHp;
        const effectiveMaxMp = effBattleStats.maxMp;
        const { regenMult } = getRoomFurnitureSynergies(prev.placedFurniture);
        const modRegenMult = getHardwareModBonuses(prev).regenMult;
        const quirkRegenMult = getQuirkCombatAndCareBonuses(prev).regenMult;
        const jukeboxRegenMult = getActiveJukeboxBuffs(prev).restRegenMult;
        const res = advanceCareState(
          prev,
          now,
          effectiveMaxHp,
          regenMult * modRegenMult * quirkRegenMult * jukeboxRegenMult,
          effectiveMaxMp
        );
        lastStepEventsRef.current = res.events;
        const weatherStep = advanceDynamicWeather(res.nextPet, now);
        const finalPet = advanceWeatherHappiness(weatherStep.nextPet, now);
        const nothingVisibleChanged =
          finalPet.hunger === prev.hunger &&
          finalPet.energy === prev.energy &&
          finalPet.currentHp === prev.currentHp &&
          finalPet.currentMp === prev.currentMp &&
          finalPet.poopCount === prev.poopCount &&
          finalPet.happiness === prev.happiness &&
          finalPet.discipline === prev.discipline &&
          finalPet.isSick === prev.isSick &&
          finalPet.lightsOff === prev.lightsOff &&
          finalPet.isSleeping === prev.isSleeping &&
          finalPet.careMistakes === prev.careMistakes &&
          finalPet.roomWeather === prev.roomWeather &&
          finalPet.isDead === prev.isDead &&
          finalPet.careCallStartedAt === prev.careCallStartedAt &&
          finalPet.sleepCallStartedAt === prev.sleepCallStartedAt &&
          finalPet.companionSystems === prev.companionSystems;
        lowPriorityLocalSaveRef.current = nothingVisibleChanged;
        return finalPet;
      });
    };

    runCareTick();
    const careInterval = setInterval(runCareTick, 15000);
    const onVisibilityCareSync = () => {
      runCareTick();
    };
    document.addEventListener('visibilitychange', onVisibilityCareSync);
    return () => {
      clearInterval(careInterval);
      document.removeEventListener('visibilitychange', onVisibilityCareSync);
    };
  }, []);

  // Partner Pixel Jukebox WebAudio synth loop
  useEffect(() => {
    jukeboxSynth.sync(pet.companionSystems?.jukeboxTrackId, isMuted);
  }, [pet.companionSystems?.jukeboxTrackId, isMuted]);

  useEffect(() => {
    return () => {
      jukeboxSynth.stop();
    };
  }, []);

  // Notification Alerts for Hunger, Toilet, Sleep & Sickness Needs
  const alertTrackerRef = useRef<{
    hungerLevel: 'ok' | 'low' | 'empty';
    poopCount: number;
    isSick: boolean;
    isDead: boolean;
    isSleepy: boolean;
    stage: DigimonStage;
  }>({
    hungerLevel: pet.hunger === 0 ? 'empty' : pet.hunger <= 25 ? 'low' : 'ok',
    poopCount: pet.poopCount,
    isSick: pet.isSick,
    isDead: Boolean(pet.isDead),
    isSleepy: Boolean(pet.sleepCallStartedAt) && !pet.lightsOff,
    stage: pet.stage,
  });

  useEffect(() => {
    const tracker = alertTrackerRef.current;
    const hungerLevel: 'ok' | 'low' | 'empty' =
      pet.hunger <= 0 ? 'empty' : pet.hunger <= 25 ? 'low' : 'ok';
    const isSleepyNow = Boolean(pet.sleepCallStartedAt) && !pet.lightsOff && !pet.isFrozen && !pet.isDead;

    if (pet.stage === 'egg' || pet.stage !== tracker.stage) {
      tracker.hungerLevel = hungerLevel;
      tracker.poopCount = pet.poopCount;
      tracker.isSick = pet.isSick;
      tracker.isDead = Boolean(pet.isDead);
      tracker.isSleepy = isSleepyNow;
      tracker.stage = pet.stage;
      return;
    }

    const monName = pet.nickname?.trim() || currentSpecies?.name || 'Your Digimon';

    if (lastStepEventsRef.current?.wokeUpMorning) {
      lastStepEventsRef.current.wokeUpMorning = false;
      sound.playButton();
      showNotification(`☀️ Good morning! ${monName} woke up refreshed at 7:00 AM!`);
    }
    if (lastStepEventsRef.current?.wokeUpFromNap) {
      lastStepEventsRef.current.wokeUpFromNap = false;
      sound.playButton();
      showNotification(`☀️ ${monName} woke up refreshed from their nap (40% Energy)!`);
    }

    if (pet.isDead && !tracker.isDead) {
      sound.playAlert();
      triggerHaptic('alert');
      const body = `${monName} passed away: ${pet.deathReason || 'Neglected for too long.'}`;
      showNotification(`🪦 ${body}`);
      if (alertsEnabled) {
        sendCareSystemNotification({
          id: 2004,
          title: `Digivice Memorial Alert`,
          body,
          tag: 'digipet-death',
        });
      }
      tracker.isDead = true;
      return;
    }

    if (!pet.isDead) {
      // 1. Hunger Alert (crossed <= 25% or hit 0% empty)
      if (hungerLevel === 'empty' && tracker.hungerLevel !== 'empty') {
        sound.playAlert();
        triggerHaptic('alert');
        const msg = `${monName} is starving (0%)! Feed within 10 minutes before a Care Mistake.`;
        showNotification(`🚨 ${msg}`);
        if (alertsEnabled) {
          sendCareSystemNotification({
            id: 2001,
            title: `🚨 ${monName} is Starving!`,
            body: msg,
            tag: 'digipet-hunger',
          });
        }
      } else if (hungerLevel === 'low' && tracker.hungerLevel === 'ok') {
        sound.playAlert();
        triggerHaptic('alert');
        const msg = `${monName} is getting hungry (${pet.hunger}%). Time to feed Big Meat!`;
        showNotification(`🍖 ${msg}`);
        if (alertsEnabled) {
          sendCareSystemNotification({
            id: 2001,
            title: `🍖 Hunger Alert: ${monName}`,
            body: msg,
            tag: 'digipet-hunger',
          });
        }
      }

      // 2. Bedtime Call Light Alert
      if (isSleepyNow && !tracker.isSleepy) {
        sound.playAlert();
        triggerHaptic('alert');
        const msg = `🌙 Bedtime! Turn ${monName}'s lights off within 10 minutes to avoid a Care Mistake.`;
        showNotification(msg);
        if (alertsEnabled) {
          sendCareSystemNotification({
            id: 2005,
            title: `🌙 ${monName} is Sleepy!`,
            body: msg,
            tag: 'digipet-bedtime',
          });
        }
      }

      // 3. Toilet Alert (new poop pile added — 4 piles causes sickness + 1 Care Mistake)
      if (pet.poopCount > tracker.poopCount) {
        sound.playAlert();
        triggerHaptic('alert');
        const msg =
          pet.poopCount >= 4
            ? `${monName} has 4 toilet piles — got sick & +1 Care Mistake! Flush & cure now.`
            : `${monName} needs the toilet! (${pet.poopCount}/4 pile${pet.poopCount === 1 ? '' : 's'})`;
        showNotification(`💩 ${msg}`);
        if (alertsEnabled) {
          sendCareSystemNotification({
            id: 2002,
            title: `💩 Toilet Alert: ${monName}`,
            body: msg,
            tag: 'digipet-toilet',
          });
        }
      }

      // 4. Sickness / Critical Neglect Alert
      if (pet.isSick && !tracker.isSick && pet.poopCount < 4) {
        sound.playAlert();
        triggerHaptic('alert');
        const msg = `${monName} fell sick! Give Vitamin or Medicine right away.`;
        showNotification(`💉 ${msg}`);
        if (alertsEnabled) {
          sendCareSystemNotification({
            id: 2003,
            title: `💉 Sickness Alert: ${monName}`,
            body: msg,
            tag: 'digipet-sick',
          });
        }
      } else if (lastStepEventsRef.current?.criticalWarning) {
        showNotification(lastStepEventsRef.current.criticalWarning);
        lastStepEventsRef.current.criticalWarning = null;
      }
    }

    tracker.hungerLevel = hungerLevel;
    tracker.poopCount = pet.poopCount;
    tracker.isSick = pet.isSick;
    tracker.isDead = Boolean(pet.isDead);
    tracker.isSleepy = isSleepyNow;
    tracker.stage = pet.stage;
  }, [
    pet.hunger,
    pet.poopCount,
    pet.isSick,
    pet.isDead,
    pet.stage,
    pet.sleepCallStartedAt,
    pet.lightsOff,
    pet.isFrozen,
    pet.nickname,
    pet.deathReason,
    currentSpecies?.name,
    alertsEnabled,
  ]);

  // Arm / update future OS background notifications (fires only when app is closed or backgrounded)
  useEffect(() => {
    const monName = pet.nickname?.trim() || currentSpecies?.name || 'Your Digimon';
    const armAlarms = () => {
      const now = Date.now();
      const schedule = computeFutureCareAlertSchedule(pet, now);
      syncBackgroundCareAlarms({
        enabled: alertsEnabled,
        petName: monName,
        schedule,
      });
    };

    armAlarms();
    const handleVisibility = () => {
      armAlarms();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [
    alertsEnabled,
    pet.isDead,
    pet.isFrozen,
    pet.isSleeping,
    pet.lightsOff,
    pet.sleepCallStartedAt,
    pet.stage,
    pet.hunger,
    pet.poopCount,
    pet.lastHungerDropAt,
    pet.lastPoopAt,
    pet.nickname,
    currentSpecies?.name,
  ]);

  const [evoNowMs, setEvoNowMs] = useState<number>(() => Date.now());
  const evoElig = checkEvolutionEligibility(pet, currentSpecies);
  const evoTiming = computeNaturalEvoTiming(pet, currentSpecies, evoNowMs);
  const evolutionCheck = { can: evoTiming.readyToEvolve, nextId: evoElig.nextId };

  // Continuous 1s clock tick while Pendulum Ver. 20th timer is active (pauses in Cold Mode / Fridge)
  useEffect(() => {
    if (pet.isDead || pet.evolutionLocked || pet.stage === 'mega' || pet.isFrozen) return;
    setEvoNowMs(Date.now());
    const id = setInterval(() => {
      setEvoNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [pet.isDead, pet.evolutionLocked, pet.stage, pet.isFrozen, pet.currentSpeciesId, pet.stageEnteredAt]);

  // Lock evolution permanently for this lifetime if Pendulum Ver. 20th deadline expired without meeting requirements
  useEffect(() => {
    if (!evoTiming.missedDeadline || pet.evolutionLocked || pet.isDead) return;
    sound.playAlert();
    const tamerName = pet.playerName?.trim() || 'Tamer';
    const monName = currentSpecies?.name || pet.nickname?.trim() || 'Digimon';
    setPet((prev) => {
      if (prev.evolutionLocked || prev.isDead) return prev;
      return {
        ...prev,
        evolutionLocked: true,
      };
    });
    setHudAction({
      pose: 'standing',
      nonce: Date.now() + Math.random(),
      microMood: 'shiver',
      speech: `Sorry ${tamerName}, I wasn't able to digivolve this time. Looks like I'll be staying a ${monName} until I re-hatch.`,
    });
  }, [evoTiming.missedDeadline, pet.evolutionLocked, pet.isDead, pet.playerName, pet.nickname, currentSpecies?.name]);

  // Evolution Trigger (supports silent in-place updates while overlay is active)
  const triggerEvolution = (targetSpeciesId?: string, opts?: { silentForOverlay?: boolean }) => {
    if (pet.isDead || pet.evolutionLocked) return;
    const targetId = targetSpeciesId || evolutionCheck.nextId;
    if (!targetId || !DIGIMON_DATABASE[targetId]) return;

    const prevName = currentSpecies?.name || pet.nickname || 'Digimon';
    const target = DIGIMON_DATABASE[targetId];

    setEvoCrestFlash({
      crest: target.crest || currentSpecies?.crest || 'courage',
      headline: target.stage === 'mega' ? 'MEGA DIGIVOLVE!' : 'DIGIVOLVE!',
      subline: `${prevName} → ${target.name}`,
      isMega: target.stage === 'mega',
    });

    if (opts?.silentForOverlay) {
      sound.playEvolution();
      showNotification(`⚡ ${prevName} naturally Digivolved into ${target.name}!`);
    } else {
      setPrevEvoSpecies(currentSpecies);
      setNextEvoSpecies(target);
      setIsEvolutionModalOpen(true);
    }

    setPet((prev) => {
      const next = applyEvolutionToPetState(prev, target);
      const now = Date.now();
      let enriched: PetState = {
        ...next,
        tamerProfile: appendBondMemory(bumpBondScore(next.tamerProfile, 8, now), {
          kind: 'evolution',
          summary: `Evolved from ${prevName} into ${target.name}`,
          timestamp: now,
        }),
      };
      if (target.stage === 'ultimate' || target.stage === 'mega') {
        const effStats = getEffectiveBattleStats(enriched, target);
        enriched = appendDigiMemory(enriched, {
          kind: 'evolution',
          title: `Evolved into ${target.name}`,
          subtitle: `${prevName} ascended to ${target.stage.toUpperCase()} stage`,
          speciesId: target.id,
          digimonName: enriched.nickname?.trim() || target.name,
          stage: target.stage,
          timestamp: now,
          statSummary: `HP ${effStats.maxHp} · OFF ${effStats.offense} · SPD ${effStats.speed}`,
        });
      }
      return enriched;
    });
  };

  // Automatic Egg Hatching Animation -> Baby I + Pendulum Ver. 20th Automatic Evolution
  useEffect(() => {
    if (pet.isDead || pet.evolutionLocked || pet.isFrozen || isFirstLaunchSetupOpen || (isEggModalOpen && pet.stage === 'egg')) return;

    // 1. Egg -> Fresh hatching sequence on the Digivice
    if (pet.stage === 'egg' && evoTiming.readyToEvolve && !eggHatchInProgressRef.current) {
      eggHatchInProgressRef.current = true;
      setIsHatchingEgg(true);
      sound.playDigivolve();
      showNotification(`🥚✨ Egg #${String(currentEgg.eggNumber).padStart(2, '0')} (${currentEgg.crestName}) is hatching!`);

      const hatchTimer = window.setTimeout(() => {
        const baby1Id = currentEgg.baby1Id || 'botamon';
        const baby1 = DIGIMON_DATABASE[baby1Id];
        const now = Date.now();
        sound.playVictory();
        triggerCelebrationBurst([currentEgg.crestColor, '#ffffff', '#fbbf24']);

        const assignedTrait = isValidHatchTrait(petRef.current.hatchTrait)
          ? petRef.current.hatchTrait!
          : rollRandomHatchTrait();
        const traitSpec = resolvePetHatchTrait({
          eggId: petRef.current.eggId,
          birthTimestamp: petRef.current.birthTimestamp,
          hatchTrait: assignedTrait,
        });
        setPet((prev) => {
          const inheritedMoveId = prev.companionSystems?.legacySparks?.inheritedMoveId || null;
          const validInheritedMove =
            inheritedMoveId && BATTLE_TECHNIQUE_CATALOG.some((m) => m.id === inheritedMoveId)
              ? inheritedMoveId
              : null;
          const babyStarters = baby1 ? getStarterTechniqueIdsForSpecies(baby1, prev.eggId) : [];
          const hatchLearned = validInheritedMove
            ? Array.from(new Set([...babyStarters, validInheritedMove]))
            : undefined;
          const hatchEquipped = validInheritedMove
            ? Array.from(new Set([...babyStarters, validInheritedMove])).slice(
                0,
                getMaxEquippedAttacksForPet(prev)
              )
            : undefined;

          return {
            ...prev,
            hatchTrait: isValidHatchTrait(prev.hatchTrait) ? prev.hatchTrait : assignedTrait,
            currentSpeciesId: baby1Id,
            stage: 'fresh',
            birthTimestamp: now,
            stageEnteredAt: now,
            evoGoalMetAt: undefined,
            evolutionLocked: false,
            hunger: 90,
            energy: 100,
            happiness: 100,
            isSick: false,
            sickSince: undefined,
            neglectTicks: 0,
            careCallStartedAt: undefined,
            sleepCallStartedAt: undefined,
            battleStats: undefined,
            learnedAttackIds: hatchLearned,
            equippedAttackIds: hatchEquipped,
            lastCareCheck: now,
            lastHungerDropAt: now,
            lastPoopAt: now,
            unlockedSpeciesIds: recordUnlockedSpeciesId(baby1Id, prev.unlockedSpeciesIds || []),
            unlockedCharms: Array.from(
              new Set<KeychainCharmId>([...(prev.unlockedCharms || ['crest']), 'egg'])
            ),
            tamerProfile: appendBondMemory(bumpBondScore(prev.tamerProfile, 5, now), {
              kind: 'bond',
              summary: `Hatched into ${baby1?.name || 'Baby Digimon'} (${traitSpec.name})`,
              timestamp: now,
            }),
          };
        });
        setIsHatchingEgg(false);
        eggHatchInProgressRef.current = false;
        showNotification(`🐣 Hatched into ${baby1?.name || 'Baby Digimon'}! Trait: ${traitSpec.name}`);
      }, 2200);

      return () => {
        window.clearTimeout(hatchTimer);
      };
    }

    if (pet.stage === 'egg') return;

    // 2. Fresh -> In-Training -> Rookie -> Champion -> Ultimate -> Mega
    if (!evoTiming.readyToEvolve || !evoTiming.nextId) return;
    if (
      isTrainingOpen ||
      isFoodGameOpen ||
      isColosseumOpen ||
      isAdventureOpen ||
      isSpireOpen ||
      isGrandPrixOpen ||
      isTrialsOpen ||
      isEvolutionModalOpen ||
      isEggModalOpen
    ) {
      return;
    }

    triggerEvolution(evoTiming.nextId);
  }, [
    pet.isDead,
    pet.evolutionLocked,
    pet.isFrozen,
    pet.stage,
    evoTiming.readyToEvolve,
    evoTiming.nextId,
    currentEgg.eggNumber,
    currentEgg.crestName,
    currentEgg.crestColor,
    currentEgg.baby1Id,
    isTrainingOpen,
    isFoodGameOpen,
    isColosseumOpen,
    isAdventureOpen,
    isSpireOpen,
    isGrandPrixOpen,
    isTrialsOpen,
    isEvolutionModalOpen,
    isEggModalOpen,
    isFirstLaunchSetupOpen,
  ]);

  // Native Android Overlay: sync evolutions done in background & push live updates in-place
  const lastNativeSpeciesRef = useRef<string>(pet.currentSpeciesId);
  const skipNativeEvoBubbleForRef = useRef<string | null>(null);
  const handleFloatInvasionCompleteRef = useRef<((result: FloatInvasionResult) => void) | null>(null);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let isPulling = false;
    const pullNativeOverlayEvolution = async () => {
      if (isPulling) return;
      isPulling = true;
      try {
        const pending = await consumeNativeOverlayEvolution();
        if (pending.speciesId && DIGIMON_DATABASE[pending.speciesId]) {
          const evolvedSpecies = DIGIMON_DATABASE[pending.speciesId];
          skipNativeEvoBubbleForRef.current = pending.speciesId;
          setPet((prev) => {
            if (prev.currentSpeciesId === evolvedSpecies.id) return prev;
            return applyEvolutionToPetState(prev, evolvedSpecies, pending.evolvedAt || Date.now());
          });
          showNotification(`⚡ ${evolvedSpecies.name} naturally Digivolved while roaming!`);
        }

        const care = await consumeNativeOverlayCareActions();
        const poopCleanCount = Math.max(care.poopCleaned ? 1 : 0, care.poopCleanCount || 0);
        const hasPoopCleaned = poopCleanCount > 0;
        const ballPlays = Math.max(0, care.ballPlayCount || 0);
        const rubs = Math.max(0, care.rubCount || 0);
        const usedRecSmallCfg = Math.max(0, care.recoverySmallUsed || 0);
        const usedRecMedCfg = Math.max(0, care.recoveryMediumUsed || 0);
        const usedRecLargeCfg = Math.max(0, care.recoveryLargeUsed || 0);
        const usedRecMaxCfg = Math.max(0, care.recoveryMaxUsed || 0);
        const hasRecDelta =
          usedRecSmallCfg > 0 || usedRecMedCfg > 0 || usedRecLargeCfg > 0 || usedRecMaxCfg > 0;
        const hasCareDelta =
          care.meatUsed > 0 ||
          care.sirloinUsed > 0 ||
          care.mushroomUsed > 0 ||
          care.berryUsed > 0 ||
          care.carrotUsed > 0 ||
          care.broccoliUsed > 0 ||
          care.bananaUsed > 0 ||
          care.melonUsed > 0 ||
          care.fishUsed > 0 ||
          care.vitUsed > 0 ||
          care.praiseCount > 0 ||
          ballPlays > 0 ||
          rubs > 0 ||
          hasPoopCleaned ||
          hasRecDelta;
        const hasChatMsgs = care.pendingUserMessages && care.pendingUserMessages.length > 0;
        if (hasCareDelta || hasChatMsgs) {
          const now = Date.now();
          setPet((prev) => {
            if (prev.stage === 'egg' || prev.isDead) return prev;
            const usedMeat = Math.min(prev.bigMeatStock, Math.max(0, care.meatUsed));
            const usedSirloin = Math.min(prev.sirloinStock ?? 0, Math.max(0, care.sirloinUsed));
            const usedMushroom = Math.min(prev.mushroomStock ?? 0, Math.max(0, care.mushroomUsed));
            const usedBerry = Math.min(prev.berryStock ?? 0, Math.max(0, care.berryUsed));
            const usedCarrot = Math.min(prev.carrotStock ?? 0, Math.max(0, care.carrotUsed));
            const usedBroccoli = Math.min(prev.broccoliStock ?? 0, Math.max(0, care.broccoliUsed));
            const usedBanana = Math.min(prev.bananaStock ?? 0, Math.max(0, care.bananaUsed));
            const usedMelon = Math.min(prev.melonStock ?? 0, Math.max(0, care.melonUsed));
            const usedFish = Math.min(prev.fishStock ?? 0, Math.max(0, care.fishUsed));
            const totalFoodUsed =
              usedMeat +
              usedSirloin +
              usedMushroom +
              usedBerry +
              usedCarrot +
              usedBroccoli +
              usedBanana +
              usedMelon +
              usedFish;
            const usedVit = Math.min(prev.vitaminStock, Math.max(0, care.vitUsed));
            const praises = Math.max(0, care.praiseCount);

            const hungerGain =
              usedMeat * 25 +
              usedSirloin * 50 +
              usedMushroom * 18 +
              usedBerry * 12 +
              usedCarrot * 14 +
              usedBroccoli * 16 +
              usedBanana * 14 +
              usedMelon * 15 +
              usedFish * 30;
            const weightGain = usedMeat * 2 + usedSirloin * 4 + usedMushroom * 1 + usedFish * 2;
            const foodEnergyGain =
              usedMushroom * 15 +
              usedCarrot * 8 +
              usedBroccoli * 12 +
              usedBanana * 14 +
              usedMelon * 8 +
              usedFish * 10;
            const foodHappyGain =
              usedMeat * 10 +
              usedSirloin * 20 +
              usedBerry * 20 +
              usedCarrot * 12 +
              usedBroccoli * 6 +
              usedBanana * 16 +
              usedMelon * 24 +
              usedFish * 18;

            let working: PetState = {
              ...prev,
              bigMeatStock: prev.bigMeatStock - usedMeat,
              sirloinStock: (prev.sirloinStock ?? 0) - usedSirloin,
              mushroomStock: (prev.mushroomStock ?? 0) - usedMushroom,
              berryStock: (prev.berryStock ?? 0) - usedBerry,
              carrotStock: (prev.carrotStock ?? 0) - usedCarrot,
              broccoliStock: (prev.broccoliStock ?? 0) - usedBroccoli,
              bananaStock: (prev.bananaStock ?? 0) - usedBanana,
              melonStock: (prev.melonStock ?? 0) - usedMelon,
              fishStock: (prev.fishStock ?? 0) - usedFish,
              hunger: Math.min(100, prev.hunger + hungerGain),
              weight: prev.weight + weightGain,
              energy: Math.min(100, prev.energy + foodEnergyGain),
              poopCount: hasPoopCleaned ? 0 : prev.poopCount,
              lastPoopAt: hasPoopCleaned
                ? Math.max(prev.lastPoopAt ?? 0, care.lastPoopCleanedAtMs || now)
                : prev.lastPoopAt,
              neglectTicks: totalFoodUsed > 0 || hasPoopCleaned ? 0 : prev.neglectTicks,
              lastHungerDropAt:
                totalFoodUsed > 0
                  ? Math.max(prev.lastHungerDropAt ?? 0, care.lastMeatAtMs || now)
                  : prev.lastHungerDropAt,
              happiness: Math.min(
                100,
                prev.happiness +
                  foodHappyGain +
                  praises * 15 +
                  ballPlays * 5 +
                  rubs * 3 +
                  (hasPoopCleaned ? 5 : 0)
              ),
              discipline: Math.min(
                100,
                (prev.discipline ?? 50) + (hasPoopCleaned ? 1 : 0) + praises * 2
              ),
            };

            let reactVitHealCount = 0;
            for (let i = 0; i < usedVit; i++) {
              const doseTs = care.vitTimestampsMs[i] ?? now + i;
              const wasSick = working.isSick;
              const { nextPet, overused } = applyVitaminDoseToPet(working, doseTs);
              working = nextPet;
              if (!overused && wasSick) {
                reactVitHealCount += 1;
              }
            }
            const vitHealCount = Math.max(reactVitHealCount, Math.max(0, care.vitHealCount || 0));

            if (hasRecDelta) {
              const recSpecies = DIGIMON_DATABASE[working.currentSpeciesId];
              const recMaxHp = getEffectiveBattleStats(working, recSpecies).maxHp;
              let recCurHp = getEffectivePetCurrentHp(working, recMaxHp);
              const uSmall = Math.min(working.recoverySmallStock ?? 0, usedRecSmallCfg);
              const uMed = Math.min(working.recoveryMediumStock ?? 0, usedRecMedCfg);
              const uLarge = Math.min(working.recoveryLargeStock ?? 0, usedRecLargeCfg);
              const uMax = Math.min(working.recoveryMaxStock ?? 0, usedRecMaxCfg);
              const healTotal =
                uSmall * getHealAmountForTier('recovery_small', recMaxHp) +
                uMed * getHealAmountForTier('recovery_medium', recMaxHp) +
                uLarge * getHealAmountForTier('recovery_large', recMaxHp) +
                uMax * getHealAmountForTier('recovery_max', recMaxHp);
              if (uSmall + uMed + uLarge + uMax > 0) {
                recCurHp = Math.min(recMaxHp, recCurHp + healTotal);
                working = {
                  ...working,
                  recoverySmallStock: Math.max(0, (working.recoverySmallStock ?? 0) - uSmall),
                  recoveryMediumStock: Math.max(0, (working.recoveryMediumStock ?? 0) - uMed),
                  recoveryLargeStock: Math.max(0, (working.recoveryLargeStock ?? 0) - uLarge),
                  recoveryMaxStock: Math.max(0, (working.recoveryMaxStock ?? 0) - uMax),
                  currentHp: recCurHp,
                  lastHpRegenAt: now,
                  isSick: uMax > 0 ? false : working.isSick,
                  sickSince: uMax > 0 ? undefined : working.sickSince,
                };
              }
            }

            const bondDelta =
              praises * 4 +
              rubs * 3 +
              ballPlays * 2 +
              vitHealCount * 4 +
              Math.max(0, usedVit - vitHealCount) +
              totalFoodUsed;
            let nextProfile = working.tamerProfile;
            if (bondDelta > 0) {
              nextProfile = bumpBondScore(nextProfile, bondDelta, now, {
                countAsPraise: praises > 0 || rubs > 0,
              });
            }
            if (vitHealCount > 0) {
              nextProfile = appendBondMemory(nextProfile, {
                kind: 'recovery',
                summary: 'Cured sickness together with vitamin medicine',
                timestamp: now,
              });
            }

            if (hasChatMsgs) {
              for (const msg of care.pendingUserMessages) {
                const updatedProfile = extractTamerProfileFacts(msg, nextProfile);
                if (updatedProfile) {
                  nextProfile = updatedProfile;
                }
              }
            }

            let nextBounties = working.dailyBounties;
            if (totalFoodUsed > 0) {
              nextBounties = advanceDailyBountyState(nextBounties, 'feed_favorite', totalFoodUsed, now);
            }
            const playCount = praises + ballPlays + rubs;
            if (playCount > 0) {
              nextBounties = advanceDailyBountyState(nextBounties, 'room_play', playCount, now);
            }
            const cleanCount = poopCleanCount + vitHealCount + rubs;
            if (cleanCount > 0) {
              nextBounties = advanceDailyBountyState(nextBounties, 'clean_care', cleanCount, now);
            }

            return {
              ...working,
              tamerProfile: nextProfile,
              dailyBounties: nextBounties,
              careCallStartedAt:
                working.hunger > 0 && working.poopCount < 4 && working.energy > 0
                  ? undefined
                  : prev.careCallStartedAt,
            };
          });
        }
        if (care.pendingInvasions && care.pendingInvasions.length > 0 && handleFloatInvasionCompleteRef.current) {
          for (const inv of care.pendingInvasions) {
            handleFloatInvasionCompleteRef.current(inv as FloatInvasionResult);
          }
        }
        // Apply emergency recovery disks AFTER invasion results if both occurred in the same batch
        if (hasRecDelta) {
          const nowRec = Date.now();
          setPet((prev) => {
            if (prev.stage === 'egg' || prev.isDead) return prev;
            const recSpecies = DIGIMON_DATABASE[prev.currentSpeciesId];
            const recMaxHp = getEffectiveBattleStats(prev, recSpecies).maxHp;
            const recCurHp = getEffectivePetCurrentHp(prev, recMaxHp);
            if (recCurHp > 0) return prev;
            const healFloor =
              usedRecMaxCfg > 0
                ? getHealAmountForTier('recovery_max', recMaxHp)
                : usedRecLargeCfg > 0
                  ? getHealAmountForTier('recovery_large', recMaxHp)
                  : usedRecMedCfg > 0
                    ? getHealAmountForTier('recovery_medium', recMaxHp)
                    : getHealAmountForTier('recovery_small', recMaxHp);
            return {
              ...prev,
              currentHp: Math.min(recMaxHp, Math.max(recCurHp, healFloor)),
              lastHpRegenAt: nowRec,
            };
          });
        }
      } finally {
        isPulling = false;
      }
    };

    pullNativeOverlayEvolution();
    const syncTimer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        pullNativeOverlayEvolution();
      }
    }, 2500);
    const onFocusOrVisible = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        pullNativeOverlayEvolution();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      clearInterval(syncTimer);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let disposed = false;
    const syncOverlayStatus = async () => {
      const status = await getNativeOverlayStatus();
      if (!disposed) {
        setIsFloatOverlayActive((prev) => (prev === status.active ? prev : status.active));
        setOverlayPermGranted((prev) =>
          prev === status.permissionGranted ? prev : status.permissionGranted
        );
      }
    };

    syncOverlayStatus();
    const unsubEvent = onNativeOverlayStateChanged((active) => {
      if (!disposed) {
        setIsFloatOverlayActive(active);
      }
    });
    const statusInterval = window.setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        syncOverlayStatus();
      }
    }, 650);
    window.addEventListener('focus', syncOverlayStatus);
    document.addEventListener('visibilitychange', syncOverlayStatus);

    return () => {
      disposed = true;
      unsubEvent();
      window.clearInterval(statusInterval);
      window.removeEventListener('focus', syncOverlayStatus);
      document.removeEventListener('visibilitychange', syncOverlayStatus);
    };
  }, []);

  useEffect(() => {
    if (holdFloatHiddenForBattle && !isColosseumOpen && !isAdventureOpen && !isTrainingOpen && !isFloatOverlayActive) {
      setHoldFloatHiddenForBattle(false);
    }
  }, [holdFloatHiddenForBattle, isColosseumOpen, isAdventureOpen, isTrainingOpen, isFloatOverlayActive]);

  useEffect(() => {
    const onVoiceOverrideChanged = () => {
      setVoiceSyncRev((v) => v + 1);
    };
    window.addEventListener(VOICE_OVERRIDE_CHANGED_EVENT, onVoiceOverrideChanged);
    return () => {
      window.removeEventListener(VOICE_OVERRIDE_CHANGED_EVENT, onVoiceOverrideChanged);
    };
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      lastNativeSpeciesRef.current = pet.currentSpeciesId;
      return;
    }

    if (holdFloatHiddenForBattle) {
      lastNativeSpeciesRef.current = pet.currentSpeciesId;
      return;
    }

    const prevSpeciesId = lastNativeSpeciesRef.current;
    const speciesChanged = prevSpeciesId !== pet.currentSpeciesId;
    lastNativeSpeciesRef.current = pet.currentSpeciesId;

    let evolvedMessage: string | undefined;
    if (speciesChanged) {
      if (skipNativeEvoBubbleForRef.current === pet.currentSpeciesId) {
        skipNativeEvoBubbleForRef.current = null;
      } else {
        evolvedMessage = `Digivolved into ${currentSpecies?.name || 'Digimon'}!`;
      }
    }

    let cancelled = false;
    isNativeOverlayActive().then((active) => {
      if (cancelled || !active) return;
      startNativeFloatingOverlay(
        buildNativeOverlayPayload({
          pet,
          species: currentSpecies,
          evolvedMessage,
        })
      ).catch(() => {});
    });

    return () => {
      cancelled = true;
    };
  }, [
    holdFloatHiddenForBattle,
    pet.currentSpeciesId,
    pet.playerName,
    pet.stage,
    pet.hunger,
    pet.happiness,
    pet.energy,
    pet.poopCount,
    pet.isSick,
    pet.sleepCallStartedAt,
    pet.currentHp,
    pet.strength,
    pet.weight,
    pet.battlesWon,
    pet.battlesTotal,
    pet.careMistakes,
    pet.tamerProfile,
    evolutionCheck.can,
    pet.bigMeatStock,
    pet.sirloinStock,
    pet.mushroomStock,
    pet.berryStock,
    pet.lastFedFood,
    pet.vitaminStock,
    pet.lastHungerDropAt,
    pet.lastPoopAt,
    pet.isSleeping,
    pet.lightsOff,
    pet.isFrozen,
    pet.evoGoalMetAt,
    pet.stageEnteredAt,
    pet.evolutionLocked,
    pet.isDead,
    voiceSyncRev,
    spriteArtMode,
  ]);

  const requireAliveAndHatched = (): boolean => {
    if (pet.isDead) {
      sound.playAlert();
      showNotification('🪦 Your Digimon passed away! Hatch a new Digi-Egg to continue.');
      return false;
    }
    if (pet.isFrozen) {
      sound.playButton();
      showNotification('❄️ Cold Mode (Fridge) is active! Unfreeze under LIGHT to resume.');
      return false;
    }
    if (pet.stage === 'egg') {
      sound.playButton();
      showNotification(`🥚 Digitama is still incubating! Hatches in ${formatDurationMs(evoTiming.remainingMs)}.`);
      return false;
    }
    return true;
  };

  const maybeTriggerSleepDisturbance = (activityLabel: string): boolean => {
    const cur = petRef.current;
    if (!cur.isSleeping && !cur.lightsOff) return false;
    const now = Date.now();
    const res = applySleepDisturbanceToPet(cur, activityLabel, now);
    if (!res.disturbed) return false;

    setPet((prev) => applySleepDisturbanceToPet(prev, activityLabel, now).nextPet);
    const monName = DIGIMON_DATABASE[cur.currentSpeciesId]?.name || 'Partner';
    sound.playNudgeAnnoyed();
    triggerHaptic('alert');
    setHudAction({
      pose: 'standing',
      nonce: now + Math.random(),
      microMood: 'annoyed',
      speech: res.addedCareMistake
        ? 'Stop waking me up!! 💢'
        : `Too sleepy for ${activityLabel}... 😒`,
    });

    if (res.addedCareMistake) {
      showNotification(
        `😠 Woke ${monName} from sleep for ${activityLabel} too many times! Bad mood (-18 Happy) + 1 Care Mistake!`
      );
    } else {
      showNotification(
        `😒 Disturbed ${monName}'s sleep for ${activityLabel}! Bad mood (-18 Happy · ${res.countInWindow}/3 before Care Mistake)`
      );
    }
    return true;
  };

  const handleOpenBattleMenu = (target: 'colosseum' | 'adventure' = 'colosseum') => {
    if (!requireAliveAndHatched()) return;
    const disturbed = maybeTriggerSleepDisturbance(
      target === 'adventure' ? 'Adventure' : 'Colosseum'
    );
    if (!disturbed) {
      sound.playButton();
      triggerHaptic('light');
    }
    const reason = target === 'adventure' ? 'adventure' : 'battle';
    if (isFloatOverlayActive) {
      setHoldFloatHiddenForBattle(true);
      departNativeOverlayForBattle(reason)
        .then((started) => {
          if (!started) {
            isNativeOverlayActive().then((stillActive) => {
              setIsFloatOverlayActive(stillActive);
            });
          }
        })
        .catch(() => {});
    }
    if (target === 'adventure') {
      openColosseumSubMode('adventure');
    } else {
      setIsColosseumOpen(true);
    }
  };

  const handleOpenDataDash = () => {
    if (!requireAliveAndHatched()) return;
    const disturbed = maybeTriggerSleepDisturbance('Data Dash');
    if (!disturbed) {
      sound.playButton();
    }
    setIsDataDashOpen(true);
  };

  const handleOpenFoodGame = () => {
    if (!requireAliveAndHatched()) return;
    const disturbed = maybeTriggerSleepDisturbance('Meat Catch');
    if (!disturbed) {
      sound.playButton();
    }
    setIsFoodGameOpen(true);
  };

  const handleOpenSparringGame = () => {
    if (!requireAliveAndHatched()) return;
    const disturbed = maybeTriggerSleepDisturbance('Reflex Sparring');
    if (!disturbed) {
      sound.playButton();
    }
    setIsSparringOpen(true);
  };

  const handleOpenRhythmBlitz = () => {
    if (!requireAliveAndHatched()) return;
    const disturbed = maybeTriggerSleepDisturbance('Rhythm Blitz');
    if (!disturbed) {
      sound.playButton();
    }
    setIsRhythmBlitzOpen(true);
  };

  const handleOpenFirewallBreaker = () => {
    if (!requireAliveAndHatched()) return;
    const disturbed = maybeTriggerSleepDisturbance('Firewall Breaker');
    if (!disturbed) {
      sound.playButton();
    }
    setIsFirewallBreakerOpen(true);
  };

  const handleOpenFishingGame = () => {
    if (!requireAliveAndHatched()) return;
    const disturbed = maybeTriggerSleepDisturbance('Digital Lake Fishing');
    if (!disturbed) {
      sound.playButton();
    }
    setIsFishingOpen(true);
  };

  const handleOpenExcavation = () => {
    if (!requireAliveAndHatched()) return;
    const disturbed = maybeTriggerSleepDisturbance('Ancient Ruins Excavation');
    if (!disturbed) {
      sound.playButton();
    }
    setIsExcavationOpen(true);
  };

  const clearExitSafetyTimer = () => {
    if (exitSafetyTimerRef.current !== null) {
      window.clearTimeout(exitSafetyTimerRef.current);
      exitSafetyTimerRef.current = null;
    }
  };

  const launchNativeOverlayNow = async (presetId: GridLayoutPresetId, enterFromLeft: boolean) => {
    setHoldFloatLaunchHidden(true);
    try {
      const ok = await startNativeFloatingOverlay(
        buildNativeOverlayPayload({
          pet: petRef.current,
          species: DIGIMON_DATABASE[petRef.current.currentSpeciesId],
          presetId,
          enterFromEdge: true,
          enterFromLeft,
        })
      );
      if (ok) {
        setIsFloatOverlayActive(true);
      } else {
        showNotification('Unable to start overlay. Verify "Display over other apps" in Settings.');
      }
    } catch (err) {
      console.warn('launchNativeOverlayNow error:', err);
      showNotification('Unable to start floating companion.');
    } finally {
      setHoldFloatLaunchHidden(false);
    }
  };

  const handleLaunchFloatWithTransition = (presetId: GridLayoutPresetId) => {
    if (!requireAliveAndHatched()) return;
    if (pendingFloatLaunchRef.current || pendingTrainingNonceRef.current) return;

    const nonce = Date.now() + Math.random();
    pendingFloatLaunchRef.current = { presetId, nonce };
    clearExitSafetyTimer();
    exitSafetyTimerRef.current = window.setTimeout(() => {
      if (pendingFloatLaunchRef.current?.nonce === nonce) {
        const pending = pendingFloatLaunchRef.current;
        pendingFloatLaunchRef.current = null;
        void launchNativeOverlayNow(pending.presetId, true);
      }
    }, 2200);

    setHudExitAction({
      type: 'float',
      nonce,
      exitToRight: true,
    });
  };

  const handleOpenTraining = () => {
    if (!requireAliveAndHatched()) return;
    if (pendingTrainingNonceRef.current || pendingFloatLaunchRef.current || isTrainingOpen) return;

    const disturbed = maybeTriggerSleepDisturbance('Training');
    if (!disturbed) {
      sound.playButton();
      triggerHaptic('light');
    }
    setIsStatsOpen(false);
    setIsShopOpen(false);
    setIsRoomOpen(false);
    setIsDigidexOpen(false);

    if (isFloatOverlayActive) {
      setHoldFloatHiddenForBattle(true);
      departNativeOverlayForBattle('training')
        .then((started) => {
          if (!started) {
            isNativeOverlayActive().then((stillActive) => {
              setIsFloatOverlayActive(stillActive);
            });
          }
        })
        .catch(() => {});
      window.setTimeout(() => {
        setIsTrainingOpen(true);
      }, 850);
      return;
    }

    const lines = disturbed
      ? ['Too sleepy to train... 💢', 'Ugh, five more minutes...']
      : ['Going to Training!', 'Going to Training!', 'Time for Training!'];
    const spokenLine = lines[Math.floor(Math.random() * lines.length)];

    unlockVoiceAudio();
    const canAutoSpeak = (() => {
      try {
        return localStorage.getItem('digipet_voice_autospeak') !== 'false';
      } catch {
        return true;
      }
    })();
    if (!sound.getMuted() && canAutoSpeak) {
      const profile = resolveDigimonVoiceProfile(pet.currentSpeciesId, pet.stage, currentSpecies);
      digimonVoice.speak(spokenLine, profile);
    }

    const nonce = Date.now() + Math.random();
    pendingTrainingNonceRef.current = nonce;
    clearExitSafetyTimer();
    exitSafetyTimerRef.current = window.setTimeout(() => {
      if (pendingTrainingNonceRef.current === nonce) {
        pendingTrainingNonceRef.current = null;
        setIsTrainingOpen(true);
      }
    }, 2400);

    setHudExitAction({
      type: 'training',
      nonce,
      bubbleText: spokenLine,
    });
  };

  const handleHudExitComplete = (type: 'float' | 'training', nonce: number, exitedRight: boolean) => {
    clearExitSafetyTimer();
    if (type === 'float') {
      if (pendingFloatLaunchRef.current?.nonce !== nonce) return;
      const pending = pendingFloatLaunchRef.current;
      pendingFloatLaunchRef.current = null;
      void launchNativeOverlayNow(pending.presetId, exitedRight);
    } else if (type === 'training') {
      if (pendingTrainingNonceRef.current !== nonce) return;
      pendingTrainingNonceRef.current = null;
      setIsTrainingOpen(true);
    }
  };

  const clearRoomExitSafetyTimer = () => {
    if (roomExitSafetyTimerRef.current !== null) {
      window.clearTimeout(roomExitSafetyTimerRef.current);
      roomExitSafetyTimerRef.current = null;
    }
  };

  const handleFloatRoomExitComplete = (nonce: number) => {
    if (pendingRoomExitNonceRef.current !== nonce) return;
    clearRoomExitSafetyTimer();
    pendingRoomExitNonceRef.current = null;
    setFloatRoomExitTrigger(null);
    setIsWebFloatActive(false);
    setIsRoomOpen(true);
  };

  const handleOpenRoom = () => {
    if (pendingRoomExitNonceRef.current !== null) return;
    sound.playButton();
    triggerHaptic('light');

    const isWebOverlayVisible =
      !Capacitor.isNativePlatform() &&
      isWebFloatActive &&
      !isColosseumOpen &&
      !isAdventureOpen &&
      !isTrainingOpen;

    if (isWebOverlayVisible) {
      const isResting = Boolean(pet.isSleeping || pet.lightsOff);
      const lines = isResting
        ? ['Heading to bed in my room... 💤', 'Sleepy... going to my room... 💤']
        : [
            'Going to my room! 🏠',
            'Heading to my room!',
            'See you in my room! ♪',
            'Running to my room! 🏠',
          ];
      const spokenLine = lines[Math.floor(Math.random() * lines.length)];

      unlockVoiceAudio();
      const canAutoSpeak = (() => {
        try {
          return localStorage.getItem('digipet_voice_autospeak') !== 'false';
        } catch {
          return true;
        }
      })();
      if (!sound.getMuted() && canAutoSpeak) {
        const profile = resolveDigimonVoiceProfile(pet.currentSpeciesId, pet.stage, currentSpecies);
        digimonVoice.speak(spokenLine, profile);
      }

      const nonce = Date.now() + Math.random();
      pendingRoomExitNonceRef.current = nonce;
      clearRoomExitSafetyTimer();
      roomExitSafetyTimerRef.current = window.setTimeout(() => {
        if (pendingRoomExitNonceRef.current === nonce) {
          pendingRoomExitNonceRef.current = null;
          setFloatRoomExitTrigger(null);
          setIsWebFloatActive(false);
          setIsRoomOpen(true);
        }
      }, 2200);
      setFloatRoomExitTrigger({ nonce, speechText: spokenLine });
      return;
    }

    setIsWebFloatActive(false);
    setIsRoomOpen(true);
  };

  // CARE ACTIONS
  const unlockCharmInList = (
    charms: KeychainCharmId[] | undefined,
    charm: KeychainCharmId
  ): KeychainCharmId[] => {
    const base: KeychainCharmId[] =
      Array.isArray(charms) && charms.length > 0 ? charms : ['crest'];
    return base.includes(charm) ? base : [...base, charm];
  };

  const handleFeedFood = (
    food: FoodKind,
    opts?: { forcedByScold?: boolean }
  ): { ok: boolean; refused?: boolean } => {
    if (!requireAliveAndHatched()) return { ok: false };

    const stockCount =
      food === 'meat'
        ? pet.bigMeatStock
        : food === 'sirloin'
        ? pet.sirloinStock ?? 0
        : food === 'mushroom'
        ? pet.mushroomStock ?? 0
        : food === 'berry'
        ? pet.berryStock ?? 0
        : food === 'carrot'
        ? pet.carrotStock ?? 0
        : food === 'broccoli'
        ? pet.broccoliStock ?? 0
        : food === 'banana'
        ? pet.bananaStock ?? 0
        : food === 'melon'
        ? pet.melonStock ?? 0
        : pet.fishStock ?? 0;

    if (stockCount <= 0) {
      sound.playAlert();
      if (food === 'meat') {
        showNotification('Out of Big Meat! Play "I\'m Hungry!" mini-game or visit the Shop 🍖');
      } else if (food === 'sirloin') {
        showNotification('Out of Prime Sirloin! Defeat Ultimates/Megas in Adventure Mode or visit the Shop.');
      } else if (food === 'mushroom') {
        showNotification('Out of Digi-Mushrooms! Forage in Adventure Mode or visit the Shop.');
      } else if (food === 'berry') {
        showNotification('Out of Digi-Berries! Forage in Adventure Mode or visit the Shop.');
      } else if (food === 'fish') {
        showNotification('Out of Digi-Fish! Catch some in Digital Lake Fishing or visit the Shop.');
      } else {
        showNotification(`Out of ${FOOD_LABELS[food]}! Grab a Garden Produce Crate in the Shop.`);
      }
      return { ok: false };
    }

    const affinity = getSpeciesFoodAffinity(pet.currentSpeciesId, currentSpecies, food);
    const forcedByScold = Boolean(opts?.forcedByScold);
    const monName = pet.nickname?.trim() || currentSpecies?.name || 'Digimon';
    const now = Date.now();

    if (!forcedByScold && affinity.level === 'dislike') {
      const disciplinePct = Math.max(0, Math.min(100, pet.discipline ?? 50));
      const refuseChance = Math.max(0.35, 0.72 - disciplinePct * 0.003);
      if (Math.random() < refuseChance) {
        sound.playNudgeAnnoyed();
        triggerHaptic('alert');
        setRefusedFood({ food, refusedAt: now });
        setHudAction({
          pose: 'standing',
          nonce: now + Math.random(),
          microMood: 'annoyed',
          speech: `Blech! No ${FOOD_LABELS[food]}! 💢`,
        });
        showNotification(
          `💢 ${monName} refused ${FOOD_LABELS[food]}! Use SCOLD to make them eat it.`
        );
        return { ok: false, refused: true };
      }
    }

    setRefusedFood(null);
    if (forcedByScold) {
      sound.playEat();
      setHudAction({
        pose: 'eating',
        nonce: now + Math.random(),
        eatItem: food,
        microMood: 'shiver',
        speech: `Fine... eating ${FOOD_LABELS[food]}...`,
      });
    } else {
      sound.playEat();
      setHudAction({
        pose: 'eating',
        nonce: now + Math.random(),
        eatItem: food,
        ...(affinity.microMood ? { microMood: affinity.microMood } : {}),
        ...(affinity.level === 'favorite' ? { speech: affinity.reactionLine } : {}),
      });
    }

    const hungerGain =
      food === 'meat'
        ? 25
        : food === 'sirloin'
        ? 50
        : food === 'mushroom'
        ? 18
        : food === 'berry'
        ? 12
        : food === 'carrot'
        ? 14
        : food === 'broccoli'
        ? 16
        : food === 'banana'
        ? 14
        : food === 'melon'
        ? 15
        : 30;
    const weightGain =
      food === 'meat'
        ? 2
        : food === 'sirloin'
        ? 4
        : food === 'mushroom'
        ? 1
        : food === 'fish'
        ? 2
        : 0;
    const energyGain =
      food === 'mushroom'
        ? 15
        : food === 'carrot'
        ? 8
        : food === 'broccoli'
        ? 12
        : food === 'banana'
        ? 14
        : food === 'melon'
        ? 8
        : food === 'fish'
        ? 10
        : 0;
    const baseHappyGain =
      food === 'meat'
        ? 10
        : food === 'sirloin'
        ? 20
        : food === 'berry'
        ? 20
        : food === 'carrot'
        ? 12
        : food === 'broccoli'
        ? 6
        : food === 'banana'
        ? 16
        : food === 'melon'
        ? 24
        : food === 'fish'
        ? 18
        : 0;

    setPet((prev) => {
      const trait = resolvePetHatchTrait(prev);
      const effectiveHungerGain =
        food === 'meat' || food === 'sirloin' || food === 'fish'
          ? Math.round(hungerGain * (1 + trait.foodBonusHungerPct))
          : hungerGain;
      const nextHunger = Math.min(100, prev.hunger + effectiveHungerGain);
      const overfed = (food === 'meat' || food === 'sirloin') && prev.hunger >= 95;
      const nextHappiness = forcedByScold
        ? Math.max(0, prev.happiness - 12)
        : Math.min(100, prev.happiness + baseHappyGain + affinity.bonusHappiness + trait.foodBonusHappiness);
      const nextDiscipline = forcedByScold
        ? Math.min(100, (prev.discipline ?? 50) + 10)
        : overfed
        ? Math.max(0, (prev.discipline ?? 50) - 4)
        : (prev.discipline ?? 50);
      const shouldUnlockMeat =
        food === 'sirloin' ||
        (food === 'meat' && (affinity.level === 'favorite' || prev.hunger >= 80)) ||
        affinity.level === 'favorite';

      const nextFeedPet: PetState = {
        ...prev,
        bigMeatStock: food === 'meat' ? Math.max(0, prev.bigMeatStock - 1) : prev.bigMeatStock,
        sirloinStock:
          food === 'sirloin' ? Math.max(0, (prev.sirloinStock ?? 0) - 1) : (prev.sirloinStock ?? 0),
        mushroomStock:
          food === 'mushroom' ? Math.max(0, (prev.mushroomStock ?? 0) - 1) : (prev.mushroomStock ?? 0),
        berryStock: food === 'berry' ? Math.max(0, (prev.berryStock ?? 0) - 1) : (prev.berryStock ?? 0),
        carrotStock: food === 'carrot' ? Math.max(0, (prev.carrotStock ?? 0) - 1) : (prev.carrotStock ?? 0),
        broccoliStock: food === 'broccoli' ? Math.max(0, (prev.broccoliStock ?? 0) - 1) : (prev.broccoliStock ?? 0),
        bananaStock: food === 'banana' ? Math.max(0, (prev.bananaStock ?? 0) - 1) : (prev.bananaStock ?? 0),
        melonStock: food === 'melon' ? Math.max(0, (prev.melonStock ?? 0) - 1) : (prev.melonStock ?? 0),
        fishStock: food === 'fish' ? Math.max(0, (prev.fishStock ?? 0) - 1) : (prev.fishStock ?? 0),
        lastFedFood: food,
        hunger: nextHunger,
        weight: prev.weight + weightGain,
        energy: energyGain > 0 ? Math.min(100, prev.energy + energyGain) : prev.energy,
        happiness: nextHappiness,
        discipline: nextDiscipline,
        neglectTicks: 0,
        lastHungerDropAt: now,
        careCallStartedAt: nextHunger > 0 ? undefined : prev.careCallStartedAt,
        tamerProfile: forcedByScold
          ? prev.tamerProfile
          : bumpBondScore(prev.tamerProfile, affinity.bonusBond, now),
        dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'feed_favorite', 1, now),
        unlockedCharms: shouldUnlockMeat ? unlockCharmInList(prev.unlockedCharms, 'meat') : prev.unlockedCharms,
      };
      const withHabit = forcedByScold ? nextFeedPet : bumpRaisingHabit(nextFeedPet, 'mealsFed', 1);
      return advancePartnerWish(withHabit, 'feed_favorite', undefined, now).nextPet;
    });

    if (forcedByScold) {
      showNotification(
        `💢 Scolded ${monName}! Ate ${FOOD_LABELS[food]} reluctantly (+10 Discipline, -12 Happiness).`
      );
    } else if (affinity.level === 'favorite') {
      const totalHappy = baseHappyGain + affinity.bonusHappiness;
      const extraBits = [
        `+${hungerGain} Hunger`,
        energyGain ? `+${energyGain} Energy` : '',
        totalHappy ? `+${totalHappy} Happy` : '',
      ]
        .filter(Boolean)
        .join(', ');
      showNotification(`${affinity.reactionLine} (${extraBits})`);
    } else if (affinity.level === 'dislike') {
      const extraBits = [`+${hungerGain} Hunger`, energyGain ? `+${energyGain} Energy` : '']
        .filter(Boolean)
        .join(', ');
      showNotification(`${affinity.reactionLine} (${extraBits})`);
    } else if (food === 'meat') {
      showNotification('Fed delicious Big Meat! (+25 Hunger, +2g Weight)');
    } else if (food === 'sirloin') {
      showNotification('Fed Prime Sirloin (2x Meat)! (+50 Hunger, +4g Weight, +20 Happy)');
    } else if (food === 'mushroom') {
      showNotification('Fed Digi-Mushroom! (+18 Hunger, +15 Energy, +1g Weight)');
    } else if (food === 'berry') {
      showNotification('Fed sweet Digi-Berry! (+12 Hunger, +20 Happiness)');
    } else if (food === 'carrot') {
      showNotification('Fed crisp Digi-Carrot! (+14 Hunger, +8 Energy, +12 Happiness)');
    } else if (food === 'broccoli') {
      showNotification('Fed healthy Digi-Broccoli! (+16 Hunger, +12 Energy, +6 Happiness)');
    } else if (food === 'banana') {
      showNotification('Fed sunny Digi-Banana! (+14 Hunger, +14 Energy, +16 Happiness)');
    } else if (food === 'melon') {
      showNotification('Fed juicy Digi-Melon! (+15 Hunger, +8 Energy, +24 Happiness)');
    } else {
      showNotification('Fed fresh Digi-Fish! (+30 Hunger, +10 Energy, +18 Happiness, +2g Weight)');
    }

    if (!forcedByScold) {
      const favs = getSpeciesFavorites(pet.currentSpeciesId);
      if (favs.food === food) {
        const disc = recordFavoriteDiscovery(pet.currentSpeciesId, 'food');
        setFavoritesDiscovery(disc.next);
        if (disc.newlyDiscovered) {
          setPet((prev) => ({
            ...prev,
            digiBits: prev.digiBits + 20,
            tamerProfile: bumpBondScore(prev.tamerProfile, 4, now),
          }));
          sound.playHappy();
          showNotification(`⭐ Discovered ${monName}'s favorite snack: ${FOOD_LABELS[food]}! (+20 Bits, +4 Bond)`);
        }
      }
    }

    return { ok: true };
  };

  const handleFeedMeat = () => {
    handleFeedFood('meat');
  };

  const handleFeedSirloin = () => {
    handleFeedFood('sirloin');
  };

  const handleFeedMushroom = () => {
    handleFeedFood('mushroom');
  };

  const handleFeedBerry = () => {
    handleFeedFood('berry');
  };

  const handleFeedCarrot = () => {
    handleFeedFood('carrot');
  };

  const handleFeedBroccoli = () => {
    handleFeedFood('broccoli');
  };

  const handleFeedBanana = () => {
    handleFeedFood('banana');
  };

  const handleFeedMelon = () => {
    handleFeedFood('melon');
  };

  const handleFeedFish = () => {
    handleFeedFood('fish');
  };

  const handleGiveVitamin = (): { ok: boolean; overused?: boolean } => {
    if (!requireAliveAndHatched()) return { ok: false };
    const currentPet = petRef.current;
    if (currentPet.vitaminStock <= 0) {
      sound.playAlert();
      showNotification('Out of Vitamins! Buy some from the Digi-Shop or catch in mini-game');
      return { ok: false };
    }
    const now = Date.now();
    const monName = currentPet.nickname?.trim() || currentSpecies?.name || 'Digimon';
    const preview = applyVitaminDoseToPet(currentPet, now);

    if (preview.overused) {
      sound.playAlert();
      triggerHaptic('heavy');
    } else {
      sound.playMedicine();
    }
    setHudAction({ pose: 'eating', nonce: now + Math.random(), eatItem: 'vitamin' });

    setPet((prev) => {
      const { nextPet, overused } = applyVitaminDoseToPet(prev, now);
      if (overused) {
        return nextPet;
      }
      const nextProfile = prev.isSick
        ? appendBondMemory(bumpBondScore(nextPet.tamerProfile, 4, now), {
            kind: 'recovery',
            summary: 'Cured sickness together with vitamin medicine',
            timestamp: now,
          })
        : bumpBondScore(nextPet.tamerProfile, 1, now);
      return {
        ...nextPet,
        tamerProfile: nextProfile,
        dailyBounties: prev.isSick
          ? advanceDailyBountyState(prev.dailyBounties, 'clean_care', 1, now)
          : prev.dailyBounties,
      };
    });

    if (preview.overused) {
      showNotification(
        `🤢 Too many Vitamins! ${monName} got sick & unhappy (-${VITAMIN_OVERUSE_HAPPINESS_PENALTY} Happy). Use Digital Antivirus or wait!`
      );
    } else {
      showNotification(`Gave Vitamin Protein! 💊 (+${VITAMIN_ENERGY_GAIN} Energy, +2 STR, +5 DP)`);
      const favs = getSpeciesFavorites(currentPet.currentSpeciesId);
      if (favs.food === 'vitamin') {
        const disc = recordFavoriteDiscovery(currentPet.currentSpeciesId, 'food');
        setFavoritesDiscovery(disc.next);
        if (disc.newlyDiscovered) {
          setPet((prev) => ({
            ...prev,
            digiBits: prev.digiBits + 20,
            tamerProfile: bumpBondScore(prev.tamerProfile, 4, now),
          }));
          sound.playHappy();
          showNotification(`⭐ Discovered ${monName}'s favorite snack: Vitamin! (+20 Bits, +4 Bond)`);
        }
      }
    }
    return { ok: true, overused: preview.overused };
  };

  const handleCleanPoop = () => {
    if (!requireAliveAndHatched()) return;
    sound.playFlush();
    setHudAction({ pose: 'flushing', nonce: Date.now() + Math.random() });
    setPet((prev) => {
      const now = Date.now();
      return bumpRaisingHabit(
        {
          ...prev,
          poopCount: 0,
          neglectTicks: 0,
          lastPoopAt: now,
          happiness: Math.min(100, prev.happiness + 5),
          discipline: Math.min(100, (prev.discipline ?? 50) + 1),
          dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'clean_care', 1, now),
        },
        'cleanUps',
        1
      );
    });
    showNotification('Flushed and cleaned room spotless! 🧹');
  };

  const handleToggleLights = () => {
    if (!requireAliveAndHatched()) return;
    const now = Date.now();
    const nowDate = new Date(now);
    const monName = pet.nickname?.trim() || currentSpecies?.name || 'Digimon';
    const hasFixedBedtime = getStageBedtimeHour(pet.stage, pet.hatchTrait) !== null;
    const inSleepWindow = isWithinEarlyOrSleepWindow(pet.stage, nowDate, pet.hatchTrait);
    const isTiredForNap = pet.energy < 40;

    if (!pet.lightsOff && hasFixedBedtime && !inSleepWindow && !isTiredForNap) {
      sound.playAlert();
      showNotification(
        `⏰ ${monName} isn't sleepy yet! Sleep opens ${formatEarlyBedtimeLabel(pet.stage, pet.hatchTrait)} (or nap anytime below 40% Energy).`
      );
      return;
    }

    sound.playButton();
    const nextLightsOff = !pet.lightsOff;
    const startingNap = nextLightsOff && !inSleepWindow && isTiredForNap;
    const nextNapTarget = startingNap ? 40 : null;
    setPet((prev) =>
      bumpRaisingHabit(
        {
          ...prev,
          lightsOff: nextLightsOff,
          isSleeping: nextLightsOff,
          sleepCallStartedAt: nextLightsOff ? undefined : prev.sleepCallStartedAt,
          lastCareCheck: now,
          lastHungerDropAt: now,
          lastPoopAt: now,
          lastEnergyRegenAt: now,
          companionSystems: {
            ...(prev.companionSystems || {}),
            napTargetEnergy: nextNapTarget,
          },
        },
        'nightCareActions',
        1
      )
    );
    showNotification(
      startingNap
        ? `😴 Lights OFF — ${monName} is napping until 40% Energy!`
        : nextLightsOff
        ? `🌙 Lights OFF — ${monName} is resting until 7:00 AM!`
        : `☀️ Lights ON — ${monName} woke up!`
    );
  };

  const handleToggleFridge = () => {
    if (pet.isDead) {
      sound.playAlert();
      showNotification('🪦 Hatch a new Digi-Egg to use Cold Mode.');
      return;
    }
    sound.playButton();
    const now = Date.now();
    const monName = pet.nickname?.trim() || currentSpecies?.name || 'Digimon';
    if (!pet.isFrozen) {
      setPet((prev) => ({
        ...prev,
        isFrozen: true,
        frozenAt: now,
        lightsOff: false,
        isSleeping: false,
        sleepCallStartedAt: undefined,
        lastCareCheck: now,
        lastHungerDropAt: now,
        lastPoopAt: now,
      }));
      showNotification(`❄️ Fridge (Cold Mode) ON — ${monName} is safely paused!`);
    } else {
      setPet((prev) => {
        const pausedMs = prev.frozenAt ? Math.max(0, now - prev.frozenAt) : 0;
        return {
          ...prev,
          isFrozen: false,
          frozenAt: undefined,
          stageEnteredAt: (prev.stageEnteredAt || now) + pausedMs,
          birthTimestamp: (prev.birthTimestamp || now) + pausedMs,
          sickSince: prev.sickSince ? prev.sickSince + pausedMs : undefined,
          careCallStartedAt: prev.careCallStartedAt ? prev.careCallStartedAt + pausedMs : undefined,
          sleepCallStartedAt: prev.sleepCallStartedAt ? prev.sleepCallStartedAt + pausedMs : undefined,
          evoGoalMetAt: prev.evoGoalMetAt ? prev.evoGoalMetAt + pausedMs : undefined,
          lastCareCheck: now,
          lastHungerDropAt: now,
          lastPoopAt: now,
        };
      });
      setEvoNowMs(now);
      showNotification(`☀️ Fridge OFF — ${monName} resumed!`);
    }
  };

  const handleCureSick = () => {
    if (!requireAliveAndHatched()) return;
    if (pet.isSick) {
      handleGiveVitamin();
    } else {
      sound.playButton();
      showNotification('Digimon is healthy and active! No medicine needed.');
    }
  };

  const handlePetDigimon = () => {
    if (!requireAliveAndHatched()) return;
    sound.playHappy();
    setHudAction({ pose: 'happy', nonce: Date.now() + Math.random() });
    const now = Date.now();
    setPet((prev) => {
      const praised: PetState = {
        ...prev,
        happiness: Math.min(100, prev.happiness + 15),
        discipline: Math.min(100, (prev.discipline ?? 50) + 2),
        tamerProfile: bumpBondScore(prev.tamerProfile, 4, now, { countAsPraise: true }),
        dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'room_play', 1, now),
      };
      return advancePartnerWish(praised, 'room_play', undefined, now).nextPet;
    });
    showNotification(`Praised ${pet.nickname?.trim() || currentSpecies?.name || 'Digimon'}! ❤️ (+15 Happiness, +2 Discipline)`);
  };

  const handleScoldDigimon = () => {
    if (!requireAliveAndHatched()) return;
    if (refusedFood) {
      const pendingFood = refusedFood.food;
      const stockCount =
        pendingFood === 'meat'
          ? pet.bigMeatStock
          : pendingFood === 'sirloin'
          ? pet.sirloinStock ?? 0
          : pendingFood === 'mushroom'
          ? pet.mushroomStock ?? 0
          : pet.berryStock ?? 0;
      if (stockCount > 0) {
        handleFeedFood(pendingFood, { forcedByScold: true });
        return;
      }
      setRefusedFood(null);
    }

    const now = Date.now();
    sound.playNudgeAnnoyed();
    triggerHaptic('medium');
    setHudAction({
      pose: 'standing',
      nonce: now + Math.random(),
      microMood: 'shiver',
      speech: 'Whoa—okay, okay! I’ll behave!',
    });
    setPet((prev) => ({
      ...prev,
      discipline: Math.min(100, (prev.discipline ?? 50) + 6),
      happiness: Math.max(0, prev.happiness - 10),
    }));
    showNotification(
      `💢 Scolded ${pet.nickname?.trim() || currentSpecies?.name || 'Digimon'}! (+6 Discipline, -10 Happiness)`
    );
  };

  const handleTouchBond = (kind: 'rub' | 'poke' | 'dangle', bondGain: number) => {
    if (pet.isDead || pet.isFrozen) return;
    const now = Date.now();
    setPet((prev) => {
      const afterPlay = advanceDailyBountyState(prev.dailyBounties, 'room_play', 1, now);
      const nextBounties =
        kind === 'rub'
          ? advanceDailyBountyState(afterPlay, 'clean_care', 1, now)
          : afterPlay;
      const nextTouchPet: PetState = {
        ...prev,
        happiness: kind === 'rub' ? Math.min(100, prev.happiness + 3) : prev.happiness,
        tamerProfile: bumpBondScore(prev.tamerProfile, bondGain, now, { countAsPraise: kind === 'rub' }),
        dailyBounties: nextBounties,
      };
      return advancePartnerWish(nextTouchPet, 'room_play', undefined, now).nextPet;
    });
  };

  const handleVisitorGift = (gift: VisitorGiftReward) => {
    if (pet.isDead || pet.isFrozen) return;
    const now = Date.now();
    setPet((prev) => {
      const nextProfile = appendBondMemory(bumpBondScore(prev.tamerProfile, 3, now), {
        kind: 'visitor',
        summary: `${gift.visitorName} visited and gifted ${gift.label}`,
        timestamp: now,
      });
      return {
        ...prev,
        bigMeatStock: gift.kind === 'meat' ? prev.bigMeatStock + gift.amount : prev.bigMeatStock,
        digiBits: gift.kind === 'bits' ? prev.digiBits + gift.amount : prev.digiBits,
        happiness: gift.kind === 'happiness' ? Math.min(100, prev.happiness + gift.amount) : prev.happiness,
        tamerProfile: nextProfile,
      };
    });
    showNotification(`🎁 Gift from ${gift.visitorName}: ${gift.label}!`);
  };

  const handleFloatInvasionComplete = (result: FloatInvasionResult) => {
    if (pet.isDead || pet.isFrozen) return;
    const now = Date.now();
    const nextRankProgress = computeTamerRankProgress({
      battlesWon: result.won ? pet.battlesWon + 1 : pet.battlesWon,
      lifetimeBattlesWon: result.won ? getLifetimeBattlesWon(pet) + 1 : getLifetimeBattlesWon(pet),
      adventureClearedWave: pet.adventureClearedWave,
    });
    const newEntry: BattleHistoryEntry = {
      id: `flt-${now}-${Math.random().toString(36).slice(2, 6)}`,
      opponentName: `${result.enemyName} (Invasion)`,
      opponentSpeciesId: result.enemySpeciesId,
      outcome: result.won ? 'win' : 'loss',
      mode: 'colosseum',
      timestamp: now,
    };

    setPet((prev) => {
      const speciesObj = DIGIMON_DATABASE[prev.currentSpeciesId];
      const baseMaxHp = getEffectiveBattleStats(prev, speciesObj).maxHp;
      const effectiveMaxHp = Math.max(
        baseMaxHp,
        Math.round(baseMaxHp * getCombinedCombatBonuses(prev).hpMult)
      );
      const nextHp = Math.max(0, Math.min(effectiveMaxHp, Math.round(result.remainingHp)));
      const nextStreak = result.won ? (prev.currentWinStreak ?? 0) + 1 : 0;
      const updatedLifetimeWins = result.won ? getLifetimeBattlesWon(prev) + 1 : getLifetimeBattlesWon(prev);

      let nextProfile = bumpBondScore(prev.tamerProfile, result.won ? 3 : 0, now);
      if (result.won && nextHp <= effectiveMaxHp * 0.35) {
        nextProfile = appendBondMemory(nextProfile, {
          kind: 'comeback',
          summary: `Fought off invading ${result.enemyName} in Float Mode`,
          timestamp: now,
        });
      }

      const oppId = result.enemySpeciesId;
      const existingRec = oppId ? prev.rivalRecords?.[oppId] : undefined;
      const nextRivalRecords = oppId
        ? {
            ...(prev.rivalRecords || {}),
            [oppId]: {
              wins: (existingRec?.wins ?? 0) + (result.won ? 1 : 0),
              losses: (existingRec?.losses ?? 0) + (result.won ? 0 : 1),
              lastFoughtAt: now,
            },
          }
        : prev.rivalRecords;

      let nextCharms = prev.unlockedCharms;
      if (updatedLifetimeWins >= 3) {
        nextCharms = unlockCharmInList(nextCharms, 'trophy');
      }
      if (nextRankProgress.rank >= 3) {
        nextCharms = unlockCharmInList(nextCharms, 'star');
      }

      const nextShards = (prev.companionSystems?.dataShards ?? 0) + (result.dataShardsGain ?? 0);
      const nextCores = (prev.companionSystems?.bossCores ?? 0) + (result.bossCoreGain ?? 0);

      const hwMods = getHardwareModBonuses(prev);
      const scaledInvasionExp = Math.round(
        result.battleExpGain * getLegacyBonusExpMult(prev) * hwMods.expMult
      );
      let updatedPet: PetState = {
        ...prev,
        battlesTotal: prev.battlesTotal + 1,
        battlesWon: result.won ? prev.battlesWon + 1 : prev.battlesWon,
        lifetimeBattlesWon: updatedLifetimeWins,
        stageBattlesTotal: (prev.stageBattlesTotal ?? 0) + 1,
        stageBattlesWon: result.won ? (prev.stageBattlesWon ?? 0) + 1 : (prev.stageBattlesWon ?? 0),
        digiBits: Math.max(0, prev.digiBits + result.bitsDelta),
        battleExp: (prev.battleExp ?? 0) + scaledInvasionExp,
        dpPoints: prev.dpPoints + result.dpGain,
        happiness: Math.max(0, Math.min(100, prev.happiness + result.happinessDelta)),
        recoverySmallStock: (prev.recoverySmallStock ?? 0) + (result.recoverySmallGain ?? 0),
        currentHp: nextHp,
        lastHpRegenAt: now,
        battleHistory: [newEntry, ...(prev.battleHistory || [])].slice(0, 10),
        currentWinStreak: nextStreak,
        rivalRecords: nextRivalRecords,
        unlockedCharms: nextCharms,
        dailyBounties: result.won
          ? advanceDailyBountyState(prev.dailyBounties, 'win_battles', 1, now)
          : prev.dailyBounties,
        tamerProfile: nextProfile,
        companionSystems: {
          ...(prev.companionSystems || {}),
          dataShards: nextShards,
          bossCores: nextCores,
        },
      };
      if ((result.assistsUsed ?? 0) > 0) {
        updatedPet = applyMasteryDelta(updatedPet, { assistStrike: result.assistsUsed });
      }
      updatedPet = advanceWantedContractsFromBattle(
        updatedPet,
        {
          won: result.won,
          enemySpeciesId: result.enemySpeciesId,
          remainingHpPct: effectiveMaxHp > 0 ? nextHp / effectiveMaxHp : 0,
        },
        now
      ).nextPet;
      if (result.won) {
        updatedPet = advancePartnerWish(updatedPet, 'win_battle', undefined, now).nextPet;
      }
      return updatedPet;
    });

    if (result.won && result.isBossRift) {
      triggerCelebrationBurst(['#d946ef', '#38bdf8', '#fbbf24', '#ffffff']);
      showNotification(
        `⚡ Boss Rift Cleared vs ${result.enemyName}! +${result.bitsDelta} Bits, +${result.dataShardsGain ?? 3} Shards, +1 Boss Core!`
      );
    } else {
      showNotification(
        result.won
          ? `⚔️ Repelled wild ${result.enemyName}! +${result.bitsDelta} Bits${result.dataShardsGain ? ` · +${result.dataShardsGain} Shard` : ''} · HP ${result.remainingHp}/${result.maxHp}`
          : `💫 Unconscious after battle vs ${result.enemyName}! Open your partner screen or use a Recovery Disk to revive them.`
      );
    }
  };
  handleFloatInvasionCompleteRef.current = handleFloatInvasionComplete;

  const handleFurnitureAction = (reward: FurnitureTapReward) => {
    if (pet.isDead || pet.isFrozen) return;
    const now = Date.now();
    setPet((prev) => {
      const { roomPlayMoodBonus } = getRoomFurnitureSynergies(prev.placedFurniture);
      const totalMoodGain = (reward.happinessDelta ?? 0) + roomPlayMoodBonus;
      const nextFurnPet: PetState = {
        ...prev,
        hunger: reward.hungerDelta ? Math.min(100, prev.hunger + reward.hungerDelta) : prev.hunger,
        happiness: totalMoodGain > 0 ? Math.min(100, prev.happiness + totalMoodGain) : prev.happiness,
        energy: reward.energyDelta ? Math.min(100, prev.energy + reward.energyDelta) : prev.energy,
        strength: reward.strengthDelta ? prev.strength + reward.strengthDelta : prev.strength,
        battleExp: reward.expDelta ? (prev.battleExp ?? 0) + reward.expDelta : prev.battleExp,
        digiBits: reward.bitsDelta ? prev.digiBits + reward.bitsDelta : prev.digiBits,
        tamerProfile: bumpBondScore(prev.tamerProfile, reward.bondDelta, now),
        dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'room_play', 1, now),
      };
      return advancePartnerWish(nextFurnPet, 'room_play', undefined, now).nextPet;
    });
  };

  const notificationTimerRef = useRef<number | null>(null);
  const showNotification = (msg: string) => {
    setStatusNotification(msg);
    if (notificationTimerRef.current !== null) {
      window.clearTimeout(notificationTimerRef.current);
    }
    notificationTimerRef.current = window.setTimeout(() => {
      setStatusNotification(null);
      notificationTimerRef.current = null;
    }, 3000);
  };

  // MINI-GAMES & BATTLE REWARDS
  const handleTrainingComplete = (
    success: boolean,
    statKey: TrainingStatKey = 'offense',
    hits: number = success ? 2 : 1,
    hyperZoneBoost: boolean = false
  ) => {
    const speciesObj = DIGIMON_DATABASE[pet.currentSpeciesId];
    const baseOutcome = calculateTrainingOutcome(statKey, pet, speciesObj, hits);
    const trainBonus = getTrainingBonusSummary(pet);
    const totalTrainMult = (hyperZoneBoost ? 1.35 : 1.0) * trainBonus.combinedMult;
    const scaleDelta = (val: number) => {
      if (val <= 0) return 0;
      const scaled = Math.round(val * totalTrainMult);
      return totalTrainMult >= 1.0 ? Math.max(val, scaled) : Math.max(1, scaled);
    };
    const prevBaseStats = getEffectiveBattleStats(pet, speciesObj);
    const hasScaling = Math.abs(totalTrainMult - 1.0) >= 0.01;
    const finalDeltas = hasScaling
      ? {
          maxHp: scaleDelta(baseOutcome.deltas.maxHp),
          maxMp: scaleDelta(baseOutcome.deltas.maxMp),
          offense: scaleDelta(baseOutcome.deltas.offense),
          defense: scaleDelta(baseOutcome.deltas.defense),
          speed: scaleDelta(baseOutcome.deltas.speed),
          brains: scaleDelta(baseOutcome.deltas.brains),
        }
      : baseOutcome.deltas;
    const finalNextStats = hasScaling
      ? {
          maxHp: prevBaseStats.maxHp + finalDeltas.maxHp,
          maxMp: prevBaseStats.maxMp + finalDeltas.maxMp,
          offense: prevBaseStats.offense + finalDeltas.offense,
          defense: prevBaseStats.defense + finalDeltas.defense,
          speed: prevBaseStats.speed + finalDeltas.speed,
          brains: prevBaseStats.brains + finalDeltas.brains,
        }
      : baseOutcome.nextStats;
    const outcome = {
      ...baseOutcome,
      deltas: finalDeltas,
      nextStats: finalNextStats,
    };

    setPet((prev) => {
      const now = Date.now();
      const prevSpecies = DIGIMON_DATABASE[prev.currentSpeciesId];
      const existingLearned = getLearnedTechniqueIds(prev, prevSpecies);
      const nextLearned = Array.from(
        new Set([...existingLearned, ...outcome.newlyLearnedMoves.map((m) => m.id)])
      );
      const existingEquipped = getEquippedBattleMoves(prev, prevSpecies).map((m) => m.id);
      const maxSlots = getMaxEquippedAttacksForPet(prev);
      const nextEquipped = [...existingEquipped];
      for (const m of outcome.newlyLearnedMoves) {
        if (nextEquipped.length < maxSlots && !nextEquipped.includes(m.id)) {
          nextEquipped.push(m.id);
        }
      }
      const nextEnergy = Math.max(0, prev.energy - TRAINING_ENERGY_COST);
      const weatherSpec = getRoomWeatherSpec(prev.roomWeather);
      const prevBattle = getEffectiveBattleStats(prev, prevSpecies);
      const maxHpGain = Math.max(0, outcome.nextStats.maxHp - prevBattle.maxHp);
      const nextCurrentHp =
        typeof prev.currentHp === 'number'
          ? Math.min(outcome.nextStats.maxHp, prev.currentHp + maxHpGain)
          : prev.currentHp;
      const maxMpGain = Math.max(0, outcome.nextStats.maxMp - prevBattle.maxMp);
      const nextCurrentMp =
        typeof prev.currentMp === 'number'
          ? Math.min(outcome.nextStats.maxMp, prev.currentMp + maxMpGain)
          : prev.currentMp;

      const biomeBonus = getActiveBiomeBonus(prev, prevSpecies);
      const streakRes = recordTrainingStreak();
      setTrainingStreak({ count: streakRes.count, lastDateKey: new Date().toISOString().slice(0, 10) });
      const baseTrainBits = (success ? 25 : 10) + (hyperZoneBoost ? 20 : 0);
      const biomeTrainBonusBits =
        biomeBonus?.active && biomeBonus.trainingBonusPct > 0
          ? Math.max(1, Math.round((baseTrainBits * biomeBonus.trainingBonusPct) / 100))
          : 0;
      const hotStreakBonusBits =
        streakRes.hotStreak && streakRes.bonusPct > 0
          ? Math.max(1, Math.round((baseTrainBits * streakRes.bonusPct) / 100))
          : 0;
      const pendRes = consumePendulumCharge();
      if (pendRes.consumedHits > 0) {
        setPendulumState(pendRes.next);
      }
      const pendulumBonusBits =
        pendRes.bonusPct > 0 ? Math.max(1, Math.round((baseTrainBits * pendRes.bonusPct) / 100)) : 0;
      const biomeHappyBonus = biomeBonus?.active ? biomeBonus.happinessBonus : 0;

      const trainedPet: PetState = {
        ...prev,
        trainingCount: prev.trainingCount + 1,
        stageTrainingCount: (prev.stageTrainingCount ?? 0) + 1,
        effort: Math.min(10, (prev.effort ?? 0) + (success ? 2 : 1)),
        strength: prev.strength + Math.max(1, Math.round(((success ? 10 : 4) + (hyperZoneBoost ? 4 : 0)) * trainBonus.combinedMult)),
        dpPoints: prev.dpPoints + Math.max(1, Math.round(((success ? 15 : 5) + (hyperZoneBoost ? 5 : 0)) * trainBonus.combinedMult)),
        energy: nextEnergy,
        lastEnergyRegenAt: prev.energy >= 100 ? now : (prev.lastEnergyRegenAt ?? now),
        weight: Math.max(10, prev.weight - (success ? 2 : 1)),
        happiness: Math.max(
          0,
          Math.min(
            100,
            prev.happiness +
              (success ? 15 : 6) +
              (hyperZoneBoost ? 5 : 0) +
              weatherSpec.trainingHappinessBonus +
              biomeHappyBonus
          )
        ),
        discipline: Math.min(100, (prev.discipline ?? 50) + (success ? 5 : 2)),
        digiBits: prev.digiBits + baseTrainBits + biomeTrainBonusBits + hotStreakBonusBits + pendulumBonusBits,
        battleStats: outcome.nextStats,
        currentHp: nextCurrentHp,
        currentMp: nextCurrentMp,
        learnedAttackIds: nextLearned,
        equippedAttackIds: nextEquipped.slice(0, maxSlots),
        dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'train_sessions', 1, now),
      };
      return advancePartnerWish(
        bumpRaisingHabit(trainedPet, 'trainingDrills', 1),
        'train_stat',
        { statKey },
        now
      ).nextPet;
    });

    const statGainSummary = [
      outcome.deltas.maxHp ? `+${outcome.deltas.maxHp} HP` : '',
      outcome.deltas.maxMp ? `+${outcome.deltas.maxMp} MP` : '',
      outcome.deltas.offense ? `+${outcome.deltas.offense} OFF` : '',
      outcome.deltas.defense ? `+${outcome.deltas.defense} DEF` : '',
      outcome.deltas.speed ? `+${outcome.deltas.speed} SPD` : '',
      outcome.deltas.brains ? `+${outcome.deltas.brains} BRN` : '',
    ]
      .filter(Boolean)
      .join(', ');

    const hyperPrefix = hyperZoneBoost ? '🔥 HYPER ZONE! ' : '';
    const weatherSuffix = outcome.weatherLabel ? ` · ${outcome.weatherLabel}` : '';
    const bonusSuffix = trainBonus.summaryTag ? ` · ${trainBonus.summaryTag}` : '';
    if (outcome.newlyLearnedMoves.length > 0) {
      const learnedNames = outcome.newlyLearnedMoves.map((m) => m.name).join(', ');
      showNotification(`${hyperPrefix}💡 Learned ${learnedNames}! (${statGainSummary}${weatherSuffix}${bonusSuffix})`);
    } else {
      showNotification(`${hyperPrefix}Gym Session Complete: ${statGainSummary} (+${success ? 2 : 1} Effort${hyperSuffixNote(hyperZoneBoost)}${weatherSuffix}${bonusSuffix})`);
    }
  };

  function hyperSuffixNote(isHyper: boolean): string {
    return isHyper ? ', +20 Bits' : '';
  }

  const handlePendulumTrainingComplete = (outcome: PendulumTrainingOutcome) => {
    const trainBonus = getTrainingBonusSummary(pet);
    const scalePend = (val: number) =>
      val <= 0 ? 0 : Math.max(1, Math.round(val * trainBonus.combinedMult));
    const scaledDeltas = {
      maxHp: scalePend(outcome.deltas.maxHp),
      maxMp: scalePend(outcome.deltas.maxMp),
      offense: scalePend(outcome.deltas.offense),
      defense: scalePend(outcome.deltas.defense),
      speed: scalePend(outcome.deltas.speed),
      brains: scalePend(outcome.deltas.brains),
    };
    setPet((prev) => {
      const now = Date.now();
      const nextEnergy = Math.max(0, prev.energy - TRAINING_ENERGY_COST);
      const weatherSpec = getRoomWeatherSpec(prev.roomWeather);
      const prevSpecies = DIGIMON_DATABASE[prev.currentSpeciesId];
      const prevBattle = getEffectiveBattleStats(prev, prevSpecies);
      const nextStats = {
        maxHp: prevBattle.maxHp + scaledDeltas.maxHp,
        maxMp: prevBattle.maxMp + scaledDeltas.maxMp,
        offense: prevBattle.offense + scaledDeltas.offense,
        defense: prevBattle.defense + scaledDeltas.defense,
        speed: prevBattle.speed + scaledDeltas.speed,
        brains: prevBattle.brains + scaledDeltas.brains,
      };
      const maxHpGain = Math.max(0, nextStats.maxHp - prevBattle.maxHp);
      const nextCurrentHp =
        typeof prev.currentHp === 'number'
          ? Math.min(nextStats.maxHp, prev.currentHp + maxHpGain)
          : prev.currentHp;
      const maxMpGain = Math.max(0, nextStats.maxMp - prevBattle.maxMp);
      const nextCurrentMp =
        typeof prev.currentMp === 'number'
          ? Math.min(nextStats.maxMp, prev.currentMp + maxMpGain)
          : prev.currentMp;
      const pendPet: PetState = {
        ...prev,
        trainingCount: prev.trainingCount + 1,
        stageTrainingCount: (prev.stageTrainingCount ?? 0) + 1,
        effort: Math.min(10, (prev.effort ?? 0) + 1),
        strength: prev.strength + Math.max(1, Math.round(4 * trainBonus.combinedMult)),
        dpPoints: prev.dpPoints + Math.max(1, Math.round(8 * trainBonus.combinedMult)),
        energy: nextEnergy,
        lastEnergyRegenAt: prev.energy >= 100 ? now : (prev.lastEnergyRegenAt ?? now),
        weight: Math.max(10, prev.weight - 1),
        happiness: Math.max(0, Math.min(100, prev.happiness + 8 + weatherSpec.trainingHappinessBonus)),
        discipline: Math.min(100, (prev.discipline ?? 50) + 3),
        digiBits: prev.digiBits + 12,
        battleStats: nextStats,
        currentHp: nextCurrentHp,
        currentMp: nextCurrentMp,
        dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'train_sessions', 1, now),
      };
      return advancePartnerWish(
        bumpRaisingHabit(pendPet, 'trainingDrills', 1),
        'train_stat',
        { statKey: outcome.statKey },
        now
      ).nextPet;
    });

    const gainAmount =
      scaledDeltas.maxHp ||
      scaledDeltas.maxMp ||
      scaledDeltas.offense ||
      scaledDeltas.defense ||
      scaledDeltas.speed ||
      scaledDeltas.brains;
    const weatherPct = Math.round((outcome.weatherMultiplier - 1) * 100);
    const weatherTag =
      weatherPct !== 0 ? ` (${outcome.weatherIcon} ${weatherPct > 0 ? `+${weatherPct}%` : `${weatherPct}%`})` : '';
    const bonusSuffix = trainBonus.summaryTag ? ` · ${trainBonus.summaryTag}` : '';
    showNotification(
      `Pendulum Complete (${outcome.clampedShakes}/${outcome.maxShakes} shakes): +${gainAmount} ${outcome.statLabel}!${weatherTag}${bonusSuffix}`
    );
  };

  const handleSparringComplete = (result: ReflexSparringResult) => {
    const now = Date.now();
    if (hasClaimedMiniGameToday('sparring', now)) {
      sound.playSuccess();
      showNotification(`⚡ Sparring practice run complete! (Combo x${result.bestCombo}) — daily reward already claimed.`);
      return;
    }
    markMiniGameClaimedToday('sparring', now);
    const initJuke = getActiveJukeboxBuffs(petRef.current);
    const initPerks = getAccountTitleAndDigidexPerks(petRef.current);
    const rawSpd = scaleMiniGameReward(result.speedGain, 0.55);
    const rawOff = scaleMiniGameReward(result.offenseGain, 0.55);
    const rawBits = scaleMiniGameReward(result.bitsEarned, 0.5);
    const displaySpd = Math.max(1, Math.round(rawSpd * initJuke.trainingMult * initPerks.trainingMult));
    const displayOff = Math.max(1, Math.round(rawOff * initJuke.trainingMult * initPerks.trainingMult));
    const displayBits = Math.round(rawBits * initJuke.minigameBitsMult * initPerks.minigameBitsMult);
    setPet((prev) => {
      const speciesObj = DIGIMON_DATABASE[prev.currentSpeciesId];
      const base = getEffectiveBattleStats(prev, speciesObj);
      const jukebox = getActiveJukeboxBuffs(prev);
      const perks = getAccountTitleAndDigidexPerks(prev);
      const trainMult = jukebox.trainingMult * perks.trainingMult;
      const bitsGain = Math.round(rawBits * jukebox.minigameBitsMult * perks.minigameBitsMult);
      const nextStats = {
        ...base,
        speed: base.speed + Math.max(1, Math.round(rawSpd * trainMult)),
        offense: base.offense + Math.max(1, Math.round(rawOff * trainMult)),
      };
      const sparPet: PetState = {
        ...prev,
        trainingCount: prev.trainingCount + 1,
        stageTrainingCount: (prev.stageTrainingCount ?? 0) + 1,
        effort: Math.min(10, (prev.effort ?? 0) + Math.min(1, result.effortGain)),
        energy: Math.max(0, prev.energy - TRAINING_ENERGY_COST),
        lastEnergyRegenAt: prev.energy >= 100 ? now : (prev.lastEnergyRegenAt ?? now),
        happiness: Math.min(100, prev.happiness + scaleMiniGameReward(result.happinessGain, 0.6)),
        digiBits: prev.digiBits + bitsGain,
        dpPoints: prev.dpPoints + Math.max(2, Math.round(result.score / 50)),
        battleStats: nextStats,
        dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'train_sessions', 1, now),
      };
      return advancePartnerWish(
        bumpRaisingHabit(sparPet, 'trainingDrills', 1),
        'train_stat',
        { statKey: 'speed' },
        now
      ).nextPet;
    });
    showNotification(
      `⚡ Reflex Sparring Complete! +${displaySpd} SPD, +${displayOff} OFF, +${displayBits} Bits (Daily reward claimed)`
    );
  };

  const handleDataDashComplete = (result: DataDashResult) => {
    const now = Date.now();
    if (hasClaimedMiniGameToday('dataDash', now)) {
      setPet((prev) => applyMasteryDelta(prev, { dataDashScore: result.score }));
      sound.playSuccess();
      showNotification(`💨 Data Dash practice run! Score ${result.score} — daily reward already claimed.`);
      return;
    }
    markMiniGameClaimedToday('dataDash', now);
    const initJuke = getActiveJukeboxBuffs(petRef.current);
    const initPerks = getAccountTitleAndDigidexPerks(petRef.current);
    const rawSpd = scaleMiniGameReward(result.speedGain, 0.55);
    const rawOff = scaleMiniGameReward(result.offenseGain, 0.55);
    const rawBits = scaleMiniGameReward(result.bitsEarned, 0.5);
    const rawExp = scaleMiniGameReward(result.battleExpGain, 0.55);
    const displaySpd = Math.max(1, Math.round(rawSpd * initJuke.trainingMult * initPerks.trainingMult));
    const displayOff = Math.max(1, Math.round(rawOff * initJuke.trainingMult * initPerks.trainingMult));
    const displayBits = Math.round(rawBits * initJuke.minigameBitsMult * initPerks.minigameBitsMult);
    setPet((prev) => {
      const speciesObj = DIGIMON_DATABASE[prev.currentSpeciesId];
      const base = getEffectiveBattleStats(prev, speciesObj);
      const hwMods = getHardwareModBonuses(prev);
      const jukebox = getActiveJukeboxBuffs(prev);
      const perks = getAccountTitleAndDigidexPerks(prev);
      const trainMult = jukebox.trainingMult * perks.trainingMult;
      const bitsGain = Math.round(rawBits * jukebox.minigameBitsMult * perks.minigameBitsMult);
      const nextStats = {
        ...base,
        speed: base.speed + Math.max(1, Math.round(rawSpd * trainMult)),
        offense: base.offense + Math.max(1, Math.round(rawOff * trainMult)),
      };
      const updated: PetState = {
        ...prev,
        trainingCount: prev.trainingCount + 1,
        stageTrainingCount: (prev.stageTrainingCount ?? 0) + 1,
        effort: Math.min(10, (prev.effort ?? 0) + Math.min(1, result.effortGain)),
        energy: Math.max(0, prev.energy - TRAINING_ENERGY_COST),
        lastEnergyRegenAt: prev.energy >= 100 ? now : (prev.lastEnergyRegenAt ?? now),
        digiBits: prev.digiBits + bitsGain,
        battleExp:
          (prev.battleExp ?? 0) +
          Math.round(
            rawExp *
              getLegacyBonusExpMult(prev) *
              hwMods.expMult *
              jukebox.battleExpMult *
              perks.battleExpMult
          ),
        dpPoints: prev.dpPoints + Math.max(2, Math.round(result.score / 55)),
        battleStats: nextStats,
        dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'train_sessions', 1, now),
      };
      const afterMastery = applyMasteryDelta(
        bumpRaisingHabit(updated, 'trainingDrills', 1),
        { dataDashScore: result.score }
      );
      return advancePartnerWish(afterMastery, 'train_stat', { statKey: 'speed' }, now).nextPet;
    });
    sound.playVictory();
    triggerHaptic('success');
    showNotification(
      `💨 Data Dash Complete! Score ${result.score} · +${displaySpd} SPD, +${displayOff} OFF, +${displayBits} Bits! (Daily reward claimed)`
    );
  };

  const handleRhythmBlitzComplete = (result: RhythmBlitzResult) => {
    const now = Date.now();
    if (hasClaimedMiniGameToday('rhythm', now)) {
      setPet((prev) => applyMasteryDelta(prev, { rhythmBlitzScore: result.score }));
      sound.playSuccess();
      showNotification(`🎵 Rhythm Blitz practice run! Score ${result.score} — daily reward already claimed.`);
      return;
    }
    markMiniGameClaimedToday('rhythm', now);
    const hwNow = getHardwareModBonuses(petRef.current);
    const jukeNow = getActiveJukeboxBuffs(petRef.current);
    const perksNow = getAccountTitleAndDigidexPerks(petRef.current);
    const rawBrains = scaleMiniGameReward(result.brainsGain, 0.55);
    const rawSpeed = scaleMiniGameReward(result.spdGain, 0.55);
    const rawBits = scaleMiniGameReward(result.bitsGain, 0.5);
    const rawExp = scaleMiniGameReward(result.expGain, 0.55);
    const scaledShards = scaleMiniGameReward(result.shardsGained, 0.5, 2);
    const displayBrains = Math.max(
      1,
      Math.round(rawBrains * hwNow.trainingMult * jukeNow.trainingMult * perksNow.trainingMult)
    );
    const displaySpeed = Math.max(
      1,
      Math.round(rawSpeed * hwNow.trainingMult * jukeNow.trainingMult * perksNow.trainingMult)
    );
    const displayBits = Math.round(rawBits * jukeNow.minigameBitsMult * perksNow.minigameBitsMult);
    const effortGain = 1;
    const happinessGain = result.rankLabel === 'S' ? 8 : result.rankLabel === 'A' ? 6 : 4;
    setPet((prev) => {
      const speciesObj = DIGIMON_DATABASE[prev.currentSpeciesId];
      const base = getEffectiveBattleStats(prev, speciesObj);
      const hwMods = getHardwareModBonuses(prev);
      const jukebox = getActiveJukeboxBuffs(prev);
      const perks = getAccountTitleAndDigidexPerks(prev);
      const trainMult = hwMods.trainingMult * jukebox.trainingMult * perks.trainingMult;
      const brainsGain = Math.max(1, Math.round(rawBrains * trainMult));
      const speedGain = Math.max(1, Math.round(rawSpeed * trainMult));
      const bitsGain = Math.round(rawBits * jukebox.minigameBitsMult * perks.minigameBitsMult);
      const expGain = Math.round(
        rawExp *
          getLegacyBonusExpMult(prev) *
          hwMods.expMult *
          jukebox.battleExpMult *
          perks.battleExpMult
      );
      const nextStats = {
        ...base,
        brains: base.brains + brainsGain,
        speed: base.speed + speedGain,
      };
      const updated: PetState = {
        ...prev,
        trainingCount: prev.trainingCount + 1,
        stageTrainingCount: (prev.stageTrainingCount ?? 0) + 1,
        effort: Math.min(10, (prev.effort ?? 0) + effortGain),
        energy: Math.max(0, prev.energy - TRAINING_ENERGY_COST),
        lastEnergyRegenAt: prev.energy >= 100 ? now : (prev.lastEnergyRegenAt ?? now),
        happiness: Math.min(100, prev.happiness + happinessGain),
        digiBits: prev.digiBits + bitsGain,
        battleExp: (prev.battleExp ?? 0) + expGain,
        dpPoints: prev.dpPoints + Math.max(2, Math.round(result.score / 55)),
        battleStats: nextStats,
        dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'train_sessions', 1, now),
        companionSystems: {
          ...(prev.companionSystems || {}),
          dataShards: (prev.companionSystems?.dataShards ?? 0) + scaledShards,
        },
      };
      const afterMastery = applyMasteryDelta(
        bumpRaisingHabit(updated, 'trainingDrills', 1),
        { rhythmBlitzScore: result.score }
      );
      return advancePartnerWish(afterMastery, 'train_stat', { statKey: 'brains' }, now).nextPet;
    });
    sound.playVictory();
    triggerHaptic('success');
    showNotification(
      `🎵 Rhythm Blitz Score ${result.score}! +${displayBrains} BRN, +${displaySpeed} SPD, +${displayBits} Bits${scaledShards > 0 ? `, +${scaledShards} Shards` : ''}! (Daily reward claimed)`
    );
  };

  const handleFirewallBreakerComplete = (result: FirewallBreakerResult) => {
    const now = Date.now();
    if (hasClaimedMiniGameToday('firewall', now)) {
      setPet((prev) => applyMasteryDelta(prev, { firewallScore: result.score }));
      sound.playSuccess();
      showNotification(`🛡️ Firewall practice run! (${result.boardsCleared} cleared) — daily reward already claimed.`);
      return;
    }
    markMiniGameClaimedToday('firewall', now);
    const hwNow = getHardwareModBonuses(petRef.current);
    const quirkNow = getQuirkCombatAndCareBonuses(petRef.current);
    const jukeNow = getActiveJukeboxBuffs(petRef.current);
    const perksNow = getAccountTitleAndDigidexPerks(petRef.current);
    const rawBrains = scaleMiniGameReward(result.brainsGain, 0.55);
    const rawDefense = scaleMiniGameReward(result.defenseGain, 0.55);
    const rawBits = scaleMiniGameReward(result.bitsGain, 0.5);
    const rawExp = scaleMiniGameReward(result.expGain, 0.55);
    const scaledShards = scaleMiniGameReward(result.shardsGained, 0.5, 2);
    const trainScale =
      hwNow.trainingMult * quirkNow.trainingMult * jukeNow.trainingMult * perksNow.trainingMult;
    const displayBrains = Math.max(1, Math.round(rawBrains * trainScale));
    const displayDefense = Math.max(1, Math.round(rawDefense * trainScale));
    const displayBits = Math.round(rawBits * jukeNow.minigameBitsMult * perksNow.minigameBitsMult);
    const effortGain = 1;
    const happinessGain = result.rankLabel === 'S' ? 8 : result.rankLabel === 'A' ? 6 : 4;

    setPet((prev) => {
      const speciesObj = DIGIMON_DATABASE[prev.currentSpeciesId];
      const base = getEffectiveBattleStats(prev, speciesObj);
      const hwMods = getHardwareModBonuses(prev);
      const quirkBonuses = getQuirkCombatAndCareBonuses(prev);
      const jukebox = getActiveJukeboxBuffs(prev);
      const perks = getAccountTitleAndDigidexPerks(prev);
      const mult =
        hwMods.trainingMult * quirkBonuses.trainingMult * jukebox.trainingMult * perks.trainingMult;
      const brainsGain = Math.max(1, Math.round(rawBrains * mult));
      const defenseGain = Math.max(1, Math.round(rawDefense * mult));
      const bitsGain = Math.round(rawBits * jukebox.minigameBitsMult * perks.minigameBitsMult);
      const expGain = Math.round(
        rawExp *
          getLegacyBonusExpMult(prev) *
          hwMods.expMult *
          jukebox.battleExpMult *
          perks.battleExpMult
      );
      const nextStats = {
        ...base,
        brains: base.brains + brainsGain,
        defense: base.defense + defenseGain,
      };
      let updated: PetState = {
        ...prev,
        trainingCount: prev.trainingCount + 1,
        stageTrainingCount: (prev.stageTrainingCount ?? 0) + 1,
        effort: Math.min(10, (prev.effort ?? 0) + effortGain),
        energy: Math.max(0, prev.energy - TRAINING_ENERGY_COST),
        lastEnergyRegenAt: prev.energy >= 100 ? now : (prev.lastEnergyRegenAt ?? now),
        happiness: Math.min(100, prev.happiness + happinessGain),
        digiBits: prev.digiBits + bitsGain,
        battleExp: (prev.battleExp ?? 0) + expGain,
        dpPoints: prev.dpPoints + Math.max(2, Math.round(result.score / 55)),
        battleStats: nextStats,
        dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'train_sessions', 1, now),
        companionSystems: {
          ...(prev.companionSystems || {}),
          dataShards: (prev.companionSystems?.dataShards ?? 0) + scaledShards,
        },
      };
      updated = bumpRaisingHabit(updated, 'trainingDrills', 1);
      if (result.boardsCleared > 0) {
        updated = bumpRaisingHabit(updated, 'firewallClears', result.boardsCleared);
      }
      const afterMastery = applyMasteryDelta(updated, { firewallScore: result.score });
      return advancePartnerWish(afterMastery, 'train_stat', { statKey: 'brains' }, now).nextPet;
    });
    sound.playVictory();
    triggerHaptic('success');
    showNotification(
      `🛡️ Firewall Breaker (${result.boardsCleared} Cleared)! +${displayBrains} BRN, +${displayDefense} DEF, +${displayBits} Bits${scaledShards > 0 ? `, +${scaledShards} Shards` : ''}! (Daily reward claimed)`
    );
  };

  const handleFishingComplete = (result: DigitalFishingResult) => {
    const now = Date.now();
    if (hasClaimedMiniGameToday('fishing', now)) {
      setPet((prev) => {
        const prevRec = prev.companionSystems?.fishingRecord;
        return {
          ...prev,
          companionSystems: {
            ...(prev.companionSystems || {}),
            fishingRecord: {
              bestScore: Math.max(prevRec?.bestScore ?? 0, result.score),
              totalCatches: (prevRec?.totalCatches ?? 0) + result.catches,
              rareCatches: (prevRec?.rareCatches ?? 0) + result.rareCatches,
              unlockedSecretBento: Boolean(
                prevRec?.unlockedSecretBento || result.unlockedSecretBento
              ),
              lastFishedAt: now,
            },
          },
        };
      });
      sound.playSuccess();
      showNotification(`🎣 Digital Lake practice run (${result.score} pts) — daily reward already claimed.`);
      return;
    }
    markMiniGameClaimedToday('fishing', now);
    const jukeNow = getActiveJukeboxBuffs(petRef.current);
    const perksNow = getAccountTitleAndDigidexPerks(petRef.current);
    const rawBits = scaleMiniGameReward(result.bitsGain, 0.5);
    const fishGain = scaleMiniGameReward(result.fishGain ?? 0, 0.6, 2);
    const meatGain = scaleMiniGameReward(result.meatGain, 0.5, 1);
    const sirloinGain = scaleMiniGameReward(result.sirloinGain, 0.5, 1);
    const mushroomGain = scaleMiniGameReward(result.mushroomGain, 0.5, 1);
    const berryGain = scaleMiniGameReward(result.berryGain, 0.5, 1);
    const shardsGain = scaleMiniGameReward(result.shardsGain, 0.5, 2);
    const coresGain = result.coresGain > 0 ? 1 : 0;
    const displayBits = Math.round(rawBits * jukeNow.minigameBitsMult * perksNow.minigameBitsMult);
    setPet((prev) => {
      const prevRec = prev.companionSystems?.fishingRecord;
      const jukebox = getActiveJukeboxBuffs(prev);
      const perks = getAccountTitleAndDigidexPerks(prev);
      const bitsGain = Math.round(rawBits * jukebox.minigameBitsMult * perks.minigameBitsMult);
      return {
        ...prev,
        digiBits: prev.digiBits + bitsGain,
        sirloinStock: (prev.sirloinStock ?? 0) + sirloinGain,
        bigMeatStock: prev.bigMeatStock + meatGain,
        mushroomStock: (prev.mushroomStock ?? 0) + mushroomGain,
        berryStock: (prev.berryStock ?? 0) + berryGain,
        fishStock: (prev.fishStock ?? 0) + fishGain,
        happiness: Math.min(100, prev.happiness + 4),
        companionSystems: {
          ...(prev.companionSystems || {}),
          dataShards: (prev.companionSystems?.dataShards ?? 0) + shardsGain,
          bossCores: (prev.companionSystems?.bossCores ?? 0) + coresGain,
          fishingRecord: {
            bestScore: Math.max(prevRec?.bestScore ?? 0, result.score),
            totalCatches: (prevRec?.totalCatches ?? 0) + result.catches,
            rareCatches: (prevRec?.rareCatches ?? 0) + result.rareCatches,
            unlockedSecretBento: Boolean(
              prevRec?.unlockedSecretBento || result.unlockedSecretBento
            ),
            lastFishedAt: now,
          },
        },
      };
    });
    if (coresGain > 0 || result.unlockedSecretBento) {
      sound.playVictory();
      triggerHaptic('success');
      triggerCelebrationBurst(['#22d3ee', '#fbbf24', '#f43f5e', '#ffffff']);
    } else {
      sound.playSuccess();
      triggerHaptic('medium');
    }
    showNotification(
      `🎣 Digital Lake (${result.score} pts): +${displayBits} Bits${
        fishGain > 0 ? `, +${fishGain} Digi-Fish` : ''
      }${shardsGain > 0 ? `, +${shardsGain} Shards` : ''}${
        coresGain > 0 ? `, +${coresGain} Boss Core!` : ''
      }${result.unlockedSecretBento ? ' · Unlocked Lakefront Sushi Platter!' : ''} (Daily reward claimed)`
    );
  };

  const handleToggleEquipAttack = (moveId: string) => {
    const current = petRef.current;
    const curSpecies = DIGIMON_DATABASE[current.currentSpeciesId];
    const learnedNow = getLearnedTechniqueIds(current, curSpecies);
    if (!learnedNow.includes(moveId)) return;

    const currentEqNow = getEquippedBattleMoves(current, curSpecies).map((m) => m.id);
    if (!currentEqNow.includes(moveId)) {
      const targetMove = BATTLE_TECHNIQUE_CATALOG.find((m) => m.id === moveId);
      if (targetMove) {
        const elig = checkMoveEquipEligibility(targetMove, current, curSpecies);
        if (!elig.canEquip) {
          sound.playAlert();
          showNotification(elig.reason || 'This technique cannot be equipped right now.');
          return;
        }
      }
      if (currentEqNow.length >= getMaxEquippedAttacksForPet(current)) {
        sound.playAlert();
        showNotification('All attack slots are full. Unequip one first.');
        return;
      }
    }

    setPet((prev) => {
      const prevSpecies = DIGIMON_DATABASE[prev.currentSpeciesId];
      const learned = getLearnedTechniqueIds(prev, prevSpecies);
      if (!learned.includes(moveId)) return prev;

      const currentEquipped = getEquippedBattleMoves(prev, prevSpecies).map((m) => m.id);
      if (currentEquipped.includes(moveId)) {
        return {
          ...prev,
          learnedAttackIds: learned,
          equippedAttackIds: currentEquipped.filter((id) => id !== moveId),
        };
      }
      const targetMove = BATTLE_TECHNIQUE_CATALOG.find((m) => m.id === moveId);
      if (targetMove && !checkMoveEquipEligibility(targetMove, prev, prevSpecies).canEquip) {
        return prev;
      }
      if (currentEquipped.length >= getMaxEquippedAttacksForPet(prev)) {
        return prev;
      }
      return {
        ...prev,
        learnedAttackIds: learned,
        equippedAttackIds: [...currentEquipped, moveId],
      };
    });
  };

  const handleFoodGameComplete = (_score: number, meatEarned: number, vitaminsEarned: number, coinsEarned: number) => {
    const now = Date.now();
    if (hasClaimedMiniGameToday('food', now)) {
      sound.playSuccess();
      showNotification('🍖 Meat Catch practice run complete — daily reward already claimed.');
      return;
    }
    markMiniGameClaimedToday('food', now);
    const jukeNow = getActiveJukeboxBuffs(petRef.current);
    const perksNow = getAccountTitleAndDigidexPerks(petRef.current);
    const scaledMeat = scaleMiniGameReward(meatEarned, 0.5, 2);
    const scaledVit = scaleMiniGameReward(vitaminsEarned, 0.5, 1);
    const scaledCoins = scaleMiniGameReward(coinsEarned, 0.5);
    const displayCoins = Math.round(scaledCoins * jukeNow.minigameBitsMult * perksNow.minigameBitsMult);
    setPet((prev) => {
      const jukebox = getActiveJukeboxBuffs(prev);
      const perks = getAccountTitleAndDigidexPerks(prev);
      const bitsGain = Math.round(scaledCoins * jukebox.minigameBitsMult * perks.minigameBitsMult);
      return {
        ...prev,
        bigMeatStock: prev.bigMeatStock + scaledMeat,
        vitaminStock: prev.vitaminStock + scaledVit,
        digiBits: prev.digiBits + bitsGain,
        hunger: Math.min(100, prev.hunger + 15),
        happiness: Math.min(100, prev.happiness + 10),
        stageTrainingCount: (prev.stageTrainingCount ?? 0) + 1,
        effort: Math.min(10, (prev.effort ?? 0) + 1),
        dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'train_sessions', 1, now),
      };
    });
    const vitText = scaledVit > 0 ? `, +${scaledVit} Vitamin${scaledVit === 1 ? '' : 's'} 💊` : '';
    showNotification(`Feast Over! +1 Effort, +${scaledMeat} Big Meat 🍖${vitText} & +${displayCoins} Bits 🪙! (Daily reward claimed)`);
  };

  const triggerRankUpCelebration = (newRank: number, newTitle: string) => {
    sound.playVictory();
    triggerHaptic('success');
    triggerCelebrationBurst(['#fbbf24', '#38bdf8', '#c084fc', '#ffffff']);
    showNotification(`🎖️ TAMER RANK UP! Reached Rank ${newRank} (${newTitle}) — New Shop & Room unlocks!`);
  };

  const handleSyncBattleHp = (remainingHp: number) => {
    const now = Date.now();
    setPet((prev) => {
      const speciesObj = DIGIMON_DATABASE[prev.currentSpeciesId];
      const maxHp = getEffectiveBattleStats(prev, speciesObj).maxHp;
      const clamped = Math.max(0, Math.min(maxHp, Math.round(remainingHp)));
      return {
        ...prev,
        currentHp: clamped,
        lastHpRegenAt: now,
      };
    });
  };

  const handleUseRecoveryItem = (tier: HealItemTier, opts?: { inBattle?: boolean }): boolean => {
    if (!requireAliveAndHatched()) return false;
    const spec = HEAL_ITEM_SPECS[tier];
    const stock = getRecoveryStockCount(pet, tier);
    if (stock <= 0) {
      sound.playAlert();
      showNotification(`Out of ${spec.name}! Visit the Shop to buy Recovery Disks.`);
      return false;
    }

    const inBattle = Boolean(opts?.inBattle);
    const speciesObj = DIGIMON_DATABASE[pet.currentSpeciesId];
    const effStats = getEffectiveBattleStats(pet, speciesObj);
    const maxHp = effStats.maxHp;
    const maxMp = effStats.maxMp;
    const curHp = getEffectivePetCurrentHp(pet, maxHp);
    const curMp = getEffectivePetCurrentMp(pet, maxMp);
    const canRestoreMp = spec.mpPercent > 0 && curMp < maxMp;
    if (!inBattle && curHp >= maxHp && !canRestoreMp && !(spec.curesSickness && pet.isSick)) {
      sound.playButton();
      showNotification(
        spec.mpPercent > 0 ? 'Partner HP & MP are already at 100%!' : 'Partner HP is already at 100%!'
      );
      return false;
    }

    const now = Date.now();
    const healAmt = getHealAmountForTier(tier, maxHp);
    const healedHp = Math.min(maxHp, curHp + healAmt);
    const actualGain = Math.max(0, healedHp - curHp);

    if (!inBattle) {
      sound.playVictory();
      triggerHaptic('success');
      setHudAction({ pose: 'happy', nonce: now + Math.random() });
    }

    setPet((prev) => {
      const prevSpecies = DIGIMON_DATABASE[prev.currentSpeciesId];
      const prevEff = getEffectiveBattleStats(prev, prevSpecies);
      const prevMaxHp = prevEff.maxHp;
      const prevMaxMp = prevEff.maxMp;
      const prevCurHp = getEffectivePetCurrentHp(prev, prevMaxHp);
      const prevCurMp = getEffectivePetCurrentMp(prev, prevMaxMp);
      const nextStock = Math.max(0, getRecoveryStockCount(prev, tier) - 1);
      const nextHp = inBattle
        ? prev.currentHp
        : Math.min(prevMaxHp, prevCurHp + getHealAmountForTier(tier, prevMaxHp));
      const nextMp =
        inBattle || spec.mpPercent <= 0
          ? prev.currentMp
          : Math.min(prevMaxMp, prevCurMp + Math.max(1, Math.round(prevMaxMp * spec.mpPercent)));

      const baseProfile = spec.curesSickness
        ? clearVitaminHistoryProfile(prev.tamerProfile)
        : prev.tamerProfile;
      const nextProfile =
        spec.curesSickness && prev.isSick
          ? appendBondMemory(bumpBondScore(baseProfile, 4, now), {
              kind: 'recovery',
              summary: `Recovered from illness with ${spec.name}`,
              timestamp: now,
            })
          : bumpBondScore(baseProfile, 1, now);

      return {
        ...prev,
        [spec.stockField]: nextStock,
        currentHp: nextHp,
        lastHpRegenAt: inBattle ? prev.lastHpRegenAt : now,
        currentMp: nextMp,
        lastMpRegenAt: inBattle || spec.mpPercent <= 0 ? prev.lastMpRegenAt : now,
        isSick: spec.curesSickness ? false : prev.isSick,
        sickSince: spec.curesSickness ? undefined : prev.sickSince,
        neglectTicks: spec.curesSickness ? 0 : prev.neglectTicks,
        tamerProfile: nextProfile,
        dailyBounties:
          spec.curesSickness && prev.isSick
            ? advanceDailyBountyState(prev.dailyBounties, 'clean_care', 1, now)
            : prev.dailyBounties,
      };
    });

    if (!inBattle) {
      const mpGain =
        spec.mpPercent > 0
          ? Math.max(0, Math.min(maxMp, curMp + Math.max(1, Math.round(maxMp * spec.mpPercent))) - curMp)
          : 0;
      const mpTag = mpGain > 0 ? ` & +${mpGain} MP` : '';
      showNotification(
        `Used ${spec.name}! Restored +${actualGain} HP (${healedHp}/${maxHp})${mpTag}${spec.curesSickness && pet.isSick ? ' & cured sickness!' : '.'}`
      );
    }
    return true;
  };

  const handleBattleEnd = (
    won: boolean,
    coinsReward: number,
    dpReward: number,
    opponentInfo?: { name: string; speciesId?: string },
    remainingHp?: number,
    statYield?: Partial<BattleStats>,
    remainingMp?: number
  ) => {
    const prevRank = computeTamerRankProgress(pet).rank;
    const nextLifetimeWins = won ? getLifetimeBattlesWon(pet) + 1 : getLifetimeBattlesWon(pet);
    const nextRankProgress = computeTamerRankProgress({
      battlesWon: won ? pet.battlesWon + 1 : pet.battlesWon,
      lifetimeBattlesWon: nextLifetimeWins,
      adventureClearedWave: pet.adventureClearedWave,
    });
    const newEntry: BattleHistoryEntry = {
      id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      opponentName: opponentInfo?.name || 'Colosseum Rival',
      opponentSpeciesId: opponentInfo?.speciesId,
      outcome: won ? 'win' : 'loss',
      mode: 'colosseum',
      timestamp: Date.now(),
    };
    const now = Date.now();

    setPet((prev) => {
      const speciesObj = DIGIMON_DATABASE[prev.currentSpeciesId];
      const baseBattle = getEffectiveBattleStats(prev, speciesObj);
      const maxHp = Math.max(
        baseBattle.maxHp,
        Math.round(baseBattle.maxHp * getCombinedCombatBonuses(prev).hpMult)
      );
      const nextHp =
        typeof remainingHp === 'number'
          ? Math.max(0, Math.min(maxHp, Math.round(remainingHp)))
          : prev.currentHp;

      const hasStatYield = Boolean(
        won &&
          statYield &&
          ((statYield.maxHp ?? 0) > 0 ||
            (statYield.maxMp ?? 0) > 0 ||
            (statYield.offense ?? 0) > 0 ||
            (statYield.defense ?? 0) > 0 ||
            (statYield.speed ?? 0) > 0 ||
            (statYield.brains ?? 0) > 0)
      );
      const nextBattleStats: BattleStats | undefined = hasStatYield
        ? {
            maxHp: baseBattle.maxHp + (statYield?.maxHp ?? 0),
            maxMp: baseBattle.maxMp + (statYield?.maxMp ?? 0),
            offense: baseBattle.offense + (statYield?.offense ?? 0),
            defense: baseBattle.defense + (statYield?.defense ?? 0),
            speed: baseBattle.speed + (statYield?.speed ?? 0),
            brains: baseBattle.brains + (statYield?.brains ?? 0),
          }
        : prev.battleStats;
      const hpYieldBonus = hasStatYield && nextHp > 0 ? (statYield?.maxHp ?? 0) : 0;
      const finalHp = hasStatYield
        ? Math.max(0, Math.min(nextBattleStats!.maxHp, nextHp + hpYieldBonus))
        : nextHp;

      const nextStreak = won ? (prev.currentWinStreak ?? 0) + 1 : 0;
      let nextProfile = bumpBondScore(prev.tamerProfile, won ? 4 : 1, now);
      if (won && finalHp <= maxHp * 0.35) {
        nextProfile = appendBondMemory(nextProfile, {
          kind: 'comeback',
          summary: `Pulled off a clutch win against ${opponentInfo?.name || 'a Colosseum rival'}`,
          timestamp: now,
        });
      } else if (won && nextStreak > 0 && nextStreak % 3 === 0) {
        nextProfile = appendBondMemory(nextProfile, {
          kind: 'streak',
          summary: `Hit a ${nextStreak}-win battle streak together`,
          timestamp: now,
        });
      }

      const oppId = opponentInfo?.speciesId;
      const existingRec = oppId ? prev.rivalRecords?.[oppId] : undefined;
      const nextRivalRecords = oppId
        ? {
            ...(prev.rivalRecords || {}),
            [oppId]: {
              wins: (existingRec?.wins ?? 0) + (won ? 1 : 0),
              losses: (existingRec?.losses ?? 0) + (won ? 0 : 1),
              lastFoughtAt: now,
            },
          }
        : prev.rivalRecords;

      const updatedLifetimeWins = won ? getLifetimeBattlesWon(prev) + 1 : getLifetimeBattlesWon(prev);
      let nextCharms = prev.unlockedCharms;
      if (updatedLifetimeWins >= 3) {
        nextCharms = unlockCharmInList(nextCharms, 'trophy');
      }
      if (nextRankProgress.rank >= 3) {
        nextCharms = unlockCharmInList(nextCharms, 'star');
      }

      const hwMods = getHardwareModBonuses(prev);
      const crestTree = getCrestMasteryBonuses(prev);
      const dirMods = getBattleDirectiveModifiers(getActiveBattleDirectives(prev));
      const bonusShard =
        won && hwMods.shardDropChance > 0 && Math.random() < hwMods.shardDropChance ? 1 : 0;
      const dirShards = won ? dirMods.bonusShardsOnWin : 0;
      const dirCore =
        won && dirMods.bonusCoreChanceOnWin > 0 && Math.random() < dirMods.bonusCoreChanceOnWin ? 1 : 0;
      const healedFinalHp =
        won && finalHp > 0 && crestTree.postBattleHealPct > 0
          ? Math.min(maxHp, finalHp + Math.max(1, Math.round(maxHp * crestTree.postBattleHealPct)))
          : finalHp;

      let nextPetState: PetState = {
        ...prev,
        battlesTotal: prev.battlesTotal + 1,
        battlesWon: won ? prev.battlesWon + 1 : prev.battlesWon,
        lifetimeBattlesWon: updatedLifetimeWins,
        stageBattlesTotal: (prev.stageBattlesTotal ?? 0) + 1,
        stageBattlesWon: won ? (prev.stageBattlesWon ?? 0) + 1 : (prev.stageBattlesWon ?? 0),
        digiBits: prev.digiBits + coinsReward,
        dpPoints: prev.dpPoints + dpReward,
        energy: Math.max(0, prev.energy - BATTLE_ENERGY_COST),
        lastEnergyRegenAt: prev.energy >= 100 ? now : (prev.lastEnergyRegenAt ?? now),
        battleStats: nextBattleStats,
        currentHp: healedFinalHp,
        lastHpRegenAt: now,
        ...(typeof remainingMp === 'number'
          ? {
              currentMp: Math.max(0, Math.min(baseBattle.maxMp, Math.round(remainingMp))),
              lastMpRegenAt: now,
            }
          : {}),
        battleHistory: [newEntry, ...(prev.battleHistory || [])].slice(0, 10),
        currentWinStreak: nextStreak,
        rivalRecords: nextRivalRecords,
        unlockedCharms: nextCharms,
        dailyBounties: won
          ? advanceDailyBountyState(prev.dailyBounties, 'win_battles', 1, now)
          : prev.dailyBounties,
        tamerProfile: nextProfile,
        ...(bonusShard + dirShards > 0 || dirCore > 0
          ? {
              companionSystems: {
                ...(prev.companionSystems || {}),
                dataShards: (prev.companionSystems?.dataShards ?? 0) + bonusShard + dirShards,
                bossCores: (prev.companionSystems?.bossCores ?? 0) + dirCore,
              },
            }
          : {}),
      };
      nextPetState = consumeMealBuffBattleCharge(nextPetState);
      nextPetState = consumeXOverclockBattleCharge(nextPetState);
      if (won) {
        nextPetState = bumpRaisingHabit(nextPetState, 'colosseumWins', 1);
        nextPetState = advancePartnerWish(nextPetState, 'win_battle', undefined, now).nextPet;
      }
      if (won && nextStreak > 0 && nextStreak % 5 === 0 && speciesObj) {
        nextPetState = appendDigiMemory(nextPetState, {
          kind: 'colosseum_streak',
          title: `${nextStreak}-Win Colosseum Streak`,
          subtitle: `Defeated ${opponentInfo?.name || 'Colosseum Rival'} for ${nextStreak} straight wins`,
          speciesId: speciesObj.id,
          digimonName: prev.nickname?.trim() || speciesObj.name,
          stage: prev.stage,
          timestamp: now,
          statSummary: `Wins ${updatedLifetimeWins} · +${coinsReward} Bits`,
        });
      }
      return nextPetState;
    });

    if (won && nextRankProgress.rank > prevRank) {
      triggerRankUpCelebration(nextRankProgress.rank, nextRankProgress.title);
      return;
    }

    const yieldTags = won && statYield ? formatStatYieldTags(statYield).join(', ') : '';
    showNotification(
      won
        ? `Colosseum Victory! +${coinsReward} Bits 🪙, +${dpReward} DP ⚡${yieldTags ? ` · ${yieldTags}` : '!'}`
        : `Battle ended. Earned +${coinsReward} Bits 🪙.`
    );
  };

  const handleRecordCombatStats = ({
    perfectHits,
    assistUses,
    moveUsageCounts,
    won,
    enemyName,
    enemySpeciesId,
    enemyAttribute,
    recoveryUsed,
    remainingHpPct,
    combosTriggered,
    twinStrikesTriggered,
    maxSingleHit,
    lowestHpPct,
    miracleUsed,
  }: {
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
  }) => {
    const hasMoveUses = Boolean(moveUsageCounts && Object.keys(moveUsageCounts).length > 0);
    const hasContractMeta = won !== undefined || (perfectHits ?? 0) > 0;
    const hasHighlightMeta = Boolean(won && (maxSingleHit || combosTriggered || twinStrikesTriggered || miracleUsed || typeof lowestHpPct === 'number'));
    if (!perfectHits && !assistUses && !hasMoveUses && !hasContractMeta && !hasHighlightMeta) return;
    const now = Date.now();
    setPet((prev) => {
      let nextPet = prev;
      if (perfectHits || assistUses) {
        nextPet = applyMasteryDelta(nextPet, {
          perfectCombos: perfectHits || 0,
          assistStrike: assistUses || 0,
        });
      }
      if (assistUses && assistUses > 0 && nextPet.companionSystems?.assistPartnerSpeciesId) {
        nextPet = recordAssistBondOnPet(
          nextPet,
          nextPet.companionSystems.assistPartnerSpeciesId,
          won ? 2 : 1
        );
      }
      if (hasMoveUses) {
        nextPet = recordMoveProficiencyOnPet(nextPet, moveUsageCounts).nextPet;
      }
      if (hasContractMeta) {
        nextPet = advanceWantedContractsFromBattle(
          nextPet,
          {
            won: Boolean(won),
            enemySpeciesId,
            enemyAttribute,
            recoveryUsed,
            remainingHpPct,
            perfectHits,
            isColosseum: true,
          },
          now
        ).nextPet;
      }
      if (hasHighlightMeta) {
        const sp = DIGIMON_DATABASE[nextPet.currentSpeciesId];
        nextPet = evaluateAndRecordBattleHighlight(nextPet, {
          mode: 'colosseum',
          opponentName: enemyName || DIGIMON_DATABASE[enemySpeciesId || '']?.name || 'Colosseum Rival',
          opponentSpeciesId: enemySpeciesId,
          partnerName: nextPet.nickname?.trim() || sp?.name || 'Partner',
          speciesId: nextPet.currentSpeciesId,
          stage: nextPet.stage,
          won: Boolean(won),
          lowestHpPct: typeof lowestHpPct === 'number' ? lowestHpPct : Math.round((remainingHpPct ?? 1) * 100),
          maxSingleHit: maxSingleHit ?? 0,
          combosTriggered: combosTriggered ?? 0,
          twinStrikesTriggered: twinStrikesTriggered ?? 0,
          miracleUsed: Boolean(miracleUsed),
          timestamp: now,
        });
      }
      return nextPet;
    });
  };

  const handleAdventureComplete = (result: AdventureBattleResult) => {
    const prevRank = computeTamerRankProgress(pet).rank;
    const prevCleared = pet.adventureClearedWave?.[result.zoneId] ?? 0;
    const nextCleared = result.won ? Math.max(prevCleared, result.waveNumber) : 0;
    const nextAdventureWaves = {
      ...(pet.adventureClearedWave || {}),
      [result.zoneId]: nextCleared,
    };
    const nextLifetimeWins = result.won ? getLifetimeBattlesWon(pet) + 1 : getLifetimeBattlesWon(pet);
    const nextRankProgress = computeTamerRankProgress({
      battlesWon: result.won ? pet.battlesWon + 1 : pet.battlesWon,
      lifetimeBattlesWon: nextLifetimeWins,
      adventureClearedWave: nextAdventureWaves,
    });
    const now = Date.now();

    setPet((prev) => {
      const prevWave = prev.adventureClearedWave?.[result.zoneId] ?? 0;
      const updatedWave = result.won ? Math.max(prevWave, result.waveNumber) : 0;
      const existingRelics = prev.ownedSpecialItems || [];
      const nextRelics =
        result.unlockedRelicId && !existingRelics.includes(result.unlockedRelicId)
          ? [...existingRelics, result.unlockedRelicId]
          : existingRelics;
      const unlockedRelicInfo = result.unlockedRelicId ? SPECIAL_ITEMS[result.unlockedRelicId] : undefined;
      const shouldAutoEquip = unlockedRelicInfo && prev.eggId === unlockedRelicInfo.eggId;
      const speciesObj = DIGIMON_DATABASE[prev.currentSpeciesId];
      const baseBattle = getEffectiveBattleStats(prev, speciesObj);
      const maxHp = Math.max(
        baseBattle.maxHp,
        Math.round(baseBattle.maxHp * getCombinedCombatBonuses(prev).hpMult)
      );
      const nextHp =
        typeof result.remainingHp === 'number'
          ? Math.max(0, Math.min(maxHp, Math.round(result.remainingHp)))
          : prev.currentHp;

      const statYield = result.won ? result.statYield : undefined;
      const hasStatYield = Boolean(
        statYield &&
          ((statYield.maxHp ?? 0) > 0 ||
            (statYield.maxMp ?? 0) > 0 ||
            (statYield.offense ?? 0) > 0 ||
            (statYield.defense ?? 0) > 0 ||
            (statYield.speed ?? 0) > 0 ||
            (statYield.brains ?? 0) > 0)
      );
      const nextBattleStats: BattleStats | undefined = hasStatYield
        ? {
            maxHp: baseBattle.maxHp + (statYield?.maxHp ?? 0),
            maxMp: baseBattle.maxMp + (statYield?.maxMp ?? 0),
            offense: baseBattle.offense + (statYield?.offense ?? 0),
            defense: baseBattle.defense + (statYield?.defense ?? 0),
            speed: baseBattle.speed + (statYield?.speed ?? 0),
            brains: baseBattle.brains + (statYield?.brains ?? 0),
          }
        : prev.battleStats;
      const hpYieldBonus = hasStatYield && nextHp > 0 ? (statYield?.maxHp ?? 0) : 0;
      const finalHp = hasStatYield
        ? Math.max(0, Math.min(nextBattleStats!.maxHp, nextHp + hpYieldBonus))
        : nextHp;

      const newEntry: BattleHistoryEntry = {
        id: `adv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        opponentName: result.opponentName || `Wave ${result.waveNumber} Opponent`,
        opponentSpeciesId: result.opponentSpeciesId,
        outcome: result.won ? 'win' : 'loss',
        mode: 'adventure',
        timestamp: Date.now(),
      };

      const nextStreak = result.won ? (prev.currentWinStreak ?? 0) + 1 : 0;
      let nextProfile = bumpBondScore(prev.tamerProfile, result.won ? 4 : 1, now);
      if (result.won && finalHp <= maxHp * 0.35) {
        nextProfile = appendBondMemory(nextProfile, {
          kind: 'comeback',
          summary: `Survived Wave ${result.waveNumber} on low HP in Adventure`,
          timestamp: now,
        });
      } else if (result.won && nextStreak > 0 && nextStreak % 3 === 0) {
        nextProfile = appendBondMemory(nextProfile, {
          kind: 'streak',
          summary: `Reached a ${nextStreak}-battle win streak`,
          timestamp: now,
        });
      }

      const oppId = result.opponentSpeciesId;
      const existingRec = oppId ? prev.rivalRecords?.[oppId] : undefined;
      const nextRivalRecords = oppId
        ? {
            ...(prev.rivalRecords || {}),
            [oppId]: {
              wins: (existingRec?.wins ?? 0) + (result.won ? 1 : 0),
              losses: (existingRec?.losses ?? 0) + (result.won ? 0 : 1),
              lastFoughtAt: now,
            },
          }
        : prev.rivalRecords;

      const updatedLifetimeWins = result.won ? getLifetimeBattlesWon(prev) + 1 : getLifetimeBattlesWon(prev);
      let nextCharms = prev.unlockedCharms;
      if (updatedLifetimeWins >= 3) {
        nextCharms = unlockCharmInList(nextCharms, 'trophy');
      }
      if (nextRankProgress.rank >= 3) {
        nextCharms = unlockCharmInList(nextCharms, 'star');
      }

      const hwMods = getHardwareModBonuses(prev);
      const crestTree = getCrestMasteryBonuses(prev);
      const jukebox = getActiveJukeboxBuffs(prev);
      const accountPerks = getAccountTitleAndDigidexPerks(prev);
      const advExp = Math.round(
        (result.strengthGained * 10 + result.dpGained) *
          getLegacyBonusExpMult(prev) *
          hwMods.expMult *
          jukebox.battleExpMult *
          accountPerks.battleExpMult
      );
      const advBonusShard =
        result.won && hwMods.shardDropChance > 0 && Math.random() < hwMods.shardDropChance ? 1 : 0;
      const healedFinalHp =
        result.won && finalHp > 0 && crestTree.postBattleHealPct > 0
          ? Math.min(maxHp, finalHp + Math.max(1, Math.round(maxHp * crestTree.postBattleHealPct)))
          : finalHp;

      let nextPetState: PetState = {
        ...prev,
        battlesTotal: prev.battlesTotal + 1,
        battlesWon: result.won ? prev.battlesWon + 1 : prev.battlesWon,
        lifetimeBattlesWon: updatedLifetimeWins,
        stageBattlesTotal: (prev.stageBattlesTotal ?? 0) + 1,
        stageBattlesWon: result.won ? (prev.stageBattlesWon ?? 0) + 1 : (prev.stageBattlesWon ?? 0),
        strength: prev.strength + result.strengthGained,
        dpPoints: prev.dpPoints + result.dpGained,
        battleExp: (prev.battleExp ?? 0) + advExp,
        effort: Math.min(10, (prev.effort ?? 0) + result.effortGained),
        digiBits: prev.digiBits + result.bitsGained,
        bigMeatStock: Math.max(0, prev.bigMeatStock - result.meatUsed) + result.meatGained,
        sirloinStock: (prev.sirloinStock ?? 0) + (result.sirloinGained ?? 0),
        mushroomStock: (prev.mushroomStock ?? 0) + (result.mushroomGained ?? 0),
        berryStock: (prev.berryStock ?? 0) + (result.berryGained ?? 0),
        carrotStock: (prev.carrotStock ?? 0) + (result.carrotGained ?? 0),
        broccoliStock: (prev.broccoliStock ?? 0) + (result.broccoliGained ?? 0),
        bananaStock: (prev.bananaStock ?? 0) + (result.bananaGained ?? 0),
        melonStock: (prev.melonStock ?? 0) + (result.melonGained ?? 0),
        fishStock: (prev.fishStock ?? 0) + (result.fishGained ?? 0),
        vitaminStock: Math.max(0, prev.vitaminStock - result.vitaminsUsed) + result.vitaminsGained,
        energy: Math.max(0, prev.energy - BATTLE_ENERGY_COST),
        lastEnergyRegenAt: prev.energy >= 100 ? now : (prev.lastEnergyRegenAt ?? now),
        battleStats: nextBattleStats,
        currentHp: healedFinalHp,
        lastHpRegenAt: now,
        ownedSpecialItems: nextRelics,
        equippedSpecialItem: shouldAutoEquip ? result.unlockedRelicId : prev.equippedSpecialItem,
        adventureClearedWave: {
          ...(prev.adventureClearedWave || {}),
          [result.zoneId]: updatedWave,
        },
        battleHistory: [newEntry, ...(prev.battleHistory || [])].slice(0, 10),
        currentWinStreak: nextStreak,
        rivalRecords: nextRivalRecords,
        unlockedCharms: nextCharms,
        dailyBounties: result.won
          ? advanceDailyBountyState(prev.dailyBounties, 'win_battles', 1, now)
          : prev.dailyBounties,
        tamerProfile: nextProfile,
        ...(advBonusShard > 0
          ? {
              companionSystems: {
                ...(prev.companionSystems || {}),
                dataShards: (prev.companionSystems?.dataShards ?? 0) + advBonusShard,
              },
            }
          : {}),
      };
      if (result.won && result.waveNumber === 6 && speciesObj) {
        const zoneName =
          ADVENTURE_ZONES.find((z) => z.id === result.zoneId)?.name || 'Biome Sector';
        nextPetState = appendDigiMemory(nextPetState, {
          kind: 'adventure_clear',
          title: `${zoneName} Cleared`,
          subtitle: `Conquered Wave 6 Boss (${result.opponentName || 'Zone Guardian'})`,
          speciesId: speciesObj.id,
          digimonName: prev.nickname?.trim() || speciesObj.name,
          stage: prev.stage,
          timestamp: now,
          statSummary: `STR +${result.strengthGained} · DP +${result.dpGained} · +${result.bitsGained} Bits`,
        });
      }
      if ((result.perfectHits || 0) > 0 || (result.assistUses || 0) > 0) {
        nextPetState = applyMasteryDelta(nextPetState, {
          perfectCombos: result.perfectHits || 0,
          assistStrike: result.assistUses || 0,
        });
      }
      if ((result.assistUses || 0) > 0 && nextPetState.companionSystems?.assistPartnerSpeciesId) {
        nextPetState = recordAssistBondOnPet(
          nextPetState,
          nextPetState.companionSystems.assistPartnerSpeciesId,
          result.won ? 2 : 1
        );
      }
      if (result.moveUsageCounts && Object.keys(result.moveUsageCounts).length > 0) {
        nextPetState = recordMoveProficiencyOnPet(nextPetState, result.moveUsageCounts).nextPet;
      }
      nextPetState = advanceWantedContractsFromBattle(
        nextPetState,
        {
          won: result.won,
          enemySpeciesId: result.opponentSpeciesId,
          perfectHits: result.perfectHits,
          remainingHpPct: maxHp > 0 ? healedFinalHp / maxHp : 0,
        },
        now
      ).nextPet;
      nextPetState = consumeMealBuffBattleCharge(nextPetState);
      nextPetState = consumeXOverclockBattleCharge(nextPetState);
      if (result.won) {
        nextPetState = evaluateAndRecordBattleHighlight(nextPetState, {
          mode: 'adventure',
          opponentName: result.opponentName || `Wave ${result.waveNumber} Opponent`,
          opponentSpeciesId: result.opponentSpeciesId,
          partnerName: nextPetState.nickname?.trim() || speciesObj?.name || 'Partner',
          speciesId: nextPetState.currentSpeciesId,
          stage: nextPetState.stage,
          won: true,
          lowestHpPct:
            typeof result.lowestHpPct === 'number'
              ? result.lowestHpPct
              : maxHp > 0
              ? Math.round((healedFinalHp / maxHp) * 100)
              : 100,
          maxSingleHit: result.maxSingleHit ?? 0,
          combosTriggered: result.combosTriggered ?? 0,
          twinStrikesTriggered: result.twinStrikesTriggered ?? 0,
          miracleUsed: Boolean(result.miracleUsed),
          timestamp: now,
        });
      }
      if (result.won) {
        nextPetState = bumpRaisingHabit(nextPetState, 'colosseumWins', 1);
        nextPetState = advancePartnerWish(nextPetState, 'win_battle', undefined, now).nextPet;
      }
      return nextPetState;
    });

    if (result.won && nextRankProgress.rank > prevRank) {
      triggerRankUpCelebration(nextRankProgress.rank, nextRankProgress.title);
      return;
    }

    if (result.won) {
      const relicNote = result.unlockedRelicId
        ? ` · Unlocked ${SPECIAL_ITEMS[result.unlockedRelicId]?.shortName || result.unlockedRelicId}!`
        : '';
      const bonusFoods = [
        result.sirloinGained ? `+${result.sirloinGained} Sirloin` : '',
        result.mushroomGained ? `+${result.mushroomGained} Mushroom` : '',
        result.berryGained ? `+${result.berryGained} Berry` : '',
      ]
        .filter(Boolean)
        .join(', ');
      const yieldTags = result.statYield ? formatStatYieldTags(result.statYield).join(', ') : '';
      showNotification(
        `Adventure Wave ${result.waveNumber} Cleared! +${result.strengthGained} STR, +${result.bitsGained} Bits${yieldTags ? ` · ${yieldTags}` : ''}${bonusFoods ? ` · ${bonusFoods}` : ''}${relicNote}`
      );
    } else {
      showNotification(
        `Defeated in Wave ${result.waveNumber}! Area reset to Wave 1 (+${result.strengthGained} STR, +${result.dpGained} DP).`
      );
    }
  };

  // ROOM CUSTOMIZATION
  const handleBuyFurniture = (item: FurnitureItem) => {
    if (!isRankRequirementMet(pet, item.minTamerRank)) {
      sound.playAlert();
      const tier = getTamerRankTier(item.minTamerRank || 1);
      showNotification(`🔒 Requires Rank ${tier.rank} (${tier.title}) for ${item.name}!`);
      return;
    }
    setPet((prev) => ({
      ...prev,
      digiBits: prev.digiBits - item.price,
    }));
  };

  const handlePlaceFurniture = (furnitureId: string, x: number, y: number) => {
    setPet((prev) => ({
      ...prev,
      placedFurniture: [
        ...prev.placedFurniture,
        { instanceId: `inst-${Date.now()}-${Math.random()}`, furnitureId, x, y },
      ],
    }));
    showNotification('Placed new decoration in your Digi-Room! 🛋️');
  };

  const handleRemoveFurniture = (instanceId: string) => {
    setPet((prev) => ({
      ...prev,
      placedFurniture: prev.placedFurniture.filter((f) => f.instanceId !== instanceId),
    }));
    showNotification('Removed decoration from room.');
  };

  const handleUpdateFurniturePosition = (instanceId: string, x: number, y: number) => {
    setPet((prev) => ({
      ...prev,
      placedFurniture: prev.placedFurniture.map((f) =>
        f.instanceId === instanceId ? { ...f, x, y } : f
      ),
    }));
  };

  const handleBuyShopItem = (itemId: ShopItemId, cost: number) => {
    const itemRankRequirements: Partial<Record<ShopItemId, number>> = {
      sirloin: 2,
      forage_basket: 2,
      training_chip: 3,
      miracle_elixir: 4,
      sovereign_core: 5,
    };
    const requiredRank = itemRankRequirements[itemId] ?? 1;
    if (!isRankRequirementMet(pet, requiredRank)) {
      sound.playAlert();
      const tier = getTamerRankTier(requiredRank);
      showNotification(`🔒 Requires Rank ${tier.rank} (${tier.title}) to unlock this item!`);
      return;
    }

    const needsActivePartner =
      itemId === 'training_chip' || itemId === 'miracle_elixir' || itemId === 'sovereign_core';
    if (needsActivePartner && !requireAliveAndHatched()) {
      return;
    }

    const itemMinPrices: Partial<Record<ShopItemId, number>> = {
      meat: 175,
      meat_bundle: 775,
      medicine: 375,
      vitamin: 300,
      vitamin_bundle: 1325,
      recovery_small: HEAL_ITEM_SPECS.recovery_small.price,
      recovery_medium: HEAL_ITEM_SPECS.recovery_medium.price,
      recovery_large: HEAL_ITEM_SPECS.recovery_large.price,
      recovery_max: HEAL_ITEM_SPECS.recovery_max.price,
      sirloin: 1200,
      forage_basket: 1900,
      fresh_fish: 260,
      produce_crate: 1360,
      training_chip: 6250,
      miracle_elixir: 8750,
      sovereign_core: 17000,
    };
    const effectiveCost = Math.max(cost, itemMinPrices[itemId] ?? 0);

    if (pet.digiBits < effectiveCost) {
      sound.playAlert();
      showNotification('Not enough DigiBits! Win Colosseum battles or train in mini-games!');
      return;
    }

    let purchaseMessage = `Purchased item from Bazaar! 🪙 (-${effectiveCost} Bits)`;
    if (
      itemId === 'recovery_small' ||
      itemId === 'recovery_medium' ||
      itemId === 'recovery_large' ||
      itemId === 'recovery_max'
    ) {
      const spec = HEAL_ITEM_SPECS[itemId];
      purchaseMessage = `Bought ${spec.name} (${spec.tierLabel})! (-${effectiveCost} Bits · Added to Recovery Pouch)`;
    } else if (itemId === 'forage_basket') {
      purchaseMessage = `Bought Trail Ration Crate! (-${effectiveCost} Bits · +2 Digi-Mushrooms & +2 Digi-Berries)`;
    } else if (itemId === 'fresh_fish') {
      purchaseMessage = `Bought Fresh Digi-Fish! (-${effectiveCost} Bits · +1 Digi-Fish)`;
    } else if (itemId === 'produce_crate') {
      purchaseMessage = `Bought Garden Produce Crate! (-${effectiveCost} Bits · +2 Carrots, Broccoli, Bananas & Melon)`;
    } else if (itemId === 'training_chip') {
      purchaseMessage = `Installed Gym Mastery Chip! (-${effectiveCost} Bits · +6 OFF/DEF, +4 SPD/BRN, +2 Effort, +25 EXP)`;
    } else if (itemId === 'miracle_elixir') {
      purchaseMessage = `Applied Royal Miracle Elixir! (-${effectiveCost} Bits · 100% Battle HP, Hunger & Energy, Cure, +30 Happy, +15 DP)`;
    } else if (itemId === 'sovereign_core') {
      purchaseMessage = `Merged Sovereign Data Core! (-${effectiveCost} Bits · +12 All RPG Stats, +15 STR, +30 DP, +100 EXP)`;
    }

    setPet((prev) => {
      const speciesObj = DIGIMON_DATABASE[prev.currentSpeciesId];
      const baseBattle = getEffectiveBattleStats(prev, speciesObj);
      let bigMeatStock = prev.bigMeatStock;
      let sirloinStock = prev.sirloinStock ?? 0;
      let mushroomStock = prev.mushroomStock ?? 0;
      let berryStock = prev.berryStock ?? 0;
      let carrotStock = prev.carrotStock ?? 0;
      let broccoliStock = prev.broccoliStock ?? 0;
      let bananaStock = prev.bananaStock ?? 0;
      let melonStock = prev.melonStock ?? 0;
      let fishStock = prev.fishStock ?? 0;
      let recoverySmallStock = prev.recoverySmallStock ?? 0;
      let recoveryMediumStock = prev.recoveryMediumStock ?? 0;
      let recoveryLargeStock = prev.recoveryLargeStock ?? 0;
      let recoveryMaxStock = prev.recoveryMaxStock ?? 0;
      let vitaminStock = prev.vitaminStock;
      let isSick = prev.isSick;
      let hunger = prev.hunger;
      let energy = prev.energy;
      let happiness = prev.happiness;
      let strength = prev.strength;
      let dpPoints = prev.dpPoints;
      let effort = prev.effort ?? 0;
      let battleExp = prev.battleExp ?? 0;
      let battleStats = prev.battleStats;
      let currentHp = prev.currentHp;
      let lastHpRegenAt = prev.lastHpRegenAt;
      let careCallStartedAt = prev.careCallStartedAt;
      let lastHungerDropAt = prev.lastHungerDropAt;
      let sickSince = prev.sickSince;
      let neglectTicks = prev.neglectTicks;

      if (itemId === 'meat') {
        bigMeatStock += 1;
      } else if (itemId === 'meat_bundle') {
        bigMeatStock += 5;
      } else if (itemId === 'sirloin') {
        sirloinStock += 1;
      } else if (itemId === 'forage_basket') {
        mushroomStock += 2;
        berryStock += 2;
      } else if (itemId === 'fresh_fish') {
        fishStock += 1;
      } else if (itemId === 'produce_crate') {
        carrotStock += 2;
        broccoliStock += 2;
        bananaStock += 2;
        melonStock += 2;
      } else if (itemId === 'recovery_small') {
        recoverySmallStock += 1;
      } else if (itemId === 'recovery_medium') {
        recoveryMediumStock += 1;
      } else if (itemId === 'recovery_large') {
        recoveryLargeStock += 1;
      } else if (itemId === 'recovery_max') {
        recoveryMaxStock += 1;
      } else if (itemId === 'vitamin') {
        vitaminStock += 1;
      } else if (itemId === 'vitamin_bundle') {
        vitaminStock += 5;
      } else if (itemId === 'medicine') {
        isSick = false;
        sickSince = undefined;
        neglectTicks = 0;
      } else if (itemId === 'training_chip') {
        effort = Math.min(10, effort + 2);
        battleExp += 25;
        strength += 5;
        battleStats = {
          ...baseBattle,
          offense: baseBattle.offense + 6,
          defense: baseBattle.defense + 6,
          speed: baseBattle.speed + 4,
          brains: baseBattle.brains + 4,
        };
      } else if (itemId === 'miracle_elixir') {
        const now = Date.now();
        hunger = 100;
        energy = 100;
        happiness = Math.min(100, happiness + 30);
        dpPoints += 15;
        currentHp = baseBattle.maxHp;
        lastHpRegenAt = now;
        isSick = false;
        sickSince = undefined;
        neglectTicks = 0;
        careCallStartedAt = undefined;
        lastHungerDropAt = now;
      } else if (itemId === 'sovereign_core') {
        battleExp += 100;
        strength += 15;
        dpPoints += 30;
        effort = Math.min(10, effort + 3);
        const nextMaxHp = baseBattle.maxHp + 40;
        battleStats = {
          maxHp: nextMaxHp,
          maxMp: baseBattle.maxMp + 15,
          offense: baseBattle.offense + 12,
          defense: baseBattle.defense + 12,
          speed: baseBattle.speed + 12,
          brains: baseBattle.brains + 12,
        };
        if (typeof currentHp === 'number') {
          currentHp = Math.min(nextMaxHp, currentHp + 40);
        }
      }

      return {
        ...prev,
        digiBits: prev.digiBits - effectiveCost,
        bigMeatStock,
        sirloinStock,
        mushroomStock,
        berryStock,
        carrotStock,
        broccoliStock,
        bananaStock,
        melonStock,
        fishStock,
        recoverySmallStock,
        recoveryMediumStock,
        recoveryLargeStock,
        recoveryMaxStock,
        vitaminStock,
        isSick,
        sickSince,
        neglectTicks,
        hunger,
        energy,
        happiness,
        strength,
        dpPoints,
        effort,
        battleExp,
        battleStats,
        currentHp,
        lastHpRegenAt,
        careCallStartedAt,
        lastHungerDropAt,
        tamerProfile:
          itemId === 'medicine' || itemId === 'miracle_elixir'
            ? clearVitaminHistoryProfile(prev.tamerProfile)
            : prev.tamerProfile,
      };
    });

    showNotification(purchaseMessage);
  };

  const handleOpenMysteryCapsule = (): CapsuleRewardResult | null => {
    const CAPSULE_COST = 1200;
    const currentPet = petRef.current;
    if (currentPet.digiBits < CAPSULE_COST) {
      sound.playAlert();
      showNotification('Need 1200 Bits to spin the Mystery Capsule Machine!');
      return null;
    }

    const ownedCharms = new Set<KeychainCharmId>(
      currentPet.unlockedCharms?.length ? currentPet.unlockedCharms : ['crest']
    );
    const missingCapsuleCharm = (['meat', 'star', 'trophy'] as KeychainCharmId[]).find(
      (id) => !ownedCharms.has(id)
    );

    const roll = Math.random();
    const spinId = `cap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let reward: CapsuleRewardResult;

    if (roll < 0.14) {
      if (missingCapsuleCharm) {
        const charmNames: Record<KeychainCharmId, string> = {
          crest: 'Crest Gem',
          egg: 'Digitama',
          meat: 'Big Meat',
          trophy: 'Gold Cup',
          star: 'Prism Star',
        };
        reward = {
          id: spinId,
          title: `Rare Keychain: ${charmNames[missingCapsuleCharm]}!`,
          subtitle: 'Attached to your Digivice keychain tray +80 Bits',
          rarity: 'Jackpot',
          charmUnlocked: missingCapsuleCharm,
          bitsGain: 80,
        };
      } else {
        reward = {
          id: spinId,
          title: 'Golden Core Jackpot!',
          subtitle: '+320 Bits · +1 Prime Sirloin',
          rarity: 'Jackpot',
          bitsGain: 320,
          sirloinGain: 1,
        };
      }
    } else if (roll < 0.34) {
      if (Math.random() < 0.5) {
        reward = {
          id: spinId,
          title: 'Gourmet Feast Capsule',
          subtitle: '+1 Prime Sirloin · +2 Digi-Berries',
          rarity: 'Super Rare',
          sirloinGain: 1,
          berryGain: 2,
        };
      } else {
        reward = {
          id: spinId,
          title: 'Arena Medic Capsule',
          subtitle: '+1 HP Floppy S · +2 Vitamins',
          rarity: 'Super Rare',
          recoverySmallGain: 1,
          vitaminGain: 2,
        };
      }
    } else if (roll < 0.66) {
      if (Math.random() < 0.5) {
        reward = {
          id: spinId,
          title: 'Vitality Pack',
          subtitle: '+2 Vitamins · +95 Bits',
          rarity: 'Rare',
          vitaminGain: 2,
          bitsGain: 95,
        };
      } else {
        reward = {
          id: spinId,
          title: 'Sparkling Bit Cache',
          subtitle: '+280 Bits refunded!',
          rarity: 'Rare',
          bitsGain: 280,
        };
      }
    } else if (Math.random() < 0.5) {
      reward = {
        id: spinId,
        title: 'Berry Forage Ball',
        subtitle: '+3 Digi-Berries · +50 Bits',
        rarity: 'Common',
        berryGain: 3,
        bitsGain: 50,
      };
    } else {
      reward = {
        id: spinId,
        title: 'Bento Meat Capsule',
        subtitle: '+3 Big Meat · +1 Vitamin',
        rarity: 'Common',
        meatGain: 3,
        vitaminGain: 1,
      };
    }

    setPet((prev) => {
      if (prev.digiBits < CAPSULE_COST) return prev;
      return {
        ...prev,
        digiBits: prev.digiBits - CAPSULE_COST + (reward.bitsGain ?? 0),
        bigMeatStock: prev.bigMeatStock + (reward.meatGain ?? 0),
        sirloinStock: (prev.sirloinStock ?? 0) + (reward.sirloinGain ?? 0),
        berryStock: (prev.berryStock ?? 0) + (reward.berryGain ?? 0),
        vitaminStock: prev.vitaminStock + (reward.vitaminGain ?? 0),
        recoverySmallStock: (prev.recoverySmallStock ?? 0) + (reward.recoverySmallGain ?? 0),
        recoveryMediumStock: (prev.recoveryMediumStock ?? 0) + (reward.recoveryMediumGain ?? 0),
        capsuleSpins: (prev.capsuleSpins ?? 0) + 1,
        unlockedCharms: reward.charmUnlocked
          ? unlockCharmInList(prev.unlockedCharms, reward.charmUnlocked)
          : prev.unlockedCharms,
        equippedCharm: reward.charmUnlocked || prev.equippedCharm || 'crest',
      };
    });

    if (reward.rarity === 'Jackpot') {
      triggerCelebrationBurst(['#fbbf24', '#c084fc', '#38bdf8', '#ffffff']);
    }
    showNotification(`🎁 Capsule Opened: ${reward.title}!`);
    return reward;
  };

  const handleSelectCharm = (charmId: KeychainCharmId) => {
    sound.playButton();
    triggerHaptic('light');
    setPet((prev) => ({
      ...prev,
      equippedCharm: charmId,
    }));
    showNotification('✨ Equipped Digivice keychain charm!');
  };

  const handleClaimDailyBounty = (bountyId: string) => {
    const res = applyDailyBountyClaim(petRef.current, bountyId, Date.now());
    if (!res) {
      sound.playAlert();
      return;
    }
    setPet(res.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    if (res.streakBonusAwarded) {
      triggerCelebrationBurst(['#fbbf24', '#38bdf8', '#c084fc', '#ffffff']);
    }
    showNotification(`📜 Bounty Claimed! ${res.rewardText}`);
  };

  const handleClaimWantedContract = (contractId: string) => {
    const res = claimWantedContractOnPet(petRef.current, contractId, Date.now());
    if (!res) {
      sound.playAlert();
      return;
    }
    setPet(res.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    if (res.contract.rewardCores > 0) {
      triggerCelebrationBurst(['#fbbf24', '#f43f5e', '#38bdf8', '#ffffff']);
    }
    showNotification(
      `🎯 Wanted Contract Claimed! +${res.contract.rewardBits} Bits, +${res.contract.rewardShards} Shards${res.contract.rewardCores > 0 ? `, +${res.contract.rewardCores} Boss Core` : ''}`
    );
  };

  const handleBuyBlackMarket = (offerId: string) => {
    const res = purchaseBlackMarketOfferOnPet(petRef.current, offerId, Date.now());
    if (!res) {
      sound.playAlert();
      showNotification('Need more Digi-Bits or deal already claimed today.');
      return;
    }
    setPet(res.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    showNotification(`🕶️ Black Market Deal: Acquired ${res.offer.title}!`);
  };

  const handleUpgradeHardwareMod = (modId: HardwareModId) => {
    const res = upgradeHardwareModOnPet(petRef.current, modId);
    if (!res) {
      sound.playAlert();
      showNotification('Need more Data Shards, Boss Cores, or Digi-Bits to upgrade!');
      return;
    }
    setPet(res.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    triggerCelebrationBurst(['#22d3ee', '#fbbf24', '#c084fc', '#ffffff']);
    showNotification(`🔧 Upgraded ${res.spec.name} to Lv.${res.nextLevel}!`);
  };

  const handleSelectAura = (auraId: PartnerAuraId) => {
    if (auraId === 'none') {
      setPet((prev) => ({
        ...prev,
        companionSystems: {
          ...(prev.companionSystems || {}),
          equippedAura: 'none',
        },
      }));
      sound.playButton();
      showNotification('Cleared Partner Pixel Aura.');
      return;
    }
    const res = craftOrUnlockAuraOnPet(petRef.current, auraId);
    if (!res) {
      sound.playAlert();
      showNotification('Complete the milestone or gather enough Shards/Cores/Bits to forge this Aura!');
      return;
    }
    setPet(res.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    showNotification(`✨ Equipped ${res.spec.name} Pixel Aura!`);
  };

  const handleClaimPartnerWish = () => {
    const res = claimPartnerWishOnPet(petRef.current, Date.now());
    if (!res) {
      sound.playAlert();
      return;
    }
    setPet(res.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    triggerCelebrationBurst(['#ec4899', '#fbbf24', '#38bdf8', '#ffffff']);
    showNotification('💖 Partner Wish Granted! +15 Mood, +12 Energy, +6 Bond, +2 Shards & +45 Bits!');
  };

  const handleRerollPartnerWish = () => {
    const res = rerollPartnerWishOnPet(petRef.current, Date.now());
    if (!res) {
      sound.playAlert();
      showNotification('Already used today’s free Partner Wish reroll.');
      return;
    }
    setPet(res.nextPet);
    sound.playButton();
    showNotification(`🔄 New Partner Wish: ${res.wish.title}`);
  };

  const handleSparHallOfFameLegend = (entryId: string) => {
    setIsMemoriesOpen(false);
    setPendingSparLegendId(entryId);
    handleOpenBattleMenu('colosseum');
  };

  const handleCookBento = (recipeId: BentoRecipeId) => {
    if (!requireAliveAndHatched()) return;
    const now = Date.now();
    const preview = cookBentoOnPet(petRef.current, recipeId, now);
    if (!preview) {
      sound.playAlert();
      showNotification('Not enough pantry ingredients or Bits for this Bento.');
      return;
    }
    sound.playEat();
    triggerHaptic('success');
    setHudAction({ pose: 'eating', nonce: now + Math.random(), eatItem: 'sirloin' });
    setPet((prev) => {
      const res = cookBentoOnPet(prev, recipeId, now);
      if (!res) return prev;
      let cooked = res.nextPet;
      const isGourmet = getEarnedRaisingQuirks(prev).some((q) => q.id === 'gourmet_foodie');
      if (isGourmet) {
        const bonusMood = Math.max(1, Math.round(res.recipe.happinessDelta * 0.25));
        cooked = {
          ...cooked,
          happiness: Math.min(100, cooked.happiness + bonusMood),
        };
      }
      cooked = {
        ...cooked,
        dailyBounties: advanceDailyBountyState(cooked.dailyBounties, 'feed_favorite', 1, now),
      };
      return advancePartnerWish(cooked, 'feed_favorite', undefined, now).nextPet;
    });
    const buffTag = preview.recipe.buff ? ` · ${preview.recipe.buff.label}` : '';
    showNotification(`🍱 Cooked ${preview.recipe.name}!${buffTag}`);
  };

  const handleSaveScrapbookCard = (card: ScrapbookCardEntry) => {
    setPet((prev) => saveScrapbookCardOnPet(prev, card));
    sound.playButton();
    triggerHaptic('success');
    showNotification(`📸 Saved "${card.title}" to Memories → Scrapbook!`);
  };

  const handleDeleteScrapbookCard = (cardId: string) => {
    setPet((prev) => deleteScrapbookCardOnPet(prev, cardId));
    sound.playButton();
    showNotification('Removed snapshot card from Scrapbook.');
  };

  const handleChallengeOutbreak = () => {
    if (!requireAliveAndHatched()) return;
    setIsDigiFarmOpen(false);
    setBossInvasionAlert(null);
    setPendingOutbreakBattle(true);
    handleOpenBattleMenu('colosseum');
  };

  // Auto-dismiss home-screen Boss Invasion banner after 30 seconds
  useEffect(() => {
    if (!bossInvasionAlert) return;
    const updateCountdown = () => {
      const remMs = bossInvasionAlert.expiresAt - Date.now();
      if (remMs <= 0) {
        setBossInvasionAlert(null);
        setBossInvasionSecsLeft(0);
      } else {
        setBossInvasionSecsLeft(Math.ceil(remMs / 1000));
      }
    };
    updateCountdown();
    const timerId = window.setInterval(updateCountdown, 500);
    return () => window.clearInterval(timerId);
  }, [bossInvasionAlert]);

  // Ambient random Boss Invasion encounters (never immediately on app open; 30s limited window)
  useEffect(() => {
    const STORAGE_KEY = 'digipet_next_boss_invasion_at';
    const INVASION_STARTUP_GRACE_MS = 120_000; // Wait at least 2 min after app open
    const INVASION_BANNER_DURATION_MS = 30_000; // Show for 30s max
    const rollNextInvasionAt = (fromMs: number) =>
      fromMs + (4 + Math.random() * 8) * 60 * 1000; // random 4–12 min cooldown

    try {
      const nowInit = Date.now();
      const stored = Number(localStorage.getItem(STORAGE_KEY) || '0');
      if (!stored || !Number.isFinite(stored) || stored < nowInit + INVASION_STARTUP_GRACE_MS) {
        localStorage.setItem(STORAGE_KEY, String(rollNextInvasionAt(nowInit)));
      }
    } catch {}

    const id = window.setInterval(() => {
      if (bossInvasionAlert) return;
      const now = Date.now();
      if (now - appOpenedAtRef.current < INVASION_STARTUP_GRACE_MS) return;

      const p = petRef.current;
      if (
        !p ||
        p.isDead ||
        p.isFrozen ||
        p.isSleeping ||
        p.lightsOff ||
        p.stage === 'egg' ||
        p.stage === 'fresh' ||
        isColosseumOpen ||
        isAdventureOpen ||
        isTrainingOpen ||
        isRoomOpen ||
        isDigiFarmOpen ||
        isShopOpen ||
        isInventoryOpen ||
        isSpireOpen ||
        isGrandPrixOpen ||
        isTrialsOpen ||
        isFoodGameOpen ||
        isDataDashOpen ||
        isRhythmBlitzOpen ||
        isFirewallBreakerOpen ||
        isFishingOpen ||
        isExcavationOpen
      ) {
        return;
      }

      let nextAt = 0;
      try {
        nextAt = Number(localStorage.getItem(STORAGE_KEY) || '0');
      } catch {}
      if (now < nextAt) return;

      // Extra surprise roll so invasions genuinely feel random
      if (Math.random() > 0.35) return;

      const outbreak = buildVirusOutbreak(p, now);
      const bossSp = DIGIMON_DATABASE[outbreak.bossSpeciesId];
      setPet((prev) => ({
        ...prev,
        companionSystems: {
          ...(prev.companionSystems || {}),
          virusOutbreak: outbreak,
        },
      }));
      setBossInvasionSecsLeft(Math.round(INVASION_BANNER_DURATION_MS / 1000));
      setBossInvasionAlert({
        bossName: bossSp?.name || 'Rogue Boss',
        bossSpeciesId: outbreak.bossSpeciesId,
        tierLabel: outbreak.tierLabel,
        rewardBits: outbreak.rewardBits,
        rewardShards: outbreak.rewardShards,
        rewardCores: outbreak.rewardCores,
        expiresAt: now + INVASION_BANNER_DURATION_MS,
      });
      try {
        localStorage.setItem(STORAGE_KEY, String(rollNextInvasionAt(now)));
      } catch {}
      sound.playAlert();
      triggerHaptic('heavy');
    }, 30000);

    return () => window.clearInterval(id);
  }, [
    bossInvasionAlert,
    isColosseumOpen,
    isAdventureOpen,
    isTrainingOpen,
    isRoomOpen,
    isDigiFarmOpen,
    isShopOpen,
    isInventoryOpen,
    isSpireOpen,
    isGrandPrixOpen,
    isTrialsOpen,
    isFoodGameOpen,
    isDataDashOpen,
    isRhythmBlitzOpen,
    isFirewallBreakerOpen,
    isFishingOpen,
    isExcavationOpen,
  ]);

  const handleVirusOutbreakVictory = () => {
    const now = Date.now();
    const preview = resolveVirusOutbreakVictoryOnPet(petRef.current, now);
    if (!preview) return;
    setPet((prev) => resolveVirusOutbreakVictoryOnPet(prev, now)?.nextPet || prev);
    triggerHaptic('success');
    showNotification(
      `🛡️ ${preview.cleared.tierLabel} Neutralized! +${preview.cleared.rewardCores} Boss Core${preview.cleared.rewardCores > 1 ? 's' : ''}, +${preview.cleared.rewardShards} Shards, +${preview.cleared.rewardBits} Bits!`
    );
  };

  const handleDispatchFarm = (
    slotIndex: number,
    missionId: DigiFarmMissionId,
    speciesId: string
  ) => {
    const now = Date.now();
    const spName = DIGIMON_DATABASE[speciesId]?.name || 'Partner';
    const wasAssist = petRef.current.companionSystems?.assistPartnerSpeciesId === speciesId;
    setPet((prev) => dispatchFarmExpedition(prev, slotIndex, missionId, speciesId, now));
    showNotification(
      wasAssist
        ? `🧭 Dispatched ${spName} on Digi-Farm expedition (removed from Battle Backup).`
        : `🧭 Dispatched ${spName} on Digi-Farm expedition!`
    );
  };

  const handleClaimFarm = (slotIndex: number) => {
    const res = claimFarmExpedition(petRef.current, slotIndex, Date.now());
    if (!res) {
      sound.playAlert();
      return;
    }
    setPet(res.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    showNotification(`📦 ${res.partnerName} returned: ${res.summaryText}`);
  };

  const handleClaimAllFarm = () => {
    const res = claimAllFarmExpeditions(petRef.current, Date.now());
    if (!res) {
      sound.playAlert();
      return;
    }
    setPet(res.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    showNotification(
      `📦 Claimed ${res.claimedCount} expedition${res.claimedCount > 1 ? 's' : ''}: ${res.summaryText}`
    );
  };

  const handleRecallFarm = (slotIndex: number) => {
    const res = recallFarmExpeditionWithLoss(petRef.current, slotIndex, Date.now());
    if (!res) return;
    setPet(res.nextPet);
    showNotification(
      `Recalled ${res.partnerName} early (lost most expedition loot · salvaged: ${res.preview.summaryText}).`
    );
  };

  const handleSelectAssistPartner = (speciesId: string | null) => {
    if (speciesId && isSpeciesOnDigiFarm(petRef.current, speciesId)) {
      const spName = DIGIMON_DATABASE[speciesId]?.name || 'That partner';
      sound.playAlert();
      showNotification(
        `🌾 ${spName} is currently on a Digi-Farm expedition! Recall or wait until it returns to use as Battle Backup.`
      );
      return;
    }
    setPet((prev) => ({
      ...prev,
      companionSystems: {
        ...(prev.companionSystems || {}),
        assistPartnerSpeciesId: speciesId,
      },
    }));
    const spName = speciesId ? DIGIMON_DATABASE[speciesId]?.name : null;
    showNotification(
      spName ? `🤝 Tag-Team Assist set to ${spName}!` : 'Tag-Team Assist partner cleared.'
    );
  };

  const handleSelectAssistStance = (stanceId: AssistStanceId) => {
    setPet((prev) => ({
      ...prev,
      companionSystems: {
        ...(prev.companionSystems || {}),
        assistStance: stanceId,
      },
    }));
    const spec = getAssistStanceSpec(stanceId);
    sound.playButton();
    showNotification(`🛡️ Tag-Team Stance: ${spec.name} (${spec.shortLabel})`);
  };

  const handleToggleBattleDirective = (directiveId: BattleDirectiveId) => {
    setPet((prev) => toggleBattleDirectiveOnPet(prev, directiveId));
  };

  const handleTriggerOverclock = () => {
    const outcome = triggerXOverclockOnPet(petRef.current);
    if (!outcome) {
      sound.playAlert();
      showNotification(`Requires ${OVERCLOCK_COST.cores} Boss Cores + ${OVERCLOCK_COST.shards} Data Shards (and an active partner) to trigger X-Overclock.`);
      return;
    }
    setPet(outcome.nextPet);
    sound.playEvolution();
    triggerHaptic('success');
    triggerCelebrationBurst(['#f43f5e', '#fbbf24', '#ffffff']);
    showNotification(`⚡ X-OVERCLOCK AWAKENED! Active for ${outcome.state.activeBattles} battles!`);
  };

  const handleUnlockCrestNode = (nodeId: CrestMasteryNodeId) => {
    const outcome = unlockCrestNodeOnPet(petRef.current, nodeId);
    if (!outcome) {
      sound.playAlert();
      showNotification('Unlock the matching Crest relic first, and bring enough Boss Cores, Data Shards, and DigiBits.');
      return;
    }
    setPet(outcome.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    triggerCelebrationBurst(['#fbbf24', '#38bdf8', '#c084fc', '#ffffff']);
    showNotification(`🌟 Unlocked ${outcome.node.name} (${outcome.node.shortEffect})!`);
  };

  const handleReplyPostcard = (optionId: string) => {
    const outcome = replyToPostcardOnPet(petRef.current, currentSpecies, optionId);
    if (!outcome) return;
    setPet(outcome.nextPet);
    sound.playHappy();
    triggerHaptic('medium');
    showNotification(outcome.replyLine);
  };

  const handleBuyChip = (chipId: DigiChipId) => {
    const spec = DIGI_CHIP_MAP[chipId];
    if (!spec) return;
    const current = petRef.current;
    const owned = current.companionSystems?.ownedChips || [];
    if (owned.includes(chipId)) {
      showNotification(`⚡ ${spec.name} is already owned.`);
      return;
    }
    if (current.digiBits < spec.price) {
      sound.playAlert();
      showNotification(`Need ${spec.price} Bits to unlock ${spec.name}.`);
      return;
    }
    const rank = computeTamerRankProgress(current).rank;
    const maxSlots = getAvailableChipSlots(rank);
    const equipped = current.companionSystems?.equippedChips || [];
    const nextEquipped = equipped.length < maxSlots ? [...equipped, chipId] : equipped;

    setPet((prev) => ({
      ...prev,
      digiBits: prev.digiBits - spec.price,
      companionSystems: {
        ...(prev.companionSystems || {}),
        ownedChips: [...(prev.companionSystems?.ownedChips || []), chipId],
        equippedChips: nextEquipped,
      },
    }));
    sound.playVictory();
    triggerHaptic('success');
    showNotification(
      nextEquipped.length > equipped.length
        ? `⚡ Purchased & equipped ${spec.name}!`
        : `⚡ Purchased ${spec.name}! Equip it in the Digi-Chip Grid.`
    );
  };

  const handleToggleEquipChip = (chipId: DigiChipId) => {
    const spec = DIGI_CHIP_MAP[chipId];
    if (!spec) return;
    const current = petRef.current;
    const rank = computeTamerRankProgress(current).rank;
    const maxSlots = getAvailableChipSlots(rank);
    const owned = current.companionSystems?.ownedChips || [];
    if (!owned.includes(chipId)) return;
    const equipped = current.companionSystems?.equippedChips || [];
    if (equipped.includes(chipId)) {
      setPet((prev) => ({
        ...prev,
        companionSystems: {
          ...(prev.companionSystems || {}),
          equippedChips: (prev.companionSystems?.equippedChips || []).filter((id) => id !== chipId),
        },
      }));
      sound.playButton();
      showNotification(`Unequipped ${spec.name}.`);
      return;
    }
    const familyRoot = getChipFamilyRoot(chipId);
    const filteredSameFamily = equipped.filter((id) => getChipFamilyRoot(id) !== familyRoot);
    const swappedSibling = filteredSameFamily.length < equipped.length;
    if (!swappedSibling && equipped.length >= maxSlots) {
      sound.playAlert();
      showNotification(`Chip Grid full (${maxSlots}/${maxSlots} slots). Unequip one first!`);
      return;
    }
    setPet((prev) => ({
      ...prev,
      companionSystems: {
        ...(prev.companionSystems || {}),
        equippedChips: [
          ...(prev.companionSystems?.equippedChips || []).filter(
            (id) => getChipFamilyRoot(id) !== familyRoot
          ),
          chipId,
        ],
      },
    }));
    sound.playHappy();
    showNotification(
      swappedSibling
        ? `⚡ Swapped ${spec.name} into Digi-Chip Grid!`
        : `⚡ Equipped ${spec.name} into Digi-Chip Grid!`
    );
  };

  const handleCraftChip = (chipId: DigiChipId) => {
    const outcome = craftDigiChipOnPet(petRef.current, chipId);
    if (!outcome) {
      sound.playAlert();
      showNotification('Requires base chip, Data Shards, Boss Cores, and Bits to fuse!');
      return;
    }
    setPet(outcome.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    triggerCelebrationBurst(['#38bdf8', '#c084fc', '#fbbf24', '#ffffff']);
    showNotification(`🛠️ Fused ${outcome.spec.name}!`);
  };

  const handleDismantleForShards = (recipeId: DismantleRecipe['id']) => {
    const outcome = dismantleItemForShardsOnPet(petRef.current, recipeId);
    if (!outcome) {
      sound.playAlert();
      showNotification('Not enough stock to dismantle.');
      return;
    }
    setPet(outcome.nextPet);
    sound.playSuccess();
    triggerHaptic('medium');
    showNotification(`♻️ Dismantled ${outcome.label} for +${outcome.shardsGained} Data Shards!`);
  };

  const handleEquipTitle = (titleId: TamerTitleId) => {
    const spec = TAMER_TITLE_MAP[titleId];
    if (!spec) return;
    setPet((prev) => ({
      ...prev,
      companionSystems: {
        ...(prev.companionSystems || {}),
        equippedTitle: titleId,
      },
    }));
    sound.playHappy();
    showNotification(`👑 Equipped Tamer Title: "${spec.label}"`);
  };

  const handleClaimMasteryChallenge = (challengeId: string) => {
    const outcome = claimMasteryChallengeOnPet(petRef.current, challengeId);
    if (!outcome) {
      sound.playAlert();
      return;
    }
    setPet(outcome.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    triggerCelebrationBurst(['#fbbf24', '#38bdf8', '#c084fc', '#ffffff']);
    showNotification(
      `🏆 Mastery Cleared! +${outcome.rewardBits} Bits & Unlocked Title "${outcome.unlockedTitle.label}"!`
    );
  };

  const handleSpireComplete = (result: InfinitySpireFinishResult) => {
    const now = Date.now();
    const current = petRef.current;
    const speciesObj = DIGIMON_DATABASE[current.currentSpeciesId];
    const prevRecord = current.companionSystems?.spireRecord;
    const nextBestFloor = Math.max(prevRecord?.bestFloor || 0, result.highestFloorReached);
    const nextSpireRecord = {
      bestFloor: nextBestFloor,
      runsCompleted: (prevRecord?.runsCompleted || 0) + 1,
      totalFloorsCleared: (prevRecord?.totalFloorsCleared || 0) + result.floorsCleared,
      lastRunAt: now,
    };

    const spireBattles = Math.max(1, result.floorsCleared);
    const spireWins = Math.max(0, result.floorsCleared);
    const shardBonus = Math.floor(result.floorsCleared / 3);
    const hwMods = getHardwareModBonuses(current);
    const dirMods = getBattleDirectiveModifiers(getActiveBattleDirectives(current));
    const spireDirShards = spireWins > 0 ? dirMods.bonusShardsOnWin : 0;
    const spireDirCore =
      spireWins > 0 && dirMods.bonusCoreChanceOnWin > 0 && Math.random() < dirMods.bonusCoreChanceOnWin
        ? 1
        : 0;
    const spireLuckyShard =
      spireWins > 0 && hwMods.shardDropChance > 0 && Math.random() < hwMods.shardDropChance ? 1 : 0;
    const spireJuke = getActiveJukeboxBuffs(current);
    const spirePerks = getAccountTitleAndDigidexPerks(current);
    const scaledSpireExp = Math.round(
      result.battleExpEarned *
        getLegacyBonusExpMult(current) *
        hwMods.expMult *
        spireJuke.battleExpMult *
        spirePerks.battleExpMult
    );
    const scrollDrops = (result.skillScrollIds || []).filter((id) => Boolean(SKILL_SCROLL_MAP[id]));

    const spireEffMaxMp = getEffectiveBattleStats(current, DIGIMON_DATABASE[current.currentSpeciesId]).maxMp;
    let nextPet: PetState = {
      ...current,
      digiBits: current.digiBits + result.bitsEarned,
      battleExp: (current.battleExp ?? 0) + scaledSpireExp,
      ...(typeof result.remainingMp === 'number'
        ? {
            currentMp: Math.max(0, Math.min(spireEffMaxMp, Math.round(result.remainingMp))),
            lastMpRegenAt: now,
          }
        : {}),
      battlesTotal: current.battlesTotal + spireBattles,
      battlesWon: current.battlesWon + spireWins,
      lifetimeBattlesWon: Math.max(current.lifetimeBattlesWon ?? current.battlesWon, current.battlesWon) + spireWins,
      stageBattlesTotal: (current.stageBattlesTotal ?? 0) + spireBattles,
      stageBattlesWon: (current.stageBattlesWon ?? 0) + spireWins,
      companionSystems: {
        ...(current.companionSystems || {}),
        spireRecord: nextSpireRecord,
        dataShards: (current.companionSystems?.dataShards ?? 0) + shardBonus + spireLuckyShard + spireDirShards,
        bossCores: (current.companionSystems?.bossCores ?? 0) + spireDirCore,
      },
    };
    for (const scrollId of scrollDrops) {
      nextPet = grantSkillScrollOnPet(nextPet, scrollId, 1);
    }
    nextPet = applyMasteryDelta(nextPet, {
      perfectCombos: result.perfectHits,
      assistStrike: result.assistUses,
      elementWin: result.floorsCleared > 0 ? result.winElement : undefined,
    });
    if (result.assistUses > 0 && nextPet.companionSystems?.assistPartnerSpeciesId) {
      nextPet = recordAssistBondOnPet(
        nextPet,
        nextPet.companionSystems.assistPartnerSpeciesId,
        spireWins > 0 ? 2 : 1
      );
    }
    if (result.moveUsageCounts && Object.keys(result.moveUsageCounts).length > 0) {
      nextPet = recordMoveProficiencyOnPet(nextPet, result.moveUsageCounts).nextPet;
    }
    nextPet = advanceWantedContractsFromBattle(
      nextPet,
      {
        won: spireWins > 0,
        perfectHits: result.perfectHits,
        isSpire: true,
      },
      now
    ).nextPet;
    nextPet = consumeXOverclockBattleCharge(nextPet);
    if (spireWins > 0) {
      nextPet = advancePartnerWish(nextPet, 'win_battle', undefined, now).nextPet;
      nextPet = evaluateAndRecordBattleHighlight(nextPet, {
        mode: 'spire',
        opponentName: `Spire Floor ${result.highestFloorReached} Guardian`,
        partnerName: current.nickname?.trim() || speciesObj?.name || 'Partner',
        speciesId: current.currentSpeciesId,
        stage: current.stage,
        won: true,
        lowestHpPct: typeof result.lowestHpPct === 'number' ? result.lowestHpPct : 50,
        maxSingleHit: result.maxSingleHit ?? 0,
        combosTriggered: result.combosTriggered ?? 0,
        twinStrikesTriggered: result.twinStrikesTriggered ?? 0,
        miracleUsed: Boolean(result.miracleUsed),
        spireFloor: result.highestFloorReached,
        timestamp: now,
      });
    }
    if (result.highestFloorReached >= 3 && speciesObj) {
      nextPet = appendDigiMemory(nextPet, {
        kind: 'spire_clear',
        title: `Infinity Spire Floor ${result.highestFloorReached}`,
        subtitle: `Cleared ${result.floorsCleared} Spire floor${result.floorsCleared === 1 ? '' : 's'} with ${current.nickname?.trim() || speciesObj.name}`,
        speciesId: speciesObj.id,
        digimonName: current.nickname?.trim() || speciesObj.name,
        stage: current.stage,
        timestamp: now,
        statSummary: `Best F${nextBestFloor} · +${result.bitsEarned} Bits`,
      });
    }
    setPet(nextPet);

    if (authUser?.emailVerified) {
      void publishTamerSnapshot({
        pet: nextPet,
        species: speciesObj,
        bestSpireFloor: nextBestFloor,
      }).catch(() => {});
    }

    const totalShards = shardBonus + spireLuckyShard + spireDirShards;
    const scrollNote =
      scrollDrops.length > 0
        ? ` · 📜 Found ${scrollDrops.map((id) => SKILL_SCROLL_MAP[id]?.name).filter(Boolean).join(', ')}`
        : '';
    showNotification(
      `🗼 Infinity Spire Run Complete (F${result.highestFloorReached})! +${result.bitsEarned} Bits, +${scaledSpireExp} Battle EXP${totalShards > 0 ? `, +${totalShards} Data Shards` : ''}${spireDirCore > 0 ? `, +${spireDirCore} Boss Core!` : ''}${scrollNote}!`
    );
  };

  const handleGrandPrixComplete = (result: GrandPrixFinishResult) => {
    const now = Date.now();
    const gpWins = Math.max(0, result.roundsCleared);
    const gpBattles = Math.max(1, result.roundsCleared + (result.wonTournament ? 0 : 1));
    const speciesObj = DIGIMON_DATABASE[petRef.current.currentSpeciesId];
    const gpScrolls = (result.skillScrollIds || []).filter((id) => Boolean(SKILL_SCROLL_MAP[id]));
    const gpHwMods = getHardwareModBonuses(petRef.current);
    const gpJuke = getActiveJukeboxBuffs(petRef.current);
    const gpPerks = getAccountTitleAndDigidexPerks(petRef.current);
    const scaledGpExp = Math.round(
      result.battleExpEarned *
        getLegacyBonusExpMult(petRef.current) *
        gpHwMods.expMult *
        gpJuke.battleExpMult *
        gpPerks.battleExpMult
    );

    setPet((prev) => {
      const sp = DIGIMON_DATABASE[prev.currentSpeciesId];
      const baseMaxHp = getEffectiveBattleStats(prev, sp).maxHp;
      const effectiveMaxHp = Math.max(
        baseMaxHp,
        Math.round(baseMaxHp * getCombinedCombatBonuses(prev).hpMult)
      );
      const nextHp = Math.max(0, Math.min(effectiveMaxHp, Math.round(result.remainingHp)));
      const prevTitles = prev.companionSystems?.grandPrixTitlesWon ?? 0;
      const prevBest = prev.companionSystems?.grandPrixBestRound ?? 0;
      const hwMods = getHardwareModBonuses(prev);
      const jukebox = getActiveJukeboxBuffs(prev);
      const perks = getAccountTitleAndDigidexPerks(prev);
      const gpBonusShard =
        gpWins > 0 && hwMods.shardDropChance > 0 && Math.random() < hwMods.shardDropChance ? 1 : 0;

      let nextPet: PetState = {
        ...prev,
        digiBits: prev.digiBits + result.bitsEarned,
        battleExp:
          (prev.battleExp ?? 0) +
          Math.round(
            result.battleExpEarned *
              getLegacyBonusExpMult(prev) *
              hwMods.expMult *
              jukebox.battleExpMult *
              perks.battleExpMult
          ),
        energy: Math.max(0, prev.energy - BATTLE_ENERGY_COST),
        lastEnergyRegenAt: prev.energy >= 100 ? now : (prev.lastEnergyRegenAt ?? now),
        currentHp: nextHp,
        lastHpRegenAt: now,
        ...(typeof result.remainingMp === 'number'
          ? {
              currentMp: Math.max(
                0,
                Math.min(getEffectiveBattleStats(prev, sp).maxMp, Math.round(result.remainingMp))
              ),
              lastMpRegenAt: now,
            }
          : {}),
        battlesTotal: prev.battlesTotal + gpBattles,
        battlesWon: prev.battlesWon + gpWins,
        lifetimeBattlesWon:
          Math.max(prev.lifetimeBattlesWon ?? prev.battlesWon, prev.battlesWon) + gpWins,
        stageBattlesTotal: (prev.stageBattlesTotal ?? 0) + gpBattles,
        stageBattlesWon: (prev.stageBattlesWon ?? 0) + gpWins,
        dailyBounties:
          gpWins > 0
            ? advanceDailyBountyState(prev.dailyBounties, 'win_battles', gpWins, now)
            : prev.dailyBounties,
        tamerProfile: bumpBondScore(prev.tamerProfile, result.wonTournament ? 6 : Math.max(1, gpWins * 2), now),
        companionSystems: {
          ...(prev.companionSystems || {}),
          dataShards: (prev.companionSystems?.dataShards ?? 0) + result.dataShardsEarned + gpBonusShard,
          bossCores: (prev.companionSystems?.bossCores ?? 0) + result.bossCoresEarned,
          grandPrixTitlesWon: prevTitles + (result.wonTournament ? 1 : 0),
          grandPrixBestRound: Math.max(prevBest, result.roundsCleared),
        },
      };
      for (const scrollId of gpScrolls) {
        nextPet = grantSkillScrollOnPet(nextPet, scrollId, 1);
      }
      nextPet = applyMasteryDelta(nextPet, {
        perfectCombos: result.perfectHits,
        assistStrike: result.assistUses,
        elementWin: gpWins > 0 ? result.winElement : undefined,
      });
      if (result.moveUsageCounts && Object.keys(result.moveUsageCounts).length > 0) {
        nextPet = recordMoveProficiencyOnPet(nextPet, result.moveUsageCounts).nextPet;
      }
      nextPet = advanceWantedContractsFromBattle(
        nextPet,
        {
          won: gpWins > 0,
          perfectHits: result.perfectHits,
          remainingHpPct: effectiveMaxHp > 0 ? nextHp / effectiveMaxHp : 0,
          isGrandPrix: true,
        },
        now
      ).nextPet;
      if (gpWins > 0) {
        nextPet = advancePartnerWish(nextPet, 'win_battle', undefined, now).nextPet;
      }
      if (result.wonTournament && sp) {
        nextPet = appendDigiMemory(nextPet, {
          kind: 'grand_prix_win',
          title: 'Colosseum Grand Prix Champion',
          subtitle: `Swept all 4 knockout rounds defeating ${result.finalOpponentName}`,
          speciesId: sp.id,
          digimonName: prev.nickname?.trim() || sp.name,
          stage: prev.stage,
          timestamp: now,
          statSummary: `+${result.bitsEarned} Bits · +${result.dataShardsEarned} Shards`,
        });
      }
      return nextPet;
    });

    const scrollTag =
      gpScrolls.length > 0
        ? ` · 📜 ${gpScrolls.map((id) => SKILL_SCROLL_MAP[id]?.name).filter(Boolean).join(', ')}`
        : '';
    if (result.wonTournament) {
      sound.playVictory();
      triggerHaptic('success');
      triggerCelebrationBurst(['#fbbf24', '#38bdf8', '#f472b6', '#ffffff']);
      showNotification(
        `👑 GRAND PRIX CHAMPION! +${result.bitsEarned} Bits, +${scaledGpExp} EXP, +${result.dataShardsEarned} Shards, +${result.bossCoresEarned} Boss Core${scrollTag}!`
      );
    } else if (result.roundsCleared > 0) {
      showNotification(
        `🏆 Grand Prix R${result.roundsCleared}/4 Cleared (${speciesObj?.name || 'Partner'})! +${result.bitsEarned} Bits, +${result.dataShardsEarned} Shards${scrollTag}`
      );
    } else {
      showNotification(`Grand Prix ended in Round 1 against ${result.finalOpponentName}.`);
    }
  };

  const handleTrialComplete = (result: TrialFinishResult) => {
    const now = Date.now();
    const trialBattles = Math.max(1, result.wavesCleared + (result.won ? 0 : 1));
    const speciesObj = DIGIMON_DATABASE[petRef.current.currentSpeciesId];
    const unlockedScrollName =
      result.unlockedScrollId && SKILL_SCROLL_MAP[result.unlockedScrollId]
        ? SKILL_SCROLL_MAP[result.unlockedScrollId].name
        : null;
    const trialHwMods = getHardwareModBonuses(petRef.current);
    const scaledExp = Math.round(
      result.battleExpEarned * getLegacyBonusExpMult(petRef.current) * trialHwMods.expMult
    );

    setPet((prev) => {
      const sp = DIGIMON_DATABASE[prev.currentSpeciesId];
      const baseMaxHp = getEffectiveBattleStats(prev, sp).maxHp;
      const effectiveMaxHp = Math.max(
        baseMaxHp,
        Math.round(baseMaxHp * getCombinedCombatBonuses(prev).hpMult)
      );
      const nextHp = Math.max(0, Math.min(effectiveMaxHp, Math.round(result.remainingHp)));
      const prevClears = prev.companionSystems?.trialsCleared ?? 0;
      const prevBestMult = prev.companionSystems?.bestTrialMult ?? 1;
      const hwMods = getHardwareModBonuses(prev);
      const trialBonusShard =
        result.won && hwMods.shardDropChance > 0 && Math.random() < hwMods.shardDropChance ? 1 : 0;

      let nextPet: PetState = {
        ...prev,
        digiBits: prev.digiBits + result.bitsEarned,
        battleExp:
          (prev.battleExp ?? 0) +
          Math.round(result.battleExpEarned * getLegacyBonusExpMult(prev) * hwMods.expMult),
        energy: Math.max(0, prev.energy - BATTLE_ENERGY_COST),
        lastEnergyRegenAt: prev.energy >= 100 ? now : (prev.lastEnergyRegenAt ?? now),
        currentHp: nextHp,
        lastHpRegenAt: now,
        ...(typeof result.remainingMp === 'number'
          ? {
              currentMp: Math.max(
                0,
                Math.min(getEffectiveBattleStats(prev, sp).maxMp, Math.round(result.remainingMp))
              ),
              lastMpRegenAt: now,
            }
          : {}),
        battlesTotal: prev.battlesTotal + trialBattles,
        battlesWon: prev.battlesWon + result.wavesCleared,
        lifetimeBattlesWon:
          Math.max(prev.lifetimeBattlesWon ?? prev.battlesWon, prev.battlesWon) + result.wavesCleared,
        stageBattlesTotal: (prev.stageBattlesTotal ?? 0) + trialBattles,
        stageBattlesWon: (prev.stageBattlesWon ?? 0) + result.wavesCleared,
        dailyBounties:
          result.wavesCleared > 0
            ? advanceDailyBountyState(prev.dailyBounties, 'win_battles', result.wavesCleared, now)
            : prev.dailyBounties,
        tamerProfile: bumpBondScore(
          prev.tamerProfile,
          result.won ? 6 : Math.max(1, result.wavesCleared * 2),
          now
        ),
        companionSystems: {
          ...(prev.companionSystems || {}),
          dataShards: (prev.companionSystems?.dataShards ?? 0) + result.shardsEarned + trialBonusShard,
          bossCores: (prev.companionSystems?.bossCores ?? 0) + result.bossCoresEarned,
          trialsCleared: prevClears + (result.won ? 1 : 0),
          bestTrialMult: Math.max(prevBestMult, result.won ? result.multiplier : 1),
        },
      };
      if (result.unlockedScrollId) {
        nextPet = grantSkillScrollOnPet(nextPet, result.unlockedScrollId, 1);
      }
      nextPet = applyMasteryDelta(nextPet, {
        perfectCombos: result.perfectHits,
        assistStrike: result.assistUses,
        elementWin: result.wavesCleared > 0 ? result.winElement : undefined,
      });
      if (result.moveUsageCounts && Object.keys(result.moveUsageCounts).length > 0) {
        nextPet = recordMoveProficiencyOnPet(nextPet, result.moveUsageCounts).nextPet;
      }
      nextPet = advanceWantedContractsFromBattle(
        nextPet,
        {
          won: result.won,
          enemySpeciesId: result.bossSpeciesId,
          perfectHits: result.perfectHits,
          remainingHpPct: effectiveMaxHp > 0 ? nextHp / effectiveMaxHp : 0,
          isTrial: true,
        },
        now
      ).nextPet;
      if (result.won) {
        nextPet = advancePartnerWish(nextPet, 'win_battle', undefined, now).nextPet;
      }
      if (result.won && sp) {
        nextPet = appendDigiMemory(nextPet, {
          kind: 'trial_clear',
          title: `Elemental Trial (${result.elementId.toUpperCase()} · ${result.multiplier.toFixed(2)}x)`,
          subtitle: `Conquered Trial Boss ${result.bossName} with ${result.modifiers.length} handicap${result.modifiers.length === 1 ? '' : 's'}`,
          speciesId: sp.id,
          digimonName: prev.nickname?.trim() || sp.name,
          stage: prev.stage,
          timestamp: now,
          statSummary: `+${result.shardsEarned} Shards · +${result.bossCoresEarned} Cores · +${result.bitsEarned} Bits`,
        });
      }
      return nextPet;
    });

    if (result.won) {
      sound.playVictory();
      triggerHaptic('success');
      triggerCelebrationBurst(['#fbbf24', '#f97316', '#38bdf8', '#ffffff']);
      showNotification(
        `⚡ Trial Cleared (${result.multiplier.toFixed(2)}x)! +${result.shardsEarned} Shards, +${result.bossCoresEarned} Core, +${scaledExp} EXP${unlockedScrollName ? ` · 📜 ${unlockedScrollName}` : ''}!`
      );
    } else if (result.wavesCleared > 0) {
      showNotification(
        `🔥 Trial Wave ${result.wavesCleared}/3 (${speciesObj?.name || 'Partner'}): +${result.bitsEarned} Bits, +${result.shardsEarned} Shards.`
      );
    } else {
      showNotification(`Defeated in Elemental Trial against ${result.bossName}.`);
    }
  };

  const handleUseSkillScroll = (scrollId: string) => {
    const current = petRef.current;
    const curSpecies = DIGIMON_DATABASE[current.currentSpeciesId];
    const spec = SKILL_SCROLL_MAP[scrollId];
    if (spec) {
      const eff = getEffectiveBattleStats(current, curSpecies);
      if (eff.brains < spec.requiredBrains || eff.offense < spec.requiredOffense) {
        sound.playAlert();
        showNotification(
          `${spec.moveName} requires ${spec.requiredBrains} Brains & ${spec.requiredOffense} Offense (have ${eff.brains} BRN / ${eff.offense} ATK).`
        );
        return;
      }
    }
    const maxSlots = getMaxEquippedAttacksForPet(current);
    const res = useSkillScrollOnPet(current, scrollId, maxSlots);
    if (!res) {
      sound.playAlert();
      showNotification('No Skill Scroll charges remaining.');
      return;
    }
    if (res.alreadyKnown) {
      sound.playButton();
      showNotification(`${res.spec.moveName} is already learned by this partner!`);
      return;
    }
    setPet(res.nextPet);
    sound.playEvolution();
    triggerHaptic('success');
    triggerCelebrationBurst(['#38bdf8', '#fbbf24', '#ffffff']);
    showNotification(`📜 Mastered Scroll Technique: ${res.spec.moveName}!`);
  };

  const handleCraftSkillScroll = (scrollId: string) => {
    const res = craftSkillScrollOnPet(petRef.current, scrollId);
    if (!res) {
      sound.playAlert();
      showNotification('Need more Data Shards or Digi-Bits to scribe that Skill Scroll!');
      return;
    }
    setPet(res.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    showNotification(`📜 Scribed ${res.spec.name}! Read it in Training → Moves.`);
  };

  const handleClaimWeatherCrystal = () => {
    const current = petRef.current;
    const now = Date.now();
    if (!canSpawnWeatherCrystal(current, now)) {
      sound.playButton();
      return;
    }
    const weather = normalizeRoomWeather(current.roomWeather);
    const spec = getWeatherCrystalRewardSpec(weather, isNightMode);
    setPet((prev) => ({
      ...prev,
      digiBits: prev.digiBits + spec.bits,
      happiness: Math.min(100, prev.happiness + spec.happiness),
      companionSystems: {
        ...(prev.companionSystems || {}),
        dataShards: (prev.companionSystems?.dataShards ?? 0) + spec.shards,
        lastWeatherCrystalAt: now,
      },
    }));
    sound.playVictory();
    triggerHaptic('success');
    showNotification(
      `${spec.icon} Harvested ${spec.label}! +${spec.shards} Data Shard${spec.shards > 1 ? 's' : ''}, +${spec.bits} Bits, +${spec.happiness} Mood!`
    );
  };

  const handleSelectShellTheme = (shellId: string) => {
    const spec = DIGIVICE_SHELL_SPECS.find((s) => s.id === shellId);
    if (!spec) return;
    if (!isShellThemeUnlocked(shellId, petRef.current)) {
      sound.playAlert();
      showNotification(`🔒 Unlock ${spec.name}: ${spec.unlockHint}`);
      return;
    }
    setPet((prev) => ({
      ...prev,
      companionSystems: {
        ...(prev.companionSystems || {}),
        shellThemeId: shellId,
      },
    }));
    sound.playHappy();
    showNotification(`📟 Switched Digivice Shell to ${spec.shortName}!`);
  };

  const handleSelectLcdTheme = (lcdId: string) => {
    const spec = LCD_THEME_SPECS.find((l) => l.id === lcdId);
    if (!spec) return;
    if (!isLcdThemeUnlocked(lcdId, petRef.current)) {
      sound.playAlert();
      showNotification(`🔒 Unlock ${spec.name}: ${spec.unlockHint}`);
      return;
    }
    const pinnedTrack = sceneJukeboxPins[lcdId];
    setPet((prev) => ({
      ...prev,
      companionSystems: {
        ...(prev.companionSystems || {}),
        lcdThemeId: lcdId,
        ...(pinnedTrack !== undefined ? { jukeboxTrackId: pinnedTrack } : {}),
      },
    }));
    sound.playHappy();
    const curPet = petRef.current;
    const favs = getSpeciesFavorites(curPet.currentSpeciesId);
    if (favs.sceneId === lcdId) {
      const disc = recordFavoriteDiscovery(curPet.currentSpeciesId, 'scene');
      setFavoritesDiscovery(disc.next);
      if (disc.newlyDiscovered) {
        const monName = curPet.nickname?.trim() || currentSpecies?.name || 'Partner';
        setPet((prev) => ({
          ...prev,
          digiBits: prev.digiBits + 20,
          tamerProfile: bumpBondScore(prev.tamerProfile, 4, Date.now()),
        }));
        showNotification(`⭐ Discovered ${monName}'s favorite scene: ${spec.name}! (+20 Bits, +4 Bond)`);
        return;
      }
    }
    showNotification(
      pinnedTrack
        ? `🖥️ Switched to ${spec.name} (Auto-playing pinned track!)`
        : `🖥️ Switched LCD Theme to ${spec.name}!`
    );
  };

  const handleMorningDream = (bonusBits: number, _text: string) => {
    setPet((prev) => ({
      ...prev,
      digiBits: prev.digiBits + Math.max(0, bonusBits),
      happiness: Math.min(100, prev.happiness + 4),
    }));
    showNotification(`💤 Morning Dream bonus! +${bonusBits} Bits & +4 Happiness`);
  };

  const handleChangeScreenPrefs = (next: HandheldScreenPrefs) => {
    setScreenPrefs(next);
    saveScreenPrefs(next);
  };

  const handlePinSceneJukebox = (sceneId: string, trackId: JukeboxTrackId | null) => {
    saveSceneJukeboxPin(sceneId, trackId);
    setSceneJukeboxPins((prev) => ({ ...prev, [sceneId]: trackId }));
    if (getActiveLcdThemeSpec(petRef.current).id === sceneId) {
      handleSelectJukeboxTrack(trackId);
    }
  };

  const handleAddSteps = (delta: number, opts?: { silent?: boolean }) => {
    const res = addSteps(delta);
    setStepState(res.next);
    if (res.unlockedMilestone && !opts?.silent) {
      const m = res.unlockedMilestone;
      setPet((prev) => ({
        ...prev,
        digiBits: prev.digiBits + m.bits,
        tamerProfile: bumpBondScore(prev.tamerProfile, m.bond, Date.now()),
      }));
      sound.playHappy();
      showNotification(`👟 Step Milestone "${m.label}"! +${m.bits} Bits & +${m.bond} Bond!`);
    } else if (res.unlockedMilestone) {
      const m = res.unlockedMilestone;
      setPet((prev) => ({
        ...prev,
        digiBits: prev.digiBits + m.bits,
        tamerProfile: bumpBondScore(prev.tamerProfile, m.bond, Date.now()),
      }));
    }
  };

  const handleAddStepsRef = useRef(handleAddSteps);
  handleAddStepsRef.current = handleAddSteps;

  const handleTogglePedometer = async (nextEnabled: boolean) => {
    if (pedometerBusy) return;
    setPedometerBusy(true);
    try {
      if (Capacitor.isNativePlatform()) {
        const partnerName = petRef.current.nickname?.trim() || currentSpecies?.name || 'Partner';
        const status = await setNativePedometerEnabled(nextEnabled, partnerName);
        if (status) {
          setPedometerStatus(status);
          setPedometerEnabled(status.enabled);
          savePedometerEnabled(status.enabled);
          if (status.permissionRequired) {
            showNotification('Grant Physical Activity permission to count steps in the background.');
          } else if (nextEnabled && status.enabled) {
            sound.playHappy();
            showNotification('👟 Background pedometer ON! Counts steps even when closed.');
          } else if (!nextEnabled) {
            showNotification('👟 Background pedometer turned off.');
          } else if (!status.available) {
            showNotification('No step or motion sensor found on this device.');
          }
        }
        return;
      }

      if (nextEnabled) {
        try {
          const dme = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
          if (typeof dme?.requestPermission === 'function') {
            const res = await dme.requestPermission();
            if (res !== 'granted') {
              showNotification('Motion sensor permission was denied.');
              return;
            }
          }
        } catch {}
        setPedometerEnabled(true);
        savePedometerEnabled(true);
        sound.playHappy();
        showNotification('👟 Pedometer ON! Counts steps/shakes while app is open.');
      } else {
        setPedometerEnabled(false);
        savePedometerEnabled(false);
        showNotification('👟 Pedometer turned off.');
      }
    } finally {
      setPedometerBusy(false);
    }
  };

  // Native background pedometer sync (startup, resume, live updates, notification stop)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let disposed = false;
    let syncing = false;

    const syncNativeSteps = async (announceReturn: boolean) => {
      if (syncing || disposed) return;
      syncing = true;
      try {
        const status = await getNativePedometerStatus();
        if (disposed) return;
        if (status) {
          setPedometerStatus(status);
          setPedometerEnabled(status.enabled);
          savePedometerEnabled(status.enabled);
        }
        const pending = await consumeNativePendingSteps();
        if (disposed || !pending) return;
        if (pending.delta > 0) {
          handleAddStepsRef.current(pending.delta);
          if (announceReturn && pending.delta >= 5) {
            showNotification(`👟 Welcome back! +${pending.delta} steps counted while away!`);
          }
        }
      } finally {
        syncing = false;
      }
    };

    void syncNativeSteps(true);

    const unsubSteps = subscribeNativeSteps(() => {
      void syncNativeSteps(false);
    });
    const unsubState = subscribeNativePedometerState((enabled) => {
      setPedometerEnabled(enabled);
      savePedometerEnabled(enabled);
      setPedometerStatus((prev) => (prev ? { ...prev, enabled } : prev));
    });
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void syncNativeSteps(true);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    const pollId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncNativeSteps(false);
      }
    }, 10000);

    return () => {
      disposed = true;
      unsubSteps();
      unsubState();
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(pollId);
    };
  }, []);

  // Web/browser foreground accelerometer listener (stays active even after closing the modal)
  useEffect(() => {
    if (Capacitor.isNativePlatform() || !pedometerEnabled) return;
    const handleMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
      const now = Date.now();
      if (mag > 14.5 && now - lastWebStepShakeRef.current > 360) {
        lastWebStepShakeRef.current = now;
        handleAddStepsRef.current(1);
      }
    };
    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [pedometerEnabled]);

  const handleClaimDailyStamp = () => {
    const res = claimTodayStamp();
    if (!res.ok) return;
    setStampState(res.next);
    setPet((prev) => ({
      ...prev,
      digiBits: prev.digiBits + res.bits,
      tamerProfile: bumpBondScore(prev.tamerProfile, res.bond, Date.now()),
    }));
    sound.playHappy();
    showNotification(
      res.next.stamps === 7
        ? `🌟 Day 7 Stamp Jackpot! +${res.bits} Bits & +${res.bond} Bond!`
        : `📅 Day ${res.next.stamps} Stamp Claimed! +${res.bits} Bits & +${res.bond} Bond!`
    );
  };

  const handleTravelToScene = (lcdId: string) => {
    handleSelectLcdTheme(lcdId);
    const stop = recordTravelStop(lcdId);
    if (stop.isFirstToday) {
      setPet((prev) => ({
        ...prev,
        digiBits: prev.digiBits + 15,
        tamerProfile: bumpBondScore(prev.tamerProfile, 2, Date.now()),
      }));
      showNotification('🗺️ Road-Trip Bonus! First visit today: +15 Bits & +2 Bond!');
    }
  };

  const handleAddPendulumHit = () => {
    const next = addPendulumHit(1);
    setPendulumState(next);
  };

  const handleWarpMilestone = (info: {
    megaWarps: number;
    totalWarps: number;
    newlyUnlockedGoldCrest: boolean;
  }) => {
    setWarpMilestones(loadWarpMilestones());
    if (info.newlyUnlockedGoldCrest) {
      setPet((prev) => ({
        ...prev,
        digiBits: prev.digiBits + 300,
        tamerProfile: bumpBondScore(prev.tamerProfile, 30, Date.now()),
      }));
      sound.playHappy();
      showNotification('🌟 Gold Crest Master unlocked (3+ Mega Warps)! +300 Bits & +30 Bond!');
    }
  };

  const handleRivalSpar = (rivalSpeciesId: string, rivalName: string) => {
    if (!requireAliveAndHatched()) return;
    setPendingRivalSpeciesId(rivalSpeciesId);
    showNotification(`⚔️ Walk-in Rival ${rivalName} challenged you!`);
    handleOpenBattleMenu('colosseum');
  };

  // Auto-log nightly Mood Diary postcard for the active partner & biome
  useEffect(() => {
    if (pet.stage === 'egg' || pet.isDead) return;
    const activeScene = getActiveLcdThemeSpec(pet);
    const updated = ensureTodayDiaryEntry({
      speciesName: currentSpecies?.name || pet.nickname || 'Partner',
      biomeName: activeScene.name,
      trainingCount: pet.trainingCount,
      battlesWon: pet.battlesWon || 0,
      happiness: pet.happiness,
    });
    setDiaryEntries(updated);
  }, [pet.stage, pet.isDead, pet.currentSpeciesId, pet.companionSystems?.lcdThemeId, pet.trainingCount, pet.battlesWon, pet.happiness, currentSpecies?.name, pet.nickname]);

  const handleSelectBezelVariant = (variant: DigiviceBezelVariant) => {
    setBezelVariant(variant);
    saveDigiviceBezelVariant(variant);
    sound.playHappy();
  };

  const handleSelectDeviceModel = (model: DigiviceModelId) => {
    setDeviceModel(model);
    saveDigiviceModel(model);
    sound.playHappy();
  };

  const handleSelectDeviceModelColor = (
    model: Exclude<DigiviceModelId, 'brick'>,
    colorId: string
  ) => {
    saveDigiviceModelColor(model, colorId);
    setDeviceModelColors((prev) => ({ ...prev, [model]: colorId }));
    sound.playButton();
  };

  const handleToggleLcdAmbience = () => {
    setLcdAmbienceEnabled((prev) => {
      const next = !prev;
      saveLcdAmbienceEnabled(next);
      return next;
    });
  };

  // Sync subtle biome ambient soundscape with active LCD scene & sleep state
  useEffect(() => {
    const activeLcd = getActiveLcdThemeSpec(pet);
    const kind =
      pet.lightsOff || pet.isSleeping
        ? 'none'
        : activeLcd.ambienceKind === 'campfire' && !isNightMode
        ? 'forest'
        : activeLcd.ambienceKind || 'none';
    lcdAmbience.setAmbience(kind, lcdAmbienceEnabled, isMuted);
    return () => {
      lcdAmbience.stop();
    };
  }, [pet.companionSystems?.lcdThemeId, pet.lightsOff, pet.isSleeping, isNightMode, lcdAmbienceEnabled, isMuted]);

  // Detect newly unlocked LCD backgrounds & surface a "Try Now" toast
  useEffect(() => {
    const currentUnlocked = LCD_THEME_SPECS.filter((l) => isLcdThemeUnlocked(l.id, pet)).map((l) => l.id);
    const seen = loadSeenUnlockedLcdIds();
    if (!seen) {
      saveSeenUnlockedLcdIds(currentUnlocked);
      return;
    }
    const seenSet = new Set(seen);
    const fresh = LCD_THEME_SPECS.find(
      (l) => !seenSet.has(l.id) && currentUnlocked.includes(l.id) && l.category !== 'classic'
    );
    if (fresh) {
      saveSeenUnlockedLcdIds(Array.from(new Set([...seen, ...currentUnlocked])));
      setNewlyUnlockedLcd(fresh);
      sound.playVictory();
    } else if (currentUnlocked.some((id) => !seenSet.has(id))) {
      saveSeenUnlockedLcdIds(Array.from(new Set([...seen, ...currentUnlocked])));
    }
  }, [
    pet.trainingCount,
    pet.battlesWon,
    pet.lifetimeBattlesWon,
    pet.stage,
    pet.placedFurniture?.length,
    pet.tamerProfile?.bondScore,
    pet.companionSystems?.totalFarmClaims,
    pet.companionSystems?.trialsCleared,
    pet.companionSystems?.fishingRecord?.totalCatches,
    pet.companionSystems?.mastery?.dataDashRuns,
    pet.companionSystems?.mastery?.rhythmBlitzRuns,
    pet.companionSystems?.mastery?.firewallRuns,
  ]);

  const handlePlazaPraiseSent = (info: { targetName: string }) => {
    const now = Date.now();
    setPet((prev) => {
      const updated: PetState = {
        ...prev,
        digiBits: prev.digiBits + 25,
        tamerProfile: bumpBondScore(prev.tamerProfile, 3, now),
      };
      return applyMasteryDelta(updated, { plazaVisit: 1 });
    });
    sound.playVictory();
    showNotification(`💝 Sent praise to ${info.targetName}'s Room! +25 Bits & +3 Bond!`);
  };

  const handleClaimIncomingGift = (gift: TamerGuestbookGift) => {
    setPet((prev) => ({
      ...prev,
      digiBits: prev.digiBits + 40,
    }));
    sound.playVictory();
    triggerHaptic('success');
    showNotification(`🎁 Claimed +40 Bits visitor gift from ${gift.senderName}!`);
  };

  const handleGhostSparWin = (info: GhostSparWinInfo) => {
    const now = Date.now();
    setPet((prev) => {
      const updated: PetState = {
        ...prev,
        digiBits: prev.digiBits + info.bitsEarned,
        battleExp: (prev.battleExp ?? 0) + info.battleExpEarned,
        battlesTotal: prev.battlesTotal + 1,
        battlesWon: prev.battlesWon + 1,
        lifetimeBattlesWon: Math.max(prev.lifetimeBattlesWon ?? prev.battlesWon, prev.battlesWon) + 1,
        stageBattlesTotal: (prev.stageBattlesTotal ?? 0) + 1,
        stageBattlesWon: (prev.stageBattlesWon ?? 0) + 1,
        dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'win_battles', 1, now),
        tamerProfile: bumpBondScore(prev.tamerProfile, 3, now),
      };
      return applyMasteryDelta(updated, {
        ghostWin: 1,
        perfectCombos: info.perfectHits,
        assistStrike: info.assistUses,
        elementWin: info.winElement,
      });
    });
    sound.playVictory();
    triggerHaptic('success');
    showNotification(
      `👻 Ghost Spar Victory vs ${info.opponentName}! +${info.bitsEarned} Bits & +${info.battleExpEarned} EXP!`
    );
  };

  const handleOpenDigest = () => {
    const todayKey = getLocalDateKey();
    setPet((prev) => ({
      ...prev,
      companionSystems: {
        ...(prev.companionSystems || {}),
        digest: {
          lastOpenedDateKey: todayKey,
        },
      },
    }));
    setIsDigestOpen(true);
  };

  const handleRaidComplete = async (payload: {
    damageDealt: number;
    weekKey: string;
    remainingHp: number;
    combosTriggered?: number;
    twinStrikesTriggered?: number;
    maxSingleHit?: number;
    lowestHpPct?: number;
    miracleUsed?: boolean;
  }): Promise<WeeklyRaidCompleteSummary | null> => {
    const now = Date.now();
    const initialPet = petRef.current;
    const speciesObj = DIGIMON_DATABASE[initialPet.currentSpeciesId];
    const strikerName =
      initialPet.playerName?.trim() || authUser?.displayName?.trim() || 'Tamer';

    let txResult: Awaited<ReturnType<typeof applyGlobalRaidDamageTransaction>> = null;
    let globalSyncFailed = false;
    if (authUser?.emailVerified) {
      try {
        txResult = await applyGlobalRaidDamageTransaction({
          weekKey: payload.weekKey,
          damageDealt: payload.damageDealt,
          strikerName,
        });
      } catch (err) {
        globalSyncFailed = true;
        console.warn('Global Raid transaction fallback to local state:', err);
      }
    }

    const current = petRef.current;
    const maxHp = getEffectiveBattleStats(current, speciesObj).maxHp;
    const clampedHp = Math.max(0, Math.min(maxHp, Math.round(payload.remainingHp)));
    const raidCountedWin = Boolean(txResult?.defeatedBoss) || payload.damageDealt >= 600;
    const preBattlePet: PetState = {
      ...current,
      energy: Math.max(0, current.energy - BATTLE_ENERGY_COST),
      lastEnergyRegenAt: current.energy >= 100 ? now : (current.lastEnergyRegenAt ?? now),
      currentHp: clampedHp,
      lastHpRegenAt: now,
      battlesTotal: current.battlesTotal + 1,
      battlesWon: raidCountedWin ? current.battlesWon + 1 : current.battlesWon,
      lifetimeBattlesWon:
        Math.max(current.lifetimeBattlesWon ?? current.battlesWon, current.battlesWon) +
        (raidCountedWin ? 1 : 0),
      stageBattlesTotal: (current.stageBattlesTotal ?? 0) + 1,
      stageBattlesWon: raidCountedWin ? (current.stageBattlesWon ?? 0) + 1 : (current.stageBattlesWon ?? 0),
    };
    const raidOutcome = applyRaidRunProgressToPet({
      pet: preBattlePet,
      damageDealt: payload.damageDealt,
      now,
      globalDefeatedBoss: txResult ? txResult.defeatedBoss : undefined,
      globalNextHp: txResult ? txResult.globalState.remainingHp : undefined,
      globalNextMaxHp: txResult ? txResult.globalState.maxHp : undefined,
    });
    const raidShardsGain = 3;
    const raidCoresGain = raidOutcome.defeatedBoss ? 1 : 0;
    let finalPet: PetState = consumeXOverclockBattleCharge({
      ...raidOutcome.nextPet,
      companionSystems: {
        ...(raidOutcome.nextPet.companionSystems || {}),
        dataShards: (raidOutcome.nextPet.companionSystems?.dataShards ?? 0) + raidShardsGain,
        bossCores: (raidOutcome.nextPet.companionSystems?.bossCores ?? 0) + raidCoresGain,
      },
    });
    if (raidOutcome.defeatedBoss && speciesObj) {
      const tpl = getWeeklyRaidBossTemplate(now);
      const clearedTierLabel = txResult
        ? `Global Tier ${Math.max(1, txResult.globalState.tier - 1)}`
        : `Raid Tier ${raidOutcome.nextRaid.clears}`;
      finalPet = appendDigiMemory(finalPet, {
        kind: 'raid_clear',
        title: `${tpl.eventTitle} Slain`,
        subtitle: `Dealt finishing blow to ${clearedTierLabel} Boss!`,
        speciesId: speciesObj.id,
        digimonName: current.nickname?.trim() || speciesObj.name,
        stage: current.stage,
        timestamp: now,
        statSummary: `${payload.damageDealt.toLocaleString()} DMG · +${raidOutcome.bitsRewarded} Bits`,
      });
      triggerCelebrationBurst(['#fb7185', '#fbbf24', '#38bdf8', '#ffffff']);
    }
    if (raidCountedWin || raidOutcome.defeatedBoss || (payload.combosTriggered ?? 0) > 0) {
      const tpl = getWeeklyRaidBossTemplate(now);
      finalPet = evaluateAndRecordBattleHighlight(finalPet, {
        mode: 'raid',
        opponentName: tpl.eventTitle,
        opponentSpeciesId: tpl.speciesId,
        partnerName: current.nickname?.trim() || speciesObj?.name || 'Partner',
        speciesId: current.currentSpeciesId,
        stage: current.stage,
        won: raidCountedWin,
        lowestHpPct:
          typeof payload.lowestHpPct === 'number'
            ? payload.lowestHpPct
            : maxHp > 0
            ? Math.round((clampedHp / maxHp) * 100)
            : 100,
        maxSingleHit: payload.maxSingleHit ?? 0,
        combosTriggered: payload.combosTriggered ?? 0,
        twinStrikesTriggered: payload.twinStrikesTriggered ?? 0,
        miracleUsed: Boolean(payload.miracleUsed),
        isRaidKill: raidOutcome.defeatedBoss,
        timestamp: now,
      });
    }
    setPet(finalPet);

    if (authUser?.emailVerified) {
      void submitWeeklyRaidScore({
        weekKey: raidOutcome.nextRaid.weekKey,
        tamerName: strikerName,
        digimonName: current.nickname?.trim() || speciesObj?.name || 'Digimon',
        speciesId: current.currentSpeciesId,
        stage: current.stage,
        totalDamage: raidOutcome.nextRaid.totalDamage,
        bestRunDamage: raidOutcome.nextRaid.bestRunDamage,
        clears: raidOutcome.nextRaid.clears,
      }).catch(() => {});
    }

    if (txResult) {
      showNotification(
        txResult.defeatedBoss
          ? `🌍 Global Raid Tier Cleared! You landed the finishing blow (+${raidOutcome.bitsRewarded} Bits)! Tier ${txResult.globalState.tier} spawned!`
          : `🌍 Global Raid Hit: -${payload.damageDealt.toLocaleString()} HP · +${raidOutcome.bitsRewarded} Bits!`
      );
    } else {
      showNotification(
        raidOutcome.defeatedBoss
          ? `💀 Weekly Raid Boss Slain! +${raidOutcome.bitsRewarded} Bits & Tier ${raidOutcome.nextRaid.clears + 1} unlocked!`
          : `⚔️ Raid Skirmish: ${payload.damageDealt.toLocaleString()} DMG · +${raidOutcome.bitsRewarded} Bits!`
      );
    }

    return {
      nextRaid: raidOutcome.nextRaid,
      defeatedBoss: raidOutcome.defeatedBoss,
      newlyClaimedMilestones: raidOutcome.newlyClaimedMilestones,
      bitsRewarded: raidOutcome.bitsRewarded,
      globalBossState: txResult?.globalState,
      globalSyncFailed,
    };
  };

  const handleOpenMemoryCard = (entry: DigiMemoryEntry) => {
    setPet((prev) => appendDigiMemory(prev, entry));
    setActiveMemoryPreview(entry);
    setIsMemoriesOpen(true);
  };

  const handleEquipSpecialItem = (itemId: SpecialItemId | null) => {
    setPet((prev) => ({
      ...prev,
      equippedSpecialItem: itemId,
    }));
    if (itemId) {
      const relic = SPECIAL_ITEMS[itemId];
      showNotification(`Equipped ${relic?.shortName || itemId}! Check Stats & Matrix for Armor Evolution.`);
    } else {
      showNotification('Unequipped Special Relic — Standard Matrix active.');
    }
  };

  const handleTemperSpecialItem = (itemId: SpecialItemId) => {
    const res = temperRelicOnPet(petRef.current, itemId);
    if (!res) {
      sound.playAlert();
      showNotification('Need more Bits or Data Shards (or Relic is already +5 MAX).');
      return;
    }
    setPet(res.nextPet);
    sound.playVictory();
    triggerHaptic('success');
    triggerCelebrationBurst(['#fbbf24', '#f59e0b', '#38bdf8', '#ffffff']);
    showNotification(
      `⚒️ Tempered ${res.relic.shortName} to +${res.newLevel}!${
        res.newLevel === 3
          ? ' Unlocked +15 Start SP!'
          : res.newLevel === 5
          ? ' Unlocked +12% Signature DMG & +8% Crit!'
          : ''
      }`
    );
  };

  const handleSelectJukeboxTrack = (trackId: JukeboxTrackId | null) => {
    sound.playButton();
    setPet((prev) => ({
      ...prev,
      companionSystems: {
        ...(prev.companionSystems || {}),
        jukeboxTrackId: trackId,
      },
    }));
    if (trackId && JUKEBOX_TRACK_MAP[trackId]) {
      const track = JUKEBOX_TRACK_MAP[trackId];
      showNotification(`🎵 Jukebox: ${track.name} (${track.buffLabel})`);
    } else {
      showNotification('🎵 Jukebox stopped.');
    }
  };

  const handleExcavationComplete = (result: AncientExcavationResult) => {
    const now = Date.now();
    if (hasClaimedMiniGameToday('excavation', now)) {
      setPet((prev) => completeExcavationRunOnPet(prev, result, now, { practiceRun: true }).nextPet);
      sound.playSuccess();
      showNotification(`⛏️ Ancient Ruins practice run (${result.score} pts) — daily reward already claimed.`);
      return;
    }
    markMiniGameClaimedToday('excavation', now);
    const preview = completeExcavationRunOnPet(petRef.current, result, now, { rewardScale: 0.55 });
    setPet((prev) => {
      const { nextPet } = completeExcavationRunOnPet(prev, result, now, { rewardScale: 0.55 });
      return advancePartnerWish(
        bumpRaisingHabit(nextPet, 'trainingDrills', 1),
        'train_stat',
        { statKey: 'brains' },
        now
      ).nextPet;
    });
    if (preview.scaledCores > 0 || result.rareRelicsFound > 0) {
      sound.playVictory();
      triggerHaptic('success');
      triggerCelebrationBurst(['#fbbf24', '#f97316', '#22d3ee', '#ffffff']);
    } else {
      sound.playSuccess();
      triggerHaptic('medium');
    }
    showNotification(
      `⛏️ Ancient Ruins (${result.score} pts): +${preview.finalBitsGain} Bits${
        preview.scaledShards > 0 ? `, +${preview.scaledShards} Shards` : ''
      }${preview.scaledCores > 0 ? `, +${preview.scaledCores} Boss Core!` : ''}${
        result.rareRelicsFound > 0 ? ` · ${result.rareRelicsFound} Rare Vault${result.rareRelicsFound === 1 ? '' : 's'}!` : ''
      } (Daily reward claimed)`
    );
  };

  const handleChangeTheme = (themeId: string) => {
    const theme = ROOM_THEMES.find((t) => t.id === themeId);
    if (!theme) return;
    if (!isRankRequirementMet(pet, theme.minTamerRank)) {
      sound.playAlert();
      const tier = getTamerRankTier(theme.minTamerRank || 1);
      showNotification(`🔒 ${theme.name} unlocks at Rank ${tier.rank} (${tier.title})!`);
      return;
    }
    manualThemeOverrideRef.current = true;
    if (!DARK_ROOM_THEME_IDS.has(themeId)) {
      saveDaytimeTheme(themeId);
    }
    setPet((prev) => ({
      ...prev,
      activeRoomTheme: themeId,
    }));
  };

  useEffect(() => {
    const currentWeather = normalizeRoomWeather(pet.roomWeather);
    if (lastNotifiedWeatherRef.current !== currentWeather) {
      lastNotifiedWeatherRef.current = currentWeather;
      const spec = getRoomWeatherSpec(currentWeather);
      showNotification(`${spec.icon} Weather shifted to ${spec.label}! (${spec.trainingEffectLabel})`);
    }
  }, [pet.roomWeather]);

  const handleCycleDayNight = () => {
    const order: DayNightPreference[] = ['auto', 'night', 'day'];
    const nextPref = order[(order.indexOf(dayNightPref) + 1) % order.length];
    saveDayNightPref(nextPref);
    setDayNightPref(nextPref);
    manualThemeOverrideRef.current = false;
    const nextNight = resolveNightMode(nextPref);
    setIsNightMode(nextNight);
    setPet((prev) => ({
      ...prev,
      activeRoomTheme: syncRoomThemeForLightCycle(prev.activeRoomTheme || 'file-island', nextNight),
    }));
    showNotification(
      nextPref === 'auto'
        ? `🕒 Day/Night Cycle set to AUTO (${nextNight ? 'Evening Night' : 'Daytime'})`
        : nextPref === 'night'
        ? '🌙 Evening Mode enabled — UI dimmed & dark room theme active.'
        : '☀️ Daylight Mode enabled — Full brightness & daytime room restored.'
    );
  };

  const handleUpdatePlayerName = (name: string) => {
    const clean = name.trim();
    setPet((prev) => ({
      ...prev,
      playerName: clean,
    }));
    showNotification(
      clean
        ? `Saved your name (${clean})! Your Digimon will call you by name!`
        : 'Cleared custom name — Digimon will call you Tamer.'
    );
  };

  const handleUpdateNickname = (name: string) => {
    const clean = name.trim();
    setPet((prev) => ({
      ...prev,
      nickname: clean,
    }));
    showNotification(
      clean
        ? `Renamed your Digimon to ${clean}!`
        : `Cleared nickname — using ${currentSpecies?.name || 'Digimon'}!`
    );
  };

  const handleUpdateTamerProfile = (profile: TamerBondProfile) => {
    setPet((prev) => ({
      ...prev,
      tamerProfile: profile,
    }));
  };

  const handleUpdateTamerBirthday = (birthday: string) => {
    const clean = birthday.trim();
    setPet((prev) => ({
      ...prev,
      tamerProfile: {
        ...(prev.tamerProfile || {}),
        tamerBirthday: clean || undefined,
      },
    }));
    if (!clean) {
      showNotification('Cleared your birthday.');
    } else if (isTamerBirthdayToday(clean)) {
      showNotification('🎂 Happy Birthday! Your Digimon gets +35% Training XP all day!');
    } else {
      showNotification(`🎂 Birthday saved! Your Digimon will celebrate with +35% Training XP!`);
    }
  };

  const handleCompleteFirstLaunchSetup = ({
    spriteMode,
    birthday,
  }: {
    spriteMode: SpriteArtMode;
    birthday: string;
  }) => {
    try {
      localStorage.setItem(FIRST_LAUNCH_SETUP_KEY, '1');
    } catch {}
    setSpriteArtMode(spriteMode);
    if (birthday) {
      handleUpdateTamerBirthday(birthday);
    }
    setIsFirstLaunchSetupOpen(false);
    const currentPet = petRef.current;
    const isBrandNewStarter =
      currentPet.stage === 'egg' &&
      !currentPet.nickname &&
      !currentPet.isDead &&
      !currentPet.isFrozen &&
      (currentPet.battlesTotal ?? 0) === 0 &&
      (currentPet.trainingCount ?? 0) === 0 &&
      (currentPet.unlockedSpeciesIds?.length ?? 0) <= 1;
    if (isBrandNewStarter) {
      setIsEggModalOpen(true);
      return;
    }
    const modeLabel = spriteMode === '2d' ? 'Classic 2D Mode' : 'HD Sprites';
    if (!birthday) {
      showNotification(`Welcome! Playing with ${modeLabel}.`);
    }
  };

  // NEW EGG / RESET (Places Egg onto Digivice to incubate for 1m before hatching)
  const handleSelectNewEgg = (egg: DigiEggInfo, nickname: string, playerName?: string) => {
    if (is2DExclusiveEgg(egg.id)) {
      setSpriteArtMode('2d');
    }
    const starterSpecies = egg.baby1Id || 'botamon';
    const cleanNickname = nickname.trim();
    const now = Date.now();
    eggHatchInProgressRef.current = false;
    setIsHatchingEgg(false);
    setRefusedFood(null);

    const prevSnapshot = petRef.current;
    const prevLegacyOutcome = buildNextLegacySparks(
      prevSnapshot,
      DIGIMON_DATABASE[prevSnapshot.currentSpeciesId]
    );

    setPet((prev) => {
      const prevSpeciesObj = DIGIMON_DATABASE[prev.currentSpeciesId];
      const { legacySparks, hatchExpGrant } = buildNextLegacySparks(prev, prevSpeciesObj);
      const hofEntry = createHallOfFameEntry(prev, prevSpeciesObj, now);
      const nextHallOfFame = appendHallOfFameEntry(prev.companionSystems?.hallOfFame, hofEntry);

      return {
        eggId: egg.id,
        currentSpeciesId: starterSpecies,
        stage: 'egg',
        hatchTrait: rollRandomHatchTrait(),
        nickname: cleanNickname,
        playerName: playerName !== undefined ? playerName.trim() : (prev.playerName || ''),
        tamerProfile: prev.tamerProfile,
        birthTimestamp: now,
        stageEnteredAt: now,
        evoGoalMetAt: undefined,
        evolutionLocked: false,
        isDead: false,
        diedAt: undefined,
        deathReason: undefined,
        sickSince: undefined,
        neglectTicks: 0,
        hunger: 90,
        energy: 100,
        happiness: 100,
        discipline: 50,
        weight: 12,
        strength: 15,
        dpPoints: 20,
        effort: 0,
        isSick: false,
        isSleeping: false,
        lightsOff: false,
        isFrozen: false,
        frozenAt: undefined,
        poopCount: 0,
        careMistakes: 0,
        battlesWon: 0,
        battlesTotal: 0,
        lifetimeBattlesWon: getLifetimeBattlesWon(prev),
        trainingCount: 0,
        stageBattlesWon: 0,
        stageBattlesTotal: 0,
        stageTrainingCount: 0,
        equippedSpecialItem: null,
        ownedSpecialItems: prev.ownedSpecialItems || [],
        digiBits: Math.max(100, prev.digiBits),
        bigMeatStock: Math.max(8, prev.bigMeatStock),
        sirloinStock: prev.sirloinStock ?? 0,
        mushroomStock: prev.mushroomStock ?? 0,
        berryStock: prev.berryStock ?? 0,
        recoverySmallStock: prev.recoverySmallStock ?? 0,
        recoveryMediumStock: prev.recoveryMediumStock ?? 0,
        recoveryLargeStock: prev.recoveryLargeStock ?? 0,
        recoveryMaxStock: prev.recoveryMaxStock ?? 0,
        vitaminStock: Math.max(5, prev.vitaminStock),
        activeRoomTheme: prev.activeRoomTheme || 'file-island',
        roomWeather: normalizeRoomWeather(prev.roomWeather),
        lastWeatherHappinessAt: now,
        placedFurniture: prev.placedFurniture?.length
          ? prev.placedFurniture
          : [{ instanceId: 'init-1', furnitureId: 'meat-grill', x: 28, y: 68 }],
        lastCareCheck: now,
        lastHungerDropAt: now,
        lastPoopAt: now,
        lastHpRegenAt: now,
        currentHp: undefined,
        lastMpRegenAt: now,
        currentMp: undefined,
        careCallStartedAt: undefined,
        sleepCallStartedAt: undefined,
        battleStats: undefined,
        learnedAttackIds: undefined,
        equippedAttackIds: undefined,
        adventureClearedWave: prev.adventureClearedWave || {},
        battleExp: (prev.battleExp ?? 0) + hatchExpGrant,
        battleHistory: prev.battleHistory || [],
        currentWinStreak: prev.currentWinStreak ?? 0,
        rivalRecords: prev.rivalRecords || {},
        dailyBounties: ensureTodayDailyBounties(prev.dailyBounties, now),
        unlockedCharms: prev.unlockedCharms?.length ? prev.unlockedCharms : ['crest'],
        equippedCharm: prev.equippedCharm || 'crest',
        capsuleSpins: prev.capsuleSpins ?? 0,
        unlockedSpeciesIds: loadUnlockedSpeciesIds(prev.unlockedSpeciesIds || []),
        companionSystems: {
          ...(prev.companionSystems || {}),
          legacySparks,
          hallOfFame: nextHallOfFame,
          raisingStats: {},
          activeMealBuff: null,
          overclockState: null,
          bedtimePostcard: null,
        },
      };
    });
    if (isFreePlayActive) {
      try {
        localStorage.removeItem(FREEPLAY_ACTIVE_KEY);
        localStorage.removeItem(FREEPLAY_BACKUP_KEY);
      } catch {}
      setIsFreePlayActive(false);
      setFreePlayBackupPet(null);
    }
    setIsEggModalOpen(false);
    const legacyNote =
      prevLegacyOutcome.legacySparks.bonusStatPct > 0
        ? ` ✨ Legacy Spark Gen ${prevLegacyOutcome.legacySparks.generation} (+${prevLegacyOutcome.legacySparks.bonusStatPct}% All Stats)!`
        : '';
    showNotification(
      `🥚 Selected Egg #${String(egg.eggNumber).padStart(2, '0')} (${egg.crestName})! Hatches in 1 minute.${legacyNote}`
    );
  };

  const handleSelectFreePlaySpecies = (chosen: DigimonSpecies) => {
    if (chosen.stage === 'egg') return;
    const now = Date.now();
    const baseSource = isFreePlayActive && freePlayBackupPet ? freePlayBackupPet : petRef.current;

    if (!isFreePlayActive) {
      flushLocalSaves(STORAGE_KEY);
      writeLocalSaveImmediate(STORAGE_KEY, baseSource);
      writeLocalSaveImmediate(FREEPLAY_BACKUP_KEY, baseSource);
      setFreePlayBackupPet(baseSource);
    }

    const eggId = chosen.eggIds?.[0] || `egg-${chosen.crest}`;
    const baseStats = getBaseBattleStatsForSpecies(chosen);
    const starterMoves = getStarterTechniqueIdsForSpecies(chosen, eggId);
    const stageMoves = getOpponentTechniquesForSpecies(chosen).map((m) => m.id);
    const learnedIds = Array.from(new Set([...starterMoves, ...stageMoves]));
    const equippedIds = stageMoves.slice(0, getMaxEquippedAttacksForPet(baseSource));

    const sandboxPet: PetState = {
      ...baseSource,
      eggId,
      currentSpeciesId: chosen.id,
      stage: chosen.stage,
      nickname: '',
      birthTimestamp: now,
      stageEnteredAt: now,
      evoGoalMetAt: undefined,
      evolutionLocked: true,
      isDead: false,
      diedAt: undefined,
      deathReason: undefined,
      sickSince: undefined,
      neglectTicks: 0,
      hunger: 95,
      energy: 100,
      happiness: 100,
      discipline: 75,
      weight: chosen.stage === 'fresh' ? 10 : chosen.stage === 'in-training' ? 18 : chosen.stage === 'rookie' ? 28 : chosen.stage === 'champion' ? 42 : chosen.stage === 'ultimate' ? 58 : 75,
      strength: Math.max(20, Math.round(baseStats.offense * 0.45)),
      dpPoints: Math.max(20, Math.round(baseStats.maxMp * 0.5)),
      effort: 0,
      isSick: false,
      isSleeping: false,
      lightsOff: false,
      isFrozen: false,
      frozenAt: undefined,
      poopCount: 0,
      careMistakes: 0,
      lastCareCheck: now,
      lastHungerDropAt: now,
      lastPoopAt: now,
      lastEnergyRegenAt: now,
      lastHpRegenAt: now,
      lastMpRegenAt: now,
      careCallStartedAt: undefined,
      sleepCallStartedAt: undefined,
      battleStats: baseStats,
      currentHp: baseStats.maxHp,
      currentMp: baseStats.maxMp,
      learnedAttackIds: learnedIds,
      equippedAttackIds: equippedIds,
      unlockedSpeciesIds: baseSource.unlockedSpeciesIds || loadUnlockedSpeciesIds(),
    };

    eggHatchInProgressRef.current = false;
    setIsHatchingEgg(false);
    writeLocalSaveImmediate(FREEPLAY_ACTIVE_KEY, sandboxPet);
    setIsFreePlayActive(true);
    setPet(sandboxPet);
    showNotification(`🎮 Free Play: ${chosen.name} (${chosen.stage.toUpperCase()} · Stage Locked). Your normal save is untouched!`);
  };

  const handleExitFreePlay = () => {
    let restored: PetState | null = freePlayBackupPet;
    if (!restored) {
      try {
        const rawBackup = localStorage.getItem(FREEPLAY_BACKUP_KEY) || localStorage.getItem(STORAGE_KEY);
        if (rawBackup) restored = JSON.parse(rawBackup) as PetState;
      } catch {}
    }

    let restoredPet: PetState | null = null;
    if (restored) {
      const validSpeciesId = resolveValidSpeciesId(restored.currentSpeciesId);
      const resolvedSpecies = DIGIMON_DATABASE[validSpeciesId];
      restoredPet = {
        ...restored,
        currentSpeciesId: validSpeciesId,
        stage: restored.stage === 'egg' ? 'egg' : (resolvedSpecies?.stage || restored.stage),
      };
    }

    try {
      clearLocalSaveCache(FREEPLAY_ACTIVE_KEY);
      clearLocalSaveCache(FREEPLAY_BACKUP_KEY);
      localStorage.removeItem(FREEPLAY_ACTIVE_KEY);
      localStorage.removeItem(FREEPLAY_BACKUP_KEY);
      if (restoredPet) {
        writeLocalSaveImmediate(STORAGE_KEY, restoredPet);
      }
    } catch {}

    setIsFreePlayActive(false);
    setFreePlayBackupPet(null);
    if (restoredPet) {
      setPet(restoredPet);
    }
    showNotification('💾 Exited Free Play — restored your normal Digivice save!');
  };

  const handleMakeFreePlayPermanent = () => {
    const current = petRef.current;
    const baseUnlocked = freePlayBackupPet?.unlockedSpeciesIds || current.unlockedSpeciesIds || [];
    const updatedUnlocked =
      current.stage !== 'egg'
        ? recordUnlockedSpeciesId(current.currentSpeciesId, baseUnlocked)
        : baseUnlocked;

    const permanentPet: PetState = {
      ...current,
      evolutionLocked: true,
      unlockedSpeciesIds: updatedUnlocked,
    };

    try {
      writeLocalSaveImmediate(STORAGE_KEY, permanentPet);
      clearLocalSaveCache(FREEPLAY_ACTIVE_KEY);
      clearLocalSaveCache(FREEPLAY_BACKUP_KEY);
      localStorage.removeItem(FREEPLAY_ACTIVE_KEY);
      localStorage.removeItem(FREEPLAY_BACKUP_KEY);
    } catch {}

    setIsFreePlayActive(false);
    setFreePlayBackupPet(null);
    setPet(permanentPet);
    if (authUser && cloudSyncEnabledRef.current && !cloudHasConflict) {
      void performCloudSave(authUser.uid, permanentPet);
    }
    showNotification(`⭐ ${currentSpecies?.name || 'Digimon'} is now your permanent Digivice partner (stage locked)!`);
  };

  const toggleSound = () => {
    const next = sound.toggleMute();
    setIsMuted(next);
  };

  const toggleBattleSfx = () => {
    sound.playButton();
    const next = battleSoundLibrary.toggleEnabled();
    setBattleSfxEnabled(next);
  };

  const toggleCareAlerts = async () => {
    sound.playButton();
    const next = !alertsEnabled;
    setAlertsEnabled(next);
    setCareAlertsEnabled(next);
    if (next) {
      const perm = await requestCareNotificationPermission();
      if (perm === 'granted') {
        showNotification('🔔 Hunger & Toilet alerts enabled!');
      } else {
        showNotification('🔔 In-app Hunger & Toilet alerts enabled!');
      }
    } else {
      showNotification('🔕 System push alerts muted (LCD care calls stay visible).');
    }
  };

  const careNeeds = evaluateCareNeeds(pet, evoNowMs);
  const tamerRank = computeTamerRankProgress(pet);
  const dailyBountiesState = ensureTodayDailyBounties(pet.dailyBounties, evoNowMs);
  const wantedContractsState = ensureTodayWantedContracts(pet, evoNowMs);
  const readyBountyCount =
    dailyBountiesState.bounties.filter((b) => !b.claimed && b.progress >= b.target).length +
    wantedContractsState.contracts.filter((c) => !c.claimed && c.progress >= c.target).length;
  const claimedBountyCount = dailyBountiesState.bounties.filter((b) => b.claimed).length;
  const readyFarmCount = (pet.companionSystems?.farmExpeditions || []).filter(
    (s) => evoNowMs >= s.endsAt
  ).length;
  const savedMemories = pet.companionSystems?.digiMemories || [];
  const masteryState = getMasteryState(pet);
  const readyMasteryCount = MASTERY_CHALLENGES.filter(
    (c) => !masteryState.claimedChallengeIds.includes(c.id) && c.getProgress(pet) >= c.target
  ).length;
  const unreadDigestToday = isDigestUnreadToday(pet, evoNowMs);

  const toggleOledMode = () => {
    setOledModeEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('digipet_oled_mode', String(next));
      } catch {
        // ignore storage errors
      }
      showNotification(
        next
          ? '🖤 OLED Black Theme enabled — pure black UI & paused glow pulses.'
          : 'OLED Black Theme disabled.'
      );
      return next;
    });
  };

  const oledCareNeedLabel = careNeeds.isStarving
    ? 'STARVING'
    : pet.isSick
    ? 'SICK'
    : careNeeds.toiletFull
    ? 'POOP FULL'
    : careNeeds.isHungry && careNeeds.needsToilet
    ? 'HUNGRY + WC'
    : careNeeds.isHungry
    ? 'HUNGRY'
    : careNeeds.needsToilet
    ? 'NEEDS WC'
    : careNeeds.isSleepy
    ? 'BEDTIME'
    : careNeeds.isTired
    ? 'TIRED'
    : undefined;

  return (
    <ModalBackContext.Provider value={handleModalBack}>
    <div
      className={`relative min-h-screen w-full text-slate-100 flex flex-col justify-between font-display overflow-x-hidden selection:bg-cyan-400 selection:text-slate-950 transition-colors duration-700 ${
        oledModeEnabled ? 'bg-black oled-mode' : isNightMode ? 'bg-[#080d1a]' : 'bg-[#0b1120]'
      }`}
    >
      
      {/* Tactile Digital Grid Background (hidden in OLED mode to turn pixels off) */}
      {!oledModeEnabled && (
        <div className="fixed inset-0 pointer-events-none">
          <div
            className={`absolute inset-0 ${
              isNightMode
                ? 'bg-[radial-gradient(rgba(56,189,248,0.08)_1px,transparent_1px)] [background-size:22px_22px]'
                : 'bg-[radial-gradient(rgba(56,189,248,0.12)_1px,transparent_1px)] [background-size:22px_22px]'
            }`}
          />
          <div
            className={`absolute inset-0 ${
              isNightMode
                ? 'bg-[radial-gradient(ellipse_at_50%_38%,rgba(14,165,233,0.08),transparent_68%)]'
                : 'bg-[radial-gradient(ellipse_at_50%_38%,rgba(56,189,248,0.12),transparent_68%)]'
            }`}
          />
        </div>
      )}

      {/* Subtle Nighttime Ambient Dimming Veil */}
      {isNightMode && !oledModeEnabled && (
        <div className="fixed inset-0 pointer-events-none z-[35] bg-[#040712]/30 transition-opacity duration-700" />
      )}

      {/* TOP APP HEADER BAR (CLEAN & MOBILE-NATIVE) */}
      <header
        className={`sticky top-0 z-40 border-b ${
          isColosseumOpen || isAdventureOpen || oledModeEnabled ? '' : 'backdrop-blur-md'
        } px-3 py-2 flex items-center justify-between gap-2 android-safe-top-bar transition-colors duration-500 ${
          oledModeEnabled
            ? 'border-slate-900 bg-black'
            : isNightMode
            ? 'border-cyan-950/70 bg-slate-950/90'
            : 'border-cyan-900/50 bg-slate-950/88'
        }`}
        style={extraTopPad > 0 ? { paddingTop: `calc(max(calc(env(safe-area-inset-top, 0px) + 0.5rem), 2.75rem) + ${extraTopPad}px)` } : undefined}
      >
        {/* Left: Stage Pill + Weather + 2D/HD Toggle */}
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`text-[10px] font-chakra font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border min-w-0 truncate leading-none ${
              pet.isDead
                ? 'bg-rose-500/20 border-rose-400/70 text-rose-300'
                : isFreePlayActive
                ? 'bg-amber-500/20 border-amber-400/70 text-amber-300'
                : pet.evolutionLocked
                ? 'bg-slate-800/90 border-slate-500/60 text-slate-300'
                : 'bg-amber-500/20 border-amber-400/70 text-amber-300'
            }`}
          >
            {pet.isDead
              ? 'Memorial'
              : pet.stage === 'egg'
              ? 'Digitama'
              : isFreePlayActive
              ? `Free · ${currentSpecies?.stage}`
              : currentSpecies?.stage
              ? currentSpecies.stage.charAt(0).toUpperCase() + currentSpecies.stage.slice(1)
              : ''}
          </span>

          {(() => {
            const wSpec = getRoomWeatherSpec(pet.roomWeather);
            return (
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  showNotification(`${wSpec.icon} ${wSpec.label}: ${wSpec.trainingEffectLabel}`);
                }}
                className="w-7 h-7 rounded-full bg-cyan-950/60 hover:bg-cyan-900/70 border border-cyan-500/50 text-xs leading-none shrink-0 cursor-pointer flex items-center justify-center transition-colors"
                title={`${wSpec.label} Weather — ${wSpec.trainingEffectLabel}`}
                aria-label={`${wSpec.label} weather`}
              >
                <span>{wSpec.icon}</span>
              </button>
            );
          })()}

          <button
            type="button"
            onClick={() => {
              const nextMode = spriteArtMode === '2d' ? 'hd' : '2d';
              setSpriteArtMode(nextMode);
              sound.playButton();
              triggerHaptic('light');
              showNotification(
                nextMode === '2d'
                  ? 'Classic 2D sprites'
                  : 'HD sprites'
              );
            }}
            className={`h-7 px-2 rounded-full border font-chakra text-[11px] font-bold tracking-wide leading-none shrink-0 cursor-pointer transition-colors ${
              spriteArtMode === '2d'
                ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 hover:bg-cyan-500/30'
                : 'bg-amber-500/20 border-amber-400/70 text-amber-200 hover:bg-amber-500/30'
            }`}
            title={spriteArtMode === '2d' ? 'Switch to HD sprites' : 'Switch to Classic 2D sprites'}
            aria-label={spriteArtMode === '2d' ? 'Switch to HD sprites' : 'Switch to Classic 2D sprites'}
          >
            {spriteArtMode === '2d' ? 'HD' : '2D'}
          </button>
        </div>

        {/* Right: Colorful Action Buttons */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Consolidated Float Toggle */}
          {(() => {
            const isNative = Capacitor.isNativePlatform();
            const isOverlayOn = isNative
              ? isFloatOverlayActive && !holdFloatHiddenForBattle
              : isWebFloatActive || isFloatOverlayActive;
            const isOverlayAway = isNative && holdFloatHiddenForBattle;
            const needsPerm = isNative && !overlayPermGranted;
            const stateTitle = isNative
              ? isOverlayAway
                ? 'Float over apps: Away (Tap to turn off)'
                : isOverlayOn
                ? 'Float over apps: ON (Tap to turn off)'
                : needsPerm
                ? 'Display over other apps permission needed (Tap to enable)'
                : 'Float over apps: OFF (Tap to turn on)'
              : isOverlayOn
              ? 'Float Companion: ON (Click to dock)'
              : 'Float Companion: OFF (Click to float on screen)';

            return (
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  triggerHaptic('medium');
                  handleLaunchFloatOverApps();
                }}
                className={`h-7 px-2.5 rounded-full font-chakra text-[11px] font-bold tracking-wide border flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  isOverlayAway
                    ? 'bg-sky-500/25 border-sky-400/70 text-sky-200 shadow-sm shadow-sky-500/20'
                    : isOverlayOn
                    ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-200 shadow-sm shadow-emerald-500/20'
                    : needsPerm
                    ? 'bg-amber-500/25 border-amber-400/70 text-amber-200 shadow-sm shadow-amber-500/20'
                    : 'bg-indigo-500/20 hover:bg-indigo-500/30 border-indigo-400/60 text-indigo-100'
                }`}
                title={stateTitle}
                aria-label={stateTitle}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isOverlayAway
                      ? 'bg-sky-300'
                      : isOverlayOn
                      ? 'bg-emerald-300'
                      : needsPerm
                      ? 'bg-amber-300'
                      : 'bg-slate-400'
                  }`}
                />
                <span>Float</span>
                <span
                  className={`text-[10px] font-bold uppercase tabular-nums ${
                    isOverlayAway
                      ? 'text-sky-200'
                      : isOverlayOn
                      ? 'text-emerald-200'
                      : needsPerm
                      ? 'text-amber-200'
                      : 'text-indigo-200/80'
                  }`}
                >
                  {isOverlayAway ? 'Away' : isOverlayOn ? 'On' : needsPerm ? 'Perm' : 'Off'}
                </span>
              </motion.button>
            );
          })()}

          {/* Native Auto Updater Action */}
          <button
            onClick={() => {
              sound.playButton();
              setIsUpdateModalOpen(true);
            }}
            className={`relative w-7 h-7 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              Capacitor.isNativePlatform() && hasUpdateAvailable
                ? 'bg-amber-500/25 border-amber-400/75 text-amber-300'
                : 'bg-cyan-950/60 hover:bg-cyan-900/70 border-cyan-500/45 text-cyan-300 hover:text-cyan-100'
            }`}
            title="App Updates"
            aria-label="App Updates"
          >
            <Download className="w-3.5 h-3.5" />
            {Capacitor.isNativePlatform() && hasUpdateAvailable && (
              <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-amber-400 rounded-full" />
            )}
          </button>

          {/* Care Alert Bell Toggle */}
          <button
            onClick={toggleCareAlerts}
            className={`relative w-7 h-7 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              alertsEnabled
                ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/55 text-amber-300'
                : 'bg-slate-800/80 hover:bg-slate-700/80 border-slate-600/60 text-slate-500'
            }`}
            title={alertsEnabled ? 'Care Alerts On' : 'Care Alerts Muted'}
            aria-label={alertsEnabled ? 'Mute care alerts' : 'Enable care alerts'}
          >
            {alertsEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
            {alertsEnabled && careNeeds.hasAnyNeed && (
              <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-rose-500" />
            )}
          </button>

          {/* Sound Toggle */}
          <button
            onClick={toggleSound}
            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              isMuted
                ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-400/50 text-rose-400'
                : 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/55 text-sky-300'
            }`}
            title={isMuted ? 'Unmute' : 'Mute'}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          {/* Low-Power OLED Black Screen Button */}
          <button
            onClick={() => {
              sound.playButton();
              triggerHaptic('light');
              setIsOledBlackoutOpen(true);
            }}
            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              oledModeEnabled
                ? 'bg-slate-800 border-cyan-400/60 text-cyan-200'
                : 'bg-slate-800/80 hover:bg-slate-700/80 border-slate-600/60 text-slate-300 hover:text-white'
            }`}
            title="OLED Black Screen Mode"
            aria-label="Enter low-power OLED black screen mode"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>

          {/* Settings Menu Button */}
          <button
            onClick={() => {
              sound.playButton();
              setIsSettingsOpen(true);
            }}
            className="w-7 h-7 rounded-full border bg-slate-800/80 hover:bg-slate-700/80 border-slate-600/60 flex items-center justify-center text-slate-200 hover:text-white transition-colors cursor-pointer"
            title="Settings"
            aria-label="Open Settings"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Floating Status Notification Toast */}
      <AnimatePresence>
        {statusNotification && (
          <motion.div
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 14, opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-32 sm:bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-950/95 border border-cyan-400/65 text-cyan-100 font-chakra font-semibold text-xs px-3.5 py-1.5 rounded-xl shadow-xl shadow-cyan-950/50 pointer-events-none max-w-[90vw] text-center"
          >
            <span className="truncate block">{statusNotification}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN VIEWPORT: EDGE-TO-EDGE MOBILE & TABLET LAYOUT */}
      <main
        className={`dv-home-main flex-1 flex flex-col items-center justify-start px-0 py-2 relative z-10 max-w-2xl mx-auto w-full pb-36 sm:pb-24 transition-[filter] duration-700 ${
          isNightMode ? 'brightness-[0.86] saturate-[0.95]' : ''
        }`}
      >
        
        {/* Unified Vitals Strip (single matte panel with hairline dividers — no card clutter) */}
        {(() => {
          const effectiveBattle = getEffectiveBattleStats(pet, currentSpecies);
          const effectiveMaxHp = effectiveBattle.maxHp;
          const effectiveMaxMp = effectiveBattle.maxMp;
          const currentBattleHp = getEffectivePetCurrentHp(pet, effectiveMaxHp);
          const currentBattleMp = getEffectivePetCurrentMp(pet, effectiveMaxMp);
          const hpPct = effectiveMaxHp > 0 ? Math.min(100, Math.round((currentBattleHp / effectiveMaxHp) * 100)) : 100;
          const mpPct = effectiveMaxMp > 0 ? Math.min(100, Math.round((currentBattleMp / effectiveMaxMp) * 100)) : 100;
          const isDamaged = currentBattleHp < effectiveMaxHp;
          const isMpLow = currentBattleMp < effectiveMaxMp;
          return (
            <div className="dv-vitals-wrap w-full px-3 sm:px-4 mb-2">
              <div className="w-full bg-slate-900/85 border border-cyan-500/35 rounded-2xl grid grid-cols-5 divide-x divide-slate-700/70 overflow-hidden font-chakra shadow-lg shadow-slate-950/50">
                {/* Battle HP + MP */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setInventoryInitialTab('items');
                    setIsInventoryOpen(true);
                  }}
                  title={`HP: ${currentBattleHp}/${effectiveMaxHp} · MP: ${currentBattleMp}/${effectiveMaxMp}${isDamaged || isMpLow ? ' (Tap for Recovery Disks)' : ''}`}
                  className="py-2 px-1.5 flex flex-col items-center justify-center hover:bg-emerald-500/10 cursor-pointer transition-colors"
                >
                  <div className={`flex items-center gap-1 text-[11px] font-bold tabular-nums leading-none ${hpPct <= 25 ? 'text-rose-400' : 'text-emerald-300'}`}>
                    <Heart className={`w-3 h-3 shrink-0 ${hpPct <= 25 ? 'text-rose-400' : 'text-rose-400'}`} />
                    <span className="truncate">{currentBattleHp}</span>
                  </div>
                  <div className="w-full max-w-[48px] bg-slate-800 h-1.5 mt-1.5 overflow-hidden rounded-full">
                    <div
                      className={`h-full transition-all rounded-full ${hpPct <= 25 ? 'bg-rose-400' : 'bg-gradient-to-r from-emerald-400 to-cyan-400'}`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                  <div className="w-full max-w-[48px] bg-slate-800/80 h-0.5 mt-0.5 overflow-hidden rounded-full" title={`MP ${currentBattleMp}/${effectiveMaxMp}`}>
                    <div className="h-full bg-cyan-400 transition-all" style={{ width: `${mpPct}%` }} />
                  </div>
                </button>

                {/* Hunger */}
                <div className="py-2 px-1.5 flex flex-col items-center justify-center">
                  <div className={`flex items-center gap-1 text-[11px] font-bold tabular-nums leading-none ${pet.hunger <= 25 ? 'text-rose-400' : 'text-amber-300'}`}>
                    <PixelMeatIcon className="w-3 h-3 shrink-0" />
                    <span>{pet.hunger}%</span>
                  </div>
                  <div className="w-full max-w-[48px] bg-slate-800 h-1.5 mt-1.5 overflow-hidden rounded-full">
                    <div className={`h-full transition-all rounded-full ${pet.hunger <= 25 ? 'bg-rose-400' : 'bg-amber-400'}`} style={{ width: `${pet.hunger}%` }} />
                  </div>
                </div>

                {/* Energy */}
                <div className="py-2 px-1.5 flex flex-col items-center justify-center">
                  <div className={`flex items-center gap-1 text-[11px] font-bold tabular-nums leading-none ${pet.energy <= 25 ? 'text-rose-400' : 'text-cyan-300'}`}>
                    <Zap className="w-3 h-3 shrink-0 text-yellow-300" />
                    <span>{pet.energy}%</span>
                  </div>
                  <div className="w-full max-w-[48px] bg-slate-800 h-1.5 mt-1.5 overflow-hidden rounded-full">
                    <div className={`h-full transition-all rounded-full ${pet.energy <= 25 ? 'bg-rose-400' : 'bg-cyan-400'}`} style={{ width: `${pet.energy}%` }} />
                  </div>
                </div>

                {/* Happiness (keeping smiley face icon) */}
                <div className="py-2 px-1.5 flex flex-col items-center justify-center">
                  <div className={`flex items-center gap-1 text-[11px] font-bold tabular-nums leading-none ${pet.happiness <= 20 ? 'text-rose-400' : 'text-pink-300'}`}>
                    <Smile className="w-3 h-3 shrink-0 text-pink-400" />
                    <span>{pet.happiness}%</span>
                  </div>
                  <div className="w-full max-w-[48px] bg-slate-800 h-1.5 mt-1.5 overflow-hidden rounded-full">
                    <div className={`h-full transition-all rounded-full ${pet.happiness <= 20 ? 'bg-rose-400' : 'bg-pink-400'}`} style={{ width: `${pet.happiness}%` }} />
                  </div>
                </div>

                {/* DP */}
                <div className="py-2 px-1.5 flex flex-col items-center justify-center">
                  <div className="flex items-center gap-1 text-[11px] font-bold tabular-nums leading-none text-purple-200">
                    <Swords className="w-3 h-3 shrink-0 text-purple-300" />
                    <span>{pet.dpPoints}</span>
                  </div>
                  <div className="w-full max-w-[48px] bg-slate-800 h-1.5 mt-1.5 overflow-hidden rounded-full">
                    <div className="h-full bg-purple-400 transition-all rounded-full" style={{ width: `${Math.min(100, pet.dpPoints * 2)}%` }} />
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Vibrant Tamer Progress & Bounty Row */}
        <div className="dv-rank-wrap w-full px-3 sm:px-4 mb-2 flex items-center justify-between gap-2 text-xs font-chakra">
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              triggerHaptic('light');
              setIsTamerRankOpen(true);
            }}
            className="flex-1 min-w-0 flex items-center gap-2 py-1.5 px-3 rounded-xl bg-gradient-to-r from-indigo-950/90 via-slate-900/90 to-purple-950/85 border border-purple-500/50 hover:border-purple-400/80 text-left shadow-md shadow-indigo-950/40 transition-colors cursor-pointer group"
          >
            <Award className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-bold text-indigo-100 truncate">
              Rank {tamerRank.rank} · {tamerRank.title}
            </span>
            <span className="hidden sm:inline text-slate-300/80 tabular-nums shrink-0">
              · {tamerRank.battlesWon}W · {tamerRank.zonesCleared}/{tamerRank.totalZones} Zones
            </span>
            <span className="text-amber-300 font-bold tabular-nums ml-auto shrink-0 group-hover:text-amber-200 transition-colors">
              {tamerRank.score} pt
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playButton();
              triggerHaptic('light');
              setIsBountiesOpen(true);
            }}
            className={`relative flex items-center gap-1.5 py-1.5 px-2.5 rounded-xl border font-bold tabular-nums shrink-0 cursor-pointer transition-colors shadow-md ${
              readyBountyCount > 0
                ? 'bg-amber-500/20 border-amber-400/70 text-amber-200 hover:bg-amber-500/30 shadow-amber-950/40'
                : 'bg-slate-900/90 border-cyan-500/50 text-cyan-200 hover:border-cyan-400/80 shadow-cyan-950/30'
            }`}
            title="Daily Tamer Bounties"
          >
            <ScrollText className="w-3.5 h-3.5 shrink-0" />
            <span>Bounty {claimedBountyCount}/3</span>
            {readyBountyCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-bold leading-none">
                {readyBountyCount}
              </span>
            )}
          </button>
        </div>

        {/* Random Boss Invasion Alert Banner (only appears when invaded) */}
        <AnimatePresence>
          {bossInvasionAlert && (
            <motion.div
              key="boss-invasion-banner"
              data-urgent="true"
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="mx-3 mb-2 p-3 rounded-2xl bg-gradient-to-r from-rose-950/95 via-slate-950/95 to-rose-950/90 border border-rose-500/75 shadow-xl shadow-rose-950/50 relative overflow-hidden flex flex-wrap items-center justify-between gap-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="font-pixel text-[8px] text-rose-300 tracking-wide flex items-center gap-2">
                  <span>{bossInvasionAlert.tierLabel} · BOSS INVASION</span>
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-400/50 text-amber-200 tabular-nums">
                    {bossInvasionSecsLeft}s
                  </span>
                </div>
                <div className="font-chakra font-bold text-white text-sm truncate mt-0.5">
                  {bossInvasionAlert.bossName} breached the Digital Gate!
                </div>
                <div className="font-chakra text-[11px] text-slate-300 tabular-nums">
                  +{bossInvasionAlert.rewardBits} Bits · +{bossInvasionAlert.rewardShards} Shards · +{bossInvasionAlert.rewardCores} Core
                  {(pet.companionSystems?.farmExpeditions || []).length > 0 && (
                    <span className="text-emerald-300 font-semibold">
                      {' '}
                      · {(pet.companionSystems?.farmExpeditions || []).length} expedition partner
                      {(pet.companionSystems?.farmExpeditions || []).length > 1 ? 's' : ''} will help!
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setBossInvasionAlert(null);
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-chakra font-semibold text-xs cursor-pointer"
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  onClick={handleChallengeOutbreak}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>Defend</span>
                </button>
              </div>
              {/* 30s expiration progress bar */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-rose-950/80">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-rose-500 transition-[width] duration-500 ease-linear"
                  style={{ width: `${Math.max(0, Math.min(100, (bossInvasionSecsLeft / 30) * 100))}%` }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 1997 Digivice Hardware Shell (Edge-to-Edge) */}
        <DigiviceHUD
          pet={pet}
          species={currentSpecies}
          egg={pet.stage === 'egg' ? currentEgg : undefined}
          isHatchingEgg={isHatchingEgg}
          evoRemainingMs={evoTiming.remainingMs}
          onFeedMeat={handleFeedMeat}
          onFeedFood={handleFeedFood}
          onGiveVitamin={handleGiveVitamin}
          onCleanPoop={handleCleanPoop}
          onToggleLights={handleToggleLights}
          onToggleFridge={handleToggleFridge}
          onCureSick={handleCureSick}
          onScoldDigimon={handleScoldDigimon}
          refusedFood={refusedFood}
          onOpenTraining={handleOpenTraining}
          onOpenColosseum={() => handleOpenBattleMenu('colosseum')}
          onOpenRoom={handleOpenRoom}
          onOpenDigidex={() => setIsDigidexOpen(true)}
          onOpenStatsModal={() => setIsStatsOpen(true)}
          onOpenShop={() => setIsShopOpen(true)}
          onEvolveTrigger={() => triggerEvolution()}
          onResetEgg={() => setIsEggModalOpen(true)}
          canEvolve={evolutionCheck.can && pet.stage !== 'egg'}
          isNightTime={isNightMode}
          isFloatingActive={isFloatOverlayActive || isWebFloatActive || holdFloatHiddenForBattle}
          isTrainingOpen={isTrainingOpen}
          isMenuOpen={openScreenIds.length > 0}
          holdHidden={holdFloatLaunchHidden}
          exitAction={hudExitAction}
          onExitActionComplete={handleHudExitComplete}
          externalAction={hudAction}
          onPetDigimon={handlePetDigimon}
          roomWeather={normalizeRoomWeather(pet.roomWeather)}
          onTouchBond={handleTouchBond}
          onVisitorGift={handleVisitorGift}
          onSelectCharm={handleSelectCharm}
          onSelectShellTheme={handleSelectShellTheme}
          onSelectLcdTheme={handleSelectLcdTheme}
          bezelVariant={bezelVariant}
          deviceModel={deviceModel}
          deviceModelColors={deviceModelColors}
          onSelectDeviceModel={handleSelectDeviceModel}
          onSelectDeviceModelColor={handleSelectDeviceModelColor}
          dayNightPref={dayNightPref}
          onOpenCustomization={() => setIsSettingsOpen(true)}
          onOpenExtras={() => setIsExtrasOpen(true)}
          screenPrefs={screenPrefs}
          trainingHotStreak={trainingStreak.count >= 3}
          onRivalSpar={handleRivalSpar}
          onToggleMuteShortcut={toggleSound}
          onOpenSoundTest={() => setIsSoundTestOpen(true)}
          bootFlashNonce={bootFlashNonce}
          onMorningDream={handleMorningDream}
          keyboardActive={
            !isColosseumOpen &&
            !isAdventureOpen &&
            !isTrainingOpen &&
            !isRoomOpen &&
            !isDigidexOpen &&
            !isStatsOpen &&
            !isShopOpen &&
            !isSettingsOpen &&
            !isExtrasOpen &&
            !isSoundTestOpen &&
            !isEggModalOpen &&
            !isEvolutionModalOpen &&
            !isTalkModalOpen &&
            !isFirstLaunchSetupOpen
          }
        />

        {/* Primary Partner Talk Action */}
        <div className="dv-talk-wrap w-full px-3 sm:px-4 mt-3 max-w-md mx-auto">
          <button
            onClick={() => {
              if (!requireAliveAndHatched()) return;
              sound.playButton();
              unlockVoiceAudio();
              triggerHaptic('light');
              setIsTalkModalOpen(true);
            }}
            className="dv-talk-btn w-full min-h-[44px] py-2.5 px-4 bg-slate-900/90 hover:bg-slate-800/95 border border-cyan-500/55 hover:border-cyan-400/80 rounded-xl flex items-center justify-center gap-2 font-chakra font-bold text-sm tracking-wide text-cyan-200 shadow-lg shadow-cyan-950/40 active:scale-[0.98] transition-all cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Talk to {pet.nickname?.trim() || currentSpecies?.name || 'Partner'}</span>
          </button>
        </div>

        {/* Update Banner (only banner kept; placed below Digivice so it never shifts it down) */}
        {Capacitor.isNativePlatform() && hasUpdateAvailable && updateManifest && (
          <div className="w-full px-2.5 sm:px-4 mt-2">
            <motion.div
              initial={{ scale: 0.97, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 text-slate-950 py-1.5 px-3 rounded-xl font-pixel text-[10px] font-bold shadow-md shadow-amber-500/20 flex items-center justify-between gap-2 border border-amber-300"
            >
              <button
                onClick={() => {
                  sound.playButton();
                  markUpdateNotified(updateManifest.versionName);
                  setIsUpdateModalOpen(true);
                }}
                className="flex-1 min-w-0 flex items-center justify-between gap-2 cursor-pointer text-left"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Download className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                  <span className="truncate">UPDATE v{updateManifest.versionName}</span>
                </div>
                <span className="bg-slate-950 text-amber-300 px-2 py-0.5 rounded-full text-[8px] shrink-0 font-bold border border-amber-400/50">
                  UPDATE
                </span>
              </button>
              {!updateManifest.isMandatory && (
                <button
                  onClick={() => {
                    sound.playButton();
                    dismissUpdateVersion(updateManifest.versionName);
                    setHasUpdateAvailable(false);
                  }}
                  className="p-0.5 rounded-full hover:bg-slate-950/15 text-slate-950 shrink-0 cursor-pointer"
                  aria-label="Dismiss update notification"
                  title="Dismiss notification for this version"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </motion.div>
          </div>
        )}

        {/* Food refusal urgent alert */}
        {refusedFood && (
          <div className="w-full px-3 sm:px-4 max-w-md mx-auto mt-2">
            <button
              type="button"
              data-urgent="true"
              onClick={() => {
                handleScoldDigimon();
                triggerHaptic('heavy');
              }}
              className="w-full min-h-[42px] py-2 px-3 bg-amber-500/15 hover:bg-amber-500/20 border border-amber-400/55 rounded-xl flex items-center justify-center gap-2 font-chakra font-bold text-xs text-amber-200 active:scale-[0.98] cursor-pointer transition-colors"
            >
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Refused {FOOD_LABELS[refusedFood.food]} — Scold to feed</span>
            </button>
          </div>
        )}

        {/* Sickness urgent alert */}
        {pet.isSick && (
          <div className="w-full px-3 sm:px-4 max-w-md mx-auto mt-2">
            <button
              data-urgent="true"
              onClick={() => {
                handleCureSick();
                triggerHaptic('heavy');
              }}
              className="w-full min-h-[42px] py-2 px-3 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/60 rounded-xl flex items-center justify-center gap-2 font-chakra font-bold text-xs text-rose-200 active:scale-[0.98] cursor-pointer transition-colors"
            >
              <Syringe className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Give Medicine</span>
            </button>
          </div>
        )}
      </main>

      {/* SLIDE-UP CARE ACTION SHEET */}
      <AnimatePresence>
        {isCareSheetOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCareSheetOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 250 }}
              data-dv-accent="amber"
              className="dv-sheet fixed android-above-bottom-bar left-0 right-0 z-50 max-w-md mx-auto bg-slate-900 border-t-2 border-amber-500 rounded-t-3xl p-4 shadow-2xl"
            >
              <div className="w-12 h-1 bg-slate-700 rounded-full mx-auto mb-3" />
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-pixel text-xs text-amber-300 flex items-center gap-1.5">
                  <PixelMeatIcon className="w-4 h-4" />
                  <span>DIGIPET CARE CENTER</span>
                </h3>
                <button
                  onClick={() => setIsCareSheetOpen(false)}
                  className="dv-modal-close p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {(() => {
                const activeFood: FoodKind = pet.lastFedFood || 'meat';
                const activeFoodStock =
                  activeFood === 'meat'
                    ? pet.bigMeatStock
                    : activeFood === 'sirloin'
                    ? pet.sirloinStock ?? 0
                    : activeFood === 'mushroom'
                    ? pet.mushroomStock ?? 0
                    : pet.berryStock ?? 0;
                return (
                  <div className="grid grid-cols-2 gap-2 text-xs font-pixel">
                    <button
                      onClick={() => {
                        handleFeedFood(activeFood);
                        triggerHaptic('heavy');
                      }}
                      className="p-3 bg-slate-800 hover:bg-amber-950/60 border border-amber-500/40 rounded-2xl flex flex-col items-center gap-1 text-amber-300 active:scale-95 transition-all cursor-pointer"
                    >
                      {activeFood === 'meat' && <PixelMeatIcon className="w-7 h-7" />}
                      {activeFood === 'sirloin' && <PixelSirloinIcon className="w-7 h-7" />}
                      {activeFood === 'mushroom' && <PixelMushroomIcon className="w-7 h-7" />}
                      {activeFood === 'berry' && <PixelBerryIcon className="w-7 h-7" />}
                      <span>FEED {FOOD_LABELS[activeFood].toUpperCase()}</span>
                      <span className="text-[9px] text-slate-400">Stock: {activeFoodStock}</span>
                    </button>

                    <button
                      onClick={() => {
                        handleGiveVitamin();
                        triggerHaptic('heavy');
                      }}
                      className="p-3 bg-slate-800 hover:bg-purple-950/60 border border-purple-500/40 rounded-2xl flex flex-col items-center gap-1 text-purple-300 active:scale-95 transition-all cursor-pointer"
                    >
                      <PixelVitaminIcon className="w-7 h-7" />
                      <span>GIVE VITAMIN</span>
                      <span className="text-[9px] text-slate-400">Stock: {pet.vitaminStock}</span>
                    </button>

                    <button
                      onClick={() => {
                        handleCleanPoop();
                        triggerHaptic('medium');
                        setIsCareSheetOpen(false);
                      }}
                      className="p-3 bg-slate-800 hover:bg-slate-700 border border-amber-500/40 rounded-2xl flex flex-col items-center gap-1 text-amber-300 active:scale-95 transition-all cursor-pointer"
                    >
                      <PixelPoopIcon className="w-7 h-7" />
                      <span>FLUSH POOP</span>
                      <span className="text-[9px] text-slate-400">{pet.poopCount > 0 ? `${pet.poopCount} on screen` : 'Clean!'}</span>
                    </button>

                    <button
                      onClick={() => {
                        handleCureSick();
                        triggerHaptic('heavy');
                      }}
                      className="p-3 bg-slate-800 hover:bg-teal-950/60 border border-teal-500/40 rounded-2xl flex flex-col items-center gap-1 text-teal-300 active:scale-95 transition-all cursor-pointer"
                    >
                      <Syringe className="w-6 h-6 text-teal-300" />
                      <span>MEDICINE</span>
                      <span className="text-[9px] text-slate-400">{pet.isSick ? 'Sick' : 'Healthy'}</span>
                    </button>

                    <button
                      onClick={() => {
                        handlePetDigimon();
                        triggerHaptic('medium');
                      }}
                      className="p-3 bg-slate-800 hover:bg-rose-950/60 border border-rose-500/40 rounded-2xl flex flex-col items-center gap-1 text-rose-300 active:scale-95 transition-all cursor-pointer"
                    >
                      <Heart className="w-6 h-6 text-rose-300" />
                      <span>PRAISE</span>
                      <span className="text-[9px] text-slate-400">Happy: {pet.happiness}%</span>
                    </button>

                    <button
                      data-urgent={refusedFood ? 'true' : undefined}
                      onClick={() => {
                        handleScoldDigimon();
                        triggerHaptic('heavy');
                      }}
                      className={`p-3 border rounded-2xl flex flex-col items-center gap-1 active:scale-95 transition-all cursor-pointer ${
                        refusedFood
                          ? 'bg-amber-950/85 hover:bg-amber-900 border-amber-400 text-amber-200 animate-pulse'
                          : 'bg-slate-800 hover:bg-amber-950/60 border-amber-500/40 text-amber-300'
                      }`}
                    >
                      {polishPrefs.crispIcons ? (
                        <Flame className="w-6 h-6 text-amber-300" />
                      ) : (
                        <span className="text-2xl">💢</span>
                      )}
                      <span>{refusedFood ? 'SCOLD (EAT!)' : 'SCOLD'}</span>
                      <span className="text-[9px] text-slate-400">
                        {refusedFood
                          ? `Force ${FOOD_LABELS[refusedFood.food]}`
                          : `Discipline: ${pet.discipline}%`}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        handleToggleLights();
                        triggerHaptic('light');
                      }}
                      className="col-span-2 p-2.5 bg-slate-800 hover:bg-indigo-950/60 border border-indigo-500/40 rounded-2xl flex items-center justify-between gap-2 text-indigo-300 active:scale-95 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        {polishPrefs.crispIcons ? (
                          pet.lightsOff ? (
                            <Sun className="w-5 h-5 text-amber-300 shrink-0" />
                          ) : (
                            <Moon className="w-5 h-5 text-indigo-300 shrink-0" />
                          )
                        ) : (
                          <span className="text-xl">{pet.lightsOff ? '☀️' : pet.energy < 40 ? '😴' : '🌙'}</span>
                        )}
                        <span>
                          {pet.lightsOff
                            ? 'LIGHTS ON'
                            : pet.energy < 40
                            ? 'NAP / LIGHTS OFF'
                            : 'SLEEP / LIGHTS OFF'}
                        </span>
                      </div>
                      <span className="text-[9px] text-slate-400">
                        {pet.isSleeping
                          ? pet.companionSystems?.napTargetEnergy
                            ? `Napping to ${pet.companionSystems.napTargetEnergy}%`
                            : 'Sleeping zzz'
                          : pet.energy < 40
                          ? 'Tired (<40%)'
                          : 'Awake'}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        handleToggleFridge();
                        triggerHaptic('light');
                      }}
                      className={`col-span-2 p-3 border rounded-2xl flex items-center justify-between gap-2 active:scale-95 transition-all cursor-pointer ${
                        pet.isFrozen
                          ? 'bg-sky-950/75 hover:bg-sky-900/80 border-cyan-400 text-cyan-200'
                          : 'bg-slate-800 hover:bg-sky-950/50 border-cyan-500/40 text-cyan-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-left">
                        {polishPrefs.crispIcons ? (
                          <Snowflake className="w-6 h-6 text-cyan-300 shrink-0" />
                        ) : (
                          <span className="text-2xl">❄️</span>
                        )}
                        <div>
                          <div>{pet.isFrozen ? 'TAKE OUT OF FRIDGE' : 'FRIDGE (COLD MODE)'}</div>
                          <div className="text-[9px] text-slate-400 font-chakra">
                            {pet.isFrozen
                              ? 'Game state is currently paused'
                              : 'Pauses hunger, poop & evolution while away'}
                          </div>
                        </div>
                      </div>
                      <span className="text-[9px] px-2 py-1 rounded-lg bg-slate-950/80 border border-cyan-500/40">
                        {pet.isFrozen ? 'RESUME' : 'PAUSE'}
                      </span>
                    </button>
                  </div>
                );
              })()}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* SLIDE-UP MORE MENU SHEET */}
      <AnimatePresence>
        {isMoreSheetOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMoreSheetOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 250 }}
              data-dv-accent="cyan"
              className="dv-sheet fixed android-above-bottom-bar left-0 right-0 z-50 max-w-lg mx-auto bg-slate-900 border-t-2 border-cyan-500 rounded-t-3xl px-4 pt-3 pb-4 shadow-2xl max-h-[82vh] flex flex-col"
            >
              <div className="w-12 h-1 bg-slate-700 rounded-full mx-auto mb-3 shrink-0" />
              <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleModalBack(() => setIsMoreSheetOpen(false))}
                    aria-label="Back"
                    className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <h3 className="font-pixel text-xs text-cyan-300 flex items-center gap-1.5 truncate">
                    {polishPrefs.crispIcons ? (
                      <Smartphone className="w-4 h-4 text-cyan-400 shrink-0" />
                    ) : (
                      <span>📱</span>
                    )}
                    <span>FEATURES &amp; TOOLS</span>
                  </h3>
                </div>
                <button
                  onClick={() => setIsMoreSheetOpen(false)}
                  aria-label="Close features menu"
                  className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Category Filter Bar */}
              <div
                role="tablist"
                aria-label="Feature categories"
                className="flex items-center gap-1.5 overflow-x-auto pb-2.5 mb-2 border-b border-slate-800 shrink-0"
              >
                {(
                  [
                    { id: 'all', label: 'All', count: 0 },
                    { id: 'battle', label: 'Training & Farm', count: readyFarmCount },
                    { id: 'partner', label: 'Partner & Gear', count: readyMasteryCount },
                    {
                      id: 'social',
                      label: 'Social & Log',
                      count: readyBountyCount + (unreadDigestToday ? 1 : 0),
                    },
                    {
                      id: 'system',
                      label: 'System',
                      count: Capacitor.isNativePlatform() && hasUpdateAvailable ? 1 : 0,
                    },
                  ] as const
                ).map((cat) => {
                  const active = moreSheetCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        sound.playButton();
                        setMoreSheetCategory(cat.id);
                      }}
                      className={`px-3 py-1.5 min-h-[34px] rounded-xl font-chakra text-[11px] font-bold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer border ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-800/80 border-slate-700/70 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span>{cat.label}</span>
                      {cat.count > 0 && (
                        <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 font-pixel text-[8px] leading-none">
                          {cat.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Categorized Scrollable Feature List */}
              <div className="overflow-y-auto space-y-4 pr-0.5 pb-1">
                {(moreSheetCategory === 'all' || moreSheetCategory === 'battle') && (
                  <section className="space-y-2">
                    <h4 className="px-1 font-pixel text-[9px] tracking-wider text-emerald-300/90 uppercase flex items-center justify-between">
                      <span>Arcade &amp; Farm</span>
                      <span className="text-[10px] font-chakra font-normal text-slate-500 normal-case">
                        7 Mini-Games · Expeditions
                      </span>
                    </h4>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 text-[11px] font-chakra font-bold">
                      {(
                        [
                          {
                            id: 'food' as DailyMiniGameId,
                            label: 'Meat Catch',
                            reward: '+Hunger',
                            borderCls: 'border-amber-500/40 hover:bg-amber-950/60 text-amber-300',
                            icon: <PixelMeatIcon className="w-5 h-5 shrink-0" />,
                            onClick: handleOpenFoodGame,
                          },
                          {
                            id: 'sparring' as DailyMiniGameId,
                            label: 'Sparring',
                            reward: '+OFF',
                            borderCls: 'border-cyan-500/40 hover:bg-cyan-950/60 text-cyan-300',
                            icon: <Dumbbell className="w-4.5 h-4.5 text-cyan-400 shrink-0" />,
                            onClick: handleOpenSparringGame,
                          },
                          {
                            id: 'dataDash' as DailyMiniGameId,
                            label: 'Data Dash',
                            reward: '+SPD',
                            borderCls: 'border-sky-500/40 hover:bg-sky-950/60 text-sky-300',
                            icon: <Sparkles className="w-4.5 h-4.5 text-sky-400 shrink-0" />,
                            onClick: handleOpenDataDash,
                          },
                          {
                            id: 'rhythm' as DailyMiniGameId,
                            label: 'Rhythm',
                            reward: '+BRN',
                            borderCls: 'border-fuchsia-500/40 hover:bg-fuchsia-950/60 text-fuchsia-300',
                            icon: <Radio className="w-4.5 h-4.5 text-fuchsia-400 shrink-0" />,
                            onClick: handleOpenRhythmBlitz,
                          },
                          {
                            id: 'firewall' as DailyMiniGameId,
                            label: 'Firewall',
                            reward: '+DEF',
                            borderCls: 'border-rose-500/40 hover:bg-rose-950/60 text-rose-300',
                            icon: <ShieldAlert className="w-4.5 h-4.5 text-rose-400 shrink-0" />,
                            onClick: handleOpenFirewallBreaker,
                          },
                          {
                            id: 'fishing' as DailyMiniGameId,
                            label: 'Fishing',
                            reward: '+Fish',
                            borderCls: 'border-cyan-500/40 hover:bg-cyan-950/60 text-cyan-300',
                            icon: <Anchor className="w-4.5 h-4.5 text-cyan-400 shrink-0" />,
                            onClick: handleOpenFishingGame,
                          },
                          {
                            id: 'excavation' as DailyMiniGameId,
                            label: 'Ruins Dig',
                            reward: '+Shards',
                            borderCls: 'border-amber-500/40 hover:bg-amber-950/60 text-amber-300',
                            icon: <Radar className="w-4.5 h-4.5 text-amber-400 shrink-0" />,
                            onClick: handleOpenExcavation,
                          },
                        ] as const
                      ).map((game) => {
                        const claimed = getClaimedMiniGamesToday()[game.id];
                        return (
                          <button
                            key={game.label}
                            type="button"
                            onClick={() => {
                              setIsMoreSheetOpen(false);
                              game.onClick();
                            }}
                            className={`relative p-2 min-h-[60px] bg-slate-800/90 border rounded-xl flex flex-col items-center justify-center gap-0.5 text-center transition-colors active:scale-95 cursor-pointer ${
                              claimed ? 'opacity-70 border-slate-700 text-slate-300' : game.borderCls
                            }`}
                          >
                            {game.icon}
                            <span className="leading-tight truncate w-full">{game.label}</span>
                            <span
                              className={`text-[9px] font-normal leading-none ${
                                claimed ? 'text-emerald-400/90 font-semibold' : 'text-slate-400'
                              }`}
                            >
                              {claimed ? 'Claimed' : game.reward}
                            </span>
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setIsDigiFarmOpen(true);
                        }}
                        className="relative col-span-2 sm:col-span-1 p-2 min-h-[60px] bg-emerald-950/55 hover:bg-emerald-900/65 border border-emerald-500/50 rounded-xl flex flex-col items-center justify-center gap-0.5 text-emerald-200 transition-colors active:scale-95 cursor-pointer"
                      >
                        <Sprout className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
                        <span className="leading-tight">Digi-Farm</span>
                        <span className="text-[9px] font-normal text-emerald-300/80 leading-none">
                          {readyFarmCount > 0 ? `${readyFarmCount} ready` : 'Expeditions'}
                        </span>
                        {readyFarmCount > 0 && (
                          <span className="absolute top-1 right-1 px-1 py-0.5 rounded bg-emerald-400 text-slate-950 font-pixel text-[7px] leading-none font-bold">
                            {readyFarmCount}
                          </span>
                        )}
                      </button>
                    </div>
                  </section>
                )}

                {(moreSheetCategory === 'all' || moreSheetCategory === 'partner') && (
                  <section className="space-y-2">
                    <h4 className="px-1 font-pixel text-[9px] tracking-wider text-cyan-300/90 uppercase flex items-center justify-between">
                      <span>Partner &amp; Progression</span>
                      <span className="text-[10px] font-chakra font-normal text-slate-500 normal-case">
                        Gear · Journal · Guide
                      </span>
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-xs font-chakra font-bold">
                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setInventoryInitialTab('items');
                          setIsInventoryOpen(true);
                        }}
                        className="p-3 min-h-[48px] bg-slate-800 hover:bg-cyan-950/60 border border-cyan-500/40 rounded-2xl flex items-center gap-2.5 text-cyan-300 cursor-pointer"
                      >
                        <Backpack className="w-5 h-5 text-cyan-400 shrink-0" />
                        <span className="truncate">INVENTORY &amp; RELICS</span>
                      </button>

                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setInventoryInitialTab('kitchen');
                          setIsInventoryOpen(true);
                        }}
                        className="p-3 min-h-[48px] bg-slate-800 hover:bg-amber-950/60 border border-amber-500/45 rounded-2xl flex items-center gap-2.5 text-amber-200 cursor-pointer"
                      >
                        <ChefHat className="w-5 h-5 text-amber-400 shrink-0" />
                        <span className="truncate">DIGI-KITCHEN</span>
                      </button>

                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setMasteryInitialTab('chips');
                          setIsMasteryModalOpen(true);
                        }}
                        className="relative p-3 min-h-[48px] bg-slate-800 hover:bg-violet-950/60 border border-violet-500/40 rounded-2xl flex items-center gap-2.5 text-violet-300 cursor-pointer"
                      >
                        <Layers className="w-5 h-5 text-violet-400 shrink-0" />
                        <span className="truncate">CHIP LAB &amp; MODS</span>
                      </button>

                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setIsStatsOpen(true);
                        }}
                        className="p-3 min-h-[48px] bg-slate-800 hover:bg-amber-950/60 border border-amber-500/40 rounded-2xl flex items-center gap-2.5 text-amber-300 cursor-pointer"
                      >
                        <Activity className="w-5 h-5 text-amber-400 shrink-0" />
                        <span className="truncate">RADAR STATS</span>
                      </button>

                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setIsDigidexOpen(true);
                        }}
                        className="p-3 min-h-[48px] bg-slate-800 hover:bg-sky-950/60 border border-sky-500/40 rounded-2xl flex items-center gap-2.5 text-sky-300 cursor-pointer"
                      >
                        <BookOpen className="w-5 h-5 text-sky-400 shrink-0" />
                        <span className="truncate">DIGIDEX GUIDE</span>
                      </button>

                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          handleOpenDigest();
                        }}
                        className="relative p-3 min-h-[48px] bg-slate-800 hover:bg-amber-950/60 border border-amber-500/40 rounded-2xl flex items-center gap-2.5 text-amber-300 cursor-pointer"
                      >
                        <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
                        <span className="truncate">PARTNER JOURNAL</span>
                        {unreadDigestToday && (
                          <span className="ml-auto px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 font-pixel text-[8px] font-bold">
                            NEW
                          </span>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setIsExtrasOpen(true);
                        }}
                        className="p-3 min-h-[48px] bg-slate-800 hover:bg-indigo-950/60 border border-indigo-500/40 rounded-2xl flex items-center gap-2.5 text-indigo-300 cursor-pointer"
                      >
                        <Sparkles className="w-5 h-5 text-indigo-400 shrink-0" />
                        <span className="truncate">FIELD KIT</span>
                      </button>

                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setIsTamerRankOpen(true);
                        }}
                        className="p-3 min-h-[48px] bg-slate-800 hover:bg-yellow-950/60 border border-yellow-500/40 rounded-2xl flex items-center justify-between gap-2 text-yellow-300 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Award className="w-5 h-5 text-yellow-400 shrink-0" />
                          <span className="truncate">RANK &amp; TROPHIES</span>
                        </div>
                        {readyMasteryCount > 0 ? (
                          <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 font-pixel text-[8px] font-bold shrink-0">
                            {readyMasteryCount}
                          </span>
                        ) : (
                          <span className="font-pixel text-[8px] text-yellow-200/80 shrink-0">
                            R{tamerRank.rank}
                          </span>
                        )}
                      </button>
                    </div>
                  </section>
                )}

                {(moreSheetCategory === 'all' || moreSheetCategory === 'social') && (
                  <section className="space-y-2">
                    <h4 className="px-1 font-pixel text-[9px] tracking-wider text-amber-300/90 uppercase flex items-center justify-between">
                      <span>Bounties &amp; Community</span>
                      <span className="text-[10px] font-chakra font-normal text-slate-500 normal-case">
                        Bounties · Memories · Online
                      </span>
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-xs font-chakra font-bold">
                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setIsBountiesOpen(true);
                        }}
                        className="relative p-3 min-h-[48px] bg-slate-800 hover:bg-cyan-950/60 border border-cyan-500/40 rounded-2xl flex items-center gap-2.5 text-cyan-300 cursor-pointer"
                      >
                        <ScrollText className="w-5 h-5 text-cyan-400 shrink-0" />
                        <span className="truncate">DAILY BOUNTIES</span>
                        {readyBountyCount > 0 && (
                          <span className="ml-auto px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 font-pixel text-[8px] font-bold">
                            {readyBountyCount}
                          </span>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setActiveMemoryPreview(null);
                          setIsMemoriesOpen(true);
                        }}
                        className="relative p-3 min-h-[48px] bg-slate-800 hover:bg-cyan-950/60 border border-cyan-500/40 rounded-2xl flex items-center gap-2.5 text-cyan-200 cursor-pointer"
                      >
                        <Camera className="w-5 h-5 text-cyan-400 shrink-0" />
                        <span className="truncate">DIGI-MEMORIES</span>
                        {savedMemories.length > 0 && (
                          <span className="ml-auto text-[10px] font-pixel text-cyan-300">
                            {savedMemories.length}
                          </span>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setIsPlazaOpen(true);
                        }}
                        className="p-3 min-h-[48px] bg-slate-800 hover:bg-teal-950/60 border border-teal-500/40 rounded-2xl flex items-center gap-2.5 text-teal-300 cursor-pointer"
                      >
                        <Globe className="w-5 h-5 text-teal-400 shrink-0" />
                        <span className="truncate">TAMER PLAZA</span>
                      </button>

                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setIsChatOpen(true);
                        }}
                        className="p-3 min-h-[48px] bg-slate-800 hover:bg-pink-950/60 border border-pink-500/40 rounded-2xl flex items-center gap-2.5 text-pink-300 cursor-pointer"
                      >
                        <MessageSquare className="w-5 h-5 text-pink-400 shrink-0" />
                        <span className="truncate">TAMER LOUNGE</span>
                      </button>
                    </div>
                  </section>
                )}

                {(moreSheetCategory === 'all' || moreSheetCategory === 'system') && (
                  <section className="space-y-2">
                    <h4 className="px-1 font-pixel text-[9px] tracking-wider text-slate-400 uppercase flex items-center justify-between">
                      <span>System &amp; Account</span>
                      <span className="text-[10px] font-chakra font-normal text-slate-500 normal-case">
                        Sync · Display · Hatch
                      </span>
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-xs font-chakra font-bold">
                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setIsCloudModalOpen(true);
                        }}
                        className={`col-span-2 p-3 min-h-[52px] border rounded-2xl flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                          authUser
                            ? cloudHasConflict
                              ? 'bg-amber-950/70 hover:bg-amber-900/75 border-amber-400/70 text-amber-200'
                              : 'bg-slate-800 hover:bg-cyan-950/60 border-cyan-500/45 text-cyan-200'
                            : 'bg-slate-800 hover:bg-slate-700 border-slate-600/80 text-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {authUser ? (
                            authUser.photoURL ? (
                              <img
                                src={authUser.photoURL}
                                alt={authUser.displayName || 'Google'}
                                referrerPolicy="no-referrer"
                                className="w-6 h-6 rounded-full border border-cyan-400/60 object-cover shrink-0"
                              />
                            ) : (
                              <Cloud className="w-5 h-5 text-cyan-400 shrink-0" />
                            )
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                              <GoogleGLogo className="w-4 h-4" />
                            </div>
                          )}
                          <div className="min-w-0 text-left">
                            <div className="truncate">
                              {authUser ? 'GOOGLE CLOUD SAVE' : 'SIGN IN WITH GOOGLE'}
                            </div>
                            <div className="text-[10px] font-normal text-slate-400 truncate">
                              {authUser
                                ? authUser.email || authUser.displayName || 'Cloud backup active'
                                : 'Back up Digimon, DigiDex & Bits to the cloud'}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`font-pixel text-[8px] px-2 py-1 rounded-lg border shrink-0 ${
                            authUser
                              ? cloudHasConflict
                                ? 'bg-amber-950 border-amber-400/60 text-amber-300'
                                : cloudSyncStatus === 'syncing'
                                ? 'bg-amber-950/80 border-amber-500/50 text-amber-300'
                                : cloudSyncStatus === 'error'
                                ? 'bg-rose-950/80 border-rose-500/50 text-rose-300'
                                : 'bg-emerald-950/80 border-emerald-500/45 text-emerald-300'
                              : 'bg-cyan-950/80 border-cyan-500/45 text-cyan-300'
                          }`}
                        >
                          {authUser
                            ? cloudHasConflict
                              ? 'RESOLVE'
                              : cloudSyncStatus === 'syncing'
                              ? 'SYNCING'
                              : cloudSyncStatus === 'error'
                              ? 'ISSUE'
                              : 'SYNCED'
                            : 'LOGIN'}
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setIsSettingsOpen(true);
                        }}
                        className="p-3 min-h-[48px] bg-slate-800 hover:bg-cyan-950/60 border border-cyan-500/40 rounded-2xl flex items-center gap-2.5 text-cyan-200 cursor-pointer"
                      >
                        <Settings className="w-5 h-5 text-cyan-400 shrink-0" />
                        <span className="truncate">SETTINGS &amp; STYLE</span>
                      </button>

                      <button
                        onClick={() => {
                          sound.playButton();
                          setIsMoreSheetOpen(false);
                          setIsEggModalOpen(true);
                        }}
                        className="p-3 min-h-[48px] bg-slate-800 hover:bg-red-950/60 border border-red-500/40 rounded-2xl flex items-center gap-2.5 text-rose-300 cursor-pointer"
                      >
                        <RotateCcw className="w-5 h-5 text-rose-400 shrink-0" />
                        <span className="truncate">RESET / HATCH</span>
                      </button>

                      {Capacitor.isNativePlatform() && (
                        <button
                          onClick={() => {
                            sound.playButton();
                            setIsMoreSheetOpen(false);
                            setIsUpdateModalOpen(true);
                          }}
                          className="col-span-2 p-3 min-h-[48px] bg-slate-800 hover:bg-amber-950/60 border border-amber-500/40 rounded-2xl flex items-center gap-2.5 text-amber-300 cursor-pointer"
                        >
                          <Download className="w-5 h-5 text-amber-400 shrink-0" />
                          <span className="truncate">APP UPDATES</span>
                          {hasUpdateAvailable && (
                            <span className="ml-auto px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 font-pixel text-[8px] font-bold">
                              UPDATE
                            </span>
                          )}
                        </button>
                      )}
                    </div>
                  </section>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* NATIVE MOBILE FIXED BOTTOM DOCK */}
      <nav
        className={`dv-bottom-dock fixed bottom-0 left-0 right-0 z-40 ${
          isColosseumOpen || isAdventureOpen ? '' : 'backdrop-blur-md'
        } border-t android-safe-bottom-bar pt-1 px-2 transition-colors duration-500 ${
          isNightMode
            ? 'bg-slate-950/95 border-cyan-950/70'
            : 'bg-slate-950/92 border-cyan-900/55'
        }`}
      >
        <div className="max-w-md mx-auto grid grid-cols-6 gap-1 items-center text-center font-chakra">
          {/* 1. CARE SHEET */}
          <button
            onClick={() => {
              sound.playButton();
              triggerHaptic('medium');
              setIsCareSheetOpen((prev) => !prev);
              setIsMoreSheetOpen(false);
            }}
            className={`min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl active:scale-95 transition-colors cursor-pointer relative ${
              isCareSheetOpen ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40' : 'text-amber-300 hover:bg-amber-500/10'
            }`}
          >
            <PixelMeatIcon className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">Care</span>
            {(pet.poopCount > 0 || pet.isSick || pet.hunger <= 25) && (
              <span data-urgent="true" className="absolute top-1 right-2.5 w-1.5 h-1.5 rounded-full bg-rose-500" />
            )}
          </button>

          {/* 2. BATTLE */}
          <button
            onClick={() => handleOpenBattleMenu('colosseum')}
            className="min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl text-blue-400 hover:bg-blue-500/10 hover:text-blue-300 active:scale-95 transition-colors cursor-pointer"
          >
            <Swords className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">Battle</span>
          </button>

          {/* 3. DOJO */}
          <button
            onClick={handleOpenTraining}
            className="min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl text-teal-400 hover:bg-teal-500/10 hover:text-teal-300 active:scale-95 transition-colors cursor-pointer"
          >
            <Dumbbell className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">Dojo</span>
          </button>

          {/* 4. ROOM */}
          <button
            onClick={handleOpenRoom}
            className="min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl text-cyan-400 hover:bg-cyan-500/10 hover:text-cyan-300 active:scale-95 transition-colors cursor-pointer"
          >
            <Home className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">Room</span>
          </button>

          {/* 5. SHOP */}
          <button
            onClick={() => {
              sound.playButton();
              triggerHaptic('light');
              setIsShopOpen(true);
            }}
            className="min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl text-yellow-400 hover:bg-yellow-500/10 hover:text-yellow-300 active:scale-95 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">Shop</span>
          </button>

          {/* 6. MORE */}
          <button
            onClick={() => {
              sound.playButton();
              triggerHaptic('light');
              setIsMoreSheetOpen((prev) => !prev);
              setIsCareSheetOpen(false);
            }}
            className={`min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl active:scale-95 transition-colors cursor-pointer ${
              isMoreSheetOpen ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40' : 'text-slate-200 hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            <Menu className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">More</span>
          </button>

        </div>
      </nav>

      {/* MODALS */}
      <EggSelectionModal
        isOpen={isEggModalOpen}
        pet={pet}
        currentPlayerName={pet.playerName}
        onClose={() => setIsEggModalOpen(false)}
        onSelectEgg={handleSelectNewEgg}
      />

      <TrainingArena
        pet={pet}
        species={currentSpecies}
        isOpen={isTrainingOpen}
        onClose={() => setIsTrainingOpen(false)}
        onTrainingComplete={handleTrainingComplete}
        onPendulumTrainingComplete={handlePendulumTrainingComplete}
        onToggleEquipAttack={handleToggleEquipAttack}
        onUseSkillScroll={handleUseSkillScroll}
      />

      <ReflexSparringGame
        species={currentSpecies}
        isOpen={isSparringOpen}
        onClose={() => setIsSparringOpen(false)}
        onGameComplete={handleSparringComplete}
      />

      <DataDashGame
        species={currentSpecies}
        isOpen={isDataDashOpen}
        onClose={() => setIsDataDashOpen(false)}
        bestScore={masteryState.dataDashBestScore}
        onGameComplete={handleDataDashComplete}
      />

      <RhythmBlitzGame
        species={currentSpecies}
        auraId={getActivePartnerAura(pet)}
        isOpen={isRhythmBlitzOpen}
        onClose={() => setIsRhythmBlitzOpen(false)}
        bestScore={masteryState.rhythmBlitzBestScore ?? 0}
        onGameComplete={handleRhythmBlitzComplete}
      />

      <FirewallBreakerGame
        species={currentSpecies}
        auraId={getActivePartnerAura(pet)}
        isOpen={isFirewallBreakerOpen}
        onClose={() => setIsFirewallBreakerOpen(false)}
        bestScore={masteryState.firewallBestScore ?? 0}
        onGameComplete={handleFirewallBreakerComplete}
      />

      <DigitalLakeFishingGame
        isOpen={isFishingOpen}
        onClose={() => setIsFishingOpen(false)}
        pet={pet}
        species={currentSpecies}
        onComplete={handleFishingComplete}
      />

      <AncientRuinsExcavationGame
        isOpen={isExcavationOpen}
        onClose={() => setIsExcavationOpen(false)}
        pet={pet}
        species={currentSpecies}
        onComplete={handleExcavationComplete}
      />

      <FoodCatchGame
        species={currentSpecies}
        isOpen={isFoodGameOpen}
        onClose={() => setIsFoodGameOpen(false)}
        onGameComplete={handleFoodGameComplete}
      />

      <ColosseumBattle
        pet={pet}
        species={currentSpecies}
        isOpen={isColosseumOpen}
        onClose={() => setIsColosseumOpen(false)}
        onBattleEnd={handleBattleEnd}
        onSyncHp={handleSyncBattleHp}
        onUseRecoveryItem={handleUseRecoveryItem}
        onOpenAdventure={() => handleOpenBattleMenu('adventure')}
        authUser={authUser}
        onSignInGoogle={handleSignInGoogle}
        unlockedSpeciesIds={pet.unlockedSpeciesIds || []}
        onSelectAssistPartner={handleSelectAssistPartner}
        onRaidComplete={handleRaidComplete}
        onOpenMemoryCard={handleOpenMemoryCard}
        onOpenSpire={() => openColosseumSubMode('spire')}
        onOpenGrandPrix={() => openColosseumSubMode('grandPrix')}
        onOpenTrials={() => openColosseumSubMode('trials')}
        initialSparLegendId={pendingSparLegendId}
        onConsumeInitialSparLegend={() => setPendingSparLegendId(null)}
        initialOutbreakMode={pendingOutbreakBattle}
        onConsumeInitialOutbreak={() => setPendingOutbreakBattle(false)}
        onVirusOutbreakVictory={handleVirusOutbreakVictory}
        onToggleBattleDirective={handleToggleBattleDirective}
        onRecordCombatStats={handleRecordCombatStats}
        initialRivalSpeciesId={pendingRivalSpeciesId}
        onConsumeInitialRivalSpecies={() => setPendingRivalSpeciesId(null)}
        onWarpMilestone={handleWarpMilestone}
        onPendulumConsumed={(_hits, _bonusPct) => setPendulumState(loadPendulumCharge())}
        onBattleStreakUpdated={setBattleStreak}
      />

      <AdventureModal
        pet={pet}
        species={currentSpecies}
        isOpen={isAdventureOpen}
        onClose={() => setIsAdventureOpen(false)}
        onAdventureComplete={handleAdventureComplete}
        onSyncHp={handleSyncBattleHp}
        onUseRecoveryItem={handleUseRecoveryItem}
        unlockedSpeciesIds={pet.unlockedSpeciesIds || []}
        onSelectAssistPartner={handleSelectAssistPartner}
        onOpenMemoryCard={handleOpenMemoryCard}
      />

      <DigiRoom
        pet={pet}
        species={currentSpecies}
        isOpen={isRoomOpen}
        onClose={() => setIsRoomOpen(false)}
        onBuyFurniture={handleBuyFurniture}
        onPlaceFurniture={handlePlaceFurniture}
        onRemoveFurniture={handleRemoveFurniture}
        onUpdateFurniturePosition={handleUpdateFurniturePosition}
        onChangeTheme={handleChangeTheme}
        weather={normalizeRoomWeather(pet.roomWeather)}
        isNightTime={isNightMode}
        dayNightPref={dayNightPref}
        onCycleDayNight={handleCycleDayNight}
        onOpenTamerRank={() => setIsTamerRankOpen(true)}
        onTouchBond={handleTouchBond}
        onVisitorGift={handleVisitorGift}
        onFurnitureAction={handleFurnitureAction}
        onClaimWeatherCrystal={handleClaimWeatherCrystal}
        onSaveScrapbookCard={handleSaveScrapbookCard}
        onSelectJukeboxTrack={handleSelectJukeboxTrack}
      />

      <DigidexModal
        currentCrest={currentEgg.crest}
        currentEggId={pet.eggId}
        currentSpeciesId={pet.currentSpeciesId}
        pet={pet}
        isOpen={isDigidexOpen}
        onClose={() => setIsDigidexOpen(false)}
      />

      <StatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        pet={pet}
        species={currentSpecies}
        egg={pet.stage === 'egg' ? currentEgg : undefined}
        onOpenTraining={handleOpenTraining}
        onOpenColosseum={() => handleOpenBattleMenu('colosseum')}
        onOpenDigidex={() => setIsDigidexOpen(true)}
        onOpenTamerRank={() => setIsTamerRankOpen(true)}
        onOpenMasteryChips={(tab = 'chips') => {
          setMasteryInitialTab(tab);
          setIsMasteryModalOpen(true);
        }}
        onEquipSpecialItem={handleEquipSpecialItem}
        onTemperSpecialItem={handleTemperSpecialItem}
        onToggleEquipAttack={handleToggleEquipAttack}
        onUpdatePlayerName={handleUpdatePlayerName}
        onUpdateNickname={handleUpdateNickname}
      />

      <ShopModal
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        pet={pet}
        onBuyItem={handleBuyShopItem}
        onOpenTamerRank={() => setIsTamerRankOpen(true)}
        onOpenMysteryCapsule={handleOpenMysteryCapsule}
        onBuyChip={handleBuyChip}
        onBuyBlackMarket={handleBuyBlackMarket}
        onOpenMasteryChips={() => {
          setMasteryInitialTab('chips');
          setIsMasteryModalOpen(true);
        }}
      />

      <MasteryAndChipsModal
        isOpen={isMasteryModalOpen}
        onClose={() => setIsMasteryModalOpen(false)}
        pet={pet}
        species={currentSpecies}
        initialTab={masteryInitialTab}
        onBuyChip={handleBuyChip}
        onToggleEquipChip={handleToggleEquipChip}
        onCraftChip={handleCraftChip}
        onCraftSkillScroll={handleCraftSkillScroll}
        onDismantleForShards={handleDismantleForShards}
        onUpgradeMod={handleUpgradeHardwareMod}
        onTriggerOverclock={handleTriggerOverclock}
        onUnlockCrestNode={handleUnlockCrestNode}
      />

      <PartnerDigestModal
        isOpen={isDigestOpen}
        onClose={() => setIsDigestOpen(false)}
        pet={pet}
        species={currentSpecies}
        onOpenFarm={() => setIsDigiFarmOpen(true)}
        onOpenBounties={() => setIsBountiesOpen(true)}
        onOpenDataDash={handleOpenDataDash}
        onOpenColosseum={() => handleOpenBattleMenu('colosseum')}
        onClaimWish={handleClaimPartnerWish}
        onRerollWish={handleRerollPartnerWish}
        onReplyPostcard={handleReplyPostcard}
      />

      <InfinitySpireModal
        isOpen={isSpireOpen}
        onClose={() => setIsSpireOpen(false)}
        pet={pet}
        species={currentSpecies}
        authUser={authUser}
        onCompleteRun={handleSpireComplete}
        onUseRecoveryItem={handleUseRecoveryItem}
        onToggleBattleDirective={handleToggleBattleDirective}
      />

      <GrandPrixModal
        isOpen={isGrandPrixOpen}
        onClose={() => setIsGrandPrixOpen(false)}
        pet={pet}
        species={currentSpecies}
        onCompleteGrandPrix={handleGrandPrixComplete}
        onUseRecoveryItem={handleUseRecoveryItem}
      />

      <ColosseumTrialsModal
        isOpen={isTrialsOpen}
        onClose={() => setIsTrialsOpen(false)}
        pet={pet}
        species={currentSpecies}
        onCompleteTrial={handleTrialComplete}
        onUseRecoveryItem={handleUseRecoveryItem}
      />

      <TamerPlazaModal
        isOpen={isPlazaOpen}
        onClose={() => setIsPlazaOpen(false)}
        pet={pet}
        species={currentSpecies}
        authUser={authUser}
        onPraiseSent={handlePlazaPraiseSent}
        onClaimIncomingGift={handleClaimIncomingGift}
        onGhostWin={handleGhostSparWin}
      />

      <DailyBountiesModal
        isOpen={isBountiesOpen}
        onClose={() => setIsBountiesOpen(false)}
        pet={pet}
        onClaimBounty={handleClaimDailyBounty}
        onClaimContract={handleClaimWantedContract}
      />

      <DigiFarmModal
        isOpen={isDigiFarmOpen}
        onClose={() => setIsDigiFarmOpen(false)}
        pet={pet}
        unlockedSpeciesIds={pet.unlockedSpeciesIds || []}
        onDispatchExpedition={handleDispatchFarm}
        onClaimExpedition={handleClaimFarm}
        onClaimAllExpeditions={handleClaimAllFarm}
        onRecallExpedition={handleRecallFarm}
      />

      <DigiMemoryModal
        isOpen={isMemoriesOpen}
        onClose={() => {
          setIsMemoriesOpen(false);
          setActiveMemoryPreview(null);
        }}
        pet={pet}
        species={currentSpecies}
        memories={savedMemories}
        initialPreview={activeMemoryPreview}
        onSparLegend={handleSparHallOfFameLegend}
        onSetAssistSpecies={handleSelectAssistPartner}
        onDeleteScrapbookCard={handleDeleteScrapbookCard}
      />

      <TamerRankModal
        isOpen={isTamerRankOpen}
        onClose={() => setIsTamerRankOpen(false)}
        pet={pet}
        onOpenShop={() => setIsShopOpen(true)}
        onOpenRoom={handleOpenRoom}
        onOpenAdventure={() => handleOpenBattleMenu('adventure')}
        onEquipTitle={handleEquipTitle}
        onClaimChallenge={handleClaimMasteryChallenge}
        warpMilestones={warpMilestones}
        battleStreak={battleStreak}
        trainingStreakCount={trainingStreak.count}
        stampState={stampState}
        favoritesDiscovery={favoritesDiscovery}
      />

      <InventoryModal
        isOpen={isInventoryOpen}
        onClose={() => setIsInventoryOpen(false)}
        pet={pet}
        onFeedMeat={handleFeedMeat}
        onFeedSirloin={handleFeedSirloin}
        onFeedMushroom={handleFeedMushroom}
        onFeedBerry={handleFeedBerry}
        onFeedCarrot={handleFeedCarrot}
        onFeedBroccoli={handleFeedBroccoli}
        onFeedBanana={handleFeedBanana}
        onFeedMelon={handleFeedMelon}
        onFeedFish={handleFeedFish}
        onGiveVitamin={handleGiveVitamin}
        onUseRecoveryItem={handleUseRecoveryItem}
        onEquipSpecialItem={handleEquipSpecialItem}
        onTemperSpecialItem={handleTemperSpecialItem}
        onCookBento={handleCookBento}
        initialTab={inventoryInitialTab}
      />

      <PwaInstallModal
        isOpen={isPwaModalOpen}
        onClose={() => setIsPwaModalOpen(false)}
        onLaunchPip={() => setIsNativePipOpen(true)}
      />

      <FloatingOverlay
        pet={pet}
        species={currentSpecies}
        egg={pet.stage === 'egg' ? currentEgg : undefined}
        onFeedMeat={handleFeedMeat}
        onFeedFood={handleFeedFood}
        onGiveVitamin={handleGiveVitamin}
        onUseRecoveryItem={handleUseRecoveryItem}
        onCleanPoop={handleCleanPoop}
        onPet={handlePetDigimon}
        onOpenRoom={handleOpenRoom}
        onOpenColosseum={() => {
          setIsWebFloatActive(false);
          handleOpenBattleMenu('colosseum');
        }}
        onOpenDigivice={() => setIsWebFloatActive(false)}
        onOpenTraining={() => {
          setIsWebFloatActive(false);
          handleOpenTraining();
        }}
        onOpenStats={() => {
          setIsWebFloatActive(false);
          setIsStatsOpen(true);
        }}
        onOpenNativePip={() => setIsNativePipOpen(true)}
        onUpdatePlayerName={handleUpdatePlayerName}
        onTouchBond={handleTouchBond}
        onVisitorGift={handleVisitorGift}
        onRoomPlay={() => {
          const now = Date.now();
          setPet((prev) => {
            const played: PetState = {
              ...prev,
              dailyBounties: advanceDailyBountyState(prev.dailyBounties, 'room_play', 1, now),
            };
            return advancePartnerWish(played, 'room_play', undefined, now).nextPet;
          });
        }}
        onFloatInvasionComplete={handleFloatInvasionComplete}
        isOverlayActive={!Capacitor.isNativePlatform() && isWebFloatActive && !isColosseumOpen && !isAdventureOpen && !isTrainingOpen}
        onToggleOverlay={() => setIsWebFloatActive(false)}
        roomExitTrigger={floatRoomExitTrigger}
        onRoomExitComplete={handleFloatRoomExitComplete}
      />

      <NativePipOverlay
        pet={pet}
        species={currentSpecies}
        isOpen={isNativePipOpen}
        onClose={() => setIsNativePipOpen(false)}
        onOpenGridAlignment={() => {
          setIsNativePipOpen(false);
          setIsGridModalOpen(true);
        }}
        onOverlayStatusChange={({ active, permissionGranted }) => {
          setIsFloatOverlayActive(active);
          setOverlayPermGranted(permissionGranted);
        }}
        onLaunchFloatWithTransition={handleLaunchFloatWithTransition}
        isWebFloatActive={isWebFloatActive}
        onToggleWebFloat={() => {
          if (!isWebFloatActive && !requireAliveAndHatched()) return;
          setIsWebFloatActive((prev) => !prev);
        }}
      />

      <GridAlignmentModal
        isOpen={isGridModalOpen}
        onClose={() => setIsGridModalOpen(false)}
        pet={pet}
        species={currentSpecies}
        onNotify={showNotification}
      />

      <DigiChat
        pet={pet}
        playerName={pet.playerName}
        species={currentSpecies}
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        authUser={authUser}
        onSignInGoogle={handleSignInGoogle}
      />

      <DigimonTalkModal
        pet={pet}
        species={currentSpecies}
        egg={pet.stage === 'egg' ? currentEgg : undefined}
        isOpen={isTalkModalOpen}
        onClose={() => setIsTalkModalOpen(false)}
        onUpdatePlayerName={handleUpdatePlayerName}
        onUpdateTamerProfile={handleUpdateTamerProfile}
      />

      <EvolutionModal
        prevSpecies={prevEvoSpecies}
        newSpecies={nextEvoSpecies}
        isOpen={isEvolutionModalOpen}
        onClose={() => setIsEvolutionModalOpen(false)}
      />

      <DigimonGallery
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        currentSpecies={currentSpecies}
      />

      <AppUpdateModal
        isOpen={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
        initialManifest={updateManifest}
        onUpdateDownloaded={() => {
          if (updateManifest?.versionName) {
            markUpdateNotified(updateManifest.versionName);
          }
          setHasUpdateAvailable(false);
        }}
        onCheckComplete={(res: UpdateCheckResult) => {
          setUpdateManifest(res.manifest);
          setHasUpdateAvailable(Boolean(res.updateAvailable && res.manifest && res.shouldShowBanner));
        }}
        onSaveRestored={() => {
          try {
            clearLocalSaveCache(FREEPLAY_ACTIVE_KEY);
            clearLocalSaveCache(FREEPLAY_BACKUP_KEY);
            clearLocalSaveCache(STORAGE_KEY);
            localStorage.removeItem(FREEPLAY_ACTIVE_KEY);
            localStorage.removeItem(FREEPLAY_BACKUP_KEY);
            setIsFreePlayActive(false);
            setFreePlayBackupPet(null);
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
              const parsed = JSON.parse(saved);
              const validSpeciesId = resolveValidSpeciesId(parsed.currentSpeciesId);
              const resolvedSpecies = DIGIMON_DATABASE[validSpeciesId];
              const restoredUnlocked = saveUnlockedSpeciesIds(
                loadUnlockedSpeciesIds([
                  ...(Array.isArray(parsed.unlockedSpeciesIds) ? parsed.unlockedSpeciesIds : []),
                  ...(parsed.stage && parsed.stage !== 'egg' ? [validSpeciesId] : []),
                ])
              );
              setPet({
                playerName: '',
                effort: 0,
                stageBattlesWon: parsed.battlesWon ?? 0,
                stageBattlesTotal: parsed.battlesTotal ?? 0,
                stageTrainingCount: parsed.trainingCount ?? 0,
                equippedSpecialItem: null,
                ownedSpecialItems: [],
                adventureClearedWave: {},
                battleExp: 0,
                evolutionLocked: false,
                isDead: false,
                isFrozen: false,
                frozenAt: undefined,
                neglectTicks: 0,
                sirloinStock: 0,
                mushroomStock: 0,
                berryStock: 0,
                recoverySmallStock: 0,
                recoveryMediumStock: 0,
                recoveryLargeStock: 0,
                recoveryMaxStock: 0,
                ...parsed,
                stage: parsed.stage === 'egg' ? 'egg' : (resolvedSpecies?.stage || parsed.stage),
                currentHp: typeof parsed.currentHp === 'number' ? Math.max(0, Math.round(parsed.currentHp)) : undefined,
                lastHpRegenAt: parsed.lastHpRegenAt || parsed.lastCareCheck || Date.now(),
                currentMp: typeof parsed.currentMp === 'number' ? Math.max(0, Math.round(parsed.currentMp)) : undefined,
                lastMpRegenAt: parsed.lastMpRegenAt || parsed.lastCareCheck || Date.now(),
                lifetimeBattlesWon: Math.max(parsed.lifetimeBattlesWon ?? 0, parsed.battlesWon ?? 0),
                battleHistory: Array.isArray(parsed.battleHistory) ? parsed.battleHistory.slice(0, 10) : [],
                currentWinStreak: typeof parsed.currentWinStreak === 'number' ? Math.max(0, parsed.currentWinStreak) : 0,
                rivalRecords: parsed.rivalRecords || {},
                dailyBounties: ensureTodayDailyBounties(parsed.dailyBounties),
                unlockedCharms:
                  Array.isArray(parsed.unlockedCharms) && parsed.unlockedCharms.length > 0
                    ? parsed.unlockedCharms
                    : parsed.stage && parsed.stage !== 'egg'
                    ? ['crest', 'egg']
                    : ['crest'],
                equippedCharm: parsed.equippedCharm || 'crest',
                capsuleSpins: typeof parsed.capsuleSpins === 'number' ? parsed.capsuleSpins : 0,
                stageEnteredAt: parsed.stageEnteredAt || Date.now(),
                lastHungerDropAt: parsed.lastHungerDropAt || parsed.lastCareCheck || Date.now(),
                lastPoopAt: parsed.lastPoopAt || parsed.lastCareCheck || Date.now(),
                currentSpeciesId: validSpeciesId,
                unlockedSpeciesIds: restoredUnlocked,
              });
              showNotification(`Restored ${parsed.nickname?.trim() || resolvedSpecies?.name || 'Digimon'} save successfully!`);
            }
          } catch {}
        }}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        isMuted={isMuted}
        onToggleMasterSound={toggleSound}
        battleSfxEnabled={battleSfxEnabled}
        onToggleBattleSfx={toggleBattleSfx}
        alertsEnabled={alertsEnabled}
        onToggleCareAlerts={toggleCareAlerts}
        dayNightPref={dayNightPref}
        isNightMode={isNightMode}
        onCycleDayNight={handleCycleDayNight}
        oledModeEnabled={oledModeEnabled}
        onToggleOledMode={toggleOledMode}
        onEnterOledBlackout={() => setIsOledBlackoutOpen(true)}
        extraTopPad={extraTopPad}
        onToggleExtraTopPad={toggleExtraTopPad}
        onOpenUpdates={() => setIsUpdateModalOpen(true)}
        hasUpdateAvailable={Capacitor.isNativePlatform() && hasUpdateAvailable}
        cloudUser={authUser}
        cloudSyncStatus={cloudSyncStatus}
        onOpenCloudSave={() => setIsCloudModalOpen(true)}
        onOpenFloatMenu={() => setIsNativePipOpen(true)}
        isFloatOverlayActive={(isFloatOverlayActive || isWebFloatActive) && !holdFloatHiddenForBattle}
        isFloatAway={holdFloatHiddenForBattle}
        floatPermNeeded={Capacitor.isNativePlatform() && !overlayPermGranted}
        onOpenFreePlayDigidex={() => setIsFreePlayDigidexOpen(true)}
        isFreePlayActive={isFreePlayActive}
        freePlaySpeciesName={currentSpecies?.name || ''}
        freePlayStage={pet.stage}
        onExitFreePlay={handleExitFreePlay}
        onMakeFreePlayPermanent={handleMakeFreePlayPermanent}
        pet={pet}
        onSelectShellTheme={handleSelectShellTheme}
        onSelectLcdTheme={handleSelectLcdTheme}
        bezelVariant={bezelVariant}
        onSelectBezelVariant={handleSelectBezelVariant}
        deviceModel={deviceModel}
        deviceModelColors={deviceModelColors}
        onSelectDeviceModel={handleSelectDeviceModel}
        onSelectDeviceModelColor={handleSelectDeviceModelColor}
        lcdAmbienceEnabled={lcdAmbienceEnabled}
        onToggleLcdAmbience={handleToggleLcdAmbience}
        onSelectAura={handleSelectAura}
        onSelectJukeboxTrack={handleSelectJukeboxTrack}
        screenPrefs={screenPrefs}
        onChangeScreenPrefs={handleChangeScreenPrefs}
        sceneJukeboxPins={sceneJukeboxPins}
        onPinSceneJukebox={handlePinSceneJukebox}
        onUpdateTamerBirthday={handleUpdateTamerBirthday}
      />

      <OledBlackoutOverlay
        isOpen={isOledBlackoutOpen}
        onExit={() => setIsOledBlackoutOpen(false)}
        petName={
          pet.stage === 'egg'
            ? pet.nickname?.trim() || 'DIGITAMA'
            : pet.nickname?.trim() || currentSpecies?.name || 'DIGIMON'
        }
        stageLabel={pet.isDead ? 'R.I.P.' : (currentSpecies?.stage || pet.stage).toUpperCase()}
        hunger={pet.hunger}
        energy={pet.energy}
        isSleeping={pet.isSleeping}
        isFrozen={pet.isFrozen}
        isDead={pet.isDead}
        hasCareNeed={careNeeds.hasAnyNeed || pet.isSick}
        careNeedLabel={oledCareNeedLabel}
        canEvolve={evolutionCheck.can && pet.stage !== 'egg'}
        crestColor={currentEgg.crestColor}
      />

      <DigiviceExtrasModal
        isOpen={isExtrasOpen}
        onClose={() => setIsExtrasOpen(false)}
        pet={pet}
        species={currentSpecies}
        stepState={stepState}
        onAddSteps={handleAddSteps}
        stampState={stampState}
        onClaimStamp={handleClaimDailyStamp}
        diaryEntries={diaryEntries}
        onTravelToScene={handleTravelToScene}
        pendulumState={pendulumState}
        onAddPendulumHit={handleAddPendulumHit}
        warpMilestones={warpMilestones}
        battleStreak={battleStreak}
        trainingStreakCount={trainingStreak.count}
        favoritesDiscovery={favoritesDiscovery}
        pedometerEnabled={pedometerEnabled}
        pedometerBusy={pedometerBusy}
        pedometerStatus={pedometerStatus}
        onTogglePedometer={handleTogglePedometer}
        onOpenTamerRank={() => setIsTamerRankOpen(true)}
      />

      <SoundTestModal
        isOpen={isSoundTestOpen}
        onClose={() => setIsSoundTestOpen(false)}
        onTriggerFlashTest={() => setBootFlashNonce((n) => n + 1)}
      />

      <CrestFlashOverlay
        visible={Boolean(evoCrestFlash)}
        crest={evoCrestFlash?.crest || 'courage'}
        headline={evoCrestFlash?.headline || 'DIGIVOLVE!'}
        subline={evoCrestFlash?.subline}
        isMega={evoCrestFlash?.isMega}
        onComplete={() => setEvoCrestFlash(null)}
      />

      {newlyUnlockedLcd && (
        <div className="fixed bottom-36 sm:bottom-4 left-1/2 -translate-x-1/2 z-[120] max-w-sm w-[calc(100%-24px)] bg-slate-950/95 border border-cyan-400/70 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.75)] p-2.5 flex items-center gap-2.5 backdrop-blur-md">
          <div className={`w-14 h-10 rounded-lg overflow-hidden border border-cyan-300/60 shrink-0 ${newlyUnlockedLcd.dayBgClass}`}>
            {newlyUnlockedLcd.bgImage && (
              <img
                src={newlyUnlockedLcd.bgImage}
                alt={newlyUnlockedLcd.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-bottom [image-rendering:pixelated]"
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[9.5px] font-chakra font-bold uppercase tracking-wider text-cyan-300">
              New Background Unlocked!
            </div>
            <div className="text-xs font-chakra font-bold text-white truncate">
              {newlyUnlockedLcd.name}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              handleSelectLcdTheme(newlyUnlockedLcd.id);
              setNewlyUnlockedLcd(null);
            }}
            className="px-2.5 py-1 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[10px] font-chakra font-bold cursor-pointer shrink-0"
          >
            Try Now
          </button>
          <button
            type="button"
            onClick={() => setNewlyUnlockedLcd(null)}
            className="px-1.5 py-1 text-slate-400 hover:text-white text-xs cursor-pointer shrink-0"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      <FreePlayDigidexModal
        isOpen={isFreePlayDigidexOpen}
        onClose={() => setIsFreePlayDigidexOpen(false)}
        currentSpeciesId={pet.currentSpeciesId}
        isFreePlayActive={isFreePlayActive}
        onSelectSpecies={handleSelectFreePlaySpecies}
        onExitFreePlay={handleExitFreePlay}
      />

      <CloudSaveModal
        isOpen={isCloudModalOpen}
        onClose={() => {
          if (isSigningIn) handleCancelSignInGoogle();
          setIsCloudModalOpen(false);
        }}
        user={authUser}
        authReady={authReady}
        isSigningIn={isSigningIn}
        syncStatus={cloudSyncStatus}
        syncError={cloudSyncError}
        lastSyncedAt={lastCloudSyncAt}
        localPet={pet}
        cloudSnapshot={cloudSnapshot}
        hasConflict={cloudHasConflict}
        onSignInGoogle={handleSignInGoogle}
        onCancelSignIn={handleCancelSignInGoogle}
        onSignOutGoogle={handleSignOutGoogle}
        onSaveNowToCloud={handleSaveNowToCloud}
        onRestoreFromCloud={handleRestoreFromCloud}
        onResolveUseCloud={handleResolveUseCloud}
        onResolveKeepLocal={handleResolveKeepLocal}
      />

      <FirstLaunchSetupModal
        isOpen={isFirstLaunchSetupOpen}
        initialBirthday={pet.tamerProfile?.tamerBirthday || ''}
        authUser={authUser}
        isSigningIn={isSigningIn}
        syncError={cloudSyncError}
        onSignInGoogle={handleSignInGoogle}
        onCancelSignIn={handleCancelSignInGoogle}
        onComplete={handleCompleteFirstLaunchSetup}
      />

      {celebrationBurst && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
          <PixelConfettiBurst key={celebrationBurst.key} colors={celebrationBurst.colors} />
        </div>
      )}

    </div>
    </ModalBackContext.Provider>
  );
}
