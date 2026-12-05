import { DigimonSpecies, DigimonStage } from '../types/digimon';

export interface StageBaselineStats {
  hp: number;
  mp: number;
  atk: number;
  def: number;
  spd: number;
  brains: number;
  pwr: number;
}

/**
 * Steep evolutionary stage hierarchy:
 * Mega begins roughly ~2.7x–3.0x stronger than Champion across all 6 stats,
 * while remaining reachable for lower stages through dedicated Gym / Pendulum training.
 */
export const STAGE_BASE_STAT_CURVE: Record<DigimonStage, StageBaselineStats> = {
  egg: { hp: 40, mp: 30, atk: 8, def: 8, spd: 8, brains: 8, pwr: 15 },
  fresh: { hp: 65, mp: 42, atk: 14, def: 12, spd: 14, brains: 12, pwr: 22 },
  'in-training': { hp: 115, mp: 62, atk: 28, def: 24, spd: 26, brains: 22, pwr: 38 },
  rookie: { hp: 200, mp: 92, atk: 54, def: 48, spd: 52, brains: 40, pwr: 72 },
  champion: { hp: 380, mp: 145, atk: 102, def: 94, spd: 90, brains: 78, pwr: 128 },
  ultimate: { hp: 680, mp: 220, atk: 178, def: 162, spd: 148, brains: 135, pwr: 198 },
  mega: { hp: 1120, mp: 320, atk: 275, def: 248, spd: 215, brains: 215, pwr: 285 },
};

interface StatMultiplierBias {
  hp: number;
  mp: number;
  atk: number;
  def: number;
  spd: number;
  brains: number;
}

