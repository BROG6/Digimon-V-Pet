export type CrestType =
  | 'courage'
  | 'friendship'
  | 'love'
  | 'knowledge'
  | 'sincerity'
  | 'reliability'
  | 'hope'
  | 'light'
  | 'miracles'
  | 'shadow'
  | 'wind'
  | 'earth'
  | 'hazard'
  | 'mech'
  | 'mystic';

export type DigimonStage =
  | 'egg'
  | 'fresh'
  | 'in-training'
  | 'rookie'
  | 'champion'
  | 'ultimate'
  | 'mega';

export type EvolutionArchetype = 'vaccine' | 'data' | 'virus' | 'corrupted' | 'armor';

export type WeightClass = 'Light' | 'Normal' | 'Heavy';

export type SpecialItemId =
  | 'courage_crest'
  | 'love_crest'
  | 'knowledge_crest'
  | 'reliability_crest'
  | 'hope_crest'
  | 'light_crest'
  | 'destiny_egg';

export interface SpecialItemInfo {
  id: SpecialItemId;
  name: string;
  shortName: string;
  icon: string;
  price: number;
  eggId: string;
  armorSpeciesId: string;
  description: string;
}

export interface DigiEggInfo {
  id: string;
  eggNumber: number;
  crest: CrestType;
  crestName: string;
  archetypeTitle: string;
  crestColor: string;
  tamerName: string;
  partnerRookie: string;
  baby1Id: string;
  baby2Id: string;
  rookiePreviewIds: {
    vaccine: string;
    data: string;
    virus: string;
    corrupted: string;
  };
  armorOption?: {
    speciesId: string;
    itemId: SpecialItemId;
    itemLabel: string;
  };
  description: string;
  eggPrimaryColor: string;
  eggPatternColor: string;
  eggPattern:
    | 'stripes'
    | 'spots'
    | 'flames'
    | 'circuit'
    | 'flower'
    | 'cross'
    | 'star'
    | 'sacred'
    | 'dragon'
    | 'ninja'
    | 'wind'
    | 'earth'
    | 'hazard'
    | 'mech'
    | 'moon';
}

export type AttackElement =
  | 'fire'
  | 'nature'
  | 'air'
  | 'ice'
  | 'holy'
  | 'dark'
  | 'hand'
  | 'weapon'
  | 'filth'
  | 'neutral';

export type TrainingStatKey = 'hp' | 'mp' | 'offense' | 'defense' | 'speed' | 'brains';

export interface BattleStats {
  maxHp: number;
  maxMp: number;
  offense: number;
  defense: number;
  speed: number;
  brains: number;
}

export type BattleTacticalEffect =
  | 'burn'
  | 'poison'
  | 'chill'
  | 'break_def'
  | 'break_atk'
  | 'stun'
  | 'drain'
  | 'pierce'
  | 'recoil'
  | 'boost_atk'
  | 'boost_def'
  | 'boost_spd';

export interface BattleMove {
  id: string;
  name: string;
  element: AttackElement;
  power: number;
  mpCost: number;
  description: string;
  soundType: 'blast' | 'punch' | 'laser' | 'howl';
  minStage?: DigimonStage;
  learnHint?: string;
  tacticalEffect?: BattleTacticalEffect;
}

export interface AttackMove {
  name: string;
  type: 'physical' | 'fire' | 'ice' | 'nature' | 'holy' | 'electric' | 'water' | 'dark';
  element?: AttackElement;
  mpCost?: number;
  power: number;
  description: string;
  soundType: 'blast' | 'punch' | 'laser' | 'howl';
  tacticalEffect?: BattleTacticalEffect;
}

export interface EvolutionTarget {
  speciesId: string;
  requiredStage: DigimonStage;
  archetype?: EvolutionArchetype;
  requiredSpecialItem?: SpecialItemId;
  minBattles?: number;
  minTraining?: number;
  maxMistakes?: number;
  minEffort?: number;
  minWinRate?: number;
  weightClass?: WeightClass;
}

