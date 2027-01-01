import {
  User,
  GoogleAuthProvider,
  getRedirectResult,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  AppUpdatePlugin,
  CLOUD_RUN_PUBLIC_URL,
  DEFAULT_PRODUCTION_URL,
  DEFAULT_SHARED_URL,
  getCustomUpdateUrl,
} from './appUpdater';
import { isAssetPackEnabled } from './assetPack';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  Unsubscribe,
  Timestamp,
} from 'firebase/firestore';
import {
  DIGIMON_DATABASE,
  resolveUnlockedSpeciesIds,
  resolveValidSpeciesId,
} from '../data/digidex';
import {
  PetState,
  DigimonStage,
  RoomWeatherTheme,
  DigiFarmMissionId,
  DigiMemoryEntry,
  DigiChipId,
  TamerTitleId,
  HallOfFameEntry,
  HardwareModId,
  WantedContractEntry,
  WantedContractCondition,
  PartnerAuraId,
  PartnerWishState,
  PartnerWishKind,
  CrestType,
  AttackElement,
  TrainingStatKey,
  BentoRecipeId,
  ScrapbookCardEntry,
  CrestMasteryNodeId,
  AssistStanceId,
  BattleDirectiveId,
  PartnerPostcardOption,
  JukeboxTrackId,
  BattleHighlightEntry,
} from '../types/digimon';
import { isValidHatchTrait } from './hatchTraits';
import { DayNightPreference, loadSavedDaytimeTheme, syncRoomThemeForLightCycle } from './dayNightCycle';
import { loadUnlockedSpeciesIds, saveUnlockedSpeciesIds } from './evolutionEngine';
import { normalizeRoomWeather } from './roomWeather';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';

export const CLOUD_SAVE_SCHEMA_VERSION = 1;
const LAST_CLOUD_UID_KEY = 'digipet_last_cloud_uid_v1';
const LAST_CLOUD_SYNC_AT_KEY = 'digipet_last_cloud_sync_at_v1';

export interface CloudPreferences {
  dayNightPref: DayNightPreference;
  savedDaytimeTheme: string;
  alertsEnabled: boolean;
  battleSfxEnabled: boolean;
}

export interface CloudSaveSnapshot {
  ownerId: string;
  schemaVersion: number;
  clientUpdatedAt: number;
  unlockedSpeciesIds: string[];
  preferences: CloudPreferences;
  pet: PetState;
  createdAt?: unknown;
  updatedAt?: unknown;
  serverUpdatedAtMs?: number;
}

export interface CloudSaveWritePayload {
  clientUpdatedAt: number;
  unlockedSpeciesIds: string[];
  preferences: CloudPreferences;
  pet: PetState;
}

const VALID_STAGES: DigimonStage[] = [
  'egg',
  'fresh',
  'in-training',
  'rookie',
  'champion',
  'ultimate',
  'mega',
];

const VALID_WEATHERS: RoomWeatherTheme[] = ['sunny', 'rainy', 'snowy'];

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.min(max, n));
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  return Math.round(clampNum(val, min, max, fallback));
}

