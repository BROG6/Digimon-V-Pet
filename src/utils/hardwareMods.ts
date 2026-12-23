import { HardwareModId, PetState } from '../types/digimon';

export interface HardwareModLevelCost {
  level: 1 | 2 | 3;
  shards: number;
  cores: number;
  bits: number;
  summary: string;
}

export interface HardwareModSpec {
  id: HardwareModId;
  name: string;
  tagline: string;
  description: string;
  accentClass: string;
  borderClass: string;
  badgeClass: string;
  levels: [HardwareModLevelCost, HardwareModLevelCost, HardwareModLevelCost];
}

export const HARDWARE_MOD_SPECS: HardwareModSpec[] = [
  {
    id: 'battle_scanner',
    name: 'Battle Radar Scanner',
    tagline: 'Enemy Intent & Crit Telemetry',
    description:
      'Reveals opponent SPD/DEF edge & elemental weakness in battle, plus enemy tactical readiness & bonus Crit Chance.',
    accentClass: 'text-cyan-300',
    borderClass: 'border-cyan-500/45',
    badgeClass: 'bg-cyan-950/80 border-cyan-500/50 text-cyan-200',
    levels: [
      { level: 1, shards: 16, cores: 1, bits: 1400, summary: 'Enemy Stats & Weakness · +3% Crit' },
      { level: 2, shards: 32, cores: 2, bits: 3200, summary: '+ AI Intent Warning · +6% Crit' },
      { level: 3, shards: 55, cores: 4, bits: 6500, summary: 'Full Tactical Readout · +10% Crit' },
    ],
  },
  {
    id: 'vitality_coil',
    name: 'Vitality Recovery Coil',
    tagline: 'Passive HP & Energy Regen',
    description:
      'Amplifies natural HP and Energy recovery rate while caring for or resting your partner inside the Digivice.',
    accentClass: 'text-emerald-300',
    borderClass: 'border-emerald-500/45',
    badgeClass: 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200',
    levels: [
      { level: 1, shards: 15, cores: 0, bits: 1200, summary: '+20% Passive HP & Energy Regen' },
      { level: 2, shards: 30, cores: 2, bits: 2800, summary: '+40% Passive HP & Energy Regen' },
      { level: 3, shards: 50, cores: 4, bits: 5800, summary: '+60% Passive HP & Energy Regen' },
    ],
  },
  {
    id: 'lucky_extractor',
    name: 'Lucky Data Extractor',
    tagline: 'Bonus Bits & Shard Drops',
    description:
      'Extracts extra Digi-Bits and harvests bonus Data Shards whenever your partner wins an arena or dungeon battle.',
    accentClass: 'text-amber-300',
    borderClass: 'border-amber-500/45',
    badgeClass: 'bg-amber-950/80 border-amber-500/50 text-amber-200',
    levels: [
      { level: 1, shards: 18, cores: 1, bits: 1600, summary: '+6% Battle Bits · 15% Shard Drop' },
      { level: 2, shards: 36, cores: 2, bits: 3600, summary: '+12% Battle Bits · 30% Shard Drop' },
      { level: 3, shards: 60, cores: 4, bits: 7200, summary: '+18% Battle Bits · 45% Shard Drop' },
    ],
  },
  {
    id: 'training_overdrive',
    name: 'Training Overdrive Amp',
    tagline: 'Dojo Stat & EXP Booster',
    description:
      'Boosts stat yields across Gym, Pendulum, and Rhythm drills while amplifying Battle EXP earned per victory.',
    accentClass: 'text-violet-300',
    borderClass: 'border-violet-500/45',
    badgeClass: 'bg-violet-950/80 border-violet-500/50 text-violet-200',
    levels: [
      { level: 1, shards: 18, cores: 1, bits: 1500, summary: '+6% Training Stats · +8% Battle EXP' },
      { level: 2, shards: 35, cores: 2, bits: 3400, summary: '+12% Training Stats · +16% Battle EXP' },
      { level: 3, shards: 58, cores: 4, bits: 6800, summary: '+18% Training Stats · +24% Battle EXP' },
    ],
  },
];

export const HARDWARE_MOD_MAP: Record<HardwareModId, HardwareModSpec> = Object.fromEntries(
  HARDWARE_MOD_SPECS.map((m) => [m.id, m])
) as Record<HardwareModId, HardwareModSpec>;

export function getHardwareModLevel(
  pet?: Pick<PetState, 'companionSystems'>,
  modId?: HardwareModId
): number {
  if (!modId) return 0;
  const raw = pet?.companionSystems?.hardwareMods?.[modId] ?? 0;
  return Math.max(0, Math.min(3, Math.round(raw)));
}

export interface HardwareModBonuses {
  scannerLevel: number;
  vitalityLevel: number;
  extractorLevel: number;
  trainingLevel: number;
  critBonus: number;
  regenMult: number;
  bitsMult: number;
  shardDropChance: number;
  trainingMult: number;
  expMult: number;
  totalModLevels: number;
}

export function getHardwareModBonuses(
  pet?: Pick<PetState, 'companionSystems'>
): HardwareModBonuses {
  const scannerLevel = getHardwareModLevel(pet, 'battle_scanner');
  const vitalityLevel = getHardwareModLevel(pet, 'vitality_coil');
  const extractorLevel = getHardwareModLevel(pet, 'lucky_extractor');
  const trainingLevel = getHardwareModLevel(pet, 'training_overdrive');

  const critTable = [0, 0.03, 0.06, 0.1];
  const regenTable = [1, 1.2, 1.4, 1.6];
  const bitsTable = [1, 1.06, 1.12, 1.18];
  const shardTable = [0, 0.15, 0.3, 0.45];
  const trainTable = [1, 1.06, 1.12, 1.18];
  const expTable = [1, 1.08, 1.16, 1.24];

  return {
    scannerLevel,
    vitalityLevel,
    extractorLevel,
    trainingLevel,
    critBonus: critTable[scannerLevel] ?? 0,
    regenMult: regenTable[vitalityLevel] ?? 1,
    bitsMult: bitsTable[extractorLevel] ?? 1,
    shardDropChance: shardTable[extractorLevel] ?? 0,
    trainingMult: trainTable[trainingLevel] ?? 1,
    expMult: expTable[trainingLevel] ?? 1,
    totalModLevels: scannerLevel + vitalityLevel + extractorLevel + trainingLevel,
  };
}

export function upgradeHardwareModOnPet(
  pet: PetState,
  modId: HardwareModId
): { nextPet: PetState; spec: HardwareModSpec; nextLevel: 1 | 2 | 3 } | null {
  const spec = HARDWARE_MOD_MAP[modId];
  if (!spec) return null;
  const curLevel = getHardwareModLevel(pet, modId);
  if (curLevel >= 3) return null;
  const cost = spec.levels[curLevel];
  if (!cost) return null;

  const shards = Math.max(0, Math.round(pet.companionSystems?.dataShards ?? 0));
  const cores = Math.max(0, Math.round(pet.companionSystems?.bossCores ?? 0));
  const bits = Math.max(0, Math.round(pet.digiBits ?? 0));
  if (shards < cost.shards || cores < cost.cores || bits < cost.bits) {
    return null;
  }

  return {
    nextPet: {
      ...pet,
      digiBits: bits - cost.bits,
      companionSystems: {
        ...(pet.companionSystems || {}),
        dataShards: shards - cost.shards,
        bossCores: cores - cost.cores,
        hardwareMods: {
          ...(pet.companionSystems?.hardwareMods || {}),
          [modId]: cost.level,
        },
      },
    },
    spec,
    nextLevel: cost.level,
  };
}
