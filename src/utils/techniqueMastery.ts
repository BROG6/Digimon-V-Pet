import { AttackElement, BattleMove, PetState } from '../types/digimon';

export interface MoveMasteryInfo {
  level: 1 | 2 | 3;
  label: 'Lv.1' | 'Lv.2' | 'Lv.3 MAX';
  uses: number;
  nextThreshold: number | null;
  progressPct: number;
  powerMultiplier: number;
  mpDiscount: number;
  statusCritBonusPct: number;
  badgeClass: string;
}

export const MOVE_MASTERY_TIERS = {
  LV2_USES: 5,
  LV3_USES: 15,
} as const;

export function getMoveUsageCount(pet: Pick<PetState, 'companionSystems'> | undefined, moveId: string): number {
  const map = pet?.companionSystems?.moveProficiency;
  if (!map || !moveId) return 0;
  return Math.max(0, Math.round(Number(map[moveId]) || 0));
}

export function getMoveMasteryInfo(usesRaw?: number): MoveMasteryInfo {
  const uses = Math.max(0, Math.round(Number(usesRaw) || 0));
  if (uses >= MOVE_MASTERY_TIERS.LV3_USES) {
    return {
      level: 3,
      label: 'Lv.3 MAX',
      uses,
      nextThreshold: null,
      progressPct: 100,
      powerMultiplier: 1.25,
      mpDiscount: 3,
      statusCritBonusPct: 10,
      badgeClass: 'bg-amber-500/25 border-amber-400/70 text-amber-200',
    };
  }
  if (uses >= MOVE_MASTERY_TIERS.LV2_USES) {
    const pct = Math.min(
      100,
      Math.round(
        ((uses - MOVE_MASTERY_TIERS.LV2_USES) /
          (MOVE_MASTERY_TIERS.LV3_USES - MOVE_MASTERY_TIERS.LV2_USES)) *
          100
      )
    );
    return {
      level: 2,
      label: 'Lv.2',
      uses,
      nextThreshold: MOVE_MASTERY_TIERS.LV3_USES,
      progressPct: pct,
      powerMultiplier: 1.12,
      mpDiscount: 1,
      statusCritBonusPct: 5,
      badgeClass: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200',
    };
  }
  const pct = Math.min(100, Math.round((uses / MOVE_MASTERY_TIERS.LV2_USES) * 100));
  return {
    level: 1,
    label: 'Lv.1',
    uses,
    nextThreshold: MOVE_MASTERY_TIERS.LV2_USES,
    progressPct: pct,
    powerMultiplier: 1.0,
    mpDiscount: 0,
    statusCritBonusPct: 0,
    badgeClass: 'bg-slate-800/80 border-slate-600/70 text-slate-300',
  };
}

export function applyMasteryToMove(move: BattleMove, uses?: number): BattleMove {
  const info = getMoveMasteryInfo(uses);
  if (info.level === 1) return move;
  const scaledPower = Math.max(move.power, Math.round(move.power * info.powerMultiplier));
  const discountedMp = Math.max(4, move.mpCost - info.mpDiscount);
  return {
    ...move,
    power: scaledPower,
    mpCost: discountedMp,
  };
}

export function recordMoveProficiencyOnPet(
  pet: PetState,
  usageCounts?: Record<string, number>
): { nextPet: PetState; leveledUpMoveIds: string[] } {
  if (!usageCounts) return { nextPet: pet, leveledUpMoveIds: [] };
  const entries = Object.entries(usageCounts).filter(([, v]) => Number.isFinite(v) && v > 0);
  if (entries.length === 0) return { nextPet: pet, leveledUpMoveIds: [] };

  const prevMap = { ...(pet.companionSystems?.moveProficiency || {}) };
  const leveledUpMoveIds: string[] = [];

  for (const [moveId, count] of entries) {
    const cleanAdd = Math.max(0, Math.min(50, Math.round(count)));
    if (cleanAdd <= 0) continue;
    const beforeUses = Math.max(0, Math.round(Number(prevMap[moveId]) || 0));
    const afterUses = Math.min(999, beforeUses + cleanAdd);
    if (getMoveMasteryInfo(afterUses).level > getMoveMasteryInfo(beforeUses).level) {
      leveledUpMoveIds.push(moveId);
    }
    prevMap[moveId] = afterUses;
  }

  return {
    nextPet: {
      ...pet,
      companionSystems: {
        ...(pet.companionSystems || {}),
        moveProficiency: prevMap,
      },
    },
    leveledUpMoveIds,
  };
}

