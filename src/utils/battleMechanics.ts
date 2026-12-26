import {
  AttackElement,
  AttackMove,
  BattleFighter,
  BattleStats,
  BattleTacticalEffect,
  DigimonSpecies,
  DigimonStage,
} from '../types/digimon';
import { STAGE_BASE_STAT_CURVE } from '../data/speciesStats';
import {
  ATTACK_ELEMENT_META,
  LearnableBattleMove,
  getBaseBattleStatsForSpecies,
  getElementDamageMultiplier,
  getOpponentTechniquesForSpecies,
  mapMoveTypeToElement,
  rollCriticalHit,
} from '../data/battleTechniques';
import {
  SpriteArtMode,
  filterDatabaseBySpriteMode,
  getSpriteArtMode,
} from './classic2dSprites';

export interface CombatStatusState {
  atkStage: number; // -2 to +2
  defStage: number; // -2 to +2
  spdStage: number; // -2 to +2
  burnTurns: number;
  poisonTurns: number;
  stunned: boolean;
  defending: boolean;
  charged: boolean;
}

export function createInitialCombatStatus(): CombatStatusState {
  return {
    atkStage: 0,
    defStage: 0,
    spdStage: 0,
    burnTurns: 0,
    poisonTurns: 0,
    stunned: false,
    defending: false,
    charged: false,
  };
}

export function clampStage(val: number): number {
  return Math.max(-2, Math.min(2, val));
}

export function getStageMultiplier(stage: number): number {
  const s = clampStage(stage);
  return 1 + s * 0.22; // -2 -> 0.56x, -1 -> 0.78x, 0 -> 1.0x, +1 -> 1.22x, +2 -> 1.44x
}

export function getEffectiveSpeed(fighter: Pick<BattleFighter, 'spd'>, status: CombatStatusState): number {
  return Math.max(4, Math.round(fighter.spd * getStageMultiplier(status.spdStage)));
}

export function getEffectiveAtk(fighter: Pick<BattleFighter, 'atk'>, status: CombatStatusState): number {
  const burnPenalty = status.burnTurns > 0 ? 0.85 : 1.0;
  return Math.max(4, Math.round(fighter.atk * getStageMultiplier(status.atkStage) * burnPenalty));
}

export function getEffectiveDef(fighter: Pick<BattleFighter, 'def'>, status: CombatStatusState): number {
  return Math.max(4, Math.round(fighter.def * getStageMultiplier(status.defStage)));
}

const BATTLE_STAGE_ORDER: DigimonStage[] = [
  'egg',
  'fresh',
  'in-training',
  'rookie',
  'champion',
  'ultimate',
  'mega',
];

const STAGE_TRAINING_ESTIMATE_MULT: Record<DigimonStage, number> = {
  egg: 0.5,
  fresh: 0.75,
  'in-training': 0.95,
  rookie: 1.15,
  champion: 1.4,
  ultimate: 1.7,
  mega: 2.0,
};

export function getStageOrderIndex(stage: DigimonStage): number {
  const idx = BATTLE_STAGE_ORDER.indexOf(stage);
  return idx >= 0 ? idx : 0;
}

/**
 * Computes Colosseum rival stats faithfully from the rival species' 6-stat profile,
 * preserving tank/speedster/mage strengths while scaling gently toward player training investment
 * on same/lower stage rivals, and keeping higher-stage challengers authentic to their stage tier.
 */