export interface DigimonSpecies {
  id: string;
  name: string;
  japaneseName: string;
  stage: DigimonStage;
  crest: CrestType;
  eggIds?: string[];
  archetype?: EvolutionArchetype;
  spriteId?: string;
  spriteFilter?: string;
  attribute: 'Vaccine' | 'Data' | 'Virus' | 'Free' | 'Unknown';
  type: string;
  colorTheme: string;
  description: string;
  baseHp: number;
  baseMp?: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  baseBrains?: number;
  signatureMove: AttackMove;
  nextEvolutions?: EvolutionTarget[];
}

export interface PlacedFurniture {
  instanceId: string;
  furnitureId: string;
  x: number; // percentage in room
  y: number; // percentage in room
}

export interface FurnitureItem {
  id: string;
  name: string;
  category: 'floor' | 'toy' | 'decoration' | 'bed';
  price: number;
  icon: string;
  description: string;
  interactEffect?: string;
  minTamerRank?: number;
}

export interface RoomTheme {
  id: string;
  name: string;
  skyColor: string;
  floorColor: string;
  description: string;
  minTamerRank?: number;
  accentTag?: string;
}

export type ShopItemId =
  | 'meat'
  | 'meat_bundle'
  | 'sirloin'
  | 'forage_basket'
  | 'produce_crate'
  | 'fresh_fish'
  | 'vitamin'
  | 'vitamin_bundle'
  | 'medicine'
  | 'recovery_small'
  | 'recovery_medium'
  | 'recovery_large'
  | 'recovery_max'
  | 'training_chip'
  | 'miracle_elixir'
  | 'sovereign_core'
  | 'mystery_capsule';

export type RoomWeatherTheme = 'sunny' | 'rainy' | 'snowy';

export interface BondMemoryEvent {
  id: string;
  kind: 'evolution' | 'comeback' | 'recovery' | 'visitor' | 'bond' | 'streak';
  summary: string;
  timestamp: number;
}

export interface VisitorGiftReward {
  kind: 'meat' | 'bits' | 'happiness';
  amount: number;
  label: string;
  visitorName: string;
}

export type SpriteMicroMood =
  | 'purr'
  | 'annoyed'
  | 'dangling'
  | 'yawn'
  | 'sneeze'
  | 'shiver'
  | 'bask'
  | 'curious';

export interface TamerBondProfile {
  favoriteFood?: string;
  hobbies?: string[];
  favoriteColor?: string;
  moodNote?: string;
  recentFacts?: string[];
  lastCuriousTopic?: string;
  lastQuestionAskedAt?: number;
  bondScore?: number;
  praiseStreak?: number;
  lastInteractionAt?: number;
  lastWeatherSeen?: RoomWeatherTheme;
  milestoneMemories?: BondMemoryEvent[];
  recentVitaminAt?: number[];
  recentSleepDisturbedAt?: number[];
  tamerBirthday?: string; // YYYY-MM-DD or MM-DD
  personalityArchetype?: 'loyal' | 'feisty' | 'shy' | 'goofy' | 'stoic' | 'cheerful';
}

export type HatchTraitId =
  | 'glutton'
  | 'stoic'
  | 'speed_demon'
  | 'night_owl'
  | 'brawler'
  | 'lucky';

