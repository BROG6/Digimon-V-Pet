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
  referencedRoomExistsAfter?: boolean;
  existingDoc?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  expectedAllowed: boolean;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const VALID_PIN_RE = /^[0-9]{4}$/;
const VALID_STAGES = new Set(['egg', 'fresh', 'in-training', 'rookie', 'champion', 'ultimate', 'mega']);

const ALLOWED_PET_KEYS = new Set([
  'eggId', 'currentSpeciesId', 'stage', 'nickname', 'playerName', 'tamerProfile',
  'birthTimestamp', 'hunger', 'energy', 'happiness', 'discipline', 'weight',
  'strength', 'dpPoints', 'effort', 'isSick', 'isSleeping', 'lightsOff',
  'poopCount', 'careMistakes', 'battlesWon', 'battlesTotal', 'lifetimeBattlesWon',
  'trainingCount', 'stageBattlesWon', 'stageBattlesTotal', 'stageTrainingCount',
  'equippedSpecialItem', 'ownedSpecialItems', 'digiBits', 'bigMeatStock',
  'sirloinStock', 'mushroomStock', 'berryStock', 'lastFedFood', 'vitaminStock', 'activeRoomTheme',
  'roomWeather', 'lastWeatherHappinessAt', 'nextWeatherChangeAt', 'placedFurniture', 'lastCareCheck',
  'stageEnteredAt', 'evoGoalMetAt', 'evolutionLocked', 'isDead', 'diedAt',
  'deathReason', 'sickSince', 'neglectTicks', 'lastHungerDropAt', 'lastPoopAt',
  'lastEnergyRegenAt', 'lastHpRegenAt', 'careCallStartedAt', 'sleepCallStartedAt',
  'isFrozen', 'frozenAt', 'adventureClearedWave', 'battleExp', 'unlockedSpeciesIds',
  'battleStats', 'currentHp', 'recoverySmallStock', 'recoveryMediumStock',
  'recoveryLargeStock', 'recoveryMaxStock', 'learnedAttackIds', 'equippedAttackIds',
  'battleHistory', 'currentWinStreak', 'rivalRecords', 'dailyBounties',
  'unlockedCharms', 'equippedCharm', 'capsuleSpins',
]);

const ALLOWED_ROOM_KEYS = new Set([
  'roomId', 'hostUid', 'guestUid', 'visibility', 'searchBucket', 'pin',
  'arenaId', 'status', 'turnNumber', 'activeTurn', 'winnerUid', 'finishReason',
  'hostHeartbeatMs', 'hostFighter', 'guestFighter', 'hostStatus', 'guestStatus',
  'lastAction', 'createdAt', 'updatedAt',
]);

const ALLOWED_FIGHTER_KEYS = new Set([
  'uid', 'tamerName', 'name', 'speciesId', 'stage', 'crest', 'element',
  'currentHp', 'maxHp', 'mp', 'maxMp', 'sp', 'atk', 'def', 'spd', 'brains',
  'signatureMove', 'equippedMoves',
]);

