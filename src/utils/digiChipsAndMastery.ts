import {
  DigiChipId,
  MasteryProgressState,
  PetState,
  TamerTitleId,
} from '../types/digimon';
import { computeTamerRankProgress } from './tamerRank';

export interface DigiChipSpec {
  id: DigiChipId;
  name: string;
  shortEffect: string;
  description: string;
  price: number;
  minTamerRank: number;
  category: 'Offense' | 'Defense' | 'Utility';
  accentClass: string;
  borderClass: string;
}

export const DIGI_CHIPS: DigiChipSpec[] = [
  {
    id: 'vampiric_fang',
    name: 'Vampiric Fang Chip',
    shortEffect: 'Lifesteal +12% DMG',
    description: 'Drains 12% of damage dealt by Strikes, Techniques, and Signatures back as HP.',
    price: 900,
    minTamerRank: 1,
    category: 'Utility',
    accentClass: 'text-rose-300',
    borderClass: 'border-rose-500/45',
  },
  {
    id: 'aegis_capacitor',
    name: 'Aegis Capacitor Chip',
    shortEffect: 'Shield +25% · +8 MP on Guard',
    description: 'Shielding blocks 25% more incoming damage and restores +8 MP immediately.',
    price: 1000,
    minTamerRank: 1,
    category: 'Defense',
    accentClass: 'text-sky-300',
    borderClass: 'border-sky-500/45',
  },
  {
    id: 'crit_surge_chip',
    name: 'Crit Surge Chip',
    shortEffect: '+12% Crit · +15% Crit DMG',
    description: 'Amplifies critical strike chance by +12% and boosts critical damage by +15%.',
    price: 1200,
    minTamerRank: 2,
    category: 'Offense',
    accentClass: 'text-amber-300',
    borderClass: 'border-amber-500/45',
  },
  {
    id: 'elemental_prism',
    name: 'Elemental Prism Chip',
    shortEffect: 'Advantage Hits +18% DMG',
    description: 'Super-effective elemental attacks shatter enemy defenses for +18% extra damage.',
    price: 1300,
    minTamerRank: 2,
    category: 'Offense',
    accentClass: 'text-violet-300',
    borderClass: 'border-violet-500/45',
  },
  {
    id: 'tempo_dynamo',
    name: 'Tempo Dynamo Chip',
    shortEffect: '+10% SPD · +8 SP/Strike',
    description: 'Overclocks combat agility by +10% and builds +8 extra SP whenever you attack.',
    price: 1400,
    minTamerRank: 2,
    category: 'Utility',
    accentClass: 'text-cyan-300',
    borderClass: 'border-cyan-500/45',
  },
  {
    id: 'toxic_spark_core',
    name: 'Status Spark Core',
    shortEffect: '22% Burn/Poison on Strike',
    description: 'Every attack has a 22% chance to sear or poison opponents for sustained DoT.',
    price: 1500,
    minTamerRank: 3,
    category: 'Offense',
    accentClass: 'text-emerald-300',
    borderClass: 'border-emerald-500/45',
  },
  {
    id: 'focus_lens',
    name: 'Focus Timing Lens',
    shortEffect: 'Perfect Hits +12% DMG',
    description: 'Perfect timing strikes deal an extra +12% power and reinforce timing accuracy.',
    price: 1600,
    minTamerRank: 3,
    category: 'Offense',
    accentClass: 'text-yellow-300',
    borderClass: 'border-yellow-500/45',
  },
  {
    id: 'titan_plating',
    name: 'Titan Plating Chip',
    shortEffect: '+15% Max HP · +12% DEF',
    description: 'Reinforces Chrome Digizoid chassis for +15% Max HP and +12% Defense in arena fights.',
    price: 1700,
    minTamerRank: 3,
    category: 'Defense',
    accentClass: 'text-slate-200',
    borderClass: 'border-slate-400/45',
  },
  {
    id: 'overload_circuit',
    name: 'Overload Circuit Chip',
    shortEffect: '+16% ATK (-10% DEF)',
    description: 'Sacrifices 10% armor stability to supercharge Attack power by +16%.',
    price: 1900,
    minTamerRank: 4,
    category: 'Offense',
    accentClass: 'text-orange-300',
    borderClass: 'border-orange-500/45',
  },
  {
    id: 'miracle_reboot',
    name: 'Miracle Reboot Chip',
    shortEffect: 'Survive KO Once (20% HP)',
    description: 'Emergency backup kernel: survive one fatal blow per match with 20% HP.',
    price: 2250,
    minTamerRank: 4,
    category: 'Defense',
    accentClass: 'text-pink-300',
    borderClass: 'border-pink-500/45',
  },
];