export interface PetState {
  eggId: string;
  hatchTrait?: HatchTraitId;
  currentSpeciesId: string;
  stage: DigimonStage;
  nickname: string;
  playerName?: string;
  tamerProfile?: TamerBondProfile;
  birthTimestamp: number;
  hunger: number; // 0 (starving) to 100 (full)
  energy: number; // 0 (exhausted) to 100 (ready)
  happiness: number; // 0 to 100
  discipline: number; // 0 to 100
  weight: number; // grams
  strength: number; // training stat
  dpPoints: number; // digimon power points
  effort?: number; // 0 to 10 Effort / Training score in current stage
  isSick: boolean;
  isSleeping: boolean;
  lightsOff: boolean;
  poopCount: number;
  careMistakes: number;
  battlesWon: number;
  battlesTotal: number;
  lifetimeBattlesWon?: number;
  trainingCount: number;
  stageBattlesWon?: number;
  stageBattlesTotal?: number;
  stageTrainingCount?: number;
  equippedSpecialItem?: SpecialItemId | null;
  ownedSpecialItems?: SpecialItemId[];
  digiBits: number; // currency
  bigMeatStock: number;
  sirloinStock?: number;
  mushroomStock?: number;
  berryStock?: number;
  carrotStock?: number;
  broccoliStock?: number;
  bananaStock?: number;
  melonStock?: number;
  fishStock?: number;
  lastFedFood?: 'meat' | 'sirloin' | 'mushroom' | 'berry' | 'carrot' | 'broccoli' | 'banana' | 'melon' | 'fish';
  vitaminStock: number;
  activeRoomTheme: string;
  roomWeather?: RoomWeatherTheme;
  lastWeatherHappinessAt?: number;
  nextWeatherChangeAt?: number;
  placedFurniture: PlacedFurniture[];
  lastCareCheck: number;
  stageEnteredAt?: number;
  evoGoalMetAt?: number;
  evolutionLocked?: boolean;
  isDead?: boolean;
  diedAt?: number;
  deathReason?: string;
  sickSince?: number;
  neglectTicks?: number;
  lastHungerDropAt?: number;
  lastPoopAt?: number;
  lastEnergyRegenAt?: number;
  lastHpRegenAt?: number;
  lastMpRegenAt?: number;
  careCallStartedAt?: number;
  sleepCallStartedAt?: number;
  isFrozen?: boolean;
  frozenAt?: number;
  adventureClearedWave?: Record<string, number>;
  battleExp?: number;
  unlockedSpeciesIds?: string[];
  battleStats?: BattleStats;
  currentHp?: number;
  currentMp?: number;
  recoverySmallStock?: number;
  recoveryMediumStock?: number;
  recoveryLargeStock?: number;
  recoveryMaxStock?: number;
  learnedAttackIds?: string[];
  equippedAttackIds?: string[];
  battleHistory?: BattleHistoryEntry[];
  currentWinStreak?: number;
  rivalRecords?: Record<string, RivalRecord>;
  dailyBounties?: DailyBountiesState;
  unlockedCharms?: KeychainCharmId[];
  equippedCharm?: KeychainCharmId | null;
  capsuleSpins?: number;
  companionSystems?: CompanionSystemsState;
}

export type DigiFarmMissionId = 'forage_run' | 'ruins_patrol' | 'sovereign_recon' | 'dark_area_rift';

export interface DigiFarmExpeditionSlot {
  slotIndex: number;
  missionId: DigiFarmMissionId;
  speciesId: string;
  startedAt: number;
  endsAt: number;
  durationMs: number;
}

export interface WeeklyRaidProgress {
  weekKey: string;
  bossSpeciesId: string;
  remainingHp: number;
  maxHp: number;
  totalDamage: number;
  bestRunDamage: number;
  attempts: number;
  clears: number;
  claimedMilestones: number[];
}

export type DigiChipId =
  | 'vampiric_fang'
  | 'aegis_capacitor'
  | 'crit_surge_chip'
  | 'elemental_prism'
  | 'tempo_dynamo'
  | 'toxic_spark_core'
  | 'focus_lens'
  | 'titan_plating'
  | 'overload_circuit'
  | 'miracle_reboot'
  | 'vampiric_fang_mk2'
  | 'aegis_capacitor_mk2'
  | 'crit_surge_mk2'
  | 'elemental_prism_mk2'
  | 'titan_plating_mk2';

export type TamerTitleId =
  | 'digital_rookie'
  | 'timing_virtuoso'
  | 'spire_ascendant'
  | 'master_architect'
  | 'raid_slayer'
  | 'data_runner'
  | 'friendly_visitor'
  | 'chip_tactician'
  | 'prism_champion'
  | 'supreme_digidestined';

