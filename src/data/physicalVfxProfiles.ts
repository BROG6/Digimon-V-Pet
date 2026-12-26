export type PhysicalVfxKind = 'slash' | 'hit' | 'thrust';

export type PhysicalVfxColor =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'teal'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'dark'
  | 'white'
  | 'brown';

export interface PhysicalVfxProfile {
  kind: PhysicalVfxKind;
  color: PhysicalVfxColor;
}

export interface ResolvedPhysicalVfxAsset {
  file: string;
  tintFilter?: string;
  colorHex: string;
  glowHex: string;
  kind: PhysicalVfxKind;
  color: PhysicalVfxColor;
}

export const PHYSICAL_COLOR_PALETTE: Record<
  PhysicalVfxColor,
  { colorHex: string; glowHex: string }
> = {
  red: { colorHex: '#f87171', glowHex: '#dc2626' },
  orange: { colorHex: '#fb923c', glowHex: '#ea580c' },
  yellow: { colorHex: '#fde047', glowHex: '#eab308' },
  green: { colorHex: '#4ade80', glowHex: '#16a34a' },
  teal: { colorHex: '#2dd4bf', glowHex: '#0d9488' },
  blue: { colorHex: '#60a5fa', glowHex: '#2563eb' },
  purple: { colorHex: '#c084fc', glowHex: '#7e22ce' },
  pink: { colorHex: '#f472b6', glowHex: '#db2777' },
  dark: { colorHex: '#94a3b8', glowHex: '#4c1d95' },
  white: { colorHex: '#e2e8f0', glowHex: '#94a3b8' },
  brown: { colorHex: '#d97706', glowHex: '#92400e' },
};

const SLASH_SHEET_BY_COLOR: Record<
  PhysicalVfxColor,
  { file: string; tintFilter?: string }
> = {
  // Fx_Battle_Slash_A_Normal.webp is vibrant red + bright yellow sparks
  red: { file: 'Fx_Battle_Slash_A_Normal.webp' },
  orange: {
    file: 'Fx_Battle_Slash_A_Normal.webp',
    tintFilter: 'hue-rotate(24deg) saturate(1.15)',
  },
  yellow: {
    file: 'Fx_Battle_Slash_A_Normal.webp',
    tintFilter: 'hue-rotate(46deg) saturate(1.25) brightness(1.12)',
  },
  brown: {
    file: 'Fx_Battle_Slash_A_Normal.webp',
    tintFilter: 'hue-rotate(22deg) saturate(0.72) brightness(0.78)',
  },
  pink: {
    file: 'Fx_Battle_Slash_A_Normal.webp',
    tintFilter: 'hue-rotate(-34deg) saturate(1.15) brightness(1.08)',
  },
  // Fx_Battle_Slash_A_Green.webp is pure green
  green: { file: 'Fx_Battle_Slash_A_Green.webp' },
  // Fx_Battle_Slash_A_Blue.webp is vivid blue/cyan
  blue: { file: 'Fx_Battle_Slash_A_Blue.webp' },
  teal: {
    file: 'Fx_Battle_Slash_A_Blue.webp',
    tintFilter: 'hue-rotate(-40deg) saturate(1.05)',
  },
  purple: {
    file: 'Fx_Battle_Slash_A_Blue.webp',
    tintFilter: 'hue-rotate(58deg) saturate(1.15)',
  },
  white: {
    file: 'Fx_Battle_Slash_A_Blue.webp',
    tintFilter: 'saturate(0.28) brightness(1.24)',
  },
  // Fx_Battle_Slash_A_Dark.webp is black-cored dark crimson
  dark: { file: 'Fx_Battle_Slash_A_Dark.webp' },
};

const HIT_SHEET_BY_COLOR: Record<
  PhysicalVfxColor,
  { file: string; tintFilter?: string }
