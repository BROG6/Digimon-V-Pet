import {
  BondMemoryEvent,
  DigimonSpecies,
  PlacedFurniture,
  RoomWeatherTheme,
  SpriteMicroMood,
  TamerBondProfile,
  VisitorGiftReward,
} from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';

export type TimeOfDaySegment = 'morning' | 'afternoon' | 'evening' | 'night';

export type BondTierId = 'new' | 'warm' | 'trusted' | 'soulbound';

export interface BondTierInfo {
  tier: BondTierId;
  label: string;
  score: number;
  toneHint: string;
}

export interface BondProgressInfo extends BondTierInfo {
  nextTierLabel: string | null;
  currentThreshold: number;
  nextThreshold: number | null;
  progressPct: number;
  effectiveScore: number;
}

export function getTimeOfDaySegment(date: Date = new Date()): TimeOfDaySegment {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

export function getBondTierInfo(profile?: TamerBondProfile, happiness: number = 70): BondTierInfo {
  const rawScore = Math.max(0, Math.round(profile?.bondScore ?? 0));
  const effectiveScore = rawScore + (happiness >= 85 ? 8 : 0);
  if (effectiveScore >= 120) {
    return {
      tier: 'soulbound',
      label: 'Soulbound Partner',
      score: rawScore,
      toneHint: 'deeply trusting, protective, affectionate, finishes your thoughts',
    };
  }
  if (effectiveScore >= 55) {
    return {
      tier: 'trusted',
      label: 'Trusted Buddy',
      score: rawScore,
      toneHint: 'warm, relaxed, loyal, teasing playfully like best friends',
    };
  }
  if (effectiveScore >= 18) {
    return {
      tier: 'warm',
      label: 'Growing Bond',
      score: rawScore,
      toneHint: 'friendly, eager to impress, curious about your day',
    };
  }
  return {
    tier: 'new',
    label: 'Fresh Partner',
    score: rawScore,
    toneHint: 'spirited, slightly shy or rowdy, building trust step by step',
  };
}

export function getBondProgressInfo(profile?: TamerBondProfile, happiness: number = 70): BondProgressInfo {
  const base = getBondTierInfo(profile, happiness);
  const effectiveScore = base.score + (happiness >= 85 ? 8 : 0);
  if (base.tier === 'soulbound') {
    return {
      ...base,
      nextTierLabel: null,
      currentThreshold: 120,
      nextThreshold: null,
      progressPct: 100,
      effectiveScore,
    };
  }
  const nextThreshold = base.tier === 'new' ? 18 : base.tier === 'warm' ? 55 : 120;
  const currentThreshold = base.tier === 'new' ? 0 : base.tier === 'warm' ? 18 : 55;
  const nextTierLabel =
    base.tier === 'new' ? 'Growing Bond' : base.tier === 'warm' ? 'Trusted Buddy' : 'Soulbound Partner';
  const span = Math.max(1, nextThreshold - currentThreshold);
  const progressPct = Math.max(0, Math.min(100, Math.round(((effectiveScore - currentThreshold) / span) * 100)));
  return {
    ...base,
    nextTierLabel,
    currentThreshold,
    nextThreshold,
    progressPct,
    effectiveScore,
  };
}

export function bumpBondScore(
  profile: TamerBondProfile | undefined,
  delta: number,
  now: number = Date.now(),
  opts?: { countAsPraise?: boolean }
): TamerBondProfile {
  const curScore = Math.max(0, profile?.bondScore ?? 0);
  const nextScore = Math.min(9999, curScore + Math.max(0, Math.round(delta)));
  const prevAt = profile?.lastInteractionAt ?? 0;
  const sameDay = prevAt > 0 && new Date(prevAt).toDateString() === new Date(now).toDateString();
  const nextStreak = opts?.countAsPraise
    ? sameDay
      ? Math.max(1, profile?.praiseStreak ?? 1)
      : (profile?.praiseStreak ?? 0) + 1
    : profile?.praiseStreak;

  return {
    ...(profile || {}),
    bondScore: nextScore,
    lastInteractionAt: now,
    ...(typeof nextStreak === 'number' ? { praiseStreak: nextStreak } : {}),
  };
}

export function appendBondMemory(
  profile: TamerBondProfile | undefined,
  event: Omit<BondMemoryEvent, 'id'>
): TamerBondProfile {
  const existing = Array.isArray(profile?.milestoneMemories) ? profile!.milestoneMemories! : [];
  const duplicateRecent = existing.find(
    (m) => m.kind === event.kind && m.summary === event.summary && Math.abs(event.timestamp - m.timestamp) < 60_000
  );
  if (duplicateRecent) {
    return profile || {};
  }
  const nextEntry: BondMemoryEvent = {
    ...event,
    id: `${event.kind}-${event.timestamp}-${Math.random().toString(36).slice(2, 6)}`,
  };
  return {
    ...(profile || {}),
    milestoneMemories: [nextEntry, ...existing].slice(0, 12),
  };
}

export interface AutonomousSpeciesHabit {
  mood: SpriteMicroMood;
  caption: string;
}

/**
 * Picks a contextual idle micro-behavior / species habit based on vitals, time, weather & species archetype.
 */
export function pickSpeciesHabit(params: {
  speciesId?: string;
  species?: DigimonSpecies;
  hunger: number;
  energy: number;
  happiness: number;
  isSick: boolean;
  weather?: RoomWeatherTheme;
  date?: Date;
}): AutonomousSpeciesHabit {
  const timeSeg = getTimeOfDaySegment(params.date);
  const id = (params.speciesId || params.species?.id || '').toLowerCase();
  const typeText = `${params.species?.type || ''} ${params.species?.name || ''}`.toLowerCase();

  if (params.isSick) {
    return { mood: 'sneeze', caption: 'Achoo! My nose is all tickly... 🤧' };
  }
  if (params.weather === 'snowy' && Math.random() < 0.55) {
    return { mood: 'shiver', caption: 'Brrr... this snowy breeze is chilly! ❄️' };
  }
  if (params.weather === 'sunny' && timeSeg !== 'night' && Math.random() < 0.45) {
    return { mood: 'bask', caption: 'Mmm, soaking up the warm sunbeams! ☀️' };
  }
  if (params.energy < 35 || timeSeg === 'night' || (timeSeg === 'morning' && Math.random() < 0.45)) {
    return {
      mood: 'yawn',
      caption: timeSeg === 'morning' ? 'Mmm, big morning stretch! ☀️' : 'Yaaawn... getting a bit sleepy... 😪',
    };
  }
  if (id.includes('agumon') || id.includes('guilmon') || id.includes('greymon') || id.includes('veemon')) {
    return {
      mood: Math.random() < 0.5 ? 'bask' : 'curious',
      caption: params.hunger < 60 ? 'Ooh, my nose smells snacks nearby! 🍖' : 'Hehe, my tail is sparking nicely today! 🔥',
    };
  }
  if (id.includes('gabumon') || id.includes('garurumon') || id.includes('renamon')) {
    return {
      mood: 'curious',
      caption: 'Staying sharp and keeping watch for you! 👀',
    };
  }
  if (id.includes('patamon') || id.includes('biyomon') || typeText.includes('bird') || typeText.includes('angel')) {
    return {
      mood: 'purr',
      caption: 'Whee! Feeling light as a feather today! ✨',
    };
  }
  if (id.includes('gomamon') || id.includes('tentomon') || id.includes('palmon')) {
    return {
      mood: 'curious',
      caption: 'Ooh, I hear faint digital static nearby! 📡',
    };
  }
  return Math.random() < 0.5
    ? { mood: 'yawn', caption: 'Stretch time! Feeling great! ✨' }
    : { mood: 'curious', caption: 'Hmm, wonder what is happening over there? 👀' };
}

export interface FurnitureAutonomyGoal {
  instanceId: string;
  furnitureId: string;
  x: number;
  y: number;
  pose: 'sit' | 'sleep' | 'happy' | 'idle';
  microMood: SpriteMicroMood | null;
  caption: string;
}

function clampAutonomousFloorY(rawY: number): number {
  return Math.max(59, Math.min(90, Math.round(rawY + 3)));
}

/**
 * Picks a placed furniture item matching the Digimon's current state, weather, or time of day.
 */
export function pickAutonomousFurnitureGoal(params: {
  placedFurniture: PlacedFurniture[];
  hunger: number;
  energy: number;
  happiness: number;
  weather: RoomWeatherTheme;
  isNightTime: boolean;
}): FurnitureAutonomyGoal | null {
  if (!params.placedFurniture || params.placedFurniture.length === 0) return null;

  const findByIds = (ids: string[]) =>
    params.placedFurniture.find((p) => ids.includes(p.furnitureId));

  // Need-driven priorities first
  if ((params.energy < 48 || params.isNightTime) && Math.random() < 0.72) {
    const restSpot = findByIds(['cozy-cushion', 'egg-incubator', 'star-projector']);
    if (restSpot) {
      const isNight = params.isNightTime;
      return {
        instanceId: restSpot.instanceId,
        furnitureId: restSpot.furnitureId,
        x: Math.max(16, Math.min(84, restSpot.x)),
        y: clampAutonomousFloorY(restSpot.y),
        pose: restSpot.furnitureId === 'star-projector' ? 'sit' : isNight ? 'sleep' : 'sit',
        microMood: isNight ? 'yawn' : 'purr',
        caption:
          restSpot.furnitureId === 'star-projector'
            ? 'Stargazing under the projector... ✨'
            : restSpot.furnitureId === 'egg-incubator'
            ? 'Warming up by the cradle~ 🥚'
            : 'Curled up on the cozy cushion~ 🛋️',
      };
    }
  }

  if (params.hunger < 65 && Math.random() < 0.7) {
    const grill = findByIds(['meat-grill']);
    if (grill) {
      return {
        instanceId: grill.instanceId,
        furnitureId: grill.furnitureId,
        x: Math.max(16, Math.min(84, grill.x)),
        y: clampAutonomousFloorY(grill.y),
        pose: 'happy',
        microMood: 'curious',
        caption: 'Mmm... sniffing that sizzling Meat Grill! 🍖',
      };
    }
  }

  if (params.weather === 'snowy') {
    const warmSpot = findByIds(['meat-grill', 'cozy-cushion', 'egg-incubator', 'star-projector']);
    if (warmSpot && Math.random() < 0.65) {
      return {
        instanceId: warmSpot.instanceId,
        furnitureId: warmSpot.furnitureId,
        x: Math.max(16, Math.min(84, warmSpot.x)),
        y: clampAutonomousFloorY(warmSpot.y),
        pose: 'sit',
        microMood: 'purr',
        caption: 'Huddling somewhere cozy out of the frost~ ❄️',
      };
    }
  }

  const chosen = params.placedFurniture[Math.floor(Math.random() * params.placedFurniture.length)];
  const x = Math.max(16, Math.min(84, chosen.x));
  const y = clampAutonomousFloorY(chosen.y);

  switch (chosen.furnitureId) {
    case 'meat-grill':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        y,
        pose: 'happy',
        microMood: 'bask',
        caption: 'Toasting paws by the warm Meat Grill! 🔥',
      };
    case 'punching-bag':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        y,
        pose: 'happy',
        microMood: null,
        caption: 'Hyaa! Shadowboxing the Punching Bag! 🥊',
      };
    case 'neon-arcade-cab':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        y,
        pose: 'happy',
        microMood: 'curious',
        caption: 'Beating the high score on the Arcade! 🕹️',
      };
    case 'cozy-cushion':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        y,
        pose: 'sit',
        microMood: 'purr',
        caption: 'Resting comfortably on the Cushion~ 🛋️',
      };
    case 'digi-plant':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        y,
        pose: 'sit',
        microMood: 'curious',
        caption: 'Inspecting the glowing Digital Fern~ 🌿',
      };
    case 'colosseum-trophy':
    case 'knight-statue':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        y,
        pose: 'happy',
        microMood: 'bask',
        caption: 'Admiring our Colosseum glory! 🏆',
      };
    case 'star-projector':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        y,
        pose: 'sit',
        microMood: 'curious',
        caption: 'Watching constellations spin across the ceiling~ 🌌',
      };
    default:
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        y,
        pose: 'sit',
        microMood: 'curious',
        caption: 'Checking out the room decor! ✨',
      };
  }
}

