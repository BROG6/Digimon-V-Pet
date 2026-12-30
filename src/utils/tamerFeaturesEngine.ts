import {
  ActiveMealBuffState,
  AttackElement,
  BentoRecipeId,
  BattleTacticalEffect,
  CrestType,
  DigimonSpecies,
  DigimonStage,
  PartnerAuraId,
  PetState,
  RaisingHabitsState,
  RaisingQuirkId,
  RoomWeatherTheme,
  ScrapbookCardEntry,
  VirusOutbreakState,
} from '../types/digimon';
import { DIGIMON_DATABASE, ROOM_THEMES } from '../data/digidex';
import { getEffectiveBattleStats, getSpeciesElementType } from '../data/battleTechniques';
import { getSpriteArtMode, resolveSpeciesIdForSpriteMode } from './classic2dSprites';
import { getActivePartnerAura, PARTNER_AURA_MAP } from './companionAddons';
import { getEquippedTamerTitleLabel } from './digiChipsAndMastery';
import { getAccountTitleAndDigidexPerks } from './tamerWave2Engine';
import {
  canvasToPngExportSync,
  loadImageSafeForCanvas,
  RenderedPngExport,
} from './digiMemories';
import { NEW_DIGIMON_SPRITES } from './newDigimonSprites';
import { getEffectiveSpriteConfig, normalizeDigidestinedSheetPath } from './customSpriteManager';
import { normalizeRoomWeather } from './roomWeather';

// ---------------------------------------------------------------------------
// 1. Crest Overdrive (In-Battle Resonance Burst)
// ---------------------------------------------------------------------------

export interface CrestOverdriveSpec {
  crest: CrestType;
  name: string;
  tagline: string;
  power: number;
  elementOverride?: AttackElement;
  tacticalEffect?: BattleTacticalEffect;
  healPct: number;
  mpRestore: number;
  grantGuard: boolean;
  cleanseStatuses: boolean;
  bonusCritPct: number;
  accentHex: string;
}

