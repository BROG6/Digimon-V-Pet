import {
  DigiEggInfo,
  DigimonSpecies,
  SpecialItemId,
  SpecialItemInfo,
  EvolutionArchetype,
  DigimonStage,
} from '../types/digimon';
import { computeSpeciesBaseStats } from './speciesStats';

export interface SpecialItemCatalogEntry extends SpecialItemInfo {}

export const SPECIAL_ITEMS: Record<SpecialItemId, SpecialItemInfo> = {
  courage_crest: {
    id: 'courage_crest',
    name: 'Crest of Courage (Digi-Egg)',
    shortName: 'Courage Crest',
    icon: '🔥',
    price: 75,
    eggId: 'egg-courage',
    armorSpeciesId: 'flamedramon',
    description: 'Equippable Relic for Egg 01 (Dragon / Fire). Triggers Armor Digivolution into Flamedramon at Rookie stage!',
  },
  love_crest: {
    id: 'love_crest',
    name: 'Crest of Love (Digi-Egg)',
    shortName: 'Love Crest',
    icon: '💖',
    price: 75,
    eggId: 'egg-love',
    armorSpeciesId: 'halsemon',
    description: 'Equippable Relic for Egg 03 (Avian / Wind). Triggers Armor Digivolution into Halsemon at Rookie stage!',
  },
  knowledge_crest: {
    id: 'knowledge_crest',
    name: 'Crest of Knowledge (Digi-Egg)',
    shortName: 'Knowledge Crest',
    icon: '🔮',
    price: 75,
    eggId: 'egg-knowledge',
    armorSpeciesId: 'digmon',
    description: 'Equippable Relic for Egg 04 (Insect / Cyborg). Triggers Armor Digivolution into Digmon at Rookie stage!',
  },
  hope_crest: {
    id: 'hope_crest',
    name: 'Crest of Hope (Digi-Egg)',
    shortName: 'Hope Crest',
    icon: '⭐',
    price: 75,
    eggId: 'egg-hope',
    armorSpeciesId: 'pegasusmon',
    description: 'Equippable Relic for Egg 07 (Holy / Angel). Triggers Armor Digivolution into Pegasusmon at Rookie stage!',
  },
  light_crest: {
    id: 'light_crest',
    name: 'Crest of Light (Digi-Egg)',
    shortName: 'Light Crest',
    icon: '✨',
    price: 75,
    eggId: 'egg-light',
    armorSpeciesId: 'nefertimon',
    description: 'Equippable Relic for Egg 08 (Mystic Feline). Triggers Armor Digivolution into Nefertimon at Rookie stage!',
  },
  reliability_crest: {
    id: 'reliability_crest',
    name: 'Crest of Reliability (Deep Sea Relic)',
    shortName: 'Reliability Crest',
    icon: '🌊',
    price: 75,
    eggId: 'egg-reliability',
    armorSpeciesId: '',
    description: 'Deep Sea Relic from Abyssal Net Ocean (Egg 06). Unlocks the Tide of Reliability permanent perk in the Crest Tree!',
  },
  destiny_egg: {
    id: 'destiny_egg',
    name: 'Digi-Egg of Destiny / Miracles',
    shortName: 'Destiny Egg',
    icon: '🌟',
    price: 110,
    eggId: 'egg-miracles',
    armorSpeciesId: 'magnamon',
    description: 'Equippable Golden Relic for Egg 09 (Ancient Dragon). Triggers Golden Armor Digivolution into Magnamon!',
  },
};

export interface EggStageBranches {
  vaccine: string;
  vaccineAlt?: string;
  data: string;
  dataAlt?: string;
  virus: string;
  virusAlt?: string;
  corrupted: string;
  corruptedAlt?: string;
  armor?: { speciesId: string; itemId: SpecialItemId };
}

export interface EggMatrixDefinition {
  eggId: string;
  baby1: string;
  baby2: string;
  rookie: EggStageBranches;
  champion: EggStageBranches;
  ultimate: EggStageBranches;
  mega: EggStageBranches;
}

export const EGG_LINE_MATRIX: Record<string, EggMatrixDefinition> = {
  'egg-courage': {
    eggId: 'egg-courage',
    baby1: 'botamon',
    baby2: 'koromon',
    rookie: { vaccine: 'agumon', data: 'veemon', virus: 'guilmon', corrupted: 'blackagumon' },
    champion: {
      vaccine: 'greymon',
      data: 'exveemon',
      virus: 'growlmon',
      corrupted: 'darktyrannomon',
      corruptedAlt: 'flarerizamon',
      armor: { speciesId: 'flamedramon', itemId: 'courage_crest' },
    },
    ultimate: {
      vaccine: 'metalgreymon',
      data: 'wingdramon',
      virus: 'wargrowlmon',
      corrupted: 'bluemeramon',
      corruptedAlt: 'megadramon',
    },
    mega: {
      vaccine: 'wargreymon',
      data: 'durandamon',
      virus: 'gallantmon',
      corrupted: 'blackwargreymon',
      corruptedAlt: 'heavyleomon',
    },
  },
  'egg-friendship': {
    eggId: 'egg-friendship',
    baby1: 'punimon',
    baby2: 'tsunomon',
    rookie: { vaccine: 'gabumon', data: 'terriermon', virus: 'gazimon', corrupted: 'psychemon' },
    champion: {
      vaccine: 'garurumon',
      data: 'gargomon',
      virus: 'madleomon',
      corrupted: 'mojyamon',
      corruptedAlt: 'frigimon',
    },
    ultimate: { vaccine: 'weregarurumon', data: 'rapidmon', virus: 'kyukimon', corrupted: 'polarbearmon' },
    mega: { vaccine: 'metalgarurumon', data: 'megagargomon', virus: 'heavyleomon', corrupted: 'skadimon' },
  },
  'egg-love': {
    eggId: 'egg-love',
    baby1: 'nyokimon',
    baby2: 'yokomon',
    rookie: { vaccine: 'biyomon', data: 'hawkmon', virus: 'demidevilmon', corrupted: 'ghostmon' },
    champion: {
      vaccine: 'birdramon',
      data: 'aquilamon',
      virus: 'saberdramon',
      corrupted: 'kokatorimon',
      corruptedAlt: 'akatorimon',
      armor: { speciesId: 'halsemon', itemId: 'love_crest' },
    },
    ultimate: { vaccine: 'garudamon', data: 'silphymon', virus: 'hippogryphonmon', corrupted: 'parrotmon' },
    mega: { vaccine: 'phoenixmon', data: 'valkyrimon', virus: 'apollomon', corrupted: 'minervamon' },
  },
  'egg-knowledge': {
    eggId: 'egg-knowledge',
    baby1: 'pabumon',
    baby2: 'motimon',
    rookie: { vaccine: 'tentomon', data: 'wormmon', virus: 'kodokugumon', corrupted: 'kokuwamon' },
    champion: {
      vaccine: 'kabuterimon',
      data: 'stingmon',
      virus: 'kuwagamon',
      corrupted: 'flymon',
      corruptedAlt: 'dokugumon',
      armor: { speciesId: 'digmon', itemId: 'knowledge_crest' },
    },
    ultimate: { vaccine: 'megakabuterimon', data: 'dinobeemon', virus: 'okuwamon', corrupted: 'tankdramon' },
    mega: {
      vaccine: 'herculeskabuterimon',
      data: 'imperialdramonfightermode',
      virus: 'hydramon',
      corrupted: 'hiandromon',
    },
  },
  'egg-sincerity': {
    eggId: 'egg-sincerity',
    baby1: 'yuramon',
    baby2: 'tanemon',
    rookie: { vaccine: 'palmon', data: 'renamon', virus: 'lalamon', corrupted: 'mushroomon' },
    champion: {
      vaccine: 'togemon',
      data: 'kyubimon',
      virus: 'woodmon',
      corrupted: 'redvegiemon',
      corruptedAlt: 'sunflowmon',
    },
    ultimate: { vaccine: 'lillymon', data: 'taomon', virus: 'lilamon', corrupted: 'cherrymon' },
    mega: { vaccine: 'rosemon', data: 'sakuyamon', virus: 'hydramon', corrupted: 'puppetmon' },
  },
  'egg-reliability': {
    eggId: 'egg-reliability',
    baby1: 'pichimon',
    baby2: 'bukamon',
    rookie: { vaccine: 'gomamon', data: 'armadillomon', virus: 'otamamon', corrupted: 'syakomon' },
    champion: {
      vaccine: 'ikkakumon',
      data: 'ankiromon',
      virus: 'seadramon',
      corrupted: 'shellmon',
      corruptedAlt: 'octmon',
    },
    ultimate: {
      vaccine: 'zudomon',
      data: 'shakkoumon',
      virus: 'megaseadramon',
      corrupted: 'divermon',
      corruptedAlt: 'marinbullmon',
    },
    mega: { vaccine: 'vikemon', data: 'slashangemon', virus: 'metalseadramon', corrupted: 'skadimon' },
  },
  'egg-hope': {
    eggId: 'egg-hope',
    baby1: 'poyomon',
    baby2: 'tokomon',
    rookie: { vaccine: 'patamon', data: 'ghostmon', virus: 'tsukaimon', corrupted: 'demidevilmon' },
    champion: {
      vaccine: 'angemon',
      data: 'aegiomon',
      virus: 'devimon',
      corrupted: 'bakemon',
      corruptedAlt: 'vilemon',
      armor: { speciesId: 'pegasusmon', itemId: 'hope_crest' },
    },
    ultimate: {
      vaccine: 'magnaangemon',
      data: 'aegiochusmon',
      virus: 'myotismon',
      corrupted: 'phantomon',
      corruptedAlt: 'knightmon',
    },
    mega: {
      vaccine: 'seraphimon',
      data: 'slashangemon',
      virus: 'malomyotismon',
      corrupted: 'durandamon',
      corruptedAlt: 'piedmon',
    },
  },
  'egg-light': {
    eggId: 'egg-light',
    baby1: 'yukimibotamon',
    baby2: 'nyaromon',
    rookie: { vaccine: 'salamon', data: 'pristimon', virus: 'dracmon', corrupted: 'gazimon' },
    champion: {
      vaccine: 'sistermonciel',
      data: 'gatomon',
      virus: 'mikemon',
      corrupted: 'sistermonnoir',
      corruptedAlt: 'blacktailmon',
      armor: { speciesId: 'nefertimon', itemId: 'light_crest' },
    },
    ultimate: { vaccine: 'angewomon', data: 'hudiemon', virus: 'ladydevimon', corrupted: 'murasamemon' },
    mega: { vaccine: 'magnadramon', data: 'minervamon', virus: 'dianamon', corrupted: 'bryweludramon' },
  },
  'egg-miracles': {
    eggId: 'egg-miracles',
    baby1: 'chibomon',
    baby2: 'demiveemon',
    rookie: { vaccine: 'veemon', data: 'zubamon', virus: 'lavorvomon', corrupted: 'blackguilmon' },
    champion: {
      vaccine: 'exveemon',
      data: 'zubaeagermon',
      virus: 'lavogaritamon',
      corrupted: 'growlmonorange',
      armor: { speciesId: 'magnamon', itemId: 'destiny_egg' },
    },
    ultimate: {
      vaccine: 'wingdramon',
      data: 'paildramon',
      virus: 'duramon',
      corrupted: 'blackmegalogrowmon',
    },
    mega: {
      vaccine: 'imperialdramondragonmode',
      data: 'imperialdramonfightermode',
      virus: 'durandamon',
      corrupted: 'chaosdukemon',
    },
  },
  'egg-shadow': {
    eggId: 'egg-shadow',
    baby1: 'leafmon',
    baby2: 'minomon',
    rookie: { vaccine: 'wormmon', data: 'espimon', virus: 'hagurumon', corrupted: 'dracmon' },
    champion: {
      vaccine: 'stingmon',
      data: 'hoverespimon',
      virus: 'guardromon',
      corrupted: 'skullknightmon',
    },
    ultimate: { vaccine: 'murasamemon', data: 'fumamon', virus: 'andromon', corrupted: 'oboromon' },
    mega: {
      vaccine: 'hiandromon',
      data: 'blackwargreymon',
      virus: 'diablomon',
      corrupted: 'heavyleomon',
    },
  },
  'egg-wind': {
    eggId: 'egg-wind',
    baby1: 'pururumon',
    baby2: 'poromon',
    rookie: { vaccine: 'hawkmon', data: 'biyomon', virus: 'patamon', corrupted: 'demidevilmon' },
    champion: {
      vaccine: 'aquilamon',
      data: 'kiwimon',
      virus: 'birdramon',
      corrupted: 'chiropmon',
    },
    ultimate: { vaccine: 'silphymon', data: 'parrotmon', virus: 'garudamon', corrupted: 'digitamamon' },
    mega: { vaccine: 'valkyrimon', data: 'phoenixmon', virus: 'minervamon', corrupted: 'apocalymon' },
  },
  'egg-earth': {
    eggId: 'egg-earth',
    baby1: 'tsubumon',
    baby2: 'upamon',
    rookie: { vaccine: 'armadillomon', data: 'gotsumon', virus: 'ludomon', corrupted: 'gizamon' },
    champion: {
      vaccine: 'ankiromon',
      data: 'golemon',
      virus: 'yakiimon',
      corrupted: 'monochromon',
      corruptedAlt: 'tialudomon',
    },
    ultimate: { vaccine: 'shakkoumon', data: 'jagamon', virus: 'triceramon', corrupted: 'raijiludomon' },
    mega: {
      vaccine: 'slashangemon',
      data: 'bryweludramon',
      virus: 'machinedramon',
      corrupted: 'heavyleomon',
    },
  },
  'egg-hazard': {
    eggId: 'egg-hazard',
    baby1: 'jyarimon',
    baby2: 'gigimon',
    rookie: { vaccine: 'guilmon', data: 'gekkomon', virus: 'blackguilmon', corrupted: 'lavorvomon' },
    champion: {
      vaccine: 'growlmon',
      data: 'jazardmon',
      virus: 'meramon',
      corrupted: 'tuskmon',
    },
    ultimate: {
      vaccine: 'wargrowlmon',
      data: 'jazarichmon',
      virus: 'bluemeramon',
      corrupted: 'kimeramon',
    },
    mega: {
      vaccine: 'gallantmon',
      data: 'apollomon',
      virus: 'chaosdukemon',
      corrupted: 'malomyotismon',
    },
  },
  'egg-mech': {
    eggId: 'egg-mech',
    baby1: 'zerimon',
    baby2: 'gummymon',
    rookie: { vaccine: 'terriermon', data: 'espimon', virus: 'solarmon', corrupted: 'kokuwamon' },
    champion: {
      vaccine: 'gargomon',
      data: 'clockmon',
      virus: 'tankmon',
      corrupted: 'raremon',
      corruptedAlt: 'mekanorimon',
    },
    ultimate: { vaccine: 'rapidmon', data: 'datamon', virus: 'tankdramon', corrupted: 'gigadramon' },
    mega: {
      vaccine: 'megagargomon',
      data: 'machinedramon',
      virus: 'hiandromon',
      corrupted: 'armageddemon',
    },
  },
  'egg-mystic': {
    eggId: 'egg-mystic',
    baby1: 'relemon',
    baby2: 'viximon',
    rookie: { vaccine: 'renamon', data: 'pristimon', virus: 'candlemon', corrupted: 'gazimon' },
    champion: {
      vaccine: 'kyubimon',
      data: 'porcupamon',
      virus: 'youkomon',
      corrupted: 'troopmon',
    },
    ultimate: {
      vaccine: 'taomon',
      data: 'kyukimon',
      virus: 'doumon',
      corrupted: 'warumonzaemon',
    },
    mega: {
      vaccine: 'sakuyamon',
      data: 'dianamon',
      virus: 'kuzuhamon',
      corrupted: 'malomyotismon',
    },
  },
};

