import {
  AttackElement,
  AttackMove,
  BattleMove,
  BattleStats,
  BattleTacticalEffect,
  CrestType,
  DigimonSpecies,
  DigimonStage,
  PetState,
  TrainingStatKey,
} from '../types/digimon';
import {
  formatWeatherBonusTag,
  getRoomFurnitureSynergies,
  getRoomWeatherSpec,
  getWeatherTrainingMultiplier,
} from '../utils/roomWeather';
import { getPhysicalVfxForSpecies, hasClawPhysicalVfx } from './physicalVfxProfiles';
import { STAGE_BASE_STAT_CURVE } from './speciesStats';
import { getMaxEquippedAttacksForPet } from '../utils/digiChipsAndMastery';
import { resolvePetHatchTrait } from '../utils/hatchTraits';
import {
  SKILL_SCROLL_BY_MOVE_ID,
  SkillScrollSpec,
  applyMasteryToMove,
} from '../utils/techniqueMastery';
import { getHardwareModBonuses } from '../utils/hardwareMods';
import { getActiveJukeboxBuffs } from '../utils/jukeboxAudio';
import { getAccountTitleAndDigidexPerks } from '../utils/tamerWave2Engine';

export const MAX_EQUIPPED_ATTACKS = 4;

export interface AttackElementMeta {
  id: AttackElement;
  label: string;
  shortLabel: string;
  badgeClass: string;
  beatsLabel: string;
  weaknessLabel: string;
}

export const ATTACK_ELEMENT_META: Record<AttackElement, AttackElementMeta> = {
  fire: {
    id: 'fire',
    label: 'Fire',
    shortLabel: 'FIRE',
    badgeClass: 'text-orange-300 border-orange-500/50 bg-orange-950/60',
    beatsLabel: 'Nature, Filth (1.5x)',
    weaknessLabel: 'Ice, Fire (0.75x)',
  },
  nature: {
    id: 'nature',
    label: 'Nature',
    shortLabel: 'NATR',
    badgeClass: 'text-emerald-300 border-emerald-500/50 bg-emerald-950/60',
    beatsLabel: 'Air, Filth (1.5x)',
    weaknessLabel: 'Fire, Nature (0.75x)',
  },
  air: {
    id: 'air',
    label: 'Air / Thunder',
    shortLabel: 'AIR',
    badgeClass: 'text-yellow-300 border-yellow-500/50 bg-yellow-950/60',
    beatsLabel: 'Ice, Filth (1.5x)',
    weaknessLabel: 'Nature, Air (0.75x)',
  },
  ice: {
    id: 'ice',
    label: 'Ice / Water',
    shortLabel: 'ICE',
    badgeClass: 'text-cyan-300 border-cyan-500/50 bg-cyan-950/60',
    beatsLabel: 'Fire, Filth (1.5x)',
    weaknessLabel: 'Air, Ice (0.75x)',
  },
  holy: {
    id: 'holy',
    label: 'Holy',
    shortLabel: 'HOLY',
    badgeClass: 'text-amber-200 border-amber-400/50 bg-amber-950/60',
    beatsLabel: 'Dark (1.5x)',
    weaknessLabel: 'Dark (1.5x both), Filth, Holy (0.75x)',
  },
  dark: {
    id: 'dark',
    label: 'Dark',
    shortLabel: 'DARK',
    badgeClass: 'text-purple-300 border-purple-500/50 bg-purple-950/60',
    beatsLabel: 'Holy (1.5x)',
    weaknessLabel: 'Holy (1.5x both), Filth, Dark (0.75x)',
  },
  hand: {
    id: 'hand',
    label: 'Hand-to-Hand',
    shortLabel: 'HAND',
    badgeClass: 'text-rose-300 border-rose-500/50 bg-rose-950/60',
    beatsLabel: 'Weapon, Filth (1.5x)',
    weaknessLabel: 'Weapon (1.5x both), Hand (0.75x)',
  },
  weapon: {
    id: 'weapon',
    label: 'Weapon / Mech',
    shortLabel: 'MECH',
    badgeClass: 'text-sky-300 border-sky-500/50 bg-sky-950/60',
    beatsLabel: 'Hand-to-Hand (1.5x)',
    weaknessLabel: 'Hand (1.5x both), Filth, Mech (0.75x)',
  },
  filth: {
    id: 'filth',
    label: 'Filth',
    shortLabel: 'FILTH',
    badgeClass: 'text-lime-300 border-lime-500/50 bg-lime-950/60',
    beatsLabel: 'Holy, Dark, Weapon (1.5x)',
    weaknessLabel: 'Fire, Nature, Air, Ice, Hand (0.75x)',
  },
  neutral: {
    id: 'neutral',
    label: 'Neutral',
    shortLabel: 'NEUT',
    badgeClass: 'text-slate-300 border-slate-500/50 bg-slate-800/80',
    beatsLabel: 'None (Balanced)',
    weaknessLabel: 'None',
  },
};

export interface GymStationInfo {
  id: TrainingStatKey;
  stationName: string;
  statLabel: string;
  primaryStat: TrainingStatKey;
  secondaryStat: TrainingStatKey;
  primaryLabel: string;
  secondaryLabel: string;
  basePrimaryGain: number;
  baseSecondaryGain: number;
  accentColor: string;
  description: string;
}

export const GYM_STATIONS: GymStationInfo[] = [
  {
    id: 'hp',
    stationName: 'Boulder / Rock',
    statLabel: 'HP',
    primaryStat: 'hp',
    secondaryStat: 'offense',
    primaryLabel: 'Max HP',
    secondaryLabel: 'Offense',
    basePrimaryGain: 36,
    baseSecondaryGain: 4,
    accentColor: 'text-emerald-300 border-emerald-500/50 bg-emerald-950/50',
    description: 'Push heavy boulders to boost Max HP and add a small Offense gain.',
  },
  {
    id: 'mp',
    stationName: 'Waterfall',
    statLabel: 'MP',
    primaryStat: 'mp',
    secondaryStat: 'defense',
    primaryLabel: 'Max MP',
    secondaryLabel: 'Defense',
    basePrimaryGain: 20,
    baseSecondaryGain: 4,
    accentColor: 'text-cyan-300 border-cyan-500/50 bg-cyan-950/50',
    description: 'Meditate beneath rushing falls to raise Max MP and add a small Defense gain.',
  },
  {
    id: 'offense',
    stationName: 'Heavy Bag',
    statLabel: 'Offense',
    primaryStat: 'offense',
    secondaryStat: 'speed',
    primaryLabel: 'Offense',
    secondaryLabel: 'Speed',
    basePrimaryGain: 8,
    baseSecondaryGain: 4,
    accentColor: 'text-rose-300 border-rose-500/50 bg-rose-950/50',
    description: 'Strike the heavy Digital-Crest bag and dojo post to boost Offense and Speed.',
  },
  {
    id: 'defense',
    stationName: 'Rocket Glove',
    statLabel: 'Defense',
    primaryStat: 'defense',
    secondaryStat: 'brains',
    primaryLabel: 'Defense',
    secondaryLabel: 'Brains',
    basePrimaryGain: 8,
    baseSecondaryGain: 4,
    accentColor: 'text-sky-300 border-sky-500/50 bg-sky-950/50',
    description: 'Brace against rocket-powered fist cannon launches to build Defense and Brains.',
  },
  {
    id: 'speed',
    stationName: 'Treadmill',
    statLabel: 'Speed',
    primaryStat: 'speed',
    secondaryStat: 'hp',
    primaryLabel: 'Speed',
    secondaryLabel: 'Max HP',
    basePrimaryGain: 8,
    baseSecondaryGain: 16,
    accentColor: 'text-amber-300 border-amber-500/50 bg-amber-950/50',
    description: 'Sprint on the Cyber Treadmill to sharpen Speed and add a small Max HP gain.',
  },
  {
    id: 'brains',
    stationName: 'Blackboard',
    statLabel: 'Brains',
    primaryStat: 'brains',
    secondaryStat: 'mp',
    primaryLabel: 'Brains',
    secondaryLabel: 'Max MP',
    basePrimaryGain: 10,
    baseSecondaryGain: 9,
    accentColor: 'text-violet-300 border-violet-500/50 bg-violet-950/50',
    description: 'Study tactical combat formulas to raise Brains, MP, and discover hidden stage techniques.',
  },
];

export interface LearnableBattleMove extends BattleMove {
  brainsThreshold: number;
  minStage: DigimonStage;
}

export const TACTICAL_EFFECT_META: Record<
  BattleTacticalEffect,
  { shortLabel: string; badgeClass: string; summary: string }
> = {
  burn: {
    shortLabel: 'Burn',
    badgeClass: 'text-orange-300 border-orange-500/50 bg-orange-950/70',
    summary: '55% chance to Burn foe (chip damage & -ATK pressure)',
  },
  poison: {
    shortLabel: 'Poison',
    badgeClass: 'text-lime-300 border-lime-500/50 bg-lime-950/70',
    summary: '65% chance to Poison foe for 3 turns',
  },
  chill: {
    shortLabel: 'SPD-',
    badgeClass: 'text-cyan-300 border-cyan-500/50 bg-cyan-950/70',
    summary: '65% chance to Chill foe (-1 Speed stage)',
  },
  break_def: {
    shortLabel: 'DEF-',
    badgeClass: 'text-amber-300 border-amber-500/50 bg-amber-950/70',
    summary: '65% chance to crack armor (-1 Defense stage)',
  },
  break_atk: {
    shortLabel: 'ATK-',
    badgeClass: 'text-indigo-300 border-indigo-500/50 bg-indigo-950/70',
    summary: '65% chance to intimidate foe (-1 Offense stage)',
  },
  stun: {
    shortLabel: 'Stun',
    badgeClass: 'text-yellow-300 border-yellow-500/50 bg-yellow-950/70',
    summary: '30% chance to Stun foe (skips next turn)',
  },
  drain: {
    shortLabel: 'Drain',
    badgeClass: 'text-emerald-300 border-emerald-500/50 bg-emerald-950/70',
    summary: 'Absorbs 35% of damage dealt as HP',
  },
  pierce: {
    shortLabel: 'Pierce',
    badgeClass: 'text-sky-300 border-sky-500/50 bg-sky-950/70',
    summary: 'Bypasses 45% DEF and breaks Shield guard',
  },
  recoil: {
    shortLabel: 'Heavy',
    badgeClass: 'text-rose-300 border-rose-500/50 bg-rose-950/70',
    summary: 'High-impact strike with 12% self-recoil',
  },
  boost_atk: {
    shortLabel: 'ATK+',
    badgeClass: 'text-red-300 border-red-500/50 bg-red-950/70',
    summary: 'Raises user Offense (+1 ATK stage)',
  },
  boost_def: {
    shortLabel: 'DEF+',
    badgeClass: 'text-blue-300 border-blue-500/50 bg-blue-950/70',
    summary: 'Hardens user Defense (+1 DEF stage)',
  },
  boost_spd: {
    shortLabel: 'SPD+',
    badgeClass: 'text-teal-300 border-teal-500/50 bg-teal-950/70',
    summary: 'Boosts user agility (+1 SPD stage)',
  },
};

