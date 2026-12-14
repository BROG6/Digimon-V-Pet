import { DigimonSpecies, PetState } from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import { ensureTodayDailyBounties, getLocalDateKey } from './dailyBounties';
import { computeNaturalEvoTiming, formatDurationMs } from './evolutionEngine';
import { getRoomWeatherSpec, normalizeRoomWeather } from './roomWeather';
import { getTodayColosseumMutator } from './raidAndMutators';
import { getBondProgressInfo } from './livingCompanion';

export interface PartnerDigestReport {
  dateKey: string;
  partnerName: string;
  headline: string;
  moodLine: string;
  weatherLine: string;
  evolutionLine: string;
  farmReadyCount: number;
  farmActiveCount: number;
  bountiesPendingCount: number;
  bountiesReadyCount: number;
  mutatorName: string;
  mutatorRule: string;
  careTips: string[];
}

export function isDigestUnreadToday(pet: PetState, now: number = Date.now()): boolean {
  if (pet.isDead || pet.stage === 'egg') return false;
  const today = getLocalDateKey(now);
  return pet.companionSystems?.digest?.lastOpenedDateKey !== today;
}

export function buildPartnerDigestReport(
  pet: PetState,
  species?: DigimonSpecies,
  now: number = Date.now()
): PartnerDigestReport {
  const dateKey = getLocalDateKey(now);
  const partnerName = pet.nickname?.trim() || species?.name || 'Your Partner';
  const weather = normalizeRoomWeather(pet.roomWeather);
  const weatherSpec = getRoomWeatherSpec(weather);
  const bondInfo = getBondProgressInfo(pet.tamerProfile, pet.happiness);

  let headline = `${partnerName} is energized for today's adventures!`;
  if (pet.isDead) {
    headline = `Waiting for a new Digi-Egg to begin fresh.`;
  } else if (pet.isSick) {
    headline = `${partnerName} is feeling under the weather and needs Medicine.`;
  } else if (pet.hunger < 45) {
    headline = `${partnerName} woke up hungry — snack time!`;
  } else if (pet.energy < 35) {
    headline = `${partnerName} is drowsy and could use a quick nap or Vitamin.`;
  } else if (pet.happiness >= 85) {
    headline = `${partnerName} is beaming with ${bondInfo.label} (Bond ${bondInfo.score})!`;
  }

  const moodLine = `Bond ${bondInfo.score} (${bondInfo.label}) · Happiness ${Math.round(
    pet.happiness
  )}% · Energy ${Math.round(pet.energy)}%`;

  const weatherLine =
    weather === 'sunny'
      ? `${weatherSpec.label}: Bright skies lift ${partnerName}'s spirits and boost Gym warmth.`
      : weather === 'rainy'
      ? `${weatherSpec.label}: Soft rainfall echoes on the Digi-Room window — cozy indoor training weather.`
      : `${weatherSpec.label}: Crisp digital snowfall keeps battles focused and refreshing.`;

  const evoTiming = computeNaturalEvoTiming(pet, species, now);
  let evolutionLine = 'Reached final Mega stage — customize Digi-Chips & climb Infinity Spire!';
  if (pet.stage === 'egg') {
    evolutionLine = 'Warm your Digi-Egg in the room until it hatches!';
  } else if (pet.stage !== 'mega') {
    const nextTarget = evoTiming.nextId ? DIGIMON_DATABASE[evoTiming.nextId]?.name : null;
    if (evoTiming.readyToEvolve && nextTarget) {
      evolutionLine = `Ready to Digivolve into ${nextTarget} right now!`;
    } else if (nextTarget && Number.isFinite(evoTiming.remainingMs)) {
      evolutionLine = `On track for ${nextTarget} in ${formatDurationMs(evoTiming.remainingMs)}.`;
    } else {
      evolutionLine = `Raise Effort & Battles to lock in your next ${pet.stage} evolution branch.`;
    }
  }

  const exps = pet.companionSystems?.farmExpeditions || [];
  const farmReadyCount = exps.filter((e) => e.endsAt <= now).length;
  const farmActiveCount = exps.length - farmReadyCount;

  const bountyState = ensureTodayDailyBounties(pet.dailyBounties, now);
  const bountiesReadyCount = bountyState.bounties.filter(
    (b) => !b.claimed && b.progress >= b.target
  ).length;
  const bountiesPendingCount = bountyState.bounties.filter((b) => !b.claimed).length;

  const mutator = getTodayColosseumMutator(now);

  const careTips: string[] = [];
  if (pet.poopCount > 0) {
    careTips.push(`Clean up ${pet.poopCount} mess in the room to keep Care Mistakes at zero.`);
  }
  if (pet.hunger < 65) {
    careTips.push(`Feed ${partnerName} Big Meat, Sirloin, or foraged Mushrooms.`);
  }
  if (farmReadyCount > 0) {
    careTips.push(`${farmReadyCount} Digi-Farm expedition${farmReadyCount > 1 ? 's' : ''} ready to claim!`);
  }
  if (bountiesReadyCount > 0) {
    careTips.push(`${bountiesReadyCount} Daily Bount${bountiesReadyCount > 1 ? 'ies' : 'y'} ready for Bits!`);
  }
  if (careTips.length === 0) {
    careTips.push(
      `Try Data Dash, climb Infinity Spire, or visit a friend's room in Tamer Plaza today.`
    );
  }

  return {
    dateKey,
    partnerName,
    headline,
    moodLine,
    weatherLine,
    evolutionLine,
    farmReadyCount,
    farmActiveCount,
    bountiesPendingCount,
    bountiesReadyCount,
    mutatorName: mutator.name,
    mutatorRule: mutator.shortRule,
    careTips,
  };
}