export interface MasteryProgressState {
  perfectCombos: number;
  elementWins: Record<string, number>;
  dataDashBestScore: number;
  dataDashRuns: number;
  plazaVisits: number;
  ghostWins: number;
  assistStrikes: number;
  claimedChallengeIds: string[];
  rhythmBlitzBestScore?: number;
  rhythmBlitzRuns?: number;
  firewallBestScore?: number;
  firewallRuns?: number;
}

export interface InfinitySpireRecord {
  bestFloor: number;
  totalFloorsCleared: number;
  runsCompleted: number;
  lastRunAt?: number;
}

export interface PartnerDigestState {
  lastOpenedDateKey?: string;
  lastSeenWeather?: RoomWeatherTheme;
}

export interface DigiMemoryEntry {
  id: string;
  kind:
    | 'evolution'
    | 'adventure_clear'
    | 'raid_clear'
    | 'colosseum_streak'
    | 'spire_clear'
    | 'grand_prix_win'
    | 'trial_clear';
  title: string;
  subtitle: string;
  speciesId: string;
  digimonName: string;
  stage: DigimonStage;
  timestamp: number;
  statSummary: string;
}

export interface LegacySparkState {
  generation: number;
  inheritedMoveId?: string | null;
  bonusStatPct: number; // e.g., 2, 4, 6 ... capped at 20 (%)
  bonusExpPct: number; // e.g., 5, 10 ... capped at 30 (%)
  lastLegacyName?: string;
  lastLegacyStage?: DigimonStage;
}

export interface CompanionSystemsState {
  assistPartnerSpeciesId?: string | null;
  farmExpeditions?: DigiFarmExpeditionSlot[];
  totalFarmClaims?: number;
  weeklyRaid?: WeeklyRaidProgress;
  digiMemories?: DigiMemoryEntry[];
  ownedChips?: DigiChipId[];
  equippedChips?: DigiChipId[];
  unlockedTitles?: TamerTitleId[];
  equippedTitle?: TamerTitleId | null;
  mastery?: MasteryProgressState;
  spireRecord?: InfinitySpireRecord;
  digest?: PartnerDigestState;
  dataShards?: number;
  bossCores?: number;
  grandPrixTitlesWon?: number;
  grandPrixBestRound?: number;
  moveProficiency?: Record<string, number>;
  ownedSkillScrolls?: Record<string, number>;
  legacySparks?: LegacySparkState;
  trialsCleared?: number;
  bestTrialMult?: number;
  lastWeatherCrystalAt?: number;
  shellThemeId?: string;
  lcdThemeId?: string;
  hallOfFame?: HallOfFameEntry[];
  hardwareMods?: Partial<Record<HardwareModId, number>>;
  wantedContracts?: WantedContractsState;
  unlockedAuras?: PartnerAuraId[];
  equippedAura?: PartnerAuraId;
  partnerWish?: PartnerWishState;
  blackMarketPurchased?: BlackMarketPurchaseState;
  activeMealBuff?: ActiveMealBuffState | null;
  raisingStats?: RaisingHabitsState;
  scrapbookCards?: ScrapbookCardEntry[];
  virusOutbreak?: VirusOutbreakState | null;
  overclockState?: OverclockState | null;
  crestMasteryNodes?: CrestMasteryNodeId[];
  assistStance?: AssistStanceId;
  assistAffinity?: Record<string, number>;
  activeBattleDirectives?: BattleDirectiveId[];
  fishingRecord?: FishingRecordState;
  bedtimePostcard?: PartnerPostcardState | null;
  relicTemperLevels?: Record<string, number>;
  jukeboxTrackId?: JukeboxTrackId | null;
  excavationRecord?: ExcavationRecordState;
  battleHighlights?: BattleHighlightEntry[];
  napTargetEnergy?: number | null;
}

export type JukeboxTrackId =
  | 'dojo_beat'
  | 'starlight_lullaby'
  | 'arcade_rush'
  | 'boss_synth';

export interface ExcavationRecordState {
  runsCompleted: number;
  bestScore: number;
  cachesFound: number;
  rareRelicsFound: number;
}