export const DIGI_EGGS: DigiEggInfo[] = [
  {
    id: 'egg-courage',
    eggNumber: 1,
    crest: 'courage',
    crestName: 'Dragon / Fire',
    archetypeTitle: 'DRAGON / FIRE',
    crestColor: '#f97316',
    tamerName: 'Botamon → Koromon',
    partnerRookie: 'Agumon',
    baby1Id: 'botamon',
    baby2Id: 'koromon',
    rookiePreviewIds: { vaccine: 'agumon', data: 'veemon', virus: 'guilmon', corrupted: 'blackagumon' },
    armorOption: { speciesId: 'flamedramon', itemId: 'courage_crest', itemLabel: 'Courage Crest' },
    description: 'Burning with draconic fire. Branches into Agumon, Veemon, Guilmon, or BlackAgumon.',
    eggPrimaryColor: '#fb923c',
    eggPatternColor: '#b45309',
    eggPattern: 'flames',
  },
  {
    id: 'egg-friendship',
    eggNumber: 2,
    crest: 'friendship',
    crestName: 'Canine / Frost Beast',
    archetypeTitle: 'CANINE / FROST',
    crestColor: '#38bdf8',
    tamerName: 'Punimon → Tsunomon',
    partnerRookie: 'Gabumon',
    baby1Id: 'punimon',
    baby2Id: 'tsunomon',
    rookiePreviewIds: { vaccine: 'gabumon', data: 'terriermon', virus: 'gazimon', corrupted: 'psychemon' },
    description: 'Frost-pelted beast egg. Branches into Gabumon, Terriermon, Gazimon, or Psychemon.',
    eggPrimaryColor: '#7dd3fc',
    eggPatternColor: '#0369a1',
    eggPattern: 'stripes',
  },
  {
    id: 'egg-love',
    eggNumber: 3,
    crest: 'love',
    crestName: 'Avian / Wind',
    archetypeTitle: 'AVIAN / WIND',
    crestColor: '#ec4899',
    tamerName: 'Nyokimon → Yokomon',
    partnerRookie: 'Biyomon',
    baby1Id: 'nyokimon',
    baby2Id: 'yokomon',
    rookiePreviewIds: { vaccine: 'biyomon', data: 'hawkmon', virus: 'demidevilmon', corrupted: 'ghostmon' },
    armorOption: { speciesId: 'halsemon', itemId: 'love_crest', itemLabel: 'Love Crest' },
    description: 'Feathered sky-guardian egg. Branches into Biyomon, Hawkmon, DemiDevimon, or Ghostmon.',
    eggPrimaryColor: '#f472b6',
    eggPatternColor: '#9d174d',
    eggPattern: 'spots',
  },
  {
    id: 'egg-knowledge',
    eggNumber: 4,
    crest: 'knowledge',
    crestName: 'Insect / Cyborg',
    archetypeTitle: 'INSECT / CYBORG',
    crestColor: '#a855f7',
    tamerName: 'Pabumon → Motimon',
    partnerRookie: 'Tentomon',
    baby1Id: 'pabumon',
    baby2Id: 'motimon',
    rookiePreviewIds: { vaccine: 'tentomon', data: 'wormmon', virus: 'kodokugumon', corrupted: 'kokuwamon' },
    armorOption: { speciesId: 'digmon', itemId: 'knowledge_crest', itemLabel: 'Knowledge Crest' },
    description: 'Carapace & circuit egg. Branches into Tentomon, Wormmon, Kodokugumon, or Kokuwamon.',
    eggPrimaryColor: '#c084fc',
    eggPatternColor: '#6b21a8',
    eggPattern: 'circuit',
  },
  {
    id: 'egg-sincerity',
    eggNumber: 5,
    crest: 'sincerity',
    crestName: 'Plant / Nature',
    archetypeTitle: 'PLANT / NATURE',
    crestColor: '#10b981',
    tamerName: 'Yuramon → Tanemon',
    partnerRookie: 'Palmon',
    baby1Id: 'yuramon',
    baby2Id: 'tanemon',
    rookiePreviewIds: { vaccine: 'palmon', data: 'renamon', virus: 'lalamon', corrupted: 'mushroomon' },
    description: 'Verdant botanical egg. Branches into Palmon, Renamon, Lalamon, or Mushroomon.',
    eggPrimaryColor: '#34d399',
    eggPatternColor: '#047857',
    eggPattern: 'flower',
  },
  {
    id: 'egg-reliability',
    eggNumber: 6,
    crest: 'reliability',
    crestName: 'Aquatic / Deep Sea',
    archetypeTitle: 'AQUATIC / SEA',
    crestColor: '#0ea5e9',
    tamerName: 'Pichimon → Bukamon',
    partnerRookie: 'Gomamon',
    baby1Id: 'pichimon',
    baby2Id: 'bukamon',
    rookiePreviewIds: { vaccine: 'gomamon', data: 'armadillomon', virus: 'otamamon', corrupted: 'syakomon' },
    description: 'Deep ocean tide egg. Branches into Gomamon, Armadillomon, Otamamon, or Syakomon.',
    eggPrimaryColor: '#94a3b8',
    eggPatternColor: '#0c4a6e',
    eggPattern: 'cross',
  },
  {
    id: 'egg-hope',
    eggNumber: 7,
    crest: 'hope',
    crestName: 'Holy / Angel',
    archetypeTitle: 'HOLY / ANGEL',
    crestColor: '#eab308',
    tamerName: 'Poyomon → Tokomon',
    partnerRookie: 'Patamon',
    baby1Id: 'poyomon',
    baby2Id: 'tokomon',
    rookiePreviewIds: { vaccine: 'patamon', data: 'ghostmon', virus: 'tsukaimon', corrupted: 'demidevilmon' },
    armorOption: { speciesId: 'pegasusmon', itemId: 'hope_crest', itemLabel: 'Hope Crest' },
    description: 'Radiant celestial egg. Branches into Patamon, Ghostmon, Tsukaimon, or DemiDevimon.',
    eggPrimaryColor: '#fde047',
    eggPatternColor: '#a16207',
    eggPattern: 'star',
  },
  {
    id: 'egg-light',
    eggNumber: 8,
    crest: 'light',
    crestName: 'Mystic Feline',
    archetypeTitle: 'MYSTIC FELINE',
    crestColor: '#f43f5e',
    tamerName: 'YukimiBotamon → Nyaromon',
    partnerRookie: 'Salamon',
    baby1Id: 'yukimibotamon',
    baby2Id: 'nyaromon',
    rookiePreviewIds: { vaccine: 'salamon', data: 'pristimon', virus: 'dracmon', corrupted: 'gazimon' },
    armorOption: { speciesId: 'nefertimon', itemId: 'light_crest', itemLabel: 'Light Crest' },
    description: 'Sacred feline egg. Branches into Salamon, Pristimon, Dracmon, or Gazimon.',
    eggPrimaryColor: '#fda4af',
    eggPatternColor: '#be123c',
    eggPattern: 'sacred',
  },
  {
    id: 'egg-miracles',
    eggNumber: 9,
    crest: 'miracles',
    crestName: 'Ancient Dragon',
    archetypeTitle: 'ANCIENT DRAGON',
    crestColor: '#2563eb',
    tamerName: 'Chibomon → DemiVeemon',
    partnerRookie: 'Veemon',
    baby1Id: 'chibomon',
    baby2Id: 'demiveemon',
    rookiePreviewIds: { vaccine: 'veemon', data: 'zubamon', virus: 'lavorvomon', corrupted: 'blackguilmon' },
    armorOption: { speciesId: 'magnamon', itemId: 'destiny_egg', itemLabel: 'Destiny Egg' },
    description: 'Royal ancient dragon egg. Branches into Veemon, Zubamon, Lavorvomon, or BlackGuilmon.',
    eggPrimaryColor: '#60a5fa',
    eggPatternColor: '#1e3a8a',
    eggPattern: 'dragon',
  },
  {
    id: 'egg-shadow',
    eggNumber: 10,
    crest: 'shadow',
    crestName: 'Shadow Cyber',
    archetypeTitle: 'SHADOW CYBER',
    crestColor: '#6366f1',
    tamerName: 'Leafmon → Minomon',
    partnerRookie: 'Wormmon',
    baby1Id: 'leafmon',
    baby2Id: 'minomon',
    rookiePreviewIds: { vaccine: 'wormmon', data: 'espimon', virus: 'hagurumon', corrupted: 'dracmon' },
    description: 'Stealthy cyber & shadow egg. Branches into Wormmon, Espimon, Hagurumon, or Dracmon.',
    eggPrimaryColor: '#4ade80',
    eggPatternColor: '#312e81',
    eggPattern: 'ninja',
  },
  {
    id: 'egg-wind',
    eggNumber: 11,
    crest: 'wind',
    crestName: 'Ancient Bird',
    archetypeTitle: 'ANCIENT BIRD',
    crestColor: '#f43f5e',
    tamerName: 'Pururumon → Poromon',
    partnerRookie: 'Hawkmon',
    baby1Id: 'pururumon',
    baby2Id: 'poromon',
    rookiePreviewIds: { vaccine: 'hawkmon', data: 'biyomon', virus: 'patamon', corrupted: 'demidevilmon' },
    description: 'Gale-winged raptor egg. Branches into Hawkmon, Biyomon, Patamon, or DemiDevimon.',
    eggPrimaryColor: '#fb7185',
    eggPatternColor: '#881337',
    eggPattern: 'wind',
  },
  {
    id: 'egg-earth',
    eggNumber: 12,
    crest: 'earth',
    crestName: 'Armored Earth',
    archetypeTitle: 'ARMORED EARTH',
    crestColor: '#d97706',
    tamerName: 'Tsubumon → Upamon',
    partnerRookie: 'Armadillomon',
    baby1Id: 'tsubumon',
    baby2Id: 'upamon',
    rookiePreviewIds: { vaccine: 'armadillomon', data: 'gotsumon', virus: 'ludomon', corrupted: 'gizamon' },
    description: 'Tectonic armor egg. Branches into Armadillomon, Gotsumon, Ludomon, or Gizamon.',
    eggPrimaryColor: '#fcd34d',
    eggPatternColor: '#78350f',
    eggPattern: 'earth',
  },
  {
    id: 'egg-hazard',
    eggNumber: 13,
    crest: 'hazard',
    crestName: 'Hazard Dragon',
    archetypeTitle: 'HAZARD DRAGON',
    crestColor: '#dc2626',
    tamerName: 'Jyarimon → Gigimon',
    partnerRookie: 'Guilmon',
    baby1Id: 'jyarimon',
    baby2Id: 'gigimon',
    rookiePreviewIds: { vaccine: 'guilmon', data: 'gekkomon', virus: 'blackguilmon', corrupted: 'lavorvomon' },
    description: 'Digital Hazard crimson egg. Branches into Guilmon, Gekkomon, BlackGuilmon, or Lavorvomon.',
    eggPrimaryColor: '#f87171',
    eggPatternColor: '#7f1d1d',
    eggPattern: 'hazard',
  },
  {
    id: 'egg-mech',
    eggNumber: 14,
    crest: 'mech',
    crestName: 'Heavy Mechanized',
    archetypeTitle: 'HEAVY MECH',
    crestColor: '#14b8a6',
    tamerName: 'Zerimon → Gummymon',
    partnerRookie: 'Terriermon',
    baby1Id: 'zerimon',
    baby2Id: 'gummymon',
    rookiePreviewIds: { vaccine: 'terriermon', data: 'espimon', virus: 'solarmon', corrupted: 'kokuwamon' },
    description: 'Heavy artillery & clockwork egg. Branches into Terriermon, Espimon, Solarmon, or Kokuwamon.',
    eggPrimaryColor: '#5eead4',
    eggPatternColor: '#134e4a',
    eggPattern: 'mech',
  },
  {
    id: 'egg-mystic',
    eggNumber: 15,
    crest: 'mystic',
    crestName: 'Mystic Fox',
    archetypeTitle: 'MYSTIC FOX',
    crestColor: '#f59e0b',
    tamerName: 'Relemon → Viximon',
    partnerRookie: 'Renamon',
    baby1Id: 'relemon',
    baby2Id: 'viximon',
    rookiePreviewIds: { vaccine: 'renamon', data: 'pristimon', virus: 'candlemon', corrupted: 'gazimon' },
    description: 'Moonlit Kitsune spirit egg. Branches into Renamon, Pristimon, Candlemon, or Gazimon.',
    eggPrimaryColor: '#fde68a',
    eggPatternColor: '#92400e',
    eggPattern: 'moon',
  },
];

