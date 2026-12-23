import { DIGIMON_DATABASE } from '../data/digidex';
import {
  getEffectiveBattleStats,
  getEquippedBattleMoves,
  getSpeciesElementType,
} from '../data/battleTechniques';
import {
  BlackMarketPurchaseState,
  DigimonSpecies,
  HallOfFameEntry,
  PartnerAuraId,
  PartnerWishKind,
  PartnerWishState,
  PetState,
  RoomWeatherTheme,
  TrainingStatKey,
  WantedContractCondition,
  WantedContractEntry,
  WantedContractsState,
} from '../types/digimon';
import { getLocalDateKey } from './dailyBounties';
import { SKILL_SCROLL_MAP, SKILL_SCROLLS, grantSkillScrollOnPet } from './techniqueMastery';

export * from './hardwareMods';

function hashStrSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// ---------------------------------------------------------------------------
// 1. Hall of Fame Archiving
// ---------------------------------------------------------------------------

export function canArchiveToHallOfFame(pet: PetState): boolean {
  if (!pet || pet.stage === 'egg') return false;
  if (
    pet.stage === 'rookie' ||
    pet.stage === 'champion' ||
    pet.stage === 'ultimate' ||
    pet.stage === 'mega'
  ) {
    return true;
  }
  return (pet.battlesWon ?? 0) >= 1 || (pet.trainingCount ?? 0) >= 3;
}

export function createHallOfFameEntry(
  pet: PetState,
  species?: DigimonSpecies,
  now: number = Date.now()
): HallOfFameEntry | null {
  if (!canArchiveToHallOfFame(pet)) return null;
  const resolved = species || DIGIMON_DATABASE[pet.currentSpeciesId];
  const stats = getEffectiveBattleStats(pet, resolved);
  const moves = getEquippedBattleMoves(pet, resolved);
  const gen = Math.max(1, pet.companionSystems?.legacySparks?.generation ?? 1);
  const wins = Math.max(0, pet.battlesWon ?? 0);
  const losses = Math.max(0, (pet.battlesTotal ?? 0) - wins);

  return {
    id: `hof-${now}-${pet.currentSpeciesId}`,
    generation: gen,
    speciesId: resolved?.id || pet.currentSpeciesId,
    digimonName: pet.nickname?.trim() || resolved?.name || 'Partner',
    stage: pet.stage,
    crest: resolved?.crest || 'courage',
    element: getSpeciesElementType(resolved),
    wins,
    losses,
    trainingCount: Math.max(0, pet.trainingCount ?? 0),
    stats,
    equippedAttackIds: moves.map((m) => m.id).slice(0, 5),
    retiredAt: now,
    legacyNote:
      pet.stage === 'mega'
        ? 'Apex Mega Legend'
        : pet.stage === 'ultimate'
        ? 'Ultimate Veteran'
        : `${wins} Wins · ${pet.trainingCount ?? 0} Drills`,
  };
}

export function appendHallOfFameEntry(
  existing: HallOfFameEntry[] | undefined,
  entry: HallOfFameEntry | null
): HallOfFameEntry[] {
  const list = Array.isArray(existing) ? [...existing] : [];
  if (!entry) return list.slice(0, 24);
  const isDuplicate = list.some(
    (item) =>
      item.speciesId === entry.speciesId &&
      Math.abs(item.retiredAt - entry.retiredAt) < 4000
  );
  if (isDuplicate) return list.slice(0, 24);
  return [entry, ...list].slice(0, 24);
}

// ---------------------------------------------------------------------------
// 2. Wanted Boss Contracts (Daily 3-Contract Tactical Hunt Board)
// ---------------------------------------------------------------------------

interface WantedContractTemplate {
  condition: WantedContractCondition;
  title: string;
  description: string;
  targetSpeciesId: string;
  target: number;
  rewardBits: number;
  rewardShards: number;
  rewardCores: number;
  rewardItem?: 'recovery_large' | 'recovery_max';
  rewardItemQty?: number;
  rankLabel: 'B-RANK' | 'A-RANK' | 'S-RANK';
}

