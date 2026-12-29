import {
  DigimonSpecies,
  DigimonStage,
  EvolutionArchetype,
  PetState,
  SpecialItemId,
  WeightClass,
} from '../types/digimon';
import {
  DIGI_EGGS,
  DIGIMON_DATABASE,
  EGG_LINE_MATRIX,
  COMPANION_QUOTES,
  resolveUnlockedSpeciesIds,
  resolveValidSpeciesId,
  SPECIAL_ITEMS,
} from '../data/digidex';
import { getEffectiveSpriteConfig, normalizeDigidestinedSheetPath } from './customSpriteManager';
import { NEW_DIGIMON_SPRITES } from './newDigimonSprites';
import { getPersonalityProfile, personalizeQuoteForPlayer } from './digimonPersonality';
import { getGridRowRatios, getSavedOverlayScale, GridLayoutPresetId, isFlyingSpecies } from './petOverlayEngine';
import { OverlayLaunchParams } from './nativeOverlay';
import { getEffectivePetCurrentHp, getNextWakeTimestampMs, getStageHungerHeartMs, getStagePoopIntervalMs, isWithinSleepWindow } from './carePacing';
import { resolveSpeakEndpointCandidates, resolveTalkEndpointCandidates } from './appUpdater';
import {
  computeVocalPlaybackTuning,
  resolveDigimonVoiceProfile,
  resolveNeuralTtsParams,
} from './digimonVoice';
import { sound } from './audio';
import {
  getBaseBattleStatsForSpecies,
  getEffectiveBattleStats,
  getEquippedBattleMoves,
  getLearnedTechniqueIds,
  getOpponentTechniquesForSpecies,
  getSpeciesElementType,
} from '../data/battleTechniques';
import {
  computeColosseumOpponentStats,
  getStageOrderIndex,
  pickColosseumCpuOpponent,
} from './battleMechanics';
import { getCombinedCombatBonuses, getMaxEquippedAttacksForPet } from './digiChipsAndMastery';
import {
  getSpriteArtMode,
  is2DExclusiveSpecies,
  isSpeciesAllowedInSpriteMode,
  resolveClassic2DSprite,
} from './classic2dSprites';
import type { EggStageBranches } from '../data/eggsAndMatrix';

export interface EvolutionEligibility {
  goalsMet: boolean;
  nextId?: string;
  forecastId?: string;
  archetype: EvolutionArchetype;
  reason: string;
  weightClass: WeightClass;
  winRate: number;
  effort: number;
  stageBattles: number;
  stageWins: number;
  minTraining: number;
  minBattles: number;
  minEffort: number;
}

export interface NaturalEvoTiming {
  goalsMet: boolean;
  nextId?: string;
  archetype: EvolutionArchetype;
  delayMs: number;
  evolveAtMs: number;
  remainingMs: number;
  windowExpired: boolean;
  readyToEvolve: boolean;
  missedDeadline: boolean;
}

export const PENDULUM_V20_EVO_MS: Record<DigimonStage, number> = {
  egg: 60_000, // Digitama -> Baby I: 1 minute
  fresh: 10 * 60_000, // Baby I -> Baby II: 10 minutes
  'in-training': 12 * 3_600_000, // Baby II -> Child (Rookie): 12 hours
  rookie: 24 * 3_600_000, // Child -> Adult (Champion): 24 hours
  champion: 40 * 3_600_000, // Adult -> Perfect (Ultimate): 40 hours
  ultimate: 48 * 3_600_000, // Perfect -> Ultimate (Mega): 48 hours (2 days)
  mega: 0,
};

export const UNLOCKED_SPECIES_STORAGE_KEY = 'digipet_unlocked_species_v1';

export function loadUnlockedSpeciesIds(seedIds: string[] = []): string[] {
  const merged = new Set<string>();
  try {
    const raw = localStorage.getItem(UNLOCKED_SPECIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const valid of resolveUnlockedSpeciesIds(parsed)) {
          merged.add(valid);
        }
      }
    }
  } catch {}
  for (const valid of resolveUnlockedSpeciesIds(seedIds)) {
    merged.add(valid);
  }
  return Array.from(merged);
}

let lastSavedUnlockedPayload: string | null = null;

export function saveUnlockedSpeciesIds(ids: string[]): string[] {
  const unique = resolveUnlockedSpeciesIds(ids);
  try {
    const serialized = JSON.stringify(unique);
    if (serialized !== lastSavedUnlockedPayload) {
      localStorage.setItem(UNLOCKED_SPECIES_STORAGE_KEY, serialized);
      lastSavedUnlockedPayload = serialized;
    }
  } catch {}
  return unique;
}

export function recordUnlockedSpeciesId(speciesId: string, existing: string[] = []): string[] {
  const validId = resolveValidSpeciesId(speciesId, '');
  const current = loadUnlockedSpeciesIds(existing);
  if (validId && !current.includes(validId)) {
    current.push(validId);
    return saveUnlockedSpeciesIds(current);
  }
  return current;
}

/**
 * Digimon Pendulum Ver. 20th exact stage transition durations.
 * Timers stay anchored to stageEnteredAt and continue ticking while sleeping.
 */
export function getNaturalEvolutionDelayMs(stage: DigimonStage): number {
  return PENDULUM_V20_EVO_MS[stage] ?? 0;
}

export function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0s';
  const totalSec = Math.ceil(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${hours}h ${String(mins).padStart(2, '0')}m`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${secs}s`;
}

/**
 * Stage-calibrated weight classification: Light (Agile), Normal (Balanced), Heavy (Power)
 */
export function getWeightClass(weight: number, stage: DigimonStage): WeightClass {
  const ranges: Record<DigimonStage, [number, number]> = {
    egg: [8, 18],
    fresh: [10, 20],
    'in-training': [16, 28],
    rookie: [22, 36],
    champion: [28, 46],
    ultimate: [34, 56],
    mega: [40, 66],
  };
  const [low, high] = ranges[stage] || [22, 36];
  if (weight < low) return 'Light';
  if (weight > high) return 'Heavy';
  return 'Normal';
}

export function getStageEffort(pet: PetState): number {
  if (typeof pet.effort === 'number') {
    return Math.max(0, Math.min(10, pet.effort));
  }
  const trainCount = pet.stageTrainingCount ?? pet.trainingCount ?? 0;
  return Math.max(0, Math.min(10, trainCount * 2));
}

export function getStageBattleStats(pet: PetState): { won: number; total: number; winRate: number } {
  const total =
    typeof pet.stageBattlesTotal === 'number' ? pet.stageBattlesTotal : pet.battlesTotal || 0;
  const won =
    typeof pet.stageBattlesWon === 'number' ? pet.stageBattlesWon : pet.battlesWon || 0;
  const winRate = total > 0 ? Math.round((won / total) * 100) : 0;
  return { won, total, winRate };
}

export type StageEvoSourceKey = 'in-training' | 'rookie' | 'champion' | 'ultimate';
export type CoreBranchArchetype = 'vaccine' | 'data' | 'virus' | 'corrupted';

export interface StageBranchRequirement {
  stage: StageEvoSourceKey;
  targetStage: 'rookie' | 'champion' | 'ultimate' | 'mega';
  archetype: CoreBranchArchetype;
  timerLabel: string;
  weightRangeLabel: { normal: string; heavy: string };
  maxMistakes?: number;
  minMistakes?: number;
  minEffort?: number;
  minBattles?: number;
  minWinRate?: number;
  weightClass?: WeightClass;
  minHp?: number;
  minMp?: number;
  minOffense?: number;
  minDefense?: number;
  minSpeed?: number;
  minBrains?: number;
  minDiscipline?: number;
  minHappiness?: number;
  corruptedFallbackWinRate?: number;
}

export interface BranchReadinessMetric {
  label: string;
  current: string;
  target: string;
  met: boolean;
}

export interface BranchReadinessResult {
  archetype: CoreBranchArchetype;
  requirement: StageBranchRequirement;
  met: boolean;
  metrics: BranchReadinessMetric[];
  missing: string[];
  metCount: number;
  totalCount: number;
}

const STAGE_WEIGHT_RANGES: Record<StageEvoSourceKey, { normal: string; heavy: string }> = {
  'in-training': { normal: '16–28g', heavy: '>28g' },
  rookie: { normal: '22–36g', heavy: '>36g' },
  champion: { normal: '28–46g', heavy: '>46g' },
  ultimate: { normal: '34–56g', heavy: '>56g' },
};

/**
 * Shared Evolution Matrix combining:
 * - Authentic Bandai Digivice (Pendulum / DMX / DM20th) escalating Battle Counts & Win Rates
 * - Digimon World 1 / Next Order RPG Stat Pillars (HP, MP, OFF, DEF, SPD, BRN, Weight, Discipline, Happiness, CM, Effort)
 */
