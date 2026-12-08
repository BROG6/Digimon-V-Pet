import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { BattleFighter, BattleMove, DigimonStage } from '../types/digimon';
import { CombatStatusState, createInitialCombatStatus, determineOpeningTurn } from './battleMechanics';

export type OnlineRoomVisibility = 'public' | 'private';
export type OnlineRoomStatus = 'waiting' | 'battling' | 'finished' | 'cancelled';
export type OnlineRole = 'host' | 'guest';

export type OnlineBattleActionKind =
  | 'match_start'
  | 'strike'
  | 'signature'
  | 'technique'
  | 'shield'
  | 'charge'
  | 'recovery'
  | 'stun_skip'
  | 'forfeit'
  | 'timeout_claim';

export interface OnlineBattleMoveSnapshot {
  id: string;
  name: string;
  element: string;
  power: number;
  mpCost: number;
  description: string;
  soundType: 'blast' | 'punch' | 'laser' | 'howl';
  tacticalEffect?: string;
}

export interface OnlineBattleFighter {
  uid: string;
  tamerName: string;
  name: string;
  speciesId: string;
  stage: Exclude<DigimonStage, 'egg'>;
  crest: string;
  element: string;
  currentHp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  sp: number;
  atk: number;
  def: number;
  spd: number;
  brains: number;
  signatureMove: {
    name: string;
    power: number;
    type: string;
    description: string;
    soundType?: 'blast' | 'punch' | 'laser' | 'howl';
  };
  equippedMoves: OnlineBattleMoveSnapshot[];
}

export interface OnlineBattleAction {
  seq: number;
  actorUid: string;
  actorRole: OnlineRole;
  kind: OnlineBattleActionKind;
  moveId: string;
  moveName: string;
  moveElement: string;
  movePower: number;
  motion: 'melee' | 'ranged' | 'none';
  damage: number;
  healHp: number;
  healMp: number;
  dotDamage: number;
  dodged: boolean;
  isCrit: boolean;
  typeMult: number;
  shieldBroken: boolean;
  popupText: string;
  logText: string;
  effectTags: string[];
}

export interface OnlineBattleRoom {
  roomId: string;
  hostUid: string;
  guestUid: string;
  visibility: OnlineRoomVisibility;
  searchBucket: 'waiting_public' | 'private' | 'active' | 'closed';
  pin: string;
  arenaId: string;
  status: OnlineRoomStatus;
  turnNumber: number;
  activeTurn: OnlineRole;
  winnerUid: string;
  finishReason: string;
  hostHeartbeatMs: number;
  hostFighter: OnlineBattleFighter;
  guestFighter?: OnlineBattleFighter;
  hostStatus: CombatStatusState;
  guestStatus?: CombatStatusState;
  lastAction?: OnlineBattleAction;
  createdAt?: unknown;
  updatedAt?: unknown;
  serverUpdatedAtMs?: number;
}

const VALID_BATTLE_STAGES = new Set<Exclude<DigimonStage, 'egg'>>([
  'fresh',
  'in-training',
  'rookie',
  'champion',
  'ultimate',
  'mega',
]);

const VALID_SOUND_TYPES = new Set(['blast', 'punch', 'laser', 'howl']);

const PUBLIC_ROOM_STALE_MS = 75_000;
const PIN_STALE_MS = 15 * 60 * 1000;

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.round(val) : fallback;
  const clamped = Math.max(min, Math.min(max, n));
  return clamped === 0 ? 0 : clamped;
}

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

function clampStr(val: unknown, maxLen: number, fallback: string = ''): string {
  const s = typeof val === 'string' ? val : fallback;
  return s.slice(0, maxLen);
}

function generateRoomId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `room_${Date.now()}_${rand}`;
}

function generateFourDigitPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function sanitizeCombatStatus(raw?: Partial<CombatStatusState>): CombatStatusState {
  const base = createInitialCombatStatus();
  return {
    atkStage: clampInt(raw?.atkStage, -2, 2, base.atkStage),
    defStage: clampInt(raw?.defStage, -2, 2, base.defStage),
    spdStage: clampInt(raw?.spdStage, -2, 2, base.spdStage),
    burnTurns: clampInt(raw?.burnTurns, 0, 20, base.burnTurns),
    poisonTurns: clampInt(raw?.poisonTurns, 0, 20, base.poisonTurns),
    stunned: Boolean(raw?.stunned),
    defending: Boolean(raw?.defending),
    charged: Boolean(raw?.charged),
  };
}