const DEFAULT_FRIEND_POOL = [
  'patamon',
  'agumon',
  'gabumon',
  'biyomon',
  'gomamon',
  'tentomon',
  'palmon',
  'gatomon',
  'veemon',
  'terriermon',
  'guilmon',
];

const VISITOR_GREETINGS: string[] = [
  'Dropped by to say hi! Keep training hard! 👋',
  'Brought a little snack for the road! 🍖',
  'Nice place you have here! Wanna race later? ✨',
  'Heard you two were unstoppable! High five! 🤝',
  'File Island sent over some sunshine & good luck! 🌟',
];

export interface DropInVisitorPlan {
  species: DigimonSpecies;
  greeting: string;
  reply: string;
  gift: VisitorGiftReward;
}

export function pickDropInVisitor(
  currentSpeciesId?: string,
  unlockedSpeciesIds?: string[],
  playerName?: string
): DropInVisitorPlan | null {
  const candidates = Array.from(
    new Set([...(unlockedSpeciesIds || []), ...DEFAULT_FRIEND_POOL])
  ).filter((id) => id && id !== currentSpeciesId && Boolean(DIGIMON_DATABASE[id]));

  if (candidates.length === 0) return null;
  const chosenId = candidates[Math.floor(Math.random() * candidates.length)];
  const visitor = DIGIMON_DATABASE[chosenId];
  if (!visitor) return null;

  const roll = Math.random();
  const gift: VisitorGiftReward =
    roll < 0.4
      ? {
          kind: 'meat',
          amount: 1,
          label: '+1 Big Meat',
          visitorName: visitor.name,
        }
      : roll < 0.78
      ? {
          kind: 'bits',
          amount: 12,
          label: '+12 Bits',
          visitorName: visitor.name,
        }
      : {
          kind: 'happiness',
          amount: 6,
          label: '+6 Happiness',
          visitorName: visitor.name,
        };

  const tamerCall = playerName?.trim() || 'Tamer';
  const greeting = VISITOR_GREETINGS[Math.floor(Math.random() * VISITOR_GREETINGS.length)];
  const reply = `Hey ${visitor.name}! Thanks for stopping by—${tamerCall} and I are doing great!`;

  return { species: visitor, greeting, reply, gift };
}

