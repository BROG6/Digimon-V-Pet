import {
  AssistStanceId,
  AttackElement,
  BattleDirectiveId,
  BattleFighter,
  CrestMasteryNodeId,
  DigimonSpecies,
  DigimonStage,
  OverclockState,
  PartnerPostcardOption,
  PartnerPostcardState,
  PetState,
  SpecialItemId,
} from '../types/digimon';
import {
  CombatStatusState,
  getEffectiveDef,
} from './battleMechanics';
import {
  getElementDamageMultiplier,
  mapMoveTypeToElement,
} from '../data/battleTechniques';
import { getPrimaryRaisingQuirk } from './tamerFeaturesEngine';
import { getRoomWeatherSpec } from './roomWeather';

// ---------------------------------------------------------------------------
// 1. X-Overclock Awakening (Boss Core + Data Shard Timed Battle Surge)
// ---------------------------------------------------------------------------

export const OVERCLOCK_COST = {
  cores: 2,
  shards: 8,
} as const;

export const OVERCLOCK_GRANT_BATTLES = 4;

export interface OverclockBonuses {
  active: boolean;
  battlesRemaining: number;
  atkMult: number;
  defMult: number;
  spdMult: number;
  overdriveChargeMult: number;
  multiHitPct: number;
  triggeredCount: number;
}

export function isXOverclockActive(pet: PetState): boolean {
  const oc = pet.companionSystems?.overclockState;
  return Boolean(oc && oc.activeBattles > 0);
}

export function getXOverclockBonuses(pet: PetState): OverclockBonuses {
  const oc = pet.companionSystems?.overclockState;
  if (!oc || oc.activeBattles <= 0) {
    return {
      active: false,
      battlesRemaining: 0,
      atkMult: 1,
      defMult: 1,
      spdMult: 1,
      overdriveChargeMult: 1,
      multiHitPct: 0,
      triggeredCount: oc?.triggeredCount ?? 0,
    };
  }
  return {
    active: true,
    battlesRemaining: oc.activeBattles,
    atkMult: 1 + Math.max(0, oc.atkPct) / 100,
    defMult: 1 + Math.max(0, oc.defPct) / 100,
    spdMult: 1 + Math.max(0, oc.spdPct) / 100,
    overdriveChargeMult: 1.35,
    multiHitPct: Math.max(0, Math.min(80, oc.multiHitPct)),
    triggeredCount: oc.triggeredCount ?? 0,
  };
}

export function canTriggerXOverclock(pet: PetState): boolean {
  if (pet.isDead || pet.isFrozen || pet.stage === 'egg') return false;
  const cores = pet.companionSystems?.bossCores ?? 0;
  const shards = pet.companionSystems?.dataShards ?? 0;
  return cores >= OVERCLOCK_COST.cores && shards >= OVERCLOCK_COST.shards;
}

export function triggerXOverclockOnPet(
  pet: PetState
): { nextPet: PetState; state: OverclockState } | null {
  if (!canTriggerXOverclock(pet)) return null;
  const prev = pet.companionSystems?.overclockState;
  const nextState: OverclockState = {
    activeBattles: Math.min(12, (prev?.activeBattles ?? 0) + OVERCLOCK_GRANT_BATTLES),
    atkPct: 18,
    defPct: 15,
    spdPct: 16,
    multiHitPct: 32,
    triggeredCount: (prev?.triggeredCount ?? 0) + 1,
  };
  return {
    nextPet: {
      ...pet,
      companionSystems: {
        ...(pet.companionSystems || {}),
        bossCores: Math.max(0, (pet.companionSystems?.bossCores ?? 0) - OVERCLOCK_COST.cores),
        dataShards: Math.max(0, (pet.companionSystems?.dataShards ?? 0) - OVERCLOCK_COST.shards),
        overclockState: nextState,
      },
    },
    state: nextState,
  };
}

