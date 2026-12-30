import { DigimonStage, HatchTraitId, PetState } from '../types/digimon';
import { HATCH_TRAIT_SPECS, isValidHatchTrait } from './hatchTraits';

export const CARE_MISTAKE_GRACE_MS = 10 * 60_000; // 10 minutes grace window once call activates

/**
 * Stage-calibrated Hunger Drain Interval (time to lose 1 heart = 25% hunger).
 * Based on Digital Monster / Pendulum Ver. 20th pacing:
 * - Baby I (fresh): ~4m per heart (~16m full drain)
 * - Baby II (in-training): ~30m per heart (~2h full drain)
 * - Rookie: ~60m per heart (~4h full drain)
 * - Champion: ~75m per heart (~5h full drain)
 * - Ultimate: ~90m per heart (~6h full drain)
 * - Mega: ~105m per heart (~7h full drain)
 */
export const STAGE_HUNGER_HEART_MS: Record<DigimonStage, number> = {
  egg: 0,
  fresh: 4 * 60_000,
  'in-training': 30 * 60_000,
  rookie: 60 * 60_000,
  champion: 75 * 60_000,
  ultimate: 90 * 60_000,
  mega: 105 * 60_000,
};

/**
 * Stage-calibrated Toilet (Poop) Interval (1 pile per interval, max 4 piles).
 * - Baby I (fresh): every 5m
 * - Baby II (in-training): every 30m
 * - Rookie: every 60m (1h)
 * - Champion: every 90m (1.5h)
 * - Ultimate: every 120m (2h)
 * - Mega: every 150m (2.5h)
 */
export const STAGE_POOP_INTERVAL_MS: Record<DigimonStage, number> = {
  egg: 0,
  fresh: 5 * 60_000,
  'in-training': 30 * 60_000,
  rookie: 60 * 60_000,
  champion: 90 * 60_000,
  ultimate: 120 * 60_000,
  mega: 150 * 60_000,
};

export const STAGE_ENERGY_HEART_MS: Record<DigimonStage, number> = {
  egg: 0,
  fresh: 8 * 60_000,
  'in-training': 40 * 60_000,
  rookie: 75 * 60_000,
  champion: 90 * 60_000,
  ultimate: 105 * 60_000,
  mega: 120 * 60_000,
};

export const STAGE_BEDTIME_HOUR: Record<DigimonStage, number | null> = {
  egg: null,
  fresh: null,
  'in-training': 21, // 9:00 PM - 7:00 AM
  rookie: 21, // 9:00 PM - 7:00 AM
  champion: 22, // 10:00 PM - 7:00 AM
  ultimate: 23, // 11:00 PM - 7:00 AM
  mega: 0, // 12:00 AM - 7:00 AM
};

export const WAKE_UP_HOUR = 7; // 7:00 AM
export const EARLY_SLEEP_WINDOW_HOURS = 3; // Allow lights off within 3 hours before bedtime
export const TRAINING_ENERGY_COST = 12;
export const BATTLE_ENERGY_COST = 16; // 6 waves per Adventure zone * 16 = 96/100 full energy
export const VITAMIN_ENERGY_GAIN = 5;
export const VITAMIN_OVERUSE_WINDOW_MS = 15 * 60_000;
export const VITAMIN_SAFE_LIMIT = 3; // 4th+ vitamin within 15 minutes causes overuse sickness
export const VITAMIN_OVERUSE_HAPPINESS_PENALTY = 25;
export const ENERGY_AWAKE_REGEN_MS = 120_000; // +1 Energy every 2 minutes awake (+30/hr)
export const HP_REGEN_AWAKE_INTERVAL_MS = 45_000; // +1% Max HP (min 1) every 45s awake (~75m for 0->100%)
export const HP_REGEN_SLEEP_INTERVAL_MS = 22_500; // 2x faster while sleeping (~37.5m for 0->100%)
export const MP_REGEN_AWAKE_INTERVAL_MS = 60_000; // +1.5% Max MP (min 1) every 60s awake (~66m for 0->100%)
export const MP_REGEN_SLEEP_INTERVAL_MS = 30_000; // 2x faster while sleeping (~33m for 0->100%)

export type HealItemTier = 'recovery_small' | 'recovery_medium' | 'recovery_large' | 'recovery_max';

export interface HealItemSpec {
  id: HealItemTier;
  tierLabel: string;
  name: string;
  shortName: string;
  price: number;
  hpPercent: number;
  minHpHeal: number;
  mpPercent: number;
  curesSickness?: boolean;
  stockField: 'recoverySmallStock' | 'recoveryMediumStock' | 'recoveryLargeStock' | 'recoveryMaxStock';
  description: string;
  accentClass: string;
}

