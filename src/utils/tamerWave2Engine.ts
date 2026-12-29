import {
  AncientExcavationResult,
  AttackElement,
  BattleHighlightEntry,
  DigimonStage,
  PetState,
  SpecialItemId,
  SpecialItemInfo,
  TamerTitleId,
} from '../types/digimon';
import { SPECIAL_ITEMS } from '../data/eggsAndMatrix';
import { DIGIMON_DATABASE } from '../data/digidex';
import { getActiveJukeboxBuffs } from './jukeboxAudio';
import { advanceDailyBountyState } from './dailyBounties';

// ============================================================================
// 1. CROSS-MOVE ELEMENTAL COMBOS
// ============================================================================

export type ElementalComboEffectKind =
  | 'break_def_2'
  | 'burn_2'
  | 'siphon_hp_mp'
  | 'boost_atk_1'
  | 'chill_debuff'
  | 'shatter_res';

export interface ElementalComboSpec {
  id: string;
  name: string;
  shortDesc: string;
  bonusDamageMult: number;
  applyEffect: ElementalComboEffectKind;
  badgeClass: string;
  popupText: string;
}

const ELEMENTAL_COMBO_PAIRS: Record<string, ElementalComboSpec> = {
  'ice|air': {
    id: 'shatter_volt',
    name: 'Shatter Volt',
    shortDesc: '-2 Enemy DEF stages',
    bonusDamageMult: 1.26,
    applyEffect: 'break_def_2',
    badgeClass: 'text-cyan-300',
    popupText: 'COMBO: SHATTER VOLT!',
  },
  'air|ice': {
    id: 'shatter_volt',
    name: 'Shatter Volt',
    shortDesc: '-2 Enemy DEF stages',
    bonusDamageMult: 1.26,
    applyEffect: 'break_def_2',
    badgeClass: 'text-cyan-300',
    popupText: 'COMBO: SHATTER VOLT!',
  },
  'fire|nature': {
    id: 'wildfire',
    name: 'Wildfire',
    shortDesc: '+2 Burn turns',
    bonusDamageMult: 1.25,
    applyEffect: 'burn_2',
    badgeClass: 'text-orange-300',
    popupText: 'COMBO: WILDFIRE!',
  },
  'nature|fire': {
    id: 'wildfire',
    name: 'Wildfire',
    shortDesc: '+2 Burn turns',
    bonusDamageMult: 1.25,
    applyEffect: 'burn_2',
    badgeClass: 'text-orange-300',
    popupText: 'COMBO: WILDFIRE!',
  },
  'holy|dark': {
    id: 'eclipse_pulse',
    name: 'Eclipse Pulse',
    shortDesc: 'Siphon 12% HP & +10 MP',
    bonusDamageMult: 1.28,
    applyEffect: 'siphon_hp_mp',
    badgeClass: 'text-fuchsia-300',
    popupText: 'COMBO: ECLIPSE PULSE!',
  },
  'dark|holy': {
    id: 'eclipse_pulse',
    name: 'Eclipse Pulse',
    shortDesc: 'Siphon 12% HP & +10 MP',
    bonusDamageMult: 1.28,
    applyEffect: 'siphon_hp_mp',
    badgeClass: 'text-fuchsia-300',
    popupText: 'COMBO: ECLIPSE PULSE!',
  },
  'weapon|hand': {
    id: 'martial_overdrive',
    name: 'Martial Overdrive',
    shortDesc: '+1 Player ATK stage',
    bonusDamageMult: 1.24,
    applyEffect: 'boost_atk_1',
    badgeClass: 'text-amber-300',
    popupText: 'COMBO: MARTIAL OVERDRIVE!',
  },
  'hand|weapon': {
    id: 'martial_overdrive',
    name: 'Martial Overdrive',
    shortDesc: '+1 Player ATK stage',
    bonusDamageMult: 1.24,
    applyEffect: 'boost_atk_1',
    badgeClass: 'text-amber-300',
    popupText: 'COMBO: MARTIAL OVERDRIVE!',
  },
  'air|fire': {
    id: 'plasma_storm',
    name: 'Plasma Storm',
    shortDesc: '-1 Enemy DEF & Armor Break',
    bonusDamageMult: 1.24,
    applyEffect: 'shatter_res',
    badgeClass: 'text-yellow-300',
    popupText: 'COMBO: PLASMA STORM!',
  },
  'fire|air': {
    id: 'plasma_storm',
    name: 'Plasma Storm',
    shortDesc: '-1 Enemy DEF & Armor Break',
    bonusDamageMult: 1.24,
    applyEffect: 'shatter_res',
    badgeClass: 'text-yellow-300',
    popupText: 'COMBO: PLASMA STORM!',
  },
  'nature|ice': {
    id: 'permafrost_bloom',
    name: 'Permafrost Bloom',
    shortDesc: '-1 Enemy ATK & -1 Enemy SPD',
    bonusDamageMult: 1.22,
    applyEffect: 'chill_debuff',
    badgeClass: 'text-emerald-300',
    popupText: 'COMBO: PERMAFROST!',
  },
  'ice|nature': {
    id: 'permafrost_bloom',
    name: 'Permafrost Bloom',
    shortDesc: '-1 Enemy ATK & -1 Enemy SPD',
    bonusDamageMult: 1.22,
    applyEffect: 'chill_debuff',
    badgeClass: 'text-emerald-300',
    popupText: 'COMBO: PERMAFROST!',
  },
  'fire|weapon': {
    id: 'forge_blast',
    name: 'Forge Blast',
    shortDesc: '+2 Burn turns',
    bonusDamageMult: 1.25,
    applyEffect: 'burn_2',
    badgeClass: 'text-rose-300',
    popupText: 'COMBO: FORGE BLAST!',
  },
  'weapon|fire': {
    id: 'forge_blast',
    name: 'Forge Blast',
    shortDesc: '+2 Burn turns',
    bonusDamageMult: 1.25,
    applyEffect: 'burn_2',
    badgeClass: 'text-rose-300',
    popupText: 'COMBO: FORGE BLAST!',
  },
  'holy|hand': {
    id: 'judgment_breaker',
    name: 'Judgment Breaker',
    shortDesc: '+1 Player ATK stage',
    bonusDamageMult: 1.24,
    applyEffect: 'boost_atk_1',
    badgeClass: 'text-amber-200',
    popupText: 'COMBO: JUDGMENT BREAKER!',
  },
  'hand|holy': {
    id: 'judgment_breaker',
    name: 'Judgment Breaker',
    shortDesc: '+1 Player ATK stage',
    bonusDamageMult: 1.24,
    applyEffect: 'boost_atk_1',
    badgeClass: 'text-amber-200',
    popupText: 'COMBO: JUDGMENT BREAKER!',
  },
};

