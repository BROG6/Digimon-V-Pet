import {
  DigimonSpecies,
  DigimonStage,
  LegacySparkState,
  PetState,
} from '../types/digimon';
import { computeTamerRankProgress } from './tamerRank';
import meadowBgImg from '../assets/images/food_catch_meadow_bg_1797706064788.jpg';
import forestBgImg from '../assets/images/lcd_file_forest_bg_1797706864364.jpg';
import desertBgImg from '../assets/images/lcd_sunburst_desert_bg_1797706865640.jpg';
import frozenPeaksBgImg from '../assets/images/lcd_frozen_peaks_bg_1797706867678.jpg';
import cyberCityBgImg from '../assets/images/lcd_cyber_city_bg_1797706867965.jpg';
import volcanicCanyonBgImg from '../assets/images/lcd_volcanic_canyon_bg_1797706867224.jpg';
import sakuraVillageBgImg from '../assets/images/lcd_sakura_village_bg_1797706868772.jpg';
import digitalLakeBgImg from '../assets/images/digital_lake_fishing_bg_1797706065916.jpg';
import ancientRuinsBgImg from '../assets/images/ancient_ruins_dig_bg_1797706065613.jpg';
import sparringDojoBgImg from '../assets/images/sparring_dojo_bg_1797706063510.jpg';
import colorBrickBgImg from '../assets/images/lcd_color_brick_default_1797708404999.jpg';
import pendulumColorBgImg from '../assets/images/lcd_pendulum_color_bg_1797708406836.jpg';
import adventureRiverBgImg from '../assets/images/lcd_adventure_river_bg_1797708408718.jpg';
import adventureCampBgImg from '../assets/images/lcd_adventure_camp_bg_1797708408317.jpg';
import adventureBeachBgImg from '../assets/images/lcd_adventure_beach_bg_1797723216560.jpg';
import adventureSavannaBgImg from '../assets/images/lcd_adventure_savanna_bg_1797723216491.jpg';
import adventureMountainBgImg from '../assets/images/lcd_adventure_mountain_bg_1797723218255.jpg';
import adventureOdaibaBgImg from '../assets/images/lcd_adventure_odaiba_bg_1797723217427.jpg';
import type { LcdAmbienceKind } from './lcdAmbience';

export function resolveInheritedMoveId(pet: PetState, species?: DigimonSpecies): string | null {
  const equipped = (pet.equippedAttackIds || []).filter(Boolean);
  if (equipped.length > 0) return equipped[0];
  const learned = (pet.learnedAttackIds || []).filter(Boolean);
  if (learned.length > 0) return learned[0];
  if (species?.signatureMove?.name) {
    return null;
  }
  return null;
}

export function getLegacyStageBonus(stage: DigimonStage, battlesWon: number): {
  statIncrement: number;
  expIncrement: number;
  hatchExpGrant: number;
  qualifies: boolean;
} {
  if (stage === 'mega') {
    return { statIncrement: 6, expIncrement: 10, hatchExpGrant: 220, qualifies: true };
  }
  if (stage === 'ultimate') {
    return { statIncrement: 4, expIncrement: 7, hatchExpGrant: 120, qualifies: true };
  }
  if (stage === 'champion' || battlesWon >= 10) {
    return { statIncrement: 2, expIncrement: 5, hatchExpGrant: 60, qualifies: true };
  }
  return { statIncrement: 0, expIncrement: 0, hatchExpGrant: 0, qualifies: false };
}

export function buildNextLegacySparks(
  prevPet: PetState,
  prevSpecies?: DigimonSpecies
): {
  legacySparks: LegacySparkState;
  hatchExpGrant: number;
} {
  const prevLegacy = prevPet.companionSystems?.legacySparks;
  const prevGen = Math.max(1, prevLegacy?.generation ?? 1);
  const stage = prevPet.stage;
  const wins = Math.max(prevPet.battlesWon ?? 0, prevPet.lifetimeBattlesWon ?? 0);
  const reward = getLegacyStageBonus(stage, wins);

  if (!reward.qualifies) {
    // Carry over existing earned legacy bonus even if resetting an early stage
    if (prevLegacy) {
      return {
        legacySparks: { ...prevLegacy },
        hatchExpGrant: prevLegacy.bonusStatPct > 0 ? 40 : 0,
      };
    }
    return {
      legacySparks: {
        generation: prevGen,
        inheritedMoveId: null,
        bonusStatPct: 0,
        bonusExpPct: 0,
      },
      hatchExpGrant: 0,
    };
  }

  const nextStatPct = Math.min(20, (prevLegacy?.bonusStatPct ?? 0) + reward.statIncrement);
  const nextExpPct = Math.min(30, (prevLegacy?.bonusExpPct ?? 0) + reward.expIncrement);
  const inheritedMoveId = resolveInheritedMoveId(prevPet, prevSpecies);

  return {
    legacySparks: {
      generation: prevGen + 1,
      inheritedMoveId,
      bonusStatPct: nextStatPct,
      bonusExpPct: nextExpPct,
      lastLegacyName: prevPet.nickname || prevSpecies?.name || 'Partner',
      lastLegacyStage: stage,
    },
    hatchExpGrant: reward.hatchExpGrant,
  };
}

export function getLegacyBonusStatPct(pet?: Pick<PetState, 'companionSystems'>): number {
  return Math.max(0, Math.min(20, pet?.companionSystems?.legacySparks?.bonusStatPct ?? 0));
}

export function getLegacyBonusExpMult(pet?: Pick<PetState, 'companionSystems'>): number {
  const pct = Math.max(0, Math.min(30, pet?.companionSystems?.legacySparks?.bonusExpPct ?? 0));
  return 1 + pct / 100;
}

export interface DigiviceShellThemeSpec {
  id: string;
  name: string;
  shortName: string;
  colorHex: string;
  prestige: boolean;
  unlockHint: string;
  checkUnlocked: (pet: PetState) => boolean;
}