/**
 * Picks an unprompted spontaneous check-in line when context shifts (away return, weather, time of day, battery, near evo).
 */
export function pickSpontaneousCheckInQuote(params: {
  speciesName?: string;
  playerName?: string;
  tamerProfile?: TamerBondProfile;
  happiness: number;
  hunger: number;
  energy: number;
  weather?: RoomWeatherTheme;
  canEvolve?: boolean;
  batteryLevel?: number;
  batteryCharging?: boolean;
  reason?: 'welcome_back' | 'weather' | 'battery' | 'evo' | 'routine';
}): string {
  const tamer = params.playerName?.trim() || 'Tamer';
  const timeSeg = getTimeOfDaySegment();
  const bond = getBondTierInfo(params.tamerProfile, params.happiness);
  const mem = params.tamerProfile?.milestoneMemories?.[0];

  if (params.reason === 'welcome_back') {
    if (bond.tier === 'soulbound' || bond.tier === 'trusted') {
      return mem
        ? `Welcome back, ${tamer}! Still thinking about ${mem.summary.toLowerCase()}! 💖`
        : `There you are, ${tamer}! I missed having you around! 💖`;
    }
    return `Oh, ${tamer}! You're back—I was keeping watch for you! 👋`;
  }

  if (params.reason === 'evo' || params.canEvolve) {
    return `${tamer}, my Digi-Core is glowing... I think I'm ready to Digivolve! ⚡`;
  }

  if (params.reason === 'battery' && typeof params.batteryLevel === 'number') {
    if (params.batteryCharging) {
      return `Ooh, power feels so cozy while charging (${params.batteryLevel}%)! 🔌`;
    }
    if (params.batteryLevel <= 20) {
      return `Uh oh ${tamer}, battery's down to ${params.batteryLevel}%! Plug us in soon! 🔋`;
    }
  }

  if (params.reason === 'weather' && params.weather) {
    if (params.weather === 'rainy') {
      return `Listen to that rain outside, ${tamer}... cozy indoor cuddle weather! 🌧️`;
    }
    if (params.weather === 'snowy') {
      return `Brrr, snowflakes are falling! Stay warm, ${tamer}! ❄️`;
    }
    return `Bright sunny skies today, ${tamer}! Let's make the most of it! ☀️`;
  }

  // Time-of-day routine check-ins
  if (timeSeg === 'morning') {
    return `Morning ${tamer}! Ready for a fresh adventure today? 🌅`;
  }
  if (timeSeg === 'afternoon') {
    if (params.hunger < 45) return `Afternoon snack break soon, ${tamer}? My tummy is rumbling! 🍖`;
    return `Good afternoon ${tamer}! Want to hit the gym or take a breather? ☀️`;
  }
  if (timeSeg === 'evening') {
    return `Golden hour already, ${tamer}! How did your day go? 🌇`;
  }
  return `Getting late, ${tamer}... don't stay up too long without rest! 🌙`;
}

