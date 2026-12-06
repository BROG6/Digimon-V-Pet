import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { DigimonStage } from '../types/digimon';

export type LoungeTopic = 'general' | 'tips' | 'battle_pin';

export interface TamerLoungeMessage {
  messageId: string;
  senderUid: string;
  tamerName: string;
  digimonName: string;
  speciesId: string;
  stage: DigimonStage;
  topic: LoungeTopic;
  text: string;
  createdAt?: unknown;
  createdAtMs: number;
}

const VALID_STAGES = new Set<DigimonStage>([
  'egg',
  'fresh',
  'in-training',
  'rookie',
  'champion',
  'ultimate',
  'mega',
]);

const VALID_TOPICS = new Set<LoungeTopic>(['general', 'tips', 'battle_pin']);

function clampStr(val: unknown, maxLen: number, fallback: string): string {
  const clean = typeof val === 'string' ? val.trim() : '';
  return (clean || fallback).slice(0, maxLen);
}

function generateMessageId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `msg_${Date.now()}_${rand}`;
}

async function ensureVerifiedLoungeUser(
  fallbackUser: User
): Promise<{ user: User; tokenVerified: boolean }> {
  const activeUser = auth.currentUser || fallbackUser;
  let tokenVerified = Boolean(activeUser.emailVerified);
  try {
    let res = await activeUser.getIdTokenResult();
    tokenVerified = res.claims?.email_verified === true;
    if (!tokenVerified) {
      await activeUser.getIdToken(true);
      res = await activeUser.getIdTokenResult();
      tokenVerified = res.claims?.email_verified === true;
    }
  } catch {
    // Fallback to JS property
  }
  return { user: activeUser, tokenVerified };
}

export function subscribeToTamerLounge(
  onMessages: (messages: TamerLoungeMessage[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const path = 'tamerLoungeMessages';
  const q = query(
    collection(db, path),
    where('createdAt', '>=', Timestamp.fromMillis(0)),
    orderBy('createdAt', 'desc'),
    limit(60)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: TamerLoungeMessage[] = snapshot.docs.map((docSnap) => {
        const raw = docSnap.data() as Record<string, unknown>;
        const createdRaw = raw.createdAt;
        const createdAtMs =
          createdRaw instanceof Timestamp ? createdRaw.toMillis() : Date.now();
        const rawStage = String(raw.stage || 'rookie') as DigimonStage;
        const rawTopic = String(raw.topic || 'general') as LoungeTopic;

        return {
          messageId: String(raw.messageId || docSnap.id),
          senderUid: String(raw.senderUid || ''),
          tamerName: clampStr(raw.tamerName, 40, 'Tamer'),
          digimonName: clampStr(raw.digimonName, 40, 'Digimon'),
          speciesId: clampStr(raw.speciesId, 64, 'agumon'),
          stage: VALID_STAGES.has(rawStage) ? rawStage : 'rookie',
          topic: VALID_TOPICS.has(rawTopic) ? rawTopic : 'general',
          text: clampStr(raw.text, 280, ''),
          createdAt: createdRaw,
          createdAtMs,
        };
      });

      // Display oldest -> newest chronologically like a live chatroom
      parsed.sort((a, b) => a.createdAtMs - b.createdAtMs);
      onMessages(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function sendTamerLoungeMessage(params: {
  user: User;
  tamerName: string;
  digimonName: string;
  speciesId: string;
  stage: DigimonStage;
  topic: LoungeTopic;
  text: string;
}): Promise<string> {
  const { user, tamerName, digimonName, speciesId, stage, topic, text } = params;
  const cleanText = text.trim().slice(0, 280);
  if (!cleanText) {
    throw new Error('Please enter a message before sending.');
  }

  const { user: activeUser, tokenVerified } = await ensureVerifiedLoungeUser(user);
  if (!tokenVerified) {
    throw new Error('Your Google account email must be verified to chat in Tamers Lounge.');
  }

  const messageId = generateMessageId();
  const path = `tamerLoungeMessages/${messageId}`;
  const safeStage: DigimonStage = VALID_STAGES.has(stage) ? stage : 'rookie';
  const safeTopic: LoungeTopic = VALID_TOPICS.has(topic) ? topic : 'general';

  try {
    await setDoc(doc(db, 'tamerLoungeMessages', messageId), {
      messageId,
      senderUid: activeUser.uid,
      tamerName: clampStr(tamerName, 40, activeUser.displayName || 'Tamer'),
      digimonName: clampStr(digimonName, 40, 'Digimon'),
      speciesId: clampStr(speciesId, 64, 'agumon'),
      stage: safeStage,
      topic: safeTopic,
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    return messageId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTamerLoungeMessage(messageId: string): Promise<void> {
  const cleanId = messageId.trim().slice(0, 128);
  if (!cleanId) return;
  const path = `tamerLoungeMessages/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'tamerLoungeMessages', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function formatTamerLoungeError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  let detail = raw;
  let userId: string | null | undefined;
  let emailVerified: boolean | null | undefined;

  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as {
        error?: string;
        authInfo?: { userId?: string | null; emailVerified?: boolean | null };
      };
      if (parsed.error) detail = parsed.error;
      userId = parsed.authInfo?.userId;
      emailVerified = parsed.authInfo?.emailVerified;
    } catch {}
  }

  const lower = detail.toLowerCase();
  if (lower.includes('quota exceeded')) {
    return 'Daily Firestore quota reached. Please try again after midnight Pacific.';
  }
  if (lower.includes('offline') || lower.includes('network') || lower.includes('unavailable')) {
    return 'Network unavailable. Check your internet connection and try again.';
  }
  if (lower.includes('permission') || lower.includes('insufficient')) {
    if (!userId) {
      return 'Sign in with Google to read and post in the Tamers Lounge.';
    }
    if (emailVerified === false) {
      return 'Your Google account email must be verified before chatting.';
    }
    return 'Unable to access Tamers Lounge due to Firestore permissions.';
  }
  if (detail && detail.length > 0 && detail.length < 180 && !detail.startsWith('{')) {
    return detail;
  }
  return fallback;
}