export const DIGIVICE_SHELL_SPECS: DigiviceShellThemeSpec[] = [
  {
    id: 'brick-red',
    name: 'Red Brick (Original 1997)',
    shortName: 'Red Brick',
    colorHex: '#9e2a2b',
    prestige: false,
    unlockHint: 'Starter Shell',
    checkUnlocked: () => true,
  },
  {
    id: 'brick-brown',
    name: 'Brown Brick (Ver.1)',
    shortName: 'Brown Brick',
    colorHex: '#78350f',
    prestige: false,
    unlockHint: 'Starter Shell',
    checkUnlocked: () => true,
  },
  {
    id: 'smoke-grey',
    name: 'Smoke Grey (Ver.2)',
    shortName: 'Smoke Grey',
    colorHex: '#475569',
    prestige: false,
    unlockHint: 'Starter Shell',
    checkUnlocked: () => true,
  },
  {
    id: 'cyber-yellow',
    name: 'Cyber Yellow (Ver.3)',
    shortName: 'Cyber Yellow',
    colorHex: '#d97706',
    prestige: false,
    unlockHint: 'Starter Shell',
    checkUnlocked: () => true,
  },
  {
    id: 'bone-white',
    name: 'D-1 Arctic White (Ver.4)',
    shortName: 'Arctic White',
    colorHex: '#f1f5f9',
    prestige: false,
    unlockHint: 'Starter Shell',
    checkUnlocked: () => true,
  },
  {
    id: 'forest-green',
    name: 'Clear Forest Green (Ver.5)',
    shortName: 'Forest Green',
    colorHex: '#059669',
    prestige: false,
    unlockHint: 'Starter Shell',
    checkUnlocked: () => true,
  },
  {
    id: 'cobalt-blue',
    name: 'Cobalt Blue (25th Special)',
    shortName: 'Cobalt Blue',
    colorHex: '#1d4ed8',
    prestige: false,
    unlockHint: 'Starter Shell',
    checkUnlocked: () => true,
  },
  {
    id: 'royal-gold',
    name: 'Royal Gold (Anniversary)',
    shortName: 'Royal Gold',
    colorHex: '#b45309',
    prestige: false,
    unlockHint: 'Starter Shell',
    checkUnlocked: () => true,
  },
  // 4 Unlockable Prestige Shells
  {
    id: 'sovereign-gold',
    name: 'Sovereign Crest Gold',
    shortName: 'Sovereign Gold',
    colorHex: '#eab308',
    prestige: true,
    unlockHint: 'Win a Grand Prix Title OR Reach Tamer Rank 4',
    checkUnlocked: (pet) =>
      (pet.companionSystems?.grandPrixTitlesWon ?? 0) >= 1 ||
      computeTamerRankProgress(pet).rank >= 4,
  },
  {
    id: 'crimson-x',
    name: 'Crimson-X Overclock',
    shortName: 'Crimson-X',
    colorHex: '#be123c',
    prestige: true,
    unlockHint: 'Clear a Weekly Raid OR Clear an Elemental Trial',
    checkUnlocked: (pet) =>
      (pet.companionSystems?.weeklyRaid?.clears ?? 0) >= 1 ||
      (pet.companionSystems?.trialsCleared ?? 0) >= 1,
  },
  {
    id: 'dark-obsidian',
    name: 'Dark Area Obsidian',
    shortName: 'Dark Obsidian',
    colorHex: '#1e1b4b',
    prestige: true,
    unlockHint: 'Reach Infinity Spire Floor 5 OR 15 Battle Wins',
    checkUnlocked: (pet) =>
      (pet.companionSystems?.spireRecord?.bestFloor ?? 0) >= 5 ||
      Math.max(pet.lifetimeBattlesWon ?? 0, pet.battlesWon ?? 0) >= 15,
  },
  {
    id: 'holo-prism',
    name: 'Holo-Prism Chrome',
    shortName: 'Holo Prism',
    colorHex: '#06b6d4',
    prestige: true,
    unlockHint: 'Raise a Mega OR Reach Legacy Gen 2+',
    checkUnlocked: (pet) =>
      pet.stage === 'mega' ||
      (pet.companionSystems?.legacySparks?.generation ?? 1) >= 2 ||
      (pet.unlockedSpeciesIds?.length ?? 0) >= 14,
  },
];

export type LcdThemeId =
  | 'dm-color-brick'
  | 'dm-pendulum-color'
  | 'dm-1997'
  | 'dm-pendulum'
  | 'dm-d2-sky'
  | 'dm-d3-matrix'
  | 'dm-d-ark'
  | 'adventure-river'
  | 'adventure-camp'
  | 'adventure-beach'
  | 'adventure-savanna'
  | 'adventure-mountain'
  | 'adventure-odaiba'
  | 'classic'
  | 'ancient-forest'
  | 'digital-lake'
  | 'amber-tamer'
  | 'training-dojo'
  | 'ancient-ruins'
  | 'frozen-peaks'
  | 'cobalt-d3'
  | 'sakura-garden'
  | 'crimson-burst';

export type LcdThemeCategory = 'classic' | 'adventure' | 'hd';

export interface LcdBiomeBonus {
  label: string;
  shortTag: string;
  preferredAttributes?: string[];
  trainingBonusPct?: number;
  energyRestPct?: number;
  happinessBonus?: number;
}

export interface LcdThemeProgress {
  current: number;
  target: number;
  pct: number;
  label: string;
}