function clampStr(val: unknown, maxLen: number, fallback: string = ''): string {
  const s = typeof val === 'string' ? val : fallback;
  return s.slice(0, maxLen);
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

function safeNonNegNum(val: unknown, fallback: number = 0): number {
  return typeof val === 'number' && Number.isFinite(val) ? Math.max(0, val) : fallback;
}

function safeNonNegInt(val: unknown, fallback: number = 0): number {
  return Math.round(safeNonNegNum(val, fallback));
}

const ALLOWED_CLOUD_PET_KEYS = new Set<string>([
  'eggId',
  'hatchTrait',
  'currentSpeciesId',
  'stage',
  'nickname',
  'playerName',
  'tamerProfile',
  'birthTimestamp',
  'hunger',
  'energy',
  'happiness',
  'discipline',
  'weight',
  'strength',
  'dpPoints',
  'effort',
  'isSick',
  'isSleeping',
  'lightsOff',
  'poopCount',
  'careMistakes',
  'battlesWon',
  'battlesTotal',
  'lifetimeBattlesWon',
  'trainingCount',
  'stageBattlesWon',
  'stageBattlesTotal',
  'stageTrainingCount',
  'equippedSpecialItem',
  'ownedSpecialItems',
  'digiBits',
  'bigMeatStock',
  'sirloinStock',
  'mushroomStock',
  'berryStock',
  'carrotStock',
  'broccoliStock',
  'bananaStock',
  'melonStock',
  'fishStock',
  'lastFedFood',
  'vitaminStock',
  'activeRoomTheme',
  'roomWeather',
  'lastWeatherHappinessAt',
  'nextWeatherChangeAt',
  'placedFurniture',
  'lastCareCheck',
  'stageEnteredAt',
  'evoGoalMetAt',
  'evolutionLocked',
  'isDead',
  'diedAt',
  'deathReason',
  'sickSince',
  'neglectTicks',
  'lastHungerDropAt',
  'lastPoopAt',
  'lastEnergyRegenAt',
  'lastHpRegenAt',
  'careCallStartedAt',
  'sleepCallStartedAt',
  'isFrozen',
  'frozenAt',
  'adventureClearedWave',
  'battleExp',
  'unlockedSpeciesIds',
  'battleStats',
  'currentHp',
  'recoverySmallStock',
  'recoveryMediumStock',
  'recoveryLargeStock',
  'recoveryMaxStock',
  'learnedAttackIds',
  'equippedAttackIds',
  'battleHistory',
  'currentWinStreak',
  'rivalRecords',
  'dailyBounties',
  'unlockedCharms',
  'equippedCharm',
  'capsuleSpins',
  'companionSystems',
]);

export function sanitizePetForCloud(pet: PetState, unlockedSpeciesIds: string[]): PetState {
  const cleanedUnlocked = resolveUnlockedSpeciesIds([
    ...(Array.isArray(unlockedSpeciesIds) ? unlockedSpeciesIds : []),
    ...(Array.isArray(pet.unlockedSpeciesIds) ? pet.unlockedSpeciesIds : []),
  ])
    .filter((id): id is string => typeof id === 'string' && id.length > 0)
    .map((id) => id.slice(0, 64))
    .slice(0, 300);

  const stage: DigimonStage = VALID_STAGES.includes(pet.stage) ? pet.stage : 'egg';
  const weather: RoomWeatherTheme = VALID_WEATHERS.includes(pet.roomWeather as RoomWeatherTheme)
    ? (pet.roomWeather as RoomWeatherTheme)
    : 'sunny';

  const strippedRaw = stripUndefinedDeep(pet) as unknown as Record<string, unknown>;
  const filteredBase: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(strippedRaw)) {
    if (ALLOWED_CLOUD_PET_KEYS.has(k) && v !== undefined) {
      filteredBase[k] = v;
    }
  }

  const now = Date.now();
  const sanitized = {
    ...filteredBase,
    eggId: clampStr(pet.eggId, 64, 'egg-courage') || 'egg-courage',
    ...(isValidHatchTrait(pet.hatchTrait) ? { hatchTrait: pet.hatchTrait } : {}),
    currentSpeciesId: resolveValidSpeciesId(clampStr(pet.currentSpeciesId, 64, 'botamon')),
    stage,
    nickname: clampStr(pet.nickname, 40, ''),
    playerName: typeof pet.playerName === 'string' ? clampStr(pet.playerName, 40, '') : '',
    birthTimestamp: safeNonNegInt(pet.birthTimestamp, now),
    lastCareCheck: safeNonNegInt(pet.lastCareCheck, now),
    hunger: clampNum(pet.hunger, 0, 100, 90),
    energy: clampNum(pet.energy, 0, 100, 100),
    happiness: clampNum(pet.happiness, 0, 100, 100),
    discipline: clampNum(pet.discipline, 0, 100, 60),
    weight: clampNum(pet.weight, 0, 9999, 12),
    strength: safeNonNegNum(pet.strength, 0),
    dpPoints: safeNonNegNum(pet.dpPoints, 0),
    digiBits: safeNonNegNum(pet.digiBits, 0),
    bigMeatStock: safeNonNegNum(pet.bigMeatStock, 0),
    sirloinStock: safeNonNegNum(pet.sirloinStock, 0),
    mushroomStock: safeNonNegNum(pet.mushroomStock, 0),
    berryStock: safeNonNegNum(pet.berryStock, 0),
    carrotStock: safeNonNegNum(pet.carrotStock, 0),
    broccoliStock: safeNonNegNum(pet.broccoliStock, 0),
    bananaStock: safeNonNegNum(pet.bananaStock, 0),
    melonStock: safeNonNegNum(pet.melonStock, 0),
    fishStock: safeNonNegNum(pet.fishStock, 0),
    vitaminStock: safeNonNegNum(pet.vitaminStock, 0),
    poopCount: clampInt(pet.poopCount, 0, 10, 0),
    careMistakes: safeNonNegInt(pet.careMistakes, 0),
    battlesWon: safeNonNegInt(pet.battlesWon, 0),
    battlesTotal: safeNonNegInt(pet.battlesTotal, 0),
    trainingCount: safeNonNegInt(pet.trainingCount, 0),
    isSick: Boolean(pet.isSick),
    isSleeping: Boolean(pet.isSleeping),
    lightsOff: Boolean(pet.lightsOff),
    activeRoomTheme: clampStr(pet.activeRoomTheme, 64, 'file-island') || 'file-island',
    roomWeather: weather,
    placedFurniture: Array.isArray(pet.placedFurniture)
      ? stripUndefinedDeep(pet.placedFurniture).filter(isPlainObject).slice(0, 60)
      : [],
    unlockedSpeciesIds: cleanedUnlocked,
  } as unknown as PetState;

  if (typeof sanitized.deathReason === 'string') {
    sanitized.deathReason = sanitized.deathReason.slice(0, 200);
  } else {
    delete sanitized.deathReason;
  }

  if (
    sanitized.lastFedFood !== 'meat' &&
    sanitized.lastFedFood !== 'sirloin' &&
    sanitized.lastFedFood !== 'mushroom' &&
    sanitized.lastFedFood !== 'berry' &&
    sanitized.lastFedFood !== 'carrot' &&
    sanitized.lastFedFood !== 'broccoli' &&
    sanitized.lastFedFood !== 'banana' &&
    sanitized.lastFedFood !== 'melon' &&
    sanitized.lastFedFood !== 'fish'
  ) {
    delete sanitized.lastFedFood;
  }

  if (sanitized.nextWeatherChangeAt !== undefined) {
    sanitized.nextWeatherChangeAt = safeNonNegInt(sanitized.nextWeatherChangeAt, now);
  }

  if (sanitized.capsuleSpins !== undefined) {
    sanitized.capsuleSpins = safeNonNegInt(sanitized.capsuleSpins, 0);
  }

  if (sanitized.equippedCharm !== undefined) {
    const rawCharm: unknown = sanitized.equippedCharm;
    if (typeof rawCharm === 'string' && rawCharm.length > 0) {
      sanitized.equippedCharm = rawCharm.slice(0, 32) as PetState['equippedCharm'];
    } else {
      sanitized.equippedCharm = null;
    }
  }

  if (sanitized.ownedSpecialItems !== undefined) {
    if (Array.isArray(sanitized.ownedSpecialItems)) {
      sanitized.ownedSpecialItems = sanitized.ownedSpecialItems
        .filter((id): id is NonNullable<PetState['equippedSpecialItem']> => typeof id === 'string' && id.length > 0)
        .slice(0, 16);
    } else {
      delete sanitized.ownedSpecialItems;
    }
  }

  if (sanitized.learnedAttackIds !== undefined) {
    if (Array.isArray(sanitized.learnedAttackIds)) {
      sanitized.learnedAttackIds = sanitized.learnedAttackIds
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
        .slice(0, 150);
    } else {
      delete sanitized.learnedAttackIds;
    }
  }

  if (sanitized.equippedAttackIds !== undefined) {
    if (Array.isArray(sanitized.equippedAttackIds)) {
      sanitized.equippedAttackIds = sanitized.equippedAttackIds
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
        .slice(0, 8);
    } else {
      delete sanitized.equippedAttackIds;
    }
  }

  if (sanitized.battleHistory !== undefined) {
    if (Array.isArray(sanitized.battleHistory)) {
      sanitized.battleHistory = sanitized.battleHistory
        .filter((entry) => isPlainObject(entry))
        .slice(0, 15);
    } else {
      delete sanitized.battleHistory;
    }
  }

  if (sanitized.unlockedCharms !== undefined) {
    if (Array.isArray(sanitized.unlockedCharms)) {
      sanitized.unlockedCharms = sanitized.unlockedCharms
        .filter((c): c is NonNullable<PetState['equippedCharm']> => typeof c === 'string' && c.length > 0)
        .slice(0, 12);
    } else {
      delete sanitized.unlockedCharms;
    }
  }

  if (sanitized.rivalRecords !== undefined) {
    if (isPlainObject(sanitized.rivalRecords)) {
      const trimmedRivals: PetState['rivalRecords'] = {};
      for (const [rid, rec] of Object.entries(sanitized.rivalRecords).slice(0, 300)) {
        if (rid && isPlainObject(rec)) {
          trimmedRivals[rid.slice(0, 64)] = {
            wins: safeNonNegInt(rec.wins, 0),
            losses: safeNonNegInt(rec.losses, 0),
            lastFoughtAt: safeNonNegInt(rec.lastFoughtAt, 0),
          };
        }
      }
      sanitized.rivalRecords = trimmedRivals;
    } else {
      delete sanitized.rivalRecords;
    }
  }

  if (sanitized.dailyBounties !== undefined) {
    if (isPlainObject(sanitized.dailyBounties)) {
      const dbState = sanitized.dailyBounties;
      sanitized.dailyBounties = {
        dateKey: clampStr(dbState.dateKey, 16, ''),
        streak: safeNonNegInt(dbState.streak, 0),
        ...(typeof dbState.lastStreakDateKey === 'string'
          ? { lastStreakDateKey: clampStr(dbState.lastStreakDateKey, 16, '') }
          : {}),
        bounties: Array.isArray(dbState.bounties)
          ? stripUndefinedDeep(dbState.bounties).filter(isPlainObject).slice(0, 5)
          : [],
      };
    } else {
      delete sanitized.dailyBounties;
    }
  }

  if (sanitized.companionSystems !== undefined) {
    if (isPlainObject(sanitized.companionSystems)) {
      const cs = sanitized.companionSystems;
      const cleanExps = Array.isArray(cs.farmExpeditions)
        ? cs.farmExpeditions
            .filter(isPlainObject)
            .slice(0, 4)
            .map((e, idx) => ({
              slotIndex: clampInt(e.slotIndex, 0, 3, idx),
              missionId: (e.missionId === 'ruins_patrol' ||
              e.missionId === 'sovereign_recon' ||
              e.missionId === 'dark_area_rift'
                ? e.missionId
                : 'forage_run') as DigiFarmMissionId,
              speciesId: resolveValidSpeciesId(clampStr(e.speciesId, 64, 'agumon')),
              startedAt: safeNonNegInt(e.startedAt, now),
              endsAt: safeNonNegInt(e.endsAt, now),
              durationMs: clampInt(e.durationMs, 60000, 86400000, 1800000),
            }))
        : [];
      const cleanMemories = Array.isArray(cs.digiMemories)
        ? cs.digiMemories
            .filter(isPlainObject)
            .slice(0, 16)
            .map((m, idx) => ({
              id: clampStr(m.id, 64, `mem-${idx}`),
              kind: (m.kind === 'adventure_clear' ||
              m.kind === 'raid_clear' ||
              m.kind === 'colosseum_streak' ||
              m.kind === 'spire_clear' ||
              m.kind === 'grand_prix_win' ||
              m.kind === 'trial_clear'
                ? m.kind
                : 'evolution') as DigiMemoryEntry['kind'],
              title: clampStr(m.title, 60, 'Digi-Memory'),
              subtitle: clampStr(m.subtitle, 100, ''),
              speciesId: resolveValidSpeciesId(clampStr(m.speciesId, 64, 'agumon')),
              digimonName: clampStr(m.digimonName, 40, 'Digimon'),
              stage: VALID_STAGES.includes(m.stage as DigimonStage)
                ? (m.stage as DigimonStage)
                : 'rookie',
              timestamp: safeNonNegInt(m.timestamp, now),
              statSummary: clampStr(m.statSummary, 80, ''),
            }))
        : [];
      const rawRaid = isPlainObject(cs.weeklyRaid) ? cs.weeklyRaid : null;
      const cleanRaid = rawRaid
        ? {
            weekKey: clampStr(rawRaid.weekKey, 16, ''),
            bossSpeciesId: resolveValidSpeciesId(clampStr(rawRaid.bossSpeciesId, 64, 'diablomon')),
            remainingHp: safeNonNegInt(rawRaid.remainingHp, 5000),
            maxHp: Math.max(100, safeNonNegInt(rawRaid.maxHp, 5000)),
            totalDamage: safeNonNegInt(rawRaid.totalDamage, 0),
            bestRunDamage: safeNonNegInt(rawRaid.bestRunDamage, 0),
            attempts: safeNonNegInt(rawRaid.attempts, 0),
            clears: safeNonNegInt(rawRaid.clears, 0),
            claimedMilestones: Array.isArray(rawRaid.claimedMilestones)
              ? rawRaid.claimedMilestones
                  .filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
                  .slice(0, 8)
              : [],
          }
        : undefined;

      const cleanOwnedChips = Array.isArray(cs.ownedChips)
        ? (cs.ownedChips
            .filter((id): id is string => typeof id === 'string' && id.length > 0)
            .map((id) => id.slice(0, 32))
            .slice(0, 32) as DigiChipId[])
        : [];
      const cleanEquippedChips = Array.isArray(cs.equippedChips)
        ? (cs.equippedChips
            .filter((id): id is string => typeof id === 'string' && id.length > 0)
            .map((id) => id.slice(0, 32))
            .slice(0, 3) as DigiChipId[])
        : [];
      const cleanUnlockedTitles = Array.isArray(cs.unlockedTitles)
        ? (cs.unlockedTitles
            .filter((id): id is string => typeof id === 'string' && id.length > 0)
            .map((id) => id.slice(0, 32))
            .slice(0, 16) as TamerTitleId[])
        : [];
      const rawMastery = isPlainObject(cs.mastery) ? cs.mastery : null;
      const cleanElementWins: Record<string, number> = {};
      if (rawMastery && isPlainObject(rawMastery.elementWins)) {
        for (const [elKey, count] of Object.entries(rawMastery.elementWins).slice(0, 12)) {
          if (elKey) cleanElementWins[elKey.slice(0, 20)] = safeNonNegInt(count, 0);
        }
      }
      const cleanMastery = rawMastery
        ? {
            perfectCombos: safeNonNegInt(rawMastery.perfectCombos, 0),
            elementWins: cleanElementWins,
            dataDashBestScore: safeNonNegInt(rawMastery.dataDashBestScore, 0),
            dataDashRuns: safeNonNegInt(rawMastery.dataDashRuns, 0),
            plazaVisits: safeNonNegInt(rawMastery.plazaVisits, 0),
            ghostWins: safeNonNegInt(rawMastery.ghostWins, 0),
            assistStrikes: safeNonNegInt(rawMastery.assistStrikes, 0),
            claimedChallengeIds: Array.isArray(rawMastery.claimedChallengeIds)
              ? rawMastery.claimedChallengeIds
                  .filter((id): id is string => typeof id === 'string' && id.length > 0)
                  .map((id) => id.slice(0, 40))
                  .slice(0, 24)
              : [],
            ...(typeof rawMastery.rhythmBlitzBestScore === 'number'
              ? { rhythmBlitzBestScore: safeNonNegInt(rawMastery.rhythmBlitzBestScore, 0) }
              : {}),
            ...(typeof rawMastery.rhythmBlitzRuns === 'number'
              ? { rhythmBlitzRuns: safeNonNegInt(rawMastery.rhythmBlitzRuns, 0) }
              : {}),
            ...(typeof rawMastery.firewallBestScore === 'number'
              ? { firewallBestScore: safeNonNegInt(rawMastery.firewallBestScore, 0) }
              : {}),
            ...(typeof rawMastery.firewallRuns === 'number'
              ? { firewallRuns: safeNonNegInt(rawMastery.firewallRuns, 0) }
              : {}),
          }
        : undefined;

      const rawSpire = isPlainObject(cs.spireRecord) ? cs.spireRecord : null;
      const cleanSpire = rawSpire
        ? {
            bestFloor: safeNonNegInt(rawSpire.bestFloor, 0),
            totalFloorsCleared: safeNonNegInt(rawSpire.totalFloorsCleared, 0),
            runsCompleted: safeNonNegInt(rawSpire.runsCompleted, 0),
            ...(typeof rawSpire.lastRunAt === 'number'
              ? { lastRunAt: safeNonNegInt(rawSpire.lastRunAt, now) }
              : {}),
          }
        : undefined;

      const rawDigest = isPlainObject(cs.digest) ? cs.digest : null;
      const cleanDigest = rawDigest
        ? {
            ...(typeof rawDigest.lastOpenedDateKey === 'string'
              ? { lastOpenedDateKey: clampStr(rawDigest.lastOpenedDateKey, 16, '') }
              : {}),
            ...(VALID_WEATHERS.includes(rawDigest.lastSeenWeather as RoomWeatherTheme)
              ? { lastSeenWeather: rawDigest.lastSeenWeather as RoomWeatherTheme }
              : {}),
          }
        : undefined;

      const cleanMoveProficiency: Record<string, number> = {};
      if (isPlainObject(cs.moveProficiency)) {
        for (const [mId, count] of Object.entries(cs.moveProficiency).slice(0, 150)) {
          if (mId) cleanMoveProficiency[mId.slice(0, 48)] = clampInt(count, 0, 999, 0);
        }
      }

      const cleanOwnedScrolls: Record<string, number> = {};
      if (isPlainObject(cs.ownedSkillScrolls)) {
        for (const [sId, qty] of Object.entries(cs.ownedSkillScrolls).slice(0, 16)) {
          const cleanQty = clampInt(qty, 0, 99, 0);
          if (sId && cleanQty > 0) cleanOwnedScrolls[sId.slice(0, 48)] = cleanQty;
        }
      }

      const rawLegacy = isPlainObject(cs.legacySparks) ? cs.legacySparks : null;
      const cleanLegacy = rawLegacy
        ? {
            generation: clampInt(rawLegacy.generation, 1, 999, 1),
            ...(typeof rawLegacy.inheritedMoveId === 'string' && rawLegacy.inheritedMoveId.length > 0
              ? { inheritedMoveId: clampStr(rawLegacy.inheritedMoveId, 48, '') }
              : { inheritedMoveId: null }),
            bonusStatPct: clampInt(rawLegacy.bonusStatPct, 0, 20, 0),
            bonusExpPct: clampInt(rawLegacy.bonusExpPct, 0, 30, 0),
            ...(typeof rawLegacy.lastLegacyName === 'string' && rawLegacy.lastLegacyName.length > 0
              ? { lastLegacyName: clampStr(rawLegacy.lastLegacyName, 40, '') }
              : {}),
            ...(VALID_STAGES.includes(rawLegacy.lastLegacyStage as DigimonStage)
              ? { lastLegacyStage: rawLegacy.lastLegacyStage as DigimonStage }
              : {}),
          }
        : undefined;

      sanitized.companionSystems = {
        ...(typeof cs.assistPartnerSpeciesId === 'string' && cs.assistPartnerSpeciesId.length > 0
          ? { assistPartnerSpeciesId: resolveValidSpeciesId(clampStr(cs.assistPartnerSpeciesId, 64, '')) }
          : { assistPartnerSpeciesId: null }),
        farmExpeditions: cleanExps,
        totalFarmClaims: safeNonNegInt(cs.totalFarmClaims, 0),
        ...(cleanRaid ? { weeklyRaid: cleanRaid } : {}),
        digiMemories: cleanMemories,
        ownedChips: cleanOwnedChips,
        equippedChips: cleanEquippedChips,
        unlockedTitles: cleanUnlockedTitles,
        ...(typeof cs.equippedTitle === 'string' && cs.equippedTitle.length > 0
          ? { equippedTitle: clampStr(cs.equippedTitle, 32, '') as TamerTitleId }
          : { equippedTitle: null }),
        ...(cleanMastery ? { mastery: cleanMastery } : {}),
        ...(cleanSpire ? { spireRecord: cleanSpire } : {}),
        ...(cleanDigest ? { digest: cleanDigest } : {}),
        dataShards: safeNonNegInt(cs.dataShards, 0),
        bossCores: safeNonNegInt(cs.bossCores, 0),
        grandPrixTitlesWon: safeNonNegInt(cs.grandPrixTitlesWon, 0),
        grandPrixBestRound: safeNonNegInt(cs.grandPrixBestRound, 0),
        moveProficiency: cleanMoveProficiency,
        ownedSkillScrolls: cleanOwnedScrolls,
        ...(cleanLegacy ? { legacySparks: cleanLegacy } : {}),
        trialsCleared: safeNonNegInt(cs.trialsCleared, 0),
        bestTrialMult: clampNum(cs.bestTrialMult, 1, 10, 1),
        ...(typeof cs.lastWeatherCrystalAt === 'number'
          ? { lastWeatherCrystalAt: safeNonNegInt(cs.lastWeatherCrystalAt, 0) }
          : {}),
        ...(typeof cs.shellThemeId === 'string' && cs.shellThemeId.length > 0
          ? { shellThemeId: clampStr(cs.shellThemeId, 32, 'brick-red') }
          : {}),
        ...(typeof cs.lcdThemeId === 'string' && cs.lcdThemeId.length > 0
          ? { lcdThemeId: clampStr(cs.lcdThemeId, 32, 'dm-color-brick') }
          : {}),
        hallOfFame: Array.isArray(cs.hallOfFame)
          ? cs.hallOfFame
              .filter(isPlainObject)
              .slice(0, 24)
              .map((h): HallOfFameEntry => {
                const rawStats = isPlainObject(h.stats) ? h.stats : {};
                return {
                  id: clampStr(h.id, 64, `hof-${now}`),
                  generation: clampInt(h.generation, 1, 999, 1),
                  speciesId: resolveValidSpeciesId(clampStr(h.speciesId, 64, 'agumon')),
                  digimonName: clampStr(h.digimonName, 40, 'Partner'),
                  stage: VALID_STAGES.includes(h.stage as DigimonStage)
                    ? (h.stage as DigimonStage)
                    : 'rookie',
                  crest: clampStr(h.crest, 24, 'courage') as CrestType,
                  element: clampStr(h.element, 20, 'neutral') as AttackElement,
                  wins: safeNonNegInt(h.wins, 0),
                  losses: safeNonNegInt(h.losses, 0),
                  trainingCount: safeNonNegInt(h.trainingCount, 0),
                  stats: {
                    maxHp: clampInt(rawStats.maxHp, 10, 99999, 100),
                    maxMp: clampInt(rawStats.maxMp, 10, 9999, 50),
                    offense: clampInt(rawStats.offense, 1, 9999, 20),
                    defense: clampInt(rawStats.defense, 1, 9999, 20),
                    speed: clampInt(rawStats.speed, 1, 9999, 20),
                    brains: clampInt(rawStats.brains, 1, 9999, 20),
                  },
                  equippedAttackIds: Array.isArray(h.equippedAttackIds)
                    ? h.equippedAttackIds
                        .filter((id): id is string => typeof id === 'string' && id.length > 0)
                        .map((id) => id.slice(0, 48))
                        .slice(0, 5)
                    : [],
                  retiredAt: safeNonNegInt(h.retiredAt, now),
                  ...(typeof h.legacyNote === 'string' && h.legacyNote.length > 0
                    ? { legacyNote: clampStr(h.legacyNote, 96, '') }
                    : {}),
                };
              })
          : [],
        hardwareMods: (() => {
          const out: Partial<Record<HardwareModId, number>> = {};
          if (isPlainObject(cs.hardwareMods)) {
            const validMods: HardwareModId[] = [
              'battle_scanner',
              'vitality_coil',
              'lucky_extractor',
              'training_overdrive',
            ];
            for (const mId of validMods) {
              if (typeof cs.hardwareMods[mId] === 'number') {
                out[mId] = clampInt(cs.hardwareMods[mId], 0, 3, 0);
              }
            }
          }
          return out;
        })(),
        ...(isPlainObject(cs.wantedContracts)
          ? {
              wantedContracts: {
                dateKey: clampStr(cs.wantedContracts.dateKey, 16, ''),
                contracts: Array.isArray(cs.wantedContracts.contracts)
                  ? cs.wantedContracts.contracts
                      .filter(isPlainObject)
                      .slice(0, 3)
                      .map((c): WantedContractEntry => ({
                        id: clampStr(c.id, 48, 'wc'),
                        condition: clampStr(c.condition, 32, 'slay_virus') as WantedContractCondition,
                        title: clampStr(c.title, 64, 'Wanted Bounty'),
                        description: clampStr(c.description, 160, ''),
                        targetSpeciesId: resolveValidSpeciesId(clampStr(c.targetSpeciesId, 64, 'devimon')),
                        target: Math.max(1, clampInt(c.target, 1, 50, 1)),
                        progress: clampInt(c.progress, 0, 50, 0),
                        claimed: Boolean(c.claimed),
                        rewardBits: safeNonNegInt(c.rewardBits, 50),
                        rewardShards: safeNonNegInt(c.rewardShards, 2),
                        rewardCores: safeNonNegInt(c.rewardCores, 0),
                        ...(c.rewardItem === 'recovery_large' || c.rewardItem === 'recovery_max'
                          ? {
                              rewardItem: c.rewardItem,
                              rewardItemQty: Math.max(1, clampInt(c.rewardItemQty, 1, 10, 1)),
                            }
                          : {}),
                        rankLabel:
                          c.rankLabel === 'S-RANK' || c.rankLabel === 'A-RANK' ? c.rankLabel : 'B-RANK',
                      }))
                  : [],
              },
            }
          : {}),
        unlockedAuras: Array.isArray(cs.unlockedAuras)
          ? (cs.unlockedAuras
              .filter((a): a is string => typeof a === 'string' && a.length > 0)
              .map((a) => a.slice(0, 32))
              .slice(0, 12) as PartnerAuraId[])
          : ['none'],
        ...(typeof cs.equippedAura === 'string' && cs.equippedAura.length > 0
          ? { equippedAura: clampStr(cs.equippedAura, 32, 'none') as PartnerAuraId }
          : { equippedAura: 'none' as PartnerAuraId }),
        ...(isPlainObject(cs.partnerWish)
          ? {
              partnerWish: {
                id: clampStr(cs.partnerWish.id, 48, 'wish'),
                dateKey: clampStr(cs.partnerWish.dateKey, 16, ''),
                kind: clampStr(cs.partnerWish.kind, 32, 'win_battle') as PartnerWishKind,
                title: clampStr(cs.partnerWish.title, 64, 'Partner Wish'),
                promptText: clampStr(cs.partnerWish.promptText, 160, ''),
                target: Math.max(1, clampInt(cs.partnerWish.target, 1, 20, 1)),
                progress: clampInt(cs.partnerWish.progress, 0, 20, 0),
                claimed: Boolean(cs.partnerWish.claimed),
                rerollsUsedToday: clampInt(cs.partnerWish.rerollsUsedToday, 0, 3, 0),
                ...(typeof cs.partnerWish.targetStatKey === 'string'
                  ? { targetStatKey: clampStr(cs.partnerWish.targetStatKey, 16, 'offense') as TrainingStatKey }
                  : {}),
                ...(VALID_WEATHERS.includes(cs.partnerWish.targetWeather as RoomWeatherTheme)
                  ? { targetWeather: cs.partnerWish.targetWeather as RoomWeatherTheme }
                  : {}),
              } as PartnerWishState,
            }
          : {}),
        ...(isPlainObject(cs.blackMarketPurchased)
          ? {
              blackMarketPurchased: {
                dateKey: clampStr(cs.blackMarketPurchased.dateKey, 16, ''),
                purchasedOfferIds: Array.isArray(cs.blackMarketPurchased.purchasedOfferIds)
                  ? cs.blackMarketPurchased.purchasedOfferIds
                      .filter((id): id is string => typeof id === 'string' && id.length > 0)
                      .map((id) => id.slice(0, 48))
                      .slice(0, 10)
                  : [],
              },
            }
          : {}),
        ...(isPlainObject(cs.activeMealBuff)
          ? {
              activeMealBuff: {
                recipeId: clampStr(cs.activeMealBuff.recipeId, 32, 'titan_bento') as BentoRecipeId,
                label: clampStr(cs.activeMealBuff.label, 48, 'Bento Buff'),
                atkBonusPct: clampInt(cs.activeMealBuff.atkBonusPct, 0, 50, 0),
                defBonusPct: clampInt(cs.activeMealBuff.defBonusPct, 0, 50, 0),
                battlesRemaining: clampInt(cs.activeMealBuff.battlesRemaining, 0, 10, 0),
              },
            }
          : {}),
        ...(isPlainObject(cs.raisingStats)
          ? {
              raisingStats: {
                mealsFed: safeNonNegInt(cs.raisingStats.mealsFed, 0),
                cleanUps: safeNonNegInt(cs.raisingStats.cleanUps, 0),
                nightCareActions: safeNonNegInt(cs.raisingStats.nightCareActions, 0),
                trainingDrills: safeNonNegInt(cs.raisingStats.trainingDrills, 0),
                colosseumWins: safeNonNegInt(cs.raisingStats.colosseumWins, 0),
                kitchenCooked: safeNonNegInt(cs.raisingStats.kitchenCooked, 0),
                firewallClears: safeNonNegInt(cs.raisingStats.firewallClears, 0),
              },
            }
          : {}),
        scrapbookCards: Array.isArray(cs.scrapbookCards)
          ? cs.scrapbookCards
              .filter(isPlainObject)
              .slice(0, 12)
              .map((card): ScrapbookCardEntry => {
                const rawStats = isPlainObject(card.stats) ? card.stats : {};
                return {
                  id: clampStr(card.id, 64, `snap-${now}`),
                  speciesId: resolveValidSpeciesId(clampStr(card.speciesId, 64, 'agumon')),
                  digimonName: clampStr(card.digimonName, 40, 'Partner'),
                  stage: VALID_STAGES.includes(card.stage as DigimonStage)
                    ? (card.stage as DigimonStage)
                    : 'rookie',
                  crest: clampStr(card.crest, 24, 'courage') as CrestType,
                  element: clampStr(card.element, 20, 'neutral') as AttackElement,
                  auraId: clampStr(card.auraId, 32, 'none') as PartnerAuraId,
                  roomTheme: clampStr(card.roomTheme, 64, 'file-island'),
                  weather: VALID_WEATHERS.includes(card.weather as RoomWeatherTheme)
                    ? (card.weather as RoomWeatherTheme)
                    : 'sunny',
                  tamerName: clampStr(card.tamerName, 40, 'Digidestined'),
                  tamerTitle: clampStr(card.tamerTitle, 40, 'Digital Rookie'),
                  ...(typeof card.quirkLabel === 'string' && card.quirkLabel.length > 0
                    ? { quirkLabel: clampStr(card.quirkLabel, 40, '') }
                    : {}),
                  title: clampStr(card.title, 60, 'Room Snapshot'),
                  caption: clampStr(card.caption, 100, ''),
                  stats: {
                    maxHp: clampInt(rawStats.maxHp, 10, 99999, 100),
                    maxMp: clampInt(rawStats.maxMp, 10, 9999, 50),
                    offense: clampInt(rawStats.offense, 1, 9999, 20),
                    defense: clampInt(rawStats.defense, 1, 9999, 20),
                    speed: clampInt(rawStats.speed, 1, 9999, 20),
                    brains: clampInt(rawStats.brains, 1, 9999, 20),
                  },
                  furnitureCount: clampInt(card.furnitureCount, 0, 60, 0),
                  timestamp: safeNonNegInt(card.timestamp, now),
                };
              })
          : [],
        ...(isPlainObject(cs.virusOutbreak)
          ? {
              virusOutbreak: {
                id: clampStr(cs.virusOutbreak.id, 64, `outbreak-${now}`),
                title: clampStr(cs.virusOutbreak.title, 64, 'Virus Outbreak'),
                bossSpeciesId: resolveValidSpeciesId(clampStr(cs.virusOutbreak.bossSpeciesId, 64, 'devimon')),
                tierLabel: cs.virusOutbreak.tierLabel === 'OMEGA ALERT' ? 'OMEGA ALERT' : 'CODE RED',
                element: clampStr(cs.virusOutbreak.element, 20, 'dark') as AttackElement,
                spawnedAt: safeNonNegInt(cs.virusOutbreak.spawnedAt, now),
                expiresAt: safeNonNegInt(cs.virusOutbreak.expiresAt, now + 2700000),
                defeated: Boolean(cs.virusOutbreak.defeated),
                rewardBits: safeNonNegInt(cs.virusOutbreak.rewardBits, 120),
                rewardShards: safeNonNegInt(cs.virusOutbreak.rewardShards, 4),
                rewardCores: safeNonNegInt(cs.virusOutbreak.rewardCores, 1),
                nextSpawnAt: safeNonNegInt(cs.virusOutbreak.nextSpawnAt, now + 10800000),
              },
            }
          : {}),
        ...(isPlainObject(cs.overclockState)
          ? {
              overclockState: {
                activeBattles: clampInt(cs.overclockState.activeBattles, 0, 20, 0),
                atkPct: clampInt(cs.overclockState.atkPct, 0, 50, 18),
                defPct: clampInt(cs.overclockState.defPct, 0, 50, 15),
                spdPct: clampInt(cs.overclockState.spdPct, 0, 50, 16),
                multiHitPct: clampInt(cs.overclockState.multiHitPct, 0, 100, 32),
                triggeredCount: safeNonNegInt(cs.overclockState.triggeredCount, 0),
              },
            }
          : {}),
        crestMasteryNodes: Array.isArray(cs.crestMasteryNodes)
          ? (cs.crestMasteryNodes
              .filter((id): id is string => typeof id === 'string' && id.length > 0)
              .map((id) => id.slice(0, 32))
              .slice(0, 10) as CrestMasteryNodeId[])
          : [],
        assistStance:
          cs.assistStance === 'medic' ||
          cs.assistStance === 'aegis' ||
          cs.assistStance === 'breaker'
            ? (cs.assistStance as AssistStanceId)
            : 'vanguard',
        assistAffinity: (() => {
          const out: Record<string, number> = {};
          if (isPlainObject(cs.assistAffinity)) {
            for (const [spId, xp] of Object.entries(cs.assistAffinity).slice(0, 24)) {
              const cleanVal = safeNonNegInt(xp, 0);
              if (spId && cleanVal > 0) out[spId.slice(0, 64)] = Math.min(999, cleanVal);
            }
          }
          return out;
        })(),
        activeBattleDirectives: Array.isArray(cs.activeBattleDirectives)
          ? (cs.activeBattleDirectives
              .filter(
                (id): id is BattleDirectiveId =>
                  id === 'no_recovery' || id === 'glass_cannon' || id === 'hyper_blitz'
              )
              .slice(0, 3))
          : [],
        ...(isPlainObject(cs.fishingRecord)
          ? {
              fishingRecord: {
                bestScore: safeNonNegInt(cs.fishingRecord.bestScore, 0),
                totalCatches: safeNonNegInt(cs.fishingRecord.totalCatches, 0),
                rareCatches: safeNonNegInt(cs.fishingRecord.rareCatches, 0),
                ...(typeof cs.fishingRecord.unlockedSecretBento === 'boolean'
                  ? { unlockedSecretBento: cs.fishingRecord.unlockedSecretBento }
                  : {}),
              },
            }
          : {}),
        ...(isPlainObject(cs.bedtimePostcard)
          ? {
              bedtimePostcard: {
                id: clampStr(cs.bedtimePostcard.id, 64, `post-${now}`),
                dateKey: clampStr(cs.bedtimePostcard.dateKey, 16, ''),
                headline: clampStr(cs.bedtimePostcard.headline, 80, 'Evening Postcard'),
                body: clampStr(cs.bedtimePostcard.body, 280, ''),
                options: Array.isArray(cs.bedtimePostcard.options)
                  ? cs.bedtimePostcard.options
                      .filter(isPlainObject)
                      .slice(0, 3)
                      .map((opt, idx): PartnerPostcardOption => ({
                        id: clampStr(opt.id, 32, `opt-${idx}`),
                        label: clampStr(opt.label, 48, 'Reply'),
                        replyLine: clampStr(opt.replyLine, 140, 'Thank you!'),
                      }))
                  : [],
                ...(typeof cs.bedtimePostcard.repliedOptionId === 'string' &&
                cs.bedtimePostcard.repliedOptionId.length > 0
                  ? { repliedOptionId: clampStr(cs.bedtimePostcard.repliedOptionId, 32, '') }
                  : { repliedOptionId: null }),
                generatedAt: safeNonNegInt(cs.bedtimePostcard.generatedAt, now),
              },
            }
          : {}),
        relicTemperLevels: (() => {
          const out: Record<string, number> = {};
          if (isPlainObject(cs.relicTemperLevels)) {
            for (const [k, v] of Object.entries(cs.relicTemperLevels).slice(0, 12)) {
              const lvl = clampInt(v, 0, 5, 0);
              if (k && lvl > 0) out[k.slice(0, 48)] = lvl;
            }
          }
          return out;
        })(),
        jukeboxTrackId:
          cs.jukeboxTrackId === 'dojo_beat' ||
          cs.jukeboxTrackId === 'starlight_lullaby' ||
          cs.jukeboxTrackId === 'arcade_rush' ||
          cs.jukeboxTrackId === 'boss_synth'
            ? (cs.jukeboxTrackId as JukeboxTrackId)
            : null,
        ...(isPlainObject(cs.excavationRecord)
          ? {
              excavationRecord: {
                runsCompleted: safeNonNegInt(cs.excavationRecord.runsCompleted, 0),
                bestScore: safeNonNegInt(cs.excavationRecord.bestScore, 0),
                cachesFound: safeNonNegInt(cs.excavationRecord.cachesFound, 0),
                rareRelicsFound: safeNonNegInt(cs.excavationRecord.rareRelicsFound, 0),
              },
            }
          : {}),
        battleHighlights: Array.isArray(cs.battleHighlights)
          ? cs.battleHighlights
              .filter(isPlainObject)
              .slice(0, 5)
              .map((h, idx): BattleHighlightEntry => {
                const mode =
                  h.mode === 'adventure' || h.mode === 'raid' || h.mode === 'spire'
                    ? h.mode
                    : 'colosseum';
                const stage: DigimonStage =
                  h.stage === 'fresh' ||
                  h.stage === 'in-training' ||
                  h.stage === 'rookie' ||
                  h.stage === 'champion' ||
                  h.stage === 'ultimate' ||
                  h.stage === 'mega'
                    ? h.stage
                    : 'rookie';
                return {
                  id: clampStr(h.id, 64, `hl-${now}-${idx}`),
                  title: clampStr(h.title, 80, 'Clutch Victory'),
                  mode,
                  opponentName: clampStr(h.opponentName, 64, 'Rival'),
                  ...(typeof h.opponentSpeciesId === 'string' && h.opponentSpeciesId.length > 0
                    ? { opponentSpeciesId: clampStr(h.opponentSpeciesId, 64, '') }
                    : {}),
                  partnerName: clampStr(h.partnerName, 64, 'Partner'),
                  speciesId: resolveValidSpeciesId(
                    typeof h.speciesId === 'string' ? h.speciesId : 'agumon'
                  ),
                  stage,
                  dramaScore: clampInt(h.dramaScore, 0, 500, 10),
                  tags: Array.isArray(h.tags)
                    ? h.tags
                        .filter((t): t is string => typeof t === 'string' && t.length > 0)
                        .map((t) => clampStr(t, 32, ''))
                        .slice(0, 4)
                    : [],
                  summary: clampStr(h.summary, 180, 'Memorable battle finish.'),
                  maxHit: safeNonNegInt(h.maxHit, 0),
                  lowestHpPct: clampInt(h.lowestHpPct, 0, 100, 100),
                  timestamp: safeNonNegInt(h.timestamp, now),
                };
              })
          : [],
        napTargetEnergy:
          typeof cs.napTargetEnergy === 'number' && Number.isFinite(cs.napTargetEnergy)
            ? clampInt(cs.napTargetEnergy, 1, 100, 40)
            : null,
      };
    } else {
      delete sanitized.companionSystems;
    }
  }

  return stripUndefinedDeep(sanitized);
}