export const CREST_OVERDRIVE_MAP: Record<CrestType, CrestOverdriveSpec> = {
  courage: {
    crest: 'courage',
    name: 'Blaze of Courage',
    tagline: '155P Flame Burst · Ignites Burn + Boosts ATK',
    power: 155,
    elementOverride: 'fire',
    tacticalEffect: 'burn',
    healPct: 0.08,
    mpRestore: 0,
    grantGuard: false,
    cleanseStatuses: false,
    bonusCritPct: 0.35,
    accentHex: '#fb923c',
  },
  friendship: {
    crest: 'friendship',
    name: 'Frostbond Volley',
    tagline: '140P Burst · Speed Surge + Defensive Shield',
    power: 140,
    elementOverride: 'ice',
    tacticalEffect: 'boost_spd',
    healPct: 0.12,
    mpRestore: 10,
    grantGuard: true,
    cleanseStatuses: false,
    bonusCritPct: 0.15,
    accentHex: '#38bdf8',
  },
  love: {
    crest: 'love',
    name: 'Crimson Renewal',
    tagline: '130P Gale Strike · Heals 25% HP + Boosts DEF',
    power: 130,
    elementOverride: 'air',
    tacticalEffect: 'boost_def',
    healPct: 0.25,
    mpRestore: 12,
    grantGuard: false,
    cleanseStatuses: true,
    bonusCritPct: 0.1,
    accentHex: '#f472b6',
  },
  knowledge: {
    crest: 'knowledge',
    name: 'Logic Overload',
    tagline: '145P Piercing Surge · Shatters DEF + Restores 26 MP',
    power: 145,
    tacticalEffect: 'break_def',
    healPct: 0,
    mpRestore: 26,
    grantGuard: false,
    cleanseStatuses: false,
    bonusCritPct: 0.2,
    accentHex: '#a78bfa',
  },
  sincerity: {
    crest: 'sincerity',
    name: 'Verdant Bloom',
    tagline: '132P Nature Wave · Inflicts Poison + Heals 20% HP',
    power: 132,
    elementOverride: 'nature',
    tacticalEffect: 'poison',
    healPct: 0.2,
    mpRestore: 12,
    grantGuard: false,
    cleanseStatuses: true,
    bonusCritPct: 0.1,
    accentHex: '#34d399',
  },
  reliability: {
    crest: 'reliability',
    name: 'Tidal Bastion',
    tagline: '136P Ice Bastion · Chills Foe + Guard Shield',
    power: 136,
    elementOverride: 'ice',
    tacticalEffect: 'chill',
    healPct: 0.16,
    mpRestore: 14,
    grantGuard: true,
    cleanseStatuses: false,
    bonusCritPct: 0.1,
    accentHex: '#60a5fa',
  },
  hope: {
    crest: 'hope',
    name: 'Ark of Hope',
    tagline: '146P Holy Beam · Heals 28% HP + Cleanses Debuffs',
    power: 146,
    elementOverride: 'holy',
    tacticalEffect: 'boost_atk',
    healPct: 0.28,
    mpRestore: 16,
    grantGuard: false,
    cleanseStatuses: true,
    bonusCritPct: 0.18,
    accentHex: '#fde047',
  },
  light: {
    crest: 'light',
    name: 'Radiant Prism',
    tagline: '150P Holy Flash · Breaks Enemy ATK + Heals 18% HP',
    power: 150,
    elementOverride: 'holy',
    tacticalEffect: 'break_atk',
    healPct: 0.18,
    mpRestore: 16,
    grantGuard: false,
    cleanseStatuses: true,
    bonusCritPct: 0.22,
    accentHex: '#fbcfe8',
  },
  miracles: {
    crest: 'miracles',
    name: 'Golden Miracle',
    tagline: '165P Omega Burst · +35% Crit + Guard Shield',
    power: 165,
    elementOverride: 'holy',
    tacticalEffect: 'boost_atk',
    healPct: 0.15,
    mpRestore: 15,
    grantGuard: true,
    cleanseStatuses: true,
    bonusCritPct: 0.35,
    accentHex: '#facc15',
  },
  shadow: {
    crest: 'shadow',
    name: 'Abyssal Eclipse',
    tagline: '152P Dark Surge · Drains Life + Shatters DEF',
    power: 152,
    elementOverride: 'dark',
    tacticalEffect: 'drain',
    healPct: 0.16,
    mpRestore: 10,
    grantGuard: false,
    cleanseStatuses: false,
    bonusCritPct: 0.22,
    accentHex: '#8b5cf6',
  },
  wind: {
    crest: 'wind',
    name: 'Tempest Horizon',
    tagline: '142P Cyclone · +SPD Boost + Stun Edge',
    power: 142,
    elementOverride: 'air',
    tacticalEffect: 'boost_spd',
    healPct: 0.1,
    mpRestore: 18,
    grantGuard: false,
    cleanseStatuses: false,
    bonusCritPct: 0.28,
    accentHex: '#2dd4bf',
  },
  earth: {
    crest: 'earth',
    name: 'Gaia Tectonic',
    tagline: '144P Impact · Boosts DEF + Guard Shield',
    power: 144,
    elementOverride: 'hand',
    tacticalEffect: 'boost_def',
    healPct: 0.18,
    mpRestore: 8,
    grantGuard: true,
    cleanseStatuses: false,
    bonusCritPct: 0.15,
    accentHex: '#d97706',
  },
  hazard: {
    crest: 'hazard',
    name: 'Digital Hazard Meltdown',
    tagline: '162P Hazard Blast · Pierces Armor + Burn',
    power: 162,
    elementOverride: 'fire',
    tacticalEffect: 'pierce',
    healPct: 0,
    mpRestore: 10,
    grantGuard: false,
    cleanseStatuses: false,
    bonusCritPct: 0.3,
    accentHex: '#ef4444',
  },
  mech: {
    crest: 'mech',
    name: 'Digizoid Overclock',
    tagline: '150P Chrome Cannon · Armor Pierce + Guard Shield',
    power: 150,
    elementOverride: 'weapon',
    tacticalEffect: 'pierce',
    healPct: 0.1,
    mpRestore: 15,
    grantGuard: true,
    cleanseStatuses: false,
    bonusCritPct: 0.25,
    accentHex: '#94a3b8',
  },
  mystic: {
    crest: 'mystic',
    name: 'Astral Seal Release',
    tagline: '144P Arcane Burst · Restores 28 MP + Heals 18% HP',
    power: 144,
    tacticalEffect: 'stun',
    healPct: 0.18,
    mpRestore: 28,
    grantGuard: false,
    cleanseStatuses: true,
    bonusCritPct: 0.2,
    accentHex: '#c084fc',
  },
};

export function getCrestOverdriveSpec(crest?: CrestType): CrestOverdriveSpec {
  if (crest && CREST_OVERDRIVE_MAP[crest]) {
    return CREST_OVERDRIVE_MAP[crest];
  }
  return CREST_OVERDRIVE_MAP.courage;
}

// ---------------------------------------------------------------------------
// 2. Digi-Kitchen & Weight-Class Bento Crafting
// ---------------------------------------------------------------------------

export interface BentoRecipeSpec {
  id: BentoRecipeId;
  name: string;
  tag: string;
  description: string;
  effectSummary: string;
  ingredients: {
    meat?: number;
    sirloin?: number;
    mushroom?: number;
    berry?: number;
    bits: number;
  };
  hungerDelta: number;
  energyDelta: number;
  happinessDelta: number;
  weightDelta: number;
  bondDelta: number;
  buff?: Omit<ActiveMealBuffState, 'recipeId'>;
  accentClass: string;
}