export type FoodKind = 'meat' | 'sirloin' | 'mushroom' | 'berry';
export type FoodAffinityLevel = 'favorite' | 'neutral' | 'dislike';

export interface FoodAffinityResult {
  level: FoodAffinityLevel;
  bonusHappiness: number;
  bonusBond: number;
  reactionLine: string;
  microMood: SpriteMicroMood | null;
}

export const FOOD_LABELS: Record<FoodKind, string> = {
  meat: 'Big Meat',
  sirloin: 'Prime Sirloin',
  mushroom: 'Digi-Mushroom',
  berry: 'Digi-Berry',
};

type SpeciesDietaryArchetype = 'carnivore' | 'botanical' | 'aquatic' | 'cyber' | 'balanced';

function resolveSpeciesDietaryArchetype(speciesId?: string, species?: DigimonSpecies): SpeciesDietaryArchetype {
  const id = (speciesId || species?.id || '').toLowerCase();
  const typeText = `${species?.type || ''} ${species?.name || ''} ${species?.description || ''}`.toLowerCase();

  if (
    id.includes('agumon') ||
    id.includes('greymon') ||
    id.includes('guilmon') ||
    id.includes('tyrannomon') ||
    id.includes('gabumon') ||
    id.includes('garurumon') ||
    id.includes('veemon') ||
    id.includes('koromon') ||
    id.includes('tsunomon') ||
    typeText.includes('dinosaur') ||
    typeText.includes('dragon') ||
    typeText.includes('reptile') ||
    typeText.includes('wolf')
  ) {
    return 'carnivore';
  }
  if (
    id.includes('palmon') ||
    id.includes('togemon') ||
    id.includes('lillymon') ||
    id.includes('rosemon') ||
    id.includes('tanemon') ||
    id.includes('patamon') ||
    id.includes('biyomon') ||
    id.includes('terriermon') ||
    id.includes('tokomon') ||
    typeText.includes('plant') ||
    typeText.includes('vegetation') ||
    typeText.includes('fairy') ||
    typeText.includes('angel') ||
    typeText.includes('bird')
  ) {
    return 'botanical';
  }
  if (
    id.includes('gomamon') ||
    id.includes('ikkakumon') ||
    id.includes('tentomon') ||
    id.includes('kabuterimon') ||
    id.includes('gatomon') ||
    typeText.includes('sea') ||
    typeText.includes('insect')
  ) {
    return 'aquatic';
  }
  if (
    id.includes('hagurumon') ||
    id.includes('andromon') ||
    id.includes('devimon') ||
    id.includes('demidevimon') ||
    id.includes('impmon') ||
    id.includes('wizardmon') ||
    typeText.includes('machine') ||
    typeText.includes('cyborg') ||
    typeText.includes('demon')
  ) {
    return 'cyber';
  }
  return 'balanced';
}

