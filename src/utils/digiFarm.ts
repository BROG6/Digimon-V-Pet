import {
  AttackElement,
  BattleFighter,
  DigiFarmExpeditionSlot,
  DigiFarmMissionId,
  DigimonSpecies,
  DigimonStage,
  PetState,
} from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import {
  getElementDamageMultiplier,
  mapMoveTypeToElement,
} from '../data/battleTechniques';
import { CombatStatusState, clampStage, getEffectiveDef } from './battleMechanics';
import { getStageOrderIndex } from './battleMechanics';
import { SKILL_SCROLL_MAP, grantSkillScrollOnPet, rollRandomSkillScrollId } from './techniqueMastery';
import { getAccountTitleAndDigidexPerks } from './tamerWave2Engine';

export interface DigiFarmMissionSpec {
  id: DigiFarmMissionId;
  title: string;
  subtitle: string;
  durationMs: number;
  durationLabel: string;
  minBits: number;
  maxBits: number;
  lootPreview: string;
  accentClass: string;
  borderClass: string;
}

export const DIGI_FARM_MISSIONS: DigiFarmMissionSpec[] = [
  {
    id: 'forage_run',
    title: 'Forage Run',
    subtitle: 'Gather wild food, Data Shards & Bits near File Island outskirts.',
    durationMs: 2 * 60 * 60 * 1000,
    durationLabel: '2 hours',
    minBits: 75,
    maxBits: 115,
    lootPreview: 'Guaranteed: 75–115 Bits, Food, +1–2 Shards · Rare chance: Scroll (~1.5%)',
    accentClass: 'text-emerald-300',
    borderClass: 'border-emerald-500/45',
  },
  {
    id: 'ruins_patrol',
    title: 'Data Ruins Patrol',
    subtitle: 'Explore ancient vaults for combat supplies, Shards & Sirloin.',
    durationMs: 8 * 60 * 60 * 1000,
    durationLabel: '8 hours',
    minBits: 175,
    maxBits: 265,
    lootPreview: 'Guaranteed: 175–265 Bits, +2–4 Shards, Sirloin · Chance: Disk, Core, Scroll (~4%)',
    accentClass: 'text-cyan-300',
    borderClass: 'border-cyan-500/45',
  },
  {
    id: 'dark_area_rift',
    title: 'Dark Area Rift',
    subtitle: 'Brave twisted sectors for Boss Cores & forgotten Skill Scrolls.',
    durationMs: 16 * 60 * 60 * 1000,
    durationLabel: '16 hours',
    minBits: 260,
    maxBits: 390,
    lootPreview: 'Guaranteed: 260–390 Bits, +4–7 Shards · Chance: Core, Disk, Scroll (~8%)',
    accentClass: 'text-purple-300',
    borderClass: 'border-purple-500/45',
  },
  {
    id: 'sovereign_recon',
    title: 'Sovereign Recon',
    subtitle: 'Deep-sector scout mission for Boss Cores, Disks & Skill Scrolls.',
    durationMs: 24 * 60 * 60 * 1000,
    durationLabel: '24 hours',
    minBits: 380,
    maxBits: 540,
    lootPreview: 'Guaranteed: 380–540 Bits, +6–9 Shards, +1 Core · Chance: Disk, Scroll (~12%)',
    accentClass: 'text-amber-300',
    borderClass: 'border-amber-500/45',
  },
];

export function getAvailableFarmSlots(tamerRank: number): number {
  return tamerRank >= 3 ? 3 : 2;
}

export function getStageYieldMultiplier(stage: DigimonStage): number {
  switch (stage) {
    case 'mega':
      return 1.5;
    case 'ultimate':
      return 1.3;
    case 'champion':
      return 1.15;
    case 'rookie':
      return 1.0;
    case 'in-training':
      return 0.92;
    default:
      return 0.85;
  }
}

