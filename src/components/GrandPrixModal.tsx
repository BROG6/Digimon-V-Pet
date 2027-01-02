import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { ArrowLeft, Award, Flame, HeartPulse, Shield, Sparkles, Swords, Trophy, Users, X, Zap } from 'lucide-react';
import {
  AttackElement,
  BattleFighter,
  BattleMove,
  DigimonSpecies,
  PetState,
} from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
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
  pickColosseumCpuOpponent,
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
import { DIGI_CHIP_MAP, getCombinedCombatBonuses } from '../utils/digiChipsAndMastery';
import {
  getActiveBattleAssistSpecies,
  getAssistAttributeBonusLabel,
  resolveAssistStrike,
} from '../utils/digiFarm';
import { rollRandomSkillScrollId } from '../utils/techniqueMastery';
import { sound, triggerHaptic } from '../utils/audio';
import {
  digimonVoice,
  playDigimonBattleCry,
  prewarmDigimonBattleCries,
} from '../utils/digimonVoice';
import { BattleAttackVfx, ActiveBattleVfx } from './BattleAttackVfx';
import { BattleTimingBar, BattleTimingEvent, BattleTimingMode } from './BattleTimingRing';
import { DigimonSprite } from './DigimonSprite';
import { getActivePartnerAura } from '../utils/companionAddons';
import { PixelRecoveryDiskIcon } from './PixelItemIcons';

export interface GrandPrixFinishResult {
  roundsCleared: number;
  wonTournament: boolean;
  bitsEarned: number;
  battleExpEarned: number;
  dataShardsEarned: number;
  bossCoresEarned: number;
  remainingHp: number;
  remainingMp?: number;
  maxHp: number;
  finalOpponentName: string;
  perfectHits: number;
  assistUses: number;
  winElement?: AttackElement;
  skillScrollIds?: string[];
  moveUsageCounts?: Record<string, number>;
}

interface GrandPrixRoundEntry {
  roundNumber: number;
  label: string;
  species: DigimonSpecies;
  titlePrefix: string;
  scaleMult: number;
  bitsReward: number;
  expReward: number;
  shardsReward: number;
}

interface GrandPrixModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  species?: DigimonSpecies;
  onCompleteGrandPrix: (result: GrandPrixFinishResult) => void;
  onUseRecoveryItem?: (tier: HealItemTier, opts?: { inBattle?: boolean }) => boolean;
}

const ROUND_CONFIG: {
  roundNumber: number;
  label: string;
  titlePrefix: string;
  scaleMult: number;
  bitsReward: number;
  expReward: number;
  shardsReward: number;
}[] = [
  {
    roundNumber: 1,
    label: 'Quarterfinal',
    titlePrefix: 'Seeded',
    scaleMult: 0.86,
    bitsReward: 40,
    expReward: 22,
    shardsReward: 1,
  },
  {
    roundNumber: 2,
    label: 'Semifinal',
    titlePrefix: 'Contender',
    scaleMult: 0.98,
    bitsReward: 65,
    expReward: 34,
    shardsReward: 1,
  },
  {
    roundNumber: 3,
    label: 'Championship Final',
    titlePrefix: 'Champion',
    scaleMult: 1.12,
    bitsReward: 100,
    expReward: 50,
    shardsReward: 2,
  },
  {
    roundNumber: 4,
    label: 'Apex Crown Match',
    titlePrefix: 'Apex',
    scaleMult: 1.26,
    bitsReward: 165,
    expReward: 85,
    shardsReward: 3,
  },
];

function generateGrandPrixBracket(pet: PetState): GrandPrixRoundEntry[] {
  const usedIds = new Set<string>([pet.currentSpeciesId]);
  const mode = getSpriteArtMode();
  const allValid = Object.values(DIGIMON_DATABASE).filter(
    (s) => s.stage !== 'egg' && isSpeciesAllowedInSpriteMode(s, mode)
  );

  return ROUND_CONFIG.map((cfg) => {
    let chosen: DigimonSpecies | undefined;
    if (cfg.roundNumber === 4) {
      const megaPool = allValid.filter(
        (s) => (s.stage === 'mega' || s.stage === 'ultimate') && !usedIds.has(s.id)
      );
      if (megaPool.length > 0) {
        chosen = megaPool[Math.floor(Math.random() * megaPool.length)];
      }
    }
    if (!chosen) {
      for (let attempt = 0; attempt < 6; attempt++) {
        const pick = pickColosseumCpuOpponent(pet.stage, pet.currentSpeciesId, DIGIMON_DATABASE);
        if (!usedIds.has(pick.species.id) && pick.species.stage !== 'egg') {
          chosen = pick.species;
          break;
        }
      }
    }
    if (!chosen) {
      const fallback = allValid.filter((s) => !usedIds.has(s.id));
      chosen =
        fallback[Math.floor(Math.random() * Math.max(1, fallback.length))] ||
        allValid[0] ||
        DIGIMON_DATABASE['agumon'];
    }
    usedIds.add(chosen.id);
    return {
      ...cfg,
      species: chosen,
    };
  });
}