// Compact helper to generate clean species entries with per-species 6-stat profiles

type SpecTuple = [
  id: string,
  name: string,
  jp: string,
  stage: DigimonStage,
  crest: DigimonSpecies['crest'],
  attr: DigimonSpecies['attribute'],
  type: string,
  color: string,
  moveName: string,
  moveType: DigimonSpecies['signatureMove']['type'],
  soundType: DigimonSpecies['signatureMove']['soundType'],
  desc: string,
  spriteId?: string,
  spriteFilter?: string
];

const RAW_SPECIES: SpecTuple[] = [
  // === BABY I (FRESH) ===
  ['botamon', 'Botamon', 'ボタモン', 'fresh', 'courage', 'Data', 'Slime', '#222222', 'Bubble Blow', 'physical', 'punch', 'A newly born digital infant wrapped in soft black fuzz.'],
  ['punimon', 'Punimon', 'プニモン', 'fresh', 'friendship', 'Data', 'Slime', '#e11d48', 'Bubble Blow', 'physical', 'punch', 'A squishy red blob with three jelly horns.'],
  ['nyokimon', 'Nyokimon', 'ニョキモン', 'fresh', 'love', 'Data', 'Seed', '#22c55e', 'Seed Spit', 'nature', 'punch', 'A botanical seed with fresh green shoots sprouting.'],
  ['pabumon', 'Pabumon', 'バブモン', 'fresh', 'knowledge', 'Data', 'Slime', '#a855f7', 'Adhesive Bubbles', 'physical', 'punch', 'A green gelatinous bubble with big curious eyes.'],
  ['yuramon', 'Yuramon', 'ユラモン', 'fresh', 'sincerity', 'Data', 'Seed', '#86efac', 'Bubble Blow', 'nature', 'punch', 'Drifting seed surrounded by wispy fuzz.'],
  ['pichimon', 'Pichimon', 'ピチモン', 'fresh', 'reliability', 'Data', 'Slime', '#38bdf8', 'Water Bubble', 'water', 'punch', 'Microscopic aquatic baby wriggling across water droplets.'],
  ['poyomon', 'Poyomon', 'ポヨモン', 'fresh', 'hope', 'Data', 'Slime', '#e0f2fe', 'Frothy Spit', 'physical', 'punch', 'Translucent baby floating gently like a happy jellyfish.'],
  ['yukimibotamon', 'YukimiBotamon', 'ユキミボタモン', 'fresh', 'light', 'Data', 'Slime', '#ffffff', 'Diamond Dust', 'ice', 'punch', 'Pure snow-white baby Digimon cooler than frost.'],
  ['chibomon', 'Chibomon', 'チボモン', 'fresh', 'miracles', 'Free', 'Slime', '#3b82f6', 'Bubble Blow', 'physical', 'punch', 'A lively blue slime carrying ancient dragon data.'],
  ['leafmon', 'Leafmon', 'リーフモン', 'fresh', 'shadow', 'Free', 'Slime', '#22c55e', 'Acid Bubbles', 'nature', 'punch', 'Tiny leaf-tailed baby with quiet agility.'],
  ['pururumon', 'Pururumon', 'プルルモン', 'fresh', 'wind', 'Free', 'Slime', '#fb7185', 'Bubble Blow', 'physical', 'punch', 'Plump pink cloud-like slime chirping softly.'],
  ['tsubumon', 'Tsubumon', 'ツブモン', 'fresh', 'earth', 'Free', 'Slime', '#eab308', 'Bubble Blow', 'physical', 'punch', 'Tiny horned seed-slime tough as polished amber.'],
  ['jyarimon', 'Jyarimon', 'ジャリモン', 'fresh', 'hazard', 'Free', 'Slime', '#ef4444', 'Hot Bubbles', 'fire', 'punch', 'Fierce scarlet hatchling brimming with fiery spirit.'],
  ['zerimon', 'Zerimon', 'ゼリモン', 'fresh', 'mech', 'Free', 'Slime', '#14b8a6', 'Bubble Blow', 'physical', 'punch', 'Mint-green jelly infant with a single tiny horn.'],
  ['relemon', 'Relemon', 'レレモン', 'fresh', 'mystic', 'Free', 'Slime', '#fbbf24', 'Moon Bubbles', 'holy', 'punch', 'Golden crescent-marked slime born under digital starlight.'],

  // === BABY II (IN-TRAINING) ===
  ['koromon', 'Koromon', 'コロモン', 'in-training', 'courage', 'Data', 'Lesser', '#f43f5e', 'Acid Bubbles', 'physical', 'punch', 'A pink spherical Digimon with bouncy ears who loves Big Meat!'],
  ['tsunomon', 'Tsunomon', 'ツノモン', 'in-training', 'friendship', 'Data', 'Lesser', '#fbbf24', 'Horn Attack', 'physical', 'punch', 'Furry round creature with a sturdy metallic horn.'],
  ['yokomon', 'Yokomon', 'ピョコモン', 'in-training', 'love', 'Data', 'Bulb', '#ec4899', 'Pollen Bubble', 'nature', 'punch', 'Pink bulb topped with a vibrant opening flower bloom.'],
  ['motimon', 'Motimon', 'モチモン', 'in-training', 'knowledge', 'Data', 'Lesser', '#ec4899', 'Elastic Bubbles', 'physical', 'punch', 'Soft like mochi rice cake with surprising intellect.'],
  ['tanemon', 'Tanemon', 'タネモン', 'in-training', 'sincerity', 'Data', 'Bulb', '#4ade80', 'Floral Bubbles', 'nature', 'punch', 'Burrows in flowerbeds with a four-leaf sprout atop its head.'],
  ['bukamon', 'Bukamon', 'プカモン', 'in-training', 'reliability', 'Data', 'Lesser', '#0284c7', 'Water Bubbles', 'water', 'punch', 'Playful aquatic tadpole with orange crest fins.'],
  ['tokomon', 'Tokomon', 'トコモン', 'in-training', 'hope', 'Data', 'Lesser', '#fef08a', 'Bite', 'physical', 'punch', 'Cute wing-eared fluffball hiding razor-sharp chompers!'],
  ['nyaromon', 'Nyaromon', 'ニャロモン', 'in-training', 'light', 'Data', 'Lesser', '#fed7aa', 'Fox Tail', 'physical', 'punch', 'Curious cat-like creature with striped tail and keen yellow eyes.'],
  ['demiveemon', 'DemiVeemon', 'チビモン', 'in-training', 'miracles', 'Free', 'Lesser', '#2563eb', 'Hop Attack', 'physical', 'punch', 'Energetic blue dragon hatchling with a white V-crest.'],
  ['minomon', 'Minomon', 'ミノモン', 'in-training', 'shadow', 'Free', 'Larva', '#16a34a', 'Pinecone Tackle', 'nature', 'punch', 'Quiet bagworm larva tucked in a leafy cloak.'],
  ['poromon', 'Poromon', 'ポロモン', 'in-training', 'wind', 'Free', 'Lesser', '#f43f5e', 'Baby Breeze', 'physical', 'punch', 'Feathered red chick with tiny fluttering crest wings.'],
  ['upamon', 'Upamon', 'ウパモン', 'in-training', 'earth', 'Free', 'Amphibian', '#f59e0b', 'Shock Shout', 'electric', 'howl', 'Round yellow amphibian with armored ear fins.'],
  ['gigimon', 'Gigimon', 'ギギモン', 'in-training', 'hazard', 'Free', 'Lesser', '#dc2626', 'Hot Bite', 'fire', 'punch', 'Spunky crimson dragon baby eager for Big Meat and battles.'],
  ['gummymon', 'Gummymon', 'グミモン', 'in-training', 'mech', 'Free', 'Lesser', '#10b981', 'Double Bubble', 'physical', 'punch', 'Floppy-eared green sprite with twin horn crests.'],
  ['viximon', 'Viximon', 'ポコモン', 'in-training', 'mystic', 'Data', 'Lesser', '#eab308', 'Killing Stone', 'holy', 'punch', 'Fluffy golden fox pup radiating ancient mystical energy.'],

  // === EGG 01: DRAGON / FIRE ===
  ['agumon', 'Agumon', 'アグモン', 'rookie', 'courage', 'Vaccine', 'Reptile', '#f59e0b', 'Pepper Breath', 'fire', 'blast', 'Spirited bipedal reptile with sharp claws and fiery breath.'],
  ['veemon', 'Veemon', 'ブイモン', 'rookie', 'courage', 'Data', 'Dragon', '#2563eb', 'Vee-Headbutt', 'physical', 'punch', 'High-energy blue dragon warrior with boundless heroic potential.'],
  ['guilmon', 'Guilmon', 'ギルモン', 'rookie', 'courage', 'Virus', 'Reptile', '#dc2626', 'Pyro Sphere', 'fire', 'blast', 'Playful crimson dinosaur carrying the Digital Hazard mark.'],
  ['blackagumon', 'BlackAgumon', 'ブラックアグモン', 'rookie', 'courage', 'Virus', 'Reptile', '#334155', 'Black Flame', 'dark', 'blast', 'Wild dark-virus reptile born from neglected combat instincts.', 'agumon', 'brightness(0.45) contrast(1.45) saturate(0.45) hue-rotate(190deg)'],
  ['greymon', 'Greymon', 'グレイモン', 'champion', 'courage', 'Vaccine', 'Dinosaur', '#ea580c', 'Mega Flame', 'fire', 'blast', 'Gigantic armored dinosaur with an impenetrable skull helmet.'],
  ['exveemon', 'ExVeemon', 'エクスブイモン', 'champion', 'courage', 'Data', 'Mythical Dragon', '#1d4ed8', 'X-Laser', 'electric', 'laser', 'Winged blue dragon knight firing scorching chest X-beams.'],
  ['growlmon', 'Growlmon', 'グラウモン', 'champion', 'courage', 'Virus', 'Dark Dragon', '#b91c1c', 'Exhaust Flame', 'fire', 'blast', 'Towering crimson demon-dragon swinging plasma wrist blades.'],
  ['darktyrannomon', 'DarkTyrannomon', 'ダークティラノモン', 'champion', 'courage', 'Virus', 'Dinosaur', '#1e293b', 'Fire Blast', 'dark', 'blast', 'Corrupted ferocious dinosaur shrouded in obsidian armor.', 'tyrannomon', 'brightness(0.42) contrast(1.4) saturate(0.55) hue-rotate(240deg)'],
  ['flarerizamon', 'FlareRizamon', 'フレアリザモン', 'champion', 'courage', 'Data', 'Flame', '#f97316', 'Blaze Buster', 'fire', 'blast', 'Blazing fire-lizard cloaked in burning orange plasma flames.'],
  ['flamedramon', 'Flamedramon', 'フレイドラモン', 'champion', 'courage', 'Free', 'Dragon Man', '#ef4444', 'Fire Rocket', 'fire', 'blast', 'Armor-evolved Fire Dragon blazing with the Crest of Courage!'],
  ['metalgreymon', 'MetalGreymon', 'メタルグレイモン', 'ultimate', 'courage', 'Vaccine', 'Cyborg', '#dc2626', 'Giga Blaster', 'fire', 'blast', 'Mechanized dinosaur armed with a Chrome Digizoid Trident Arm.'],
  ['wingdramon', 'Wingdramon', 'ウイングドラモン', 'ultimate', 'courage', 'Data', 'Sky Dragon', '#0ea5e9', 'Blaze Sonic', 'fire', 'laser', 'Supersonic sky dragon slicing stratospheres with colossal wings.'],
  ['wargrowlmon', 'WarGrowlmon', 'メガログラウモン', 'ultimate', 'courage', 'Virus', 'Cyborg', '#b91c1c', 'Atomic Blaster', 'fire', 'laser', 'Heavy Chrome-Digizoid dragon armed with twin chest cannons.'],
  ['bluemeramon', 'BlueMeramon', 'ブルーメラモン', 'ultimate', 'courage', 'Virus', 'Flame', '#38bdf8', 'Cold Flame', 'fire', 'blast', 'Blazing cerulean inferno whose cold blue fire melts chrome.'],
  ['megadramon', 'Megadramon', 'メガドラモン', 'ultimate', 'courage', 'Virus', 'Cyborg', '#dc2626', 'Genocide Attack', 'dark', 'blast', 'Crimson cyber dragon built solely for overwhelming aerial destruction.'],
  ['wargreymon', 'WarGreymon', 'ウォーグレイモン', 'mega', 'courage', 'Vaccine', 'Dragon Man', '#f97316', 'Terra Force', 'fire', 'laser', 'Ultimate Dragon Warrior clad in Gold Chrome Digizoid armor.'],
  ['durandamon', 'Durandamon', 'デュランダモン', 'mega', 'courage', 'Data', 'Weapon', '#eab308', 'Zweihander', 'holy', 'laser', 'Legendary golden Dragon-Blade sovereign forged of pure Chrome Digizoid.'],
  ['gallantmon', 'Gallantmon', 'デュークモン', 'mega', 'courage', 'Virus', 'Holy Knight', '#dc2626', 'Royal Saber', 'holy', 'laser', 'Crimson Royal Knight balancing Virus hazard power with noble chivalry.'],
  ['blackwargreymon', 'BlackWarGreymon', 'ブラックウォーグレイモン', 'mega', 'courage', 'Virus', 'Dragon Man', '#1e293b', 'Terra Destroyer', 'dark', 'laser', 'Jet-black Dragon Warrior seeking a true rival worthy of its Dark Terra Force!'],
  ['hiandromon', 'HiAndromon', 'ハイアンドロモン', 'mega', 'courage', 'Vaccine', 'Cyborg', '#475569', 'Atomic Ray', 'electric', 'laser', 'Chrome Digizoid cybernetic colossus firing neutron beams.'],
  ['heavyleomon', 'HeavyLeomon', 'ヘヴィーレオモン', 'mega', 'courage', 'Data', 'Machine', '#ca8a04', 'Sonic Excavator', 'physical', 'blast', 'Heavy-armored lion mech packing titanic pile-bunker fists.'],

  // === EGG 02: CANINE / FROST BEAST ===
  ['gabumon', 'Gabumon', 'ガブモン', 'rookie', 'friendship', 'Data', 'Reptile', '#0284c7', 'Blue Blaster', 'ice', 'blast', 'Shy reptile wrapped in Garurumon pelt, fiercely loyal to friends.'],
  ['terriermon', 'Terriermon', 'テリアモン', 'rookie', 'friendship', 'Vaccine', 'Beast', '#10b981', 'Blazing Fire', 'fire', 'blast', 'Cheerful twin-eared terrier beast packing surprising wind-fire power.'],
  ['gazimon', 'Gazimon', 'ガジモン', 'rookie', 'friendship', 'Virus', 'Mammal', '#6366f1', 'Electric Stun', 'dark', 'punch', 'Scrappy clawed mammal known for relentless ambush tactics.'],
  ['psychemon', 'Psychemon', 'サイケモン', 'rookie', 'friendship', 'Data', 'Reptile', '#ec4899', 'Colored Sparkle', 'ice', 'blast', 'Wild neon-striped beast wearing a psychedelic Garurumon pelt.', 'gabumon', 'hue-rotate(115deg) saturate(1.45)'],
  ['garurumon', 'Garurumon', 'ガルルモン', 'champion', 'friendship', 'Vaccine', 'Beast', '#0ea5e9', 'Howling Blaster', 'ice', 'howl', 'Swift arctic wolf whose silver-blue pelt deflects blades.'],
  ['gargomon', 'Gargomon', 'ガルゴモン', 'champion', 'friendship', 'Vaccine', 'Beast Man', '#22c55e', 'Gargo Laser', 'physical', 'blast', 'Denim-clad beast gunner wielding dual rapid-fire gatling arms.'],
  ['madleomon', 'MadLeomon', 'マッドレオモン', 'champion', 'friendship', 'Virus', 'Undead', '#475569', 'Beast King Decay', 'dark', 'punch', 'Berserk shadow lion unleashing wild chainsaw fangs.'],
  ['mojyamon', 'Mojyamon', 'モジャモン', 'champion', 'friendship', 'Vaccine', 'Rare Animal', '#cbd5e1', 'Bone Boomerang', 'ice', 'punch', 'Shaggy arctic yeti slinging giant ice-chilled bones.'],
  ['frigimon', 'Frigimon', 'ユキダルモン', 'champion', 'friendship', 'Vaccine', 'Icy', '#bae6fd', 'Sub Zero Ice Punch', 'ice', 'punch', 'Warmhearted snowman Digimon who dislikes fighting unless provoked.'],
  ['weregarurumon', 'WereGarurumon', 'ワーガルルモン', 'ultimate', 'friendship', 'Vaccine', 'Beast Man', '#3b82f6', 'Wolf Claw', 'physical', 'punch', 'Agile martial-artist werewolf striking with crescent talons.'],
  ['rapidmon', 'Rapidmon', 'ラピッドモン', 'ultimate', 'friendship', 'Vaccine', 'Cyborg', '#16a34a', 'Rapid Fire', 'electric', 'laser', 'Supersonic green cyborg hound locking onto foes with homing lasers.'],
  ['kyukimon', 'Kyukimon', 'キュウキモン', 'ultimate', 'friendship', 'Virus', 'Bewitching Beast', '#a855f7', 'Blade Twister', 'dark', 'howl', 'Razor-armed winged beast gliding silently across moonlit arenas.'],
  ['polarbearmon', 'PolarBearmon', 'ポーラーベアモン', 'ultimate', 'friendship', 'Vaccine', 'Beast Man', '#e2e8f0', 'Glacier Smash', 'ice', 'blast', 'Armored frost bear crushing enemies beneath glacial gauntlets.'],
  ['metalgarurumon', 'MetalGarurumon', 'メタルガルルモン', 'mega', 'friendship', 'Data', 'Cyborg', '#0284c7', 'Cocytus Breath', 'ice', 'laser', 'Fully mechanized supersonic wolf armed with absolute-zero artillery.'],
  ['megagargomon', 'MegaGargomon', 'セントガルゴモン', 'mega', 'friendship', 'Vaccine', 'Machine', '#15803d', 'Burst Shot', 'electric', 'blast', 'Colossal tactical mech bristling with shoulder missile pods.'],
  ['skadimon', 'Skadimon', 'スカディモン', 'mega', 'friendship', 'Data', 'Fairy', '#7dd3fc', 'Fimbulvetr', 'ice', 'laser', 'Sovereign ice maiden commanding endless blizzards and crystalline spears.'],

  // === EGG 03: AVIAN / WIND ===
  ['biyomon', 'Biyomon', 'ピヨモン', 'rookie', 'love', 'Vaccine', 'Bird', '#f472b6', 'Spiral Twister', 'fire', 'blast', 'Affectionate pink chick Digimon with nimble winged claws.'],
  ['hawkmon', 'Hawkmon', 'ホークモン', 'rookie', 'love', 'Free', 'Bird', '#ef4444', 'Feather Slash', 'physical', 'punch', 'Polite crimson falcon wearing a noble feather crest.'],
  ['demidevilmon', 'DemiDevimon', 'ピコデビモン', 'rookie', 'hope', 'Virus', 'Evil', '#4c1d95', 'Demi Darts', 'dark', 'laser', 'Cunning miniature bat devil firing venomous needle darts.'],
  ['ghostmon', 'Ghostmon', 'ゴーストモン', 'rookie', 'hope', 'Data', 'Ghost', '#64748b', 'Little Pocus', 'dark', 'blast', 'Hooded lantern spirit floating playfully around midnight towns.'],
  ['birdramon', 'Birdramon', 'バードラモン', 'champion', 'love', 'Vaccine', 'Giant Bird', '#ef4444', 'Meteor Wing', 'fire', 'blast', 'Phoenix raptor enveloped in raging digital wildfire.'],
  ['aquilamon', 'Aquilamon', 'アクィラモン', 'champion', 'love', 'Free', 'Giant Bird', '#dc2626', 'Blast Laser', 'fire', 'laser', 'Mach-speed desert eagle with twin horned crests.'],
  ['saberdramon', 'Saberdramon', 'セイバードラモン', 'champion', 'love', 'Virus', 'Giant Bird', '#1e293b', 'Night Roar', 'dark', 'howl', 'Pitch-black shadow raptor streaking across dark skies.', 'birdramon', 'brightness(0.42) contrast(1.5) saturate(0.35)'],
  ['kokatorimon', 'Kokatorimon', 'コカトリモン', 'champion', 'love', 'Data', 'Giant Bird', '#fbbf24', 'Petra Fire', 'electric', 'laser', 'Flightless giant rooster turning reckless foes to stone.'],
  ['akatorimon', 'Akatorimon', 'アカトリモン', 'champion', 'wind', 'Data', 'Giant Bird', '#ef4444', 'Scarlet Eye', 'fire', 'laser', 'Flaming flightless rooster unleashing paralyzing crimson glares.'],
  ['halsemon', 'Halsemon', 'ホルスモン', 'champion', 'love', 'Free', 'Beast', '#f97316', 'Tempest Wing', 'fire', 'blast', 'Wings of Love! Armor-evolved supersonic desert falcon.'],
  ['garudamon', 'Garudamon', 'ガルダモン', 'ultimate', 'love', 'Vaccine', 'Bird Man', '#b91c1c', 'Shadow Wing', 'fire', 'blast', 'Heroic avian guardian soaring across the upper stratosphere.'],
  ['silphymon', 'Silphymon', 'シルフィーモン', 'ultimate', 'love', 'Free', 'Bird Man', '#ec4899', 'Static Force', 'electric', 'blast', 'Swift valkyrie-bird warrior harnessing wind pressure shockwaves.'],
  ['hippogryphonmon', 'Hippogryphonmon', 'ヒポグリフォモン', 'ultimate', 'love', 'Data', 'Mythical Beast', '#eab308', 'Heat Breath', 'fire', 'blast', 'Winged half-griffin guardian defending ancient sky sanctuaries.'],
  ['parrotmon', 'Parrotmon', 'パロットモン', 'ultimate', 'wind', 'Vaccine', 'Giant Bird', '#10b981', 'Mjolnir Thunder', 'electric', 'laser', 'Giant emerald storm-bird summoning sky-splitting lightning.'],
  ['phoenixmon', 'Phoenixmon', 'ホウオウモン', 'mega', 'love', 'Vaccine', 'Holy Bird', '#f59e0b', 'Starlight Explosion', 'holy', 'laser', 'Legendary four-winged golden phoenix at the summit of avian Digimon.'],
  ['valkyrimon', 'Valkyrimon', 'ヴァルキリモン', 'mega', 'love', 'Free', 'Warrior', '#38bdf8', 'Fenrir Sword', 'ice', 'laser', 'Golden-armored warrior maiden accompanied by the spirit bird Freyr.'],
  ['apollomon', 'Apollomon', 'アポロモン', 'mega', 'courage', 'Vaccine', 'God Man', '#f97316', 'Solblaster', 'fire', 'laser', 'Olympus XII Solar Lion blazing hotter than the core of a star!'],
  ['minervamon', 'Minervamon', 'ミネルヴァモン', 'mega', 'light', 'Virus', 'God Man', '#eab308', 'Strike Roll', 'holy', 'laser', 'Olympus XII Goddess swinging the colossal sacred sword Olympia!'],

  // === EGG 04: INSECT / CYBORG ===
  ['tentomon', 'Tentomon', 'テントモン', 'rookie', 'knowledge', 'Vaccine', 'Insect', '#dc2626', 'Super Shocker', 'electric', 'laser', 'Polite analytical ladybug crackling with electric antennae.'],
  ['wormmon', 'Wormmon', 'ワームモン', 'rookie', 'knowledge', 'Free', 'Larva', '#16a34a', 'Sticky Net', 'nature', 'punch', 'Gentle emerald larva with hidden Crest of Kindness courage.'],
  ['kodokugumon', 'Kodokugumon', 'コドクグモン', 'rookie', 'knowledge', 'Virus', 'Insect', '#7e22ce', 'Tiny Poison', 'dark', 'punch', 'Miniature venomous spider spinning shockingly tough web traps.'],
  ['kokuwamon', 'Kokuwamon', 'コクワモン', 'rookie', 'knowledge', 'Data', 'Machine', '#3b82f6', 'Scissor Arms Mini', 'electric', 'punch', 'Stun-gun stag beetle powered by internal dynamo cells.'],
  ['kabuterimon', 'Kabuterimon', 'カブテリモン', 'champion', 'knowledge', 'Vaccine', 'Insect', '#2563eb', 'Electro Shocker', 'electric', 'blast', 'Armored blue rhinoceros beetle firing plasma lightning spheres.'],
  ['stingmon', 'Stingmon', 'スティングモン', 'champion', 'knowledge', 'Free', 'Insect', '#15803d', 'Spiking Finish', 'nature', 'laser', 'Precision insect assassin wielding wrist-mounted energy stingers.'],
  ['kuwagamon', 'Kuwagamon', 'クワガモン', 'champion', 'knowledge', 'Virus', 'Insect', '#dc2626', 'Scissor Arms', 'physical', 'punch', 'Ferocious crimson stag beetle crushing armor in giant mandibles.'],
  ['flymon', 'Flymon', 'フライモン', 'champion', 'knowledge', 'Virus', 'Insect', '#a855f7', 'Brown Stinger', 'dark', 'laser', 'High-speed giant wasp firing toxic stinger needles.'],
  ['dokugumon', 'Dokugumon', 'ドクグモン', 'champion', 'knowledge', 'Virus', 'Insect', '#7c3aed', 'Stinger Pincer', 'dark', 'blast', 'Venomous dark-forest arachnid weaving inescapable paralysis webs.'],
  ['mekanorimon', 'Mechanorimon', 'メカノリモン', 'champion', 'knowledge', 'Virus', 'Machine', '#64748b', 'Twinkle Beam', 'electric', 'laser', 'Autonomous walker tank piloted by cybernetic Digimon cores.'],
  ['digmon', 'Digmon', 'ディグモン', 'champion', 'knowledge', 'Free', 'Insect', '#eab308', 'Gold Rush', 'physical', 'blast', 'Knowledge Crest Armor! Heavy subterranean drill beetle.'],
  ['megakabuterimon', 'MegaKabuterimon', 'アトラーカブテリモン', 'ultimate', 'knowledge', 'Vaccine', 'Insect', '#b91c1c', 'Horn Buster', 'electric', 'laser', 'Crimson armored colossus unleashing gigawatt horn cannons.'],
  ['dinobeemon', 'Dinobeemon', 'ディノビーモン', 'ultimate', 'knowledge', 'Free', 'Mutant', '#16a34a', 'Hell Masquerade', 'dark', 'laser', 'Fierce dragon-insect mutant balancing wild speed and savage claws.'],
  ['okuwamon', 'Okuwamon', 'オオクワモン', 'ultimate', 'knowledge', 'Virus', 'Insect', '#b91c1c', 'Scissor Claw', 'physical', 'punch', 'Upgraded crimson stag beetle tearing Chrome Digizoid apart.'],
  ['tankdramon', 'Tankdramon', 'タンクドラモン', 'ultimate', 'knowledge', 'Virus', 'Machine', '#475569', 'Striver Cannon', 'fire', 'blast', 'Heavy siege dragon tank rolling over entire battlefields.'],
  ['herculeskabuterimon', 'HerculesKabuterimon', 'ヘラクルカブテリモン', 'mega', 'knowledge', 'Vaccine', 'Insect', '#eab308', 'Giga Blaster', 'electric', 'laser', 'Supreme golden insect king wielding twin catastrophic lightning horns.'],
  ['imperialdramonfightermode', 'Imperialdramon FM', 'インペリアルドラモンFM', 'mega', 'knowledge', 'Free', 'Ancient Dragon Man', '#2563eb', 'Positron Laser', 'electric', 'laser', 'Ancient dragon warrior wielding the devastating Positron Laser cannon.'],
  ['hydramon', 'Hydramon', 'ヒュドラモン', 'mega', 'knowledge', 'Virus', 'Vegetation', '#15803d', 'Terrorize Cluster', 'nature', 'blast', 'Three-headed carnivorous botanical dragon blooming in toxic swamps.'],

  // === EGG 05: PLANT / NATURE ===
  ['palmon', 'Palmon', 'パルモン', 'rookie', 'sincerity', 'Data', 'Plant', '#22c55e', 'Poison Ivy', 'nature', 'punch', 'Tropical plant Digimon extending paralytic ivy vines.'],
  ['renamon', 'Renamon', 'レナモン', 'rookie', 'sincerity', 'Data', 'Beast Man', '#eab308', 'Diamond Storm', 'ice', 'laser', 'Stoic golden fox guardian throwing razor crystalline leaves.'],
  ['lalamon', 'Lalamon', 'ララモン', 'rookie', 'sincerity', 'Data', 'Plant', '#ec4899', 'Nuts Shoot', 'nature', 'blast', 'Melodic flower-bud Digimon singing soothing lullabies.'],
  ['mushroomon', 'Mushroomon', 'マッシュモン', 'rookie', 'sincerity', 'Virus', 'Plant', '#a855f7', 'Poison Smashing', 'nature', 'blast', 'Mischievous toadstool flinging status-inducing spore bombs.'],
  ['togemon', 'Togemon', 'トゲモン', 'champion', 'sincerity', 'Data', 'Plant', '#15803d', 'Needle Spray', 'nature', 'blast', 'Giant boxing cactus unleashing machine-gun spine volleys.'],
  ['kyubimon', 'Kyubimon', 'キュウビモン', 'champion', 'sincerity', 'Data', 'Mythical Beast', '#f97316', 'Fox Tail Inferno', 'fire', 'blast', 'Nine-tailed mystic demon fox cloaked in ethereal azure flames.'],
  ['woodmon', 'Woodmon', 'ウッドモン', 'champion', 'sincerity', 'Virus', 'Plant', '#78350f', 'Branch Drain', 'nature', 'punch', 'Camouflaged elder tree stalking forests with twisting roots.'],
  ['redvegiemon', 'RedVegiemon', 'レッドベジーモン', 'champion', 'sincerity', 'Virus', 'Plant', '#dc2626', 'Chili Pepper Breath', 'fire', 'blast', 'Spicy crimson vine plant scorching pests with pepper breath.'],
  ['sunflowmon', 'Sunflowmon', 'サンフラウモン', 'champion', 'sincerity', 'Data', 'Plant', '#eab308', 'Sunshine Beam', 'fire', 'laser', 'Radiant sunflower basking in sunlight to fire solar beams.'],
  ['lillymon', 'Lillymon', 'リリモン', 'ultimate', 'sincerity', 'Data', 'Fairy', '#f472b6', 'Flower Cannon', 'nature', 'laser', 'Graceful petal fairy firing concentrated flower-cannon beams.'],
  ['taomon', 'Taomon', 'タオモン', 'ultimate', 'sincerity', 'Data', 'Wizard', '#eab308', 'Bonhitsusen', 'holy', 'laser', 'Master Onmyoji fox mystic inscribing sealing talismans in midair.'],
  ['lilamon', 'Lilamon', 'ライラモン', 'ultimate', 'sincerity', 'Data', 'Fairy', '#c084fc', 'Lilac Shower', 'nature', 'laser', 'Graceful lilac maiden firing dual petal beam cannons.'],
  ['cherrymon', 'Cherrymon', 'ジュレイモン', 'ultimate', 'sincerity', 'Virus', 'Plant', '#4d7c0f', 'Illusion Mist', 'nature', 'blast', 'Ancient forest lord weaving illusions and crushing vine traps.'],
  ['rosemon', 'Rosemon', 'ロゼモン', 'mega', 'sincerity', 'Data', 'Fairy', '#be123c', 'Forbidden Temptation', 'nature', 'laser', 'Queen of Flowers wearing Tifaret, wielding thorny rose whips.'],
  ['sakuyamon', 'Sakuyamon', 'サクヤモン', 'mega', 'sincerity', 'Data', 'God Man', '#eab308', 'Amethyst Mandala', 'holy', 'laser', 'Shrine maiden priestess commanding four sacred spirit fox pipes.'],
  ['puppetmon', 'Puppetmon', 'ピノッキモン', 'mega', 'sincerity', 'Virus', 'Puppet', '#b45309', 'Bullet Hammer', 'physical', 'blast', 'Dark Master wooden puppet wielding a gunpowder revolver hammer.'],

  // === EGG 06: AQUATIC / DEEP SEA ===
  ['gomamon', 'Gomamon', 'ゴマモン', 'rookie', 'reliability', 'Vaccine', 'Sea Animal', '#bae6fd', 'Marching Fishes', 'water', 'blast', 'Warm fur seal commanding loyal schools of flying fish.'],
  ['armadillomon', 'Armadillomon', 'アルマジモン', 'rookie', 'reliability', 'Free', 'Mammal', '#eab308', 'Diamond Shell', 'physical', 'punch', 'Easygoing armored mammal rolling into impenetrable spheres.'],
  ['otamamon', 'Otamamon', 'オタマモン', 'rookie', 'reliability', 'Virus', 'Amphibian', '#38bdf8', 'Lullaby Bubble', 'water', 'blast', 'Musical blue tadpole singing foes into drowsy stupors.'],
  ['syakomon', 'Syakomon', 'シャコモン', 'rookie', 'reliability', 'Virus', 'Crustacean', '#a855f7', 'Black Pearl Shot', 'water', 'blast', 'Bivalve clam Digimon firing rock-hard pearls from its shell.'],
  ['ikkakumon', 'Ikkakumon', 'イッカクモン', 'champion', 'reliability', 'Vaccine', 'Sea Animal', '#f8fafc', 'Harpoon Torpedo', 'water', 'blast', 'Arctic walrus firing its explosive horn like a homing torpedo.'],
  ['ankiromon', 'Ankylomon', 'アンキロモン', 'champion', 'reliability', 'Free', 'Ankylosaur', '#f59e0b', 'Tail Hammer', 'physical', 'punch', 'Spiked armored dinosaur smashing foes with a heavy tail club.'],
  ['seadramon', 'Seadramon', 'シードラモン', 'champion', 'reliability', 'Data', 'Sea Animal', '#0284c7', 'Ice Arrow', 'ice', 'laser', 'Coiling sea serpent freezing oceans with sub-zero water blasts.'],
  ['shellmon', 'Shellmon', 'シェルモン', 'champion', 'reliability', 'Data', 'Mollusk', '#f472b6', 'Hydro Pressure', 'water', 'blast', 'Hermit-crab titan crushing ships inside its massive pink shell.'],
  ['octmon', 'Octomon', 'オクタモン', 'champion', 'reliability', 'Virus', 'Mollusk', '#ef4444', 'Spurting Ink', 'water', 'blast', 'Pot-helmeted octopus firing blinding ink blasts.'],
  ['zudomon', 'Zudomon', 'ズドモン', 'ultimate', 'reliability', 'Vaccine', 'Sea Animal', '#64748b', 'Vulcan Hammer', 'electric', 'blast', 'Arctic warrior swinging the Chrome-Digizoid Thor Hammer.'],
  ['shakkoumon', 'Shakkoumon', 'シャッコウモン', 'ultimate', 'reliability', 'Free', 'Mutant', '#cbd5e1', 'Aramitama', 'holy', 'laser', 'Sacred clay angel statue firing radiant crimson eye beams.'],
  ['megaseadramon', 'MegaSeadramon', 'メガシードラモン', 'ultimate', 'reliability', 'Data', 'Aquatic', '#dc2626', 'Lightning Javelin', 'electric', 'laser', 'Thunder-horned sea dragon firing crimson lightning spears.'],
  ['divermon', 'Divermon', 'ハンギョモン', 'ultimate', 'reliability', 'Data', 'Aquatic', '#0284c7', 'Striking Fish', 'water', 'laser', 'Deep-sea amphibious commando firing pressurized spear harpoons.'],
  ['marinbullmon', 'MarinBullmon', 'マリンブルモン', 'ultimate', 'reliability', 'Data', 'Aquatic', '#38bdf8', 'Deep Anchor', 'water', 'blast', 'Heavy-armored ocean bull charging beneath crushing abyssal tides.'],
  ['vikemon', 'Vikemon', 'ヴァイクモン', 'mega', 'reliability', 'Vaccine', 'Beast Man', '#475569', 'Arctic Blizzard', 'ice', 'blast', 'Supreme Viking ruler wielding twin morning stars Mjollnir.'],
  ['slashangemon', 'SlashAngemon', 'スラッシュエンジェモン', 'mega', 'reliability', 'Vaccine', 'Power', '#cbd5e1', 'Heaven Ripper', 'holy', 'laser', 'Six-winged armored blade angel slicing through any barrier.'],
  ['metalseadramon', 'MetalSeadramon', 'メタルシードラモン', 'mega', 'reliability', 'Data', 'Cyborg', '#eab308', 'River of Power', 'electric', 'laser', 'Dark Master armored in golden Chrome Digizoid firing energy beams.'],

  // === EGG 07: HOLY / ANGEL ===
  ['patamon', 'Patamon', 'パタモン', 'rookie', 'hope', 'Data', 'Mammal', '#eab308', 'Boom Bubble', 'holy', 'blast', 'Flies on large floppy wing-ears and fires concussive air blasts.'],
  ['tsukaimon', 'Tsukaimon', 'ツカイモン', 'rookie', 'hope', 'Virus', 'Mammal', '#a855f7', 'Bad Message', 'dark', 'blast', 'Mischievous violet twin of Patamon firing curse shockwaves.', 'patamon', 'hue-rotate(225deg) brightness(0.8) saturate(1.3)'],
  ['angemon', 'Angemon', 'エンジェモン', 'champion', 'hope', 'Vaccine', 'Angel', '#fef08a', 'Hand of Fate', 'holy', 'laser', 'Six-winged messenger of justice wielding the sacred Holy Rod.'],
  ['aegiomon', 'Aegiomon', 'アイギオモン', 'champion', 'hope', 'Vaccine', 'God Man', '#f59e0b', 'Attract Echo', 'electric', 'laser', 'Goat-horned youthful demigod defending sacred sanctuaries.'],
  ['devimon', 'Devimon', 'デビモン', 'champion', 'hope', 'Virus', 'Fallen Angel', '#1e293b', 'Touch of Evil', 'dark', 'punch', 'Jet-black fallen angel stretching shadowy claws across arenas.'],
  ['bakemon', 'Bakemon', 'バケモン', 'champion', 'hope', 'Virus', 'Ghost', '#cbd5e1', 'Hell Hand', 'dark', 'blast', 'Floating spectral phantom haunting neglected digital zones.'],
  ['vilemon', 'Vilemon', 'イビルモン', 'champion', 'hope', 'Virus', 'Evil', '#6d28d9', 'Nightmare Shock', 'dark', 'blast', 'Gargoyle-winged fiend howling ear-splitting shadow curses.'],
  ['pegasusmon', 'Pegasusmon', 'ペガスモン', 'champion', 'hope', 'Free', 'Holy Beast', '#eab308', 'Shooting Star', 'holy', 'laser', 'Wings of Hope! Golden armored winged steed of celestial light.'],
  ['magnaangemon', 'MagnaAngemon', 'ホーリーエンジェモン', 'ultimate', 'hope', 'Vaccine', 'Archangel', '#fbbf24', 'Gate of Destiny', 'holy', 'laser', 'Eight-winged celestial priest opening sub-space banishment gates.'],
  ['aegiochusmon', 'Aegiochusmon', 'アイギオテュスモン', 'ultimate', 'hope', 'Vaccine', 'God Man', '#eab308', 'Bolt Break', 'electric', 'laser', 'Sacred lightning-horned warrior chosen to ascend toward Olympus XII.'],
  ['myotismon', 'Myotismon', 'ヴァンデモン', 'ultimate', 'shadow', 'Virus', 'Undead', '#991b1b', 'Grisly Wing', 'dark', 'laser', 'Aristocratic vampire lord commanding endless swarms of nightmare bats.'],
  ['phantomon', 'Phantomon', 'ファントモン', 'ultimate', 'hope', 'Virus', 'Ghost', '#dc2626', 'Soul Chopper', 'dark', 'laser', 'Crimson-cloaked reaper swinging a giant cursed scythe.'],
  ['knightmon', 'Knightmon', 'ナイトモン', 'ultimate', 'hope', 'Data', 'Warrior', '#94a3b8', 'Berserk Sword', 'physical', 'punch', 'Heavy Chrome-Digizoid paladin wielding a massive greatsword.'],
  ['seraphimon', 'Seraphimon', 'セラフィモン', 'mega', 'hope', 'Vaccine', 'Seraph', '#ca8a04', 'Seven Heavens', 'holy', 'laser', 'Highest order ten-winged Seraph clad in gleaming silver armor.'],
  ['malomyotismon', 'MaloMyotismon', 'ベリアルヴァンデモン', 'mega', 'shadow', 'Virus', 'Demon Lord', '#7f1d1d', 'Pandemonium Flame', 'dark', 'laser', 'Supreme Demon Lord of Shadow eclipsing worlds in Crimson Mist!'],
  ['piedmon', 'Piedmon', 'ピエモン', 'mega', 'hope', 'Virus', 'Wizard', '#7c3aed', 'Trump Sword', 'dark', 'laser', 'Enigmatic Dark Master jester teleporting four lethal blades.'],

  // === EGG 08: MYSTIC FELINE ===
  ['salamon', 'Salamon', 'プロットモン', 'rookie', 'light', 'Vaccine', 'Mammal', '#fde68a', 'Puppy Howl', 'holy', 'howl', 'Holy puppy prototype wearing a sacred ring collar.'],
  ['pristimon', 'Pristimon', 'プリスティモン', 'rookie', 'mystic', 'Data', 'Beast', '#fb923c', 'Fluffy Strike', 'physical', 'punch', 'Spirited mountain mammal leaping briskly across snowy cliffs.'],
  ['dracmon', 'Dracmon', 'ドラクモン', 'rookie', 'shadow', 'Virus', 'Undead', '#7c3aed', 'Eye of Nightmare', 'dark', 'laser', 'Fanged vampire apprentice hypnotizing foes with palm-eyes.'],
  ['sistermonciel', 'Sistermon Ciel', 'シスターモン シエル', 'champion', 'light', 'Data', 'Puppet', '#38bdf8', 'Shirohane', 'holy', 'laser', 'Sky-blue nun sentinel protecting young Digimon with dual gunswords.'],
  ['gatomon', 'Gatomon', 'テイルモン', 'champion', 'light', 'Vaccine', 'Holy Beast', '#f43f5e', 'Lightning Paw', 'holy', 'punch', 'Witty sacred cat bearing a Holy Ring and Saber Claws.'],
  ['mikemon', 'Mikemon', 'ミケモン', 'champion', 'light', 'Data', 'Beast', '#fb923c', 'Cat Claw', 'physical', 'punch', 'Calico brawler cat unleashing swift martial claw combos.', 'gatomon', 'hue-rotate(-30deg) saturate(1.6) brightness(0.95)'],
  ['sistermonnoir', 'Sistermon Noir', 'シスターモン ノワール', 'champion', 'light', 'Virus', 'Puppet', '#1e293b', 'Mickey Bullet', 'dark', 'laser', 'Playful midnight-black sister sharpening twin revolvers.'],
  ['blacktailmon', 'BlackGatomon', 'ブラックテイルモン', 'champion', 'light', 'Virus', 'Demon Beast', '#4c1d95', 'Dark Paw', 'dark', 'punch', 'Mischievous black-furred alley cat with razor shadow claws.', 'gatomon', 'brightness(0.42) contrast(1.45) hue-rotate(220deg)'],
  ['nefertimon', 'Nefertimon', 'ネフェルティモン', 'champion', 'light', 'Free', 'Holy Beast', '#fef08a', 'Rosetta Stone', 'holy', 'laser', 'Radiance of Light! Golden winged sphinx guardian.'],
  ['angewomon', 'Angewomon', 'エンジェウーモン', 'ultimate', 'light', 'Vaccine', 'Archangel', '#fb7185', 'Celestial Arrow', 'holy', 'laser', 'Eight-winged goddess of light firing sacred lightning arrows.'],
  ['hudiemon', 'Hudiemon', 'フーディエモン', 'ultimate', 'sincerity', 'Free', 'Fairy', '#10b981', 'Infinity Dream', 'nature', 'laser', 'Butterfly-winged hacker fairy fluttering across cyber-space.'],
  ['ladydevimon', 'LadyDevimon', 'レディーデビモン', 'ultimate', 'light', 'Virus', 'Fallen Angel', '#1e293b', 'Darkness Wave', 'dark', 'laser', 'Darkness arch-rival of Angewomon commanding shadow bats.'],
  ['murasamemon', 'Murasamemon', 'ムラサメモン', 'ultimate', 'shadow', 'Virus', 'Beast Man', '#6366f1', 'Spectral Rain', 'dark', 'laser', 'Moonlit katana-wielding demon beast cutting through storms.'],
  ['magnadramon', 'Magnadramon', 'ホーリードラモン', 'mega', 'light', 'Vaccine', 'Holy Dragon', '#fb7185', 'Fire Tornado', 'holy', 'blast', 'Divine pink celestial dragon of the Four Great Dragons.'],
  ['dianamon', 'Dianamon', 'ディアナモン', 'mega', 'mystic', 'Data', 'God Man', '#38bdf8', 'Crescent Haken', 'ice', 'laser', 'Olympus XII Moon Goddess freezing battles with mystic lunar light.'],
  ['bryweludramon', 'BryweLudramon', 'ブリウエルドラモン', 'mega', 'light', 'Data', 'Weapon', '#dc2626', 'Red Blaze', 'fire', 'blast', 'Unbreakable scarlet shield-dragon forging an impenetrable fortress.'],

  // === EGG 09: ANCIENT DRAGON ===
  ['zubamon', 'Zubamon', 'ズバモン', 'rookie', 'miracles', 'Vaccine', 'Weapon', '#eab308', 'Twentieth', 'holy', 'laser', 'Twentieth-anniversary Legend-Arms sword dragon shining bright gold.'],
  ['lavorvomon', 'Lavorvomon', 'ラヴォーボモン', 'rookie', 'hazard', 'Virus', 'Rock Dragon', '#ea580c', 'Earth Stamp', 'fire', 'blast', 'Magma-veined volcanic dragon charging with red-hot claws.'],
  ['blackguilmon', 'BlackGuilmon', 'ブラックギルモン', 'rookie', 'miracles', 'Virus', 'Reptile', '#334155', 'Virus Sphere', 'dark', 'blast', 'Shadow-scaled Guilmon surging with chaotic crimson power.', 'guilmon', 'brightness(0.45) contrast(1.45) saturate(0.55)'],
  ['zubaeagermon', 'ZubaEagermon', 'ズバイーガーモン', 'champion', 'miracles', 'Vaccine', 'Weapon', '#eab308', 'Twentieth Drive', 'holy', 'laser', 'Four-legged armored blade lion leaping into golden sword strikes.'],
  ['lavogaritamon', 'Lavogaritamon', 'ラヴォガリータモン', 'champion', 'hazard', 'Virus', 'Rock Dragon', '#b91c1c', 'Volcanic Dash', 'fire', 'blast', 'Flame-winged magma dragon tearing straight through bedrock.'],
  ['growlmonorange', 'Growlmon (Orange)', 'グラウモン(橙)', 'champion', 'miracles', 'Data', 'Dragon', '#f97316', 'Plasma Blade', 'fire', 'blast', 'Amber-scaled mutant Growlmon roaring with wild heat.', 'growlmon', 'hue-rotate(32deg) saturate(1.35) brightness(1.08)'],
  ['magnamon', 'Magnamon', 'マグナモン', 'champion', 'miracles', 'Free', 'Holy Knight', '#eab308', 'Extreme Jihad', 'holy', 'laser', 'Golden Miracle Armor Royal Knight unleashing plasma radiance!'],
  ['paildramon', 'Paildramon', 'パイルドラモン', 'ultimate', 'miracles', 'Free', 'Dragon Man', '#2563eb', 'Desperado Blaster', 'fire', 'laser', 'DNA-digivolved Dragon-Insect hero firing twin Desperado Blasters!'],
  ['duramon', 'Duramon', 'デュラモン', 'ultimate', 'courage', 'Vaccine', 'Weapon', '#eab308', 'Gram Slash', 'holy', 'laser', 'Living Chrome-Digizoid greatsword champion cleaving mountains.'],
  ['blackmegalogrowmon', 'BlackWarGrowlmon', 'ブラックメガログラウモン', 'ultimate', 'miracles', 'Virus', 'Cyborg', '#1e293b', 'Black Blaster', 'dark', 'laser', 'Shadow-armored cyborg dragon firing dark atomic blasts.', 'wargrowlmon', 'brightness(0.45) contrast(1.45) saturate(0.45)'],
  ['imperialdramondragonmode', 'Imperialdramon DM', 'インペリアルドラモンDM', 'mega', 'miracles', 'Free', 'Ancient Dragon', '#1d4ed8', 'Mega Death', 'dark', 'laser', 'Supreme Ancient Dragon soaring through worlds firing antimatter blasts.'],
  ['chaosdukemon', 'ChaosGallantmon', 'カオスデュークモン', 'mega', 'miracles', 'Virus', 'Dark Knight', '#4c1d95', 'Demon Disaster', 'dark', 'laser', 'Fallen black-armored knight unleashing chaotic dark-lance fury.', 'gallantmon', 'hue-rotate(250deg) brightness(0.65) contrast(1.35)'],

  // === EGG 10: SHADOW CYBER ===
  ['espimon', 'Espimon', 'エスピモン', 'rookie', 'mech', 'Virus', 'Cyborg', '#38bdf8', 'Diverting', 'electric', 'laser', 'Hovering recon spy drone gathering tactical battlefield data.'],
  ['hagurumon', 'Hagurumon', 'ハグルモン', 'rookie', 'shadow', 'Virus', 'Machine', '#64748b', 'Darkness Gear', 'electric', 'blast', 'Spinning cogwheel machine infecting circuits with virus gears.'],
  ['hoverespimon', 'HoverEspimon', 'ホバーエスピモン', 'champion', 'mech', 'Virus', 'Cyborg', '#0284c7', 'Divert Beam', 'electric', 'laser', 'Thruster-equipped reconnaissance cyborg zipping past radar sweeps.'],
  ['guardromon', 'Guardromon', 'ガードロモン', 'champion', 'shadow', 'Virus', 'Machine', '#b45309', 'Guardian Barrage', 'fire', 'blast', 'Heavy bronze mech firing dual wrist-mounted heat missiles.'],
  ['skullknightmon', 'SkullKnightmon', 'スカルナイトモン', 'champion', 'shadow', 'Virus', 'Undead', '#334155', 'Spear Needle', 'dark', 'laser', 'Ruthless skull-helmed dark knight commanding lance phalanxes.'],
  ['fumamon', 'Fumamon', 'フウマモン', 'ultimate', 'shadow', 'Data', 'Cyborg', '#38bdf8', 'Thunder Slash', 'electric', 'laser', 'Cybernetic shinobi master wielding glowing twin wind-katanas.'],
  ['andromon', 'Andromon', 'アンドロモン', 'ultimate', 'shadow', 'Vaccine', 'Cyborg', '#64748b', 'Spiral Sword', 'electric', 'laser', 'Prototype cyborg soldier firing spinning energy blades.'],
  ['oboromon', 'Oboromon', 'オボロモン', 'ultimate', 'shadow', 'Virus', 'Ghost', '#6366f1', 'Ghost Slash', 'dark', 'laser', 'Spectral samurai spirit riding phantom flames across dark battlefields.'],
  ['diablomon', 'Diaboromon', 'ディアボロモン', 'mega', 'shadow', 'Unknown', 'Unidentified', '#6366f1', 'Catastrophe Cannon', 'dark', 'laser', 'Infamous cyber-terror virus threatening networks with Web Wrecker blasts.'],

  // === EGG 11: ANCIENT BIRD ===
  ['kiwimon', 'Kiwimon', 'キウイモン', 'champion', 'wind', 'Data', 'Bird', '#84cc16', 'Little Pecker', 'nature', 'punch', 'Leaf-coated flightless bird camouflaged deep in ancient jungles.'],
  ['chiropmon', 'Chiropmon', 'キロプモン', 'champion', 'wind', 'Virus', 'Beast', '#4c1d95', 'Ultrasonic Wave', 'dark', 'howl', 'Nocturnal bat hunter navigating pitch darkness via echolocation.'],
  ['digitamamon', 'Digitamamon', 'デジタマモン', 'ultimate', 'wind', 'Data', 'Perfect', '#eab308', 'Nightmare Syndrome', 'dark', 'blast', 'Mysterious armored egg housing an enigmatic shadow entity.'],
  ['apocalymon', 'Apocalymon', 'アポカリモン', 'mega', 'shadow', 'Unknown', 'Unidentified', '#1e293b', 'Darkness Zone', 'dark', 'laser', 'Crystallized despair of deleted Digimon wielding all Dark Masters’ power.'],

  // === EGG 12: ARMORED EARTH ===
  ['gotsumon', 'Gotsumon', 'ゴツモン', 'rookie', 'earth', 'Data', 'Mineral', '#78716c', 'Angry Rock', 'physical', 'blast', 'Stubborn boulder Digimon chucking rocky punches with vigor.'],
  ['ludomon', 'Ludomon', 'ルドモン', 'rookie', 'earth', 'Data', 'Armor', '#2563eb', 'Wall Rake', 'physical', 'punch', 'Legend-Arms shield dragon guarding allies behind heavy armor.'],
  ['gizamon', 'Gizamon', 'ギザモン', 'rookie', 'earth', 'Virus', 'Amphibian', '#0d9488', 'Spiral Edge', 'water', 'punch', 'Spiny-backed amphibious crawler slicing with dorsal fins.'],
  ['golemon', 'Golemon', 'ゴーレモン', 'champion', 'earth', 'Virus', 'Mineral', '#57534e', 'Crimson Curse', 'fire', 'blast', 'Volcanic stone golem powered by an ancient sealed rune.'],
  ['yakiimon', 'Yakiimon', 'ヤキイモン', 'champion', 'earth', 'Data', 'Plant', '#b45309', 'Sweet Potato Heat', 'fire', 'blast', 'Roasting hot-potato brawler bursting with steam and flavor!'],
  ['monochromon', 'Monochromon', 'モノクロモン', 'champion', 'earth', 'Data', 'Ankylosaur', '#475569', 'Volcano Strike', 'fire', 'blast', 'Horned armored dinosaur guarding canyons with volcanic blasts.'],
  ['tialudomon', 'TiaLudomon', 'ティアルドモン', 'champion', 'earth', 'Data', 'Armor', '#0284c7', 'Assault Shield', 'ice', 'punch', 'Cold-steel shield dragon hardening crystalline ice plates.'],
  ['jagamon', 'Jagamon', 'ジャガモン', 'ultimate', 'earth', 'Vaccine', 'Plant', '#d97706', 'Fried Potato', 'physical', 'blast', 'Armored giant potato titan launching explosive tuber missiles.'],
  ['triceramon', 'Triceramon', 'トリケラモン', 'ultimate', 'earth', 'Data', 'Ceratopsian', '#b45309', 'Tri-Horn Attack', 'physical', 'blast', 'Three-horned armored juggernaut unstoppable at full charge.'],
  ['raijiludomon', 'RaijiLudomon', 'ライジルドモン', 'ultimate', 'earth', 'Data', 'Armor', '#eab308', 'Lightning Buster', 'electric', 'laser', 'Thunder-shielded armored fortress deflecting lightning bolts.'],
  ['machinedramon', 'Machinedramon', 'ムゲンドラモン', 'mega', 'mech', 'Virus', 'Machine', '#94a3b8', 'Giga Cannon', 'electric', 'laser', '100% full-metal Dark Master built from strongest cyborg components.'],

  // === EGG 13: HAZARD DRAGON ===
  ['gekkomon', 'Gekkomon', 'ゲッコウモン', 'rookie', 'hazard', 'Data', 'Reptile', '#22c55e', 'Tongue Snap', 'water', 'punch', 'Agile gecko reptile bounding easily across vertical walls.'],
  ['jazardmon', 'Jazardmon', 'ジャザードモン', 'champion', 'hazard', 'Data', 'Machine Dragon', '#dc2626', 'Burst Heat', 'fire', 'laser', 'Jet-winged mechanical dragon blazing across volcanic skies.'],
  ['meramon', 'Meramon', 'メラモン', 'champion', 'hazard', 'Data', 'Flame', '#f97316', 'Fireball', 'fire', 'blast', 'Living humanoid inferno incinerating everything it touches.'],
  ['tuskmon', 'Tuskmon', 'タスクモン', 'champion', 'hazard', 'Virus', 'Dinosaur', '#15803d', 'Panzer Knuckle', 'physical', 'punch', 'Twin-tusked green brute dinosaur demolishing fortresses.'],
  ['jazarichmon', 'Jazarichmon', 'ジャザリッチモン', 'ultimate', 'hazard', 'Data', 'Machine Dragon', '#b91c1c', 'Hyper Heat Cannon', 'fire', 'laser', 'Supersonic stealth-armored cyber dragon slicing storm clouds.'],
  ['kimeramon', 'Kimeramon', 'キメラモン', 'ultimate', 'hazard', 'Data', 'Composite', '#475569', 'Heat Viper', 'fire', 'blast', 'Fused synthetic terror combining parts of ten mighty Digimon!'],

  // === EGG 14: HEAVY MECHANIZED ===
  ['solarmon', 'Solarmon', 'ソーラーモン', 'rookie', 'mech', 'Vaccine', 'Machine', '#f59e0b', 'Shiny Ring', 'fire', 'blast', 'Solar-powered twin gear machine radiating blinding heat.'],
  ['clockmon', 'Clockmon', 'クロックモン', 'champion', 'mech', 'Data', 'Machine', '#eab308', 'Chrono Breaker', 'electric', 'laser', 'Time-controlling clockwork sentinel wielding a giant brass mallet.'],
  ['tankmon', 'Tankmon', 'タンクモン', 'champion', 'mech', 'Data', 'Cyborg', '#64748b', 'Hyper Cannon', 'fire', 'blast', 'Armored battle tank Digimon firing high-caliber plasma shells.'],
  ['raremon', 'Raremon', 'レアモン', 'champion', 'mech', 'Virus', 'Undead', '#84cc16', 'Sludge Breath', 'dark', 'blast', 'Mutated cyborg-ooze held together by corroded scrap iron.'],
  ['datamon', 'Datamon', 'ナノモン', 'ultimate', 'mech', 'Virus', 'Machine', '#eab308', 'Plug Bomb', 'electric', 'blast', 'Microchip genius schemer dropping digital logic bombs.'],
  ['gigadramon', 'Gigadramon', 'ギガドラモン', 'ultimate', 'mech', 'Data', 'Cyborg', '#7c3aed', 'Energy Shot', 'dark', 'blast', 'Dark sky-cyborg raining devastating homing energy missiles.'],
  ['armageddemon', 'Armageddemon', 'アーマゲモン', 'mega', 'shadow', 'Unknown', 'Unidentified', '#4c1d95', 'Destiny Destroyer', 'dark', 'laser', 'Colossal fusion of millions of Kuramon firing mouth energy annihilation.'],

  // === EGG 15: MYSTIC FOX ===
  ['candlemon', 'Candlemon', 'キャンドモン', 'rookie', 'hazard', 'Data', 'Flame', '#f97316', 'Bonfire', 'fire', 'blast', 'Quiet wax candle Digimon burning brightest when protecting friends.'],
  ['porcupamon', 'Porcupamon', 'ポキュパモン', 'champion', 'mystic', 'Virus', 'Puppet', '#6d28d9', 'Madness Broach', 'dark', 'punch', 'Stitched plush beast unleashing furious spinning claw slashes.'],
  ['youkomon', 'Youkomon', 'ヨウコモン', 'champion', 'mystic', 'Virus', 'Bewitching Beast', '#9333ea', 'Evil Flame', 'dark', 'blast', 'Nine-tailed cursed demon fox cloaked in bewitching purple fire.'],
  ['troopmon', 'Troopmon', 'トループモン', 'champion', 'shadow', 'Virus', 'Undead', '#475569', 'Death March', 'dark', 'punch', 'Gas-masked shock-trooper undead marching in tireless formation.'],
  ['doumon', 'Doumon', 'ドウモン', 'ultimate', 'mystic', 'Virus', 'Wizard', '#7c3aed', 'Dark Talisman', 'dark', 'laser', 'Shadow-art sorceress casting cursed Onmyoji seals.', 'taomon', 'hue-rotate(210deg) brightness(0.75) contrast(1.25)'],
  ['warumonzaemon', 'WaruMonzaemon', 'ワルもんざえモン', 'ultimate', 'shadow', 'Virus', 'Puppet', '#334155', 'Heartbreak Attack', 'dark', 'blast', 'Scowling dark-plush bear unleashing Bear Claw and heartbreak shockwaves.'],
  ['kuzuhamon', 'Kuzuhamon', 'クズハモン', 'mega', 'mystic', 'Data', 'God Man', '#7c3aed', 'Ura Izuna', 'dark', 'laser', 'Shadow shrine priestess commanding purple spirit foxes.', 'sakuyamon', 'hue-rotate(215deg) saturate(1.25) brightness(0.85)'],
];

