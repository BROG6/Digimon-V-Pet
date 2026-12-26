import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { DIGIMON_DATABASE } from '../data/digidex';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { DigimonStage, PetState, WeeklyRaidProgress } from '../types/digimon';
import { getLocalDateKey } from './dailyBounties';
import {
  getSpriteArtMode,
  isSpeciesAllowedInSpriteMode,
  resolveSpeciesIdForSpriteMode,
} from './classic2dSprites';

export type ColosseumMutatorId =
  | 'overclock_surge'
  | 'blaze_protocol'
  | 'crystal_aegis'
  | 'hyper_velocity'
  | 'eclipse_duel'
  | 'precision_duel'
  | 'soul_resonance';

export interface DailyColosseumMutator {
  id: ColosseumMutatorId;
  name: string;
  shortRule: string;
  description: string;
  accentClass: string;
  borderClass: string;
  bonusBitsPct: number;
}

export const COLOSSEUM_MUTATORS: DailyColosseumMutator[] = [
  {
    id: 'overclock_surge',
    name: 'Overclock Surge',
    shortRule: '+12 MP/Turn · -30% Tech MP Cost',
    description: 'Techniques cost 30% less MP and both fighters regenerate +12 MP after Strikes.',
    accentClass: 'text-cyan-300',
    borderClass: 'border-cyan-500/45',
    bonusBitsPct: 25,
  },
  {
    id: 'blaze_protocol',
    name: 'Blaze Protocol',
    shortRule: 'Fire & Hand +30% DMG',
    description: 'Fire and Hand techniques hit 30% harder across the arena.',
    accentClass: 'text-orange-300',
    borderClass: 'border-orange-500/45',
    bonusBitsPct: 25,
  },
  {
    id: 'crystal_aegis',
    name: 'Crystal Aegis',
    shortRule: 'Shield Heals +10% Max HP',
    description: 'Shielding restores 10% Max HP and bolsters defensive poise.',
    accentClass: 'text-emerald-300',
    borderClass: 'border-emerald-500/45',
    bonusBitsPct: 25,
  },
  {
    id: 'hyper_velocity',
    name: 'Hyper Velocity',
    shortRule: '+15% Crit · +10 SP/Turn',
    description: 'Critical hit rate surges (+15%) and attacks build +10 extra SP.',
    accentClass: 'text-amber-300',
    borderClass: 'border-amber-500/45',
    bonusBitsPct: 25,
  },
  {
    id: 'eclipse_duel',
    name: 'Holy & Shadow Eclipse',
    shortRule: 'Holy & Dark +35% DMG',
    description: 'Holy and Dark techniques surge by +35% damage.',
    accentClass: 'text-purple-300',
    borderClass: 'border-purple-500/45',
    bonusBitsPct: 25,
  },
  {
    id: 'precision_duel',
    name: 'Precision Duel',
    shortRule: 'Perfect Timing +45% DMG',
    description: 'Perfect Timing strikes surge to +45% damage (instead of +25%); untimed strikes deal -10%.',
    accentClass: 'text-yellow-300',
    borderClass: 'border-yellow-500/45',
    bonusBitsPct: 30,
  },
  {
    id: 'soul_resonance',
    name: 'Soul Resonance',
    shortRule: 'Signature Costs 35 SP',
    description: 'Signature Moves unlock at just 35 SP instead of 50 SP!',
    accentClass: 'text-pink-300',
    borderClass: 'border-pink-500/45',
    bonusBitsPct: 25,
  },
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getTodayColosseumMutator(now: number = Date.now()): DailyColosseumMutator {
  const dateKey = getLocalDateKey(now);
  const idx = hashSeed(dateKey) % COLOSSEUM_MUTATORS.length;
  return COLOSSEUM_MUTATORS[idx];
}

export function getIsoWeekKey(ts: number = Date.now()): string {
  const d = new Date(ts);
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export interface WeeklyRaidBossTemplate {
  speciesId: string;
  eventTitle: string;
  subtitle: string;
  baseHp: number;
  statScale: number;
}

export const WEEKLY_RAID_BOSSES: WeeklyRaidBossTemplate[] = [
  {
    speciesId: 'diablomon',
    eventTitle: 'Clockwork Web Anomaly',
    subtitle: 'Hyper-accelerating cyber threat multiplying inside the network core.',
    baseHp: 23000,
    statScale: 1.62,
  },
  {
    speciesId: 'apocalymon',
    eventTitle: 'Darkness Zone Sovereign',
    subtitle: 'Ancient void singularity wielding corrupted Dark Masters data.',
    baseHp: 26000,
    statScale: 1.68,
  },
  {
    speciesId: 'machinedramon',
    eventTitle: 'Infinity Cannon Siege',
    subtitle: 'Full-metal Chrome Digizoid titan charging twin Giga Cannons.',
    baseHp: 25000,
    statScale: 1.66,
  },
  {
    speciesId: 'piedmon',
    eventTitle: 'Grand Masquerade',
    subtitle: 'Master illusionist commanding four phantom Trump Swords.',
    baseHp: 22000,
    statScale: 1.6,
  },
  {
    speciesId: 'malomyotismon',
    eventTitle: 'Crimson Eclipse Raid',
    subtitle: 'Demon Lord unleashing Pandemonium Flame across the Colosseum.',
    baseHp: 24500,
    statScale: 1.66,
  },
  {
    speciesId: 'armageddemon',
    eventTitle: 'Cataclysm Swarm Zero',
    subtitle: 'Colossal fusion beast threatening every Digivice sector.',
    baseHp: 28000,
    statScale: 1.72,
  },
  {
    speciesId: 'chaosdukemon',
    eventTitle: 'Fallen Hazard Knight',
    subtitle: 'Dark Royal Knight unleashing catastrophic Demon Disaster lances.',
    baseHp: 23500,
    statScale: 1.64,
  },
  {
    speciesId: 'metalseadramon',
    eventTitle: 'Abyssal Chrome Surge',
    subtitle: 'Armored deep-net leviathan sweeping the arena with River of Power.',
    baseHp: 22500,
    statScale: 1.6,
  },
];

export interface RaidMilestoneReward {
  damageThreshold: number;
  label: string;
  bits: number;
  sirloin: number;
  vitamins: number;
  recoverySmall?: number;
  recoveryMedium?: number;
  recoveryLarge: number;
  recoveryMax: number;
}

export const RAID_DAMAGE_MILESTONES: RaidMilestoneReward[] = [
  {
    damageThreshold: 600,
    label: '600 DMG · +120 Bits · +1 Prime Sirloin',
    bits: 120,
    sirloin: 1,
    vitamins: 0,
    recoveryLarge: 0,
    recoveryMax: 0,
  },
  {
    damageThreshold: 1800,
    label: '1,800 DMG · +240 Bits · +1 HP Floppy S',
    bits: 240,
    sirloin: 0,
    vitamins: 0,
    recoverySmall: 1,
    recoveryLarge: 0,
    recoveryMax: 0,
  },
  {
    damageThreshold: 3400,
    label: '3,400 DMG · +380 Bits · +2 Vitamins · +1 Recovery Disk',
    bits: 380,
    sirloin: 0,
    vitamins: 2,
    recoveryMedium: 1,
    recoveryLarge: 0,
    recoveryMax: 0,
  },
];

export function getWeeklyRaidBossTemplate(now: number = Date.now()): WeeklyRaidBossTemplate {
  const weekKey = getIsoWeekKey(now);
  const idx = hashSeed(weekKey) % WEEKLY_RAID_BOSSES.length;
  const tpl = WEEKLY_RAID_BOSSES[idx];
  const mode = getSpriteArtMode();
  const baseSp = DIGIMON_DATABASE[tpl.speciesId] ? tpl : WEEKLY_RAID_BOSSES[0];
  const spObj = DIGIMON_DATABASE[baseSp.speciesId];
  if (spObj && isSpeciesAllowedInSpriteMode(spObj, mode)) {
    return baseSp;
  }
  const resolvedId = resolveSpeciesIdForSpriteMode(baseSp.speciesId, DIGIMON_DATABASE, mode);
  const resolvedSp = DIGIMON_DATABASE[resolvedId];
  if (!resolvedSp) return baseSp;
  return {
    ...baseSp,
    speciesId: resolvedSp.id,
  };
}

export function ensureWeeklyRaidProgress(
  pet: PetState,
  now: number = Date.now()
): WeeklyRaidProgress {
  const weekKey = getIsoWeekKey(now);
  const tpl = getWeeklyRaidBossTemplate(now);
  const existing = pet.companionSystems?.weeklyRaid;
  if (
    existing &&
    existing.weekKey === weekKey &&
    DIGIMON_DATABASE[existing.bossSpeciesId]
  ) {
    const expectedMinMaxHp = tpl.baseHp + Math.max(0, existing.clears || 0) * 10000;
    if (existing.maxHp < expectedMinMaxHp) {
      const ratio = existing.maxHp > 0 ? Math.max(0, Math.min(1, existing.remainingHp / existing.maxHp)) : 1;
      const upgradedRemainingHp =
        existing.remainingHp <= 0 ? expectedMinMaxHp : Math.max(1, Math.round(expectedMinMaxHp * ratio));
      return {
        ...existing,
        maxHp: expectedMinMaxHp,
        remainingHp: upgradedRemainingHp,
      };
    }
    return existing;
  }

  return {
    weekKey,
    bossSpeciesId: tpl.speciesId,
    remainingHp: tpl.baseHp,
    maxHp: tpl.baseHp,
    totalDamage: 0,
    bestRunDamage: 0,
    attempts: 0,
    clears: 0,
    claimedMilestones: [],
  };
}

export function applyRaidRunProgressToPet(params: {
  pet: PetState;
  damageDealt: number;
  now?: number;
  globalDefeatedBoss?: boolean;
  globalNextHp?: number;
  globalNextMaxHp?: number;
}): {
  nextPet: PetState;
  nextRaid: WeeklyRaidProgress;
  defeatedBoss: boolean;
  newlyClaimedMilestones: RaidMilestoneReward[];
  bitsRewarded: number;
} {
  const now = params.now ?? Date.now();
  const baseRaid = ensureWeeklyRaidProgress(params.pet, now);
  const dmg = Math.max(0, Math.round(params.damageDealt));
  const nextTotalDamage = baseRaid.totalDamage + dmg;
  const nextBestRun = Math.max(baseRaid.bestRunDamage, dmg);
  const rawRemaining = Math.max(0, baseRaid.remainingHp - dmg);
  const defeatedBoss =
    typeof params.globalDefeatedBoss === 'boolean'
      ? params.globalDefeatedBoss
      : rawRemaining === 0;
  const nextClears = baseRaid.clears + (defeatedBoss ? 1 : 0);

  // If boss defeated, respawn next tier with +10,000 Max HP so players face an escalating challenge
  const tpl = getWeeklyRaidBossTemplate(now);
  const nextMaxHp =
    typeof params.globalNextMaxHp === 'number'
      ? params.globalNextMaxHp
      : defeatedBoss
      ? tpl.baseHp + nextClears * 10000
      : baseRaid.maxHp;
  const nextRemainingHp =
    typeof params.globalNextHp === 'number'
      ? params.globalNextHp
      : defeatedBoss
      ? nextMaxHp
      : rawRemaining;

  const alreadyClaimed = new Set(baseRaid.claimedMilestones || []);
  const newlyClaimedMilestones: RaidMilestoneReward[] = [];
  let bitsRewarded = Math.max(35, Math.round(dmg * 0.08)) + (defeatedBoss ? 480 : 0);
  let sirloinBonus = defeatedBoss ? 2 : 0;
  let vitaminsBonus = defeatedBoss ? 1 : 0;
  let recSmallBonus = 0;
  let recMediumBonus = 0;
  let recLargeBonus = defeatedBoss ? 1 : 0;
  let recMaxBonus = 0;

  for (const milestone of RAID_DAMAGE_MILESTONES) {
    if (!alreadyClaimed.has(milestone.damageThreshold) && nextTotalDamage >= milestone.damageThreshold) {
      alreadyClaimed.add(milestone.damageThreshold);
      newlyClaimedMilestones.push(milestone);
      bitsRewarded += milestone.bits;
      sirloinBonus += milestone.sirloin;
      vitaminsBonus += milestone.vitamins;
      recSmallBonus += milestone.recoverySmall ?? 0;
      recMediumBonus += milestone.recoveryMedium ?? 0;
      recLargeBonus += milestone.recoveryLarge;
      recMaxBonus += milestone.recoveryMax;
    }
  }

  const nextRaid: WeeklyRaidProgress = {
    weekKey: baseRaid.weekKey,
    bossSpeciesId: baseRaid.bossSpeciesId,
    remainingHp: nextRemainingHp,
    maxHp: nextMaxHp,
    totalDamage: nextTotalDamage,
    bestRunDamage: nextBestRun,
    attempts: baseRaid.attempts + 1,
    clears: nextClears,
    claimedMilestones: Array.from(alreadyClaimed),
  };

  const nextPet: PetState = {
    ...params.pet,
    digiBits: (params.pet.digiBits ?? 0) + bitsRewarded,
    sirloinStock: (params.pet.sirloinStock ?? 0) + sirloinBonus,
    vitaminStock: (params.pet.vitaminStock ?? 0) + vitaminsBonus,
    recoverySmallStock: (params.pet.recoverySmallStock ?? 0) + recSmallBonus,
    recoveryMediumStock: (params.pet.recoveryMediumStock ?? 0) + recMediumBonus,
    recoveryLargeStock: (params.pet.recoveryLargeStock ?? 0) + recLargeBonus,
    recoveryMaxStock: (params.pet.recoveryMaxStock ?? 0) + recMaxBonus,
    companionSystems: {
      ...(params.pet.companionSystems || {}),
      weeklyRaid: nextRaid,
    },
  };

  return {
    nextPet,
    nextRaid,
    defeatedBoss,
    newlyClaimedMilestones,
    bitsRewarded,
  };
}

export interface WeeklyRaidLeaderboardEntry {
  entryId: string;
  weekKey: string;
  uid: string;
  tamerName: string;
  digimonName: string;
  speciesId: string;
  stage: Exclude<DigimonStage, 'egg'>;
  totalDamage: number;
  bestRunDamage: number;
  clears: number;
  updatedAtMs?: number;
}

export async function submitWeeklyRaidScore(params: {
  weekKey: string;
  tamerName: string;
  digimonName: string;
  speciesId: string;
  stage: DigimonStage;
  totalDamage: number;
  bestRunDamage: number;
  clears: number;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  if (!/^[0-9]{4}-W[0-9]{2}$/.test(params.weekKey)) return;

  const entryId = `${params.weekKey}_${user.uid}`;
  const path = `weeklyRaidScores/${entryId}`;
  const ref = doc(db, 'weeklyRaidScores', entryId);

  const safeStage: Exclude<DigimonStage, 'egg'> =
    params.stage === 'egg' ? 'rookie' : params.stage;
  const safeTamer = (params.tamerName || user.displayName || 'Tamer').trim().slice(0, 40) || 'Tamer';
  const safeDigimon = (params.digimonName || 'Digimon').trim().slice(0, 40) || 'Digimon';
  const safeSpecies = (params.speciesId || 'agumon').slice(0, 64);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existing = existingSnap.data() as Partial<WeeklyRaidLeaderboardEntry>;
      const mergedTotal = Math.max(existing.totalDamage || 0, Math.round(params.totalDamage));
      const mergedBest = Math.max(existing.bestRunDamage || 0, Math.round(params.bestRunDamage));
      const mergedClears = Math.max(existing.clears || 0, Math.round(params.clears));
      await updateDoc(ref, {
        tamerName: safeTamer,
        digimonName: safeDigimon,
        speciesId: safeSpecies,
        stage: safeStage,
        totalDamage: mergedTotal,
        bestRunDamage: mergedBest,
        clears: mergedClears,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        entryId,
        weekKey: params.weekKey,
        uid: user.uid,
        tamerName: safeTamer,
        digimonName: safeDigimon,
        speciesId: safeSpecies,
        stage: safeStage,
        totalDamage: Math.max(0, Math.round(params.totalDamage)),
        bestRunDamage: Math.max(0, Math.round(params.bestRunDamage)),
        clears: Math.max(0, Math.round(params.clears)),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchWeeklyRaidLeaderboard(
  weekKey: string
): Promise<WeeklyRaidLeaderboardEntry[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];
  const path = 'weeklyRaidScores';
  try {
    const q = query(
      collection(db, path),
      where('weekKey', '==', weekKey),
      limit(50)
    );
    const snap = await getDocs(q);
    const rows: WeeklyRaidLeaderboardEntry[] = [];
    snap.forEach((d) => {
      const data = d.data() as WeeklyRaidLeaderboardEntry;
      if (data && typeof data.totalDamage === 'number') {
        rows.push(data);
      }
    });
    return rows.sort((a, b) => b.totalDamage - a.totalDamage).slice(0, 15);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface GlobalWeeklyRaidBossState {
  weekKey: string;
  bossSpeciesId: string;
  tier: number;
  remainingHp: number;
  maxHp: number;
  totalGlobalDamage: number;
  totalAttempts: number;
  lastStrikerName: string;
  lastStrikerDamage: number;
  lastFinisherName: string;
  isLiveSynced: boolean;
}

export function getGlobalRaidMaxHp(tpl: WeeklyRaidBossTemplate, tier: number = 1): number {
  const safeTier = Math.max(1, Math.round(tier));
  return Math.min(9500000, Math.max(100000, tpl.baseHp * 6 + (safeTier - 1) * 50000));
}

export function createDefaultGlobalRaidBossState(
  weekKey: string = getIsoWeekKey(),
  tpl: WeeklyRaidBossTemplate = getWeeklyRaidBossTemplate()
): GlobalWeeklyRaidBossState {
  const maxHp = getGlobalRaidMaxHp(tpl, 1);
  return {
    weekKey,
    bossSpeciesId: tpl.speciesId,
    tier: 1,
    remainingHp: maxHp,
    maxHp,
    totalGlobalDamage: 0,
    totalAttempts: 0,
    lastStrikerName: '',
    lastStrikerDamage: 0,
    lastFinisherName: '',
    isLiveSynced: false,
  };
}

export function subscribeGlobalWeeklyRaidBoss(
  weekKey: string,
  onData: (state: GlobalWeeklyRaidBossState) => void,
  onError?: (err: unknown) => void
): () => void {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !/^[0-9]{4}-W[0-9]{2}$/.test(weekKey)) {
    return () => {};
  }
  const path = `weeklyRaidBosses/${weekKey}`;
  const ref = doc(db, 'weeklyRaidBosses', weekKey);
  const tpl = getWeeklyRaidBossTemplate();

  const unsubscribe = onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData({
          ...createDefaultGlobalRaidBossState(weekKey, tpl),
          isLiveSynced: true,
        });
        return;
      }
      const d = snap.data() as Partial<GlobalWeeklyRaidBossState>;
      const tier = Math.max(1, Math.round(typeof d.tier === 'number' ? d.tier : 1));
      const expectedMaxHp = getGlobalRaidMaxHp(tpl, tier);
      const storedMaxHp = Math.max(100, Math.round(typeof d.maxHp === 'number' ? d.maxHp : expectedMaxHp));
      const storedRemainingHp = Math.max(
        1,
        Math.min(storedMaxHp, Math.round(typeof d.remainingHp === 'number' ? d.remainingHp : storedMaxHp))
      );
      const maxHp = Math.max(storedMaxHp, expectedMaxHp);
      const remainingHp =
        storedMaxHp < expectedMaxHp
          ? Math.max(1, Math.min(maxHp, Math.round(maxHp * (storedRemainingHp / storedMaxHp))))
          : storedRemainingHp;
      onData({
        weekKey: typeof d.weekKey === 'string' ? d.weekKey : weekKey,
        bossSpeciesId: typeof d.bossSpeciesId === 'string' ? d.bossSpeciesId : tpl.speciesId,
        tier,
        remainingHp,
        maxHp,
        totalGlobalDamage: Math.max(0, Math.round(typeof d.totalGlobalDamage === 'number' ? d.totalGlobalDamage : 0)),
        totalAttempts: Math.max(0, Math.round(typeof d.totalAttempts === 'number' ? d.totalAttempts : 0)),
        lastStrikerName: typeof d.lastStrikerName === 'string' ? d.lastStrikerName : '',
        lastStrikerDamage: Math.max(0, Math.round(typeof d.lastStrikerDamage === 'number' ? d.lastStrikerDamage : 0)),
        lastFinisherName: typeof d.lastFinisherName === 'string' ? d.lastFinisherName : '',
        isLiveSynced: true,
      });
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Already logged via handleFirestoreError
      }
    }
  );
  return unsubscribe;
}

export async function applyGlobalRaidDamageTransaction(params: {
  weekKey: string;
  damageDealt: number;
  strikerName: string;
}): Promise<{
  globalState: GlobalWeeklyRaidBossState;
  defeatedBoss: boolean;
  damageApplied: number;
} | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  if (!/^[0-9]{4}-W[0-9]{2}$/.test(params.weekKey)) return null;

  const dmg = Math.max(0, Math.min(50000, Math.round(params.damageDealt)));
  const safeStriker =
    (params.strikerName || user.displayName || 'Tamer').trim().slice(0, 40) || 'Tamer';
  const path = `weeklyRaidBosses/${params.weekKey}`;
  const ref = doc(db, 'weeklyRaidBosses', params.weekKey);
  const tpl = getWeeklyRaidBossTemplate();

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        const baseMaxHp = getGlobalRaidMaxHp(tpl, 1);
        const nextRemainingHp = Math.max(1, baseMaxHp - dmg);
        const initialDoc = {
          weekKey: params.weekKey,
          bossSpeciesId: tpl.speciesId,
          tier: 1,
          remainingHp: nextRemainingHp,
          maxHp: baseMaxHp,
          totalGlobalDamage: dmg,
          totalAttempts: 1,
          lastStrikerName: safeStriker,
          lastStrikerDamage: dmg,
          lastFinisherName: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        tx.set(ref, initialDoc);
        return {
          globalState: {
            weekKey: params.weekKey,
            bossSpeciesId: tpl.speciesId,
            tier: 1,
            remainingHp: nextRemainingHp,
            maxHp: baseMaxHp,
            totalGlobalDamage: dmg,
            totalAttempts: 1,
            lastStrikerName: safeStriker,
            lastStrikerDamage: dmg,
            lastFinisherName: '',
            isLiveSynced: true,
          },
          defeatedBoss: false,
          damageApplied: dmg,
        };
      }

      const existing = snap.data() as Partial<GlobalWeeklyRaidBossState>;
      const prevTier = Math.max(1, Math.round(typeof existing.tier === 'number' ? existing.tier : 1));
      const expectedTierMaxHp = getGlobalRaidMaxHp(tpl, prevTier);
      const rawPrevMaxHp = Math.max(
        100,
        Math.round(typeof existing.maxHp === 'number' ? existing.maxHp : expectedTierMaxHp)
      );
      const rawPrevRem = Math.max(
        1,
        Math.min(rawPrevMaxHp, Math.round(typeof existing.remainingHp === 'number' ? existing.remainingHp : rawPrevMaxHp))
      );
      const prevMaxHp = Math.max(rawPrevMaxHp, expectedTierMaxHp);
      const prevRem =
        rawPrevMaxHp < expectedTierMaxHp
          ? Math.max(1, Math.min(prevMaxHp, Math.round(prevMaxHp * (rawPrevRem / rawPrevMaxHp))))
          : rawPrevRem;
      const prevTotalDmg = Math.max(
        0,
        Math.round(typeof existing.totalGlobalDamage === 'number' ? existing.totalGlobalDamage : 0)
      );
      const prevAttempts = Math.max(
        0,
        Math.round(typeof existing.totalAttempts === 'number' ? existing.totalAttempts : 0)
      );
      const prevFinisher =
        typeof existing.lastFinisherName === 'string' ? existing.lastFinisherName.slice(0, 40) : '';

      const rawRem = prevRem - dmg;
      const defeatedBoss = rawRem <= 0;
      const nextTier = defeatedBoss ? prevTier + 1 : prevTier;
      const nextMaxHp = defeatedBoss ? getGlobalRaidMaxHp(tpl, nextTier) : prevMaxHp;
      const nextRem = defeatedBoss ? nextMaxHp : rawRem;
      const nextFinisher = defeatedBoss ? safeStriker : prevFinisher;
      const nextTotalDmg = prevTotalDmg + dmg;
      const nextAttempts = prevAttempts + 1;

      tx.update(ref, {
        tier: nextTier,
        remainingHp: nextRem,
        maxHp: nextMaxHp,
        totalGlobalDamage: nextTotalDmg,
        totalAttempts: nextAttempts,
        lastStrikerName: safeStriker,
        lastStrikerDamage: dmg,
        lastFinisherName: nextFinisher,
        updatedAt: serverTimestamp(),
      });

      return {
        globalState: {
          weekKey: params.weekKey,
          bossSpeciesId:
            typeof existing.bossSpeciesId === 'string' ? existing.bossSpeciesId : tpl.speciesId,
          tier: nextTier,
          remainingHp: nextRem,
          maxHp: nextMaxHp,
          totalGlobalDamage: nextTotalDmg,
          totalAttempts: nextAttempts,
          lastStrikerName: safeStriker,
          lastStrikerDamage: dmg,
          lastFinisherName: nextFinisher,
          isLiveSynced: true,
        },
        defeatedBoss,
        damageApplied: dmg,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