export const STAGE_BRANCH_REQUIREMENTS: Record<
  StageEvoSourceKey,
  Record<CoreBranchArchetype, StageBranchRequirement>
> = {
  'in-training': {
    vaccine: {
      stage: 'in-training',
      targetStage: 'rookie',
      archetype: 'vaccine',
      timerLabel: '12h',
      weightRangeLabel: STAGE_WEIGHT_RANGES['in-training'],
      maxMistakes: 1,
    },
    data: {
      stage: 'in-training',
      targetStage: 'rookie',
      archetype: 'data',
      timerLabel: '12h',
      weightRangeLabel: STAGE_WEIGHT_RANGES['in-training'],
      maxMistakes: 1,
      minEffort: 6,
      minBrains: 24,
    },
    virus: {
      stage: 'in-training',
      targetStage: 'rookie',
      archetype: 'virus',
      timerLabel: '12h',
      weightRangeLabel: STAGE_WEIGHT_RANGES['in-training'],
      minMistakes: 1,
      maxMistakes: 2,
      minBattles: 6,
      minOffense: 30,
    },
    corrupted: {
      stage: 'in-training',
      targetStage: 'rookie',
      archetype: 'corrupted',
      timerLabel: '12h',
      weightRangeLabel: STAGE_WEIGHT_RANGES['in-training'],
      minMistakes: 3,
      corruptedFallbackWinRate: 40,
    },
  },
  rookie: {
    vaccine: {
      stage: 'rookie',
      targetStage: 'champion',
      archetype: 'vaccine',
      timerLabel: '24h',
      weightRangeLabel: STAGE_WEIGHT_RANGES.rookie,
      maxMistakes: 1,
      minEffort: 5,
      minBattles: 6,
      minWinRate: 60,
      minHp: 200,
      minOffense: 66,
      minDefense: 52,
    },
    data: {
      stage: 'rookie',
      targetStage: 'champion',
      archetype: 'data',
      timerLabel: '24h',
      weightRangeLabel: STAGE_WEIGHT_RANGES.rookie,
      maxMistakes: 1,
      minEffort: 6,
      minBattles: 4,
      weightClass: 'Normal',
      minMp: 100,
      minSpeed: 64,
      minBrains: 42,
    },
    virus: {
      stage: 'rookie',
      targetStage: 'champion',
      archetype: 'virus',
      timerLabel: '24h',
      weightRangeLabel: STAGE_WEIGHT_RANGES.rookie,
      minMistakes: 1,
      maxMistakes: 2,
      minEffort: 4,
      minBattles: 8,
      weightClass: 'Heavy',
      minHp: 210,
      minOffense: 74,
    },
    corrupted: {
      stage: 'rookie',
      targetStage: 'champion',
      archetype: 'corrupted',
      timerLabel: '24h',
      weightRangeLabel: STAGE_WEIGHT_RANGES.rookie,
      minMistakes: 3,
      corruptedFallbackWinRate: 40,
    },
  },
  champion: {
    vaccine: {
      stage: 'champion',
      targetStage: 'ultimate',
      archetype: 'vaccine',
      timerLabel: '40h',
      weightRangeLabel: STAGE_WEIGHT_RANGES.champion,
      maxMistakes: 1,
      minEffort: 6,
      minBattles: 10,
      minWinRate: 60,
      minHp: 360,
      minOffense: 124,
      minDefense: 100,
    },
    data: {
      stage: 'champion',
      targetStage: 'ultimate',
      archetype: 'data',
      timerLabel: '40h',
      weightRangeLabel: STAGE_WEIGHT_RANGES.champion,
      maxMistakes: 1,
      minEffort: 7,
      minBattles: 8,
      minWinRate: 50,
      weightClass: 'Normal',
      minMp: 155,
      minSpeed: 104,
      minBrains: 72,
    },
    virus: {
      stage: 'champion',
      targetStage: 'ultimate',
      archetype: 'virus',
      timerLabel: '40h',
      weightRangeLabel: STAGE_WEIGHT_RANGES.champion,
      minMistakes: 1,
      maxMistakes: 2,
      minEffort: 5,
      minBattles: 12,
      minWinRate: 50,
      weightClass: 'Heavy',
      minHp: 375,
      minOffense: 134,
    },
    corrupted: {
      stage: 'champion',
      targetStage: 'ultimate',
      archetype: 'corrupted',
      timerLabel: '40h',
      weightRangeLabel: STAGE_WEIGHT_RANGES.champion,
      minMistakes: 3,
      corruptedFallbackWinRate: 40,
    },
  },
  ultimate: {
    vaccine: {
      stage: 'ultimate',
      targetStage: 'mega',
      archetype: 'vaccine',
      timerLabel: '48h',
      weightRangeLabel: STAGE_WEIGHT_RANGES.ultimate,
      maxMistakes: 1,
      minEffort: 6,
      minBattles: 15,
      minWinRate: 65,
      minHp: 540,
      minOffense: 200,
      minDefense: 160,
    },
    data: {
      stage: 'ultimate',
      targetStage: 'mega',
      archetype: 'data',
      timerLabel: '48h',
      weightRangeLabel: STAGE_WEIGHT_RANGES.ultimate,
      maxMistakes: 1,
      minEffort: 7,
      minBattles: 12,
      minWinRate: 55,
      weightClass: 'Normal',
      minMp: 210,
      minSpeed: 150,
      minBrains: 100,
    },
    virus: {
      stage: 'ultimate',
      targetStage: 'mega',
      archetype: 'virus',
      timerLabel: '48h',
      weightRangeLabel: STAGE_WEIGHT_RANGES.ultimate,
      minMistakes: 1,
      maxMistakes: 2,
      minEffort: 5,
      minBattles: 16,
      minWinRate: 55,
      weightClass: 'Heavy',
      minHp: 560,
      minOffense: 210,
    },
    corrupted: {
      stage: 'ultimate',
      targetStage: 'mega',
      archetype: 'corrupted',
      timerLabel: '48h',
      weightRangeLabel: STAGE_WEIGHT_RANGES.ultimate,
      minMistakes: 3,
      corruptedFallbackWinRate: 40,
    },
  },
};

export function getStageBranchRequirements(
  stage: DigimonStage
): Record<CoreBranchArchetype, StageBranchRequirement> | null {
  if (
    stage === 'in-training' ||
    stage === 'rookie' ||
    stage === 'champion' ||
    stage === 'ultimate'
  ) {
    return STAGE_BRANCH_REQUIREMENTS[stage];
  }
  return null;
}

export function getRequirementForTargetStage(
  targetStage: 'rookie' | 'champion' | 'ultimate' | 'mega',
  archetype: CoreBranchArchetype
): StageBranchRequirement {
  const sourceMap: Record<'rookie' | 'champion' | 'ultimate' | 'mega', StageEvoSourceKey> = {
    rookie: 'in-training',
    champion: 'rookie',
    ultimate: 'champion',
    mega: 'ultimate',
  };
  return STAGE_BRANCH_REQUIREMENTS[sourceMap[targetStage]][archetype];
}

export function formatBranchShortRule(
  req: StageBranchRequirement,
  opts?: { isCorruptedAlt?: boolean; isAlt?: boolean }
): string {
  if (req.archetype === 'corrupted') {
    if (opts?.isCorruptedAlt || opts?.isAlt) {
      return `CM ≥ 3 · ${req.weightRangeLabel.heavy} or EF ≥ 5`;
    }
    return 'CM ≥ 3 (or CM 2 + WR < 40%)';
  }
  const parts: string[] = [];
  if (typeof req.minMistakes === 'number' && typeof req.maxMistakes === 'number') {
    parts.push(`CM ${req.minMistakes}–${req.maxMistakes}`);
  } else if (typeof req.maxMistakes === 'number') {
    parts.push(`CM ≤ ${req.maxMistakes}`);
  }
  if (opts?.isAlt) {
    parts.push(`EF ≥ 7 or ${req.weightRangeLabel.heavy}`);
  } else if (typeof req.minEffort === 'number') {
    parts.push(`EF ≥ ${req.minEffort}`);
  }
  if (!opts?.isAlt && req.weightClass) {
    parts.push(`WT ${req.weightClass}`);
  }
  if (typeof req.minBattles === 'number') {
    parts.push(
      typeof req.minWinRate === 'number'
        ? `${req.minBattles}+ Bat (${req.minWinRate}%+)`
        : `${req.minBattles}+ Bat`
    );
  }
  if (req.stage !== 'in-training') {
    parts.push('Stats');
  }
  return parts.join(' · ');
}