export const HEAL_ITEM_SPECS: Record<HealItemTier, HealItemSpec> = {
  recovery_small: {
    id: 'recovery_small',
    tierLabel: 'LV.1',
    name: 'HP Floppy S',
    shortName: 'Floppy S',
    price: 700,
    hpPercent: 0.12,
    minHpHeal: 15,
    mpPercent: 0,
    stockField: 'recoverySmallStock',
    description: 'Light emergency patch. Restores 12% Max HP (min 15 HP).',
    accentClass: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/30',
  },
  recovery_medium: {
    id: 'recovery_medium',
    tierLabel: 'LV.2',
    name: 'Recovery Disk',
    shortName: 'Rec. Disk',
    price: 1700,
    hpPercent: 0.25,
    minHpHeal: 35,
    mpPercent: 0,
    stockField: 'recoveryMediumStock',
    description: 'Standard med-disk. Restores 25% Max HP (min 35 HP).',
    accentClass: 'text-sky-300 border-sky-500/40 bg-sky-950/30',
  },
  recovery_large: {
    id: 'recovery_large',
    tierLabel: 'LV.3',
    name: 'Hyper Disk',
    shortName: 'Hyper Disk',
    price: 3800,
    hpPercent: 0.45,
    minHpHeal: 75,
    mpPercent: 0.15,
    stockField: 'recoveryLargeStock',
    description: 'High-grade combat restore. Restores 45% Max HP (min 75 HP) & +15% MP.',
    accentClass: 'text-violet-300 border-violet-500/40 bg-violet-950/30',
  },
  recovery_max: {
    id: 'recovery_max',
    tierLabel: 'LV.4',
    name: 'Omega Omni-Disk',
    shortName: 'Omni-Disk',
    price: 7250,
    hpPercent: 0.70,
    minHpHeal: 140,
    mpPercent: 0.45,
    curesSickness: true,
    stockField: 'recoveryMaxStock',
    description: 'Elite rebuild disk. Restores 70% Max HP (min 140 HP), +45% MP & cures Sickness.',
    accentClass: 'text-amber-300 border-amber-500/50 bg-amber-950/35',
  },
};

export const HEAL_ITEM_ORDER: HealItemTier[] = [
  'recovery_small',
  'recovery_medium',
  'recovery_large',
  'recovery_max',
];

export function getHealAmountForTier(tier: HealItemTier, maxHp: number): number {
  const spec = HEAL_ITEM_SPECS[tier];
  const safeMax = Math.max(1, Math.round(maxHp));
  if (spec.hpPercent >= 1) return safeMax;
  return Math.max(spec.minHpHeal, Math.round(safeMax * spec.hpPercent));
}

export function getRecoveryStockCount(pet: PetState, tier: HealItemTier): number {
  const field = HEAL_ITEM_SPECS[tier].stockField;
  return Math.max(0, Math.round(Number(pet[field]) || 0));
}

export function getEffectivePetCurrentHp(pet: PetState, effectiveMaxHp?: number): number {
  const fallbackMax = Math.max(1, Math.round(effectiveMaxHp ?? pet.battleStats?.maxHp ?? 100));
  if (typeof pet.currentHp !== 'number' || Number.isNaN(pet.currentHp)) {
    return fallbackMax;
  }
  return Math.max(0, Math.min(fallbackMax, Math.round(pet.currentHp)));
}

function advancePassiveHpRegen(
  prev: PetState,
  now: number,
  maxHp: number,
  intervalMs: number
): { currentHp: number; lastHpRegenAt: number } {
  const cur = getEffectivePetCurrentHp(prev, maxHp);
  if (cur >= maxHp) {
    return { currentHp: maxHp, lastHpRegenAt: now };
  }
  const anchor = prev.lastHpRegenAt ?? prev.lastCareCheck ?? now;
  const elapsed = Math.max(0, Math.min(now - anchor, 12 * 3_600_000));
  const ticks = Math.floor(elapsed / intervalMs);
  if (ticks <= 0) {
    return { currentHp: cur, lastHpRegenAt: anchor };
  }
  const hpPerTick = Math.max(1, Math.round(maxHp * 0.01));
  const nextHp = Math.min(maxHp, cur + ticks * hpPerTick);
  const nextAnchor =
    nextHp >= maxHp || elapsed >= 12 * 3_600_000
      ? now
      : anchor + ticks * intervalMs;
  return { currentHp: nextHp, lastHpRegenAt: nextAnchor };
}

export function getEffectivePetCurrentMp(pet: PetState, effectiveMaxMp?: number): number {
  const fallbackMax = Math.max(1, Math.round(effectiveMaxMp ?? pet.battleStats?.maxMp ?? 50));
  if (typeof pet.currentMp !== 'number' || Number.isNaN(pet.currentMp)) {
    return fallbackMax;
  }
  return Math.max(0, Math.min(fallbackMax, Math.round(pet.currentMp)));
}

function advancePassiveMpRegen(
  prev: PetState,
  now: number,
  maxMp: number,
  intervalMs: number
): { currentMp: number; lastMpRegenAt: number } {
  const cur = getEffectivePetCurrentMp(prev, maxMp);
  if (cur >= maxMp) {
    return { currentMp: maxMp, lastMpRegenAt: now };
  }
  const anchor = prev.lastMpRegenAt ?? prev.lastCareCheck ?? now;
  const elapsed = Math.max(0, Math.min(now - anchor, 12 * 3_600_000));
  const ticks = Math.floor(elapsed / intervalMs);
  if (ticks <= 0) {
    return { currentMp: cur, lastMpRegenAt: anchor };
  }
  const mpPerTick = Math.max(1, Math.round(maxMp * 0.015));
  const nextMp = Math.min(maxMp, cur + ticks * mpPerTick);
  const nextAnchor =
    nextMp >= maxMp || elapsed >= 12 * 3_600_000
      ? now
      : anchor + ticks * intervalMs;
  return { currentMp: nextMp, lastMpRegenAt: nextAnchor };
}

export function getStageBedtimeHour(stage: DigimonStage, hatchTrait?: HatchTraitId): number | null {
  const base = STAGE_BEDTIME_HOUR[stage] ?? null;
  if (base === null) return null;
  const offset = isValidHatchTrait(hatchTrait) ? HATCH_TRAIT_SPECS[hatchTrait].bedtimeHourOffset : 0;
  return (base + offset + 24) % 24;
}

