import {
  User,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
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
import { DIGIMON_DATABASE } from '../data/digidex';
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

export function sanitizePetForCloud(pet: PetState, unlockedSpeciesIds: string[]): PetState {
  const cleanedUnlocked = Array.from(
    new Set(
      [...(unlockedSpeciesIds || []), ...(pet.unlockedSpeciesIds || [])]
        .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        .map((id) => id.trim().slice(0, 64))
    )
  ).slice(0, 300);

  const stage: DigimonStage = VALID_STAGES.includes(pet.stage) ? pet.stage : 'egg';
  const weather: RoomWeatherTheme = VALID_WEATHERS.includes(pet.roomWeather as RoomWeatherTheme)
    ? (pet.roomWeather as RoomWeatherTheme)
    : 'sunny';

  const sanitized: PetState = {
    ...stripUndefinedDeep(pet),
    eggId: clampStr(pet.eggId, 64, 'egg-courage') || 'egg-courage',
    currentSpeciesId: clampStr(pet.currentSpeciesId, 64, 'botamon') || 'botamon',
    stage,
    nickname: clampStr(pet.nickname, 40, ''),
    playerName: typeof pet.playerName === 'string' ? clampStr(pet.playerName, 40, '') : '',
    birthTimestamp: Math.max(0, Math.round(Number(pet.birthTimestamp) || Date.now())),
    lastCareCheck: Math.max(0, Math.round(Number(pet.lastCareCheck) || Date.now())),
    hunger: clampNum(pet.hunger, 0, 100, 90),
    energy: clampNum(pet.energy, 0, 100, 100),
    happiness: clampNum(pet.happiness, 0, 100, 100),
    discipline: clampNum(pet.discipline, 0, 100, 60),
    weight: clampNum(pet.weight, 0, 9999, 12),
    strength: Math.max(0, Number(pet.strength) || 0),
    dpPoints: Math.max(0, Number(pet.dpPoints) || 0),
    digiBits: Math.max(0, Number(pet.digiBits) || 0),
    bigMeatStock: Math.max(0, Number(pet.bigMeatStock) || 0),
    vitaminStock: Math.max(0, Number(pet.vitaminStock) || 0),
    poopCount: clampInt(pet.poopCount, 0, 10, 0),
    careMistakes: Math.max(0, Math.round(Number(pet.careMistakes) || 0)),
    battlesWon: Math.max(0, Math.round(Number(pet.battlesWon) || 0)),
    battlesTotal: Math.max(0, Math.round(Number(pet.battlesTotal) || 0)),
    trainingCount: Math.max(0, Math.round(Number(pet.trainingCount) || 0)),
    isSick: Boolean(pet.isSick),
    isSleeping: Boolean(pet.isSleeping),
    lightsOff: Boolean(pet.lightsOff),
    activeRoomTheme: clampStr(pet.activeRoomTheme, 64, 'file-island') || 'file-island',
    roomWeather: weather,
    placedFurniture: Array.isArray(pet.placedFurniture) ? stripUndefinedDeep(pet.placedFurniture).slice(0, 60) : [],
    unlockedSpeciesIds: cleanedUnlocked,
  };

  if (typeof sanitized.deathReason === 'string') {
    sanitized.deathReason = sanitized.deathReason.slice(0, 200);
  }
  if (Array.isArray(sanitized.ownedSpecialItems)) {
    sanitized.ownedSpecialItems = sanitized.ownedSpecialItems.slice(0, 16);
  }
  if (Array.isArray(sanitized.learnedAttackIds)) {
    sanitized.learnedAttackIds = sanitized.learnedAttackIds.slice(0, 150);
  }
  if (Array.isArray(sanitized.equippedAttackIds)) {
    sanitized.equippedAttackIds = sanitized.equippedAttackIds.slice(0, 8);
  }
  if (Array.isArray(sanitized.battleHistory)) {
    sanitized.battleHistory = sanitized.battleHistory.slice(0, 15);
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
  const validSpeciesId =
    rawPet.currentSpeciesId && DIGIMON_DATABASE[rawPet.currentSpeciesId]
      ? rawPet.currentSpeciesId
      : 'botamon';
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
    stage: rawPet.stage && VALID_STAGES.includes(rawPet.stage) ? rawPet.stage : 'egg',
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
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing login.';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'Browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (raw.includes('auth/cancelled-popup-request')) {
    return 'Previous sign-in request was cancelled. Please tap Sign in with Google again.';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'Network unavailable. Check your internet connection and try again.';
  }
  if (raw.includes('Missing or insufficient permissions')) {
    return 'Cloud permissions error. Make sure you are signed in with a verified Google account.';
  }
  return 'Unable to reach Google Cloud Save right now. Your progress is still saved on this device.';
}

export async function signInWithGoogleAccount(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutGoogleAccount(): Promise<void> {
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
      if (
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

export async function savePetToCloud(
  uid: string,
  payload: CloudSaveWritePayload,
  knownExists?: boolean
): Promise<{ clientUpdatedAt: number; created: boolean }> {
  const path = `users/${uid}/saves/main`;
  const saveRef = doc(db, 'users', uid, 'saves', 'main');
  const sanitizedPet = sanitizePetForCloud(payload.pet, payload.unlockedSpeciesIds);
  const sanitizedPrefs = sanitizePreferencesForCloud(payload.preferences);
  const unlockedSpeciesIds = sanitizedPet.unlockedSpeciesIds || [];

  try {
    let docExists = knownExists;
    if (typeof docExists !== 'boolean') {
      const existingSnap = await getDoc(saveRef);
      docExists = existingSnap.exists();
    }

    if (!docExists) {
      await setDoc(saveRef, {
        ownerId: uid,
        schemaVersion: CLOUD_SAVE_SCHEMA_VERSION,
        clientUpdatedAt: payload.clientUpdatedAt,
        unlockedSpeciesIds,
        preferences: sanitizedPrefs,
        pet: sanitizedPet,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setLastSyncedMeta(uid, payload.clientUpdatedAt);
      return { clientUpdatedAt: payload.clientUpdatedAt, created: true };
    }

    await updateDoc(saveRef, {
      schemaVersion: CLOUD_SAVE_SCHEMA_VERSION,
      clientUpdatedAt: payload.clientUpdatedAt,
      unlockedSpeciesIds,
      preferences: sanitizedPrefs,
      pet: sanitizedPet,
      updatedAt: serverTimestamp(),
    });
    setLastSyncedMeta(uid, payload.clientUpdatedAt);
    return { clientUpdatedAt: payload.clientUpdatedAt, created: false };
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
      if (!snap.exists()) {
        onSnapshotData(null, snap.metadata.hasPendingWrites);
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
        snap.metadata.hasPendingWrites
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