export function getSpeciesFoodAffinity(
  speciesId: string | undefined,
  species: DigimonSpecies | undefined,
  food: FoodKind
): FoodAffinityResult {
  const archetype = resolveSpeciesDietaryArchetype(speciesId, species);

  if (archetype === 'carnivore') {
    if (food === 'sirloin' || food === 'meat') {
      return {
        level: 'favorite',
        bonusHappiness: 8,
        bonusBond: 3,
        microMood: 'purr',
        reactionLine: food === 'sirloin' ? 'ROAR! Juicy Prime Sirloin is the BEST!!' : 'Chomp chomp! Big Meat is SO good!!',
      };
    }
    if (food === 'mushroom') {
      return {
        level: 'dislike',
        bonusHappiness: 0,
        bonusBond: 1,
        microMood: 'curious',
        reactionLine: 'Blech... earthy mushrooms? Next time bring meat! 😅',
      };
    }
  } else if (archetype === 'botanical') {
    if (food === 'berry') {
      return {
        level: 'favorite',
        bonusHappiness: 8,
        bonusBond: 3,
        microMood: 'bask',
        reactionLine: 'Mmmm~ Sweet Digi-Berries are my absolute favorite!! ⭐',
      };
    }
    if (food === 'meat') {
      return {
        level: 'dislike',
        bonusHappiness: 0,
        bonusBond: 1,
        microMood: 'curious',
        reactionLine: 'Whoa, heavy meat! I like sweet berries way more~ 😅',
      };
    }
  } else if (archetype === 'aquatic') {
    if (food === 'mushroom' || food === 'berry') {
      return {
        level: 'favorite',
        bonusHappiness: 7,
        bonusBond: 3,
        microMood: 'purr',
        reactionLine: `Ooh, fresh ${FOOD_LABELS[food]}! Hits the spot!! ⭐`,
      };
    }
    if (food === 'sirloin') {
      return {
        level: 'dislike',
        bonusHappiness: 0,
        bonusBond: 1,
        microMood: 'curious',
        reactionLine: 'Too greasy for me! Fresh mushrooms or berries please~ 😅',
      };
    }
  } else if (archetype === 'cyber') {
    if (food === 'mushroom' || food === 'sirloin') {
      return {
        level: 'favorite',
        bonusHappiness: 7,
        bonusBond: 3,
        microMood: 'bask',
        reactionLine: `Power surge from ${FOOD_LABELS[food]}! Love it! ⚡`,
      };
    }
    if (food === 'berry') {
      return {
        level: 'dislike',
        bonusHappiness: 0,
        bonusBond: 1,
        microMood: 'curious',
        reactionLine: 'Way too sweet for my taste buds! 😅',
      };
    }
  } else {
    if (food === 'sirloin') {
      return {
        level: 'favorite',
        bonusHappiness: 6,
        bonusBond: 2,
        microMood: 'purr',
        reactionLine: 'Delicious Prime Sirloin! Feeling spoiled! ⭐',
      };
    }
    if (food === 'mushroom') {
      return {
        level: 'dislike',
        bonusHappiness: 0,
        bonusBond: 1,
        microMood: 'curious',
        reactionLine: 'Ugh, spongy mushrooms?! Next time bring meat or berries! 😅',
      };
    }
  }

  return {
    level: 'neutral',
    bonusHappiness: 0,
    bonusBond: 1,
    microMood: null,
    reactionLine: `Ate the ${FOOD_LABELS[food]} happily!`,
  };
}

