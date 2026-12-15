import { DailyBountiesState, DailyBounty, DailyBountyKind, PetState } from '../types/digimon';

interface BountyTemplate {
  kind: DailyBountyKind;
  title: string;
  description: string;
  target: number;
  rewardBits: number;
  rewardLabel: string;
  rewardKind: DailyBounty['rewardKind'];
  rewardQty: number;
}

const BOUNTY_POOL: BountyTemplate[] = [
  {
    kind: 'win_battles',
    title: 'Arena Striker',
    description: 'Win 2 Colosseum or Adventure battles',
    target: 2,
    rewardBits: 95,
    rewardLabel: '+95 Bits · +1 HP Floppy S',
    rewardKind: 'recovery_small',
    rewardQty: 1,
  },
  {
    kind: 'train_sessions',
    title: 'Dojo Discipline',
    description: 'Complete 3 Training or Sparring rounds',
    target: 3,
    rewardBits: 80,
    rewardLabel: '+80 Bits · +2 Digi-Berries',
    rewardKind: 'berries',
    rewardQty: 2,
  },
  {
    kind: 'feed_favorite',
    title: 'Gourmet Tamer',
    description: 'Feed your Digimon 3 times today',
    target: 3,
    rewardBits: 75,
    rewardLabel: '+75 Bits · +1 Prime Sirloin',
    rewardKind: 'sirloin',
    rewardQty: 1,
  },
  {
    kind: 'room_play',
    title: 'Playful Bond',
    description: 'Play with Ball, Laser, or Praise 3 times',
    target: 3,
    rewardBits: 70,
    rewardLabel: '+70 Bits · +2 Digi-Berries',
    rewardKind: 'berries',
    rewardQty: 2,
  },
  {
    kind: 'clean_care',
    title: 'Spotless Partner',
    description: 'Flush poop, heal sickness, or rub pet 2 times',
    target: 2,
    rewardBits: 65,
    rewardLabel: '+65 Bits · +2 Digi-Berries',
    rewardKind: 'berries',
    rewardQty: 2,
  },
];

export function getLocalDateKey(ts: number = Date.now()): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getYesterdayDateKey(ts: number = Date.now()): string {
  return getLocalDateKey(ts - 24 * 60 * 60 * 1000);
}

function hashDateSeed(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function generateBountiesForDate(dateKey: string): DailyBounty[] {
  const seed = hashDateSeed(dateKey);
  const picked: BountyTemplate[] = [];
  const pool = [...BOUNTY_POOL];
  let cursor = seed;
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const idx = cursor % pool.length;
    picked.push(pool.splice(idx, 1)[0]);
    cursor = Math.floor(cursor / 3) + 17;
  }

  return picked.map((tpl, idx) => ({
    id: `${dateKey}-${tpl.kind}-${idx}`,
    kind: tpl.kind,
    title: tpl.title,
    description: tpl.description,
    target: tpl.target,
    progress: 0,
    claimed: false,
    rewardBits: tpl.rewardBits,
    rewardLabel: tpl.rewardLabel,
    rewardKind: tpl.rewardKind,
    rewardQty: tpl.rewardQty,
  }));
}

export function ensureTodayDailyBounties(
  current: DailyBountiesState | undefined,
  now: number = Date.now()
): DailyBountiesState {
  const today = getLocalDateKey(now);
  if (current && current.dateKey === today && Array.isArray(current.bounties) && current.bounties.length === 3) {
    return current;
  }
  const yesterday = getYesterdayDateKey(now);
  const keepStreak =
    current && (current.lastStreakDateKey === yesterday || current.lastStreakDateKey === today)
      ? current.streak
      : 0;

  return {
    dateKey: today,
    streak: keepStreak,
    lastStreakDateKey: current?.lastStreakDateKey,
    bounties: generateBountiesForDate(today),
  };
}

export function advanceDailyBountyState(
  current: DailyBountiesState | undefined,
  kind: DailyBountyKind,
  amount: number = 1,
  now: number = Date.now()
): DailyBountiesState {
  const ensured = ensureTodayDailyBounties(current, now);
  let changed = false;
  const nextBounties = ensured.bounties.map((b) => {
    if (b.kind !== kind || b.progress >= b.target) return b;
    changed = true;
    return {
      ...b,
      progress: Math.min(b.target, b.progress + Math.max(1, amount)),
    };
  });

  if (!changed && current?.dateKey === ensured.dateKey) return ensured;
  return {
    ...ensured,
    bounties: nextBounties,
  };
}

export function applyDailyBountyClaim(
  pet: PetState,
  bountyId: string,
  now: number = Date.now()
): { nextPet: PetState; rewardText: string; streakBonusAwarded: boolean } | null {
  const ensured = ensureTodayDailyBounties(pet.dailyBounties, now);
  const target = ensured.bounties.find((b) => b.id === bountyId);
  if (!target || target.claimed || target.progress < target.target) {
    return null;
  }

  const nextBounties = ensured.bounties.map((b) =>
    b.id === bountyId ? { ...b, claimed: true } : b
  );
  const allClaimed = nextBounties.every((b) => b.claimed);
  const today = ensured.dateKey;
  let nextStreak = ensured.streak;
  let nextLastStreak = ensured.lastStreakDateKey;
  let streakBonusBits = 0;
  let streakBonusAwarded = false;

  if (allClaimed && nextLastStreak !== today) {
    nextStreak = (ensured.streak || 0) + 1;
    nextLastStreak = today;
    streakBonusBits = Math.min(200, 50 + nextStreak * 20);
    streakBonusAwarded = true;
  }

  const nextPet: PetState = {
    ...pet,
    digiBits: (pet.digiBits ?? 0) + target.rewardBits + streakBonusBits,
    sirloinStock:
      (pet.sirloinStock ?? 0) + (target.rewardKind === 'sirloin' ? target.rewardQty : 0),
    berryStock:
      (pet.berryStock ?? 0) + (target.rewardKind === 'berries' ? target.rewardQty : 0),
    recoverySmallStock:
      (pet.recoverySmallStock ?? 0) +
      (target.rewardKind === 'recovery_small' ? target.rewardQty : 0),
    recoveryMediumStock:
      (pet.recoveryMediumStock ?? 0) +
      (target.rewardKind === 'recovery_medium' ? target.rewardQty : 0),
    happiness: Math.min(100, (pet.happiness ?? 0) + 6),
    dailyBounties: {
      dateKey: today,
      streak: nextStreak,
      lastStreakDateKey: nextLastStreak,
      bounties: nextBounties,
    },
  };

  const rewardText = streakBonusAwarded
    ? `${target.rewardLabel} + ${nextStreak}-Day Sweep Bonus (+${streakBonusBits} Bits)!`
    : target.rewardLabel;

  return { nextPet, rewardText, streakBonusAwarded };
}