export function consumeXOverclockBattleCharge(pet: PetState): PetState {
  const oc = pet.companionSystems?.overclockState;
  if (!oc || oc.activeBattles <= 0) return pet;
  const remaining = Math.max(0, oc.activeBattles - 1);
  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      overclockState:
        remaining > 0
          ? { ...oc, activeBattles: remaining }
          : { ...oc, activeBattles: 0 },
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Crest Mastery Tree (Cross-Generation Permanent Account Perks)
// ---------------------------------------------------------------------------

export interface CrestMasteryNodeSpec {
  id: CrestMasteryNodeId;
  name: string;
  crestLabel: string;
  requiredRelicId: SpecialItemId;
  adventureZoneId: string;
  adventureZoneName: string;
  shortEffect: string;
  description: string;
  coreCost: number;
  shardCost: number;
  bitCost: number;
  accentClass: string;
  borderClass: string;
}

export const CREST_MASTERY_NODES: CrestMasteryNodeSpec[] = [
  {
    id: 'knowledge_mp_flow',
    name: 'Circuit of Knowledge',
    crestLabel: 'Knowledge',
    requiredRelicId: 'knowledge_crest',
    adventureZoneId: 'emerald-jungle',
    adventureZoneName: 'Emerald File Jungle',
    shortEffect: '-15% Technique & Signature MP Cost',
    description: 'Refines data conduits so every special move and signature attack costs 15% less MP.',
    coreCost: 3,
    shardCost: 16,
    bitCost: 3200,
    accentClass: 'text-violet-300',
    borderClass: 'border-violet-500/45 bg-violet-950/20',
  },
  {
    id: 'reliability_tide',
    name: 'Tide of Reliability',
    crestLabel: 'Reliability',
    requiredRelicId: 'reliability_crest',
    adventureZoneId: 'net-ocean',
    adventureZoneName: 'Abyssal Net Ocean',
    shortEffect: '+15% Status Resist · +8% Post-Battle HP',
    description: 'Steadies your partner with deep-sea calm, resisting ailments and recovering 8% HP after battles.',
    coreCost: 3,
    shardCost: 16,
    bitCost: 3200,
    accentClass: 'text-cyan-300',
    borderClass: 'border-cyan-500/45 bg-cyan-950/20',
  },
  {
    id: 'hope_second_wind',
    name: 'Miracle of Hope',
    crestLabel: 'Hope',
    requiredRelicId: 'hope_crest',
    adventureZoneId: 'frost-tundra',
    adventureZoneName: 'Frostfang Tundra',
    shortEffect: 'Survive lethal hit once/battle at 20% HP',
    description: 'Once per battle, endures a fatal blow at 20% Max HP and surges with +1 ATK stage.',
    coreCost: 6,
    shardCost: 32,
    bitCost: 7500,
    accentClass: 'text-amber-300',
    borderClass: 'border-amber-400/55 bg-amber-950/25',
  },
  {
    id: 'friendship_tag_link',
    name: 'Bond of Love',
    crestLabel: 'Love',
    requiredRelicId: 'love_crest',
    adventureZoneId: 'tempest-spire',
    adventureZoneName: 'Tempest Sky Spire',
    shortEffect: '+8% Base SPD · +20% Tag Assist Power',
    description: 'Deepens backup synchronization for faster initiative and harder Tag Assist strikes.',
    coreCost: 3,
    shardCost: 16,
    bitCost: 3400,
    accentClass: 'text-pink-300',
    borderClass: 'border-pink-500/45 bg-pink-950/20',
  },
  {
    id: 'courage_overdrive',
    name: 'Flame of Courage',
    crestLabel: 'Courage',
    requiredRelicId: 'courage_crest',
    adventureZoneId: 'pyro-caldera',
    adventureZoneName: 'Pyro Dragon Caldera',
    shortEffect: '+15% Overdrive DMG · +18% Charge Rate',
    description: 'Supercharges Crest Overdrive strikes and accelerates gauge buildup in combat.',
    coreCost: 3,
    shardCost: 18,
    bitCost: 3500,
    accentClass: 'text-orange-300',
    borderClass: 'border-orange-500/45 bg-orange-950/20',
  },
  {
    id: 'reliability_bastion',
    name: 'Bastion of Destiny',
    crestLabel: 'Destiny',
    requiredRelicId: 'destiny_egg',
    adventureZoneId: 'cyber-factory',
    adventureZoneName: 'Chrome Cyber Factory',
    shortEffect: '+10% Base DEF · +30% Shield Guard',
    description: 'Reinforces Chrome armor and empowers Guard & Defend shields against heavy blows.',
    coreCost: 3,
    shardCost: 18,
    bitCost: 3600,
    accentClass: 'text-sky-300',
    borderClass: 'border-sky-500/45 bg-sky-950/20',
  },
  {
    id: 'light_renewal',
    name: 'Prism of Light',
    crestLabel: 'Light',
    requiredRelicId: 'light_crest',
    adventureZoneId: 'dark-citadel',
    adventureZoneName: 'Dark Area Citadel',
    shortEffect: '+25% Status Resist · +6% Post-Battle HP',
    description: 'Purifies digital toxins, resisting Burn/Poison and restoring 6% HP after battles.',
    coreCost: 4,
    shardCost: 22,
    bitCost: 4500,
    accentClass: 'text-fuchsia-300',
    borderClass: 'border-fuchsia-500/45 bg-fuchsia-950/20',
  },
];

export function hasRequiredCrestForNode(pet: PetState, node: CrestMasteryNodeSpec): boolean {
  const owned = pet.ownedSpecialItems || [];
  if (owned.includes(node.requiredRelicId)) return true;
  if (node.adventureZoneId && (pet.adventureClearedWave?.[node.adventureZoneId] ?? 0) >= 6) {
    return true;
  }
  return false;
}

export function getUnlockedCrestNodes(pet: PetState): CrestMasteryNodeId[] {
  const raw = pet.companionSystems?.crestMasteryNodes || [];
  if (raw.length === 0) return [];
  const validNodeIds = new Set(
    CREST_MASTERY_NODES.filter((node) => hasRequiredCrestForNode(pet, node)).map((n) => n.id)
  );
  return raw.filter((id) => validNodeIds.has(id));
}

export function canUnlockCrestNode(pet: PetState, nodeId: CrestMasteryNodeId): boolean {
  const unlocked = getUnlockedCrestNodes(pet);
  if (unlocked.includes(nodeId)) return false;
  const spec = CREST_MASTERY_NODES.find((n) => n.id === nodeId);
  if (!spec) return false;
  if (!hasRequiredCrestForNode(pet, spec)) return false;
  const cores = pet.companionSystems?.bossCores ?? 0;
  const shards = pet.companionSystems?.dataShards ?? 0;
  const bits = pet.digiBits ?? 0;
  return cores >= spec.coreCost && shards >= spec.shardCost && bits >= spec.bitCost;
}

export function unlockCrestNodeOnPet(
  pet: PetState,
  nodeId: CrestMasteryNodeId
): { nextPet: PetState; node: CrestMasteryNodeSpec } | null {
  if (!canUnlockCrestNode(pet, nodeId)) return null;
  const node = CREST_MASTERY_NODES.find((n) => n.id === nodeId);
  if (!node) return null;
  const current = getUnlockedCrestNodes(pet);
  return {
    nextPet: {
      ...pet,
      digiBits: Math.max(0, (pet.digiBits ?? 0) - node.bitCost),
      companionSystems: {
        ...(pet.companionSystems || {}),
        bossCores: Math.max(0, (pet.companionSystems?.bossCores ?? 0) - node.coreCost),
        dataShards: Math.max(0, (pet.companionSystems?.dataShards ?? 0) - node.shardCost),
        crestMasteryNodes: [...current, node.id],
      },
    },
    node,
  };
}

export interface CrestMasteryBonuses {
  unlockedCount: number;
  overdriveDmgMult: number;
  overdriveChargeMult: number;
  mpCostMult: number;
  defMult: number;
  guardPowerMult: number;
  spdMult: number;
  assistPowerMult: number;
  statusResistPct: number;
  postBattleHealPct: number;
  hasSecondWind: boolean;
}

export function getCrestMasteryBonuses(pet: PetState): CrestMasteryBonuses {
  const set = new Set(getUnlockedCrestNodes(pet));
  return {
    unlockedCount: set.size,
    overdriveDmgMult: set.has('courage_overdrive') ? 1.15 : 1,
    overdriveChargeMult: set.has('courage_overdrive') ? 1.18 : 1,
    mpCostMult: set.has('knowledge_mp_flow') ? 0.85 : 1,
    defMult: set.has('reliability_bastion') ? 1.1 : 1,
    guardPowerMult: set.has('reliability_bastion') ? 1.3 : 1,
    spdMult: set.has('friendship_tag_link') ? 1.08 : 1,
    assistPowerMult: set.has('friendship_tag_link') ? 1.2 : 1,
    statusResistPct: (set.has('light_renewal') ? 25 : 0) + (set.has('reliability_tide') ? 15 : 0),
    postBattleHealPct: (set.has('light_renewal') ? 0.06 : 0) + (set.has('reliability_tide') ? 0.08 : 0),
    hasSecondWind: set.has('hope_second_wind'),
  };
}

export function getDiscountedMpCost(baseCost: number, mpCostMult: number): number {
  if (baseCost <= 0) return 0;
  return Math.max(1, Math.round(baseCost * mpCostMult));
}

// ---------------------------------------------------------------------------
// 3. Assist Partner Tactical Stances & Tag Affinity
// ---------------------------------------------------------------------------

export interface AssistStanceSpec {
  id: AssistStanceId;
  name: string;
  shortLabel: string;
  description: string;
  dmgMult: number;
  accentClass: string;
  borderClass: string;
}

export const ASSIST_STANCES: AssistStanceSpec[] = [
  {
    id: 'vanguard',
    name: 'Vanguard Strike',
    shortLabel: '1.35x DMG + ATK Up',
    description: 'Maximizes raw assist burst damage and grants +1 ATK Stage.',
    dmgMult: 1.35,
    accentClass: 'text-rose-300',
    borderClass: 'border-rose-500/45 bg-rose-950/20',
  },
  {
    id: 'medic',
    name: 'Field Medic',
    shortLabel: 'Heal 24% HP + Cleanse',
    description: 'Delivers an assist strike while healing 24% Max HP and cleansing Burn/Poison.',
    dmgMult: 0.95,
    accentClass: 'text-emerald-300',
    borderClass: 'border-emerald-500/45 bg-emerald-950/20',
  },
  {
    id: 'aegis',
    name: 'Aegis Barrier',
    shortLabel: 'Guard + +2 DEF Stage',
    description: 'Raises an immediate Guard Shield and fortifies DEF by +2 stages.',
    dmgMult: 0.95,
    accentClass: 'text-sky-300',
    borderClass: 'border-sky-500/45 bg-sky-950/20',
  },
  {
    id: 'breaker',
    name: 'Armor Breaker',
    shortLabel: 'DEF -2 · ATK -1',
    description: 'Shatters enemy defenses (-2 DEF stage) and weakens enemy ATK (-1 stage).',
    dmgMult: 1.12,
    accentClass: 'text-amber-300',
    borderClass: 'border-amber-500/45 bg-amber-950/20',
  },
];

export function getAssistStanceSpec(stanceId?: AssistStanceId | null): AssistStanceSpec {
  return ASSIST_STANCES.find((s) => s.id === stanceId) || ASSIST_STANCES[0];
}

export interface AssistAffinityInfo {
  xp: number;
  level: number;
  label: string;
  powerMult: number;
  nextLevelXp: number | null;
}

const AFFINITY_THRESHOLDS = [0, 3, 8, 16, 28];

export function getAssistAffinityInfo(pet: PetState, speciesId?: string | null): AssistAffinityInfo {
  const xp = speciesId ? Math.max(0, pet.companionSystems?.assistAffinity?.[speciesId] ?? 0) : 0;
  let level = 1;
  for (let i = 0; i < AFFINITY_THRESHOLDS.length; i++) {
    if (xp >= AFFINITY_THRESHOLDS[i]) level = i + 1;
  }
  const labels = ['Rookie Link', 'Synced', 'Trusted Duo', 'Twin Resonance', 'Soulbound'];
  const nextThreshold = level < 5 ? AFFINITY_THRESHOLDS[level] : null;
  return {
    xp,
    level,
    label: labels[level - 1] || 'Rookie Link',
    powerMult: 1 + (level - 1) * 0.08,
    nextLevelXp: nextThreshold,
  };
}

export function recordAssistBondOnPet(
  pet: PetState,
  speciesId?: string | null,
  xpGain: number = 2
): PetState {
  if (!speciesId) return pet;
  const currentMap = pet.companionSystems?.assistAffinity || {};
  const nextXp = Math.min(999, (currentMap[speciesId] ?? 0) + Math.max(1, xpGain));
  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      assistAffinity: {
        ...currentMap,
        [speciesId]: nextXp,
      },
    },
  };
}