export function getEligibleFarmPartners(
  pet: PetState,
  unlockedSpeciesIds: string[]
): DigimonSpecies[] {
  const activeFarmIds = new Set(
    (pet.companionSystems?.farmExpeditions || []).map((slot) => slot.speciesId)
  );
  const seen = new Set<string>();
  const list: DigimonSpecies[] = [];

  for (const rawId of unlockedSpeciesIds) {
    if (seen.has(rawId)) continue;
    seen.add(rawId);
    const sp = DIGIMON_DATABASE[rawId];
    if (!sp || sp.stage === 'egg') continue;
    if (sp.id === pet.currentSpeciesId) continue;
    if (activeFarmIds.has(sp.id)) continue;
    list.push(sp);
  }

  return list.sort((a, b) => {
    const stageDiff = getStageOrderIndex(b.stage) - getStageOrderIndex(a.stage);
    if (stageDiff !== 0) return stageDiff;
    return a.name.localeCompare(b.name);
  });
}

export function isSpeciesOnDigiFarm(pet: PetState, speciesId: string | null | undefined): boolean {
  if (!speciesId) return false;
  return (pet.companionSystems?.farmExpeditions || []).some(
    (slot) => slot.speciesId === speciesId
  );
}

export function getActiveBattleAssistSpecies(pet: PetState): DigimonSpecies | undefined {
  const id = pet.companionSystems?.assistPartnerSpeciesId;
  if (!id || id === pet.currentSpeciesId) return undefined;
  if (isSpeciesOnDigiFarm(pet, id)) return undefined;
  const sp = DIGIMON_DATABASE[id];
  return sp && sp.stage !== 'egg' ? sp : undefined;
}

export function getAssistPartnerCandidates(
  pet: PetState,
  unlockedSpeciesIds: string[]
): DigimonSpecies[] {
  const activeFarmIds = new Set(
    (pet.companionSystems?.farmExpeditions || []).map((slot) => slot.speciesId)
  );
  const seen = new Set<string>();
  const list: DigimonSpecies[] = [];

  for (const rawId of unlockedSpeciesIds) {
    if (seen.has(rawId)) continue;
    seen.add(rawId);
    const sp = DIGIMON_DATABASE[rawId];
    if (!sp || sp.stage === 'egg') continue;
    if (sp.id === pet.currentSpeciesId) continue;
    if (activeFarmIds.has(sp.id)) continue;
    list.push(sp);
  }

  return list.sort((a, b) => {
    const stageDiff = getStageOrderIndex(b.stage) - getStageOrderIndex(a.stage);
    if (stageDiff !== 0) return stageDiff;
    return a.name.localeCompare(b.name);
  });
}

export function dispatchFarmExpedition(
  pet: PetState,
  slotIndex: number,
  missionId: DigiFarmMissionId,
  speciesId: string,
  now: number = Date.now()
): PetState {
  const mission =
    DIGI_FARM_MISSIONS.find((m) => m.id === missionId) || DIGI_FARM_MISSIONS[0];
  const existing = [...(pet.companionSystems?.farmExpeditions || [])].filter(
    (s) => s.slotIndex !== slotIndex
  );
  const nextSlot: DigiFarmExpeditionSlot = {
    slotIndex,
    missionId: mission.id,
    speciesId,
    startedAt: now,
    endsAt: now + mission.durationMs,
    durationMs: mission.durationMs,
  };
  const currentAssistId = pet.companionSystems?.assistPartnerSpeciesId;
  const shouldClearAssist = currentAssistId === speciesId;

  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      ...(shouldClearAssist ? { assistPartnerSpeciesId: null } : {}),
      farmExpeditions: [...existing, nextSlot].sort((a, b) => a.slotIndex - b.slotIndex),
    },
  };
}

export function recallFarmExpedition(pet: PetState, slotIndex: number): PetState {
  const remaining = (pet.companionSystems?.farmExpeditions || []).filter(
    (s) => s.slotIndex !== slotIndex
  );
  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      farmExpeditions: remaining,
    },
  };
}

export interface EarlyRecallPreview {
  progressPct: number;
  bitsKept: number;
  shardsKept: number;
  forfeitedPct: number;
  summaryText: string;
}