export function sanitizePreferencesForCloud(prefs: CloudPreferences): CloudPreferences {
  const dayNightPref: DayNightPreference =
    prefs.dayNightPref === 'day' || prefs.dayNightPref === 'night' ? prefs.dayNightPref : 'auto';
  return {
    dayNightPref,
    savedDaytimeTheme: clampStr(prefs.savedDaytimeTheme || loadSavedDaytimeTheme(), 64, 'file-island') || 'file-island',
    alertsEnabled: Boolean(prefs.alertsEnabled),
    battleSfxEnabled: Boolean(prefs.battleSfxEnabled),
  };
}

export function hydrateCloudPetToLocal(rawPet: Partial<PetState>, isNightMode: boolean): PetState {
  const validSpeciesId = resolveValidSpeciesId(rawPet.currentSpeciesId);
  const resolvedSpecies = DIGIMON_DATABASE[validSpeciesId];
  const seedUnlocked = [
    ...(Array.isArray(rawPet.unlockedSpeciesIds) ? rawPet.unlockedSpeciesIds : []),
    ...(rawPet.stage && rawPet.stage !== 'egg' ? [validSpeciesId] : []),
  ];
  const unlockedSpeciesIds = saveUnlockedSpeciesIds(loadUnlockedSpeciesIds(seedUnlocked));
  const syncedTheme = syncRoomThemeForLightCycle(
    rawPet.activeRoomTheme || 'file-island',
    isNightMode
  );
  const now = Date.now();
  return {
    eggId: 'egg-courage',
    nickname: '',
    playerName: '',
    birthTimestamp: now,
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
    trainingCount: 0,
    stageBattlesWon: rawPet.battlesWon ?? 0,
    stageBattlesTotal: rawPet.battlesTotal ?? 0,
    stageTrainingCount: rawPet.trainingCount ?? 0,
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
    placedFurniture: [],
    lastCareCheck: now,
    adventureClearedWave: {},
    battleExp: 0,
    evolutionLocked: false,
    isDead: false,
    neglectTicks: 0,
    unlockedCharms: ['crest'],
    equippedCharm: 'crest',
    rivalRecords: {},
    capsuleSpins: 0,
    ...rawPet,
    currentHp: typeof rawPet.currentHp === 'number' ? Math.max(0, Math.round(rawPet.currentHp)) : undefined,
    lastHpRegenAt: rawPet.lastHpRegenAt || rawPet.lastCareCheck || now,
    lifetimeBattlesWon: Math.max(rawPet.lifetimeBattlesWon ?? 0, rawPet.battlesWon ?? 0),
    battleHistory: Array.isArray(rawPet.battleHistory) ? rawPet.battleHistory.slice(0, 10) : [],
    currentWinStreak: typeof rawPet.currentWinStreak === 'number' ? Math.max(0, rawPet.currentWinStreak) : 0,
    activeRoomTheme: syncedTheme,
    roomWeather: normalizeRoomWeather(rawPet.roomWeather),
    lastWeatherHappinessAt: rawPet.lastWeatherHappinessAt || rawPet.lastCareCheck || now,
    stageEnteredAt: rawPet.stageEnteredAt || now,
    lastHungerDropAt: rawPet.lastHungerDropAt || rawPet.lastCareCheck || now,
    lastPoopAt: rawPet.lastPoopAt || rawPet.lastCareCheck || now,
    stage:
      rawPet.stage === 'egg'
        ? 'egg'
        : resolvedSpecies?.stage ||
          (rawPet.stage && VALID_STAGES.includes(rawPet.stage) ? rawPet.stage : 'egg'),
    currentSpeciesId: validSpeciesId,
    unlockedSpeciesIds,
  };
}