const clampStageLocal = (v: number) => Math.max(-3, Math.min(3, v));

export function resolveEnhancedAssistStrike(params: {
  pet?: PetState;
  assistSpecies: DigimonSpecies;
  playerFighter: BattleFighter;
  opponentFighter: BattleFighter;
  playerStatus: CombatStatusState;
  opponentStatus: CombatStatusState;
  stanceId?: AssistStanceId;
}): {
  damage: number;
  moveElement: AttackElement;
  typeMult: number;
  healHp: number;
  restoreMp: number;
  restoreSp: number;
  bonusLabel: string;
  stanceName: string;
  affinityLevel: number;
  nextPlayerStatus: CombatStatusState;
  nextOpponentStatus: CombatStatusState;
} {
  const { assistSpecies, playerFighter, opponentFighter, playerStatus, opponentStatus, pet } = params;
  const stance = getAssistStanceSpec(params.stanceId || pet?.companionSystems?.assistStance);
  const affinity = pet ? getAssistAffinityInfo(pet, assistSpecies.id) : { level: 1, powerMult: 1 };
  const crestBonus = pet ? getCrestMasteryBonuses(pet) : { assistPowerMult: 1 };

  const moveElement = mapMoveTypeToElement(assistSpecies.signatureMove, assistSpecies);
  const typeMult = getElementDamageMultiplier(moveElement, opponentFighter.element || 'neutral');
  const stageScaleMap: Record<DigimonStage, number> = {
    egg: 0.6,
    fresh: 0.72,
    'in-training': 0.85,
    rookie: 1.0,
    champion: 1.18,
    ultimate: 1.35,
    mega: 1.52,
  };
  const stageScale = stageScaleMap[assistSpecies.stage] || 1.0;
  const baseAttack = Math.max(playerFighter.atk, assistSpecies.baseAtk * 0.9);
  const powerFactor = 0.85 + Math.min(85, assistSpecies.signatureMove.power) / 110;
  const oppDef = Math.max(10, getEffectiveDef(opponentFighter, opponentStatus));
  const rawDamage =
    ((baseAttack * powerFactor * stageScale) / (1 + oppDef * 0.011)) *
    typeMult *
    stance.dmgMult *
    affinity.powerMult *
    crestBonus.assistPowerMult;
  const damage = Math.max(14, Math.round(rawDamage * (0.96 + Math.random() * 0.1)));

  let healHp = 0;
  let restoreMp = 0;
  let restoreSp = 0;
  const tags: string[] = [];
  const nextPlayerStatus: CombatStatusState = { ...playerStatus };
  const nextOpponentStatus: CombatStatusState = { ...opponentStatus };

  // Attribute baseline
  if (assistSpecies.attribute === 'Vaccine') {
    const h = Math.max(10, Math.round(playerFighter.maxHp * 0.14));
    healHp += h;
    nextPlayerStatus.burnTurns = 0;
    nextPlayerStatus.poisonTurns = 0;
  } else if (assistSpecies.attribute === 'Data') {
    restoreMp += 20;
    restoreSp += 22;
    tags.push('+20 MP');
  } else if (assistSpecies.attribute === 'Virus') {
    nextOpponentStatus.burnTurns = Math.max(nextOpponentStatus.burnTurns, 2);
    nextOpponentStatus.defStage = clampStageLocal(nextOpponentStatus.defStage - 1);
    tags.push('Burn');
  } else {
    nextPlayerStatus.atkStage = clampStageLocal(nextPlayerStatus.atkStage + 1);
  }

  // Tactical Stance overlay
  if (stance.id === 'vanguard') {
    nextPlayerStatus.atkStage = clampStageLocal(nextPlayerStatus.atkStage + 1);
    tags.push('Vanguard ATK+1');
  } else if (stance.id === 'medic') {
    const stanceHeal = Math.max(16, Math.round(playerFighter.maxHp * 0.22 * affinity.powerMult));
    healHp += stanceHeal;
    nextPlayerStatus.burnTurns = 0;
    nextPlayerStatus.poisonTurns = 0;
    tags.push(`+${healHp} HP & Cleanse`);
  } else if (stance.id === 'aegis') {
    nextPlayerStatus.defending = true;
    nextPlayerStatus.defStage = clampStageLocal(nextPlayerStatus.defStage + 2);
    tags.push('Aegis Guard · DEF+2');
  } else if (stance.id === 'breaker') {
    nextOpponentStatus.defStage = clampStageLocal(nextOpponentStatus.defStage - 2);
    nextOpponentStatus.atkStage = clampStageLocal(nextOpponentStatus.atkStage - 1);
    tags.push('Armor Break -2 DEF');
  }

  if (healHp > 0 && stance.id !== 'medic') {
    tags.unshift(`+${healHp} HP`);
  }

  return {
    damage,
    moveElement,
    typeMult,
    healHp,
    restoreMp,
    restoreSp,
    bonusLabel: tags.join(' · ') || stance.name,
    stanceName: stance.name,
    affinityLevel: affinity.level,
    nextPlayerStatus,
    nextOpponentStatus,
  };
}