export const DIGI_CHIP_MAP: Record<DigiChipId, DigiChipSpec> = Object.fromEntries(
  DIGI_CHIPS.map((c) => [c.id, c])
) as Record<DigiChipId, DigiChipSpec>;

export function getAvailableChipSlots(tamerRank: number): number {
  return tamerRank >= 3 ? 3 : 2;
}

export interface ChipCombatBonuses {
  hpMult: number;
  atkMult: number;
  defMult: number;
  spdMult: number;
  lifestealPct: number;
  critChanceBonus: number;
  critDamageBonus: number;
  superEffectiveBonus: number;
  shieldBonusPct: number;
  shieldMpGain: number;
  strikeSpBonus: number;
  perfectTimingBonus: number;
  statusChancePct: number;
  miracleSurvive: boolean;
}

export function getChipCombatBonuses(equippedChips?: DigiChipId[]): ChipCombatBonuses {
  const set = new Set<DigiChipId>(equippedChips || []);
  return {
    hpMult: set.has('titan_plating') ? 1.15 : 1.0,
    atkMult: set.has('overload_circuit') ? 1.16 : 1.0,
    defMult:
      (set.has('titan_plating') ? 1.12 : 1.0) * (set.has('overload_circuit') ? 0.9 : 1.0),
    spdMult: set.has('tempo_dynamo') ? 1.1 : 1.0,
    lifestealPct: set.has('vampiric_fang') ? 0.12 : 0,
    critChanceBonus: set.has('crit_surge_chip') ? 0.12 : 0,
    critDamageBonus: set.has('crit_surge_chip') ? 0.15 : 0,
    superEffectiveBonus: set.has('elemental_prism') ? 0.18 : 0,
    shieldBonusPct: set.has('aegis_capacitor') ? 0.25 : 0,
    shieldMpGain: set.has('aegis_capacitor') ? 8 : 0,
    strikeSpBonus: set.has('tempo_dynamo') ? 8 : 0,
    perfectTimingBonus: set.has('focus_lens') ? 0.12 : 0,
    statusChancePct: set.has('toxic_spark_core') ? 0.22 : 0,
    miracleSurvive: set.has('miracle_reboot'),
  };
}

export interface TamerTitleSpec {
  id: TamerTitleId;
  label: string;
  description: string;
  accentClass: string;
}

export const TAMER_TITLES: TamerTitleSpec[] = [
  {
    id: 'digital_rookie',
    label: 'Digital Challenger',
    description: 'Starter title granted to every verified Digivice tamer.',
    accentClass: 'text-sky-300',
  },
  {
    id: 'timing_virtuoso',
    label: 'Timing Virtuoso',
    description: 'Land 15 Perfect Timing hits across Colosseum, Spire, or Adventure.',
    accentClass: 'text-amber-300',
  },
  {
    id: 'spire_ascendant',
    label: 'Spire Ascendant',
    description: 'Reach Floor 6 or higher in Infinity Spire.',
    accentClass: 'text-purple-300',
  },
  {
    id: 'master_architect',
    label: 'Room Architect',
    description: 'Decorate your Digi-Room with 5+ placed furniture items.',
    accentClass: 'text-emerald-300',
  },
  {
    id: 'raid_slayer',
    label: 'Raid Vanguard',
    description: 'Complete or clear a Weekly Raid Boss battle.',
    accentClass: 'text-rose-300',
  },
  {
    id: 'data_runner',
    label: 'Data Runner',
    description: 'Score 450+ points in a Data Dash run.',
    accentClass: 'text-cyan-300',
  },
  {
    id: 'friendly_visitor',
    label: 'Plaza Envoy',
    description: 'Visit another tamer room or win a Ghost Spar.',
    accentClass: 'text-pink-300',
  },
  {
    id: 'chip_tactician',
    label: 'Chip Tactician',
    description: 'Collect 3+ tactical Digi-Chips.',
    accentClass: 'text-indigo-300',
  },
  {
    id: 'prism_champion',
    label: 'Prism Tactician',
    description: 'Win 12 total battles across Colosseum, Adventure, or Spire.',
    accentClass: 'text-yellow-300',
  },
  {
    id: 'supreme_digidestined',
    label: 'Supreme Digidestined',
    description: 'Reach Tamer Rank 4 or unlock 12 Digidex species.',
    accentClass: 'text-amber-200',
  },
];