export interface LcdThemeSpec {
  id: LcdThemeId;
  category: LcdThemeCategory;
  classicVariant?: 'dm-1997' | 'dm-pendulum' | 'dm-d2-sky' | 'dm-d3-matrix' | 'dm-d-ark';
  name: string;
  description: string;
  previewHex: string;
  recommendedShellId?: string;
  ambienceKind?: LcdAmbienceKind;
  linkedMiniGame?: 'fishing' | 'dataDash' | 'rhythm' | 'firewall';
  biomeBonus?: LcdBiomeBonus;
  bgImage?: string;
  dayBgClass: string;
  nightBgClass: string;
  dayScrimClass?: string;
  nightScrimClass?: string;
  lightTextOnDay?: boolean;
  isMonochromePixel?: boolean;
  screenToneClass: string;
  ambientEffect?: 'snow' | 'petals' | 'embers' | 'fireflies' | 'none';
  propKind?: 'meadow' | 'forest' | 'water' | 'campfire' | 'savanna' | 'cyber' | 'odaiba' | 'volcano' | 'none';
  unlockHint: string;
  checkUnlocked: (pet: PetState) => boolean;
}

export const DEFAULT_LCD_THEME_ID: LcdThemeId = 'dm-color-brick';

export const LCD_THEME_SPECS: LcdThemeSpec[] = [
  // Default Newer Color & Classic Original Digivice LCDs (ALL 7 Starter Unlocked)
  {
    id: 'dm-color-brick',
    category: 'classic',
    name: 'Color Brick (25th LCD)',
    description: 'Muted olive-sage printed meadow inspired by the newer Brick Color.',
    previewHex: '#7d8c5d',
    recommendedShellId: 'brick-red',
    ambienceKind: 'meadow',
    propKind: 'meadow',
    biomeBonus: { label: 'Home Meadow: +1 Happiness spark', shortTag: '+Happy', happinessBonus: 1 },
    bgImage: colorBrickBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#9eb4b0] via-[#b8c6be] 42% to-[#6e7d4a]',
    nightBgClass: 'bg-gradient-to-b from-[#1e293b] via-[#273830] 45% to-[#1a2414]',
    dayScrimClass: 'bg-gradient-to-b from-white/15 via-transparent 42% to-black/10',
    nightScrimClass: 'bg-gradient-to-b from-slate-950/65 via-slate-950/45 to-emerald-950/60',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Default Brick Color LCD',
    checkUnlocked: () => true,
  },
  {
    id: 'dm-pendulum-color',
    category: 'classic',
    name: 'Pendulum Color LCD',
    description: 'Crisp plateau ridge & dusty sage plain matching Pendulum Color.',
    previewHex: '#8ea292',
    recommendedShellId: 'forest-green',
    ambienceKind: 'wind',
    propKind: 'meadow',
    biomeBonus: { label: 'Plateau Drills: +5% Training Bits', shortTag: '+5% Train', trainingBonusPct: 5 },
    bgImage: pendulumColorBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#a5bad6] via-[#bdd0e6] 36% to-[#8ea292]',
    nightBgClass: 'bg-gradient-to-b from-[#0f172a] via-[#1e293b] 42% to-[#1b2e26]',
    dayScrimClass: 'bg-gradient-to-b from-white/15 via-transparent 38% to-black/10',
    nightScrimClass: 'bg-gradient-to-b from-slate-950/65 via-slate-950/45 to-emerald-950/65',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Default Pendulum LCD',
    checkUnlocked: () => true,
  },
  {
    id: 'dm-1997',
    category: 'classic',
    classicVariant: 'dm-1997',
    name: '1997 V-Pet Ver.1',
    description: 'Original olive-green monochrome dot LCD from 1997.',
    previewHex: '#84cc16',
    recommendedShellId: 'brick-brown',
    ambienceKind: 'none',
    propKind: 'none',
    dayBgClass: 'bg-gradient-to-b from-[#c7dc8f] via-[#b8d07c] 58% to-[#9bb55f]',
    nightBgClass: 'bg-gradient-to-b from-[#1a2e05] via-[#365314] 58% to-[#1a2e05]',
    isMonochromePixel: true,
    lightTextOnDay: false,
    screenToneClass: 'sepia-[.18] contrast-110',
    ambientEffect: 'none',
    unlockHint: 'Original LCD',
    checkUnlocked: () => true,
  },
  {
    id: 'dm-pendulum',
    category: 'classic',
    classicVariant: 'dm-pendulum',
    name: '1998 Pendulum Grey',
    description: 'Silver-pewter dot grid LCD with crisp twin mountain peaks.',
    previewHex: '#94a3b8',
    recommendedShellId: 'smoke-grey',
    ambienceKind: 'none',
    propKind: 'none',
    dayBgClass: 'bg-gradient-to-b from-[#e2e8f0] via-[#cbd5e1] 58% to-[#94a3b8]',
    nightBgClass: 'bg-gradient-to-b from-[#0f172a] via-[#1e293b] 58% to-[#020617]',
    isMonochromePixel: true,
    lightTextOnDay: false,
    screenToneClass: 'contrast-105',
    ambientEffect: 'none',
    unlockHint: 'Original LCD',
    checkUnlocked: () => true,
  },
  {
    id: 'dm-d2-sky',
    category: 'classic',
    classicVariant: 'dm-d2-sky',
    name: '1999 D-2 Seafoam',
    description: 'Pale mint-teal backlit pocket LCD with pixel ocean waves.',
    previewHex: '#2dd4bf',
    recommendedShellId: 'cobalt-blue',
    ambienceKind: 'water',
    propKind: 'none',
    dayBgClass: 'bg-gradient-to-b from-[#ccfbf1] via-[#99f6e4] 56% to-[#5eead4]',
    nightBgClass: 'bg-gradient-to-b from-[#042f2e] via-[#134e4a] 58% to-[#022c22]',
    isMonochromePixel: true,
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Original LCD',
    checkUnlocked: () => true,
  },
  {
    id: 'dm-d3-matrix',
    category: 'classic',
    classicVariant: 'dm-d3-matrix',
    name: '2000 D-3 Amber',
    description: 'Retro golden-amber digital matrix grid & twin cyber towers.',
    previewHex: '#f59e0b',
    recommendedShellId: 'cyber-yellow',
    ambienceKind: 'cyber',
    propKind: 'none',
    dayBgClass: 'bg-gradient-to-b from-[#fef3c7] via-[#fde68a] 56% to-[#fcd34d]',
    nightBgClass: 'bg-gradient-to-b from-[#291509] via-[#451a03] 58% to-[#1c1917]',
    isMonochromePixel: true,
    lightTextOnDay: false,
    screenToneClass: 'sepia-[.12]',
    ambientEffect: 'none',
    unlockHint: 'Original LCD',
    checkUnlocked: () => true,
  },
  {
    id: 'dm-d-ark',
    category: 'classic',
    classicVariant: 'dm-d-ark',
    name: '2001 D-Ark Slate',
    description: 'Cool slate-blue handheld LCD with shrine & city silhouettes.',
    previewHex: '#64748b',
    recommendedShellId: 'bone-white',
    ambienceKind: 'wind',
    propKind: 'none',
    dayBgClass: 'bg-gradient-to-b from-[#dbeafe] via-[#cbd5e1] 56% to-[#94a3b8]',
    nightBgClass: 'bg-gradient-to-b from-[#020617] via-[#1e293b] 58% to-[#0f172a]',
    isMonochromePixel: true,
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Original LCD',
    checkUnlocked: () => true,
  },

  // 6 Adventure 25th Color Evolution Style LCDs (Unlockable)
  {
    id: 'adventure-river',
    category: 'adventure',
    name: 'Adventure Riverbank',
    description: 'Classic 16-bit riverside dirt trail, bench & wooded hills.',
    previewHex: '#d6be86',
    recommendedShellId: 'bone-white',
    ambienceKind: 'water',
    propKind: 'water',
    linkedMiniGame: 'fishing',
    biomeBonus: { label: 'Vaccine Turf: Calm waters (+Happy)', shortTag: 'Vaccine +Happy', preferredAttributes: ['vaccine'], happinessBonus: 2 },
    bgImage: adventureRiverBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#bae6fd] via-[#5c7c99] 48% to-[#d6be86]',
    nightBgClass: 'bg-gradient-to-b from-[#0f172a] via-[#1e3a5f] 48% to-[#5c4e32]',
    dayScrimClass: 'bg-gradient-to-b from-sky-50/25 via-transparent 42% to-stone-950/15',
    nightScrimClass: 'bg-gradient-to-b from-slate-950/65 via-indigo-950/45 to-slate-950/65',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Win 1 Battle OR Complete 2 Training Sessions',
    checkUnlocked: (pet) =>
      Math.max(pet.lifetimeBattlesWon ?? 0, pet.battlesWon ?? 0) >= 1 ||
      pet.trainingCount >= 2,
  },
  {
    id: 'adventure-camp',
    category: 'adventure',
    name: 'Adventure Summer Camp',
    description: 'Nostalgic cabin clearing, utility poles & blue mountain ridge.',
    previewHex: '#92b36a',
    recommendedShellId: 'cobalt-blue',
    ambienceKind: 'campfire',
    propKind: 'campfire',
    biomeBonus: { label: 'Campfire Rest: Cozy sleep (+Rest)', shortTag: '+Rest', energyRestPct: 10 },
    bgImage: adventureCampBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#93c5fd] via-[#4f7d47] 48% to-[#c9b47a]',
    nightBgClass: 'bg-gradient-to-b from-[#0f172a] via-[#1b3a24] 48% to-[#4a4228]',
    dayScrimClass: 'bg-gradient-to-b from-sky-50/25 via-transparent 42% to-stone-950/15',
    nightScrimClass: 'bg-gradient-to-b from-slate-950/65 via-emerald-950/45 to-slate-950/65',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Claim 1 Farm Expedition OR Reach 120 Bond Score',
    checkUnlocked: (pet) =>
      (pet.companionSystems?.totalFarmClaims ?? 0) >= 1 ||
      (pet.tamerProfile?.bondScore ?? 0) >= 120,
  },
  {
    id: 'adventure-beach',
    category: 'adventure',
    name: 'File Island Beach',
    description: 'Sunny golden sand, turquoise surf & palm island headland.',
    previewHex: '#38bdf8',
    recommendedShellId: 'cobalt-blue',
    ambienceKind: 'water',
    propKind: 'water',
    linkedMiniGame: 'fishing',
    biomeBonus: { label: 'Sea Breeze: Vaccine +2 Happiness', shortTag: 'Vaccine +Happy', preferredAttributes: ['vaccine'], happinessBonus: 2 },
    bgImage: adventureBeachBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#7dd3fc] via-[#22d3ee] 48% to-[#f3d893]',
    nightBgClass: 'bg-gradient-to-b from-[#082f49] via-[#164e63] 48% to-[#5c4f31]',
    dayScrimClass: 'bg-gradient-to-b from-sky-50/25 via-transparent 42% to-stone-950/10',
    nightScrimClass: 'bg-gradient-to-b from-slate-950/65 via-cyan-950/45 to-slate-950/65',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Catch 1 Fish OR Reach 150 Bond Score',
    checkUnlocked: (pet) =>
      (pet.companionSystems?.fishingRecord?.totalCatches ?? 0) >= 1 ||
      (pet.tamerProfile?.bondScore ?? 0) >= 150,
  },
  {
    id: 'adventure-savanna',
    category: 'adventure',
    name: 'Gear Savanna',
    description: 'Half-buried giant cogwheel ruins across dry golden hills.',
    previewHex: '#d4a359',
    recommendedShellId: 'royal-gold',
    ambienceKind: 'desert',
    propKind: 'savanna',
    linkedMiniGame: 'dataDash',
    biomeBonus: { label: 'Data Turf: +6% Training Bits', shortTag: 'Data +Train', preferredAttributes: ['data'], trainingBonusPct: 6 },
    bgImage: adventureSavannaBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#fef08a] via-[#d4a359] 48% to-[#a16207]',
    nightBgClass: 'bg-gradient-to-b from-[#1e1b4b] via-[#451a03] 48% to-[#292524]',
    dayScrimClass: 'bg-gradient-to-b from-amber-50/25 via-transparent 40% to-stone-950/15',
    nightScrimClass: 'bg-gradient-to-b from-slate-950/65 via-amber-950/45 to-slate-950/65',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Complete 4 Training Sessions OR Run Data Dash once',
    checkUnlocked: (pet) =>
      pet.trainingCount >= 4 ||
      (pet.companionSystems?.mastery?.dataDashRuns ?? 0) >= 1,
  },
  {
    id: 'adventure-mountain',
    category: 'adventure',
    name: 'Infinity Mountain',
    description: 'Cracked summit stone trail above drifting clouds & obelisk peak.',
    previewHex: '#818cf8',
    recommendedShellId: 'smoke-grey',
    ambienceKind: 'wind',
    propKind: 'none',
    linkedMiniGame: 'firewall',
    biomeBonus: { label: 'High Altitude: +8% Training Bits', shortTag: '+8% Train', trainingBonusPct: 8 },
    bgImage: adventureMountainBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#c7d2fe] via-[#6366f1] 48% to-[#64748b]',
    nightBgClass: 'bg-gradient-to-b from-[#0f172a] via-[#1e1b4b] 48% to-[#1e293b]',
    dayScrimClass: 'bg-gradient-to-b from-indigo-50/25 via-transparent 42% to-slate-950/15',
    nightScrimClass: 'bg-gradient-to-b from-slate-950/65 via-indigo-950/45 to-slate-950/65',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'snow',
    unlockHint: 'Win 4 Battles OR Reach Champion Stage',
    checkUnlocked: (pet) =>
      Math.max(pet.lifetimeBattlesWon ?? 0, pet.battlesWon ?? 0) >= 4 ||
      pet.stage === 'champion' ||
      pet.stage === 'ultimate' ||
      pet.stage === 'mega',
  },
  {
    id: 'adventure-odaiba',
    category: 'adventure',
    name: 'Odaiba Sunset Bridge',
    description: 'Bayside promenade overlooking the iconic bridge at dusk.',
    previewHex: '#fb923c',
    recommendedShellId: 'bone-white',
    ambienceKind: 'water',
    propKind: 'odaiba',
    linkedMiniGame: 'rhythm',
    biomeBonus: { label: 'Golden Hour: +2 Happiness spark', shortTag: '+2 Happy', happinessBonus: 2 },
    bgImage: adventureOdaibaBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#fdba74] via-[#fb7185] 48% to-[#94a3b8]',
    nightBgClass: 'bg-gradient-to-b from-[#1e1b4b] via-[#4c1d95] 48% to-[#334155]',
    dayScrimClass: 'bg-gradient-to-b from-amber-50/25 via-transparent 42% to-slate-950/15',
    nightScrimClass: 'bg-gradient-to-b from-slate-950/65 via-indigo-950/45 to-slate-950/65',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Reach Tamer Rank 2 OR Reach 200 Bond Score',
    checkUnlocked: (pet) =>
      computeTamerRankProgress(pet).rank >= 2 ||
      (pet.tamerProfile?.bondScore ?? 0) >= 200,
  },

  // 10 HD Pixel Landscapes (2 Starter Unlocked, 8 Unlockable)
  {
    id: 'classic',
    category: 'hd',
    name: 'File Island Meadow',
    description: 'Sunlit HD pixel meadow with rolling green hills & blue sky.',
    previewHex: '#38bdf8',
    recommendedShellId: 'brick-red',
    ambienceKind: 'meadow',
    propKind: 'meadow',
    biomeBonus: { label: 'Vaccine Turf: +1 Happiness spark', shortTag: 'Vaccine +Happy', preferredAttributes: ['vaccine'], happinessBonus: 1 },
    bgImage: meadowBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#38bdf8] via-[#7dd3fc] 55% to-[#16a34a]',
    nightBgClass: 'bg-gradient-to-b from-[#0b1120] via-[#1e1b4b] 58% to-[#064e3b]',
    dayScrimClass: 'bg-gradient-to-b from-sky-50/40 via-transparent 38% to-emerald-950/25',
    nightScrimClass: 'bg-gradient-to-b from-indigo-950/65 via-slate-950/45 to-emerald-950/65',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Starter HD Scene',
    checkUnlocked: () => true,
  },
  {
    id: 'ancient-forest',
    category: 'hd',
    name: 'Ancient Digi-Forest',
    description: 'Mossy oak canopy with sunbeams and a leafy clearing.',
    previewHex: '#15803d',
    recommendedShellId: 'forest-green',
    ambienceKind: 'forest',
    propKind: 'forest',
    biomeBonus: { label: 'Forest Canopy: +10% Rest Recovery', shortTag: '+Rest', energyRestPct: 10 },
    bgImage: forestBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#166534] via-[#22c55e] 55% to-[#14532d]',
    nightBgClass: 'bg-gradient-to-b from-[#052e16] via-[#064e3b] 58% to-[#022c22]',
    dayScrimClass: 'bg-gradient-to-b from-emerald-950/45 via-transparent 42% to-emerald-950/55',
    nightScrimClass: 'bg-gradient-to-b from-slate-950/70 via-emerald-950/55 to-slate-950/75',
    lightTextOnDay: true,
    screenToneClass: '',
    ambientEffect: 'fireflies',
    unlockHint: 'Starter HD Scene',
    checkUnlocked: () => true,
  },
  {
    id: 'digital-lake',
    category: 'hd',
    name: 'Digital Lake',
    description: 'Peaceful pixel shoreline overlooking glistening mountain waters.',
    previewHex: '#0ea5e9',
    recommendedShellId: 'cobalt-blue',
    ambienceKind: 'water',
    propKind: 'water',
    linkedMiniGame: 'fishing',
    biomeBonus: { label: 'Lakeside Calm: +2 Happiness spark', shortTag: '+2 Happy', happinessBonus: 2 },
    bgImage: digitalLakeBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#0ea5e9] via-[#7dd3fc] 56% to-[#0f766e]',
    nightBgClass: 'bg-gradient-to-b from-[#082f49] via-[#1e1b4b] 58% to-[#042f2e]',
    dayScrimClass: 'bg-gradient-to-b from-sky-100/35 via-transparent 38% to-slate-950/35',
    nightScrimClass: 'bg-gradient-to-b from-slate-950/65 via-sky-950/45 to-slate-950/70',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Catch 3 Fish OR Claim 1 Farm Expedition',
    checkUnlocked: (pet) =>
      (pet.companionSystems?.fishingRecord?.totalCatches ?? 0) >= 3 ||
      (pet.companionSystems?.totalFarmClaims ?? 0) >= 1,
  },
  {
    id: 'amber-tamer',
    category: 'hd',
    name: 'Sunburst Desert',
    description: 'Golden sand dunes, sandstone mesas & distant pyramid ruins.',
    previewHex: '#f59e0b',
    recommendedShellId: 'cyber-yellow',
    ambienceKind: 'desert',
    propKind: 'savanna',
    biomeBonus: { label: 'Dune Heat: +6% Training Bits', shortTag: '+6% Train', trainingBonusPct: 6 },
    bgImage: desertBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#38bdf8] via-[#fbbf24] 56% to-[#9a3412]',
    nightBgClass: 'bg-gradient-to-b from-[#1e1b4b] via-[#451a03] 58% to-[#1c1917]',
    dayScrimClass: 'bg-gradient-to-b from-sky-100/25 via-transparent 45% to-amber-950/25',
    nightScrimClass: 'bg-gradient-to-b from-indigo-950/70 via-slate-950/50 to-amber-950/70',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Complete 3 Training Sessions OR Win 3 Battles',
    checkUnlocked: (pet) =>
      pet.trainingCount >= 3 ||
      Math.max(pet.lifetimeBattlesWon ?? 0, pet.battlesWon ?? 0) >= 3,
  },
  {
    id: 'training-dojo',
    category: 'hd',
    name: 'Sparring Dojo',
    description: 'Classic wooden training courtyard built for rising partners.',
    previewHex: '#b45309',
    recommendedShellId: 'brick-brown',
    ambienceKind: 'wind',
    propKind: 'none',
    biomeBonus: { label: 'Dojo Focus: +10% Training Bits', shortTag: '+10% Train', trainingBonusPct: 10 },
    bgImage: sparringDojoBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#78350f] via-[#b45309] 55% to-[#451a03]',
    nightBgClass: 'bg-gradient-to-b from-[#1c1917] via-[#3f200d] 58% to-[#0c0a09]',
    dayScrimClass: 'bg-gradient-to-b from-stone-950/45 via-transparent 40% to-stone-950/55',
    nightScrimClass: 'bg-gradient-to-b from-black/65 via-amber-950/45 to-black/70',
    lightTextOnDay: true,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Complete 5 Training Sessions OR Win 5 Battles',
    checkUnlocked: (pet) =>
      pet.trainingCount >= 5 ||
      Math.max(pet.lifetimeBattlesWon ?? 0, pet.battlesWon ?? 0) >= 5,
  },
  {
    id: 'ancient-ruins',
    category: 'hd',
    name: 'Ancient Ruins',
    description: 'Sun-drenched carved temple stones buried in forgotten moss.',
    previewHex: '#d97706',
    recommendedShellId: 'royal-gold',
    ambienceKind: 'forest',
    propKind: 'forest',
    linkedMiniGame: 'dataDash',
    biomeBonus: { label: 'Virus Turf: Ancient strength (+6% Train)', shortTag: 'Virus +Train', preferredAttributes: ['virus'], trainingBonusPct: 6 },
    bgImage: ancientRuinsBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#92400e] via-[#d97706] 55% to-[#451a03]',
    nightBgClass: 'bg-gradient-to-b from-[#1c1917] via-[#292524] 58% to-[#0c0a09]',
    dayScrimClass: 'bg-gradient-to-b from-stone-950/45 via-transparent 42% to-stone-950/55',
    nightScrimClass: 'bg-gradient-to-b from-black/65 via-stone-950/45 to-black/75',
    lightTextOnDay: true,
    screenToneClass: '',
    ambientEffect: 'fireflies',
    unlockHint: 'Claim 2 Farm Expeditions OR Run Data Dash twice',
    checkUnlocked: (pet) =>
      (pet.companionSystems?.totalFarmClaims ?? 0) >= 2 ||
      (pet.companionSystems?.mastery?.dataDashRuns ?? 0) >= 2,
  },
  {
    id: 'frozen-peaks',
    category: 'hd',
    name: 'Frozen Peaks',
    description: 'Crisp snow-capped mountain ridges & drifting pixel snow.',
    previewHex: '#7dd3fc',
    recommendedShellId: 'bone-white',
    ambienceKind: 'wind',
    propKind: 'none',
    linkedMiniGame: 'rhythm',
    biomeBonus: { label: 'Glacier Air: +8% Rest Recovery', shortTag: '+Rest', energyRestPct: 8 },
    bgImage: frozenPeaksBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#7dd3fc] via-[#e0f2fe] 58% to-[#64748b]',
    nightBgClass: 'bg-gradient-to-b from-[#0f172a] via-[#1e3a8a] 58% to-[#1e293b]',
    dayScrimClass: 'bg-gradient-to-b from-sky-100/35 via-transparent 40% to-slate-900/20',
    nightScrimClass: 'bg-gradient-to-b from-slate-950/65 via-indigo-950/45 to-slate-950/65',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'snow',
    unlockHint: 'Raise a Champion+ OR Play 3 Rhythm/Firewall runs',
    checkUnlocked: (pet) =>
      pet.stage === 'champion' ||
      pet.stage === 'ultimate' ||
      pet.stage === 'mega' ||
      (pet.companionSystems?.mastery?.rhythmBlitzRuns ?? 0) +
        (pet.companionSystems?.mastery?.firewallRuns ?? 0) >=
        3,
  },
  {
    id: 'cobalt-d3',
    category: 'hd',
    name: 'Neon Cyber City',
    description: 'Retro-futuristic digital skyline with monorail & glowing grid.',
    previewHex: '#6366f1',
    recommendedShellId: 'holo-prism',
    ambienceKind: 'cyber',
    propKind: 'cyber',
    linkedMiniGame: 'dataDash',
    biomeBonus: { label: 'Data Turf: +8% Training Bits', shortTag: 'Data +Train', preferredAttributes: ['data'], trainingBonusPct: 8 },
    bgImage: cyberCityBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#1d4ed8] via-[#4f46e5] 56% to-[#0f766e]',
    nightBgClass: 'bg-gradient-to-b from-[#020617] via-[#1e1b4b] 58% to-[#0f172a]',
    dayScrimClass: 'bg-gradient-to-b from-indigo-950/45 via-transparent 40% to-slate-950/55',
    nightScrimClass: 'bg-gradient-to-b from-slate-950/60 via-indigo-950/35 to-slate-950/65',
    lightTextOnDay: true,
    screenToneClass: '',
    ambientEffect: 'none',
    unlockHint: 'Run Data Dash 3 times OR Reach Tamer Rank 3',
    checkUnlocked: (pet) =>
      (pet.companionSystems?.mastery?.dataDashRuns ?? 0) >= 3 ||
      computeTamerRankProgress(pet).rank >= 3,
  },
  {
    id: 'sakura-garden',
    category: 'hd',
    name: 'Primary Blossom',
    description: 'Cherry blossom village meadow dusted with falling pink petals.',
    previewHex: '#f472b6',
    recommendedShellId: 'bone-white',
    ambienceKind: 'meadow',
    propKind: 'meadow',
    biomeBonus: { label: 'Spring Breeze: +3 Happiness spark', shortTag: '+3 Happy', happinessBonus: 3 },
    bgImage: sakuraVillageBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#fbcfe8] via-[#f9a8d4] 56% to-[#10b981]',
    nightBgClass: 'bg-gradient-to-b from-[#2e1065] via-[#500724] 58% to-[#064e3b]',
    dayScrimClass: 'bg-gradient-to-b from-white/30 via-transparent 42% to-emerald-950/20',
    nightScrimClass: 'bg-gradient-to-b from-indigo-950/65 via-rose-950/45 to-slate-950/65',
    lightTextOnDay: false,
    screenToneClass: '',
    ambientEffect: 'petals',
    unlockHint: 'Place 4 Furniture items OR Reach 250 Bond Score',
    checkUnlocked: (pet) =>
      (pet.placedFurniture?.length ?? 0) >= 4 ||
      (pet.tamerProfile?.bondScore ?? 0) >= 250,
  },
  {
    id: 'crimson-burst',
    category: 'hd',
    name: 'Volcanic Caldera',
    description: 'Smoking magma peak & glowing lava canyon for fierce champions.',
    previewHex: '#e11d48',
    recommendedShellId: 'crimson-x',
    ambienceKind: 'volcano',
    propKind: 'volcano',
    biomeBonus: { label: 'Virus Turf: +10% Training Bits', shortTag: 'Virus +Train', preferredAttributes: ['virus'], trainingBonusPct: 10 },
    bgImage: volcanicCanyonBgImg,
    dayBgClass: 'bg-gradient-to-b from-[#fb7185] via-[#e11d48] 56% to-[#4c0519]',
    nightBgClass: 'bg-gradient-to-b from-[#1f0610] via-[#4c0519] 58% to-[#09090b]',
    dayScrimClass: 'bg-gradient-to-b from-stone-950/45 via-transparent 42% to-stone-950/55',
    nightScrimClass: 'bg-gradient-to-b from-black/65 via-rose-950/40 to-black/70',
    lightTextOnDay: true,
    screenToneClass: '',
    ambientEffect: 'embers',
    unlockHint: 'Win 8 Battles OR Clear an Elemental Trial',
    checkUnlocked: (pet) =>
      Math.max(pet.lifetimeBattlesWon ?? 0, pet.battlesWon ?? 0) >= 8 ||
      (pet.companionSystems?.trialsCleared ?? 0) >= 1,
  },
];