export function computeColosseumOpponentStats(params: {
  oppSpecies: DigimonSpecies;
  playerEffective: {
    maxHp: number;
    maxMp: number;
    offense: number;
    defense: number;
    speed: number;
    brains: number;
  };
  playerSpecies?: DigimonSpecies;
}) {
  const oppBase = getBaseBattleStatsForSpecies(params.oppSpecies);
  const playerBase = getBaseBattleStatsForSpecies(params.playerSpecies);
  const playerStageIdx = getStageOrderIndex(params.playerSpecies?.stage || 'rookie');
  const oppStageIdx = getStageOrderIndex(params.oppSpecies.stage);
  const isHigherStage = oppStageIdx > playerStageIdx;

  const ratios = [
    params.playerEffective.maxHp / Math.max(1, playerBase.maxHp),
    params.playerEffective.offense / Math.max(1, playerBase.offense),
    params.playerEffective.defense / Math.max(1, playerBase.defense),
    params.playerEffective.speed / Math.max(1, playerBase.speed),
  ];
  const avgTrainingRatio = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  // Same/lower stages scale gently with training; higher-stage challengers use natural stage power
  const uniformScale = isHigherStage
    ? 0.94 + Math.random() * 0.08
    : (1 + Math.max(0, avgTrainingRatio - 1) * 0.62) * (0.93 + Math.random() * 0.1);

  return {
    maxHp: Math.max(40, Math.round(oppBase.maxHp * uniformScale)),
    maxMp: Math.max(30, Math.round(oppBase.maxMp * uniformScale)),
    offense: Math.max(10, Math.round(oppBase.offense * uniformScale)),
    defense: Math.max(10, Math.round(oppBase.defense * uniformScale)),
    speed: Math.max(10, Math.round(oppBase.speed * uniformScale)),
    brains: Math.max(10, Math.round(oppBase.brains * uniformScale)),
    sigPower: Math.max(
      18,
      Math.round(
        params.oppSpecies.signatureMove.power *
          (0.86 + Math.min(0.25, Math.max(0, uniformScale - 1) * 0.25))
      )
    ),
    equippedMoves: getOpponentTechniquesForSpecies(params.oppSpecies),
  };
}

export interface ColosseumMatchPick {
  species: DigimonSpecies;
  stageGap: number; // >0 means higher stage than player, <0 means lower stage
  isCrossStage: boolean;
  tierLabel: string;
}

/**
 * Picks a Colosseum CPU opponent, usually at the player's current stage,
 * occasionally pairing against another stage — including rare/super-rare higher stages up to Mega.
 */
export function pickColosseumCpuOpponent(
  playerStage: DigimonStage,
  playerSpeciesId: string,
  database: Record<string, DigimonSpecies>,
  spriteMode: SpriteArtMode = getSpriteArtMode()
): ColosseumMatchPick {
  const modeDatabase = filterDatabaseBySpriteMode(database, spriteMode);
  const validStages: DigimonStage[] = [
    'fresh',
    'in-training',
    'rookie',
    'champion',
    'ultimate',
    'mega',
  ];
  const pIdx = Math.max(1, getStageOrderIndex(playerStage)); // fresh = 1 .. mega = 6

  const pools: Array<{ stage: DigimonStage; list: DigimonSpecies[]; weight: number; gap: number }> = [];
  for (const st of validStages) {
    const list = Object.values(modeDatabase).filter((sp) => sp.stage === st && sp.id !== playerSpeciesId);
    if (list.length === 0) continue;
    const tIdx = getStageOrderIndex(st);
    const gap = tIdx - pIdx;
    let weight = 82;
    if (gap === -1) weight = 6.5;
    else if (gap <= -2) weight = 1.5;
    else if (gap === 1) weight = 8.5;
    else if (gap === 2) weight = 2.4;
    else if (gap === 3) weight = 0.75;
    else if (gap === 4) weight = 0.32;
    else if (gap >= 5) weight = 0.15;

    pools.push({ stage: st, list, weight, gap });
  }

  if (pools.length === 0) {
    const fallback = modeDatabase['agumon'] || Object.values(modeDatabase)[0] || Object.values(database)[0];
    return {
      species: fallback,
      stageGap: 0,
      isCrossStage: false,
      tierLabel: 'STAGE MATCH',
    };
  }

  const totalWeight = pools.reduce((sum, p) => sum + p.weight, 0);
  let roll = Math.random() * totalWeight;
  let pickedPool = pools[0];
  for (const pool of pools) {
    roll -= pool.weight;
    if (roll <= 0) {
      pickedPool = pool;
      break;
    }
  }

  const chosen = pickedPool.list[Math.floor(Math.random() * pickedPool.list.length)];
  const gap = pickedPool.gap;
  let tierLabel = 'STAGE MATCH';
  if (gap >= 3) tierLabel = `SUPER RARE UPSET (+${gap} STAGE${gap > 1 ? 'S' : ''})`;
  else if (gap >= 1) tierLabel = `HIGHER STAGE CHALLENGER (+${gap})`;
  else if (gap < 0) tierLabel = `LOWER STAGE BOUT (${gap})`;

  return {
    species: chosen,
    stageGap: gap,
    isCrossStage: gap !== 0,
    tierLabel,
  };
}