> = {
  // Fx_Battle_Hit_A_Normal.webp is yellow/gold
  yellow: { file: 'Fx_Battle_Hit_A_Normal.webp' },
  orange: {
    file: 'Fx_Battle_Hit_A_Normal.webp',
    tintFilter: 'hue-rotate(-24deg) saturate(1.35)',
  },
  red: {
    file: 'Fx_Battle_Hit_A_Normal.webp',
    tintFilter: 'hue-rotate(-46deg) saturate(1.5) brightness(0.95)',
  },
  brown: {
    file: 'Fx_Battle_Hit_A_Normal.webp',
    tintFilter: 'hue-rotate(-20deg) saturate(0.82) brightness(0.78)',
  },
  green: {
    file: 'Fx_Battle_Hit_A_Normal.webp',
    tintFilter: 'hue-rotate(68deg) saturate(1.25) brightness(0.96)',
  },
  pink: {
    file: 'Fx_Battle_Hit_A_Normal.webp',
    tintFilter: 'hue-rotate(-82deg) saturate(1.35) brightness(1.06)',
  },
  // Fx_Battle_Hit_A_Blue.webp is bright cyan/blue
  blue: { file: 'Fx_Battle_Hit_A_Blue.webp' },
  teal: {
    file: 'Fx_Battle_Hit_A_Blue.webp',
    tintFilter: 'hue-rotate(-22deg) saturate(1.1)',
  },
  purple: {
    file: 'Fx_Battle_Hit_A_Blue.webp',
    tintFilter: 'hue-rotate(68deg) saturate(1.15)',
  },
  white: {
    file: 'Fx_Battle_Hit_A_Blue.webp',
    tintFilter: 'saturate(0.22) brightness(1.24)',
  },
  // Fx_Battle_Hit_A_Dark.webp is black + dark purple
  dark: { file: 'Fx_Battle_Hit_A_Dark.webp' },
};

const THRUST_SHEET_BY_COLOR: Record<
  PhysicalVfxColor,
  { file: string; tintFilter?: string }
> = {
  // Fx_Battle_Thrust_A_Normal.webp is gold rays + cyan ring
  yellow: { file: 'Fx_Battle_Thrust_A_Normal.webp' },
  orange: {
    file: 'Fx_Battle_Thrust_A_Normal.webp',
    tintFilter: 'hue-rotate(-26deg) saturate(1.35)',
  },
  red: {
    file: 'Fx_Battle_Thrust_A_Normal.webp',
    tintFilter: 'hue-rotate(-48deg) saturate(1.45) brightness(0.95)',
  },
  brown: {
    file: 'Fx_Battle_Thrust_A_Normal.webp',
    tintFilter: 'hue-rotate(-22deg) saturate(0.8) brightness(0.78)',
  },
  green: {
    file: 'Fx_Battle_Thrust_A_Normal.webp',
    tintFilter: 'hue-rotate(68deg) saturate(1.25)',
  },
  pink: {
    file: 'Fx_Battle_Thrust_A_Normal.webp',
    tintFilter: 'hue-rotate(-82deg) saturate(1.35) brightness(1.06)',
  },
  // Fx_Battle_Thrust_A_Blue.webp is blue rays + gold ring
  blue: { file: 'Fx_Battle_Thrust_A_Blue.webp' },
  teal: {
    file: 'Fx_Battle_Thrust_A_Blue.webp',
    tintFilter: 'hue-rotate(-24deg) saturate(1.1)',
  },
  purple: {
    file: 'Fx_Battle_Thrust_A_Blue.webp',
    tintFilter: 'hue-rotate(68deg) saturate(1.15)',
  },
  white: {
    file: 'Fx_Battle_Thrust_A_Blue.webp',
    tintFilter: 'saturate(0.26) brightness(1.24)',
  },
  // Fx_Battle_Thrust_A_Dark.webp is dark navy/black rays + crimson ring
  dark: { file: 'Fx_Battle_Thrust_A_Dark.webp' },
};

/**
 * Explicit physical-attack VFX assignment for every non-egg Digimon species:
 * - Digimon with claws/talons/pincers -> 'slash' (Fx_Battle_Slash_A_*)
 * - Digimon without claws -> 'hit' (Fx_Battle_Hit_A_*) or 'thrust' (Fx_Battle_Thrust_A_*)
 * - Color is matched to each Digimon's actual visual palette (accounting for CSS recolors).
 */