const WANTED_B_POOL: WantedContractTemplate[] = [
  {
    condition: 'slay_virus',
    title: 'Virus Firewall Purge',
    description: 'Defeat 2 Virus-attribute foes in Colosseum, Adventure, or Spire.',
    targetSpeciesId: 'devimon',
    target: 2,
    rewardBits: 120,
    rewardShards: 4,
    rewardCores: 0,
    rankLabel: 'B-RANK',
  },
  {
    condition: 'perfect_strikes',
    title: 'Zero-Frame Execution',
    description: 'Land 4 Perfect timing strikes across battles.',
    targetSpeciesId: 'ogremon',
    target: 4,
    rewardBits: 110,
    rewardShards: 5,
    rewardCores: 0,
    rankLabel: 'B-RANK',
  },
  {
    condition: 'win_any_colosseum',
    title: 'Arena Enforcer',
    description: 'Score 3 victories in Colosseum, Grand Prix, or Spire.',
    targetSpeciesId: 'greymon',
    target: 3,
    rewardBits: 125,
    rewardShards: 4,
    rewardCores: 0,
    rankLabel: 'B-RANK',
  },
];

const WANTED_A_POOL: WantedContractTemplate[] = [
  {
    condition: 'win_no_recovery',
    title: 'Iron Discipline Bounty',
    description: 'Win 2 battles without using any Recovery Disks.',
    targetSpeciesId: 'myotismon',
    target: 2,
    rewardBits: 175,
    rewardShards: 6,
    rewardCores: 1,
    rewardItem: 'recovery_large',
    rewardItemQty: 1,
    rankLabel: 'A-RANK',
  },
  {
    condition: 'win_low_hp',
    title: 'Clutch Survivor Hunt',
    description: 'Win a battle while finishing at or below 45% Max HP.',
    targetSpeciesId: 'metaletemon',
    target: 1,
    rewardBits: 190,
    rewardShards: 7,
    rewardCores: 1,
    rewardItem: 'recovery_large',
    rewardItemQty: 1,
    rankLabel: 'A-RANK',
  },
];

const WANTED_S_POOL: WantedContractTemplate[] = [
  {
    condition: 'clear_trial',
    title: 'Apex Trial Contract',
    description: 'Clear 1 Elemental Trial Gauntlet wave set in the Colosseum.',
    targetSpeciesId: 'machinedramon',
    target: 1,
    rewardBits: 260,
    rewardShards: 9,
    rewardCores: 1,
    rewardItem: 'recovery_max',
    rewardItemQty: 1,
    rankLabel: 'S-RANK',
  },
  {
    condition: 'slay_virus',
    title: 'Dread Overlord Takedown',
    description: 'Purge 4 Virus-attribute bosses or challengers today.',
    targetSpeciesId: 'diablomon',
    target: 4,
    rewardBits: 280,
    rewardShards: 10,
    rewardCores: 2,
    rewardItem: 'recovery_max',
    rewardItemQty: 1,
    rankLabel: 'S-RANK',
  },
];

export function generateWantedContractsForDate(dateKey: string): WantedContractsState {
  const seed = hashStrSeed(`wc-${dateKey}`);
  const pickB = WANTED_B_POOL[seed % WANTED_B_POOL.length];
  const pickA = WANTED_A_POOL[(seed >> 3) % WANTED_A_POOL.length];
  const pickS = WANTED_S_POOL[(seed >> 6) % WANTED_S_POOL.length];

  const templates = [pickB, pickA, pickS];
  return {
    dateKey,
    contracts: templates.map((tpl, idx) => ({
      id: `${dateKey}-wc-${idx}-${tpl.condition}`,
      condition: tpl.condition,
      title: tpl.title,
      description: tpl.description,
      targetSpeciesId: tpl.targetSpeciesId,
      target: tpl.target,
      progress: 0,
      claimed: false,
      rewardBits: tpl.rewardBits,
      rewardShards: tpl.rewardShards,
      rewardCores: tpl.rewardCores,
      ...(tpl.rewardItem
        ? { rewardItem: tpl.rewardItem, rewardItemQty: tpl.rewardItemQty || 1 }
        : {}),
      rankLabel: tpl.rankLabel,
    })),
  };
}