export function getSpeciesFavoriteFoodSummary(
  speciesId: string | undefined,
  species: DigimonSpecies | undefined
): { favoriteLabel: string; dislikeLabel: string | null; quirkBadge: string } {
  const archetype = resolveSpeciesDietaryArchetype(speciesId, species);
  switch (archetype) {
    case 'carnivore':
      return {
        favoriteLabel: 'Big Meat & Prime Sirloin',
        dislikeLabel: 'Digi-Mushrooms',
        quirkBadge: 'Hearty Meat Lover · Sniffs out grills',
      };
    case 'botanical':
      return {
        favoriteLabel: 'Sweet Digi-Berries',
        dislikeLabel: 'Heavy Big Meat',
        quirkBadge: 'Sunbeam Seeker · Loves fruity snacks',
      };
    case 'aquatic':
      return {
        favoriteLabel: 'Digi-Mushrooms & Berries',
        dislikeLabel: 'Prime Sirloin',
        quirkBadge: 'Curious Forager · Loves trail snacks',
      };
    case 'cyber':
      return {
        favoriteLabel: 'Digi-Mushrooms & Prime Sirloin',
        dislikeLabel: 'Sweet Digi-Berries',
        quirkBadge: 'High-Voltage Appetite · Bold palate',
      };
    default:
      return {
        favoriteLabel: 'Prime Sirloin',
        dislikeLabel: 'Digi-Mushrooms',
        quirkBadge: 'Versatile Taster · Dislikes mushrooms',
      };
  }
}