export function isStarterUntouchedPet(pet: PetState, unlockedSpeciesIds: string[]): boolean {
  const uniqueUnlocked = new Set([
    ...(unlockedSpeciesIds || []),
    ...(pet.unlockedSpeciesIds || []),
  ]);
  return (
    pet.stage === 'egg' &&
    !pet.nickname?.trim() &&
    !pet.playerName?.trim() &&
    (pet.battlesTotal ?? 0) === 0 &&
    (pet.trainingCount ?? 0) === 0 &&
    (pet.digiBits ?? 0) <= 150 &&
    uniqueUnlocked.size === 0 &&
    (pet.placedFurniture?.length ?? 0) <= 2 &&
    !pet.isDead
  );
}

export function areSavesEquivalent(localPet: PetState, cloudPet: PetState): boolean {
  return (
    localPet.birthTimestamp === cloudPet.birthTimestamp &&
    localPet.currentSpeciesId === cloudPet.currentSpeciesId &&
    localPet.stage === cloudPet.stage &&
    localPet.digiBits === cloudPet.digiBits &&
    localPet.battlesTotal === cloudPet.battlesTotal &&
    localPet.trainingCount === cloudPet.trainingCount &&
    (localPet.nickname || '') === (cloudPet.nickname || '')
  );
}