export function ensureTodayWantedContracts(
  pet: PetState,
  now: number = Date.now()
): WantedContractsState {
  const today = getLocalDateKey(now);
  const existing = pet.companionSystems?.wantedContracts;
  if (
    existing &&
    existing.dateKey === today &&
    Array.isArray(existing.contracts) &&
    existing.contracts.length === 3
  ) {
    return existing;
  }
  return generateWantedContractsForDate(today);
}

export interface WantedBattleOutcomeMeta {
  won: boolean;
  enemySpeciesId?: string;
  enemyAttribute?: string;
  recoveryUsed?: number;
  remainingHpPct?: number;
  perfectHits?: number;
  isTrial?: boolean;
  isColosseum?: boolean;
  isSpire?: boolean;
  isGrandPrix?: boolean;
}

export function advanceWantedContractsFromBattle(
  pet: PetState,
  outcome: WantedBattleOutcomeMeta,
  now: number = Date.now()
): { nextPet: PetState; newlyCompleted: WantedContractEntry[] } {
  const board = ensureTodayWantedContracts(pet, now);
  const enemySpecies = outcome.enemySpeciesId
    ? DIGIMON_DATABASE[outcome.enemySpeciesId]
    : undefined;
  const resolvedAttr = (outcome.enemyAttribute || enemySpecies?.attribute || '').toLowerCase();
  const isVirusEnemy = resolvedAttr === 'virus';
  const perfectCount = Math.max(0, Math.round(outcome.perfectHits || 0));

  const newlyCompleted: WantedContractEntry[] = [];
  const nextContracts = board.contracts.map((c) => {
    if (c.claimed || c.progress >= c.target) return c;
    let delta = 0;
    switch (c.condition) {
      case 'slay_virus':
        if (outcome.won && isVirusEnemy) delta = 1;
        break;
      case 'win_no_recovery':
        if (outcome.won && (outcome.recoveryUsed ?? 0) === 0) delta = 1;
        break;
      case 'win_low_hp':
        if (outcome.won && (outcome.remainingHpPct ?? 1) <= 0.45) delta = 1;
        break;
      case 'clear_trial':
        if (outcome.won && outcome.isTrial) delta = 1;
        break;
      case 'perfect_strikes':
        if (perfectCount > 0) delta = perfectCount;
        break;
      case 'win_any_colosseum':
        if (outcome.won && (outcome.isColosseum || outcome.isSpire || outcome.isGrandPrix)) {
          delta = 1;
        }
        break;
    }
    if (delta <= 0) return c;
    const nextProgress = Math.min(c.target, c.progress + delta);
    const updated = { ...c, progress: nextProgress };
    if (nextProgress >= c.target && c.progress < c.target) {
      newlyCompleted.push(updated);
    }
    return updated;
  });

  return {
    nextPet: {
      ...pet,
      companionSystems: {
        ...(pet.companionSystems || {}),
        wantedContracts: {
          dateKey: board.dateKey,
          contracts: nextContracts,
        },
      },
    },
    newlyCompleted,
  };
}