export interface FurnitureTapReward {
  furnitureId: string;
  furnitureName: string;
  pose: 'sit' | 'sleep' | 'happy' | 'idle';
  microMood: SpriteMicroMood;
  caption: string;
  hungerDelta?: number;
  happinessDelta?: number;
  energyDelta?: number;
  strengthDelta?: number;
  expDelta?: number;
  bitsDelta?: number;
  bondDelta: number;
  sfx: 'sizzle' | 'punch' | 'arcade' | 'happy' | 'chime';
}

export function getFurnitureTapReward(furnitureId: string, furnitureName: string): FurnitureTapReward {
  switch (furnitureId) {
    case 'meat-grill':
      return {
        furnitureId,
        furnitureName,
        pose: 'happy',
        microMood: 'bask',
        caption: 'Sizzled a warm bite off the grill! (+6 Hunger, +3 Happy)',
        hungerDelta: 6,
        happinessDelta: 3,
        bondDelta: 2,
        sfx: 'sizzle',
      };
    case 'punching-bag':
      return {
        furnitureId,
        furnitureName,
        pose: 'happy',
        microMood: 'curious',
        caption: 'Pow! Sharp sparring combo! (+1 STR, +4 Battle EXP)',
        strengthDelta: 1,
        expDelta: 4,
        bondDelta: 2,
        sfx: 'punch',
      };
    case 'cozy-cushion':
      return {
        furnitureId,
        furnitureName,
        pose: 'sleep',
        microMood: 'purr',
        caption: 'Quick catnap on the plush cushion~ (+8 Energy, +3 Happy)',
        energyDelta: 8,
        happinessDelta: 3,
        bondDelta: 2,
        sfx: 'chime',
      };
    case 'neon-arcade-cab':
      return {
        furnitureId,
        furnitureName,
        pose: 'happy',
        microMood: 'curious',
        caption: 'Beat the high score! Bonus tokens! (+6 Bits, +5 Happy)',
        bitsDelta: 6,
        happinessDelta: 5,
        bondDelta: 2,
        sfx: 'arcade',
      };
    case 'digivice-pedestal':
      return {
        furnitureId,
        furnitureName,
        pose: 'happy',
        microMood: 'bask',
        caption: '1999 Digivice Shrine hummed warmly! (+5 Happy, +3 Bond)',
        happinessDelta: 5,
        energyDelta: 3,
        bondDelta: 3,
        sfx: 'chime',
      };
    case 'egg-incubator':
      return {
        furnitureId,
        furnitureName,
        pose: 'sit',
        microMood: 'purr',
        caption: 'Cozy emerald glow restored pep~ (+6 Energy, +4 Happy)',
        energyDelta: 6,
        happinessDelta: 4,
        bondDelta: 2,
        sfx: 'chime',
      };
    case 'colosseum-trophy':
      return {
        furnitureId,
        furnitureName,
        pose: 'happy',
        microMood: 'bask',
        caption: 'Polished the Gold Cup! Fired up! (+4 Happy, +4 Battle EXP)',
        happinessDelta: 4,
        expDelta: 4,
        bondDelta: 2,
        sfx: 'happy',
      };
    case 'crest-banner':
      return {
        furnitureId,
        furnitureName,
        pose: 'happy',
        microMood: 'bask',
        caption: 'Sacred Crest shimmered overhead! (+5 Happy, +3 Bond)',
        happinessDelta: 5,
        bondDelta: 3,
        sfx: 'chime',
      };
    case 'knight-statue':
      return {
        furnitureId,
        furnitureName,
        pose: 'happy',
        microMood: 'curious',
        caption: 'Trained beside the Royal Knight Statue! (+1 STR, +3 Happy)',
        strengthDelta: 1,
        happinessDelta: 3,
        bondDelta: 2,
        sfx: 'punch',
      };
    case 'sovereign-throne':
      return {
        furnitureId,
        furnitureName,
        pose: 'sit',
        microMood: 'bask',
        caption: 'Lounging in royal sovereign style! (+6 Happy, +6 Bits)',
        happinessDelta: 6,
        bitsDelta: 6,
        bondDelta: 3,
        sfx: 'chime',
      };
    default:
      return {
        furnitureId,
        furnitureName,
        pose: 'happy',
        microMood: 'purr',
        caption: `Enjoyed relaxing by the ${furnitureName}! (+4 Happy)`,
        happinessDelta: 4,
        bondDelta: 2,
        sfx: 'happy',
      };
  }
}