export const BATTLE_TECHNIQUE_CATALOG: LearnableBattleMove[] = [
  // Starter (Slot 1 — 0 Brains required, Fresh+)
  {
    id: 'spit-fire',
    name: 'Spit Fire',
    element: 'fire',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'burn',
    soundType: 'blast',
    description: 'Basic ember volley strong against Nature and Filth.',
  },
  {
    id: 'petit-frost',
    name: 'Blue Ember',
    element: 'fire',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'chill',
    soundType: 'blast',
    description: 'Starter chill-flame breath favored by arctic hound Digimon.',
  },
  {
    id: 'spiral-twister',
    name: 'Gale Peck',
    element: 'air',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'boost_spd',
    soundType: 'laser',
    description: 'Swift wind-charged strike effective against Ice-type rivals.',
  },
  {
    id: 'bug-zapper',
    name: 'Electro Spark',
    element: 'air',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'stun',
    soundType: 'laser',
    description: 'Crackling carapace discharge that disrupts Ice armor.',
  },
  {
    id: 'poison-ivy',
    name: 'Seed Shot',
    element: 'nature',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'poison',
    soundType: 'blast',
    description: 'Rapid botanical pellet volley strong against Air foes.',
  },
  {
    id: 'bubble-stream',
    name: 'Bubble Stream',
    element: 'ice',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'chill',
    soundType: 'blast',
    description: 'Pressurized water bubbles that quench Fire attackers.',
  },
  {
    id: 'air-shot',
    name: 'Air Shot',
    element: 'air',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'break_atk',
    soundType: 'blast',
    description: 'Compressed wind burst fired from celestial wings.',
  },
  {
    id: 'kitty-slash',
    name: 'Cat Paw Rush',
    element: 'hand',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'boost_spd',
    soundType: 'punch',
    description: 'Lightning-quick claw flurry strong against Weapon armor.',
  },
  {
    id: 'sonic-jab',
    name: 'V-Knuckle',
    element: 'hand',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'boost_atk',
    soundType: 'punch',
    description: 'Close-range dragon punch that counters mechanical fighters.',
  },
  {
    id: 'silk-thread',
    name: 'Shadow Kunai',
    element: 'dark',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'poison',
    soundType: 'laser',
    description: 'Stealthy shadow dart striking Holy foes at range.',
  },
  {
    id: 'stone-jab',
    name: 'Rock Knuckle',
    element: 'hand',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'boost_def',
    soundType: 'punch',
    description: 'Heavy granite fist built for smashing cybernetic hulls.',
  },
  {
    id: 'blazing-fire',
    name: 'Rapid Shot',
    element: 'weapon',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'pierce',
    soundType: 'laser',
    description: 'Precision twin-blaster fire countering Hand-to-Hand brawlers.',
  },
  {
    id: 'diamond-storm',
    name: 'Fox Leaf',
    element: 'nature',
    power: 30,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'chill',
    soundType: 'laser',
    description: 'Mystic sharpened leaves swirling toward Air opponents.',
  },
  {
    id: 'poop-toss',
    name: 'Poop Toss',
    element: 'filth',
    power: 32,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'break_def',
    soundType: 'blast',
    description: 'Unpredictable filth volley dealing 1.5x damage to Holy, Dark & Weapon.',
  },

  // In-Training Tactical Moves (~36 Brains base, scaled per species)
  {
    id: 'focus-roar',
    name: 'Battle Roar',
    element: 'hand',
    power: 34,
    mpCost: 10,
    brainsThreshold: 36,
    minStage: 'in-training',
    tacticalEffect: 'boost_atk',
    soundType: 'howl',
    description: 'Fierce war cry that strikes forward and raises user Offense.',
  },
  {
    id: 'shell-guard',
    name: 'Shell Guard',
    element: 'weapon',
    power: 32,
    mpCost: 10,
    brainsThreshold: 35,
    minStage: 'in-training',
    tacticalEffect: 'boost_def',
    soundType: 'punch',
    description: 'Tucks into hardened plates while counter-ramming to raise Defense.',
  },
  {
    id: 'frost-nip',
    name: 'Frost Nip',
    element: 'ice',
    power: 34,
    mpCost: 10,
    brainsThreshold: 36,
    minStage: 'in-training',
    tacticalEffect: 'chill',
    soundType: 'punch',
    description: 'Freezing bite that slows the opponent down.',
  },
  {
    id: 'swift-step',
    name: 'Feather Dash',
    element: 'air',
    power: 34,
    mpCost: 10,
    brainsThreshold: 36,
    minStage: 'in-training',
    tacticalEffect: 'boost_spd',
    soundType: 'punch',
    description: 'High-agility strike that sharpens user Speed.',
  },
  {
    id: 'shadow-flick',
    name: 'Dusk Needle',
    element: 'dark',
    power: 34,
    mpCost: 10,
    brainsThreshold: 37,
    minStage: 'in-training',
    tacticalEffect: 'break_atk',
    soundType: 'laser',
    description: 'Unnerving dark needle that saps the foe’s attack power.',
  },

  // Rookie Stage Moves (~64–88 Brains base, scaled per species)
  {
    id: 'claw-combo',
    name: 'Dragon Claw',
    element: 'hand',
    power: 42,
    mpCost: 12,
    brainsThreshold: 64,
    minStage: 'rookie',
    tacticalEffect: 'break_def',
    soundType: 'punch',
    description: 'Fierce slashing combo that cracks armor.',
  },
  {
    id: 'ice-fang',
    name: 'Frost Fang',
    element: 'ice',
    power: 42,
    mpCost: 12,
    brainsThreshold: 64,
    minStage: 'rookie',
    tacticalEffect: 'chill',
    soundType: 'punch',
    description: 'Subzero biting tackle that chills and slows Fire-element rivals.',
  },
  {
    id: 'static-shock',
    name: 'Feather Spark',
    element: 'air',
    power: 42,
    mpCost: 12,
    brainsThreshold: 66,
    minStage: 'rookie',
    tacticalEffect: 'stun',
    soundType: 'laser',
    description: 'High-speed wind-lightning discharge that can stun foes.',
  },
  {
    id: 'gear-cutter',
    name: 'Mantis Claw',
    element: 'weapon',
    power: 42,
    mpCost: 12,
    brainsThreshold: 66,
    minStage: 'rookie',
    tacticalEffect: 'pierce',
    soundType: 'punch',
    description: 'Alloy blade strike piercing heavy guards.',
  },
  {
    id: 'razor-leaf',
    name: 'Thorn Volley',
    element: 'nature',
    power: 42,
    mpCost: 12,
    brainsThreshold: 65,
    minStage: 'rookie',
    tacticalEffect: 'poison',
    soundType: 'laser',
    description: 'Razor-sharp botanical darts laced with toxic sap.',
  },
  {
    id: 'hail-spear',
    name: 'Hail Spear',
    element: 'ice',
    power: 42,
    mpCost: 12,
    brainsThreshold: 65,
    minStage: 'rookie',
    tacticalEffect: 'pierce',
    soundType: 'blast',
    description: 'Crystalline ice lances piercing guarded Fire foes.',
  },
  {
    id: 'saint-ray',
    name: 'Saint Ray',
    element: 'holy',
    power: 42,
    mpCost: 12,
    brainsThreshold: 68,
    minStage: 'rookie',
    tacticalEffect: 'break_atk',
    soundType: 'laser',
    description: 'Purifying beam of light dampening enemy aggression.',
  },
  {
    id: 'vee-headbutt',
    name: 'Dragon Fang',
    element: 'hand',
    power: 44,
    mpCost: 13,
    brainsThreshold: 66,
    minStage: 'rookie',
    tacticalEffect: 'boost_atk',
    soundType: 'punch',
    description: 'Armored headlong charge pumping up Offense.',
  },
  {
    id: 'blackout-pulse',
    name: 'Shadow Mist',
    element: 'dark',
    power: 42,
    mpCost: 12,
    brainsThreshold: 68,
    minStage: 'rookie',
    tacticalEffect: 'break_atk',
    soundType: 'howl',
    description: 'Creeping darkness surge sapping enemy Offense.',
  },
  {
    id: 'angry-rock',
    name: 'Crag Volley',
    element: 'weapon',
    power: 42,
    mpCost: 12,
    brainsThreshold: 64,
    minStage: 'rookie',
    tacticalEffect: 'boost_def',
    soundType: 'blast',
    description: 'Hardened mineral barrage reinforcing user Defense.',
  },
  {
    id: 'fox-flame',
    name: 'Kitsune Fire',
    element: 'fire',
    power: 42,
    mpCost: 12,
    brainsThreshold: 68,
    minStage: 'rookie',
    tacticalEffect: 'burn',
    soundType: 'blast',
    description: 'Conjured spirit embers capable of burning rivals.',
  },
  {
    id: 'sludge-splash',
    name: 'Sludge Splash',
    element: 'filth',
    power: 42,
    mpCost: 12,
    brainsThreshold: 62,
    minStage: 'rookie',
    tacticalEffect: 'poison',
    soundType: 'blast',
    description: 'Sticky toxic sludge overwhelming Holy, Dark, and Weapon.',
  },
  {
    id: 'iron-shell',
    name: 'Bastion Spin',
    element: 'weapon',
    power: 40,
    mpCost: 13,
    brainsThreshold: 82,
    minStage: 'rookie',
    tacticalEffect: 'boost_def',
    soundType: 'punch',
    description: 'Tight armored spin slamming the foe while hardening Defense.',
  },
  {
    id: 'venom-spore',
    name: 'Venom Spore',
    element: 'nature',
    power: 35,
    mpCost: 10,
    brainsThreshold: 36,
    minStage: 'in-training',
    tacticalEffect: 'poison',
    soundType: 'blast',
    description: 'Cloud of botanical spores inflicting steady Poison damage.',
  },
  {
    id: 'battle-cry',
    name: 'Fury Charge',
    element: 'fire',
    power: 46,
    mpCost: 14,
    brainsThreshold: 86,
    minStage: 'rookie',
    tacticalEffect: 'boost_atk',
    soundType: 'howl',
    description: 'Blazing tackle that fuels user fighting spirit (+ATK).',
  },

  // Champion Stage Moves (~122–172 Brains base, scaled per species)
  {
    id: 'flame-inferno',
    name: 'Flame Storm',
    element: 'fire',
    power: 54,
    mpCost: 17,
    brainsThreshold: 124,
    minStage: 'champion',
    tacticalEffect: 'burn',
    soundType: 'blast',
    description: 'Roaring vortex of crimson fire sweeping Nature defenders.',
  },
  {
    id: 'winter-blast',
    name: 'Winter Blast',
    element: 'ice',
    power: 54,
    mpCost: 17,
    brainsThreshold: 124,
    minStage: 'champion',
    tacticalEffect: 'chill',
    soundType: 'blast',
    description: 'Freezing blizzard wave chilling and slowing Fire attackers.',
  },
  {
    id: 'crimson-wing',
    name: 'Crimson Flare',
    element: 'fire',
    power: 54,
    mpCost: 17,
    brainsThreshold: 126,
    minStage: 'champion',
    tacticalEffect: 'burn',
    soundType: 'blast',
    description: 'Blazing updraft dive scorching forest enemies.',
  },
  {
    id: 'horn-impulse',
    name: 'Horn Impulse',
    element: 'air',
    power: 54,
    mpCost: 17,
    brainsThreshold: 126,
    minStage: 'champion',
    tacticalEffect: 'stun',
    soundType: 'laser',
    description: 'Charged beetle-horn shockwave capable of stunning targets.',
  },
  {
    id: 'emerald-pulse',
    name: 'Root Bind',
    element: 'nature',
    power: 54,
    mpCost: 17,
    brainsThreshold: 124,
    minStage: 'champion',
    tacticalEffect: 'chill',
    soundType: 'blast',
    description: 'Coiling forest surge ensnaring agile Air fighters.',
  },
  {
    id: 'tidal-wave',
    name: 'Ocean Surge',
    element: 'ice',
    power: 54,
    mpCost: 17,
    brainsThreshold: 126,
    minStage: 'champion',
    tacticalEffect: 'break_atk',
    soundType: 'blast',
    description: 'Crushing abyssal torrent overwhelming Fire rivals.',
  },
  {
    id: 'heaven-knuckle',
    name: 'Heaven Knuckle',
    element: 'holy',
    power: 54,
    mpCost: 17,
    brainsThreshold: 128,
    minStage: 'champion',
    tacticalEffect: 'break_def',
    soundType: 'punch',
    description: 'Golden angelic strike shattering Dark barriers.',
  },
  {
    id: 'holy-ring',
    name: 'Sacred Ring',
    element: 'holy',
    power: 52,
    mpCost: 17,
    brainsThreshold: 128,
    minStage: 'champion',
    tacticalEffect: 'drain',
    soundType: 'laser',
    description: 'Radiant halo pulse draining vitality back to the caster.',
  },
  {
    id: 'plasma-shoot',
    name: 'Shining V-Force',
    element: 'holy',
    power: 55,
    mpCost: 18,
    brainsThreshold: 132,
    minStage: 'champion',
    tacticalEffect: 'pierce',
    soundType: 'laser',
    description: 'Sacred V-crest energy burst piercing shields.',
  },
  {
    id: 'ninja-slash',
    name: 'Crimson Shuriken',
    element: 'weapon',
    power: 53,
    mpCost: 17,
    brainsThreshold: 128,
    minStage: 'champion',
    tacticalEffect: 'boost_spd',
    soundType: 'laser',
    description: 'High-speed alloy blades accelerating combat tempo.',
  },
  {
    id: 'feather-slash',
    name: 'Sonic Wing',
    element: 'air',
    power: 54,
    mpCost: 17,
    brainsThreshold: 126,
    minStage: 'champion',
    tacticalEffect: 'boost_spd',
    soundType: 'laser',
    description: 'Razor wind blades boosting agility mid-flight.',
  },
  {
    id: 'quake-stomp',
    name: 'Tectonic Crash',
    element: 'hand',
    power: 55,
    mpCost: 17,
    brainsThreshold: 124,
    minStage: 'champion',
    tacticalEffect: 'break_def',
    soundType: 'punch',
    description: 'Ground-splitting impact cracking enemy armor.',
  },
  {
    id: 'chrono-breaker',
    name: 'Chrono Gear',
    element: 'weapon',
    power: 54,
    mpCost: 17,
    brainsThreshold: 130,
    minStage: 'champion',
    tacticalEffect: 'chill',
    soundType: 'laser',
    description: 'Synchronized temporal salvo slowing enemy reactions.',
  },
  {
    id: 'talisman-star',
    name: 'Talisman Star',
    element: 'holy',
    power: 54,
    mpCost: 17,
    brainsThreshold: 132,
    minStage: 'champion',
    tacticalEffect: 'break_atk',
    soundType: 'laser',
    description: 'Sacred ofuda barrage sealing enemy Offense.',
  },
  {
    id: 'stink-cloud',
    name: 'Noxious Haze',
    element: 'filth',
    power: 52,
    mpCost: 17,
    brainsThreshold: 118,
    minStage: 'champion',
    tacticalEffect: 'poison',
    soundType: 'howl',
    description: 'Toxic cloud catching Holy, Dark, and Weapon off-guard.',
  },
  {
    id: 'armor-crusher',
    name: 'Armor Crusher',
    element: 'hand',
    power: 56,
    mpCost: 19,
    brainsThreshold: 156,
    minStage: 'champion',
    tacticalEffect: 'break_def',
    soundType: 'punch',
    description: 'Precision heavy blow built to crack high-DEF tanks.',
  },
  {
    id: 'soul-siphon',
    name: 'Shadow Drain',
    element: 'dark',
    power: 52,
    mpCost: 19,
    brainsThreshold: 158,
    minStage: 'champion',
    tacticalEffect: 'drain',
    soundType: 'howl',
    description: 'Cursed siphon wave stealing 35% of damage dealt as HP.',
  },
  {
    id: 'aegis-wall',
    name: 'Chrome Bulwark',
    element: 'weapon',
    power: 50,
    mpCost: 18,
    brainsThreshold: 154,
    minStage: 'champion',
    tacticalEffect: 'boost_def',
    soundType: 'punch',
    description: 'Shield bash fortifying user Defense against fierce strikers.',
  },
  {
    id: 'flash-gale',
    name: 'Tailwind Blitz',
    element: 'air',
    power: 53,
    mpCost: 18,
    brainsThreshold: 156,
    minStage: 'champion',
    tacticalEffect: 'boost_spd',
    soundType: 'laser',
    description: 'Jetstream strike pushing Speed past rival speedsters.',
  },

  // Ultimate Stage Moves (~202–268 Brains base, scaled per species)
  {
    id: 'flare-rush',
    name: 'Mega Burst',
    element: 'fire',
    power: 68,
    mpCost: 23,
    brainsThreshold: 204,
    minStage: 'ultimate',
    tacticalEffect: 'burn',
    soundType: 'blast',
    description: 'Condensed plasma fireball scorching Nature defenses.',
  },
  {
    id: 'howling-blaster',
    name: 'Garuru Blaster',
    element: 'ice',
    power: 68,
    mpCost: 23,
    brainsThreshold: 204,
    minStage: 'ultimate',
    tacticalEffect: 'chill',
    soundType: 'blast',
    description: 'Cryo cannon volley slowing Fire opponents.',
  },
  {
    id: 'megalo-spark',
    name: 'Tempest Bolt',
    element: 'air',
    power: 68,
    mpCost: 23,
    brainsThreshold: 208,
    minStage: 'ultimate',
    tacticalEffect: 'stun',
    soundType: 'laser',
    description: 'High-voltage thunderbolt that can stun armored enemies.',
  },
  {
    id: 'buster-laser',
    name: 'Giga Cannon',
    element: 'weapon',
    power: 68,
    mpCost: 23,
    brainsThreshold: 208,
    minStage: 'ultimate',
    tacticalEffect: 'pierce',
    soundType: 'laser',
    description: 'Heavy cybernetic artillery barrage piercing shields.',
  },
  {
    id: 'petal-vortex',
    name: 'Flower Tempest',
    element: 'nature',
    power: 68,
    mpCost: 23,
    brainsThreshold: 204,
    minStage: 'ultimate',
    tacticalEffect: 'drain',
    soundType: 'blast',
    description: 'Cyclone of razor petals absorbing opponent energy.',
  },
  {
    id: 'vulcan-hammer',
    name: 'Thor Hammer',
    element: 'weapon',
    power: 69,
    mpCost: 23,
    brainsThreshold: 206,
    minStage: 'ultimate',
    tacticalEffect: 'break_def',
    soundType: 'punch',
    description: 'Thunder-forged alloy hammer shattering guards.',
  },
  {
    id: 'shining-nova',
    name: 'Shining Nova',
    element: 'holy',
    power: 68,
    mpCost: 23,
    brainsThreshold: 212,
    minStage: 'ultimate',
    tacticalEffect: 'boost_def',
    soundType: 'blast',
    description: 'Radiant celestial detonation raising user Defense.',
  },
  {
    id: 'tremar-punch',
    name: 'Tremar Smash',
    element: 'hand',
    power: 70,
    mpCost: 23,
    brainsThreshold: 206,
    minStage: 'ultimate',
    tacticalEffect: 'break_def',
    soundType: 'punch',
    description: 'Seismic knuckle shockwave breaking Weapon armor.',
  },
  {
    id: 'evil-squall',
    name: 'Chaos Cloud',
    element: 'dark',
    power: 68,
    mpCost: 23,
    brainsThreshold: 210,
    minStage: 'ultimate',
    tacticalEffect: 'poison',
    soundType: 'howl',
    description: 'Abyssal toxin storm corrupting Holy wards.',
  },
  {
    id: 'atomic-blaster',
    name: 'Atomic Blaster',
    element: 'fire',
    power: 72,
    mpCost: 24,
    brainsThreshold: 212,
    minStage: 'ultimate',
    tacticalEffect: 'recoil',
    soundType: 'blast',
    description: 'Crimson Digital Hazard beam with overwhelming power.',
  },
  {
    id: 'amethyst-wind',
    name: 'Amethyst Wind',
    element: 'holy',
    power: 68,
    mpCost: 23,
    brainsThreshold: 214,
    minStage: 'ultimate',
    tacticalEffect: 'break_atk',
    soundType: 'laser',
    description: 'Spiritual barrier burst shattering Dark Offense.',
  },
  {
    id: 'love-serenade',
    name: 'Dark Serenade',
    element: 'dark',
    power: 68,
    mpCost: 23,
    brainsThreshold: 204,
    minStage: 'ultimate',
    tacticalEffect: 'break_atk',
    soundType: 'howl',
    description: 'Chaotic sonic blast rattling Holy opponents.',
  },
  {
    id: 'magma-rupture',
    name: 'Magma Rupture',
    element: 'fire',
    power: 72,
    mpCost: 25,
    brainsThreshold: 246,
    minStage: 'ultimate',
    tacticalEffect: 'burn',
    soundType: 'blast',
    description: 'Erupting molten column leaving heavy burns.',
  },
  {
    id: 'glacier-prison',
    name: 'Glacier Lance',
    element: 'ice',
    power: 70,
    mpCost: 25,
    brainsThreshold: 246,
    minStage: 'ultimate',
    tacticalEffect: 'pierce',
    soundType: 'laser',
    description: 'Absolute-zero lance piercing Shield guards.',
  },
  {
    id: 'phantom-drain',
    name: 'Grisly Drain',
    element: 'dark',
    power: 68,
    mpCost: 25,
    brainsThreshold: 248,
    minStage: 'ultimate',
    tacticalEffect: 'drain',
    soundType: 'laser',
    description: 'Swarming shadow fangs draining enemy HP.',
  },
  {
    id: 'radiant-ward',
    name: 'Celestial Ward',
    element: 'holy',
    power: 68,
    mpCost: 25,
    brainsThreshold: 252,
    minStage: 'ultimate',
    tacticalEffect: 'boost_def',
    soundType: 'laser',
    description: 'Sanctuary burst blessing the user with high Defense.',
  },

  // Mega Stage Moves (~315–405 Brains base, scaled per species)
  {
    id: 'prominence-beam',
    name: 'Prominence Beam',
    element: 'fire',
    power: 84,
    mpCost: 30,
    brainsThreshold: 325,
    minStage: 'mega',
    tacticalEffect: 'burn',
    soundType: 'laser',
    description: 'Master-tier solar lance incinerating Nature opponents.',
  },
  {
    id: 'aurora-freeze',
    name: 'Aurora Freeze',
    element: 'ice',
    power: 84,
    mpCost: 30,
    brainsThreshold: 325,
    minStage: 'mega',
    tacticalEffect: 'chill',
    soundType: 'laser',
    description: 'Crystalline zero-point ray crippling opponent Speed.',
  },
  {
    id: 'solar-wing',
    name: 'Starlight Wing',
    element: 'holy',
    power: 84,
    mpCost: 30,
    brainsThreshold: 332,
    minStage: 'mega',
    tacticalEffect: 'boost_spd',
    soundType: 'blast',
    description: 'Blinding feather supernova accelerating user Speed.',
  },
  {
    id: 'megalo-horn',
    name: 'Giga Shocker',
    element: 'air',
    power: 85,
    mpCost: 30,
    brainsThreshold: 330,
    minStage: 'mega',
    tacticalEffect: 'stun',
    soundType: 'laser',
    description: 'Ultimate gigawatt horn surge that can stun Mega rivals.',
  },
  {
    id: 'gaia-thorn',
    name: 'Forbidden Thorn',
    element: 'nature',
    power: 84,
    mpCost: 30,
    brainsThreshold: 328,
    minStage: 'mega',
    tacticalEffect: 'drain',
    soundType: 'blast',
    description: 'Ancient jungle tempest draining enemy life force.',
  },
  {
    id: 'testament-light',
    name: 'Heaven Judgement',
    element: 'holy',
    power: 85,
    mpCost: 30,
    brainsThreshold: 340,
    minStage: 'mega',
    tacticalEffect: 'pierce',
    soundType: 'blast',
    description: 'Seven radiant orbs piercing shields and Dark lords.',
  },
  {
    id: 'celestial-flame',
    name: 'Eden Javelin',
    element: 'holy',
    power: 85,
    mpCost: 30,
    brainsThreshold: 338,
    minStage: 'mega',
    tacticalEffect: 'pierce',
    soundType: 'laser',
    description: 'Judgment lance of pure light piercing all guards.',
  },
  {
    id: 'miracle-nova',
    name: 'Miracle Plasma',
    element: 'holy',
    power: 86,
    mpCost: 31,
    brainsThreshold: 345,
    minStage: 'mega',
    tacticalEffect: 'boost_atk',
    soundType: 'blast',
    description: 'Golden Miracle detonation surging Offense.',
  },
  {
    id: 'oblivion-blade',
    name: 'Phantom Blade',
    element: 'dark',
    power: 85,
    mpCost: 30,
    brainsThreshold: 335,
    minStage: 'mega',
    tacticalEffect: 'pierce',
    soundType: 'laser',
    description: 'Moonlit shinobi crescent slicing right through defenses.',
  },
  {
    id: 'valkyrie-gale',
    name: 'Valkyrie Tempest',
    element: 'air',
    power: 85,
    mpCost: 30,
    brainsThreshold: 332,
    minStage: 'mega',
    tacticalEffect: 'boost_spd',
    soundType: 'laser',
    description: 'Freezing gale slash granting unmatched Speed.',
  },
  {
    id: 'dino-cannon',
    name: 'Terra Cannon',
    element: 'weapon',
    power: 85,
    mpCost: 30,
    brainsThreshold: 328,
    minStage: 'mega',
    tacticalEffect: 'break_def',
    soundType: 'blast',
    description: 'Heavy armored artillery battery crushing defenses.',
  },
  {
    id: 'hazard-lance',
    name: 'Royal Lance',
    element: 'holy',
    power: 88,
    mpCost: 32,
    brainsThreshold: 345,
    minStage: 'mega',
    tacticalEffect: 'recoil',
    soundType: 'laser',
    description: 'Final lance discharge unleashing overwhelming Knight force.',
  },
  {
    id: 'infinity-cannon',
    name: 'Infinite Artillery',
    element: 'weapon',
    power: 88,
    mpCost: 32,
    brainsThreshold: 342,
    minStage: 'mega',
    tacticalEffect: 'pierce',
    soundType: 'blast',
    description: 'Twin Dreadnought railguns piercing any Shield.',
  },
  {
    id: 'moonlight-rite',
    name: 'Spirit Dance',
    element: 'dark',
    power: 84,
    mpCost: 30,
    brainsThreshold: 338,
    minStage: 'mega',
    tacticalEffect: 'drain',
    soundType: 'howl',
    description: 'Forbidden spirit rite siphoning enemy HP.',
  },
  {
    id: 'mega-poop-drop',
    name: 'Golden Flush',
    element: 'filth',
    power: 82,
    mpCost: 28,
    brainsThreshold: 310,
    minStage: 'mega',
    tacticalEffect: 'poison',
    soundType: 'blast',
    description: 'Supreme filth storm overwhelming Holy, Dark, and Weapon.',
  },
  {
    id: 'crimson-cataclysm',
    name: 'Crimson Cataclysm',
    element: 'hand',
    power: 92,
    mpCost: 34,
    brainsThreshold: 382,
    minStage: 'mega',
    tacticalEffect: 'recoil',
    soundType: 'punch',
    description: 'All-out Dragon Warrior strike trading minor recoil for massive impact.',
  },
  {
    id: 'omega-piercer',
    name: 'Omega Piercer',
    element: 'weapon',
    power: 88,
    mpCost: 33,
    brainsThreshold: 386,
    minStage: 'mega',
    tacticalEffect: 'pierce',
    soundType: 'laser',
    description: 'Hyper-focused Chrome Digizoid rail-lance ignoring guards.',
  },
  {
    id: 'abyssal-eclipse',
    name: 'Abyssal Eclipse',
    element: 'dark',
    power: 88,
    mpCost: 33,
    brainsThreshold: 390,
    minStage: 'mega',
    tacticalEffect: 'break_atk',
    soundType: 'howl',
    description: 'Crushing shadow singularity breaking rival Offense.',
  },
  {
    id: 'celestial-sanctuary',
    name: 'Seraphic Sanctuary',
    element: 'holy',
    power: 86,
    mpCost: 33,
    brainsThreshold: 392,
    minStage: 'mega',
    tacticalEffect: 'boost_def',
    soundType: 'laser',
    description: 'Divine cathedral light fortifying Defense while purifying Dark foes.',
  },
  // Collectible Cross-Element Skill Scroll Techniques
  {
    id: 'scroll-solar-flare',
    name: 'Solar Flare Burst',
    element: 'fire',
    power: 86,
    mpCost: 25,
    brainsThreshold: 9999,
    minStage: 'mega',
    tacticalEffect: 'burn',
    soundType: 'blast',
    description: 'Secret Fire scroll igniting targets with intense solar heat.',
  },
  {
    id: 'scroll-glacier-lance',
    name: 'Glacier Lance',
    element: 'ice',
    power: 84,
    mpCost: 24,
    brainsThreshold: 9999,
    minStage: 'mega',
    tacticalEffect: 'chill',
    soundType: 'laser',
    description: 'Secret Ice scroll impaling rivals in permafrost.',
  },
  {
    id: 'scroll-volt-tempest',
    name: 'Volt Tempest',
    element: 'air',
    power: 82,
    mpCost: 23,
    brainsThreshold: 9999,
    minStage: 'mega',
    tacticalEffect: 'boost_spd',
    soundType: 'laser',
    description: 'Secret Air scroll accelerating the user while calling down thunder.',
  },
  {
    id: 'scroll-gaia-thorn',
    name: 'Gaia Thorn',
    element: 'nature',
    power: 80,
    mpCost: 23,
    brainsThreshold: 9999,
    minStage: 'mega',
    tacticalEffect: 'drain',
    soundType: 'blast',
    description: 'Secret Nature scroll binding foes with life-draining roots.',
  },
  {
    id: 'scroll-seraph-judgment',
    name: 'Seraph Halo',
    element: 'holy',
    power: 88,
    mpCost: 26,
    brainsThreshold: 9999,
    minStage: 'mega',
    tacticalEffect: 'pierce',
    soundType: 'laser',
    description: 'Secret Holy scroll piercing through enemy Shields and Chrome armor.',
  },
  {
    id: 'scroll-abyss-nova',
    name: 'Abyss Nova',
    element: 'dark',
    power: 88,
    mpCost: 26,
    brainsThreshold: 9999,
    minStage: 'mega',
    tacticalEffect: 'break_def',
    soundType: 'howl',
    description: 'Secret Dark scroll detonating gravity waves that shatter Defense.',
  },

  // === CLASSIC 2D-EXCLUSIVE LINE TECHNIQUES ===
  // Ghost Game Trio (egg-ghost2d)
  {
    id: 'breaclaw-spark',
    name: 'Breaclaw Spark',
    element: 'fire',
    power: 34,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'burn',
    soundType: 'punch',
    description: 'Horn and claw strike flashing with bright crimson-white sparks.',
  },
  {
    id: 'bibi-volt',
    name: 'Bibi Volt',
    element: 'air',
    power: 46,
    mpCost: 11,
    brainsThreshold: 55,
    minStage: 'rookie',
    tacticalEffect: 'stun',
    soundType: 'laser',
    description: 'Playful bio-electric arc shocking foes with brief paralysis.',
  },
  {
    id: 'sol-flare-blow',
    name: 'Sol Blow',
    element: 'fire',
    power: 68,
    mpCost: 16,
    brainsThreshold: 110,
    minStage: 'champion',
    tacticalEffect: 'burn',
    soundType: 'punch',
    description: 'Blazing hero fist that detonates incandescent solar sparks.',
  },
  {
    id: 'dead-end-thrust',
    name: 'Dead-End Skewer',
    element: 'dark',
    power: 72,
    mpCost: 17,
    brainsThreshold: 120,
    minStage: 'champion',
    tacticalEffect: 'pierce',
    soundType: 'punch',
    description: 'Cold shadow-spear lunge piercing straight through defensive guards.',
  },
  {
    id: 'gran-nova-burst',
    name: 'Gran Nova',
    element: 'fire',
    power: 92,
    mpCost: 26,
    brainsThreshold: 190,
    minStage: 'ultimate',
    tacticalEffect: 'burn',
    soundType: 'blast',
    description: 'Incandescent starlight blast radiating dazzling cosmic flames.',
  },
  {
    id: 'cosmo-blade-arc',
    name: 'Cosmo Blade',
    element: 'holy',
    power: 112,
    mpCost: 34,
    brainsThreshold: 270,
    minStage: 'mega',
    tacticalEffect: 'pierce',
    soundType: 'laser',
    description: 'Twin blazing star-plasma blades slicing straight through darkness.',
  },

  // X-Prototype Royal (egg-xproto2d)
  {
    id: 'metal-drop-shot',
    name: 'Metal Cannon',
    element: 'weapon',
    power: 34,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'break_def',
    soundType: 'blast',
    description: 'Dense forged iron sphere chipping away at hard armor.',
  },
  {
    id: 'iai-draw-slash',
    name: 'Iaijin Slash',
    element: 'weapon',
    power: 50,
    mpCost: 12,
    brainsThreshold: 60,
    minStage: 'rookie',
    tacticalEffect: 'pierce',
    soundType: 'punch',
    description: 'Lightning-quick samurai draw-slash cutting cleanly through guard.',
  },
  {
    id: 'power-metal-orb',
    name: 'Power Metal',
    element: 'weapon',
    power: 70,
    mpCost: 17,
    brainsThreshold: 115,
    minStage: 'champion',
    tacticalEffect: 'break_def',
    soundType: 'blast',
    description: 'Superheated Chrome Digizoid cannonball rattling heavy shields.',
  },
  {
    id: 'metal-meteor-rain',
    name: 'Metal Meteor',
    element: 'fire',
    power: 94,
    mpCost: 27,
    brainsThreshold: 195,
    minStage: 'ultimate',
    tacticalEffect: 'break_def',
    soundType: 'blast',
    description: 'Rains molten Chrome Digizoid spheres crushing battlefield defenses.',
  },
  {
    id: 'alpha-soul-circle',
    name: 'Digitalize of Soul',
    element: 'holy',
    power: 114,
    mpCost: 35,
    brainsThreshold: 280,
    minStage: 'mega',
    tacticalEffect: 'boost_atk',
    soundType: 'laser',
    description: 'Summons a radiant royal seal firing sacred judgment energy.',
  },

  // Nightmare Demons (egg-demon2d)
  {
    id: 'badda-boom-pair',
    name: 'Badda Boom',
    element: 'dark',
    power: 34,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'burn',
    soundType: 'blast',
    description: 'Cheeky twin fire-dark orbs crackling with chaotic mischief.',
  },
  {
    id: 'thunder-cloud-hex',
    name: 'Thunder Cloud',
    element: 'air',
    power: 52,
    mpCost: 12,
    brainsThreshold: 60,
    minStage: 'rookie',
    tacticalEffect: 'stun',
    soundType: 'laser',
    description: 'Enchanted storm cloud dropping sharp arcs of sorcerer lightning.',
  },
  {
    id: 'paradise-lost-combo',
    name: 'Paradise Lost',
    element: 'dark',
    power: 92,
    mpCost: 26,
    brainsThreshold: 195,
    minStage: 'ultimate',
    tacticalEffect: 'drain',
    soundType: 'punch',
    description: 'Relentless fallen-angel assault draining vital strength on impact.',
  },
  {
    id: 'double-impact-shot',
    name: 'Double Impact',
    element: 'dark',
    power: 112,
    mpCost: 34,
    brainsThreshold: 275,
    minStage: 'mega',
    tacticalEffect: 'pierce',
    soundType: 'blast',
    description: 'Twin shotgun salvo blasted from Berenjena tearing straight through armor.',
  },

  // Twin Celestial (egg-twin2d)
  {
    id: 'blazing-ice-shard',
    name: 'Blazing Ice',
    element: 'ice',
    power: 34,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'chill',
    soundType: 'blast',
    description: 'Glittering supercooled shards chilling foes while stinging like frostbite.',
  },
  {
    id: 'x-claw-strike',
    name: 'X Claw',
    element: 'hand',
    power: 68,
    mpCost: 16,
    brainsThreshold: 110,
    minStage: 'champion',
    tacticalEffect: 'boost_spd',
    soundType: 'punch',
    description: 'Crossing feline claw strike carving a gleaming golden X mark.',
  },
  {
    id: 'bunny-blades-arc',
    name: 'Bunny Blades',
    element: 'holy',
    power: 88,
    mpCost: 24,
    brainsThreshold: 185,
    minStage: 'ultimate',
    tacticalEffect: 'pierce',
    soundType: 'punch',
    description: 'Serene twin arm-blades slicing cleanly through enemy guards.',
  },
  {
    id: 'heavens-judgment-bolt',
    name: 'Heaven’s Judgment',
    element: 'holy',
    power: 112,
    mpCost: 35,
    brainsThreshold: 275,
    minStage: 'mega',
    tacticalEffect: 'stun',
    soundType: 'blast',
    description: 'Towering sacred thunderbolts called down by the Great Angels.',
  },

  // Eclipse & Frostfire (egg-eclipse2d)
  {
    id: 'corona-ember',
    name: 'Corona Flame',
    element: 'fire',
    power: 34,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'burn',
    soundType: 'blast',
    description: 'Golden solar fireballs burning brighter with fearless resolve.',
  },
  {
    id: 'lunar-claw-sweep',
    name: 'Lunar Claw',
    element: 'ice',
    power: 50,
    mpCost: 12,
    brainsThreshold: 60,
    minStage: 'rookie',
    tacticalEffect: 'chill',
    soundType: 'punch',
    description: 'Graceful silver crescent slash cooling foes down with moonlight.',
  },
  {
    id: 'lunatic-dance-spin',
    name: 'Lunatic Dance',
    element: 'ice',
    power: 90,
    mpCost: 25,
    brainsThreshold: 190,
    minStage: 'ultimate',
    tacticalEffect: 'break_atk',
    soundType: 'laser',
    description: 'Enchanting spinning crescent arcs draining enemy attack focus.',
  },
  {
    id: 'calydon-supernova',
    name: 'Calydon Arcus',
    element: 'holy',
    power: 114,
    mpCost: 35,
    brainsThreshold: 280,
    minStage: 'mega',
    tacticalEffect: 'burn',
    soundType: 'blast',
    description: 'Blinding supernova shot uniting the radiance of Sun and Moon.',
  },

  // Vital Pulse & Beast (egg-pulse2d)
  {
    id: 'elec-rush-jab',
    name: 'Elec Rush',
    element: 'air',
    power: 34,
    mpCost: 8,
    brainsThreshold: 0,
    minStage: 'fresh',
    tacticalEffect: 'boost_spd',
    soundType: 'punch',
    description: 'Rapid emerald lightning dash fueled by lively heartbeat energy.',
  },
  {
    id: 'gaoga-double-claw',
    name: 'Dash Double Claw',
    element: 'hand',
    power: 68,
    mpCost: 16,
    brainsThreshold: 110,
    minStage: 'champion',
    tacticalEffect: 'boost_atk',
    soundType: 'punch',
    description: 'High-speed blur lunge carving two razor crescent claw strikes.',
  },
  {
    id: 'mach-stinger-lance',
    name: 'Mach Stinger V',
    element: 'air',
    power: 112,
    mpCost: 34,
    brainsThreshold: 270,
    minStage: 'mega',
    tacticalEffect: 'pierce',
    soundType: 'laser',
    description: 'Blinding V-shaped cyber stinger barrage slicing defenses apart.',
  },
];

