import { AdventureFoodKind, AdventureWave, AdventureZone, DigimonSpecies, DigimonStage } from '../types/digimon';
import { DIGIMON_DATABASE } from './digidex';
import { getSpeciesElementType, isFilthSpecies } from './battleTechniques';
import {
  SpriteArtMode,
  getSpriteArtMode,
  isSpeciesAllowedInSpriteMode,
  resolveSpeciesIdForSpriteMode,
} from '../utils/classic2dSprites';

export const STAGE_RANK: Record<string, number> = {
  egg: 0,
  fresh: 1,
  'in-training': 2,
  rookie: 3,
  champion: 4,
  ultimate: 5,
  mega: 6,
};

export interface StageTierModifiers {
  playerRank: number;
  oppRank: number;
  stageGap: number;
  playerDamageMult: number;
  enemyDamageMult: number;
  label: string | null;
}

/**
 * Enforces evolutionary stage-tier scaling in Adventure Mode so a Rookie cannot
 * easily defeat Champions, Ultimates, or Megas unless massively over-leveled.
 */
export function getStageTierCombatModifiers(
  playerStage: DigimonStage | string,
  oppStageLabel: AdventureWave['stageLabel'] | string
): StageTierModifiers {
  const playerRank = STAGE_RANK[String(playerStage).toLowerCase()] ?? 3;
  const oppRank = STAGE_RANK[String(oppStageLabel).toLowerCase()] ?? 3;
  const stageGap = oppRank - playerRank;

  if (stageGap <= 0) {
    return {
      playerRank,
      oppRank,
      stageGap,
      playerDamageMult: 1.0,
      enemyDamageMult: 1.0,
      label: null,
    };
  }

  if (stageGap === 1) {
    return {
      playerRank,
      oppRank,
      stageGap,
      playerDamageMult: 0.55,
      enemyDamageMult: 1.42,
      label: 'Stage Gap +1 (-45% DMG)',
    };
  }

  if (stageGap === 2) {
    return {
      playerRank,
      oppRank,
      stageGap,
      playerDamageMult: 0.34,
      enemyDamageMult: 1.78,
      label: 'Stage Gap +2 (-66% DMG)',
    };
  }

  return {
    playerRank,
    oppRank,
    stageGap,
    playerDamageMult: 0.2,
    enemyDamageMult: 2.2,
    label: `Stage Gap +${stageGap} (-80% DMG)`,
  };
}

/** Biome-themed forage pools so water zones find fish, forests find berries/mushrooms, etc. */
export const ZONE_ADVENTURE_FOOD_POOL: Record<string, AdventureFoodKind[]> = {
  'emerald-jungle': ['mushroom', 'berry', 'banana', 'broccoli'],
  'net-ocean': ['fish', 'fish', 'fish', 'melon'],
  'frost-tundra': ['fish', 'berry', 'carrot'],
  'tempest-spire': ['banana', 'melon', 'berry'],
  'pyro-caldera': ['carrot', 'mushroom', 'melon'],
  'cyber-factory': ['broccoli', 'carrot', 'berry'],
  'dark-citadel': ['mushroom', 'fish', 'berry'],
};

export function pickZoneThemedFood(
  zoneId?: string,
  rng: () => number = Math.random
): AdventureFoodKind {
  const pool = (zoneId && ZONE_ADVENTURE_FOOD_POOL[zoneId]) || ['mushroom', 'berry'];
  return pool[Math.floor(rng() * pool.length)] || 'berry';
}

/**
 * Rolls rare, biome-themed trail food discoveries while walking through an Adventure zone.
 * Max 1 item at low chance so pickups feel meaningful rather than noisy.
 */
export function rollWalkFoodDiscoveries(
  zoneId?: string,
  rng: () => number = Math.random
): AdventureFoodKind[] {
  if (rng() < 0.24) {
    return [pickZoneThemedFood(zoneId, rng)];
  }
  return [];
}

export interface BattleFoodDropResult {
  mushroom: number;
  berry: number;
  carrot: number;
  broccoli: number;
  banana: number;
  melon: number;
  fish: number;
  sirloin: number;
}

/**
 * Rolls sparse, biome-themed post-battle food drops for winning an Adventure wave.
 * Prime Sirloin drops strictly from Ultimate or Mega opponents only.
 */
