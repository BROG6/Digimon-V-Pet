import {
  DigiChipId,
  MasteryProgressState,
  PetState,
  TamerTitleId,
} from '../types/digimon';
import { computeTamerRankProgress } from './tamerRank';
import { resolvePetHatchTrait } from './hatchTraits';
import { getLegacyBonusStatPct } from './legacyAndThemes';
import { getRoomFurnitureSynergies } from './roomWeather';
import { getHardwareModBonuses } from './hardwareMods';
import {
  getAccountTitleAndDigidexPerks,
  getEquippedRelicBonuses,
} from './tamerWave2Engine';

export interface DigiChipCraftCost {
  baseChipId: DigiChipId;
  shards: number;
  cores: number;
  bits: number;
}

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
  craftOnly?: boolean;
  craftCost?: DigiChipCraftCost;
}

export const DIGI_CHIPS: DigiChipSpec[] = [
  {
    id: 'vampiric_fang',
    name: 'Vampiric Fang Chip',
    shortEffect: 'Lifesteal +12% DMG',
    description: 'Drains 12% of damage dealt by Strikes, Techniques, and Signatures back as HP.',
    price: 3200,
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
    price: 3500,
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
    price: 4200,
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
    price: 4600,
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
    price: 5000,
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
    price: 5500,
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
    price: 6000,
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
    price: 6500,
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
    price: 7500,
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
    price: 9000,
    minTamerRank: 4,
    category: 'Defense',
    accentClass: 'text-pink-300',
    borderClass: 'border-pink-500/45',
  },
  // Tier-2 Overclocked Crafted Chips
  {
    id: 'vampiric_fang_mk2',
    name: 'Crimson Fang Mk.II',
    shortEffect: 'Lifesteal +22% · +6% ATK',
    description: 'Overclocked drain kernel forged in the Chip Lab. Supersedes Vampiric Fang Chip.',
    price: 0,
    minTamerRank: 1,
    category: 'Utility',
    accentClass: 'text-rose-200',
    borderClass: 'border-rose-400/70',
    craftOnly: true,
    craftCost: {
      baseChipId: 'vampiric_fang',
      shards: 22,
      cores: 3,
      bits: 4800,
    },
  },
  {
    id: 'aegis_capacitor_mk2',
    name: 'Bastion Capacitor Mk.II',
    shortEffect: 'Shield +40% · +15 MP Guard · +8% DEF',
    description: 'Fortified guard capacitor forged from Boss Cores. Supersedes Aegis Capacitor Chip.',
    price: 0,
    minTamerRank: 1,
    category: 'Defense',
    accentClass: 'text-sky-200',
    borderClass: 'border-sky-400/70',
    craftOnly: true,
    craftCost: {
      baseChipId: 'aegis_capacitor',
      shards: 22,
      cores: 3,
      bits: 5000,
    },
  },
  {
    id: 'crit_surge_mk2',
    name: 'Hyper-Crit Surge Mk.II',
    shortEffect: '+18% Crit · +28% Crit DMG',
    description: 'Precision targeting overclock forged in the Chip Lab. Supersedes Crit Surge Chip.',
    price: 0,
    minTamerRank: 2,
    category: 'Offense',
    accentClass: 'text-amber-200',
    borderClass: 'border-amber-400/70',
    craftOnly: true,
    craftCost: {
      baseChipId: 'crit_surge_chip',
      shards: 28,
      cores: 4,
      bits: 6000,
    },
  },
  {
    id: 'elemental_prism_mk2',
    name: 'Prismatic Matrix Mk.II',
    shortEffect: 'Adv Hits +30% DMG · +10% Max MP',
    description: 'Refracts elemental energy into lethal advantage strikes. Supersedes Elemental Prism.',
    price: 0,
    minTamerRank: 2,
    category: 'Offense',
    accentClass: 'text-violet-200',
    borderClass: 'border-violet-400/70',
    craftOnly: true,
    craftCost: {
      baseChipId: 'elemental_prism',
      shards: 28,
      cores: 4,
      bits: 6200,
    },
  },
  {
    id: 'titan_plating_mk2',
    name: 'Chrono-Titan Plating Mk.II',
    shortEffect: '+25% Max HP · +20% DEF · +6% SPD',
    description: 'Apex Chrome Digizoid chassis alloy. Supersedes Titan Plating Chip.',
    price: 0,
    minTamerRank: 3,
    category: 'Defense',
    accentClass: 'text-cyan-200',
    borderClass: 'border-cyan-400/70',
    craftOnly: true,
    craftCost: {
      baseChipId: 'titan_plating',
      shards: 36,
      cores: 5,
      bits: 7800,
    },
  },
];