export function computeEarlyRecallPreview(
  slot: DigiFarmExpeditionSlot,
  now: number = Date.now()
): EarlyRecallPreview {
  const mission =
    DIGI_FARM_MISSIONS.find((m) => m.id === slot.missionId) || DIGI_FARM_MISSIONS[0];
  const sp = DIGIMON_DATABASE[slot.speciesId];
  const stageMult = sp ? getStageYieldMultiplier(sp.stage) : 1.0;

  const progressRatio = Math.min(
    1,
    Math.max(0, (now - slot.startedAt) / Math.max(1, slot.durationMs))
  );
  const progressPct = Math.round(progressRatio * 100);
  // Early recall salvages only 25% of elapsed progress (~75%+ loss) and forfeits cores/scrolls/disks.
  const salvageRatio = progressRatio * 0.25;
  const avgBits = ((mission.minBits + mission.maxBits) / 2) * stageMult;
  const bitsKept = progressRatio >= 0.1 ? Math.max(5, Math.floor(avgBits * salvageRatio)) : 0;
  const shardsKept =
    progressRatio >= 0.55 && (mission.id === 'dark_area_rift' || mission.id === 'sovereign_recon')
      ? 1
      : 0;

  const parts: string[] = [];
  if (bitsKept > 0) parts.push(`+${bitsKept} Bits`);
  if (shardsKept > 0) parts.push(`+${shardsKept} Shard`);
  const summaryText = parts.length > 0 ? parts.join(' · ') : 'No loot salvaged yet';

  return {
    progressPct,
    bitsKept,
    shardsKept,
    forfeitedPct: 75,
    summaryText,
  };
}

export function recallFarmExpeditionWithLoss(
  pet: PetState,
  slotIndex: number,
  now: number = Date.now()
): { nextPet: PetState; preview: EarlyRecallPreview; partnerName: string } | null {
  const slots = pet.companionSystems?.farmExpeditions || [];
  const slot = slots.find((s) => s.slotIndex === slotIndex);
  if (!slot) return null;
  const preview = computeEarlyRecallPreview(slot, now);
  const sp = DIGIMON_DATABASE[slot.speciesId];
  const remaining = slots.filter((s) => s.slotIndex !== slotIndex);
  const nextPet: PetState = {
    ...pet,
    digiBits: (pet.digiBits ?? 0) + preview.bitsKept,
    companionSystems: {
      ...(pet.companionSystems || {}),
      dataShards: (pet.companionSystems?.dataShards ?? 0) + preview.shardsKept,
      farmExpeditions: remaining,
    },
  };
  return {
    nextPet,
    preview,
    partnerName: sp?.name || 'Partner',
  };
}

export interface FarmClaimResult {
  nextPet: PetState;
  bitsGained: number;
  meatGained: number;
  sirloinGained: number;
  mushroomGained: number;
  berryGained: number;
  vitaminGained: number;
  recoverySmallGained: number;
  recoveryMediumGained: number;
  recoveryLargeGained: number;
  recoveryMaxGained: number;
  dataShardsGained: number;
  bossCoresGained: number;
  skillScrollIds: string[];
  summaryText: string;
  partnerName: string;
}