export function claimWantedContractOnPet(
  pet: PetState,
  contractId: string,
  now: number = Date.now()
): { nextPet: PetState; contract: WantedContractEntry } | null {
  const board = ensureTodayWantedContracts(pet, now);
  const target = board.contracts.find((c) => c.id === contractId);
  if (!target || target.claimed || target.progress < target.target) return null;

  const nextContracts = board.contracts.map((c) =>
    c.id === contractId ? { ...c, claimed: true } : c
  );

  const curShards = Math.max(0, Math.round(pet.companionSystems?.dataShards ?? 0));
  const curCores = Math.max(0, Math.round(pet.companionSystems?.bossCores ?? 0));

  const nextPet: PetState = {
    ...pet,
    digiBits: (pet.digiBits ?? 0) + target.rewardBits,
    recoveryLargeStock:
      (pet.recoveryLargeStock ?? 0) +
      (target.rewardItem === 'recovery_large' ? target.rewardItemQty || 1 : 0),
    recoveryMaxStock:
      (pet.recoveryMaxStock ?? 0) +
      (target.rewardItem === 'recovery_max' ? target.rewardItemQty || 1 : 0),
    companionSystems: {
      ...(pet.companionSystems || {}),
      dataShards: curShards + target.rewardShards,
      bossCores: curCores + target.rewardCores,
      wantedContracts: {
        dateKey: board.dateKey,
        contracts: nextContracts,
      },
    },
  };

  return { nextPet, contract: target };
}

// ---------------------------------------------------------------------------
// 3. Unlockable Pixel Partner Auras
// ---------------------------------------------------------------------------

export interface PartnerAuraSpec {
  id: PartnerAuraId;
  name: string;
  description: string;
  previewHex: string;
  secondaryHex: string;
  unlockHint: string;
  craftCost: { shards: number; cores: number; bits: number } | null;
}

export const PARTNER_AURA_SPECS: PartnerAuraSpec[] = [
  {
    id: 'none',
    name: 'Clean Sprite',
    description: 'Pure unadorned pixel silhouette.',
    previewHex: '#64748b',
    secondaryHex: '#94a3b8',
    unlockHint: 'Default',
    craftCost: null,
  },
  {
    id: 'crest_flame',
    name: 'Crest Flame',
    description: 'Crackling crimson-gold pixel embers circling your partner.',
    previewHex: '#f97316',
    secondaryHex: '#facc15',
    unlockHint: 'Champion+ with 5 Wins · or Forge',
    craftCost: { shards: 20, cores: 1, bits: 1400 },
  },
  {
    id: 'cyber_grid',
    name: 'Cyber Matrix',
    description: 'Crisp cyan holographic reticle & floating data squares.',
    previewHex: '#06b6d4',
    secondaryHex: '#38bdf8',
    unlockHint: 'Clear Spire Floor 3+ · or Forge',
    craftCost: { shards: 24, cores: 1, bits: 1800 },
  },
  {
    id: 'dark_miasma',
    name: 'Shadow Surge',
    description: 'Twilight obsidian rings & pulsing violet phantom sparks.',
    previewHex: '#8b5cf6',
    secondaryHex: '#ec4899',
    unlockHint: 'Clear 1 Elemental Trial · or Forge',
    craftCost: { shards: 28, cores: 2, bits: 2400 },
  },
  {
    id: 'sakura_breeze',
    name: 'Sakura Drift',
    description: 'Drifting pixel blossoms & gentle warm spring glow.',
    previewHex: '#f472b6',
    secondaryHex: '#fde047',
    unlockHint: 'Reach Bond Score 120+ · or Forge',
    craftCost: { shards: 26, cores: 1, bits: 2000 },
  },
  {
    id: 'lightning_surge',
    name: 'Overclock Arc',
    description: 'High-voltage golden-cyan digital plasma arcs.',
    previewHex: '#eab308',
    secondaryHex: '#22d3ee',
    unlockHint: '20+ Lifetime Wins · or Forge',
    craftCost: { shards: 34, cores: 3, bits: 3200 },
  },
];

export const PARTNER_AURA_MAP: Record<PartnerAuraId, PartnerAuraSpec> = Object.fromEntries(
  PARTNER_AURA_SPECS.map((a) => [a.id, a])
) as Record<PartnerAuraId, PartnerAuraSpec>;