export function simulateSaveRuleCheck(testCase: DirtyDozenCase): boolean {
  if (!testCase.auth || !testCase.auth.emailVerified) return false;

  const loungeMatch = testCase.path.match(/^\/tamerLoungeMessages\/([^/]+)$/);
  if (loungeMatch) {
    const messageId = loungeMatch[1];
    if (!VALID_ID_RE.test(messageId) || messageId.length > 128) return false;
    if (testCase.operation === 'get') return true;
    if (testCase.operation === 'update') return false;
    if (testCase.operation === 'create') {
      const data = testCase.payload || {};
      const keys = Object.keys(data);
      const req = [
        'messageId', 'senderUid', 'tamerName', 'digimonName',
        'speciesId', 'stage', 'topic', 'text', 'createdAt',
      ];
      if (!req.every((k) => keys.includes(k)) || keys.length !== req.length) return false;
      if (data.messageId !== messageId || data.senderUid !== testCase.auth.uid) return false;
      if (typeof data.tamerName !== 'string' || data.tamerName.length < 1 || data.tamerName.length > 40) return false;
      if (typeof data.digimonName !== 'string' || data.digimonName.length < 1 || data.digimonName.length > 40) return false;
      if (typeof data.speciesId !== 'string' || data.speciesId.length < 1 || data.speciesId.length > 64) return false;
      if (typeof data.stage !== 'string' || !VALID_STAGES.has(data.stage)) return false;
      if (data.topic !== 'general' && data.topic !== 'tips' && data.topic !== 'battle_pin') return false;
      if (typeof data.text !== 'string' || data.text.length < 1 || data.text.length > 280) return false;
      if (data.createdAt !== 'REQUEST_TIME') return false;
      return true;
    }
    return false;
  }

  if (testCase.path === '/tamerLoungeMessages' && testCase.operation === 'list') {
    const ex = testCase.existingDoc || {};
    return typeof ex.createdAtMs === 'number' && ex.createdAtMs >= 0;
  }

  const pinMatch = testCase.path.match(/^\/battlePins\/([^/]+)$/);
  if (pinMatch) {
    if (testCase.operation === 'list') return false;
    const pinCode = pinMatch[1];
    if (!VALID_PIN_RE.test(pinCode)) return false;
    if (testCase.operation === 'get') return true;
    const data = testCase.payload || {};
    const keys = Object.keys(data);
    const req = ['pin', 'roomId', 'hostUid', 'createdAt', 'updatedAt'];
    if (!req.every((k) => keys.includes(k)) || keys.length !== req.length) return false;
    if (data.pin !== pinCode || data.hostUid !== testCase.auth.uid) return false;
    if (data.updatedAt !== 'REQUEST_TIME') return false;
    if (testCase.operation === 'create' && data.createdAt !== 'REQUEST_TIME') return false;
    if (!testCase.referencedRoomExistsAfter) return false;
    return true;
  }

  if (testCase.path === '/battleRooms' && testCase.operation === 'list') {
    const existing = testCase.existingDoc || {};
    return existing.searchBucket === 'waiting_public';
  }

  const roomMatch = testCase.path.match(/^\/battleRooms\/([^/]+)$/);
  if (roomMatch) {
    const roomId = roomMatch[1];
    if (!VALID_ID_RE.test(roomId) || roomId.length > 128) return false;
    if (testCase.operation === 'get') {
      const ex = testCase.existingDoc || {};
      return ex.hostUid === testCase.auth.uid || ex.guestUid === testCase.auth.uid || ex.status === 'waiting';
    }
    const data = testCase.payload || {};
    for (const k of Object.keys(data)) {
      if (!ALLOWED_ROOM_KEYS.has(k)) return false;
    }
    const hf = data.hostFighter as Record<string, unknown> | undefined;
    if (!hf || typeof hf !== 'object' || Array.isArray(hf)) return false;
    for (const k of Object.keys(hf)) {
      if (!ALLOWED_FIGHTER_KEYS.has(k)) return false;
    }
    if (data.roomId !== roomId) return false;
    if (data.updatedAt !== 'REQUEST_TIME') return false;

    if (testCase.operation === 'create') {
      if (data.hostUid !== testCase.auth.uid || data.createdAt !== 'REQUEST_TIME') return false;
      if (hf.uid !== testCase.auth.uid) return false;
      if (data.status !== 'waiting' || data.guestUid !== '' || data.winnerUid !== '' || data.finishReason !== '') return false;
      if (data.turnNumber !== 0 || data.activeTurn !== 'host') return false;
      if ('guestFighter' in data || 'guestStatus' in data || 'lastAction' in data) return false;
      if (data.visibility === 'public' && (data.pin !== '' || data.searchBucket !== 'waiting_public')) return false;
      if (data.visibility === 'private' && (!VALID_PIN_RE.test(String(data.pin)) || data.searchBucket !== 'private')) return false;
      const sig = hf.signatureMove as Record<string, unknown> | undefined;
      if (!sig || typeof sig.name !== 'string' || !sig.name || typeof sig.power !== 'number' || !Number.isInteger(sig.power)) return false;
      if (!Array.isArray(hf.equippedMoves) || hf.equippedMoves.length > 4) return false;
      return true;
    }

    const ex = testCase.existingDoc || {};
    if (ex.status !== 'waiting' && ex.status !== 'battling') return false;
    if (data.hostUid !== ex.hostUid || data.createdAt !== ex.createdAt) return false;
    if (ex.status === 'waiting' && data.status === 'battling') {
      return testCase.auth.uid !== ex.hostUid && data.guestUid === testCase.auth.uid;
    }
    if (ex.status === 'battling') {
      const expectedUid = ex.activeTurn === 'host' ? ex.hostUid : ex.guestUid;
      if (testCase.auth.uid !== expectedUid) return false;
      return Number(data.turnNumber) === Number(ex.turnNumber) + 1;
    }
    return false;
  }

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

const VALID_FIGHTER = {
  uid: 'u1',
  tamerName: 'Tai',
  name: 'Agumon',
  speciesId: 'agumon',
  stage: 'rookie',
  crest: 'courage',
  element: 'fire',
  currentHp: 120,
  maxHp: 120,
  mp: 60,
  maxMp: 60,
  sp: 0,
  atk: 30,
  def: 20,
  spd: 25,
  brains: 22,
  signatureMove: { name: 'Pepper Breath', power: 36, type: 'fire', description: 'Fire breath', soundType: 'blast' },
  equippedMoves: [],
};

const VALID_STATUS = {
  atkStage: 0,
  defStage: 0,
  spdStage: 0,
  burnTurns: 0,
  poisonTurns: 0,
  stunned: false,
  defending: false,
  charged: false,
};

const VALID_ROOM = {
  roomId: 'r1',
  hostUid: 'u1',
  guestUid: '',
  visibility: 'private',
  searchBucket: 'private',
  pin: '4829',
  arenaId: 'cyber-dome',
  status: 'waiting',
  turnNumber: 0,
  activeTurn: 'host',
  winnerUid: '',
  finishReason: '',
  hostHeartbeatMs: 1700000000000,
  hostFighter: VALID_FIGHTER,
  hostStatus: VALID_STATUS,
  createdAt: 'REQUEST_TIME',
  updatedAt: 'REQUEST_TIME',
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
    path: '/battleRooms/r1',
    operation: 'create',
    parentUserExists: false,
    payload: VALID_ROOM,
    expectedAllowed: false,
  },
  {
    name: '3. UID Spoofing on BattleRoom',
    auth: { uid: 'u1', emailVerified: true },
    path: '/battleRooms/r1',
    operation: 'create',
    parentUserExists: true,
    payload: { ...VALID_ROOM, hostUid: 'u2' },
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
    name: '5. Path ID Poisoning (PIN)',
    auth: { uid: 'u1', emailVerified: true },
    path: '/battlePins/abcd',
    operation: 'create',
    parentUserExists: true,
    referencedRoomExistsAfter: true,
    payload: { pin: 'abcd', roomId: 'r1', hostUid: 'u1', createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expectedAllowed: false,
  },
  {
    name: '6. Shadow Ghost Field on BattleRoom',
    auth: { uid: 'u1', emailVerified: true },
    path: '/battleRooms/r1',
    operation: 'create',
    parentUserExists: true,
    payload: { ...VALID_ROOM, isRigged: true },
    expectedAllowed: false,
  },
  {
    name: '7. Shadow Ghost Field inside Fighter Map',
    auth: { uid: 'u1', emailVerified: true },
    path: '/battleRooms/r1',
    operation: 'create',
    parentUserExists: true,
    payload: { ...VALID_ROOM, hostFighter: { ...VALID_FIGHTER, godMode: true } },
    expectedAllowed: false,
  },
  {
    name: '8. Private PIN Scraping via List',
    auth: { uid: 'u1', emailVerified: true },
    path: '/battleRooms',
    operation: 'list',
    parentUserExists: true,
    existingDoc: { searchBucket: 'private' },
    expectedAllowed: false,
  },
  {
    name: '9. Terminal State Tampering on Finished Room',
    auth: { uid: 'u1', emailVerified: true },
    path: '/battleRooms/r1',
    operation: 'update',
    parentUserExists: true,
    existingDoc: { ...VALID_ROOM, status: 'finished', turnNumber: 5, guestUid: 'u2' },
    payload: { ...VALID_ROOM, status: 'battling', turnNumber: 6, guestUid: 'u2' },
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
    name: '11. Out-of-Turn Attack in BattleRoom',
    auth: { uid: 'u2', emailVerified: true },
    path: '/battleRooms/r1',
    operation: 'update',
    parentUserExists: true,
    existingDoc: { ...VALID_ROOM, status: 'battling', activeTurn: 'host', turnNumber: 1, guestUid: 'u2' },
    payload: { ...VALID_ROOM, status: 'battling', activeTurn: 'guest', turnNumber: 2, guestUid: 'u2' },
    expectedAllowed: false,
  },
  {
    name: '12. Orphaned PIN Without Matching Room',
    auth: { uid: 'u1', emailVerified: true },
    path: '/battlePins/4829',
    operation: 'create',
    parentUserExists: true,
    referencedRoomExistsAfter: false,
    payload: { pin: '4829', roomId: 'missing-room', hostUid: 'u1', createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expectedAllowed: false,
  },
  {
    name: '13. Tamers Lounge Spoofed senderUid or PII Injection',
    auth: { uid: 'u1', emailVerified: true },
    path: '/tamerLoungeMessages/msg_1',
    operation: 'create',
    parentUserExists: true,
    payload: {
      messageId: 'msg_1',
      senderUid: 'u2',
      tamerName: 'Tai',
      digimonName: 'Agumon',
      speciesId: 'agumon',
      stage: 'rookie',
      topic: 'general',
      text: 'Anyone want to battle?',
      createdAt: 'REQUEST_TIME',
    },
    expectedAllowed: false,
  },
  {
    name: '14. Tamers Lounge Valid Create Allowed',
    auth: { uid: 'u1', emailVerified: true },
    path: '/tamerLoungeMessages/msg_2',
    operation: 'create',
    parentUserExists: true,
    payload: {
      messageId: 'msg_2',
      senderUid: 'u1',
      tamerName: 'Tai',
      digimonName: 'Agumon',
      speciesId: 'agumon',
      stage: 'rookie',
      topic: 'tips',
      text: 'Train Brains at the Blackboard to unlock stronger stage moves!',
      createdAt: 'REQUEST_TIME',
    },
    expectedAllowed: true,
  },
  {
    name: '15. Tamers Lounge Immutable Update Rejected',
    auth: { uid: 'u1', emailVerified: true },
    path: '/tamerLoungeMessages/msg_2',
    operation: 'update',
    parentUserExists: true,
    payload: { text: 'edited' },
    expectedAllowed: false,
  },
  {
    name: '16. Public BattleRoom Valid Create Allowed',
    auth: { uid: 'u1', emailVerified: true },
    path: '/battleRooms/room_1796718317078_a6ci6j7n',
    operation: 'create',
    parentUserExists: true,
    payload: {
      ...VALID_ROOM,
      roomId: 'room_1796718317078_a6ci6j7n',
      visibility: 'public',
      searchBucket: 'waiting_public',
      pin: '',
    },
    expectedAllowed: true,
  },
  {
    name: '17. Public BattleRoom With Non-Empty PIN Rejected',
    auth: { uid: 'u1', emailVerified: true },
    path: '/battleRooms/room_public_bad',
    operation: 'create',
    parentUserExists: true,
    payload: {
      ...VALID_ROOM,
      roomId: 'room_public_bad',
      visibility: 'public',
      searchBucket: 'waiting_public',
      pin: '1234',
    },
    expectedAllowed: false,
  },
  {
    name: '18. Cloud Save With Charms, Rival Bestiary, Daily Bounties & Weather Schedule Allowed',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/saves/main',
    operation: 'create',
    parentUserExists: true,
    payload: {
      ownerId: 'u1',
      schemaVersion: 1,
      clientUpdatedAt: 1700000000000,
      unlockedSpeciesIds: ['agumon'],
      preferences: {
        dayNightPref: 'auto',
        savedDaytimeTheme: 'file-island',
        alertsEnabled: true,
        battleSfxEnabled: true,
      },
      pet: {
        ...VALID_PET,
        lastFedFood: 'sirloin',
        nextWeatherChangeAt: 1700010800000,
        rivalRecords: { agumon: { wins: 2, losses: 0, lastFoughtAt: 1700000000000 } },
        dailyBounties: { dateKey: '2026-12-11', streak: 1, bounties: [] },
        unlockedCharms: ['crest', 'meat'],
        equippedCharm: 'crest',
        capsuleSpins: 3,
      },
      createdAt: 'REQUEST_TIME',
      updatedAt: 'REQUEST_TIME',
    },
    expectedAllowed: true,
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