export const STAGE_ORDER_INDEX: Record<DigimonStage, number> = {
  egg: 0,
  fresh: 1,
  'in-training': 2,
  rookie: 3,
  champion: 4,
  ultimate: 5,
  mega: 6,
};

export const EVOLUTION_LINE_MOVE_IDS: Record<CrestType | 'filth', [string, string, string, string, string]> = {
  courage: ['spit-fire', 'claw-combo', 'flame-inferno', 'flare-rush', 'prominence-beam'],
  friendship: ['petit-frost', 'ice-fang', 'winter-blast', 'howling-blaster', 'aurora-freeze'],
  love: ['spiral-twister', 'static-shock', 'crimson-wing', 'megalo-spark', 'solar-wing'],
  knowledge: ['bug-zapper', 'gear-cutter', 'horn-impulse', 'buster-laser', 'megalo-horn'],
  sincerity: ['poison-ivy', 'razor-leaf', 'emerald-pulse', 'petal-vortex', 'gaia-thorn'],
  reliability: ['bubble-stream', 'hail-spear', 'tidal-wave', 'vulcan-hammer', 'aurora-freeze'],
  hope: ['air-shot', 'saint-ray', 'heaven-knuckle', 'shining-nova', 'testament-light'],
  light: ['kitty-slash', 'saint-ray', 'holy-ring', 'shining-nova', 'celestial-flame'],
  miracles: ['sonic-jab', 'vee-headbutt', 'plasma-shoot', 'tremar-punch', 'miracle-nova'],
  shadow: ['silk-thread', 'blackout-pulse', 'ninja-slash', 'evil-squall', 'oblivion-blade'],
  wind: ['spiral-twister', 'static-shock', 'feather-slash', 'megalo-spark', 'valkyrie-gale'],
  earth: ['stone-jab', 'angry-rock', 'quake-stomp', 'tremar-punch', 'dino-cannon'],
  hazard: ['spit-fire', 'blackout-pulse', 'flame-inferno', 'atomic-blaster', 'hazard-lance'],
  mech: ['blazing-fire', 'gear-cutter', 'chrono-breaker', 'buster-laser', 'infinity-cannon'],
  mystic: ['diamond-storm', 'fox-flame', 'talisman-star', 'amethyst-wind', 'moonlight-rite'],
  filth: ['poop-toss', 'sludge-splash', 'stink-cloud', 'love-serenade', 'mega-poop-drop'],
};

const LINE_STAGE_EXTRAS: Record<CrestType | 'filth', Partial<Record<DigimonStage, string[]>>> = {
  courage: {
    'in-training': ['focus-roar'],
    rookie: ['battle-cry'],
    champion: ['armor-crusher'],
    ultimate: ['magma-rupture'],
    mega: ['crimson-cataclysm'],
  },
  friendship: {
    'in-training': ['frost-nip'],
    rookie: ['swift-step'],
    champion: ['flash-gale'],
    ultimate: ['glacier-prison'],
    mega: ['omega-piercer'],
  },
  love: {
    'in-training': ['swift-step'],
    rookie: ['battle-cry'],
    champion: ['flash-gale'],
    ultimate: ['radiant-ward'],
    mega: ['valkyrie-gale'],
  },
  knowledge: {
    'in-training': ['shell-guard'],
    rookie: ['iron-shell'],
    champion: ['aegis-wall'],
    ultimate: ['glacier-prison'],
    mega: ['omega-piercer'],
  },
  sincerity: {
    'in-training': ['venom-spore'],
    rookie: ['iron-shell'],
    champion: ['soul-siphon'],
    ultimate: ['radiant-ward'],
    mega: ['abyssal-eclipse'],
  },
  reliability: {
    'in-training': ['shell-guard'],
    rookie: ['iron-shell'],
    champion: ['aegis-wall'],
    ultimate: ['glacier-prison'],
    mega: ['omega-piercer'],
  },
  hope: {
    'in-training': ['swift-step'],
    rookie: ['iron-shell'],
    champion: ['aegis-wall'],
    ultimate: ['radiant-ward'],
    mega: ['celestial-sanctuary'],
  },
  light: {
    'in-training': ['swift-step'],
    rookie: ['iron-shell'],
    champion: ['aegis-wall'],
    ultimate: ['radiant-ward'],
    mega: ['celestial-sanctuary'],
  },
  miracles: {
    'in-training': ['focus-roar'],
    rookie: ['battle-cry'],
    champion: ['armor-crusher'],
    ultimate: ['radiant-ward'],
    mega: ['crimson-cataclysm'],
  },
  shadow: {
    'in-training': ['shadow-flick'],
    rookie: ['venom-spore'],
    champion: ['soul-siphon'],
    ultimate: ['phantom-drain'],
    mega: ['abyssal-eclipse'],
  },
  wind: {
    'in-training': ['swift-step'],
    rookie: ['swift-step'],
    champion: ['flash-gale'],
    ultimate: ['magma-rupture'],
    mega: ['omega-piercer'],
  },
  earth: {
    'in-training': ['shell-guard'],
    rookie: ['iron-shell'],
    champion: ['aegis-wall', 'armor-crusher'],
    ultimate: ['magma-rupture'],
    mega: ['crimson-cataclysm'],
  },
  hazard: {
    'in-training': ['focus-roar'],
    rookie: ['battle-cry'],
    champion: ['soul-siphon'],
    ultimate: ['magma-rupture'],
    mega: ['crimson-cataclysm'],
  },
  mech: {
    'in-training': ['shell-guard'],
    rookie: ['iron-shell'],
    champion: ['aegis-wall'],
    ultimate: ['glacier-prison'],
    mega: ['omega-piercer'],
  },
  mystic: {
    'in-training': ['shadow-flick'],
    rookie: ['venom-spore'],
    champion: ['flash-gale'],
    ultimate: ['phantom-drain'],
    mega: ['celestial-sanctuary'],
  },
  filth: {
    'in-training': ['venom-spore'],
    rookie: ['blackout-pulse'],
    champion: ['soul-siphon'],
    ultimate: ['phantom-drain'],
    mega: ['abyssal-eclipse'],
  },
};

const MOVE_BY_ID: Record<string, LearnableBattleMove> = Object.fromEntries(
  BATTLE_TECHNIQUE_CATALOG.map((m) => [m.id, m])
);

const FILTH_SPECIES_KEYWORDS = [
  'numemon',
  'sukamon',
  'scumon',
  'nanimon',
  'geremon',
  'platinumsukamon',
  'goldnumemon',
  'karatsukinumemon',
  'blackkingnumemon',
  'roachmon',
  'vademon',
  'garbamon',
  'etemon',
  'raremon',
];

export function isFilthSpecies(species?: DigimonSpecies): boolean {
  if (!species) return false;
  const idLower = species.id.toLowerCase();
  const typeLower = species.type.toLowerCase();
  if (typeLower.includes('filth') || typeLower.includes('mollusk') || typeLower.includes('mutant')) {
    if (FILTH_SPECIES_KEYWORDS.some((kw) => idLower.includes(kw))) return true;
  }
  return FILTH_SPECIES_KEYWORDS.some((kw) => idLower.includes(kw));
}

export function resolveEvolutionLineKey(
  pet?: Partial<Pick<PetState, 'eggId' | 'currentSpeciesId'>>,
  species?: DigimonSpecies
): CrestType | 'filth' {
  if (isFilthSpecies(species)) return 'filth';
  if (pet?.eggId && pet.eggId.startsWith('egg-')) {
    const rawCrest = pet.eggId.slice(4) as CrestType;
    if (rawCrest in EVOLUTION_LINE_MOVE_IDS) {
      return rawCrest;
    }
  }
  if (species?.crest && species.crest in EVOLUTION_LINE_MOVE_IDS) {
    return species.crest;
  }
  return 'courage';
}