export function getEarlySleepStartHour(stage: DigimonStage, hatchTrait?: HatchTraitId): number | null {
  const bedtime = getStageBedtimeHour(stage, hatchTrait);
  if (bedtime === null) return null;
  return (bedtime - EARLY_SLEEP_WINDOW_HOURS + 24) % 24;
}

export function formatBedtimeLabel(stage: DigimonStage, hatchTrait?: HatchTraitId): string {
  const hr = getStageBedtimeHour(stage, hatchTrait);
  if (hr === null) return 'N/A (No Fixed Bedtime)';
  if (hr === 0) return '12:00 AM – 7:00 AM';
  if (hr < WAKE_UP_HOUR) return `${hr}:00 AM – 7:00 AM`;
  const h12 = hr > 12 ? hr - 12 : hr;
  return `${h12}:00 PM – 7:00 AM`;
}

export function formatEarlyBedtimeLabel(stage: DigimonStage, hatchTrait?: HatchTraitId): string {
  const start = getEarlySleepStartHour(stage, hatchTrait);
  if (start === null) return 'Anytime';
  const formatHr = (h: number) => {
    if (h === 0) return '12:00 AM';
    if (h === 12) return '12:00 PM';
    return h > 12 ? `${h - 12}:00 PM` : `${h}:00 AM`;
  };
  return `${formatHr(start)} – 7:00 AM`;
}

export function isWithinSleepWindow(
  stage: DigimonStage,
  date: Date = new Date(),
  hatchTrait?: HatchTraitId
): boolean {
  const bedtime = getStageBedtimeHour(stage, hatchTrait);
  if (bedtime === null) return false;
  const hour = date.getHours();
  if (bedtime < WAKE_UP_HOUR) {
    return hour >= bedtime && hour < WAKE_UP_HOUR;
  }
  return hour >= bedtime || hour < WAKE_UP_HOUR;
}

/**
 * Allows putting the Digimon to sleep up to 3 hours prior to its scheduled bedtime
 * and staying asleep all night until 7:00 AM.
 */
export function isWithinEarlyOrSleepWindow(
  stage: DigimonStage,
  date: Date = new Date(),
  hatchTrait?: HatchTraitId
): boolean {
  const earlyStart = getEarlySleepStartHour(stage, hatchTrait);
  if (earlyStart === null) return false;
  const hour = date.getHours();
  if (earlyStart < WAKE_UP_HOUR) {
    return hour >= earlyStart && hour < WAKE_UP_HOUR;
  }
  return hour >= earlyStart || hour < WAKE_UP_HOUR;
}

export function getNextBedtimeTimestampMs(
  stage: DigimonStage,
  nowMs: number = Date.now(),
  hatchTrait?: HatchTraitId
): number {
  const bedtime = getStageBedtimeHour(stage, hatchTrait);
  if (bedtime === null) return 0;
  const d = new Date(nowMs);
  if (isWithinSleepWindow(stage, d, hatchTrait)) {
    return nowMs + 5_000;
  }
  const target = new Date(d);
  target.setHours(bedtime, 0, 0, 0);
  if (target.getTime() <= nowMs) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
}

/**
 * Returns the wall-clock timestamp for the next 7:00 AM wake-up while a fixed-bedtime
 * Digimon is asleep overnight (returns 0 for awake pets, eggs, Cold Mode, Baby I, or daytime naps).
 */
export function getNextWakeTimestampMs(
  pet: PetState,
  nowMs: number = Date.now()
): number {
  if (pet.stage === 'egg' || pet.isDead || pet.isFrozen || !pet.lightsOff) return 0;
  if (getStageBedtimeHour(pet.stage, pet.hatchTrait) === null) return 0;
  const napTarget =
    typeof pet.companionSystems?.napTargetEnergy === 'number' &&
    pet.companionSystems.napTargetEnergy > 0
      ? pet.companionSystems.napTargetEnergy
      : null;
  const d = new Date(nowMs);
  const canStayAsleep = isWithinEarlyOrSleepWindow(pet.stage, d, pet.hatchTrait);
  if (napTarget !== null && !canStayAsleep) return 0;
  if (!canStayAsleep) return nowMs;
  const target = new Date(d);
  target.setHours(WAKE_UP_HOUR, 0, 0, 0);
  if (target.getTime() <= nowMs) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
}

export interface CareStepEvents {
  hungerBecameLow: boolean;
  hungerBecameEmpty: boolean;
  poopAdded: boolean;
  poopHitFour: boolean;
  careMistakeAdded: boolean;
  sickTriggered: boolean;
  bedtimeCallStarted: boolean;
  wokeUpMorning: boolean;
  wokeUpFromNap: boolean;
  criticalWarning: string | null;
  deathNotice: string | null;
}

export interface CareStepResult {
  nextPet: PetState;
  events: CareStepEvents;
}

export interface CareNeedStatus {
  isHungry: boolean;
  isStarving: boolean;
  needsToilet: boolean;
  toiletUrgent: boolean;
  toiletFull: boolean;
  isSleepy: boolean;
  isTired: boolean;
  hasAnyNeed: boolean;
  graceRemainingMs: number;
}

export function getStageHungerHeartMs(stage: DigimonStage, hatchTrait?: HatchTraitId): number {
  const base = STAGE_HUNGER_HEART_MS[stage] ?? 60 * 60_000;
  const mult = isValidHatchTrait(hatchTrait) ? HATCH_TRAIT_SPECS[hatchTrait].hungerDrainMult : 1;
  return Math.round(base * mult);
}