export const TAMER_TITLE_MAP: Record<TamerTitleId, TamerTitleSpec> = Object.fromEntries(
  TAMER_TITLES.map((t) => [t.id, t])
) as Record<TamerTitleId, TamerTitleSpec>;

export interface MasteryChallengeSpec {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardBits: number;
  unlockTitleId: TamerTitleId;
  getProgress: (pet: PetState) => number;
}

export const DEFAULT_MASTERY_STATE: MasteryProgressState = {
  perfectCombos: 0,
  elementWins: {},
  dataDashBestScore: 0,
  dataDashRuns: 0,
  plazaVisits: 0,
  ghostWins: 0,
  assistStrikes: 0,
  claimedChallengeIds: [],
};

export function getMasteryState(pet: PetState): MasteryProgressState {
  return {
    ...DEFAULT_MASTERY_STATE,
    ...(pet.companionSystems?.mastery || {}),
    elementWins: pet.companionSystems?.mastery?.elementWins || {},
    claimedChallengeIds: pet.companionSystems?.mastery?.claimedChallengeIds || [],
  };
}

export const MASTERY_CHALLENGES: MasteryChallengeSpec[] = [
  {
    id: 'mastery_perfect_timing',
    title: 'Rhythm of Battle',
    description: 'Land 15 Perfect Timing hits across Colosseum, Spire, or Adventure.',
    target: 15,
    rewardBits: 160,
    unlockTitleId: 'timing_virtuoso',
    getProgress: (pet) => getMasteryState(pet).perfectCombos,
  },
  {
    id: 'mastery_spire_climb',
    title: 'Spire Climber',
    description: 'Reach Floor 6 in Infinity Spire.',
    target: 6,
    rewardBits: 220,
    unlockTitleId: 'spire_ascendant',
    getProgress: (pet) => pet.companionSystems?.spireRecord?.bestFloor || 0,
  },
  {
    id: 'mastery_data_dash',
    title: 'Zero-Lag Dash',
    description: 'Score 450 points in a single Data Dash mini-game run.',
    target: 450,
    rewardBits: 150,
    unlockTitleId: 'data_runner',
    getProgress: (pet) => getMasteryState(pet).dataDashBestScore,
  },
  {
    id: 'mastery_room_decor',
    title: 'Cozy Sanctuary',
    description: 'Place 5 furniture items inside your Digi-Room.',
    target: 5,
    rewardBits: 140,
    unlockTitleId: 'master_architect',
    getProgress: (pet) => (pet.placedFurniture || []).length,
  },
  {
    id: 'mastery_chip_collector',
    title: 'Firmware Architect',
    description: 'Own 3 or more tactical Digi-Chips.',
    target: 3,
    rewardBits: 180,
    unlockTitleId: 'chip_tactician',
    getProgress: (pet) => (pet.companionSystems?.ownedChips || []).length,
  },
  {
    id: 'mastery_raid_strike',
    title: 'Boss Breaker',
    description: 'Complete 2 Weekly Raid attempts or clears.',
    target: 2,
    rewardBits: 200,
    unlockTitleId: 'raid_slayer',
    getProgress: (pet) =>
      (pet.companionSystems?.weeklyRaid?.attempts || 0) +
      (pet.companionSystems?.weeklyRaid?.clears || 0),
  },
  {
    id: 'mastery_plaza_envoy',
    title: 'Digital Diplomat',
    description: 'Visit Tamer Plaza rooms or win Ghost Sparring matches (3 total).',
    target: 3,
    rewardBits: 160,
    unlockTitleId: 'friendly_visitor',
    getProgress: (pet) => {
      const m = getMasteryState(pet);
      return m.plazaVisits + m.ghostWins;
    },
  },
  {
    id: 'mastery_veteran_wins',
    title: 'Seasoned Victor',
    description: 'Win 12 total battles across Colosseum, Adventure, or Ghost Spars.',
    target: 12,
    rewardBits: 240,
    unlockTitleId: 'prism_champion',
    getProgress: (pet) =>
      Math.max(pet.lifetimeBattlesWon ?? 0, pet.battlesWon ?? 0) + getMasteryState(pet).ghostWins,
  },
];