export interface AncientExcavationResult {
  score: number;
  cachesFound: number;
  trapsHit: number;
  rareRelicsFound: number;
  bitsGain: number;
  shardsGain: number;
  coresGain: number;
  vitaminsGain: number;
  sirloinGain: number;
  mushroomGain: number;
  berryGain: number;
  meatGain: number;
  recoverySmallGain: number;
  recoveryMediumGain: number;
  usedEnergy: boolean;
}

export interface BattleHighlightEntry {
  id: string;
  title: string;
  mode: 'colosseum' | 'adventure' | 'raid' | 'spire';
  opponentName: string;
  opponentSpeciesId?: string;
  partnerName: string;
  speciesId: string;
  stage: DigimonStage;
  dramaScore: number;
  tags: string[];
  summary: string;
  maxHit: number;
  lowestHpPct: number;
  timestamp: number;
}

export interface OverclockState {
  activeBattles: number;
  atkPct: number;
  defPct: number;
  spdPct: number;
  multiHitPct: number;
  triggeredCount: number;
}

export type CrestMasteryNodeId =
  | 'hope_second_wind'
  | 'knowledge_mp_flow'
  | 'reliability_tide'
  | 'courage_overdrive'
  | 'reliability_bastion'
  | 'friendship_tag_link'
  | 'light_renewal';

export type AssistStanceId = 'vanguard' | 'medic' | 'aegis' | 'breaker';

export type BattleDirectiveId = 'no_recovery' | 'glass_cannon' | 'hyper_blitz';

export interface FishingRecordState {
  bestScore: number;
  totalCatches: number;
  rareCatches: number;
  unlockedSecretBento?: boolean;
}

export interface DigitalFishingResult {
  score: number;
  catches: number;
  rareCatches: number;
  biggestCatchName: string;
  sirloinGain: number;
  mushroomGain: number;
  berryGain: number;
  meatGain: number;
  fishGain?: number;
  bitsGain: number;
  shardsGain: number;
  coresGain: number;
  unlockedSecretBento?: boolean;
}

export interface PartnerPostcardOption {
  id: string;
  label: string;
  replyLine: string;
}

export interface PartnerPostcardState {
  id: string;
  dateKey: string;
  headline: string;
  body: string;
  options: PartnerPostcardOption[];
  repliedOptionId?: string | null;
  generatedAt: number;
}

export type BentoRecipeId =
  | 'circuit_salad'
  | 'titan_bento'
  | 'iron_stew'
  | 'starberry_parfait'
  | 'royal_feast'
  | 'deep_sea_sushi';

export interface ActiveMealBuffState {
  recipeId: BentoRecipeId;
  label: string;
  atkBonusPct: number;
  defBonusPct: number;
  battlesRemaining: number;
}

export type RaisingQuirkId =
  | 'gym_rat'
  | 'arena_gladiator'
  | 'gourmet_foodie'
  | 'spotless_partner'
  | 'night_guardian'
  | 'code_cracker';

export interface RaisingHabitsState {
  mealsFed?: number;
  cleanUps?: number;
  nightCareActions?: number;
  trainingDrills?: number;
  colosseumWins?: number;
  kitchenCooked?: number;
  firewallClears?: number;
}

export interface ScrapbookCardEntry {
  id: string;
  speciesId: string;
  digimonName: string;
  stage: DigimonStage;
  crest: CrestType;
  element: AttackElement;
  auraId: PartnerAuraId;
  roomTheme: string;
  weather: RoomWeatherTheme;
  tamerName: string;
  tamerTitle: string;
  quirkLabel?: string;
  title: string;
  caption: string;
  stats: BattleStats;
  furnitureCount: number;
  timestamp: number;
}

export interface VirusOutbreakState {
  id: string;
  title: string;
  bossSpeciesId: string;
  tierLabel: 'CODE RED' | 'OMEGA ALERT';
  element: AttackElement;
  spawnedAt: number;
  expiresAt: number;
  defeated: boolean;
  rewardBits: number;
  rewardShards: number;
  rewardCores: number;
  nextSpawnAt: number;
}