export const PHYSICAL_VFX_BY_SPECIES: Record<string, PhysicalVfxProfile> = {
  // === Fresh / Baby I ===
  botamon: { kind: 'hit', color: 'dark' },
  punimon: { kind: 'thrust', color: 'red' },
  nyokimon: { kind: 'hit', color: 'green' },
  pabumon: { kind: 'hit', color: 'green' },
  yuramon: { kind: 'hit', color: 'green' },
  pichimon: { kind: 'hit', color: 'blue' },
  poyomon: { kind: 'hit', color: 'white' },
  yukimibotamon: { kind: 'hit', color: 'white' },
  chibomon: { kind: 'hit', color: 'blue' },
  leafmon: { kind: 'hit', color: 'green' },
  pururumon: { kind: 'hit', color: 'pink' },
  tsubumon: { kind: 'hit', color: 'yellow' },
  jyarimon: { kind: 'hit', color: 'red' },
  zerimon: { kind: 'hit', color: 'teal' },
  relemon: { kind: 'hit', color: 'yellow' },
  kuramon: { kind: 'hit', color: 'purple' },
  putimon: { kind: 'hit', color: 'yellow' },
  pupumon: { kind: 'hit', color: 'blue' },
  puwamon: { kind: 'hit', color: 'pink' },
  sakumon: { kind: 'thrust', color: 'yellow' },
  choromon: { kind: 'hit', color: 'white' },
  cotsucomon: { kind: 'hit', color: 'brown' },

  // === In-Training / Baby II ===
  koromon: { kind: 'hit', color: 'pink' },
  tsunomon: { kind: 'thrust', color: 'orange' },
  yokomon: { kind: 'hit', color: 'pink' },
  motimon: { kind: 'hit', color: 'pink' },
  tanemon: { kind: 'hit', color: 'green' },
  bukamon: { kind: 'hit', color: 'blue' },
  tokomon: { kind: 'hit', color: 'white' },
  nyaromon: { kind: 'hit', color: 'yellow' },
  demiveemon: { kind: 'thrust', color: 'blue' },
  minomon: { kind: 'hit', color: 'green' },
  poromon: { kind: 'hit', color: 'pink' },
  upamon: { kind: 'hit', color: 'yellow' },
  gigimon: { kind: 'thrust', color: 'red' },
  gummymon: { kind: 'hit', color: 'green' },
  viximon: { kind: 'hit', color: 'yellow' },
  tsumemon: { kind: 'slash', color: 'purple' },
  pagumon: { kind: 'hit', color: 'dark' },
  demimeramon: { kind: 'hit', color: 'orange' },
  cupimon: { kind: 'hit', color: 'pink' },
  budmon: { kind: 'thrust', color: 'green' },
  kakkinmon: { kind: 'thrust', color: 'yellow' },
  missimon: { kind: 'thrust', color: 'white' },
  pinamon: { kind: 'thrust', color: 'orange' },
  sakuttomon: { kind: 'thrust', color: 'yellow' },
  tumblemon: { kind: 'hit', color: 'brown' },

  // === Egg 01 / Courage & Dragon / Fire ===
  agumon: { kind: 'slash', color: 'orange' },
  blackagumon: { kind: 'slash', color: 'dark' },
  guilmon: { kind: 'slash', color: 'red' },
  blackguilmon: { kind: 'slash', color: 'dark' },
  shoutmon: { kind: 'slash', color: 'red' },
  greymon: { kind: 'slash', color: 'orange' },
  tyrannomon: { kind: 'slash', color: 'red' },
  darktyrannomon: { kind: 'slash', color: 'dark' },
  growlmon: { kind: 'slash', color: 'red' },
  growlmonorange: { kind: 'slash', color: 'orange' },
  flarerizamon: { kind: 'slash', color: 'orange' },
  flamedramon: { kind: 'slash', color: 'red' },
  metalgreymon: { kind: 'slash', color: 'orange' },
  wargrowlmon: { kind: 'slash', color: 'red' },
  blackmegalogrowmon: { kind: 'slash', color: 'dark' },
  wingdramon: { kind: 'slash', color: 'blue' },
  megadramon: { kind: 'slash', color: 'red' },
  gigadramon: { kind: 'slash', color: 'purple' },
  bluemeramon: { kind: 'hit', color: 'blue' },
  meramon: { kind: 'hit', color: 'orange' },
  candlemon: { kind: 'hit', color: 'orange' },
  wargreymon: { kind: 'slash', color: 'yellow' },
  blackwargreymon: { kind: 'slash', color: 'dark' },
  gallantmon: { kind: 'thrust', color: 'red' },
  chaosdukemon: { kind: 'thrust', color: 'dark' },
  duramon: { kind: 'thrust', color: 'yellow' },
  durandamon: { kind: 'thrust', color: 'yellow' },
  hiandromon: { kind: 'hit', color: 'dark' },
  heavyleomon: { kind: 'hit', color: 'yellow' },
  lavorvomon: { kind: 'slash', color: 'orange' },
  lavogaritamon: { kind: 'slash', color: 'red' },
  jazardmon: { kind: 'slash', color: 'red' },
  jazarichmon: { kind: 'slash', color: 'red' },
  bryweludramon: { kind: 'slash', color: 'red' },

  // === Egg 02 / Friendship & Beast / Frost ===
  gabumon: { kind: 'slash', color: 'blue' },
  psychemon: { kind: 'slash', color: 'pink' },
  gazimon: { kind: 'slash', color: 'purple' },
  terriermon: { kind: 'hit', color: 'green' },
  garurumon: { kind: 'slash', color: 'blue' },
  gargomon: { kind: 'hit', color: 'green' },
  leomon: { kind: 'slash', color: 'orange' },
  madleomon: { kind: 'slash', color: 'dark' },
  mojyamon: { kind: 'hit', color: 'white' },
  frigimon: { kind: 'hit', color: 'white' },
  icemon: { kind: 'hit', color: 'blue' },
  weregarurumon: { kind: 'slash', color: 'blue' },
  rapidmon: { kind: 'hit', color: 'green' },
  kyukimon: { kind: 'slash', color: 'purple' },
  polarbearmon: { kind: 'slash', color: 'white' },
  loaderliomon: { kind: 'slash', color: 'yellow' },
  mammothmon: { kind: 'thrust', color: 'brown' },
  metalgarurumon: { kind: 'slash', color: 'blue' },
  megagargomon: { kind: 'hit', color: 'green' },
  skadimon: { kind: 'thrust', color: 'blue' },

  // === Egg 03 / Love & Avian / Wind ===
  biyomon: { kind: 'hit', color: 'pink' },
  hawkmon: { kind: 'slash', color: 'red' },
  ghostmon: { kind: 'hit', color: 'blue' },
  demidevilmon: { kind: 'slash', color: 'purple' },
  birdramon: { kind: 'slash', color: 'red' },
  aquilamon: { kind: 'slash', color: 'red' },
  saberdramon: { kind: 'slash', color: 'dark' },
  kokatorimon: { kind: 'slash', color: 'yellow' },
  akatorimon: { kind: 'slash', color: 'red' },
  halsemon: { kind: 'slash', color: 'orange' },
  kiwimon: { kind: 'thrust', color: 'green' },
  chiropmon: { kind: 'slash', color: 'purple' },
  garudamon: { kind: 'slash', color: 'red' },
  silphymon: { kind: 'slash', color: 'pink' },
  hippogryphonmon: { kind: 'slash', color: 'yellow' },
  parrotmon: { kind: 'slash', color: 'teal' },
  piximon: { kind: 'thrust', color: 'pink' },
  phoenixmon: { kind: 'slash', color: 'yellow' },
  valkyrimon: { kind: 'thrust', color: 'blue' },
  apollomon: { kind: 'hit', color: 'orange' },
  minervamon: { kind: 'thrust', color: 'yellow' },

  // === Egg 04 / Knowledge & Insect / Cyborg ===
  tentomon: { kind: 'slash', color: 'red' },
  wormmon: { kind: 'hit', color: 'green' },
  kodokugumon: { kind: 'slash', color: 'purple' },
  kokuwamon: { kind: 'slash', color: 'blue' },
  kokabuterimon: { kind: 'slash', color: 'blue' },
  kabuterimon: { kind: 'slash', color: 'blue' },
  stingmon: { kind: 'thrust', color: 'green' },
  kuwagamon: { kind: 'slash', color: 'red' },
  flymon: { kind: 'slash', color: 'purple' },
  dokugumon: { kind: 'slash', color: 'purple' },
  mekanorimon: { kind: 'thrust', color: 'dark' },
  digmon: { kind: 'thrust', color: 'yellow' },
  roachmon: { kind: 'hit', color: 'brown' },
  hicommandramon: { kind: 'slash', color: 'green' },
  machmon: { kind: 'thrust', color: 'red' },
  megakabuterimon: { kind: 'slash', color: 'red' },
  dinobeemon: { kind: 'slash', color: 'green' },
  okuwamon: { kind: 'slash', color: 'red' },
  tankdramon: { kind: 'thrust', color: 'white' },
  herculeskabuterimon: { kind: 'slash', color: 'yellow' },

  // === Egg 05 / Sincerity & Plant / Mystic ===
  palmon: { kind: 'slash', color: 'green' },
  renamon: { kind: 'slash', color: 'yellow' },
  lalamon: { kind: 'hit', color: 'pink' },
  mushroomon: { kind: 'hit', color: 'purple' },
  togemon: { kind: 'hit', color: 'green' },
  kyubimon: { kind: 'slash', color: 'orange' },
  youkomon: { kind: 'slash', color: 'purple' },
  woodmon: { kind: 'slash', color: 'brown' },
  redvegiemon: { kind: 'slash', color: 'red' },
  sunflowmon: { kind: 'hit', color: 'yellow' },
  petermon: { kind: 'thrust', color: 'green' },
  lillymon: { kind: 'hit', color: 'pink' },
  taomon: { kind: 'thrust', color: 'yellow' },
  doumon: { kind: 'thrust', color: 'purple' },
  lilamon: { kind: 'hit', color: 'purple' },
  cherrymon: { kind: 'hit', color: 'green' },
  pumpkinmon: { kind: 'hit', color: 'orange' },
  digitamamon: { kind: 'hit', color: 'green' },
  rosemon: { kind: 'thrust', color: 'red' },
  sakuyamon: { kind: 'thrust', color: 'yellow' },
  kuzuhamon: { kind: 'thrust', color: 'purple' },
  puppetmon: { kind: 'hit', color: 'brown' },
  hydramon: { kind: 'thrust', color: 'green' },

  // === Egg 06 / Reliability & Aquatic ===
  gomamon: { kind: 'slash', color: 'white' },
  armadillomon: { kind: 'slash', color: 'yellow' },
  otamamon: { kind: 'hit', color: 'blue' },
  syakomon: { kind: 'hit', color: 'purple' },
  crabmon: { kind: 'slash', color: 'red' },
  sangomon: { kind: 'hit', color: 'pink' },
  gizamon: { kind: 'slash', color: 'teal' },
  ikkakumon: { kind: 'slash', color: 'white' },
  ankiromon: { kind: 'slash', color: 'yellow' },
  seadramon: { kind: 'thrust', color: 'blue' },
  shellmon: { kind: 'hit', color: 'pink' },
  octmon: { kind: 'hit', color: 'red' },
  gesomon: { kind: 'hit', color: 'blue' },
  ebidramon: { kind: 'slash', color: 'red' },
  gekomon: { kind: 'hit', color: 'red' },
  tobiumon: { kind: 'thrust', color: 'blue' },
  tortomon: { kind: 'slash', color: 'green' },
  zudomon: { kind: 'slash', color: 'blue' },
  shakkoumon: { kind: 'hit', color: 'white' },
  megaseadramon: { kind: 'thrust', color: 'red' },
  divermon: { kind: 'thrust', color: 'blue' },
  marinbullmon: { kind: 'thrust', color: 'blue' },
  scorpiomon: { kind: 'slash', color: 'blue' },
  shogungekomon: { kind: 'hit', color: 'red' },
  vikemon: { kind: 'slash', color: 'white' },
  slashangemon: { kind: 'thrust', color: 'white' },
  metalseadramon: { kind: 'thrust', color: 'yellow' },

  // === Egg 07 / Hope & Angel / Dark ===
  patamon: { kind: 'hit', color: 'orange' },
  tsukaimon: { kind: 'hit', color: 'purple' },
  angemon: { kind: 'thrust', color: 'yellow' },
  aegiomon: { kind: 'hit', color: 'orange' },
  devimon: { kind: 'slash', color: 'dark' },
  devidramon: { kind: 'slash', color: 'dark' },
  bakemon: { kind: 'slash', color: 'white' },
  vilemon: { kind: 'slash', color: 'purple' },
  pegasusmon: { kind: 'thrust', color: 'yellow' },
  unimon: { kind: 'thrust', color: 'white' },
  starmon: { kind: 'hit', color: 'yellow' },
  magnaangemon: { kind: 'thrust', color: 'purple' },
  aegiochusmon: { kind: 'hit', color: 'yellow' },
  myotismon: { kind: 'hit', color: 'red' },
  phantomon: { kind: 'thrust', color: 'red' },
  knightmon: { kind: 'thrust', color: 'white' },
  seraphimon: { kind: 'thrust', color: 'yellow' },
  malomyotismon: { kind: 'slash', color: 'red' },
  piedmon: { kind: 'thrust', color: 'purple' },

  // === Egg 08 / Light & Feline / Shadow Knight ===
  salamon: { kind: 'hit', color: 'yellow' },
  pristimon: { kind: 'slash', color: 'orange' },
  dracmon: { kind: 'slash', color: 'purple' },
  sistermonciel: { kind: 'thrust', color: 'blue' },
  gatomon: { kind: 'slash', color: 'white' },
  mikemon: { kind: 'slash', color: 'orange' },
  sistermonnoir: { kind: 'hit', color: 'dark' },
  blacktailmon: { kind: 'slash', color: 'dark' },
  nefertimon: { kind: 'slash', color: 'yellow' },
  atratusmon: { kind: 'slash', color: 'dark' },
  angewomon: { kind: 'thrust', color: 'pink' },
  hudiemon: { kind: 'hit', color: 'teal' },
  ladydevimon: { kind: 'slash', color: 'dark' },
  murasamemon: { kind: 'slash', color: 'blue' },
  monzaemon: { kind: 'hit', color: 'yellow' },
  warumonzaemon: { kind: 'slash', color: 'dark' },
  porcupamon: { kind: 'slash', color: 'purple' },
  magnadramon: { kind: 'slash', color: 'pink' },
  dianamon: { kind: 'thrust', color: 'blue' },

  // === Egg 09 / Miracles & Ancient Dragon / Royal Knights ===
  veemon: { kind: 'slash', color: 'blue' },
  exveemon: { kind: 'slash', color: 'blue' },
  zubamon: { kind: 'slash', color: 'yellow' },
  zubaeagermon: { kind: 'slash', color: 'yellow' },
  magnamon: { kind: 'thrust', color: 'yellow' },
  gladimon: { kind: 'thrust', color: 'white' },
  paildramon: { kind: 'slash', color: 'blue' },
  imperialdramondragonmode: { kind: 'slash', color: 'blue' },
  imperialdramonfightermode: { kind: 'thrust', color: 'blue' },
  alphamon: { kind: 'thrust', color: 'yellow' },

  // === Egg 10-14 / Shadow Cyber, Earth, Hazard, Mech, Filth ===
  keramon: { kind: 'slash', color: 'blue' },
  infermon: { kind: 'slash', color: 'purple' },
  diablomon: { kind: 'slash', color: 'purple' },
  armageddemon: { kind: 'slash', color: 'dark' },
  apocalymon: { kind: 'slash', color: 'dark' },
  espimon: { kind: 'hit', color: 'blue' },
  hoverespimon: { kind: 'thrust', color: 'blue' },
  hagurumon: { kind: 'hit', color: 'purple' },
  solarmon: { kind: 'hit', color: 'orange' },
  guardromon: { kind: 'hit', color: 'brown' },
  guardromongold: { kind: 'hit', color: 'yellow' },
  clockmon: { kind: 'hit', color: 'yellow' },
  tankmon: { kind: 'hit', color: 'green' },
  datamon: { kind: 'hit', color: 'yellow' },
  andromon: { kind: 'thrust', color: 'white' },
  machinedramon: { kind: 'slash', color: 'white' },
  skullknightmon: { kind: 'thrust', color: 'dark' },
  fumamon: { kind: 'thrust', color: 'blue' },
  oboromon: { kind: 'thrust', color: 'purple' },
  troopmon: { kind: 'hit', color: 'dark' },
  gotsumon: { kind: 'hit', color: 'brown' },
  golemon: { kind: 'hit', color: 'brown' },
  meteormon: { kind: 'hit', color: 'white' },
  ludomon: { kind: 'hit', color: 'blue' },
  tialudomon: { kind: 'thrust', color: 'blue' },
  raijiludomon: { kind: 'thrust', color: 'yellow' },
  yakiimon: { kind: 'hit', color: 'brown' },
  jagamon: { kind: 'hit', color: 'brown' },
  monochromon: { kind: 'thrust', color: 'white' },
  triceramon: { kind: 'thrust', color: 'brown' },
  gekkomon: { kind: 'hit', color: 'green' },
  tuskmon: { kind: 'slash', color: 'green' },
  kimeramon: { kind: 'slash', color: 'purple' },
  numemon: { kind: 'hit', color: 'green' },
  raremon: { kind: 'hit', color: 'green' },
  garbagemon: { kind: 'hit', color: 'green' },
  etemon: { kind: 'hit', color: 'orange' },

  // Classic 2D-Exclusive Lines: Egg 16 (Ghost Trio)
  curimon: { kind: 'hit', color: 'red' },
  gammamon: { kind: 'slash', color: 'red' },
  angoramon: { kind: 'hit', color: 'yellow' },
  jellymon: { kind: 'hit', color: 'blue' },
  phascomon: { kind: 'slash', color: 'dark' },
  betelgammamon: { kind: 'hit', color: 'red' },
  symbareangoramon: { kind: 'hit', color: 'yellow' },
  teslajellymon: { kind: 'hit', color: 'blue' },
  gulusgammamon: { kind: 'thrust', color: 'dark' },
  kausgammamon: { kind: 'slash', color: 'blue' },
  wezengammamon: { kind: 'hit', color: 'green' },
  canoweissmon: { kind: 'slash', color: 'white' },
  lamortmon: { kind: 'slash', color: 'yellow' },
  thetismon: { kind: 'hit', color: 'teal' },
  regulusmon: { kind: 'slash', color: 'purple' },
  siriusmon: { kind: 'slash', color: 'yellow' },
  diarbbitmon: { kind: 'thrust', color: 'yellow' },
  amphimon: { kind: 'hit', color: 'blue' },
  arcturusmon: { kind: 'slash', color: 'dark' },

  // Egg 17 (X-Prototype Royal)
  dodomon: { kind: 'hit', color: 'purple' },
  dorimon: { kind: 'hit', color: 'purple' },
  dorumon: { kind: 'slash', color: 'purple' },
  ryudamon: { kind: 'slash', color: 'orange' },
  hackmon: { kind: 'slash', color: 'white' },
  monodramon: { kind: 'hit', color: 'purple' },
  dorugamon: { kind: 'slash', color: 'purple' },
  ginryumon: { kind: 'slash', color: 'yellow' },
  coredramonblue: { kind: 'slash', color: 'blue' },
  deathxdorugamon: { kind: 'slash', color: 'dark' },
  doruguremon: { kind: 'slash', color: 'red' },
  hisyaryumon: { kind: 'slash', color: 'yellow' },
  saviorhackmon: { kind: 'slash', color: 'red' },
  groundramon: { kind: 'slash', color: 'green' },
  ouryumon: { kind: 'slash', color: 'yellow' },
  jesmon: { kind: 'thrust', color: 'red' },
  dorugoramon: { kind: 'slash', color: 'purple' },
  alphamonouryuken: { kind: 'slash', color: 'yellow' },

  // Egg 18 (Nightmare Demons)
  kiimon: { kind: 'hit', color: 'purple' },
  yaamon: { kind: 'hit', color: 'purple' },
  impmon: { kind: 'hit', color: 'purple' },
  lucemon: { kind: 'hit', color: 'yellow' },
  arkadimonchild: { kind: 'slash', color: 'purple' },
  petitmamon: { kind: 'slash', color: 'purple' },
  wizarmon: { kind: 'hit', color: 'blue' },
  icedevimon: { kind: 'slash', color: 'blue' },
  darklizamon: { kind: 'slash', color: 'dark' },
  baalmon: { kind: 'thrust', color: 'red' },
  astamon: { kind: 'hit', color: 'dark' },
  lucemonfalldown: { kind: 'hit', color: 'purple' },
  manticoremon: { kind: 'thrust', color: 'red' },
  beelzebumon: { kind: 'hit', color: 'dark' },
  belphemonrage: { kind: 'slash', color: 'red' },
  beelzebumonblast: { kind: 'hit', color: 'green' },
  lucemonsatan: { kind: 'slash', color: 'dark' },

  // Egg 19 (Twin Celestial)
  cocomon: { kind: 'hit', color: 'brown' },
  chocomon: { kind: 'hit', color: 'brown' },
  lopmon: { kind: 'hit', color: 'blue' },
  meicoochild: { kind: 'slash', color: 'orange' },
  bearmon: { kind: 'hit', color: 'blue' },
  elecmon: { kind: 'slash', color: 'red' },
  turuiemon: { kind: 'hit', color: 'brown' },
  meicoomon: { kind: 'slash', color: 'orange' },
  gryzmon: { kind: 'slash', color: 'blue' },
  blackgalgomon: { kind: 'hit', color: 'dark' },
  andiramondata: { kind: 'slash', color: 'yellow' },
  meicrackmon: { kind: 'slash', color: 'yellow' },
  greatgryzmon: { kind: 'slash', color: 'blue' },
  andiramovirus: { kind: 'slash', color: 'purple' },
  meicrackmonvicious: { kind: 'slash', color: 'dark' },
  cherubimonvirtue: { kind: 'hit', color: 'pink' },
  rasielmon: { kind: 'slash', color: 'yellow' },
  callismon: { kind: 'hit', color: 'dark' },
  cherubimonvice: { kind: 'thrust', color: 'purple' },
  raguelmon: { kind: 'slash', color: 'dark' },

  // Egg 20 (Eclipse & Frostfire)
  hiyarimon: { kind: 'hit', color: 'blue' },
  sunmon: { kind: 'hit', color: 'yellow' },
  moonmon: { kind: 'hit', color: 'purple' },
  coronamon: { kind: 'hit', color: 'orange' },
  lunamon: { kind: 'slash', color: 'purple' },
  blucomon: { kind: 'slash', color: 'blue' },
  vorvomon: { kind: 'slash', color: 'orange' },
  firamon: { kind: 'slash', color: 'orange' },
  lekismon: { kind: 'hit', color: 'purple' },
  paledramon: { kind: 'slash', color: 'blue' },
  flaremon: { kind: 'hit', color: 'orange' },
  crescemon: { kind: 'slash', color: 'blue' },
  cryspaledramon: { kind: 'slash', color: 'blue' },
  hexeblaumon: { kind: 'slash', color: 'blue' },
  volcanicdramon: { kind: 'hit', color: 'red' },
  gracenovamon: { kind: 'thrust', color: 'yellow' },
  metallicdramon: { kind: 'slash', color: 'white' },
  jazamon: { kind: 'slash', color: 'white' },

  // Egg 21 (Vital Pulse & Beast)
  dokimon: { kind: 'hit', color: 'green' },
  bibimon: { kind: 'hit', color: 'green' },
  pulsemon: { kind: 'hit', color: 'green' },
  herissmon: { kind: 'thrust', color: 'orange' },
  gaomon: { kind: 'hit', color: 'blue' },
  funbeemon: { kind: 'thrust', color: 'yellow' },
  thunderballmon: { kind: 'hit', color: 'yellow' },
  filmon: { kind: 'thrust', color: 'orange' },
  gaogamon: { kind: 'slash', color: 'blue' },
  waspmon: { kind: 'thrust', color: 'yellow' },
  blackgaogamon: { kind: 'slash', color: 'dark' },
  boutmon: { kind: 'hit', color: 'green' },
  shootmon: { kind: 'hit', color: 'orange' },
  machgaogamon: { kind: 'hit', color: 'blue' },
  cannonbeemon: { kind: 'thrust', color: 'yellow' },
  blackmachgaogamon: { kind: 'hit', color: 'dark' },
  kazuchimon: { kind: 'slash', color: 'yellow' },
  rasenmon: { kind: 'thrust', color: 'orange' },
  rasenmonfury: { kind: 'thrust', color: 'red' },
  tigervespamon: { kind: 'thrust', color: 'yellow' },
  jesmonx: { kind: 'thrust', color: 'red' },
  impmonx: { kind: 'hit', color: 'purple' },
  wizarmonx: { kind: 'hit', color: 'blue' },
  arkadimonadult: { kind: 'slash', color: 'purple' },
  arkadimonperfect: { kind: 'slash', color: 'purple' },
  arkadimonultimate: { kind: 'slash', color: 'purple' },
  belphemonsleep: { kind: 'hit', color: 'dark' },
  beelzebumonx: { kind: 'hit', color: 'red' },
  lucemonx: { kind: 'thrust', color: 'yellow' },
  lopmonx: { kind: 'hit', color: 'brown' },
  elecmonviolet: { kind: 'slash', color: 'purple' },
  blacksaintgalgomon: { kind: 'hit', color: 'dark' },
  cherubimonvirtuex: { kind: 'thrust', color: 'pink' },
  cherubimonvicex: { kind: 'thrust', color: 'purple' },
  apollomonwhispered: { kind: 'hit', color: 'red' },
  stiffilmon: { kind: 'slash', color: 'orange' },
  miragegaogamon: { kind: 'slash', color: 'blue' },
  miragegaogamonburst: { kind: 'hit', color: 'yellow' },
};

