import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  BattleFighter,
  DigimonSpecies,
  DigimonStage,
  PetState,
  TamerGuestbookGift,
  TamerPublicSnapshot,
} from '../types/digimon';
import {
  BATTLE_TECHNIQUE_CATALOG,
  getEffectiveBattleStats,
  getEquippedBattleMoves,
  getOpponentTechniquesForSpecies,
  getSpeciesElementType,
} from '../data/battleTechniques';
import { DIGIMON_DATABASE } from '../data/digidex';
import { getLocalDateKey } from './dailyBounties';
import { getEquippedTamerTitleLabel } from './digiChipsAndMastery';
import { normalizeRoomWeather } from './roomWeather';

const ALPHANUM = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function deriveTamerCode(uid: string): string {
  if (!uid) return 'DIGI01';
  let h = 2166136261;
  for (let i = 0; i < uid.length; i++) {
    h ^= uid.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let code = '';
  let val = Math.abs(h);
  for (let i = 0; i < 6; i++) {
    code += ALPHANUM[val % ALPHANUM.length];
    val = Math.floor(val / ALPHANUM.length) + (uid.charCodeAt(i % uid.length) || 7);
  }
  return code;
}

export async function publishTamerSnapshot(params: {
  pet: PetState;
  species?: DigimonSpecies;
  bestSpireFloor?: number;
}): Promise<TamerPublicSnapshot | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  const { pet, species } = params;
  if (!species || pet.stage === 'egg') return null;

  const path = `tamerSnapshots/${user.uid}`;
  const ref = doc(db, 'tamerSnapshots', user.uid);
  const effectiveStats = getEffectiveBattleStats(pet, species);
  const equippedMoves = getEquippedBattleMoves(pet, species);
  const safeStage: Exclude<DigimonStage, 'egg'> = pet.stage;
  const localBestSpire = Math.max(
    params.bestSpireFloor ?? 0,
    pet.companionSystems?.spireRecord?.bestFloor ?? 0
  );

  const payloadBase = {
    uid: user.uid,
    tamerCode: deriveTamerCode(user.uid),
    tamerName: (pet.playerName || user.displayName || 'Tamer').trim().slice(0, 40) || 'Tamer',
    tamerTitle: getEquippedTamerTitleLabel(pet).slice(0, 40),
    digimonName: (pet.nickname || species.name).trim().slice(0, 40) || species.name,
    speciesId: species.id.slice(0, 64),
    stage: safeStage,
    crest: species.crest,
    element: getSpeciesElementType(species),
    atk: Math.max(1, Math.round(effectiveStats.offense)),
    def: Math.max(1, Math.round(effectiveStats.defense)),
    spd: Math.max(1, Math.round(effectiveStats.speed)),
    brains: Math.max(1, Math.round(effectiveStats.brains)),
    maxHp: Math.max(1, Math.round(effectiveStats.maxHp)),
    maxMp: Math.max(1, Math.round(effectiveStats.maxMp)),
    signatureMove: {
      name: species.signatureMove.name.slice(0, 60),
      power: Math.max(0, Math.round(species.signatureMove.power)),
      type: species.signatureMove.type,
      description: (species.signatureMove.description || '').slice(0, 240),
      soundType: species.signatureMove.soundType || 'blast',
    },
    equippedMoveIds: equippedMoves.map((m) => m.id).slice(0, 4),
    roomTheme: (pet.activeRoomTheme || 'file-island').slice(0, 64),
    roomWeather: normalizeRoomWeather(pet.roomWeather),
    furniturePreview: (pet.placedFurniture || []).slice(0, 16).map((f) => ({
      furnitureId: String(f.furnitureId || '').slice(0, 40),
      x: Math.max(0, Math.min(100, Math.round(Number(f.x) || 50))),
      y: Math.max(0, Math.min(100, Math.round(Number(f.y) || 50))),
    })),
    bestSpireFloor: Math.max(0, Math.round(localBestSpire)),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as Partial<TamerPublicSnapshot>;
      const mergedBestSpire = Math.max(existing.bestSpireFloor || 0, payloadBase.bestSpireFloor);
      await updateDoc(ref, {
        tamerName: payloadBase.tamerName,
        tamerTitle: payloadBase.tamerTitle,
        digimonName: payloadBase.digimonName,
        speciesId: payloadBase.speciesId,
        stage: payloadBase.stage,
        crest: payloadBase.crest,
        element: payloadBase.element,
        atk: payloadBase.atk,
        def: payloadBase.def,
        spd: payloadBase.spd,
        brains: payloadBase.brains,
        maxHp: payloadBase.maxHp,
        maxMp: payloadBase.maxMp,
        signatureMove: payloadBase.signatureMove,
        equippedMoveIds: payloadBase.equippedMoveIds,
        roomTheme: payloadBase.roomTheme,
        roomWeather: payloadBase.roomWeather,
        furniturePreview: payloadBase.furniturePreview,
        bestSpireFloor: mergedBestSpire,
        updatedAt: serverTimestamp(),
      });
      return {
        ...payloadBase,
        tamerCode: existing.tamerCode || payloadBase.tamerCode,
        bestSpireFloor: mergedBestSpire,
      };
    }

    await setDoc(ref, {
      ...payloadBase,
      updatedAt: serverTimestamp(),
    });
    return payloadBase;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchTamerPlazaDirectory(): Promise<TamerPublicSnapshot[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];
  const path = 'tamerSnapshots';
  try {
    const q = query(
      collection(db, path),
      where('bestSpireFloor', '>=', 0),
      limit(40)
    );
    const snap = await getDocs(q);
    const rows: TamerPublicSnapshot[] = [];
    snap.forEach((d) => {
      const data = d.data() as TamerPublicSnapshot & { updatedAt?: { toMillis?: () => number } };
      if (data && data.uid && data.speciesId) {
        rows.push({
          ...data,
          updatedAtMs:
            typeof data.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : 0,
        });
      }
    });
    return rows.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSpireLeaderboard(): Promise<TamerPublicSnapshot[]> {
  const rows = await fetchTamerPlazaDirectory();
  return rows
    .filter((r) => (r.bestSpireFloor || 0) > 0)
    .sort((a, b) => (b.bestSpireFloor || 0) - (a.bestSpireFloor || 0))
    .slice(0, 15);
}

export async function fetchSnapshotGuestbook(targetUid: string): Promise<TamerGuestbookGift[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !targetUid) return [];
  const path = `tamerSnapshots/${targetUid}/guestbook`;
  try {
    const q = query(
      collection(db, 'tamerSnapshots', targetUid, 'guestbook'),
      where('bitsAmount', '==', 40),
      limit(25)
    );
    const snap = await getDocs(q);
    const rows: TamerGuestbookGift[] = [];
    snap.forEach((d) => {
      const data = d.data() as TamerGuestbookGift & { createdAt?: { toMillis?: () => number } };
      if (data && data.giftId) {
        rows.push({
          ...data,
          createdAtMs:
            typeof data.createdAt?.toMillis === 'function' ? data.createdAt.toMillis() : 0,
        });
      }
    });
    return rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function sendGuestbookPraiseGift(params: {
  targetUid: string;
  senderName: string;
  senderSpeciesId: string;
  note: string;
}): Promise<'sent' | 'already_sent'> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with Google first to send a room praise gift.');
  }
  if (params.targetUid === user.uid) {
    throw new Error('Visit another tamer’s room to leave a gift.');
  }
  const dateKey = getLocalDateKey();
  const giftId = `${dateKey}_${user.uid}`;
  const path = `tamerSnapshots/${params.targetUid}/guestbook/${giftId}`;
  const ref = doc(db, 'tamerSnapshots', params.targetUid, 'guestbook', giftId);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return 'already_sent';
    }
    await setDoc(ref, {
      giftId,
      dateKey,
      senderUid: user.uid,
      senderName: (params.senderName || user.displayName || 'Tamer').trim().slice(0, 40) || 'Tamer',
      senderSpeciesId: (params.senderSpeciesId || 'agumon').slice(0, 64),
      note: (params.note || 'Awesome Digi-Room!').trim().slice(0, 100) || 'Awesome Digi-Room!',
      bitsAmount: 40,
      claimed: false,
      createdAt: serverTimestamp(),
    });
    return 'sent';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function claimGuestbookGift(giftId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !giftId) return;
  const path = `tamerSnapshots/${user.uid}/guestbook/${giftId}`;
  const ref = doc(db, 'tamerSnapshots', user.uid, 'guestbook', giftId);
  try {
    await updateDoc(ref, { claimed: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function buildGhostOpponentFighter(snapshot: TamerPublicSnapshot): {
  fighter: BattleFighter;
  species: DigimonSpecies;
} {
  const fallbackSpecies = DIGIMON_DATABASE.agumon;
  const species = DIGIMON_DATABASE[snapshot.speciesId] || fallbackSpecies;
  const resolvedMoves = (snapshot.equippedMoveIds || [])
    .map((id) => BATTLE_TECHNIQUE_CATALOG.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const fighter: BattleFighter = {
    id: `ghost-${snapshot.uid}`,
    name: `${snapshot.digimonName} (Ghost)`,
    speciesId: species.id,
    stage: snapshot.stage || species.stage,
    crest: snapshot.crest || species.crest,
    element: snapshot.element || getSpeciesElementType(species),
    currentHp: Math.max(40, snapshot.maxHp),
    maxHp: Math.max(40, snapshot.maxHp),
    mp: Math.max(30, snapshot.maxMp),
    maxMp: Math.max(30, snapshot.maxMp),
    sp: 0,
    atk: Math.max(10, snapshot.atk),
    def: Math.max(10, snapshot.def),
    spd: Math.max(10, snapshot.spd),
    brains: Math.max(10, snapshot.brains),
    signatureMove: snapshot.signatureMove || species.signatureMove,
    equippedMoves:
      resolvedMoves.length > 0 ? resolvedMoves : getOpponentTechniquesForSpecies(species),
    isPlayer: false,
  };

  return { fighter, species };
}