// ---------------------------------------------------------------------------
// 4. High-Stakes Battle Directives
// ---------------------------------------------------------------------------

export interface BattleDirectiveSpec {
  id: BattleDirectiveId;
  name: string;
  ruleText: string;
  rewardText: string;
  accentClass: string;
  borderClass: string;
}

export const BATTLE_DIRECTIVES: BattleDirectiveSpec[] = [
  {
    id: 'no_recovery',
    name: 'Ironman Protocol',
    ruleText: 'Recovery Disks locked during battle',
    rewardText: '+55% Bits · +1 Data Shard on win',
    accentClass: 'text-amber-300',
    borderClass: 'border-amber-500/45 bg-amber-950/20',
  },
  {
    id: 'glass_cannon',
    name: 'Overvoltage Clash',
    ruleText: '+35% All Damage Dealt & Taken',
    rewardText: '+50% Bits/EXP · Boss Core chance',
    accentClass: 'text-rose-300',
    borderClass: 'border-rose-500/45 bg-rose-950/20',
  },
  {
    id: 'hyper_blitz',
    name: 'Hyper-Blitz Foes',
    ruleText: 'Foes gain +22% ATK & +22% SPD',
    rewardText: '+45% Bits · +2 Data Shards on win',
    accentClass: 'text-cyan-300',
    borderClass: 'border-cyan-500/45 bg-cyan-950/20',
  },
];

