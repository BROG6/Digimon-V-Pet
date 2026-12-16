import { HatchTraitId, PetState } from '../types/digimon';

export interface HatchTraitSpec {
  id: HatchTraitId;
  name: string;
  tagline: string;
  careNote: string;
  combatNote: string;
  accentClass: string;
  borderClass: string;
  hungerDrainMult: number;
  foodBonusHungerPct: number;
  foodBonusHappiness: number;
  bedtimeHourOffset: number;
  careGraceMult: number;
  hpMult: number;
  mpMult: number;
  atkMult: number;
  defMult: number;
  spdMult: number;
  brainsMult: number;
  critChanceBonus: number;
  critDamageBonus: number;
  bitsMult: number;
  trainBonusStat?: 'offense' | 'speed' | 'brains';
}

export const HATCH_TRAIT_ORDER: HatchTraitId[] = [
  'glutton',
  'stoic',
  'speed_demon',
  'night_owl',
  'brawler',
  'lucky',
];

export const HATCH_TRAIT_SPECS: Record<HatchTraitId, HatchTraitSpec> = {
  glutton: {
    id: 'glutton',
    name: 'Big Appetite',
    tagline: 'Loves every bite — grows heartier with snacks.',
    careNote: '+20% hunger & +4 happy per meal; hunger drains 12% faster.',
    combatNote: '+6% Max HP in battles.',
    accentClass: 'text-amber-300',
    borderClass: 'border-amber-500/45 bg-amber-950/30',
    hungerDrainMult: 0.88,
    foodBonusHungerPct: 0.2,
    foodBonusHappiness: 4,
    bedtimeHourOffset: 0,
    careGraceMult: 1,
    hpMult: 1.06,
    mpMult: 1,
    atkMult: 1,
    defMult: 1,
    spdMult: 1,
    brainsMult: 1,
    critChanceBonus: 0,
    critDamageBonus: 0,
    bitsMult: 1,
  },
  stoic: {
    id: 'stoic',
    name: 'Iron-Willed',
    tagline: 'Calm under pressure with sturdy defensive instincts.',
    careNote: '+25% care call grace window before mistakes trigger.',
    combatNote: '+12% DEF in battles.',
    accentClass: 'text-sky-300',
    borderClass: 'border-sky-500/45 bg-sky-950/30',
    hungerDrainMult: 1.05,
    foodBonusHungerPct: 0,
    foodBonusHappiness: 0,
    bedtimeHourOffset: 0,
    careGraceMult: 1.25,
    hpMult: 1,
    mpMult: 1,
    atkMult: 1,
    defMult: 1.12,
    spdMult: 1,
    brainsMult: 1,
    critChanceBonus: 0,
    critDamageBonus: 0,
    bitsMult: 1,
  },
  speed_demon: {
    id: 'speed_demon',
    name: 'Hyper-Reflex',
    tagline: 'Always restless and lightning-quick on the draw.',
    careNote: '+1 bonus SPD per gym session; hunger drains 8% faster.',
    combatNote: '+10% SPD in battles.',
    accentClass: 'text-cyan-300',
    borderClass: 'border-cyan-500/45 bg-cyan-950/30',
    hungerDrainMult: 0.92,
    foodBonusHungerPct: 0,
    foodBonusHappiness: 0,
    bedtimeHourOffset: 0,
    careGraceMult: 1,
    hpMult: 1,
    mpMult: 1,
    atkMult: 1,
    defMult: 1,
    spdMult: 1.1,
    brainsMult: 1,
    critChanceBonus: 0,
    critDamageBonus: 0,
    bitsMult: 1,
    trainBonusStat: 'speed',
  },
  night_owl: {
    id: 'night_owl',
    name: 'Night Owl',
    tagline: 'Sharpest after dusk with deep tactical reserves.',
    careNote: 'Stays up 1 hour past normal bedtime; +1 BRN per gym session.',
    combatNote: '+12% Max MP & +10% Brains in battles.',
    accentClass: 'text-violet-300',
    borderClass: 'border-violet-500/45 bg-violet-950/30',
    hungerDrainMult: 1,
    foodBonusHungerPct: 0,
    foodBonusHappiness: 0,
    bedtimeHourOffset: 1,
    careGraceMult: 1,
    hpMult: 1,
    mpMult: 1.12,
    atkMult: 1,
    defMult: 1,
    spdMult: 1,
    brainsMult: 1.1,
    critChanceBonus: 0,
    critDamageBonus: 0,
    bitsMult: 1,
    trainBonusStat: 'brains',
  },
  brawler: {
    id: 'brawler',
    name: 'Fierce Striker',
    tagline: 'Lives for the clash and hits harder when sparring.',
    careNote: '+1 bonus OFF per gym session.',
    combatNote: '+10% OFF & +12% Crit DMG in battles.',
    accentClass: 'text-rose-300',
    borderClass: 'border-rose-500/45 bg-rose-950/30',
    hungerDrainMult: 1,
    foodBonusHungerPct: 0,
    foodBonusHappiness: 0,
    bedtimeHourOffset: 0,
    careGraceMult: 1,
    hpMult: 1,
    mpMult: 1,
    atkMult: 1.1,
    defMult: 1,
    spdMult: 1,
    brainsMult: 1,
    critChanceBonus: 0,
    critDamageBonus: 0.12,
    bitsMult: 1,
    trainBonusStat: 'offense',
  },
  lucky: {
    id: 'lucky',
    name: 'Fortune-Touched',
    tagline: 'Stumbles onto extra Bits and lucky combat crits.',
    careNote: '+20% Bits from Colosseum, Grand Prix & Float wins.',
    combatNote: '+8% Crit Chance in battles.',
    accentClass: 'text-emerald-300',
    borderClass: 'border-emerald-500/45 bg-emerald-950/30',
    hungerDrainMult: 1,
    foodBonusHungerPct: 0,
    foodBonusHappiness: 0,
    bedtimeHourOffset: 0,
    careGraceMult: 1,
    hpMult: 1,
    mpMult: 1,
    atkMult: 1,
    defMult: 1,
    spdMult: 1,
    brainsMult: 1,
    critChanceBonus: 0.08,
    critDamageBonus: 0,
    bitsMult: 1.2,
  },
};

export function isValidHatchTrait(val: unknown): val is HatchTraitId {
  return typeof val === 'string' && val in HATCH_TRAIT_SPECS;
}

export function rollRandomHatchTrait(): HatchTraitId {
  const idx = Math.floor(Math.random() * HATCH_TRAIT_ORDER.length);
  return HATCH_TRAIT_ORDER[idx] || 'stoic';
}

export function resolvePetHatchTrait(
  pet?: Pick<PetState, 'hatchTrait' | 'eggId' | 'birthTimestamp'>
): HatchTraitSpec {
  if (pet && isValidHatchTrait(pet.hatchTrait)) {
    return HATCH_TRAIT_SPECS[pet.hatchTrait];
  }
  const seedStr = `${pet?.eggId || 'egg-courage'}-${pet?.birthTimestamp || 0}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const traitId = HATCH_TRAIT_ORDER[hash % HATCH_TRAIT_ORDER.length] || 'stoic';
  return HATCH_TRAIT_SPECS[traitId];
}