export function formatBranchFullRule(
  req: StageBranchRequirement,
  opts?: { isCorruptedAlt?: boolean; hasCorruptedAlt?: boolean; isAlt?: boolean; hasAlt?: boolean }
): string {
  const fromLabelMap: Record<StageEvoSourceKey, string> = {
    'in-training': 'Baby II',
    rookie: 'Rookie',
    champion: 'Champion',
    ultimate: 'Ultimate',
  };
  const fromLabel = fromLabelMap[req.stage];

  if (req.archetype === 'corrupted') {
    if (opts?.isCorruptedAlt || opts?.isAlt) {
      return `From ${fromLabel} (${req.timerLabel}): Care Mistakes ≥ 3 (or CM 2 with Battles & WR < 40%), plus Heavy Weight (${req.weightRangeLabel.heavy}) or Effort ≥ 5.`;
    }
    if ((opts?.hasCorruptedAlt || opts?.hasAlt) && req.stage !== 'in-training') {
      return `From ${fromLabel} (${req.timerLabel}): 3+ Care Mistakes, or 2 Care Mistakes with ≥1 Battle & Win Rate < 40% (with Light/Normal Weight and Effort < 5).`;
    }
    return `From ${fromLabel} (${req.timerLabel}): 3+ Care Mistakes, or 2 Care Mistakes with ≥1 Battle & Win Rate < 40%.`;
  }

  const reqs: string[] = [];
  if (typeof req.minMistakes === 'number' && typeof req.maxMistakes === 'number') {
    reqs.push(`${req.minMistakes}–${req.maxMistakes} Care Mistakes`);
  } else if (typeof req.maxMistakes === 'number') {
    reqs.push(`Care Mistakes ≤ ${req.maxMistakes}`);
  }
  if (opts?.isAlt) {
    reqs.push(`Effort ≥ 7 or Heavy Weight (${req.weightRangeLabel.heavy})`);
  } else if (typeof req.minEffort === 'number') {
    reqs.push(req.minEffort >= 10 ? 'Effort = 10' : `Effort ≥ ${req.minEffort}`);
  }
  if (!opts?.isAlt) {
    if (req.weightClass === 'Normal') {
      reqs.push(`Normal Weight (${req.weightRangeLabel.normal})`);
    } else if (req.weightClass === 'Heavy') {
      reqs.push(`Heavy Weight (${req.weightRangeLabel.heavy})`);
    }
  }
  if (typeof req.minBattles === 'number') {
    reqs.push(
      typeof req.minWinRate === 'number'
        ? `${req.minBattles}+ Battles (Win Rate ≥ ${req.minWinRate}%)`
        : `${req.minBattles}+ Battles`
    );
  }
  if (typeof req.minHp === 'number') reqs.push(`HP ≥ ${req.minHp}`);
  if (typeof req.minMp === 'number') reqs.push(`MP ≥ ${req.minMp}`);
  if (typeof req.minOffense === 'number') reqs.push(`OFF ≥ ${req.minOffense}`);
  if (typeof req.minDefense === 'number') reqs.push(`DEF ≥ ${req.minDefense}`);
  if (typeof req.minSpeed === 'number') reqs.push(`SPD ≥ ${req.minSpeed}`);
  if (typeof req.minBrains === 'number') reqs.push(`BRN ≥ ${req.minBrains}`);
  if (typeof req.minDiscipline === 'number') reqs.push(`Discipline ≥ ${req.minDiscipline}%`);
  if (typeof req.minHappiness === 'number') reqs.push(`Happiness ≥ ${req.minHappiness}%`);
  if (opts?.hasAlt && !opts?.isAlt) {
    reqs.push(`(keep Effort < 7 & Light/Normal Weight for primary form)`);
  }

  return `From ${fromLabel} (${req.timerLabel}): ${reqs.join(', ')}.`;
}

export function evaluateBranchReadiness(
  pet: PetState,
  species: DigimonSpecies | undefined,
  req: StageBranchRequirement
): BranchReadinessResult {
  const resolvedSpecies = species || DIGIMON_DATABASE[pet.currentSpeciesId];
  const stats = getEffectiveBattleStats(pet, resolvedSpecies);
  const cm = pet.careMistakes || 0;
  const ef = getStageEffort(pet);
  const { total: tb, winRate: wr } = getStageBattleStats(pet);
  const lifetimeTotal = pet.battlesTotal || 0;
  const lifetimeWon = pet.battlesWon || 0;
  const lifetimeWr = lifetimeTotal > 0 ? Math.round((lifetimeWon / lifetimeTotal) * 100) : 0;
  const veteranBattleCredit = Math.floor(lifetimeTotal / 5);
  const effectiveBattles = Math.max(tb, veteranBattleCredit);
  const effectiveWinRate = tb >= 5 ? wr : Math.max(wr, lifetimeWr);
  const wt = getWeightClass(pet.weight || 15, pet.stage);
  const discipline = Math.round(pet.discipline ?? 50);
  const happiness = Math.round(pet.happiness ?? 50);

  const metrics: BranchReadinessMetric[] = [];

  if (req.archetype === 'corrupted') {
    const cmOnly = cm >= (req.minMistakes ?? 3);
    const cmBattle = cm >= 2 && tb > 0 && wr < (req.corruptedFallbackWinRate ?? 40);
    const met = cmOnly || cmBattle;
    metrics.push({
      label: 'CM / Neglect',
      current: `${cm} CM${tb > 0 ? ` (${wr}% WR)` : ''}`,
      target: '3+ CM or 2 CM + WR < 40%',
      met,
    });
    return {
      archetype: 'corrupted',
      requirement: req,
      met,
      metrics,
      missing: met ? [] : ['CM 3+ (or CM 2 + <40% WR)'],
      metCount: met ? 1 : 0,
      totalCount: 1,
    };
  }

  if (typeof req.minMistakes === 'number' && typeof req.maxMistakes === 'number') {
    metrics.push({
      label: 'CM',
      current: `${cm}`,
      target: `${req.minMistakes}–${req.maxMistakes}`,
      met: cm >= req.minMistakes && cm <= req.maxMistakes,
    });
  } else if (typeof req.maxMistakes === 'number') {
    metrics.push({
      label: 'CM',
      current: `${cm}`,
      target: `≤ ${req.maxMistakes}`,
      met: cm <= req.maxMistakes,
    });
  }

  if (typeof req.minEffort === 'number') {
    metrics.push({
      label: 'Effort',
      current: `${ef}`,
      target: `≥ ${req.minEffort}`,
      met: ef >= req.minEffort,
    });
  }

  if (req.weightClass) {
    metrics.push({
      label: 'Weight',
      current: `${wt}`,
      target: req.weightClass,
      met: wt === req.weightClass,
    });
  }

  if (typeof req.minBattles === 'number') {
    metrics.push({
      label: 'Battles',
      current: veteranBattleCredit > tb ? `${tb} (${lifetimeTotal} total)` : `${tb}`,
      target: `≥ ${req.minBattles}`,
      met: effectiveBattles >= req.minBattles,
    });
  }

  if (typeof req.minWinRate === 'number') {
    metrics.push({
      label: 'Win Rate',
      current: `${effectiveWinRate}%`,
      target: `≥ ${req.minWinRate}%`,
      met: (tb > 0 || lifetimeTotal > 0) && effectiveWinRate >= req.minWinRate,
    });
  }

  if (typeof req.minHp === 'number') {
    metrics.push({ label: 'HP', current: `${stats.maxHp}`, target: `≥ ${req.minHp}`, met: stats.maxHp >= req.minHp });
  }
  if (typeof req.minMp === 'number') {
    metrics.push({ label: 'MP', current: `${stats.maxMp}`, target: `≥ ${req.minMp}`, met: stats.maxMp >= req.minMp });
  }
  if (typeof req.minOffense === 'number') {
    metrics.push({ label: 'OFF', current: `${stats.offense}`, target: `≥ ${req.minOffense}`, met: stats.offense >= req.minOffense });
  }
  if (typeof req.minDefense === 'number') {
    metrics.push({ label: 'DEF', current: `${stats.defense}`, target: `≥ ${req.minDefense}`, met: stats.defense >= req.minDefense });
  }
  if (typeof req.minSpeed === 'number') {
    metrics.push({ label: 'SPD', current: `${stats.speed}`, target: `≥ ${req.minSpeed}`, met: stats.speed >= req.minSpeed });
  }
  if (typeof req.minBrains === 'number') {
    metrics.push({ label: 'BRN', current: `${stats.brains}`, target: `≥ ${req.minBrains}`, met: stats.brains >= req.minBrains });
  }
  if (typeof req.minDiscipline === 'number') {
    metrics.push({ label: 'Disc', current: `${discipline}%`, target: `≥ ${req.minDiscipline}%`, met: discipline >= req.minDiscipline });
  }
  if (typeof req.minHappiness === 'number') {
    metrics.push({ label: 'Happy', current: `${happiness}%`, target: `≥ ${req.minHappiness}%`, met: happiness >= req.minHappiness });
  }

  const metCount = metrics.filter((m) => m.met).length;
  const totalCount = metrics.length;
  const missing = metrics.filter((m) => !m.met).map((m) => `${m.label} ${m.current}/${m.target}`);

  return {
    archetype: req.archetype,
    requirement: req,
    met: metCount === totalCount,
    metrics,
    missing,
    metCount,
    totalCount,
  };
}