export function getStagePoopIntervalMs(stage: DigimonStage): number {
  return STAGE_POOP_INTERVAL_MS[stage] ?? 60 * 60_000;
}

export function getEffectiveCareGraceMs(hatchTrait?: HatchTraitId): number {
  const mult = isValidHatchTrait(hatchTrait) ? HATCH_TRAIT_SPECS[hatchTrait].careGraceMult : 1;
  return Math.round(CARE_MISTAKE_GRACE_MS * mult);
}

export function evaluateCareNeeds(pet: PetState, nowMs: number = Date.now()): CareNeedStatus {
  if (pet.stage === 'egg' || pet.isDead || pet.isFrozen) {
    return {
      isHungry: false,
      isStarving: false,
      needsToilet: false,
      toiletUrgent: false,
      toiletFull: false,
      isSleepy: false,
      isTired: false,
      hasAnyNeed: false,
      graceRemainingMs: 0,
    };
  }

  const graceMs = getEffectiveCareGraceMs(pet.hatchTrait);
  const isStarving = pet.hunger <= 0;
  const isHungry = pet.hunger <= 25;
  const needsToilet = pet.poopCount > 0;
  const toiletUrgent = pet.poopCount >= 3;
  const toiletFull = pet.poopCount >= 4;
  const isSleepy = !pet.lightsOff && isWithinSleepWindow(pet.stage, new Date(nowMs), pet.hatchTrait);
  const isTired = !pet.lightsOff && !isSleepy && pet.energy < 40;

  const hungerGrace =
    pet.careCallStartedAt && isStarving
      ? Math.max(0, pet.careCallStartedAt + graceMs - nowMs)
      : 0;
  const sleepGrace =
    pet.sleepCallStartedAt && isSleepy
      ? Math.max(0, pet.sleepCallStartedAt + graceMs - nowMs)
      : 0;
  const graceRemainingMs =
    hungerGrace > 0 && sleepGrace > 0
      ? Math.min(hungerGrace, sleepGrace)
      : hungerGrace || sleepGrace;

  return {
    isHungry,
    isStarving,
    needsToilet,
    toiletUrgent,
    toiletFull,
    isSleepy,
    isTired,
    hasAnyNeed: isHungry || needsToilet || pet.isSick || isSleepy,
    graceRemainingMs,
  };
}

/**
 * Advances V-Pet hunger, energy, toilet (poop), sleep schedule, sickness, and care mistake timers
 * using stage-calibrated Pendulum Ver. 20th rules:
 * - Poop timer pauses while asleep; accumulating 4 poop piles triggers sickness and 1 Care Mistake.
 * - Care Mistakes trigger only from ignoring Call Light past 10m grace on Empty Hunger or Bedtime.
 * - Sleeping Digimon auto-wake cleanly at 7:00 AM.
 */
