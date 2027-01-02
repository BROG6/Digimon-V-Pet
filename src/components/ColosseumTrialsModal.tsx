import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import {
  Award,
  Flame,
  HeartPulse,
  Shield,
  ShieldAlert,
  Skull,
  Snowflake,
  Sparkles,
  Sprout,
  Sun,
  Swords,
  Trophy,
  Users,
  X,
  Zap,
  ArrowLeft,
} from 'lucide-react';
import {
  AttackElement,
  BattleFighter,
  BattleMove,
  DigimonSpecies,
  PetState,
} from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import { getActivePartnerAura } from '../utils/companionAddons';
import { getSpriteArtMode, isSpeciesAllowedInSpriteMode } from '../utils/classic2dSprites';
import {
  classifyAttackVisual,
  getBaseBattleStatsForSpecies,
  getBasicAttackVisual,
  getBattleMpGain,
  getEffectiveBattleStats,
  getEquippedBattleMoves,
  getOpponentTechniquesForSpecies,
  getScaledMoveMpCost,
  getSpeciesElementType,
  mapMoveTypeToElement,
} from '../data/battleTechniques';
import {
  CombatStatusState,
  chooseSmartAiAction,
  createInitialCombatStatus,
  getEffectiveDef,
  inferSignatureTacticalEffect,
  resolveTacticalAttack,
  tickEndOfTurnStatuses,
} from '../utils/battleMechanics';
import {
  BATTLE_ENERGY_COST,
  HEAL_ITEM_ORDER,
  HEAL_ITEM_SPECS,
  HealItemTier,
  getEffectivePetCurrentHp,
  getEffectivePetCurrentMp,
  getHealAmountForTier,
  getRecoveryStockCount,
} from '../utils/carePacing';
import { getCombinedCombatBonuses } from '../utils/digiChipsAndMastery';
import {
  getActiveBattleAssistSpecies,
  getAssistAttributeBonusLabel,
  resolveAssistStrike,
} from '../utils/digiFarm';
import { SKILL_SCROLL_MAP, rollRandomSkillScrollId } from '../utils/techniqueMastery';
import { sound, triggerHaptic } from '../utils/audio';
import {
  digimonVoice,
  playDigimonBattleCry,
  prewarmDigimonBattleCries,
} from '../utils/digimonVoice';
import { BattleAttackVfx, ActiveBattleVfx } from './BattleAttackVfx';
import { BattleTimingBar, BattleTimingEvent, BattleTimingMode } from './BattleTimingRing';
import { DigimonSprite } from './DigimonSprite';
import { PixelRecoveryDiskIcon } from './PixelItemIcons';
import {
  ElementalAmbientParticles,
  ElementalPortalCard,
  PORTAL_THEMES,
  TrialArenaBackdrop,
} from './TrialElementPortal';

export type TrialElementId = 'fire' | 'ice' | 'air' | 'nature' | 'holy' | 'dark';

export type TrialModifierId = 'no_items' | 'foe_charged' | 'glass_cannon' | 'iron_wall';

export interface TrialFinishResult {
  won: boolean;
  wavesCleared: number;
  elementId: TrialElementId;
  modifiers: TrialModifierId[];
  multiplier: number;
  bitsEarned: number;
  battleExpEarned: number;
  shardsEarned: number;
  bossCoresEarned: number;
  unlockedScrollId?: string;
  perfectHits: number;
  assistUses: number;
  moveUsageCounts: Record<string, number>;
  remainingHp: number;
  remainingMp?: number;
  maxHp: number;
  bossSpeciesId: string;
  bossName: string;
  winElement?: AttackElement;
}

interface ColosseumTrialsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  species?: DigimonSpecies;
  onCompleteTrial: (result: TrialFinishResult) => void;
  onUseRecoveryItem?: (tier: HealItemTier, opts?: { inBattle?: boolean }) => boolean;
}

interface TrialElementSpec {
  id: TrialElementId;
  title: string;
  subtitle: string;
  attackElement: AttackElement;
  gradient: string;
  borderClass: string;
  badgeClass: string;
  bossPool: string[];
  guardPool: string[];
}

const TRIAL_ELEMENT_SPECS: TrialElementSpec[] = [
  {
    id: 'fire',
    title: 'Solar Forge Trial',
    subtitle: 'Volcanic strikers that pressure defenses with heavy burn',
    attackElement: 'fire',
    gradient: 'from-orange-950/85 via-slate-950 to-rose-950/50',
    borderClass: 'border-orange-500/45',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    guardPool: ['greymon', 'flaredramon', 'birdramon', 'metalgreymon'],
    bossPool: ['wargreymon', 'gallantmon', 'imperialdramon', 'shinegreymon'],
  },
  {
    id: 'ice',
    title: 'Absolute Zero Trial',
    subtitle: 'Armored frost guardians with chill & precision bursts',
    attackElement: 'ice',
    gradient: 'from-cyan-950/85 via-slate-950 to-sky-950/50',
    borderClass: 'border-cyan-500/45',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    guardPool: ['ikkakumon', 'garurumon', 'weregarurumon', 'zudomon'],
    bossPool: ['metalgarurumon', 'vikemon', 'plesiomon', 'miragegaogamon'],
  },
  {
    id: 'air',
    title: 'Tempest Spire Trial',
    subtitle: 'High-speed aerial interceptors with lightning arcs',
    attackElement: 'air',
    gradient: 'from-sky-950/85 via-slate-950 to-indigo-950/50',
    borderClass: 'border-sky-400/45',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
    guardPool: ['kabuterimon', 'garudamon', 'megakabuterimon', 'paildramon'],
    bossPool: ['herculeskabuterimon', 'ulforceveedramon', 'ravemon', 'alphamon'],
  },
  {
    id: 'nature',
    title: 'Verdant Titan Trial',
    subtitle: 'Regenerative jungle bruisers with toxic spores',
    attackElement: 'nature',
    gradient: 'from-emerald-950/85 via-slate-950 to-teal-950/50',
    borderClass: 'border-emerald-500/45',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    guardPool: ['togemon', 'lillymon', 'leomon', 'grappleomon'],
    bossPool: ['rosemon', 'saberleomon', 'bancholeomon', 'bancho_leomon'],
  },
  {
    id: 'holy',
    title: 'Seraphic Sanctum Trial',
    subtitle: 'Radiant knights wielding judgment & stun strikes',
    attackElement: 'holy',
    gradient: 'from-amber-950/85 via-slate-950 to-yellow-950/40',
    borderClass: 'border-amber-400/45',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    guardPool: ['angemon', 'angewomon', 'magnaangemon', 'rapidmon'],
    bossPool: ['seraphimon', 'ophanimon', 'magnadramon', 'susanoomon'],
  },
  {
    id: 'dark',
    title: 'Dark Area Abyss Trial',
    subtitle: 'Relentless abyssal overlords that drain & pierce',
    attackElement: 'dark',
    gradient: 'from-purple-950/85 via-slate-950 to-rose-950/50',
    borderClass: 'border-purple-500/45',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    guardPool: ['devimon', 'myotismon', 'ladydevimon', 'skullgreymon'],
    bossPool: ['diablomon', 'piedmon', 'beelzemon', 'venommyotismon'],
  },
];

interface TrialModifierSpec {
  id: TrialModifierId;
  label: string;
  multAdd: number;
  desc: string;
}

const TRIAL_MODIFIERS: TrialModifierSpec[] = [
  {
    id: 'no_items',
    label: 'Sealed Pack',
    multAdd: 0.4,
    desc: 'Recovery Disks disabled during battle (+0.4x)',
  },
  {
    id: 'foe_charged',
    label: 'Overclocked Foes',
    multAdd: 0.35,
    desc: 'Enemies start Charged with +35 SP (+0.35x)',
  },
  {
    id: 'glass_cannon',
    label: 'Hyper Volatility',
    multAdd: 0.35,
    desc: '+22% Player ATK, +30% Enemy ATK (+0.35x)',
  },
  {
    id: 'iron_wall',
    label: 'Titan Armor',
    multAdd: 0.3,
    desc: '+30% Enemy HP & +20% Enemy DEF (+0.3x)',
  },
];

function renderTrialElementIcon(id: TrialElementId, cls = 'w-4 h-4') {
  if (id === 'fire') return <Flame className={cls} />;
  if (id === 'ice') return <Snowflake className={cls} />;
  if (id === 'air') return <Zap className={cls} />;
  if (id === 'nature') return <Sprout className={cls} />;
  if (id === 'holy') return <Sun className={cls} />;
  return <Skull className={cls} />;
}