export interface ArchetypeEvalResult {
  archetype: EvolutionArchetype;
  reason: string;
  exactMatch: boolean;
}

/**
 * Evaluates the 15-Egg 4-Way Matrix & Raise Archetype System using:
 * - Digivice escalating stage battle counts & win rates
 * - Digimon World RPG stats (HP, MP, OFF, DEF, SPD, BRN, Weight, Discipline, Happiness)
 */
export function evaluateRaiseArchetype(
  pet: PetState,
  species?: DigimonSpecies
): ArchetypeEvalResult {
  const resolvedSpecies = species || DIGIMON_DATABASE[pet.currentSpeciesId];
  const cm = pet.careMistakes || 0;
  const ef = getStageEffort(pet);
  const { total: tb, winRate: wr } = getStageBattleStats(pet);
  const wt = getWeightClass(pet.weight || 15, pet.stage);
  const matrix = EGG_LINE_MATRIX[pet.eggId];

  if (pet.stage === 'egg') {
    return {
      archetype: 'data',
      reason: 'Digitama incubates for 1 minute before hatching into Baby I.',
      exactMatch: true,
    };
  }

  if (pet.stage === 'fresh') {
    return {
      archetype: 'data',
      reason: 'Baby I grows into Baby II after 10 minutes.',
      exactMatch: true,
    };
  }

  if (
    pet.stage === 'rookie' &&
    pet.equippedSpecialItem &&
    matrix?.champion.armor &&
    matrix.champion.armor.itemId === pet.equippedSpecialItem
  ) {
    const itemLabel = SPECIAL_ITEMS[pet.equippedSpecialItem]?.shortName || pet.equippedSpecialItem;
    return {
      archetype: 'armor',
      reason: `Armor Evolution qualified via ${itemLabel}!`,
      exactMatch: true,
    };
  }

  const stageReqs = getStageBranchRequirements(pet.stage);
  if (!stageReqs) {
    return {
      archetype: 'vaccine',
      reason: 'Maximum stage reached.',
      exactMatch: false,
    };
  }

  const stats = getEffectiveBattleStats(pet, resolvedSpecies);
  const vacEval = evaluateBranchReadiness(pet, resolvedSpecies, stageReqs.vaccine);
  const dataEval = evaluateBranchReadiness(pet, resolvedSpecies, stageReqs.data);
  const virusEval = evaluateBranchReadiness(pet, resolvedSpecies, stageReqs.virus);
  const corrEval = evaluateBranchReadiness(pet, resolvedSpecies, stageReqs.corrupted);

  // 1. Corrupted (Neglect)
  if (corrEval.met) {
    return {
      archetype: 'corrupted',
      reason:
        cm >= 3
          ? `Corrupted Mutant met (CM ${cm} >= 3)`
          : `Corrupted Mutant met (CM ${cm} >= 2 & WR ${wr}% < 40%)`,
      exactMatch: true,
    };
  }

  // 2. Compare qualified core archetypes by Care Mistakes + Specific Stat Specialization
  const vacMargin =
    (stats.offense - (stageReqs.vaccine.minOffense || 0)) +
    (stats.defense - (stageReqs.vaccine.minDefense || 0)) * 1.2 +
    (stats.maxHp - (stageReqs.vaccine.minHp || 0)) * 0.35 +
    (wt === 'Normal' ? 4 : 0);
  const dataMargin =
    (stats.brains - (stageReqs.data.minBrains || 0)) * 1.35 +
    (stats.speed - (stageReqs.data.minSpeed || 0)) +
    (stats.maxMp - (stageReqs.data.minMp || 0)) * 0.5 +
    (wt === 'Normal' ? 12 : 0);
  const virusMargin =
    (stats.offense - (stageReqs.virus.minOffense || 0)) * 1.35 +
    (stats.maxHp - (stageReqs.virus.minHp || 0)) * 0.4 +
    (wt === 'Heavy' ? 28 : 0) +
    cm * 18;

  if (virusEval.met && (cm >= 2 || wt === 'Heavy' || (!vacEval.met && !dataEval.met))) {
    return {
      archetype: 'virus',
      reason: `Virus / Brawler met (CM ${cm}, HP ${stats.maxHp}, OFF ${stats.offense})`,
      exactMatch: true,
    };
  }

  if (vacEval.met && dataEval.met && virusEval.met) {
    if (virusMargin >= vacMargin && virusMargin >= dataMargin) {
      return {
        archetype: 'virus',
        reason: `Virus / Brawler met (CM ${cm}, HP/OFF specialized)`,
        exactMatch: true,
      };
    }
    if (dataMargin > vacMargin) {
      return {
        archetype: 'data',
        reason: `Data / Tech met (CM ${cm}, MP/SPD/BRN specialized)`,
        exactMatch: true,
      };
    }
    return {
      archetype: 'vaccine',
      reason: `Vaccine / Holy met (CM ${cm}, HP/OFF/DEF specialized)`,
      exactMatch: true,
    };
  }

  if (vacEval.met && dataEval.met) {
    if (dataMargin > vacMargin) {
      return {
        archetype: 'data',
        reason: `Data / Tech met (CM ${cm}, EF ${ef}, MP/SPD/BRN specialized)`,
        exactMatch: true,
      };
    }
    return {
      archetype: 'vaccine',
      reason: `Vaccine / Holy met (CM ${cm}, EF ${ef}, HP/OFF/DEF specialized)`,
      exactMatch: true,
    };
  }

  if (dataEval.met && pet.stage === 'in-training') {
    return {
      archetype: 'data',
      reason: `Data / Tech met (CM ${cm} <= 1, Effort ${ef} >= 6, Brains ${stats.brains} >= 24)`,
      exactMatch: true,
    };
  }

  if (vacEval.met) {
    return {
      archetype: 'vaccine',
      reason:
        pet.stage === 'in-training'
          ? `Vaccine High Care met (CM ${cm} <= 1)`
          : `Vaccine / Holy met (CM ${cm}, EF ${ef}, HP/OFF/DEF ready)`,
      exactMatch: true,
    };
  }

  if (dataEval.met) {
    return {
      archetype: 'data',
      reason: `Data / Tech met (CM ${cm}, EF ${ef}, MP/SPD/BRN ready)`,
      exactMatch: true,
    };
  }

  if (virusEval.met) {
    return {
      archetype: 'virus',
      reason: `Virus / Brawler met (CM ${cm}, HP/OFF ready)`,
      exactMatch: true,
    };
  }

  // Not yet met — identify closest target branch cleanly
  const candidates = [vacEval, dataEval, virusEval].sort(
    (a, b) => b.metCount / Math.max(1, b.totalCount) - a.metCount / Math.max(1, a.totalCount)
  );
  const closest = candidates[0];
  const labelMap: Record<CoreBranchArchetype, string> = {
    vaccine: 'Vaccine',
    data: 'Data',
    virus: 'Virus',
    corrupted: 'Corrupted',
  };
  return {
    archetype: closest.archetype,
    reason: `Closest (${labelMap[closest.archetype]}): needs ${closest.missing.slice(0, 4).join(', ')}`,
    exactMatch: false,
  };
}

function pickBranchSpeciesId(
  branches: EggStageBranches,
  archetype: EvolutionArchetype,
  weightClass: WeightClass,
  effort: number
): string {
  if (archetype === 'armor' && branches.armor) {
    return branches.armor.speciesId;
  }
  if (archetype === 'corrupted') {
    if (branches.corruptedAlt && (weightClass === 'Heavy' || effort >= 5)) {
      return branches.corruptedAlt;
    }
    return branches.corrupted;
  }
  const prefersAlt = weightClass === 'Heavy' || effort >= 7;
  if (archetype === 'data') {
    return branches.dataAlt && prefersAlt ? branches.dataAlt : branches.data;
  }
  if (archetype === 'virus') {
    return branches.virusAlt && prefersAlt ? branches.virusAlt : branches.virus;
  }
  return branches.vaccineAlt && prefersAlt ? branches.vaccineAlt : branches.vaccine;
}