export function getEquippedTamerTitleLabel(pet: PetState): string {
  const id = pet.companionSystems?.equippedTitle || 'digital_rookie';
  return TAMER_TITLE_MAP[id]?.label || 'Digital Challenger';
}

export function getUnlockedTitleIds(pet: PetState): TamerTitleId[] {
  const rank = computeTamerRankProgress(pet).rank;
  const set = new Set<TamerTitleId>([
    'digital_rookie',
    ...(pet.companionSystems?.unlockedTitles || []),
  ]);
  for (const ch of MASTERY_CHALLENGES) {
    if (ch.getProgress(pet) >= ch.target) {
      set.add(ch.unlockTitleId);
    }
  }
  if (rank >= 4 || (pet.unlockedSpeciesIds?.length || 0) >= 12) {
    set.add('supreme_digidestined');
  }
  return Array.from(set);
}

export function applyMasteryDelta(
  pet: PetState,
  delta: {
    perfectCombos?: number;
    elementWin?: string;
    dataDashScore?: number;
    plazaVisit?: number;
    ghostWin?: number;
    assistStrike?: number;
  }
): PetState {
  const prev = getMasteryState(pet);
  const nextElements = { ...prev.elementWins };
  if (delta.elementWin) {
    nextElements[delta.elementWin] = (nextElements[delta.elementWin] || 0) + 1;
  }
  const nextMastery: MasteryProgressState = {
    ...prev,
    perfectCombos: prev.perfectCombos + (delta.perfectCombos || 0),
    elementWins: nextElements,
    dataDashBestScore: Math.max(prev.dataDashBestScore, delta.dataDashScore || 0),
    dataDashRuns: prev.dataDashRuns + (delta.dataDashScore !== undefined ? 1 : 0),
    plazaVisits: prev.plazaVisits + (delta.plazaVisit || 0),
    ghostWins: prev.ghostWins + (delta.ghostWin || 0),
    assistStrikes: prev.assistStrikes + (delta.assistStrike || 0),
  };

  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      mastery: nextMastery,
    },
  };
}

export function claimMasteryChallengeOnPet(
  pet: PetState,
  challengeId: string
): { nextPet: PetState; rewardBits: number; unlockedTitle: TamerTitleSpec } | null {
  const spec = MASTERY_CHALLENGES.find((c) => c.id === challengeId);
  if (!spec) return null;
  const mastery = getMasteryState(pet);
  if (mastery.claimedChallengeIds.includes(challengeId)) return null;
  if (spec.getProgress(pet) < spec.target) return null;

  const unlockedTitle = TAMER_TITLE_MAP[spec.unlockTitleId];
  const prevTitles = pet.companionSystems?.unlockedTitles || ['digital_rookie'];
  const nextTitles = Array.from(new Set<TamerTitleId>([...prevTitles, spec.unlockTitleId]));

  const nextPet: PetState = {
    ...pet,
    digiBits: (pet.digiBits ?? 0) + spec.rewardBits,
    companionSystems: {
      ...(pet.companionSystems || {}),
      unlockedTitles: nextTitles,
      equippedTitle: pet.companionSystems?.equippedTitle || spec.unlockTitleId,
      mastery: {
        ...mastery,
        claimedChallengeIds: [...mastery.claimedChallengeIds, challengeId],
      },
    },
  };

  return { nextPet, rewardBits: spec.rewardBits, unlockedTitle };
}