export function checkElementalChainCombo(
  prevElement: AttackElement | null | undefined,
  currentElement: AttackElement | null | undefined
): ElementalComboSpec | null {
  if (!prevElement || !currentElement || prevElement === currentElement) return null;
  return ELEMENTAL_COMBO_PAIRS[`${prevElement}|${currentElement}`] || null;
}

export function getComboFollowupOptions(prevElement: AttackElement | null | undefined): Array<{
  nextElement: AttackElement;
  combo: ElementalComboSpec;
}> {
  if (!prevElement) return [];
  const results: Array<{ nextElement: AttackElement; combo: ElementalComboSpec }> = [];
  for (const [key, combo] of Object.entries(ELEMENTAL_COMBO_PAIRS)) {
    const [a, b] = key.split('|') as [AttackElement, AttackElement];
    if (a === prevElement) {
      results.push({ nextElement: b, combo });
    }
  }
  return results;
}

export interface ComboStatusLike {
  atkStage: number;
  defStage: number;
  spdStage: number;
  burnTurns: number;
}

function clampComboStage(val: number): number {
  return Math.max(-2, Math.min(2, val));
}

export function applyElementalComboEffect<
  T extends ComboStatusLike,
  U extends ComboStatusLike
>(params: {
  combo: ElementalComboSpec;
  attackerStatus: T;
  defenderStatus: U;
  playerMaxHp: number;
}): {
  nextAttackerStatus: T;
  nextDefenderStatus: U;
  hpHeal: number;
  mpHeal: number;
} {
  let nextAttackerStatus = { ...params.attackerStatus };
  let nextDefenderStatus = { ...params.defenderStatus };
  let hpHeal = 0;
  let mpHeal = 0;

  switch (params.combo.applyEffect) {
    case 'break_def_2':
      nextDefenderStatus.defStage = clampComboStage(nextDefenderStatus.defStage - 2);
      break;
    case 'burn_2':
      nextDefenderStatus.burnTurns = Math.max(nextDefenderStatus.burnTurns, 2);
      break;
    case 'siphon_hp_mp':
      hpHeal = Math.max(4, Math.round(params.playerMaxHp * 0.12));
      mpHeal = 10;
      break;
    case 'boost_atk_1':
      nextAttackerStatus.atkStage = clampComboStage(nextAttackerStatus.atkStage + 1);
      break;
    case 'chill_debuff':
      nextDefenderStatus.atkStage = clampComboStage(nextDefenderStatus.atkStage - 1);
      nextDefenderStatus.spdStage = clampComboStage(nextDefenderStatus.spdStage - 1);
      break;
    case 'shatter_res':
      nextDefenderStatus.defStage = clampComboStage(nextDefenderStatus.defStage - 1);
      break;
  }

  return { nextAttackerStatus, nextDefenderStatus, hpHeal, mpHeal };
}