export function getColosseumRewardValues(params: {
  won: boolean;
  isOnline: boolean;
  stageGap: number;
}): { bits: number; dp: number } {
  if (!params.won) {
    return {
      bits: params.isOnline ? 35 : 25,
      dp: params.isOnline ? 10 : 8,
    };
  }
  if (params.isOnline) {
    return { bits: 150, dp: 40 };
  }
  if (params.stageGap >= 3) {
    return { bits: 360 + (params.stageGap - 3) * 120, dp: 110 + (params.stageGap - 3) * 25 };
  }
  if (params.stageGap === 2) {
    return { bits: 250, dp: 75 };
  }
  if (params.stageGap === 1) {
    return { bits: 165, dp: 48 };
  }
  if (params.stageGap === -1) {
    return { bits: 65, dp: 20 };
  }
  if (params.stageGap <= -2) {
    return { bits: 45, dp: 14 };
  }
  return { bits: 100, dp: 30 };
}

type RpgStatKey = keyof BattleStats;

/**
 * Pokemon-style Effort Value (EV) yield on battle victory:
 * Inspects the defeated Digimon's stage-normalized stats to determine its 1-2 signature
 * stat specialties (HP, MP, Offense, Defense, Speed, or Brains).
 * Grants LESS than a gym session against lower/same-stage opponents, and MORE than a gym
 * session when defeating a higher-stage opponent.
 */
