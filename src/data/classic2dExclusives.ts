import {
  CrestType,
  DigiEggInfo,
  DigimonSpecies,
  DigimonStage,
  EvolutionArchetype,
} from '../types/digimon';
import { computeSpeciesBaseStats } from './speciesStats';
import type { EggMatrixDefinition } from './eggsAndMatrix';

type SpeciesTuple = [
  id: string,
  name: string,
  japaneseName: string,
  stage: DigimonStage,
  crest: CrestType,
  attribute: DigimonSpecies['attribute'],
  type: string,
  colorTheme: string,
  moveName: string,
  moveType: DigimonSpecies['signatureMove']['type'],
  soundType: DigimonSpecies['signatureMove']['soundType'],
  description: string
];

export const CLASSIC_2D_EGGS: DigiEggInfo[] = [
  {
    id: 'egg-ghost2d',
    eggNumber: 16,
    crest: 'mystic',
    crestName: 'Ghost Trio',
    archetypeTitle: '2D • GHOST GAME',
    crestColor: '#f43f5e',
    tamerName: 'Curimon → Bibimon',
    partnerRookie: 'Gammamon',
    baby1Id: 'curimon',
    baby2Id: 'bibimon',
    rookiePreviewIds: {
      vaccine: 'gammamon',
      data: 'angoramon',
      virus: 'jellymon',
      corrupted: 'phascomon',
    },
    description: '2D-exclusive Ghost Game Digitama. Branches into Gammamon, Angoramon, Jellymon, or Phascomon.',
    eggPrimaryColor: '#ffe4e6',
    eggPatternColor: '#e11d48',
    eggPattern: 'moon',
  },
  {
    id: 'egg-xproto2d',
    eggNumber: 17,
    crest: 'miracles',
    crestName: 'X-Prototype Royal',
    archetypeTitle: '2D • X-ROYAL',
    crestColor: '#a855f7',
    tamerName: 'Dodomon → Dorimon',
    partnerRookie: 'DORUmon',
    baby1Id: 'dodomon',
    baby2Id: 'dorimon',
    rookiePreviewIds: {
      vaccine: 'dorumon',
      data: 'ryudamon',
      virus: 'hackmon',
      corrupted: 'monodramon',
    },
    description: '2D-exclusive X-Antibody Digitama. Leads to Alphamon, Ouryumon, Jesmon, and DORUgoramon!',
    eggPrimaryColor: '#d8b4fe',
    eggPatternColor: '#581c87',
    eggPattern: 'dragon',
  },
  {
    id: 'egg-demon2d',
    eggNumber: 18,
    crest: 'shadow',
    crestName: 'Nightmare Demons',
    archetypeTitle: '2D • DEMON LORDS',
    crestColor: '#ec4899',
    tamerName: 'Kiimon → Yaamon',
    partnerRookie: 'Impmon',
    baby1Id: 'kiimon',
    baby2Id: 'yaamon',
    rookiePreviewIds: {
      vaccine: 'lucemon',
      data: 'petitmamon',
      virus: 'impmon',
      corrupted: 'arkadimonchild',
    },
    description: '2D-exclusive Nightmare Digitama. Evolves toward Beelzebumon, Belphemon Rage, and Lucemon Satan Mode.',
    eggPrimaryColor: '#4c1d95',
    eggPatternColor: '#be185d',
    eggPattern: 'hazard',
  },
  {
    id: 'egg-twin2d',
    eggNumber: 19,
    crest: 'light',
    crestName: 'Twin Celestial',
    archetypeTitle: '2D • CELESTIAL',
    crestColor: '#fbbf24',
    tamerName: 'Cocomon → Chocomon',
    partnerRookie: 'Lopmon',
    baby1Id: 'cocomon',
    baby2Id: 'chocomon',
    rookiePreviewIds: {
      vaccine: 'lopmon',
      data: 'meicoochild',
      virus: 'bearmon',
      corrupted: 'elecmon',
    },
    description: '2D-exclusive Deva & Guardian Digitama. Branches into Cherubimon, Rasielmon, Callismon, and Raguelmon.',
    eggPrimaryColor: '#fef3c7',
    eggPatternColor: '#b45309',
    eggPattern: 'sacred',
  },
  {
    id: 'egg-eclipse2d',
    eggNumber: 20,
    crest: 'hope',
    crestName: 'Eclipse & Frostfire',
    archetypeTitle: '2D • ECLIPSE',
    crestColor: '#38bdf8',
    tamerName: 'Sunmon / Moonmon',
    partnerRookie: 'Blucomon',
    baby1Id: 'dodomon',
    baby2Id: 'hiyarimon',
    rookiePreviewIds: {
      vaccine: 'coronamon',
      data: 'lunamon',
      virus: 'blucomon',
      corrupted: 'vorvomon',
    },
    description: '2D-exclusive Sun, Moon, Ice & Magma Digitama. Reaches GraceNovamon, Hexeblaumon, and Volcanicdramon!',
    eggPrimaryColor: '#bae6fd',
    eggPatternColor: '#0284c7',
    eggPattern: 'star',
  },
  {
    id: 'egg-pulse2d',
    eggNumber: 21,
    crest: 'wind',
    crestName: 'Vital Pulse & Beast',
    archetypeTitle: '2D • VITAL PULSE',
    crestColor: '#22c55e',
    tamerName: 'Dokimon → Bibimon',
    partnerRookie: 'Pulsemon',
    baby1Id: 'dokimon',
    baby2Id: 'bibimon',
    rookiePreviewIds: {
      vaccine: 'pulsemon',
      data: 'gaomon',
      virus: 'herissmon',
      corrupted: 'funbeemon',
    },
    description: '2D-exclusive Vital & Surge Digitama. Evolves into Kazuchimon, Rasenmon, and TigerVespamon!',
    eggPrimaryColor: '#dcfce7',
    eggPatternColor: '#15803d',
    eggPattern: 'circuit',
  },
];