export function advanceCareState(
  prev: PetState,
  now: number = Date.now(),
  effectiveMaxHp?: number,
  regenMult: number = 1,
  effectiveMaxMp?: number
): CareStepResult {
  const safeRegenMult = Math.max(1, Number.isFinite(regenMult) ? regenMult : 1);
  const resolvedMaxHp = Math.max(1, Math.round(effectiveMaxHp ?? prev.battleStats?.maxHp ?? 100));
  const resolvedMaxMp = Math.max(1, Math.round(effectiveMaxMp ?? prev.battleStats?.maxMp ?? 50));
  const emptyEvents: CareStepEvents = {
    hungerBecameLow: false,
    hungerBecameEmpty: false,
    poopAdded: false,
    poopHitFour: false,
    careMistakeAdded: false,
    sickTriggered: false,
    bedtimeCallStarted: false,
    wokeUpMorning: false,
    wokeUpFromNap: false,
    criticalWarning: null,
    deathNotice: null,
  };

  if (prev.stage === 'egg' || prev.isDead) {
    return { nextPet: prev, events: emptyEvents };
  }

  // In Fridge / Cold Mode: completely pause hunger, energy, HP regen, toilet, sleep calls, care mistakes, and sickness
  if (prev.isFrozen) {
    return {
      nextPet: {
        ...prev,
        lastHungerDropAt: now,
        lastPoopAt: now,
        lastEnergyRegenAt: now,
        lastHpRegenAt: now,
        lastMpRegenAt: now,
        lastCareCheck: now,
        sleepCallStartedAt: undefined,
      },
      events: emptyEvents,
    };
  }

  const nowDate = new Date(now);
  const inSleepWindow = isWithinSleepWindow(prev.stage, nowDate, prev.hatchTrait);
  const canStayAsleep = isWithinEarlyOrSleepWindow(prev.stage, nowDate, prev.hatchTrait);
  const hasFixedBedtime = getStageBedtimeHour(prev.stage, prev.hatchTrait) !== null;
  const napTarget =
    typeof prev.companionSystems?.napTargetEnergy === 'number' &&
    prev.companionSystems.napTargetEnergy > 0
      ? Math.min(100, Math.round(prev.companionSystems.napTargetEnergy))
      : null;

  const sleepEnergyIntervalMs = Math.round(15_000 / safeRegenMult);
  const napEnergyIntervalMs = Math.round(10_000 / safeRegenMult);
  const sleepHpIntervalMs = Math.round(
    (prev.isSick ? HP_REGEN_AWAKE_INTERVAL_MS : HP_REGEN_SLEEP_INTERVAL_MS) / safeRegenMult
  );
  const awakeHpIntervalMs = Math.round(HP_REGEN_AWAKE_INTERVAL_MS / safeRegenMult);
  const sleepMpIntervalMs = Math.round(
    (prev.isSick ? MP_REGEN_AWAKE_INTERVAL_MS : MP_REGEN_SLEEP_INTERVAL_MS) / safeRegenMult
  );
  const awakeMpIntervalMs = Math.round(MP_REGEN_AWAKE_INTERVAL_MS / safeRegenMult);
  const awakeEnergyIntervalMs = Math.round(ENERGY_AWAKE_REGEN_MS / safeRegenMult);

  // Auto-wake at 7:00 AM when morning arrives (early sleepers up to 3h before bedtime stay asleep all night)
  if (prev.lightsOff && hasFixedBedtime && !canStayAsleep && !(napTarget !== null && prev.energy < napTarget)) {
    const sleepAnchor = prev.lastCareCheck || now;
    const sleepElapsed = Math.max(0, Math.min(now - sleepAnchor, 12 * 3_600_000));
    const energyGain = Math.floor((sleepElapsed / 60_000) * 4 * safeRegenMult);
    const nextEnergy = Math.min(100, prev.energy + Math.max(10, energyGain));
    const sleepHpResult = advancePassiveHpRegen(
      prev,
      now,
      resolvedMaxHp,
      sleepHpIntervalMs
    );
    const sleepMpResult = advancePassiveMpRegen(
      prev,
      now,
      resolvedMaxMp,
      sleepMpIntervalMs
    );
    const wokeFromNap = napTarget !== null;
    return {
      nextPet: {
        ...prev,
        lightsOff: false,
        isSleeping: false,
        energy: wokeFromNap ? Math.min(100, Math.max(prev.energy, napTarget)) : nextEnergy,
        currentHp: sleepHpResult.currentHp,
        lastHpRegenAt: now,
        currentMp: sleepMpResult.currentMp,
        lastMpRegenAt: now,
        sleepCallStartedAt: undefined,
        lastHungerDropAt: now,
        lastPoopAt: now,
        lastEnergyRegenAt: now,
        lastCareCheck: now,
        companionSystems: wokeFromNap
          ? { ...(prev.companionSystems || {}), napTargetEnergy: null }
          : prev.companionSystems,
      },
      events: {
        ...emptyEvents,
        wokeUpMorning: !wokeFromNap,
        wokeUpFromNap: wokeFromNap,
      },
    };
  }

  // While sleeping (lightsOff), hunger & poop timers pause and energy + HP recover gradually
  if (prev.lightsOff) {
    const isDaytimeNap = napTarget !== null && !canStayAsleep;
    const activeEnergyInterval = isDaytimeNap ? napEnergyIntervalMs : sleepEnergyIntervalMs;
    const sleepAnchor = prev.lastEnergyRegenAt ?? prev.lastCareCheck ?? now;
    const sleepElapsed = Math.max(0, Math.min(now - sleepAnchor, 12 * 3_600_000));
    const pointsRecovered = Math.floor(sleepElapsed / activeEnergyInterval);
    const nextEnergy = pointsRecovered > 0 ? Math.min(100, prev.energy + pointsRecovered) : prev.energy;
    const nextEnergyAnchor =
      nextEnergy >= 100
        ? now
        : pointsRecovered > 0
        ? sleepAnchor + pointsRecovered * activeEnergyInterval
        : sleepAnchor;
    const sleepHpResult = advancePassiveHpRegen(
      prev,
      now,
      resolvedMaxHp,
      sleepHpIntervalMs
    );
    const sleepMpResult = advancePassiveMpRegen(
      prev,
      now,
      resolvedMaxMp,
      sleepMpIntervalMs
    );

    // Auto-wake once daytime nap reaches target energy (e.g. 40%)
    if (isDaytimeNap && nextEnergy >= napTarget) {
      return {
        nextPet: {
          ...prev,
          lightsOff: false,
          isSleeping: false,
          energy: nextEnergy,
          currentHp: sleepHpResult.currentHp,
          lastHpRegenAt: now,
          currentMp: sleepMpResult.currentMp,
          lastMpRegenAt: now,
          sleepCallStartedAt: undefined,
          lastHungerDropAt: now,
          lastPoopAt: now,
          lastEnergyRegenAt: now,
          lastCareCheck: now,
          companionSystems: { ...(prev.companionSystems || {}), napTargetEnergy: null },
        },
        events: {
          ...emptyEvents,
          wokeUpFromNap: true,
        },
      };
    }

    // If bedtime window begins during a nap, transition seamlessly into overnight sleep
    const nextCompanionSystems =
      napTarget !== null && canStayAsleep
        ? { ...(prev.companionSystems || {}), napTargetEnergy: null }
        : prev.companionSystems;

    return {
      nextPet: {
        ...prev,
        energy: nextEnergy,
        currentHp: sleepHpResult.currentHp,
        lastHpRegenAt: sleepHpResult.lastHpRegenAt,
        currentMp: sleepMpResult.currentMp,
        lastMpRegenAt: sleepMpResult.lastMpRegenAt,
        sleepCallStartedAt: undefined,
        lastHungerDropAt: now,
        lastPoopAt: now,
        lastEnergyRegenAt: nextEnergyAnchor,
        lastCareCheck: now,
        companionSystems: nextCompanionSystems,
      },
      events: emptyEvents,
    };
  }

  const events: CareStepEvents = { ...emptyEvents };

  // 1. Hunger Drain (Stage-based 1 heart = 25 points)
  const heartMs = getStageHungerHeartMs(prev.stage, prev.hatchTrait);
  const msPerHungerPoint = Math.max(1000, heartMs / 25);
  const hungerAnchor = prev.lastHungerDropAt ?? prev.lastCareCheck ?? now;
  const hungerElapsed = Math.max(0, Math.min(now - hungerAnchor, 4 * 3_600_000));
  const hungerPointsToDrop = Math.floor(hungerElapsed / msPerHungerPoint);

  let hunger = prev.hunger;
  let lastHungerDropAt = hungerAnchor;
  if (hungerPointsToDrop > 0) {
    hunger = Math.max(0, prev.hunger - hungerPointsToDrop);
    lastHungerDropAt =
      hungerElapsed >= 4 * 3_600_000 ? now : hungerAnchor + hungerPointsToDrop * msPerHungerPoint;
  }

  if (prev.hunger > 25 && hunger <= 25 && hunger > 0) {
    events.hungerBecameLow = true;
  }
  if (prev.hunger > 0 && hunger === 0) {
    events.hungerBecameEmpty = true;
  }

  // 2. Slow Passive Energy Regeneration while awake (+1 per 2 min, scaled by regenMult)
  const energyAnchor = prev.lastEnergyRegenAt ?? prev.lastCareCheck ?? now;
  const energyElapsed = Math.max(0, Math.min(now - energyAnchor, 8 * 3_600_000));
  let energy = prev.energy;
  let lastEnergyRegenAt = energyAnchor;
  if (energy >= 100) {
    energy = 100;
    lastEnergyRegenAt = now;
  } else {
    const energyPointsToGain = Math.floor(energyElapsed / awakeEnergyIntervalMs);
    if (energyPointsToGain > 0) {
      energy = Math.min(100, prev.energy + energyPointsToGain);
      lastEnergyRegenAt =
        energy >= 100 || energyElapsed >= 8 * 3_600_000
          ? now
          : energyAnchor + energyPointsToGain * awakeEnergyIntervalMs;
    }
  }

  // 3. Toilet / Poop Pacing (stops at 4 piles; hitting 4 piles triggers sickness AND 1 Care Mistake)
  const poopIntervalMs = getStagePoopIntervalMs(prev.stage);
  let poopCount = prev.poopCount;
  let lastPoopAt = prev.lastPoopAt ?? prev.lastCareCheck ?? now;
  let isSick = prev.isSick;
  let sickSince = prev.sickSince;

  if (poopCount >= 4) {
    // Once 4 piles are on screen, stops pooping until cleared
    lastPoopAt = now;
  } else if (poopIntervalMs > 0) {
    const poopElapsed = Math.max(0, Math.min(now - lastPoopAt, 4 * 3_600_000));
    const newPiles = Math.floor(poopElapsed / poopIntervalMs);
    if (newPiles > 0) {
      const nextPoop = Math.min(4, poopCount + newPiles);
      if (nextPoop > poopCount) {
        events.poopAdded = true;
      }
      if (poopCount < 4 && nextPoop >= 4) {
        events.poopHitFour = true;
      }
      poopCount = nextPoop;
      lastPoopAt = poopCount >= 4 ? now : lastPoopAt + newPiles * poopIntervalMs;
    }
  }

  // Accumulating 4 poop piles causes sickness/injury AND adds a Care Mistake
  if (poopCount >= 4 && !isSick) {
    isSick = true;
    sickSince = sickSince ?? now;
    events.sickTriggered = true;
  }

  if (isSick && !sickSince) {
    sickSince = now;
  }

  // 4. Care Mistakes: 4-Poop overload + 10-Minute Grace Window for Empty Hunger Call Light
  const careGraceMs = getEffectiveCareGraceMs(prev.hatchTrait);
  let careMistakes = prev.careMistakes;
  let careCallStartedAt = prev.careCallStartedAt;
  if (events.poopHitFour) {
    careMistakes += 1;
    events.careMistakeAdded = true;
  }
  if (hunger === 0) {
    if (!careCallStartedAt) {
      careCallStartedAt = now;
    } else if (now - careCallStartedAt >= careGraceMs) {
      const intervalsPassed = Math.max(1, Math.floor((now - careCallStartedAt) / careGraceMs));
      careMistakes += Math.min(3, intervalsPassed);
      careCallStartedAt = now;
      events.careMistakeAdded = true;
    }
  } else {
    careCallStartedAt = undefined;
  }

  // 5. Grace Window for Bedtime Call Light when awake inside stage sleep window
  let sleepCallStartedAt = prev.sleepCallStartedAt;
  if (inSleepWindow) {
    if (!sleepCallStartedAt) {
      sleepCallStartedAt = now;
      events.bedtimeCallStarted = true;
    } else if (now - sleepCallStartedAt >= careGraceMs) {
      careMistakes += 1;
      sleepCallStartedAt = now;
      events.careMistakeAdded = true;
    }
  } else {
    sleepCallStartedAt = undefined;
  }

  const sickElapsedMs = isSick && sickSince ? now - sickSince : 0;

  // 6. Death checks from severe / prolonged neglect
  if (careMistakes >= 8) {
    events.deathNotice = 'Your Digimon passed away from severe neglect (8+ Care Mistakes).';
    return {
      nextPet: {
        ...prev,
        hunger,
        energy,
        poopCount,
        isSick,
        sickSince,
        careMistakes,
        careCallStartedAt,
        sleepCallStartedAt,
        lastHungerDropAt,
        lastPoopAt,
        lastEnergyRegenAt,
        isDead: true,
        diedAt: now,
        deathReason: 'Severe neglect (8+ Care Mistakes).',
        isSleeping: false,
        lightsOff: false,
        lastCareCheck: now,
      },
      events,
    };
  }

  if (isSick && sickElapsedMs >= 20 * 60_000 && hunger === 0) {
    events.deathNotice = 'Your Digimon passed away from untreated sickness and starvation.';
    return {
      nextPet: {
        ...prev,
        hunger,
        energy,
        poopCount,
        isSick,
        sickSince,
        careMistakes,
        careCallStartedAt,
        sleepCallStartedAt,
        lastHungerDropAt,
        lastPoopAt,
        lastEnergyRegenAt,
        isDead: true,
        diedAt: now,
        deathReason: 'Untreated sickness persisted too long.',
        isSleeping: false,
        lightsOff: false,
        lastCareCheck: now,
      },
      events,
    };
  }

  if (careMistakes >= 6 || (isSick && sickElapsedMs >= 10 * 60_000)) {
    events.criticalWarning = '🚨 CRITICAL! Feed, cure sickness & check lights right away!';
  }

  const nextDiscipline = events.careMistakeAdded
    ? Math.max(0, (prev.discipline ?? 50) - 5)
    : (prev.discipline ?? 50);

  // Slow out-of-battle HP & MP regen (halved speed when sick, accelerated by regenMult)
  const awakeHpInterval = isSick ? awakeHpIntervalMs * 2 : awakeHpIntervalMs;
  const awakeHpResult = advancePassiveHpRegen(prev, now, resolvedMaxHp, awakeHpInterval);
  const awakeMpInterval = isSick ? awakeMpIntervalMs * 2 : awakeMpIntervalMs;
  const awakeMpResult = advancePassiveMpRegen(prev, now, resolvedMaxMp, awakeMpInterval);

  return {
    nextPet: {
      ...prev,
      hunger,
      energy,
      currentHp: awakeHpResult.currentHp,
      lastHpRegenAt: awakeHpResult.lastHpRegenAt,
      currentMp: awakeMpResult.currentMp,
      lastMpRegenAt: awakeMpResult.lastMpRegenAt,
      poopCount,
      isSick,
      sickSince,
      careMistakes,
      discipline: nextDiscipline,
      careCallStartedAt,
      sleepCallStartedAt,
      lastHungerDropAt,
      lastPoopAt,
      lastEnergyRegenAt,
      lastCareCheck: now,
    },
    events,
  };
}