function hashThresholdSeed(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Computes a hidden, species-specific Brains threshold well above stage baselines.
 * Higher-tier / higher-power moves scale steeper, and every Digimon species has a unique requirement.
 */
export function getMoveBrainsThresholdForSpecies(
  move: LearnableBattleMove,
  species?: DigimonSpecies
): number {
  if (move.brainsThreshold <= 0) return 0;
  const speciesKey = species?.id || 'default';
  const seed = hashThresholdSeed(`${speciesKey}:${move.id}`);
  const variance = 0.88 + ((seed % 1000) / 999) * 0.28; // 0.88x .. 1.16x per species+move

  let affinityMult = 1.0;
  if (species) {
    const spEl = getSpeciesElementType(species);
    if (spEl === move.element) {
      affinityMult = 0.93;
    } else if (getElementDamageMultiplier(move.element, spEl) < 1) {
      affinityMult = 1.07;
    }
  }

  return Math.max(18, Math.round(move.brainsThreshold * variance * affinityMult));
}

function getSpeciesFlavorMoveIds(species: DigimonSpecies | undefined, stageRank: number): string[] {
  if (!species) return [];
  const ids: string[] = [];
  const typeLower = species.type.toLowerCase();
  const moveType = species.signatureMove.type;

  // Armored / Earth / Ankylosaur species (e.g. Armadillomon, Ankylomon, Gotsumon, Ludomon)
  if (/armor|mineral|ankylosaur|shell|machine|rock|torto/.test(typeLower) || /armadillo|anki|gotsu|ludo|tarto|shakkou/.test(species.id)) {
    if (stageRank >= 2) ids.push('shell-guard');
    if (stageRank >= 3) ids.push('iron-shell', 'angry-rock');
    if (stageRank >= 4) ids.push('aegis-wall', 'quake-stomp');
    if (stageRank >= 5) ids.push('tremar-punch');
    if (stageRank >= 6) ids.push('dino-cannon');
  }

  if (moveType === 'dark' || /devil|fallen|undead|ghost|vampire/.test(typeLower)) {
    if (stageRank >= 2) ids.push('shadow-flick');
    if (stageRank >= 3) ids.push('blackout-pulse');
    if (stageRank >= 4) ids.push('soul-siphon');
    if (stageRank >= 5) ids.push('evil-squall', 'phantom-drain');
    if (stageRank >= 6) ids.push('oblivion-blade', 'abyssal-eclipse');
  } else if (moveType === 'holy' || /angel|seraph|holy/.test(typeLower)) {
    if (stageRank >= 3) ids.push('saint-ray');
    if (stageRank >= 4) ids.push('holy-ring');
    if (stageRank >= 5) ids.push('shining-nova', 'radiant-ward');
    if (stageRank >= 6) ids.push('celestial-sanctuary');
  } else if (moveType === 'fire' || /dragon|dinosaur|reptile|flame/.test(typeLower)) {
    if (stageRank >= 2) ids.push('focus-roar');
    if (stageRank >= 3) ids.push('battle-cry', 'claw-combo');
    if (stageRank >= 4) ids.push('flame-inferno', 'armor-crusher');
    if (stageRank >= 5) ids.push('magma-rupture');
    if (stageRank >= 6) ids.push('crimson-cataclysm');
  } else if (moveType === 'ice' || moveType === 'water') {
    if (stageRank >= 2) ids.push('frost-nip');
    if (stageRank >= 3) ids.push('ice-fang', 'hail-spear');
    if (stageRank >= 4) ids.push('winter-blast');
    if (stageRank >= 5) ids.push('glacier-prison');
    if (stageRank >= 6) ids.push('aurora-freeze');
  } else if (moveType === 'nature' || /plant|insect|vegetation/.test(typeLower)) {
    if (stageRank >= 2) ids.push('venom-spore');
    if (stageRank >= 3) ids.push('razor-leaf');
    if (stageRank >= 4) ids.push('emerald-pulse');
    if (stageRank >= 5) ids.push('petal-vortex');
    if (stageRank >= 6) ids.push('gaia-thorn');
  }

  return ids;
}

const CLASSIC_2D_EGG_MOVE_IDS: Record<string, [string, string, string, string, string]> = {
  'egg-ghost2d': ['breaclaw-spark', 'bibi-volt', 'sol-flare-blow', 'gran-nova-burst', 'cosmo-blade-arc'],
  'egg-xproto2d': ['metal-drop-shot', 'iai-draw-slash', 'power-metal-orb', 'metal-meteor-rain', 'alpha-soul-circle'],
  'egg-demon2d': ['badda-boom-pair', 'thunder-cloud-hex', 'dead-end-thrust', 'paradise-lost-combo', 'double-impact-shot'],
  'egg-twin2d': ['blazing-ice-shard', 'x-claw-strike', 'kitty-slash', 'bunny-blades-arc', 'heavens-judgment-bolt'],
  'egg-eclipse2d': ['corona-ember', 'lunar-claw-sweep', 'winter-blast', 'lunatic-dance-spin', 'calydon-supernova'],
  'egg-pulse2d': ['elec-rush-jab', 'gaoga-double-claw', 'flash-gale', 'megalo-spark', 'mach-stinger-lance'],
};

const CLASSIC_2D_EGG_STAGE_EXTRAS: Record<string, Partial<Record<DigimonStage, string[]>>> = {
  'egg-ghost2d': {
    'in-training': ['swift-step'],
    rookie: ['petit-frost'],
    champion: ['dead-end-thrust', 'flash-gale'],
    ultimate: ['magma-rupture'],
    mega: ['crimson-cataclysm'],
  },
  'egg-xproto2d': {
    'in-training': ['shell-guard'],
    rookie: ['iron-shell'],
    champion: ['aegis-wall', 'armor-crusher'],
    ultimate: ['radiant-ward'],
    mega: ['omega-piercer'],
  },
  'egg-demon2d': {
    'in-training': ['shadow-flick'],
    rookie: ['blackout-pulse'],
    champion: ['soul-siphon'],
    ultimate: ['phantom-drain', 'evil-squall'],
    mega: ['abyssal-eclipse'],
  },
  'egg-twin2d': {
    'in-training': ['swift-step'],
    rookie: ['saint-ray'],
    champion: ['holy-ring', 'ice-fang'],
    ultimate: ['radiant-ward'],
    mega: ['celestial-sanctuary'],
  },
  'egg-eclipse2d': {
    'in-training': ['frost-nip'],
    rookie: ['flame-inferno'],
    champion: ['flash-gale', 'armor-crusher'],
    ultimate: ['glacier-prison', 'magma-rupture'],
    mega: ['aurora-freeze'],
  },
  'egg-pulse2d': {
    'in-training': ['swift-step'],
    rookie: ['battle-cry'],
    champion: ['armor-crusher'],
    ultimate: ['tremar-punch'],
    mega: ['omega-piercer'],
  },
};

function resolveClassic2DEggPoolKey(
  pet?: Partial<Pick<PetState, 'eggId' | 'currentSpeciesId'>>,
  species?: DigimonSpecies
): string | null {
  if (pet?.eggId && pet.eggId in CLASSIC_2D_EGG_MOVE_IDS) {
    return pet.eggId;
  }
  if (Array.isArray(species?.eggIds)) {
    for (const eid of species.eggIds) {
      if (eid in CLASSIC_2D_EGG_MOVE_IDS) return eid;
    }
  }
  return null;
}

export function getTechniquePoolForLine(
  pet?: Partial<Pick<PetState, 'eggId' | 'currentSpeciesId' | 'stage' | 'learnedAttackIds'>>,
  species?: DigimonSpecies
): LearnableBattleMove[] {
  const custom2dEggKey = resolveClassic2DEggPoolKey(pet, species);
  const lineKey = resolveEvolutionLineKey(pet, species);
  const currentStage: DigimonStage = species?.stage || pet?.stage || 'rookie';
  const currentRank = STAGE_ORDER_INDEX[currentStage] ?? 3;

  const baseLineIds =
    (custom2dEggKey ? CLASSIC_2D_EGG_MOVE_IDS[custom2dEggKey] : undefined) ||
    EVOLUTION_LINE_MOVE_IDS[lineKey] ||
    EVOLUTION_LINE_MOVE_IDS.courage;
  const stageExtras =
    (custom2dEggKey ? CLASSIC_2D_EGG_STAGE_EXTRAS[custom2dEggKey] : undefined) ||
    LINE_STAGE_EXTRAS[lineKey] ||
    {};

  const orderedCandidateIds: string[] = [...baseLineIds];
  for (const [stg, extraList] of Object.entries(stageExtras)) {
    const rank = STAGE_ORDER_INDEX[stg as DigimonStage] ?? 6;
    if (rank <= currentRank && extraList) {
      orderedCandidateIds.push(...extraList);
    }
  }
  orderedCandidateIds.push(...getSpeciesFlavorMoveIds(species, currentRank));

  const seen = new Set<string>();
  const eligible: LearnableBattleMove[] = [];

  for (const id of orderedCandidateIds) {
    if (seen.has(id)) continue;
    const move = MOVE_BY_ID[id];
    if (!move) continue;
    const moveRank = STAGE_ORDER_INDEX[move.minStage] ?? 1;
    if (moveRank <= currentRank || move.brainsThreshold === 0) {
      seen.add(id);
      eligible.push(move);
    }
  }

  // Always retain any previously learned move from earlier stages or divergent branches
  if (Array.isArray(pet?.learnedAttackIds)) {
    for (const id of pet.learnedAttackIds) {
      if (seen.has(id)) continue;
      const move = MOVE_BY_ID[id];
      if (move) {
        seen.add(id);
        eligible.push(move);
      }
    }
  }

  return eligible.sort((a, b) => {
    if (a.brainsThreshold === 0 && b.brainsThreshold !== 0) return -1;
    if (b.brainsThreshold === 0 && a.brainsThreshold !== 0) return 1;
    const rankDiff = (STAGE_ORDER_INDEX[a.minStage] ?? 1) - (STAGE_ORDER_INDEX[b.minStage] ?? 1);
    if (rankDiff !== 0) return rankDiff;
    return getMoveBrainsThresholdForSpecies(a, species) - getMoveBrainsThresholdForSpecies(b, species);
  });
}

/**
 * Selects up to 4 stage-appropriate tactical moves for an AI opponent species,
 * favoring its species element, archetype flavor, and evolution stage.
 */
export function getOpponentTechniquesForSpecies(species?: DigimonSpecies): LearnableBattleMove[] {
  if (!species) return [BATTLE_TECHNIQUE_CATALOG[0]];
  const pool = getTechniquePoolForLine(
    { eggId: `egg-${species.crest}`, currentSpeciesId: species.id, stage: species.stage },
    species
  );
  const currentRank = STAGE_ORDER_INDEX[species.stage] ?? 3;
  const spElement = getSpeciesElementType(species);

  const scored = pool.map((m) => {
    const mRank = STAGE_ORDER_INDEX[m.minStage] ?? 1;
    const recencyScore = mRank === currentRank ? 40 : mRank === currentRank - 1 ? 24 : 10;
    const elementScore = m.element === spElement ? 16 : 6;
    const tacticScore = m.tacticalEffect ? 8 : 0;
    return { move: m, score: recencyScore + elementScore + tacticScore + m.power * 0.25 };
  });

  scored.sort((a, b) => b.score - a.score);
  const chosen: LearnableBattleMove[] = [];
  const usedIds = new Set<string>();
  const usedEffects = new Set<string>();

  for (const entry of scored) {
    if (chosen.length >= 4) break;
    // Prefer tactical variety when selecting the top 4 moves
    const effKey = entry.move.tacticalEffect || entry.move.element;
    if (chosen.length < 3 && usedEffects.has(effKey) && scored.length > 4) continue;
    usedIds.add(entry.move.id);
    usedEffects.add(effKey);
    chosen.push(entry.move);
  }
  for (const entry of scored) {
    if (chosen.length >= 4) break;
    if (!usedIds.has(entry.move.id)) {
      usedIds.add(entry.move.id);
      chosen.push(entry.move);
    }
  }
  return chosen.length > 0 ? chosen : [BATTLE_TECHNIQUE_CATALOG[0]];
}

export function mapMoveTypeToElement(
  move: Pick<AttackMove, 'type' | 'element'>,
  species?: DigimonSpecies
): AttackElement {
  if (move.element) return move.element;
  if (isFilthSpecies(species)) return 'filth';

  switch (move.type) {
    case 'fire':
      return 'fire';
    case 'nature':
      return 'nature';
    case 'electric':
      return 'air';
    case 'water':
    case 'ice':
      return 'ice';
    case 'holy':
      return 'holy';
    case 'dark':
      return 'dark';
    case 'physical': {
      const hint = `${species?.type || ''} ${species?.name || ''}`.toLowerCase();
      if (
        hint.includes('cyborg') ||
        hint.includes('machine') ||
        hint.includes('android') ||
        hint.includes('weapon') ||
        hint.includes('knight') ||
        hint.includes('metal') ||
        hint.includes('armor') ||
        hint.includes('mineral')
      ) {
        return 'weapon';
      }
      if (hint.includes('bird') || hint.includes('wind') || hint.includes('sky')) {
        return 'air';
      }
      return 'hand';
    }
    default:
      return 'neutral';
  }
}

export function getSpeciesElementType(species?: DigimonSpecies): AttackElement {
  if (!species) return 'neutral';
  if (isFilthSpecies(species)) return 'filth';
  return mapMoveTypeToElement(species.signatureMove, species);
}

/**
 * Digimon World: Next Order Elemental Matchups:
 * Advantages (1.5x damage):
 * - Fire > Nature > Air > Ice > Fire
 * - Holy <-> Dark (mutual 1.5x)
 * - Hand-to-Hand <-> Weapon (mutual 1.5x)
 * - Filth takes 1.5x from Fire, Nature, Air, Ice, Hand; deals 1.5x to Holy, Dark, Weapon
 *
 * Disadvantages / Resisted (0.75x damage):
 * - Reverse 4-element cycle: Fire -> Ice, Ice -> Air, Air -> Nature, Nature -> Fire
 * - Reverse Filth asymmetries: Filth -> {Fire, Nature, Air, Ice, Hand}; {Holy, Dark, Weapon} -> Filth
 * - Same-element resistance (non-neutral): Fire -> Fire, Ice -> Ice, etc.
 * - Neutral has no strengths or weaknesses (1.0x)
 */
export function getElementDamageMultiplier(
  attackElement: AttackElement,
  defenderElement: AttackElement
): number {
  if (attackElement === 'neutral' || defenderElement === 'neutral') {
    return 1.0;
  }

  // 1.5x Advantages
  if (attackElement === 'fire' && defenderElement === 'nature') return 1.5;
  if (attackElement === 'nature' && defenderElement === 'air') return 1.5;
  if (attackElement === 'air' && defenderElement === 'ice') return 1.5;
  if (attackElement === 'ice' && defenderElement === 'fire') return 1.5;

  if (
    (attackElement === 'holy' && defenderElement === 'dark') ||
    (attackElement === 'dark' && defenderElement === 'holy')
  ) {
    return 1.5;
  }

  if (
    (attackElement === 'hand' && defenderElement === 'weapon') ||
    (attackElement === 'weapon' && defenderElement === 'hand')
  ) {
    return 1.5;
  }

  if (
    defenderElement === 'filth' &&
    (attackElement === 'fire' ||
      attackElement === 'nature' ||
      attackElement === 'air' ||
      attackElement === 'ice' ||
      attackElement === 'hand')
  ) {
    return 1.5;
  }

  if (
    attackElement === 'filth' &&
    (defenderElement === 'holy' ||
      defenderElement === 'dark' ||
      defenderElement === 'weapon')
  ) {
    return 1.5;
  }

  // 0.75x Disadvantages / Resistances
  if (attackElement === 'fire' && defenderElement === 'ice') return 0.75;
  if (attackElement === 'ice' && defenderElement === 'air') return 0.75;
  if (attackElement === 'air' && defenderElement === 'nature') return 0.75;
  if (attackElement === 'nature' && defenderElement === 'fire') return 0.75;

  if (
    attackElement === 'filth' &&
    (defenderElement === 'fire' ||
      defenderElement === 'nature' ||
      defenderElement === 'air' ||
      defenderElement === 'ice' ||
      defenderElement === 'hand')
  ) {
    return 0.75;
  }

  if (
    defenderElement === 'filth' &&
    (attackElement === 'holy' ||
      attackElement === 'dark' ||
      attackElement === 'weapon')
  ) {
    return 0.75;
  }

  if (attackElement === defenderElement) {
    return 0.75;
  }

  return 1.0;
}

export type TrainingPreferenceGroup = 'hp-def' | 'mp-brains' | 'off-spd' | 'filth';

export function getTrainingPreference(species?: DigimonSpecies): TrainingPreferenceGroup {
  if (!species) return 'off-spd';
  if (isFilthSpecies(species)) return 'filth';

  const el = getSpeciesElementType(species);
  if (el === 'holy' || el === 'dark' || el === 'air') {
    return 'mp-brains';
  }
  if (el === 'weapon' || el === 'ice' || species.baseDef >= species.baseAtk) {
    return 'hp-def';
  }
  return 'off-spd';
}

export function getStationPreferenceMultiplier(
  stationId: TrainingStatKey,
  species?: DigimonSpecies
): { multiplier: number; label: string } {
  const pref = getTrainingPreference(species);
  if (pref === 'filth') {
    return { multiplier: 0.8, label: '-20% Filth' };
  }
  if (pref === 'hp-def' && (stationId === 'hp' || stationId === 'defense')) {
    return { multiplier: 1.1, label: '+10% Favored' };
  }
  if (pref === 'mp-brains' && (stationId === 'mp' || stationId === 'brains')) {
    return { multiplier: 1.1, label: '+10% Favored' };
  }
  if (pref === 'off-spd' && (stationId === 'offense' || stationId === 'speed')) {
    return { multiplier: 1.1, label: '+10% Favored' };
  }
  return { multiplier: 1.0, label: 'Standard' };
}

const STAGE_TRAINING_MULT: Record<DigimonStage, number> = {
  egg: 0.6,
  fresh: 0.75,
  'in-training': 0.95,
  rookie: 1.15,
  champion: 1.4,
  ultimate: 1.7,
  mega: 2.0,
};

export function getBaseBattleStatsForSpecies(species?: DigimonSpecies): BattleStats {
  const stage: DigimonStage = species?.stage || 'fresh';
  const fallback = STAGE_BASE_STAT_CURVE[stage] || STAGE_BASE_STAT_CURVE.fresh;
  return {
    maxHp: species?.baseHp ?? fallback.hp,
    maxMp: species?.baseMp ?? fallback.mp,
    offense: species?.baseAtk ?? fallback.atk,
    defense: species?.baseDef ?? fallback.def,
    speed: species?.baseSpd ?? fallback.spd,
    brains: species?.baseBrains ?? fallback.brains,
  };
}

export function getEffectiveBattleStats(pet: PetState, species?: DigimonSpecies): BattleStats {
  const base = getBaseBattleStatsForSpecies(species);
  if (!pet.battleStats) {
    // Hydrate gracefully from legacy save strength/training
    const legacyAtk = Math.floor(pet.strength * 0.5) + pet.trainingCount * 2;
    const legacyHp = Math.floor(pet.strength * 1.4) + pet.dpPoints * 2;
    const legacyMp = Math.floor(pet.trainingCount * 2);
    const legacyBrains = Math.min(120, base.brains + Math.floor(pet.trainingCount * 2));
    return {
      maxHp: base.maxHp + legacyHp,
      maxMp: base.maxMp + legacyMp,
      offense: base.offense + legacyAtk,
      defense: base.defense + Math.floor(pet.weight * 0.25) + pet.trainingCount,
      speed: base.speed + pet.trainingCount,
      brains: legacyBrains,
    };
  }
  return {
    maxHp: Math.max(base.maxHp, pet.battleStats.maxHp),
    maxMp: Math.max(base.maxMp, pet.battleStats.maxMp),
    offense: Math.max(base.offense, pet.battleStats.offense),
    defense: Math.max(base.defense, pet.battleStats.defense),
    speed: Math.max(base.speed, pet.battleStats.speed),
    brains: Math.max(base.brains, pet.battleStats.brains),
  };
}

/**
 * Every Digimon starts strictly with ONLY 1 attack specific to its evolution line.
 * Additional attacks are learned exclusively by training Brains at the Blackboard.
 */
export function getStarterTechniqueIdsForSpecies(
  species?: DigimonSpecies,
  eggIdOrUnused?: string | number
): string[] {
  const petHint =
    typeof eggIdOrUnused === 'string' && eggIdOrUnused.startsWith('egg-')
      ? { eggId: eggIdOrUnused, currentSpeciesId: species?.id || '' }
      : undefined;
  const pool = getTechniquePoolForLine(petHint, species);
  return pool.length > 0 ? [pool[0].id] : ['spit-fire'];
}

export function getLearnedTechniqueIds(pet: PetState, species?: DigimonSpecies): string[] {
  const pool = getTechniquePoolForLine(pet, species);
  const starterId = pool[0]?.id || 'spit-fire';
  const stored = Array.isArray(pet.learnedAttackIds)
    ? pet.learnedAttackIds.filter((id) => Boolean(MOVE_BY_ID[id]))
    : [];
  return Array.from(new Set([starterId, ...stored]));
}

export interface MoveEquipEligibility {
  canEquip: boolean;
  reason?: string;
  shortReason?: string;
  isScroll: boolean;
  scrollSpec?: SkillScrollSpec;
  stageTooHigh: boolean;
}

export function formatMoveStageLabel(stage: DigimonStage): string {
  return stage === 'in-training' ? 'IN-TRAINING' : stage.toUpperCase();
}

export function checkMoveEquipEligibility(
  move: BattleMove | LearnableBattleMove,
  pet: PetState,
  species?: DigimonSpecies
): MoveEquipEligibility {
  const scrollSpec = SKILL_SCROLL_BY_MOVE_ID[move.id];
  if (scrollSpec) {
    const eff = getEffectiveBattleStats(pet, species);
    const hasBrains = eff.brains >= scrollSpec.requiredBrains;
    const hasOffense = eff.offense >= scrollSpec.requiredOffense;
    const ok = hasBrains && hasOffense;
    return {
      canEquip: ok,
      isScroll: true,
      scrollSpec,
      stageTooHigh: false,
      reason: ok
        ? undefined
        : `Requires ${scrollSpec.requiredBrains} Brains & ${scrollSpec.requiredOffense} Offense (have ${eff.brains} BRN / ${eff.offense} ATK)`,
      shortReason: ok ? undefined : `${scrollSpec.requiredBrains} BRN / ${scrollSpec.requiredOffense} ATK`,
    };
  }

  const currentStage: DigimonStage = species?.stage || pet.stage || 'rookie';
  const currentRank = STAGE_ORDER_INDEX[currentStage] ?? 3;
  const minStage = (move as LearnableBattleMove).minStage;
  const moveRank = minStage ? (STAGE_ORDER_INDEX[minStage] ?? 1) : 1;
  if (moveRank > currentRank) {
    const stageLabel = formatMoveStageLabel(minStage);
    return {
      canEquip: false,
      isScroll: false,
      stageTooHigh: true,
      reason: `Requires ${stageLabel} stage or higher`,
      shortReason: `Need ${stageLabel}`,
    };
  }

  return {
    canEquip: true,
    isScroll: false,
    stageTooHigh: false,
  };
}

export function getEquippedBattleMoves(pet: PetState, species?: DigimonSpecies): BattleMove[] {
  const maxSlots = getMaxEquippedAttacksForPet(pet);
  const learned = getLearnedTechniqueIds(pet, species);
  const isEligibleId = (id: string) => {
    const move = MOVE_BY_ID[id];
    if (!move) return false;
    return checkMoveEquipEligibility(move, pet, species).canEquip;
  };
  const storedEq = Array.isArray(pet.equippedAttackIds)
    ? pet.equippedAttackIds.filter((id) => learned.includes(id) && isEligibleId(id))
    : [];

  let finalIds = storedEq.slice(0, maxSlots);
  if (pet.equippedAttackIds === undefined && learned.length > 0) {
    finalIds = learned.filter(isEligibleId).slice(0, maxSlots);
  }

  const proficiency = pet.companionSystems?.moveProficiency || {};
  return finalIds
    .map((id) => MOVE_BY_ID[id])
    .filter((m): m is LearnableBattleMove => Boolean(m))
    .map((m) => applyMasteryToMove(m, proficiency[m.id]));
}

const FLAT_MP_COST_CURVE: Array<[number, number]> = [
  [4, 6],
  [8, 12],
  [10, 18],
  [12, 28],
  [14, 38],
  [17, 58],
  [19, 74],
  [23, 135],
  [25, 170],
  [28, 230],
  [30, 280],
  [32, 330],
  [34, 375],
  [36, 425],
];

const STAGE_FLAT_MP_GAIN: Record<DigimonStage, { strike: number; shield: number; charge: number; perfectGuard: number; goodGuard: number }> = {
  egg: { strike: 8, shield: 12, charge: 18, perfectGuard: 6, goodGuard: 3 },
  fresh: { strike: 8, shield: 12, charge: 18, perfectGuard: 6, goodGuard: 3 },
  'in-training': { strike: 10, shield: 15, charge: 22, perfectGuard: 8, goodGuard: 4 },
  rookie: { strike: 14, shield: 20, charge: 30, perfectGuard: 10, goodGuard: 5 },
  champion: { strike: 22, shield: 32, charge: 48, perfectGuard: 16, goodGuard: 8 },
  ultimate: { strike: 38, shield: 54, charge: 80, perfectGuard: 26, goodGuard: 13 },
  mega: { strike: 65, shield: 95, charge: 140, perfectGuard: 45, goodGuard: 22 },
};

/**
 * Returns a fixed, flat MP cost based solely on the technique's tier/power
 * (completely independent of the fighter's Max MP so training MP grants more casts).
 * Rough tiers: Fresh ~12, Rookie ~28–38, Champ ~58–74, Ult ~135–170, Mega ~230–375, Scroll ~350–425.
 */
export function getScaledMoveMpCost(
  move: Pick<BattleMove, 'mpCost'> & { id?: string },
  _maxMp?: number
): number {
  const base = Math.max(1, Math.round(move.mpCost || 10));
  const isScroll = Boolean(move.id && SKILL_SCROLL_BY_MOVE_ID[move.id]);
  const tierCost = isScroll ? base + 10 : base;

  if (tierCost <= FLAT_MP_COST_CURVE[0][0]) {
    return FLAT_MP_COST_CURVE[0][1];
  }
  const last = FLAT_MP_COST_CURVE[FLAT_MP_COST_CURVE.length - 1];
  if (tierCost >= last[0]) {
    return last[1] + Math.round((tierCost - last[0]) * 25);
  }
  for (let i = 0; i < FLAT_MP_COST_CURVE.length - 1; i++) {
    const [x0, y0] = FLAT_MP_COST_CURVE[i];
    const [x1, y1] = FLAT_MP_COST_CURVE[i + 1];
    if (tierCost >= x0 && tierCost <= x1) {
      const t = (tierCost - x0) / (x1 - x0);
      return Math.round(y0 + (y1 - y0) * t);
    }
  }
  return base;
}

/**
 * Returns a fixed flat in-battle MP recovery amount scaled by evolution stage
 * (never by trained Max MP, so investing in the MP stat always remains worthwhile).
 */
export function getBattleMpGain(
  kind: 'strike' | 'shield' | 'charge' | 'perfectGuard' | 'goodGuard',
  stage?: DigimonStage,
  minFlat: number = 6
): number {
  const bucket = (stage && STAGE_FLAT_MP_GAIN[stage]) || STAGE_FLAT_MP_GAIN.rookie;
  return Math.max(minFlat, bucket[kind]);
}

export interface TrainingGainOutcome {
  nextStats: BattleStats;
  deltas: BattleStats;
  newlyLearnedMoves: LearnableBattleMove[];
  prefLabel: string;
  weatherLabel: string | null;
}

export function calculateTrainingOutcome(
  statKey: TrainingStatKey,
  pet: PetState,
  species: DigimonSpecies | undefined,
  hits: number
): TrainingGainOutcome {
  const station = GYM_STATIONS.find((s) => s.id === statKey) || GYM_STATIONS[2];
  const current = getEffectiveBattleStats(pet, species);
  const stageMult = STAGE_TRAINING_MULT[pet.stage] ?? 1.0;
  const { multiplier: prefMult, label: prefLabel } = getStationPreferenceMultiplier(statKey, species);
  const weatherPrimaryMult = getWeatherTrainingMultiplier(pet.roomWeather, station.primaryStat);
  const weatherSecondaryMult = getWeatherTrainingMultiplier(pet.roomWeather, station.secondaryStat);
  const roomTrainingMult = getRoomFurnitureSynergies(pet.placedFurniture).trainingGainMult;
  const hwTrainingMult = getHardwareModBonuses(pet).trainingMult;
  const jukeboxTrainingMult = getActiveJukeboxBuffs(pet).trainingMult;
  const accountTrainingMult = getAccountTitleAndDigidexPerks(pet).trainingMult;
  const weatherLabel = formatWeatherBonusTag(pet.roomWeather, station.primaryStat);
  const hitMult = hits >= 3 ? 1.25 : hits === 2 ? 1.0 : hits === 1 ? 0.78 : 0.55;

  const primaryDelta = Math.max(
    1,
    Math.round(
      station.basePrimaryGain *
        stageMult *
        prefMult *
        hitMult *
        weatherPrimaryMult *
        roomTrainingMult *
        hwTrainingMult *
        jukeboxTrainingMult *
        accountTrainingMult
    )
  );
  const secondaryDelta = Math.max(
    1,
    Math.round(
      station.baseSecondaryGain *
        stageMult *
        prefMult *
        hitMult *
        weatherSecondaryMult *
        roomTrainingMult *
        hwTrainingMult *
        jukeboxTrainingMult *
        accountTrainingMult
    )
  );

  const deltas: BattleStats = {
    maxHp: 0,
    maxMp: 0,
    offense: 0,
    defense: 0,
    speed: 0,
    brains: 0,
  };

  const applyToKey = (key: TrainingStatKey, val: number) => {
    if (key === 'hp') deltas.maxHp += val;
    else if (key === 'mp') deltas.maxMp += val;
    else if (key === 'offense') deltas.offense += val;
    else if (key === 'defense') deltas.defense += val;
    else if (key === 'speed') deltas.speed += val;
    else if (key === 'brains') deltas.brains += val;
  };

  applyToKey(station.primaryStat, primaryDelta);
  applyToKey(station.secondaryStat, secondaryDelta);

  const hatchTrait = resolvePetHatchTrait(pet);
  if (hatchTrait.trainBonusStat && hits >= 1) {
    applyToKey(hatchTrait.trainBonusStat, 1);
  }

  const nextStats: BattleStats = {
    maxHp: current.maxHp + deltas.maxHp,
    maxMp: current.maxMp + deltas.maxMp,
    offense: current.offense + deltas.offense,
    defense: current.defense + deltas.defense,
    speed: current.speed + deltas.speed,
    brains: current.brains + deltas.brains,
  };

  const linePool = getTechniquePoolForLine(pet, species);
  const alreadyLearned = new Set(getLearnedTechniqueIds(pet, species));
  const newlyLearnedMoves: LearnableBattleMove[] = [];

  // Learn attacks strictly by raising Brains at the Blackboard past each hidden species threshold
  if (statKey === 'brains') {
    const eligible = linePool.filter(
      (tech) =>
        !alreadyLearned.has(tech.id) &&
        nextStats.brains >= getMoveBrainsThresholdForSpecies(tech, species)
    );
    for (const move of eligible.slice(0, 2)) {
      newlyLearnedMoves.push(move);
    }
  }

  return {
    nextStats,
    deltas,
    newlyLearnedMoves,
    prefLabel,
    weatherLabel,
  };
}

export const MAX_PENDULUM_SHAKES = 25;
export const PENDULUM_DURATION_MS = 4000;

export interface PendulumTrainingOutcome {
  statKey: TrainingStatKey;
  statLabel: string;
  clampedShakes: number;
  maxShakes: number;
  nextStats: BattleStats;
  deltas: BattleStats;
  weatherIcon: string;
  weatherMultiplier: number;
}

const PENDULUM_STAT_LABELS: Record<TrainingStatKey, string> = {
  hp: 'HP',
  mp: 'MP',
  offense: 'Offense',
  defense: 'Defense',
  speed: 'Speed',
  brains: 'Brains',
};

const PENDULUM_STAT_KEYS: TrainingStatKey[] = [
  'hp',
  'mp',
  'offense',
  'defense',
  'speed',
  'brains',
];

export function calculatePendulumTrainingOutcome(
  pet: PetState,
  species: DigimonSpecies | undefined,
  shakeCount: number,
  forcedStatKey?: TrainingStatKey
): PendulumTrainingOutcome {
  const clampedShakes = Math.max(0, Math.min(MAX_PENDULUM_SHAKES, Math.floor(shakeCount)));
  const statKey =
    forcedStatKey ??
    PENDULUM_STAT_KEYS[Math.floor(Math.random() * PENDULUM_STAT_KEYS.length)];

  // Strictly modest, hard-capped gains per session (single random stat only, no stage inflation)
  let hpGain = 4;
  let mpGain = 2;
  let coreGain = 1;

  if (clampedShakes >= 22) {
    hpGain = 20;
    mpGain = 11;
    coreGain = 5;
  } else if (clampedShakes >= 16) {
    hpGain = 16;
    mpGain = 9;
    coreGain = 4;
  } else if (clampedShakes >= 10) {
    hpGain = 12;
    mpGain = 6;
    coreGain = 3;
  } else if (clampedShakes >= 4) {
    hpGain = 8;
    mpGain = 4;
    coreGain = 2;
  }

  const weatherSpec = getRoomWeatherSpec(pet.roomWeather);
  const weatherMult = getWeatherTrainingMultiplier(pet.roomWeather, statKey);
  const roomTrainingMult = getRoomFurnitureSynergies(pet.placedFurniture).trainingGainMult;
  const hwTrainingMult = getHardwareModBonuses(pet).trainingMult;
  hpGain = Math.max(1, Math.round(hpGain * weatherMult * roomTrainingMult * hwTrainingMult));
  mpGain = Math.max(1, Math.round(mpGain * weatherMult * roomTrainingMult * hwTrainingMult));
  coreGain = Math.max(1, Math.round(coreGain * weatherMult * roomTrainingMult * hwTrainingMult));

  const deltas: BattleStats = {
    maxHp: statKey === 'hp' ? hpGain : 0,
    maxMp: statKey === 'mp' ? mpGain : 0,
    offense: statKey === 'offense' ? coreGain : 0,
    defense: statKey === 'defense' ? coreGain : 0,
    speed: statKey === 'speed' ? coreGain : 0,
    brains: statKey === 'brains' ? coreGain : 0,
  };

  const current = getEffectiveBattleStats(pet, species);
  const nextStats: BattleStats = {
    maxHp: current.maxHp + deltas.maxHp,
    maxMp: current.maxMp + deltas.maxMp,
    offense: current.offense + deltas.offense,
    defense: current.defense + deltas.defense,
    speed: current.speed + deltas.speed,
    brains: current.brains + deltas.brains,
  };

  return {
    statKey,
    statLabel: PENDULUM_STAT_LABELS[statKey],
    clampedShakes,
    maxShakes: MAX_PENDULUM_SHAKES,
    nextStats,
    deltas,
    weatherIcon: weatherSpec.icon,
    weatherMultiplier: weatherMult,
  };
}

export const CRIT_DAMAGE_MULTIPLIER = 1.75;

export interface CriticalHitRoll {
  isCrit: boolean;
  multiplier: number;
  critChance: number;
}

export function rollCriticalHit(params: {
  attackerSpd?: number;
  defenderSpd?: number;
  isCharged?: boolean;
  isSpecial?: boolean;
  bonusChance?: number;
  rng?: () => number;
}): CriticalHitRoll {
  const atkSpd = params.attackerSpd ?? 20;
  const defSpd = params.defenderSpd ?? 20;
  const speedEdge = Math.max(-0.04, Math.min(0.08, (atkSpd - defSpd) * 0.0015));
  const chargeBonus = params.isCharged ? 0.08 : 0;
  const specialBonus = params.isSpecial ? 0.04 : 0;
  const extra = params.bonusChance ?? 0;
  const critChance = Math.max(0.09, Math.min(0.35, 0.13 + speedEdge + chargeBonus + specialBonus + extra));
  const roll = (params.rng ?? Math.random)();
  const isCrit = roll < critChance;
  return {
    isCrit,
    multiplier: isCrit ? CRIT_DAMAGE_MULTIPLIER : 1.0,
    critChance,
  };
}

export type AttackMotionKind = 'melee' | 'ranged';

export type AttackVfxVariant =
  | 'slash'
  | 'punch'
  | 'fireball'
  | 'beam'
  | 'bolt'
  | 'ice'
  | 'leaf'
  | 'holy'
  | 'dark'
  | 'missile'
  | 'filth';

export type SignatureVfxStyle =
  | 'nova_sphere'
  | 'twin_missiles'
  | 'rapid_volley'
  | 'v_x_wave'
  | 'flame_breath'
  | 'frost_breath'
  | 'comet_rush'
  | 'wing_storm'
  | 'dragon_fireball'
  | 'pyro_hazard'
  | 'fox_inferno'
  | 'toy_voxel'
  | 'thunder_strike'
  | 'diamond_storm'
  | 'crescent_moon'
  | 'vine_whip'
  | 'needle_rain'
  | 'flower_burst'
  | 'fish_march'
  | 'tidal_wave'
  | 'harpoon_trident'
  | 'bubbles'
  | 'celestial_arrow'
  | 'holy_orbs'
  | 'sacred_seal'
  | 'gate_portal'
  | 'mandala_seal'
  | 'beast_fist'
  | 'beast_king'
  | 'vulcan_hammer'
  | 'royal_saber'
  | 'positron_laser'
  | 'bat_swarm'
  | 'shadow_hand'
  | 'reaper_scythe'
  | 'sonic_wave'
  | 'drill_boulder'
  | 'poop_splat'
  | 'claw_slash'
  | 'tornado'
  | 'beam';

export interface AttackVisualSpec {
  motion: AttackMotionKind;
  element: AttackElement;
  variant: AttackVfxVariant;
  colorHex: string;
  glowHex: string;
  accentHex?: string;
  signatureStyle?: SignatureVfxStyle;
  speciesId?: string;
}

const ELEMENT_VISUAL_PALETTE: Record<AttackElement, { colorHex: string; glowHex: string }> = {
  fire: { colorHex: '#fb923c', glowHex: '#ef4444' },
  nature: { colorHex: '#4ade80', glowHex: '#16a34a' },
  air: { colorHex: '#fde047', glowHex: '#38bdf8' },
  ice: { colorHex: '#67e8f9', glowHex: '#0284c7' },
  holy: { colorHex: '#fef08a', glowHex: '#f59e0b' },
  dark: { colorHex: '#c084fc', glowHex: '#7e22ce' },
  hand: { colorHex: '#fca5a5', glowHex: '#f97316' },
  weapon: { colorHex: '#7dd3fc', glowHex: '#2563eb' },
  filth: { colorHex: '#bef264', glowHex: '#65a30d' },
  neutral: { colorHex: '#e2e8f0', glowHex: '#38bdf8' },
};

const RANGED_MOVE_REGEX =
  /blast|beam|ray|cannon|shot|fire|flame|inferno|ember|spit|bubble|wave|surge|torrent|ice|frost|freeze|blizzard|hail|spear|lance|javelin|bolt|thunder|lightning|spark|shock|storm|tempest|wind|twister|gale|leaf|thorn|seed|petal|vine|ivy|star|nova|ring|orb|missile|rocket|bullet|laser|gun|arrow|dart|kunai|shuriken|rock|boulder|toss|splash|cloud|haze|howl|roar|shout|sonic|ultrasonic|symphony|serenade|dance|rite|breath|meteor|ball|flare|corona|pulse|jihad|heavens|mandala|dust|powder|flash|saber|sword|slash|rain|gate|destiny|spiral|fish|pearl|torpedo|trident|anchor|ink|wing|tornado|heart|treat|soul|breaker|destroyer|death|blaze|ember|ash|bonfire|pocus|corona|solblaster/i;

const MELEE_MOVE_REGEX =
  /punch|fist|knuckle|claw|nail|scratch|fang|bite|kick|knee|elbow|tackle|headbutt|rush|smash|crash|slam|stomp|hammer|lariat|paw|rend|scissors|chopper|slash|blade|cutter|sting|horn|tail|whip|spin|drill|strike|pecker|crusher|rake|slide|sliding|stamp|snap|roll/i;

const PURE_PROJECTILE_REGEX =
  /bubble|dust|powder|ring|shot|spit|rock|pebble|stone|shuriken|kunai|dart|arrow|seed|thorn|toss|splash|cannon|missile|beam|ray|laser|wave|storm|orb|star|nova|blast|fish|pearl|heart|talisman|gear|potato|ash|ember/i;

const BEAM_MOVE_REGEX =
  /beam|ray|laser|cannon|lance|javelin|impulse|force|prominence|aurora|flash|buster|infinity|blaster|river of power|diverting|hyper heat/i;

const SLASH_MOVE_REGEX =
  /claw|nail|scratch|slash|sword|blade|cutter|scissors|rend|horn|fang|sting|wing|chopper|scythe|edge|trident|shuriken|haken|saber|ripper|iai|maru/i;

interface SignatureOverride {
  signatureStyle: SignatureVfxStyle;
  motion?: AttackMotionKind;
  variant?: AttackVfxVariant;
  colorHex?: string;
  glowHex?: string;
  accentHex?: string;
}

const SPECIES_SIGNATURE_OVERRIDES: Record<string, SignatureOverride> = {
  // Baby I / II highlights
  yukimibotamon: { signatureStyle: 'diamond_storm', motion: 'ranged', variant: 'ice', colorHex: '#e0f2fe', glowHex: '#38bdf8' },
  jyarimon: { signatureStyle: 'dragon_fireball', motion: 'ranged', variant: 'fireball', colorHex: '#fb923c', glowHex: '#ef4444' },
  demimeramon: { signatureStyle: 'dragon_fireball', motion: 'ranged', variant: 'fireball', colorHex: '#fb923c', glowHex: '#dc2626' },
  tsunomon: { signatureStyle: 'comet_rush', motion: 'melee', variant: 'punch', colorHex: '#fde047', glowHex: '#ea580c' },
  tokomon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#fef08a', glowHex: '#f59e0b' },
  nyaromon: { signatureStyle: 'vine_whip', motion: 'melee', variant: 'punch', colorHex: '#fed7aa', glowHex: '#f59e0b' },
  demiveemon: { signatureStyle: 'comet_rush', motion: 'melee', variant: 'punch', colorHex: '#60a5fa', glowHex: '#2563eb' },
  upamon: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#38bdf8' },
  gigimon: { signatureStyle: 'comet_rush', motion: 'melee', variant: 'slash', colorHex: '#f87171', glowHex: '#dc2626' },
  viximon: { signatureStyle: 'fox_inferno', motion: 'ranged', variant: 'holy', colorHex: '#fde047', glowHex: '#ea580c' },
  tsumemon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#c084fc', glowHex: '#7e22ce' },
  missimon: { signatureStyle: 'twin_missiles', motion: 'ranged', variant: 'missile', colorHex: '#94a3b8', glowHex: '#ef4444' },
  pinamon: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#38bdf8' },
  kuramon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'dark', colorHex: '#818cf8', glowHex: '#4c1d95' },

  // Egg 01: Dragon / Fire
  agumon: { signatureStyle: 'dragon_fireball', motion: 'ranged', variant: 'fireball', colorHex: '#fb923c', glowHex: '#ef4444', accentHex: '#fef08a' },
  blackagumon: { signatureStyle: 'dragon_fireball', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#581c87', accentHex: '#f43f5e' },
  greymon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'fireball', colorHex: '#fb923c', glowHex: '#dc2626', accentHex: '#fef08a' },
  tyrannomon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'fireball', colorHex: '#ef4444', glowHex: '#ea580c', accentHex: '#fde047' },
  darktyrannomon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#581c87', accentHex: '#ef4444' },
  flarerizamon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'fireball', colorHex: '#fb923c', glowHex: '#ea580c', accentHex: '#fef08a' },
  metalgreymon: { signatureStyle: 'twin_missiles', motion: 'ranged', variant: 'missile', colorHex: '#fb923c', glowHex: '#ef4444', accentHex: '#94a3b8' },
  wargreymon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'fireball', colorHex: '#fde047', glowHex: '#ea580c', accentHex: '#ffffff' },
  blackwargreymon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'dark', colorHex: '#e879f9', glowHex: '#7e22ce', accentHex: '#0f172a' },
  guilmon: { signatureStyle: 'pyro_hazard', motion: 'ranged', variant: 'fireball', colorHex: '#f87171', glowHex: '#dc2626', accentHex: '#fde047' },
  blackguilmon: { signatureStyle: 'pyro_hazard', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#7e22ce', accentHex: '#ef4444' },
  growlmon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'fireball', colorHex: '#f87171', glowHex: '#b91c1c', accentHex: '#fde047' },
  growlmonorange: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'slash', colorHex: '#fb923c', glowHex: '#ea580c', accentHex: '#fef08a' },
  wargrowlmon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'beam', colorHex: '#f87171', glowHex: '#dc2626', accentHex: '#fef08a' },
  blackmegalogrowmon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#581c87', accentHex: '#f43f5e' },
  gallantmon: { signatureStyle: 'royal_saber', motion: 'ranged', variant: 'holy', colorHex: '#fef08a', glowHex: '#dc2626', accentHex: '#ffffff' },
  chaosdukemon: { signatureStyle: 'royal_saber', motion: 'ranged', variant: 'dark', colorHex: '#e879f9', glowHex: '#991b1b', accentHex: '#0f172a' },
  duramon: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'slash', colorHex: '#fde047', glowHex: '#eab308', accentHex: '#ffffff' },
  durandamon: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'slash', colorHex: '#fde047', glowHex: '#ea580c', accentHex: '#ffffff' },
  wingdramon: { signatureStyle: 'wing_storm', motion: 'ranged', variant: 'fireball', colorHex: '#38bdf8', glowHex: '#0284c7', accentHex: '#fb923c' },
  bluemeramon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'fireball', colorHex: '#38bdf8', glowHex: '#1d4ed8', accentHex: '#e0f2fe' },
  hiandromon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'beam', colorHex: '#38bdf8', glowHex: '#2563eb', accentHex: '#fef08a' },
  heavyleomon: { signatureStyle: 'vulcan_hammer', motion: 'melee', variant: 'punch', colorHex: '#fde047', glowHex: '#ca8a04', accentHex: '#94a3b8' },
  shoutmon: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'fireball', colorHex: '#f87171', glowHex: '#ea580c', accentHex: '#fde047' },

  // Egg 02: Canine / Frost Beast
  gabumon: { signatureStyle: 'frost_breath', motion: 'ranged', variant: 'ice', colorHex: '#60a5fa', glowHex: '#2563eb', accentHex: '#e0f2fe' },
  psychemon: { signatureStyle: 'frost_breath', motion: 'ranged', variant: 'ice', colorHex: '#f472b6', glowHex: '#a855f7', accentHex: '#fde047' },
  garurumon: { signatureStyle: 'frost_breath', motion: 'ranged', variant: 'ice', colorHex: '#93c5fd', glowHex: '#1d4ed8', accentHex: '#ffffff' },
  mojyamon: { signatureStyle: 'diamond_storm', motion: 'ranged', variant: 'ice', colorHex: '#cbd5e1', glowHex: '#0284c7', accentHex: '#ffffff' },
  weregarurumon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#93c5fd', glowHex: '#2563eb', accentHex: '#ffffff' },
  metalgarurumon: { signatureStyle: 'frost_breath', motion: 'ranged', variant: 'beam', colorHex: '#a5f3fc', glowHex: '#0284c7', accentHex: '#ffffff' },
  polarbearmon: { signatureStyle: 'vulcan_hammer', motion: 'melee', variant: 'ice', colorHex: '#e0f2fe', glowHex: '#0284c7', accentHex: '#ffffff' },
  skadimon: { signatureStyle: 'crescent_moon', motion: 'ranged', variant: 'ice', colorHex: '#bae6fd', glowHex: '#0369a1', accentHex: '#ffffff' },
  terriermon: { signatureStyle: 'dragon_fireball', motion: 'ranged', variant: 'fireball', colorHex: '#4ade80', glowHex: '#ea580c', accentHex: '#fef08a' },
  gargomon: { signatureStyle: 'rapid_volley', motion: 'ranged', variant: 'missile', colorHex: '#7dd3fc', glowHex: '#16a34a', accentHex: '#fde047' },
  rapidmon: { signatureStyle: 'rapid_volley', motion: 'ranged', variant: 'beam', colorHex: '#86efac', glowHex: '#0284c7', accentHex: '#fde047' },
  megagargomon: { signatureStyle: 'twin_missiles', motion: 'ranged', variant: 'missile', colorHex: '#fde047', glowHex: '#15803d', accentHex: '#ef4444' },
  kyukimon: { signatureStyle: 'tornado', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#6b21a8', accentHex: '#ffffff' },
  frigimon: { signatureStyle: 'beast_fist', motion: 'melee', variant: 'ice', colorHex: '#bae6fd', glowHex: '#0284c7', accentHex: '#ffffff' },

  // Egg 03: Avian / Wind
  biyomon: { signatureStyle: 'tornado', motion: 'ranged', variant: 'fireball', colorHex: '#f472b6', glowHex: '#ea580c', accentHex: '#fde047' },
  hawkmon: { signatureStyle: 'wing_storm', motion: 'ranged', variant: 'slash', colorHex: '#f87171', glowHex: '#dc2626', accentHex: '#fef08a' },
  ghostmon: { signatureStyle: 'bat_swarm', motion: 'ranged', variant: 'dark', colorHex: '#94a3b8', glowHex: '#4c1d95', accentHex: '#38bdf8' },
  birdramon: { signatureStyle: 'wing_storm', motion: 'ranged', variant: 'fireball', colorHex: '#fb923c', glowHex: '#dc2626', accentHex: '#fef08a' },
  aquilamon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'beam', colorHex: '#fef08a', glowHex: '#ea580c', accentHex: '#ffffff' },
  saberdramon: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#4c1d95', accentHex: '#94a3b8' },
  kokatorimon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#ca8a04', accentHex: '#ffffff' },
  akatorimon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'fireball', colorHex: '#f87171', glowHex: '#dc2626', accentHex: '#fef08a' },
  kiwimon: { signatureStyle: 'needle_rain', motion: 'melee', variant: 'leaf', colorHex: '#a3e635', glowHex: '#15803d', accentHex: '#fde047' },
  chiropmon: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#4c1d95', accentHex: '#e2e8f0' },
  halsemon: { signatureStyle: 'wing_storm', motion: 'ranged', variant: 'fireball', colorHex: '#fb923c', glowHex: '#ea580c', accentHex: '#fde047' },
  garudamon: { signatureStyle: 'wing_storm', motion: 'ranged', variant: 'fireball', colorHex: '#f97316', glowHex: '#b91c1c', accentHex: '#fde047' },
  silphymon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'fireball', colorHex: '#fb7185', glowHex: '#ea580c', accentHex: '#fef08a' },
  hippogryphonmon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'fireball', colorHex: '#fde047', glowHex: '#ea580c' },
  phoenixmon: { signatureStyle: 'wing_storm', motion: 'ranged', variant: 'holy', colorHex: '#fef08a', glowHex: '#f59e0b', accentHex: '#ffffff' },
  valkyrimon: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'ice', colorHex: '#7dd3fc', glowHex: '#0284c7', accentHex: '#fef08a' },

  // Egg 04: Insect / Cyborg
  tentomon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#38bdf8' },
  kodokugumon: { signatureStyle: 'needle_rain', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#7e22ce' },
  dokugumon: { signatureStyle: 'needle_rain', motion: 'ranged', variant: 'dark', colorHex: '#a855f7', glowHex: '#581c87' },
  kokuwamon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'bolt', colorHex: '#60a5fa', glowHex: '#2563eb' },
  kokabuterimon: { signatureStyle: 'comet_rush', motion: 'melee', variant: 'bolt', colorHex: '#60a5fa', glowHex: '#1e293b' },
  kabuterimon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#60a5fa', glowHex: '#2563eb', accentHex: '#fef08a' },
  megakabuterimon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'beam', colorHex: '#fde047', glowHex: '#dc2626', accentHex: '#38bdf8' },
  herculeskabuterimon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'beam', colorHex: '#fde047', glowHex: '#eab308', accentHex: '#38bdf8' },
  wormmon: { signatureStyle: 'vine_whip', motion: 'ranged', variant: 'leaf', colorHex: '#e2e8f0', glowHex: '#4ade80' },
  stingmon: { signatureStyle: 'needle_rain', motion: 'melee', variant: 'slash', colorHex: '#86efac', glowHex: '#16a34a' },
  kuwagamon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#f87171', glowHex: '#dc2626' },
  okuwamon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#ef4444', glowHex: '#991b1b' },
  flymon: { signatureStyle: 'needle_rain', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#7e22ce' },
  mekanorimon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'beam', colorHex: '#fde047', glowHex: '#38bdf8' },
  digmon: { signatureStyle: 'drill_boulder', motion: 'melee', variant: 'punch', colorHex: '#fde047', glowHex: '#ca8a04' },
  dinobeemon: { signatureStyle: 'bat_swarm', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#16a34a' },
  tankdramon: { signatureStyle: 'twin_missiles', motion: 'ranged', variant: 'missile', colorHex: '#fb923c', glowHex: '#475569' },
  hydramon: { signatureStyle: 'vine_whip', motion: 'ranged', variant: 'leaf', colorHex: '#4ade80', glowHex: '#7e22ce' },

  // Egg 05: Plant / Mystic Fox
  palmon: { signatureStyle: 'vine_whip', motion: 'ranged', variant: 'leaf', colorHex: '#4ade80', glowHex: '#7e22ce' },
  lalamon: { signatureStyle: 'needle_rain', motion: 'ranged', variant: 'leaf', colorHex: '#f472b6', glowHex: '#16a34a' },
  mushroomon: { signatureStyle: 'poop_splat', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#6b21a8' },
  togemon: { signatureStyle: 'needle_rain', motion: 'ranged', variant: 'leaf', colorHex: '#86efac', glowHex: '#16a34a' },
  woodmon: { signatureStyle: 'vine_whip', motion: 'melee', variant: 'leaf', colorHex: '#84cc16', glowHex: '#78350f' },
  redvegiemon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'fireball', colorHex: '#f87171', glowHex: '#dc2626' },
  sunflowmon: { signatureStyle: 'flower_burst', motion: 'ranged', variant: 'beam', colorHex: '#fde047', glowHex: '#ea580c' },
  lillymon: { signatureStyle: 'flower_burst', motion: 'ranged', variant: 'beam', colorHex: '#f9a8d4', glowHex: '#22c55e', accentHex: '#fef08a' },
  lilamon: { signatureStyle: 'flower_burst', motion: 'ranged', variant: 'beam', colorHex: '#d8b4fe', glowHex: '#9333ea', accentHex: '#fef08a' },
  rosemon: { signatureStyle: 'flower_burst', motion: 'ranged', variant: 'leaf', colorHex: '#fb7185', glowHex: '#be123c', accentHex: '#f472b6' },
  hudiemon: { signatureStyle: 'flower_burst', motion: 'ranged', variant: 'leaf', colorHex: '#34d399', glowHex: '#059669', accentHex: '#fde047' },
  cherrymon: { signatureStyle: 'vine_whip', motion: 'ranged', variant: 'leaf', colorHex: '#84cc16', glowHex: '#15803d' },
  renamon: { signatureStyle: 'diamond_storm', motion: 'ranged', variant: 'ice', colorHex: '#a5f3fc', glowHex: '#0284c7', accentHex: '#fde047' },
  kyubimon: { signatureStyle: 'fox_inferno', motion: 'ranged', variant: 'fireball', colorHex: '#60a5fa', glowHex: '#2563eb', accentHex: '#e0f2fe' },
  youkomon: { signatureStyle: 'fox_inferno', motion: 'ranged', variant: 'dark', colorHex: '#a855f7', glowHex: '#581c87', accentHex: '#f472b6' },
  taomon: { signatureStyle: 'sacred_seal', motion: 'ranged', variant: 'holy', colorHex: '#fde047', glowHex: '#9333ea', accentHex: '#ffffff' },
  doumon: { signatureStyle: 'sacred_seal', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#4c1d95', accentHex: '#f43f5e' },
  sakuyamon: { signatureStyle: 'mandala_seal', motion: 'ranged', variant: 'holy', colorHex: '#f0abfc', glowHex: '#eab308', accentHex: '#ffffff' },
  kuzuhamon: { signatureStyle: 'mandala_seal', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#4c1d95', accentHex: '#38bdf8' },
  puppetmon: { signatureStyle: 'vulcan_hammer', motion: 'melee', variant: 'punch', colorHex: '#fb923c', glowHex: '#a16207', accentHex: '#cbd5e1' },
  candlemon: { signatureStyle: 'dragon_fireball', motion: 'ranged', variant: 'fireball', colorHex: '#fb923c', glowHex: '#ea580c', accentHex: '#fef08a' },
  porcupamon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#c084fc', glowHex: '#6d28d9', accentHex: '#f43f5e' },
  troopmon: { signatureStyle: 'beast_fist', motion: 'melee', variant: 'dark', colorHex: '#94a3b8', glowHex: '#334155', accentHex: '#ef4444' },
  warumonzaemon: { signatureStyle: 'shadow_hand', motion: 'ranged', variant: 'dark', colorHex: '#94a3b8', glowHex: '#1e293b', accentHex: '#ef4444' },

  // Egg 06: Aquatic / Deep Sea
  gomamon: { signatureStyle: 'fish_march', motion: 'ranged', variant: 'ice', colorHex: '#38bdf8', glowHex: '#0284c7', accentHex: '#f97316' },
  armadillomon: { signatureStyle: 'comet_rush', motion: 'melee', variant: 'punch', colorHex: '#fde047', glowHex: '#ca8a04' },
  otamamon: { signatureStyle: 'bubbles', motion: 'ranged', variant: 'ice', colorHex: '#38bdf8', glowHex: '#0284c7' },
  syakomon: { signatureStyle: 'bubbles', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#7e22ce' },
  crabmon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#f87171', glowHex: '#dc2626' },
  sangomon: { signatureStyle: 'tidal_wave', motion: 'ranged', variant: 'ice', colorHex: '#f472b6', glowHex: '#0284c7' },
  ikkakumon: { signatureStyle: 'harpoon_trident', motion: 'ranged', variant: 'missile', colorHex: '#7dd3fc', glowHex: '#0284c7', accentHex: '#f97316' },
  ankiromon: { signatureStyle: 'vulcan_hammer', motion: 'melee', variant: 'punch', colorHex: '#fbbf24', glowHex: '#b45309' },
  seadramon: { signatureStyle: 'diamond_storm', motion: 'ranged', variant: 'ice', colorHex: '#7dd3fc', glowHex: '#0284c7' },
  shellmon: { signatureStyle: 'tidal_wave', motion: 'ranged', variant: 'ice', colorHex: '#f472b6', glowHex: '#0284c7' },
  octmon: { signatureStyle: 'poop_splat', motion: 'ranged', variant: 'dark', colorHex: '#94a3b8', glowHex: '#0f172a' },
  gesomon: { signatureStyle: 'tidal_wave', motion: 'ranged', variant: 'dark', colorHex: '#94a3b8', glowHex: '#1e293b' },
  zudomon: { signatureStyle: 'vulcan_hammer', motion: 'melee', variant: 'bolt', colorHex: '#fde047', glowHex: '#f97316', accentHex: '#38bdf8' },
  shakkoumon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'holy', colorHex: '#fef08a', glowHex: '#ef4444' },
  megaseadramon: { signatureStyle: 'harpoon_trident', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#dc2626', accentHex: '#ffffff' },
  divermon: { signatureStyle: 'fish_march', motion: 'ranged', variant: 'missile', colorHex: '#38bdf8', glowHex: '#0284c7' },
  marinbullmon: { signatureStyle: 'tidal_wave', motion: 'ranged', variant: 'ice', colorHex: '#60a5fa', glowHex: '#1d4ed8', accentHex: '#e0f2fe' },
  vikemon: { signatureStyle: 'diamond_storm', motion: 'ranged', variant: 'ice', colorHex: '#a5f3fc', glowHex: '#0369a1', accentHex: '#ffffff' },
  slashangemon: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'slash', colorHex: '#e2e8f0', glowHex: '#38bdf8', accentHex: '#ffffff' },
  metalseadramon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'beam', colorHex: '#67e8f9', glowHex: '#eab308', accentHex: '#ffffff' },
  gekomon: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'ice', colorHex: '#f87171', glowHex: '#0284c7' },
  shogungekomon: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'ice', colorHex: '#38bdf8', glowHex: '#0284c7' },

  // Egg 07 & 08: Holy / Shadow / Feline
  patamon: { signatureStyle: 'bubbles', motion: 'ranged', variant: 'holy', colorHex: '#fde68a', glowHex: '#fb923c' },
  tsukaimon: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#6b21a8' },
  demidevilmon: { signatureStyle: 'needle_rain', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#7e22ce' },
  angemon: { signatureStyle: 'celestial_arrow', motion: 'ranged', variant: 'holy', colorHex: '#fef08a', glowHex: '#f59e0b', accentHex: '#ffffff' },
  aegiomon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#f59e0b', accentHex: '#ffffff' },
  aegiochusmon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#eab308', accentHex: '#ffffff' },
  unimon: { signatureStyle: 'celestial_arrow', motion: 'ranged', variant: 'holy', colorHex: '#f8fafc', glowHex: '#f59e0b' },
  devimon: { signatureStyle: 'shadow_hand', motion: 'melee', variant: 'dark', colorHex: '#c084fc', glowHex: '#7e22ce' },
  vilemon: { signatureStyle: 'bat_swarm', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#6d28d9' },
  bakemon: { signatureStyle: 'shadow_hand', motion: 'ranged', variant: 'dark', colorHex: '#cbd5e1', glowHex: '#4c1d95' },
  pegasusmon: { signatureStyle: 'celestial_arrow', motion: 'ranged', variant: 'holy', colorHex: '#fde047', glowHex: '#f59e0b' },
  magnaangemon: { signatureStyle: 'gate_portal', motion: 'ranged', variant: 'holy', colorHex: '#fef08a', glowHex: '#a855f7', accentHex: '#ffffff' },
  phantomon: { signatureStyle: 'reaper_scythe', motion: 'melee', variant: 'slash', colorHex: '#c084fc', glowHex: '#6d28d9', accentHex: '#ffffff' },
  knightmon: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'slash', colorHex: '#cbd5e1', glowHex: '#38bdf8' },
  seraphimon: { signatureStyle: 'holy_orbs', motion: 'ranged', variant: 'holy', colorHex: '#fef08a', glowHex: '#f59e0b', accentHex: '#ffffff' },
  piedmon: { signatureStyle: 'reaper_scythe', motion: 'ranged', variant: 'dark', colorHex: '#f472b6', glowHex: '#7e22ce', accentHex: '#fde047' },
  salamon: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'holy', colorHex: '#f9a8d4', glowHex: '#f59e0b' },
  pristimon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'punch', colorHex: '#fb923c', glowHex: '#f59e0b' },
  dracmon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#7c3aed' },
  sistermonciel: { signatureStyle: 'celestial_arrow', motion: 'ranged', variant: 'holy', colorHex: '#7dd3fc', glowHex: '#0284c7', accentHex: '#ffffff' },
  sistermonnoir: { signatureStyle: 'rapid_volley', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#1e293b', accentHex: '#f43f5e' },
  gatomon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#fef08a', glowHex: '#f59e0b' },
  blacktailmon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#c084fc', glowHex: '#4c1d95' },
  mikemon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#fb923c', glowHex: '#ea580c' },
  nefertimon: { signatureStyle: 'sacred_seal', motion: 'ranged', variant: 'holy', colorHex: '#fef08a', glowHex: '#eab308' },
  angewomon: { signatureStyle: 'celestial_arrow', motion: 'ranged', variant: 'holy', colorHex: '#fef08a', glowHex: '#f472b6', accentHex: '#ffffff' },
  ladydevimon: { signatureStyle: 'bat_swarm', motion: 'ranged', variant: 'dark', colorHex: '#e879f9', glowHex: '#6b21a8' },
  gladimon: { signatureStyle: 'comet_rush', motion: 'melee', variant: 'slash', colorHex: '#e2e8f0', glowHex: '#38bdf8' },
  magnadramon: { signatureStyle: 'tornado', motion: 'ranged', variant: 'holy', colorHex: '#f9a8d4', glowHex: '#f59e0b' },
  minervamon: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'slash', colorHex: '#fde047', glowHex: '#eab308', accentHex: '#ffffff' },

  // Egg 09: Ancient Dragon / Royal Knights
  veemon: { signatureStyle: 'comet_rush', motion: 'melee', variant: 'punch', colorHex: '#60a5fa', glowHex: '#2563eb' },
  exveemon: { signatureStyle: 'v_x_wave', motion: 'ranged', variant: 'beam', colorHex: '#38bdf8', glowHex: '#2563eb', accentHex: '#ffffff' },
  flamedramon: { signatureStyle: 'comet_rush', motion: 'melee', variant: 'punch', colorHex: '#fb923c', glowHex: '#ef4444', accentHex: '#fef08a' },
  magnamon: { signatureStyle: 'gate_portal', motion: 'ranged', variant: 'holy', colorHex: '#fde047', glowHex: '#f59e0b', accentHex: '#ffffff' },
  paildramon: { signatureStyle: 'rapid_volley', motion: 'ranged', variant: 'missile', colorHex: '#60a5fa', glowHex: '#ef4444', accentHex: '#fde047' },
  imperialdramondragonmode: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'dark', colorHex: '#a855f7', glowHex: '#1d4ed8', accentHex: '#ffffff' },
  imperialdramonfightermode: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'beam', colorHex: '#38bdf8', glowHex: '#1d4ed8', accentHex: '#ffffff' },
  zubamon: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'slash', colorHex: '#fde047', glowHex: '#ca8a04' },
  zubaeagermon: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'slash', colorHex: '#fde047', glowHex: '#ea580c' },
  lavorvomon: { signatureStyle: 'comet_rush', motion: 'melee', variant: 'fireball', colorHex: '#fb923c', glowHex: '#ea580c', accentHex: '#fef08a' },
  lavogaritamon: { signatureStyle: 'flame_breath', motion: 'melee', variant: 'fireball', colorHex: '#f87171', glowHex: '#b91c1c', accentHex: '#fde047' },

  // Egg 10-14: Shadow Cyber / Earth / Hazard / Mech
  espimon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'bolt', colorHex: '#38bdf8', glowHex: '#0284c7' },
  hoverespimon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'beam', colorHex: '#38bdf8', glowHex: '#0369a1' },
  skullknightmon: { signatureStyle: 'reaper_scythe', motion: 'melee', variant: 'slash', colorHex: '#94a3b8', glowHex: '#334155', accentHex: '#ef4444' },
  fumamon: { signatureStyle: 'reaper_scythe', motion: 'melee', variant: 'bolt', colorHex: '#38bdf8', glowHex: '#0284c7' },
  oboromon: { signatureStyle: 'reaper_scythe', motion: 'melee', variant: 'slash', colorHex: '#818cf8', glowHex: '#4c1d95' },
  murasamemon: { signatureStyle: 'reaper_scythe', motion: 'melee', variant: 'slash', colorHex: '#818cf8', glowHex: '#312e81' },
  andromon: { signatureStyle: 'reaper_scythe', motion: 'ranged', variant: 'bolt', colorHex: '#94a3b8', glowHex: '#38bdf8' },
  parrotmon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#10b981' },
  gotsumon: { signatureStyle: 'drill_boulder', motion: 'ranged', variant: 'punch', colorHex: '#a8a29e', glowHex: '#57534e' },
  ludomon: { signatureStyle: 'drill_boulder', motion: 'melee', variant: 'punch', colorHex: '#60a5fa', glowHex: '#2563eb' },
  tialudomon: { signatureStyle: 'diamond_storm', motion: 'melee', variant: 'ice', colorHex: '#7dd3fc', glowHex: '#0284c7' },
  raijiludomon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#eab308' },
  bryweludramon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'fireball', colorHex: '#f87171', glowHex: '#dc2626', accentHex: '#fde047' },
  yakiimon: { signatureStyle: 'dragon_fireball', motion: 'ranged', variant: 'fireball', colorHex: '#fb923c', glowHex: '#b45309' },
  monochromon: { signatureStyle: 'comet_rush', motion: 'melee', variant: 'fireball', colorHex: '#94a3b8', glowHex: '#ea580c' },
  hagurumon: { signatureStyle: 'drill_boulder', motion: 'ranged', variant: 'bolt', colorHex: '#94a3b8', glowHex: '#7e22ce' },
  triceramon: { signatureStyle: 'comet_rush', motion: 'melee', variant: 'punch', colorHex: '#f59e0b', glowHex: '#b45309' },
  gekkomon: { signatureStyle: 'bubbles', motion: 'melee', variant: 'ice', colorHex: '#4ade80', glowHex: '#0284c7' },
  jazardmon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'beam', colorHex: '#f87171', glowHex: '#dc2626' },
  jazarichmon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'beam', colorHex: '#ef4444', glowHex: '#b91c1c', accentHex: '#fde047' },
  tuskmon: { signatureStyle: 'beast_fist', motion: 'melee', variant: 'punch', colorHex: '#4ade80', glowHex: '#15803d' },
  kimeramon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'fireball', colorHex: '#fb923c', glowHex: '#475569', accentHex: '#c084fc' },
  meramon: { signatureStyle: 'dragon_fireball', motion: 'ranged', variant: 'fireball', colorHex: '#fb923c', glowHex: '#ea580c' },
  leomon: { signatureStyle: 'beast_king', motion: 'ranged', variant: 'fireball', colorHex: '#fbbf24', glowHex: '#ea580c', accentHex: '#ffffff' },
  madleomon: { signatureStyle: 'beast_king', motion: 'melee', variant: 'dark', colorHex: '#c084fc', glowHex: '#581c87', accentHex: '#ef4444' },
  solarmon: { signatureStyle: 'toy_voxel', motion: 'ranged', variant: 'fireball', colorHex: '#fbbf24', glowHex: '#f59e0b', accentHex: '#ffffff' },
  clockmon: { signatureStyle: 'vulcan_hammer', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#ca8a04' },
  guardromon: { signatureStyle: 'twin_missiles', motion: 'ranged', variant: 'missile', colorHex: '#fb923c', glowHex: '#b45309' },
  guardromongold: { signatureStyle: 'toy_voxel', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#ca8a04' },
  datamon: { signatureStyle: 'toy_voxel', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#7e22ce' },
  gigadramon: { signatureStyle: 'twin_missiles', motion: 'ranged', variant: 'missile', colorHex: '#c084fc', glowHex: '#7c3aed', accentHex: '#94a3b8' },
  raremon: { signatureStyle: 'poop_splat', motion: 'ranged', variant: 'filth', colorHex: '#a3e635', glowHex: '#4d7c0f' },
  numemon: { signatureStyle: 'poop_splat', motion: 'ranged', variant: 'filth', colorHex: '#a16207', glowHex: '#65a30d' },
  garbagemon: { signatureStyle: 'poop_splat', motion: 'ranged', variant: 'filth', colorHex: '#94a3b8', glowHex: '#65a30d' },
  machinedramon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'beam', colorHex: '#38bdf8', glowHex: '#1d4ed8', accentHex: '#ffffff' },
  devidramon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#f87171', glowHex: '#7f1d1d' },
  myotismon: { signatureStyle: 'bat_swarm', motion: 'ranged', variant: 'dark', colorHex: '#f87171', glowHex: '#7f1d1d', accentHex: '#c084fc' },
  malomyotismon: { signatureStyle: 'bat_swarm', motion: 'ranged', variant: 'dark', colorHex: '#ef4444', glowHex: '#581c87', accentHex: '#fde047' },
  pumpkinmon: { signatureStyle: 'bat_swarm', motion: 'ranged', variant: 'dark', colorHex: '#fb923c', glowHex: '#7c2d12', accentHex: '#fde047' },
  apocalymon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'dark', colorHex: '#a855f7', glowHex: '#0f172a', accentHex: '#f43f5e' },
  diablomon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'dark', colorHex: '#818cf8', glowHex: '#4c1d95', accentHex: '#f43f5e' },
  armageddemon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#3b0764', accentHex: '#ffffff' },
  dianamon: { signatureStyle: 'crescent_moon', motion: 'ranged', variant: 'ice', colorHex: '#93c5fd', glowHex: '#3b82f6', accentHex: '#fef08a' },
  apollomon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'fireball', colorHex: '#fde047', glowHex: '#ea580c', accentHex: '#ffffff' },
  monzaemon: { signatureStyle: 'holy_orbs', motion: 'ranged', variant: 'holy', colorHex: '#f9a8d4', glowHex: '#ec4899', accentHex: '#ffffff' },
  etemon: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#6b21a8' },
  loaderliomon: { signatureStyle: 'vulcan_hammer', motion: 'melee', variant: 'punch', colorHex: '#fde047', glowHex: '#ca8a04' },
  megadramon: { signatureStyle: 'twin_missiles', motion: 'ranged', variant: 'missile', colorHex: '#f87171', glowHex: '#991b1b' },

  // === EGG 16: GHOST TRIO (2D-Exclusive) ===
  curimon: { signatureStyle: 'bubbles', motion: 'ranged', variant: 'fireball', colorHex: '#fb7185', glowHex: '#be123c' },
  gammamon: { signatureStyle: 'dragon_fireball', motion: 'melee', variant: 'slash', colorHex: '#f43f5e', glowHex: '#dc2626', accentHex: '#fef08a' },
  angoramon: { signatureStyle: 'tornado', motion: 'ranged', variant: 'slash', colorHex: '#fef3c7', glowHex: '#d97706' },
  jellymon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#38bdf8', glowHex: '#0284c7', accentHex: '#f472b6' },
  phascomon: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'dark', colorHex: '#94a3b8', glowHex: '#4c1d95' },
  betelgammamon: { signatureStyle: 'beast_fist', motion: 'melee', variant: 'fireball', colorHex: '#ef4444', glowHex: '#ea580c', accentHex: '#fef08a' },
  symbareangoramon: { signatureStyle: 'vulcan_hammer', motion: 'melee', variant: 'punch', colorHex: '#fbbf24', glowHex: '#b45309' },
  teslajellymon: { signatureStyle: 'thunder_strike', motion: 'melee', variant: 'bolt', colorHex: '#0ea5e9', glowHex: '#1d4ed8', accentHex: '#f472b6' },
  gulusgammamon: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'dark', colorHex: '#e11d48', glowHex: '#0f172a', accentHex: '#c084fc' },
  kausgammamon: { signatureStyle: 'wing_storm', motion: 'ranged', variant: 'bolt', colorHex: '#38bdf8', glowHex: '#2563eb', accentHex: '#e0f2fe' },
  wezengammamon: { signatureStyle: 'twin_missiles', motion: 'ranged', variant: 'missile', colorHex: '#22c55e', glowHex: '#15803d', accentHex: '#fde047' },
  canoweissmon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'fireball', colorHex: '#ffffff', glowHex: '#fb923c', accentHex: '#fef08a' },
  lamortmon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#eab308', glowHex: '#b91c1c', accentHex: '#fef08a' },
  thetismon: { signatureStyle: 'tidal_wave', motion: 'ranged', variant: 'bolt', colorHex: '#06b6d4', glowHex: '#0284c7', accentHex: '#fef08a' },
  regulusmon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'dark', colorHex: '#f43f5e', glowHex: '#4c1d95', accentHex: '#0f172a' },
  siriusmon: { signatureStyle: 'royal_saber', motion: 'ranged', variant: 'holy', colorHex: '#fde047', glowHex: '#f59e0b', accentHex: '#ffffff' },
  diarbbitmon: { signatureStyle: 'harpoon_trident', motion: 'ranged', variant: 'slash', colorHex: '#fbbf24', glowHex: '#d97706', accentHex: '#ffffff' },
  amphimon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#0284c7', glowHex: '#38bdf8', accentHex: '#f472b6' },
  arcturusmon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'dark', colorHex: '#e11d48', glowHex: '#1e1b4b', accentHex: '#c084fc' },

  // === EGG 17: X-PROTOTYPE ROYAL (2D-Exclusive) ===
  dodomon: { signatureStyle: 'bubbles', motion: 'ranged', variant: 'bolt', colorHex: '#818cf8', glowHex: '#4338ca' },
  dorimon: { signatureStyle: 'comet_rush', motion: 'ranged', variant: 'punch', colorHex: '#818cf8', glowHex: '#4f46e5' },
  dorumon: { signatureStyle: 'dragon_fireball', motion: 'ranged', variant: 'fireball', colorHex: '#a78bfa', glowHex: '#5b21b6', accentHex: '#cbd5e1' },
  ryudamon: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'slash', colorHex: '#f59e0b', glowHex: '#b45309' },
  hackmon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#e2e8f0', glowHex: '#ef4444' },
  monodramon: { signatureStyle: 'beast_fist', motion: 'melee', variant: 'punch', colorHex: '#6366f1', glowHex: '#3730a3' },
  dorugamon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'fireball', colorHex: '#8b5cf6', glowHex: '#4c1d95', accentHex: '#e2e8f0' },
  ginryumon: { signatureStyle: 'royal_saber', motion: 'ranged', variant: 'slash', colorHex: '#fbbf24', glowHex: '#d97706', accentHex: '#ffffff' },
  coredramonblue: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'beam', colorHex: '#38bdf8', glowHex: '#0369a1', accentHex: '#e0f2fe' },
  deathxdorugamon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'dark', colorHex: '#94a3b8', glowHex: '#1e293b', accentHex: '#ef4444' },
  doruguremon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'fireball', colorHex: '#ef4444', glowHex: '#7f1d1d', accentHex: '#fde047' },
  hisyaryumon: { signatureStyle: 'royal_saber', motion: 'ranged', variant: 'holy', colorHex: '#fde047', glowHex: '#0ea5e9', accentHex: '#ffffff' },
  saviorhackmon: { signatureStyle: 'royal_saber', motion: 'ranged', variant: 'slash', colorHex: '#ef4444', glowHex: '#991b1b', accentHex: '#ffffff' },
  groundramon: { signatureStyle: 'drill_boulder', motion: 'melee', variant: 'punch', colorHex: '#22c55e', glowHex: '#14532d' },
  alphamon: { signatureStyle: 'mandala_seal', motion: 'ranged', variant: 'holy', colorHex: '#fde047', glowHex: '#1e293b', accentHex: '#ffffff' },
  ouryumon: { signatureStyle: 'royal_saber', motion: 'ranged', variant: 'holy', colorHex: '#facc15', glowHex: '#ca8a04', accentHex: '#ffffff' },
  jesmon: { signatureStyle: 'sacred_seal', motion: 'ranged', variant: 'holy', colorHex: '#ef4444', glowHex: '#0ea5e9', accentHex: '#ffffff' },
  dorugoramon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'dark', colorHex: '#6366f1', glowHex: '#312e81', accentHex: '#f59e0b' },
  alphamonouryuken: { signatureStyle: 'royal_saber', motion: 'ranged', variant: 'holy', colorHex: '#fef08a', glowHex: '#f59e0b', accentHex: '#ffffff' },

  // === EGG 18: NIGHTMARE DEMONS (2D-Exclusive) ===
  kiimon: { signatureStyle: 'bubbles', motion: 'ranged', variant: 'dark', colorHex: '#7c3aed', glowHex: '#3b0764' },
  yaamon: { signatureStyle: 'comet_rush', motion: 'melee', variant: 'dark', colorHex: '#8b5cf6', glowHex: '#4c1d95' },
  impmon: { signatureStyle: 'pyro_hazard', motion: 'ranged', variant: 'dark', colorHex: '#a855f7', glowHex: '#dc2626', accentHex: '#fde047' },
  lucemon: { signatureStyle: 'holy_orbs', motion: 'ranged', variant: 'holy', colorHex: '#fef08a', glowHex: '#f59e0b', accentHex: '#ffffff' },
  arkadimonchild: { signatureStyle: 'shadow_hand', motion: 'ranged', variant: 'dark', colorHex: '#a855f7', glowHex: '#581c87' },
  petitmamon: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#6b21a8' },
  wizarmon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#38bdf8', glowHex: '#2563eb', accentHex: '#fde047' },
  icedevimon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'ice', colorHex: '#7dd3fc', glowHex: '#0284c7' },
  darklizamon: { signatureStyle: 'flame_breath', motion: 'ranged', variant: 'dark', colorHex: '#94a3b8', glowHex: '#0f172a', accentHex: '#ef4444' },
  baalmon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'dark', colorHex: '#dc2626', glowHex: '#450a0a', accentHex: '#fde047' },
  astamon: { signatureStyle: 'rapid_volley', motion: 'ranged', variant: 'dark', colorHex: '#94a3b8', glowHex: '#dc2626', accentHex: '#fef08a' },
  lucemonfalldown: { signatureStyle: 'beast_fist', motion: 'melee', variant: 'dark', colorHex: '#a855f7', glowHex: '#f59e0b', accentHex: '#fef08a' },
  manticoremon: { signatureStyle: 'needle_rain', motion: 'melee', variant: 'dark', colorHex: '#ef4444', glowHex: '#581c87' },
  beelzebumon: { signatureStyle: 'rapid_volley', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#ef4444', accentHex: '#ffffff' },
  belphemonrage: { signatureStyle: 'shadow_hand', motion: 'ranged', variant: 'dark', colorHex: '#dc2626', glowHex: '#450a0a', accentHex: '#fb923c' },
  beelzebumonblast: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'dark', colorHex: '#10b981', glowHex: '#064e3b', accentHex: '#c084fc' },
  lucemonsatan: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'dark', colorHex: '#6366f1', glowHex: '#0f172a', accentHex: '#f43f5e' },

  // === EGG 19: TWIN CELESTIAL (2D-Exclusive) ===
  cocomon: { signatureStyle: 'bubbles', motion: 'ranged', variant: 'dark', colorHex: '#a16207', glowHex: '#451a03' },
  chocomon: { signatureStyle: 'tornado', motion: 'ranged', variant: 'dark', colorHex: '#b45309', glowHex: '#78350f' },
  lopmon: { signatureStyle: 'diamond_storm', motion: 'ranged', variant: 'ice', colorHex: '#bae6fd', glowHex: '#0284c7', accentHex: '#a16207' },
  meicoochild: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#fbbf24', glowHex: '#b45309' },
  bearmon: { signatureStyle: 'beast_fist', motion: 'melee', variant: 'punch', colorHex: '#60a5fa', glowHex: '#1d4ed8' },
  elecmon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#ef4444', glowHex: '#facc15' },
  turuiemon: { signatureStyle: 'vulcan_hammer', motion: 'melee', variant: 'punch', colorHex: '#d97706', glowHex: '#78350f' },
  meicoomon: { signatureStyle: 'v_x_wave', motion: 'melee', variant: 'slash', colorHex: '#f59e0b', glowHex: '#b45309', accentHex: '#fef08a' },
  gryzmon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#3b82f6', glowHex: '#1e3a8a', accentHex: '#fef08a' },
  blackgalgomon: { signatureStyle: 'rapid_volley', motion: 'ranged', variant: 'dark', colorHex: '#94a3b8', glowHex: '#1e293b', accentHex: '#facc15' },
  andiramondata: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'holy', colorHex: '#fef08a', glowHex: '#92400e', accentHex: '#ffffff' },
  meicrackmon: { signatureStyle: 'v_x_wave', motion: 'ranged', variant: 'holy', colorHex: '#fbbf24', glowHex: '#b45309', accentHex: '#ffffff' },
  greatgryzmon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'ice', colorHex: '#38bdf8', glowHex: '#0369a1', accentHex: '#e0f2fe' },
  andiramovirus: { signatureStyle: 'reaper_scythe', motion: 'melee', variant: 'dark', colorHex: '#c084fc', glowHex: '#4c1d95', accentHex: '#ef4444' },
  meicrackmonvicious: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'dark', colorHex: '#6366f1', glowHex: '#1e1b4b', accentHex: '#f43f5e' },
  cherubimonvirtue: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'holy', colorHex: '#f9a8d4', glowHex: '#f59e0b', accentHex: '#fef08a' },
  rasielmon: { signatureStyle: 'mandala_seal', motion: 'ranged', variant: 'holy', colorHex: '#fef08a', glowHex: '#f59e0b', accentHex: '#ffffff' },
  callismon: { signatureStyle: 'twin_missiles', motion: 'ranged', variant: 'missile', colorHex: '#ef4444', glowHex: '#1e293b', accentHex: '#fde047' },
  cherubimonvice: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'dark', colorHex: '#a855f7', glowHex: '#4c1d95', accentHex: '#ef4444' },
  raguelmon: { signatureStyle: 'harpoon_trident', motion: 'ranged', variant: 'dark', colorHex: '#7c3aed', glowHex: '#312e81', accentHex: '#f43f5e' },

  // === EGG 20: ECLIPSE & FROSTFIRE (2D-Exclusive) ===
  hiyarimon: { signatureStyle: 'diamond_storm', motion: 'ranged', variant: 'ice', colorHex: '#bae6fd', glowHex: '#0284c7' },
  sunmon: { signatureStyle: 'dragon_fireball', motion: 'ranged', variant: 'fireball', colorHex: '#fde047', glowHex: '#ea580c' },
  moonmon: { signatureStyle: 'bubbles', motion: 'ranged', variant: 'ice', colorHex: '#a5b4fc', glowHex: '#4f46e5' },
  coronamon: { signatureStyle: 'dragon_fireball', motion: 'ranged', variant: 'fireball', colorHex: '#fb923c', glowHex: '#ea580c', accentHex: '#fef08a' },
  lunamon: { signatureStyle: 'crescent_moon', motion: 'melee', variant: 'ice', colorHex: '#c084fc', glowHex: '#6366f1', accentHex: '#e0f2fe' },
  blucomon: { signatureStyle: 'diamond_storm', motion: 'ranged', variant: 'ice', colorHex: '#7dd3fc', glowHex: '#0284c7', accentHex: '#ffffff' },
  vorvomon: { signatureStyle: 'dragon_fireball', motion: 'ranged', variant: 'fireball', colorHex: '#f97316', glowHex: '#9a3412' },
  firamon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'fireball', colorHex: '#fbbf24', glowHex: '#ea580c', accentHex: '#ffffff' },
  lekismon: { signatureStyle: 'crescent_moon', motion: 'ranged', variant: 'ice', colorHex: '#a855f7', glowHex: '#4c1d95', accentHex: '#bae6fd' },
  paledramon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'ice', colorHex: '#38bdf8', glowHex: '#0284c7', accentHex: '#ffffff' },
  flaremon: { signatureStyle: 'beast_king', motion: 'melee', variant: 'fireball', colorHex: '#fb923c', glowHex: '#dc2626', accentHex: '#fef08a' },
  crescemon: { signatureStyle: 'crescent_moon', motion: 'ranged', variant: 'ice', colorHex: '#818cf8', glowHex: '#3730a3', accentHex: '#e0f2fe' },
  cryspaledramon: { signatureStyle: 'diamond_storm', motion: 'ranged', variant: 'ice', colorHex: '#38bdf8', glowHex: '#0369a1', accentHex: '#ffffff' },
  hexeblaumon: { signatureStyle: 'frost_breath', motion: 'ranged', variant: 'ice', colorHex: '#bae6fd', glowHex: '#0284c7', accentHex: '#ffffff' },
  volcanicdramon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'fireball', colorHex: '#ef4444', glowHex: '#7f1d1d', accentHex: '#fde047' },
  gracenovamon: { signatureStyle: 'celestial_arrow', motion: 'ranged', variant: 'holy', colorHex: '#fde047', glowHex: '#6366f1', accentHex: '#ffffff' },
  metallicdramon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'beam', colorHex: '#e2e8f0', glowHex: '#38bdf8', accentHex: '#ffffff' },
  jazamon: { signatureStyle: 'needle_rain', motion: 'ranged', variant: 'slash', colorHex: '#cbd5e1', glowHex: '#475569' },

  // === EGG 21: VITAL PULSE & BEAST (2D-Exclusive) ===
  dokimon: { signatureStyle: 'bubbles', motion: 'ranged', variant: 'bolt', colorHex: '#4ade80', glowHex: '#15803d' },
  bibimon: { signatureStyle: 'bubbles', motion: 'ranged', variant: 'bolt', colorHex: '#86efac', glowHex: '#eab308' },
  pulsemon: { signatureStyle: 'beast_fist', motion: 'melee', variant: 'bolt', colorHex: '#22c55e', glowHex: '#facc15', accentHex: '#ffffff' },
  herissmon: { signatureStyle: 'needle_rain', motion: 'ranged', variant: 'bolt', colorHex: '#f59e0b', glowHex: '#ca8a04', accentHex: '#fef08a' },
  gaomon: { signatureStyle: 'beast_fist', motion: 'melee', variant: 'punch', colorHex: '#60a5fa', glowHex: '#1d4ed8' },
  funbeemon: { signatureStyle: 'needle_rain', motion: 'ranged', variant: 'slash', colorHex: '#facc15', glowHex: '#ca8a04' },
  thunderballmon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#eab308' },
  filmon: { signatureStyle: 'needle_rain', motion: 'ranged', variant: 'bolt', colorHex: '#fbbf24', glowHex: '#dc2626', accentHex: '#fef08a' },
  gaogamon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'slash', colorHex: '#3b82f6', glowHex: '#1e3a8a', accentHex: '#e0f2fe' },
  waspmon: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'bolt', colorHex: '#f59e0b', glowHex: '#78350f' },
  blackgaogamon: { signatureStyle: 'tornado', motion: 'ranged', variant: 'dark', colorHex: '#94a3b8', glowHex: '#1e293b', accentHex: '#a855f7' },
  boutmon: { signatureStyle: 'beast_king', motion: 'melee', variant: 'bolt', colorHex: '#22c55e', glowHex: '#15803d', accentHex: '#fde047' },
  shootmon: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'bolt', colorHex: '#fb923c', glowHex: '#c2410c', accentHex: '#fde047' },
  machgaogamon: { signatureStyle: 'tornado', motion: 'ranged', variant: 'beam', colorHex: '#38bdf8', glowHex: '#0369a1', accentHex: '#e0f2fe' },
  cannonbeemon: { signatureStyle: 'twin_missiles', motion: 'ranged', variant: 'missile', colorHex: '#eab308', glowHex: '#9a3412', accentHex: '#fde047' },
  blackmachgaogamon: { signatureStyle: 'beast_fist', motion: 'melee', variant: 'dark', colorHex: '#94a3b8', glowHex: '#0f172a', accentHex: '#a855f7' },
  kazuchimon: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#fde047', glowHex: '#0ea5e9', accentHex: '#ffffff' },
  rasenmon: { signatureStyle: 'drill_boulder', motion: 'ranged', variant: 'bolt', colorHex: '#f59e0b', glowHex: '#ca8a04', accentHex: '#fef08a' },
  rasenmonfury: { signatureStyle: 'drill_boulder', motion: 'melee', variant: 'dark', colorHex: '#ef4444', glowHex: '#450a0a', accentHex: '#fde047' },
  tigervespamon: { signatureStyle: 'v_x_wave', motion: 'ranged', variant: 'bolt', colorHex: '#facc15', glowHex: '#b45309', accentHex: '#ffffff' },
  jesmonx: { signatureStyle: 'royal_saber', motion: 'melee', variant: 'holy', colorHex: '#ef4444', glowHex: '#fbbf24', accentHex: '#ffffff' },
  impmonx: { signatureStyle: 'pyro_hazard', motion: 'ranged', variant: 'dark', colorHex: '#c084fc', glowHex: '#581c87', accentHex: '#f43f5e' },
  wizarmonx: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#60a5fa', glowHex: '#1e3a8a', accentHex: '#fde047' },
  arkadimonadult: { signatureStyle: 'shadow_hand', motion: 'ranged', variant: 'dark', colorHex: '#9333ea', glowHex: '#3b0764', accentHex: '#4ade80' },
  arkadimonperfect: { signatureStyle: 'positron_laser', motion: 'ranged', variant: 'dark', colorHex: '#a855f7', glowHex: '#3b0764', accentHex: '#22c55e' },
  arkadimonultimate: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'dark', colorHex: '#7e22ce', glowHex: '#10b981', accentHex: '#ffffff' },
  belphemonsleep: { signatureStyle: 'sonic_wave', motion: 'ranged', variant: 'dark', colorHex: '#64748b', glowHex: '#1e1b4b', accentHex: '#a855f7' },
  beelzebumonx: { signatureStyle: 'mandala_seal', motion: 'ranged', variant: 'dark', colorHex: '#ef4444', glowHex: '#4c1d95', accentHex: '#fde047' },
  lucemonx: { signatureStyle: 'celestial_arrow', motion: 'ranged', variant: 'holy', colorHex: '#fde047', glowHex: '#ca8a04', accentHex: '#ffffff' },
  lopmonx: { signatureStyle: 'tornado', motion: 'ranged', variant: 'ice', colorHex: '#d97706', glowHex: '#bae6fd', accentHex: '#ffffff' },
  elecmonviolet: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'bolt', colorHex: '#a855f7', glowHex: '#4c1d95', accentHex: '#fde047' },
  blacksaintgalgomon: { signatureStyle: 'twin_missiles', motion: 'ranged', variant: 'dark', colorHex: '#475569', glowHex: '#dc2626', accentHex: '#f59e0b' },
  cherubimonvirtuex: { signatureStyle: 'celestial_arrow', motion: 'ranged', variant: 'holy', colorHex: '#f9a8d4', glowHex: '#fbbf24', accentHex: '#ffffff' },
  cherubimonvicex: { signatureStyle: 'thunder_strike', motion: 'ranged', variant: 'dark', colorHex: '#a855f7', glowHex: '#4c1d95', accentHex: '#f43f5e' },
  apollomonwhispered: { signatureStyle: 'beast_king', motion: 'melee', variant: 'dark', colorHex: '#dc2626', glowHex: '#450a0a', accentHex: '#fb923c' },
  stiffilmon: { signatureStyle: 'claw_slash', motion: 'melee', variant: 'bolt', colorHex: '#fb923c', glowHex: '#c2410c', accentHex: '#fef08a' },
  miragegaogamon: { signatureStyle: 'crescent_moon', motion: 'ranged', variant: 'ice', colorHex: '#38bdf8', glowHex: '#0369a1', accentHex: '#e0f2fe' },
  miragegaogamonburst: { signatureStyle: 'nova_sphere', motion: 'ranged', variant: 'holy', colorHex: '#fbbf24', glowHex: '#0284c7', accentHex: '#ffffff' },
};