export function getLastSyncedMeta(): { uid: string | null; clientUpdatedAt: number } {
  try {
    const uid = localStorage.getItem(LAST_CLOUD_UID_KEY);
    const ts = parseInt(localStorage.getItem(LAST_CLOUD_SYNC_AT_KEY) || '0', 10);
    return { uid, clientUpdatedAt: Number.isFinite(ts) ? ts : 0 };
  } catch {
    return { uid: null, clientUpdatedAt: 0 };
  }
}

export function setLastSyncedMeta(uid: string, clientUpdatedAt: number): void {
  try {
    localStorage.setItem(LAST_CLOUD_UID_KEY, uid);
    localStorage.setItem(LAST_CLOUD_SYNC_AT_KEY, String(clientUpdatedAt));
  } catch {}
}

export function formatCloudErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('Quota exceeded')) {
    return 'Cloud save daily free-tier quota reached. Your progress remains safely saved locally and cloud quota resets tomorrow.';
  }
  if (raw.includes('auth/bridge-cancelled')) {
    return 'Google sign-in was cancelled.';
  }
  if (raw.includes('auth/bridge-timeout')) {
    return 'Google sign-in timed out before returning from Chrome. Please tap Continue with Google again.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing login.';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'Browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (raw.includes('auth/cancelled-popup-request')) {
    return 'Previous sign-in request was cancelled. Please tap Sign in with Google again.';
  }
  if (raw.includes('auth/unauthorized-domain') || raw.includes('auth/bad-request')) {
    return 'This app origin is not authorized for direct Google popup login. Please update your app or open from the main DigiPet URL.';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'Network unavailable. Check your internet connection and try again.';
  }
  if (raw.includes('Missing or insufficient permissions') || raw.includes('permission-denied')) {
    let opTag = '';
    let diagTag = '';
    if (raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw) as {
          error?: string;
          operationType?: string;
          path?: string | null;
          authInfo?: { emailVerified?: boolean | null; userId?: string | null };
        };
        if (parsed.authInfo?.emailVerified === false) {
          return 'Cloud permissions error: your Google account email is not verified.';
        }
        if (parsed.operationType || parsed.path) {
          opTag = ` (${parsed.operationType || 'write'}: ${parsed.path || 'cloud'})`;
        }
        if (parsed.error && parsed.error.includes('[')) {
          const idx = parsed.error.indexOf('[');
          diagTag = ` ${parsed.error.slice(idx)}`;
        }
      } catch {}
    }
    if (auth.currentUser && auth.currentUser.emailVerified === false) {
      return 'Cloud permissions error: your Google account email is not verified.';
    }
    return `Cloud permissions error while saving${opTag}${diagTag}. Tap Save Now to retry, or sign out and back in if the issue persists.`;
  }
  if (raw.includes('not-found') || raw.includes('No document to update')) {
    return 'Cloud save entry was missing. Tap Save Now to recreate your cloud backup.';
  }
  if (raw.includes('unavailable') || raw.includes('offline') || raw.includes('Failed to get document')) {
    return 'Cloud Save is currently unreachable or offline. Your progress is saved locally and will sync when connected.';
  }
  return 'Unable to reach Google Cloud Save right now. Your progress is still saved on this device.';
}