// Iconic & archetype-defining species overrides so each Digimon feels authentic
const SPECIES_STAT_BIAS: Record<string, Partial<StatMultiplierBias>> = {
  // === Armored / Defense Specialists ===
  armadillomon: { hp: 1.16, mp: 0.88, atk: 0.86, def: 1.44, spd: 0.74, brains: 0.96 },
  ankiromon: { hp: 1.24, mp: 0.88, atk: 0.92, def: 1.46, spd: 0.72, brains: 0.95 },
  shakkoumon: { hp: 1.22, mp: 1.18, atk: 0.90, def: 1.42, spd: 0.78, brains: 1.24 },
  gotsumon: { hp: 1.15, mp: 0.82, atk: 0.98, def: 1.38, spd: 0.74, brains: 0.86 },
  icemon: { hp: 1.14, mp: 0.95, atk: 0.96, def: 1.36, spd: 0.78, brains: 0.92 },
  meteormon: { hp: 1.22, mp: 0.98, atk: 1.04, def: 1.38, spd: 0.76, brains: 0.94 },
  golemon: { hp: 1.26, mp: 0.80, atk: 1.06, def: 1.38, spd: 0.68, brains: 0.82 },
  monochromon: { hp: 1.22, mp: 0.84, atk: 1.06, def: 1.34, spd: 0.75, brains: 0.84 },
  triceramon: { hp: 1.24, mp: 0.84, atk: 1.14, def: 1.32, spd: 0.78, brains: 0.84 },
  tortomon: { hp: 1.18, mp: 0.85, atk: 0.92, def: 1.42, spd: 0.70, brains: 0.90 },
  ludomon: { hp: 1.12, mp: 0.90, atk: 0.88, def: 1.40, spd: 0.82, brains: 0.96 },
  tialudomon: { hp: 1.16, mp: 0.94, atk: 0.94, def: 1.40, spd: 0.84, brains: 1.00 },
  raijiludomon: { hp: 1.18, mp: 1.04, atk: 0.98, def: 1.42, spd: 0.88, brains: 1.06 },
  bryweludramon: { hp: 1.28, mp: 1.02, atk: 1.04, def: 1.48, spd: 0.80, brains: 1.04 },
  guardromon: { hp: 1.18, mp: 0.95, atk: 0.96, def: 1.34, spd: 0.76, brains: 1.05 },
  guardromongold: { hp: 1.18, mp: 1.02, atk: 0.98, def: 1.38, spd: 0.82, brains: 1.12 },
  tankmon: { hp: 1.22, mp: 0.90, atk: 1.12, def: 1.30, spd: 0.72, brains: 0.94 },
  tankdramon: { hp: 1.24, mp: 0.92, atk: 1.18, def: 1.28, spd: 0.76, brains: 0.96 },
  shellmon: { hp: 1.24, mp: 0.96, atk: 0.94, def: 1.34, spd: 0.70, brains: 0.92 },
  syakomon: { hp: 1.08, mp: 0.98, atk: 0.88, def: 1.30, spd: 0.82, brains: 0.98 },
  crabmon: { hp: 1.04, mp: 0.92, atk: 1.08, def: 1.24, spd: 0.88, brains: 0.92 },
  ebidramon: { hp: 1.12, mp: 0.92, atk: 1.12, def: 1.26, spd: 0.86, brains: 0.90 },
  zudomon: { hp: 1.22, mp: 0.96, atk: 1.16, def: 1.24, spd: 0.82, brains: 0.96 },
  vikemon: { hp: 1.26, mp: 0.98, atk: 1.18, def: 1.26, spd: 0.84, brains: 0.98 },
  magnamon: { hp: 1.22, mp: 1.12, atk: 1.14, def: 1.38, spd: 1.04, brains: 1.12 },
  hiandromon: { hp: 1.18, mp: 1.08, atk: 1.16, def: 1.28, spd: 0.94, brains: 1.18 },
  machinedramon: { hp: 1.28, mp: 1.04, atk: 1.24, def: 1.32, spd: 0.78, brains: 1.08 },
  mammothmon: { hp: 1.28, mp: 0.88, atk: 1.16, def: 1.22, spd: 0.76, brains: 0.88 },
  frigimon: { hp: 1.24, mp: 0.96, atk: 0.98, def: 1.24, spd: 0.78, brains: 0.98 },
  polarbearmon: { hp: 1.26, mp: 0.96, atk: 1.14, def: 1.22, spd: 0.80, brains: 0.94 },

  // === Fierce Strikers / Offense Specialists ===
  agumon: { hp: 1.04, mp: 0.90, atk: 1.18, def: 0.88, spd: 1.04, brains: 0.88 },
  blackagumon: { hp: 1.02, mp: 0.88, atk: 1.22, def: 0.86, spd: 1.06, brains: 0.86 },
  greymon: { hp: 1.16, mp: 0.88, atk: 1.24, def: 0.98, spd: 0.96, brains: 0.88 },
  metalgreymon: { hp: 1.18, mp: 0.96, atk: 1.26, def: 1.08, spd: 0.96, brains: 1.00 },
  wargreymon: { hp: 1.14, mp: 1.00, atk: 1.28, def: 1.08, spd: 1.12, brains: 1.02 },
  blackwargreymon: { hp: 1.14, mp: 0.98, atk: 1.32, def: 1.06, spd: 1.10, brains: 0.98 },
  guilmon: { hp: 1.06, mp: 0.88, atk: 1.22, def: 0.90, spd: 1.02, brains: 0.84 },
  blackguilmon: { hp: 1.06, mp: 0.88, atk: 1.25, def: 0.88, spd: 1.04, brains: 0.84 },
  growlmon: { hp: 1.18, mp: 0.86, atk: 1.28, def: 0.96, spd: 0.94, brains: 0.84 },
  growlmonorange: { hp: 1.16, mp: 0.90, atk: 1.24, def: 0.96, spd: 1.00, brains: 0.88 },
  wargrowlmon: { hp: 1.20, mp: 0.94, atk: 1.30, def: 1.04, spd: 0.94, brains: 0.94 },
  blackmegalogrowmon: { hp: 1.20, mp: 0.92, atk: 1.32, def: 1.02, spd: 0.96, brains: 0.92 },
  gallantmon: { hp: 1.14, mp: 1.10, atk: 1.26, def: 1.10, spd: 1.12, brains: 1.12 },
  chaosdukemon: { hp: 1.12, mp: 1.08, atk: 1.32, def: 1.04, spd: 1.12, brains: 1.06 },
  tyrannomon: { hp: 1.16, mp: 0.86, atk: 1.22, def: 0.98, spd: 0.94, brains: 0.84 },
  darktyrannomon: { hp: 1.16, mp: 0.86, atk: 1.26, def: 0.96, spd: 0.94, brains: 0.82 },
  tuskmon: { hp: 1.18, mp: 0.82, atk: 1.28, def: 1.02, spd: 0.86, brains: 0.80 },
  leomon: { hp: 1.10, mp: 0.92, atk: 1.24, def: 0.98, spd: 1.08, brains: 0.96 },
  madleomon: { hp: 1.08, mp: 0.88, atk: 1.28, def: 0.90, spd: 1.10, brains: 0.82 },
  heavyleomon: { hp: 1.26, mp: 0.94, atk: 1.24, def: 1.22, spd: 0.86, brains: 0.96 },
  flamedramon: { hp: 1.06, mp: 0.96, atk: 1.22, def: 0.96, spd: 1.18, brains: 0.96 },
  duramon: { hp: 1.06, mp: 0.96, atk: 1.28, def: 1.06, spd: 1.02, brains: 0.96 },
  durandamon: { hp: 1.08, mp: 1.04, atk: 1.32, def: 1.10, spd: 1.08, brains: 1.04 },
  shoutmon: { hp: 0.98, mp: 0.98, atk: 1.16, def: 0.86, spd: 1.16, brains: 0.92 },
  lavorvomon: { hp: 1.08, mp: 0.88, atk: 1.18, def: 1.08, spd: 0.92, brains: 0.86 },
  lavogaritamon: { hp: 1.12, mp: 0.90, atk: 1.22, def: 1.06, spd: 0.98, brains: 0.88 },
  kimeramon: { hp: 1.24, mp: 1.02, atk: 1.28, def: 1.04, spd: 1.02, brains: 0.94 },

  // === Speedsters & Precision Strikers ===
  gabumon: { hp: 0.98, mp: 1.02, atk: 1.04, def: 0.92, spd: 1.16, brains: 1.02 },
  psychemon: { hp: 0.96, mp: 1.04, atk: 1.06, def: 0.88, spd: 1.20, brains: 1.00 },
  garurumon: { hp: 1.02, mp: 1.00, atk: 1.12, def: 0.92, spd: 1.26, brains: 1.00 },
  weregarurumon: { hp: 0.98, mp: 0.98, atk: 1.18, def: 0.90, spd: 1.34, brains: 1.00 },
  metalgarurumon: { hp: 1.06, mp: 1.12, atk: 1.20, def: 1.02, spd: 1.32, brains: 1.10 },
  renamon: { hp: 0.90, mp: 1.14, atk: 1.08, def: 0.84, spd: 1.32, brains: 1.20 },
  kyubimon: { hp: 0.94, mp: 1.20, atk: 1.10, def: 0.86, spd: 1.28, brains: 1.24 },
  youkomon: { hp: 0.92, mp: 1.22, atk: 1.14, def: 0.84, spd: 1.28, brains: 1.22 },
  biyomon: { hp: 0.92, mp: 1.04, atk: 0.98, def: 0.84, spd: 1.24, brains: 1.04 },
  birdramon: { hp: 0.98, mp: 1.06, atk: 1.12, def: 0.86, spd: 1.24, brains: 1.00 },
  garudamon: { hp: 1.02, mp: 1.08, atk: 1.16, def: 0.92, spd: 1.26, brains: 1.06 },
  phoenixmon: { hp: 1.06, mp: 1.26, atk: 1.14, def: 0.94, spd: 1.28, brains: 1.24 },
  hawkmon: { hp: 0.94, mp: 0.98, atk: 1.04, def: 0.88, spd: 1.26, brains: 1.02 },
  aquilamon: { hp: 1.00, mp: 1.00, atk: 1.12, def: 0.90, spd: 1.28, brains: 1.00 },
  halsemon: { hp: 0.96, mp: 1.02, atk: 1.08, def: 0.90, spd: 1.34, brains: 1.04 },
  silphymon: { hp: 0.98, mp: 1.08, atk: 1.14, def: 0.90, spd: 1.30, brains: 1.08 },
  valkyrimon: { hp: 1.04, mp: 1.14, atk: 1.18, def: 0.96, spd: 1.30, brains: 1.16 },
  veemon: { hp: 1.00, mp: 0.94, atk: 1.12, def: 0.94, spd: 1.18, brains: 0.94 },
  exveemon: { hp: 1.04, mp: 1.00, atk: 1.18, def: 0.96, spd: 1.22, brains: 0.98 },
  wingdramon: { hp: 1.04, mp: 1.04, atk: 1.18, def: 0.94, spd: 1.32, brains: 1.02 },
  paildramon: { hp: 1.08, mp: 1.06, atk: 1.22, def: 0.98, spd: 1.22, brains: 1.04 },
  imperialdramondragonmode: { hp: 1.20, mp: 1.16, atk: 1.24, def: 1.12, spd: 1.20, brains: 1.14 },
  imperialdramonfightermode: { hp: 1.16, mp: 1.16, atk: 1.30, def: 1.10, spd: 1.24, brains: 1.16 },
  stingmon: { hp: 0.92, mp: 1.02, atk: 1.18, def: 0.88, spd: 1.34, brains: 1.08 },
  rapidmon: { hp: 0.98, mp: 1.12, atk: 1.18, def: 0.96, spd: 1.34, brains: 1.12 },
  fumamon: { hp: 0.92, mp: 1.08, atk: 1.18, def: 0.86, spd: 1.36, brains: 1.16 },
  murasamemon: { hp: 0.98, mp: 1.06, atk: 1.24, def: 0.90, spd: 1.30, brains: 1.08 },
  espimon: { hp: 0.88, mp: 1.10, atk: 0.94, def: 0.86, spd: 1.26, brains: 1.26 },
  hoverespimon: { hp: 0.90, mp: 1.14, atk: 0.98, def: 0.88, spd: 1.32, brains: 1.26 },
  machmon: { hp: 0.96, mp: 0.96, atk: 1.12, def: 0.92, spd: 1.38, brains: 0.96 },
  tobiumon: { hp: 0.92, mp: 1.00, atk: 1.04, def: 0.86, spd: 1.36, brains: 0.98 },
  slashangemon: { hp: 1.02, mp: 1.12, atk: 1.24, def: 1.04, spd: 1.28, brains: 1.16 },

  // === Tacticians / Scholars / Mages / Angels (High MP & Brains) ===
  patamon: { hp: 0.90, mp: 1.24, atk: 0.88, def: 0.86, spd: 1.12, brains: 1.26 },
  tsukaimon: { hp: 0.88, mp: 1.24, atk: 0.92, def: 0.84, spd: 1.12, brains: 1.22 },
  angemon: { hp: 0.98, mp: 1.28, atk: 1.08, def: 0.92, spd: 1.12, brains: 1.30 },
  magnaangemon: { hp: 1.02, mp: 1.34, atk: 1.14, def: 0.96, spd: 1.14, brains: 1.34 },
  seraphimon: { hp: 1.10, mp: 1.38, atk: 1.20, def: 1.06, spd: 1.12, brains: 1.38 },
  pegasusmon: { hp: 0.98, mp: 1.22, atk: 1.04, def: 0.94, spd: 1.24, brains: 1.24 },
  salamon: { hp: 0.92, mp: 1.18, atk: 0.86, def: 0.90, spd: 1.06, brains: 1.20 },
  gatomon: { hp: 0.94, mp: 1.18, atk: 1.04, def: 0.92, spd: 1.22, brains: 1.22 },
  nefertimon: { hp: 0.98, mp: 1.24, atk: 1.04, def: 0.96, spd: 1.18, brains: 1.24 },
  angewomon: { hp: 1.00, mp: 1.32, atk: 1.12, def: 0.94, spd: 1.20, brains: 1.32 },
  magnadramon: { hp: 1.16, mp: 1.32, atk: 1.16, def: 1.08, spd: 1.14, brains: 1.30 },
  tentomon: { hp: 0.94, mp: 1.18, atk: 0.92, def: 1.04, spd: 1.02, brains: 1.32 },
  kabuterimon: { hp: 1.08, mp: 1.14, atk: 1.10, def: 1.14, spd: 1.02, brains: 1.20 },
  megakabuterimon: { hp: 1.16, mp: 1.16, atk: 1.16, def: 1.22, spd: 0.98, brains: 1.22 },
  herculeskabuterimon: { hp: 1.18, mp: 1.20, atk: 1.24, def: 1.24, spd: 1.08, brains: 1.24 },
  taomon: { hp: 0.96, mp: 1.34, atk: 1.04, def: 0.92, spd: 1.14, brains: 1.38 },
  doumon: { hp: 0.94, mp: 1.34, atk: 1.08, def: 0.88, spd: 1.14, brains: 1.36 },
  sakuyamon: { hp: 1.02, mp: 1.38, atk: 1.12, def: 0.96, spd: 1.22, brains: 1.40 },
  kuzuhamon: { hp: 1.00, mp: 1.38, atk: 1.16, def: 0.92, spd: 1.22, brains: 1.38 },
  dianamon: { hp: 1.00, mp: 1.36, atk: 1.16, def: 0.96, spd: 1.22, brains: 1.34 },
  apollomon: { hp: 1.14, mp: 1.22, atk: 1.28, def: 1.06, spd: 1.12, brains: 1.18 },
  minervamon: { hp: 1.02, mp: 1.14, atk: 1.26, def: 0.96, spd: 1.24, brains: 1.14 },
  datamon: { hp: 0.90, mp: 1.32, atk: 0.98, def: 0.94, spd: 0.98, brains: 1.42 },
  clockmon: { hp: 0.98, mp: 1.24, atk: 0.98, def: 1.08, spd: 0.94, brains: 1.30 },
  myotismon: { hp: 1.08, mp: 1.28, atk: 1.18, def: 0.98, spd: 1.12, brains: 1.28 },
  malomyotismon: { hp: 1.18, mp: 1.34, atk: 1.26, def: 1.06, spd: 1.08, brains: 1.32 },
  piedmon: { hp: 1.02, mp: 1.32, atk: 1.22, def: 0.92, spd: 1.26, brains: 1.36 },
  diablomon: { hp: 1.08, mp: 1.28, atk: 1.28, def: 0.94, spd: 1.28, brains: 1.30 },
  apocalymon: { hp: 1.26, mp: 1.38, atk: 1.26, def: 1.12, spd: 1.00, brains: 1.34 },
  piximon: { hp: 0.88, mp: 1.28, atk: 1.04, def: 0.88, spd: 1.28, brains: 1.30 },
  sistermonciel: { hp: 0.94, mp: 1.20, atk: 1.06, def: 0.90, spd: 1.22, brains: 1.20 },
  sistermonnoir: { hp: 0.94, mp: 1.18, atk: 1.12, def: 0.88, spd: 1.22, brains: 1.16 },
  devimon: { hp: 1.02, mp: 1.18, atk: 1.18, def: 0.92, spd: 1.12, brains: 1.18 },
  ladydevimon: { hp: 1.00, mp: 1.26, atk: 1.18, def: 0.90, spd: 1.20, brains: 1.24 },

  // === Balanced / Plant / Sea / Filth ===
  terriermon: { hp: 0.96, mp: 1.08, atk: 1.00, def: 0.92, spd: 1.18, brains: 1.06 },
  gargomon: { hp: 1.08, mp: 1.02, atk: 1.14, def: 1.04, spd: 1.06, brains: 0.98 },
  megagargomon: { hp: 1.26, mp: 1.08, atk: 1.20, def: 1.24, spd: 0.88, brains: 1.08 },
  gomamon: { hp: 1.08, mp: 1.06, atk: 0.96, def: 1.06, spd: 1.00, brains: 1.04 },
  ikkakumon: { hp: 1.18, mp: 1.00, atk: 1.10, def: 1.12, spd: 0.88, brains: 0.96 },
  palmon: { hp: 0.96, mp: 1.14, atk: 0.94, def: 0.94, spd: 1.02, brains: 1.12 },
  togemon: { hp: 1.16, mp: 0.96, atk: 1.12, def: 1.12, spd: 0.88, brains: 0.94 },
  lillymon: { hp: 0.94, mp: 1.28, atk: 1.04, def: 0.90, spd: 1.22, brains: 1.24 },
  rosemon: { hp: 1.00, mp: 1.30, atk: 1.16, def: 0.94, spd: 1.22, brains: 1.24 },
  numemon: { hp: 1.14, mp: 0.88, atk: 0.82, def: 1.04, spd: 0.84, brains: 0.84 },
  raremon: { hp: 1.24, mp: 0.86, atk: 0.96, def: 1.18, spd: 0.72, brains: 0.78 },
  garbagemon: { hp: 1.12, mp: 0.98, atk: 1.02, def: 1.14, spd: 0.86, brains: 1.04 },
  sakumon: { hp: 0.94, mp: 0.96, atk: 1.16, def: 1.08, spd: 1.08, brains: 0.92 },
  chibomon: { hp: 1.04, mp: 1.04, atk: 1.08, def: 0.94, spd: 1.18, brains: 1.02 },
};

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicJitter(id: string, salt: string, span = 0.045): number {
  const h = hashString(`${id}:${salt}`);
  const norm = (h % 1000) / 999; // 0..1
  return 1 + (norm * 2 - 1) * span;
}