export const BENTO_RECIPES: BentoRecipeSpec[] = [
  {
    id: 'circuit_salad',
    name: 'Circuit Crunch Salad',
    tag: 'Weight Trim',
    description: 'Crisp digital greens tossed with sweet Digi-Berries to trim excess weight safely.',
    effectSummary: '-4g Weight · +18 Hunger · +15 Energy · +12 Mood',
    ingredients: { mushroom: 1, berry: 1, bits: 15 },
    hungerDelta: 18,
    energyDelta: 15,
    happinessDelta: 12,
    weightDelta: -4,
    bondDelta: 2,
    accentClass: 'border-emerald-500/45 bg-emerald-950/20',
  },
  {
    id: 'titan_bento',
    name: 'Titan Roast Bento',
    tag: 'ATK Buff + Heavy',
    description: 'Charcoal-seared Sirloin & Big Meat platter packed for Heavy evolutions and arena power.',
    effectSummary: '+6g Weight · +65 Hunger · +12 Energy · ATK +12% (3 Battles)',
    ingredients: { meat: 2, sirloin: 1, bits: 30 },
    hungerDelta: 65,
    energyDelta: 12,
    happinessDelta: 18,
    weightDelta: 6,
    bondDelta: 4,
    buff: {
      label: 'Titan Roast (+12% ATK)',
      atkBonusPct: 12,
      defBonusPct: 0,
      battlesRemaining: 3,
    },
    accentClass: 'border-rose-500/45 bg-rose-950/20',
  },
  {
    id: 'iron_stew',
    name: 'Iron Shell Stew',
    tag: 'DEF Buff',
    description: 'Slow-simmered Meat & Shroom broth that fortifies Chrome Digizoid plating.',
    effectSummary: '+2g Weight · +38 Hunger · +20 Energy · DEF +14% (3 Battles)',
    ingredients: { meat: 1, mushroom: 2, bits: 25 },
    hungerDelta: 38,
    energyDelta: 20,
    happinessDelta: 14,
    weightDelta: 2,
    bondDelta: 3,
    buff: {
      label: 'Iron Stew (+14% DEF)',
      atkBonusPct: 0,
      defBonusPct: 14,
      battlesRemaining: 3,
    },
    accentClass: 'border-sky-500/45 bg-sky-950/20',
  },
  {
    id: 'starberry_parfait',
    name: 'Starberry Parfait',
    tag: 'Bond + Energy',
    description: 'Whipped Berry & Sirloin glaze dessert that lifts spirits and deepens Tamer Bond.',
    effectSummary: '+40 Hunger · +35 Energy · +30 Mood · +8 Bond Score',
    ingredients: { berry: 2, sirloin: 1, bits: 35 },
    hungerDelta: 40,
    energyDelta: 35,
    happinessDelta: 30,
    weightDelta: 1,
    bondDelta: 8,
    accentClass: 'border-pink-500/45 bg-pink-950/20',
  },
  {
    id: 'royal_feast',
    name: 'Royal Overclock Feast',
    tag: 'ATK/DEF + Bond',
    description: 'Five-star Digivice banquet combining prime cuts and foraged delicacies.',
    effectSummary: '+80 Hunger · +45 Energy · +35 Mood · ATK/DEF +10% (4 Battles) · +10 Bond',
    ingredients: { sirloin: 2, mushroom: 1, berry: 1, bits: 60 },
    hungerDelta: 80,
    energyDelta: 45,
    happinessDelta: 35,
    weightDelta: 4,
    bondDelta: 10,
    buff: {
      label: 'Royal Feast (+10% ATK/DEF)',
      atkBonusPct: 10,
      defBonusPct: 10,
      battlesRemaining: 4,
    },
    accentClass: 'border-amber-400/55 bg-amber-950/25',
  },
  {
    id: 'deep_sea_sushi',
    name: 'Lakefront Sushi Platter',
    tag: 'Fishing Secret',
    description: 'Fresh File Island catch sliced thin with wild berries for razor-sharp battle focus.',
    effectSummary: '+55 Hunger · +30 Energy · +28 Mood · ATK +14% & DEF +8% (4 Battles) · +9 Bond',
    ingredients: { sirloin: 1, mushroom: 1, berry: 2, bits: 45 },
    hungerDelta: 55,
    energyDelta: 30,
    happinessDelta: 28,
    weightDelta: 2,
    bondDelta: 9,
    buff: {
      label: 'Lake Sushi (+14% ATK/+8% DEF)',
      atkBonusPct: 14,
      defBonusPct: 8,
      battlesRemaining: 4,
    },
    accentClass: 'border-cyan-400/55 bg-cyan-950/25',
  },
];

export function isBentoRecipeUnlocked(pet: PetState, recipeId: BentoRecipeId): boolean {
  if (recipeId !== 'deep_sea_sushi') return true;
  return Boolean(pet.companionSystems?.fishingRecord?.unlockedSecretBento);
}

export function canCookBentoRecipe(pet: PetState, recipe: BentoRecipeSpec): boolean {
  if (pet.isDead || pet.isFrozen || pet.stage === 'egg') return false;
  if (!isBentoRecipeUnlocked(pet, recipe.id)) return false;
  const meat = pet.bigMeatStock ?? 0;
  const sirloin = pet.sirloinStock ?? 0;
  const mushroom = pet.mushroomStock ?? 0;
  const berry = pet.berryStock ?? 0;
  const bits = pet.digiBits ?? 0;
  return (
    meat >= (recipe.ingredients.meat ?? 0) &&
    sirloin >= (recipe.ingredients.sirloin ?? 0) &&
    mushroom >= (recipe.ingredients.mushroom ?? 0) &&
    berry >= (recipe.ingredients.berry ?? 0) &&
    bits >= recipe.ingredients.bits
  );
}