export const SHOP_DIGI_CHIPS = DIGI_CHIPS.filter((c) => !c.craftOnly);
export const CRAFTABLE_DIGI_CHIPS = DIGI_CHIPS.filter((c) => Boolean(c.craftOnly && c.craftCost));

export const DIGI_CHIP_MAP: Record<DigiChipId, DigiChipSpec> = Object.fromEntries(
  DIGI_CHIPS.map((c) => [c.id, c])
) as Record<DigiChipId, DigiChipSpec>;

export function getAvailableChipSlots(tamerRank: number): number {
  return tamerRank >= 3 ? 3 : 2;
}

export interface ChipCombatBonuses {
  hpMult: number;
  mpMult: number;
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
  const hasTitan2 = set.has('titan_plating_mk2');
  const hasTitan1 = set.has('titan_plating') && !hasTitan2;
  const hasVamp2 = set.has('vampiric_fang_mk2');
  const hasVamp1 = set.has('vampiric_fang') && !hasVamp2;
  const hasAegis2 = set.has('aegis_capacitor_mk2');
  const hasAegis1 = set.has('aegis_capacitor') && !hasAegis2;
  const hasCrit2 = set.has('crit_surge_mk2');
  const hasCrit1 = set.has('crit_surge_chip') && !hasCrit2;
  const hasPrism2 = set.has('elemental_prism_mk2');
  const hasPrism1 = set.has('elemental_prism') && !hasPrism2;

  return {
    hpMult: hasTitan2 ? 1.25 : hasTitan1 ? 1.15 : 1.0,
    mpMult: hasPrism2 ? 1.1 : 1.0,
    atkMult:
      (set.has('overload_circuit') ? 1.16 : 1.0) * (hasVamp2 ? 1.06 : 1.0),
    defMult:
      (hasTitan2 ? 1.2 : hasTitan1 ? 1.12 : 1.0) *
      (hasAegis2 ? 1.08 : 1.0) *
      (set.has('overload_circuit') ? 0.9 : 1.0),
    spdMult:
      (set.has('tempo_dynamo') ? 1.1 : 1.0) * (hasTitan2 ? 1.06 : 1.0),
    lifestealPct: hasVamp2 ? 0.22 : hasVamp1 ? 0.12 : 0,
    critChanceBonus: hasCrit2 ? 0.18 : hasCrit1 ? 0.12 : 0,
    critDamageBonus: hasCrit2 ? 0.28 : hasCrit1 ? 0.15 : 0,
    superEffectiveBonus: hasPrism2 ? 0.3 : hasPrism1 ? 0.18 : 0,
    shieldBonusPct: hasAegis2 ? 0.4 : hasAegis1 ? 0.25 : 0,
    shieldMpGain: hasAegis2 ? 15 : hasAegis1 ? 8 : 0,
    strikeSpBonus: set.has('tempo_dynamo') ? 8 : 0,
    perfectTimingBonus: set.has('focus_lens') ? 0.12 : 0,
    statusChancePct: set.has('toxic_spark_core') ? 0.22 : 0,
    miracleSurvive: set.has('miracle_reboot'),
  };
}

// Battle EXP Combat Mastery Ranks
export interface BattleExpMasteryRankInfo {
  tier: number;
  roman: string;
  title: string;
  currentExp: number;
  minExp: number;
  nextExp: number | null;
  progressPct: number;
  statBoostPct: number;
  critBonus: number;
  startMpBonus: number;
  maxEquippedAttacks: number;
  unlockNote: string;
}