export function rollBattleFoodDrops(
  stageLabel: AdventureWave['stageLabel'],
  zoneId?: string,
  rng: () => number = Math.random
): BattleFoodDropResult {
  const drops: BattleFoodDropResult = {
    mushroom: 0,
    berry: 0,
    carrot: 0,
    broccoli: 0,
    banana: 0,
    melon: 0,
    fish: 0,
    sirloin: 0,
  };
  // Single sparse themed item (~24% chance)
  if (rng() < 0.24) {
    const kind = pickZoneThemedFood(zoneId, rng);
    drops[kind] += 1;
  }
  if (stageLabel === 'Ultimate') {
    drops.sirloin = rng() < 0.28 ? 1 : 0;
  } else if (stageLabel === 'Mega') {
    drops.sirloin = rng() < 0.42 ? 1 : 0;
  }
  return drops;
}

export interface TrailForkChoice {
  id: string;
  label: string;
  sublabel: string;
  effectKind: 'heal_hp_mp' | 'campfire_rest' | 'berry_cache' | 'bits_cache' | 'ambush_sp' | 'focus_crit';
}

export interface TrailForkEvent {
  id: string;
  title: string;
  prompt: string;
  choices: [TrailForkChoice, TrailForkChoice];
}

const TRAIL_FORK_EVENTS: TrailForkEvent[] = [
  {
    id: 'spring-vs-cache',
    title: 'Glowing Trail Fork',
    prompt: 'Two side paths split before the next clearing. Which path do you follow?',
    choices: [
      {
        id: 'spring',
        label: 'Crystal Healing Spring',
        sublabel: 'Restore +30% Battle HP & +15 MP',
        effectKind: 'heal_hp_mp',
      },
      {
        id: 'cache',
        label: 'Abandoned Supply Crate',
        sublabel: '+45 DigiBits & +1 Digi-Berry',
        effectKind: 'bits_cache',
      },
    ],
  },
  {
    id: 'campfire-vs-shortcut',
    title: 'Ember Campfire Clearings',
    prompt: 'Warm embers flicker beside an old stone sign. Rest up or rush the ridge?',
    choices: [
      {
        id: 'campfire',
        label: 'Rest by Campfire',
        sublabel: 'Restore +25% HP & warm battle spirit',
        effectKind: 'campfire_rest',
      },
      {
        id: 'shortcut',
        label: 'Sprint High Shortcut',
        sublabel: 'Start battle with +35 SP & +30 Bits',
        effectKind: 'ambush_sp',
      },
    ],
  },
  {
    id: 'grove-vs-shrine',
    title: 'Wild Harvest & Data Shrine',
    prompt: 'A berry thicket hums beside an ancient Data Altar ahead.',
    choices: [
      {
        id: 'berries',
        label: 'Forage Wild Thicket',
        sublabel: '+1 Digi-Berry & +1 Digi-Mushroom',
        effectKind: 'berry_cache',
      },
      {
        id: 'shrine',
        label: 'Channel Data Altar',
        sublabel: '+15% Crit & +12% DMG opening focus',
        effectKind: 'focus_crit',
      },
    ],
  },
];

export function rollTrailForkEvent(rng: () => number = Math.random): TrailForkEvent | null {
  // Rare random trail choice (~12% chance) instead of appearing between every battle
  if (rng() > 0.12) return null;
  return TRAIL_FORK_EVENTS[Math.floor(rng() * TRAIL_FORK_EVENTS.length)] || TRAIL_FORK_EVENTS[0];
}

export function buildBossRematchWave(
  zone: AdventureZone,
  mode: SpriteArtMode = getSpriteArtMode()
): AdventureWave {
  const baseBoss = zone.waves[zone.waves.length - 1];
  const resolvedId = resolveSpeciesIdForSpriteMode(baseBoss.speciesId, DIGIMON_DATABASE, mode);
  const bossSpecies = DIGIMON_DATABASE[resolvedId];
  return {
    ...baseBoss,
    speciesId: resolvedId,
    title: `${baseBoss.title} (EX Rematch)`,
    statMultiplier: Number((baseBoss.statMultiplier * 1.15).toFixed(2)),
    strengthReward: Math.round(baseBoss.strengthReward * 1.5),
    dpReward: Math.round(baseBoss.dpReward * 1.5),
    effortReward: baseBoss.effortReward + 1,
    bitsReward: Math.round(baseBoss.bitsReward * 1.5),
    meatDrop: baseBoss.meatDrop + 1,
    vitaminDrop: baseBoss.vitaminDrop + 1,
    bossFlavor: `REMATCH CHALLENGE: ${bossSpecies?.name || 'Zone Boss'} powers up at 1.15x strength for 1.5x Boss Spoils!`,
  };
}