export function serializeFighterForOnline(
  uid: string,
  tamerName: string,
  fighter: BattleFighter
): OnlineBattleFighter {
  const safeStage: Exclude<DigimonStage, 'egg'> = VALID_BATTLE_STAGES.has(
    fighter.stage as Exclude<DigimonStage, 'egg'>
  )
    ? (fighter.stage as Exclude<DigimonStage, 'egg'>)
    : 'rookie';

  const safeSoundType = VALID_SOUND_TYPES.has(fighter.signatureMove?.soundType)
    ? fighter.signatureMove.soundType
    : 'blast';

  const safeEquipped: OnlineBattleMoveSnapshot[] = (fighter.equippedMoves || [])
    .slice(0, 4)
    .map((m: BattleMove) => {
      const moveSound = VALID_SOUND_TYPES.has(m.soundType) ? m.soundType : 'blast';
      const entry: OnlineBattleMoveSnapshot = {
        id: clampStr(m.id, 64, 'move') || 'move',
        name: clampStr(m.name, 60, 'Attack') || 'Attack',
        element: clampStr(m.element, 24, 'neutral') || 'neutral',
        power: clampInt(m.power, 0, 9999, 25),
        mpCost: clampInt(m.mpCost, 0, 9999, 10),
        description: clampStr(m.description, 240, ''),
        soundType: moveSound,
      };
      if (m.tacticalEffect) {
        entry.tacticalEffect = clampStr(m.tacticalEffect, 32, '');
      }
      return entry;
    });

  return {
    uid: clampStr(uid, 128),
    tamerName: clampStr(tamerName.trim(), 40, 'Tamer') || 'Tamer',
    name: clampStr(fighter.name, 40, 'Digimon') || 'Digimon',
    speciesId: clampStr(fighter.speciesId, 64, 'agumon') || 'agumon',
    stage: safeStage,
    crest: clampStr(fighter.crest, 40, 'courage') || 'courage',
    element: clampStr(fighter.element, 24, 'neutral') || 'neutral',
    currentHp: clampInt(fighter.currentHp, 0, 99999, 100),
    maxHp: clampInt(fighter.maxHp, 1, 99999, 100),
    mp: clampInt(fighter.mp, 0, 99999, 50),
    maxMp: clampInt(fighter.maxMp, 1, 99999, 50),
    sp: clampInt(fighter.sp, 0, 100, 0),
    atk: clampInt(fighter.atk, 1, 99999, 20),
    def: clampInt(fighter.def, 1, 99999, 15),
    spd: clampInt(fighter.spd, 1, 99999, 15),
    brains: clampInt(fighter.brains, 1, 99999, 15),
    signatureMove: {
      name: clampStr(fighter.signatureMove?.name, 60, 'Signature Attack') || 'Signature Attack',
      power: clampInt(fighter.signatureMove?.power, 0, 9999, 30),
      type: clampStr(fighter.signatureMove?.type, 24, 'fire') || 'fire',
      description: clampStr(fighter.signatureMove?.description, 240, ''),
      soundType: safeSoundType,
    },
    equippedMoves: safeEquipped,
  };
}

export function sanitizeBattleAction(action: OnlineBattleAction): OnlineBattleAction {
  return {
    seq: clampInt(action.seq, 1, 999999, 1),
    actorUid: clampStr(action.actorUid, 128),
    actorRole: action.actorRole === 'guest' ? 'guest' : 'host',
    kind: action.kind,
    moveId: clampStr(action.moveId, 64, ''),
    moveName: clampStr(action.moveName, 60, ''),
    moveElement: clampStr(action.moveElement, 24, ''),
    movePower: clampInt(action.movePower, 0, 9999, 0),
    motion: action.motion === 'melee' || action.motion === 'ranged' ? action.motion : 'none',
    damage: clampInt(action.damage, 0, 99999, 0),
    healHp: clampInt(action.healHp, 0, 99999, 0),
    healMp: clampInt(action.healMp, 0, 99999, 0),
    dotDamage: clampInt(action.dotDamage, 0, 99999, 0),
    dodged: Boolean(action.dodged),
    isCrit: Boolean(action.isCrit),
    typeMult: clampNum(action.typeMult, 0, 5, 1),
    shieldBroken: Boolean(action.shieldBroken),
    popupText: clampStr(action.popupText, 80, ''),
    logText: clampStr(action.logText, 320, ''),
    effectTags: Array.isArray(action.effectTags)
      ? action.effectTags.filter((t): t is string => typeof t === 'string').map((t) => t.slice(0, 32)).slice(0, 6)
      : [],
  };
}