export const CLASSIC_2D_EGG_MATRIX: Record<string, EggMatrixDefinition> = {
  'egg-ghost2d': {
    eggId: 'egg-ghost2d',
    baby1: 'curimon',
    baby2: 'bibimon',
    rookie: {
      vaccine: 'gammamon',
      data: 'angoramon',
      virus: 'jellymon',
      corrupted: 'phascomon',
    },
    champion: {
      vaccine: 'betelgammamon',
      data: 'symbareangoramon',
      dataAlt: 'wezengammamon',
      virus: 'teslajellymon',
      corrupted: 'gulusgammamon',
      corruptedAlt: 'kausgammamon',
    },
    ultimate: {
      vaccine: 'canoweissmon',
      data: 'lamortmon',
      virus: 'thetismon',
      corrupted: 'regulusmon',
    },
    mega: {
      vaccine: 'siriusmon',
      data: 'diarbbitmon',
      virus: 'amphimon',
      corrupted: 'arcturusmon',
    },
  },
  'egg-xproto2d': {
    eggId: 'egg-xproto2d',
    baby1: 'dodomon',
    baby2: 'dorimon',
    rookie: {
      vaccine: 'dorumon',
      data: 'ryudamon',
      virus: 'hackmon',
      corrupted: 'monodramon',
    },
    champion: {
      vaccine: 'dorugamon',
      data: 'ginryumon',
      virus: 'coredramonblue',
      corrupted: 'deathxdorugamon',
    },
    ultimate: {
      vaccine: 'doruguremon',
      data: 'hisyaryumon',
      virus: 'saviorhackmon',
      corrupted: 'groundramon',
    },
    mega: {
      vaccine: 'alphamon',
      data: 'ouryumon',
      virus: 'jesmon',
      virusAlt: 'jesmonx',
      corrupted: 'dorugoramon',
      corruptedAlt: 'alphamonouryuken',
    },
  },
  'egg-demon2d': {
    eggId: 'egg-demon2d',
    baby1: 'kiimon',
    baby2: 'yaamon',
    rookie: {
      vaccine: 'lucemon',
      data: 'petitmamon',
      virus: 'impmon',
      virusAlt: 'impmonx',
      corrupted: 'arkadimonchild',
    },
    champion: {
      vaccine: 'wizarmon',
      vaccineAlt: 'wizarmonx',
      data: 'icedevimon',
      virus: 'darklizamon',
      corrupted: 'gulusgammamon',
      corruptedAlt: 'arkadimonadult',
    },
    ultimate: {
      vaccine: 'lucemonfalldown',
      data: 'manticoremon',
      virus: 'baalmon',
      corrupted: 'astamon',
      corruptedAlt: 'arkadimonperfect',
    },
    mega: {
      vaccine: 'beelzebumonblast',
      vaccineAlt: 'lucemonx',
      data: 'beelzebumon',
      dataAlt: 'beelzebumonx',
      virus: 'belphemonrage',
      virusAlt: 'belphemonsleep',
      corrupted: 'lucemonsatan',
      corruptedAlt: 'arkadimonultimate',
    },
  },
  'egg-twin2d': {
    eggId: 'egg-twin2d',
    baby1: 'cocomon',
    baby2: 'chocomon',
    rookie: {
      vaccine: 'lopmon',
      vaccineAlt: 'lopmonx',
      data: 'meicoochild',
      virus: 'bearmon',
      corrupted: 'elecmon',
      corruptedAlt: 'elecmonviolet',
    },
    champion: {
      vaccine: 'turuiemon',
      data: 'meicoomon',
      virus: 'gryzmon',
      corrupted: 'blackgalgomon',
    },
    ultimate: {
      vaccine: 'andiramondata',
      data: 'meicrackmon',
      virus: 'greatgryzmon',
      corrupted: 'andiramovirus',
      corruptedAlt: 'meicrackmonvicious',
    },
    mega: {
      vaccine: 'cherubimonvirtue',
      vaccineAlt: 'cherubimonvirtuex',
      data: 'rasielmon',
      dataAlt: 'raguelmon',
      virus: 'callismon',
      virusAlt: 'blacksaintgalgomon',
      corrupted: 'cherubimonvice',
      corruptedAlt: 'cherubimonvicex',
    },
  },
  'egg-eclipse2d': {
    eggId: 'egg-eclipse2d',
    baby1: 'dodomon',
    baby2: 'hiyarimon',
    rookie: {
      vaccine: 'coronamon',
      data: 'lunamon',
      dataAlt: 'jazamon',
      virus: 'blucomon',
      corrupted: 'vorvomon',
    },
    champion: {
      vaccine: 'firamon',
      data: 'lekismon',
      dataAlt: 'jazardmon',
      virus: 'paledramon',
      corrupted: 'lavorvomon',
    },
    ultimate: {
      vaccine: 'flaremon',
      data: 'crescemon',
      dataAlt: 'jazarichmon',
      virus: 'cryspaledramon',
      corrupted: 'lavogaritamon',
    },
    mega: {
      vaccine: 'apollomon',
      vaccineAlt: 'gracenovamon',
      data: 'dianamon',
      dataAlt: 'metallicdramon',
      virus: 'hexeblaumon',
      corrupted: 'volcanicdramon',
      corruptedAlt: 'apollomonwhispered',
    },
  },
  'egg-pulse2d': {
    eggId: 'egg-pulse2d',
    baby1: 'dokimon',
    baby2: 'bibimon',
    rookie: {
      vaccine: 'pulsemon',
      data: 'gaomon',
      virus: 'herissmon',
      corrupted: 'funbeemon',
    },
    champion: {
      vaccine: 'thunderballmon',
      data: 'gaogamon',
      virus: 'filmon',
      corrupted: 'waspmon',
      corruptedAlt: 'blackgaogamon',
    },
    ultimate: {
      vaccine: 'boutmon',
      data: 'machgaogamon',
      virus: 'shootmon',
      virusAlt: 'stiffilmon',
      corrupted: 'cannonbeemon',
      corruptedAlt: 'blackmachgaogamon',
    },
    mega: {
      vaccine: 'kazuchimon',
      vaccineAlt: 'miragegaogamonburst',
      data: 'rasenmon',
      dataAlt: 'miragegaogamon',
      virus: 'rasenmonfury',
      corrupted: 'tigervespamon',
    },
  },
};