export function isShellThemeUnlocked(shellId: string, pet: PetState): boolean {
  const spec = DIGIVICE_SHELL_SPECS.find((s) => s.id === shellId);
  return spec ? spec.checkUnlocked(pet) : true;
}

export function isLcdThemeUnlocked(lcdId: string, pet: PetState): boolean {
  const spec = LCD_THEME_SPECS.find((l) => l.id === lcdId);
  return spec ? spec.checkUnlocked(pet) : true;
}

export function getActiveShellThemeId(pet?: Pick<PetState, 'companionSystems'>): string {
  return pet?.companionSystems?.shellThemeId || 'brick-red';
}

export function getActiveLcdThemeSpec(pet?: PetState): LcdThemeSpec {
  const fallback =
    LCD_THEME_SPECS.find((l) => l.id === DEFAULT_LCD_THEME_ID) || LCD_THEME_SPECS[0];
  const id = pet?.companionSystems?.lcdThemeId;
  if (!id) return fallback;
  const spec = LCD_THEME_SPECS.find((l) => l.id === id);
  if (!spec) return fallback;
  if (pet && !spec.checkUnlocked(pet)) return fallback;
  return spec;
}

export function getLcdThemeProgress(spec: LcdThemeSpec, pet: PetState): LcdThemeProgress | null {
  if (spec.checkUnlocked(pet)) return null;
  const wins = Math.max(pet.lifetimeBattlesWon ?? 0, pet.battlesWon ?? 0);
  const trains = pet.trainingCount ?? 0;
  const fish = pet.companionSystems?.fishingRecord?.totalCatches ?? 0;
  const farm = pet.companionSystems?.totalFarmClaims ?? 0;
  const dash = pet.companionSystems?.mastery?.dataDashRuns ?? 0;
  const rf =
    (pet.companionSystems?.mastery?.rhythmBlitzRuns ?? 0) +
    (pet.companionSystems?.mastery?.firewallRuns ?? 0);
  const bond = pet.tamerProfile?.bondScore ?? 0;
  const furn = pet.placedFurniture?.length ?? 0;
  const rank = computeTamerRankProgress(pet).rank;
  const trials = pet.companionSystems?.trialsCleared ?? 0;

  const pickBest = (options: Array<{ cur: number; tgt: number; label: string }>): LcdThemeProgress => {
    const scored = options.map((o) => ({
      current: Math.min(o.cur, o.tgt),
      target: o.tgt,
      pct: Math.min(100, Math.round((o.cur / Math.max(1, o.tgt)) * 100)),
      label: `${Math.min(o.cur, o.tgt)}/${o.tgt} ${o.label}`,
    }));
    return scored.sort((a, b) => b.pct - a.pct)[0];
  };

  switch (spec.id) {
    case 'adventure-river':
      return pickBest([
        { cur: wins, tgt: 1, label: 'Wins' },
        { cur: trains, tgt: 2, label: 'Trains' },
      ]);
    case 'adventure-camp':
      return pickBest([
        { cur: farm, tgt: 1, label: 'Farm' },
        { cur: bond, tgt: 120, label: 'Bond' },
      ]);
    case 'adventure-beach':
      return pickBest([
        { cur: fish, tgt: 1, label: 'Fish' },
        { cur: bond, tgt: 150, label: 'Bond' },
      ]);
    case 'adventure-savanna':
      return pickBest([
        { cur: trains, tgt: 4, label: 'Trains' },
        { cur: dash, tgt: 1, label: 'Dash' },
      ]);
    case 'adventure-mountain':
      return pickBest([
        { cur: wins, tgt: 4, label: 'Wins' },
      ]);
    case 'adventure-odaiba':
      return pickBest([
        { cur: rank, tgt: 2, label: 'Rank' },
        { cur: bond, tgt: 200, label: 'Bond' },
      ]);
    case 'digital-lake':
      return pickBest([
        { cur: fish, tgt: 3, label: 'Fish' },
        { cur: farm, tgt: 1, label: 'Farm' },
      ]);
    case 'amber-tamer':
      return pickBest([
        { cur: trains, tgt: 3, label: 'Trains' },
        { cur: wins, tgt: 3, label: 'Wins' },
      ]);
    case 'training-dojo':
      return pickBest([
        { cur: trains, tgt: 5, label: 'Trains' },
        { cur: wins, tgt: 5, label: 'Wins' },
      ]);
    case 'ancient-ruins':
      return pickBest([
        { cur: farm, tgt: 2, label: 'Farm' },
        { cur: dash, tgt: 2, label: 'Dash' },
      ]);
    case 'frozen-peaks':
      return pickBest([
        { cur: rf, tgt: 3, label: 'Rhythm/FW' },
      ]);
    case 'cobalt-d3':
      return pickBest([
        { cur: dash, tgt: 3, label: 'Dash' },
        { cur: rank, tgt: 3, label: 'Rank' },
      ]);
    case 'sakura-garden':
      return pickBest([
        { cur: furn, tgt: 4, label: 'Decor' },
        { cur: bond, tgt: 250, label: 'Bond' },
      ]);
    case 'crimson-burst':
      return pickBest([
        { cur: wins, tgt: 8, label: 'Wins' },
        { cur: trials, tgt: 1, label: 'Trial' },
      ]);
    default:
      return null;
  }
}