// ============================================================================
// 2. RELIC TEMPERING (+0 TO +5)
// ============================================================================

export const MAX_RELIC_TEMPER_LEVEL = 5;

export function getRelicTemperLevel(
  pet: Pick<PetState, 'companionSystems'> | undefined,
  itemId: SpecialItemId | string | null | undefined
): number {
  if (!itemId) return 0;
  const raw = pet?.companionSystems?.relicTemperLevels?.[itemId] ?? 0;
  return Math.max(0, Math.min(MAX_RELIC_TEMPER_LEVEL, Math.round(raw)));
}

const RELIC_TEMPER_COSTS: ReadonlyArray<{ bits: number; shards: number }> = [
  { bits: 1000, shards: 5 },  // +0 -> +1
  { bits: 2000, shards: 10 }, // +1 -> +2
  { bits: 3500, shards: 16 }, // +2 -> +3
  { bits: 5500, shards: 24 }, // +3 -> +4
  { bits: 8500, shards: 35 }, // +4 -> +5
];

export function getRelicTemperCost(currentLevel: number): { bits: number; shards: number } {
  const lvl = Math.max(0, Math.min(RELIC_TEMPER_COSTS.length - 1, Math.round(currentLevel)));
  return RELIC_TEMPER_COSTS[lvl];
}

export function temperRelicOnPet(
  pet: PetState,
  itemId: SpecialItemId
): { nextPet: PetState; newLevel: number; relic: SpecialItemInfo } | null {
  const relic = SPECIAL_ITEMS[itemId];
  if (!relic) return null;
  const owned = pet.ownedSpecialItems || [];
  if (!owned.includes(itemId)) return null;

  const curLevel = getRelicTemperLevel(pet, itemId);
  if (curLevel >= MAX_RELIC_TEMPER_LEVEL) return null;

  const cost = getRelicTemperCost(curLevel);
  const shards = Math.max(0, Math.round(pet.companionSystems?.dataShards ?? 0));
  if ((pet.digiBits ?? 0) < cost.bits || shards < cost.shards) {
    return null;
  }

  const newLevel = curLevel + 1;
  return {
    nextPet: {
      ...pet,
      digiBits: pet.digiBits - cost.bits,
      companionSystems: {
        ...(pet.companionSystems || {}),
        dataShards: shards - cost.shards,
        relicTemperLevels: {
          ...(pet.companionSystems?.relicTemperLevels || {}),
          [itemId]: newLevel,
        },
      },
    },
    newLevel,
    relic,
  };
}

export interface EquippedRelicBonuses {
  itemId: SpecialItemId | null;
  relicName: string | null;
  level: number;
  isEggMatch: boolean;
  statMult: number;
  startSpBonus: number;
  sigPowerMult: number;
  critBonus: number;
  summaryText: string;
}