export interface FutureCareAlertSchedule {
  hungryAtMs: number;
  starvingAtMs: number;
  nextPoopAtMs: number;
  nextPoopCount: number;
  poop2AtMs: number;
  poop3AtMs: number;
  poopFullAtMs: number;
  bedtimeAtMs: number;
  wakeUpAtMs?: number;
}

/**
 * Computes exact future wall-clock timestamps when Hunger <= 25%, Hunger == 0%,
 * each remaining Poop pile (1..4), 4/4 Poop Sickness, stage Bedtime, and 7:00 AM wake-up will occur.
 */
export function computeFutureCareAlertSchedule(
  pet: PetState,
  nowMs: number = Date.now()
): FutureCareAlertSchedule {
  if (pet.stage === 'egg' || pet.isDead || pet.isFrozen) {
    return {
      hungryAtMs: 0,
      starvingAtMs: 0,
      nextPoopAtMs: 0,
      nextPoopCount: pet.poopCount,
      poop2AtMs: 0,
      poop3AtMs: 0,
      poopFullAtMs: 0,
      bedtimeAtMs: 0,
      wakeUpAtMs: 0,
    };
  }

  if (pet.lightsOff) {
    const rawWake = getNextWakeTimestampMs(pet, nowMs);
    return {
      hungryAtMs: 0,
      starvingAtMs: 0,
      nextPoopAtMs: 0,
      nextPoopCount: pet.poopCount,
      poop2AtMs: 0,
      poop3AtMs: 0,
      poopFullAtMs: 0,
      bedtimeAtMs: 0,
      wakeUpAtMs: rawWake > nowMs + 5_000 ? rawWake : 0,
    };
  }

  const heartMs = getStageHungerHeartMs(pet.stage, pet.hatchTrait);
  const msPerPoint = Math.max(1000, heartMs / 25);
  const hungerAnchor = pet.lastHungerDropAt ?? pet.lastCareCheck ?? nowMs;

  const hungryAtMs =
    pet.hunger > 25
      ? Math.max(nowMs + 5_000, Math.round(hungerAnchor + (pet.hunger - 25) * msPerPoint))
      : 0;

  const starvingAtMs =
    pet.hunger > 0
      ? Math.max(nowMs + 5_000, Math.round(hungerAnchor + pet.hunger * msPerPoint))
      : 0;

  const poopIntervalMs = getStagePoopIntervalMs(pet.stage);
  const poopAnchor = pet.lastPoopAt ?? pet.lastCareCheck ?? nowMs;
  const nextPoopCount = Math.min(4, pet.poopCount + 1);

  const nextPoopAtMs =
    pet.poopCount < 4 && poopIntervalMs > 0
      ? Math.max(nowMs + 5_000, Math.round(poopAnchor + poopIntervalMs))
      : 0;

  const poop2AtMs =
    pet.poopCount < 2 && poopIntervalMs > 0
      ? Math.max(nowMs + 5_000, Math.round(poopAnchor + 2 * poopIntervalMs))
      : 0;

  const poop3AtMs =
    pet.poopCount < 3 && poopIntervalMs > 0
      ? Math.max(nowMs + 5_000, Math.round(poopAnchor + (3 - pet.poopCount) * poopIntervalMs))
      : 0;

  const poopFullAtMs =
    pet.poopCount < 4 && poopIntervalMs > 0
      ? Math.max(nowMs + 5_000, Math.round(poopAnchor + (4 - pet.poopCount) * poopIntervalMs))
      : 0;

  const bedtimeAtMs =
    !pet.sleepCallStartedAt ? getNextBedtimeTimestampMs(pet.stage, nowMs, pet.hatchTrait) : 0;

  return {
    hungryAtMs,
    starvingAtMs,
    nextPoopAtMs,
    nextPoopCount,
    poop2AtMs,
    poop3AtMs,
    poopFullAtMs,
    bedtimeAtMs,
    wakeUpAtMs: 0,
  };
}