export const MATRIX_SPECIES: Record<string, DigimonSpecies> = {};

for (const [
  id,
  name,
  japaneseName,
  stage,
  crest,
  attribute,
  type,
  colorTheme,
  moveName,
  moveType,
  soundType,
  description,
  spriteId,
  spriteFilter,
] of RAW_SPECIES) {
  const s = computeSpeciesBaseStats({
    id,
    stage,
    crest,
    attribute,
    type,
    moveType,
  });
  MATRIX_SPECIES[id] = {
    id,
    name,
    japaneseName,
    stage,
    crest,
    attribute,
    type,
    colorTheme,
    description,
    baseHp: s.baseHp,
    baseMp: s.baseMp,
    baseAtk: s.baseAtk,
    baseDef: s.baseDef,
    baseSpd: s.baseSpd,
    baseBrains: s.baseBrains,
    spriteId,
    spriteFilter,
    signatureMove: {
      name: moveName,
      type: moveType,
      power: s.basePwr,
      description: `${name} unleashes ${moveName}!`,
      soundType,
    },
    nextEvolutions: [],
    eggIds: [],
  };
}

// Wire nextEvolutions and eggIds automatically from EGG_LINE_MATRIX!
function linkEvo(
  fromId: string,
  toId: string,
  requiredStage: DigimonStage,
  eggId: string,
  archetype?: EvolutionArchetype,
  requiredSpecialItem?: SpecialItemId
) {
  const from = MATRIX_SPECIES[fromId];
  const to = MATRIX_SPECIES[toId];
  if (!from || !to) return;

  if (!from.eggIds!.includes(eggId)) from.eggIds!.push(eggId);
  if (!to.eggIds!.includes(eggId)) to.eggIds!.push(eggId);
  if (archetype && !to.archetype) to.archetype = archetype;

  const exists = from.nextEvolutions!.some(
    (e) => e.speciesId === toId && e.archetype === archetype && e.requiredSpecialItem === requiredSpecialItem
  );
  if (exists) return;

  const minTraining =
    requiredStage === 'in-training' ? 0 :
    requiredStage === 'rookie' ? 2 :
    requiredStage === 'champion' ? 5 :
    requiredStage === 'ultimate' ? 8 : 12;

  const minBattles =
    requiredStage === 'in-training' ? 0 :
    requiredStage === 'rookie' ? 0 :
    requiredStage === 'champion' ? 2 :
    requiredStage === 'ultimate' ? 5 : 8;

  from.nextEvolutions!.push({
    speciesId: toId,
    requiredStage,
    archetype,
    requiredSpecialItem,
    minTraining,
    minBattles,
  });
}