export function getEquippedRelicBonuses(
  pet?: Pick<PetState, 'equippedSpecialItem' | 'eggId' | 'companionSystems'> | null
): EquippedRelicBonuses {
  const itemId = (pet?.equippedSpecialItem || null) as SpecialItemId | null;
  const relic = itemId ? SPECIAL_ITEMS[itemId] : undefined;
  if (!itemId || !relic) {
    return {
      itemId: null,
      relicName: null,
      level: 0,
      isEggMatch: false,
      statMult: 1.0,
      startSpBonus: 0,
      sigPowerMult: 1.0,
      critBonus: 0,
      summaryText: 'No Relic equipped',
    };
  }

  const level = getRelicTemperLevel(pet || undefined, itemId);
  const isEggMatch = pet?.eggId === relic.eggId;
  const perLevelStatPct = isEggMatch ? 0.05 : 0.03;
  const statMult = 1 + level * perLevelStatPct;
  const startSpBonus = level >= 3 ? 15 : 0;
  const sigPowerMult = level >= 5 ? 1.12 : 1.0;
  const critBonus = level >= 5 ? 0.08 : 0;

  const statPctDisplay = Math.round((statMult - 1) * 100);
  const parts: string[] = [];
  if (statPctDisplay > 0) {
    parts.push(`+${statPctDisplay}% Combat Stats${isEggMatch ? ' (Resonant)' : ''}`);
  }
  if (startSpBonus > 0) parts.push(`+${startSpBonus} Start SP`);
  if (level >= 5) parts.push('+12% Signature DMG & +8% Crit');

  return {
    itemId,
    relicName: relic.shortName,
    level,
    isEggMatch,
    statMult,
    startSpBonus,
    sigPowerMult,
    critBonus,
    summaryText: parts.length > 0 ? parts.join(' · ') : 'Temper +1 to awaken combat bonuses',
  };
}

// ============================================================================
// 3. TAMER TITLE & DIGIDEX MILESTONE PERKS
// ============================================================================

export interface TitlePerkSpec {
  id: TamerTitleId;
  shortLabel: string;
  colosseumBitsPct?: number;
  minigameBitsPct?: number;
  battleExpPct?: number;
  trainingPct?: number;
  extraBentoCharges?: number;
  rareFindLuckPct?: number;
  farmShardChancePct?: number;
  combatStatPct?: number;
  critPct?: number;
}

export const TAMER_TITLE_PERKS: Record<TamerTitleId, TitlePerkSpec> = {
  digital_rookie: {
    id: 'digital_rookie',
    shortLabel: '+3% Battle EXP',
    battleExpPct: 3,
  },
  timing_virtuoso: {
    id: 'timing_virtuoso',
    shortLabel: '+6% Training Gains',
    trainingPct: 6,
  },
  spire_ascendant: {
    id: 'spire_ascendant',
    shortLabel: '+5% Combat Stats',
    combatStatPct: 5,
  },
  master_architect: {
    id: 'master_architect',
    shortLabel: '+1 Extra Kitchen Bento Charge',
    extraBentoCharges: 1,
  },
  raid_slayer: {
    id: 'raid_slayer',
    shortLabel: '+8% Digi-Farm Bonus Shard Chance',
    farmShardChancePct: 8,
  },
  data_runner: {
    id: 'data_runner',
    shortLabel: '+8% Mini-Game Bits',
    minigameBitsPct: 8,
  },
  friendly_visitor: {
    id: 'friendly_visitor',
    shortLabel: '+6% Colosseum Bits',
    colosseumBitsPct: 6,
  },
  chip_tactician: {
    id: 'chip_tactician',
    shortLabel: '+3% Crit Chance',
    critPct: 3,
  },
  prism_champion: {
    id: 'prism_champion',
    shortLabel: '+8% Colosseum Bits',
    colosseumBitsPct: 8,
  },
  supreme_digidestined: {
    id: 'supreme_digidestined',
    shortLabel: '+12% Rare Fish & Excavation Luck',
    rareFindLuckPct: 12,
  },
};

export interface DigidexMilestoneSpec {
  threshold: number;
  title: string;
  perkLabel: string;
  battleExpPct?: number;
  trainingPct?: number;
  rareFindLuckPct?: number;
  extraBentoCharges?: number;
  farmShardChancePct?: number;
  colosseumBitsPct?: number;
  combatStatPct?: number;
}

export const DIGIDEX_MILESTONE_TIERS: DigidexMilestoneSpec[] = [
  {
    threshold: 30,
    title: 'Field Researcher',
    perkLabel: '+5% Battle EXP & +5% Training Gains',
    battleExpPct: 5,
    trainingPct: 5,
  },
  {
    threshold: 65,
    title: 'Archivist Explorer',
    perkLabel: '+10% Rare Fish & Ruins Luck · +1 Bento Charge',
    rareFindLuckPct: 10,
    extraBentoCharges: 1,
  },
  {
    threshold: 105,
    title: 'Digi-World Scholar',
    perkLabel: '+10% Digi-Farm Shard Chance · +8% Colosseum Bits',
    farmShardChancePct: 10,
    colosseumBitsPct: 8,
  },
  {
    threshold: 150,
    title: 'Grand Archivist',
    perkLabel: '+8% All Combat Stats',
    combatStatPct: 8,
  },
];