const BATTLE_MASTERY_TIERS: Array<{
  tier: number;
  roman: string;
  title: string;
  minExp: number;
  statBoostPct: number;
  critBonus: number;
  startMpBonus: number;
  maxEquippedAttacks: number;
  unlockNote: string;
}> = [
  {
    tier: 1,
    roman: 'I',
    title: 'Combat Novice',
    minExp: 0,
    statBoostPct: 0,
    critBonus: 0,
    startMpBonus: 0,
    maxEquippedAttacks: 4,
    unlockNote: 'Reach 250 Battle EXP for +4% combat stats & +8 Start MP.',
  },
  {
    tier: 2,
    roman: 'II',
    title: 'Arena Skirmisher',
    minExp: 250,
    statBoostPct: 0.04,
    critBonus: 0.03,
    startMpBonus: 8,
    maxEquippedAttacks: 4,
    unlockNote: 'Reach 750 Battle EXP for +8% combat stats & +15 Start MP.',
  },
  {
    tier: 3,
    roman: 'III',
    title: 'Seasoned Gladiator',
    minExp: 750,
    statBoostPct: 0.08,
    critBonus: 0.06,
    startMpBonus: 15,
    maxEquippedAttacks: 4,
    unlockNote: 'Reach 1,800 Battle EXP for +12% combat stats & +22 Start MP.',
  },
  {
    tier: 4,
    roman: 'IV',
    title: 'Cyber Vanguard',
    minExp: 1800,
    statBoostPct: 0.12,
    critBonus: 0.09,
    startMpBonus: 22,
    maxEquippedAttacks: 4,
    unlockNote: 'Reach 3,500 Battle EXP for Apex Tactician (+18% Stats).',
  },
  {
    tier: 5,
    roman: 'V',
    title: 'Apex Tactician',
    minExp: 3500,
    statBoostPct: 0.18,
    critBonus: 0.12,
    startMpBonus: 30,
    maxEquippedAttacks: 4,
    unlockNote: 'Maximum Combat Mastery achieved!',
  },
];

export function getBattleExpMasteryRank(battleExp?: number): BattleExpMasteryRankInfo {
  const exp = Math.max(0, Math.round(battleExp ?? 0));
  let idx = 0;
  for (let i = 0; i < BATTLE_MASTERY_TIERS.length; i += 1) {
    if (exp >= BATTLE_MASTERY_TIERS[i].minExp) {
      idx = i;
    }
  }
  const cur = BATTLE_MASTERY_TIERS[idx];
  const next = BATTLE_MASTERY_TIERS[idx + 1] || null;
  const progressPct = next
    ? Math.max(0, Math.min(100, Math.round(((exp - cur.minExp) / Math.max(1, next.minExp - cur.minExp)) * 100)))
    : 100;

  return {
    ...cur,
    currentExp: exp,
    nextExp: next ? next.minExp : null,
    progressPct,
  };
}

export function getMaxEquippedAttacksForPet(pet?: Pick<PetState, 'battleExp'>): number {
  return getBattleExpMasteryRank(pet?.battleExp).maxEquippedAttacks;
}

export interface CombinedCombatBonuses extends ChipCombatBonuses {
  brainsMult: number;
  startMpBonus: number;
  bitsMult: number;
  masteryRank: BattleExpMasteryRankInfo;
}

export function getCombinedCombatBonuses(pet: PetState): CombinedCombatBonuses {
  const chips = getChipCombatBonuses(pet.companionSystems?.equippedChips);
  const trait = resolvePetHatchTrait(pet);
  const mastery = getBattleExpMasteryRank(pet.battleExp);
  const hwMods = getHardwareModBonuses(pet);
  const relicBonuses = getEquippedRelicBonuses(pet);
  const accountPerks = getAccountTitleAndDigidexPerks(pet);
  const mMult = 1 + mastery.statBoostPct;
  const legacyPct = getLegacyBonusStatPct(pet);
  const lMult = 1 + legacyPct / 100;
  const sharedStatMult = relicBonuses.statMult * accountPerks.combatStatMult;

  return {
    ...chips,
    hpMult: chips.hpMult * trait.hpMult * lMult * sharedStatMult,
    mpMult: chips.mpMult * trait.mpMult * lMult * sharedStatMult,
    atkMult: chips.atkMult * trait.atkMult * mMult * lMult * sharedStatMult,
    defMult: chips.defMult * trait.defMult * mMult * lMult * sharedStatMult,
    spdMult: chips.spdMult * trait.spdMult * mMult * lMult * sharedStatMult,
    brainsMult: trait.brainsMult * lMult * sharedStatMult,
    critChanceBonus:
      chips.critChanceBonus +
      trait.critChanceBonus +
      mastery.critBonus +
      hwMods.critBonus +
      relicBonuses.critBonus +
      accountPerks.critChanceBonus,
    critDamageBonus: chips.critDamageBonus + trait.critDamageBonus,
    startMpBonus: mastery.startMpBonus,
    bitsMult:
      trait.bitsMult *
      getRoomFurnitureSynergies(pet.placedFurniture).battleBitsMult *
      hwMods.bitsMult *
      accountPerks.colosseumBitsMult,
    masteryRank: mastery,
  };
}

// Chip Lab Crafting & Dismantling
export interface DismantleRecipe {
  id: 'meat' | 'sirloin' | 'recovery_small' | 'recovery_medium' | 'recovery_large';
  label: string;
  costQty: number;
  shardsGained: number;
  stockField:
    | 'bigMeatStock'
    | 'sirloinStock'
    | 'recoverySmallStock'
    | 'recoveryMediumStock'
    | 'recoveryLargeStock';
}