export const GrandPrixModal: React.FC<GrandPrixModalProps> = ({
  isOpen,
  onClose,
  pet,
  species,
  onCompleteGrandPrix,
  onUseRecoveryItem,
}) => {
  const goBack = useModalBack();
  const [phase, setPhase] = useState<'lobby' | 'combat' | 'pitstop' | 'summary'>('lobby');
  const [bracket, setBracket] = useState<GrandPrixRoundEntry[]>([]);
  const [roundIndex, setRoundIndex] = useState<number>(0);
  const [roundsCleared, setRoundsCleared] = useState<number>(0);
  const [wonTournament, setWonTournament] = useState<boolean>(false);
  const [bitsEarned, setBitsEarned] = useState<number>(0);
  const [expEarned, setExpEarned] = useState<number>(0);
  const [shardsEarned, setShardsEarned] = useState<number>(0);
  const [coresEarned, setCoresEarned] = useState<number>(0);
  const [perfectHits, setPerfectHits] = useState<number>(0);
  const [assistUses, setAssistUses] = useState<number>(0);
  const [assistUsedThisRound, setAssistUsedThisRound] = useState<boolean>(false);
  const [miracleUsedThisRound, setMiracleUsedThisRound] = useState<boolean>(false);
  const [comboStreak, setComboStreak] = useState<number>(0);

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
  const [finalOpponentName, setFinalOpponentName] = useState<string>('Grand Prix Rival');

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
    aiKind: 'basic' | 'signature' | 'technique';
    aiMove?: BattleMove;
    movePower: number;
    moveEl: AttackElement;
    moveName: string;
    oppSpeciesObj?: DigimonSpecies;
    guardMult: number;
    clearedSoFar: number;
    bitsSoFar: number;
    expSoFar: number;
    shardsSoFar: number;
    coresSoFar: number;
    pHits: number;
    aUses: number;
    usedMiracle: boolean;
  } | null>(null);
  const wasOpenRef = useRef<boolean>(isOpen);
  const vfxIdRef = useRef<number>(1);
  const timingIdRef = useRef<number>(1);
  const roundCompleteRef = useRef<boolean>(false);
  const reportedRef = useRef<boolean>(false);
  const moveUsageCountsRef = useRef<Record<string, number>>({});

  const combatBonuses = useMemo(() => getCombinedCombatBonuses(pet), [pet]);
  const assistSpecies = useMemo(() => getActiveBattleAssistSpecies(pet), [pet]);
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
  const titlesWon = pet.companionSystems?.grandPrixTitlesWon ?? 0;
  const bestRound = pet.companionSystems?.grandPrixBestRound ?? 0;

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

  const spawnRoundFighters = useCallback(
    (
      entry: GrandPrixRoundEntry,
      carryHp: number | null,
      carryMp: number | null,
      carrySp: number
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
        id: 'gp-player',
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
        atk: Math.round(base.offense * combatBonuses.atkMult),
        def: Math.round(base.defense * combatBonuses.defMult),
        spd: Math.round(base.speed * combatBonuses.spdMult),
        brains: Math.round(base.brains * combatBonuses.brainsMult),
        signatureMove: species.signatureMove,
        equippedMoves: getEquippedBattleMoves(pet, species),
        isPlayer: true,
      };

      const oppBase = getBaseBattleStatsForSpecies(entry.species);
      const hybridHp = Math.round((base.maxHp * 0.65 + oppBase.maxHp * 0.35) * entry.scaleMult);
      const hybridAtk = Math.round((base.offense * 0.65 + oppBase.offense * 0.35) * entry.scaleMult * 0.92);
      const hybridDef = Math.round((base.defense * 0.65 + oppBase.defense * 0.35) * entry.scaleMult * 0.88);
      const hybridSpd = Math.round((base.speed * 0.6 + oppBase.speed * 0.4) * entry.scaleMult * 0.9);
      const oppMaxHp = Math.max(58, hybridHp);

      const oFighter: BattleFighter = {
        id: `gp-opp-${entry.roundNumber}`,
        name: `${entry.titlePrefix} ${entry.species.name}`,
        speciesId: entry.species.id,
        stage: entry.species.stage,
        crest: entry.species.crest,
        element: getSpeciesElementType(entry.species),
        currentHp: oppMaxHp,
        maxHp: oppMaxHp,
        mp: Math.max(45, Math.round(base.maxMp * entry.scaleMult)),
        maxMp: Math.max(45, Math.round(base.maxMp * entry.scaleMult)),
        sp: entry.roundNumber >= 3 ? 25 : 0,
        atk: Math.max(12, hybridAtk),
        def: Math.max(10, hybridDef),
        spd: Math.max(10, hybridSpd),
        brains: Math.max(10, Math.round(base.brains * entry.scaleMult * 0.86)),
        signatureMove: entry.species.signatureMove,
        equippedMoves: getOpponentTechniquesForSpecies(entry.species),
        isPlayer: false,
      };

      roundCompleteRef.current = false;
      pendingEnemyAttackRef.current = null;
      setFinalOpponentName(oFighter.name);
      setPlayerFighter(pFighter);
      setOppFighter(oFighter);
      setPlayerStatus(createInitialCombatStatus());
      setOppStatus(createInitialCombatStatus());
      setTurnBusy(false);
      setAssistUsedThisRound(false);
      setMiracleUsedThisRound(false);
      setCombatLogs([`Round ${entry.roundNumber} (${entry.label}): ${oFighter.name} enters the dome!`]);
      prewarmDigimonBattleCries({
        speciesId: species.id,
        stage: pet.stage,
        species,
        moveName: species.signatureMove.name,
        equippedMoveNames: (pFighter.equippedMoves || []).map((m) => m.name),
        basicAttackName: 'Strike',
        opponent: {
          speciesId: entry.species.id,
          stage: entry.species.stage,
          species: entry.species,
          moveName: entry.species.signatureMove.name,
        },
      });
    },
    [pet, species, combatBonuses]
  );

  const finalizeTournament = useCallback(
    (payload: {
      cleared: number;
      champion: boolean;
      bits: number;
      exp: number;
      shards: number;
      cores: number;
      remHp: number;
      remMp?: number;
      maxHp: number;
      oppName: string;
      pHits: number;
      aUses: number;
    }) => {
      if (!reportedRef.current) {
        reportedRef.current = true;
        const skillScrollIds = payload.champion ? [rollRandomSkillScrollId()] : [];
        onCompleteGrandPrix({
          roundsCleared: payload.cleared,
          wonTournament: payload.champion,
          bitsEarned: payload.bits,
          battleExpEarned: payload.exp,
          dataShardsEarned: payload.shards,
          bossCoresEarned: payload.cores,
          remainingHp: payload.remHp,
          remainingMp: payload.remMp ?? playerFighter?.mp,
          maxHp: payload.maxHp,
          finalOpponentName: payload.oppName,
          perfectHits: payload.pHits,
          assistUses: payload.aUses,
          winElement: species ? getSpeciesElementType(species) : undefined,
          skillScrollIds,
          moveUsageCounts: { ...moveUsageCountsRef.current },
        });
      }
      setPhase('summary');
    },
    [onCompleteGrandPrix, species, playerFighter?.mp]
  );

  const handleEnterGrandPrix = () => {
    if (!species || pet.stage === 'egg' || pet.isDead || currentPersistentHp <= 0 || !hasEnoughEnergy) {
      sound.playAlert();
      return;
    }
    sound.playButton();
    const freshBracket = generateGrandPrixBracket(pet);
    reportedRef.current = false;
    moveUsageCountsRef.current = {};
    setBracket(freshBracket);
    setRoundIndex(0);
    setRoundsCleared(0);
    setWonTournament(false);
    setBitsEarned(0);
    setExpEarned(0);
    setShardsEarned(0);
    setCoresEarned(0);
    setPerfectHits(0);
    setAssistUses(0);
    setComboStreak(0);
    spawnRoundFighters(freshBracket[0], null, null, 0);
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
        aiKind,
        aiMove,
        movePower,
        moveEl,
        moveName,
        oppSpeciesObj,
        guardMult,
        clearedSoFar,
        bitsSoFar,
        expSoFar,
        shardsSoFar,
        coresSoFar,
        pHits,
        aUses,
        usedMiracle,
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
      const bonusSp = activeGuardQuality === 'perfect' ? 10 : activeGuardQuality === 'good' ? 5 : 0;

      setOppAnim('attack_melee');
      playDigimonBattleCry({
        speciesId: curOpp.speciesId,
        stage: curOpp.stage,
        species: oppSpeciesObj,
        kind: aiKind === 'signature' || aiKind === 'technique' ? 'cast' : 'lunge',
        moveName,
        isSignatureOrSpecial: aiKind === 'signature' || aiKind === 'technique',
        actor: 'opponent',
      });
      setActiveVfx({
        id: vfxIdRef.current++,
        attacker: 'opponent',
        attackerSpeciesId: curOpp.speciesId,
        spec:
          aiKind === 'signature'
            ? classifyAttackVisual(curOpp.signatureMove, oppSpeciesObj)
            : aiKind === 'technique' && aiMove
            ? classifyAttackVisual(aiMove, oppSpeciesObj)
            : getBasicAttackVisual(moveEl, oppSpeciesObj),
        moveName,
      });

      const res = resolveTacticalAttack({
        attacker: curOpp,
        defender: curPlayer,
        attackerStatus: nextOppStatus,
        defenderStatus: curPStatus,
        movePower,
        moveElement: moveEl,
        isSignature: aiKind === 'signature',
        isTechnique: aiKind === 'technique',
        tacticalEffect:
          aiKind === 'signature'
            ? inferSignatureTacticalEffect(curOpp.signatureMove.type)
            : aiKind === 'technique' && aiMove
            ? aiMove.tacticalEffect
            : undefined,
      });

      const rawDmg = res.dodged ? 0 : Math.max(1, Math.round(res.damage * guardMult * activeGuardMult));
      let finalPlayerHp = Math.max(0, curPlayer.currentHp - rawDmg);
      let miracleTriggered = false;
      if (finalPlayerHp === 0 && combatBonuses.miracleSurvive && !usedMiracle) {
        finalPlayerHp = Math.max(1, Math.round(curPlayer.maxHp * 0.2));
        miracleTriggered = true;
        setMiracleUsedThisRound(true);
      }

      const updatedPlayer: BattleFighter = {
        ...curPlayer,
        currentHp: finalPlayerHp,
        mp: Math.min(curPlayer.maxMp || 100, (curPlayer.mp || 0) + bonusMp),
        sp: Math.min(100, curPlayer.sp + 12 + bonusSp),
      };
      const updatedOpp: BattleFighter = {
        ...curOpp,
        currentHp: Math.max(0, nextOppHp - res.recoilDamage),
        mp:
          aiKind === 'technique' && aiMove
            ? Math.max(0, (curOpp.mp || 0) - getScaledMoveMpCost(aiMove, curOpp.maxMp))
            : curOpp.mp,
        sp: aiKind === 'signature' ? 0 : Math.min(100, curOpp.sp + 16),
      };

      setPlayerFighter(updatedPlayer);
      setOppFighter(updatedOpp);
      setOppStatus(res.nextAttackerStatus);
      setPlayerStatus({ ...res.nextDefenderStatus, defending: false });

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
          finalizeTournament({
            cleared: clearedSoFar,
            champion: false,
            bits: bitsSoFar,
            exp: expSoFar,
            shards: shardsSoFar,
            cores: coresSoFar,
            remHp: 0,
            maxHp: curPlayer.maxHp,
            oppName: curOpp.name,
            pHits,
            aUses,
          });
        } else {
          setTurnBusy(false);
        }
      }, 420);
    },
    [combatBonuses.miracleSurvive, finalizeTournament]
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
      guardMult: number
    ) => {
      if (roundCompleteRef.current) return;
      setTurnBusy(true);

      window.setTimeout(() => {
        const dotOpp = tickEndOfTurnStatuses(curOpp, curOStatus);
        const nextOppHp = Math.max(0, curOpp.currentHp - dotOpp.totalDotDamage);
        if (nextOppHp <= 0) {
          const entry = bracket[roundIndex];
          const winBits = Math.round((entry?.bitsReward || 50) * combatBonuses.bitsMult);
          const nextBits = bitsSoFar + winBits;
          const nextExp = expSoFar + (entry?.expReward || 25);
          const nextShards = shardsSoFar + (entry?.shardsReward || 1);
          const nextCleared = clearedSoFar + 1;
          const isFinalClear = roundIndex >= ROUND_CONFIG.length - 1;
          const nextCores = coresSoFar + (isFinalClear ? 1 : 0);

          roundCompleteRef.current = true;
          setRoundsCleared(nextCleared);
          setBitsEarned(nextBits);
          setExpEarned(nextExp);
          setShardsEarned(nextShards);
          setCoresEarned(nextCores);
          setOppFighter({ ...curOpp, currentHp: 0 });
          sound.playVictory();
          window.setTimeout(() => {
            if (isFinalClear) {
              setWonTournament(true);
              finalizeTournament({
                cleared: nextCleared,
                champion: true,
                bits: nextBits,
                exp: nextExp,
                shards: nextShards,
                cores: nextCores,
                remHp: curPlayer.currentHp,
                maxHp: curPlayer.maxHp,
                oppName: curOpp.name,
                pHits,
                aUses,
              });
            } else {
              setPhase('pitstop');
            }
          }, 420);
          return;
        }

        const aiPick = chooseSmartAiAction({
          opponent: curOpp,
          player: curPlayer,
          oppStatus: dotOpp.nextStatus,
          playerStatus: curPStatus,
          oppSpecies: DIGIMON_DATABASE[curOpp.speciesId],
          preferSpecialBias: roundIndex >= 2 ? 0.14 : 0.05,
        });

        if (aiPick.kind === 'charge') {
          const chargedOpp: BattleFighter = {
            ...curOpp,
            currentHp: nextOppHp,
            mp: Math.min(curOpp.maxMp || 100, (curOpp.mp || 0) + 14),
            sp: Math.min(100, curOpp.sp + 22),
          };
          setOppFighter(chargedOpp);
          setOppStatus({ ...dotOpp.nextStatus, charged: true });
          setCombatLogs((prev) => [`${curOpp.name} gathered power!`, ...prev].slice(0, 6));
          setTurnBusy(false);
          return;
        }

        if (aiPick.kind === 'shield') {
          setOppFighter({
            ...curOpp,
            currentHp: nextOppHp,
            mp: Math.min(curOpp.maxMp || 100, (curOpp.mp || 0) + 8),
            sp: Math.min(100, curOpp.sp + 14),
          });
          setOppStatus({ ...dotOpp.nextStatus, defending: true });
          setCombatLogs((prev) => [`${curOpp.name} raised a Digi-Barrier!`, ...prev].slice(0, 6));
          setTurnBusy(false);
          return;
        }

        const movePower =
          aiPick.kind === 'signature'
            ? curOpp.signatureMove.power
            : aiPick.kind === 'technique'
            ? aiPick.move.power
            : 28;
        const oppSpeciesObj = DIGIMON_DATABASE[curOpp.speciesId];
        const moveEl =
          aiPick.kind === 'signature'
            ? mapMoveTypeToElement(curOpp.signatureMove, oppSpeciesObj)
            : aiPick.kind === 'technique'
            ? aiPick.move.element
            : getSpeciesElementType(oppSpeciesObj);
        const moveName =
          aiPick.kind === 'signature'
            ? curOpp.signatureMove.name
            : aiPick.kind === 'technique'
            ? aiPick.move.name
            : 'Clash Strike';

        const attackPayload: NonNullable<typeof pendingEnemyAttackRef.current> = {
          curPlayer,
          curOpp,
          nextOppHp,
          nextOppStatus: dotOpp.nextStatus,
          curPStatus,
          aiKind: aiPick.kind,
          aiMove: aiPick.kind === 'technique' ? aiPick.move : undefined,
          movePower,
          moveEl,
          moveName,
          oppSpeciesObj,
          guardMult,
          clearedSoFar,
          bitsSoFar,
          expSoFar,
          shardsSoFar,
          coresSoFar,
          pHits,
          aUses,
          usedMiracle,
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
    [bracket, roundIndex, combatBonuses.bitsMult, executeEnemyAttack, finalizeTournament]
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
          roundsCleared,
          bitsEarned,
          expEarned,
          shardsEarned,
          coresEarned,
          nextPerfectHits,
          assistUses,
          miracleUsedThisRound,
          shieldMult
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
          roundCompleteRef.current = true;
          const entry = bracket[roundIndex];
          const winBits = Math.round((entry?.bitsReward || 50) * combatBonuses.bitsMult);
          const nextBits = bitsEarned + winBits;
          const nextExp = expEarned + (entry?.expReward || 25);
          const nextShards = shardsEarned + (entry?.shardsReward || 1);
          const nextCleared = roundsCleared + 1;
          const isFinalClear = roundIndex >= ROUND_CONFIG.length - 1;
          const nextCores = coresEarned + (isFinalClear ? 1 : 0);

          setRoundsCleared(nextCleared);
          setBitsEarned(nextBits);
          setExpEarned(nextExp);
          setShardsEarned(nextShards);
          setCoresEarned(nextCores);
          sound.playVictory();
          window.setTimeout(() => {
            if (isFinalClear) {
              setWonTournament(true);
              finalizeTournament({
                cleared: nextCleared,
                champion: true,
                bits: nextBits,
                exp: nextExp,
                shards: nextShards,
                cores: nextCores,
                remHp: nextPlayer.currentHp,
                maxHp: nextPlayer.maxHp,
                oppName: oppFighter.name,
                pHits: nextPerfectHits,
                aUses: assistUses,
              });
            } else {
              setPhase('pitstop');
            }
          }, 420);
          return;
        }
        runEnemyTurn(
          nextPlayer,
          nextOpp,
          res.nextAttackerStatus,
          nextDefenderStatus,
          roundsCleared,
          bitsEarned,
          expEarned,
          shardsEarned,
          coresEarned,
          nextPerfectHits,
          assistUses,
          miracleUsedThisRound,
          1.0
        );
      }, 390);
    },
    [
      playerFighter,
      oppFighter,
      comboStreak,
      perfectHits,
      combatBonuses,
      playerStatus,
      oppStatus,
      roundsCleared,
      executeEnemyAttack,
      bitsEarned,
      expEarned,
      shardsEarned,
      coresEarned,
      assistUses,
      miracleUsedThisRound,
      runEnemyTurn,
      species,
      bracket,
      roundIndex,
      finalizeTournament,
    ]
  );

  const launchPlayerAction = (
    type: 'strike' | 'signature' | 'technique' | 'shield' | 'charge' | 'assist',
    move?: BattleMove
  ) => {
    if (turnBusy || timingEvent || !playerFighter || !oppFighter || roundCompleteRef.current) return;

    if (type === 'charge') {
      sound.playButton();
      setTurnBusy(true);
      const nextP: BattleFighter = {
        ...playerFighter,
        mp: Math.min(
          playerFighter.maxMp || 100,
          (playerFighter.mp || 0) + getBattleMpGain('charge', playerFighter.stage, 18)
        ),
        sp: Math.min(100, playerFighter.sp + 24),
      };
      const nextPS: CombatStatusState = { ...playerStatus, charged: true, defending: false };
      setPlayerFighter(nextP);
      setPlayerStatus(nextPS);
      setCombatLogs((prev) => [`${playerFighter.name} charged SP & MP!`, ...prev].slice(0, 6));
      runEnemyTurn(
        nextP,
        oppFighter,
        nextPS,
        oppStatus,
        roundsCleared,
        bitsEarned,
        expEarned,
        shardsEarned,
        coresEarned,
        perfectHits,
        assistUses,
        miracleUsedThisRound,
        1.0
      );
      return;
    }

    if (type === 'assist' && assistSpecies && !assistUsedThisRound) {
      sound.playSuccess();
      setTurnBusy(true);
      setAssistUsedThisRound(true);
      const nextAssists = assistUses + 1;
      setAssistUses(nextAssists);
      const outcome = resolveAssistStrike({
        assistSpecies,
        playerFighter,
        opponentFighter: oppFighter,
        playerStatus,
        opponentStatus: oppStatus,
      });
      const nextPlayer: BattleFighter = {
        ...playerFighter,
        currentHp: Math.min(playerFighter.maxHp, playerFighter.currentHp + outcome.healHp),
        mp: Math.min(playerFighter.maxMp || 100, (playerFighter.mp || 0) + outcome.restoreMp),
        sp: Math.min(100, playerFighter.sp + outcome.restoreSp),
      };
      const nextOpp: BattleFighter = {
        ...oppFighter,
        currentHp: Math.max(0, oppFighter.currentHp - outcome.damage),
      };
      setPlayerFighter(nextPlayer);
      setOppFighter(nextOpp);
      setPlayerStatus(outcome.nextPlayerStatus);
      setOppStatus(outcome.nextOpponentStatus);
      setCombatLogs((prev) =>
        [`Tag Assist: ${assistSpecies.name} dealt ${outcome.damage} DMG! (${outcome.bonusLabel})`, ...prev].slice(0, 6)
      );

      if (nextOpp.currentHp <= 0) {
        roundCompleteRef.current = true;
        const entry = bracket[roundIndex];
        const winBits = Math.round((entry?.bitsReward || 50) * combatBonuses.bitsMult);
        const nextBits = bitsEarned + winBits;
        const nextExp = expEarned + (entry?.expReward || 25);
        const nextShards = shardsEarned + (entry?.shardsReward || 1);
        const nextCleared = roundsCleared + 1;
        const isFinalClear = roundIndex >= ROUND_CONFIG.length - 1;
        const nextCores = coresEarned + (isFinalClear ? 1 : 0);

        setRoundsCleared(nextCleared);
        setBitsEarned(nextBits);
        setExpEarned(nextExp);
        setShardsEarned(nextShards);
        setCoresEarned(nextCores);
        sound.playVictory();
        window.setTimeout(() => {
          if (isFinalClear) {
            setWonTournament(true);
            finalizeTournament({
              cleared: nextCleared,
              champion: true,
              bits: nextBits,
              exp: nextExp,
              shards: nextShards,
              cores: nextCores,
              remHp: nextPlayer.currentHp,
              maxHp: nextPlayer.maxHp,
              oppName: oppFighter.name,
              pHits: perfectHits,
              aUses: nextAssists,
            });
          } else {
            setPhase('pitstop');
          }
        }, 420);
        return;
      }

      runEnemyTurn(
        nextPlayer,
        nextOpp,
        outcome.nextPlayerStatus,
        outcome.nextOpponentStatus,
        roundsCleared,
        bitsEarned,
        expEarned,
        shardsEarned,
        coresEarned,
        perfectHits,
        nextAssists,
        miracleUsedThisRound,
        1.0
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
      durationMs: type === 'shield' ? 800 : 760,
      label:
        type === 'shield'
          ? 'Tap anywhere to Guard!'
          : `Tap anywhere for ${
              type === 'signature' ? playerFighter.signatureMove.name : move?.name || 'Strike'
            }!`,
    });
  };

  const handleUseInRoundRecovery = (tier: HealItemTier) => {
    if (turnBusy || timingEvent || !playerFighter || !oppFighter || roundCompleteRef.current) return;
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
        finalizeTournament({
          cleared: roundsCleared,
          champion: false,
          bits: bitsEarned,
          exp: expEarned,
          shards: shardsEarned,
          cores: coresEarned,
          remHp: 0,
          maxHp: playerFighter.maxHp,
          oppName: oppFighter.name,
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
        roundsCleared,
        bitsEarned,
        expEarned,
        shardsEarned,
        coresEarned,
        perfectHits,
        assistUses,
        miracleUsedThisRound,
        1.0
      );
    }, 360);
  };

  const handlePitStopRecovery = (tier: HealItemTier) => {
    if (!playerFighter) return;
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
    const maxMp = playerFighter.maxMp || 100;
    const healMp = spec.mpPercent >= 1 ? maxMp : Math.round(maxMp * spec.mpPercent);
    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            currentHp: Math.min(prev.maxHp, prev.currentHp + healHp),
            mp: Math.min(maxMp, (prev.mp || 0) + healMp),
          }
        : prev
    );
  };

  if (!isOpen) return null;

  const activeRound = bracket[roundIndex];

  return (
    <div className="dv-modal-backdrop fixed inset-0 z-[60] flex items-center justify-center bg-slate-950 p-3 sm:p-4 overflow-y-auto">
      <div data-dv-accent="amber" className="dv-modal-card w-full max-w-3xl bg-slate-900 border border-amber-500/45 rounded-3xl p-4 sm:p-6 shadow-2xl relative my-auto max-h-[94vh] overflow-y-auto space-y-4">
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
            <div className="flex items-center gap-1.5 text-amber-300 text-xs font-chakra font-bold">
              <Award className="w-4 h-4 shrink-0" />
              <span>4-Round Knockout Cup · Carryover HP &amp; MP</span>
            </div>
            <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl truncate">
              Colosseum Grand Prix
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            aria-label="Close Grand Prix"
            className="dv-modal-close min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lobby */}
        {phase === 'lobby' && (
          <div className="space-y-4">
            <div className="relative p-4 rounded-2xl bg-slate-950 border border-amber-500/40 flex flex-col sm:flex-row items-center justify-between gap-4 overflow-hidden">
              <img
                src="/assets/backgrounds/arena/grand-prix.webp"
                alt="Colosseum Grand Prix championship dome"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-50 [image-rendering:pixelated] pointer-events-none select-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/65 pointer-events-none"
              />
              <div className="relative z-10 flex items-center gap-3.5">
                <div className="w-20 h-20 rounded-2xl bg-slate-950/85 border border-amber-400/50 flex items-center justify-center shrink-0 shadow-lg">
                  <DigimonSprite species={species} action="idle" scale={1.6} auraId={getActivePartnerAura(pet)} />
                </div>
                <div>
                  <h4 className="font-chakra font-bold text-white text-lg drop-shadow">
                    {pet.nickname?.trim() || species?.name || 'Partner'}
                  </h4>
                  <p className="text-xs font-chakra text-slate-200 tabular-nums drop-shadow">
                    HP {currentPersistentHp}/{partnerMaxHp} · Titles Won:{' '}
                    <strong className="text-amber-300">{titlesWon}</strong> · Best Round:{' '}
                    <strong className="text-cyan-300">R{bestRound}/4</strong>
                  </p>
                  <p className="text-[11px] font-chakra text-slate-300 mt-1 drop-shadow">
                    {combatBonuses.masteryRank.title} ·{' '}
                    {(pet.companionSystems?.equippedChips || []).length > 0
                      ? (pet.companionSystems?.equippedChips || [])
                          .map((id) => DIGI_CHIP_MAP[id]?.name)
                          .filter(Boolean)
                          .join(', ')
                      : 'No chips equipped'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="relative z-10 w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 font-chakra font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap shadow-lg"
                disabled={!species || pet.stage === 'egg' || pet.isDead || currentPersistentHp <= 0 || !hasEnoughEnergy}
                onClick={handleEnterGrandPrix}
              >
                <Trophy className="w-4 h-4" />
                <span>
                  {currentPersistentHp <= 0
                    ? 'Need HP to Enter'
                    : !hasEnoughEnergy
                    ? `Need ${BATTLE_ENERGY_COST} EN`
                    : `Enter Cup (${BATTLE_ENERGY_COST} EN)`}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {ROUND_CONFIG.map((cfg) => (
                <div
                  key={cfg.roundNumber}
                  className="p-3 rounded-2xl bg-slate-950/75 border border-slate-800 space-y-1"
                >
                  <div className="text-[10px] font-chakra font-bold uppercase tracking-wider text-amber-300">
                    Round {cfg.roundNumber} · {cfg.label}
                  </div>
                  <div className="text-xs font-chakra font-bold text-white tabular-nums">
                    +{cfg.bitsReward} Bits · +{cfg.expReward} EXP
                  </div>
                  <div className="text-[11px] font-chakra text-cyan-300 tabular-nums">
                    +{cfg.shardsReward} Data Shard{cfg.shardsReward === 1 ? '' : 's'}
                    {cfg.roundNumber === 4 ? ' · +1 Boss Core' : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tournament Bracket Progress Strip (shown in combat & pitstop) */}
        {(phase === 'combat' || phase === 'pitstop') && bracket.length === 4 && (
          <div className="grid grid-cols-4 gap-2">
            {bracket.map((item, idx) => {
              const cleared = idx < roundsCleared;
              const current = idx === roundIndex && phase === 'combat';
              return (
                <div
                  key={item.roundNumber}
                  className={`p-2 rounded-xl border text-[11px] font-chakra transition-colors ${
                    cleared
                      ? 'bg-emerald-950/50 border-emerald-500/55 text-emerald-200'
                      : current
                      ? 'bg-amber-950/50 border-amber-400 text-amber-200'
                      : 'bg-slate-950/75 border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="font-bold truncate">
                    R{item.roundNumber}: {item.label}
                  </div>
                  <div className="text-[10px] truncate">{item.species.name}</div>
                </div>
              );
            })}
          </div>
        )}

        {/* Combat View */}
        {phase === 'combat' && playerFighter && oppFighter && activeRound && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-chakra tabular-nums">
              <span className="font-bold text-amber-300">
                Round {activeRound.roundNumber}/4 · {activeRound.label}
              </span>
              <span className="text-slate-300">
                Pot: <strong className="text-amber-300">+{bitsEarned} Bits</strong> ·{' '}
                <strong className="text-cyan-300">+{shardsEarned} Shards</strong>
              </span>
            </div>

            <div className="relative p-3.5 sm:p-4 rounded-2xl bg-slate-950 border border-amber-500/45 min-h-[264px] sm:min-h-[296px] flex flex-col justify-between overflow-hidden shadow-inner">
              {/* HD Championship Stadium Backdrop */}
              <img
                src="/assets/backgrounds/arena/grand-prix.webp"
                alt="Grand Prix championship arena"
                className="absolute inset-0 w-full h-full object-cover object-bottom [image-rendering:pixelated] pointer-events-none select-none"
              />
              {/* Subtle CRT scanlines */}
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-[0.14] pointer-events-none"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, rgba(0,0,0,0.45) 0px, rgba(0,0,0,0.45) 1px, transparent 1px, transparent 3px)',
                }}
              />
              {/* Top/bottom readability scrims */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-transparent to-slate-950/80 pointer-events-none"
              />
              <BattleAttackVfx activeVfx={activeVfx} />

              <div className="grid grid-cols-2 gap-4 items-end relative z-10 flex-1">
                <div className="flex flex-col justify-between h-full gap-2">
                  <div className="space-y-1.5">
                    <div className="text-xs font-chakra drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                      <div className="font-bold text-white truncate">{playerFighter.name}</div>
                      <div className="text-[11px] text-emerald-200 tabular-nums">
                        HP {playerFighter.currentHp}/{playerFighter.maxHp} · MP {playerFighter.mp}/
                        {playerFighter.maxMp} · SP {playerFighter.sp}%
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-slate-950/90 border border-slate-700/90 rounded-full overflow-hidden shadow">
                      <div
                        className="h-full bg-emerald-400 transition-all"
                        style={{
                          width: `${Math.round((playerFighter.currentHp / playerFighter.maxHp) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="relative pt-10 sm:pt-14 pb-1 flex justify-center">
                    <div
                      aria-hidden="true"
                      className="absolute bottom-0 w-20 h-3.5 rounded-full bg-slate-950/65 blur-[1px]"
                    />
                    <div className="relative z-10">
                      <DigimonSprite species={species} action={playerAnim} facing="right" scale={1.9} auraId={getActivePartnerAura(pet)} />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between h-full gap-2 text-right">
                  <div className="space-y-1.5">
                    <div className="text-xs font-chakra drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                      <div className="font-bold text-rose-200 truncate">{oppFighter.name}</div>
                      <div className="text-[11px] text-rose-200 tabular-nums">
                        HP {oppFighter.currentHp}/{oppFighter.maxHp}
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-slate-950/90 border border-slate-700/90 rounded-full overflow-hidden shadow">
                      <div
                        className="h-full bg-rose-500 transition-all ml-auto"
                        style={{
                          width: `${Math.round((oppFighter.currentHp / oppFighter.maxHp) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="relative pt-10 sm:pt-14 pb-1 flex justify-center">
                    <div
                      aria-hidden="true"
                      className="absolute bottom-0 w-20 h-3.5 rounded-full bg-slate-950/65 blur-[1px]"
                    />
                    <div className="relative z-10">
                      <DigimonSprite
                        species={DIGIMON_DATABASE[oppFighter.speciesId]}
                        action={oppAnim}
                        facing="left"
                        scale={1.9}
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
                className="min-h-[44px] px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <Swords className="w-4 h-4" />
                <span>Strike</span>
              </button>
              <button
                type="button"
                disabled={turnBusy}
                onClick={() => launchPlayerAction('shield')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-45 border border-sky-300/60 text-white font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <Shield className="w-4 h-4" />
                <span>Guard</span>
              </button>
              <button
                type="button"
                disabled={turnBusy || playerFighter.sp < 50}
                onClick={() => launchPlayerAction('signature')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-45 text-white font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <Flame className="w-4 h-4" />
                <span className="truncate">{playerFighter.signatureMove.name}</span>
              </button>
              <button
                type="button"
                disabled={turnBusy}
                onClick={() => launchPlayerAction('charge')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <Zap className="w-4 h-4" />
                <span>Charge (+SP/MP)</span>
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
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-700 text-xs font-chakra text-slate-200 cursor-pointer"
                  >
                    {move.name} ({scaledMp} MP)
                  </button>
                );
              })}
              {assistSpecies && (
                <button
                  type="button"
                  disabled={turnBusy || assistUsedThisRound}
                  onClick={() => launchPlayerAction('assist')}
                  title={getAssistAttributeBonusLabel(assistSpecies.attribute)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-cyan-950/70 hover:bg-cyan-900/80 disabled:opacity-40 border border-cyan-500/45 text-xs font-chakra font-bold text-cyan-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Assist: {assistSpecies.name}</span>
                </button>
              )}
            </div>

            {HEAL_ITEM_ORDER.some((t) => getRecoveryStockCount(pet, t) > 0) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {HEAL_ITEM_ORDER.map((tier) => {
                  const stock = getRecoveryStockCount(pet, tier);
                  if (stock <= 0) return null;
                  const spec = HEAL_ITEM_SPECS[tier];
                  const canHeal = playerFighter.currentHp < playerFighter.maxHp || spec.mpPercent > 0;
                  return (
                    <button
                      key={tier}
                      type="button"
                      disabled={turnBusy || Boolean(timingEvent) || !canHeal}
                      onClick={() => handleUseInRoundRecovery(tier)}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-emerald-500/35 text-xs font-chakra font-semibold text-emerald-200 flex items-center gap-1.5 cursor-pointer tabular-nums"
                    >
                      <PixelRecoveryDiskIcon tier={tier} className="w-4 h-4" />
                      <span>
                        {spec.shortName} (+
                        {spec.hpPercent >= 1
                          ? '100%'
                          : getHealAmountForTier(tier, playerFighter.maxHp)}
                        ) · x{stock}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Between-Round Pit Stop */}
        {phase === 'pitstop' && playerFighter && bracket[roundIndex + 1] && (
          <div className="p-5 rounded-2xl bg-slate-950/90 border border-emerald-500/45 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-chakra font-bold text-white text-lg">
                  {bracket[roundIndex].label} Cleared! — Pit Stop
                </h4>
                <p className="text-xs font-chakra text-slate-300">
                  Carryover Vitals: HP{' '}
                  <strong className="text-emerald-300">
                    {playerFighter.currentHp}/{playerFighter.maxHp}
                  </strong>{' '}
                  · MP{' '}
                  <strong className="text-cyan-300">
                    {playerFighter.mp}/{playerFighter.maxMp}
                  </strong>
                </p>
              </div>
              <div className="text-right text-xs font-chakra tabular-nums">
                <div className="text-amber-300 font-bold">
                  Current Pot: +{bitsEarned} Bits · +{expEarned} EXP
                </div>
                <div className="text-cyan-300">+{shardsEarned} Data Shards</div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-chakra font-bold text-emerald-300">
                <HeartPulse className="w-4 h-4" />
                <span>Patch Up Before {bracket[roundIndex + 1].label} (Next: {bracket[roundIndex + 1].species.name})</span>
              </div>
              {HEAL_ITEM_ORDER.some((t) => getRecoveryStockCount(pet, t) > 0) ? (
                <div className="flex flex-wrap gap-1.5">
                  {HEAL_ITEM_ORDER.map((tier) => {
                    const stock = getRecoveryStockCount(pet, tier);
                    if (stock <= 0) return null;
                    const spec = HEAL_ITEM_SPECS[tier];
                    const canHeal =
                      playerFighter.currentHp < playerFighter.maxHp || spec.mpPercent > 0;
                    return (
                      <button
                        key={tier}
                        type="button"
                        disabled={!canHeal}
                        onClick={() => handlePitStopRecovery(tier)}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-emerald-500/35 text-xs font-chakra font-semibold text-emerald-200 flex items-center gap-1.5 cursor-pointer tabular-nums"
                      >
                        <PixelRecoveryDiskIcon tier={tier} className="w-4 h-4" />
                        <span>
                          {spec.shortName} (+
                          {spec.hpPercent >= 1
                            ? '100%'
                            : getHealAmountForTier(tier, playerFighter.maxHp)}
                          ) · x{stock}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] font-chakra text-slate-400">
                  No Recovery Disks in stock — push ahead with remaining HP &amp; MP or cash out!
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  finalizeTournament({
                    cleared: roundsCleared,
                    champion: false,
                    bits: bitsEarned,
                    exp: expEarned,
                    shards: shardsEarned,
                    cores: coresEarned,
                    remHp: playerFighter.currentHp,
                    maxHp: playerFighter.maxHp,
                    oppName: bracket[roundIndex].species.name,
                    pHits: perfectHits,
                    aUses: assistUses,
                  });
                }}
                className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-chakra font-bold text-sm cursor-pointer"
              >
                Cash Out (+{bitsEarned} Bits)
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  const nextIdx = roundIndex + 1;
                  setRoundIndex(nextIdx);
                  spawnRoundFighters(
                    bracket[nextIdx],
                    playerFighter.currentHp,
                    playerFighter.mp ?? 40,
                    playerFighter.sp
                  );
                  setPhase('combat');
                }}
                className="min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-chakra font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Fight {bracket[roundIndex + 1].label}</span>
              </button>
            </div>
          </div>
        )}

        {/* Tournament Summary */}
        {phase === 'summary' && (
          <div className="p-5 rounded-2xl bg-slate-950/90 border border-amber-500/45 text-center space-y-4">
            <Trophy
              className={`w-11 h-11 mx-auto ${
                wonTournament ? 'text-amber-300' : 'text-slate-400'
              }`}
            />
            <div>
              <h4 className="font-chakra font-bold text-white text-xl tabular-nums">
                {wonTournament
                  ? 'Grand Prix Champion!'
                  : `Finished Round ${roundsCleared}/4`}
              </h4>
              <p className="text-xs font-chakra text-slate-400 mt-1">
                {wonTournament
                  ? `Crowned Champion after defeating ${finalOpponentName}!`
                  : roundsCleared > 0
                  ? `Banked rewards from ${roundsCleared} victory round${roundsCleared === 1 ? '' : 's'}.`
                  : `Eliminated by ${finalOpponentName}. Train up & retry!`}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-chakra tabular-nums">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-amber-300 font-bold">
                +{bitsEarned} Bits
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-indigo-300 font-bold">
                +{expEarned} EXP
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-cyan-300 font-bold">
                +{shardsEarned} Data Shards
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-rose-300 font-bold">
                +{coresEarned} Boss Core{coresEarned === 1 ? '' : 's'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                onClose();
              }}
              className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-chakra font-bold text-sm cursor-pointer"
            >
              Claim &amp; Return
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