function inferColorFromHex(hex?: string): PhysicalVfxColor {
  if (!hex) return 'red';
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 'red';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (max < 0.28) return 'dark';
  if (d < 0.14) return max > 0.72 ? 'white' : 'dark';
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = Math.round(h * 60);
  if (h < 0) h += 360;

  if (h < 15 || h >= 345) return 'red';
  if (h < 38) return max < 0.55 ? 'brown' : 'orange';
  if (h < 68) return 'yellow';
  if (h < 155) return 'green';
  if (h < 190) return 'teal';
  if (h < 252) return 'blue';
  if (h < 305) return 'purple';
  return 'pink';
}

export function normalizeSpeciesKey(speciesId?: string): string {
  return (speciesId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function hasClawPhysicalVfx(speciesId?: string): boolean {
  const key = normalizeSpeciesKey(speciesId);
  return PHYSICAL_VFX_BY_SPECIES[key]?.kind === 'slash';
}

export function getPhysicalVfxForSpecies(
  speciesId?: string,
  fallbackColorHex?: string
): ResolvedPhysicalVfxAsset {
  const key = normalizeSpeciesKey(speciesId);
  const profile: PhysicalVfxProfile = PHYSICAL_VFX_BY_SPECIES[key] ?? {
    kind: 'hit',
    color: inferColorFromHex(fallbackColorHex),
  };

  const sheetTable =
    profile.kind === 'slash'
      ? SLASH_SHEET_BY_COLOR
      : profile.kind === 'thrust'
      ? THRUST_SHEET_BY_COLOR
      : HIT_SHEET_BY_COLOR;

  const picked = sheetTable[profile.color] || sheetTable.red || HIT_SHEET_BY_COLOR.yellow;
  const palette = PHYSICAL_COLOR_PALETTE[profile.color];

  return {
    file: picked.file,
    tintFilter: picked.tintFilter,
    colorHex: palette.colorHex,
    glowHex: palette.glowHex,
    kind: profile.kind,
    color: profile.color,
  };
}