export interface SkillScrollSpec {
  id: string;
  moveId: string;
  name: string;
  moveName: string;
  element: AttackElement;
  description: string;
  craftShards: number;
  craftBits: number;
  requiredBrains: number;
  requiredOffense: number;
  accentClass: string;
}

export const SKILL_SCROLLS: SkillScrollSpec[] = [
  {
    id: 'scroll_solar_flare',
    moveId: 'scroll-solar-flare',
    name: 'Scroll of Solar Flare',
    moveName: 'Solar Flare Burst',
    element: 'fire',
    description: 'Fire · PWR 86 · Burn. Requires 1200 Brains & 1350 Offense.',
    craftShards: 14,
    craftBits: 1600,
    requiredBrains: 1200,
    requiredOffense: 1350,
    accentClass: 'text-orange-300 border-orange-500/45 bg-orange-950/35',
  },
  {
    id: 'scroll_glacier_lance',
    moveId: 'scroll-glacier-lance',
    name: 'Scroll of Glacier Lance',
    moveName: 'Glacier Lance',
    element: 'ice',
    description: 'Ice · PWR 84 · Chill. Requires 1200 Brains & 1350 Offense.',
    craftShards: 14,
    craftBits: 1600,
    requiredBrains: 1200,
    requiredOffense: 1350,
    accentClass: 'text-cyan-300 border-cyan-500/45 bg-cyan-950/35',
  },
  {
    id: 'scroll_volt_tempest',
    moveId: 'scroll-volt-tempest',
    name: 'Scroll of Volt Tempest',
    moveName: 'Volt Tempest',
    element: 'air',
    description: 'Air · PWR 82 · Boost SPD. Requires 1200 Brains & 1350 Offense.',
    craftShards: 14,
    craftBits: 1600,
    requiredBrains: 1200,
    requiredOffense: 1350,
    accentClass: 'text-amber-300 border-amber-500/45 bg-amber-950/35',
  },
  {
    id: 'scroll_gaia_thorn',
    moveId: 'scroll-gaia-thorn',
    name: 'Scroll of Gaia Thorn',
    moveName: 'Gaia Thorn',
    element: 'nature',
    description: 'Nature · PWR 80 · Drain. Requires 1200 Brains & 1350 Offense.',
    craftShards: 14,
    craftBits: 1600,
    requiredBrains: 1200,
    requiredOffense: 1350,
    accentClass: 'text-emerald-300 border-emerald-500/45 bg-emerald-950/35',
  },
  {
    id: 'scroll_seraph_judgment',
    moveId: 'scroll-seraph-judgment',
    name: 'Scroll of Seraph Halo',
    moveName: 'Seraph Halo',
    element: 'holy',
    description: 'Holy · PWR 88 · Pierce. Requires 1450 Brains & 1600 Offense.',
    craftShards: 18,
    craftBits: 2200,
    requiredBrains: 1450,
    requiredOffense: 1600,
    accentClass: 'text-yellow-200 border-yellow-400/50 bg-yellow-950/35',
  },
  {
    id: 'scroll_abyss_nova',
    moveId: 'scroll-abyss-nova',
    name: 'Scroll of Abyss Nova',
    moveName: 'Abyss Nova',
    element: 'dark',
    description: 'Dark · PWR 88 · Break DEF. Requires 1450 Brains & 1600 Offense.',
    craftShards: 18,
    craftBits: 2200,
    requiredBrains: 1450,
    requiredOffense: 1600,
    accentClass: 'text-purple-300 border-purple-500/45 bg-purple-950/35',
  },
];