export function getNextStageBranches(
  pet: PetState,
  species?: DigimonSpecies
): EggStageBranches | null {
  const matrix = EGG_LINE_MATRIX[pet.eggId];
  if (!matrix) return null;

  if (pet.stage === 'in-training') return matrix.rookie;
  if (pet.stage === 'rookie') return matrix.champion;
  if (pet.stage === 'champion') return matrix.ultimate;
  if (pet.stage === 'ultimate') return matrix.mega;

  if (species?.stage === 'rookie') return matrix.champion;
  if (species?.stage === 'champion') return matrix.ultimate;
  if (species?.stage === 'ultimate') return matrix.mega;
  return null;
}

export function checkEvolutionEligibility(
  pet: PetState,
  species?: DigimonSpecies
): EvolutionEligibility {
  const weightClass = getWeightClass(pet.weight || 15, pet.stage);
  const effort = getStageEffort(pet);
  const { won: stageWins, total: stageBattles, winRate } = getStageBattleStats(pet);
  const archetypeEval = evaluateRaiseArchetype(pet, species);

  if (pet.isDead) {
    return {
      goalsMet: false,
      archetype: archetypeEval.archetype,
      reason: 'Digimon has passed away. Hatch a new Digi-Egg to begin again.',
      weightClass,
      winRate,
      effort,
      stageBattles,
      stageWins,
      minTraining: 0,
      minBattles: 0,
      minEffort: 0,
    };
  }

  if (pet.evolutionLocked) {
    return {
      goalsMet: false,
      archetype: archetypeEval.archetype,
      reason: 'Evolution window expired without meeting requirements — can no longer evolve.',
      weightClass,
      winRate,
      effort,
      stageBattles,
      stageWins,
      minTraining: 0,
      minBattles: 0,
      minEffort: 0,
    };
  }

  const matrix = EGG_LINE_MATRIX[pet.eggId];

  if (pet.stage === 'egg') {
    const baby1Id = matrix?.baby1 || pet.currentSpeciesId;
    return {
      goalsMet: true,
      nextId: baby1Id,
      forecastId: baby1Id,
      archetype: 'data',
      reason: archetypeEval.reason,
      weightClass,
      winRate,
      effort,
      stageBattles,
      stageWins,
      minTraining: 0,
      minBattles: 0,
      minEffort: 0,
    };
  }

  if (!species || pet.stage === 'mega') {
    return {
      goalsMet: false,
      archetype: archetypeEval.archetype,
      reason: pet.stage === 'mega' ? 'Maximum Ultimate (Mega) Stage Reached!' : 'No evolution data.',
      weightClass,
      winRate,
      effort,
      stageBattles,
      stageWins,
      minTraining: 0,
      minBattles: 0,
      minEffort: 0,
    };
  }

  let forecastId: string | undefined;
  if (pet.stage === 'fresh') {
    forecastId = matrix?.baby2 || species.nextEvolutions?.[0]?.speciesId;
  } else {
    const branches = getNextStageBranches(pet, species);
    if (branches) {
      forecastId = pickBranchSpeciesId(branches, archetypeEval.archetype, weightClass, effort);
      if (forecastId === species.id && pet.stage === 'rookie') {
        forecastId = pickBranchSpeciesId(matrix.ultimate, archetypeEval.archetype, weightClass, effort);
      }
    } else if (species.nextEvolutions && species.nextEvolutions.length > 0) {
      const matched =
        species.nextEvolutions.find((e) => e.archetype === archetypeEval.archetype) ||
        species.nextEvolutions[0];
      forecastId = matched.speciesId;
    }
  }

  const targetSpecies = forecastId ? DIGIMON_DATABASE[forecastId] : undefined;
  if (!targetSpecies) {
    return {
      goalsMet: false,
      archetype: archetypeEval.archetype,
      reason: 'Max evolution reached.',
      weightClass,
      winRate,
      effort,
      stageBattles,
      stageWins,
      minTraining: 0,
      minBattles: 0,
      minEffort: 0,
    };
  }

  if (pet.stage === 'fresh') {
    return {
      goalsMet: true,
      nextId: forecastId,
      forecastId,
      archetype: archetypeEval.archetype,
      reason: archetypeEval.reason,
      weightClass,
      winRate,
      effort,
      stageBattles,
      stageWins,
      minTraining: 0,
      minBattles: 0,
      minEffort: 0,
    };
  }

  const goalsMet = archetypeEval.exactMatch;
  const stageReqs = getStageBranchRequirements(pet.stage);
  const reqObj =
    stageReqs && archetypeEval.archetype !== 'armor'
      ? stageReqs[archetypeEval.archetype as CoreBranchArchetype]
      : undefined;

  return {
    goalsMet,
    nextId: goalsMet ? forecastId : undefined,
    forecastId,
    archetype: archetypeEval.archetype,
    reason: archetypeEval.reason,
    weightClass,
    winRate,
    effort,
    stageBattles,
    stageWins,
    minTraining: 0,
    minBattles: reqObj?.minBattles ?? 0,
    minEffort: reqObj?.minEffort ?? 0,
  };
}

export function computeNaturalEvoTiming(
  pet: PetState,
  species?: DigimonSpecies,
  nowMs: number = Date.now()
): NaturalEvoTiming {
  const elig = checkEvolutionEligibility(pet, species);
  const delayMs = getNaturalEvolutionDelayMs(pet.stage);

  if (pet.isDead || pet.evolutionLocked || pet.stage === 'mega' || delayMs <= 0) {
    return {
      goalsMet: false,
      nextId: undefined,
      archetype: elig.archetype,
      delayMs,
      evolveAtMs: 0,
      remainingMs: Number.POSITIVE_INFINITY,
      windowExpired: false,
      readyToEvolve: false,
      missedDeadline: false,
    };
  }

  const effectiveNowMs = pet.isFrozen ? (pet.frozenAt ?? nowMs) : nowMs;
  const anchorMs = pet.stageEnteredAt ?? pet.birthTimestamp ?? effectiveNowMs;
  const evolveAtMs = anchorMs + delayMs;
  const remainingMs = Math.max(0, evolveAtMs - effectiveNowMs);
  const windowExpired = !pet.isFrozen && effectiveNowMs >= evolveAtMs;
  const readyToEvolve = windowExpired && elig.goalsMet && Boolean(elig.nextId);
  const missedDeadline =
    windowExpired &&
    (!elig.goalsMet || !elig.nextId) &&
    pet.stage !== 'egg' &&
    pet.stage !== 'fresh';

  return {
    goalsMet: elig.goalsMet,
    nextId: elig.nextId,
    archetype: elig.archetype,
    delayMs,
    evolveAtMs,
    remainingMs,
    windowExpired,
    readyToEvolve,
    missedDeadline,
  };
}