function generateRandomStateHex(): string {
  const bytes = new Uint8Array(24);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function resolveAuthBridgeOrigin(): Promise<string> {
  const candidates: string[] = [];
  const custom = getCustomUpdateUrl();
  if (custom && /^https?:\/\//i.test(custom)) {
    try {
      const parsed = new URL(custom);
      if (!parsed.hostname.includes('localhost') && !parsed.hostname.includes('127.0.0.1')) {
        candidates.push(parsed.origin);
      }
    } catch {}
  }

  // Prefer live/updated hosts that genuinely respond with { bridge: true }.
  // Never blindly fall back to an older deployment that lacks /api/auth-bridge/ping.
  for (const host of [CLOUD_RUN_PUBLIC_URL, DEFAULT_SHARED_URL, DEFAULT_PRODUCTION_URL]) {
    if (host && !candidates.includes(host)) {
      candidates.push(host);
    }
  }

  const probeResults = await Promise.all(
    candidates.map(async (origin) => {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 1800);
      try {
        const res = await fetch(`${origin}/api/auth-bridge/ping`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });
        if (res.ok) {
          const json = await res.json().catch(() => null);
          if (json && json.ok && json.bridge) {
            return origin;
          }
        }
      } catch {
        // Host unavailable or stale
      } finally {
        window.clearTimeout(timer);
      }
      return null;
    })
  );

  const verifiedHost = probeResults.find((origin): origin is string => Boolean(origin));
  return verifiedHost || DEFAULT_PRODUCTION_URL;
}

