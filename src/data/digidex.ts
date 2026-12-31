import { DigimonSpecies, FurnitureItem, RoomTheme } from '../types/digimon';
import {
  DIGI_EGGS as BASE_DIGI_EGGS,
  SPECIAL_ITEMS,
  EGG_LINE_MATRIX as BASE_EGG_LINE_MATRIX,
  MATRIX_SPECIES,
} from './eggsAndMatrix';
import {
  CLASSIC_2D_EGGS,
  CLASSIC_2D_EGG_MATRIX,
  CLASSIC_2D_SPECIES,
} from './classic2dExclusives';
import { EXTRA_ROSTER_SPECIES } from './extraRoster';

export const DIGI_EGGS = [...BASE_DIGI_EGGS, ...CLASSIC_2D_EGGS];
export const EGG_LINE_MATRIX = {
  ...BASE_EGG_LINE_MATRIX,
  ...CLASSIC_2D_EGG_MATRIX,
};
export { SPECIAL_ITEMS };

export const DIGIMON_DATABASE: Record<string, DigimonSpecies> = {
  ...EXTRA_ROSTER_SPECIES,
  ...MATRIX_SPECIES,
  ...CLASSIC_2D_SPECIES,
};

/**
 * Legacy species ID migration map for saves created before mismatched sprite aliases
 * were replaced with authentic real-sprite Digimon.
 */
export const LEGACY_SPECIES_ID_MAP: Record<string, string> = {
  skullgreymon: 'blackwargreymon',
  gaioumon: 'blackwargreymon',
  darcmon: 'sistermonciel',
  witchmon: 'sistermonnoir',
  floramon: 'lalamon',
  vegiemon: 'redvegiemon',
  dagomon: 'divermon',
  whamon: 'marinbullmon',
  reppamon: 'unimon',
  kudamon: 'salamon',
  tyilinmon: 'aegiochusmon',
  sleipmon: 'apollomon',
  gankoomon: 'apollomon',
  beelzebumon: 'malomyotismon',
  belphemon: 'malomyotismon',
  bastemon: 'dianamon',
  ophanimon: 'minervamon',
  titamon: 'apocalymon',
  alphamon: 'gallantmon',
  dorumon: 'gekkomon',
  dorugamon: 'jazardmon',
  dorugoramon: 'jazarichmon',
  cyberdramon: 'jazarichmon',
  monodramon: 'lavorvomon',
  strikedramon: 'lavogaritamon',
  ryudamon: 'zubamon',
  ginryumon: 'zubaeagermon',
  hisyaryumon: 'duramon',
  igamon: 'espimon',
  ninjamon: 'hoverespimon',
  musyamon: 'skullknightmon',
  penmon: 'pristimon',
  falcomon: 'hawkmon',
  soundbirdmon: 'chiropmon',
  goblimon: 'madleomon',
  fugamon: 'madleomon',
  ogremon: 'tuskmon',
  spinomon: 'tuskmon',
  drimogemon: 'ludomon',
  nanimon: 'yakiimon',
  cyclonemon: 'monochromon',
  cannondramon: 'gigadramon',
  ultimatebrachiomon: 'machinedramon',
  chikurimon: 'kokuwamon',
  extyranomon: 'warumonzaemon',
  turuiemon: 'pristimon',
  wendigomon: 'porcupamon',
  antylamon: 'kyukimon',
  cherubimonvice: 'warumonzaemon',
  cherubimonvirtue: 'monzaemon',
  ulforceveedramon: 'imperialdramondragonmode',
  justimon: 'hiandromon',
  owryumon: 'durandamon',
  ravmon: 'valkyrimon',
  leviamon: 'metalseadramon',
  jewelbeemon: 'hudiemon',
  banchostingmon: 'stingmon',
  veedramon: 'exveemon',
  aeroveedramon: 'wingdramon',
  neondevimon: 'devimon',
  lilithmon: 'ladydevimon',
  karatenmon: 'garudamon',
  crossmon: 'phoenixmon',
  skullmeramon: 'bluemeramon',
  deathmeramon: 'bluemeramon',
  ebemon: 'datamon',
  fangmon: 'garurumon',
  dobermon: 'garurumon',
  youkomonrookie: 'youkomon',
  shamamon: 'mushroomon',
  muchomon: 'biyomon',
  kunemon: 'wormmon',
  dokunemon: 'wormmon',
  toyagumon: 'agumon',
  lopmon: 'terriermon',
  vermillimon: 'triceramon',
};