function inferSignatureStyleFromMove(
  moveName: string,
  element: AttackElement,
  motion: AttackMotionKind,
  variant: AttackVfxVariant
): SignatureVfxStyle {
  const n = moveName.toLowerCase();

  if (/poop|sludge|dirty|venom|spurting ink/.test(n)) return 'poop_splat';
  if (/bubble|spit|pearl|dust|powder|jamming|ring/.test(n)) return 'bubbles';
  if (/pyro sphere|virus sphere/.test(n)) return 'pyro_hazard';
  if (/fox tail|evil flame|wicked ember|killing stone/.test(n)) return 'fox_inferno';
  if (/toy flame|shiny ring|grenade|plug bomb/.test(n)) return 'toy_voxel';
  if (/gate of destiny|digitalize of soul|extreme jihad/.test(n)) return 'gate_portal';
  if (/mandala|ura izuna/.test(n)) return 'mandala_seal';
  if (/vulcan hammer|tekken seisai|chrono breaker|tail hammer|bullet hammer|sonic excavator/.test(n)) return 'vulcan_hammer';
  if (/beast king/.test(n)) return 'beast_king';
  if (/royal saber|gram slash|zweihander|heaven ripper|berserk sword|twentieth|eiseiryu|seiryu|fenrir sword|strike roll|bloody finish/.test(n)) return 'royal_saber';
  if (/positron|giga cannon|atomic blaster|atomic ray|horn buster|twinkle beam|river of power|glare eye|scarlet eye/.test(n)) return 'positron_laser';
  if (/crescent|helter skelter|fimbulvetr/.test(n)) return 'crescent_moon';
  if (/terra force|terra destroyer|darkness zone|destiny destroyer|mega death|catastrophe|solblaster|gaia reactor|cosmo flash|nightmare syndrome|static force|soul core break/.test(n)) return 'nova_sphere';
  if (/missile|giga blaster|barrage|bazooka|dynamo cannon|hyper cannon|genocide attack|energy shot|striver cannon/.test(n)) return 'twin_missiles';
  if (/rapid fire|desperado|burst shot|gargo laser|double impact|carabine|bullet|shooter/.test(n)) return 'rapid_volley';
  if (/v-wing|v-force|x-laser|v-breath/.test(n)) return 'v_x_wave';
  if (/howling|cocytus|frost|ice breath|blue blaster/.test(n)) return 'frost_breath';
  if (/breath|mega flame|exhaust flame|red blaze|blue prominence|heavy metal fire|hellfire|black flame|cold flame/.test(n)) return 'flame_breath';
  if (/rocket|dash|headbutt|wheel rush|sliding|tri-horn|diamond shell|full throttle|volcanic/.test(n)) return 'comet_rush';
  if (/meteor wing|shadow wing|starlight explosion|kaiser phoenix|wing|feather/.test(n)) return 'wing_storm';
  if (/tornado|twister|hurricane|whirlwind|wind swift|gale/.test(n)) return 'tornado';
  if (/thunder|shocker|lightning|mjolnir|bolt|electro|final strike/.test(n)) return 'thunder_strike';
  if (/diamond|blizzard|bifrost|ice arrow|iceball|blazing ice|boomerang/.test(n)) return 'diamond_storm';
  if (/ivy|sticky net|vine|branch/.test(n)) return 'vine_whip';
  if (/needle|spike|stinger|thorn|nuts|seed|dart/.test(n)) return 'needle_rain';
  if (/flower|temptation|sunshine|dream|fantasia|bit bomb|lilac/.test(n)) return 'flower_burst';
  if (/marching fish|striking fish/.test(n)) return 'fish_march';
  if (/tidal|hydro|coral|anchor|shade/.test(n)) return 'tidal_wave';
  if (/harpoon|trident/.test(n)) return 'harpoon_trident';
  if (/arrow|javelin|judgment|shooting star|holy shot|baptisme|shirohane/.test(n)) return 'celestial_arrow';
  if (/seven heavens|meteor squall|hearts attack/.test(n)) return 'holy_orbs';
  if (/bonhitsusen|aramitama|rosetta|talisman|satori/.test(n)) return 'sacred_seal';
  if (/hand of fate|justice kick|ice punch|oyaji|pummel|boring storm|paw|punch|knuckle|fist|mad dance/.test(n)) return 'beast_fist';
  if (/grisly wing|pandemonium|darkness wave|nightmare shock|bad message|trick or treat|masquerade/.test(n)) return 'bat_swarm';
  if (/touch of evil|hell hand|gift of darkness|rostrum|phantom pain|decay|heartbreak/.test(n)) return 'shadow_hand';
  if (/chopper|trump sword|spectral rain|ghost slash|demon disaster|shuriken|sword|slash|maru|iai|bunny blades/.test(n)) return 'reaper_scythe';
  if (/howl|symphony|musical|rock soul|dark spirits|ultrasonic|giggle|chirp|roar|lärm|larm|shout/.test(n)) return 'sonic_wave';
  if (/drill|rock|stone|pebble|gear|potato|clack/.test(n)) return 'drill_boulder';
  if (/claw|nail|scratch|fang|rend|scissors|rake|lariat|pecker|gaken|tail blade|strike/.test(n) && motion === 'melee') {
    return variant === 'slash' ? 'claw_slash' : 'beast_fist';
  }
  if (/eye|beam|ray|laser|cannon|blaster|heat|divert/.test(n)) {
    return 'beam';
  }

  // Fallback by motion & element
  if (motion === 'melee') {
    if (element === 'filth') return 'beast_fist';
    return variant === 'slash' ? 'claw_slash' : 'beast_fist';
  }
  if (element === 'filth') return 'poop_splat';
  switch (variant) {
    case 'bolt':
      return 'thunder_strike';
    case 'ice':
      return 'diamond_storm';
    case 'leaf':
      return 'needle_rain';
    case 'holy':
      return 'sacred_seal';
    case 'dark':
      return 'dragon_fireball';
    case 'missile':
      return 'twin_missiles';
    case 'filth':
      return 'poop_splat';
    case 'beam':
      return 'beam';
    case 'fireball':
    default:
      return element === 'ice' ? 'diamond_storm' : 'dragon_fireball';
  }
}