export function pruneRecentVitaminTimestamps(
  timestamps: number[] | undefined,
  nowMs: number = Date.now()
): number[] {
  if (!Array.isArray(timestamps) || timestamps.length === 0) return [];
  const cutoff = nowMs - VITAMIN_OVERUSE_WINDOW_MS;
  return timestamps
    .filter((ts) => typeof ts === 'number' && Number.isFinite(ts) && ts >= cutoff && ts <= nowMs + 60_000)
    .sort((a, b) => a - b)
    .slice(-8);
}

export function clearVitaminHistoryProfile(
  profile: PetState['tamerProfile']
): PetState['tamerProfile'] {
  if (!profile || !profile.recentVitaminAt?.length) return profile;
  const nextProfile = { ...profile };
  delete nextProfile.recentVitaminAt;
  return nextProfile;
}

export function applyVitaminDoseToPet(
  prev: PetState,
  now: number = Date.now()
): { nextPet: PetState; overused: boolean; recentCount: number } {
  const recentDoses = [...pruneRecentVitaminTimestamps(prev.tamerProfile?.recentVitaminAt, now), now].slice(-8);
  const overused = recentDoses.length > VITAMIN_SAFE_LIMIT;
  const nextEnergy = Math.min(100, prev.energy + VITAMIN_ENERGY_GAIN);

  const nextPet: PetState = {
    ...prev,
    vitaminStock: Math.max(0, prev.vitaminStock - 1),
    isSick: overused ? true : false,
    sickSince: overused ? (prev.sickSince ?? now) : undefined,
    neglectTicks: overused ? prev.neglectTicks : 0,
    energy: nextEnergy,
    lastEnergyRegenAt: nextEnergy >= 100 ? now : (prev.lastEnergyRegenAt ?? now),
    happiness: overused ? Math.max(0, prev.happiness - VITAMIN_OVERUSE_HAPPINESS_PENALTY) : prev.happiness,
    strength: prev.strength + 2,
    dpPoints: prev.dpPoints + 5,
    tamerProfile: {
      ...(prev.tamerProfile || {}),
      recentVitaminAt: recentDoses,
    },
  };

  return {
    nextPet,
    overused,
    recentCount: recentDoses.length,
  };
}