export function getActiveBattleDirectives(pet: PetState): BattleDirectiveId[] {
  return pet.companionSystems?.activeBattleDirectives || [];
}

export function toggleBattleDirectiveOnPet(
  pet: PetState,
  directiveId: BattleDirectiveId
): PetState {
  const cur = getActiveBattleDirectives(pet);
  const exists = cur.includes(directiveId);
  const next = exists ? cur.filter((id) => id !== directiveId) : [...cur, directiveId].slice(0, 3);
  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      activeBattleDirectives: next,
    },
  };
}

export interface BattleDirectiveModifiers {
  activeIds: BattleDirectiveId[];
  blockRecovery: boolean;
  playerDmgMult: number;
  enemyDmgMult: number;
  enemyAtkMult: number;
  enemySpdMult: number;
  bitsMult: number;
  expMult: number;
  bonusShardsOnWin: number;
  bonusCoreChanceOnWin: number;
}

export function getBattleDirectiveModifiers(
  directives: BattleDirectiveId[]
): BattleDirectiveModifiers {
  const set = new Set(directives);
  let bitsMult = 1;
  let expMult = 1;
  let bonusShardsOnWin = 0;
  let bonusCoreChanceOnWin = 0;

  if (set.has('no_recovery')) {
    bitsMult += 0.55;
    bonusShardsOnWin += 1;
  }
  if (set.has('glass_cannon')) {
    bitsMult += 0.5;
    expMult += 0.5;
    bonusCoreChanceOnWin += 0.25;
  }
  if (set.has('hyper_blitz')) {
    bitsMult += 0.45;
    bonusShardsOnWin += 2;
  }

  return {
    activeIds: Array.from(set),
    blockRecovery: set.has('no_recovery'),
    playerDmgMult: set.has('glass_cannon') ? 1.35 : 1,
    enemyDmgMult: set.has('glass_cannon') ? 1.35 : 1,
    enemyAtkMult: set.has('hyper_blitz') ? 1.22 : 1,
    enemySpdMult: set.has('hyper_blitz') ? 1.22 : 1,
    bitsMult,
    expMult,
    bonusShardsOnWin,
    bonusCoreChanceOnWin,
  };
}