function pickRangedVariant(element: AttackElement, moveName: string, soundType?: string): AttackVfxVariant {
  if (BEAM_MOVE_REGEX.test(moveName)) {
    return 'beam';
  }
  if (soundType === 'laser' && (element === 'holy' || element === 'weapon' || element === 'fire' || element === 'neutral')) {
    return 'beam';
  }
  switch (element) {
    case 'fire':
      return 'fireball';
    case 'ice':
      return 'ice';
    case 'air':
      return 'bolt';
    case 'nature':
      return 'leaf';
    case 'holy':
      return 'holy';
    case 'dark':
      return 'dark';
    case 'weapon':
      return 'missile';
    case 'filth':
      return 'filth';
    case 'hand':
    case 'neutral':
    default:
      return soundType === 'laser' ? 'beam' : 'fireball';
  }
}

export function getBasicAttackVisual(
  element: AttackElement = 'neutral',
  species?: DigimonSpecies
): AttackVisualSpec {
  const palette = ELEMENT_VISUAL_PALETTE[element] || ELEMENT_VISUAL_PALETTE.neutral;
  const sigName = species?.signatureMove?.name || '';
  const speciesHint = `${species?.type || ''} ${sigName}`.toLowerCase();
  const isSlash = species?.id
    ? hasClawPhysicalVfx(species.id)
    : element === 'weapon' ||
      element === 'dark' ||
      element === 'nature' ||
      SLASH_MOVE_REGEX.test(speciesHint) ||
      /dramon|greymon|garurumon|leomon|bird|eagle|hawk|insect|kabuterimon|kuwagamon|knight|ninja/i.test(
        species?.name || ''
      );

  const physColors = species?.id
    ? getPhysicalVfxForSpecies(species.id, species.colorTheme)
    : undefined;

  return {
    motion: 'melee',
    element,
    variant: isSlash ? 'slash' : 'punch',
    colorHex: physColors?.colorHex || palette.colorHex,
    glowHex: physColors?.glowHex || palette.glowHex,
    signatureStyle: isSlash ? 'claw_slash' : 'beast_fist',
    speciesId: species?.id,
  };
}

