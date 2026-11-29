/**
 * Payload-First Security TDD specification checks for the "Dirty Dozen" invariants.
 * Mirrors the exact constraints enforced in firestore.rules and firebase-blueprint.json.
 */

export interface MockAuthContext {
  uid: string;
  emailVerified: boolean;
}

export interface DirtyDozenCase {
  name: string;
  auth: MockAuthContext | null;
  path: string;
  operation: 'get' | 'create' | 'update' | 'list';
  parentUserExists: boolean;
  existingDoc?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  expectedAllowed: boolean;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const VALID_STAGES = new Set(['egg', 'fresh', 'in-training', 'rookie', 'champion', 'ultimate', 'mega']);

const ALLOWED_PET_KEYS = new Set([
  'eggId', 'currentSpeciesId', 'stage', 'nickname', 'playerName', 'tamerProfile',
  'birthTimestamp', 'hunger', 'energy', 'happiness', 'discipline', 'weight',
  'strength', 'dpPoints', 'effort', 'isSick', 'isSleeping', 'lightsOff',
  'poopCount', 'careMistakes', 'battlesWon', 'battlesTotal', 'lifetimeBattlesWon',
  'trainingCount', 'stageBattlesWon', 'stageBattlesTotal', 'stageTrainingCount',
  'equippedSpecialItem', 'ownedSpecialItems', 'digiBits', 'bigMeatStock',
  'sirloinStock', 'mushroomStock', 'berryStock', 'vitaminStock', 'activeRoomTheme',
  'roomWeather', 'lastWeatherHappinessAt', 'placedFurniture', 'lastCareCheck',
  'stageEnteredAt', 'evoGoalMetAt', 'evolutionLocked', 'isDead', 'diedAt',
  'deathReason', 'sickSince', 'neglectTicks', 'lastHungerDropAt', 'lastPoopAt',
  'lastEnergyRegenAt', 'lastHpRegenAt', 'careCallStartedAt', 'sleepCallStartedAt',
  'isFrozen', 'frozenAt', 'adventureClearedWave', 'battleExp', 'unlockedSpeciesIds',
  'battleStats', 'currentHp', 'recoverySmallStock', 'recoveryMediumStock',
  'recoveryLargeStock', 'recoveryMaxStock', 'learnedAttackIds', 'equippedAttackIds',
  'battleHistory', 'currentWinStreak',
]);

export function simulateSaveRuleCheck(testCase: DirtyDozenCase): boolean {
  if (!testCase.auth || !testCase.auth.emailVerified) return false;
  if (testCase.operation === 'list') return false;

  const userMatch = testCase.path.match(/^\/users\/([^/]+)$/);
  if (userMatch) {
    const userId = userMatch[1];
    if (!VALID_ID_RE.test(userId) || userId.length > 128) return false;
    if (testCase.auth.uid !== userId) return false;
    if (testCase.operation === 'get') return true;
    const data = testCase.payload || {};
    const keys = Object.keys(data);
    const req = ['uid', 'email', 'displayName', 'photoURL', 'createdAt', 'updatedAt'];
    if (!req.every((k) => keys.includes(k)) || keys.length !== req.length) return false;
    if (data.uid !== userId) return false;
    if (typeof data.email !== 'string' || data.email.length > 254) return false;
    if (typeof data.displayName !== 'string' || data.displayName.length > 100) return false;
    if (typeof data.photoURL !== 'string' || data.photoURL.length > 512) return false;
    if (data.updatedAt !== 'REQUEST_TIME') return false;
    if (testCase.operation === 'create' && data.createdAt !== 'REQUEST_TIME') return false;
    return true;
  }

  const saveMatch = testCase.path.match(/^\/users\/([^/]+)\/saves\/([^/]+)$/);
  if (saveMatch) {
    const [, userId, saveId] = saveMatch;
    if (!VALID_ID_RE.test(userId) || userId.length > 128) return false;
    if (saveId !== 'main' || testCase.auth.uid !== userId) return false;
    if (!testCase.parentUserExists) return false;
    if (testCase.operation === 'get') return true;

    const data = testCase.payload || {};
    const keys = Object.keys(data);
    const req = ['ownerId', 'schemaVersion', 'clientUpdatedAt', 'unlockedSpeciesIds', 'preferences', 'pet', 'createdAt', 'updatedAt'];
    if (!req.every((k) => keys.includes(k)) || keys.length !== req.length) return false;
    if (data.ownerId !== userId) return false;
    if (data.updatedAt !== 'REQUEST_TIME') return false;
    if (testCase.operation === 'create' && data.createdAt !== 'REQUEST_TIME') return false;
    if (testCase.operation === 'update' && testCase.existingDoc) {
      if (data.ownerId !== testCase.existingDoc.ownerId || data.createdAt !== testCase.existingDoc.createdAt) {
        return false;
      }
    }
    if (!Array.isArray(data.unlockedSpeciesIds) || data.unlockedSpeciesIds.length > 300) return false;
    const pet = data.pet as Record<string, unknown> | undefined;
    if (!pet || typeof pet !== 'object' || Array.isArray(pet)) return false;
    for (const k of Object.keys(pet)) {
      if (!ALLOWED_PET_KEYS.has(k)) return false;
    }
    if (typeof pet.nickname !== 'string' || pet.nickname.length > 40) return false;
    if (typeof pet.stage !== 'string' || !VALID_STAGES.has(pet.stage)) return false;
    return true;
  }

  return false;
}

const VALID_PET = {
  eggId: 'egg-courage',
  currentSpeciesId: 'agumon',
  stage: 'rookie',
  nickname: 'Agumon',
  birthTimestamp: 1700000000000,
  hunger: 80,
  energy: 90,
  happiness: 95,
  digiBits: 250,
  placedFurniture: [],
};

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    name: '1. Unauthenticated Write',
    auth: null,
    path: '/users/u1/saves/main',
    operation: 'create',
    parentUserExists: true,
    payload: { ownerId: 'u1', schemaVersion: 1, clientUpdatedAt: 1, unlockedSpeciesIds: [], preferences: {}, pet: VALID_PET, createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expectedAllowed: false,
  },
  {
    name: '2. Unverified Email Token',
    auth: { uid: 'u1', emailVerified: false },
    path: '/users/u1',
    operation: 'create',
    parentUserExists: false,
    payload: { uid: 'u1', email: 'a@b.com', displayName: 'A', photoURL: '', createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expectedAllowed: false,
  },
  {
    name: '3. UID Spoofing on Profile',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1',
    operation: 'create',
    parentUserExists: false,
    payload: { uid: 'u2', email: 'a@b.com', displayName: 'A', photoURL: '', createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expectedAllowed: false,
  },
  {
    name: '4. Cross-User PII Read',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u2',
    operation: 'get',
    parentUserExists: true,
    expectedAllowed: false,
  },
  {
    name: '5. Path ID Poisoning',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/saves/other-doc',
    operation: 'create',
    parentUserExists: true,
    payload: { ownerId: 'u1', schemaVersion: 1, clientUpdatedAt: 1, unlockedSpeciesIds: [], preferences: {}, pet: VALID_PET, createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expectedAllowed: false,
  },
  {
    name: '6. Shadow Ghost Field on Save Create',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/saves/main',
    operation: 'create',
    parentUserExists: true,
    payload: { ownerId: 'u1', isAdmin: true, schemaVersion: 1, clientUpdatedAt: 1, unlockedSpeciesIds: [], preferences: {}, pet: VALID_PET, createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expectedAllowed: false,
  },
  {
    name: '7. Shadow Ghost Field inside Pet Map',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/saves/main',
    operation: 'create',
    parentUserExists: true,
    payload: { ownerId: 'u1', schemaVersion: 1, clientUpdatedAt: 1, unlockedSpeciesIds: [], preferences: {}, pet: { ...VALID_PET, godMode: true }, createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expectedAllowed: false,
  },
  {
    name: '8. Missing Required Save Keys',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/saves/main',
    operation: 'create',
    parentUserExists: true,
    payload: { schemaVersion: 1, pet: VALID_PET, createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expectedAllowed: false,
  },
  {
    name: '9. Immutable Field Tampering',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/saves/main',
    operation: 'update',
    parentUserExists: true,
    existingDoc: { ownerId: 'u1', createdAt: 'OLD_TIME' },
    payload: { ownerId: 'u1', schemaVersion: 1, clientUpdatedAt: 2, unlockedSpeciesIds: [], preferences: {}, pet: VALID_PET, createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expectedAllowed: false,
  },
  {
    name: '10. Forged Client Timestamp',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/saves/main',
    operation: 'update',
    parentUserExists: true,
    existingDoc: { ownerId: 'u1', createdAt: 'OLD_TIME' },
    payload: { ownerId: 'u1', schemaVersion: 1, clientUpdatedAt: 2, unlockedSpeciesIds: [], preferences: {}, pet: VALID_PET, createdAt: 'OLD_TIME', updatedAt: 'FORGED_TIME' },
    expectedAllowed: false,
  },
  {
    name: '11. Oversized String Poisoning',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/saves/main',
    operation: 'create',
    parentUserExists: true,
    payload: { ownerId: 'u1', schemaVersion: 1, clientUpdatedAt: 1, unlockedSpeciesIds: [], preferences: {}, pet: { ...VALID_PET, nickname: 'x'.repeat(80) }, createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expectedAllowed: false,
  },
  {
    name: '12. Missing Parent Profile (Orphaned Save)',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/saves/main',
    operation: 'create',
    parentUserExists: false,
    payload: { ownerId: 'u1', schemaVersion: 1, clientUpdatedAt: 1, unlockedSpeciesIds: [], preferences: {}, pet: VALID_PET, createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expectedAllowed: false,
  },
];

export function verifyDirtyDozenSecuritySuite(): { passed: number; failed: string[] } {
  const failed: string[] = [];
  for (const c of DIRTY_DOZEN_CASES) {
    const actual = simulateSaveRuleCheck(c);
    if (actual !== c.expectedAllowed) {
      failed.push(c.name);
    }
  }
  return { passed: DIRTY_DOZEN_CASES.length - failed.length, failed };
}