export interface AccountTitleAndDigidexPerks {
  unlockedSpeciesCount: number;
  colosseumBitsMult: number;
  minigameBitsMult: number;
  battleExpMult: number;
  trainingMult: number;
  extraBentoCharges: number;
  rareFindLuckBonus: number;
  farmShardBonusChance: number;
  combatStatMult: number;
  critChanceBonus: number;
  activeDigidexTiers: DigidexMilestoneSpec[];
  nextDigidexTier: DigidexMilestoneSpec | null;
}

export function getUnlockedDigidexCount(
  pet?: Pick<PetState, 'unlockedSpeciesIds' | 'currentSpeciesId'> | null
): number {
  const seen = new Set<string>();
  for (const id of pet?.unlockedSpeciesIds || []) {
    const sp = DIGIMON_DATABASE[id];
    if (sp && sp.stage !== 'egg') seen.add(id);
  }
  if (pet?.currentSpeciesId) {
    const cur = DIGIMON_DATABASE[pet.currentSpeciesId];
    if (cur && cur.stage !== 'egg') seen.add(cur.id);
  }
  return seen.size;
}

export function getAccountTitleAndDigidexPerks(
  pet?: Pick<PetState, 'companionSystems' | 'unlockedSpeciesIds' | 'currentSpeciesId'> | null
): AccountTitleAndDigidexPerks {
  const unlockedTitles = new Set<TamerTitleId>(pet?.companionSystems?.unlockedTitles || ['digital_rookie']);
  const unlockedSpeciesCount = getUnlockedDigidexCount(pet);

  let colosseumBitsPct = 0;
  let minigameBitsPct = 0;
  let battleExpPct = 0;
  let trainingPct = 0;
  let extraBentoCharges = 0;
  let rareFindLuckPct = 0;
  let farmShardChancePct = 0;
  let combatStatPct = 0;
  let critPct = 0;

  for (const titleId of unlockedTitles) {
    const p = TAMER_TITLE_PERKS[titleId];
    if (!p) continue;
    colosseumBitsPct += p.colosseumBitsPct || 0;
    minigameBitsPct += p.minigameBitsPct || 0;
    battleExpPct += p.battleExpPct || 0;
    trainingPct += p.trainingPct || 0;
    extraBentoCharges += p.extraBentoCharges || 0;
    rareFindLuckPct += p.rareFindLuckPct || 0;
    farmShardChancePct += p.farmShardChancePct || 0;
    combatStatPct += p.combatStatPct || 0;
    critPct += p.critPct || 0;
  }

  const activeDigidexTiers: DigidexMilestoneSpec[] = [];
  let nextDigidexTier: DigidexMilestoneSpec | null = null;
  for (const tier of DIGIDEX_MILESTONE_TIERS) {
    if (unlockedSpeciesCount >= tier.threshold) {
      activeDigidexTiers.push(tier);
      colosseumBitsPct += tier.colosseumBitsPct || 0;
      battleExpPct += tier.battleExpPct || 0;
      trainingPct += tier.trainingPct || 0;
      rareFindLuckPct += tier.rareFindLuckPct || 0;
      extraBentoCharges += tier.extraBentoCharges || 0;
      farmShardChancePct += tier.farmShardChancePct || 0;
      combatStatPct += tier.combatStatPct || 0;
    } else if (!nextDigidexTier) {
      nextDigidexTier = tier;
    }
  }

  return {
    unlockedSpeciesCount,
    colosseumBitsMult: 1 + colosseumBitsPct / 100,
    minigameBitsMult: 1 + minigameBitsPct / 100,
    battleExpMult: 1 + battleExpPct / 100,
    trainingMult: 1 + trainingPct / 100,
    extraBentoCharges,
    rareFindLuckBonus: rareFindLuckPct / 100,
    farmShardBonusChance: farmShardChancePct / 100,
    combatStatMult: 1 + combatStatPct / 100,
    critChanceBonus: critPct / 100,
    activeDigidexTiers,
    nextDigidexTier,
  };
}

// ============================================================================
// 4. ANCIENT RUINS EXCAVATION RESOLVER
// ============================================================================

export const EXCAVATION_BIT_COST = 180;
export const EXCAVATION_ENERGY_COST = 12;