export function claimFarmExpedition(
  pet: PetState,
  slotIndex: number,
  now: number = Date.now()
): FarmClaimResult | null {
  const slots = pet.companionSystems?.farmExpeditions || [];
  const slot = slots.find((s) => s.slotIndex === slotIndex);
  if (!slot || now < slot.endsAt) return null;

  const mission =
    DIGI_FARM_MISSIONS.find((m) => m.id === slot.missionId) || DIGI_FARM_MISSIONS[0];
  const sp = DIGIMON_DATABASE[slot.speciesId];
  const stageMult = sp ? getStageYieldMultiplier(sp.stage) : 1.0;

  const baseBits =
    mission.minBits + Math.floor(Math.random() * (mission.maxBits - mission.minBits + 1));
  const bitsGained = Math.round(baseBits * stageMult);

  let meatGained = 0;
  let sirloinGained = 0;
  let mushroomGained = 0;
  let berryGained = 0;
  let vitaminGained = 0;
  let recoverySmallGained = 0;
  let recoveryMediumGained = 0;
  let recoveryLargeGained = 0;
  let recoveryMaxGained = 0;
  let dataShardsGained = 0;
  let bossCoresGained = 0;
  const skillScrollIds: string[] = [];

  if (mission.id === 'forage_run') {
    meatGained = stageMult >= 1.3 ? 3 : 2;
    mushroomGained = 1 + (Math.random() < 0.6 ? 1 : 0);
    berryGained = 1 + (Math.random() < 0.65 ? 1 : 0);
    dataShardsGained = 1 + (Math.random() < 0.4 * stageMult ? 1 : 0);
    if (Math.random() < 0.015 * stageMult) {
      skillScrollIds.push(rollRandomSkillScrollId(pet));
    }
  } else if (mission.id === 'ruins_patrol') {
    sirloinGained = stageMult >= 1.3 ? 2 : 1;
    vitaminGained = 1 + (Math.random() < 0.45 ? 1 : 0);
    meatGained = 1;
    dataShardsGained = 2 + (stageMult >= 1.3 ? 2 : Math.random() < 0.6 ? 1 : 0);
    if (Math.random() < 0.28 * stageMult) {
      recoverySmallGained = 1;
    } else if (Math.random() < 0.14 * stageMult) {
      recoveryMediumGained = 1;
    }
    if (Math.random() < 0.16 * stageMult) {
      bossCoresGained = 1;
    }
    if (Math.random() < 0.04 * stageMult) {
      skillScrollIds.push(rollRandomSkillScrollId(pet));
    }
  } else if (mission.id === 'dark_area_rift') {
    sirloinGained = 1 + (Math.random() < 0.5 ? 1 : 0);
    vitaminGained = 2;
    dataShardsGained = 4 + Math.floor(Math.random() * 4);
    bossCoresGained = Math.random() < 0.62 * stageMult ? 1 : 0;
    if (Math.random() < 0.3 * stageMult) {
      recoveryMediumGained = 1;
    }
    if (Math.random() < 0.15 * stageMult) {
      recoveryLargeGained = 1;
    }
    if (Math.random() < 0.08 * stageMult) {
      skillScrollIds.push(rollRandomSkillScrollId(pet));
    }
  } else {
    sirloinGained = 2;
    vitaminGained = 2;
    dataShardsGained = 6 + Math.floor(Math.random() * 4);
    bossCoresGained = 1 + (Math.random() < 0.25 * stageMult ? 1 : 0);
    if (Math.random() < 0.35 * stageMult) {
      recoveryMediumGained = 1;
    }
    if (Math.random() < 0.18 * stageMult) {
      recoveryLargeGained = 1;
    }
    if (Math.random() < 0.08 * stageMult) {
      recoveryMaxGained = 1;
    }
    if (Math.random() < 0.12 * stageMult) {
      skillScrollIds.push(rollRandomSkillScrollId(pet));
    }
  }

  const farmPerkBonus = getAccountTitleAndDigidexPerks(pet).farmShardBonusChance;
  if (farmPerkBonus > 0 && Math.random() < farmPerkBonus) {
    dataShardsGained += 1;
  }

  const remainingSlots = slots.filter((s) => s.slotIndex !== slotIndex);
  let nextPet: PetState = {
    ...pet,
    digiBits: (pet.digiBits ?? 0) + bitsGained,
    bigMeatStock: (pet.bigMeatStock ?? 0) + meatGained,
    sirloinStock: (pet.sirloinStock ?? 0) + sirloinGained,
    mushroomStock: (pet.mushroomStock ?? 0) + mushroomGained,
    berryStock: (pet.berryStock ?? 0) + berryGained,
    vitaminStock: (pet.vitaminStock ?? 0) + vitaminGained,
    recoverySmallStock: (pet.recoverySmallStock ?? 0) + recoverySmallGained,
    recoveryMediumStock: (pet.recoveryMediumStock ?? 0) + recoveryMediumGained,
    recoveryLargeStock: (pet.recoveryLargeStock ?? 0) + recoveryLargeGained,
    recoveryMaxStock: (pet.recoveryMaxStock ?? 0) + recoveryMaxGained,
    companionSystems: {
      ...(pet.companionSystems || {}),
      dataShards: (pet.companionSystems?.dataShards ?? 0) + dataShardsGained,
      bossCores: (pet.companionSystems?.bossCores ?? 0) + bossCoresGained,
      farmExpeditions: remainingSlots,
      totalFarmClaims: (pet.companionSystems?.totalFarmClaims ?? 0) + 1,
    },
  };

  for (const scrollId of skillScrollIds) {
    nextPet = grantSkillScrollOnPet(nextPet, scrollId, 1);
  }

  const parts: string[] = [`+${bitsGained} Bits`];
  if (dataShardsGained > 0) parts.push(`+${dataShardsGained} Shards`);
  if (bossCoresGained > 0) parts.push(`+${bossCoresGained} Boss Core`);
  for (const sId of skillScrollIds) {
    parts.push(SKILL_SCROLL_MAP[sId]?.name || 'Skill Scroll');
  }
  if (meatGained > 0) parts.push(`+${meatGained} Big Meat`);
  if (sirloinGained > 0) parts.push(`+${sirloinGained} Sirloin`);
  if (mushroomGained > 0) parts.push(`+${mushroomGained} Mushroom`);
  if (berryGained > 0) parts.push(`+${berryGained} Berry`);
  if (vitaminGained > 0) parts.push(`+${vitaminGained} Vitamin`);
  if (recoverySmallGained > 0) parts.push(`+${recoverySmallGained} Floppy S`);
  if (recoveryMediumGained > 0) parts.push(`+${recoveryMediumGained} Rec-M`);
  if (recoveryLargeGained > 0) parts.push(`+${recoveryLargeGained} Rec-L`);
  if (recoveryMaxGained > 0) parts.push(`+${recoveryMaxGained} Rec-Max`);

  return {
    nextPet,
    bitsGained,
    meatGained,
    sirloinGained,
    mushroomGained,
    berryGained,
    vitaminGained,
    recoverySmallGained,
    recoveryMediumGained,
    recoveryLargeGained,
    recoveryMaxGained,
    dataShardsGained,
    bossCoresGained,
    skillScrollIds,
    summaryText: parts.join(' · '),
    partnerName: sp?.name || 'Partner',
  };
}