function parseCallbackHash(callbackUrl: string): {
  state?: string;
  idToken?: string;
  accessToken?: string;
  error?: string;
} | null {
  if (!callbackUrl || !callbackUrl.includes('auth-callback')) return null;
  try {
    const hashIdx = callbackUrl.indexOf('#');
    const queryIdx = callbackUrl.indexOf('?');
    const rawParams =
      hashIdx !== -1
        ? callbackUrl.slice(hashIdx + 1)
        : queryIdx !== -1
        ? callbackUrl.slice(queryIdx + 1)
        : '';
    const params = new URLSearchParams(rawParams);
    return {
      state: params.get('state') || undefined,
      idToken: params.get('idToken') || undefined,
      accessToken: params.get('accessToken') || undefined,
      error: params.get('error') || undefined,
    };
  } catch {
    return null;
  }
}

let activeNativeCancel: (() => void) | null = null;

export function cancelPendingGoogleSignIn(): void {
  if (activeNativeCancel) {
    activeNativeCancel();
    activeNativeCancel = null;
  }
}

async function signInViaNativeAndroidBridge(): Promise<User> {
  if (activeNativeCancel) {
    activeNativeCancel();
    activeNativeCancel = null;
  }

  const state = generateRandomStateHex();
  const bridgeOrigin = await resolveAuthBridgeOrigin();
  const bridgeUrl = `${bridgeOrigin}/auth-bridge?authBridge=1&mode=android&state=${encodeURIComponent(state)}`;

  const payload = await new Promise<{ idToken?: string; accessToken?: string }>((resolve, reject) => {
    let settled = false;
    let listener: PluginListenerHandle | null = null;
    let pollTimer: number | null = null;
    let timeoutTimer: number | null = null;

    const cleanup = () => {
      if (pollTimer !== null) window.clearInterval(pollTimer);
      if (timeoutTimer !== null) window.clearTimeout(timeoutTimer);
      document.removeEventListener('visibilitychange', onResumeCheck);
      window.removeEventListener('focus', onResumeCheck);
      if (listener) {
        void listener.remove().catch(() => {});
        listener = null;
      }
      if (activeNativeCancel === cancelFn) {
        activeNativeCancel = null;
      }
    };

    const finishResolve = (idToken?: string, accessToken?: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({ idToken, accessToken });
    };

    const finishReject = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const cancelFn = () => finishReject(new Error('auth/bridge-cancelled'));
    activeNativeCancel = cancelFn;

    const handleCallbackUrl = (url: string) => {
      const parsed = parseCallbackHash(url);
      if (!parsed) return;
      if (parsed.state && parsed.state !== state) return;
      if (parsed.error) {
        finishReject(new Error(parsed.error));
        return;
      }
      if (parsed.idToken || parsed.accessToken) {
        finishResolve(parsed.idToken, parsed.accessToken);
      }
    };

    const checkPendingAndPoll = async () => {
      if (settled) return;
      try {
        const pending = await AppUpdatePlugin.consumeAuthCallback();
        if (pending?.url) {
          handleCallbackUrl(pending.url);
          if (settled) return;
        }
      } catch {}

      try {
        const res = await fetch(
          `${bridgeOrigin}/api/auth-bridge/poll?state=${encodeURIComponent(state)}`,
          { method: 'GET', cache: 'no-store' }
        );
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data && data.ok && data.pending === false) {
            if (data.error) {
              finishReject(new Error(String(data.error)));
              return;
            }
            if (data.idToken || data.accessToken) {
              finishResolve(data.idToken || undefined, data.accessToken || undefined);
            }
          }
        }
      } catch {}
    };

    const onResumeCheck = () => {
      if (document.visibilityState === 'visible') {
        void checkPendingAndPoll();
      }
    };

    void (async () => {
      try {
        listener = await AppUpdatePlugin.addListener('authCallback', (evt) => {
          if (evt?.url) {
            handleCallbackUrl(evt.url);
          }
        });
      } catch {}

      document.addEventListener('visibilitychange', onResumeCheck);
      window.addEventListener('focus', onResumeCheck);
      pollTimer = window.setInterval(() => {
        void checkPendingAndPoll();
      }, 1800);
      timeoutTimer = window.setTimeout(() => {
        finishReject(new Error('auth/bridge-timeout'));
      }, 180000);

      try {
        await AppUpdatePlugin.openExternalUrl({ url: bridgeUrl });
      } catch (err) {
        finishReject(err instanceof Error ? err : new Error(String(err)));
      }
    })();
  });

  const credential = GoogleAuthProvider.credential(
    payload.idToken || null,
    payload.accessToken || null
  );
  const userCred = await signInWithCredential(auth, credential);
  return userCred.user;
}

async function signInViaLocalhostPopupBridge(): Promise<User> {
  const state = generateRandomStateHex();
  const bridgeOrigin = await resolveAuthBridgeOrigin();
  const bridgeUrl = `${bridgeOrigin}/auth-bridge?authBridge=1&mode=popup&state=${encodeURIComponent(state)}&origin=${encodeURIComponent(window.location.origin)}`;

  const popup = window.open(bridgeUrl, 'digipet_google_auth', 'width=480,height=640');
  if (!popup) {
    throw new Error('auth/popup-blocked');
  }

  const payload = await new Promise<{ idToken?: string; accessToken?: string }>((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(closedPoll);
      window.clearTimeout(timeoutTimer);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== bridgeOrigin) return;
      const msg = event.data;
      if (!msg || msg.type !== 'digipet_auth_bridge' || msg.state !== state) return;
      settled = true;
      cleanup();
      resolve({ idToken: msg.idToken || undefined, accessToken: msg.accessToken || undefined });
    };

    const closedPoll = window.setInterval(() => {
      if (popup.closed && !settled) {
        settled = true;
        cleanup();
        reject(new Error('auth/popup-closed-by-user'));
      }
    }, 500);

    const timeoutTimer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error('auth/bridge-timeout'));
      }
    }, 180000);

    window.addEventListener('message', onMessage);
  });

  const credential = GoogleAuthProvider.credential(
    payload.idToken || null,
    payload.accessToken || null
  );
  const userCred = await signInWithCredential(auth, credential);
  return userCred.user;
}

export async function consumeWebRedirectSignIn(): Promise<User | null> {
  if (Capacitor.isNativePlatform()) return null;
  try {
    const res = await getRedirectResult(auth);
    return res?.user || null;
  } catch {
    return null;
  }
}

function isInsideCrossOriginFrame(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function isExternalHtmlHost(): boolean {
  if (typeof window === 'undefined') return false;
  if (isAssetPackEnabled()) return true;
  const proto = window.location.protocol;
  if (proto === 'file:' || proto === 'blob:' || proto === 'data:') return true;
  const hostname = window.location.hostname.toLowerCase();
  if (
    hostname.endsWith('.itch.zone') ||
    hostname.endsWith('.itch.io') ||
    hostname.endsWith('.github.io') ||
    hostname.endsWith('.netlify.app') ||
    hostname.endsWith('.pages.dev') ||
    hostname.endsWith('.neocities.org') ||
    hostname.endsWith('.newgrounds.com') ||
    hostname.endsWith('.gamejolt.com')
  ) {
    return true;
  }
  return false;
}

async function signInViaExternalWebBridge(): Promise<User> {
  if (activeNativeCancel) {
    activeNativeCancel();
    activeNativeCancel = null;
  }

  // Open popup synchronously during the click gesture so itch.io / browsers don't block it
  const popup = window.open('', 'digipet_google_auth', 'width=480,height=680');
  if (!popup) {
    throw new Error('auth/popup-blocked');
  }
  try {
    popup.document.title = 'DigiPet Google Sign-In';
    popup.document.body.style.cssText =
      'margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#020617;color:#e2e8f0;font-family:sans-serif;font-size:14px;';
    popup.document.body.textContent = 'Connecting to DigiPet Google Sign-In...';
  } catch {}

  const state = generateRandomStateHex();
  let bridgeOrigin: string;
  try {
    bridgeOrigin = await resolveAuthBridgeOrigin();
  } catch (err) {
    try {
      popup.close();
    } catch {}
    throw err;
  }

  const bridgeUrl = `${bridgeOrigin}/auth-bridge?authBridge=1&mode=web&state=${encodeURIComponent(state)}`;
  try {
    popup.location.href = bridgeUrl;
  } catch {
    try {
      popup.close();
    } catch {}
    throw new Error('auth/popup-blocked');
  }

  const payload = await new Promise<{ idToken?: string; accessToken?: string }>((resolve, reject) => {
    let settled = false;
    let pollTimer: number | null = null;
    let timeoutTimer: number | null = null;
    let closedCheckCount = 0;

    const cleanup = () => {
      if (pollTimer !== null) window.clearInterval(pollTimer);
      if (timeoutTimer !== null) window.clearTimeout(timeoutTimer);
      if (activeNativeCancel === cancelFn) {
        activeNativeCancel = null;
      }
    };

    const finishResolve = (idToken?: string, accessToken?: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({ idToken, accessToken });
    };

    const finishReject = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const cancelFn = () => {
      try {
        popup.close();
      } catch {}
      finishReject(new Error('auth/bridge-cancelled'));
    };
    activeNativeCancel = cancelFn;

    const pollOnce = async () => {
      if (settled) return;
      try {
        const res = await fetch(
          `${bridgeOrigin}/api/auth-bridge/poll?state=${encodeURIComponent(state)}`,
          { method: 'GET', cache: 'no-store' }
        );
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data && data.ok && data.pending === false) {
            if (data.error) {
              finishReject(new Error(String(data.error)));
              return;
            }
            if (data.idToken || data.accessToken) {
              finishResolve(data.idToken || undefined, data.accessToken || undefined);
              return;
            }
          }
        }
      } catch {}

      let isClosed = false;
      try {
        isClosed = popup.closed;
      } catch {
        isClosed = false;
      }
      if (isClosed) {
        closedCheckCount += 1;
        // Allow 1 extra poll cycle in case the user's window closed right as /complete finished
        if (closedCheckCount >= 2) {
          finishReject(new Error('auth/popup-closed-by-user'));
        }
      }
    };

    pollTimer = window.setInterval(() => {
      void pollOnce();
    }, 1500);
    timeoutTimer = window.setTimeout(() => {
      try {
        popup.close();
      } catch {}
      finishReject(new Error('auth/bridge-timeout'));
    }, 180000);
  });

  const credential = GoogleAuthProvider.credential(
    payload.idToken || null,
    payload.accessToken || null
  );
  const userCred = await signInWithCredential(auth, credential);
  return userCred.user;
}