export function applyEvolutionToPetState(
  prev: PetState,
  target: DigimonSpecies,
  nowMs: number = Date.now()
): PetState {
  const wasArmor = prev.equippedSpecialItem &&
    Object.values(SPECIAL_ITEMS).some((item) => item.armorSpeciesId === target.id && item.id === prev.equippedSpecialItem);

  const prevSpecies = DIGIMON_DATABASE[prev.currentSpeciesId];
  const prevEffective = getEffectiveBattleStats(prev, prevSpecies);
  const prevBase = getBaseBattleStatsForSpecies(prevSpecies);
  const targetBase = getBaseBattleStatsForSpecies(target);

  const trainedBonus = {
    maxHp: Math.max(0, prevEffective.maxHp - prevBase.maxHp),
    maxMp: Math.max(0, prevEffective.maxMp - prevBase.maxMp),
    offense: Math.max(0, prevEffective.offense - prevBase.offense),
    defense: Math.max(0, prevEffective.defense - prevBase.defense),
    speed: Math.max(0, prevEffective.speed - prevBase.speed),
    brains: Math.max(0, prevEffective.brains - prevBase.brains),
  };

  const EVOLUTION_STAGE_BONUS: Record<
    DigimonStage,
    { hp: number; mp: number; atk: number; def: number; spd: number; brains: number; totalPct: number }
  > = {
    egg: { hp: 0, mp: 0, atk: 0, def: 0, spd: 0, brains: 0, totalPct: 0 },
    fresh: { hp: 10, mp: 6, atk: 3, def: 3, spd: 3, brains: 2, totalPct: 0.03 },
    'in-training': { hp: 20, mp: 12, atk: 6, def: 6, spd: 6, brains: 5, totalPct: 0.05 },
    rookie: { hp: 48, mp: 26, atk: 14, def: 13, spd: 13, brains: 10, totalPct: 0.08 },
    champion: { hp: 130, mp: 60, atk: 34, def: 30, spd: 30, brains: 24, totalPct: 0.12 },
    ultimate: { hp: 260, mp: 110, atk: 64, def: 56, spd: 54, brains: 46, totalPct: 0.16 },
    mega: { hp: 520, mp: 200, atk: 125, def: 110, spd: 95, brains: 88, totalPct: 0.22 },
  };
  const evoBonus = EVOLUTION_STAGE_BONUS[target.stage] || EVOLUTION_STAGE_BONUS.fresh;
  const totalFactor = 1 + evoBonus.totalPct;

  const nextBattleStats = {
    maxHp: Math.round(Math.max(prevEffective.maxHp, targetBase.maxHp + trainedBonus.maxHp) * totalFactor) + evoBonus.hp,
    maxMp: Math.round(Math.max(prevEffective.maxMp, targetBase.maxMp + trainedBonus.maxMp) * totalFactor) + evoBonus.mp,
    offense: Math.round(Math.max(prevEffective.offense, targetBase.offense + trainedBonus.offense) * totalFactor) + evoBonus.atk,
    defense: Math.round(Math.max(prevEffective.defense, targetBase.defense + trainedBonus.defense) * totalFactor) + evoBonus.def,
    speed: Math.round(Math.max(prevEffective.speed, targetBase.speed + trainedBonus.speed) * totalFactor) + evoBonus.spd,
    brains: Math.round(Math.max(prevEffective.brains, targetBase.brains + trainedBonus.brains) * totalFactor) + evoBonus.brains,
  };

  const maxHpGain = Math.max(0, nextBattleStats.maxHp - prevEffective.maxHp);
  const nextCurrentHp =
    typeof prev.currentHp === 'number' && !Number.isNaN(prev.currentHp)
      ? Math.min(nextBattleStats.maxHp, Math.max(0, Math.round(prev.currentHp) + maxHpGain))
      : undefined;

  const draftPet: PetState = {
    ...prev,
    currentSpeciesId: target.id,
    stage: target.stage,
    battleStats: nextBattleStats,
  };
  const nextLearned = getLearnedTechniqueIds(draftPet, target);
  const existingEquipped = Array.isArray(prev.equippedAttackIds)
    ? prev.equippedAttackIds.filter((id) => nextLearned.includes(id))
    : [];
  const nextEquipped = Array.from(new Set([...existingEquipped, ...nextLearned])).slice(
    0,
    getMaxEquippedAttacksForPet(draftPet)
  );

  return {
    ...prev,
    currentSpeciesId: target.id,
    stage: target.stage,
    weight: prev.weight + 8,
    strength: prev.strength + 30,
    dpPoints: prev.dpPoints + 40,
    happiness: 100,
    effort: 0,
    stageBattlesWon: 0,
    stageBattlesTotal: 0,
    stageTrainingCount: 0,
    equippedSpecialItem: wasArmor ? null : prev.equippedSpecialItem,
    stageEnteredAt: nowMs,
    evoGoalMetAt: undefined,
    evolutionLocked: false,
    lastHungerDropAt: nowMs,
    lastPoopAt: nowMs,
    lastHpRegenAt: nowMs,
    lastCareCheck: nowMs,
    careCallStartedAt: undefined,
    sleepCallStartedAt: undefined,
    isFrozen: false,
    frozenAt: undefined,
    battleStats: nextBattleStats,
    currentHp: nextCurrentHp,
    learnedAttackIds: nextLearned,
    equippedAttackIds: nextEquipped,
    unlockedSpeciesIds: recordUnlockedSpeciesId(target.id, prev.unlockedSpeciesIds || []),
  };
}

function resolveOverlay2DSpriteFields(species: DigimonSpecies | undefined) {
  if (!species) return null;
  const use2D = getSpriteArtMode() === '2d' || is2DExclusiveSpecies(species.id);
  if (!use2D) return null;
  const classic = resolveClassic2DSprite(species.id, species.spriteId);
  if (!classic) return null;
  const isSheet = classic.kind === 'sheet';
  const standingFrames = isSheet
    ? [{ x: 0, y: 0, w: 16, h: 16 }, { x: 16, y: 0, w: 16, h: 16 }]
    : [{ x: 0, y: 0, w: 16, h: 16 }];
  const walkingFrames = standingFrames;
  const sleepingFrames = isSheet
    ? [{ x: 16, y: 16, w: 16, h: 16 }, { x: 32, y: 16, w: 16, h: 16 }]
    : standingFrames;
  const eatingFrames = isSheet
    ? [
        { x: 0, y: 0, w: 16, h: 16 },
        { x: 32, y: 0, w: 16, h: 16 },
        { x: 16, y: 32, w: 16, h: 16 },
        { x: 32, y: 0, w: 16, h: 16 },
      ]
    : standingFrames;
  const faintFrames = isSheet
    ? [{ x: 16, y: 48, w: 16, h: 16 }]
    : standingFrames;
  return {
    spriteUrl: classic.url,
    sheetWidth: isSheet ? 48 : 16,
    sheetHeight: isSheet ? 64 : 16,
    stageWidth: 0,
    stageHeight: 0,
    groundOffset: 0,
    standingFrames,
    walkingFrames,
    sleepingFrames,
    eatingFrames,
    faintFrames,
    activeFrame: standingFrames[0],
  };
}

function buildSpeciesOverlayVisualFields(species: DigimonSpecies | undefined, playerName?: string) {
  const speciesId = species?.id || 'agumon';
  const spriteKey = species?.spriteId || speciesId;
  const classic2D = resolveOverlay2DSpriteFields(species);
  const conf =
    getEffectiveSpriteConfig(spriteKey) ||
    NEW_DIGIMON_SPRITES[spriteKey] ||
    NEW_DIGIMON_SPRITES['agumon'];
  const standingFrames = classic2D ? classic2D.standingFrames : (conf?.frames?.standing || []);
  const walkingFrames = classic2D ? classic2D.walkingFrames : (conf?.frames?.walking || standingFrames);
  const sleepingFrames = classic2D ? classic2D.sleepingFrames : (conf?.frames?.sleeping || standingFrames);
  const eatingFrames = classic2D ? classic2D.eatingFrames : (conf?.frames?.eating || standingFrames);
  const faintFrames = classic2D ? classic2D.faintFrames : (conf?.frames?.sick || sleepingFrames);
  const activeFrame = classic2D
    ? classic2D.activeFrame
    : (walkingFrames[0] || standingFrames[0] || { x: 2, y: 2, w: 48, h: 48 });
  const profile = getPersonalityProfile(speciesId);
  const speciesQuotes = [
    ...profile.catchphrases,
    ...profile.idleQuotes,
    ...profile.selfStories,
    ...profile.curiousQuestions.slice(0, 2),
    ...profile.happyQuotes,
    ...profile.hungryQuotes,
    ...profile.battleQuotes,
    ...COMPANION_QUOTES,
  ].map((q) => personalizeQuoteForPlayer(q, playerName));

  return {
    speciesId,
    speciesName: species?.name || 'Digimon',
    attribute: species?.attribute || 'Free',
    speciesType: species?.type || 'Digital Monster',
    description: species?.description || '',
    signatureMove: species?.signatureMove?.name || '',
    spriteUrl: classic2D
      ? classic2D.spriteUrl
      : (normalizeDigidestinedSheetPath(conf?.sheetPath) || '/assets/digidestined/agumon.webp'),
    sheetWidth: classic2D ? classic2D.sheetWidth : (conf?.sheetWidth || 200),
    sheetHeight: classic2D ? classic2D.sheetHeight : (conf?.sheetHeight || 200),
    stageWidth: classic2D ? 0 : (conf?.stageWidth || 0),
    stageHeight: classic2D ? 0 : (conf?.stageHeight || 0),
    groundOffset: classic2D ? 0 : (conf?.groundOffset || 0),
    frameX: activeFrame.x || 0,
    frameY: activeFrame.y || 0,
    frameW: activeFrame.w || 48,
    frameH: activeFrame.h || 48,
    frameRotate: (activeFrame as { rotate?: number }).rotate || 0,
    standingFramesJson: JSON.stringify(standingFrames),
    walkingFramesJson: JSON.stringify(walkingFrames),
    sleepingFramesJson: JSON.stringify(sleepingFrames),
    eatingFramesJson: JSON.stringify(eatingFrames),
    faintFramesJson: JSON.stringify(faintFrames),
    quotesJson: JSON.stringify(speciesQuotes),
    isFlying: isFlyingSpecies(species),
  };
}