export function completeExcavationRunOnPet(
  pet: PetState,
  result: AncientExcavationResult,
  now: number = Date.now(),
  opts?: { practiceRun?: boolean; rewardScale?: number }
): { nextPet: PetState; finalBitsGain: number; scaledShards: number; scaledCores: number } {
  const prevRec = pet.companionSystems?.excavationRecord;
  if (opts?.practiceRun) {
    const nextPet: PetState = {
      ...pet,
      companionSystems: {
        ...(pet.companionSystems || {}),
        excavationRecord: {
          runsCompleted: (prevRec?.runsCompleted ?? 0) + 1,
          bestScore: Math.max(prevRec?.bestScore ?? 0, result.score),
          cachesFound: (prevRec?.cachesFound ?? 0) + result.cachesFound,
          rareRelicsFound: (prevRec?.rareRelicsFound ?? 0) + result.rareRelicsFound,
        },
      },
    };
    return { nextPet, finalBitsGain: 0, scaledShards: 0, scaledCores: 0 };
  }

  const scale = opts?.rewardScale ?? 1;
  const scaleAmt = (n: number, cap?: number) => {
    if (n <= 0) return 0;
    const v = Math.max(1, Math.round(n * scale));
    return cap !== undefined ? Math.min(cap, v) : v;
  };
  const jukebox = getActiveJukeboxBuffs(pet);
  const perks = getAccountTitleAndDigidexPerks(pet);
  const finalBitsGain = Math.round(
    result.bitsGain * scale * jukebox.minigameBitsMult * perks.minigameBitsMult
  );
  const scaledShards = scaleAmt(result.shardsGain);
  const scaledCores = result.coresGain > 0 ? Math.min(1, result.coresGain) : 0;
  const entryBitCost = result.usedEnergy ? 0 : EXCAVATION_BIT_COST;
  const entryEnergyCost = result.usedEnergy ? EXCAVATION_ENERGY_COST : 0;

  let nextPet: PetState = {
    ...pet,
    digiBits: Math.max(0, pet.digiBits - entryBitCost) + finalBitsGain,
    energy: Math.max(0, pet.energy - entryEnergyCost),
    lastEnergyRegenAt: pet.energy >= 100 ? now : (pet.lastEnergyRegenAt ?? now),
    vitaminStock: (pet.vitaminStock ?? 0) + scaleAmt(result.vitaminsGain, 1),
    sirloinStock: (pet.sirloinStock ?? 0) + scaleAmt(result.sirloinGain, 1),
    mushroomStock: (pet.mushroomStock ?? 0) + scaleAmt(result.mushroomGain, 1),
    berryStock: (pet.berryStock ?? 0) + scaleAmt(result.berryGain, 1),
    bigMeatStock: (pet.bigMeatStock ?? 0) + scaleAmt(result.meatGain, 1),
    recoverySmallStock: (pet.recoverySmallStock ?? 0) + scaleAmt(result.recoverySmallGain, 1),
    recoveryMediumStock: (pet.recoveryMediumStock ?? 0) + scaleAmt(result.recoveryMediumGain, 1),
    happiness: Math.min(100, pet.happiness + 6),
    dailyBounties: advanceDailyBountyState(pet.dailyBounties, 'train_sessions', 1, now),
    companionSystems: {
      ...(pet.companionSystems || {}),
      dataShards: (pet.companionSystems?.dataShards ?? 0) + scaledShards,
      bossCores: (pet.companionSystems?.bossCores ?? 0) + scaledCores,
      excavationRecord: {
        runsCompleted: (prevRec?.runsCompleted ?? 0) + 1,
        bestScore: Math.max(prevRec?.bestScore ?? 0, result.score),
        cachesFound: (prevRec?.cachesFound ?? 0) + result.cachesFound,
        rareRelicsFound: (prevRec?.rareRelicsFound ?? 0) + result.rareRelicsFound,
      },
    },
  };

  return { nextPet, finalBitsGain, scaledShards, scaledCores };
}

// ============================================================================
// 5. CLUTCH BATTLE HIGHLIGHT REEL
// ============================================================================

export interface BattleHighlightCandidate {
  mode: 'colosseum' | 'adventure' | 'raid' | 'spire';
  opponentName: string;
  opponentSpeciesId?: string;
  partnerName: string;
  speciesId: string;
  stage: DigimonStage;
  won: boolean;
  lowestHpPct: number; // 0..100
  maxSingleHit: number;
  combosTriggered: number;
  twinStrikesTriggered?: number;
  miracleUsed?: boolean;
  isRaidKill?: boolean;
  spireFloor?: number;
  timestamp?: number;
}

