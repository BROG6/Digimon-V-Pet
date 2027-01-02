import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { User } from 'firebase/auth';
import { ArrowLeft, Flame, Layers, Shield, Skull, Sparkles, Swords, Trophy, Users, X, Zap } from 'lucide-react';
import {
  AttackElement,
  BattleDirectiveId,
  BattleFighter,
  BattleMove,
  DigimonSpecies,
  PetState,
  TamerPublicSnapshot,
} from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import {
  classifyAttackVisual,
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
import { getCombinedCombatBonuses, DIGI_CHIP_MAP } from '../utils/digiChipsAndMastery';
import { getActiveBattleAssistSpecies } from '../utils/digiFarm';
import {
  BATTLE_DIRECTIVES,
  getActiveBattleDirectives,
  getAssistAffinityInfo,
  getAssistStanceSpec,
  getBattleDirectiveModifiers,
  getCrestMasteryBonuses,
  getDiscountedMpCost,
  getXOverclockBonuses,
  isXOverclockActive,
  resolveEnhancedAssistStrike,
} from '../utils/tamerExpansionEngine';
import {
  applyElementalComboEffect,
  checkElementalChainCombo,
  getEquippedRelicBonuses,
} from '../utils/tamerWave2Engine';
import { fetchSpireLeaderboard } from '../utils/tamerPlaza';
import { BattleAttackVfx, ActiveBattleVfx } from './BattleAttackVfx';
import { BattleTimingBar, BattleTimingEvent, BattleTimingMode } from './BattleTimingRing';
import { DigimonSprite } from './DigimonSprite';
import {
  DarkSpireClimbingCutscene,
  DarkSpireEntranceScene,
  DarkSpireStairProgress,
} from './DarkSpireStairway';
import { getActivePartnerAura } from '../utils/companionAddons';
import { PixelRecoveryDiskIcon } from './PixelItemIcons';
import {
  HEAL_ITEM_ORDER,
  HEAL_ITEM_SPECS,
  HealItemTier,
  getEffectivePetCurrentMp,
  getHealAmountForTier,
  getRecoveryStockCount,
} from '../utils/carePacing';
import { rollRandomSkillScrollId } from '../utils/techniqueMastery';
import { sound, triggerHaptic } from '../utils/audio';
import {
  digimonVoice,
  playDigimonBattleCry,
  prewarmDigimonBattleCries,
} from '../utils/digimonVoice';

export interface InfinitySpireFinishResult {
  highestFloorReached: number;
  floorsCleared: number;
  bitsEarned: number;
  battleExpEarned: number;
  perfectHits: number;
  assistUses: number;
  winElement?: string;
  skillScrollIds?: string[];
  moveUsageCounts?: Record<string, number>;
  combosTriggered?: number;
  twinStrikesTriggered?: number;
  maxSingleHit?: number;
  lowestHpPct?: number;
  miracleUsed?: boolean;
  remainingMp?: number;
}

interface InfinitySpireModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  species?: DigimonSpecies;
  authUser: User | null;
  onCompleteRun: (result: InfinitySpireFinishResult) => void;
  onUseRecoveryItem?: (tier: HealItemTier, opts?: { inBattle?: boolean }) => boolean;
  onToggleBattleDirective?: (directiveId: BattleDirectiveId) => void;
}

interface SpireRunBuffs {
  atkPct: number;
  defPct: number;
  critBonus: number;
  timingBonus: number;
}

const ALL_SPECIES_LIST = Object.values(DIGIMON_DATABASE).filter((s) => s.stage !== 'egg');

function pickSpireOpponentSpecies(floor: number): DigimonSpecies {
  const tierStages =
    floor <= 2
      ? ['rookie']
      : floor <= 4
      ? ['champion', 'rookie']
      : floor <= 7
      ? ['champion', 'ultimate']
      : floor <= 10
      ? ['ultimate', 'mega']
      : ['mega'];
  const pool = ALL_SPECIES_LIST.filter((s) => tierStages.includes(s.stage));
  const list = pool.length > 0 ? pool : ALL_SPECIES_LIST;
  return list[Math.floor(Math.random() * list.length)];
}