export const SLEEP_DISTURB_HAPPINESS_PENALTY = 18;
export const SLEEP_DISTURB_ENERGY_PENALTY = 4;
export const SLEEP_DISTURB_WINDOW_MS = 12 * 60 * 60 * 1000;
export const SLEEP_DISTURB_CARE_MISTAKE_THRESHOLD = 3;

export interface SleepDisturbanceResult {
  nextPet: PetState;
  disturbed: boolean;
  countInWindow: number;
  addedCareMistake: boolean;
}

export function applySleepDisturbanceToPet(
  prev: PetState,
  activityLabel: string,
  now: number = Date.now()
): SleepDisturbanceResult {
  if (!prev.isSleeping && !prev.lightsOff) {
    return {
      nextPet: prev,
      disturbed: false,
      countInWindow: 0,
      addedCareMistake: false,
    };
  }

  const prevHistory = Array.isArray(prev.tamerProfile?.recentSleepDisturbedAt)
    ? prev.tamerProfile!.recentSleepDisturbedAt!
    : [];
  const nextHistory = [
    ...prevHistory.filter((t) => typeof t === 'number' && now - t <= SLEEP_DISTURB_WINDOW_MS),
    now,
  ];
  const addedCareMistake = nextHistory.length >= SLEEP_DISTURB_CARE_MISTAKE_THRESHOLD;
  const countInWindow = nextHistory.length;

  const baseProfile = prev.tamerProfile || {};
  const nextProfile = {
    ...baseProfile,
    recentSleepDisturbedAt: addedCareMistake ? [] : nextHistory,
    lastInteractionAt: now,
  };

  return {
    nextPet: {
      ...prev,
      happiness: Math.max(0, prev.happiness - SLEEP_DISTURB_HAPPINESS_PENALTY),
      energy: Math.max(0, prev.energy - SLEEP_DISTURB_ENERGY_PENALTY),
      careMistakes: addedCareMistake ? (prev.careMistakes || 0) + 1 : prev.careMistakes || 0,
      discipline: addedCareMistake
        ? Math.max(0, (prev.discipline ?? 50) - 5)
        : prev.discipline ?? 50,
      tamerProfile: addedCareMistake
        ? {
            ...nextProfile,
            milestoneMemories: [
              {
                id: `sleep-disturb-${now}-${Math.random().toString(36).slice(2, 6)}`,
                kind: 'recovery' as const,
                summary: `Grumpy from waking during sleep for ${activityLabel}`,
                timestamp: now,
              },
              ...(Array.isArray(nextProfile.milestoneMemories)
                ? nextProfile.milestoneMemories
                : []),
            ].slice(0, 12),
          }
        : nextProfile,
    },
    disturbed: true,
    countInWindow,
    addedCareMistake,
  };
}
