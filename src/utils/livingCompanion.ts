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
    return { mood: 'sneeze', caption: 'Achoo...! 🤧' };
  }
  if (params.weather === 'snowy' && Math.random() < 0.55) {
    return { mood: 'shiver', caption: 'Brrr... snowy breeze! ❄️' };
  }
  if (params.weather === 'sunny' && timeSeg !== 'night' && Math.random() < 0.45) {
    return { mood: 'bask', caption: 'Soaking up the sunbeams~ ☀️' };
  }
  if (params.energy < 35 || timeSeg === 'night' || (timeSeg === 'morning' && Math.random() < 0.45)) {
    return {
      mood: 'yawn',
      caption: timeSeg === 'morning' ? '*Big morning stretch~* ☀️' : '*Big sleepy yawn...* 😪',
    };
  }
  if (id.includes('agumon') || id.includes('guilmon') || id.includes('greymon') || id.includes('veemon')) {
    return {
      mood: Math.random() < 0.5 ? 'bask' : 'curious',
      caption: params.hunger < 60 ? '*Sniffs the air for snacks* 🍖' : '*Swishes tail & huffs warm sparks* 🔥',
    };
  }
  if (id.includes('gabumon') || id.includes('garurumon') || id.includes('renamon')) {
    return {
      mood: 'curious',
      caption: '*Adjusts fur & keeps calm watch* 👀',
    };
  }
  if (id.includes('patamon') || id.includes('biyomon') || typeText.includes('bird') || typeText.includes('angel')) {
    return {
      mood: 'purr',
      caption: '*Flutters wings happily* ✨',
    };
  }
  if (id.includes('gomamon') || id.includes('tentomon') || id.includes('palmon')) {
    return {
      mood: 'curious',
      caption: '*Tilts head listening to digital static* 📡',
    };
  }
  return Math.random() < 0.5
    ? { mood: 'yawn', caption: '*Stretches little limbs~* ✨' }
    : { mood: 'curious', caption: '*Looks around curiously* 👀' };
}

export interface FurnitureAutonomyGoal {
  instanceId: string;
  furnitureId: string;
  x: number;
  pose: 'sit' | 'sleep' | 'happy' | 'idle';
  microMood: SpriteMicroMood | null;
  caption: string;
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
        pose: 'sit',
        microMood: 'purr',
        caption: 'Huddling somewhere cozy out of the frost~ ❄️',
      };
    }
  }

  const chosen = params.placedFurniture[Math.floor(Math.random() * params.placedFurniture.length)];
  const x = Math.max(16, Math.min(84, chosen.x));

  switch (chosen.furnitureId) {
    case 'meat-grill':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        pose: 'happy',
        microMood: 'bask',
        caption: 'Toasting paws by the warm Meat Grill! 🔥',
      };
    case 'punching-bag':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        pose: 'happy',
        microMood: null,
        caption: 'Hyaa! Shadowboxing the Punching Bag! 🥊',
      };
    case 'neon-arcade-cab':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        pose: 'happy',
        microMood: 'curious',
        caption: 'Beating the high score on the Arcade! 🕹️',
      };
    case 'cozy-cushion':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        pose: 'sit',
        microMood: 'purr',
        caption: 'Resting comfortably on the Cushion~ 🛋️',
      };
    case 'digi-plant':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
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
        pose: 'happy',
        microMood: 'bask',
        caption: 'Admiring our Colosseum glory! 🏆',
      };
    case 'star-projector':
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
        pose: 'sit',
        microMood: 'curious',
        caption: 'Watching constellations spin across the ceiling~ 🌌',
      };
    default:
      return {
        instanceId: chosen.instanceId,
        furnitureId: chosen.furnitureId,
        x,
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