export interface FirewallBreakerResult {
  score: number;
  boardsCleared: number;
  nodesPurged: number;
  brainsGain: number;
  defenseGain: number;
  bitsGain: number;
  expGain: number;
  shardsGained: number;
  rankLabel: 'S' | 'A' | 'B' | 'C';
}

export interface HallOfFameEntry {
  id: string;
  generation: number;
  speciesId: string;
  digimonName: string;
  stage: DigimonStage;
  crest: CrestType;
  element: AttackElement;
  wins: number;
  losses: number;
  trainingCount: number;
  stats: BattleStats;
  equippedAttackIds: string[];
  retiredAt: number;
  legacyNote?: string;
}

export type HardwareModId =
  | 'battle_scanner'
  | 'vitality_coil'
  | 'lucky_extractor'
  | 'training_overdrive';

export type WantedContractCondition =
  | 'slay_virus'
  | 'win_no_recovery'
  | 'win_low_hp'
  | 'clear_trial'
  | 'perfect_strikes'
  | 'win_any_colosseum';

export interface WantedContractEntry {
  id: string;
  condition: WantedContractCondition;
  title: string;
  description: string;
  targetSpeciesId: string;
  target: number;
  progress: number;
  claimed: boolean;
  rewardBits: number;
  rewardShards: number;
  rewardCores: number;
  rewardItem?: 'recovery_large' | 'recovery_max';
  rewardItemQty?: number;
  rankLabel: 'B-RANK' | 'A-RANK' | 'S-RANK';
}

export interface WantedContractsState {
  dateKey: string;
  contracts: WantedContractEntry[];
}

export type PartnerAuraId =
  | 'none'
  | 'crest_flame'
  | 'cyber_grid'
  | 'dark_miasma'
  | 'sakura_breeze'
  | 'lightning_surge';

export type PartnerWishKind =
  | 'feed_favorite'
  | 'win_battle'
  | 'train_stat'
  | 'room_play'
  | 'weather_enjoy';

export interface PartnerWishState {
  id: string;
  dateKey: string;
  kind: PartnerWishKind;
  title: string;
  promptText: string;
  target: number;
  progress: number;
  claimed: boolean;
  rerollsUsedToday: number;
  targetStatKey?: TrainingStatKey;
  targetWeather?: RoomWeatherTheme;
}

export interface BlackMarketPurchaseState {
  dateKey: string;
  purchasedOfferIds: string[];
}

export interface RhythmBlitzResult {
  score: number;
  hits: number;
  perfects: number;
  misses: number;
  maxCombo: number;
  brainsGain: number;
  spdGain: number;
  bitsGain: number;
  expGain: number;
  shardsGained: number;
  rankLabel: 'S' | 'A' | 'B' | 'C';
}

export interface TamerPublicSnapshot {
  uid: string;
  tamerCode: string;
  tamerName: string;
  tamerTitle: string;
  digimonName: string;
  speciesId: string;
  stage: Exclude<DigimonStage, 'egg'>;
  crest: CrestType;
  element: AttackElement;
  atk: number;
  def: number;
  spd: number;
  brains: number;
  maxHp: number;
  maxMp: number;
  signatureMove: AttackMove;
  equippedMoveIds: string[];
  roomTheme: string;
  roomWeather: RoomWeatherTheme;
  furniturePreview: Array<{ furnitureId: string; x: number; y: number }>;
  bestSpireFloor: number;
  updatedAtMs?: number;
}

export interface TamerGuestbookGift {
  giftId: string;
  dateKey: string;
  senderUid: string;
  senderName: string;
  senderSpeciesId: string;
  note: string;
  bitsAmount: number;
  claimed: boolean;
  createdAtMs?: number;
}

export type KeychainCharmId = 'crest' | 'meat' | 'trophy' | 'egg' | 'star';

export interface RivalRecord {
  wins: number;
  losses: number;
  lastFoughtAt: number;
}