const RAW_CLASSIC_2D_SPECIES: SpeciesTuple[] = [
  // === EGG 16: GHOST TRIO ===
  ['curimon', 'Curimon', 'クリモン', 'fresh', 'mystic', 'Free', 'Slime', '#e11d48', 'Acid Bubbles', 'fire', 'blast', 'Spits tiny hot crimson bubbles to startle curious foes.'],
  ['gammamon', 'Gammamon', 'ガンマモン', 'rookie', 'mystic', 'Virus', 'Ceratopsian', '#f43f5e', 'Breaclaw', 'fire', 'punch', 'Engulfs its horn and claws in burning white-hot crimson sparks to strike!'],
  ['angoramon', 'Angoramon', 'アンゴラモン', 'rookie', 'mystic', 'Vaccine', 'Beast', '#fef3c7', 'Petit Tornado', 'physical', 'howl', 'Spins rapidly to whip up a gentle whirlwind that sweeps rivals off balance.'],
  ['jellymon', 'Jellymon', 'ジェリーモン', 'rookie', 'mystic', 'Data', 'Mollusk', '#38bdf8', 'Bibi Thunder', 'electric', 'laser', 'Fires cheeky crackling arcs of bio-electricity straight from its tendrils!'],
  ['phascomon', 'Phascomon', 'ファスコモン', 'rookie', 'shadow', 'Virus', 'Mammal', '#64748b', 'Evil Snore', 'dark', 'howl', 'Releases a haunting dark soundwave that rattles enemies while half asleep.'],
  ['betelgammamon', 'BetelGammamon', 'ベテルガンマモン', 'champion', 'mystic', 'Virus', 'Dragon Man', '#ef4444', 'Sol Blow', 'fire', 'punch', 'Blazing solar punch that explodes on contact with incandescent heat!'],
  ['symbareangoramon', 'SymbareAngoramon', 'ジンバーアンゴラモン', 'champion', 'mystic', 'Vaccine', 'Beast Man', '#fbbf24', 'Land Breaker', 'physical', 'punch', 'Graceful spinning heel-drop crashing down like a shockwave!'],
  ['teslajellymon', 'TeslaJellymon', 'テスラジェリーモン', 'champion', 'mystic', 'Data', 'Mollusk', '#0ea5e9', 'Punish Jolt', 'electric', 'punch', 'High-voltage elastic uppercut discharging crackling blue lightning!'],
  ['gulusgammamon', 'GulusGammamon', 'グルスガンマモン', 'champion', 'shadow', 'Virus', 'Dragon Man', '#0f172a', 'Dead-End Skewer', 'dark', 'punch', 'Cold-blooded shadow spear thrust piercing straight through armor!'],
  ['kausgammamon', 'KausGammamon', 'カウスガンマモン', 'champion', 'mystic', 'Vaccine', 'Ceratopsian', '#38bdf8', 'Urda Impulse', 'electric', 'laser', 'Dives from the clouds trailing crackling blue high-speed plasma arcs!'],
  ['wezengammamon', 'WezenGammamon', 'ウェズンガンマモン', 'champion', 'mystic', 'Data', 'Ceratopsian', '#16a34a', 'Sedna Horn', 'fire', 'blast', 'Fires superheated heavy plasma shells from triple armored cannons!'],
  ['canoweissmon', 'Canoweissmon', 'カノヴァイスモン', 'ultimate', 'mystic', 'Vaccine', 'Sky Dragon', '#f8fafc', 'Gran Nova', 'fire', 'blast', 'Detonates a blinding miniature star of pure white-hot cosmic fire!'],
  ['lamortmon', 'Lamortmon', 'ラモールモン', 'ultimate', 'mystic', 'Vaccine', 'Beast', '#eab308', 'Goukon Fuu', 'physical', 'punch', 'Wild berserker flurry cleaving air with twin cursed broadswords!'],
  ['thetismon', 'Thetismon', 'テティスモン', 'ultimate', 'mystic', 'Data', 'Aquatic', '#06b6d4', 'Adde Wrecker', 'water', 'laser', 'Launches electrified deep-sea water spheres that short-circuit defenses!'],
  ['regulusmon', 'Regulusmon', 'レグルスモン', 'ultimate', 'shadow', 'Virus', 'Dark Dragon', '#4c1d95', 'Genocide Attack', 'dark', 'laser', 'Sweeps the battlefield with corrosive scarlet-black GRB energy beams!'],
  ['siriusmon', 'Siriusmon', 'シリウスモン', 'mega', 'mystic', 'Vaccine', 'Light Dragon', '#f59e0b', 'Cosmo Blade', 'holy', 'laser', 'Cleaves darkness with twin blazing star-plasma arm blades!'],
  ['diarbbitmon', 'Diarbbitmon', 'ディルビットモン', 'mega', 'mystic', 'Vaccine', 'Beast Knight', '#fbbf24', 'Caladbolg', 'physical', 'laser', 'Hurls gleaming golden phantom spears faster than the eye can follow!'],
  ['amphimon', 'Amphimon', 'アンフィモン', 'mega', 'mystic', 'Data', 'Aquatic', '#0284c7', 'Keraunos', 'electric', 'blast', 'Channels abyssal storm currents into a shattering hydro-thunder blast!'],
  ['arcturusmon', 'Arcturusmon', 'アルクトゥルスモン', 'mega', 'shadow', 'Virus', 'Dark Dragon', '#1e1b4b', 'Black Death Flare', 'dark', 'blast', 'Unleashes an apocalyptic star-eating sphere of dark stellar plasma!'],

  // === EGG 17: X-PROTOTYPE ROYAL ===
  ['dodomon', 'Dodomon', 'ドドモン', 'fresh', 'miracles', 'Free', 'Slime', '#6366f1', 'Little Iron Grain', 'physical', 'blast', 'Spits tiny metallic iron pebbles sparkling with prototype energy.'],
  ['dorimon', 'Dorimon', 'ドリモン', 'in-training', 'miracles', 'Free', 'Lesser', '#818cf8', 'Metal Drop', 'physical', 'blast', 'Launches a dense iron droplet straight at approaching challengers!'],
  ['dorumon', 'DORUmon', 'ドルモン', 'rookie', 'miracles', 'Data', 'Beast', '#7c3aed', 'Metal Cannon', 'fire', 'blast', 'Fires a heavy forged iron sphere straight from its jaws while charging!'],
  ['ryudamon', 'Ryudamon', 'リュウダモン', 'rookie', 'miracles', 'Vaccine', 'Beast', '#d97706', 'Iaijin', 'physical', 'punch', 'Leaps forward with a razor-sharp samurai draw-slash!'],
  ['hackmon', 'Hackmon', 'ハックモン', 'rookie', 'miracles', 'Data', 'Mini Dragon', '#e2e8f0', 'Fifth Rush', 'fire', 'punch', 'Rips relentlessly with fiery claws across rapid five-hit combos!'],
  ['monodramon', 'Monodramon', 'モノドラモン', 'rookie', 'miracles', 'Vaccine', 'Mini Dragon', '#4f46e5', 'Beat Knuckle', 'physical', 'punch', 'Rushes straight into close range delivering a blistering combo punch!'],
  ['dorugamon', 'DORUgamon', 'ドルガモン', 'champion', 'miracles', 'Data', 'Beast Dragon', '#6d28d9', 'Power Metal', 'fire', 'blast', 'Blasts a massive superheated Chrome Digizoid cannonball from midair!'],
  ['ginryumon', 'Ginryumon', 'ギンリュウモン', 'champion', 'miracles', 'Vaccine', 'Beast Dragon', '#f59e0b', 'Boujinken', 'physical', 'laser', 'Channels glowing warrior aura into a twin-blade aerial wave!'],
  ['coredramonblue', 'Coredramon (Blue)', 'コアドラモン(青)', 'champion', 'miracles', 'Vaccine', 'Dragon', '#0ea5e9', 'Blue Flare Breath', 'fire', 'blast', 'Engulfs enemies in searing sapphire dragonfire!'],
  ['deathxdorugamon', 'Death-X-DORUgamon', 'デクスドルガモン', 'champion', 'shadow', 'Virus', 'Undead', '#1e293b', 'Cannonball', 'dark', 'blast', 'Spits a decaying dark-metal orb radiating unstable DigiCore energy!'],
  ['doruguremon', 'DORUguremon', 'ドルグレモン', 'ultimate', 'miracles', 'Data', 'Beast Dragon', '#dc2626', 'Metal Meteor', 'fire', 'blast', 'Summons a crushing meteor storm of molten Chrome Digizoid!'],
  ['hisyaryumon', 'Hisyaryumon', 'ヒシャリュウモン', 'ultimate', 'miracles', 'Vaccine', 'Beast Dragon', '#eab308', 'Seiryujin', 'physical', 'laser', 'Slices across the sky with a radiant azure-gold dragon blade wave!'],
  ['saviorhackmon', 'SaviorHackmon', 'セイバーハックモン', 'ultimate', 'miracles', 'Data', 'Dragon Man', '#dc2626', 'Trident Saber', 'fire', 'laser', 'Flashes three blazing crimson saber arcs simultaneously!'],
  ['groundramon', 'Groundramon', 'グラウンドラモン', 'ultimate', 'earth', 'Virus', 'Ground Dragon', '#16a34a', 'Scrapless Claw', 'physical', 'punch', 'Crushes steel and mountain stone in monstrous subterranean jaws!'],
  ['alphamon', 'Alphamon', 'アルファモン', 'mega', 'miracles', 'Vaccine', 'Holy Knight', '#0f172a', 'Digitalize of Soul', 'holy', 'laser', 'Calls forth a legendary magic circle firing pure golden judgment beams!'],
  ['ouryumon', 'Ouryumon', 'オウリュウモン', 'mega', 'miracles', 'Vaccine', 'Beast Dragon', '#eab308', 'Eijuunou', 'physical', 'laser', 'Radiates blinding golden dragon-blade shockwaves cutting everything ahead!'],
  ['jesmon', 'Jesmon', 'ジエスモン', 'mega', 'miracles', 'Data', 'Holy Knight', '#ef4444', 'OS Generics', 'holy', 'laser', 'Rewrites combat laws alongside Atho, René & Por for unstoppable strikes!'],
  ['dorugoramon', 'DORUgoramon', 'ドルゴラモン', 'mega', 'shadow', 'Data', 'Beast Dragon', '#4f46e5', 'Brave Metal', 'fire', 'blast', 'Charges forward wreathed in apocalyptic metallic dragonfire!'],
  ['alphamonouryuken', 'Alphamon: Ouryuken', 'アルファモン:王竜剣', 'mega', 'miracles', 'Vaccine', 'Holy Knight', '#f59e0b', 'Kyukyoku Senjin Ouryuken', 'holy', 'laser', 'Swings the colossal golden blade of Ouryumon in a single blinding crescent!'],

  // === EGG 18: NIGHTMARE DEMONS ===
  ['kiimon', 'Kiimon', 'キーモン', 'fresh', 'shadow', 'Free', 'Slime', '#4c1d95', 'Acid Bubbles', 'dark', 'blast', 'Puffs out tiny shadowy violet bubbles to confuse nearby rivals.'],
  ['yaamon', 'Yaamon', 'ヤーモン', 'in-training', 'shadow', 'Free', 'Lesser', '#6d28d9', 'Rolling Black', 'dark', 'punch', 'Curls into a tiny dark puffball and bowls merrily into ankles!'],
  ['impmon', 'Impmon', 'インプモン', 'rookie', 'shadow', 'Virus', 'Evil', '#7c3aed', 'Badda Boom', 'dark', 'blast', 'Flings crackling twin orbs of dark-red fire with a cheeky grin!'],
  ['lucemon', 'Lucemon', 'ルーチェモン', 'rookie', 'light', 'Vaccine', 'Angel', '#fef08a', 'Grand Cross', 'holy', 'laser', 'Aligns ten glowing planets in a cruciform burst of radiant light!'],
  ['arkadimonchild', 'Arkadimon (Child)', 'アルカディモン(成長期)', 'rookie', 'shadow', 'Virus', 'Unidentified', '#9333ea', 'Soul Absorption', 'dark', 'laser', 'Fires predatory violet tendrils that siphon raw energy from targets!'],
  ['petitmamon', 'PetitMamon', 'プチマモン', 'rookie', 'shadow', 'Virus', 'Small Devil', '#a855f7', 'Dark Pulse', 'dark', 'blast', 'Triggers sneaky concentric shockwaves of eerie twilight shadow!'],
  ['wizarmon', 'Wizardmon', 'ウィザーモン', 'champion', 'mystic', 'Data', 'Wizard', '#3b82f6', 'Thunder Cloud', 'electric', 'laser', 'Summons a crackling storm cloud crashing high-voltage bolts down!'],
  ['icedevimon', 'IceDevimon', 'アイスデビモン', 'champion', 'shadow', 'Virus', 'Fallen Angel', '#38bdf8', 'Frozen Claw', 'ice', 'punch', 'Encases targets in solid crystalline frost with razor-cold talons!'],
  ['darklizamon', 'DarkLizamon', 'ダークリザモン', 'champion', 'shadow', 'Virus', 'Flame', '#1e293b', 'Dread Fire', 'fire', 'blast', 'Exhales silent pitch-black flames that burn deeper than magma!'],
  ['baalmon', 'Baalmon', 'バアルモン', 'ultimate', 'shadow', 'Free', 'Demon Man', '#991b1b', 'Kamiuchi', 'dark', 'laser', 'Unleashes razor-sharp crimson lightning summoned from ancient grimoires!'],
  ['astamon', 'Astamon', 'アスタモン', 'ultimate', 'shadow', 'Virus', 'Demon Man', '#475569', 'Hellfire', 'dark', 'blast', 'Fires a ruthless burst from its enchanted Oro Salmon machine gun!'],
  ['lucemonfalldown', 'Lucemon: Falldown', 'ルーチェモンFM', 'ultimate', 'shadow', 'Virus', 'Demon Lord', '#6d28d9', 'Paradise Lost', 'dark', 'punch', 'Drives rivals skyward and slams them down in a torrent of dark-holy fists!'],
  ['manticoremon', 'Manticoremon', 'マンティコアモン', 'ultimate', 'shadow', 'Virus', 'Demon Beast', '#dc2626', 'Acid Stinger', 'dark', 'punch', 'Strikes swiftly with a venomous crimson scorpion tail and iron fangs!'],
  ['beelzebumon', 'Beelzebumon', 'ベルゼブモン', 'mega', 'shadow', 'Virus', 'Demon Lord', '#1e1b4b', 'Double Impact', 'dark', 'blast', 'Rapid-fires devastating twin shots straight from the Berenjena shotguns!'],
  ['belphemonrage', 'Belphemon: Rage', 'ベルフェモンRM', 'mega', 'shadow', 'Virus', 'Demon Lord', '#7f1d1d', 'Gift of Darkness', 'dark', 'blast', 'Rends the earth with burning crimson claws engulfed in abyssal hellfire!'],
  ['beelzebumonblast', 'Beelzebumon: Blast', 'ベルゼブモンBM', 'mega', 'shadow', 'Virus', 'Demon Lord', '#10b981', 'Chaos Flare', 'dark', 'laser', 'Traces a glowing dark pentagram and fires a devastating emerald-black beam!'],
  ['lucemonsatan', 'Lucemon: Satan Mode', 'ルーチェモンSM', 'mega', 'shadow', 'Virus', 'God Man', '#312e81', 'Divine Atonement', 'dark', 'blast', 'Calls down apocalyptic twin beams of annihilation from the dark sphere Gehenna!'],

  // === EGG 19: TWIN CELESTIAL ===
  ['cocomon', 'Cocomon', 'チョコモン', 'fresh', 'light', 'Free', 'Slime', '#78350f', 'Acid Bubbles', 'dark', 'blast', 'Puffs out gentle dark bubbles from its single smiling horn.'],
  ['chocomon', 'Kokomon', 'チョコモン', 'in-training', 'light', 'Free', 'Lesser', '#92400e', 'Double Typhoon', 'dark', 'howl', 'Twirls its long ears whipping up a tiny playful swirl of wind!'],
  ['lopmon', 'Lopmon', 'ロップモン', 'rookie', 'light', 'Data', 'Beast', '#a16207', 'Blazing Ice', 'ice', 'blast', 'Exhales glittering shards of supercooled frost burning cold on impact!'],
  ['meicoochild', 'Meicoo Hatchling', 'メイクーモン(幼)', 'rookie', 'light', 'Unknown', 'Beast', '#f59e0b', 'X Scratch', 'physical', 'punch', 'Quick amber claw swipe gleaming with a faint golden X mark.'],
  ['bearmon', 'Bearmon', 'ベアモン', 'rookie', 'earth', 'Vaccine', 'Beast', '#3b82f6', 'Bear Fist', 'physical', 'punch', 'Steps forward and drives a crisp champion boxing hook straight ahead!'],
  ['elecmon', 'Elecmon', 'エレキモン', 'rookie', 'wind', 'Data', 'Mammal', '#ef4444', 'Sparkling Thunder', 'electric', 'laser', 'Crackles bright crimson-gold lightning sparks off nine fluffy tails!'],
  ['turuiemon', 'Turuiemon', 'トゥルイエモン', 'champion', 'light', 'Data', 'Beast Man', '#92400e', 'Gauntlet Claw', 'physical', 'punch', 'Spins razor-fast delivering blazing twin-tonfa martial strikes!'],
  ['meicoomon', 'Meicoomon', 'メイクーモン', 'champion', 'light', 'Unknown', 'Beast', '#f59e0b', 'X Claw', 'physical', 'punch', 'Carves a glowing golden X-slash through air with blinding agility!'],
  ['gryzmon', 'Grizzlymon', 'グリズモン', 'champion', 'earth', 'Vaccine', 'Beast', '#1d4ed8', 'Crescent Dawn', 'physical', 'punch', 'Rips straight through steel with a glowing crescent-shaped bear slash!'],
  ['blackgalgomon', 'BlackGargomon', 'ブラックガルゴモン', 'champion', 'shadow', 'Virus', 'Beast Man', '#1e293b', 'Gargo Laser', 'electric', 'blast', 'Unleashes rapid violet-gold plasma volleys from twin gatling arms!'],
  ['andiramondata', 'Antylamon (Data)', 'アンティラモン(データ)', 'ultimate', 'light', 'Data', 'Exalted Beast', '#92400e', 'Bunny Blades', 'holy', 'punch', 'Extends twin golden arm blades slicing targets in serene silence!'],
  ['meicrackmon', 'Meicrackmon', 'メイクラックモン', 'ultimate', 'light', 'Vaccine', 'Beast Man', '#fbbf24', 'Felt Made', 'holy', 'laser', 'Slashes radiant shockwave arcs with blazing golden feline energy!'],
  ['greatgryzmon', 'CalliGryzmon', 'グレートグリズモン', 'ultimate', 'earth', 'Vaccine', 'Beast', '#0284c7', 'Mega Crescent', 'ice', 'punch', 'Shatters boulders with a roaring frost-charged crescent swipe!'],
  ['andiramovirus', 'Antylamon (Virus)', 'アンティラモン(ウィルス)', 'ultimate', 'shadow', 'Virus', 'Exalted Beast', '#4c1d95', 'Asipattra', 'dark', 'punch', 'Transforms both arms into massive cursed axe-blades and cleaves furiously!'],
  ['meicrackmonvicious', 'Meicrackmon VM', 'メイクラックモンVM', 'ultimate', 'shadow', 'Virus', 'Beast Man', '#312e81', 'Berserk Thinking', 'dark', 'punch', 'Lunges wildly tearing dimensional rifts with ferocious dark claws!'],
  ['cherubimonvirtue', 'Cherubimon (Virtue)', 'ケルビモン(善)', 'mega', 'light', 'Vaccine', 'Cherub', '#f472b6', 'Heaven’s Judgment', 'holy', 'blast', 'Calls down towering radiant thunderbolts of sacred angelic wrath!'],
  ['rasielmon', 'Rasielmon', 'ラジエルモン', 'mega', 'light', 'Vaccine', 'Ophanim', '#fef08a', 'Knowledge Stream', 'holy', 'laser', 'Fires twin blazing golden beams guided by absolute celestial wisdom!'],
  ['callismon', 'Callismon', 'カリスモン', 'mega', 'earth', 'Virus', 'Beast Man', '#1e293b', 'Rodeo Bullet', 'fire', 'blast', 'Unleashes an explosive barrage of heavy twin shoulder artillery rounds!'],
  ['cherubimonvice', 'Cherubimon (Vice)', 'ケルビモン(悪)', 'mega', 'shadow', 'Virus', 'Cherub', '#6d28d9', 'Lightning Spear', 'dark', 'laser', 'Hurls jagged crimson-violet lightning spears straight out of storm clouds!'],
  ['raguelmon', 'Raguelmon', 'ラグエルモン', 'mega', 'shadow', 'Virus', 'Fallen Angel', '#4c1d95', 'Formidinis', 'dark', 'blast', 'Rips dark crimson energy spears across the arena with cold precision!'],

  // === EGG 20: ECLIPSE & FROSTFIRE ===
  ['hiyarimon', 'Hiyarimon', 'ヒヤリモン', 'in-training', 'hope', 'Free', 'Slime', '#7dd3fc', 'Snow Puff', 'ice', 'blast', 'Blows a chilly cloud of glittering ice powder at nearby foes.'],
  ['sunmon', 'Sunmon', 'サンモン', 'in-training', 'hope', 'Free', 'Flame', '#fbbf24', 'Star Light', 'fire', 'blast', 'Sprays sparkling golden fire flecks straight from its tiny corona!'],
  ['moonmon', 'Moonmon', 'ムーンモン', 'in-training', 'hope', 'Free', 'Slime', '#818cf8', 'Dark Drop', 'water', 'blast', 'Flicks cool silver-violet liquid drops shimmering like moonlight.'],
  ['coronamon', 'Coronamon', 'コロナモン', 'rookie', 'hope', 'Vaccine', 'Beast', '#f97316', 'Corona Flame', 'fire', 'blast', 'Hurls blazing golden fireballs charged with courageous solar energy!'],
  ['lunamon', 'Lunamon', 'ルナモン', 'rookie', 'hope', 'Data', 'Mammal', '#a855f7', 'Lunar Claw', 'water', 'punch', 'Leaps cleanly slashing cool moonlit energy arcs with glowing claws!'],
  ['blucomon', 'Blucomon', 'ブルコモン', 'rookie', 'hope', 'Data', 'Mini Dragon', '#38bdf8', 'Baby Hail', 'ice', 'blast', 'Shoots crisp sparkling icicle pellets chilling enemies on contact!'],
  ['vorvomon', 'Vorvomon', 'ヴォルボモン', 'rookie', 'hazard', 'Virus', 'Rock Dragon', '#ea580c', 'Petite Flame', 'fire', 'blast', 'Belches crackling volcanic embers forged deep inside magma chambers!'],
  ['firamon', 'Firamon', 'ファイラモン', 'champion', 'hope', 'Vaccine', 'Beast', '#f59e0b', 'Fira Bomb', 'fire', 'blast', 'Curls into a blazing sun-wheel and detonates dazzling solar fire!'],
  ['lekismon', 'Lekismon', 'レキスモン', 'champion', 'hope', 'Data', 'Beast Man', '#9333ea', 'Moon Night Bomb', 'ice', 'blast', 'Launches shimmering violet-silver spheres packed with hypnotic frost!'],
  ['paledramon', 'Paledramon', 'ペイルドラモン', 'champion', 'hope', 'Data', 'Ice Dragon', '#0ea5e9', 'Frost Claw', 'ice', 'punch', 'Swoops low slashing razor-hard sheets of gleaming glacier ice!'],
  ['lavorvomon', 'Lavorvomon', 'ラヴォルボモン', 'champion', 'hazard', 'Virus', 'Rock Dragon', '#c2410c', 'Wild Blast', 'fire', 'blast', 'Erupts molten slag boulders straight out of armored magma shoulders!'],
  ['flaremon', 'Flaremon', 'フレアモン', 'ultimate', 'hope', 'Vaccine', 'Beast Man', '#fb923c', 'Crimson Beast', 'fire', 'punch', 'Charges enveloped in roaring lion flames for a shattering uppercut!'],
  ['crescemon', 'Crescemon', 'クレセモン', 'ultimate', 'hope', 'Data', 'Demon Man', '#6366f1', 'Lunatic Dance', 'ice', 'laser', 'Spins silver crescent blades radiating enchanting moonlight shockwaves!'],
  ['cryspaledramon', 'CrysPaledramon', 'クリスペイルドラモン', 'ultimate', 'hope', 'Data', 'Ice Dragon', '#0284c7', 'Iceberg Fang', 'ice', 'laser', 'Fires piercing diamond-hard crystalline frost lances from twin wings!'],
  ['lavogaritamon', 'Lavogaritamon', 'ラヴォガリータモン', 'ultimate', 'hazard', 'Virus', 'Rock Dragon', '#991b1b', 'Volcanic Flare', 'fire', 'blast', 'Triggers devastating eruptions raining molten fire across the sky!'],
  ['hexeblaumon', 'Hexeblaumon', 'ヘクセブラウモン', 'mega', 'hope', 'Data', 'Ice Knight', '#38bdf8', 'Absolute Zero', 'ice', 'laser', 'Calls down an absolute-zero frost storm freezing everything in crystal!'],
  ['volcanicdramon', 'Volcanicdramon', 'ヴォルケニックドラモン', 'mega', 'hazard', 'Virus', 'Earth Dragon', '#dc2626', 'Volcanic Flare', 'fire', 'blast', 'Unleashes a planet-shaking sea of blazing volcanic magma waves!'],
  ['gracenovamon', 'GraceNovamon', 'グレイスノヴァモン', 'mega', 'hope', 'Vaccine', 'Galaxy', '#f59e0b', 'Calydon Arcus', 'holy', 'blast', 'Fires a blinding supernova arrow forged from Sun and Moon fused as one!'],
  ['metallicdramon', 'Metallicdramon', 'メタリックドラモン', 'mega', 'mech', 'Data', 'Sky Dragon', '#cbd5e1', 'Laser Cannon', 'electric', 'laser', 'Fires twin blinding silver orbital lasers from mach-speed altitude!'],
  ['jazamon', 'Jazamon', 'ジャザモン', 'rookie', 'mech', 'Data', 'Bird Dragon', '#94a3b8', 'Metal Feather', 'physical', 'laser', 'Shoots razor-sharp chrome blade feathers whistling through the wind!'],

  // === EGG 21: VITAL PULSE & BEAST ===
  ['dokimon', 'Dokimon', 'ドキモン', 'fresh', 'wind', 'Free', 'Slime', '#22c55e', 'Bubble Pop', 'electric', 'blast', 'Pops cheerful static-charged lime bubbles echoing its lively heartbeat!'],
  ['bibimon', 'Bibimon', 'ビビモン', 'in-training', 'wind', 'Free', 'Lesser', '#4ade80', 'Static Bubble', 'electric', 'blast', 'Sprays buzzing little spark bubbles that tingle on contact!'],
  ['pulsemon', 'Pulsemon', 'パルスモン', 'rookie', 'wind', 'Vaccine', 'Beast Man', '#22c55e', 'Elec Rush', 'electric', 'punch', 'Blasts forward like a bolt of emerald lightning with a rapid jab combo!'],
  ['herissmon', 'Herissmon', 'エリスモン', 'rookie', 'wind', 'Data', 'Mammal', '#f59e0b', 'Lightning Fur', 'electric', 'laser', 'Fires crackling golden spine needles whistling with static charge!'],
  ['gaomon', 'Gaomon', 'ガオモン', 'rookie', 'wind', 'Data', 'Beast', '#2563eb', 'Double Backhand', 'physical', 'punch', 'Whips crisp high-speed boxing backhands before darting right back out!'],
  ['funbeemon', 'Funbeemon', 'ファンビーモン', 'rookie', 'wind', 'Virus', 'Insect', '#eab308', 'Gear Stinger', 'physical', 'laser', 'Fires tiny spinning mechanical stingers straight in rapid succession!'],
  ['thunderballmon', 'Thunderballmon', 'サンダーボールモン', 'champion', 'wind', 'Data', 'Mutant', '#facc15', 'Thunder Ball', 'electric', 'blast', 'Hurls crackling 10-million-volt plasma spheres bouncing off the ground!'],
  ['filmon', 'Filmon', 'フィルモン', 'champion', 'wind', 'Data', 'Beast', '#eab308', 'Crimson Spine', 'electric', 'laser', 'Launches electrified golden-red spikes blazing forward like darts!'],
  ['gaogamon', 'Gaogamon', 'ガオガモン', 'champion', 'wind', 'Data', 'Beast', '#1d4ed8', 'Dash Double Claw', 'physical', 'punch', 'Lunges in a blur slicing two fierce crescent claw marks!'],
  ['waspmon', 'Waspmon', 'ワスプモン', 'champion', 'wind', 'Virus', 'Cyborg', '#f59e0b', 'Turbo Stinger', 'electric', 'laser', 'Blasts a concentrated high-speed electrical beam straight from its stinger!'],
  ['blackgaogamon', 'BlackGaogamon', 'ブラックガオガモン', 'champion', 'shadow', 'Virus', 'Beast', '#1e293b', 'Dark Spiral', 'dark', 'howl', 'Unleashes a shadowy tornado howl slicing rivals with violet wind!'],
  ['boutmon', 'Boutmon', 'バウトモン', 'ultimate', 'wind', 'Vaccine', 'Beast Man', '#16a34a', 'Thunder Fist', 'electric', 'punch', 'Delivers a blistering storm of crackling emerald martial-arts punches!'],
  ['shootmon', 'Shootmon', 'シュートモン', 'ultimate', 'wind', 'Virus', 'Machine', '#ea580c', 'Mega Spike', 'physical', 'blast', 'Volleys an explosive lightning-wrapped energy ball straight at opponents!'],
  ['machgaogamon', 'MachGaogamon', 'マッハガオガモン', 'ultimate', 'wind', 'Data', 'Cyborg', '#0284c7', 'Gaoga Tornado', 'physical', 'blast', 'Ignites back thrusters spinning a supersonic wind vortex around foes!'],
  ['cannonbeemon', 'CannonBeemon', 'キャノンビーモン', 'ultimate', 'wind', 'Virus', 'Cyborg', '#ca8a04', 'Nitro Stinger', 'fire', 'blast', 'Fires a thunderous salvo of heavy nitro-tipped aerial missiles!'],
  ['blackmachgaogamon', 'BlackMachGaogamon', 'ブラックマッハガオガモン', 'ultimate', 'shadow', 'Virus', 'Cyborg', '#0f172a', 'Winning Knuckle', 'dark', 'punch', 'Rockets through darkness delivering a devastating stealth jet uppercut!'],
  ['kazuchimon', 'Kazuchimon', 'カヅチモン', 'mega', 'wind', 'Vaccine', 'God Man', '#eab308', 'Kami no Tatsumaki', 'electric', 'laser', 'Calls down a towering lightning vortex channeling the wrath of storm gods!'],
  ['rasenmon', 'Rasenmon', 'ラセンモン', 'mega', 'wind', 'Data', 'Beast Man', '#f59e0b', 'Spiral Vanish', 'electric', 'blast', 'Unleashes a blinding golden helical beam obliterating shields on contact!'],
  ['rasenmonfury', 'Rasenmon: Fury Mode', 'ラセンモン(激昂)', 'mega', 'shadow', 'Virus', 'Beast Man', '#dc2626', 'Gyro Smash', 'dark', 'punch', 'Spins furiously in crimson fury smashing targets with a blazing drill!'],
  ['tigervespamon', 'TigerVespamon', 'タイガーヴェスパモン', 'mega', 'wind', 'Virus', 'Cyborg', '#facc15', 'Mach Stinger V', 'electric', 'laser', 'Strikes faster than light slicing twin glowing V-shaped stinger beams!'],

  // === EXPANDED 2D BRANCHING ALTERNATE EVOLUTIONS ===
  ['jesmonx', 'Jesmon X', 'ジエスモンX', 'mega', 'miracles', 'Data', 'Holy Knight', '#ef4444', 'Knights’ Intruder', 'holy', 'laser', 'Pierces through armor and barriers with a colossal blazing greatsword!'],
  ['impmonx', 'Impmon X', 'インプモンX', 'rookie', 'shadow', 'Virus', 'Evil', '#a855f7', 'Night of Blizzard', 'dark', 'blast', 'Flings icy violet orbs crackling with mischievous X-Antibody flame!'],
  ['wizarmonx', 'Wizardmon X', 'ウィザーモンX', 'champion', 'mystic', 'Data', 'Wizard', '#2563eb', 'Magic Game', 'electric', 'laser', 'Weaves dazzling arcane lightning circles confusing enemies before striking!'],
  ['arkadimonadult', 'Arkadimon (Adult)', 'アルカディモン(成熟期)', 'champion', 'shadow', 'Virus', 'Unidentified', '#7e22ce', 'Freeze Tentacle', 'dark', 'laser', 'Lashes razor-sharp crystalline tendrils draining enemy vitality instantly!'],
  ['arkadimonperfect', 'Arkadimon (Perfect)', 'アルカディモン(完全体)', 'ultimate', 'shadow', 'Virus', 'Unidentified', '#6b21a8', 'Dot Matrix', 'dark', 'laser', 'Unleashes sweeping violet waves breaking targets down into raw pixels!'],
  ['arkadimonultimate', 'Arkadimon (Ultimate)', 'アルカディモン(究極体)', 'mega', 'shadow', 'Virus', 'Unidentified', '#581c87', 'God Matrix', 'dark', 'blast', 'Fires a cataclysmic emerald-violet annihilation beam disintegrating defenses!'],
  ['belphemonsleep', 'Belphemon: Sleep', 'ベルフェモンSM', 'mega', 'shadow', 'Virus', 'Demon Lord', '#334155', 'Eternal Nightmare', 'dark', 'howl', 'Emits hypnotic midnight shockwaves dragging rivals into waking dread!'],
  ['beelzebumonx', 'Beelzebumon X', 'ベルゼブモンX', 'mega', 'shadow', 'Virus', 'Demon Lord', '#dc2626', 'Seventh Full Cluster', 'dark', 'blast', 'Conjures seven crimson demon-lord crests unleashing explosive dark fire!'],
  ['lucemonx', 'Lucemon X', 'ルーチェモンX', 'mega', 'light', 'Vaccine', 'Demon Lord', '#fde047', 'Seventh Divine Cruz', 'holy', 'laser', 'Rains down blinding golden cruciform beams radiating absolute judgment!'],
  ['lopmonx', 'Lopmon X', 'ロップモンX', 'rookie', 'light', 'Data', 'Beast', '#b45309', 'Tiny Twister', 'ice', 'howl', 'Spins crystalline frosted ears whipping up a brisk chilling spiral!'],
  ['elecmonviolet', 'Elecmon (Violet)', 'エレキモン(紫)', 'rookie', 'shadow', 'Virus', 'Mammal', '#9333ea', 'Thunder Strike', 'electric', 'laser', 'Cracks volatile violet voltage sparks surging from spiked tails!'],
  ['blacksaintgalgomon', 'BlackMegaGargomon', 'ブラックセントガルゴモン', 'mega', 'shadow', 'Virus', 'Machine', '#1e293b', 'Giant Bazooka', 'fire', 'blast', 'Detonates heavy dark-chrome twin missile pods across the battlefield!'],
  ['cherubimonvirtuex', 'Cherubimon (Virtue) X', 'ケルビモン(善)X', 'mega', 'light', 'Vaccine', 'Cherub', '#f9a8d4', 'Lightning Spear', 'holy', 'laser', 'Hurls dazzling radiant storm-lances purifying shadows on impact!'],
  ['cherubimonvicex', 'Cherubimon (Vice) X', 'ケルビモン(悪)X', 'mega', 'shadow', 'Virus', 'Cherub', '#7e22ce', 'Terminal Judgment', 'dark', 'blast', 'Calls down apocalyptic crimson-violet thunder across the entire arena!'],
  ['apollomonwhispered', 'Apollomon Whispered', 'アポロモン ウィスパード', 'mega', 'shadow', 'Virus', 'God Man', '#991b1b', 'Phoebus Blow', 'dark', 'punch', 'Drives a cursed black-flame solar fist shattering armor with dark heat!'],
  ['stiffilmon', 'Stefilmon', 'ステフィルモン', 'ultimate', 'wind', 'Data', 'Beast Man', '#ea580c', 'Vermilion Tempest', 'electric', 'punch', 'Blasts through defenses with blazing crimson-gold supersonic claw combos!'],
  ['miragegaogamon', 'MirageGaogamon', 'ミラージュガオガモン', 'mega', 'wind', 'Data', 'Beast Knight', '#0284c7', 'Double Crescent Mirage', 'ice', 'laser', 'Fires razor-sharp silver-blue crescent energy waves from twin gauntlets!'],
  ['miragegaogamonburst', 'MirageGaogamon: BM', 'ミラージュガオガモンBM', 'mega', 'wind', 'Data', 'Beast Knight', '#f59e0b', 'Final Mirage Burst', 'holy', 'blast', 'Channels planetary light through a golden morning-star mace burst!'],
];