export function isPartnerAuraUnlocked(auraId: PartnerAuraId, pet?: PetState): boolean {
  if (auraId === 'none') return true;
  if (!pet) return false;
  if ((pet.companionSystems?.unlockedAuras || []).includes(auraId)) return true;

  const wins = Math.max(pet.lifetimeBattlesWon ?? 0, pet.battlesWon ?? 0);
  const spireFloor = pet.companionSystems?.spireRecord?.bestFloor ?? 0;
  const trials = pet.companionSystems?.trialsCleared ?? 0;
  const bondScore = pet.tamerProfile?.bondScore ?? 0;

  switch (auraId) {
    case 'crest_flame':
      return (
        (pet.stage === 'champion' || pet.stage === 'ultimate' || pet.stage === 'mega') &&
        wins >= 5
      );
    case 'cyber_grid':
      return spireFloor >= 3;
    case 'dark_miasma':
      return trials >= 1;
    case 'sakura_breeze':
      return bondScore >= 120;
    case 'lightning_surge':
      return wins >= 20 || (pet.companionSystems?.grandPrixTitlesWon ?? 0) >= 1;
    default:
      return false;
  }
}

export function getActivePartnerAura(pet?: PetState): PartnerAuraId {
  const eq = pet?.companionSystems?.equippedAura || 'none';
  if (eq === 'none') return 'none';
  return isPartnerAuraUnlocked(eq, pet) ? eq : 'none';
}

export function craftOrUnlockAuraOnPet(
  pet: PetState,
  auraId: PartnerAuraId
): { nextPet: PetState; spec: PartnerAuraSpec } | null {
  const spec = PARTNER_AURA_MAP[auraId];
  if (!spec || auraId === 'none') return null;
  if (isPartnerAuraUnlocked(auraId, pet)) {
    return {
      nextPet: {
        ...pet,
        companionSystems: {
          ...(pet.companionSystems || {}),
          equippedAura: auraId,
        },
      },
      spec,
    };
  }
  if (!spec.craftCost) return null;
  const shards = Math.max(0, Math.round(pet.companionSystems?.dataShards ?? 0));
  const cores = Math.max(0, Math.round(pet.companionSystems?.bossCores ?? 0));
  const bits = Math.max(0, Math.round(pet.digiBits ?? 0));
  if (
    shards < spec.craftCost.shards ||
    cores < spec.craftCost.cores ||
    bits < spec.craftCost.bits
  ) {
    return null;
  }

  const nextUnlocked = Array.from(
    new Set<PartnerAuraId>([...(pet.companionSystems?.unlockedAuras || ['none']), auraId])
  );

  return {
    nextPet: {
      ...pet,
      digiBits: bits - spec.craftCost.bits,
      companionSystems: {
        ...(pet.companionSystems || {}),
        dataShards: shards - spec.craftCost.shards,
        bossCores: cores - spec.craftCost.cores,
        unlockedAuras: nextUnlocked,
        equippedAura: auraId,
      },
    },
    spec,
  };
}

// ---------------------------------------------------------------------------
// 4. Partner Wishes & Bond Quests
// ---------------------------------------------------------------------------

interface PartnerWishTemplate {
  kind: PartnerWishKind;
  title: string;
  promptText: string;
  target: number;
  targetStatKey?: TrainingStatKey;
  targetWeather?: RoomWeatherTheme;
}

const PARTNER_WISH_POOL: PartnerWishTemplate[] = [
  {
    kind: 'feed_favorite',
    title: 'Treat Time!',
    promptText: 'Feed your partner 2 meals or snacks today to boost Bond & Mood.',
    target: 2,
  },
  {
    kind: 'win_battle',
    title: 'Ready to Spar!',
    promptText: 'Win 1 battle together in Colosseum, Adventure, Trials, or Spire.',
    target: 1,
  },
  {
    kind: 'train_stat',
    title: 'Speed & Mind Drill',
    promptText: 'Complete 2 Training Gym, Pendulum, or Rhythm Blitz drills.',
    target: 2,
  },
  {
    kind: 'room_play',
    title: 'Cozy Playdate',
    promptText: 'Play with a Ball/Laser or Praise your partner 2 times in Digi-Room.',
    target: 2,
  },
  {
    kind: 'weather_enjoy',
    title: 'Snowy Vibe',
    promptText: 'Set Digi-Room weather to Snowy and interact once.',
    target: 1,
    targetWeather: 'snowy',
  },
  {
    kind: 'weather_enjoy',
    title: 'Rainy Lounge',
    promptText: 'Set Digi-Room weather to Rainy and interact once.',
    target: 1,
    targetWeather: 'rainy',
  },
];