export function evaluateAndRecordBattleHighlight(
  pet: PetState,
  candidate: BattleHighlightCandidate
): PetState {
  if (!candidate.won && !candidate.isRaidKill && (candidate.spireFloor ?? 0) < 4) {
    return pet;
  }

  let dramaScore = 10;
  const tags: string[] = [];

  if (candidate.miracleUsed) {
    dramaScore += 45;
    tags.push('Miracle Reboot');
  }
  if (candidate.lowestHpPct <= 18) {
    dramaScore += 40;
    tags.push(`Survived @ ${candidate.lowestHpPct}% HP`);
  } else if (candidate.lowestHpPct <= 35) {
    dramaScore += 22;
    tags.push(`Clutch ${candidate.lowestHpPct}% HP`);
  }
  if (candidate.isRaidKill) {
    dramaScore += 36;
    tags.push('Raid Boss Finisher');
  }
  if ((candidate.spireFloor ?? 0) >= 6) {
    dramaScore += 30;
    tags.push(`Spire Floor ${candidate.spireFloor}`);
  } else if ((candidate.spireFloor ?? 0) >= 4) {
    dramaScore += 18;
    tags.push(`Spire Floor ${candidate.spireFloor}`);
  }
  if (candidate.combosTriggered > 0) {
    dramaScore += Math.min(30, candidate.combosTriggered * 14);
    tags.push(
      candidate.combosTriggered > 1
        ? `${candidate.combosTriggered}x Elemental Chains`
        : 'Elemental Chain'
    );
  }
  if ((candidate.twinStrikesTriggered ?? 0) > 0) {
    dramaScore += Math.min(24, (candidate.twinStrikesTriggered ?? 0) * 12);
    tags.push('X-Twin Detonation');
  }
  if (candidate.maxSingleHit >= 80) {
    dramaScore += Math.min(28, Math.floor(candidate.maxSingleHit / 18));
    tags.push(`${candidate.maxSingleHit} Peak Hit`);
  }

  // Only keep genuinely dramatic moments (or first couple highlights so tab isn't empty after big wins)
  const existing = pet.companionSystems?.battleHighlights || [];
  if (dramaScore < 28 && existing.length >= 2) {
    return pet;
  }

  const ts = candidate.timestamp ?? Date.now();
  const title = candidate.miracleUsed
    ? `Miracle Comeback vs ${candidate.opponentName}`
    : candidate.isRaidKill
    ? `Raid Execution: ${candidate.opponentName}`
    : candidate.combosTriggered > 0 && candidate.lowestHpPct <= 25
    ? `Clutch Chain Finish vs ${candidate.opponentName}`
    : candidate.lowestHpPct <= 20
    ? `Razor-Thin Victory vs ${candidate.opponentName}`
    : (candidate.spireFloor ?? 0) >= 5
    ? `Spire Ascent F${candidate.spireFloor}`
    : `Signature Clash vs ${candidate.opponentName}`;

  const summary =
    tags.length > 0
      ? `${candidate.partnerName} triumphed over ${candidate.opponentName} (${tags.slice(0, 3).join(' · ')}).`
      : `${candidate.partnerName} defeated ${candidate.opponentName} with a ${candidate.maxSingleHit} DMG strike.`;

  const newEntry: BattleHighlightEntry = {
    id: `hl-${ts}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    mode: candidate.mode,
    opponentName: candidate.opponentName,
    opponentSpeciesId: candidate.opponentSpeciesId,
    partnerName: candidate.partnerName,
    speciesId: candidate.speciesId,
    stage: candidate.stage,
    dramaScore,
    tags: tags.slice(0, 4),
    summary,
    maxHit: Math.max(0, Math.round(candidate.maxSingleHit)),
    lowestHpPct: Math.max(0, Math.min(100, Math.round(candidate.lowestHpPct))),
    timestamp: ts,
  };

  const merged = [newEntry, ...existing]
    .sort((a, b) => (b.dramaScore !== a.dramaScore ? b.dramaScore - a.dramaScore : b.timestamp - a.timestamp))
    .slice(0, 5);

  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      battleHighlights: merged,
    },
  };
}