export function toBattleFighter(online: OnlineBattleFighter, isPlayer: boolean): BattleFighter {
  return {
    id: isPlayer ? 'player-fighter' : 'opponent-fighter',
    name: online.name,
    speciesId: online.speciesId,
    stage: online.stage,
    crest: online.crest as BattleFighter['crest'],
    element: online.element as BattleFighter['element'],
    currentHp: online.currentHp,
    maxHp: online.maxHp,
    mp: online.mp,
    maxMp: online.maxMp,
    sp: online.sp,
    atk: online.atk,
    def: online.def,
    spd: online.spd,
    brains: online.brains,
    signatureMove: {
      name: online.signatureMove.name,
      power: online.signatureMove.power,
      type: online.signatureMove.type as BattleFighter['signatureMove']['type'],
      description: online.signatureMove.description,
      soundType: online.signatureMove.soundType || 'blast',
    },
    equippedMoves: (online.equippedMoves || []).map((m) => ({
      id: m.id,
      name: m.name,
      element: m.element as BattleMove['element'],
      power: m.power,
      mpCost: m.mpCost,
      description: m.description,
      soundType: m.soundType || 'blast',
      tacticalEffect: m.tacticalEffect as BattleMove['tacticalEffect'],
    })),
    isPlayer,
  };
}

function hydrateRoomDoc(raw: Record<string, unknown>): OnlineBattleRoom {
  const updatedAtRaw = raw.updatedAt;
  const serverUpdatedAtMs =
    updatedAtRaw instanceof Timestamp ? updatedAtRaw.toMillis() : undefined;
  return {
    ...(raw as unknown as OnlineBattleRoom),
    serverUpdatedAtMs,
  };
}

async function ensureVerifiedAuthUser(
  fallbackUser: User
): Promise<{ user: User; tokenVerified: boolean }> {
  const activeUser = auth.currentUser || fallbackUser;
  let tokenVerified = Boolean(activeUser.emailVerified);
  try {
    let res = await activeUser.getIdTokenResult();
    if (res.claims?.email_verified !== true) {
      await activeUser.getIdToken(true);
      res = await activeUser.getIdTokenResult();
    }
    tokenVerified = res.claims?.email_verified === true;
  } catch {
    try {
      await activeUser.getIdToken(true);
    } catch {
      // Fallback to JS property if token claim inspection fails
    }
  }
  return { user: activeUser, tokenVerified };
}