function buildWishFromTemplate(
  tpl: PartnerWishTemplate,
  dateKey: string,
  rerollsUsedToday: number
): PartnerWishState {
  return {
    id: `${dateKey}-wish-${tpl.kind}-${tpl.targetWeather || 'any'}-${rerollsUsedToday}`,
    dateKey,
    kind: tpl.kind,
    title: tpl.title,
    promptText: tpl.promptText,
    target: tpl.target,
    progress: 0,
    claimed: false,
    rerollsUsedToday,
    ...(tpl.targetStatKey ? { targetStatKey: tpl.targetStatKey } : {}),
    ...(tpl.targetWeather ? { targetWeather: tpl.targetWeather } : {}),
  };
}

export function ensurePartnerWish(
  pet: PetState,
  now: number = Date.now()
): PartnerWishState {
  const today = getLocalDateKey(now);
  const existing = pet.companionSystems?.partnerWish;
  if (existing && existing.dateKey === today && existing.id) {
    return existing;
  }
  const seed = hashStrSeed(`${today}-${pet.currentSpeciesId}-${pet.birthTimestamp}`);
  const tpl = PARTNER_WISH_POOL[seed % PARTNER_WISH_POOL.length];
  return buildWishFromTemplate(tpl, today, 0);
}

export function advancePartnerWish(
  pet: PetState,
  trigger: PartnerWishKind,
  meta?: { statKey?: TrainingStatKey; weather?: RoomWeatherTheme },
  now: number = Date.now()
): { nextPet: PetState; justCompletedWish: PartnerWishState | null } {
  const wish = ensurePartnerWish(pet, now);
  if (wish.claimed || wish.progress >= wish.target) {
    return { nextPet: pet, justCompletedWish: null };
  }

  let matches = wish.kind === trigger;
  if (matches && wish.kind === 'weather_enjoy' && wish.targetWeather) {
    matches = (meta?.weather || pet.roomWeather) === wish.targetWeather;
  }
  if (!matches) {
    if (!pet.companionSystems?.partnerWish || pet.companionSystems.partnerWish.dateKey !== wish.dateKey) {
      return {
        nextPet: {
          ...pet,
          companionSystems: {
            ...(pet.companionSystems || {}),
            partnerWish: wish,
          },
        },
        justCompletedWish: null,
      };
    }
    return { nextPet: pet, justCompletedWish: null };
  }

  const nextProgress = Math.min(wish.target, wish.progress + 1);
  const nextWish: PartnerWishState = {
    ...wish,
    progress: nextProgress,
  };
  return {
    nextPet: {
      ...pet,
      companionSystems: {
        ...(pet.companionSystems || {}),
        partnerWish: nextWish,
      },
    },
    justCompletedWish: nextProgress >= wish.target ? nextWish : null,
  };
}

export function claimPartnerWishOnPet(
  pet: PetState,
  now: number = Date.now()
): { nextPet: PetState; wish: PartnerWishState } | null {
  const wish = ensurePartnerWish(pet, now);
  if (wish.claimed || wish.progress < wish.target) return null;

  const curShards = Math.max(0, Math.round(pet.companionSystems?.dataShards ?? 0));
  const curProfile = pet.tamerProfile;

  const nextPet: PetState = {
    ...pet,
    happiness: Math.min(100, (pet.happiness ?? 0) + 15),
    energy: Math.min(100, (pet.energy ?? 0) + 12),
    digiBits: (pet.digiBits ?? 0) + 45,
    ...(curProfile
      ? {
          tamerProfile: {
            ...curProfile,
            bondScore: Math.min(9999, (curProfile.bondScore ?? 0) + 6),
            lastInteractionAt: now,
          },
        }
      : {
          tamerProfile: {
            bondScore: 6,
            lastInteractionAt: now,
          },
        }),
    companionSystems: {
      ...(pet.companionSystems || {}),
      dataShards: curShards + 2,
      partnerWish: {
        ...wish,
        claimed: true,
      },
    },
  };

  return { nextPet, wish };
}