export const SKILL_SCROLL_MAP: Record<string, SkillScrollSpec> = Object.fromEntries(
  SKILL_SCROLLS.map((s) => [s.id, s])
);

export const SKILL_SCROLL_BY_MOVE_ID: Record<string, SkillScrollSpec> = Object.fromEntries(
  SKILL_SCROLLS.map((s) => [s.moveId, s])
);

export function rollRandomSkillScrollId(preferUnlearnedOnPet?: PetState): string {
  if (preferUnlearnedOnPet) {
    const learned = new Set(preferUnlearnedOnPet.learnedAttackIds || []);
    const candidates = SKILL_SCROLLS.filter((s) => !learned.has(s.moveId));
    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)].id;
    }
  }
  return SKILL_SCROLLS[Math.floor(Math.random() * SKILL_SCROLLS.length)].id;
}

export function getOwnedSkillScrollCounts(pet?: Pick<PetState, 'companionSystems'>): Record<string, number> {
  const raw = pet?.companionSystems?.ownedSkillScrolls || {};
  const clean: Record<string, number> = {};
  for (const scroll of SKILL_SCROLLS) {
    const qty = Math.max(0, Math.round(Number(raw[scroll.id]) || 0));
    if (qty > 0) clean[scroll.id] = qty;
  }
  return clean;
}

export function grantSkillScrollOnPet(pet: PetState, scrollId: string, qty = 1): PetState {
  if (!SKILL_SCROLL_MAP[scrollId] || qty <= 0) return pet;
  const prev = getOwnedSkillScrollCounts(pet);
  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      ownedSkillScrolls: {
        ...prev,
        [scrollId]: Math.min(99, (prev[scrollId] || 0) + Math.round(qty)),
      },
    },
  };
}

export function craftSkillScrollOnPet(
  pet: PetState,
  scrollId: string
): { nextPet: PetState; spec: SkillScrollSpec } | null {
  const spec = SKILL_SCROLL_MAP[scrollId];
  if (!spec) return null;
  const shards = Math.max(0, Math.round(pet.companionSystems?.dataShards ?? 0));
  if (shards < spec.craftShards || pet.digiBits < spec.craftBits) return null;

  const prev = getOwnedSkillScrollCounts(pet);
  return {
    nextPet: {
      ...pet,
      digiBits: pet.digiBits - spec.craftBits,
      companionSystems: {
        ...(pet.companionSystems || {}),
        dataShards: shards - spec.craftShards,
        ownedSkillScrolls: {
          ...prev,
          [scrollId]: Math.min(99, (prev[scrollId] || 0) + 1),
        },
      },
    },
    spec,
  };
}

export function useSkillScrollOnPet(
  pet: PetState,
  scrollId: string,
  maxEquippedSlots = 4
): { nextPet: PetState; spec: SkillScrollSpec; alreadyKnown: boolean } | null {
  const spec = SKILL_SCROLL_MAP[scrollId];
  if (!spec) return null;
  const prev = getOwnedSkillScrollCounts(pet);
  const currentQty = prev[scrollId] || 0;
  if (currentQty <= 0) return null;

  const learned = Array.from(new Set(pet.learnedAttackIds || []));
  const alreadyKnown = learned.includes(spec.moveId);
  if (alreadyKnown) {
    return { nextPet: pet, spec, alreadyKnown: true };
  }

  const nextCounts = { ...prev };
  if (currentQty <= 1) {
    delete nextCounts[scrollId];
  } else {
    nextCounts[scrollId] = currentQty - 1;
  }

  const nextLearned = [...learned, spec.moveId];
  const prevEquipped = [...(pet.equippedAttackIds || [])];
  const nextEquipped =
    prevEquipped.length < maxEquippedSlots && !prevEquipped.includes(spec.moveId)
      ? [...prevEquipped, spec.moveId]
      : prevEquipped;

  return {
    nextPet: {
      ...pet,
      learnedAttackIds: nextLearned,
      equippedAttackIds: nextEquipped,
      companionSystems: {
        ...(pet.companionSystems || {}),
        ownedSkillScrolls: nextCounts,
      },
    },
    spec,
    alreadyKnown: false,
  };
}