export function cookBentoOnPet(
  pet: PetState,
  recipeId: BentoRecipeId,
  now: number = Date.now()
): { nextPet: PetState; recipe: BentoRecipeSpec } | null {
  const recipe = BENTO_RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !canCookBentoRecipe(pet, recipe)) return null;

  const curProfile = pet.tamerProfile;
  const nextBond = Math.min(9999, Math.max(0, (curProfile?.bondScore ?? 0) + recipe.bondDelta));
  const curStats = pet.companionSystems?.raisingStats || {};

  const bonusCharges = getAccountTitleAndDigidexPerks(pet).extraBentoCharges;
  const nextMealBuff: ActiveMealBuffState | null | undefined = recipe.buff
    ? {
        recipeId: recipe.id,
        label: recipe.buff.label,
        atkBonusPct: recipe.buff.atkBonusPct,
        defBonusPct: recipe.buff.defBonusPct,
        battlesRemaining: recipe.buff.battlesRemaining + bonusCharges,
      }
    : pet.companionSystems?.activeMealBuff;

  const nextPet: PetState = {
    ...pet,
    bigMeatStock: (pet.bigMeatStock ?? 0) - (recipe.ingredients.meat ?? 0),
    sirloinStock: (pet.sirloinStock ?? 0) - (recipe.ingredients.sirloin ?? 0),
    mushroomStock: (pet.mushroomStock ?? 0) - (recipe.ingredients.mushroom ?? 0),
    berryStock: (pet.berryStock ?? 0) - (recipe.ingredients.berry ?? 0),
    digiBits: (pet.digiBits ?? 0) - recipe.ingredients.bits,
    hunger: Math.min(100, Math.max(0, (pet.hunger ?? 0) + recipe.hungerDelta)),
    energy: Math.min(100, Math.max(0, (pet.energy ?? 0) + recipe.energyDelta)),
    happiness: Math.min(100, Math.max(0, (pet.happiness ?? 0) + recipe.happinessDelta)),
    weight: Math.max(5, Math.min(999, (pet.weight ?? 20) + recipe.weightDelta)),
    tamerProfile: {
      ...(curProfile || {}),
      bondScore: nextBond,
      lastInteractionAt: now,
    },
    companionSystems: {
      ...(pet.companionSystems || {}),
      ...(nextMealBuff ? { activeMealBuff: nextMealBuff } : {}),
      raisingStats: {
        ...curStats,
        mealsFed: (curStats.mealsFed ?? 0) + 1,
        kitchenCooked: (curStats.kitchenCooked ?? 0) + 1,
      },
    },
  };

  return { nextPet, recipe };
}

export function getActiveMealBuffBonuses(pet: PetState): {
  atkMult: number;
  defMult: number;
  buff: ActiveMealBuffState | null;
} {
  const buff = pet.companionSystems?.activeMealBuff;
  if (!buff || buff.battlesRemaining <= 0) {
    return { atkMult: 1, defMult: 1, buff: null };
  }
  return {
    atkMult: 1 + Math.max(0, buff.atkBonusPct) / 100,
    defMult: 1 + Math.max(0, buff.defBonusPct) / 100,
    buff,
  };
}