export function getActiveBiomeBonus(
  pet?: PetState,
  species?: DigimonSpecies
): {
  active: boolean;
  label: string;
  shortTag: string;
  trainingBonusPct: number;
  happinessBonus: number;
  energyRestPct: number;
} | null {
  const spec = getActiveLcdThemeSpec(pet);
  const bonus = spec.biomeBonus;
  if (!bonus) return null;
  const attr = species?.attribute?.toLowerCase() || '';
  const attrMatch =
    !bonus.preferredAttributes || bonus.preferredAttributes.length === 0
      ? true
      : bonus.preferredAttributes.includes(attr);
  return {
    active: attrMatch,
    label: bonus.label,
    shortTag: bonus.shortTag,
    trainingBonusPct: attrMatch ? bonus.trainingBonusPct ?? 0 : 0,
    happinessBonus: attrMatch ? bonus.happinessBonus ?? 0 : 0,
    energyRestPct: attrMatch ? bonus.energyRestPct ?? 0 : 0,
  };
}

export function hasMiniGameMedalForTheme(spec: LcdThemeSpec, pet: PetState): boolean {
  if (!spec.linkedMiniGame) return false;
  const m = pet.companionSystems?.mastery;
  switch (spec.linkedMiniGame) {
    case 'fishing':
      return (pet.companionSystems?.fishingRecord?.rareCatches ?? 0) >= 1;
    case 'dataDash':
      return (m?.dataDashBestScore ?? 0) >= 300;
    case 'rhythm':
      return (m?.rhythmBlitzBestScore ?? 0) >= 250;
    case 'firewall':
      return (m?.firewallBestScore ?? 0) >= 250;
    default:
      return false;
  }
}