export function computeBattleStatYield(params: {
  enemySpecies?: DigimonSpecies;
  playerStage: DigimonStage;
  won: boolean;
}): Partial<BattleStats> {
  if (!params.won || !params.enemySpecies || params.enemySpecies.stage === 'egg' || params.playerStage === 'egg') {
    return {};
  }

  const oppBase = getBaseBattleStatsForSpecies(params.enemySpecies);
  const curve = STAGE_BASE_STAT_CURVE[params.enemySpecies.stage] || STAGE_BASE_STAT_CURVE.rookie;

  const specialtyScores: Array<{ key: RpgStatKey; ratio: number }> = [
    { key: 'maxHp', ratio: oppBase.maxHp / Math.max(1, curve.hp) },
    { key: 'maxMp', ratio: oppBase.maxMp / Math.max(1, curve.mp) },
    { key: 'offense', ratio: oppBase.offense / Math.max(1, curve.atk) },
    { key: 'defense', ratio: oppBase.defense / Math.max(1, curve.def) },
    { key: 'speed', ratio: oppBase.speed / Math.max(1, curve.spd) },
    { key: 'brains', ratio: oppBase.brains / Math.max(1, curve.brains) },
  ];
  specialtyScores.sort((a, b) => b.ratio - a.ratio);

  const primary = specialtyScores[0]?.key || 'offense';
  const secondary = specialtyScores[1]?.key;

  const playerIdx = getStageOrderIndex(params.playerStage);
  const enemyIdx = getStageOrderIndex(params.enemySpecies.stage);
  const stageGap = enemyIdx - playerIdx;
  const pStageMult = STAGE_TRAINING_ESTIMATE_MULT[params.playerStage] ?? 1.0;

  // Approximate normal 2-hit gym station base gain for player's stage
  const gymBaseForKey: Record<RpgStatKey, number> = {
    maxHp: 36,
    maxMp: 20,
    offense: 8,
    defense: 8,
    speed: 8,
    brains: 10,
  };

  const result: Partial<BattleStats> = {};

  if (stageGap < 0) {
    // Lower stage opponent: tiny EV gain (always < training)
    const minorVal: Record<RpgStatKey, number> = {
      maxHp: 4,
      maxMp: 2,
      offense: 1,
      defense: 1,
      speed: 1,
      brains: 1,
    };
    result[primary] = minorVal[primary];
    return result;
  }

  if (stageGap === 0) {
    // Same stage opponent: clearly less than a normal gym session (~28% of primary, tiny secondary)
    const priAmt =
      primary === 'maxHp'
        ? Math.max(5, Math.round(gymBaseForKey.maxHp * pStageMult * 0.24))
        : primary === 'maxMp'
        ? Math.max(3, Math.round(gymBaseForKey.maxMp * pStageMult * 0.25))
        : Math.max(2, Math.round(gymBaseForKey[primary] * pStageMult * 0.25));
    result[primary] = priAmt;

    if (secondary && secondary !== primary) {
      const secAmt =
        secondary === 'maxHp'
          ? Math.max(3, Math.round(gymBaseForKey.maxHp * pStageMult * 0.12))
          : secondary === 'maxMp'
          ? Math.max(2, Math.round(gymBaseForKey.maxMp * pStageMult * 0.12))
          : 1;
      result[secondary] = secAmt;
    }
    return result;
  }

  // Higher stage opponent (upset victory!): GREATER than normal gym training, scaling with gap
  const upsetMult = 1.38 + (stageGap - 1) * 0.52; // +1 -> 1.38x, +2 -> 1.90x, +3 -> 2.42x
  const priGain = Math.max(
    primary === 'maxHp' ? 28 : primary === 'maxMp' ? 16 : 8,
    Math.round(gymBaseForKey[primary] * pStageMult * upsetMult)
  );
  result[primary] = priGain;

  if (secondary && secondary !== primary) {
    const secGain = Math.max(
      secondary === 'maxHp' ? 12 : secondary === 'maxMp' ? 7 : 3,
      Math.round(gymBaseForKey[secondary] * pStageMult * upsetMult * 0.52)
    );
    result[secondary] = secGain;
  }

  return result;
}

export function formatStatYieldTags(yieldStats?: Partial<BattleStats>): string[] {
  if (!yieldStats) return [];
  const labels: Array<[keyof BattleStats, string]> = [
    ['maxHp', 'HP'],
    ['maxMp', 'MP'],
    ['offense', 'OFF'],
    ['defense', 'DEF'],
    ['speed', 'SPD'],
    ['brains', 'BRN'],
  ];
  const tags: string[] = [];
  for (const [key, label] of labels) {
    const val = yieldStats[key] ?? 0;
    if (val > 0) {
      tags.push(`+${val} ${label}`);
    }
  }
  return tags;
}

export function determineOpeningTurn(
  playerName: string,
  playerSpd: number,
  oppName: string,
  oppSpd: number
): { playerFirst: boolean; logText: string } {
  if (playerSpd >= oppSpd) {
    return {
      playerFirst: true,
      logText: `Speed Check: ${playerName} (${playerSpd} SPD) outspeeds ${oppName} (${oppSpd} SPD) and moves first!`,
    };
  }
  return {
    playerFirst: false,
    logText: `Speed Check: ${oppName} (${oppSpd} SPD) outspeeds ${playerName} (${playerSpd} SPD) and strikes first!`,
  };
}

export interface TacticalAttackResult {
  damage: number;
  dodged: boolean;
  isCrit: boolean;
  typeMult: number;
  shieldBroken: boolean;
  drainHeal: number;
  recoilDamage: number;
  nextAttackerStatus: CombatStatusState;
  nextDefenderStatus: CombatStatusState;
  effectTags: string[];
  effectSummary: string;
}

