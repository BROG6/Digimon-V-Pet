import { DIGIMON_DATABASE } from '../data/digidex';
import { DigimonSpecies, DigimonStage, PetState } from '../types/digimon';

const STAGE_ORDER: DigimonStage[] = [
  'egg',
  'fresh',
  'in-training',
  'rookie',
  'champion',
  'ultimate',
  'mega',
];

export const WARP_MIN_BOND = 80;
export const WARP_PLUS2_BOND = 200;
export const WARP_MEGA_BOND = 350;

export function getStageIndex(stage: DigimonStage): number {
  const idx = STAGE_ORDER.indexOf(stage);
  return idx >= 0 ? idx : 3;
}

/**
 * Follows the default evolution line (first entry in nextEvolutions)
 * starting from the provided species ID.
 */
export function getDefaultEvolutionChain(speciesId: string): DigimonSpecies[] {
  const chain: DigimonSpecies[] = [];
  const visited = new Set<string>([speciesId]);
  let cursor = DIGIMON_DATABASE[speciesId];
  while (cursor && chain.length < 5) {
    const nextTargets = cursor.nextEvolutions || [];
    const nextTarget = nextTargets[0];
    if (!nextTarget || visited.has(nextTarget.speciesId)) break;
    const nextSpec = DIGIMON_DATABASE[nextTarget.speciesId];
    if (!nextSpec) break;
    visited.add(nextSpec.id);
    chain.push(nextSpec);
    cursor = nextSpec;
  }
  return chain;
}

export interface WarpDigivolvePlan {
  canWarp: boolean;
  bondScore: number;
  barPct: number;
  stepsUp: number;
  isMegaWarp: boolean;
  targetSpecies: DigimonSpecies | null;
  chainLength: number;
  reason: string;
  label: string;
}

/**
 * Computes whether Warp Digivolve is available in battle based on the
 * partner's Bond Score and live battle gauge (crestResonance / battleCharge).
 * - Low bond (<80): locked
 * - Bond >=80 & bar >=35%: +1 stage along default line
 * - Bond >=200 & bar >=65%: +2 stages along default line
 * - Very high bond (>=350) & full bar (100%): Full Warp all the way to Mega!
 */
export function computeWarpDigivolvePlan(
  currentSpeciesId: string,
  pet: PetState,
  battleCharge: number
): WarpDigivolvePlan {
  const current = DIGIMON_DATABASE[currentSpeciesId];
  const bondScore = Math.max(0, pet.tamerProfile?.bondScore ?? 0);
  const chain = getDefaultEvolutionChain(currentSpeciesId);

  if (!current || chain.length === 0) {
    return {
      canWarp: false,
      bondScore,
      barPct: 0,
      stepsUp: 0,
      isMegaWarp: false,
      targetSpecies: null,
      chainLength: 0,
      reason: 'Already at peak stage',
      label: 'Peak Stage',
    };
  }

  // Bar fills from a portion of Bond Score + live battle charge (0-100)
  const bondBase = Math.min(55, Math.round((bondScore / WARP_MEGA_BOND) * 55));
  const battleFill = Math.min(45, Math.round((Math.max(0, battleCharge) / 100) * 45));
  const barPct = Math.min(100, bondBase + battleFill);

  if (bondScore < WARP_MIN_BOND) {
    return {
      canWarp: false,
      bondScore,
      barPct,
      stepsUp: 0,
      isMegaWarp: false,
      targetSpecies: null,
      chainLength: chain.length,
      reason: `Need ${WARP_MIN_BOND} Bond (${bondScore}/${WARP_MIN_BOND})`,
      label: `Warp (${bondScore}/${WARP_MIN_BOND} Bond)`,
    };
  }

  let stepsUp = 0;
  if (bondScore >= WARP_MEGA_BOND && barPct >= 100) {
    stepsUp = chain.length; // All the way to Mega (end of default line)
  } else if (bondScore >= WARP_PLUS2_BOND && barPct >= 60) {
    stepsUp = Math.min(2, chain.length);
  } else if (barPct >= 35) {
    stepsUp = Math.min(1, chain.length);
  }

  if (stepsUp <= 0) {
    return {
      canWarp: false,
      bondScore,
      barPct,
      stepsUp: 0,
      isMegaWarp: false,
      targetSpecies: chain[0],
      chainLength: chain.length,
      reason: `Charge Bond bar to 35% (${barPct}%)`,
      label: `Warp Bar ${barPct}%`,
    };
  }

  const target = chain[stepsUp - 1];
  const isMegaWarp = target.stage === 'mega' && getStageIndex(current.stage) < getStageIndex('mega');

  return {
    canWarp: true,
    bondScore,
    barPct,
    stepsUp,
    isMegaWarp,
    targetSpecies: target,
    chainLength: chain.length,
    reason: isMegaWarp
      ? `Full Mega Warp unlocked (Bond ${bondScore})!`
      : `Temporary +${stepsUp} stage warp for this battle`,
    label: isMegaWarp
      ? `MEGA WARP → ${target.name}`
      : `Warp → ${target.name}`,
  };
}