export interface FarmClaimAllResult {
  nextPet: PetState;
  claimedCount: number;
  partnerNames: string[];
  bitsGained: number;
  dataShardsGained: number;
  bossCoresGained: number;
  meatGained: number;
  sirloinGained: number;
  mushroomGained: number;
  berryGained: number;
  vitaminGained: number;
  recoverySmallGained: number;
  recoveryMediumGained: number;
  recoveryLargeGained: number;
  recoveryMaxGained: number;
  skillScrollIds: string[];
  summaryText: string;
}

export function claimAllFarmExpeditions(
  pet: PetState,
  now: number = Date.now()
): FarmClaimAllResult | null {
  const readySlots = (pet.companionSystems?.farmExpeditions || [])
    .filter((s) => now >= s.endsAt)
    .sort((a, b) => a.slotIndex - b.slotIndex);
  if (readySlots.length === 0) return null;

  let working = pet;
  const partnerNames: string[] = [];
  let bitsGained = 0;
  let dataShardsGained = 0;
  let bossCoresGained = 0;
  let meatGained = 0;
  let sirloinGained = 0;
  let mushroomGained = 0;
  let berryGained = 0;
  let vitaminGained = 0;
  let recoverySmallGained = 0;
  let recoveryMediumGained = 0;
  let recoveryLargeGained = 0;
  let recoveryMaxGained = 0;
  const skillScrollIds: string[] = [];

  for (const slot of readySlots) {
    const res = claimFarmExpedition(working, slot.slotIndex, now);
    if (!res) continue;
    working = res.nextPet;
    partnerNames.push(res.partnerName);
    bitsGained += res.bitsGained;
    dataShardsGained += res.dataShardsGained;
    bossCoresGained += res.bossCoresGained;
    meatGained += res.meatGained;
    sirloinGained += res.sirloinGained;
    mushroomGained += res.mushroomGained;
    berryGained += res.berryGained;
    vitaminGained += res.vitaminGained;
    recoverySmallGained += res.recoverySmallGained;
    recoveryMediumGained += res.recoveryMediumGained;
    recoveryLargeGained += res.recoveryLargeGained;
    recoveryMaxGained += res.recoveryMaxGained;
    skillScrollIds.push(...res.skillScrollIds);
  }

  if (partnerNames.length === 0) return null;

  const parts: string[] = [`+${bitsGained} Bits`];
  if (dataShardsGained > 0) parts.push(`+${dataShardsGained} Shards`);
  if (bossCoresGained > 0) parts.push(`+${bossCoresGained} Boss Core${bossCoresGained > 1 ? 's' : ''}`);
  if (skillScrollIds.length > 0) {
    if (skillScrollIds.length === 1) {
      parts.push(SKILL_SCROLL_MAP[skillScrollIds[0]]?.name || '1 Skill Scroll');
    } else {
      parts.push(`+${skillScrollIds.length} Skill Scrolls`);
    }
  }
  if (meatGained > 0) parts.push(`+${meatGained} Big Meat`);
  if (sirloinGained > 0) parts.push(`+${sirloinGained} Sirloin`);
  if (mushroomGained > 0) parts.push(`+${mushroomGained} Mushroom`);
  if (berryGained > 0) parts.push(`+${berryGained} Berry`);
  if (vitaminGained > 0) parts.push(`+${vitaminGained} Vitamin`);
  if (recoverySmallGained > 0) parts.push(`+${recoverySmallGained} Floppy S`);
  if (recoveryMediumGained > 0) parts.push(`+${recoveryMediumGained} Rec-M`);
  if (recoveryLargeGained > 0) parts.push(`+${recoveryLargeGained} Rec-L`);
  if (recoveryMaxGained > 0) parts.push(`+${recoveryMaxGained} Rec-Max`);

  return {
    nextPet: working,
    claimedCount: partnerNames.length,
    partnerNames,
    bitsGained,
    dataShardsGained,
    bossCoresGained,
    meatGained,
    sirloinGained,
    mushroomGained,
    berryGained,
    vitaminGained,
    recoverySmallGained,
    recoveryMediumGained,
    recoveryLargeGained,
    recoveryMaxGained,
    skillScrollIds,
    summaryText: parts.join(' · '),
  };
}