for (const egg of Object.values(EGG_LINE_MATRIX)) {
  // Baby I -> Baby II
  linkEvo(egg.baby1, egg.baby2, 'in-training', egg.eggId, 'data');

  // Baby II -> 4 Rookies
  linkEvo(egg.baby2, egg.rookie.vaccine, 'rookie', egg.eggId, 'vaccine');
  linkEvo(egg.baby2, egg.rookie.data, 'rookie', egg.eggId, 'data');
  linkEvo(egg.baby2, egg.rookie.virus, 'rookie', egg.eggId, 'virus');
  linkEvo(egg.baby2, egg.rookie.corrupted, 'rookie', egg.eggId, 'corrupted');

  // 4 Rookies -> 4 Champions (+ Armor Option)
  const rookieList = [egg.rookie.vaccine, egg.rookie.data, egg.rookie.virus, egg.rookie.corrupted];
  for (const rId of rookieList) {
    linkEvo(rId, egg.champion.vaccine, 'champion', egg.eggId, 'vaccine');
    linkEvo(rId, egg.champion.data, 'champion', egg.eggId, 'data');
    linkEvo(rId, egg.champion.virus, 'champion', egg.eggId, 'virus');
    linkEvo(rId, egg.champion.corrupted, 'champion', egg.eggId, 'corrupted');
    if (egg.champion.corruptedAlt) {
      linkEvo(rId, egg.champion.corruptedAlt, 'champion', egg.eggId, 'corrupted');
    }
    if (egg.champion.armor) {
      linkEvo(rId, egg.champion.armor.speciesId, 'champion', egg.eggId, 'armor', egg.champion.armor.itemId);
    }
  }

  // Champions (including Armor) -> 4 Ultimates
  const champList = [
    egg.champion.vaccine,
    egg.champion.data,
    egg.champion.virus,
    egg.champion.corrupted,
    ...(egg.champion.corruptedAlt ? [egg.champion.corruptedAlt] : []),
    ...(egg.champion.armor ? [egg.champion.armor.speciesId] : []),
  ];
  for (const cId of champList) {
    // Special case: in Egg 08, 'gatomon' is both Rookie Data & Champion Data; avoid self-loop
    if (cId === egg.rookie.data && cId === egg.champion.data && egg.eggId === 'egg-light') {
      // Allow gatomon to reach Ultimates directly
    }
    linkEvo(cId, egg.ultimate.vaccine, 'ultimate', egg.eggId, 'vaccine');
    linkEvo(cId, egg.ultimate.data, 'ultimate', egg.eggId, 'data');
    linkEvo(cId, egg.ultimate.virus, 'ultimate', egg.eggId, 'virus');
    linkEvo(cId, egg.ultimate.corrupted, 'ultimate', egg.eggId, 'corrupted');
    if (egg.ultimate.corruptedAlt) {
      linkEvo(cId, egg.ultimate.corruptedAlt, 'ultimate', egg.eggId, 'corrupted');
    }
  }

  // Ultimates -> 4 Megas
  const ultList = [
    egg.ultimate.vaccine,
    egg.ultimate.data,
    egg.ultimate.virus,
    egg.ultimate.corrupted,
    ...(egg.ultimate.corruptedAlt ? [egg.ultimate.corruptedAlt] : []),
  ];
  for (const uId of ultList) {
    linkEvo(uId, egg.mega.vaccine, 'mega', egg.eggId, 'vaccine');
    linkEvo(uId, egg.mega.data, 'mega', egg.eggId, 'data');
    linkEvo(uId, egg.mega.virus, 'mega', egg.eggId, 'virus');
    linkEvo(uId, egg.mega.corrupted, 'mega', egg.eggId, 'corrupted');
    if (egg.mega.corruptedAlt) {
      linkEvo(uId, egg.mega.corruptedAlt, 'mega', egg.eggId, 'corrupted');
    }
  }
}
