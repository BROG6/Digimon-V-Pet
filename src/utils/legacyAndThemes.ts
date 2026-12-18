import {
  DigimonSpecies,
  DigimonStage,
  LegacySparkState,
  PetState,
} from '../types/digimon';
import { computeTamerRankProgress } from './tamerRank';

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
  | 'classic'
  | 'dm-1997'
  | 'amber-tamer'
  | 'cobalt-d3'
  | 'crimson-burst'
  | 'sakura-garden';

export interface LcdThemeSpec {
  id: LcdThemeId;
  name: string;
  description: string;
  previewHex: string;
  dayBgClass: string;
  nightBgClass: string;
  screenToneClass: string;
  unlockHint: string;
  checkUnlocked: (pet: PetState) => boolean;
}

export const LCD_THEME_SPECS: LcdThemeSpec[] = [
  {
    id: 'classic',
    name: 'Digital World Sky',
    description: 'Vibrant 25th Color LCD blue skies & emerald hills.',
    previewHex: '#38bdf8',
    dayBgClass: 'bg-gradient-to-b from-[#38bdf8] via-[#7dd3fc] 55% to-[#16a34a]',
    nightBgClass: 'bg-gradient-to-b from-[#0b1120] via-[#1e1b4b] 58% to-[#064e3b]',
    screenToneClass: '',
    unlockHint: 'Starter LCD',
    checkUnlocked: () => true,
  },
  {
    id: 'dm-1997',
    name: '1997 Monochrome Dot',
    description: 'Retro olive-green LCD tint straight from 1997 hardware.',
    previewHex: '#84cc16',
    dayBgClass: 'bg-gradient-to-b from-[#bef264] via-[#a3e635] 58% to-[#65a30d]',
    nightBgClass: 'bg-gradient-to-b from-[#1a2e05] via-[#365314] 58% to-[#1a2e05]',
    screenToneClass: 'sepia-[.25] contrast-110',
    unlockHint: 'Starter LCD',
    checkUnlocked: () => true,
  },
  {
    id: 'amber-tamer',
    name: 'Sunset Amber D-Ark',
    description: 'Warm golden sunset gradient for seasoned tamers.',
    previewHex: '#f59e0b',
    dayBgClass: 'bg-gradient-to-b from-[#fbbf24] via-[#fb923c] 56% to-[#9a3412]',
    nightBgClass: 'bg-gradient-to-b from-[#291509] via-[#451a03] 58% to-[#1c1917]',
    screenToneClass: '',
    unlockHint: 'Complete 3 Training Sessions or 3 Battles',
    checkUnlocked: (pet) => pet.trainingCount >= 3 || pet.battlesWon >= 3,
  },
  {
    id: 'cobalt-d3',
    name: 'Cyber Indigo D-3',
    description: 'High-contrast digital matrix blue sky & neon grid glow.',
    previewHex: '#6366f1',
    dayBgClass: 'bg-gradient-to-b from-[#1d4ed8] via-[#4f46e5] 56% to-[#0f766e]',
    nightBgClass: 'bg-gradient-to-b from-[#020617] via-[#1e1b4b] 58% to-[#0f172a]',
    screenToneClass: '',
    unlockHint: 'Run Data Dash once OR Complete 1 Farm Expedition',
    checkUnlocked: (pet) =>
      (pet.companionSystems?.mastery?.dataDashRuns ?? 0) >= 1 ||
      (pet.companionSystems?.totalFarmClaims ?? 0) >= 1,
  },
  {
    id: 'crimson-burst',
    name: 'Burst Crimson Arena',
    description: 'Fierce volcanic arena horizon forged for battle champions.',
    previewHex: '#e11d48',
    dayBgClass: 'bg-gradient-to-b from-[#fb7185] via-[#e11d48] 56% to-[#4c0519]',
    nightBgClass: 'bg-gradient-to-b from-[#1f0610] via-[#4c0519] 58% to-[#09090b]',
    screenToneClass: '',
    unlockHint: 'Win 8 Battles OR Clear an Elemental Trial',
    checkUnlocked: (pet) =>
      Math.max(pet.lifetimeBattlesWon ?? 0, pet.battlesWon ?? 0) >= 8 ||
      (pet.companionSystems?.trialsCleared ?? 0) >= 1,
  },
  {
    id: 'sakura-garden',
    name: 'Primary Blossom',
    description: 'Soft pastel cherry blossom breeze across File Island.',
    previewHex: '#f472b6',
    dayBgClass: 'bg-gradient-to-b from-[#fbcfe8] via-[#f9a8d4] 56% to-[#10b981]',
    nightBgClass: 'bg-gradient-to-b from-[#2e1065] via-[#500724] 58% to-[#064e3b]',
    screenToneClass: '',
    unlockHint: 'Place 4 Furniture items OR Reach 250 Bond Score',
    checkUnlocked: (pet) =>
      (pet.placedFurniture?.length ?? 0) >= 4 ||
      (pet.tamerProfile?.bondScore ?? 0) >= 250,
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

export function getActiveLcdThemeSpec(pet?: Pick<PetState, 'companionSystems'>): LcdThemeSpec {
  const id = pet?.companionSystems?.lcdThemeId || 'classic';
  return LCD_THEME_SPECS.find((l) => l.id === id) || LCD_THEME_SPECS[0];
}