export function consumeMealBuffBattleCharge(pet: PetState): PetState {
  const buff = pet.companionSystems?.activeMealBuff;
  if (!buff || buff.battlesRemaining <= 0) return pet;
  const remaining = buff.battlesRemaining - 1;
  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      activeMealBuff: remaining > 0 ? { ...buff, battlesRemaining: remaining } : null,
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Dynamic Raising Quirk Badges
// ---------------------------------------------------------------------------

export interface RaisingQuirkSpec {
  id: RaisingQuirkId;
  name: string;
  badgeText: string;
  perkSummary: string;
  unlockRequirement: string;
  dialogueLine: string;
  accentClass: string;
  isEarned: (pet: PetState) => boolean;
  getProgress: (pet: PetState) => { current: number; target: number };
}

function getHabits(pet: PetState): RaisingHabitsState {
  return pet.companionSystems?.raisingStats || {};
}

export const RAISING_QUIRK_SPECS: RaisingQuirkSpec[] = [
  {
    id: 'gym_rat',
    name: 'Gym Regular',
    badgeText: 'GYM RAT',
    perkSummary: '+6% Training Gains · +5% ATK & SPD',
    unlockRequirement: 'Complete 6+ Training drills in current life',
    dialogueLine: 'Always warmed up and itching for another training rep!',
    accentClass: 'border-cyan-400/50 bg-cyan-950/35 text-cyan-200',
    isEarned: (pet) => Math.max(getHabits(pet).trainingDrills ?? 0, pet.trainingCount ?? 0) >= 6,
    getProgress: (pet) => ({
      current: Math.min(6, Math.max(getHabits(pet).trainingDrills ?? 0, pet.trainingCount ?? 0)),
      target: 6,
    }),
  },
  {
    id: 'arena_gladiator',
    name: 'Arena Gladiator',
    badgeText: 'GLADIATOR',
    perkSummary: '+15 Starting SP · +6% Signature Power',
    unlockRequirement: 'Win 5+ battles in current life',
    dialogueLine: 'Steps into every battle ring with battle spirit burning high.',
    accentClass: 'border-rose-400/50 bg-rose-950/35 text-rose-200',
    isEarned: (pet) => Math.max(getHabits(pet).colosseumWins ?? 0, pet.battlesWon ?? 0) >= 5,
    getProgress: (pet) => ({
      current: Math.min(5, Math.max(getHabits(pet).colosseumWins ?? 0, pet.battlesWon ?? 0)),
      target: 5,
    }),
  },
  {
    id: 'gourmet_foodie',
    name: 'Gourmet Foodie',
    badgeText: 'GOURMET',
    perkSummary: '+5% Max HP · +25% Mood from Kitchen Bentos',
    unlockRequirement: 'Cook 2 Kitchen Bentos or feed 8+ meals',
    dialogueLine: 'Recognizes quality Meat & Berries by aroma alone!',
    accentClass: 'border-amber-400/50 bg-amber-950/35 text-amber-200',
    isEarned: (pet) =>
      (getHabits(pet).kitchenCooked ?? 0) >= 2 || (getHabits(pet).mealsFed ?? 0) >= 8,
    getProgress: (pet) => ({
      current: Math.min(2, getHabits(pet).kitchenCooked ?? 0),
      target: 2,
    }),
  },
  {
    id: 'spotless_partner',
    name: 'Spotless Partner',
    badgeText: 'SPOTLESS',
    perkSummary: '+10% Energy & HP Regen Rate',
    unlockRequirement: 'Clean 4+ messes with <= 2 Care Mistakes',
    dialogueLine: 'Takes pride in a sparkling clean Digivice screen.',
    accentClass: 'border-emerald-400/50 bg-emerald-950/35 text-emerald-200',
    isEarned: (pet) => (getHabits(pet).cleanUps ?? 0) >= 4 && (pet.careMistakes ?? 0) <= 2,
    getProgress: (pet) => ({
      current: Math.min(4, getHabits(pet).cleanUps ?? 0),
      target: 4,
    }),
  },
  {
    id: 'night_guardian',
    name: 'Night Guardian',
    badgeText: 'NIGHT OWL',
    perkSummary: '+8% DEF in Combat',
    unlockRequirement: 'Toggle Lights / Bedtime Care 3+ times',
    dialogueLine: 'Calmly watches over the digital night sky.',
    accentClass: 'border-indigo-400/50 bg-indigo-950/35 text-indigo-200',
    isEarned: (pet) => (getHabits(pet).nightCareActions ?? 0) >= 3,
    getProgress: (pet) => ({
      current: Math.min(3, getHabits(pet).nightCareActions ?? 0),
      target: 3,
    }),
  },
  {
    id: 'code_cracker',
    name: 'Code Cracker',
    badgeText: 'FIREWALL PRO',
    perkSummary: '+8% Brains · +10 Starting MP',
    unlockRequirement: 'Clear 2+ Firewall Breaker puzzles',
    dialogueLine: 'Reads corrupted sector nodes like an open book.',
    accentClass: 'border-violet-400/50 bg-violet-950/35 text-violet-200',
    isEarned: (pet) => (getHabits(pet).firewallClears ?? 0) >= 2,
    getProgress: (pet) => ({
      current: Math.min(2, getHabits(pet).firewallClears ?? 0),
      target: 2,
    }),
  },
];

export function getEarnedRaisingQuirks(pet: PetState): RaisingQuirkSpec[] {
  return RAISING_QUIRK_SPECS.filter((q) => q.isEarned(pet));
}

export function getPrimaryRaisingQuirk(pet: PetState): RaisingQuirkSpec | null {
  const earned = getEarnedRaisingQuirks(pet);
  return earned[0] || null;
}

export function getQuirkCombatAndCareBonuses(pet: PetState): {
  hpMult: number;
  atkMult: number;
  defMult: number;
  spdMult: number;
  brainsMult: number;
  startSpBonus: number;
  startMpBonus: number;
  sigMult: number;
  trainingMult: number;
  regenMult: number;
} {
  const earned = new Set(getEarnedRaisingQuirks(pet).map((q) => q.id));
  return {
    hpMult: earned.has('gourmet_foodie') ? 1.05 : 1,
    atkMult: earned.has('gym_rat') ? 1.05 : 1,
    defMult: earned.has('night_guardian') ? 1.08 : 1,
    spdMult: earned.has('gym_rat') ? 1.05 : 1,
    brainsMult: earned.has('code_cracker') ? 1.08 : 1,
    startSpBonus: earned.has('arena_gladiator') ? 15 : 0,
    startMpBonus: earned.has('code_cracker') ? 10 : 0,
    sigMult: earned.has('arena_gladiator') ? 1.06 : 1,
    trainingMult: earned.has('gym_rat') ? 1.06 : 1,
    regenMult: earned.has('spotless_partner') ? 1.1 : 1,
  };
}

export function bumpRaisingHabit(
  pet: PetState,
  habit: keyof RaisingHabitsState,
  delta: number = 1
): PetState {
  const cur = getHabits(pet);
  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      raisingStats: {
        ...cur,
        [habit]: Math.max(0, (cur[habit] ?? 0) + delta),
      },
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Partner Snapshot Cards & Scrapbook
// ---------------------------------------------------------------------------

export function createScrapbookCardFromPet(
  pet: PetState,
  species?: DigimonSpecies,
  customCaption?: string
): ScrapbookCardEntry {
  const now = Date.now();
  const sp = species || DIGIMON_DATABASE[pet.currentSpeciesId];
  const theme = ROOM_THEMES.find((t) => t.id === pet.activeRoomTheme);
  const weather = normalizeRoomWeather(pet.roomWeather);
  const stats = getEffectiveBattleStats(pet, sp);
  const quirk = getPrimaryRaisingQuirk(pet);
  const auraId: PartnerAuraId = getActivePartnerAura(pet);
  const digimonName = pet.nickname?.trim() || sp?.name || 'Partner';

  return {
    id: `snap-${now}-${Math.random().toString(36).slice(2, 6)}`,
    speciesId: pet.currentSpeciesId,
    digimonName: digimonName.slice(0, 40),
    stage: pet.stage,
    crest: sp?.crest || 'courage',
    element: getSpeciesElementType(sp),
    auraId,
    roomTheme: pet.activeRoomTheme || 'file-island',
    weather,
    tamerName: (pet.playerName || 'Digidestined').slice(0, 40),
    tamerTitle: getEquippedTamerTitleLabel(pet).slice(0, 40),
    ...(quirk ? { quirkLabel: quirk.name } : {}),
    title: `${digimonName} · ${theme?.name || 'Digi-Room'}`.slice(0, 60),
    caption: (
      customCaption?.trim() ||
      `Chilling in ${theme?.name || 'Digi-Room'} (${weather.toUpperCase()}) with ${pet.placedFurniture?.length || 0} items`
    ).slice(0, 100),
    stats,
    furnitureCount: pet.placedFurniture?.length || 0,
    timestamp: now,
  };
}

export function saveScrapbookCardOnPet(
  pet: PetState,
  card: ScrapbookCardEntry
): PetState {
  const existing = pet.companionSystems?.scrapbookCards || [];
  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      scrapbookCards: [card, ...existing].slice(0, 12),
    },
  };
}