export type DailyBountyKind =
  | 'win_battles'
  | 'train_sessions'
  | 'feed_favorite'
  | 'room_play'
  | 'clean_care';

export interface DailyBounty {
  id: string;
  kind: DailyBountyKind;
  title: string;
  description: string;
  target: number;
  progress: number;
  claimed: boolean;
  rewardBits: number;
  rewardLabel: string;
  rewardKind: 'bits' | 'sirloin' | 'berries' | 'recovery_small' | 'recovery_medium';
  rewardQty: number;
}

export interface DailyBountiesState {
  dateKey: string;
  streak: number;
  lastStreakDateKey?: string;
  bounties: DailyBounty[];
}

export interface CapsuleRewardResult {
  id: string;
  title: string;
  subtitle: string;
  rarity: 'Common' | 'Rare' | 'Super Rare' | 'Jackpot';
  bitsGain?: number;
  meatGain?: number;
  sirloinGain?: number;
  berryGain?: number;
  vitaminGain?: number;
  recoverySmallGain?: number;
  recoveryMediumGain?: number;
  charmUnlocked?: KeychainCharmId;
}

export interface AdventureWave {
  waveNumber: number;
  title: string;
  speciesId: string;
  stageLabel: 'Rookie' | 'Champion' | 'Ultimate' | 'Mega';
  statMultiplier: number;
  strengthReward: number;
  dpReward: number;
  effortReward: number;
  bitsReward: number;
  meatDrop: number;
  vitaminDrop: number;
  bossFlavor: string;
}

export interface AdventureZone {
  id: string;
  order: number;
  name: string;
  subtitle: string;
  environmentTag: string;
  recommendedStrength: number;
  backdropClass: string;
  groundClass: string;
  accentHex: string;
  firstClearRelicId?: SpecialItemId;
  firstClearBonusText: string;
  waves: AdventureWave[];
}

export type AdventureFoodKind =
  | 'mushroom'
  | 'berry'
  | 'carrot'
  | 'broccoli'
  | 'banana'
  | 'melon'
  | 'fish';

export interface AdventureBattleResult {
  zoneId: string;
  waveNumber: number;
  won: boolean;
  strengthGained: number;
  dpGained: number;
  effortGained: number;
  bitsGained: number;
  meatGained: number;
  sirloinGained?: number;
  mushroomGained?: number;
  berryGained?: number;
  carrotGained?: number;
  broccoliGained?: number;
  bananaGained?: number;
  melonGained?: number;
  fishGained?: number;
  vitaminsGained: number;
  walkFoodFound?: AdventureFoodKind[];
  unlockedRelicId?: SpecialItemId;
  meatUsed: number;
  vitaminsUsed: number;
  remainingHp?: number;
  isFirstClearOfWave: boolean;
  opponentName?: string;
  opponentSpeciesId?: string;
  statYield?: Partial<BattleStats>;
  perfectHits?: number;
  assistUses?: number;
  moveUsageCounts?: Record<string, number>;
  combosTriggered?: number;
  twinStrikesTriggered?: number;
  maxSingleHit?: number;
  lowestHpPct?: number;
  miracleUsed?: boolean;
}

export interface BattleFighter {
  id: string;
  name: string;
  speciesId: string;
  stage: DigimonStage;
  crest: CrestType;
  element?: AttackElement;
  currentHp: number;
  maxHp: number;
  mp?: number;
  maxMp?: number;
  sp: number; // 0 to 100 for signature move
  atk: number;
  def: number;
  spd: number;
  brains?: number;
  signatureMove: AttackMove;
  equippedMoves?: BattleMove[];
  isPlayer: boolean;
}

export interface BattleLogEntry {
  id: string;
  text: string;
  type: 'action' | 'damage' | 'special' | 'win' | 'flee';
}

export interface BattleHistoryEntry {
  id: string;
  opponentName: string;
  opponentSpeciesId?: string;
  outcome: 'win' | 'loss';
  mode?: 'colosseum' | 'adventure';
  timestamp: number;
}
