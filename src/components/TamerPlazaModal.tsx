import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Copy,
  Flame,
  Gift,
  Globe,
  Heart,
  Home,
  Lock,
  RefreshCw,
  Search,
  Send,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  BattleFighter,
  BattleMove,
  DigimonSpecies,
  PetState,
  TamerGuestbookGift,
  TamerPublicSnapshot,
} from '../types/digimon';
import { DIGIMON_DATABASE, FURNITURE_SHOP, ROOM_THEMES } from '../data/digidex';
import {
  classifyAttackVisual,
  getBasicAttackVisual,
  getEffectiveBattleStats,
  getEquippedBattleMoves,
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
import { getChipCombatBonuses } from '../utils/digiChipsAndMastery';
import {
  getActiveBattleAssistSpecies,
  getAssistAttributeBonusLabel,
  resolveAssistStrike,
} from '../utils/digiFarm';
import { getRoomWeatherSpec } from '../utils/roomWeather';
import {
  buildGhostOpponentFighter,
  claimGuestbookGift,
  deriveTamerCode,
  fetchSnapshotGuestbook,
  fetchTamerPlazaDirectory,
  publishTamerSnapshot,
  sendGuestbookPraiseGift,
} from '../utils/tamerPlaza';
import { BattleAttackVfx, ActiveBattleVfx } from './BattleAttackVfx';
import { BattleTimingBar, BattleTimingEvent, BattleTimingMode } from './BattleTimingRing';
import { DigimonSprite } from './DigimonSprite';
import { PixelCloud, PixelFurnitureSprite, PixelMoon, PixelSun } from './PixelFurnitureIcons';
import { getRoomHdBackground } from '../utils/roomBackgrounds';
import { sound, triggerHaptic } from '../utils/audio';

export interface GhostSparWinInfo {
  opponentName: string;
  opponentSpeciesId: string;
  bitsEarned: number;
  battleExpEarned: number;
  perfectHits: number;
  assistUses: number;
  winElement?: string;
}

interface TamerPlazaModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  species?: DigimonSpecies;
  authUser: User | null;
  onPraiseSent: (info: { targetName: string }) => void;
  onClaimIncomingGift: (gift: TamerGuestbookGift) => void;
  onGhostWin: (info: GhostSparWinInfo) => void;
}