export const ADVENTURE_ZONES: AdventureZone[] = [
  {
    id: 'emerald-jungle',
    order: 1,
    name: 'Emerald File Jungle',
    subtitle: 'Sunlit canopies inhabited by swarming insectoids and forest spirits.',
    environmentTag: 'Woodland & Insect',
    recommendedStrength: 15,
    backdropClass: 'from-emerald-950 via-teal-950 to-slate-950',
    groundClass: 'from-emerald-900/60 to-slate-950',
    accentHex: '#10b981',
    firstClearRelicId: 'knowledge_crest',
    firstClearBonusText: 'Boss First Clear: Crest of Knowledge + Supply Cache',
    waves: [
      {
        waveNumber: 1,
        title: 'Canopy Edge Ambush',
        speciesId: 'lalamon',
        stageLabel: 'Rookie',
        statMultiplier: 0.62,
        strengthReward: 4,
        dpReward: 10,
        effortReward: 1,
        bitsReward: 35,
        meatDrop: 1,
        vitaminDrop: 0,
        bossFlavor: 'A wild Lalamon rustles through the fern undergrowth.',
      },
      {
        waveNumber: 2,
        title: 'Spore Hollow Trail',
        speciesId: 'mushroomon',
        stageLabel: 'Rookie',
        statMultiplier: 0.75,
        strengthReward: 5,
        dpReward: 12,
        effortReward: 1,
        bitsReward: 45,
        meatDrop: 1,
        vitaminDrop: 0,
        bossFlavor: 'Poisonous caps glow beneath the mossy logs.',
      },
      {
        waveNumber: 3,
        title: 'Banyan Scout Post',
        speciesId: 'tentomon',
        stageLabel: 'Rookie',
        statMultiplier: 0.88,
        strengthReward: 6,
        dpReward: 15,
        effortReward: 2,
        bitsReward: 60,
        meatDrop: 1,
        vitaminDrop: 1,
        bossFlavor: 'An alert Tentomon crackles with static between branches.',
      },
      {
        waveNumber: 4,
        title: 'Razor Wing Clearing',
        speciesId: 'kuwagamon',
        stageLabel: 'Champion',
        statMultiplier: 1.38,
        strengthReward: 10,
        dpReward: 24,
        effortReward: 2,
        bitsReward: 95,
        meatDrop: 2,
        vitaminDrop: 1,
        bossFlavor: 'A feral Kuwagamon descends, snapping massive pincers!',
      },
      {
        waveNumber: 5,
        title: 'Ancient Elder Grove',
        speciesId: 'cherrymon',
        stageLabel: 'Ultimate',
        statMultiplier: 1.65,
        strengthReward: 15,
        dpReward: 36,
        effortReward: 3,
        bitsReward: 145,
        meatDrop: 2,
        vitaminDrop: 2,
        bossFlavor: 'The whispering canopy awakens as Cherrymon blocks the path.',
      },
      {
        waveNumber: 6,
        title: 'Amber Crown Summit',
        speciesId: 'herculeskabuterimon',
        stageLabel: 'Mega',
        statMultiplier: 1.95,
        strengthReward: 22,
        dpReward: 55,
        effortReward: 4,
        bitsReward: 240,
        meatDrop: 3,
        vitaminDrop: 2,
        bossFlavor: 'Forest Sovereign HerculesKabuterimon unleashes golden horn lightning!',
      },
    ],
  },
  {
    id: 'net-ocean',
    order: 2,
    name: 'Abyssal Net Ocean',
    subtitle: 'Bioluminescent reefs descending into crushing trench currents.',
    environmentTag: 'Aquatic & Deep Sea',
    recommendedStrength: 35,
    backdropClass: 'from-sky-950 via-blue-950 to-slate-950',
    groundClass: 'from-cyan-900/50 to-slate-950',
    accentHex: '#0ea5e9',
    firstClearRelicId: 'reliability_crest',
    firstClearBonusText: 'Boss First Clear: Crest of Reliability + Deep Sea Supply Cache',
    waves: [
      {
        waveNumber: 1,
        title: 'Tidepool Shallows',
        speciesId: 'otamamon',
        stageLabel: 'Rookie',
        statMultiplier: 0.85,
        strengthReward: 5,
        dpReward: 12,
        effortReward: 1,
        bitsReward: 40,
        meatDrop: 1,
        vitaminDrop: 0,
        bossFlavor: 'Echoing lullabies ripple across the coral lagoon.',
      },
      {
        waveNumber: 2,
        title: 'Barnacle Reef Gate',
        speciesId: 'crabmon',
        stageLabel: 'Rookie',
        statMultiplier: 0.96,
        strengthReward: 6,
        dpReward: 14,
        effortReward: 1,
        bitsReward: 50,
        meatDrop: 1,
        vitaminDrop: 1,
        bossFlavor: 'Armored claws guard the sunken data buoy.',
      },
      {
        waveNumber: 3,
        title: 'Pearl Shell Terrace',
        speciesId: 'syakomon',
        stageLabel: 'Rookie',
        statMultiplier: 1.08,
        strengthReward: 7,
        dpReward: 18,
        effortReward: 2,
        bitsReward: 65,
        meatDrop: 2,
        vitaminDrop: 1,
        bossFlavor: 'Hardened shell plates snap shut before unleashing water pressure.',
      },
      {
        waveNumber: 4,
        title: 'Serpent Whirlpool',
        speciesId: 'seadramon',
        stageLabel: 'Champion',
        statMultiplier: 1.44,
        strengthReward: 11,
        dpReward: 28,
        effortReward: 2,
        bitsReward: 105,
        meatDrop: 2,
        vitaminDrop: 1,
        bossFlavor: 'Seadramon coils around the trench current with freezing breath.',
      },
      {
        waveNumber: 5,
        title: 'Surge Voltage Trench',
        speciesId: 'megaseadramon',
        stageLabel: 'Ultimate',
        statMultiplier: 1.72,
        strengthReward: 16,
        dpReward: 40,
        effortReward: 3,
        bitsReward: 160,
        meatDrop: 2,
        vitaminDrop: 2,
        bossFlavor: 'Crackling crimson armor illuminates the pitch-black abyss.',
      },
      {
        waveNumber: 6,
        title: 'Chrome Leviathan Throne',
        speciesId: 'metalseadramon',
        stageLabel: 'Mega',
        statMultiplier: 2.04,
        strengthReward: 24,
        dpReward: 60,
        effortReward: 4,
        bitsReward: 260,
        meatDrop: 3,
        vitaminDrop: 3,
        bossFlavor: 'Chrome Digizoid flagship MetalSeadramon locks targeting cannons!',
      },
    ],
  },
  {
    id: 'frost-tundra',
    order: 3,
    name: 'Frostfang Tundra',
    subtitle: 'Razor glacier ridges ruled by primal frost beasts and arctic packs.',
    environmentTag: 'Ice & Polar Beast',
    recommendedStrength: 55,
    backdropClass: 'from-cyan-950 via-indigo-950 to-slate-950',
    groundClass: 'from-sky-900/45 to-slate-950',
    accentHex: '#38bdf8',
    firstClearRelicId: 'hope_crest',
    firstClearBonusText: 'Boss First Clear: Crest of Hope + Arctic Ration Drop',
    waves: [
      {
        waveNumber: 1,
        title: 'Powder Drift Crossing',
        speciesId: 'pristimon',
        stageLabel: 'Rookie',
        statMultiplier: 0.92,
        strengthReward: 5,
        dpReward: 14,
        effortReward: 1,
        bitsReward: 45,
        meatDrop: 1,
        vitaminDrop: 0,
        bossFlavor: 'A nimble Pristimon intercepts your trail across the snowy ridge.',
      },
      {
        waveNumber: 2,
        title: 'Aurora Howl Ridge',
        speciesId: 'psychemon',
        stageLabel: 'Rookie',
        statMultiplier: 1.02,
        strengthReward: 6,
        dpReward: 16,
        effortReward: 1,
        bitsReward: 58,
        meatDrop: 1,
        vitaminDrop: 1,
        bossFlavor: 'Prismatic fur flickers against the blowing snowstorm.',
      },
      {
        waveNumber: 3,
        title: 'Wolf Pelt Watch',
        speciesId: 'gabumon',
        stageLabel: 'Rookie',
        statMultiplier: 1.12,
        strengthReward: 8,
        dpReward: 20,
        effortReward: 2,
        bitsReward: 75,
        meatDrop: 2,
        vitaminDrop: 1,
        bossFlavor: 'Blue Blaster flames spark through the subzero gale.',
      },
      {
        waveNumber: 4,
        title: 'Glacier Bastion',
        speciesId: 'frigimon',
        stageLabel: 'Champion',
        statMultiplier: 1.5,
        strengthReward: 12,
        dpReward: 30,
        effortReward: 2,
        bitsReward: 115,
        meatDrop: 2,
        vitaminDrop: 1,
        bossFlavor: 'A towering Frigimon guards the frozen bridge with frost punches.',
      },
      {
        waveNumber: 5,
        title: 'Blizzard Fang Cavern',
        speciesId: 'polarbearmon',
        stageLabel: 'Ultimate',
        statMultiplier: 1.8,
        strengthReward: 17,
        dpReward: 44,
        effortReward: 3,
        bitsReward: 175,
        meatDrop: 2,
        vitaminDrop: 2,
        bossFlavor: 'PolarBearmon shakes ice stalactites from the cavern roof.',
      },
      {
        waveNumber: 6,
        title: 'Zero Kelvin Citadel',
        speciesId: 'metalgarurumon',
        stageLabel: 'Mega',
        statMultiplier: 2.12,
        strengthReward: 25,
        dpReward: 65,
        effortReward: 4,
        bitsReward: 290,
        meatDrop: 3,
        vitaminDrop: 3,
        bossFlavor: 'MetalGarurumon primes Cocytus Breath at subzero speed!',
      },
    ],
  },
  {
    id: 'tempest-spire',
    order: 4,
    name: 'Tempest Sky Spire',
    subtitle: 'Floating cloud citadels patrolled by swift raptors and winged guardians.',
    environmentTag: 'Wind & Avian',
    recommendedStrength: 75,
    backdropClass: 'from-violet-950 via-slate-900 to-slate-950',
    groundClass: 'from-indigo-900/45 to-slate-950',
    accentHex: '#a78bfa',
    firstClearRelicId: 'love_crest',
    firstClearBonusText: 'Boss First Clear: Crest of Love + Sky Supplies',
    waves: [
      {
        waveNumber: 1,
        title: 'Gale Step Terrace',
        speciesId: 'biyomon',
        stageLabel: 'Rookie',
        statMultiplier: 0.96,
        strengthReward: 6,
        dpReward: 15,
        effortReward: 1,
        bitsReward: 50,
        meatDrop: 1,
        vitaminDrop: 1,
        bossFlavor: 'A spirited Biyomon rides the updraft to ambush travelers.',
      },
      {
        waveNumber: 2,
        title: 'Feather Archway',
        speciesId: 'hawkmon',
        stageLabel: 'Rookie',
        statMultiplier: 1.06,
        strengthReward: 7,
        dpReward: 18,
        effortReward: 2,
        bitsReward: 64,
        meatDrop: 2,
        vitaminDrop: 1,
        bossFlavor: 'Sharp talon strikes test every climber approaching the spire.',
      },
      {
        waveNumber: 3,
        title: 'Wind Chime Altar',
        speciesId: 'patamon',
        stageLabel: 'Rookie',
        statMultiplier: 1.16,
        strengthReward: 8,
        dpReward: 22,
        effortReward: 2,
        bitsReward: 82,
        meatDrop: 2,
        vitaminDrop: 1,
        bossFlavor: 'Patamon darts in from above with pressurized Air Shot.',
      },
      {
        waveNumber: 4,
        title: 'Stormfront Roost',
        speciesId: 'aquilamon',
        stageLabel: 'Champion',
        statMultiplier: 1.55,
        strengthReward: 13,
        dpReward: 34,
        effortReward: 2,
        bitsReward: 125,
        meatDrop: 2,
        vitaminDrop: 2,
        bossFlavor: 'Horned wings slice the clouds as Aquilamon dives.',
      },
      {
        waveNumber: 5,
        title: 'Crimson Gale Pillar',
        speciesId: 'garudamon',
        stageLabel: 'Ultimate',
        statMultiplier: 1.88,
        strengthReward: 18,
        dpReward: 48,
        effortReward: 3,
        bitsReward: 190,
        meatDrop: 3,
        vitaminDrop: 2,
        bossFlavor: 'Garudamon descends wrapped in scorching Wing Blade gusts.',
      },
      {
        waveNumber: 6,
        title: 'Solar Feather Sanctum',
        speciesId: 'phoenixmon',
        stageLabel: 'Mega',
        statMultiplier: 2.22,
        strengthReward: 26,
        dpReward: 70,
        effortReward: 4,
        bitsReward: 310,
        meatDrop: 4,
        vitaminDrop: 3,
        bossFlavor: 'Holy bird Phoenixmon spreads four radiant wings across the sky!',
      },
    ],
  },
  {
    id: 'pyro-caldera',
    order: 5,
    name: 'Pyro Dragon Caldera',
    subtitle: 'Volcanic basalt crags where fierce dragon Digimon forge battle instinct.',
    environmentTag: 'Fire & Dragon',
    recommendedStrength: 95,
    backdropClass: 'from-rose-950 via-orange-950 to-slate-950',
    groundClass: 'from-red-900/50 to-slate-950',
    accentHex: '#f97316',
    firstClearRelicId: 'courage_crest',
    firstClearBonusText: 'Boss First Clear: Crest of Courage + Ember Ration',
    waves: [
      {
        waveNumber: 1,
        title: 'Cinder Foothills',
        speciesId: 'candlemon',
        stageLabel: 'Rookie',
        statMultiplier: 1.02,
        strengthReward: 6,
        dpReward: 16,
        effortReward: 1,
        bitsReward: 55,
        meatDrop: 1,
        vitaminDrop: 1,
        bossFlavor: 'Flickering flames dance over jagged obsidian boulders.',
      },
      {
        waveNumber: 2,
        title: 'Basalt Magma Bridge',
        speciesId: 'lavorvomon',
        stageLabel: 'Rookie',
        statMultiplier: 1.12,
        strengthReward: 8,
        dpReward: 20,
        effortReward: 2,
        bitsReward: 70,
        meatDrop: 2,
        vitaminDrop: 1,
        bossFlavor: 'Lava-tempered scales shrug off sparks near the crater rim.',
      },
      {
        waveNumber: 3,
        title: 'Dragon Fang Arena',
        speciesId: 'guilmon',
        stageLabel: 'Rookie',
        statMultiplier: 1.2,
        strengthReward: 9,
        dpReward: 24,
        effortReward: 2,
        bitsReward: 90,
        meatDrop: 2,
        vitaminDrop: 1,
        bossFlavor: 'A fierce Guilmon hungers for a true sparring rival.',
      },
      {
        waveNumber: 4,
        title: 'Molten Kiln Pit',
        speciesId: 'flarerizamon',
        stageLabel: 'Champion',
        statMultiplier: 1.62,
        strengthReward: 14,
        dpReward: 36,
        effortReward: 3,
        bitsReward: 135,
        meatDrop: 2,
        vitaminDrop: 2,
        bossFlavor: 'Flarerizamon ignites the magma vents around the arena.',
      },
      {
        waveNumber: 5,
        title: 'Blue Inferno Spire',
        speciesId: 'bluemeramon',
        stageLabel: 'Ultimate',
        statMultiplier: 1.95,
        strengthReward: 20,
        dpReward: 52,
        effortReward: 3,
        bitsReward: 205,
        meatDrop: 3,
        vitaminDrop: 2,
        bossFlavor: 'Ultra-hot blue plasma erupts from the core of the volcano.',
      },
      {
        waveNumber: 6,
        title: 'Gaia Force Crater',
        speciesId: 'wargreymon',
        stageLabel: 'Mega',
        statMultiplier: 2.3,
        strengthReward: 28,
        dpReward: 75,
        effortReward: 4,
        bitsReward: 340,
        meatDrop: 4,
        vitaminDrop: 3,
        bossFlavor: 'WarGreymon raises the Brave Shield and gathers a blazing Terra Force!',
      },
    ],
  },
  {
    id: 'cyber-factory',
    order: 6,
    name: 'Chrome Cyber Factory',
    subtitle: 'Automated machine sectors guarded by mechanized sentries and androids.',
    environmentTag: 'Machine & Cyber',
    recommendedStrength: 120,
    backdropClass: 'from-slate-900 via-cyan-950 to-slate-950',
    groundClass: 'from-slate-800/70 to-slate-950',
    accentHex: '#22d3ee',
    firstClearRelicId: 'destiny_egg',
    firstClearBonusText: 'Boss First Clear: Digi-Egg of Miracles + Tech Cache',
    waves: [
      {
        waveNumber: 1,
        title: 'Power Conduit Bay',
        speciesId: 'kokuwamon',
        stageLabel: 'Rookie',
        statMultiplier: 1.06,
        strengthReward: 7,
        dpReward: 18,
        effortReward: 2,
        bitsReward: 62,
        meatDrop: 1,
        vitaminDrop: 1,
        bossFlavor: 'Arcing stun prongs guard the automated assembly line.',
      },
      {
        waveNumber: 2,
        title: 'Clockwork Gearbox',
        speciesId: 'hagurumon',
        stageLabel: 'Rookie',
        statMultiplier: 1.15,
        strengthReward: 8,
        dpReward: 22,
        effortReward: 2,
        bitsReward: 76,
        meatDrop: 2,
        vitaminDrop: 1,
        bossFlavor: 'Spinning virus gears rattle across the steel catwalk.',
      },
      {
        waveNumber: 3,
        title: 'Radar Recon Sector',
        speciesId: 'espimon',
        stageLabel: 'Rookie',
        statMultiplier: 1.24,
        strengthReward: 10,
        dpReward: 26,
        effortReward: 2,
        bitsReward: 95,
        meatDrop: 2,
        vitaminDrop: 2,
        bossFlavor: 'High-speed hover drone locks onto intruder coordinates.',
      },
      {
        waveNumber: 4,
        title: 'Missile Bulkhead',
        speciesId: 'guardromon',
        stageLabel: 'Champion',
        statMultiplier: 1.66,
        strengthReward: 15,
        dpReward: 40,
        effortReward: 3,
        bitsReward: 150,
        meatDrop: 2,
        vitaminDrop: 2,
        bossFlavor: 'Heavy steel plating seals the reactor door.',
      },
      {
        waveNumber: 5,
        title: 'Mainframe Overclock',
        speciesId: 'andromon',
        stageLabel: 'Ultimate',
        statMultiplier: 2.02,
        strengthReward: 22,
        dpReward: 56,
        effortReward: 3,
        bitsReward: 220,
        meatDrop: 3,
        vitaminDrop: 3,
        bossFlavor: 'Andromon executes Spiral Sword with cold machine precision.',
      },
      {
        waveNumber: 6,
        title: 'Omega Reactor Core',
        speciesId: 'hiandromon',
        stageLabel: 'Mega',
        statMultiplier: 2.38,
        strengthReward: 30,
        dpReward: 82,
        effortReward: 4,
        bitsReward: 380,
        meatDrop: 4,
        vitaminDrop: 4,
        bossFlavor: 'Chrome Digizoid commander HiAndromon charges Atomic Ray!',
      },
    ],
  },
  {
    id: 'dark-citadel',
    order: 7,
    name: 'Dark Area Citadel',
    subtitle: 'A cursed twilight fortress testing the strongest Digimon and Tamers.',
    environmentTag: 'Nightmare & Demon',
    recommendedStrength: 150,
    backdropClass: 'from-purple-950 via-fuchsia-950 to-slate-950',
    groundClass: 'from-purple-900/50 to-slate-950',
    accentHex: '#e879f9',
    firstClearRelicId: 'light_crest',
    firstClearBonusText: 'Boss First Clear: Crest of Light + Legendary Spoils',
    waves: [
      {
        waveNumber: 1,
        title: 'Shadow Perimeter',
        speciesId: 'tsukaimon',
        stageLabel: 'Rookie',
        statMultiplier: 1.12,
        strengthReward: 8,
        dpReward: 20,
        effortReward: 2,
        bitsReward: 70,
        meatDrop: 2,
        vitaminDrop: 1,
        bossFlavor: 'A mischievous Tsukaimon dives from the obsidian spires.',
      },
      {
        waveNumber: 2,
        title: 'Crimson Fang Courtyard',
        speciesId: 'gazimon',
        stageLabel: 'Rookie',
        statMultiplier: 1.2,
        strengthReward: 9,
        dpReward: 24,
        effortReward: 2,
        bitsReward: 88,
        meatDrop: 2,
        vitaminDrop: 1,
        bossFlavor: 'Shadow claws flash across the ruined stone courtyard.',
      },
      {
        waveNumber: 3,
        title: 'Whispering Belfry',
        speciesId: 'demidevilmon',
        stageLabel: 'Rookie',
        statMultiplier: 1.28,
        strengthReward: 11,
        dpReward: 28,
        effortReward: 2,
        bitsReward: 108,
        meatDrop: 2,
        vitaminDrop: 2,
        bossFlavor: 'DemiDevimon cackles before flinging venomous Demi Darts.',
      },
      {
        waveNumber: 4,
        title: 'Hall of Fallen Wings',
        speciesId: 'devimon',
        stageLabel: 'Champion',
        statMultiplier: 1.72,
        strengthReward: 17,
        dpReward: 44,
        effortReward: 3,
        bitsReward: 170,
        meatDrop: 3,
        vitaminDrop: 2,
        bossFlavor: 'Devimon stretches shadowy arms across the obsidian hall.',
      },
      {
        waveNumber: 5,
        title: 'Midnight Throne Stair',
        speciesId: 'ladydevimon',
        stageLabel: 'Ultimate',
        statMultiplier: 2.08,
        strengthReward: 24,
        dpReward: 62,
        effortReward: 4,
        bitsReward: 250,
        meatDrop: 3,
        vitaminDrop: 3,
        bossFlavor: 'LadyDevimon summons swarming Darkness Waves at blinding speed.',
      },
      {
        waveNumber: 6,
        title: 'Apex Abyssal Altar',
        speciesId: 'malomyotismon',
        stageLabel: 'Mega',
        statMultiplier: 2.48,
        strengthReward: 35,
        dpReward: 95,
        effortReward: 5,
        bitsReward: 450,
        meatDrop: 5,
        vitaminDrop: 4,
        bossFlavor: 'Demon Lord MaloMyotismon unleashes Pandemonium Flame from the abyssal altar!',
      },
    ],
  },
];