export function getRangedVolleyVisual(
  element: AttackElement = 'neutral',
  moveName = 'Energy Shot'
): AttackVisualSpec {
  const palette = ELEMENT_VISUAL_PALETTE[element] || ELEMENT_VISUAL_PALETTE.neutral;
  const variant = pickRangedVariant(element, moveName, 'blast');
  return {
    motion: 'ranged',
    element,
    variant,
    colorHex: palette.colorHex,
    glowHex: palette.glowHex,
    signatureStyle: inferSignatureStyleFromMove(moveName, element, 'ranged', variant),
  };
}

export function classifyAttackVisual(
  move?: {
    name: string;
    type?: AttackMove['type'];
    element?: AttackElement;
    soundType?: AttackMove['soundType'];
  },
  species?: DigimonSpecies
): AttackVisualSpec {
  if (!move) {
    return getBasicAttackVisual(getSpeciesElementType(species), species);
  }

  const element = move.element || mapMoveTypeToElement({ type: move.type || 'physical', element: move.element }, species);
  const palette = ELEMENT_VISUAL_PALETTE[element] || ELEMENT_VISUAL_PALETTE.neutral;
  const name = move.name || '';
  const soundType = move.soundType || 'blast';

  // Check if this is the Digimon's canonical signature move override
  const isSignatureMove =
    species?.id &&
    species.signatureMove?.name &&
    species.signatureMove.name.toLowerCase() === name.toLowerCase();
  const speciesOverride = isSignatureMove && species?.id ? SPECIES_SIGNATURE_OVERRIDES[species.id] : undefined;

  let motion: AttackMotionKind;
  if (speciesOverride?.motion) {
    motion = speciesOverride.motion;
  } else if (soundType === 'punch') {
    const isExplicitMeleeStrike = /knuckle|punch|fist|claw|jab|kick|headbutt|tackle|bite|paw|chop|slam|smash|hammer/i.test(
      name
    );
    motion = !isExplicitMeleeStrike && PURE_PROJECTILE_REGEX.test(name) ? 'ranged' : 'melee';
  } else {
    const looksMelee = MELEE_MOVE_REGEX.test(name) && !RANGED_MOVE_REGEX.test(name);
    motion = looksMelee ? 'melee' : 'ranged';
  }

  const isPhysicalSlash =
    motion === 'melee' &&
    (species?.id && !isSignatureMove
      ? hasClawPhysicalVfx(species.id)
      : SLASH_MOVE_REGEX.test(name) || element === 'weapon');

  const variant: AttackVfxVariant =
    speciesOverride?.variant ||
    (motion === 'melee'
      ? isPhysicalSlash
        ? 'slash'
        : 'punch'
      : pickRangedVariant(element, name, soundType));

  const physColors =
    motion === 'melee' && !isSignatureMove && species?.id
      ? getPhysicalVfxForSpecies(species.id, species.colorTheme)
      : undefined;

  const colorHex = speciesOverride?.colorHex || physColors?.colorHex || palette.colorHex;
  const glowHex = speciesOverride?.glowHex || physColors?.glowHex || palette.glowHex;
  const signatureStyle =
    speciesOverride?.signatureStyle ||
    inferSignatureStyleFromMove(name, element, motion, variant);

  return {
    motion,
    element,
    variant,
    colorHex,
    glowHex,
    accentHex: speciesOverride?.accentHex,
    signatureStyle,
    speciesId: species?.id,
  };
}