export async function signInWithGoogleAccount(): Promise<User | null> {
  if (Capacitor.isNativePlatform()) {
    return await signInViaNativeAndroidBridge();
  }

  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return await signInViaLocalhostPopupBridge();
  }

  if (isExternalHtmlHost()) {
    return await signInViaExternalWebBridge();
  }

  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  } catch (err: unknown) {
    const raw = err instanceof Error ? err.message : String(err);
    if (
      raw.includes('auth/unauthorized-domain') ||
      (isInsideCrossOriginFrame() &&
        (raw.includes('auth/popup-blocked') ||
          raw.includes('auth/operation-not-supported-in-this-environment')))
    ) {
      return await signInViaExternalWebBridge();
    }
    if (
      raw.includes('auth/popup-blocked') ||
      raw.includes('auth/operation-not-supported-in-this-environment')
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function signOutGoogleAccount(): Promise<void> {
  cancelPendingGoogleSignIn();
  await signOut(auth);
}

export async function ensureUserProfileDoc(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const email = clampStr(user.email || '', 254);
  const displayName = clampStr(user.displayName || 'Digimon Tamer', 100);
  const photoURL = clampStr(user.photoURL || '', 512);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        email,
        displayName,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const cur = snap.data() as Record<string, unknown>;
      const isConformantProfile =
        cur.uid === user.uid &&
        cur.createdAt instanceof Timestamp &&
        Object.keys(cur).every((k) =>
          ['uid', 'email', 'displayName', 'photoURL', 'createdAt', 'updatedAt'].includes(k)
        );
      if (!isConformantProfile) {
        await setDoc(userRef, {
          uid: user.uid,
          email,
          displayName,
          photoURL,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (
        cur.email !== email ||
        cur.displayName !== displayName ||
        cur.photoURL !== photoURL
      ) {
        await updateDoc(userRef, {
          email,
          displayName,
          photoURL,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCloudSaveDoc(
  uid: string
): Promise<{ exists: boolean; data?: CloudSaveSnapshot }> {
  const path = `users/${uid}/saves/main`;
  const saveRef = doc(db, 'users', uid, 'saves', 'main');
  try {
    const snap = await getDoc(saveRef);
    if (!snap.exists()) {
      return { exists: false };
    }
    const raw = snap.data() as CloudSaveSnapshot;
    const serverUpdatedAtMs =
      raw.updatedAt instanceof Timestamp ? raw.updatedAt.toMillis() : undefined;
    return {
      exists: true,
      data: {
        ...raw,
        serverUpdatedAtMs,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

function isFirestoreErrorMatching(error: unknown, pattern: string): boolean {
  const code =
    error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : '';
  const msg = error instanceof Error ? error.message : String(error);
  return code.toLowerCase().includes(pattern) || msg.toLowerCase().includes(pattern);
}

export async function savePetToCloud(
  uid: string,
  payload: CloudSaveWritePayload,
  knownExists?: boolean
): Promise<{ clientUpdatedAt: number; created: boolean }> {
  const path = `users/${uid}/saves/main`;
  const saveRef = doc(db, 'users', uid, 'saves', 'main');
  const safeClientUpdatedAt = safeNonNegInt(payload.clientUpdatedAt, Date.now());
  const sanitizedPet = sanitizePetForCloud(payload.pet, payload.unlockedSpeciesIds);
  const sanitizedPrefs = sanitizePreferencesForCloud(payload.preferences);
  const unlockedSpeciesIds = (sanitizedPet.unlockedSpeciesIds || []).filter(
    (id): id is string => typeof id === 'string' && id.length > 0
  );

  const writeCreate = async () => {
    await setDoc(saveRef, {
      ownerId: uid,
      schemaVersion: CLOUD_SAVE_SCHEMA_VERSION,
      clientUpdatedAt: safeClientUpdatedAt,
      unlockedSpeciesIds,
      preferences: sanitizedPrefs,
      pet: sanitizedPet,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setLastSyncedMeta(uid, safeClientUpdatedAt);
    return { clientUpdatedAt: safeClientUpdatedAt, created: true };
  };

  const writeUpdate = async () => {
    await updateDoc(saveRef, {
      schemaVersion: CLOUD_SAVE_SCHEMA_VERSION,
      clientUpdatedAt: safeClientUpdatedAt,
      unlockedSpeciesIds,
      preferences: sanitizedPrefs,
      pet: sanitizedPet,
      updatedAt: serverTimestamp(),
    });
    setLastSyncedMeta(uid, safeClientUpdatedAt);
    return { clientUpdatedAt: safeClientUpdatedAt, created: false };
  };

  const isConformantSaveDoc = (rawData: Record<string, unknown> | undefined): boolean => {
    if (!rawData) return false;
    const allowedTop = new Set([
      'ownerId',
      'schemaVersion',
      'clientUpdatedAt',
      'unlockedSpeciesIds',
      'preferences',
      'pet',
      'createdAt',
      'updatedAt',
    ]);
    return (
      rawData.ownerId === uid &&
      rawData.createdAt instanceof Timestamp &&
      Object.keys(rawData).every((k) => allowedTop.has(k))
    );
  };

  try {
    let docExists = knownExists;
    let shouldMigrateDoc = false;
    if (typeof docExists !== 'boolean') {
      const existingSnap = await getDoc(saveRef);
      docExists = existingSnap.exists();
      if (docExists) {
        shouldMigrateDoc = !isConformantSaveDoc(existingSnap.data() as Record<string, unknown>);
      }
    }

    try {
      return docExists && !shouldMigrateDoc ? await writeUpdate() : await writeCreate();
    } catch (firstErr) {
      if (
        docExists &&
        (isFirestoreErrorMatching(firstErr, 'not-found') ||
          isFirestoreErrorMatching(firstErr, 'no document to update'))
      ) {
        return await writeCreate();
      }

      if (
        isFirestoreErrorMatching(firstErr, 'permission-denied') ||
        isFirestoreErrorMatching(firstErr, 'insufficient permissions')
      ) {
        if (auth.currentUser?.uid === uid) {
          await auth.currentUser.getIdToken(true).catch(() => {});
          await ensureUserProfileDoc(auth.currentUser).catch(() => {});
        }
        const liveSnap = await getDoc(saveRef).catch(() => null);
        if (liveSnap) {
          const liveConformant =
            liveSnap.exists() &&
            isConformantSaveDoc(liveSnap.data() as Record<string, unknown>);
          return liveConformant ? await writeUpdate() : await writeCreate();
        }
      }

      throw firstErr;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToCloudSave(
  uid: string,
  onSnapshotData: (snapshot: CloudSaveSnapshot | null, fromPendingWrites: boolean) => void,
  onSnapshotError: (error: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/saves/main`;
  const saveRef = doc(db, 'users', uid, 'saves', 'main');

  return onSnapshot(
    saveRef,
    (snap) => {
      const hasPendingWrites = snap.metadata.hasPendingWrites;
      if (!snap.exists()) {
        onSnapshotData(null, hasPendingWrites);
        return;
      }
      const raw = snap.data() as CloudSaveSnapshot;
      const serverUpdatedAtMs =
        raw.updatedAt instanceof Timestamp ? raw.updatedAt.toMillis() : undefined;
      onSnapshotData(
        {
          ...raw,
          serverUpdatedAtMs,
        },
        hasPendingWrites
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onSnapshotError(wrapped);
      }
    }
  );
}