export function resolveValidSpeciesId(id?: string | null, fallback = 'botamon'): string {
  const raw = typeof id === 'string' ? id.trim() : '';
  if (!raw) return fallback;
  if (DIGIMON_DATABASE[raw]) return raw;
  const mapped = LEGACY_SPECIES_ID_MAP[raw.toLowerCase()];
  if (mapped && DIGIMON_DATABASE[mapped]) return mapped;
  return fallback;
}

export function resolveUnlockedSpeciesIds(ids: unknown[]): string[] {
  if (!Array.isArray(ids)) return [];
  const out = new Set<string>();
  for (const raw of ids) {
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const trimmed = raw.trim();
    if (DIGIMON_DATABASE[trimmed]) {
      out.add(trimmed);
    } else {
      const mapped = LEGACY_SPECIES_ID_MAP[trimmed.toLowerCase()];
      if (mapped && DIGIMON_DATABASE[mapped]) {
        out.add(mapped);
      }
    }
  }
  return Array.from(out);
}

export const FURNITURE_SHOP: FurnitureItem[] = [
  {
    id: 'meat-grill',
    name: 'Big Meat Rotisserie',
    category: 'decoration',
    price: 350,
    icon: '🍖',
    description: 'A smoking grill always sizzling with savory prime Big Meat. Boosts Digimon appetite!',
    interactEffect: 'Yum! Big Meat smell fills the room!',
  },
  {
    id: 'punching-bag',
    name: 'Digital Punching Bag',
    category: 'toy',
    price: 450,
    icon: '🥊',
    description: 'A heavy leather punching dummy. Perfect for high-intensity power workouts!',
    interactEffect: 'Wham! Digimon throws a powerful right hook!',
  },
  {
    id: 'digivice-pedestal',
    name: '1999 Digivice Shrine',
    category: 'decoration',
    price: 650,
    icon: '📟',
    description: 'A glowing pedestal displaying the sacred Holy Digivice from the anime.',
    interactEffect: 'The Digivice emits a familiar 8-bit chime!',
  },
  {
    id: 'cozy-cushion',
    name: 'File Island Beanbag',
    category: 'bed',
    price: 280,
    icon: '🛋️',
    description: 'Super plush oversized cushion. Heals tiredness and provides sweet dreams.',
    interactEffect: 'Zzz... Digimon curls up and purrs peacefully.',
  },
  {
    id: 'colosseum-trophy',
    name: 'Tamer Gold Cup',
    category: 'decoration',
    price: 900,
    icon: '🏆',
    description: 'Gleaming gold trophy awarded to championship Tamers of the Digital Colosseum.',
    interactEffect: 'Victory fanfare echoes across the room!',
  },
  {
    id: 'egg-incubator',
    name: 'Data Egg Incubator',
    category: 'decoration',
    price: 700,
    icon: '🥚',
    description: 'Gentle temperature incubator that keeps future Digi-Eggs warm and happy.',
    interactEffect: 'Soft pulsing hum warms the room.',
  },
  {
    id: 'crest-banner',
    name: 'Sacred Crest Banner',
    category: 'decoration',
    price: 1100,
    icon: '🚩',
    description: 'Woven tapestry bearing the eight original Crests. Awarded to proven Bronze Tamers.',
    interactEffect: 'The woven Crest shimmers with warm golden light!',
    minTamerRank: 2,
  },
  {
    id: 'neon-arcade-cab',
    name: 'Holo-Arcade Cabinet',
    category: 'toy',
    price: 1800,
    icon: '🕹️',
    description: 'Retro Digital Monster battle cabinet built for Silver Tamer training lounges.',
    interactEffect: 'Beep-boop! Your Digimon sets a new high score!',
    minTamerRank: 3,
  },
  {
    id: 'knight-statue',
    name: 'Royal Knight Statue',
    category: 'decoration',
    price: 2600,
    icon: '⚔️',
    description: 'Marble & chrome guardian monument reserved for Gold Tamers.',
    interactEffect: 'Noble aura inspires battle courage!',
    minTamerRank: 4,
  },
  {
    id: 'sovereign-throne',
    name: 'Sovereign Data Throne',
    category: 'bed',
    price: 4000,
    icon: '👑',
    description: 'Opulent gilded command throne crafted exclusively for Master Tamers.',
    interactEffect: 'Your Digimon lounges like Digital World royalty!',
    minTamerRank: 5,
  },
];