export interface AssistStrikeOutcome {
  damage: number;
  moveElement: AttackElement;
  typeMult: number;
  healHp: number;
  restoreMp: number;
  restoreSp: number;
  bonusLabel: string;
  nextPlayerStatus: CombatStatusState;
  nextOpponentStatus: CombatStatusState;
}

export function getAssistAttributeBonusLabel(attribute: DigimonSpecies['attribute']): string {
  switch (attribute) {
    case 'Vaccine':
      return 'Heals +18% HP & Cures Status';
    case 'Data':
      return 'Restores +22 MP & +25 SP';
    case 'Virus':
      return 'Inflicts Burn & Breaks Enemy DEF';
    default:
      return 'Boosts Player ATK & SPD (+1)';
  }
}

export function resolveAssistStrike(params: {
  assistSpecies: DigimonSpecies;
  playerFighter: BattleFighter;
  opponentFighter: BattleFighter;
  playerStatus: CombatStatusState;
  opponentStatus: CombatStatusState;
}): AssistStrikeOutcome {
  const { assistSpecies, playerFighter, opponentFighter, playerStatus, opponentStatus } = params;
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
    ((baseAttack * powerFactor * stageScale) / (1 + oppDef * 0.011)) * typeMult;
  const damage = Math.max(12, Math.round(rawDamage * (0.96 + Math.random() * 0.1)));

  let healHp = 0;
  let restoreMp = 0;
  let restoreSp = 0;
  let bonusLabel = '';
  const nextPlayerStatus: CombatStatusState = { ...playerStatus };
  const nextOpponentStatus: CombatStatusState = { ...opponentStatus };

  if (assistSpecies.attribute === 'Vaccine') {
    healHp = Math.max(12, Math.round(playerFighter.maxHp * 0.18));
    nextPlayerStatus.burnTurns = 0;
    nextPlayerStatus.poisonTurns = 0;
    bonusLabel = `+${healHp} HP & Cleansed`;
  } else if (assistSpecies.attribute === 'Data') {
    restoreMp = 22;
    restoreSp = 25;
    bonusLabel = '+22 MP · +25 SP';
  } else if (assistSpecies.attribute === 'Virus') {
    nextOpponentStatus.burnTurns = Math.max(nextOpponentStatus.burnTurns, 2);
    nextOpponentStatus.defStage = clampStage(nextOpponentStatus.defStage - 1);
    bonusLabel = 'Burned & DEF -1';
  } else {
    nextPlayerStatus.atkStage = clampStage(nextPlayerStatus.atkStage + 1);
    nextPlayerStatus.spdStage = clampStage(nextPlayerStatus.spdStage + 1);
    bonusLabel = 'ATK +1 · SPD +1';
  }

  return {
    damage,
    moveElement,
    typeMult,
    healHp,
    restoreMp,
    restoreSp,
    bonusLabel,
    nextPlayerStatus,
    nextOpponentStatus,
  };
}