export function rerollPartnerWishOnPet(
  pet: PetState,
  now: number = Date.now()
): { nextPet: PetState; wish: PartnerWishState } | null {
  const today = getLocalDateKey(now);
  const current = ensurePartnerWish(pet, now);
  if (current.claimed || current.rerollsUsedToday >= 1) return null;

  const candidates = PARTNER_WISH_POOL.filter(
    (t) => !(t.kind === current.kind && t.targetWeather === current.targetWeather)
  );
  const seed = hashStrSeed(`${today}-reroll-${pet.currentSpeciesId}-${current.id}`);
  const picked = candidates[seed % candidates.length] || PARTNER_WISH_POOL[0];
  const nextWish = buildWishFromTemplate(picked, today, current.rerollsUsedToday + 1);

  return {
    nextPet: {
      ...pet,
      companionSystems: {
        ...(pet.companionSystems || {}),
        partnerWish: nextWish,
      },
    },
    wish: nextWish,
  };
}

// ---------------------------------------------------------------------------
// 5. Rotating 24h Black Market Shop Offers
// ---------------------------------------------------------------------------

export interface BlackMarketOfferSpec {
  id: string;
  slotLabel: string;
  title: string;
  description: string;
  priceBits: number;
  regularBits: number;
  badgeText: string;
  kind:
    | 'hyper_pack'
    | 'omni_disk'
    | 'sirloin_bundle'
    | 'skill_scroll'
    | 'shard_crate'
    | 'core_prototype';
  scrollId?: string;
}

export function getDailyBlackMarketOffers(now: number = Date.now()): {
  dateKey: string;
  offers: BlackMarketOfferSpec[];
} {
  const dateKey = getLocalDateKey(now);
  const seed = hashStrSeed(`bm-${dateKey}`);

  const slot1Pool: BlackMarketOfferSpec[] = [
    {
      id: `${dateKey}-bm-hyper2`,
      slotLabel: 'SUPPLY DROP',
      title: 'Hyper Disk x2 Crate',
      description: 'Restores 160 HP + 60 MP in battle (2-pack deal).',
      priceBits: 230,
      regularBits: 340,
      badgeText: '-32% OFF',
      kind: 'hyper_pack',
    },
    {
      id: `${dateKey}-bm-omni1`,
      slotLabel: 'ELITE MED',
      title: 'Discounted Omni Disk',
      description: 'Full battle HP + MP emergency restoration disk.',
      priceBits: 380,
      regularBits: 540,
      badgeText: 'RARE STOCK',
      kind: 'omni_disk',
    },
    {
      id: `${dateKey}-bm-sirloin3`,
      slotLabel: 'CHEF STASH',
      title: 'Prime Sirloin x3',
      description: 'High-nutrition gourmet steak bundle for happy growth.',
      priceBits: 145,
      regularBits: 225,
      badgeText: '-35% OFF',
      kind: 'sirloin_bundle',
    },
  ];

  const scrollSpec = SKILL_SCROLLS[seed % SKILL_SCROLLS.length];
  const slot2Offer: BlackMarketOfferSpec = {
    id: `${dateKey}-bm-scroll-${scrollSpec.id}`,
    slotLabel: 'TECH DEAL',
    title: scrollSpec.name,
    description: `Teaches ${scrollSpec.moveName} in Dojo (or +1 Mastery if known).`,
    priceBits: 360 + ((seed % 3) * 35),
    regularBits: 580,
    badgeText: 'BITS DEAL',
    kind: 'skill_scroll',
    scrollId: scrollSpec.id,
  };

  const slot3Pool: BlackMarketOfferSpec[] = [
    {
      id: `${dateKey}-bm-shards`,
      slotLabel: 'FORGE STASH',
      title: 'Data Shard Cache x6',
      description: 'Instant crafting fuel for Digi-Chips, Auras & Hardware Mods.',
      priceBits: 260,
      regularBits: 400,
      badgeText: '6x SHARDS',
      kind: 'shard_crate',
    },
    {
      id: `${dateKey}-bm-core`,
      slotLabel: 'BOSS PARTS',
      title: 'Boss Core + 3 Shards',
      description: 'Rare Boss Core crystal plus 3 Data Shards for Tier-2+ forging.',
      priceBits: 640,
      regularBits: 920,
      badgeText: 'CORE DEAL',
      kind: 'core_prototype',
    },
  ];

  return {
    dateKey,
    offers: [
      slot1Pool[seed % slot1Pool.length],
      slot2Offer,
      slot3Pool[(seed >> 4) % slot3Pool.length],
    ],
  };
}

