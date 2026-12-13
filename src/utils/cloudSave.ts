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
import { PetState, DigimonStage, RoomWeatherTheme } from '../types/digimon';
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
    sanitized.lastFedFood !== 'berry'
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

export async function signInWithGoogleAccount(): Promise<User | null> {
  if (Capacitor.isNativePlatform()) {
    return await signInViaNativeAndroidBridge();
  }

  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return await signInViaLocalhostPopupBridge();
  }

  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  } catch (err: unknown) {
    const raw = err instanceof Error ? err.message : String(err);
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
    if (
      isFirestoreErrorMatching(error, 'permission-denied') ||
      isFirestoreErrorMatching(error, 'insufficient permissions')
    ) {
      const reasons: string[] = [];
      try {
        const curUser = auth.currentUser;
        if (!curUser) {
          reasons.push('no-auth-user');
        } else {
          if (curUser.uid !== uid) reasons.push(`uid-mismatch(${curUser.uid}!=${uid})`);
          const tok = await curUser.getIdTokenResult().catch(() => null);
          reasons.push(`tokenVerified=${String(tok?.claims?.email_verified)}`);
        }
        const userSnap = await getDoc(doc(db, 'users', uid)).catch((e) => {
          reasons.push(`userGetErr=${e instanceof Error ? e.message : String(e)}`);
          return null;
        });
        if (userSnap) {
          reasons.push(`userExists=${userSnap.exists()}`);
          if (userSnap.exists()) {
            const uData = userSnap.data() as Record<string, unknown>;
            reasons.push(`userUidMatch=${uData.uid === uid}`);
            reasons.push(`userCreatedTs=${uData.createdAt instanceof Timestamp}`);
            const uBad: string[] = [];
            const uAllowed = ['uid', 'email', 'displayName', 'photoURL', 'createdAt', 'updatedAt'];
            for (const k of uAllowed) {
              if (!(k in uData)) uBad.push(`missing:${k}`);
            }
            for (const k of Object.keys(uData)) {
              if (!uAllowed.includes(k)) uBad.push(`extra:${k}`);
            }
            if (typeof uData.email !== 'string' || uData.email.length > 254) uBad.push('email');
            if (typeof uData.displayName !== 'string' || uData.displayName.length > 100) uBad.push('displayName');
            if (typeof uData.photoURL !== 'string' || uData.photoURL.length > 512) uBad.push('photoURL');
            if (uBad.length > 0) reasons.push(`uBad=[${uBad.join(',')}]`);
          }
        }
        const validatePetMap = (p: Record<string, unknown>): string[] => {
          const errs: string[] = [];
          const reqPetKeys = [
            'eggId', 'currentSpeciesId', 'stage', 'nickname', 'birthTimestamp',
            'hunger', 'energy', 'happiness', 'discipline', 'weight', 'strength',
            'dpPoints', 'isSick', 'isSleeping', 'lightsOff', 'poopCount',
            'careMistakes', 'battlesWon', 'battlesTotal', 'trainingCount',
            'digiBits', 'bigMeatStock', 'vitaminStock', 'activeRoomTheme',
            'placedFurniture', 'lastCareCheck',
          ];
          for (const rk of reqPetKeys) {
            if (!(rk in p)) errs.push(`missing:${rk}`);
          }
          for (const pk of Object.keys(p)) {
            if (!ALLOWED_CLOUD_PET_KEYS.has(pk)) errs.push(`extraPetKey:${pk}`);
          }
          if (typeof p.eggId !== 'string' || p.eggId.length < 1 || p.eggId.length > 64) errs.push('eggId');
          if (typeof p.currentSpeciesId !== 'string' || p.currentSpeciesId.length < 1 || p.currentSpeciesId.length > 64) errs.push('speciesId');
          if (!VALID_STAGES.includes(p.stage as DigimonStage)) errs.push(`stage:${String(p.stage)}`);
          if (typeof p.nickname !== 'string' || p.nickname.length > 40) errs.push('nickname');
          if ('playerName' in p && (typeof p.playerName !== 'string' || p.playerName.length > 40)) errs.push('playerName');
          if (typeof p.activeRoomTheme !== 'string' || p.activeRoomTheme.length < 1 || p.activeRoomTheme.length > 64) errs.push('theme');
          if ('roomWeather' in p && !VALID_WEATHERS.includes(p.roomWeather as RoomWeatherTheme)) errs.push('weather');
          if ('lastFedFood' in p && !['meat', 'sirloin', 'mushroom', 'berry'].includes(String(p.lastFedFood))) errs.push('lastFedFood');
          if ('nextWeatherChangeAt' in p && (typeof p.nextWeatherChangeAt !== 'number' || p.nextWeatherChangeAt < 0)) errs.push('nextWeatherChangeAt');
          if ('deathReason' in p && (typeof p.deathReason !== 'string' || p.deathReason.length > 200)) errs.push('deathReason');
          if (typeof p.birthTimestamp !== 'number' || p.birthTimestamp < 0) errs.push('birthTs');
          if (typeof p.lastCareCheck !== 'number' || p.lastCareCheck < 0) errs.push('lastCareCheck');
          if (!Number.isInteger(p.poopCount) || (p.poopCount as number) < 0 || (p.poopCount as number) > 10) errs.push('poopCount');
          if (typeof p.hunger !== 'number' || p.hunger < 0 || p.hunger > 100) errs.push(`hunger:${String(p.hunger)}`);
          if (typeof p.energy !== 'number' || p.energy < 0 || p.energy > 100) errs.push(`energy:${String(p.energy)}`);
          if (typeof p.happiness !== 'number' || p.happiness < 0 || p.happiness > 100) errs.push(`happiness:${String(p.happiness)}`);
          if (typeof p.discipline !== 'number' || p.discipline < 0 || p.discipline > 100) errs.push(`discipline:${String(p.discipline)}`);
          if (typeof p.weight !== 'number' || p.weight < 0 || p.weight > 9999) errs.push(`weight:${String(p.weight)}`);
          if (typeof p.strength !== 'number' || p.strength < 0) errs.push(`strength:${String(p.strength)}`);
          if (typeof p.dpPoints !== 'number' || p.dpPoints < 0) errs.push(`dpPoints:${String(p.dpPoints)}`);
          if (typeof p.digiBits !== 'number' || p.digiBits < 0) errs.push(`digiBits:${String(p.digiBits)}`);
          if (typeof p.isSick !== 'boolean' || typeof p.isSleeping !== 'boolean' || typeof p.lightsOff !== 'boolean') errs.push('bools');
          if (!Array.isArray(p.placedFurniture) || p.placedFurniture.length > 60 || (p.placedFurniture.length > 0 && !isPlainObject(p.placedFurniture[0]))) errs.push('placedFurniture');
          if ('ownedSpecialItems' in p && (!Array.isArray(p.ownedSpecialItems) || p.ownedSpecialItems.length > 16 || (p.ownedSpecialItems.length > 0 && typeof p.ownedSpecialItems[0] !== 'string'))) errs.push('ownedSpecialItems');
          if ('unlockedSpeciesIds' in p && (!Array.isArray(p.unlockedSpeciesIds) || p.unlockedSpeciesIds.length > 300 || (p.unlockedSpeciesIds.length > 0 && typeof p.unlockedSpeciesIds[0] !== 'string'))) errs.push('petUnlocked');
          if ('learnedAttackIds' in p && (!Array.isArray(p.learnedAttackIds) || p.learnedAttackIds.length > 150 || (p.learnedAttackIds.length > 0 && typeof p.learnedAttackIds[0] !== 'string'))) errs.push('learnedAttackIds');
          if ('equippedAttackIds' in p && (!Array.isArray(p.equippedAttackIds) || p.equippedAttackIds.length > 8 || (p.equippedAttackIds.length > 0 && typeof p.equippedAttackIds[0] !== 'string'))) errs.push('equippedAttackIds');
          if ('battleHistory' in p && (!Array.isArray(p.battleHistory) || p.battleHistory.length > 15 || (p.battleHistory.length > 0 && !isPlainObject(p.battleHistory[0])))) errs.push('battleHistory');
          if ('rivalRecords' in p && (!isPlainObject(p.rivalRecords) || Object.keys(p.rivalRecords).length > 300)) errs.push('rivalRecords');
          if ('unlockedCharms' in p && (!Array.isArray(p.unlockedCharms) || p.unlockedCharms.length > 12 || (p.unlockedCharms.length > 0 && typeof p.unlockedCharms[0] !== 'string'))) errs.push('unlockedCharms');
          if ('equippedCharm' in p && p.equippedCharm !== null && (typeof p.equippedCharm !== 'string' || p.equippedCharm.length < 1 || p.equippedCharm.length > 32)) errs.push(`equippedCharm:${String(p.equippedCharm)}`);
          if ('capsuleSpins' in p && (typeof p.capsuleSpins !== 'number' || p.capsuleSpins < 0)) errs.push(`capsuleSpins:${String(p.capsuleSpins)}`);
          if ('dailyBounties' in p) {
            const dbObj = p.dailyBounties as Record<string, unknown>;
            const dbAllowed = new Set(['dateKey', 'streak', 'lastStreakDateKey', 'bounties']);
            if (
              !dbObj ||
              typeof dbObj !== 'object' ||
              Object.keys(dbObj).some((k) => !dbAllowed.has(k)) ||
              typeof dbObj.dateKey !== 'string' ||
              dbObj.dateKey.length > 16 ||
              typeof dbObj.streak !== 'number' ||
              dbObj.streak < 0 ||
              !Array.isArray(dbObj.bounties) ||
              ('lastStreakDateKey' in dbObj && (typeof dbObj.lastStreakDateKey !== 'string' || dbObj.lastStreakDateKey.length > 16)) ||
              dbObj.bounties.length > 5 ||
              (dbObj.bounties.length > 0 && !isPlainObject(dbObj.bounties[0]))
            ) {
              errs.push('dailyBounties');
            }
          }
          return errs;
        };

        let existingPetObj: Record<string, unknown> | null = null;
        const saveSnap = await getDoc(saveRef).catch((e) => {
          reasons.push(`saveGetErr=${e instanceof Error ? e.message : String(e)}`);
          return null;
        });
        if (saveSnap) {
          reasons.push(`saveExists=${saveSnap.exists()}`);
          if (saveSnap.exists()) {
            const sData = saveSnap.data() as Record<string, unknown>;
            const sKeys = Object.keys(sData);
            const allowedTop = new Set([
              'ownerId', 'schemaVersion', 'clientUpdatedAt', 'unlockedSpeciesIds',
              'preferences', 'pet', 'createdAt', 'updatedAt',
            ]);
            const extraTop = sKeys.filter((k) => !allowedTop.has(k));
            reasons.push(`saveConformant=${isConformantSaveDoc(sData)}`);
            if (extraTop.length > 0) reasons.push(`extraSaveKeys=${extraTop.join(',')}`);
            if (sData.ownerId !== uid) reasons.push(`saveOwner=${String(sData.ownerId)}`);
            if (!(sData.createdAt instanceof Timestamp)) reasons.push('saveCreatedNotTs');
            reasons.push(`sSchema=${typeof sData.schemaVersion}:${String(sData.schemaVersion)}`);
            reasons.push(`sClientAt=${typeof sData.clientUpdatedAt}`);
            if (!isPlainObject(sData.preferences)) {
              reasons.push('sPrefsBad=notMap');
            } else {
              const sp = sData.preferences;
              const spAllowed = ['dayNightPref', 'savedDaytimeTheme', 'alertsEnabled', 'battleSfxEnabled'];
              const spErrs: string[] = [];
              for (const k of spAllowed) if (!(k in sp)) spErrs.push(`missing:${k}`);
              for (const k of Object.keys(sp)) if (!spAllowed.includes(k)) spErrs.push(`extra:${k}`);
              if (!['auto', 'day', 'night'].includes(String(sp.dayNightPref))) spErrs.push('dayNightPref');
              if (typeof sp.savedDaytimeTheme !== 'string' || sp.savedDaytimeTheme.length > 64) spErrs.push('theme');
              if (typeof sp.alertsEnabled !== 'boolean' || typeof sp.battleSfxEnabled !== 'boolean') spErrs.push('bools');
              if (spErrs.length > 0) reasons.push(`sPrefsBad=[${spErrs.join(',')}]`);
            }
            if (
              !Array.isArray(sData.unlockedSpeciesIds) ||
              sData.unlockedSpeciesIds.length > 300 ||
              (sData.unlockedSpeciesIds.length > 0 && typeof sData.unlockedSpeciesIds[0] !== 'string')
            ) {
              reasons.push('exUnlockedBad');
            }
            if (isPlainObject(sData.pet)) {
              existingPetObj = sData.pet;
              const exBad = validatePetMap(sData.pet);
              reasons.push(exBad.length > 0 ? `exPetBad=[${exBad.join(',')}]` : 'exPetOk');
            }
          }
        }
        const p = sanitizedPet as unknown as Record<string, unknown>;
        const badChecks = validatePetMap(p);
        const findNonFinite = (val: unknown, prefix: string): void => {
          if (typeof val === 'number' && !Number.isFinite(val)) {
            badChecks.push(`nonFinite:${prefix}`);
            return;
          }
          if (Array.isArray(val)) {
            val.forEach((v, idx) => findNonFinite(v, `${prefix}[${idx}]`));
          } else if (isPlainObject(val)) {
            for (const [k, v] of Object.entries(val)) {
              findNonFinite(v, `${prefix}.${k}`);
            }
          }
        };
        findNonFinite(p, 'pet');
        if (typeof safeClientUpdatedAt !== 'number' || !Number.isFinite(safeClientUpdatedAt) || safeClientUpdatedAt < 0) {
          badChecks.push(`clientAt:${String(safeClientUpdatedAt)}`);
        }
        if (unlockedSpeciesIds.length > 300 || (unlockedSpeciesIds.length > 0 && typeof unlockedSpeciesIds[0] !== 'string')) {
          badChecks.push('topUnlocked');
        }
        if (!['auto', 'day', 'night'].includes(sanitizedPrefs.dayNightPref) || sanitizedPrefs.savedDaytimeTheme.length > 64) {
          badChecks.push('prefs');
        }
        reasons.push(badChecks.length > 0 ? `badPet=[${badChecks.join(',')}]` : 'allChecksPass');

        if (existingPetObj) {
          const newKeys = Object.keys(p).filter((k) => !(k in existingPetObj!));
          reasons.push(`newPetKeys=${newKeys.join(',') || 'none'}`);
        }
        reasons.push(`petBytes=${JSON.stringify(p).length}`);
        try {
          const pingSnap = await getDoc(doc(db, 'users', uid, 'saves', 'diag_ping'));
          reasons.push(`rulesLive=${!pingSnap.exists()}`);
        } catch (pingErr) {
          const pMsg = pingErr instanceof Error ? pingErr.message : String(pingErr);
          reasons.push(`rulesLive=err(${pMsg.slice(0, 40)})`);
        }
        try {
          await updateDoc(doc(db, 'users', uid), { updatedAt: serverTimestamp() });
          reasons.push('probeUser=ok');
        } catch (uErr) {
          const uMsg = uErr instanceof Error ? uErr.message : String(uErr);
          reasons.push(`probeUser=err(${uMsg.slice(0, 60)})`);
        }
        try {
          await updateDoc(saveRef, { updatedAt: serverTimestamp() });
          reasons.push('probeTs=ok');
        } catch (tsErr) {
          const tMsg = tsErr instanceof Error ? tsErr.message : String(tsErr);
          reasons.push(`probeTs=err(${tMsg.slice(0, 60)})`);
        }
      } catch {}
      const baseMsg = error instanceof Error ? error.message : String(error);
      const enriched = new Error(`${baseMsg} [${reasons.join('; ')}]`);
      handleFirestoreError(enriched, OperationType.WRITE, path);
    }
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