export function deleteScrapbookCardOnPet(
  pet: PetState,
  cardId: string
): PetState {
  const existing = pet.companionSystems?.scrapbookCards || [];
  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      scrapbookCards: existing.filter((c) => c.id !== cardId),
    },
  };
}

export async function renderScrapbookCardExport(params: {
  card: ScrapbookCardEntry;
  species?: DigimonSpecies;
  autoTriggerDownload?: boolean;
}): Promise<RenderedPngExport | null> {
  const { card, autoTriggerDownload = false } = params;
  const sp = params.species || DIGIMON_DATABASE[card.speciesId];
  const width = 760;
  const height = 460;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const theme = ROOM_THEMES.find((t) => t.id === card.roomTheme);
  const auraSpec = PARTNER_AURA_MAP[card.auraId];
  const accent = auraSpec?.previewHex || sp?.colorTheme || '#38bdf8';

  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#091124');
  bgGrad.addColorStop(0.55, '#131d36');
  bgGrad.addColorStop(1, '#1c1538');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(148,163,184,0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, width - 28, height - 28);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Room Portrait Pedestal
  const boxX = 48;
  const boxY = 66;
  const boxSize = 250;
  ctx.fillStyle = '#0b1326';
  ctx.fillRect(boxX, boxY, boxSize, boxSize);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxSize, boxSize);

  const glow = ctx.createRadialGradient(
    boxX + boxSize / 2,
    boxY + boxSize / 2,
    14,
    boxX + boxSize / 2,
    boxY + boxSize / 2,
    120
  );
  glow.addColorStop(0, `${accent}55`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(boxX, boxY, boxSize, boxSize);

  // Sprite frame blit
  let drewSprite = false;
  const lookupId = sp?.spriteId || card.speciesId;
  const effectiveCfg = getEffectiveSpriteConfig(lookupId) || NEW_DIGIMON_SPRITES[lookupId];
  if (effectiveCfg) {
    const frame = effectiveCfg.frames?.happy?.[0] || effectiveCfg.frames?.standing?.[0] || effectiveCfg.frames?.walking?.[0];
    const src = normalizeDigidestinedSheetPath(frame?.sheetPath || effectiveCfg.sheetPath);
    const { img, revokeUrl } = await loadImageSafeForCanvas(src);
    try {
      if (img && frame && frame.w > 0 && frame.h > 0) {
        const isRot90 = frame.rotate === 90 || frame.rotate === -90 || frame.rotate === 270;
        const srcDrawW = Math.max(1, isRot90 ? frame.h : frame.w);
        const srcDrawH = Math.max(1, isRot90 ? frame.w : frame.h);
        const scale = Math.min((boxSize - 38) / srcDrawW, (boxSize - 38) / srcDrawH);
        const drawW = Math.max(1, Math.round(srcDrawW * scale));
        const drawH = Math.max(1, Math.round(srcDrawH * scale));
        const scratch = document.createElement('canvas');
        scratch.width = drawW;
        scratch.height = drawH;
        const sctx = scratch.getContext('2d');
        if (sctx) {
          sctx.imageSmoothingEnabled = false;
          if (sp?.spriteFilter && 'filter' in sctx) {
            try {
              sctx.filter = sp.spriteFilter;
            } catch {}
          }
          if (frame.rotate) {
            sctx.save();
            sctx.translate(drawW * 0.5, drawH * 0.5);
            sctx.rotate((frame.rotate * Math.PI) / 180);
            const rw = frame.w * scale;
            const rh = frame.h * scale;
            sctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, -rw * 0.5, -rh * 0.5, rw, rh);
            sctx.restore();
          } else {
            sctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, 0, 0, drawW, drawH);
          }
          try {
            scratch.toDataURL('image/png');
            const dx = boxX + Math.round((boxSize - drawW) / 2);
            const dy = boxY + Math.round((boxSize - drawH) / 2);
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(scratch, dx, dy);
            ctx.restore();
            drewSprite = true;
          } catch {
            drewSprite = false;
          }
        }
      }
    } finally {
      if (revokeUrl) {
        try {
          URL.revokeObjectURL(revokeUrl);
        } catch {}
      }
    }
  }

  if (!drewSprite) {
    ctx.fillStyle = accent;
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(card.digimonName.slice(0, 2).toUpperCase(), boxX + boxSize / 2, boxY + boxSize / 2 + 16);
    ctx.textAlign = 'left';
  }

  // Right-side card details
  const textX = 326;
  ctx.fillStyle = accent;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`DIGI-ROOM SNAPSHOT · ${card.weather.toUpperCase()} · ${(theme?.name || 'ROOM').toUpperCase()}`, textX, 86);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(card.digimonName.slice(0, 22), textX, 126);

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(
    `${sp?.name || card.speciesId} · ${card.stage.toUpperCase()}${card.quirkLabel ? ` · ${card.quirkLabel}` : ''}`,
    textX,
    156
  );

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '15px sans-serif';
  ctx.fillText(card.caption.slice(0, 46), textX, 190);

  ctx.fillStyle = 'rgba(148,163,184,0.22)';
  ctx.fillRect(textX, 212, 386, 2);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`HP ${card.stats.maxHp}   MP ${card.stats.maxMp}   ATK ${card.stats.offense}`, textX, 246);
  ctx.fillText(`DEF ${card.stats.defense}  SPD ${card.stats.speed}  BRN ${card.stats.brains}`, textX, 274);

  if (auraSpec && card.auraId !== 'none') {
    ctx.fillStyle = auraSpec.previewHex;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`Pixel Aura: ${auraSpec.name}`, textX, 306);
  }

  ctx.fillStyle = '#67e8f9';
  ctx.font = 'bold 14px sans-serif';
  const dateLabel = new Date(card.timestamp).toLocaleDateString();
  ctx.fillText(`Tamer: ${card.tamerName} (${card.tamerTitle}) · ${dateLabel}`, textX, 336);

  // Bottom bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.fillRect(48, 366, width - 96, 50);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(48, 366, width - 96, 50);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('PARTNER SNAPSHOT SCRAPBOOK', 68, 396);
  ctx.fillStyle = accent;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`FURNITURE: ${card.furnitureCount} PLACED`, width - 68, 396);
  ctx.textAlign = 'left';

  const slug = card.digimonName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'partner';
  return canvasToPngExportSync(canvas, `digivice-snap-${slug}.png`, autoTriggerDownload);
}