export const TamerPlazaModal: React.FC<TamerPlazaModalProps> = ({
  isOpen,
  onClose,
  pet,
  species,
  authUser,
  onPraiseSent,
  onClaimIncomingGift,
  onGhostWin,
}) => {
  const goBack = useModalBack();
  const [view, setView] = useState<'directory' | 'inbox' | 'room' | 'spar'>('directory');
  const [directory, setDirectory] = useState<TamerPublicSnapshot[]>([]);
  const [loadingDir, setLoadingDir] = useState(false);
  const [searchCode, setSearchCode] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [syncingShowcase, setSyncingShowcase] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Inbox gifts
  const [incomingGifts, setIncomingGifts] = useState<TamerGuestbookGift[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  // Visited room
  const [visitedSnapshot, setVisitedSnapshot] = useState<TamerPublicSnapshot | null>(null);
  const [visitedGuestbook, setVisitedGuestbook] = useState<TamerGuestbookGift[]>([]);
  const [loadingRoomGb, setLoadingRoomGb] = useState(false);
  const [praiseNote, setPraiseNote] = useState('Awesome Digi-Room!');
  const [sendingPraise, setSendingPraise] = useState(false);

  // Ghost Sparring combat state
  const [sparTarget, setSparTarget] = useState<TamerPublicSnapshot | null>(null);
  const [playerFighter, setPlayerFighter] = useState<BattleFighter | null>(null);
  const [enemyFighter, setEnemyFighter] = useState<BattleFighter | null>(null);
  const [playerStatus, setPlayerStatus] = useState<CombatStatusState>(createInitialCombatStatus());
  const [enemyStatus, setEnemyStatus] = useState<CombatStatusState>(createInitialCombatStatus());
  const [battleLog, setBattleLog] = useState<string[]>([]);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [animating, setAnimating] = useState(false);
  const [timingEvent, setTimingEvent] = useState<BattleTimingEvent | null>(null);
  const [comboStreak, setComboStreak] = useState(0);
  const [activeVfx, setActiveVfx] = useState<ActiveBattleVfx | null>(null);
  const [sparOutcome, setSparOutcome] = useState<'active' | 'won' | 'lost'>('active');
  const [perfectHits, setPerfectHits] = useState(0);
  const [assistUses, setAssistUses] = useState(0);
  const [assistCooldown, setAssistCooldown] = useState(0);
  const [miracleUsed, setMiracleUsed] = useState(false);

  const pendingActionRef = useRef<{ kind: 'strike'; move: BattleMove | null } | null>(null);
  const timingResolverRef = useRef<
    ((quality: 'perfect' | 'good' | 'miss') => void) | null
  >(null);
  const vfxIdRef = useRef(1);
  const timingIdRef = useRef(1);

  const canUseOnlinePlaza = Boolean(authUser && authUser.emailVerified);
  const myTamerCode = authUser?.uid ? deriveTamerCode(authUser.uid) : '------';

  const chipBonuses = useMemo(
    () => getChipCombatBonuses(pet.companionSystems?.equippedChips),
    [pet.companionSystems?.equippedChips]
  );

  const assistSpecies = useMemo(() => getActiveBattleAssistSpecies(pet) ?? null, [pet]);

  const loadDirectory = useCallback(async () => {
    if (!canUseOnlinePlaza) return;
    setLoadingDir(true);
    try {
      const rows = await fetchTamerPlazaDirectory();
      setDirectory(rows);
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Unable to load Tamer Plaza.');
    } finally {
      setLoadingDir(false);
    }
  }, [canUseOnlinePlaza]);

  const loadInbox = useCallback(async () => {
    if (!canUseOnlinePlaza || !authUser?.uid) return;
    setLoadingInbox(true);
    try {
      const rows = await fetchSnapshotGuestbook(authUser.uid);
      setIncomingGifts(rows);
    } catch {
      setIncomingGifts([]);
    } finally {
      setLoadingInbox(false);
    }
  }, [authUser?.uid, canUseOnlinePlaza]);

  useEffect(() => {
    if (!isOpen) return;
    setStatusBanner(null);
    setView('directory');
    if (canUseOnlinePlaza) {
      void loadDirectory();
      void loadInbox();
    }
  }, [isOpen, canUseOnlinePlaza, loadDirectory, loadInbox]);

  useEffect(() => {
    if (!statusBanner) return;
    const timer = window.setTimeout(() => setStatusBanner(null), 3500);
    return () => window.clearTimeout(timer);
  }, [statusBanner]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(myTamerCode);
      setCopiedCode(true);
      sound.playButton();
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setStatusBanner(`Your Tamer Code: ${myTamerCode}`);
    }
  };

  const handleSyncShowcase = async () => {
    if (!canUseOnlinePlaza || !species || pet.stage === 'egg') return;
    setSyncingShowcase(true);
    try {
      await publishTamerSnapshot({ pet, species });
      sound.playHappy();
      setStatusBanner('Your Digi-Room & Partner showcase is now live in the Plaza!');
      await loadDirectory();
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Could not publish showcase.');
    } finally {
      setSyncingShowcase(false);
    }
  };

  const handleOpenRoom = async (snap: TamerPublicSnapshot) => {
    sound.playButton();
    setVisitedSnapshot(snap);
    setPraiseNote('Awesome Digi-Room!');
    setView('room');
    setLoadingRoomGb(true);
    try {
      const gb = await fetchSnapshotGuestbook(snap.uid);
      setVisitedGuestbook(gb);
    } catch {
      setVisitedGuestbook([]);
    } finally {
      setLoadingRoomGb(false);
    }
  };

  const handleSendPraise = async () => {
    if (!visitedSnapshot || !species) return;
    setSendingPraise(true);
    try {
      const res = await sendGuestbookPraiseGift({
        targetUid: visitedSnapshot.uid,
        senderName: pet.playerName || authUser?.displayName || 'Tamer',
        senderSpeciesId: species.id,
        note: praiseNote,
      });
      if (res === 'already_sent') {
        setStatusBanner('You already sent a Praise Gift to this room today!');
      } else {
        sound.playHappy();
        triggerHaptic('success');
        onPraiseSent({ targetName: visitedSnapshot.tamerName });
        setStatusBanner(`Praise gift sent! +25 Bits & +3 Bond earned.`);
        const gb = await fetchSnapshotGuestbook(visitedSnapshot.uid);
        setVisitedGuestbook(gb);
      }
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Failed to send Praise Gift.');
    } finally {
      setSendingPraise(false);
    }
  };

  const handleClaimGift = async (gift: TamerGuestbookGift) => {
    if (gift.claimed) return;
    setClaimingId(gift.giftId);
    try {
      await claimGuestbookGift(gift.giftId);
      setIncomingGifts((prev) =>
        prev.map((g) => (g.giftId === gift.giftId ? { ...g, claimed: true } : g))
      );
      sound.playHappy();
      triggerHaptic('success');
      onClaimIncomingGift(gift);
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Unable to claim gift.');
    } finally {
      setClaimingId(null);
    }
  };

  const triggerVfx = useCallback(
    (payload: Omit<ActiveBattleVfx, 'id'>) => {
      const id = vfxIdRef.current++;
      setActiveVfx({ ...payload, id });
      window.setTimeout(() => {
        setActiveVfx((cur) => (cur?.id === id ? null : cur));
      }, 650);
    },
    []
  );

  const requestTiming = useCallback((mode: BattleTimingMode, label: string, durationMs = 1250) => {
    return new Promise<'perfect' | 'good' | 'miss'>((resolve) => {
      timingResolverRef.current = resolve;
      setTimingEvent({
        id: timingIdRef.current++,
        mode,
        durationMs,
        label,
      });
    });
  }, []);

  const handleTimingResult = useCallback(
    (mode: BattleTimingMode, quality: 'perfect' | 'good' | 'miss') => {
      setTimingEvent(null);
      if (quality === 'perfect') {
        setPerfectHits((c) => c + 1);
        setComboStreak((c) => c + 1);
      } else if (quality === 'miss') {
        setComboStreak(0);
      }
      const resolver = timingResolverRef.current;
      timingResolverRef.current = null;
      if (resolver) resolver(quality);
      else if (mode === 'strike') {
        pendingActionRef.current = null;
      }
    },
    []
  );

  const startGhostSpar = (target: TamerPublicSnapshot) => {
    if (!species || pet.stage === 'egg') return;
    sound.playButton();
    triggerHaptic('medium');

    const baseStats = getEffectiveBattleStats(pet, species);
    const pMoves = getEquippedBattleMoves(pet, species);
    const pMaxHp = Math.max(50, Math.round(baseStats.maxHp * chipBonuses.hpMult));
    const pFighter: BattleFighter = {
      id: 'player',
      name: pet.nickname || species.name,
      speciesId: species.id,
      stage: pet.stage,
      crest: species.crest,
      element: getSpeciesElementType(species),
      currentHp: pMaxHp,
      maxHp: pMaxHp,
      mp: baseStats.maxMp,
      maxMp: baseStats.maxMp,
      sp: 0,
      atk: Math.round(baseStats.offense * chipBonuses.atkMult),
      def: Math.round(baseStats.defense * chipBonuses.defMult),
      spd: Math.round(baseStats.speed * chipBonuses.spdMult),
      brains: baseStats.brains,
      signatureMove: species.signatureMove,
      equippedMoves: pMoves,
      isPlayer: true,
    };

    const { fighter: gFighter } = buildGhostOpponentFighter(target);
    setSparTarget(target);
    setPlayerFighter(pFighter);
    setEnemyFighter(gFighter);
    setPlayerStatus(createInitialCombatStatus());
    setEnemyStatus(createInitialCombatStatus());
    setComboStreak(0);
    setPerfectHits(0);
    setAssistUses(0);
    setAssistCooldown(0);
    setMiracleUsed(false);
    setSparOutcome('active');
    setIsPlayerTurn(pFighter.spd >= gFighter.spd);
    setAnimating(false);
    setBattleLog([
      `Ghost Spar started against ${target.tamerName}'s ${target.digimonName}!`,
      pFighter.spd >= gFighter.spd ? 'Your speed grants you the opening move!' : 'The Ghost moves first!',
    ]);
    setView('spar');
  };

  const runEnemyTurn = useCallback(
    async (
      curPlayer: BattleFighter,
      curEnemy: BattleFighter,
      curPStatus: CombatStatusState,
      curEStatus: CombatStatusState
    ) => {
      if (curEnemy.currentHp <= 0 || curPlayer.currentHp <= 0) return;
      setAnimating(true);
      await new Promise((r) => setTimeout(r, 420));

      const oppSpecies = DIGIMON_DATABASE[curEnemy.speciesId];
      const aiChoice = chooseSmartAiAction({
        opponent: curEnemy,
        player: curPlayer,
        oppStatus: curEStatus,
        playerStatus: curPStatus,
        oppSpecies,
      });

      let nextEnemy = { ...curEnemy };
      let nextPlayer = { ...curPlayer };
      let nextEStatus = { ...curEStatus };
      let nextPStatus = { ...curPStatus };

      if (aiChoice.kind === 'shield') {
        nextEStatus = { ...nextEStatus, defending: true, charged: false };
        nextEnemy.mp = Math.min(nextEnemy.maxMp || 100, (nextEnemy.mp || 0) + 10);
        setEnemyFighter(nextEnemy);
        setEnemyStatus(nextEStatus);
        setBattleLog((prev) => [`${nextEnemy.name} braced defensively!`, ...prev].slice(0, 8));
      } else if (aiChoice.kind === 'charge') {
        nextEStatus = { ...nextEStatus, charged: true, defending: false };
        nextEnemy.sp = Math.min(100, nextEnemy.sp + 20);
        setEnemyFighter(nextEnemy);
        setEnemyStatus(nextEStatus);
        setBattleLog((prev) => [`${nextEnemy.name} charged its energy!`, ...prev].slice(0, 8));
      } else {
        const isSig = aiChoice.kind === 'signature';
        const isTech = aiChoice.kind === 'technique';
        const move = isTech ? aiChoice.move : null;
        const movePower = isSig
          ? nextEnemy.signatureMove.power
          : move
          ? move.power
          : 28;
        const moveEl = isSig
          ? mapMoveTypeToElement(nextEnemy.signatureMove, oppSpecies)
          : move
          ? move.element
          : getSpeciesElementType(oppSpecies);
        const moveLabel = isSig ? nextEnemy.signatureMove.name : move ? move.name : 'Strike';

        if (isSig) {
          nextEnemy.sp = 0;
        } else if (move && move.mpCost > 0) {
          nextEnemy.mp = Math.max(0, (nextEnemy.mp || 0) - move.mpCost);
        } else {
          nextEnemy.sp = Math.min(100, nextEnemy.sp + 18);
        }

        const guardQuality = await requestTiming('guard', 'GUARD TIMING', 1250);
        const guardScale =
          (guardQuality === 'perfect' ? 0.52 : guardQuality === 'good' ? 0.74 : 1.0) *
          Math.max(0.55, 1 - chipBonuses.shieldBonusPct);

        const result = resolveTacticalAttack({
          attacker: nextEnemy,
          defender: nextPlayer,
          attackerStatus: nextEStatus,
          defenderStatus: nextPStatus,
          movePower,
          moveElement: moveEl,
          isSignature: isSig,
          isTechnique: isTech,
          tacticalEffect: isSig
            ? inferSignatureTacticalEffect(nextEnemy.signatureMove.type)
            : move?.tacticalEffect,
          damageScaleMult: guardScale,
        });

        triggerVfx({
          attacker: 'opponent',
          attackerSpeciesId: nextEnemy.speciesId,
          spec: isSig
            ? classifyAttackVisual(nextEnemy.signatureMove, oppSpecies)
            : move
            ? classifyAttackVisual(move, oppSpecies)
            : getBasicAttackVisual(moveEl, oppSpecies),
          isCrit: result.isCrit,
          isSuperEffective: result.typeMult > 1.05,
          isResisted: result.typeMult < 0.95,
          isSignature: isSig,
          moveName: moveLabel,
        });

        sound.playPunch();
        let newHp = Math.max(0, nextPlayer.currentHp - result.damage);
        let miracleNote = '';
        if (newHp === 0 && chipBonuses.miracleSurvive && !miracleUsed) {
          newHp = Math.max(1, Math.round(nextPlayer.maxHp * 0.2));
          setMiracleUsed(true);
          miracleNote = ' [Miracle Chip saved you!]';
        }
        nextPlayer = {
          ...nextPlayer,
          currentHp: newHp,
          sp: Math.min(100, nextPlayer.sp + 20),
        };
        nextEnemy = {
          ...nextEnemy,
          currentHp: Math.max(1, nextEnemy.currentHp - result.recoilDamage),
        };
        nextEStatus = result.nextAttackerStatus;
        nextPStatus = { ...result.nextDefenderStatus, defending: false };

        setPlayerFighter(nextPlayer);
        setEnemyFighter(nextEnemy);
        setPlayerStatus(nextPStatus);
        setEnemyStatus(nextEStatus);

        setBattleLog((prev) =>
          [
            `${nextEnemy.name} used ${moveLabel} for ${result.damage} dmg (${guardQuality.toUpperCase()} guard)${miracleNote}`,
            ...prev,
          ].slice(0, 8)
        );

        if (nextPlayer.currentHp <= 0) {
          setSparOutcome('lost');
          setAnimating(false);
          sound.playFaint();
          return;
        }
      }

      const tickedP = tickEndOfTurnStatuses(nextPlayer, nextPStatus);
      const tickedE = tickEndOfTurnStatuses(nextEnemy, nextEStatus);
      nextPlayer = {
        ...nextPlayer,
        currentHp: Math.max(1, nextPlayer.currentHp - tickedP.totalDotDamage),
      };
      nextEnemy = {
        ...nextEnemy,
        currentHp: Math.max(0, nextEnemy.currentHp - tickedE.totalDotDamage),
      };
      setPlayerFighter(nextPlayer);
      setPlayerStatus(tickedP.nextStatus);
      setEnemyFighter(nextEnemy);
      setEnemyStatus(tickedE.nextStatus);
      setAssistCooldown((c) => Math.max(0, c - 1));

      if (nextEnemy.currentHp <= 0) {
        setSparOutcome('won');
        setAnimating(false);
        sound.playVictory();
        triggerHaptic('success');
        if (sparTarget) {
          onGhostWin({
            opponentName: sparTarget.tamerName,
            opponentSpeciesId: sparTarget.speciesId,
            bitsEarned: 65,
            battleExpEarned: 25,
            perfectHits,
            assistUses,
            winElement: nextPlayer.element,
          });
        }
        return;
      }

      setAnimating(false);
      setIsPlayerTurn(true);
    },
    [
      assistUses,
      chipBonuses.miracleSurvive,
      chipBonuses.shieldBonusPct,
      miracleUsed,
      onGhostWin,
      perfectHits,
      requestTiming,
      sparTarget,
      triggerVfx,
    ]
  );

  // Trigger enemy opening turn if Ghost is faster
  useEffect(() => {
    if (
      view === 'spar' &&
      sparOutcome === 'active' &&
      !isPlayerTurn &&
      !animating &&
      playerFighter &&
      enemyFighter &&
      battleLog.length === 2
    ) {
      void runEnemyTurn(playerFighter, enemyFighter, playerStatus, enemyStatus);
    }
  }, [
    view,
    sparOutcome,
    isPlayerTurn,
    animating,
    playerFighter,
    enemyFighter,
    battleLog.length,
    playerStatus,
    enemyStatus,
    runEnemyTurn,
  ]);

  const handlePlayerAttack = async (move: BattleMove | null, isSignature = false) => {
    if (!playerFighter || !enemyFighter || animating || !isPlayerTurn || sparOutcome !== 'active') return;
    setAnimating(true);

    const strikeQuality = await requestTiming('strike', isSignature ? 'OVERDRIVE STRIKE' : 'STRIKE TIMING', 1200);
    let nextPlayer = { ...playerFighter };
    let nextEnemy = { ...enemyFighter };
    let nextPStatus = { ...playerStatus, defending: false };
    let nextEStatus = { ...enemyStatus };

    if (isSignature) {
      nextPlayer.sp = 0;
    } else if (move && move.mpCost > 0) {
      nextPlayer.mp = Math.max(0, (nextPlayer.mp || 0) - move.mpCost);
    } else {
      nextPlayer.sp = Math.min(100, nextPlayer.sp + 25 + chipBonuses.strikeSpBonus);
    }

    const movePower = isSignature
      ? nextPlayer.signatureMove.power
      : move
      ? move.power
      : 28;
    const moveEl = isSignature
      ? mapMoveTypeToElement(nextPlayer.signatureMove, species)
      : move
      ? move.element
      : getSpeciesElementType(species);
    const moveLabel = isSignature ? nextPlayer.signatureMove.name : move ? move.name : 'Strike';
    const timingMult =
      strikeQuality === 'perfect'
        ? 1.28 + chipBonuses.perfectTimingBonus
        : strikeQuality === 'good'
        ? 1.08
        : 0.92;

    const res = resolveTacticalAttack({
      attacker: nextPlayer,
      defender: nextEnemy,
      attackerStatus: nextPStatus,
      defenderStatus: nextEStatus,
      movePower,
      moveElement: moveEl,
      isSignature,
      isTechnique: Boolean(move) && !isSignature,
      tacticalEffect: isSignature
        ? inferSignatureTacticalEffect(nextPlayer.signatureMove.type)
        : move?.tacticalEffect,
      bonusCritChance: chipBonuses.critChanceBonus,
      timingDamageMult: timingMult,
    });

    let dealtDmg = res.damage;
    if (res.isCrit && chipBonuses.critDamageBonus > 0) {
      dealtDmg = Math.round(dealtDmg * (1 + chipBonuses.critDamageBonus));
    }
    if (res.typeMult > 1.05 && chipBonuses.superEffectiveBonus > 0) {
      dealtDmg = Math.round(dealtDmg * (1 + chipBonuses.superEffectiveBonus));
    }

    const healFromLifesteal =
      chipBonuses.lifestealPct > 0 ? Math.round(dealtDmg * chipBonuses.lifestealPct) : 0;

    nextPlayer.currentHp = Math.max(
      1,
      Math.min(nextPlayer.maxHp, nextPlayer.currentHp + healFromLifesteal + res.drainHeal - res.recoilDamage)
    );
    nextEnemy.currentHp = Math.max(0, nextEnemy.currentHp - dealtDmg);
    nextEnemy.sp = Math.min(100, nextEnemy.sp + 22);
    nextPStatus = res.nextAttackerStatus;
    nextEStatus = { ...res.nextDefenderStatus, defending: false };
    if (chipBonuses.statusChancePct > 0 && nextEStatus.burnTurns <= 0 && Math.random() < chipBonuses.statusChancePct) {
      nextEStatus.burnTurns = 2;
    }

    triggerVfx({
      attacker: 'player',
      attackerSpeciesId: nextPlayer.speciesId,
      spec: isSignature
        ? classifyAttackVisual(nextPlayer.signatureMove, species)
        : move
        ? classifyAttackVisual(move, species)
        : getBasicAttackVisual(moveEl, species),
      isCrit: res.isCrit,
      isSuperEffective: res.typeMult > 1.05,
      isResisted: res.typeMult < 0.95,
      isSignature,
      moveName: moveLabel,
    });

    sound.playBlast();
    triggerHaptic(strikeQuality === 'perfect' ? 'heavy' : 'light');

    setPlayerFighter(nextPlayer);
    setEnemyFighter(nextEnemy);
    setPlayerStatus(nextPStatus);
    setEnemyStatus(nextEStatus);

    setBattleLog((prev) =>
      [
        `You used ${moveLabel} (${strikeQuality.toUpperCase()}) for ${dealtDmg} dmg${
          res.isCrit ? ' CRIT!' : ''
        }`,
        ...prev,
      ].slice(0, 8)
    );

    if (nextEnemy.currentHp <= 0) {
      setSparOutcome('won');
      setAnimating(false);
      sound.playVictory();
      triggerHaptic('success');
      if (sparTarget) {
        onGhostWin({
          opponentName: sparTarget.tamerName,
          opponentSpeciesId: sparTarget.speciesId,
          bitsEarned: 65,
          battleExpEarned: 25,
          perfectHits,
          assistUses,
          winElement: nextPlayer.element,
        });
      }
      return;
    }

    setIsPlayerTurn(false);
    await runEnemyTurn(nextPlayer, nextEnemy, nextPStatus, nextEStatus);
  };

  const handlePlayerDefend = async () => {
    if (!playerFighter || !enemyFighter || animating || !isPlayerTurn || sparOutcome !== 'active') return;
    setAnimating(true);
    const nextPlayer = {
      ...playerFighter,
      mp: Math.min(playerFighter.maxMp || 100, (playerFighter.mp || 0) + 12 + chipBonuses.shieldMpGain),
    };
    const nextPStatus: CombatStatusState = { ...playerStatus, defending: true, charged: false };
    setPlayerFighter(nextPlayer);
    setPlayerStatus(nextPStatus);
    setBattleLog((prev) => [`You raised your guard (+MP recovered)!`, ...prev].slice(0, 8));
    sound.playButton();
    setIsPlayerTurn(false);
    await runEnemyTurn(nextPlayer, enemyFighter, nextPStatus, enemyStatus);
  };

  const handleTagAssist = async () => {
    if (
      !assistSpecies ||
      assistCooldown > 0 ||
      !playerFighter ||
      !enemyFighter ||
      animating ||
      !isPlayerTurn ||
      sparOutcome !== 'active'
    ) {
      return;
    }
    setAnimating(true);
    setAssistUses((c) => c + 1);
    setAssistCooldown(3);

    const assistOutcome = resolveAssistStrike({
      assistSpecies,
      playerFighter,
      opponentFighter: enemyFighter,
      playerStatus,
      opponentStatus: enemyStatus,
    });

    const nextEnemy = {
      ...enemyFighter,
      currentHp: Math.max(0, enemyFighter.currentHp - assistOutcome.damage),
    };
    const nextPlayer = {
      ...playerFighter,
      currentHp: Math.min(playerFighter.maxHp, playerFighter.currentHp + assistOutcome.healHp),
      mp: Math.min(playerFighter.maxMp || 100, (playerFighter.mp || 0) + assistOutcome.restoreMp),
      sp: Math.min(100, playerFighter.sp + assistOutcome.restoreSp),
    };

    triggerVfx({
      attacker: 'player',
      attackerSpeciesId: assistSpecies.id,
      spec: classifyAttackVisual(assistSpecies.signatureMove, assistSpecies),
      isSignature: true,
      moveName: `${assistSpecies.name} Assist`,
    });

    sound.playBlast();
    setPlayerFighter(nextPlayer);
    setEnemyFighter(nextEnemy);
    setPlayerStatus(assistOutcome.nextPlayerStatus);
    setEnemyStatus(assistOutcome.nextOpponentStatus);
    setBattleLog((prev) =>
      [`Tag Assist: ${assistSpecies.name} dealt ${assistOutcome.damage} DMG! (${assistOutcome.bonusLabel})`, ...prev].slice(0, 8)
    );

    if (nextEnemy.currentHp <= 0) {
      setSparOutcome('won');
      setAnimating(false);
      sound.playVictory();
      triggerHaptic('success');
      if (sparTarget) {
        onGhostWin({
          opponentName: sparTarget.tamerName,
          opponentSpeciesId: sparTarget.speciesId,
          bitsEarned: 65,
          battleExpEarned: 25,
          perfectHits,
          assistUses: assistUses + 1,
          winElement: nextPlayer.element,
        });
      }
      return;
    }

    setIsPlayerTurn(false);
    await runEnemyTurn(nextPlayer, nextEnemy, assistOutcome.nextPlayerStatus, assistOutcome.nextOpponentStatus);
  };

  if (!isOpen) return null;

  const filteredDirectory = directory.filter((row) => {
    const q = searchCode.trim().toUpperCase();
    if (!q) return true;
    return (
      row.tamerCode.toUpperCase().includes(q) ||
      row.tamerName.toUpperCase().includes(q) ||
      row.digimonName.toUpperCase().includes(q)
    );
  });

  const unclaimedCount = incomingGifts.filter((g) => !g.claimed).length;

  const visitedTheme =
    ROOM_THEMES.find((t) => t.id === visitedSnapshot?.roomTheme) || ROOM_THEMES[0];
  const visitedWeatherSpec = getRoomWeatherSpec(visitedSnapshot?.roomWeather);
  const visitedSpecies = visitedSnapshot ? DIGIMON_DATABASE[visitedSnapshot.speciesId] : undefined;

  return (
    <div className="dv-modal-backdrop fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4">
      <div data-dv-accent="indigo" className="dv-modal-card w-full max-w-3xl max-h-[92vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="dv-modal-header px-4 py-3 border-b border-slate-800 bg-slate-900/95 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (view !== 'directory') {
                  setView('directory');
                  return;
                }
                goBack(onClose);
              }}
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white shrink-0 cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black tracking-wide uppercase truncate">
                Tamer Plaza
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Visit Digi-Rooms, send daily praise gifts & spar partner Ghosts
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="dv-modal-close w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0"
            aria-label="Close Tamer Plaza"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Strip */}
        {view !== 'spar' && (
          <div className="px-4 py-2 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setView('directory')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition ${
                  view === 'directory' || view === 'room'
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Plaza Directory
              </button>
              <button
                onClick={() => {
                  setView('inbox');
                  void loadInbox();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition ${
                  view === 'inbox'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Gift className="w-3.5 h-3.5" />
                Gift Inbox{unclaimedCount > 0 ? ` (${unclaimedCount})` : ''}
              </button>
            </div>

            {canUseOnlinePlaza && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyCode}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono font-bold text-cyan-300 flex items-center gap-1.5 whitespace-nowrap"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  Code: {myTamerCode}
                </button>
                <button
                  onClick={handleSyncShowcase}
                  disabled={syncingShowcase || !species || pet.stage === 'egg'}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {syncingShowcase ? 'Syncing...' : 'Sync My Room'}
                </button>
              </div>
            )}
          </div>
        )}

        {statusBanner && (
          <div className="mx-4 mt-2.5 px-3 py-2 rounded-xl bg-sky-500/15 border border-sky-400/40 text-xs font-semibold text-sky-200">
            {statusBanner}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!canUseOnlinePlaza ? (
            <div className="rounded-2xl bg-slate-800/70 border border-slate-700 p-6 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center">
                <Lock className="w-6 h-6 text-amber-300" />
              </div>
              <h3 className="text-base font-black text-white">Sign In Required for Online Plaza</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Sign in with Google inside Settings / Cloud Save to publish your room showcase, look up Tamers by code, exchange daily Bit gifts, and spar Ghost builds.
              </p>
            </div>
          ) : view === 'directory' ? (
            <>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchCode}
                    onChange={(e) => setSearchCode(e.target.value)}
                    placeholder="Filter by 6-char Tamer Code, Tamer name, or Partner..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                </div>
                <button
                  onClick={() => void loadDirectory()}
                  disabled={loadingDir}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingDir ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              {loadingDir ? (
                <div className="py-12 text-center text-xs text-slate-400">Loading Tamer Plaza...</div>
              ) : filteredDirectory.length === 0 ? (
                <div className="rounded-2xl bg-slate-800/50 border border-slate-800 p-8 text-center space-y-2">
                  <p className="text-sm font-bold text-slate-200">No Tamer Showcases Found</p>
                  <p className="text-xs text-slate-400">
                    Click Sync My Room above to publish your room and be the first showcase online!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredDirectory.map((snap) => {
                    const snapSpecies = DIGIMON_DATABASE[snap.speciesId];
                    const isSelf = snap.uid === authUser?.uid;
                    const theme = ROOM_THEMES.find((t) => t.id === snap.roomTheme) || ROOM_THEMES[0];
                    return (
                      <div
                        key={snap.uid}
                        className="rounded-2xl bg-slate-800/70 border border-slate-700/80 p-3 flex flex-col gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-16 h-16 rounded-xl bg-gradient-to-b ${theme.skyColor} border border-white/15 flex items-center justify-center shrink-0 overflow-hidden`}>
                            {snapSpecies && (
                              <DigimonSprite species={snapSpecies} action="happy" scale={1.0} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-black text-white truncate">
                                {snap.tamerName}
                                {isSelf ? ' (You)' : ''}
                              </span>
                              <span className="text-[10px] font-mono text-cyan-300 shrink-0">
                                #{snap.tamerCode}
                              </span>
                            </div>
                            <div className="text-[11px] font-semibold text-amber-300 truncate">
                              {snap.tamerTitle || 'Rookie Tamer'}
                            </div>
                            <div className="text-[11px] text-slate-300 truncate mt-0.5">
                              {snap.digimonName} · {snap.stage.toUpperCase()}
                            </div>
                            <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-1 tabular-nums">
                              <span className="flex items-center gap-1">
                                <Trophy className="w-3 h-3 text-amber-400" />
                                Spire F{snap.bestSpireFloor || 0}
                              </span>
                              <span className="truncate">{theme.name}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => void handleOpenRoom(snap)}
                            className="flex-1 py-2 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                          >
                            <Home className="w-3.5 h-3.5" />
                            Visit Room
                          </button>
                          {!isSelf && species && pet.stage !== 'egg' && (
                            <button
                              onClick={() => startGhostSpar(snap)}
                              className="flex-1 py-2 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                            >
                              <Swords className="w-3.5 h-3.5" />
                              Ghost Spar
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : view === 'inbox' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-wide text-amber-200">
                  Incoming Room Praise Gifts
                </h3>
                <button
                  onClick={() => void loadInbox()}
                  className="text-xs font-bold text-slate-300 hover:text-white flex items-center gap-1"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingInbox ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
              {incomingGifts.length === 0 ? (
                <div className="rounded-2xl bg-slate-800/50 border border-slate-800 p-8 text-center text-xs text-slate-400">
                  No guestbook gifts yet. Sync your Digi-Room in the Plaza so friends can visit and leave Bit gifts!
                </div>
              ) : (
                <div className="space-y-2.5">
                  {incomingGifts.map((gift) => {
                    const senderSp = DIGIMON_DATABASE[gift.senderSpeciesId];
                    return (
                      <div
                        key={gift.giftId}
                        className="rounded-xl bg-slate-800/75 border border-slate-700 p-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                            {senderSp && (
                              <DigimonSprite species={senderSp} action="idle" scale={0.78} />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {gift.senderName} <span className="text-slate-400 font-normal">· {gift.dateKey}</span>
                            </div>
                            <p className="text-xs text-slate-300 truncate">“{gift.note}”</p>
                          </div>
                        </div>

                        {gift.claimed ? (
                          <span className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-slate-500 text-[11px] font-bold whitespace-nowrap">
                            Claimed
                          </span>
                        ) : (
                          <button
                            onClick={() => void handleClaimGift(gift)}
                            disabled={claimingId === gift.giftId}
                            className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black whitespace-nowrap"
                          >
                            {claimingId === gift.giftId ? 'Claiming...' : `Claim +${gift.bitsAmount} Bits`}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : view === 'room' && visitedSnapshot ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <button
                  onClick={() => setView('directory')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Plaza
                </button>
                {visitedSnapshot.uid !== authUser?.uid && species && pet.stage !== 'egg' && (
                  <button
                    onClick={() => startGhostSpar(visitedSnapshot)}
                    className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    Challenge Ghost Partner
                  </button>
                )}
              </div>

              {/* Room Diorama */}
              <div className="relative h-64 sm:h-72 rounded-2xl overflow-hidden border border-slate-700 shadow-inner bg-slate-950">
                <div className={`absolute inset-x-0 top-0 h-[62%] bg-gradient-to-b ${visitedTheme.skyColor}`} />
                <div className={`absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-b ${visitedTheme.floorColor}`} />
                {getRoomHdBackground(visitedTheme.id) ? (
                  <>
                    <img
                      src={getRoomHdBackground(visitedTheme.id)}
                      alt={visitedTheme.name}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover object-bottom pointer-events-none"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/15 pointer-events-none" />
                  </>
                ) : (
                  <>
                    <div className="absolute top-3 left-4 opacity-90 pointer-events-none">
                      {visitedSnapshot.roomTheme === 'starlit-island' ? (
                        <PixelMoon className="w-9 h-9" />
                      ) : (
                        <PixelSun className="w-11 h-11" />
                      )}
                    </div>
                    <div className="absolute top-5 right-8 opacity-80 pointer-events-none">
                      <PixelCloud className="w-14 h-5" />
                    </div>
                  </>
                )}

                {/* Host Badge */}
                <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-xl bg-slate-950/75 border border-white/15 text-center backdrop-blur-sm z-20">
                  <div className="text-xs font-black text-white whitespace-nowrap">
                    {visitedSnapshot.tamerName}’s Room · #{visitedSnapshot.tamerCode}
                  </div>
                  <div className="text-[10px] text-amber-300">
                    {visitedWeatherSpec.icon} {visitedWeatherSpec.label} · Spire Floor {visitedSnapshot.bestSpireFloor || 0}
                  </div>
                </div>

                {/* Placed Furniture Preview */}
                {(visitedSnapshot.furniturePreview || []).map((item, idx) => {
                  const catalogItem = FURNITURE_SHOP.find((f) => f.id === item.furnitureId);
                  return (
                    <div
                      key={`${item.furnitureId}-${idx}`}
                      className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                      style={{
                        left: `${Math.max(10, Math.min(90, item.x))}%`,
                        top: `${Math.max(58, Math.min(90, item.y))}%`,
                        zIndex: 10 + Math.round(item.y * 0.2),
                      }}
                      title={catalogItem?.name || item.furnitureId}
                    >
                      <PixelFurnitureSprite furnitureId={item.furnitureId} className="w-12 h-12" />
                    </div>
                  );
                })}

                {/* Host Partner Sprite */}
                {visitedSpecies && (
                  <div className="absolute left-1/2 top-[68%] -translate-x-1/2 -translate-y-1/2 z-30">
                    <DigimonSprite species={visitedSpecies} action="happy" scale={1.75} />
                  </div>
                )}
              </div>

              {/* Praise & Guestbook */}
              <div className="rounded-2xl bg-slate-800/70 border border-slate-700 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-rose-400" />
                    Room Guestbook
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    Host gets +40 Bits · You get +25 Bits & +3 Bond
                  </span>
                </div>

                {visitedSnapshot.uid !== authUser?.uid && (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={100}
                      value={praiseNote}
                      onChange={(e) => setPraiseNote(e.target.value)}
                      placeholder="Leave a friendly note..."
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                    />
                    <button
                      onClick={() => void handleSendPraise()}
                      disabled={sendingPraise}
                      className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {sendingPraise ? 'Sending...' : 'Send Praise Gift'}
                    </button>
                  </div>
                )}

                {loadingRoomGb ? (
                  <div className="text-xs text-slate-400 py-2">Loading guestbook...</div>
                ) : visitedGuestbook.length === 0 ? (
                  <div className="text-xs text-slate-400 py-2">No guestbook notes left here yet.</div>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {visitedGuestbook.map((gb) => (
                      <div
                        key={gb.giftId}
                        className="px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-bold text-slate-200 truncate">{gb.senderName}</span>
                        <span className="text-slate-300 truncate flex-1">“{gb.note}”</span>
                        <span className="text-[10px] text-slate-500 shrink-0">{gb.dateKey}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : view === 'spar' && playerFighter && enemyFighter ? (
            <div className="space-y-3">
              {/* Arena Card */}
              <div className="relative rounded-2xl bg-gradient-to-b from-slate-950 via-indigo-950/80 to-slate-900 border border-slate-700 p-4 overflow-hidden min-h-[250px] flex flex-col justify-between">
                <BattleAttackVfx activeVfx={activeVfx} />

                <div className="grid grid-cols-2 gap-3 relative z-10">
                  {/* Player Fighter */}
                  <div className="rounded-xl bg-slate-900/80 border border-emerald-500/30 p-2.5">
                    <div className="flex items-center justify-between text-xs font-black text-emerald-300">
                      <span className="truncate">{playerFighter.name}</span>
                      <span className="tabular-nums">
                        {playerFighter.currentHp}/{playerFighter.maxHp}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-950 overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-emerald-400 transition-all"
                        style={{
                          width: `${Math.max(0, (playerFighter.currentHp / playerFighter.maxHp) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1 tabular-nums">
                      <span>MP {playerFighter.mp}/{playerFighter.maxMp}</span>
                      <span className="text-amber-300">SP {playerFighter.sp}%</span>
                    </div>
                  </div>

                  {/* Ghost Fighter */}
                  <div className="rounded-xl bg-slate-900/80 border border-rose-500/30 p-2.5">
                    <div className="flex items-center justify-between text-xs font-black text-rose-300">
                      <span className="truncate">{enemyFighter.name}</span>
                      <span className="tabular-nums">
                        {enemyFighter.currentHp}/{enemyFighter.maxHp}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-950 overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-rose-400 transition-all"
                        style={{
                          width: `${Math.max(0, (enemyFighter.currentHp / enemyFighter.maxHp) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1 tabular-nums">
                      <span>MP {enemyFighter.mp}/{enemyFighter.maxMp}</span>
                      <span className="text-amber-300">SP {enemyFighter.sp}%</span>
                    </div>
                  </div>
                </div>

                {/* Sprites Row */}
                <div className="flex items-end justify-around py-4 relative z-10">
                  {species && (
                    <div className="flex flex-col items-center">
                      <DigimonSprite species={species} action="idle" facing="right" scale={1.5} />
                    </div>
                  )}
                  {DIGIMON_DATABASE[enemyFighter.speciesId] && (
                    <div className="flex flex-col items-center opacity-90">
                      <DigimonSprite
                        species={DIGIMON_DATABASE[enemyFighter.speciesId]}
                        action="idle"
                        facing="left"
                        scale={1.5}
                      />
                    </div>
                  )}
                </div>

                {/* Timing Bar */}
                {timingEvent && (
                  <div className="relative z-20 mt-1">
                    <BattleTimingBar
                      event={timingEvent}
                      onResult={handleTimingResult}
                      comboStreak={comboStreak}
                    />
                  </div>
                )}
              </div>

              {/* Outcome Banner or Command Deck */}
              {sparOutcome !== 'active' ? (
                <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-4 text-center space-y-3">
                  <h3
                    className={`text-lg font-black ${
                      sparOutcome === 'won' ? 'text-amber-300' : 'text-slate-200'
                    }`}
                  >
                    {sparOutcome === 'won'
                      ? 'Ghost Defeated! +65 Bits & +25 Battle EXP'
                      : 'Close Spar! Zero Penalty on Friendly Ghost Duels'}
                  </h3>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => sparTarget && startGhostSpar(sparTarget)}
                      className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black"
                    >
                      Rematch Ghost
                    </button>
                    <button
                      onClick={() => setView('directory')}
                      className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold"
                    >
                      Back to Plaza
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    onClick={() => void handlePlayerAttack(null, false)}
                    disabled={!isPlayerTurn || animating}
                    className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-45 whitespace-nowrap"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    Strike
                  </button>
                  <button
                    onClick={() => void handlePlayerDefend()}
                    disabled={!isPlayerTurn || animating}
                    className="py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-45 whitespace-nowrap"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    Guard (+MP)
                  </button>
                  <button
                    onClick={() => void handlePlayerAttack(null, true)}
                    disabled={!isPlayerTurn || animating || playerFighter.sp < 100}
                    className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-45 whitespace-nowrap"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    Overdrive ({playerFighter.sp}%)
                  </button>
                  {assistSpecies ? (
                    <button
                      onClick={() => void handleTagAssist()}
                      disabled={!isPlayerTurn || animating || assistCooldown > 0}
                      className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-45 whitespace-nowrap"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      {assistCooldown > 0
                        ? `Assist (${assistCooldown}t)`
                        : `Assist: ${assistSpecies.name} (${getAssistAttributeBonusLabel(assistSpecies.attribute)})`}
                    </button>
                  ) : (
                    <button
                      onClick={() => setView('directory')}
                      className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold whitespace-nowrap"
                    >
                      Retreat
                    </button>
                  )}
                </div>
              )}

              {/* Techniques Row */}
              {sparOutcome === 'active' && playerFighter.equippedMoves.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {playerFighter.equippedMoves.map((mv) => (
                    <button
                      key={mv.id}
                      onClick={() => void handlePlayerAttack(mv, false)}
                      disabled={!isPlayerTurn || animating || playerFighter.mp < mv.mpCost}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left disabled:opacity-45"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-slate-100">
                        <span className="truncate">{mv.name}</span>
                        <span className="text-sky-300 tabular-nums shrink-0">{mv.mpCost} MP</span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">{mv.description}</div>
                    </button>
                  ))}
                </div>
              )}

              {/* Battle Log */}
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5 space-y-1 max-h-24 overflow-y-auto">
                {battleLog.map((line, i) => (
                  <div key={i} className="text-[11px] text-slate-300">
                    {line}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