export function getPurchasedBlackMarketOfferIds(
  pet: PetState,
  now: number = Date.now()
): string[] {
  const dateKey = getLocalDateKey(now);
  const state: BlackMarketPurchaseState | undefined = pet.companionSystems?.blackMarketPurchased;
  if (!state || state.dateKey !== dateKey) return [];
  return Array.isArray(state.purchasedOfferIds) ? state.purchasedOfferIds : [];
}

export function purchaseBlackMarketOfferOnPet(
  pet: PetState,
  offerId: string,
  now: number = Date.now()
): { nextPet: PetState; offer: BlackMarketOfferSpec } | null {
  const { dateKey, offers } = getDailyBlackMarketOffers(now);
  const offer = offers.find((o) => o.id === offerId);
  if (!offer) return null;

  const alreadyBought = getPurchasedBlackMarketOfferIds(pet, now);
  if (alreadyBought.includes(offerId)) return null;

  if ((pet.digiBits ?? 0) < offer.priceBits) return null;

  let nextPet: PetState = {
    ...pet,
    digiBits: (pet.digiBits ?? 0) - offer.priceBits,
    companionSystems: {
      ...(pet.companionSystems || {}),
      blackMarketPurchased: {
        dateKey,
        purchasedOfferIds: [...alreadyBought, offerId],
      },
    },
  };

  const curShards = Math.max(0, Math.round(nextPet.companionSystems?.dataShards ?? 0));
  const curCores = Math.max(0, Math.round(nextPet.companionSystems?.bossCores ?? 0));

  switch (offer.kind) {
    case 'hyper_pack':
      nextPet = { ...nextPet, recoveryLargeStock: (nextPet.recoveryLargeStock ?? 0) + 2 };
      break;
    case 'omni_disk':
      nextPet = { ...nextPet, recoveryMaxStock: (nextPet.recoveryMaxStock ?? 0) + 1 };
      break;
    case 'sirloin_bundle':
      nextPet = { ...nextPet, sirloinStock: (nextPet.sirloinStock ?? 0) + 3 };
      break;
    case 'skill_scroll':
      if (offer.scrollId && SKILL_SCROLL_MAP[offer.scrollId]) {
        nextPet = grantSkillScrollOnPet(nextPet, offer.scrollId, 1);
      }
      break;
    case 'shard_crate':
      nextPet = {
        ...nextPet,
        companionSystems: {
          ...(nextPet.companionSystems || {}),
          dataShards: curShards + 6,
        },
      };
      break;
    case 'core_prototype':
      nextPet = {
        ...nextPet,
        companionSystems: {
          ...(nextPet.companionSystems || {}),
          bossCores: curCores + 1,
          dataShards: curShards + 3,
        },
      };
      break;
  }

  return { nextPet, offer };
}