function pickSpeciesFromPool(pool: string[], fallbackStage: 'champion' | 'ultimate' | 'mega'): DigimonSpecies {
  const mode = getSpriteArtMode();
  const valid = pool
    .map((id) => DIGIMON_DATABASE[id])
    .filter((sp): sp is DigimonSpecies => Boolean(sp) && isSpeciesAllowedInSpriteMode(sp, mode));
  if (valid.length > 0) {
    return valid[Math.floor(Math.random() * valid.length)];
  }
  const stagePool = Object.values(DIGIMON_DATABASE).filter(
    (s) => s.stage === fallbackStage && isSpeciesAllowedInSpriteMode(s, mode)
  );
  if (stagePool.length > 0) {
    return stagePool[Math.floor(Math.random() * stagePool.length)];
  }
  const modeAny = Object.values(DIGIMON_DATABASE).filter(
    (s) => s.stage !== 'egg' && isSpeciesAllowedInSpriteMode(s, mode)
  );
  return modeAny[0] || DIGIMON_DATABASE['wargreymon'] || Object.values(DIGIMON_DATABASE)[0];
}

export const ColosseumTrialsModal: React.FC<ColosseumTrialsModalProps> = ({
  isOpen,
  onClose,
  pet,
  species,
  onCompleteTrial,
  onUseRecoveryItem,
}) => {
  const goBack = useModalBack();
  const [phase, setPhase] = useState<'lobby' | 'combat' | 'summary'>('lobby');
  const [selectedElementId, setSelectedElementId] = useState<TrialElementId>('fire');
  const [selectedModifiers, setSelectedModifiers] = useState<TrialModifierId[]>(['no_items']);

  const [waveNumber, setWaveNumber] = useState<number>(1);
  const [wavesCleared, setWavesCleared] = useState<number>(0);
  const [trialWon, setTrialWon] = useState<boolean>(false);
  const [bitsEarned, setBitsEarned] = useState<number>(0);
  const [expEarned, setExpEarned] = useState<number>(0);
  const [shardsEarned, setShardsEarned] = useState<number>(0);
  const [coresEarned, setCoresEarned] = useState<number>(0);
  const [unlockedScrollId, setUnlockedScrollId] = useState<string | undefined>(undefined);
  const [perfectHits, setPerfectHits] = useState<number>(0);
  const [assistUses, setAssistUses] = useState<number>(0);
  const [comboStreak, setComboStreak] = useState<number>(0);
  const [assistUsedThisWave, setAssistUsedThisWave] = useState<boolean>(false);
  const [miracleUsedThisWave, setMiracleUsedThisWave] = useState<boolean>(false);
  const [bossName, setBossName] = useState<string>('Trial Sovereign');
  const [bossSpeciesId, setBossSpeciesId] = useState<string>('wargreymon');

  const [playerFighter, setPlayerFighter] = useState<BattleFighter | null>(null);
  const [oppFighter, setOppFighter] = useState<BattleFighter | null>(null);
  const [playerStatus, setPlayerStatus] = useState<CombatStatusState>(() => createInitialCombatStatus());
  const [oppStatus, setOppStatus] = useState<CombatStatusState>(() => createInitialCombatStatus());
  const [turnBusy, setTurnBusy] = useState<boolean>(false);
  const [combatLogs, setCombatLogs] = useState<string[]>([]);
  const [timingEvent, setTimingEvent] = useState<BattleTimingEvent | null>(null);
  const [activeVfx, setActiveVfx] = useState<ActiveBattleVfx | null>(null);
  const [playerAnim, setPlayerAnim] = useState<'idle' | 'attack_melee' | 'happy'>('idle');
  const [oppAnim, setOppAnim] = useState<'idle' | 'attack_melee'>('idle');

  const pendingActionRef = useRef<{
    type: 'strike' | 'signature' | 'technique' | 'shield';
    move?: BattleMove;
  } | null>(null);
  const pendingEnemyAttackRef = useRef<{
    curPlayer: BattleFighter;
    curOpp: BattleFighter;
    nextOppHp: number;
    nextOppStatus: CombatStatusState;
    curPStatus: CombatStatusState;
    isSig: boolean;
    tech?: BattleMove;
    moveName: string;
    movePower: number;
    moveEl: AttackElement;
    oppSpObj?: DigimonSpecies;
    guardMult: number;
    clearedSoFar: number;
    bitsSoFar: number;
    expSoFar: number;
    shardsSoFar: number;
    coresSoFar: number;
    pHits: number;
    aUses: number;
    usedMiracle: boolean;
    curBossName: string;
    curBossSpeciesId: string;
  } | null>(null);
  const wasOpenRef = useRef<boolean>(isOpen);
  const moveUsageCountsRef = useRef<Record<string, number>>({});
  const vfxIdRef = useRef<number>(1);
  const timingIdRef = useRef<number>(1);
  const waveCompleteRef = useRef<boolean>(false);
  const reportedRef = useRef<boolean>(false);

  const combatBonuses = useMemo(() => getCombinedCombatBonuses(pet), [pet]);
  const assistSpecies = useMemo(() => getActiveBattleAssistSpecies(pet), [pet]);

  const activeSpec = useMemo(
    () => TRIAL_ELEMENT_SPECS.find((s) => s.id === selectedElementId) || TRIAL_ELEMENT_SPECS[0],
    [selectedElementId]
  );

  const activeMultiplier = useMemo(() => {
    const sum = selectedModifiers.reduce((acc, modId) => {
      const m = TRIAL_MODIFIERS.find((x) => x.id === modId);
      return acc + (m ? m.multAdd : 0);
    }, 1.0);
    return Number(sum.toFixed(2));
  }, [selectedModifiers]);

  const hasNoItems = selectedModifiers.includes('no_items');
  const hasFoeCharged = selectedModifiers.includes('foe_charged');
  const hasGlassCannon = selectedModifiers.includes('glass_cannon');
  const hasIronWall = selectedModifiers.includes('iron_wall');

  const partnerMaxHp = useMemo(() => {
    if (!species) return 100;
    const base = getEffectiveBattleStats(pet, species);
    return Math.max(40, Math.round(base.maxHp * combatBonuses.hpMult));
  }, [pet, species, combatBonuses.hpMult]);

  const currentPersistentHp = useMemo(() => {
    if (!species) return 0;
    const base = getEffectiveBattleStats(pet, species);
    return Math.min(partnerMaxHp, getEffectivePetCurrentHp(pet, base.maxHp));
  }, [pet, species, partnerMaxHp]);

  const hasEnoughEnergy = pet.energy >= BATTLE_ENERGY_COST;
  const trialsCleared = pet.companionSystems?.trialsCleared ?? 0;
  const bestTrialMult = pet.companionSystems?.bestTrialMult ?? 0;

  useEffect(() => {
    const wasOpen = wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!isOpen) {
      if (wasOpen) {
        digimonVoice.stopSpeaking();
      }
      setPhase('lobby');
      setTimingEvent(null);
      setActiveVfx(null);
      pendingActionRef.current = null;
      pendingEnemyAttackRef.current = null;
    }
  }, [isOpen]);

  const toggleModifier = (modId: TrialModifierId) => {
    sound.playButton();
    setSelectedModifiers((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  const spawnWave = useCallback(
    (
      targetWave: number,
      spec: TrialElementSpec,
      carryHp: number | null,
      carryMp: number | null,
      carrySp: number,
      glassCannon: boolean,
      ironWall: boolean,
      foeCharged: boolean
    ) => {
      if (!species) return;
      const base = getEffectiveBattleStats(pet, species);
      const maxHp = Math.max(40, Math.round(base.maxHp * combatBonuses.hpMult));
      const maxMp = Math.max(30, Math.round(base.maxMp * combatBonuses.mpMult) + combatBonuses.startMpBonus);
      const pHp =
        carryHp === null
          ? Math.max(1, Math.min(maxHp, getEffectivePetCurrentHp(pet, base.maxHp)))
          : Math.max(1, Math.min(maxHp, carryHp));

      const pMp =
        carryMp === null
          ? Math.max(0, Math.min(maxMp, getEffectivePetCurrentMp(pet, base.maxMp)))
          : Math.max(0, Math.min(maxMp, carryMp));

      const pFighter: BattleFighter = {
        id: 'trial-player',
        name: pet.nickname?.trim() || species.name,
        speciesId: species.id,
        stage: pet.stage,
        crest: species.crest,
        element: getSpeciesElementType(species),
        currentHp: pHp,
        maxHp,
        mp: pMp,
        maxMp,
        sp: carrySp,
        atk: Math.round(base.offense * combatBonuses.atkMult * (glassCannon ? 1.22 : 1.0)),
        def: Math.round(base.defense * combatBonuses.defMult),
        spd: Math.round(base.speed * combatBonuses.spdMult),
        brains: Math.round(base.brains * combatBonuses.brainsMult),
        signatureMove: species.signatureMove,
        equippedMoves: getEquippedBattleMoves(pet, species),
        isPlayer: true,
      };

      const isBoss = targetWave === 3;
      const oppSp = isBoss
        ? pickSpeciesFromPool(spec.bossPool, 'mega')
        : pickSpeciesFromPool(spec.guardPool, targetWave === 1 ? 'champion' : 'ultimate');
      const oppBase = getBaseBattleStatsForSpecies(oppSp);
      const waveScale = targetWave === 1 ? 0.88 : targetWave === 2 ? 1.05 : 1.24;
      const hpScale = ironWall ? 1.3 : 1.0;
      const defScale = ironWall ? 1.2 : 1.0;
      const atkScale = glassCannon ? 1.3 : 1.0;

      const oppMaxHp = Math.max(
        64,
        Math.round((base.maxHp * 0.6 + oppBase.maxHp * 0.4) * waveScale * hpScale)
      );

      const oFighter: BattleFighter = {
        id: `trial-opp-${targetWave}`,
        name: isBoss ? `Apex ${oppSp.name}` : `Trial ${oppSp.name}`,
        speciesId: oppSp.id,
        stage: oppSp.stage,
        crest: oppSp.crest,
        element: spec.attackElement,
        currentHp: oppMaxHp,
        maxHp: oppMaxHp,
        mp: Math.max(50, Math.round(base.maxMp * waveScale)),
        maxMp: Math.max(50, Math.round(base.maxMp * waveScale)),
        sp: foeCharged ? 35 : isBoss ? 25 : 0,
        atk: Math.max(12, Math.round((base.offense * 0.6 + oppBase.offense * 0.4) * waveScale * 0.92 * atkScale)),
        def: Math.max(10, Math.round((base.defense * 0.6 + oppBase.defense * 0.4) * waveScale * 0.88 * defScale)),
        spd: Math.max(10, Math.round((base.speed * 0.6 + oppBase.speed * 0.4) * waveScale * 0.9)),
        brains: Math.max(10, Math.round(base.brains * waveScale * 0.88)),
        signatureMove: oppSp.signatureMove,
        equippedMoves: getOpponentTechniquesForSpecies(oppSp),
        isPlayer: false,
      };

      const initOppStatus = createInitialCombatStatus();
      if (foeCharged) {
        initOppStatus.charged = true;
      }

      waveCompleteRef.current = false;
      pendingEnemyAttackRef.current = null;
      setBossName(oFighter.name);
      setBossSpeciesId(oppSp.id);
      setPlayerFighter(pFighter);
      setOppFighter(oFighter);
      setPlayerStatus(createInitialCombatStatus());
      setOppStatus(initOppStatus);
      setTurnBusy(false);
      setAssistUsedThisWave(false);
      setMiracleUsedThisWave(false);
      setCombatLogs([
        `Wave ${targetWave}/3 (${spec.title}): ${oFighter.name} enters the arena!`,
      ]);
      prewarmDigimonBattleCries({
        speciesId: species.id,
        stage: pet.stage,
        species,
        moveName: species.signatureMove.name,
        equippedMoveNames: (pFighter.equippedMoves || []).map((m) => m.name),
        basicAttackName: 'Strike',
        opponent: {
          speciesId: oppSp.id,
          stage: oppSp.stage,
          species: oppSp,
          moveName: oppSp.signatureMove.name,
        },
      });
    },
    [pet, species, combatBonuses]
  );

  const finalizeTrial = useCallback(
    (payload: {
      won: boolean;
      cleared: number;
      bits: number;
      exp: number;
      shards: number;
      cores: number;
      scrollId?: string;
      remHp: number;
      remMp?: number;
      maxHp: number;
      bName: string;
      bSpeciesId: string;
      pHits: number;
      aUses: number;
    }) => {
      if (!reportedRef.current) {
        reportedRef.current = true;
        onCompleteTrial({
          won: payload.won,
          wavesCleared: payload.cleared,
          elementId: selectedElementId,
          modifiers: [...selectedModifiers],
          multiplier: activeMultiplier,
          bitsEarned: payload.bits,
          battleExpEarned: payload.exp,
          shardsEarned: payload.shards,
          bossCoresEarned: payload.cores,
          unlockedScrollId: payload.scrollId,
          perfectHits: payload.pHits,
          assistUses: payload.aUses,
          moveUsageCounts: { ...moveUsageCountsRef.current },
          remainingHp: payload.remHp,
          remainingMp: payload.remMp ?? playerFighter?.mp,
          maxHp: payload.maxHp,
          bossSpeciesId: payload.bSpeciesId,
          bossName: payload.bName,
          winElement: species ? getSpeciesElementType(species) : undefined,
        });
      }
      setPhase('summary');
    },
    [onCompleteTrial, selectedElementId, selectedModifiers, activeMultiplier, species, playerFighter?.mp]
  );

  const handleStartTrial = () => {
    if (!species || pet.stage === 'egg' || pet.isDead || currentPersistentHp <= 0 || !hasEnoughEnergy) {
      sound.playAlert();
      return;
    }
    sound.playButton();
    reportedRef.current = false;
    moveUsageCountsRef.current = {};
    setWaveNumber(1);
    setWavesCleared(0);
    setTrialWon(false);
    setBitsEarned(0);
    setExpEarned(0);
    setShardsEarned(0);
    setCoresEarned(0);
    setUnlockedScrollId(undefined);
    setPerfectHits(0);
    setAssistUses(0);
    setComboStreak(0);
    spawnWave(
      1,
      activeSpec,
      null,
      null,
      0,
      hasGlassCannon,
      hasIronWall,
      hasFoeCharged
    );
    setPhase('combat');
  };

  const executeEnemyAttack = useCallback(
    (
      payload: NonNullable<typeof pendingEnemyAttackRef.current>,
      activeGuardQuality?: 'perfect' | 'good' | 'miss'
    ) => {
      const {
        curPlayer,
        curOpp,
        nextOppHp,
        nextOppStatus,
        curPStatus,
        isSig,
        tech,
        moveName,
        movePower,
        moveEl,
        oppSpObj,
        guardMult,
        clearedSoFar,
        bitsSoFar,
        expSoFar,
        shardsSoFar,
        coresSoFar,
        pHits,
        aUses,
        usedMiracle,
        curBossName,
        curBossSpeciesId,
      } = payload;

      const activeGuardMult =
        activeGuardQuality === 'perfect'
          ? 0.65
          : activeGuardQuality === 'good'
          ? 0.82
          : 1.0;
      const bonusMp =
        activeGuardQuality === 'perfect'
          ? getBattleMpGain('perfectGuard', curPlayer.stage, 6)
          : activeGuardQuality === 'good'
          ? getBattleMpGain('goodGuard', curPlayer.stage, 3)
          : 0;
      const bonusSp = activeGuardQuality === 'perfect' ? 8 : activeGuardQuality === 'good' ? 4 : 0;

      setOppAnim('attack_melee');
      playDigimonBattleCry({
        speciesId: curOpp.speciesId,
        stage: curOpp.stage,
        species: oppSpObj,
        kind: isSig || Boolean(tech) ? 'cast' : 'lunge',
        moveName,
        isSignatureOrSpecial: isSig || Boolean(tech),
        actor: 'opponent',
      });
      setActiveVfx({
        id: vfxIdRef.current++,
        attacker: 'opponent',
        attackerSpeciesId: curOpp.speciesId,
        spec: isSig
          ? classifyAttackVisual(curOpp.signatureMove, oppSpObj)
          : tech
          ? classifyAttackVisual(tech, oppSpObj)
          : getBasicAttackVisual(moveEl, oppSpObj),
        moveName,
      });

      const res = resolveTacticalAttack({
        attacker: { ...curOpp, currentHp: nextOppHp },
        defender: curPlayer,
        attackerStatus: nextOppStatus,
        defenderStatus: curPStatus,
        movePower,
        moveElement: moveEl,
        isSignature: isSig,
        isTechnique: Boolean(tech),
        tacticalEffect: isSig
          ? inferSignatureTacticalEffect(curOpp.signatureMove.type)
          : tech?.tacticalEffect,
      });

      const rawDmg = res.dodged ? 0 : Math.max(1, Math.round(res.damage * guardMult * activeGuardMult));
      let finalPlayerHp = Math.max(0, curPlayer.currentHp - rawDmg);
      let miracleTriggered = false;
      if (finalPlayerHp <= 0 && combatBonuses.miracleSurvive && !usedMiracle) {
        finalPlayerHp = Math.max(1, Math.round(curPlayer.maxHp * 0.2));
        miracleTriggered = true;
        setMiracleUsedThisWave(true);
      }

      const oppUpdated: BattleFighter = {
        ...curOpp,
        currentHp: Math.min(curOpp.maxHp, nextOppHp + res.drainHeal),
        mp: tech
          ? Math.max(0, (curOpp.mp || 0) - getScaledMoveMpCost(tech, curOpp.maxMp))
          : curOpp.mp,
        sp: isSig ? 0 : Math.min(100, curOpp.sp + 20),
      };

      setOppFighter(oppUpdated);
      setOppStatus(res.nextAttackerStatus);
      setPlayerStatus({ ...res.nextDefenderStatus, defending: false });
      setPlayerFighter({
        ...curPlayer,
        currentHp: finalPlayerHp,
        mp: Math.min(curPlayer.maxMp || 100, (curPlayer.mp || 0) + bonusMp),
        sp: Math.min(100, curPlayer.sp + bonusSp),
      });

      const guardNote =
        activeGuardQuality === 'perfect'
          ? ' [PERFECT GUARD!]'
          : activeGuardQuality === 'good'
          ? ' [GUARDED]'
          : '';

      if (res.dodged) {
        setCombatLogs((prev) => [`${curPlayer.name} dodged ${moveName}!`, ...prev].slice(0, 6));
      } else {
        sound.playPunch();
        triggerHaptic(activeGuardQuality === 'perfect' ? 'light' : 'medium');
        setCombatLogs((prev) =>
          [
            `${curOpp.name} used ${moveName} for ${rawDmg} DMG!${guardNote}${
              miracleTriggered ? ' Miracle Reboot saved you!' : ''
            }`,
            ...prev,
          ].slice(0, 6)
        );
      }

      window.setTimeout(() => {
        setOppAnim('idle');
        setActiveVfx(null);
        setTimingEvent(null);
        if (finalPlayerHp <= 0) {
          sound.playAlert();
          finalizeTrial({
            won: false,
            cleared: clearedSoFar,
            bits: bitsSoFar,
            exp: expSoFar,
            shards: shardsSoFar,
            cores: coresSoFar,
            remHp: 0,
            maxHp: curPlayer.maxHp,
            bName: curBossName,
            bSpeciesId: curBossSpeciesId,
            pHits,
            aUses,
          });
        } else {
          setTurnBusy(false);
        }
      }, 420);
    },
    [combatBonuses.miracleSurvive, finalizeTrial]
  );

  const runEnemyTurn = useCallback(
    (
      curPlayer: BattleFighter,
      curOpp: BattleFighter,
      curPStatus: CombatStatusState,
      curOStatus: CombatStatusState,
      clearedSoFar: number,
      bitsSoFar: number,
      expSoFar: number,
      shardsSoFar: number,
      coresSoFar: number,
      pHits: number,
      aUses: number,
      usedMiracle: boolean,
      guardMult: number,
      curWave: number,
      curBossName: string,
      curBossSpeciesId: string
    ) => {
      window.setTimeout(() => {
        if (waveCompleteRef.current) return;

        const dotOpp = tickEndOfTurnStatuses(curOpp, curOStatus);
        const nextOppHp = Math.max(0, curOpp.currentHp - dotOpp.totalDotDamage);
        const nextOppStatus = dotOpp.nextStatus;
        if (dotOpp.totalDotDamage > 0) {
          setCombatLogs((prev) =>
            [`${curOpp.name} took ${dotOpp.totalDotDamage} status DMG!`, ...prev].slice(0, 6)
          );
        }

        if (nextOppHp <= 0) {
          waveCompleteRef.current = true;
          const nextCleared = clearedSoFar + 1;
          const baseBits = curWave === 1 ? 38 : curWave === 2 ? 60 : 95;
          const baseExp = curWave === 1 ? 20 : curWave === 2 ? 32 : 52;
          const winBits = Math.round(baseBits * activeMultiplier * combatBonuses.bitsMult);
          const winExp = Math.round(baseExp * activeMultiplier);
          const winShards = curWave === 3 ? Math.max(2, Math.round(2 * activeMultiplier)) : 1;
          const isFinalClear = curWave >= 3;
          const winCores = isFinalClear && activeMultiplier >= 1.7 ? 1 : 0;
          const dropScroll =
            isFinalClear && (activeMultiplier >= 1.5 || Math.random() < 0.55)
              ? rollRandomSkillScrollId()
              : undefined;

          const nextBits = bitsSoFar + winBits;
          const nextExp = expSoFar + winExp;
          const nextShards = shardsSoFar + winShards;
          const nextCores = coresSoFar + winCores;

          setWavesCleared(nextCleared);
          setBitsEarned(nextBits);
          setExpEarned(nextExp);
          setShardsEarned(nextShards);
          setCoresEarned(nextCores);
          if (dropScroll) setUnlockedScrollId(dropScroll);
          sound.playSuccess();
          window.setTimeout(() => {
            if (isFinalClear) {
              setTrialWon(true);
              finalizeTrial({
                won: true,
                cleared: nextCleared,
                bits: nextBits,
                exp: nextExp,
                shards: nextShards,
                cores: nextCores,
                scrollId: dropScroll,
                remHp: curPlayer.currentHp,
                maxHp: curPlayer.maxHp,
                bName: curBossName,
                bSpeciesId: curBossSpeciesId,
                pHits,
                aUses,
              });
            } else {
              const nw = curWave + 1;
              setWaveNumber(nw);
              spawnWave(
                nw,
                activeSpec,
                curPlayer.currentHp,
                curPlayer.mp ?? 40,
                curPlayer.sp,
                hasGlassCannon,
                hasIronWall,
                hasFoeCharged
              );
            }
          }, 460);
          return;
        }

        if (nextOppStatus.stunned) {
          const stunnedStatus = { ...nextOppStatus, stunned: false };
          setOppFighter({ ...curOpp, currentHp: nextOppHp });
          setOppStatus(stunnedStatus);
          setCombatLogs((prev) => [`${curOpp.name} is Stunned & couldn't act!`, ...prev].slice(0, 6));
          setTurnBusy(false);
          return;
        }

        const oppSpObj = DIGIMON_DATABASE[curOpp.speciesId];

        const aiChoice = chooseSmartAiAction({
          opponent: { ...curOpp, currentHp: nextOppHp },
          player: curPlayer,
          oppStatus: nextOppStatus,
          playerStatus: curPStatus,
          oppSpecies: oppSpObj,
          preferSpecialBias: curWave >= 3 ? 0.14 : 0.06,
        });

        if (aiChoice.kind === 'shield') {
          const healedMp = Math.min(curOpp.maxMp || 80, (curOpp.mp || 0) + 12);
          setOppFighter({ ...curOpp, currentHp: nextOppHp, mp: healedMp, sp: Math.min(100, curOpp.sp + 15) });
          setOppStatus({ ...nextOppStatus, defending: true, charged: false });
          setCombatLogs((prev) => [`${curOpp.name} braced in Trial Guard!`, ...prev].slice(0, 6));
          setTurnBusy(false);
          return;
        }

        if (aiChoice.kind === 'charge') {
          setOppFighter({
            ...curOpp,
            currentHp: nextOppHp,
            mp: Math.min(curOpp.maxMp || 80, (curOpp.mp || 0) + 16),
            sp: Math.min(100, curOpp.sp + 30),
          });
          setOppStatus({ ...nextOppStatus, defending: false, charged: true });
          setCombatLogs((prev) => [`${curOpp.name} charged energy!`, ...prev].slice(0, 6));
          setTurnBusy(false);
          return;
        }

        const isSig = aiChoice.kind === 'signature';
        const tech = aiChoice.kind === 'technique' ? aiChoice.move : undefined;
        const moveName = isSig
          ? curOpp.signatureMove.name
          : tech
          ? tech.name
          : 'Trial Strike';
        const movePower = isSig ? curOpp.signatureMove.power : tech ? tech.power : 26;
        const moveEl: AttackElement = isSig
          ? mapMoveTypeToElement(curOpp.signatureMove, oppSpObj)
          : tech
          ? tech.element
          : curOpp.element || 'neutral';

        const attackPayload: NonNullable<typeof pendingEnemyAttackRef.current> = {
          curPlayer,
          curOpp,
          nextOppHp,
          nextOppStatus,
          curPStatus,
          isSig,
          tech,
          moveName,
          movePower,
          moveEl,
          oppSpObj,
          guardMult,
          clearedSoFar,
          bitsSoFar,
          expSoFar,
          shardsSoFar,
          coresSoFar,
          pHits,
          aUses,
          usedMiracle,
          curBossName,
          curBossSpeciesId,
        };

        pendingEnemyAttackRef.current = attackPayload;
        setTimingEvent({
          id: timingIdRef.current++,
          mode: 'guard',
          durationMs: 920,
          label: `INCOMING ${moveName.toUpperCase()} — GUARD NOW!`,
        });
        return;
      }, 360);
    },
    [
      activeMultiplier,
      activeSpec,
      combatBonuses.bitsMult,
      executeEnemyAttack,
      finalizeTrial,
      hasFoeCharged,
      hasGlassCannon,
      hasIronWall,
      spawnWave,
    ]
  );

  const handleTimingResult = useCallback(
    (mode: BattleTimingMode, quality: 'perfect' | 'good' | 'miss') => {
      const pendingEnemy = pendingEnemyAttackRef.current;
      if (pendingEnemy) {
        pendingEnemyAttackRef.current = null;
        let nextPHits = pendingEnemy.pHits;
        if (quality === 'perfect') {
          nextPHits += 1;
          setComboStreak((c) => Math.min(5, c + 1));
          setPerfectHits((h) => h + 1);
        } else if (quality === 'miss') {
          setComboStreak(0);
        }
        executeEnemyAttack({ ...pendingEnemy, pHits: nextPHits }, quality);
        return;
      }

      const pending = pendingActionRef.current;
      pendingActionRef.current = null;
      setTimingEvent(null);
      if (!pending || !playerFighter || !oppFighter) {
        setTurnBusy(false);
        return;
      }

      let nextCombo = comboStreak;
      let nextPerfectHits = perfectHits;
      if (quality === 'perfect') {
        nextCombo = Math.min(5, comboStreak + 1);
        nextPerfectHits += 1;
        setComboStreak(nextCombo);
        setPerfectHits(nextPerfectHits);
      } else if (quality === 'miss') {
        nextCombo = 0;
        setComboStreak(0);
      }

      if (mode === 'guard') {
        const shieldMult =
          (quality === 'perfect' ? 0.5 : quality === 'good' ? 0.72 : 1.0) *
          Math.max(0.5, 1 - combatBonuses.shieldBonusPct);
        const mpGain = getBattleMpGain('shield', playerFighter.stage, 8) + combatBonuses.shieldMpGain;
        const nextPlayer: BattleFighter = {
          ...playerFighter,
          mp: Math.min(playerFighter.maxMp || 100, (playerFighter.mp || 0) + mpGain),
          sp: Math.min(100, playerFighter.sp + 15),
        };
        const nextPStatus: CombatStatusState = { ...playerStatus, defending: true, charged: false };
        setPlayerFighter(nextPlayer);
        setPlayerStatus(nextPStatus);
        setCombatLogs((prev) =>
          [`${playerFighter.name} guarded (${quality.toUpperCase()}) & gained +${mpGain} MP!`, ...prev].slice(0, 6)
        );
        runEnemyTurn(
          nextPlayer,
          oppFighter,
          nextPStatus,
          oppStatus,
          wavesCleared,
          bitsEarned,
          expEarned,
          shardsEarned,
          coresEarned,
          nextPerfectHits,
          assistUses,
          miracleUsedThisWave,
          shieldMult,
          waveNumber,
          bossName,
          bossSpeciesId
        );
        return;
      }

      const comboMult = nextCombo > 0 ? 1 + nextCombo * 0.05 : 1.0;
      const timingMult =
        quality === 'perfect'
          ? (1.28 + combatBonuses.perfectTimingBonus) * comboMult
          : quality === 'good'
          ? 1.08 * comboMult
          : 0.92;

      const isSig = pending.type === 'signature';
      const isTech = pending.type === 'technique' && Boolean(pending.move);
      const movePower = isSig
        ? playerFighter.signatureMove.power
        : isTech && pending.move
        ? pending.move.power
        : 28;
      const moveEl = isSig
        ? mapMoveTypeToElement(playerFighter.signatureMove, species)
        : isTech && pending.move
        ? pending.move.element
        : getSpeciesElementType(species);
      const moveName = isSig
        ? playerFighter.signatureMove.name
        : isTech && pending.move
        ? pending.move.name
        : 'Strike';

      setPlayerAnim('attack_melee');
      playDigimonBattleCry({
        speciesId: playerFighter.speciesId,
        stage: playerFighter.stage,
        species,
        kind: isSig || isTech ? 'cast' : 'lunge',
        moveName,
        isSignatureOrSpecial: isSig || isTech,
        actor: 'player',
      });
      setActiveVfx({
        id: vfxIdRef.current++,
        attacker: 'player',
        attackerSpeciesId: playerFighter.speciesId,
        spec: isSig
          ? classifyAttackVisual(playerFighter.signatureMove, species)
          : isTech && pending.move
          ? classifyAttackVisual(pending.move, species)
          : getBasicAttackVisual(moveEl, species),
        moveName,
      });

      const res = resolveTacticalAttack({
        attacker: playerFighter,
        defender: oppFighter,
        attackerStatus: playerStatus,
        defenderStatus: oppStatus,
        movePower,
        moveElement: moveEl,
        isSignature: isSig,
        isTechnique: isTech,
        tacticalEffect: isSig
          ? inferSignatureTacticalEffect(playerFighter.signatureMove.type)
          : pending.move?.tacticalEffect,
        bonusCritChance: combatBonuses.critChanceBonus,
        timingDamageMult: timingMult,
      });

      if (isTech && pending.move && !res.dodged) {
        moveUsageCountsRef.current[pending.move.id] =
          (moveUsageCountsRef.current[pending.move.id] || 0) + 1;
      }

      let dmg = res.damage;
      if (res.isCrit && combatBonuses.critDamageBonus > 0) {
        dmg = Math.round(dmg * (1 + combatBonuses.critDamageBonus));
      }
      if (res.typeMult > 1.05 && combatBonuses.superEffectiveBonus > 0) {
        dmg = Math.round(dmg * (1 + combatBonuses.superEffectiveBonus));
      }

      const vampHeal =
        combatBonuses.lifestealPct > 0 ? Math.round(dmg * combatBonuses.lifestealPct) : 0;
      const totalHeal = res.drainHeal + vampHeal;
      const nextPlayerHp = Math.max(
        1,
        Math.min(playerFighter.maxHp, playerFighter.currentHp + totalHeal - res.recoilDamage)
      );
      const nextOppHp = res.dodged ? oppFighter.currentHp : Math.max(0, oppFighter.currentHp - dmg);

      const nextDefenderStatus = { ...res.nextDefenderStatus };
      if (
        !res.dodged &&
        combatBonuses.statusChancePct > 0 &&
        nextDefenderStatus.burnTurns <= 0 &&
        Math.random() < combatBonuses.statusChancePct
      ) {
        nextDefenderStatus.burnTurns = 2;
      }

      const nextPlayer: BattleFighter = {
        ...playerFighter,
        currentHp: nextPlayerHp,
        mp:
          isTech && pending.move
            ? Math.max(
                0,
                (playerFighter.mp || 0) - getScaledMoveMpCost(pending.move, playerFighter.maxMp)
              )
            : playerFighter.mp,
        sp: isSig ? 0 : Math.min(100, playerFighter.sp + 18 + combatBonuses.strikeSpBonus),
      };
      const nextOpp: BattleFighter = {
        ...oppFighter,
        currentHp: nextOppHp,
      };

      setPlayerFighter(nextPlayer);
      setOppFighter(nextOpp);
      setPlayerStatus(res.nextAttackerStatus);
      setOppStatus(nextDefenderStatus);

      if (res.dodged) {
        setCombatLogs((prev) => [`${oppFighter.name} dodged ${moveName}!`, ...prev].slice(0, 6));
      } else {
        sound.playBlast();
        triggerHaptic('medium');
        setCombatLogs((prev) =>
          [
            `${playerFighter.name} used ${moveName} (${quality.toUpperCase()}) for ${dmg} DMG!${
              vampHeal > 0 ? ` +${vampHeal} HP` : ''
            }`,
            ...prev,
          ].slice(0, 6)
        );
      }

      window.setTimeout(() => {
        setPlayerAnim('idle');
        setActiveVfx(null);
        if (nextOppHp <= 0) {
          waveCompleteRef.current = true;
          const nextCleared = wavesCleared + 1;
          const baseBits = waveNumber === 1 ? 38 : waveNumber === 2 ? 60 : 95;
          const baseExp = waveNumber === 1 ? 20 : waveNumber === 2 ? 32 : 52;
          const winBits = Math.round(baseBits * activeMultiplier * combatBonuses.bitsMult);
          const winExp = Math.round(baseExp * activeMultiplier);
          const winShards = waveNumber === 3 ? Math.max(2, Math.round(2 * activeMultiplier)) : 1;
          const isFinalClear = waveNumber >= 3;
          const winCores = isFinalClear && activeMultiplier >= 1.7 ? 1 : 0;
          const dropScroll =
            isFinalClear && (activeMultiplier >= 1.5 || Math.random() < 0.55)
              ? rollRandomSkillScrollId()
              : undefined;

          const nextBits = bitsEarned + winBits;
          const nextExp = expEarned + winExp;
          const nextShards = shardsEarned + winShards;
          const nextCores = coresEarned + winCores;

          setWavesCleared(nextCleared);
          setBitsEarned(nextBits);
          setExpEarned(nextExp);
          setShardsEarned(nextShards);
          setCoresEarned(nextCores);
          if (dropScroll) setUnlockedScrollId(dropScroll);
          sound.playVictory();
          window.setTimeout(() => {
            if (isFinalClear) {
              setTrialWon(true);
              finalizeTrial({
                won: true,
                cleared: nextCleared,
                bits: nextBits,
                exp: nextExp,
                shards: nextShards,
                cores: nextCores,
                scrollId: dropScroll,
                remHp: nextPlayer.currentHp,
                maxHp: nextPlayer.maxHp,
                bName: bossName,
                bSpeciesId: bossSpeciesId,
                pHits: nextPerfectHits,
                aUses: assistUses,
              });
            } else {
              const nw = waveNumber + 1;
              setWaveNumber(nw);
              spawnWave(
                nw,
                activeSpec,
                nextPlayer.currentHp,
                nextPlayer.mp ?? 40,
                nextPlayer.sp,
                hasGlassCannon,
                hasIronWall,
                hasFoeCharged
              );
            }
          }, 420);
          return;
        }
        runEnemyTurn(
          nextPlayer,
          nextOpp,
          res.nextAttackerStatus,
          nextDefenderStatus,
          wavesCleared,
          bitsEarned,
          expEarned,
          shardsEarned,
          coresEarned,
          nextPerfectHits,
          assistUses,
          miracleUsedThisWave,
          1.0,
          waveNumber,
          bossName,
          bossSpeciesId
        );
      }, 420);
    },
    [
      activeMultiplier,
      activeSpec,
      assistUses,
      bitsEarned,
      bossName,
      bossSpeciesId,
      combatBonuses,
      comboStreak,
      coresEarned,
      executeEnemyAttack,
      expEarned,
      finalizeTrial,
      hasFoeCharged,
      hasGlassCannon,
      hasIronWall,
      miracleUsedThisWave,
      oppFighter,
      oppStatus,
      perfectHits,
      playerFighter,
      playerStatus,
      runEnemyTurn,
      shardsEarned,
      spawnWave,
      species,
      waveNumber,
      wavesCleared,
    ]
  );

  const launchPlayerAction = (
    type: 'strike' | 'signature' | 'technique' | 'shield' | 'charge' | 'assist',
    move?: BattleMove
  ) => {
    if (turnBusy || timingEvent || !playerFighter || !oppFighter || waveCompleteRef.current) return;

    if (type === 'charge') {
      sound.playButton();
      setTurnBusy(true);
      const nextPlayer: BattleFighter = {
        ...playerFighter,
        mp: Math.min(
          playerFighter.maxMp || 100,
          (playerFighter.mp || 0) + getBattleMpGain('charge', playerFighter.stage, 18)
        ),
        sp: Math.min(100, playerFighter.sp + 34),
      };
      const nextPStatus: CombatStatusState = { ...playerStatus, defending: false, charged: true };
      setPlayerFighter(nextPlayer);
      setPlayerStatus(nextPStatus);
      setCombatLogs((prev) => [`${playerFighter.name} charged SP & MP!`, ...prev].slice(0, 6));
      runEnemyTurn(
        nextPlayer,
        oppFighter,
        nextPStatus,
        oppStatus,
        wavesCleared,
        bitsEarned,
        expEarned,
        shardsEarned,
        coresEarned,
        perfectHits,
        assistUses,
        miracleUsedThisWave,
        1.0,
        waveNumber,
        bossName,
        bossSpeciesId
      );
      return;
    }

    if (type === 'assist') {
      if (!assistSpecies || assistUsedThisWave) {
        sound.playAlert();
        return;
      }
      sound.playEvolution();
      setTurnBusy(true);
      setAssistUsedThisWave(true);
      const nextAssists = assistUses + 1;
      setAssistUses(nextAssists);

      const outcome = resolveAssistStrike({
        assistSpecies,
        playerFighter,
        opponentFighter: oppFighter,
        playerStatus,
        opponentStatus: oppStatus,
      });
      const nextOpp: BattleFighter = {
        ...oppFighter,
        currentHp: Math.max(0, oppFighter.currentHp - outcome.damage),
      };
      const nextPlayer: BattleFighter = {
        ...playerFighter,
        currentHp: Math.min(playerFighter.maxHp, playerFighter.currentHp + outcome.healHp),
        mp: Math.min(playerFighter.maxMp || 100, (playerFighter.mp || 0) + outcome.restoreMp),
        sp: Math.min(100, playerFighter.sp + outcome.restoreSp),
      };
      setPlayerFighter(nextPlayer);
      setOppFighter(nextOpp);
      setPlayerStatus(outcome.nextPlayerStatus);
      setOppStatus(outcome.nextOpponentStatus);
      setCombatLogs((prev) =>
        [`ASSIST! ${assistSpecies.name} dealt ${outcome.damage} DMG!`, ...prev].slice(0, 6)
      );
      if (nextOpp.currentHp <= 0) {
        waveCompleteRef.current = true;
        const nextCleared = wavesCleared + 1;
        const baseBits = waveNumber === 1 ? 38 : waveNumber === 2 ? 60 : 95;
        const baseExp = waveNumber === 1 ? 20 : waveNumber === 2 ? 32 : 52;
        const winBits = Math.round(baseBits * activeMultiplier * combatBonuses.bitsMult);
        const winExp = Math.round(baseExp * activeMultiplier);
        const winShards = waveNumber === 3 ? Math.max(2, Math.round(2 * activeMultiplier)) : 1;
        const isFinalClear = waveNumber >= 3;
        const winCores = isFinalClear && activeMultiplier >= 1.7 ? 1 : 0;
        const dropScroll =
          isFinalClear && (activeMultiplier >= 1.5 || Math.random() < 0.55)
            ? rollRandomSkillScrollId()
            : undefined;

        const nextBits = bitsEarned + winBits;
        const nextExp = expEarned + winExp;
        const nextShards = shardsEarned + winShards;
        const nextCores = coresEarned + winCores;

        setWavesCleared(nextCleared);
        setBitsEarned(nextBits);
        setExpEarned(nextExp);
        setShardsEarned(nextShards);
        setCoresEarned(nextCores);
        if (dropScroll) setUnlockedScrollId(dropScroll);
        sound.playVictory();
        window.setTimeout(() => {
          if (isFinalClear) {
            setTrialWon(true);
            finalizeTrial({
              won: true,
              cleared: nextCleared,
              bits: nextBits,
              exp: nextExp,
              shards: nextShards,
              cores: nextCores,
              scrollId: dropScroll,
              remHp: nextPlayer.currentHp,
              maxHp: nextPlayer.maxHp,
              bName: bossName,
              bSpeciesId: bossSpeciesId,
              pHits: perfectHits,
              aUses: nextAssists,
            });
          } else {
            const nw = waveNumber + 1;
            setWaveNumber(nw);
            spawnWave(
              nw,
              activeSpec,
              nextPlayer.currentHp,
              nextPlayer.mp ?? 40,
              nextPlayer.sp,
              hasGlassCannon,
              hasIronWall,
              hasFoeCharged
            );
          }
        }, 420);
        return;
      }

      runEnemyTurn(
        nextPlayer,
        nextOpp,
        outcome.nextPlayerStatus,
        outcome.nextOpponentStatus,
        wavesCleared,
        bitsEarned,
        expEarned,
        shardsEarned,
        coresEarned,
        perfectHits,
        nextAssists,
        miracleUsedThisWave,
        1.0,
        waveNumber,
        bossName,
        bossSpeciesId
      );
      return;
    }

    if (
      type === 'technique' &&
      move &&
      (playerFighter.mp || 0) < getScaledMoveMpCost(move, playerFighter.maxMp)
    ) {
      sound.playAlert();
      return;
    }
    if (type === 'signature' && playerFighter.sp < 50) {
      sound.playAlert();
      return;
    }

    sound.playButton();
    setTurnBusy(true);
    pendingActionRef.current = { type: type as 'strike' | 'signature' | 'technique' | 'shield', move };
    setTimingEvent({
      id: timingIdRef.current++,
      mode: type === 'shield' ? 'guard' : 'strike',
      durationMs: type === 'shield' ? 820 : 780,
      label:
        type === 'shield'
          ? 'Tap anywhere to Guard!'
          : `Tap anywhere for ${
              type === 'signature' ? playerFighter.signatureMove.name : move?.name || 'Strike'
            }!`,
    });
  };

  const handleUseInTrialRecovery = (tier: HealItemTier) => {
    if (hasNoItems || turnBusy || timingEvent || !playerFighter || !oppFighter || waveCompleteRef.current) {
      sound.playAlert();
      return;
    }
    const stock = getRecoveryStockCount(pet, tier);
    if (stock <= 0) return;

    const spec = HEAL_ITEM_SPECS[tier];
    const canRestore = playerFighter.currentHp < playerFighter.maxHp || spec.mpPercent > 0;
    if (!canRestore) {
      sound.playAlert();
      return;
    }
    if (onUseRecoveryItem && !onUseRecoveryItem(tier, { inBattle: true })) return;

    sound.playMedicine();
    triggerHaptic('medium');

    const healHp = getHealAmountForTier(tier, playerFighter.maxHp);
    const actualHeal = Math.max(
      0,
      Math.min(playerFighter.maxHp, playerFighter.currentHp + healHp) - playerFighter.currentHp
    );
    const maxMp = playerFighter.maxMp || 100;
    const healMp = spec.mpPercent >= 1 ? maxMp : Math.round(maxMp * spec.mpPercent);
    const nextMp = Math.min(maxMp, (playerFighter.mp || 0) + healMp);
    const actualMpGain = Math.max(0, nextMp - (playerFighter.mp || 0));

    const dotRes = tickEndOfTurnStatuses(playerFighter, { ...playerStatus, defending: false });
    const nextHpAfterDot = Math.max(
      0,
      Math.min(playerFighter.maxHp, playerFighter.currentHp + actualHeal) - dotRes.totalDotDamage
    );
    const nextPlayer: BattleFighter = {
      ...playerFighter,
      currentHp: nextHpAfterDot,
      mp: nextMp,
    };

    setPlayerFighter(nextPlayer);
    setPlayerStatus(dotRes.nextStatus);
    setPlayerAnim('happy');
    setCombatLogs((prev) =>
      [
        `Used ${spec.name}! +${actualHeal} HP${actualMpGain > 0 ? `, +${actualMpGain} MP` : ''}`,
        ...prev,
      ].slice(0, 6)
    );
    setTurnBusy(true);

    window.setTimeout(() => {
      setPlayerAnim('idle');
      if (nextHpAfterDot <= 0) {
        sound.playAlert();
        finalizeTrial({
          won: false,
          cleared: wavesCleared,
          bits: bitsEarned,
          exp: expEarned,
          shards: shardsEarned,
          cores: coresEarned,
          remHp: 0,
          maxHp: playerFighter.maxHp,
          bName: bossName,
          bSpeciesId: bossSpeciesId,
          pHits: perfectHits,
          aUses: assistUses,
        });
        return;
      }
      runEnemyTurn(
        nextPlayer,
        oppFighter,
        dotRes.nextStatus,
        oppStatus,
        wavesCleared,
        bitsEarned,
        expEarned,
        shardsEarned,
        coresEarned,
        perfectHits,
        assistUses,
        miracleUsedThisWave,
        1.0,
        waveNumber,
        bossName,
        bossSpeciesId
      );
    }, 360);
  };

  if (!isOpen) return null;

  return (
    <div className="dv-modal-backdrop fixed inset-0 z-[60] flex items-center justify-center bg-slate-950 p-3 sm:p-4 overflow-y-auto">
      <div data-dv-accent="rose" className={`dv-modal-card w-full max-w-3xl bg-slate-900 border ${phase === 'lobby' ? 'border-rose-500/45' : activeSpec.borderClass} rounded-3xl p-4 sm:p-6 shadow-2xl relative my-auto max-h-[94vh] overflow-y-auto space-y-4 transition-colors`}>
        {/* Header */}
        <div className="flex items-start justify-between gap-2.5">
          <button
            type="button"
            onClick={() => goBack(() => {
              sound.playButton();
              onClose();
            })}
            aria-label="Back"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-rose-300 text-xs font-chakra font-bold">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Risk-Reward Elemental Trials</span>
            </div>
            <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl truncate">
              {activeSpec.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            aria-label="Close Elemental Trials"
            className="dv-modal-close min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* LOBBY */}
        {phase === 'lobby' && (
          <div className="space-y-4">
            {/* Interactive Elemental Portal Chamber */}
            <div className="relative rounded-2xl border border-slate-700/80 bg-[#0b1020] p-3.5 sm:p-4 overflow-hidden space-y-3.5">
              {/* Chamber ambient glow tinted by active portal */}
              <div
                className="absolute inset-0 pointer-events-none transition-all duration-500"
                style={{
                  background: `radial-gradient(circle at 50% 0%, ${PORTAL_THEMES[selectedElementId].floorGlow}, transparent 68%)`,
                }}
              />

              {/* Subtle pixel stone wall grid */}
              <div
                className="absolute inset-0 opacity-20 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              />

              {/* Portal Chamber Header */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-pixel text-[8px] sm:text-[9px] text-cyan-300 tracking-wider">
                    PORTAL CHAMBER
                  </div>
                  <p className="font-chakra text-[11px] text-slate-300">
                    Tap a glowing elemental rift to attune and enter
                  </p>
                </div>
                <div className="px-2.5 py-1 rounded-lg bg-slate-950/85 border border-amber-500/40 text-xs font-chakra font-bold text-amber-300 tabular-nums">
                  {activeMultiplier.toFixed(2)}x Rewards
                </div>
              </div>

              {/* 6 Colored Pixel Elemental Portals with Leaking Elements */}
              <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {TRIAL_ELEMENT_SPECS.map((el) => (
                  <ElementalPortalCard
                    key={el.id}
                    elementId={el.id}
                    title={el.title}
                    selected={el.id === selectedElementId}
                    onClick={() => {
                      sound.playButton();
                      triggerHaptic('light');
                      setSelectedElementId(el.id);
                    }}
                  />
                ))}
              </div>

              {/* Attuned Partner Preview & Launch Bar */}
              <div
                className={`relative z-10 p-3 rounded-xl border ${activeSpec.borderClass} flex flex-col sm:flex-row items-center justify-between gap-3 overflow-hidden`}
              >
                <TrialArenaBackdrop elementId={selectedElementId} subtle />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-slate-950/55 pointer-events-none"
                />
                <div className="relative z-10 flex items-center gap-3 min-w-0">
                  <div className="w-16 h-16 rounded-xl bg-slate-950/80 border border-white/15 flex items-center justify-center shrink-0">
                    <DigimonSprite species={species} action="idle" scale={1.4} auraId={getActivePartnerAura(pet)} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-chakra font-bold text-white text-sm sm:text-base truncate drop-shadow">
                      {activeSpec.title}
                    </div>
                    <p className="text-[11px] font-chakra text-slate-200 line-clamp-2 drop-shadow">
                      {activeSpec.subtitle}
                    </p>
                    <p className="text-[10px] font-chakra text-slate-300 tabular-nums mt-0.5 drop-shadow">
                      HP {currentPersistentHp}/{partnerMaxHp} · Cleared: <strong className="text-amber-300">{trialsCleared}</strong>
                      {bestTrialMult > 0 ? ` · Best: ${bestTrialMult.toFixed(2)}x` : ''}
                    </p>
                  </div>
                </div>

                {(() => {
                  const enterDisabled =
                    !species ||
                    pet.stage === 'egg' ||
                    pet.isDead ||
                    currentPersistentHp <= 0 ||
                    !hasEnoughEnergy;
                  const portalTheme = PORTAL_THEMES[selectedElementId];
                  return (
                    <button
                      type="button"
                      disabled={enterDisabled}
                      onClick={handleStartTrial}
                      className={`relative z-10 w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl font-pixel text-[9px] tracking-wider flex items-center justify-center gap-2 shrink-0 transition-all active:scale-95 border-2 ${
                        enterDisabled
                          ? 'bg-slate-900/95 border-slate-500/70 text-slate-300 cursor-not-allowed opacity-90'
                          : 'text-white cursor-pointer hover:brightness-110'
                      }`}
                      style={
                        enterDisabled
                          ? undefined
                          : {
                              background: `linear-gradient(135deg, ${portalTheme.mid}, ${portalTheme.rim})`,
                              borderColor: portalTheme.inner,
                              boxShadow: `0 0 22px ${portalTheme.glow}, inset 0 1px 0 rgba(255,255,255,0.35)`,
                              textShadow: '0 1px 3px rgba(0,0,0,0.85)',
                            }
                      }
                    >
                      <Swords className="w-4 h-4 drop-shadow" />
                      <span>
                        {currentPersistentHp <= 0
                          ? 'HEAL FIRST'
                          : !hasEnoughEnergy
                          ? `NEED ${BATTLE_ENERGY_COST} EN`
                          : 'ENTER PORTAL'}
                      </span>
                    </button>
                  );
                })()}
              </div>
            </div>

            {(!hasEnoughEnergy || currentPersistentHp <= 0) && (
              <div className="px-3.5 py-2.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs font-chakra text-rose-200 flex items-center gap-2">
                <HeartPulse className="w-4 h-4 shrink-0 text-rose-400" />
                <span>
                  {currentPersistentHp <= 0
                    ? 'Partner HP is 0 — heal with Recovery Disks before entering a Trial.'
                    : `Requires ${BATTLE_ENERGY_COST} Energy to start a Trial.`}
                </span>
              </div>
            )}

            {/* Modifiers */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-chakra">
                <span className="font-bold text-slate-200">2. Stake Handicap Modifiers</span>
                <span className="text-slate-400 tabular-nums">
                  {activeMultiplier >= 1.7
                    ? 'Boss Core + Skill Scroll Guaranteed on Clear'
                    : activeMultiplier >= 1.5
                    ? 'Skill Scroll Guaranteed on Clear'
                    : 'Stake 1.5x+ for Skill Scroll, 1.7x+ for Boss Core'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TRIAL_MODIFIERS.map((mod) => {
                  const active = selectedModifiers.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => toggleModifier(mod.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-rose-950/50 border-rose-400/65 text-white'
                          : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-chakra font-bold">
                        <span>{mod.label}</span>
                        <span className="text-amber-300 tabular-nums">
                          +{mod.multAdd.toFixed(2)}x
                        </span>
                      </div>
                      <p className="text-[11px] font-chakra text-slate-400 mt-1">{mod.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* COMBAT */}
        {phase === 'combat' && playerFighter && oppFighter && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-chakra tabular-nums">
              <span className="font-bold text-rose-300 flex items-center gap-1.5">
                {renderTrialElementIcon(selectedElementId, 'w-3.5 h-3.5')}
                <span>Wave {waveNumber}/3 · {activeMultiplier.toFixed(2)}x Stakes</span>
              </span>
              <span className="text-amber-300 font-bold">
                Spoils: +{bitsEarned} Bits · +{shardsEarned} Shards
              </span>
              <button
                type="button"
                onClick={() =>
                  finalizeTrial({
                    won: false,
                    cleared: wavesCleared,
                    bits: bitsEarned,
                    exp: expEarned,
                    shards: shardsEarned,
                    cores: coresEarned,
                    remHp: playerFighter.currentHp,
                    maxHp: playerFighter.maxHp,
                    bName: bossName,
                    bSpeciesId: bossSpeciesId,
                    pHits: perfectHits,
                    aUses: assistUses,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
              >
                Retreat
              </button>
            </div>

            <div className={`relative p-3.5 sm:p-4 rounded-2xl bg-slate-950 border ${activeSpec.borderClass} min-h-[272px] sm:min-h-[304px] flex flex-col justify-between overflow-hidden shadow-inner`}>
              <TrialArenaBackdrop elementId={selectedElementId} waveNumber={waveNumber} />
              <ElementalAmbientParticles elementId={selectedElementId} />
              <BattleAttackVfx activeVfx={activeVfx} />

              <div className="grid grid-cols-2 gap-4 items-end relative z-10 flex-1">
                <div className="flex flex-col justify-between h-full gap-2">
                  <div className="space-y-1.5">
                    <div className="text-xs font-chakra drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                      <div className="font-bold text-white truncate">{playerFighter.name}</div>
                      <div className="text-slate-100 tabular-nums text-[11px]">
                        HP {playerFighter.currentHp}/{playerFighter.maxHp} · MP {playerFighter.mp || 0}/{playerFighter.maxMp || 100} · SP {playerFighter.sp}%
                      </div>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-950/90 overflow-hidden border border-slate-700/90 shadow">
                      <div
                        className="h-full bg-emerald-400 transition-all"
                        style={{
                          width: `${Math.max(0, Math.min(100, (playerFighter.currentHp / playerFighter.maxHp) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="relative flex justify-center pt-10 sm:pt-14 pb-1">
                    <div
                      aria-hidden="true"
                      className="absolute bottom-0 w-20 h-3.5 rounded-full bg-slate-950/65 blur-[1px]"
                    />
                    <div className="relative z-10">
                      <DigimonSprite species={species} action={playerAnim} scale={1.6} auraId={getActivePartnerAura(pet)} />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between h-full gap-2 text-right">
                  <div className="space-y-1.5">
                    <div className="text-xs font-chakra drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                      <div className="font-bold text-rose-200 truncate">{oppFighter.name}</div>
                      <div className="text-slate-100 tabular-nums text-[11px]">
                        HP {oppFighter.currentHp}/{oppFighter.maxHp} · {oppFighter.stage.toUpperCase()}
                      </div>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-950/90 overflow-hidden border border-slate-700/90 shadow">
                      <div
                        className="h-full bg-rose-500 transition-all"
                        style={{
                          width: `${Math.max(0, Math.min(100, (oppFighter.currentHp / oppFighter.maxHp) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="relative flex justify-center pt-10 sm:pt-14 pb-1">
                    <div
                      aria-hidden="true"
                      className="absolute bottom-0 w-20 h-3.5 rounded-full bg-slate-950/65 blur-[1px]"
                    />
                    <div className="relative z-10">
                      <DigimonSprite
                        species={DIGIMON_DATABASE[oppFighter.speciesId]}
                        action={oppAnim}
                        facing="left"
                        scale={1.6}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 px-2.5 py-2 rounded-xl bg-slate-950/75 border border-white/10 text-[11px] font-chakra text-slate-200 space-y-0.5 relative z-10 backdrop-blur-[1px]">
                {combatLogs.slice(0, 2).map((line, i) => (
                  <div key={i} className={i === 0 ? 'text-white font-semibold' : 'text-slate-300'}>
                    {line}
                  </div>
                ))}
              </div>
            </div>

            {timingEvent && (
              <BattleTimingBar
                event={timingEvent}
                comboStreak={comboStreak}
                onResult={handleTimingResult}
                autoMissOnEnd
              />
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                disabled={turnBusy}
                onClick={() => launchPlayerAction('strike')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                <span>Strike</span>
              </button>
              <button
                type="button"
                disabled={turnBusy || playerFighter.sp < 50}
                onClick={() => launchPlayerAction('signature')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-45 text-white font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Flame className="w-4 h-4" />
                <span className="truncate">{playerFighter.signatureMove.name}</span>
              </button>
              <button
                type="button"
                disabled={turnBusy}
                onClick={() => launchPlayerAction('shield')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-45 text-white font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>Guard</span>
              </button>
              <button
                type="button"
                disabled={turnBusy}
                onClick={() => launchPlayerAction('charge')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>Charge</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {(playerFighter.equippedMoves || []).map((move) => {
                const scaledMp = getScaledMoveMpCost(move, playerFighter.maxMp);
                return (
                  <button
                    key={move.id}
                    type="button"
                    disabled={turnBusy || (playerFighter.mp || 0) < scaledMp}
                    onClick={() => launchPlayerAction('technique', move)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-xs font-chakra text-white cursor-pointer tabular-nums"
                  >
                    {move.name} · {scaledMp} MP
                  </button>
                );
              })}
              {assistSpecies && (
                <button
                  type="button"
                  disabled={turnBusy || assistUsedThisWave}
                  onClick={() => launchPlayerAction('assist')}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-chakra font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>
                    Assist: {assistSpecies.name} ({getAssistAttributeBonusLabel(assistSpecies.attribute)})
                  </span>
                </button>
              )}
            </div>

            {!hasNoItems ? (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">
                <span className="text-[11px] font-chakra font-bold text-slate-400 mr-1">
                  Recovery Disks:
                </span>
                {HEAL_ITEM_ORDER.map((tier) => {
                  const stock = getRecoveryStockCount(pet, tier);
                  const spec = HEAL_ITEM_SPECS[tier];
                  return (
                    <button
                      key={tier}
                      type="button"
                      disabled={turnBusy || stock <= 0}
                      onClick={() => handleUseInTrialRecovery(tier)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 border border-slate-700 text-[11px] font-chakra font-bold text-emerald-300 flex items-center gap-1.5 cursor-pointer tabular-nums"
                    >
                      <PixelRecoveryDiskIcon tier={tier} size={14} />
                      <span>{spec.shortName}</span>
                      <span className="text-slate-400">x{stock}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="px-3 py-1.5 rounded-xl bg-rose-950/40 border border-rose-500/35 text-[11px] font-chakra text-rose-200">
                Sealed Pack Modifier Active: Recovery Disks locked for this run.
              </div>
            )}
          </div>
        )}

        {/* SUMMARY */}
        {phase === 'summary' && (
          <div className={`relative p-5 rounded-2xl bg-slate-950 border ${activeSpec.borderClass} text-center space-y-4 overflow-hidden`}>
            <TrialArenaBackdrop elementId={selectedElementId} subtle />
            <div aria-hidden="true" className="absolute inset-0 bg-slate-950/70 pointer-events-none" />
            <div className="relative z-10 space-y-4">
            <div className="inline-flex p-3 rounded-2xl bg-slate-900/85 border border-white/15">
              {trialWon ? (
                <Trophy className="w-8 h-8 text-amber-300" />
              ) : (
                <Award className="w-8 h-8 text-rose-300" />
              )}
            </div>
            <div>
              <h4 className="font-chakra font-bold text-white text-xl">
                {trialWon ? `${activeSpec.title} Conquered!` : 'Trial Ended'}
              </h4>
              <p className="text-xs font-chakra text-slate-300 mt-1 tabular-nums">
                Waves Cleared: {wavesCleared}/3 · Stake Multiplier: {activeMultiplier.toFixed(2)}x
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-chakra tabular-nums">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-slate-400">Bits Earned</div>
                <div className="text-amber-300 font-bold text-sm">+{bitsEarned}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-slate-400">Battle EXP</div>
                <div className="text-cyan-300 font-bold text-sm">+{expEarned}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-slate-400">Data Shards</div>
                <div className="text-purple-300 font-bold text-sm">+{shardsEarned}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-slate-400">Boss Cores</div>
                <div className="text-rose-300 font-bold text-sm">+{coresEarned}</div>
              </div>
            </div>

            {unlockedScrollId && SKILL_SCROLL_MAP[unlockedScrollId] && (
              <div className="px-3.5 py-2.5 rounded-xl bg-cyan-950/60 border border-cyan-400/50 text-xs font-chakra text-cyan-200 flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>
                  Found Skill Scroll: <strong>{SKILL_SCROLL_MAP[unlockedScrollId].name}</strong>!
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                sound.playButton();
                onClose();
              }}
              className="min-h-[44px] px-6 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-chakra font-bold text-sm cursor-pointer"
            >
              Return to Colosseum
            </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