export const CLASSIC_2D_SPECIES: Record<string, DigimonSpecies> = {};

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
] of RAW_CLASSIC_2D_SPECIES) {
  const s = computeSpeciesBaseStats({
    id,
    stage,
    crest,
    attribute,
    type,
    moveType,
  });
  CLASSIC_2D_SPECIES[id] = {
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

function link2DEvo(
  fromId: string,
  toId: string,
  requiredStage: DigimonStage,
  eggId: string,
  archetype?: EvolutionArchetype
) {
  const from = CLASSIC_2D_SPECIES[fromId];
  const to = CLASSIC_2D_SPECIES[toId];
  if (!from || !to) return;

  if (!from.eggIds!.includes(eggId)) from.eggIds!.push(eggId);
  if (!to.eggIds!.includes(eggId)) to.eggIds!.push(eggId);
  if (archetype && !to.archetype) to.archetype = archetype;

  if (from.nextEvolutions!.some((e) => e.speciesId === toId && e.archetype === archetype)) return;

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
    minTraining,
    minBattles,
  });
}

for (const egg of Object.values(CLASSIC_2D_EGG_MATRIX)) {
  link2DEvo(egg.baby1, egg.baby2, 'in-training', egg.eggId, 'data');

  const pushStage = (
    fromIds: string[],
    branch: typeof egg.rookie,
    targetStage: DigimonStage
  ): string[] => {
    const out: string[] = [];
    const pairs: Array<[EvolutionArchetype, string | undefined]> = [
      ['vaccine', branch.vaccine],
      ['vaccine', branch.vaccineAlt],
      ['data', branch.data],
      ['data', branch.dataAlt],
      ['virus', branch.virus],
      ['virus', branch.virusAlt],
      ['corrupted', branch.corrupted],
      ['corrupted', branch.corruptedAlt],
    ];
    for (const [, targetId] of pairs) {
      if (targetId && !out.includes(targetId)) out.push(targetId);
    }
    for (const fromId of fromIds) {
      for (const [arch, targetId] of pairs) {
        if (targetId) link2DEvo(fromId, targetId, targetStage, egg.eggId, arch);
      }
    }
    return out;
  };

  const rookies = pushStage([egg.baby2], egg.rookie, 'rookie');
  const champs = pushStage(rookies, egg.champion, 'champion');
  const ults = pushStage(champs, egg.ultimate, 'ultimate');
  pushStage(ults, egg.mega, 'mega');
}