export const DISMANTLE_RECIPES: DismantleRecipe[] = [
  {
    id: 'meat',
    label: 'Big Meat x5',
    costQty: 5,
    shardsGained: 2,
    stockField: 'bigMeatStock',
  },
  {
    id: 'sirloin',
    label: 'Prime Sirloin x2',
    costQty: 2,
    shardsGained: 3,
    stockField: 'sirloinStock',
  },
  {
    id: 'recovery_small',
    label: 'HP Floppy S x2',
    costQty: 2,
    shardsGained: 2,
    stockField: 'recoverySmallStock',
  },
  {
    id: 'recovery_medium',
    label: 'Recovery Disk x1',
    costQty: 1,
    shardsGained: 3,
    stockField: 'recoveryMediumStock',
  },
  {
    id: 'recovery_large',
    label: 'Hyper Disk x1',
    costQty: 1,
    shardsGained: 6,
    stockField: 'recoveryLargeStock',
  },
];

export function getCraftMaterials(pet: PetState): { dataShards: number; bossCores: number } {
  return {
    dataShards: Math.max(0, Math.round(pet.companionSystems?.dataShards ?? 0)),
    bossCores: Math.max(0, Math.round(pet.companionSystems?.bossCores ?? 0)),
  };
}

export function getChipFamilyRoot(chipId: DigiChipId): DigiChipId {
  const spec = DIGI_CHIP_MAP[chipId];
  return spec?.craftCost?.baseChipId || chipId;
}

export function dismantleItemForShardsOnPet(
  pet: PetState,
  recipeId: DismantleRecipe['id']
): { nextPet: PetState; shardsGained: number; label: string } | null {
  const recipe = DISMANTLE_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return null;
  const currentStock = Math.max(0, Math.round(Number(pet[recipe.stockField]) || 0));
  if (currentStock < recipe.costQty) return null;

  const mats = getCraftMaterials(pet);
  return {
    nextPet: {
      ...pet,
      [recipe.stockField]: currentStock - recipe.costQty,
      companionSystems: {
        ...(pet.companionSystems || {}),
        dataShards: mats.dataShards + recipe.shardsGained,
      },
    },
    shardsGained: recipe.shardsGained,
    label: recipe.label,
  };
}

export function craftDigiChipOnPet(
  pet: PetState,
  chipId: DigiChipId
): { nextPet: PetState; spec: DigiChipSpec } | null {
  const spec = DIGI_CHIP_MAP[chipId];
  if (!spec || !spec.craftOnly || !spec.craftCost) return null;
  const owned = pet.companionSystems?.ownedChips || [];
  if (owned.includes(chipId)) return null;
  const { baseChipId, shards, cores, bits } = spec.craftCost;
  if (!owned.includes(baseChipId)) return null;

  const mats = getCraftMaterials(pet);
  if (mats.dataShards < shards || mats.bossCores < cores || pet.digiBits < bits) {
    return null;
  }

  const prevEquipped = pet.companionSystems?.equippedChips || [];
  const replacedEquipped = prevEquipped.includes(baseChipId)
    ? prevEquipped.map((id) => (id === baseChipId ? chipId : id))
    : prevEquipped;

  return {
    nextPet: {
      ...pet,
      digiBits: pet.digiBits - bits,
      companionSystems: {
        ...(pet.companionSystems || {}),
        dataShards: mats.dataShards - shards,
        bossCores: mats.bossCores - cores,
        ownedChips: [...owned, chipId],
        equippedChips: replacedEquipped,
      },
    },
    spec,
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
    description: 'Reach Tamer Rank 4 or unlock 65 Digidex species.',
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
  if (rank >= 4 || (pet.unlockedSpeciesIds?.length || 0) >= 65) {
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
    rhythmBlitzScore?: number;
    firewallScore?: number;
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
    rhythmBlitzBestScore: Math.max(
      prev.rhythmBlitzBestScore || 0,
      delta.rhythmBlitzScore || 0
    ),
    rhythmBlitzRuns: (prev.rhythmBlitzRuns || 0) + (delta.rhythmBlitzScore !== undefined ? 1 : 0),
    firewallBestScore: Math.max(
      prev.firewallBestScore || 0,
      delta.firewallScore || 0
    ),
    firewallRuns: (prev.firewallRuns || 0) + (delta.firewallScore !== undefined ? 1 : 0),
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