function buildCompactInvasionCandidate(
  oppSpecies: DigimonSpecies,
  isBossRift: boolean,
  playerEffective: ReturnType<typeof getEffectiveBattleStats>,
  playerSpecies: DigimonSpecies | undefined,
  playerMaxHp: number,
  pAtk: number,
  pDef: number,
  pSpd: number,
  stageGap: number
) {
  const spriteKey = oppSpecies.spriteId || oppSpecies.id;
  const classic2D = resolveOverlay2DSpriteFields(oppSpecies);
  const conf =
    getEffectiveSpriteConfig(spriteKey) ||
    NEW_DIGIMON_SPRITES[spriteKey] ||
    NEW_DIGIMON_SPRITES['agumon'];
  const standingRaw = classic2D ? classic2D.standingFrames : (conf?.frames?.standing || []);
  const walkingRaw = classic2D ? classic2D.walkingFrames : (conf?.frames?.walking || standingRaw);
  const slimFrame = (f: any) => ({
    x: f?.x ?? 0,
    y: f?.y ?? 0,
    w: f?.w ?? 48,
    h: f?.h ?? 48,
    ...(f?.rotate ? { rotate: f.rotate } : {}),
    ...(f?.offsetX ? { offsetX: f.offsetX } : {}),
    ...(f?.offsetY ? { offsetY: f.offsetY } : {}),
    ...(f?.sheetPath ? { sheetPath: f.sheetPath } : {}),
  });
  const standing = standingRaw.slice(0, 4).map(slimFrame);
  const walking = walkingRaw.slice(0, 4).map(slimFrame);
  const activeFrame = standing[0] || walking[0] || { x: 2, y: 2, w: 48, h: 48 };
  const enemyStats = computeColosseumOpponentStats({
    oppSpecies,
    playerEffective,
    playerSpecies,
  });
  const difficultyMult = isBossRift ? 1.35 : stageGap >= 0 ? 1.06 : 0.96;
  const maxHp = isBossRift
    ? Math.max(Math.round(enemyStats.maxHp * 2.4), Math.round(playerMaxHp * 2.6))
    : Math.max(45, Math.round(enemyStats.maxHp * difficultyMult));
  const offense = isBossRift
    ? Math.max(Math.round(enemyStats.offense * 1.35), Math.round(pAtk * 0.98))
    : Math.max(12, Math.round(enemyStats.offense * difficultyMult));
  const defense = isBossRift
    ? Math.max(Math.round(enemyStats.defense * 1.4), Math.round(pDef * 1.05))
    : Math.max(10, Math.round(enemyStats.defense * difficultyMult));
  const speed = isBossRift
    ? Math.max(Math.round(enemyStats.speed * 1.12), Math.round(pSpd * 0.95))
    : Math.max(10, Math.round(enemyStats.speed));
  const eTechs = getOpponentTechniquesForSpecies(oppSpecies);
  const moveName = oppSpecies.signatureMove?.name || eTechs[0]?.name || 'Wild Clash';
  const movePower = Math.max(38, oppSpecies.signatureMove?.power || enemyStats.sigPower || 48);
  const eElement = getSpeciesElementType(oppSpecies);
  const moveElement = eTechs[0]?.element || eElement;

  return {
    id: oppSpecies.id,
    name: oppSpecies.name,
    stage: oppSpecies.stage,
    stageIdx: Math.max(1, getStageOrderIndex(oppSpecies.stage)),
    isBossRift,
    spriteUrl: classic2D
      ? classic2D.spriteUrl
      : (normalizeDigidestinedSheetPath(conf?.sheetPath) || '/assets/digidestined/agumon.webp'),
    sheetW: classic2D ? classic2D.sheetWidth : (conf?.sheetWidth || 200),
    sheetH: classic2D ? classic2D.sheetHeight : (conf?.sheetHeight || 200),
    stageW: classic2D ? 0 : (conf?.stageWidth || 0),
    stageH: classic2D ? 0 : (conf?.stageHeight || 0),
    groundOff: classic2D ? 0 : (conf?.groundOffset || 0),
    fx: activeFrame.x,
    fy: activeFrame.y,
    fw: activeFrame.w,
    fh: activeFrame.h,
    fr: activeFrame.rotate || 0,
    stand: standing,
    walk: walking,
    maxHp,
    atk: offense,
    def: defense,
    spd: speed,
    moveName,
    movePower,
    moveEl: moveElement,
    el: eElement,
  };
}