export function computeSpeciesBaseStats(params: {
  id: string;
  stage: DigimonStage;
  crest: DigimonSpecies['crest'];
  attribute: DigimonSpecies['attribute'];
  type: string;
  moveType: DigimonSpecies['signatureMove']['type'];
}): {
  baseHp: number;
  baseMp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  baseBrains: number;
  basePwr: number;
} {
  const stageBase = STAGE_BASE_STAT_CURVE[params.stage] || STAGE_BASE_STAT_CURVE.rookie;
  const typeLower = params.type.toLowerCase();
  const idLower = params.id.toLowerCase();

  // Start from neutral 1.0 multipliers, then layer type/crest/attribute archetype modifiers
  const mult: StatMultiplierBias = {
    hp: 1.0,
    mp: 1.0,
    atk: 1.0,
    def: 1.0,
    spd: 1.0,
    brains: 1.0,
  };

  if (/armor|mineral|ankylosaur|mollusk|crustacean|machine|shell/.test(typeLower)) {
    mult.hp += 0.14;
    mult.def += 0.24;
    mult.spd -= 0.16;
  } else if (/dragon|dinosaur|reptile|demon|beast man/.test(typeLower)) {
    mult.hp += 0.08;
    mult.atk += 0.16;
  } else if (/bird|avian|fairy|wind|sky/.test(typeLower)) {
    mult.spd += 0.20;
    mult.mp += 0.10;
    mult.def -= 0.08;
  } else if (/angel|archangel|seraph|wizard|god man|ghost|witch|mystic/.test(typeLower)) {
    mult.mp += 0.24;
    mult.brains += 0.26;
    mult.def -= 0.06;
  } else if (/insect|cyborg|android/.test(typeLower)) {
    mult.def += 0.12;
    mult.brains += 0.16;
  } else if (/plant|seed|bulb|vegetation/.test(typeLower)) {
    mult.mp += 0.14;
    mult.hp += 0.06;
    mult.brains += 0.10;
  } else if (/sea|aquatic|amphibian/.test(typeLower)) {
    mult.hp += 0.10;
    mult.def += 0.08;
    mult.mp += 0.06;
  }

  // Crest & move flavor tweaks
  if (params.crest === 'earth' || params.crest === 'reliability') {
    mult.def += 0.08;
    mult.hp += 0.05;
  } else if (params.crest === 'courage' || params.crest === 'hazard') {
    mult.atk += 0.08;
  } else if (params.crest === 'wind' || params.crest === 'love' || params.crest === 'friendship') {
    mult.spd += 0.08;
  } else if (params.crest === 'hope' || params.crest === 'light' || params.crest === 'mystic' || params.crest === 'knowledge') {
    mult.mp += 0.08;
    mult.brains += 0.10;
  }

  if (params.attribute === 'Vaccine') {
    mult.def += 0.03;
    mult.brains += 0.03;
  } else if (params.attribute === 'Virus') {
    mult.atk += 0.05;
    mult.spd += 0.02;
  } else if (params.attribute === 'Data') {
    mult.mp += 0.04;
    mult.spd += 0.03;
  }

  // Apply explicit curated overrides when defined
  const explicit = SPECIES_STAT_BIAS[idLower];
  if (explicit) {
    if (explicit.hp !== undefined) mult.hp = explicit.hp;
    if (explicit.mp !== undefined) mult.mp = explicit.mp;
    if (explicit.atk !== undefined) mult.atk = explicit.atk;
    if (explicit.def !== undefined) mult.def = explicit.def;
    if (explicit.spd !== undefined) mult.spd = explicit.spd;
    if (explicit.brains !== undefined) mult.brains = explicit.brains;
  } else {
    // Unique subtle per-species fingerprint so no two Digimon have identical base stats
    mult.hp *= deterministicJitter(idLower, 'hp', 0.05);
    mult.mp *= deterministicJitter(idLower, 'mp', 0.05);
    mult.atk *= deterministicJitter(idLower, 'atk', 0.05);
    mult.def *= deterministicJitter(idLower, 'def', 0.05);
    mult.spd *= deterministicJitter(idLower, 'spd', 0.05);
    mult.brains *= deterministicJitter(idLower, 'brains', 0.05);
  }

  const baseHp = Math.max(20, Math.round(stageBase.hp * mult.hp));
  const baseMp = Math.max(20, Math.round(stageBase.mp * mult.mp));
  const baseAtk = Math.max(6, Math.round(stageBase.atk * mult.atk));
  const baseDef = Math.max(6, Math.round(stageBase.def * mult.def));
  const baseSpd = Math.max(6, Math.round(stageBase.spd * mult.spd));
  const baseBrains = Math.max(6, Math.round(stageBase.brains * mult.brains));
  const basePwr = Math.max(
    12,
    Math.round(stageBase.pwr * (0.94 + ((mult.atk + mult.brains * 0.6) / 1.6 - 1) * 0.35))
  );

  return {
    baseHp,
    baseMp,
    baseAtk,
    baseDef,
    baseSpd,
    baseBrains,
    basePwr,
  };
}