export const ROOM_THEMES: RoomTheme[] = [
  {
    id: 'file-island',
    name: 'File Island Beach',
    skyColor: 'from-amber-200 via-sky-300 to-sky-500',
    floorColor: 'from-amber-300 to-amber-600',
    description: 'Sunny beach with tropical palm trees and waves from the Digital Ocean.',
    minTamerRank: 1,
    accentTag: 'Starter Theme',
  },
  {
    id: 'starlit-island',
    name: 'Moonlit File Island',
    skyColor: 'from-slate-950 via-indigo-950 to-blue-950',
    floorColor: 'from-slate-900 to-indigo-950',
    description: 'Calm nocturnal island shore bathed in soft moonlight and evening stars.',
    minTamerRank: 1,
    accentTag: 'Starter Night',
  },
  {
    id: 'cyber-matrix',
    name: 'Digital Cyber Space',
    skyColor: 'from-slate-950 via-emerald-950 to-slate-900',
    floorColor: 'from-emerald-900 to-emerald-950',
    description: 'Futuristic matrix grid with streaming neon green hexadecimal code.',
    minTamerRank: 1,
    accentTag: 'Starter Cyber',
  },
  {
    id: 'primary-village',
    name: 'File City',
    skyColor: 'from-sky-300 via-sky-200 to-amber-100',
    floorColor: 'from-slate-400 to-slate-600',
    description: 'The iconic hub town from File Island with Jijimon’s house, Tool Shop, Item Bank, Restaurant, and circuit-board plaza.',
    minTamerRank: 1,
    accentTag: 'File City',
  },
  {
    id: 'colosseum-arena',
    name: 'Colosseum Stadium',
    skyColor: 'from-indigo-950 via-purple-900 to-slate-900',
    floorColor: 'from-slate-800 to-slate-950',
    description: 'Grand illuminated stadium where legendary Tamers clash under stadium lights.',
    minTamerRank: 1,
    accentTag: 'Starter Arena',
  },
  {
    id: 'ancient-temple',
    name: 'Ancient Digi-Ruins',
    skyColor: 'from-emerald-900 via-teal-700 to-amber-200',
    floorColor: 'from-stone-600 to-emerald-950',
    description: 'Sunbeam-drenched jungle sanctuary lined with carved Digi-Code stone pillars.',
    minTamerRank: 2,
    accentTag: 'Emerald Sanctuary',
  },
  {
    id: 'neon-arcade',
    name: 'Cyber Neon Dojo',
    skyColor: 'from-slate-950 via-fuchsia-950 to-indigo-950',
    floorColor: 'from-violet-950 to-slate-950',
    description: 'Electric synth-wave training lounge pulsing with cyan & magenta holo-grids.',
    minTamerRank: 3,
    accentTag: 'Synth Arena',
  },
  {
    id: 'celestial-sky',
    name: 'Celestial Cloud Sanctuary',
    skyColor: 'from-sky-300 via-amber-100 to-indigo-400',
    floorColor: 'from-amber-100 to-sky-400',
    description: 'Floating sky citadel above golden clouds with drifting prismatic light.',
    minTamerRank: 4,
    accentTag: 'Radiant Horizon',
  },
  {
    id: 'sovereign-throne',
    name: 'Sovereign Gold Citadel',
    skyColor: 'from-slate-950 via-amber-950 to-rose-950',
    floorColor: 'from-amber-900 to-stone-950',
    description: 'Imperial obsidian hall framed by molten gold arches and royal crests.',
    minTamerRank: 5,
    accentTag: 'Royal Aurora',
  },
  {
    id: 'infinity-nexus',
    name: 'Infinity Astral Vault',
    skyColor: 'from-black via-indigo-950 to-fuchsia-950',
    floorColor: 'from-indigo-950 to-black',
    description: 'Cosmic nexus where starlight, Digital World code, and sovereign legends converge.',
    minTamerRank: 6,
    accentTag: 'Cosmic Apex',
  },
];

export const COMPANION_QUOTES: string[] = [
  "Tamer! I'm starving, got any Big Meat? 🍖",
  "Let's go train at the punching bag! I wanna digivolve!",
  "Check out my stats in the Digivice! I'm getting stronger!",
  "Did you know I can walk on top of your screen?",
  "Keep your battery charged so we can battle online!",
  "File Island is nice today. No wild Kuwagamon in sight!",
  "Give me vitamins if I look under the weather! 💊",
  "Don't forget to flush when I make a mess! 💩",
  "We're going to reach Ultimate stage together, partner!",
  "Breathe in... focus energy... signature blast!",
  "I'm keeping watch over your device today!",
];