export function inferSignatureTacticalEffect(moveType: AttackMove['type']): BattleTacticalEffect | undefined {
  switch (moveType) {
    case 'fire':
      return 'burn';
    case 'ice':
    case 'water':
      return 'chill';
    case 'electric':
      return 'stun';
    case 'nature':
      return 'poison';
    case 'dark':
      return 'drain';
    case 'holy':
      return 'boost_def';
    case 'physical':
      return 'break_def';
    default:
      return undefined;
  }
}

export function resolveTacticalAttack(params: {
  attacker: BattleFighter;
  defender: BattleFighter;
  attackerStatus: CombatStatusState;
  defenderStatus: CombatStatusState;
  movePower: number;
  moveElement: AttackElement;
  isSignature?: boolean;
  isTechnique?: boolean;
  tacticalEffect?: BattleTacticalEffect;
  damageScaleMult?: number; // Adventure tier multiplier
  bonusCritChance?: number;
  timingDamageMult?: number; // Optional active timing ring multiplier
}): TacticalAttackResult {
  const {
    attacker,
    defender,
    attackerStatus,
    defenderStatus,
    movePower,
    moveElement,
    isSignature = false,
    isTechnique = false,
    tacticalEffect,
    damageScaleMult = 1.0,
    bonusCritChance = 0,
    timingDamageMult = 1.0,
  } = params;

  const atkSpd = getEffectiveSpeed(attacker, attackerStatus);
  const defSpd = getEffectiveSpeed(defender, defenderStatus);
  const atkVal = getEffectiveAtk(attacker, attackerStatus);
  const defVal = getEffectiveDef(defender, defenderStatus);

  // Speed evasion check for non-signature attacks when defender is substantially faster
  const speedRatio = defSpd / Math.max(1, atkSpd);
  const dodgeChance =
    isSignature || defenderStatus.stunned
      ? 0
      : speedRatio > 1.15
      ? Math.min(0.16, (speedRatio - 1.15) * 0.14)
      : 0;

  if (dodgeChance > 0 && Math.random() < dodgeChance) {
    return {
      damage: 0,
      dodged: true,
      isCrit: false,
      typeMult: getElementDamageMultiplier(moveElement, defender.element || 'neutral'),
      shieldBroken: false,
      drainHeal: 0,
      recoilDamage: 0,
      nextAttackerStatus: { ...attackerStatus, charged: false },
      nextDefenderStatus: { ...defenderStatus },
      effectTags: ['DODGED!'],
      effectSummary: `${defender.name} evaded with superior Speed!`,
    };
  }

  const typeMult = getElementDamageMultiplier(moveElement, defender.element || 'neutral');
  const crit = rollCriticalHit({
    attackerSpd: atkSpd,
    defenderSpd: defSpd,
    isCharged: attackerStatus.charged,
    isSpecial: isSignature || isTechnique,
    bonusChance: bonusCritChance,
  });

  const chargeMult = attackerStatus.charged ? (isSignature ? 1.65 : 1.55) : isSignature ? 1.26 : 1.0;
  const brainsBonus =
    isSignature || isTechnique
      ? Math.floor((attacker.brains || Math.round(atkVal * 0.75)) * (isSignature ? 0.14 : 0.18))
      : 0;

  const isPierce = tacticalEffect === 'pierce';
  const effectiveDefenderDef = isPierce ? defVal * 0.55 : defVal;
  const defMitigation = effectiveDefenderDef * (defenderStatus.defending && !isPierce ? 0.66 : 0.3);

  const rawPowerCore = isSignature
    ? movePower * chargeMult + atkVal * 0.34 + brainsBonus
    : isTechnique
    ? movePower * 1.15 * chargeMult + atkVal * 0.4 + brainsBonus
    : atkVal * 0.94 * chargeMult;

  const preShield = Math.max(
    isSignature ? 18 : isTechnique ? 14 : 9,
    Math.floor((rawPowerCore - defMitigation) * typeMult * crit.multiplier)
  );
  const tierScaled = Math.max(4, Math.floor(preShield * damageScaleMult * timingDamageMult));
  const shieldBroken = Boolean(defenderStatus.defending && isPierce);
  const damage =
    defenderStatus.defending && !isPierce ? Math.max(3, Math.floor(tierScaled * 0.4)) : tierScaled;

  // Apply secondary tactical effect
  const nextAttackerStatus: CombatStatusState = { ...attackerStatus, charged: false };
  const nextDefenderStatus: CombatStatusState = {
    ...defenderStatus,
    defending: shieldBroken ? false : defenderStatus.defending,
  };

  const effectTags: string[] = [];
  const effectNotes: string[] = [];
  let drainHeal = 0;
  let recoilDamage = 0;

  if (shieldBroken) {
    effectTags.push('SHIELD BROKEN!');
    effectNotes.push('Pierced through Digi-Shield');
  }

  const procChance = isSignature ? 0.42 : 0.62;
  if (tacticalEffect) {
    switch (tacticalEffect) {
      case 'burn':
        if (nextDefenderStatus.burnTurns <= 0 && Math.random() < procChance) {
          nextDefenderStatus.burnTurns = 3;
          effectTags.push('BURNED!');
          effectNotes.push(`${defender.name} is Burned (3 turns)`);
        }
        break;
      case 'poison':
        if (nextDefenderStatus.poisonTurns <= 0 && Math.random() < procChance + 0.08) {
          nextDefenderStatus.poisonTurns = 3;
          effectTags.push('POISONED!');
          effectNotes.push(`${defender.name} is Poisoned (3 turns)`);
        }
        break;
      case 'chill':
        if (nextDefenderStatus.spdStage > -2 && Math.random() < procChance + 0.08) {
          nextDefenderStatus.spdStage = clampStage(nextDefenderStatus.spdStage - 1);
          effectTags.push('SPD -1');
          effectNotes.push(`${defender.name} Speed fell`);
        }
        break;
      case 'break_def':
        if (nextDefenderStatus.defStage > -2 && Math.random() < procChance + 0.08) {
          nextDefenderStatus.defStage = clampStage(nextDefenderStatus.defStage - 1);
          effectTags.push('DEF -1');
          effectNotes.push(`${defender.name} Defense cracked`);
        }
        break;
      case 'break_atk':
        if (nextDefenderStatus.atkStage > -2 && Math.random() < procChance + 0.08) {
          nextDefenderStatus.atkStage = clampStage(nextDefenderStatus.atkStage - 1);
          effectTags.push('ATK -1');
          effectNotes.push(`${defender.name} Offense dropped`);
        }
        break;
      case 'stun':
        if (!nextDefenderStatus.stunned && Math.random() < (isSignature ? 0.28 : 0.34)) {
          nextDefenderStatus.stunned = true;
          effectTags.push('STUNNED!');
          effectNotes.push(`${defender.name} is Stunned`);
        }
        break;
      case 'drain':
        drainHeal = Math.max(4, Math.round(damage * 0.35));
        effectTags.push(`+${drainHeal} HP`);
        effectNotes.push(`${attacker.name} drained ${drainHeal} HP`);
        break;
      case 'recoil':
        recoilDamage = Math.max(3, Math.round(damage * 0.12));
        effectNotes.push(`${attacker.name} took ${recoilDamage} recoil`);
        break;
      case 'boost_atk':
        if (nextAttackerStatus.atkStage < 2) {
          nextAttackerStatus.atkStage = clampStage(nextAttackerStatus.atkStage + 1);
          effectTags.push('ATK +1');
          effectNotes.push(`${attacker.name} Offense rose`);
        }
        break;
      case 'boost_def':
        if (nextAttackerStatus.defStage < 2) {
          nextAttackerStatus.defStage = clampStage(nextAttackerStatus.defStage + 1);
          effectTags.push('DEF +1');
          effectNotes.push(`${attacker.name} Defense rose`);
        }
        break;
      case 'boost_spd':
        if (nextAttackerStatus.spdStage < 2) {
          nextAttackerStatus.spdStage = clampStage(nextAttackerStatus.spdStage + 1);
          effectTags.push('SPD +1');
          effectNotes.push(`${attacker.name} Speed rose`);
        }
        break;
      case 'pierce':
        if (!shieldBroken) {
          effectNotes.push('Pierced armor DEF');
        }
        break;
    }
  }

  return {
    damage,
    dodged: false,
    isCrit: crit.isCrit,
    typeMult,
    shieldBroken,
    drainHeal,
    recoilDamage,
    nextAttackerStatus,
    nextDefenderStatus,
    effectTags,
    effectSummary: effectNotes.join(' · '),
  };
}