export async function createOnlineBattleRoom(params: {
  user: User;
  fighter: OnlineBattleFighter;
  visibility: OnlineRoomVisibility;
  arenaId: string;
}): Promise<{ roomId: string; pin: string }> {
  const { user, fighter, visibility, arenaId } = params;
  const { user: activeUser, tokenVerified } = await ensureVerifiedAuthUser(user);
  if (!tokenVerified) {
    throw new Error('Your Google account email claim is not verified. Please sign out and sign back in.');
  }
  const activeFighter: OnlineBattleFighter = stripUndefinedDeep(
    fighter.uid === activeUser.uid ? fighter : { ...fighter, uid: activeUser.uid }
  );

  const roomId = generateRoomId();
  const roomRef = doc(db, 'battleRooms', roomId);
  const safeArenaId = clampStr(arenaId, 40, 'cyber-dome') || 'cyber-dome';

  const baseRoom = {
    roomId,
    hostUid: activeUser.uid,
    guestUid: '',
    visibility,
    searchBucket: visibility === 'public' ? ('waiting_public' as const) : ('private' as const),
    pin: '',
    arenaId: safeArenaId,
    status: 'waiting' as const,
    turnNumber: 0,
    activeTurn: 'host' as const,
    winnerUid: '',
    finishReason: '',
    hostHeartbeatMs: clampInt(Date.now(), 0, Number.MAX_SAFE_INTEGER, 0),
    hostFighter: activeFighter,
    hostStatus: createInitialCombatStatus(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (visibility === 'public') {
    const path = `battleRooms/${roomId}`;
    try {
      await setDoc(roomRef, baseRoom);
      return { roomId, pin: '' };
    } catch (error) {
      let extraDiag = '';
      try {
        const tok = await activeUser.getIdTokenResult();
        const claimVerified = tok.claims?.email_verified;
        const uidOk = /^[a-zA-Z0-9_-]{1,128}$/.test(activeUser.uid);
        let listRes = 'ok';
        try {
          await getDocs(
            query(collection(db, 'battleRooms'), where('searchBucket', '==', 'waiting_public'), limit(1))
          );
        } catch (le) {
          listRes = le instanceof Error ? le.message.slice(0, 35) : 'err';
        }
        let uUpd = 'ok';
        try {
          await updateDoc(doc(db, 'users', activeUser.uid), { updatedAt: serverTimestamp() });
        } catch (ue) {
          uUpd = ue instanceof Error ? ue.message.slice(0, 40) : 'err';
        }
        let saveRes = 'ok';
        try {
          const sSnap = await getDoc(doc(db, 'users', activeUser.uid, 'saves', 'main'));
          saveRes = sSnap.exists() ? 'exists' : 'missing';
        } catch (se) {
          saveRes = se instanceof Error ? se.message.slice(0, 35) : 'err';
        }
        const fails: string[] = [];
        const hf = baseRoom.hostFighter;
        const sm = hf.signatureMove;
        const hs = baseRoom.hostStatus;
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(baseRoom.roomId)) fails.push('roomId');
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(baseRoom.hostUid)) fails.push('hostUid');
        if (hf.uid !== baseRoom.hostUid) fails.push('hfUid');
        if (typeof hf.tamerName !== 'string' || hf.tamerName.length > 40) fails.push('tamer');
        if (typeof hf.name !== 'string' || hf.name.length < 1 || hf.name.length > 40) fails.push('name');
        if (typeof hf.speciesId !== 'string' || hf.speciesId.length < 1 || hf.speciesId.length > 64) fails.push('sp');
        if (!VALID_BATTLE_STAGES.has(hf.stage)) fails.push('stg');
        if (typeof hf.crest !== 'string' || hf.crest.length < 1 || hf.crest.length > 40) fails.push('crest');
        if (typeof hf.element !== 'string' || hf.element.length < 1 || hf.element.length > 24) fails.push('el');
        if (!Number.isInteger(hf.currentHp) || hf.currentHp < 0 || hf.currentHp > 99999) fails.push('hp');
        if (!Number.isInteger(hf.maxHp) || hf.maxHp < 1 || hf.maxHp > 99999) fails.push('mhp');
        if (!Number.isInteger(hf.mp) || hf.mp < 0 || hf.mp > 99999) fails.push('mp');
        if (!Number.isInteger(hf.maxMp) || hf.maxMp < 1 || hf.maxMp > 99999) fails.push('mmp');
        if (!Number.isInteger(hf.sp) || hf.sp < 0 || hf.sp > 100) fails.push('spv');
        if (!Number.isInteger(hf.atk) || hf.atk < 1 || hf.atk > 99999) fails.push('atk');
        if (!Number.isInteger(hf.def) || hf.def < 1 || hf.def > 99999) fails.push('def');
        if (!Number.isInteger(hf.spd) || hf.spd < 1 || hf.spd > 99999) fails.push('spd');
        if (!Number.isInteger(hf.brains) || hf.brains < 1 || hf.brains > 99999) fails.push('br');
        if (typeof sm.name !== 'string' || sm.name.length < 1 || sm.name.length > 60) fails.push('smN');
        if (!Number.isInteger(sm.power) || sm.power < 0 || sm.power > 9999) fails.push('smP');
        if (typeof sm.type !== 'string' || sm.type.length < 1 || sm.type.length > 24) fails.push('smT');
        if (typeof sm.description !== 'string' || sm.description.length > 240) fails.push('smD');
        if (sm.soundType !== undefined && !VALID_SOUND_TYPES.has(sm.soundType)) fails.push('smS');
        if (!Array.isArray(hf.equippedMoves) || hf.equippedMoves.length > 4) fails.push('eqL');
        if (!Number.isInteger(baseRoom.hostHeartbeatMs) || baseRoom.hostHeartbeatMs < 0) fails.push('hb');
        if (Object.keys(hs).length !== 8) fails.push('hsK');
        const simRes = fails.length === 0 ? 'ok' : fails.join(',');
        extraDiag = ` [claim:${String(claimVerified)}, uidOk:${uidOk}, list:${listRes}, uUpd:${uUpd}, save:${saveRes}, sim:${simRes}]`;
      } catch {}
      const wrapped =
        error instanceof Error
          ? new Error(`${error.message}${extraDiag}`)
          : new Error(`${String(error)}${extraDiag}`);
      handleFirestoreError(wrapped, OperationType.CREATE, path);
    }
  }

  // Private PIN room: claim an unused or stale 4-digit PIN cleanly after creating the room
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidateRoomId = attempt === 0 ? roomId : generateRoomId();
    const candidateRoomRef = attempt === 0 ? roomRef : doc(db, 'battleRooms', candidateRoomId);
    const candidateRoomPath = `battleRooms/${candidateRoomId}`;

    const pin = generateFourDigitPin();
    const pinPath = `battlePins/${pin}`;
    const pinRef = doc(db, 'battlePins', pin);

    let existingPinSnap;
    try {
      existingPinSnap = await getDoc(pinRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, pinPath);
    }

    let isReclaim = false;
    if (existingPinSnap.exists()) {
      const pinData = existingPinSnap.data() as {
        roomId?: string;
        hostUid?: string;
        updatedAt?: unknown;
      };
      const pinUpdatedMs =
        pinData.updatedAt instanceof Timestamp ? pinData.updatedAt.toMillis() : 0;
      const isPinExpired = pinUpdatedMs > 0 && Date.now() - pinUpdatedMs > PIN_STALE_MS;

      let canReclaim = pinData.hostUid === activeUser.uid || isPinExpired;
      if (!canReclaim && pinData.roomId) {
        try {
          const oldRoomSnap = await getDoc(doc(db, 'battleRooms', pinData.roomId));
          if (!oldRoomSnap.exists() || oldRoomSnap.data()?.status !== 'waiting') {
            canReclaim = true;
          }
        } catch {
          canReclaim = false;
        }
      }
      if (!canReclaim) continue;
      isReclaim = true;
    }

    try {
      await setDoc(candidateRoomRef, {
        ...baseRoom,
        roomId: candidateRoomId,
        pin,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, candidateRoomPath);
    }

    try {
      if (!isReclaim) {
        await setDoc(pinRef, {
          pin,
          roomId: candidateRoomId,
          hostUid: activeUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(pinRef, {
          roomId: candidateRoomId,
          hostUid: activeUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
      return { roomId: candidateRoomId, pin };
    } catch (error) {
      try {
        await updateDoc(candidateRoomRef, {
          status: 'cancelled',
          searchBucket: 'closed',
          finishReason: 'cancelled',
          updatedAt: serverTimestamp(),
        });
      } catch {}

      if (attempt === 9) {
        handleFirestoreError(error, OperationType.WRITE, pinPath);
      }
    }
  }

  throw new Error('Unable to allocate a 4-digit battle room PIN. Please try again.');
}

export function formatOnlineBattleError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  let detail = raw;
  let path = '';
  let emailVerified: boolean | null | undefined;
  let userId: string | null | undefined;
  let op: string | undefined;

  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as {
        error?: string;
        path?: string;
        operationType?: string;
        authInfo?: { userId?: string | null; emailVerified?: boolean | null };
      };
      if (parsed.error) detail = parsed.error;
      if (parsed.path) path = parsed.path;
      op = parsed.operationType;
      emailVerified = parsed.authInfo?.emailVerified;
      userId = parsed.authInfo?.userId;
    } catch {}
  }

  const lower = detail.toLowerCase();
  if (lower.includes('quota exceeded')) {
    return 'Online PvP daily Firestore quota was reached. Please try again after midnight Pacific.';
  }
  if (lower.includes('offline') || lower.includes('network') || lower.includes('unavailable')) {
    return 'Network unavailable. Check your internet connection and try again.';
  }
  if (lower.includes('permission') || lower.includes('insufficient')) {
    if (!userId) {
      return 'Not signed in to Google Auth. Please sign in with Google and try again.';
    }
    if (emailVerified === false) {
      return 'Your Google account email must be verified before creating an online battle room.';
    }
    const cleanDetail = detail.trim().slice(0, 420);
    const diag = `op:${op || 'write'}, verified:${String(emailVerified)}`;
    return path
      ? `Online battle permission error on ${path} (${diag})${cleanDetail ? `: ${cleanDetail}` : '.'}`
      : `Online battle permission error (${diag})${cleanDetail ? `: ${cleanDetail}` : '.'}`;
  }
  if (detail && detail.length > 0 && detail.length < 300 && !detail.startsWith('{')) {
    return detail;
  }
  return fallback;
}

export async function sendBattleRoomHeartbeat(roomId: string): Promise<void> {
  const path = `battleRooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'battleRooms', roomId), {
      hostHeartbeatMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('Missing or insufficient permissions')) {
      // Room may have just transitioned to battling/cancelled concurrently
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelWaitingBattleRoom(roomId: string, pin?: string): Promise<void> {
  const roomPath = `battleRooms/${roomId}`;
  try {
    const roomRef = doc(db, 'battleRooms', roomId);
    const snap = await getDoc(roomRef);
    if (snap.exists() && snap.data()?.status === 'waiting') {
      await updateDoc(roomRef, {
        status: 'cancelled',
        searchBucket: 'closed',
        finishReason: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (!msg.includes('Missing or insufficient permissions')) {
      handleFirestoreError(error, OperationType.UPDATE, roomPath);
    }
  }

  if (pin && /^\d{4}$/.test(pin)) {
    const pinPath = `battlePins/${pin}`;
    try {
      const uid = auth.currentUser?.uid;
      const pinRef = doc(db, 'battlePins', pin);
      const pinSnap = await getDoc(pinRef);
      if (pinSnap.exists() && pinSnap.data()?.hostUid === uid) {
        await deleteDoc(pinRef);
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (!msg.includes('Missing or insufficient permissions')) {
        handleFirestoreError(error, OperationType.DELETE, pinPath);
      }
    }
  }
}

export async function joinBattleRoomById(params: {
  roomId: string;
  user: User;
  fighter: OnlineBattleFighter;
}): Promise<{ ok: true; room: OnlineBattleRoom } | { ok: false; error: string }> {
  const { roomId, user, fighter } = params;
  const { user: activeUser } = await ensureVerifiedAuthUser(user);
  const activeFighter: OnlineBattleFighter =
    fighter.uid === activeUser.uid ? fighter : { ...fighter, uid: activeUser.uid };
  const path = `battleRooms/${roomId}`;
  const roomRef = doc(db, 'battleRooms', roomId);

  try {
    const result = await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) {
        return { ok: false as const, error: 'Battle room no longer exists.' };
      }
      const room = hydrateRoomDoc(snap.data() as Record<string, unknown>);
      if (room.status !== 'waiting' || room.guestUid) {
        return { ok: false as const, error: 'That battle room is already full or closed.' };
      }
      if (room.hostUid === activeUser.uid) {
        return {
          ok: false as const,
          error: 'You cannot join your own room using the same Google account.',
        };
      }

      const opening = determineOpeningTurn(
        room.hostFighter.name,
        room.hostFighter.spd,
        activeFighter.name,
        activeFighter.spd
      );
      const firstTurn: OnlineRole = opening.playerFirst ? 'host' : 'guest';
      const guestStatus = createInitialCombatStatus();
      const startAction = sanitizeBattleAction({
        seq: 1,
        actorUid: activeUser.uid,
        actorRole: 'guest',
        kind: 'match_start',
        moveId: '',
        moveName: '',
        moveElement: '',
        movePower: 0,
        motion: 'none',
        damage: 0,
        healHp: 0,
        healMp: 0,
        dotDamage: 0,
        dodged: false,
        isCrit: false,
        typeMult: 1,
        shieldBroken: false,
        popupText: '',
        logText: opening.logText,
        effectTags: [],
      });

      tx.update(roomRef, {
        guestUid: activeUser.uid,
        guestFighter: activeFighter,
        guestStatus,
        status: 'battling',
        searchBucket: 'active',
        turnNumber: 1,
        activeTurn: firstTurn,
        lastAction: startAction,
        updatedAt: serverTimestamp(),
      });

      return {
        ok: true as const,
        room: {
          ...room,
          guestUid: activeUser.uid,
          guestFighter: activeFighter,
          guestStatus,
          status: 'battling' as const,
          searchBucket: 'active' as const,
          turnNumber: 1,
          activeTurn: firstTurn,
          lastAction: startAction,
        },
      };
    });

    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function findAndJoinPublicBattle(params: {
  user: User;
  fighter: OnlineBattleFighter;
}): Promise<{ found: true; room: OnlineBattleRoom } | { found: false }> {
  const { user, fighter } = params;
  const { user: activeUser } = await ensureVerifiedAuthUser(user);
  const path = 'battleRooms';

  let docs;
  try {
    const q = query(
      collection(db, path),
      where('searchBucket', '==', 'waiting_public'),
      limit(15)
    );
    const snap = await getDocs(q);
    docs = snap.docs;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }

  const now = Date.now();
  const candidates = docs
    .map((d) => hydrateRoomDoc(d.data() as Record<string, unknown>))
    .filter((room) => {
      if (room.status !== 'waiting' || room.guestUid) return false;
      if (room.hostUid === activeUser.uid) return false;
      const serverAgeOk =
        typeof room.serverUpdatedAtMs === 'number' &&
        now - room.serverUpdatedAtMs <= PUBLIC_ROOM_STALE_MS;
      const heartbeatAgeOk =
        typeof room.hostHeartbeatMs === 'number' &&
        now - room.hostHeartbeatMs <= PUBLIC_ROOM_STALE_MS;
      return serverAgeOk || heartbeatAgeOk;
    })
    .sort((a, b) => (b.serverUpdatedAtMs || b.hostHeartbeatMs || 0) - (a.serverUpdatedAtMs || a.hostHeartbeatMs || 0));

  for (const candidate of candidates) {
    const joined = await joinBattleRoomById({
      roomId: candidate.roomId,
      user: activeUser,
      fighter,
    });
    if (joined.ok) {
      return { found: true, room: joined.room };
    }
  }

  return { found: false };
}

export async function joinBattleRoomByPin(params: {
  pin: string;
  user: User;
  fighter: OnlineBattleFighter;
}): Promise<{ ok: true; room: OnlineBattleRoom } | { ok: false; error: string }> {
  const cleanPin = params.pin.replace(/\D/g, '').slice(0, 4);
  if (!/^\d{4}$/.test(cleanPin)) {
    return { ok: false, error: 'Please enter a valid 4-digit room PIN.' };
  }
  await ensureVerifiedAuthUser(params.user);

  const pinPath = `battlePins/${cleanPin}`;
  let pinSnap;
  try {
    pinSnap = await getDoc(doc(db, 'battlePins', cleanPin));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, pinPath);
  }

  if (!pinSnap.exists()) {
    return { ok: false, error: `No active battle room found for PIN ${cleanPin}.` };
  }

  const pinData = pinSnap.data() as { roomId?: string };
  if (!pinData?.roomId) {
    return { ok: false, error: `Room PIN ${cleanPin} is invalid or expired.` };
  }

  const joined = await joinBattleRoomById({
    roomId: pinData.roomId,
    user: params.user,
    fighter: params.fighter,
  });
  if (!joined.ok) {
    return { ok: false, error: 'error' in joined ? joined.error : 'Could not join battle room.' };
  }
  return { ok: true, room: joined.room };
}

export function subscribeToBattleRoom(
  roomId: string,
  onRoomData: (room: OnlineBattleRoom | null) => void,
  onRoomError: (error: unknown) => void
): Unsubscribe {
  const path = `battleRooms/${roomId}`;
  const roomRef = doc(db, 'battleRooms', roomId);

  return onSnapshot(
    roomRef,
    (snap) => {
      if (!snap.exists()) {
        onRoomData(null);
        return;
      }
      onRoomData(hydrateRoomDoc(snap.data() as Record<string, unknown>));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onRoomError(wrapped);
      }
    }
  );
}

export async function submitOnlineBattleTurn(params: {
  roomId: string;
  myUid: string;
  myRole: OnlineRole;
  expectedTurnNumber: number;
  hostFighter: OnlineBattleFighter;
  guestFighter: OnlineBattleFighter;
  hostStatus: CombatStatusState;
  guestStatus: CombatStatusState;
  nextActiveTurn: OnlineRole;
  action: OnlineBattleAction;
  winnerUid?: string;
}): Promise<boolean> {
  const {
    roomId,
    myUid,
    myRole,
    expectedTurnNumber,
    hostFighter,
    guestFighter,
    hostStatus,
    guestStatus,
    nextActiveTurn,
    action,
    winnerUid = '',
  } = params;
  const path = `battleRooms/${roomId}`;
  const roomRef = doc(db, 'battleRooms', roomId);
  const safeHostStatus = sanitizeCombatStatus(hostStatus);
  const safeGuestStatus = sanitizeCombatStatus(guestStatus);
  const safeAction = sanitizeBattleAction(action);
  const isFinished = Boolean(winnerUid);
  const clampOnlineFighter = (f: OnlineBattleFighter): OnlineBattleFighter => ({
    ...f,
    currentHp: clampInt(f.currentHp, 0, 99999, 0),
    maxHp: clampInt(f.maxHp, 1, 99999, 100),
    mp: clampInt(f.mp, 0, 99999, 0),
    maxMp: clampInt(f.maxMp, 1, 99999, 50),
    sp: clampInt(f.sp, 0, 100, 0),
    atk: clampInt(f.atk, 1, 99999, 20),
    def: clampInt(f.def, 1, 99999, 15),
    spd: clampInt(f.spd, 1, 99999, 15),
    brains: clampInt(f.brains, 1, 99999, 15),
  });

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) return false;
      const room = snap.data() as OnlineBattleRoom;
      if (room.status !== 'battling') return false;
      if (room.turnNumber !== expectedTurnNumber) return false;
      if (room.activeTurn !== myRole) return false;
      const expectedUid = myRole === 'host' ? room.hostUid : room.guestUid;
      if (expectedUid !== myUid) return false;

      tx.update(roomRef, {
        hostFighter: clampOnlineFighter(hostFighter),
        guestFighter: clampOnlineFighter(guestFighter),
        hostStatus: safeHostStatus,
        guestStatus: safeGuestStatus,
        turnNumber: expectedTurnNumber + 1,
        activeTurn: nextActiveTurn,
        lastAction: safeAction,
        status: isFinished ? 'finished' : 'battling',
        winnerUid: isFinished ? winnerUid : '',
        finishReason: isFinished ? 'ko' : '',
        searchBucket: isFinished ? 'closed' : 'active',
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function forfeitOnlineBattleRoom(params: {
  roomId: string;
  myUid: string;
  myRole: OnlineRole;
  myName: string;
}): Promise<void> {
  const { roomId, myUid, myRole, myName } = params;
  const path = `battleRooms/${roomId}`;
  const roomRef = doc(db, 'battleRooms', roomId);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) return;
      const room = snap.data() as OnlineBattleRoom;
      if (room.status !== 'battling') return;
      const opponentUid = myRole === 'host' ? room.guestUid : room.hostUid;
      if (!opponentUid || opponentUid === myUid) return;

      const forfeitAction = sanitizeBattleAction({
        seq: (room.lastAction?.seq || room.turnNumber || 1) + 1,
        actorUid: myUid,
        actorRole: myRole,
        kind: 'forfeit',
        moveId: '',
        moveName: '',
        moveElement: '',
        movePower: 0,
        motion: 'none',
        damage: 0,
        healHp: 0,
        healMp: 0,
        dotDamage: 0,
        dodged: false,
        isCrit: false,
        typeMult: 1,
        shieldBroken: false,
        popupText: '',
        logText: `${myName} forfeited the Colosseum match!`,
        effectTags: [],
      });

      tx.update(roomRef, {
        status: 'finished',
        winnerUid: opponentUid,
        finishReason: 'forfeit',
        searchBucket: 'closed',
        lastAction: forfeitAction,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (!msg.includes('Missing or insufficient permissions')) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function claimOnlineTimeoutVictory(params: {
  roomId: string;
  myUid: string;
  myRole: OnlineRole;
  myName: string;
}): Promise<{ ok: boolean; reason?: string }> {
  const { roomId, myUid, myRole, myName } = params;
  const path = `battleRooms/${roomId}`;
  const roomRef = doc(db, 'battleRooms', roomId);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) return { ok: false, reason: 'Room no longer exists.' };
      const room = snap.data() as OnlineBattleRoom;
      if (room.status !== 'battling') return { ok: false, reason: 'Match already ended.' };

      const timeoutAction = sanitizeBattleAction({
        seq: (room.lastAction?.seq || room.turnNumber || 1) + 1,
        actorUid: myUid,
        actorRole: myRole,
        kind: 'timeout_claim',
        moveId: '',
        moveName: '',
        moveElement: '',
        movePower: 0,
        motion: 'none',
        damage: 0,
        healHp: 0,
        healMp: 0,
        dotDamage: 0,
        dodged: false,
        isCrit: false,
        typeMult: 1,
        shieldBroken: false,
        popupText: '',
        logText: `${myName} claimed victory after opponent timed out!`,
        effectTags: [],
      });

      tx.update(roomRef, {
        status: 'finished',
        winnerUid: myUid,
        finishReason: 'timeout',
        searchBucket: 'closed',
        lastAction: timeoutAction,
        updatedAt: serverTimestamp(),
      });
      return { ok: true };
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('Missing or insufficient permissions')) {
      return {
        ok: false,
        reason: 'Wait until 45 seconds have passed since the last turn update.',
      };
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