// ---------------------------------------------------------------------------
// 5. Code Red: Virus Outbreak Alerts
// ---------------------------------------------------------------------------

const OUTBREAK_SPAWN_INTERVAL_MS = 3 * 60 * 60 * 1000; // 3 hours
const OUTBREAK_DURATION_MS = 45 * 60 * 1000; // 45 mins active window

const STAGE_OUTBREAK_BOSS_POOL: Record<DigimonStage, string[]> = {
  egg: ['goblimon', 'demidevimon'],
  fresh: ['goblimon', 'demidevimon'],
  'in-training': ['goblimon', 'demidevimon', 'gazimon'],
  rookie: ['devimon', 'ogremon', 'bakemon'],
  champion: ['devimon', 'darktyrannomon', 'bakemon'],
  ultimate: ['myotismon', 'ladydevimon', 'megadramon', 'gigadramon', 'kimeramon', 'phantomon'],
  mega: [
    'machinedramon',
    'piedmon',
    'metalseadramon',
    'puppetmon',
    'diablomon',
    'apocalymon',
    'malomyotismon',
    'armageddemon',
    'chaosdukemon',
    'blackwargreymon',
  ],
};

function pickOutbreakBoss(
  stage: DigimonStage,
  seed: number,
  previousBossId?: string
): DigimonSpecies {
  const rawPool = STAGE_OUTBREAK_BOSS_POOL[stage] || STAGE_OUTBREAK_BOSS_POOL.champion;
  const spriteMode = getSpriteArtMode();
  const resolvedPool = Array.from(
    new Set(
      rawPool
        .map((id) => resolveSpeciesIdForSpriteMode(id, DIGIMON_DATABASE, spriteMode))
        .filter((id) => Boolean(DIGIMON_DATABASE[id]))
    )
  );
  const pool =
    resolvedPool.length > 1 && previousBossId
      ? resolvedPool.filter((id) => id !== previousBossId)
      : resolvedPool.length > 0
      ? resolvedPool
      : rawPool;
  const candidateId = pool[Math.abs(seed) % pool.length];
  const resolvedId = resolveSpeciesIdForSpriteMode(candidateId, DIGIMON_DATABASE, spriteMode);
  return (
    DIGIMON_DATABASE[resolvedId] ||
    DIGIMON_DATABASE[candidateId] ||
    DIGIMON_DATABASE.devimon ||
    Object.values(DIGIMON_DATABASE)[0]
  );
}