const AQUATIC_KEYWORDS =
  /aquatic|sea|marine|fish|crustacean|amphibian|mollusk|plesiosaur|whamon|seadramon|coelamon|octmon|syakomon|crabmon|otamamon|bukamon|gomamon|ikkakumon|zudomon|vikemon|leviamon/i;

const MACHINE_KEYWORDS = /machine|cyborg|android|robot|gear|clock/i;

function isZoneElementMatch(zoneId: string, sp: DigimonSpecies, strictBiome: boolean): boolean {
  if (isFilthSpecies(sp)) return false;
  const el = getSpeciesElementType(sp);

  switch (zoneId) {
    case 'emerald-jungle':
      return el === 'nature';
    case 'net-ocean': {
      const isAquatic =
        sp.signatureMove?.type === 'water' || AQUATIC_KEYWORDS.test(`${sp.type} ${sp.id}`);
      return strictBiome ? isAquatic && (el === 'ice' || sp.signatureMove?.type === 'water') : el === 'ice';
    }
    case 'frost-tundra': {
      const isAquatic =
        sp.signatureMove?.type === 'water' || AQUATIC_KEYWORDS.test(`${sp.type} ${sp.id}`);
      return strictBiome ? el === 'ice' && !isAquatic : el === 'ice';
    }
    case 'tempest-spire':
      return el === 'air';
    case 'pyro-caldera':
      return el === 'fire';
    case 'cyber-factory':
      return strictBiome
        ? el === 'weapon' || sp.crest === 'mech' || MACHINE_KEYWORDS.test(sp.type)
        : el === 'weapon' || sp.crest === 'mech';
    case 'dark-citadel':
      return el === 'dark';
    default:
      return true;
  }
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function getZoneStageCandidates(
  zoneId: string,
  stage: DigimonStage,
  mode: SpriteArtMode
): DigimonSpecies[] {
  const all = Object.values(DIGIMON_DATABASE).filter(
    (sp) => sp.stage === stage && isSpeciesAllowedInSpriteMode(sp, mode)
  );
  const strictMatches = all.filter((sp) => isZoneElementMatch(zoneId, sp, true));
  if (strictMatches.length > 0) return strictMatches;
  const relaxedMatches = all.filter((sp) => isZoneElementMatch(zoneId, sp, false));
  if (relaxedMatches.length > 0) return relaxedMatches;
  return all;
}

/**
 * Randomizes enemies for a zone strictly within that zone's element type
 * and the active art mode ('hd' vs '2d'),
 * from Rookie (Waves 1-3) -> Champion (Wave 4) -> Ultimate (Wave 5) -> Mega (Wave 6).
 */
export function generateRandomizedZoneWaves(
  zone: AdventureZone,
  rng: () => number = Math.random,
  mode: SpriteArtMode = getSpriteArtMode()
): AdventureWave[] {
  const rookies = shuffleWithRng(getZoneStageCandidates(zone.id, 'rookie', mode), rng);
  const champions = shuffleWithRng(getZoneStageCandidates(zone.id, 'champion', mode), rng);
  const ultimates = shuffleWithRng(getZoneStageCandidates(zone.id, 'ultimate', mode), rng);
  const megas = shuffleWithRng(getZoneStageCandidates(zone.id, 'mega', mode), rng);

  let rookieCursor = 0;
  return zone.waves.map((baseWave) => {
    let picked: DigimonSpecies | undefined;
    if (baseWave.stageLabel === 'Rookie' && rookies.length > 0) {
      picked = rookies[rookieCursor % rookies.length];
      rookieCursor += 1;
    } else if (baseWave.stageLabel === 'Champion' && champions.length > 0) {
      picked = champions[0];
    } else if (baseWave.stageLabel === 'Ultimate' && ultimates.length > 0) {
      picked = ultimates[0];
    } else if (baseWave.stageLabel === 'Mega' && megas.length > 0) {
      picked = megas[0];
    }

    const chosenId =
      picked?.id || resolveSpeciesIdForSpriteMode(baseWave.speciesId, DIGIMON_DATABASE, mode);
    const chosenName = DIGIMON_DATABASE[chosenId]?.name || picked?.name || 'Wild Digimon';

    return {
      ...baseWave,
      speciesId: chosenId,
      bossFlavor: `A wild ${chosenName} emerges along ${zone.name}!`,
    };
  });
}

export function generateAllRandomizedZoneWaves(
  rng: () => number = Math.random
): Record<string, AdventureWave[]> {
  const result: Record<string, AdventureWave[]> = {};
  for (const zone of ADVENTURE_ZONES) {
    result[zone.id] = generateRandomizedZoneWaves(zone, rng);
  }
  return result;
}