export function buildNativeOverlayPayload(params: {
  pet: PetState;
  species?: DigimonSpecies;
  presetId?: GridLayoutPresetId;
  previewRowIndex?: number;
  nowMs?: number;
  evolvedMessage?: string;
  enterFromEdge?: boolean;
  enterFromLeft?: boolean;
}): OverlayLaunchParams {
  const { pet, species, presetId, previewRowIndex, nowMs = Date.now(), evolvedMessage, enterFromEdge, enterFromLeft } = params;
  const base = buildSpeciesOverlayVisualFields(species, pet.playerName);
  const timing = computeNaturalEvoTiming(pet, species, nowMs);
  const eggInfo = DIGI_EGGS.find((e) => e.id === pet.eggId) || DIGI_EGGS[0];
  const rpgStats = getEffectiveBattleStats(pet, species);
  const currentHp = getEffectivePetCurrentHp(pet, rpgStats.maxHp);
  const isInjured = currentHp <= Math.round(rpgStats.maxHp * 0.45);
  const isSleepy = Boolean(
    (pet.sleepCallStartedAt || isWithinSleepWindow(pet.stage, new Date(nowMs))) &&
      !pet.lightsOff &&
      !pet.isSleeping
  );
  const canEvolve = Boolean(
    timing.readyToEvolve && pet.stage !== 'egg' && !pet.isDead && !pet.evolutionLocked
  );

  let nextEvoTriggerMsStr = '0';
  let nextEvoPayloadJson = '';

  if (
    !pet.isDead &&
    !pet.isFrozen &&
    !pet.evolutionLocked &&
    pet.stage !== 'egg' &&
    timing.goalsMet &&
    timing.nextId &&
    DIGIMON_DATABASE[timing.nextId]
  ) {
    const nextSpecies = DIGIMON_DATABASE[timing.nextId];
    const nextVisuals = buildSpeciesOverlayVisualFields(nextSpecies, pet.playerName);
    const nextVoiceProfile = resolveDigimonVoiceProfile(nextSpecies.id, nextSpecies.stage, nextSpecies);
    const nextNeuralParams = resolveNeuralTtsParams(nextVoiceProfile, false);
    const nextNeuralTuning = computeVocalPlaybackTuning(nextVoiceProfile, false);
    const safeTriggerAt = Math.max(nowMs + 1500, timing.evolveAtMs);
    nextEvoTriggerMsStr = String(safeTriggerAt);
    nextEvoPayloadJson = JSON.stringify({
      ...nextVisuals,
      stage: nextSpecies.stage,
      crestName: eggInfo?.crestName || '',
      tamerName: eggInfo?.tamerName || '',
      hungerHeartMs: getStageHungerHeartMs(nextSpecies.stage),
      evolvedMessage: `Digivolved into ${nextSpecies.name}!`,
      voicePresetTag: nextVoiceProfile.presetTag,
      neuralVoiceName: nextNeuralParams.voiceName,
      neuralVoiceStyle: nextNeuralParams.style,
      voicePitch: nextVoiceProfile.speech.pitch,
      voiceRate: nextVoiceProfile.speech.rate,
      neuralPlaybackRate: nextNeuralTuning.rateTuning,
      neuralPlaybackPitch: nextNeuralTuning.pitchFactor,
      voiceGender: nextVoiceProfile.speech.voiceGender || 'male',
    });
  }

  const stageHungerHeartMs = getStageHungerHeartMs(pet.stage);
  const lastHungerDropAtMs = Math.round(pet.lastHungerDropAt ?? pet.lastCareCheck ?? nowMs);
  const stagePoopIntervalMs = getStagePoopIntervalMs(pet.stage);
  const lastPoopAtMs = Math.round(pet.lastPoopAt ?? pet.lastCareCheck ?? nowMs);

  const voiceProfile = resolveDigimonVoiceProfile(pet.currentSpeciesId, pet.stage, species);
  const neuralParams = resolveNeuralTtsParams(voiceProfile, false);
  const neuralTuning = computeVocalPlaybackTuning(voiceProfile, false);

  const combatBonuses = getCombinedCombatBonuses(pet);
  const playerMaxHp = Math.max(40, Math.round(rpgStats.maxHp * combatBonuses.hpMult));
  const playerCurHp = Math.min(playerMaxHp, Math.max(0, currentHp));
  const pAtk = Math.round(rpgStats.offense * combatBonuses.atkMult);
  const pDef = Math.round(rpgStats.defense * combatBonuses.defMult);
  const pSpd = Math.round(rpgStats.speed * combatBonuses.spdMult);
  const playerMoves = getEquippedBattleMoves(pet, species);
  const pBestMove =
    playerMoves.find((m) => m.name === species?.signatureMove?.name) || playerMoves[0];
  const pElement = getSpeciesElementType(species);
  const invasionPool: any[] = [];
  if (pet.stage !== 'egg' && !pet.isDead) {
    const seenIds = new Set<string>();
    for (let i = 0; i < 16 && invasionPool.length < 9; i++) {
      let match = pickColosseumCpuOpponent(pet.stage, pet.currentSpeciesId, DIGIMON_DATABASE);
      if (match.species.stage === 'egg') {
        match = pickColosseumCpuOpponent('rookie', pet.currentSpeciesId, DIGIMON_DATABASE);
      }
      if (!seenIds.has(match.species.id) && match.species.id !== pet.currentSpeciesId) {
        seenIds.add(match.species.id);
        invasionPool.push(
          buildCompactInvasionCandidate(
            match.species,
            false,
            rpgStats,
            species,
            playerMaxHp,
            pAtk,
            pDef,
            pSpd,
            match.stageGap
          )
        );
      }
    }
    const activeMode = getSpriteArtMode();
    const bossCandidates = Object.values(DIGIMON_DATABASE).filter(
      (s) =>
        (s.stage === 'mega' || s.stage === 'ultimate') &&
        s.id !== pet.currentSpeciesId &&
        isSpeciesAllowedInSpriteMode(s, activeMode)
    );
    const shuffledBosses = [...bossCandidates].sort(() => Math.random() - 0.5).slice(0, 3);
    shuffledBosses.forEach((b) => {
      invasionPool.push(
        buildCompactInvasionCandidate(
          b,
          true,
          rpgStats,
          species,
          playerMaxHp,
          pAtk,
          pDef,
          pSpd,
          getStageOrderIndex(b.stage) - getStageOrderIndex(pet.stage)
        )
      );
    });
  }

  return {
    speciesName: base.speciesName,
    speciesId: base.speciesId,
    attribute: base.attribute,
    speciesType: base.speciesType,
    description: base.description,
    signatureMove: base.signatureMove,
    crestName: eggInfo?.crestName || '',
    tamerName: eggInfo?.tamerName || '',
    playerName: (pet.playerName || '').trim(),
    tamerProfileJson: pet.tamerProfile ? JSON.stringify(pet.tamerProfile) : '',
    talkEndpointsJson: JSON.stringify(resolveTalkEndpointCandidates()),
    speakEndpointsJson: JSON.stringify(resolveSpeakEndpointCandidates()),
    voicePresetTag: voiceProfile.presetTag,
    neuralVoiceName: neuralParams.voiceName,
    neuralVoiceStyle: neuralParams.style,
    voicePitch: voiceProfile.speech.pitch,
    voiceRate: voiceProfile.speech.rate,
    neuralPlaybackRate: neuralTuning.rateTuning,
    neuralPlaybackPitch: neuralTuning.pitchFactor,
    voiceGender: voiceProfile.speech.voiceGender || 'male',
    soundMuted: sound.getMuted(),
    overlayScale: getSavedOverlayScale(),
    spriteUrl: base.spriteUrl,
    sheetWidth: base.sheetWidth,
    sheetHeight: base.sheetHeight,
    stageWidth: base.stageWidth,
    stageHeight: base.stageHeight,
    groundOffset: base.groundOffset,
    frameX: base.frameX,
    frameY: base.frameY,
    frameW: base.frameW,
    frameH: base.frameH,
    frameRotate: base.frameRotate,
    standingFramesJson: base.standingFramesJson,
    walkingFramesJson: base.walkingFramesJson,
    sleepingFramesJson: base.sleepingFramesJson,
    eatingFramesJson: base.eatingFramesJson,
    faintFramesJson: base.faintFramesJson,
    quotesJson: base.quotesJson,
    isFlying: base.isFlying,
    isSleeping: Boolean(pet.isSleeping || pet.lightsOff),
    gridRowRatiosJson: JSON.stringify(getGridRowRatios(presetId)),
    previewRowIndex: typeof previewRowIndex === 'number' ? previewRowIndex : -1,
    hunger: Math.max(0, Math.min(100, Math.round(Number(pet.hunger) || 0))),
    happiness: Math.max(0, Math.min(100, Math.round(Number(pet.happiness) || 0))),
    energy: Math.max(0, Math.min(100, Math.round(Number(pet.energy) ?? 80))),
    poopCount: Math.max(0, Math.round(Number(pet.poopCount) || 0)),
    isSick: Boolean(pet.isSick),
    isSleepy,
    isInjured,
    canEvolve,
    strength: Math.max(0, Math.round(Number(pet.strength) || 0)),
    weight: Math.max(1, Math.round(Number(pet.weight) || 20)),
    battlesWon: Math.max(0, Math.round(Number(pet.battlesWon) || 0)),
    battlesTotal: Math.max(0, Math.round(Number(pet.battlesTotal) || 0)),
    careMistakes: Math.max(0, Math.round(Number(pet.careMistakes) || 0)),
    bigMeatStock: Math.max(0, Math.round(Number(pet.bigMeatStock) || 0)),
    sirloinStock: Math.max(0, Math.round(Number(pet.sirloinStock) || 0)),
    mushroomStock: Math.max(0, Math.round(Number(pet.mushroomStock) || 0)),
    berryStock: Math.max(0, Math.round(Number(pet.berryStock) || 0)),
    carrotStock: Math.max(0, Math.round(Number(pet.carrotStock) || 0)),
    broccoliStock: Math.max(0, Math.round(Number(pet.broccoliStock) || 0)),
    bananaStock: Math.max(0, Math.round(Number(pet.bananaStock) || 0)),
    melonStock: Math.max(0, Math.round(Number(pet.melonStock) || 0)),
    fishStock: Math.max(0, Math.round(Number(pet.fishStock) || 0)),
    lastFedFood:
      pet.lastFedFood === 'sirloin' ||
      pet.lastFedFood === 'mushroom' ||
      pet.lastFedFood === 'berry' ||
      pet.lastFedFood === 'carrot' ||
      pet.lastFedFood === 'broccoli' ||
      pet.lastFedFood === 'banana' ||
      pet.lastFedFood === 'melon' ||
      pet.lastFedFood === 'fish'
        ? pet.lastFedFood
        : 'meat',
    vitaminStock: Math.max(0, Math.round(Number(pet.vitaminStock) || 0)),
    stage: pet.stage,
    isFrozen: Boolean(pet.isFrozen),
    hungerHeartMsStr: String(stageHungerHeartMs),
    lastHungerDropAtMsStr: String(lastHungerDropAtMs),
    poopIntervalMsStr: String(stagePoopIntervalMs),
    lastPoopAtMsStr: String(lastPoopAtMs),
    evolvedMessage: evolvedMessage || '',
    nextEvoTriggerMsStr,
    nextEvoPayloadJson,
    sleepWakeAtMsStr: String(getNextWakeTimestampMs(pet, nowMs)),
    enterFromEdge: Boolean(enterFromEdge),
    enterFromLeft: enterFromLeft !== false,
    playerMaxHp,
    playerHp: playerCurHp,
    playerOffense: pAtk,
    playerDefense: pDef,
    playerSpeed: pSpd,
    playerMoveName: species?.signatureMove?.name || pBestMove?.name || 'Digi-Strike',
    playerMovePower: Math.max(38, species?.signatureMove?.power || pBestMove?.power || 48),
    playerMoveElement: pBestMove?.element || pElement,
    playerElement: pElement,
    playerCritBonus: combatBonuses.critChanceBonus || 0,
    playerLifestealPct: combatBonuses.lifestealPct || 0,
    playerBitsMult: combatBonuses.bitsMult || 1,
    invasionPoolJson: JSON.stringify(invasionPool),
    recoverySmallStock: Math.max(0, Math.round(Number(pet.recoverySmallStock) || 0)),
    recoveryMediumStock: Math.max(0, Math.round(Number(pet.recoveryMediumStock) || 0)),
    recoveryLargeStock: Math.max(0, Math.round(Number(pet.recoveryLargeStock) || 0)),
    recoveryMaxStock: Math.max(0, Math.round(Number(pet.recoveryMaxStock) || 0)),
  };
}