export function buildVirusOutbreak(pet: PetState, now: number = Date.now()): VirusOutbreakState {
  const seed = now + (pet.battlesWon ?? 0) * 17 + (pet.trainingCount ?? 0) * 11;
  const previousBossId = pet.companionSystems?.virusOutbreak?.bossSpeciesId;
  const boss = pickOutbreakBoss(pet.stage, seed, previousBossId);
  const isOmega = pet.stage === 'ultimate' || pet.stage === 'mega';
  const el = getSpeciesElementType(boss);
  return {
    id: `outbreak-${now}-${Math.abs(seed) % 9999}`,
    title: `${boss.name} Rift Breach`,
    bossSpeciesId: boss.id,
    tierLabel: isOmega ? 'OMEGA ALERT' : 'CODE RED',
    element: el,
    spawnedAt: now,
    expiresAt: now + OUTBREAK_DURATION_MS,
    defeated: false,
    rewardBits: isOmega ? 220 : 125,
    rewardShards: isOmega ? 6 : 4,
    rewardCores: isOmega ? 2 : 1,
    nextSpawnAt: now + OUTBREAK_SPAWN_INTERVAL_MS,
  };
}

export function isVirusOutbreakActive(
  outbreak: VirusOutbreakState | null | undefined,
  now: number = Date.now()
): boolean {
  if (!outbreak || outbreak.defeated) return false;
  return now < outbreak.expiresAt;
}

export function ensureVirusOutbreak(
  pet: PetState,
  now: number = Date.now()
): VirusOutbreakState {
  const current = pet.companionSystems?.virusOutbreak;
  if (!current) {
    // First-time players immediately have an exciting initial outbreak ready to defend!
    return buildVirusOutbreak(pet, now);
  }
  if (!current.defeated && now < current.expiresAt) {
    return current;
  }
  if (now >= current.nextSpawnAt) {
    return buildVirusOutbreak(pet, now);
  }
  return current;
}

export function scanVirusOutbreakOnPet(
  pet: PetState,
  now: number = Date.now()
): { nextPet: PetState; outbreak: VirusOutbreakState } | null {
  const curShards = Math.max(0, Math.round(pet.companionSystems?.dataShards ?? 0));
  const curBits = Math.max(0, Math.round(pet.digiBits ?? 0));
  if (curShards < 1 && curBits < 75) return null;

  const outbreak = buildVirusOutbreak(pet, now);
  const useShard = curShards >= 1;
  return {
    nextPet: {
      ...pet,
      digiBits: useShard ? curBits : curBits - 75,
      companionSystems: {
        ...(pet.companionSystems || {}),
        dataShards: useShard ? curShards - 1 : curShards,
        virusOutbreak: outbreak,
      },
    },
    outbreak,
  };
}

export function resolveVirusOutbreakVictoryOnPet(
  pet: PetState,
  now: number = Date.now()
): { nextPet: PetState; cleared: VirusOutbreakState } | null {
  const outbreak = pet.companionSystems?.virusOutbreak;
  if (!outbreak || outbreak.defeated) return null;

  const curShards = Math.max(0, Math.round(pet.companionSystems?.dataShards ?? 0));
  const curCores = Math.max(0, Math.round(pet.companionSystems?.bossCores ?? 0));

  const nextOutbreak: VirusOutbreakState = {
    ...outbreak,
    defeated: true,
    nextSpawnAt: now + OUTBREAK_SPAWN_INTERVAL_MS,
  };

  return {
    nextPet: {
      ...pet,
      digiBits: (pet.digiBits ?? 0) + outbreak.rewardBits,
      companionSystems: {
        ...(pet.companionSystems || {}),
        dataShards: curShards + outbreak.rewardShards,
        bossCores: curCores + outbreak.rewardCores,
        virusOutbreak: nextOutbreak,
      },
    },
    cleared: nextOutbreak,
  };
}