export function tickEndOfTurnStatuses(
  fighter: BattleFighter,
  status: CombatStatusState
): {
  totalDotDamage: number;
  nextStatus: CombatStatusState;
  logs: string[];
} {
  let totalDotDamage = 0;
  const logs: string[] = [];
  const nextStatus: CombatStatusState = { ...status };

  if (nextStatus.burnTurns > 0) {
    const dmg = Math.max(4, Math.round(fighter.maxHp * 0.05));
    totalDotDamage += dmg;
    nextStatus.burnTurns -= 1;
    logs.push(`${fighter.name} took ${dmg} Burn damage!`);
  }
  if (nextStatus.poisonTurns > 0) {
    const dmg = Math.max(5, Math.round(fighter.maxHp * 0.06));
    totalDotDamage += dmg;
    nextStatus.poisonTurns -= 1;
    logs.push(`${fighter.name} took ${dmg} Poison damage!`);
  }

  return { totalDotDamage, nextStatus, logs };
}

export type AiActionChoice =
  | { kind: 'signature' }
  | { kind: 'technique'; move: LearnableBattleMove }
  | { kind: 'basic'; ranged: boolean }
  | { kind: 'shield' }
  | { kind: 'charge' };

export function chooseSmartAiAction(params: {
  opponent: BattleFighter;
  player: BattleFighter;
  oppStatus: CombatStatusState;
  playerStatus: CombatStatusState;
  oppSpecies?: DigimonSpecies;
  preferSpecialBias?: number; // e.g., 0.12 in late Adventure waves
}): AiActionChoice {
  const { opponent, player, oppStatus, playerStatus, oppSpecies, preferSpecialBias = 0 } = params;
  const oppMp = opponent.mp ?? 0;
  const oppTechniques =
    opponent.equippedMoves && opponent.equippedMoves.length > 0
      ? (opponent.equippedMoves as LearnableBattleMove[])
      : getOpponentTechniquesForSpecies(oppSpecies);

  // 1. Tactical Shield when player is charged or threatening Signature while opponent is still healthy
  const playerThreatensBurst = playerStatus.charged || player.sp >= 50;
  if (
    playerThreatensBurst &&
    !oppStatus.defending &&
    opponent.currentHp > opponent.maxHp * 0.28 &&
    Math.random() < 0.32
  ) {
    return { kind: 'shield' };
  }

  // 2. Signature Move when SP >= 50
  const sigEl = mapMoveTypeToElement(opponent.signatureMove, oppSpecies);
  const sigMult = getElementDamageMultiplier(sigEl, player.element || 'neutral');
  if (opponent.sp >= 50) {
    const sigChance =
      (sigMult > 1 ? 0.72 : sigMult < 1 ? 0.32 : 0.5) + preferSpecialBias + (oppStatus.charged ? 0.35 : 0);
    if (Math.random() < sigChance) {
      return { kind: 'signature' };
    }
  }

  // 3. Evaluate affordable MP techniques tactically
  const affordable = oppTechniques.filter((m) => oppMp >= m.mpCost);
  if (affordable.length > 0 && Math.random() < 0.76) {
    const scored = affordable.map((move) => {
      const mult = getElementDamageMultiplier(move.element, player.element || 'neutral');
      let score = move.power * mult;
      if (mult > 1) score += 26;
      if (mult < 1) score -= 18;

      if (move.tacticalEffect === 'pierce' && playerStatus.defending) score += 38;
      if (move.tacticalEffect === 'break_def' && player.def > opponent.atk * 0.95 && playerStatus.defStage > -2) score += 24;
      if (move.tacticalEffect === 'drain' && opponent.currentHp < opponent.maxHp * 0.65) score += 26;
      if (move.tacticalEffect === 'burn' && playerStatus.burnTurns === 0) score += 18;
      if (move.tacticalEffect === 'poison' && playerStatus.poisonTurns === 0) score += 18;
      if (move.tacticalEffect === 'chill' && playerStatus.spdStage > -2 && player.spd >= opponent.spd) score += 18;
      if (move.tacticalEffect === 'boost_atk' && oppStatus.atkStage < 1) score += 16;
      if (move.tacticalEffect === 'boost_def' && oppStatus.defStage < 1) score += 14;
      if (move.tacticalEffect === 'boost_spd' && oppStatus.spdStage < 1) score += 15;
      score += Math.random() * 14;
      return { move, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return { kind: 'technique', move: scored[0].move };
  }

  // 4. Tactical Charge if low SP & low MP
  if (
    !oppStatus.charged &&
    opponent.sp < 50 &&
    oppMp < 15 &&
    opponent.currentHp > opponent.maxHp * 0.4 &&
    Math.random() < 0.25
  ) {
    return { kind: 'charge' };
  }

  // 5. Fallback Basic Attack (melee or ranged)
  return { kind: 'basic', ranged: Math.random() < 0.42 };
}

export interface HudStatusPill {
  label: string;
  className: string;
}

export function getStatusHudPills(status: CombatStatusState): HudStatusPill[] {
  const pills: HudStatusPill[] = [];
  if (status.defending) {
    pills.push({ label: 'SHIELD', className: 'bg-cyan-950/90 border-cyan-400/60 text-cyan-200' });
  }
  if (status.charged) {
    pills.push({ label: 'CHARGED', className: 'bg-amber-950/90 border-amber-400/60 text-amber-200' });
  }
  if (status.stunned) {
    pills.push({ label: 'STUN', className: 'bg-yellow-950/90 border-yellow-400/70 text-yellow-200' });
  }
  if (status.burnTurns > 0) {
    pills.push({ label: `BRN ${status.burnTurns}`, className: 'bg-orange-950/90 border-orange-500/70 text-orange-300' });
  }
  if (status.poisonTurns > 0) {
    pills.push({ label: `PSN ${status.poisonTurns}`, className: 'bg-lime-950/90 border-lime-500/70 text-lime-300' });
  }
  if (status.atkStage !== 0) {
    pills.push({
      label: `ATK${status.atkStage > 0 ? `+${status.atkStage}` : status.atkStage}`,
      className:
        status.atkStage > 0
          ? 'bg-rose-950/90 border-rose-400/60 text-rose-200'
          : 'bg-slate-900 border-slate-600 text-slate-300',
    });
  }
  if (status.defStage !== 0) {
    pills.push({
      label: `DEF${status.defStage > 0 ? `+${status.defStage}` : status.defStage}`,
      className:
        status.defStage > 0
          ? 'bg-sky-950/90 border-sky-400/60 text-sky-200'
          : 'bg-slate-900 border-slate-600 text-slate-300',
    });
  }
  if (status.spdStage !== 0) {
    pills.push({
      label: `SPD${status.spdStage > 0 ? `+${status.spdStage}` : status.spdStage}`,
      className:
        status.spdStage > 0
          ? 'bg-teal-950/90 border-teal-400/60 text-teal-200'
          : 'bg-slate-900 border-slate-600 text-slate-300',
    });
  }
  return pills;
}

export function formatElementTag(element: AttackElement): string {
  return ATTACK_ELEMENT_META[element]?.label || 'Neutral';
}