export const InfinitySpireModal: React.FC<InfinitySpireModalProps> = ({
  isOpen,
  onClose,
  pet,
  species,
  authUser,
  onCompleteRun,
  onUseRecoveryItem,
  onToggleBattleDirective,
}) => {
  const goBack = useModalBack();
  const [phase, setPhase] = useState<'lobby' | 'ascending' | 'combat' | 'rest' | 'summary'>('lobby');
  const [floor, setFloor] = useState<number>(1);
  const [ascendFromFloor, setAscendFromFloor] = useState<number>(1);
  const [showDirectives, setShowDirectives] = useState<boolean>(false);
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const ascendTimerRef = useRef<number | null>(null);
  const [spireTokens, setSpireTokens] = useState<number>(0);
  const [floorsCleared, setFloorsCleared] = useState<number>(0);
  const [bitsEarned, setBitsEarned] = useState<number>(0);
  const [perfectHits, setPerfectHits] = useState<number>(0);
  const [assistUses, setAssistUses] = useState<number>(0);
  const [comboStreak, setComboStreak] = useState<number>(0);
  const [runBuffs, setRunBuffs] = useState<SpireRunBuffs>({
    atkPct: 0,
    defPct: 0,
    critBonus: 0,
    timingBonus: 0,
  });

  const [playerFighter, setPlayerFighter] = useState<BattleFighter | null>(null);
  const [oppFighter, setOppFighter] = useState<BattleFighter | null>(null);
  const [playerStatus, setPlayerStatus] = useState<CombatStatusState>(createInitialCombatStatus);
  const [oppStatus, setOppStatus] = useState<CombatStatusState>(createInitialCombatStatus);
  const [turnBusy, setTurnBusy] = useState<boolean>(false);
  const [assistUsedThisFloor, setAssistUsedThisFloor] = useState<boolean>(false);
  const [miracleUsedThisFloor, setMiracleUsedThisFloor] = useState<boolean>(false);
  const [combatLogs, setCombatLogs] = useState<string[]>([]);
  const [timingEvent, setTimingEvent] = useState<BattleTimingEvent | null>(null);
  const [activeVfx, setActiveVfx] = useState<ActiveBattleVfx | null>(null);
  const [playerAnim, setPlayerAnim] = useState<'idle' | 'attack_melee' | 'happy'>('idle');
  const [oppAnim, setOppAnim] = useState<'idle' | 'attack_melee'>('idle');

  const [leaderboard, setLeaderboard] = useState<TamerPublicSnapshot[]>([]);
  const [loadingBoard, setLoadingBoard] = useState<boolean>(false);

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
    oppSp?: DigimonSpecies;
    guardMult: number;
    clearedSoFar: number;
    bitsSoFar: number;
    pHits: number;
    aUses: number;
    usedMiracle: boolean;
  } | null>(null);
  const wasOpenRef = useRef<boolean>(isOpen);
  const vfxIdRef = useRef<number>(1);
  const timingIdRef = useRef<number>(1);
  const floorCompleteRef = useRef<boolean>(false);
  const runReportedRef = useRef<boolean>(false);
  const moveUsageCountsRef = useRef<Record<string, number>>({});
  const [primedElement, setPrimedElement] = useState<AttackElement | null>(null);
  const primedElementRef = useRef<AttackElement | null>(null);
  const combosCountRef = useRef<number>(0);
  const twinStrikesCountRef = useRef<number>(0);
  const maxSingleHitRef = useRef<number>(0);
  const lowestHpPctRef = useRef<number>(100);
  const miracleAnyFloorRef = useRef<boolean>(false);

  const chipBonuses = useMemo(
    () => getCombinedCombatBonuses(pet),
    [pet]
  );
  const relicBonuses = useMemo(() => getEquippedRelicBonuses(pet), [pet]);
  const overclockBonuses = useMemo(() => getXOverclockBonuses(pet), [pet]);
  const crestTreeBonuses = useMemo(() => getCrestMasteryBonuses(pet), [pet]);
  const activeDirectives = useMemo(() => getActiveBattleDirectives(pet), [pet]);
  const directiveMods = useMemo(
    () => getBattleDirectiveModifiers(activeDirectives),
    [activeDirectives]
  );

  const assistSpecies = useMemo(() => getActiveBattleAssistSpecies(pet), [pet]);

  const personalBest = pet.companionSystems?.spireRecord?.bestFloor || 0;

  useEffect(() => {
    const wasOpen = wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!isOpen) {
      if (wasOpen) {
        digimonVoice.stopSpeaking();
      }
      if (ascendTimerRef.current !== null) {
        window.clearTimeout(ascendTimerRef.current);
        ascendTimerRef.current = null;
      }
      setPhase('lobby');
      setTimingEvent(null);
      setActiveVfx(null);
      pendingActionRef.current = null;
      pendingEnemyAttackRef.current = null;
      return;
    }
    if (authUser?.emailVerified) {
      setLoadingBoard(true);
      fetchSpireLeaderboard()
        .then((rows) => setLeaderboard(rows))
        .catch(() => {})
        .finally(() => setLoadingBoard(false));
    }
  }, [isOpen, authUser?.emailVerified]);

  const spawnFloor = useCallback(
    (
      targetFloor: number,
      carryHp: number | null,
      carryMp: number | null,
      carrySp: number,
      buffs: SpireRunBuffs
    ) => {
      if (!species) return;
      const base = getEffectiveBattleStats(pet, species);
      const maxHp = Math.max(40, Math.round(base.maxHp * chipBonuses.hpMult));
      const maxMp = Math.max(30, Math.round(base.maxMp * chipBonuses.mpMult) + chipBonuses.startMpBonus);
      const pMp =
        carryMp === null
          ? Math.max(0, Math.min(maxMp, getEffectivePetCurrentMp(pet, base.maxMp)))
          : Math.max(0, Math.min(maxMp, carryMp));
      const pFighter: BattleFighter = {
        id: 'spire-player',
        name: pet.nickname?.trim() || species.name,
        speciesId: species.id,
        stage: pet.stage,
        crest: species.crest,
        element: getSpeciesElementType(species),
        currentHp: carryHp === null ? maxHp : Math.max(1, Math.min(maxHp, carryHp)),
        maxHp,
        mp: pMp,
        maxMp,
        sp: Math.min(100, carrySp + relicBonuses.startSpBonus),
        atk: Math.round(base.offense * chipBonuses.atkMult * (1 + buffs.atkPct) * overclockBonuses.atkMult),
        def: Math.round(base.defense * chipBonuses.defMult * (1 + buffs.defPct) * overclockBonuses.defMult * crestTreeBonuses.defMult),
        spd: Math.round(base.speed * chipBonuses.spdMult * overclockBonuses.spdMult * crestTreeBonuses.spdMult),
        brains: Math.round(base.brains * chipBonuses.brainsMult),
        signatureMove: {
          ...species.signatureMove,
          power: Math.round(species.signatureMove.power * relicBonuses.sigPowerMult),
        },
        equippedMoves: getEquippedBattleMoves(pet, species),
        isPlayer: true,
      };

      const oppSp = pickSpireOpponentSpecies(targetFloor);
      const scale = 0.72 + targetFloor * 0.12;
      const oMaxHp = Math.max(55, Math.round(base.maxHp * scale * (targetFloor % 3 === 0 ? 1.18 : 1.0)));
      const oFighter: BattleFighter = {
        id: `spire-opp-${targetFloor}`,
        name: targetFloor % 3 === 0 ? `${oppSp.name} (Guardian)` : oppSp.name,
        speciesId: oppSp.id,
        stage: oppSp.stage,
        crest: oppSp.crest,
        element: getSpeciesElementType(oppSp),
        currentHp: oMaxHp,
        maxHp: oMaxHp,
        mp: Math.max(40, Math.round(base.maxMp * scale)),
        maxMp: Math.max(40, Math.round(base.maxMp * scale)),
        sp: 0,
        atk: Math.max(12, Math.round(base.offense * scale * 0.9 * directiveMods.enemyAtkMult)),
        def: Math.max(10, Math.round(base.defense * scale * 0.85)),
        spd: Math.max(10, Math.round(base.speed * scale * 0.88 * directiveMods.enemySpdMult)),
        brains: Math.max(10, Math.round(base.brains * scale * 0.85)),
        signatureMove: oppSp.signatureMove,
        equippedMoves: getOpponentTechniquesForSpecies(oppSp),
        isPlayer: false,
      };

      floorCompleteRef.current = false;
      pendingEnemyAttackRef.current = null;
      primedElementRef.current = null;
      setPrimedElement(null);
      setPlayerFighter(pFighter);
      setOppFighter(oFighter);
      setPlayerStatus(createInitialCombatStatus());
      setOppStatus(createInitialCombatStatus());
      setTurnBusy(false);
      setAssistUsedThisFloor(false);
      setMiracleUsedThisFloor(false);
      setCombatLogs([
        `Floor ${targetFloor}: ${oFighter.name} appeared!`,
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
    [pet, species, chipBonuses, relicBonuses, overclockBonuses, crestTreeBonuses, directiveMods]
  );

  const triggerAscendToFloor = useCallback(
    (fromFloor: number, carryHp: number | null, carryMp: number | null, carrySp: number, buffs: SpireRunBuffs) => {
      if (ascendTimerRef.current !== null) {
        window.clearTimeout(ascendTimerRef.current);
      }
      const nextF = fromFloor + 1;
      setAscendFromFloor(fromFloor);
      setFloor(nextF);
      setActiveVfx(null);
      setTimingEvent(null);
      setPhase('ascending');
      ascendTimerRef.current = window.setTimeout(() => {
        ascendTimerRef.current = null;
        spawnFloor(nextF, carryHp, carryMp, carrySp, buffs);
        setPhase('combat');
      }, 1050);
    },
    [spawnFloor]
  );

  const handleStartRun = () => {
    if (!species || pet.stage === 'egg' || pet.isDead) {
      sound.playAlert();
      return;
    }
    sound.playButton();
    const freshBuffs: SpireRunBuffs = { atkPct: 0, defPct: 0, critBonus: 0, timingBonus: 0 };
    runReportedRef.current = false;
    moveUsageCountsRef.current = {};
    combosCountRef.current = 0;
    twinStrikesCountRef.current = 0;
    maxSingleHitRef.current = 0;
    lowestHpPctRef.current = 100;
    miracleAnyFloorRef.current = false;
    primedElementRef.current = null;
    setPrimedElement(null);
    setFloor(1);
    setSpireTokens(0);
    setFloorsCleared(0);
    setBitsEarned(0);
    setPerfectHits(0);
    setAssistUses(0);
    setComboStreak(0);
    setRunBuffs(freshBuffs);
    spawnFloor(1, null, null, 0, freshBuffs);
    setPhase('combat');
  };

  const finalizeRun = useCallback(
    (clearedCount: number, totalBits: number, highestReached: number, pHits: number, aUses: number) => {
      if (runReportedRef.current) return;
      runReportedRef.current = true;
      const scrollCount = Math.floor(clearedCount / 3);
      const skillScrollIds: string[] = [];
      for (let i = 0; i < scrollCount; i++) {
        skillScrollIds.push(rollRandomSkillScrollId());
      }
      const result: InfinitySpireFinishResult = {
        highestFloorReached: highestReached,
        floorsCleared: clearedCount,
        bitsEarned: Math.round(totalBits * chipBonuses.bitsMult * directiveMods.bitsMult),
        battleExpEarned: Math.round(clearedCount * 14 * directiveMods.expMult),
        perfectHits: pHits,
        assistUses: aUses,
        winElement: species ? getSpeciesElementType(species) : undefined,
        skillScrollIds,
        moveUsageCounts: { ...moveUsageCountsRef.current },
        combosTriggered: combosCountRef.current,
        twinStrikesTriggered: twinStrikesCountRef.current,
        maxSingleHit: maxSingleHitRef.current,
        lowestHpPct: lowestHpPctRef.current,
        miracleUsed: miracleAnyFloorRef.current,
        remainingMp: playerFighter?.mp,
      };
      setPhase('summary');
      onCompleteRun(result);
    },
    [onCompleteRun, species, chipBonuses.bitsMult, directiveMods.bitsMult, directiveMods.expMult, playerFighter?.mp]
  );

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
        oppSp,
        guardMult,
        clearedSoFar,
        bitsSoFar,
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
        species: oppSp,
        kind: aiKind === 'signature' || aiKind === 'technique' ? 'cast' : 'lunge',
        moveName,
        isSignatureOrSpecial: aiKind === 'signature' || aiKind === 'technique',
        actor: 'opponent',
      });
      const vfxSpec =
        aiKind === 'signature'
          ? classifyAttackVisual(curOpp.signatureMove, oppSp)
          : aiKind === 'technique' && aiMove
          ? classifyAttackVisual(aiMove, oppSp)
          : getBasicAttackVisual(moveEl, oppSp);
      setActiveVfx({
        id: vfxIdRef.current++,
        attacker: 'opponent',
        attackerSpeciesId: curOpp.speciesId,
        spec: vfxSpec,
        moveName,
      });

      const res = resolveTacticalAttack({
        attacker: { ...curOpp, currentHp: nextOppHp },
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

      const rawDmg = Math.max(
        0,
        Math.round(res.damage * guardMult * activeGuardMult * directiveMods.enemyDmgMult)
      );
      let finalPlayerHp = Math.max(0, curPlayer.currentHp - rawDmg);
      let miracleTriggered = false;
      if (finalPlayerHp === 0 && (chipBonuses.miracleSurvive || crestTreeBonuses.hasSecondWind) && !usedMiracle) {
        finalPlayerHp = Math.max(1, Math.round(curPlayer.maxHp * 0.2));
        miracleTriggered = true;
        miracleAnyFloorRef.current = true;
        setMiracleUsedThisFloor(true);
      }
      if (curPlayer.maxHp > 0) {
        const hpPct = Math.round((finalPlayerHp / curPlayer.maxHp) * 100);
        if (hpPct < lowestHpPctRef.current) lowestHpPctRef.current = hpPct;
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
            ? Math.max(0, (curOpp.mp ?? 0) - getScaledMoveMpCost(aiMove, curOpp.maxMp))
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
          finalizeRun(clearedSoFar, bitsSoFar, floor, pHits, aUses);
        } else {
          setTurnBusy(false);
        }
      }, 420);
    },
    [floor, chipBonuses.miracleSurvive, crestTreeBonuses.hasSecondWind, directiveMods.enemyDmgMult, finalizeRun]
  );

  const runEnemyTurn = useCallback(
    (
      curPlayer: BattleFighter,
      curOpp: BattleFighter,
      curPStatus: CombatStatusState,
      curOStatus: CombatStatusState,
      clearedSoFar: number,
      bitsSoFar: number,
      pHits: number,
      aUses: number,
      usedMiracle: boolean,
      guardMult: number
    ) => {
      window.setTimeout(() => {
        if (floorCompleteRef.current) return;

        // Tick DoTs on opponent before opponent acts
        const dotOpp = tickEndOfTurnStatuses(curOpp, curOStatus);
        let nextOppHp = Math.max(0, curOpp.currentHp - dotOpp.totalDotDamage);
        const nextOppStatus = dotOpp.nextStatus;
        if (dotOpp.totalDotDamage > 0) {
          setCombatLogs((prev) => [`${curOpp.name} took ${dotOpp.totalDotDamage} DoT damage!`, ...prev].slice(0, 6));
        }

        if (nextOppHp <= 0) {
          floorCompleteRef.current = true;
          const nextCleared = clearedSoFar + 1;
          const floorBits = 22 + floor * 12;
          const nextBits = bitsSoFar + floorBits;
          setFloorsCleared(nextCleared);
          setBitsEarned(nextBits);
          setSpireTokens((t) => t + (floor % 3 === 0 ? 3 : 2));
          sound.playSuccess();
          window.setTimeout(() => {
            if (floor % 3 === 0) {
              setPhase('rest');
            } else {
              triggerAscendToFloor(floor, curPlayer.currentHp, curPlayer.mp ?? 40, curPlayer.sp, runBuffs);
            }
          }, 550);
          return;
        }

        const oppSp = DIGIMON_DATABASE[curOpp.speciesId];
        const aiPick = chooseSmartAiAction({
          opponent: { ...curOpp, currentHp: nextOppHp },
          player: curPlayer,
          oppStatus: nextOppStatus,
          playerStatus: curPStatus,
          oppSpecies: oppSp,
        });

        if (aiPick.kind === 'shield') {
          setOppFighter((prev) => (prev ? { ...prev, currentHp: nextOppHp } : prev));
          setOppStatus({ ...nextOppStatus, defending: true, charged: false });
          setCombatLogs((prev) => [`${curOpp.name} raised a Digi-Shield!`, ...prev].slice(0, 6));
          setTurnBusy(false);
          return;
        }

        if (aiPick.kind === 'charge') {
          setOppFighter((prev) => (prev ? { ...prev, currentHp: nextOppHp, sp: Math.min(100, prev.sp + 20) } : prev));
          setOppStatus({ ...nextOppStatus, charged: true, defending: false });
          setCombatLogs((prev) => [`${curOpp.name} charged its energy!`, ...prev].slice(0, 6));
          setTurnBusy(false);
          return;
        }

        const movePower =
          aiPick.kind === 'signature'
            ? curOpp.signatureMove.power
            : aiPick.kind === 'technique' && aiPick.move
            ? aiPick.move.power
            : 28;
        const moveEl =
          aiPick.kind === 'signature'
            ? mapMoveTypeToElement(curOpp.signatureMove, oppSp)
            : aiPick.kind === 'technique' && aiPick.move
            ? aiPick.move.element
            : getSpeciesElementType(oppSp);
        const moveName =
          aiPick.kind === 'signature'
            ? curOpp.signatureMove.name
            : aiPick.kind === 'technique' && aiPick.move
            ? aiPick.move.name
            : 'Strike';

        const attackPayload: NonNullable<typeof pendingEnemyAttackRef.current> = {
          curPlayer,
          curOpp,
          nextOppHp,
          nextOppStatus,
          curPStatus,
          aiKind: aiPick.kind,
          aiMove: aiPick.kind === 'technique' ? aiPick.move : undefined,
          movePower,
          moveEl,
          moveName,
          oppSp,
          guardMult,
          clearedSoFar,
          bitsSoFar,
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
    [floor, runBuffs, triggerAscendToFloor, executeEnemyAttack]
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
        const baseShieldReduction = quality === 'perfect' ? 0.5 : quality === 'good' ? 0.28 : 0;
        const shieldMult = Math.max(
          0.35,
          1 - baseShieldReduction * crestTreeBonuses.guardPowerMult - chipBonuses.shieldBonusPct
        );
        const mpGain = getBattleMpGain('shield', playerFighter.stage, 8) + chipBonuses.shieldMpGain;
        const nextPlayer: BattleFighter = {
          ...playerFighter,
          mp: Math.min(playerFighter.maxMp || 100, (playerFighter.mp || 0) + mpGain),
          sp: Math.min(100, playerFighter.sp + 15),
        };
        const nextPStatus: CombatStatusState = { ...playerStatus, defending: true, charged: false };
        setPlayerFighter(nextPlayer);
        setPlayerStatus(nextPStatus);
        setCombatLogs((prev) =>
          [`${playerFighter.name} defended (${quality.toUpperCase()}) & gained +${mpGain} MP!`, ...prev].slice(0, 6)
        );
        runEnemyTurn(
          nextPlayer,
          oppFighter,
          nextPStatus,
          oppStatus,
          floorsCleared,
          bitsEarned,
          nextPerfectHits,
          assistUses,
          miracleUsedThisFloor,
          shieldMult
        );
        return;
      }

      const comboMult = nextCombo > 0 ? 1 + nextCombo * 0.05 : 1.0;
      const timingMult =
        quality === 'perfect'
          ? (1.28 + chipBonuses.perfectTimingBonus + runBuffs.timingBonus) * comboMult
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
        bonusCritChance: chipBonuses.critChanceBonus + runBuffs.critBonus,
        timingDamageMult: timingMult,
      });

      if (isTech && pending.move && !res.dodged) {
        moveUsageCountsRef.current[pending.move.id] =
          (moveUsageCountsRef.current[pending.move.id] || 0) + 1;
      }

      let dmg = Math.max(1, Math.round(res.damage * directiveMods.playerDmgMult));
      if (res.isCrit && chipBonuses.critDamageBonus > 0) {
        dmg = Math.round(dmg * (1 + chipBonuses.critDamageBonus));
      }
      if (res.typeMult > 1.05 && chipBonuses.superEffectiveBonus > 0) {
        dmg = Math.round(dmg * (1 + chipBonuses.superEffectiveBonus));
      }
      const chainCombo = !res.dodged ? checkElementalChainCombo(primedElementRef.current, moveEl) : null;
      if (chainCombo) {
        dmg = Math.max(1, Math.round(dmg * chainCombo.bonusDamageMult));
        combosCountRef.current += 1;
        primedElementRef.current = null;
        setPrimedElement(null);
      } else if (!res.dodged) {
        primedElementRef.current = moveEl;
        setPrimedElement(moveEl);
      }
      let twinStrikeBonus = 0;
      if (!res.dodged && overclockBonuses.multiHitPct > 0 && Math.random() * 100 < overclockBonuses.multiHitPct) {
        twinStrikeBonus = Math.max(4, Math.round(dmg * 0.34));
        dmg += twinStrikeBonus;
        twinStrikesCountRef.current += 1;
      }
      if (!res.dodged && dmg > maxSingleHitRef.current) maxSingleHitRef.current = dmg;

      const comboApplied = chainCombo
        ? applyElementalComboEffect({
            combo: chainCombo,
            attackerStatus: res.nextAttackerStatus,
            defenderStatus: res.nextDefenderStatus,
            playerMaxHp: playerFighter.maxHp,
          })
        : {
            nextAttackerStatus: res.nextAttackerStatus,
            nextDefenderStatus: res.nextDefenderStatus,
            hpHeal: 0,
            mpHeal: 0,
          };

      const vampHeal = chipBonuses.lifestealPct > 0 ? Math.round(dmg * chipBonuses.lifestealPct) : 0;
      const totalHeal = res.drainHeal + vampHeal + comboApplied.hpHeal;
      const nextPlayerHp = Math.max(
        1,
        Math.min(playerFighter.maxHp, playerFighter.currentHp + totalHeal - res.recoilDamage)
      );
      const nextOppHp = Math.max(0, oppFighter.currentHp - dmg);

      const nextDefenderStatus = { ...comboApplied.nextDefenderStatus };
      if (
        chipBonuses.statusChancePct > 0 &&
        nextDefenderStatus.burnTurns <= 0 &&
        Math.random() < chipBonuses.statusChancePct
      ) {
        nextDefenderStatus.burnTurns = 2;
      }

      const techMpCost =
        isTech && pending.move
          ? getDiscountedMpCost(
              getScaledMoveMpCost(pending.move, playerFighter.maxMp),
              crestTreeBonuses.mpCostMult
            )
          : 0;
      const nextPlayer: BattleFighter = {
        ...playerFighter,
        currentHp: nextPlayerHp,
        mp: Math.min(
          playerFighter.maxMp || 100,
          Math.max(0, (playerFighter.mp || 0) - (isTech && pending.move ? techMpCost : 0)) + comboApplied.mpHeal
        ),
        sp: isSig ? 0 : Math.min(100, playerFighter.sp + 18 + chipBonuses.strikeSpBonus),
      };
      const nextOpp: BattleFighter = {
        ...oppFighter,
        currentHp: nextOppHp,
      };

      setPlayerFighter(nextPlayer);
      setOppFighter(nextOpp);
      setPlayerStatus(comboApplied.nextAttackerStatus);
      setOppStatus(nextDefenderStatus);

      if (res.dodged) {
        setCombatLogs((prev) => [`${oppFighter.name} dodged ${moveName}!`, ...prev].slice(0, 6));
      } else {
        sound.playBlast();
        triggerHaptic('medium');
        setCombatLogs((prev) =>
          [
            `${playerFighter.name} used ${moveName} (${quality.toUpperCase()}) for ${dmg} DMG!${
              chainCombo ? ` [${chainCombo.name}! ${chainCombo.shortDesc}]` : ''
            }${twinStrikeBonus > 0 ? ` [X-Twin +${twinStrikeBonus}!]` : ''}${vampHeal > 0 ? ` +${vampHeal} HP` : ''}`,
            ...prev,
          ].slice(0, 6)
        );
      }

      window.setTimeout(() => {
        setPlayerAnim('idle');
        setActiveVfx(null);
        if (nextOppHp <= 0) {
          floorCompleteRef.current = true;
          const nextCleared = floorsCleared + 1;
          const floorBits = 22 + floor * 12;
          const nextBits = bitsEarned + floorBits;
          setFloorsCleared(nextCleared);
          setBitsEarned(nextBits);
          setSpireTokens((t) => t + (floor % 3 === 0 ? 3 : 2));
          sound.playSuccess();
          window.setTimeout(() => {
            if (floor % 3 === 0) {
              setPhase('rest');
            } else {
              triggerAscendToFloor(floor, nextPlayer.currentHp, nextPlayer.mp ?? 40, nextPlayer.sp, runBuffs);
            }
          }, 500);
          return;
        }
        runEnemyTurn(
          nextPlayer,
          nextOpp,
          res.nextAttackerStatus,
          nextDefenderStatus,
          floorsCleared,
          bitsEarned,
          nextPerfectHits,
          assistUses,
          miracleUsedThisFloor,
          1.0
        );
      }, 420);
    },
    [
      playerFighter,
      oppFighter,
      comboStreak,
      perfectHits,
      chipBonuses,
      playerStatus,
      oppStatus,
      floorsCleared,
      bitsEarned,
      assistUses,
      miracleUsedThisFloor,
      executeEnemyAttack,
      runEnemyTurn,
      runBuffs,
      species,
      floor,
      triggerAscendToFloor,
      crestTreeBonuses,
      overclockBonuses,
      directiveMods,
    ]
  );

  const launchPlayerAction = (
    type: 'strike' | 'signature' | 'technique' | 'shield' | 'charge' | 'assist',
    move?: BattleMove
  ) => {
    if (turnBusy || timingEvent || !playerFighter || !oppFighter || floorCompleteRef.current) return;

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
        floorsCleared,
        bitsEarned,
        perfectHits,
        assistUses,
        miracleUsedThisFloor,
        1.0
      );
      return;
    }

    if (type === 'assist' && assistSpecies && !assistUsedThisFloor) {
      sound.playSuccess();
      setTurnBusy(true);
      setAssistUsedThisFloor(true);
      const nextAssists = assistUses + 1;
      setAssistUses(nextAssists);
      const outcome = resolveEnhancedAssistStrike({
        pet,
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
        floorCompleteRef.current = true;
        const nextCleared = floorsCleared + 1;
        const floorBits = 22 + floor * 12;
        const nextBits = bitsEarned + floorBits;
        setFloorsCleared(nextCleared);
        setBitsEarned(nextBits);
        setSpireTokens((t) => t + (floor % 3 === 0 ? 3 : 2));
        window.setTimeout(() => {
          if (floor % 3 === 0) {
            setPhase('rest');
          } else {
            triggerAscendToFloor(floor, nextPlayer.currentHp, nextPlayer.mp ?? 40, nextPlayer.sp, runBuffs);
          }
        }, 500);
        return;
      }

      runEnemyTurn(
        nextPlayer,
        nextOpp,
        outcome.nextPlayerStatus,
        outcome.nextOpponentStatus,
        floorsCleared,
        bitsEarned,
        perfectHits,
        nextAssists,
        miracleUsedThisFloor,
        1.0
      );
      return;
    }

    if (
      type === 'technique' &&
      move &&
      (playerFighter.mp || 0) <
        getDiscountedMpCost(
          getScaledMoveMpCost(move, playerFighter.maxMp),
          crestTreeBonuses.mpCostMult
        )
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
          : `Tap anywhere for ${type === 'signature' ? playerFighter.signatureMove.name : move?.name || 'Strike'}!`,
    });
  };

  const handleUseSpireRecovery = (tier: HealItemTier) => {
    if (turnBusy || timingEvent || !playerFighter || !oppFighter || floorCompleteRef.current) return;
    if (directiveMods.blockRecovery) {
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
        `Used ${spec.name}! +${actualHeal} HP${actualMpGain > 0 ? `, +${actualMpGain} MP` : ''}${
          dotRes.totalDotDamage > 0 ? ` (-${dotRes.totalDotDamage} DoT)` : ''
        }`,
        ...prev,
      ].slice(0, 6)
    );
    setTurnBusy(true);

    window.setTimeout(() => {
      setPlayerAnim('idle');
      if (nextHpAfterDot <= 0) {
        sound.playAlert();
        finalizeRun(floorsCleared, bitsEarned, floor, perfectHits, assistUses);
        return;
      }
      runEnemyTurn(
        nextPlayer,
        oppFighter,
        dotRes.nextStatus,
        oppStatus,
        floorsCleared,
        bitsEarned,
        perfectHits,
        assistUses,
        miracleUsedThisFloor,
        1.0
      );
    }, 360);
  };

  const handleBuyRestOption = (kind: 'heal' | 'mp' | 'atk' | 'def' | 'crit') => {
    if (!playerFighter) return;
    const cost = kind === 'heal' || kind === 'mp' ? 2 : 3;
    if (spireTokens < cost) {
      sound.playAlert();
      return;
    }
    sound.playSuccess();
    setSpireTokens((t) => t - cost);
    if (kind === 'heal') {
      setPlayerFighter((p) =>
        p ? { ...p, currentHp: Math.min(p.maxHp, p.currentHp + Math.round(p.maxHp * 0.45)) } : p
      );
    } else if (kind === 'mp') {
      setPlayerFighter((p) =>
        p
          ? {
              ...p,
              mp: Math.min(p.maxMp || 100, (p.mp || 0) + Math.round((p.maxMp || 100) * 0.65)),
              sp: Math.min(100, p.sp + 40),
            }
          : p
      );
    } else if (kind === 'atk') {
      setRunBuffs((b) => ({ ...b, atkPct: b.atkPct + 0.18 }));
    } else if (kind === 'def') {
      setRunBuffs((b) => ({ ...b, defPct: b.defPct + 0.18 }));
    } else {
      setRunBuffs((b) => ({ ...b, critBonus: b.critBonus + 0.12, timingBonus: b.timingBonus + 0.15 }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="dv-modal-backdrop fixed inset-0 z-[60] flex items-center justify-center bg-slate-950 p-3 sm:p-4 overflow-y-auto">
      <div data-dv-accent="purple" className="dv-modal-card w-full max-w-3xl bg-slate-900 border border-purple-500/45 rounded-3xl p-4 sm:p-6 shadow-2xl relative my-auto max-h-[94vh] overflow-y-auto space-y-4">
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
            <div className="flex items-center gap-1.5 text-purple-300 text-xs font-chakra font-bold">
              <Layers className="w-4 h-4 shrink-0" />
              <span>Endless Gauntlet Mode</span>
            </div>
            <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl truncate">
              Infinity Spire
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            aria-label="Close Infinity Spire"
            className="dv-modal-close min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {phase === 'lobby' && (
          <div className="space-y-3">
            <DarkSpireEntranceScene
              species={species}
              partnerName={pet.nickname?.trim() || species?.name || 'Partner'}
              personalBest={personalBest}
              totalCleared={pet.companionSystems?.spireRecord?.totalFloorsCleared || 0}
              auraId={getActivePartnerAura(pet)}
              isOverclocked={isXOverclockActive(pet)}
              onEnter={handleStartRun}
              disabled={!species || pet.stage === 'egg' || pet.isDead}
            />

            {/* Compact expandable action bar under the stairs entrance */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {(overclockBonuses.active || onToggleBattleDirective) && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      setShowDirectives((v) => !v);
                    }}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                      showDirectives || activeDirectives.length > 0
                        ? 'bg-amber-950/75 border-amber-400/60 text-amber-200'
                        : 'bg-slate-950/85 border-slate-700 text-slate-300 hover:border-purple-400/50'
                    }`}
                  >
                    <Skull className="w-3.5 h-3.5 text-rose-400" />
                    <span>
                      Directives{activeDirectives.length > 0 ? ` (${activeDirectives.length})` : ''}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setShowLeaderboard((v) => !v);
                  }}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl border font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                    showLeaderboard
                      ? 'bg-purple-950/80 border-purple-400/60 text-purple-200'
                      : 'bg-slate-950/85 border-slate-700 text-slate-300 hover:border-purple-400/50'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  <span>Rankings</span>
                </button>
              </div>

              <div className="text-[11px] font-chakra text-slate-400 truncate">
                Chips:{' '}
                {(pet.companionSystems?.equippedChips || []).length > 0
                  ? (pet.companionSystems?.equippedChips || [])
                      .map((id) => DIGI_CHIP_MAP[id]?.name)
                      .filter(Boolean)
                      .join(', ')
                  : 'None'}
              </div>
            </div>

            {showDirectives && (overclockBonuses.active || onToggleBattleDirective) && (
              <div className="p-3.5 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-2.5">
                {overclockBonuses.active && (
                  <div className="px-3 py-2 rounded-xl bg-gradient-to-r from-rose-950/75 via-amber-950/55 to-rose-950/75 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2 text-xs font-chakra">
                    <span className="font-bold text-amber-200 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      X-Overclock Active · {overclockBonuses.battlesRemaining} run{overclockBonuses.battlesRemaining === 1 ? '' : 's'} left
                    </span>
                    <span className="text-[11px] text-rose-200 font-semibold">
                      +18% ATK · +15% DEF · +16% SPD · {overclockBonuses.multiHitPct}% Twin-Strike
                    </span>
                  </div>
                )}

                {onToggleBattleDirective && (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="flex items-center gap-1.5 font-chakra font-bold text-xs uppercase tracking-wider text-amber-300">
                        <Skull className="w-3.5 h-3.5 text-rose-400" />
                        <span>High-Stakes Directives</span>
                      </span>
                      {activeDirectives.length > 0 && (
                        <span className="text-[11px] font-chakra font-bold text-emerald-300">
                          {Math.round(directiveMods.bitsMult * 100)}% Bits
                          {directiveMods.bonusShardsOnWin > 0 ? ` · +${directiveMods.bonusShardsOnWin} Shards` : ''}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {BATTLE_DIRECTIVES.map((dir) => {
                        const enabled = activeDirectives.includes(dir.id);
                        return (
                          <button
                            key={dir.id}
                            type="button"
                            onClick={() => {
                              sound.playButton();
                              onToggleBattleDirective(dir.id);
                            }}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                              enabled
                                ? `${dir.borderClass} ring-1 ring-amber-400/40`
                                : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className={`font-chakra font-bold text-xs ${enabled ? dir.accentClass : 'text-slate-200'}`}>
                                {dir.name}
                              </span>
                              <span className={`text-[10px] font-chakra font-bold px-1.5 py-0.5 rounded ${enabled ? 'bg-amber-500/20 text-amber-200' : 'bg-slate-800 text-slate-400'}`}>
                                {enabled ? 'ACTIVE' : 'OFF'}
                              </span>
                            </div>
                            <p className="text-[10px] font-chakra text-slate-300 mt-0.5 leading-snug">{dir.ruleText}</p>
                            <p className="text-[10px] font-chakra text-emerald-300 mt-0.5 font-semibold">{dir.rewardText}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {showLeaderboard && (
              <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-chakra">
                  <span className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4" />
                    <span>Spire Climbers Leaderboard</span>
                  </span>
                  {!authUser?.emailVerified && (
                    <span className="text-slate-400">Sign in to post &amp; view rankings</span>
                  )}
                </div>
                {authUser?.emailVerified && (
                  loadingBoard ? (
                    <p className="text-xs font-chakra text-slate-400">Loading leaderboard...</p>
                  ) : leaderboard.length === 0 ? (
                    <p className="text-xs font-chakra text-slate-400">
                      No runs recorded yet — claim the #1 floor record!
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                      {leaderboard.map((row, idx) => (
                        <div
                          key={row.uid}
                          className={`px-3 py-2 rounded-xl border text-xs font-chakra flex items-center justify-between gap-2 tabular-nums ${
                            row.uid === authUser.uid
                              ? 'bg-purple-950/50 border-purple-400/60 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          <span className="truncate">
                            <strong className="text-amber-300">#{idx + 1}</strong> {row.tamerName} ·{' '}
                            <span className="text-slate-400">{row.tamerTitle}</span>
                          </span>
                          <span className="font-bold text-purple-300 shrink-0">
                            Floor {row.bestSpireFloor}
                          </span>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        )}

        {phase === 'ascending' && (
          <DarkSpireClimbingCutscene
            species={species}
            fromFloor={ascendFromFloor}
            toFloor={floor}
            auraId={getActivePartnerAura(pet)}
            isOverclocked={isXOverclockActive(pet)}
          />
        )}

        {phase === 'combat' && playerFighter && oppFighter && (
          <div className="space-y-3">
            {/* Floor HUD */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-chakra tabular-nums">
              <span className="font-bold text-purple-300">
                Floor {floor} {floor % 3 === 0 ? '· Guardian Wave' : ''}
              </span>
              <span className="text-amber-300 font-bold">
                Tokens: {spireTokens} · Spoils: +{bitsEarned} Bits
              </span>
              <button
                type="button"
                onClick={() => finalizeRun(floorsCleared, bitsEarned, floor, perfectHits, assistUses)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
              >
                Cash Out
              </button>
            </div>

            <DarkSpireStairProgress currentFloor={floor} />

            {/* Battle Arena */}
            <div className="relative p-4 rounded-2xl bg-gradient-to-b from-indigo-950/80 via-slate-950 to-slate-900 border border-purple-500/35 min-h-[230px] flex flex-col justify-between overflow-hidden">
              <BattleAttackVfx activeVfx={activeVfx} />

              <div className="grid grid-cols-2 gap-4 items-center relative z-10">
                {/* Player */}
                <div className="space-y-2">
                  <div className="text-xs font-chakra">
                    <div className="font-bold text-white truncate">{playerFighter.name}</div>
                    <div className="text-[11px] text-emerald-300 tabular-nums">
                      HP {playerFighter.currentHp}/{playerFighter.maxHp} · MP {playerFighter.mp}/{playerFighter.maxMp} · SP {playerFighter.sp}%
                    </div>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 transition-all"
                      style={{ width: `${Math.round((playerFighter.currentHp / playerFighter.maxHp) * 100)}%` }}
                    />
                  </div>
                  <div className="pt-2 flex justify-center">
                    <DigimonSprite
                      species={species}
                      action={playerAnim}
                      facing="right"
                      scale={1.9}
                      auraId={getActivePartnerAura(pet)}
                      isOverclocked={isXOverclockActive(pet)}
                    />
                  </div>
                </div>

                {/* Opponent */}
                <div className="space-y-2 text-right">
                  <div className="text-xs font-chakra">
                    <div className="font-bold text-rose-200 truncate">{oppFighter.name}</div>
                    <div className="text-[11px] text-rose-300 tabular-nums">
                      HP {oppFighter.currentHp}/{oppFighter.maxHp}
                    </div>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-500 transition-all ml-auto"
                      style={{ width: `${Math.round((oppFighter.currentHp / oppFighter.maxHp) * 100)}%` }}
                    />
                  </div>
                  <div className="pt-2 flex justify-center">
                    <DigimonSprite
                      species={DIGIMON_DATABASE[oppFighter.speciesId]}
                      action={oppAnim}
                      facing="left"
                      scale={1.9}
                    />
                  </div>
                </div>
              </div>

              {/* Combat Log */}
              <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] font-chakra text-slate-300 space-y-0.5 relative z-10">
                {combatLogs.slice(0, 2).map((line, i) => (
                  <div key={i} className={i === 0 ? 'text-white font-semibold' : 'text-slate-400'}>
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

            {/* Controls */}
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
                className="min-h-[44px] px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-45 border border-sky-300/60 text-white font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow"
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
                <span>Charge (+SP/MP)</span>
              </button>
            </div>

            {/* Equipped Techniques & Tag Assist */}
            <div className="flex flex-wrap gap-2">
              {(playerFighter.equippedMoves || []).map((move) => {
                const effectiveMpCost = getDiscountedMpCost(
                  getScaledMoveMpCost(move, playerFighter.maxMp),
                  crestTreeBonuses.mpCostMult
                );
                const primedCombo = checkElementalChainCombo(primedElement, move.element);
                return (
                  <button
                    key={move.id}
                    type="button"
                    disabled={turnBusy || (playerFighter.mp || 0) < effectiveMpCost}
                    onClick={() => launchPlayerAction('technique', move)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl disabled:opacity-45 border text-xs font-chakra cursor-pointer ${
                      primedCombo
                        ? 'bg-amber-950/70 hover:bg-amber-900/70 border-amber-400/80 text-amber-200 font-bold'
                        : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                    }`}
                  >
                    {move.name} ({effectiveMpCost} MP){primedCombo ? ' · CHAIN' : ''}
                  </button>
                );
              })}
              {assistSpecies && (() => {
                const stanceSpec = getAssistStanceSpec(pet.companionSystems?.assistStance);
                const affinity = getAssistAffinityInfo(pet, assistSpecies.id);
                return (
                  <button
                    type="button"
                    disabled={turnBusy || assistUsedThisFloor}
                    onClick={() => launchPlayerAction('assist')}
                    title={stanceSpec.description}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-cyan-950/70 hover:bg-cyan-900/80 disabled:opacity-40 border border-cyan-500/45 text-xs font-chakra font-bold text-cyan-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Assist: {assistSpecies.name} ({stanceSpec.name} · Lv.{affinity.level})</span>
                  </button>
                );
              })()}
            </div>

            {/* In-Battle Recovery Disks Pouch */}
            {directiveMods.blockRecovery ? (
              <div className="px-3 py-2 rounded-xl bg-amber-950/35 border border-amber-500/40 font-chakra text-xs font-semibold text-amber-200 flex items-center justify-between gap-2">
                <span>Ironman Protocol Active: Recovery Disks are locked.</span>
                <span className="text-[11px] text-emerald-300 shrink-0">+55% Bits · +1 Shard</span>
              </div>
            ) : (
              HEAL_ITEM_ORDER.some((t) => getRecoveryStockCount(pet, t) > 0) && (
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
                        onClick={() => handleUseSpireRecovery(tier)}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-emerald-500/35 text-xs font-chakra font-semibold text-emerald-200 flex items-center gap-1.5 cursor-pointer tabular-nums"
                      >
                        <PixelRecoveryDiskIcon tier={tier} className="w-4 h-4" />
                        <span>
                          {spec.shortName} (+{spec.hpPercent >= 1 ? '100%' : getHealAmountForTier(tier, playerFighter.maxHp)}) · x{stock}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )
            )}
          </div>
        )}

        {phase === 'rest' && playerFighter && (
          <div className="p-5 rounded-2xl bg-slate-950/90 border border-emerald-500/45 space-y-4">
            <DarkSpireStairProgress currentFloor={floor} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-chakra font-bold text-white text-lg">
                  Floor {floor} Landing — Torchlit Rest Stop
                </h4>
                <p className="text-xs font-chakra text-slate-400">
                  Spend Spire Tokens on healing or stackable run relics before climbing the stairs to Floor {floor + 1}.
                </p>
              </div>
              <div className="text-sm font-chakra font-bold text-amber-300 tabular-nums">
                {spireTokens} Spire Tokens
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-chakra">
              <button
                type="button"
                disabled={spireTokens < 2}
                onClick={() => handleBuyRestOption('heal')}
                className="p-3 rounded-xl bg-slate-900 hover:bg-emerald-950/60 disabled:opacity-45 border border-emerald-500/40 text-left cursor-pointer"
              >
                <div className="font-bold text-emerald-300">Nano-Repair (2 Tokens)</div>
                <div className="text-slate-300 mt-0.5">Restore +45% Max HP ({playerFighter.currentHp}/{playerFighter.maxHp})</div>
              </button>
              <button
                type="button"
                disabled={spireTokens < 2}
                onClick={() => handleBuyRestOption('mp')}
                className="p-3 rounded-xl bg-slate-900 hover:bg-cyan-950/60 disabled:opacity-45 border border-cyan-500/40 text-left cursor-pointer"
              >
                <div className="font-bold text-cyan-300">MP Overcharge (2 Tokens)</div>
                <div className="text-slate-300 mt-0.5">Restore +65% MP &amp; +40 SP</div>
              </button>
              <button
                type="button"
                disabled={spireTokens < 3}
                onClick={() => handleBuyRestOption('atk')}
                className="p-3 rounded-xl bg-slate-900 hover:bg-rose-950/60 disabled:opacity-45 border border-rose-500/40 text-left cursor-pointer"
              >
                <div className="font-bold text-rose-300">Power Relic (3 Tokens)</div>
                <div className="text-slate-300 mt-0.5">+18% Attack for the rest of this run</div>
              </button>
              <button
                type="button"
                disabled={spireTokens < 3}
                onClick={() => handleBuyRestOption('crit')}
                className="p-3 rounded-xl bg-slate-900 hover:bg-amber-950/60 disabled:opacity-45 border border-amber-500/40 text-left cursor-pointer"
              >
                <div className="font-bold text-amber-300">Precision Relic (3 Tokens)</div>
                <div className="text-slate-300 mt-0.5">+12% Crit &amp; +15% Perfect Timing power</div>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  finalizeRun(floorsCleared, bitsEarned, floor, perfectHits, assistUses);
                }}
                className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-chakra font-bold text-sm cursor-pointer"
              >
                Cash Out ({bitsEarned} Bits)
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  triggerAscendToFloor(
                    floor,
                    playerFighter.currentHp,
                    playerFighter.mp ?? 40,
                    playerFighter.sp,
                    runBuffs
                  );
                }}
                className="min-h-[44px] rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-chakra font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Climb Stairs to Floor {floor + 1}</span>
              </button>
            </div>
          </div>
        )}

        {phase === 'summary' && (
          <div className="p-5 rounded-2xl bg-slate-950/90 border border-purple-500/45 text-center space-y-4">
            <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
            <div>
              <h4 className="font-chakra font-bold text-white text-xl tabular-nums">
                Reached Floor {floor} · Cleared {floorsCleared}
              </h4>
              <p className="text-xs font-chakra text-slate-400 mt-1">
                {floorsCleared > personalBest
                  ? 'New Personal Spire Record saved!'
                  : `Personal Best: Floor ${Math.max(personalBest, floorsCleared)}`}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-chakra tabular-nums">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-amber-300 font-bold">
                +{bitsEarned} Bits Earned
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-indigo-300 font-bold">
                +{floorsCleared * 14} Battle EXP
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                onClose();
              }}
              className="w-full min-h-[44px] rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-chakra font-bold text-sm cursor-pointer"
            >
              Claim &amp; Return
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