// ---------------------------------------------------------------------------
// 5. Partner Bedtime Postcards (Interactive Personality Notes)
// ---------------------------------------------------------------------------

function getTodayKey(now: number): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function ensurePartnerPostcard(
  pet: PetState,
  species?: DigimonSpecies,
  now: number = Date.now()
): PartnerPostcardState | null {
  if (pet.stage === 'egg' || pet.isDead || !species) return null;
  const dateKey = getTodayKey(now);
  const existing = pet.companionSystems?.bedtimePostcard;
  if (existing && existing.dateKey === dateKey && existing.options.length > 0) {
    return existing;
  }

  const partnerName = pet.nickname?.trim() || species.name;
  const quirk = getPrimaryRaisingQuirk(pet);
  const weather = getRoomWeatherSpec(pet.roomWeather);
  const lastMeal = pet.companionSystems?.activeMealBuff?.label;
  const wins = pet.battlesWon ?? 0;
  const isNight = new Date(now).getHours() >= 18 || new Date(now).getHours() < 6;

  const seedStr = `${dateKey}:${species.id}:${pet.birthTimestamp}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }

  const headlines = [
    isNight ? `Late-Night Note from ${partnerName}` : `Campfire Postcard from ${partnerName}`,
    `${partnerName}'s Training Journal`,
    `File Island Postcard · ${partnerName}`,
  ];
  const headline = headlines[hash % headlines.length];

  const flavorDetails: string[] = [];
  if (lastMeal) {
    flavorDetails.push(`Still energized from that ${lastMeal}!`);
  } else if ((pet.companionSystems?.fishingRecord?.totalCatches ?? 0) > 0) {
    flavorDetails.push(`The breeze by Digital Lake felt awesome today.`);
  }
  if (quirk) {
    flavorDetails.push(`Being your ${quirk.name} makes every drill feel sharper.`);
  }
  flavorDetails.push(
    `Watching the ${weather.label.toLowerCase()} sky tonight with ${wins} wins logged together makes me want to push even further tomorrow!`
  );

  const options: PartnerPostcardOption[] = [
    {
      id: 'praise_heart',
      label: 'You did amazing today!',
      replyLine: `${partnerName} beams proudly: "With you calling the shots, tomorrow's ours too!" (+8 Bond, +14 Mood, +1 Shard)`,
    },
    {
      id: 'train_hype',
      label: "Let's train harder tomorrow!",
      replyLine: `${partnerName} pumps a fist: "Deal! I'll warm up early at the Arena!" (+8 Bond, +14 Mood, +1 Shard)`,
    },
    {
      id: 'rest_cozy',
      label: 'Get good rest tonight.',
      replyLine: `${partnerName} yawns happily: "Goodnight, Tamer... see you at sunrise!" (+8 Bond, +14 Mood, +1 Shard)`,
    },
  ];

  return {
    id: `postcard-${dateKey}`,
    dateKey,
    headline,
    body: flavorDetails.join(' '),
    options,
    repliedOptionId: null,
    generatedAt: now,
  };
}

export function replyToPostcardOnPet(
  pet: PetState,
  species: DigimonSpecies | undefined,
  optionId: string,
  now: number = Date.now()
): { nextPet: PetState; replyLine: string } | null {
  const postcard = ensurePartnerPostcard(pet, species, now);
  if (!postcard || postcard.repliedOptionId) return null;
  const chosen = postcard.options.find((o) => o.id === optionId);
  if (!chosen) return null;

  const curProfile = pet.tamerProfile;
  const nextBond = Math.min(9999, Math.max(0, (curProfile?.bondScore ?? 0) + 8));

  return {
    nextPet: {
      ...pet,
      happiness: Math.min(100, (pet.happiness ?? 50) + 14),
      tamerProfile: {
        ...(curProfile || {}),
        bondScore: nextBond,
        lastInteractionAt: now,
      },
      companionSystems: {
        ...(pet.companionSystems || {}),
        dataShards: (pet.companionSystems?.dataShards ?? 0) + 1,
        bedtimePostcard: {
          ...postcard,
          repliedOptionId: chosen.id,
        },
      },
    },
    replyLine: chosen.replyLine,
  };
}
