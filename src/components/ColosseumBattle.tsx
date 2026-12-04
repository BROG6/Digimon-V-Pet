import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { PetState, DigimonSpecies, BattleFighter, BattleLogEntry, BattleMove } from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import {
  ATTACK_ELEMENT_META,
  AttackVisualSpec,
  classifyAttackVisual,
  getBasicAttackVisual,
  getEffectiveBattleStats,
  getElementDamageMultiplier,
  getEquippedBattleMoves,
  getRangedVolleyVisual,
  getSpeciesElementType,
  mapMoveTypeToElement,
  rollCriticalHit,
} from '../data/battleTechniques';
import {
  HEAL_ITEM_ORDER,
  HEAL_ITEM_SPECS,
  HealItemTier,
  getEffectivePetCurrentHp,
  getHealAmountForTier,
  getRecoveryStockCount,
} from '../utils/carePacing';
import { DigimonSprite } from './DigimonSprite';
import { BattleAttackVfx, ActiveBattleVfx } from './BattleAttackVfx';
import { preloadBattleVfxSheets } from '../data/vfxSpriteCatalog';
import { PixelRecoveryDiskIcon } from './PixelItemIcons';
import { sound, triggerHaptic } from '../utils/audio';
import { battleSoundLibrary } from '../utils/battleSoundLibrary';
import {
  BATTLE_VOICE_CRIES_CHANGED_EVENT,
  digimonVoice,
  isBattleVoiceCriesEnabled,
  playDigimonBattleCry,
  prewarmDigimonBattleCries,
  toggleBattleVoiceCriesEnabled,
  unlockVoiceAudio,
} from '../utils/digimonVoice';
import { PixelConfettiBurst } from './PixelConfettiBurst';
import {
  Swords,
  Shield,
  Zap,
  Flame,
  HeartPulse,
  X,
  Trophy,
  Compass,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface ColosseumBattleProps {
  pet: PetState;
  species?: DigimonSpecies;
  isOpen: boolean;
  onClose: () => void;
  onBattleEnd: (
    won: boolean,
    coinsReward: number,
    dpReward: number,
    opponentInfo?: { name: string; speciesId?: string },
    remainingHp?: number
  ) => void;
  onSyncHp?: (remainingHp: number) => void;
  onUseRecoveryItem?: (tier: HealItemTier) => boolean;
  onOpenAdventure?: () => void;
}

type ColosseumArenaId =
  | 'cyber-dome'
  | 'colosseum-ruins'
  | 'crimson-arena'
  | 'grand-prix'
  | 'wooden-dojo'
  | 'gallery-colosseum';

interface ColosseumArenaTheme {
  id: ColosseumArenaId;
  name: string;
  imagePath: string;
  skyGradient: string;
  borderClass: string;
  accentLineColor: string;
}

const COLOSSEUM_ARENAS: ColosseumArenaTheme[] = [
  {
    id: 'cyber-dome',
    name: 'Cyber Octagon',
    imagePath: '/assets/backgrounds/arena/cyber-dome.webp',
    skyGradient: 'from-indigo-950 via-slate-900 to-slate-950',
    borderClass: 'border-cyan-400/45',
    accentLineColor: 'rgba(34, 211, 238, 0.28)',
  },
  {
    id: 'colosseum-ruins',
    name: 'Stone Colosseum',
    imagePath: '/assets/backgrounds/arena/colosseum-ruins.webp',
    skyGradient: 'from-stone-950 via-amber-950/70 to-slate-950',
    borderClass: 'border-amber-400/45',
    accentLineColor: 'rgba(251, 191, 36, 0.26)',
  },
  {
    id: 'crimson-arena',
    name: 'Crimson Hex Dome',
    imagePath: '/assets/backgrounds/arena/crimson-arena.webp',
    skyGradient: 'from-rose-950 via-red-950/80 to-slate-950',
    borderClass: 'border-rose-500/45',
    accentLineColor: 'rgba(244, 63, 94, 0.28)',
  },
  {
    id: 'grand-prix',
    name: 'D-1 Grand Prix',
    imagePath: '/assets/backgrounds/arena/grand-prix.webp',
    skyGradient: 'from-indigo-950 via-purple-950/80 to-slate-950',
    borderClass: 'border-indigo-400/45',
    accentLineColor: 'rgba(129, 140, 248, 0.28)',
  },
  {
    id: 'wooden-dojo',
    name: 'Wooden Martial Stage',
    imagePath: '/assets/backgrounds/arena/wooden-dojo.webp',
    skyGradient: 'from-stone-950 via-amber-950/60 to-slate-950',
    borderClass: 'border-orange-400/45',
    accentLineColor: 'rgba(251, 146, 60, 0.26)',
  },
  {
    id: 'gallery-colosseum',
    name: 'Grand Hall Arena',
    imagePath: '/assets/backgrounds/arena/gallery-colosseum.webp',
    skyGradient: 'from-slate-900 via-amber-950/65 to-slate-950',
    borderClass: 'border-emerald-400/40',
    accentLineColor: 'rgba(52, 211, 153, 0.25)',
  },
];

const ColosseumBackdropArt: React.FC<{ arena: ColosseumArenaTheme }> = ({ arena }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [arena.imagePath]);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {!imgFailed && (
        <img
          src={arena.imagePath}
          alt={arena.name}
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      )}

      {/* Readability Scrim over Arena Backdrop */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/55 via-slate-950/15 to-slate-950/65" />

      {/* Subtle Arena Ring Highlight */}
      <div
        className="absolute left-1/2 bottom-3 -translate-x-1/2 w-[82%] h-9 rounded-full border opacity-35"
        style={{ borderColor: arena.accentLineColor }}
      />
    </div>
  );
};

export const ColosseumBattle: React.FC<ColosseumBattleProps> = ({
  pet,
  species,
  isOpen,
  onClose,
  onBattleEnd,
  onSyncHp,
  onUseRecoveryItem,
  onOpenAdventure,
}) => {
  const [matchState, setMatchState] = useState<'lobby' | 'matching' | 'battling' | 'victory' | 'defeat'>('lobby');
  const [roomCode, setRoomCode] = useState<string>('');
  const [selectedArenaChoice, setSelectedArenaChoice] = useState<ColosseumArenaId | 'random'>('random');
  const [arenaTheme, setArenaTheme] = useState<ColosseumArenaTheme>(COLOSSEUM_ARENAS[0]);
  const [playerFighter, setPlayerFighter] = useState<BattleFighter | null>(null);
  const [opponentFighter, setOpponentFighter] = useState<BattleFighter | null>(null);
  const [battleLogs, setBattleLogs] = useState<BattleLogEntry[]>([]);
  const [isPlayerTurn, setIsPlayerTurn] = useState<boolean>(true);
  const [playerActionAnim, setPlayerActionAnim] = useState<'idle' | 'attack' | 'attack_melee' | 'attack_ranged' | 'happy' | 'sick'>('idle');
  const [opponentActionAnim, setOpponentActionAnim] = useState<'idle' | 'attack' | 'attack_melee' | 'attack_ranged' | 'happy' | 'sick'>('idle');
  const [isDefending, setIsDefending] = useState<boolean>(false);
  const [isCharged, setIsCharged] = useState<boolean>(false);

  const [playerEffect, setPlayerEffect] = useState<'none' | 'lunge' | 'melee_rush' | 'ranged_cast' | 'hit' | 'shield' | 'charge'>('none');
  const [opponentEffect, setOpponentEffect] = useState<'none' | 'lunge' | 'melee_rush' | 'ranged_cast' | 'hit'>('none');
  const [activeVfx, setActiveVfx] = useState<ActiveBattleVfx | null>(null);
  const [arenaShake, setArenaShake] = useState<boolean>(false);
  const [damagePopups, setDamagePopups] = useState<{ id: number; target: 'player' | 'opponent'; text: string; color: string }[]>([]);
  const [battleVoiceEnabled, setBattleVoiceEnabled] = useState<boolean>(() => isBattleVoiceCriesEnabled());

  const prevPlayerHpRef = useRef<number>(0);
  const prevOpponentHpRef = useRef<number>(0);
  const playerCriticalSpokenRef = useRef<boolean>(false);
  const opponentCriticalSpokenRef = useRef<boolean>(false);
  const criticalCryTimerRef = useRef<number | null>(null);
  const playerActionReadyAtRef = useRef<number>(0);
  const opponentTurnLockRef = useRef<boolean>(false);
  const latestBattleRef = useRef<{
    playerFighter: BattleFighter | null;
    opponentFighter: BattleFighter | null;
    isDefending: boolean;
  }>({ playerFighter: null, opponentFighter: null, isDefending: false });
  latestBattleRef.current = { playerFighter, opponentFighter, isDefending };

  const effectiveStats = getEffectiveBattleStats(pet, species);
  const persistentMaxHp = effectiveStats.maxHp;
  const persistentCurrentHp = getEffectivePetCurrentHp(pet, persistentMaxHp);

  const clearPendingCriticalCry = () => {
    if (criticalCryTimerRef.current !== null) {
      window.clearTimeout(criticalCryTimerRef.current);
      criticalCryTimerRef.current = null;
    }
  };

  const scheduleCriticalCryWhenQuiet = (
    opts: Parameters<typeof playDigimonBattleCry>[0]
  ) => {
    clearPendingCriticalCry();
    const startedWaitAt = Date.now();
    const attempt = () => {
      if (digimonVoice.isSpeaking() && Date.now() - startedWaitAt < 1800) {
        criticalCryTimerRef.current = window.setTimeout(attempt, 150);
        return;
      }
      criticalCryTimerRef.current = window.setTimeout(() => {
        criticalCryTimerRef.current = null;
        playDigimonBattleCry(opts);
      }, 180);
    };
    criticalCryTimerRef.current = window.setTimeout(attempt, 180);
  };

  useEffect(() => {
    const syncVoicePref = () => setBattleVoiceEnabled(isBattleVoiceCriesEnabled());
    window.addEventListener(BATTLE_VOICE_CRIES_CHANGED_EVENT, syncVoicePref);
    return () => {
      window.removeEventListener(BATTLE_VOICE_CRIES_CHANGED_EVENT, syncVoicePref);
      clearPendingCriticalCry();
      digimonVoice.stopSpeaking();
    };
  }, []);

  const triggerAttackVfx = (
    attacker: 'player' | 'opponent',
    spec: AttackVisualSpec,
    opts?: {
      attackerSpeciesId?: string;
      isCrit?: boolean;
      isSuperEffective?: boolean;
      isResisted?: boolean;
      isSignature?: boolean;
      moveName?: string;
    }
  ) => {
    const resolvedSpeciesId =
      opts?.attackerSpeciesId ??
      (attacker === 'player' ? playerFighter?.speciesId : opponentFighter?.speciesId);
    setActiveVfx({
      id: Date.now() + Math.random(),
      attacker,
      attackerSpeciesId: resolvedSpeciesId,
      spec,
      isCrit: opts?.isCrit,
      isSuperEffective: opts?.isSuperEffective,
      isResisted: opts?.isResisted,
      isSignature: opts?.isSignature,
      moveName: opts?.moveName,
    });
  };

  const showDamagePopup = (target: 'player' | 'opponent', text: string, color: string) => {
    const id = Date.now() + Math.random();
    setDamagePopups((prev) => [...prev, { id, target, text, color }]);
    setTimeout(() => {
      setDamagePopups((prev) => prev.filter((p) => p.id !== id));
    }, 1400);
  };

  const triggerArenaShake = () => {
    setArenaShake(true);
    setTimeout(() => setArenaShake(false), 560);
  };

  useEffect(() => {
    if (isOpen) {
      clearPendingCriticalCry();
      digimonVoice.stopSpeaking();
      opponentTurnLockRef.current = false;
      playerActionReadyAtRef.current = 0;
      setMatchState('lobby');
      setPlayerFighter(null);
      setOpponentFighter(null);
      setBattleLogs([]);
      setIsPlayerTurn(true);
      setIsDefending(false);
      setIsCharged(false);
      setPlayerActionAnim('idle');
      setOpponentActionAnim('idle');
      setPlayerEffect('none');
      setOpponentEffect('none');
      setActiveVfx(null);
      setArenaShake(false);
      setDamagePopups([]);
      playerCriticalSpokenRef.current = false;
      opponentCriticalSpokenRef.current = false;
      if (species?.id) {
        preloadBattleVfxSheets([species.id]);
        const equippedMoves = getEquippedBattleMoves(pet, species);
        prewarmDigimonBattleCries({
          speciesId: species.id,
          stage: pet.stage,
          species,
          moveName: species.signatureMove.name,
          equippedMoveNames: equippedMoves.map((m) => m.name),
          basicAttackName: 'Strike',
        });
      }
    } else {
      clearPendingCriticalCry();
      opponentTurnLockRef.current = false;
      digimonVoice.stopSpeaking();
    }
  }, [isOpen]);

  const setupFighters = (oppSpeciesId?: string) => {
    if (!species) return;

    const stats = getEffectiveBattleStats(pet, species);
    const startingHp = Math.max(1, getEffectivePetCurrentHp(pet, stats.maxHp));
    const equippedMoves = getEquippedBattleMoves(pet, species);
    const playerEl = getSpeciesElementType(species);

    const player: BattleFighter = {
      id: 'player-fighter',
      name: pet.nickname || species.name,
      speciesId: species.id,
      stage: pet.stage,
      crest: species.crest || 'courage',
      element: playerEl,
      currentHp: startingHp,
      maxHp: stats.maxHp,
      mp: stats.maxMp,
      maxMp: stats.maxMp,
      sp: 0,
      atk: stats.offense,
      def: stats.defense,
      spd: stats.speed,
      brains: stats.brains,
      signatureMove: species.signatureMove,
      equippedMoves,
      isPlayer: true,
    };

    // Match evenly against same-stage rival with approachable difficulty scaling
    const opponentKeys = Object.keys(DIGIMON_DATABASE).filter(
      (k) => DIGIMON_DATABASE[k].stage === pet.stage && k !== species.id
    );
    const oppId =
      oppSpeciesId ||
      (opponentKeys.length > 0 ? opponentKeys[Math.floor(Math.random() * opponentKeys.length)] : 'agumon');
    const oppSpecies = DIGIMON_DATABASE[oppId] || DIGIMON_DATABASE['agumon'];
    const oppEl = getSpeciesElementType(oppSpecies);

    const stageFactor = pet.stage === 'fresh' || pet.stage === 'in-training' ? 0.84 : 0.94;
    const hpVariance = stageFactor + Math.random() * 0.1;
    const oppHp = Math.max(Math.round(oppSpecies.baseHp * 0.85), Math.round(stats.maxHp * hpVariance));
    const oppAtk = Math.round(Math.max(oppSpecies.baseAtk * 0.85, stats.offense * 0.78));
    const oppDef = Math.round(Math.max(oppSpecies.baseDef * 0.72, stats.defense * 0.66));
    const scaledSigPower = Math.round(
      Math.max(oppSpecies.signatureMove.power * 0.82, species.signatureMove.power * 0.76)
    );

    const opponent: BattleFighter = {
      id: 'opponent-fighter',
      name: oppSpecies.name,
      speciesId: oppSpecies.id,
      stage: oppSpecies.stage,
      crest: oppSpecies.crest,
      element: oppEl,
      currentHp: oppHp,
      maxHp: oppHp,
      mp: 60,
      maxMp: 60,
      sp: 15,
      atk: oppAtk,
      def: oppDef,
      spd: Math.max(oppSpecies.baseSpd, Math.round(stats.speed * 0.9)),
      signatureMove: {
        ...oppSpecies.signatureMove,
        power: scaledSigPower,
      },
      isPlayer: false,
    };

    const chosenArena =
      selectedArenaChoice === 'random'
        ? (() => {
            const otherArenas = COLOSSEUM_ARENAS.filter((a) => a.id !== arenaTheme.id);
            return (
              otherArenas[Math.floor(Math.random() * otherArenas.length)] ||
              COLOSSEUM_ARENAS[Math.floor(Math.random() * COLOSSEUM_ARENAS.length)]
            );
          })()
        : COLOSSEUM_ARENAS.find((a) => a.id === selectedArenaChoice) || COLOSSEUM_ARENAS[0];
    setArenaTheme(chosenArena);

    prevPlayerHpRef.current = player.currentHp;
    prevOpponentHpRef.current = opponent.currentHp;
    playerCriticalSpokenRef.current = false;
    opponentCriticalSpokenRef.current = false;

    setPlayerFighter(player);
    setOpponentFighter(opponent);
    prewarmDigimonBattleCries({
      speciesId: player.speciesId,
      stage: player.stage,
      species,
      moveName: player.signatureMove.name,
      equippedMoveNames: (player.equippedMoves || []).map((m) => m.name),
      basicAttackName: 'Strike',
      opponent: {
        speciesId: opponent.speciesId,
        stage: opponent.stage,
        species: oppSpecies,
        moveName: opponent.signatureMove.name,
      },
    });
    preloadBattleVfxSheets([player.speciesId, opponent.speciesId]);
    setBattleLogs([
      {
        id: 'start-1',
        text: `Colosseum Match [${chosenArena.name}]: ${player.name} (${ATTACK_ELEMENT_META[playerEl].label}) vs ${opponent.name} (${ATTACK_ELEMENT_META[oppEl].label})`,
        type: 'action',
      },
    ]);
  };

  const handleStartQuickMatch = () => {
    if (persistentCurrentHp <= 0) {
      sound.playAlert();
      return;
    }
    unlockVoiceAudio();
    sound.playButton();
    setupFighters();
    setMatchState('matching');
    setTimeout(() => {
      setMatchState('battling');
      setIsPlayerTurn(true);
    }, 1400);
  };

  const handleHostRoom = () => {
    if (persistentCurrentHp <= 0) {
      sound.playAlert();
      return;
    }
    unlockVoiceAudio();
    sound.playButton();
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    setRoomCode(code);
    setupFighters();
    setMatchState('matching');
    setTimeout(() => {
      setMatchState('battling');
      setIsPlayerTurn(true);
    }, 1600);
  };

  // Opponent AI Turn (runs once per turn transition & waits cleanly for player anim + voice)
  useEffect(() => {
    if (matchState !== 'battling' || isPlayerTurn) {
      opponentTurnLockRef.current = false;
      return;
    }
    if (opponentTurnLockRef.current) return;
    opponentTurnLockRef.current = true;

    let cancelled = false;
    const timers: number[] = [];
    const trackTimer = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(id);
      return id;
    };

    const executeOpponentTurn = () => {
      const { playerFighter: pf, opponentFighter: of, isDefending: defending } = latestBattleRef.current;
      if (!pf || !of || pf.currentHp <= 0 || of.currentHp <= 0) {
        opponentTurnLockRef.current = false;
        return;
      }

      const canUseSpecial = of.sp >= 50;
      const shouldUseSpecial = canUseSpecial && Math.random() < 0.42;
      const oppSpecies = DIGIMON_DATABASE[of.speciesId];
      const defFactor = defending ? pf.def * 0.68 : pf.def * 0.3;
      const animDurationMs = shouldUseSpecial ? 1750 : 1250;
      const hitDelayMs = shouldUseSpecial ? 680 : 480;

      if (shouldUseSpecial) {
        const moveEl = mapMoveTypeToElement(of.signatureMove, oppSpecies);
        const typeMult = getElementDamageMultiplier(moveEl, pf.element || 'neutral');
        const crit = rollCriticalHit({
          attackerSpd: of.spd,
          defenderSpd: pf.spd,
          isSpecial: true,
        });
        const oppSpec = classifyAttackVisual(of.signatureMove, oppSpecies);
        battleSoundLibrary.playAttackSound({
          spec: oppSpec,
          isCrit: crit.isCrit,
          isSuperEffective: typeMult > 1,
          isResisted: typeMult < 1,
        });
        playDigimonBattleCry({
          speciesId: of.speciesId,
          stage: of.stage,
          species: oppSpecies,
          kind: oppSpec.motion === 'melee' ? 'lunge' : 'cast',
          moveName: of.signatureMove.name,
          isSignatureOrSpecial: true,
          actor: 'opponent',
        });
        triggerHaptic('heavy');
        setOpponentActionAnim(oppSpec.motion === 'melee' ? 'attack_melee' : 'attack_ranged');
        setOpponentEffect(oppSpec.motion === 'melee' ? 'melee_rush' : 'ranged_cast');
        triggerAttackVfx('opponent', oppSpec, {
          attackerSpeciesId: of.speciesId,
          isCrit: crit.isCrit,
          isSuperEffective: typeMult > 1,
          isResisted: typeMult < 1,
          isSignature: true,
          moveName: of.signatureMove.name,
        });

        const rawDamage = Math.max(
          9,
          Math.floor(
            (of.signatureMove.power * 0.72 + of.atk * 0.16 - defFactor) *
              typeMult *
              crit.multiplier
          )
        );
        const finalDamage = defending ? Math.max(4, Math.floor(rawDamage * 0.4)) : rawDamage;

        setOpponentFighter((prev) => (prev ? { ...prev, sp: prev.sp - 50 } : null));

        trackTimer(() => {
          setPlayerEffect('hit');
          triggerArenaShake();
          showDamagePopup(
            'player',
            `${crit.isCrit ? 'CRIT! ' : ''}${typeMult > 1 ? '1.5x ' : typeMult < 1 ? '0.75x RES ' : ''}-${finalDamage}!`,
            crit.isCrit
              ? 'text-yellow-300 font-black text-sm'
              : defending
              ? 'text-cyan-300'
              : typeMult < 1
              ? 'text-slate-300 font-bold'
              : 'text-rose-400 font-extrabold'
          );

          setPlayerFighter((prev) =>
            prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - finalDamage) } : null
          );
        }, hitDelayMs);

        setBattleLogs((logs) => [
          {
            id: `opp-${Date.now()}`,
            text: `${of.name} unleashed ${of.signatureMove.name} (${ATTACK_ELEMENT_META[moveEl].label}) for ${finalDamage} damage${crit.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${typeMult > 1 ? ' [1.5x ADV!]' : typeMult < 1 ? ' [0.75x Resisted]' : ''}!`,
            type: 'special',
          },
          ...logs,
        ]);
      } else {
        const oppEl = of.element || 'neutral';
        const typeMult = getElementDamageMultiplier(oppEl, pf.element || 'neutral');
        const crit = rollCriticalHit({
          attackerSpd: of.spd,
          defenderSpd: pf.spd,
        });
        const sigSpec = classifyAttackVisual(of.signatureMove, oppSpecies);
        const useRangedBasic = sigSpec.motion === 'melee' && Math.random() < 0.42;
        const atkSpec = useRangedBasic
          ? getRangedVolleyVisual(oppEl, `${of.name} Bolt`)
          : getBasicAttackVisual(oppEl, oppSpecies);

        battleSoundLibrary.playAttackSound({
          spec: atkSpec,
          isCrit: crit.isCrit,
          isSuperEffective: typeMult > 1,
          isResisted: typeMult < 1,
        });
        playDigimonBattleCry({
          speciesId: of.speciesId,
          stage: of.stage,
          species: oppSpecies,
          kind: atkSpec.motion === 'melee' ? 'lunge' : 'cast',
          moveName: useRangedBasic ? 'Energy Shot' : 'Strike',
          actor: 'opponent',
        });
        triggerHaptic(crit.isCrit ? 'heavy' : 'medium');
        setOpponentActionAnim(atkSpec.motion === 'melee' ? 'attack_melee' : 'attack_ranged');
        setOpponentEffect(atkSpec.motion === 'melee' ? 'melee_rush' : 'ranged_cast');
        triggerAttackVfx('opponent', atkSpec, {
          attackerSpeciesId: of.speciesId,
          isCrit: crit.isCrit,
          isSuperEffective: typeMult > 1,
          isResisted: typeMult < 1,
        });

        const rawDamage = Math.max(
          7,
          Math.floor((of.atk * 0.72 - defFactor) * typeMult * crit.multiplier)
        );
        const finalDamage = defending ? Math.max(3, Math.floor(rawDamage * 0.4)) : rawDamage;

        setOpponentFighter((prev) => (prev ? { ...prev, sp: Math.min(100, prev.sp + 20) } : null));

        trackTimer(() => {
          setPlayerEffect('hit');
          triggerArenaShake();
          showDamagePopup(
            'player',
            `${crit.isCrit ? 'CRIT! ' : ''}${typeMult > 1 ? '1.5x ' : typeMult < 1 ? '0.75x RES ' : ''}-${finalDamage}${crit.isCrit ? '!' : ''}`,
            crit.isCrit
              ? 'text-yellow-300 font-black'
              : defending
              ? 'text-cyan-300'
              : typeMult < 1
              ? 'text-slate-300 font-bold'
              : 'text-rose-400 font-bold'
          );

          setPlayerFighter((prev) =>
            prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - finalDamage) } : null
          );
        }, hitDelayMs);

        setBattleLogs((logs) => [
          {
            id: `opp-${Date.now()}`,
            text: `${of.name} ${useRangedBasic ? 'fired an energy shot' : 'attacked'} for ${finalDamage} damage${crit.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${typeMult > 1 ? ' [1.5x ADV]' : typeMult < 1 ? ' [0.75x Resisted]' : ''}.`,
            type: crit.isCrit ? 'special' : 'damage',
          },
          ...logs,
        ]);
      }

      setIsDefending(false);
      trackTimer(() => {
        setOpponentActionAnim('idle');
        setOpponentEffect('none');
        setPlayerEffect('none');
        setActiveVfx(null);

        const waitFinishAt = Date.now();
        const returnControlWhenQuiet = () => {
          if (digimonVoice.isSpeaking() && Date.now() - waitFinishAt < 900) {
            trackTimer(returnControlWhenQuiet, 100);
            return;
          }
          opponentTurnLockRef.current = false;
          setIsPlayerTurn(true);
        };
        trackTimer(returnControlWhenQuiet, 140);
      }, animDurationMs);
    };

    const initialWaitMs = Math.max(0, playerActionReadyAtRef.current - Date.now()) + 680;
    trackTimer(() => {
      const voiceWaitStart = Date.now();
      const waitForPlayerVoice = () => {
        if (digimonVoice.isSpeaking() && Date.now() - voiceWaitStart < 1400) {
          trackTimer(waitForPlayerVoice, 100);
          return;
        }
        trackTimer(executeOpponentTurn, 160);
      };
      waitForPlayerVoice();
    }, initialWaitMs);

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      opponentTurnLockRef.current = false;
    };
  }, [isPlayerTurn, matchState]);

  useEffect(() => {
    if (matchState !== 'battling' || !playerFighter || !opponentFighter) {
      clearPendingCriticalCry();
      return;
    }

    if (opponentFighter.currentHp <= 0) {
      clearPendingCriticalCry();
      digimonVoice.stopSpeaking();
      sound.playVictory();
      setMatchState('victory');
      return;
    } else if (playerFighter.currentHp <= 0) {
      clearPendingCriticalCry();
      digimonVoice.stopSpeaking();
      setMatchState('defeat');
      return;
    }

    const playerCritThreshold = Math.max(1, Math.round(playerFighter.maxHp * 0.3));
    const playerHealResetThreshold = Math.round(playerFighter.maxHp * 0.4);
    if (playerFighter.currentHp > playerHealResetThreshold) {
      playerCriticalSpokenRef.current = false;
    } else if (
      playerFighter.currentHp <= playerCritThreshold &&
      playerFighter.currentHp < prevPlayerHpRef.current &&
      !playerCriticalSpokenRef.current
    ) {
      playerCriticalSpokenRef.current = true;
      scheduleCriticalCryWhenQuiet({
        speciesId: playerFighter.speciesId,
        stage: playerFighter.stage,
        species,
        kind: 'critical',
        actor: 'player',
      });
    }

    const oppCritThreshold = Math.max(1, Math.round(opponentFighter.maxHp * 0.3));
    const oppSpecies = DIGIMON_DATABASE[opponentFighter.speciesId];
    if (
      opponentFighter.currentHp <= oppCritThreshold &&
      opponentFighter.currentHp < prevOpponentHpRef.current &&
      !opponentCriticalSpokenRef.current
    ) {
      opponentCriticalSpokenRef.current = true;
      if (criticalCryTimerRef.current === null) {
        scheduleCriticalCryWhenQuiet({
          speciesId: opponentFighter.speciesId,
          stage: opponentFighter.stage,
          species: oppSpecies,
          kind: 'critical',
          actor: 'opponent',
        });
      }
    }

    prevPlayerHpRef.current = playerFighter.currentHp;
    prevOpponentHpRef.current = opponentFighter.currentHp;
  }, [playerFighter?.currentHp, opponentFighter?.currentHp, matchState]);

  const handlePlayerAttack = () => {
    if (!isPlayerTurn || !playerFighter || !opponentFighter) return;
    playerActionReadyAtRef.current = Date.now() + 1250;
    setIsPlayerTurn(false);

    const chargeMult = isCharged ? 1.6 : 1.0;
    const typeMult = getElementDamageMultiplier(
      playerFighter.element || 'neutral',
      opponentFighter.element || 'neutral'
    );
    const crit = rollCriticalHit({
      attackerSpd: playerFighter.spd,
      defenderSpd: opponentFighter.spd,
      isCharged,
    });
    const atkSpec = getBasicAttackVisual(playerFighter.element || 'neutral', species);
    battleSoundLibrary.playAttackSound({
      spec: atkSpec,
      isCrit: crit.isCrit,
      isSuperEffective: typeMult > 1,
      isResisted: typeMult < 1,
    });
    playDigimonBattleCry({
      speciesId: playerFighter.speciesId,
      stage: playerFighter.stage,
      species,
      kind: 'lunge',
      moveName: 'Strike',
      actor: 'player',
    });
    triggerHaptic(crit.isCrit ? 'heavy' : 'medium');
    setPlayerActionAnim('attack_melee');
    setPlayerEffect('melee_rush');
    triggerAttackVfx('player', atkSpec, {
      isCrit: crit.isCrit,
      isSuperEffective: typeMult > 1,
      isResisted: typeMult < 1,
    });

    const damage = Math.max(
      12,
      Math.floor((playerFighter.atk * 0.92 * chargeMult - opponentFighter.def * 0.24) * typeMult * crit.multiplier)
    );

    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            sp: Math.min(100, prev.sp + 20),
            mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + 8),
          }
        : null
    );
    setIsCharged(false);

    setTimeout(() => {
      setOpponentEffect('hit');
      triggerArenaShake();
      showDamagePopup(
        'opponent',
        `${crit.isCrit ? 'CRIT! ' : ''}${typeMult > 1 ? '1.5x ADV! ' : typeMult < 1 ? '0.75x RES ' : ''}-${damage}${crit.isCrit ? '!' : ''}`,
        crit.isCrit
          ? 'text-yellow-300 font-black text-sm'
          : typeMult > 1
          ? 'text-emerald-300 font-extrabold'
          : typeMult < 1
          ? 'text-slate-400 font-bold'
          : 'text-amber-300 font-bold'
      );

      setOpponentFighter((prev) =>
        prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - damage) } : null
      );
    }, 480);

    setBattleLogs((logs) => [
      {
        id: `pl-${Date.now()}`,
        text: `${playerFighter.name} struck for ${damage} damage (+8 MP)${crit.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${typeMult > 1 ? ' [1.5x Type Advantage!]' : typeMult < 1 ? ' [0.75x Resisted]' : ''}!`,
        type: crit.isCrit ? 'special' : 'damage',
      },
      ...logs,
    ]);

    setTimeout(() => {
      setPlayerActionAnim('idle');
      setPlayerEffect('none');
      setOpponentEffect('none');
      setActiveVfx(null);
    }, 1250);
  };

  const handlePlayerSpecial = () => {
    if (!isPlayerTurn || !playerFighter || !opponentFighter || playerFighter.sp < 50) return;
    playerActionReadyAtRef.current = Date.now() + 1750;
    setIsPlayerTurn(false);

    const moveEl = mapMoveTypeToElement(playerFighter.signatureMove, species);
    const typeMult = getElementDamageMultiplier(moveEl, opponentFighter.element || 'neutral');
    const chargeMult = isCharged ? 1.75 : 1.3;
    const brainsBonus = Math.floor((playerFighter.brains || 20) * 0.12);
    const crit = rollCriticalHit({
      attackerSpd: playerFighter.spd,
      defenderSpd: opponentFighter.spd,
      isCharged,
      isSpecial: true,
    });
    const moveSpec = classifyAttackVisual(playerFighter.signatureMove, species);
    battleSoundLibrary.playAttackSound({
      spec: moveSpec,
      isCrit: crit.isCrit,
      isSuperEffective: typeMult > 1,
      isResisted: typeMult < 1,
    });
    playDigimonBattleCry({
      speciesId: playerFighter.speciesId,
      stage: playerFighter.stage,
      species,
      kind: moveSpec.motion === 'melee' ? 'lunge' : 'cast',
      moveName: playerFighter.signatureMove.name,
      isSignatureOrSpecial: true,
      actor: 'player',
    });
    triggerHaptic('heavy');
    setPlayerActionAnim(moveSpec.motion === 'melee' ? 'attack_melee' : 'attack_ranged');
    setPlayerEffect(moveSpec.motion === 'melee' ? 'melee_rush' : 'ranged_cast');
    triggerAttackVfx('player', moveSpec, {
      isCrit: crit.isCrit,
      isSuperEffective: typeMult > 1,
      isResisted: typeMult < 1,
      isSignature: true,
      moveName: playerFighter.signatureMove.name,
    });

    const damage = Math.max(
      26,
      Math.floor(
        (playerFighter.signatureMove.power * chargeMult + playerFighter.atk * 0.3 + brainsBonus - opponentFighter.def * 0.24) *
          typeMult *
          crit.multiplier
      )
    );

    setPlayerFighter((prev) => (prev ? { ...prev, sp: prev.sp - 50 } : null));
    setIsCharged(false);

    setTimeout(() => {
      setOpponentEffect('hit');
      triggerArenaShake();
      showDamagePopup(
        'opponent',
        `${crit.isCrit ? 'CRIT! ' : ''}${typeMult > 1 ? '1.5x ADV! ' : typeMult < 1 ? '0.75x RES ' : ''}-${damage}!`,
        crit.isCrit
          ? 'text-yellow-300 font-black text-base'
          : typeMult > 1
          ? 'text-emerald-300 font-extrabold text-sm'
          : typeMult < 1
          ? 'text-slate-400 font-bold text-sm'
          : 'text-orange-400 font-extrabold text-sm'
      );

      setOpponentFighter((prev) =>
        prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - damage) } : null
      );
    }, 680);

    setBattleLogs((logs) => [
      {
        id: `pl-${Date.now()}`,
        text: `SIGNATURE: ${playerFighter.name} ${moveSpec.motion === 'melee' ? 'unleashed' : 'fired'} ${playerFighter.signatureMove.name} (${ATTACK_ELEMENT_META[moveEl].label}) for ${damage} damage${crit.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${typeMult > 1 ? ' [1.5x ADV!]' : typeMult < 1 ? ' [0.75x Resisted]' : ''}!`,
        type: 'special',
      },
      ...logs,
    ]);

    setTimeout(() => {
      setPlayerActionAnim('idle');
      setPlayerEffect('none');
      setOpponentEffect('none');
      setActiveVfx(null);
    }, 1750);
  };

  const handleUseLearnedTechnique = (move: BattleMove) => {
    if (!isPlayerTurn || !playerFighter || !opponentFighter) return;
    const currentMp = playerFighter.mp ?? 0;
    if (currentMp < move.mpCost) return;

    playerActionReadyAtRef.current = Date.now() + 1250;
    setIsPlayerTurn(false);
    const typeMult = getElementDamageMultiplier(move.element, opponentFighter.element || 'neutral');
    const chargeMult = isCharged ? 1.55 : 1.0;
    const brainsBonus = Math.floor((playerFighter.brains || 20) * 0.16);
    const crit = rollCriticalHit({
      attackerSpd: playerFighter.spd,
      defenderSpd: opponentFighter.spd,
      isCharged,
      isSpecial: true,
    });
    const moveSpec = classifyAttackVisual(move, species);
    battleSoundLibrary.playAttackSound({
      spec: moveSpec,
      isCrit: crit.isCrit,
      isSuperEffective: typeMult > 1,
      isResisted: typeMult < 1,
    });
    playDigimonBattleCry({
      speciesId: playerFighter.speciesId,
      stage: playerFighter.stage,
      species,
      kind: moveSpec.motion === 'melee' ? 'lunge' : 'cast',
      moveName: move.name,
      isSignatureOrSpecial: true,
      actor: 'player',
    });
    triggerHaptic('heavy');
    setPlayerActionAnim(moveSpec.motion === 'melee' ? 'attack_melee' : 'attack_ranged');
    setPlayerEffect(moveSpec.motion === 'melee' ? 'melee_rush' : 'ranged_cast');
    triggerAttackVfx('player', moveSpec, {
      isCrit: crit.isCrit,
      isSuperEffective: typeMult > 1,
      isResisted: typeMult < 1,
      moveName: move.name,
    });

    const damage = Math.max(
      18,
      Math.floor(
        (move.power * 1.15 * chargeMult + playerFighter.atk * 0.4 + brainsBonus - opponentFighter.def * 0.22) *
          typeMult *
          crit.multiplier
      )
    );

    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            mp: Math.max(0, (prev.mp ?? 0) - move.mpCost),
            sp: Math.min(100, prev.sp + 15),
          }
        : null
    );
    setIsCharged(false);

    setTimeout(() => {
      setOpponentEffect('hit');
      triggerArenaShake();
      showDamagePopup(
        'opponent',
        `${crit.isCrit ? 'CRIT! ' : ''}${typeMult > 1 ? '1.5x ADV! ' : typeMult < 1 ? '0.75x RES ' : ''}-${damage}!`,
        crit.isCrit
          ? 'text-yellow-300 font-black text-sm'
          : typeMult > 1
          ? 'text-emerald-300 font-extrabold text-sm'
          : typeMult < 1
          ? 'text-slate-400 font-bold text-sm'
          : 'text-cyan-300 font-bold'
      );

      setOpponentFighter((prev) =>
        prev ? { ...prev, currentHp: Math.max(0, prev.currentHp - damage) } : null
      );
    }, 480);

    setBattleLogs((logs) => [
      {
        id: `pl-tech-${Date.now()}`,
        text: `${playerFighter.name} ${moveSpec.motion === 'melee' ? 'executed' : 'cast'} ${move.name} (${ATTACK_ELEMENT_META[move.element].label}, -${move.mpCost} MP) for ${damage} damage${crit.isCrit ? ' [CRITICAL HIT! 1.75x]' : ''}${typeMult > 1 ? ' [1.5x ADV!]' : typeMult < 1 ? ' [0.75x Resisted]' : ''}!`,
        type: crit.isCrit || typeMult > 1 ? 'special' : 'damage',
      },
      ...logs,
    ]);

    setTimeout(() => {
      setPlayerActionAnim('idle');
      setPlayerEffect('none');
      setOpponentEffect('none');
      setActiveVfx(null);
    }, 1250);
  };

  const handlePlayerDefend = () => {
    if (!isPlayerTurn || !playerFighter) return;
    playerActionReadyAtRef.current = Date.now() + 950;
    setIsPlayerTurn(false);
    sound.playButton();
    triggerHaptic('light');
    setIsDefending(true);
    setPlayerEffect('shield');
    showDamagePopup('player', 'SHIELD UP', 'text-cyan-300 font-bold');

    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            sp: Math.min(100, prev.sp + 10),
            mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + 12),
          }
        : null
    );

    setBattleLogs((logs) => [
      {
        id: `pl-${Date.now()}`,
        text: `${playerFighter.name} raised Digi-Shield (-60% incoming DMG, +12 MP).`,
        type: 'action',
      },
      ...logs,
    ]);

    setTimeout(() => setPlayerEffect('none'), 950);
  };

  const handlePlayerCharge = () => {
    if (!isPlayerTurn || !playerFighter) return;
    playerActionReadyAtRef.current = Date.now() + 950;
    setIsPlayerTurn(false);
    sound.playMedicine();
    triggerHaptic('medium');
    setIsCharged(true);
    setPlayerEffect('charge');
    showDamagePopup('player', 'CHARGED!', 'text-amber-300 font-bold');

    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            sp: Math.min(100, prev.sp + 35),
            mp: Math.min(prev.maxMp || 100, (prev.mp || 0) + 18),
          }
        : null
    );

    setBattleLogs((logs) => [
      {
        id: `pl-${Date.now()}`,
        text: `${playerFighter.name} gathered Digital Soul (+35 SP, +18 MP & amplified next strike).`,
        type: 'action',
      },
      ...logs,
    ]);

    setTimeout(() => setPlayerEffect('none'), 950);
  };

  const handleUseBattleRecovery = (tier: HealItemTier) => {
    if (!isPlayerTurn || !playerFighter) return;
    if (getRecoveryStockCount(pet, tier) <= 0) return;
    const spec = HEAL_ITEM_SPECS[tier];
    if (playerFighter.currentHp >= playerFighter.maxHp && spec.mpPercent <= 0) return;

    if (onUseRecoveryItem && !onUseRecoveryItem(tier)) return;

    playerActionReadyAtRef.current = Date.now() + 900;
    setIsPlayerTurn(false);
    sound.playMedicine();
    triggerHaptic('medium');
    const healHp = getHealAmountForTier(tier, playerFighter.maxHp);
    const maxMp = playerFighter.maxMp || 60;
    const healMp = spec.mpPercent >= 1 ? maxMp : Math.round(maxMp * spec.mpPercent);

    setPlayerActionAnim('happy');
    showDamagePopup(
      'player',
      `+${spec.hpPercent >= 1 ? playerFighter.maxHp - playerFighter.currentHp : healHp} HP`,
      'text-emerald-300 font-extrabold'
    );

    setPlayerFighter((prev) =>
      prev
        ? {
            ...prev,
            currentHp: Math.min(prev.maxHp, prev.currentHp + healHp),
            mp: healMp > 0 ? Math.min(maxMp, (prev.mp ?? 0) + healMp) : prev.mp,
          }
        : null
    );

    setBattleLogs((logs) => [
      {
        id: `pl-rec-${Date.now()}`,
        text: `${playerFighter.name} used ${spec.name} (+${healHp} HP${healMp > 0 ? `, +${healMp} MP` : ''})!`,
        type: 'action',
      },
      ...logs,
    ]);

    setTimeout(() => setPlayerActionAnim('idle'), 900);
  };

  const handleClaimVictory = () => {
    sound.playEvolution();
    onBattleEnd(
      true,
      100,
      30,
      {
        name: opponentFighter?.name || 'Colosseum Rival',
        speciesId: opponentFighter?.speciesId,
      },
      playerFighter ? Math.max(0, playerFighter.currentHp) : undefined
    );
    setMatchState('lobby');
    setPlayerFighter(null);
    setOpponentFighter(null);
    onClose();
  };

  const handleClaimDefeat = () => {
    sound.playButton();
    onBattleEnd(
      false,
      25,
      8,
      {
        name: opponentFighter?.name || 'Colosseum Rival',
        speciesId: opponentFighter?.speciesId,
      },
      0
    );
    setMatchState('lobby');
    setPlayerFighter(null);
    setOpponentFighter(null);
    onClose();
  };

  const handleRematch = () => {
    sound.playButton();
    onBattleEnd(
      matchState === 'victory',
      matchState === 'victory' ? 100 : 25,
      matchState === 'victory' ? 30 : 8,
      {
        name: opponentFighter?.name || 'Colosseum Rival',
        speciesId: opponentFighter?.speciesId,
      },
      matchState === 'victory' && playerFighter ? Math.max(0, playerFighter.currentHp) : 0
    );
    setMatchState('lobby');
    setPlayerFighter(null);
    setOpponentFighter(null);
    setBattleLogs([]);
  };

  const handleCloseModal = () => {
    clearPendingCriticalCry();
    digimonVoice.stopSpeaking();
    if (matchState === 'victory') {
      handleClaimVictory();
      return;
    }
    if (matchState === 'defeat') {
      handleClaimDefeat();
      return;
    }
    if (matchState === 'battling' && playerFighter) {
      onSyncHp?.(Math.max(0, playerFighter.currentHp));
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/95 android-safe-modal">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-indigo-500/45 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col max-h-[95vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <Swords className="w-5 h-5 text-indigo-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-chakra font-bold text-white text-lg truncate">
                Digital Colosseum
              </h3>
              <p className="text-slate-400 text-xs truncate">
                Elemental Matchups (1.5x Adv / 0.75x Res) &amp; Persistent Battle HP
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                const next = toggleBattleVoiceCriesEnabled();
                setBattleVoiceEnabled(next);
              }}
              className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                battleVoiceEnabled
                  ? 'bg-indigo-500/15 border-indigo-400/35 text-indigo-200 hover:bg-indigo-500/25'
                  : 'bg-slate-800/70 border-slate-700 text-slate-400 hover:text-white'
              }`}
              title={battleVoiceEnabled ? 'Mute Battle Voice Cries' : 'Enable Battle Voice Cries'}
              aria-label={battleVoiceEnabled ? 'Mute Battle Voice Cries' : 'Enable Battle Voice Cries'}
            >
              {battleVoiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={handleCloseModal}
              className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Close Colosseum"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* LOBBY STATE */}
        {matchState === 'lobby' && (
          <div className="py-5 space-y-4">
            {/* Persistent HP & Quick Recovery Status */}
            <div className={`p-3 rounded-2xl border flex flex-col gap-2.5 ${
              persistentCurrentHp <= 0
                ? 'bg-rose-950/55 border-rose-500/50'
                : persistentCurrentHp < persistentMaxHp * 0.45
                ? 'bg-amber-950/45 border-amber-500/40'
                : 'bg-slate-950/80 border-slate-800'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-chakra font-bold text-xs sm:text-sm text-white">
                  <HeartPulse className={`w-4 h-4 ${persistentCurrentHp <= 0 ? 'text-rose-400' : 'text-emerald-400'}`} />
                  <span>
                    Partner HP: {persistentCurrentHp} / {persistentMaxHp}
                  </span>
                </span>
                <span className="text-[11px] font-chakra text-slate-300">
                  {persistentCurrentHp <= 0
                    ? '0 HP — Heal before battling!'
                    : persistentCurrentHp < persistentMaxHp
                    ? 'Damaged from previous fight (slowly regens out of battle)'
                    : 'Full Battle Health'}
                </span>
              </div>
              {persistentCurrentHp < persistentMaxHp && (
                <div className="flex flex-wrap items-center gap-2">
                  {HEAL_ITEM_ORDER.map((tier) => {
                    const spec = HEAL_ITEM_SPECS[tier];
                    const stock = getRecoveryStockCount(pet, tier);
                    if (stock <= 0) return null;
                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => {
                          sound.playMedicine();
                          triggerHaptic('medium');
                          onUseRecoveryItem?.(tier);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <PixelRecoveryDiskIcon tier={tier} className="w-4 h-4" />
                        <span>Use {spec.shortName} (x{stock})</span>
                      </button>
                    );
                  })}
                  {HEAL_ITEM_ORDER.every((t) => getRecoveryStockCount(pet, t) <= 0) && (
                    <span className="text-[11px] font-chakra text-amber-200/90">
                      No Recovery Disks in bag — buy some in the Shop or wait for passive HP regen.
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Arena Stage Picker */}
            <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-chakra">
                <span className="font-bold text-slate-200">Arena Stage</span>
                <span className="text-indigo-300 font-semibold">
                  {selectedArenaChoice === 'random'
                    ? 'Random Rotation (6 Stages)'
                    : COLOSSEUM_ARENAS.find((a) => a.id === selectedArenaChoice)?.name}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-7 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setSelectedArenaChoice('random');
                  }}
                  className={`h-12 rounded-xl border text-[11px] font-chakra font-bold flex items-center justify-center cursor-pointer transition-all ${
                    selectedArenaChoice === 'random'
                      ? 'bg-indigo-500/25 border-indigo-400 text-white'
                      : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  Random
                </button>
                {COLOSSEUM_ARENAS.map((arena) => {
                  const active = selectedArenaChoice === arena.id;
                  return (
                    <button
                      key={arena.id}
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        setSelectedArenaChoice(arena.id);
                        setArenaTheme(arena);
                      }}
                      title={arena.name}
                      className={`relative h-12 rounded-xl border overflow-hidden cursor-pointer transition-all ${
                        active
                          ? 'border-amber-400 ring-1 ring-amber-400/70'
                          : 'border-slate-700/80 hover:border-slate-400'
                      }`}
                    >
                      <img
                        src={arena.imagePath}
                        alt={arena.name}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                      <span className="relative z-10 block px-1 pt-5 text-[9px] font-chakra font-bold text-white truncate">
                        {arena.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="text-center">
              <div className="text-xs text-emerald-300 font-chakra font-semibold mb-1">
                Elemental Cycle: Fire &gt; Nature &gt; Air &gt; Ice &gt; Fire (1.5x / 0.75x) · Holy ↔ Dark · Hand ↔ Weapon
              </div>
              <h4 className="font-chakra font-bold text-white text-xl">Choose Your Battle Format</h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div
                onClick={handleStartQuickMatch}
                className={`p-4 sm:p-5 bg-gradient-to-br from-indigo-950/80 to-slate-900 border border-indigo-500/40 rounded-2xl transition-all flex flex-col justify-between ${
                  persistentCurrentHp <= 0 ? 'opacity-50 cursor-not-allowed' : 'hover:border-indigo-400 cursor-pointer'
                }`}
              >
                <div>
                  <h5 className="font-chakra font-bold text-white text-lg">Quick Match</h5>
                  <p className="text-slate-400 text-xs mt-1">
                    Pair against a stage-matched rival Digimon. Exploit 1.5x advantages &amp; avoid 0.75x resistances!
                  </p>
                </div>
                <button
                  disabled={persistentCurrentHp <= 0}
                  className="mt-4 w-full min-h-[44px] bg-indigo-500 hover:bg-indigo-400 disabled:opacity-45 text-slate-950 font-chakra text-sm py-2.5 rounded-xl font-bold cursor-pointer"
                >
                  {persistentCurrentHp <= 0 ? 'Need HP to Battle' : 'Find Opponent'}
                </button>
              </div>

              <div
                onClick={handleHostRoom}
                className={`p-4 sm:p-5 bg-gradient-to-br from-cyan-950/80 to-slate-900 border border-cyan-500/40 rounded-2xl transition-all flex flex-col justify-between ${
                  persistentCurrentHp <= 0 ? 'opacity-50 cursor-not-allowed' : 'hover:border-cyan-400 cursor-pointer'
                }`}
              >
                <div>
                  <h5 className="font-chakra font-bold text-white text-lg">Create Battle Room</h5>
                  <p className="text-slate-400 text-xs mt-1">
                    Generate a 4-digit Digivice room code to challenge a rival challenger directly.
                  </p>
                </div>
                <button
                  disabled={persistentCurrentHp <= 0}
                  className="mt-4 w-full min-h-[44px] bg-cyan-500 hover:bg-cyan-400 disabled:opacity-45 text-slate-950 font-chakra text-sm py-2.5 rounded-xl font-bold cursor-pointer"
                >
                  {persistentCurrentHp <= 0 ? 'Need HP to Battle' : 'Host 4-Digit Room'}
                </button>
              </div>
            </div>

            {onOpenAdventure && (
              <div
                onClick={() => {
                  sound.playButton();
                  onOpenAdventure();
                }}
                className="p-4 bg-gradient-to-r from-emerald-950/90 to-slate-900 border border-emerald-500/40 hover:border-emerald-400 rounded-2xl cursor-pointer transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                    <Compass className="w-6 h-6 text-emerald-300" />
                  </div>
                  <div className="min-w-0">
                    <h5 className="font-chakra font-bold text-white text-base">
                      World Adventure Mode
                    </h5>
                    <p className="text-slate-300 text-xs truncate">
                      7 Biomes · Boss Crest Relics · Farm Stats, Meat & Vitamins
                    </p>
                  </div>
                </div>
                <button className="min-h-[44px] px-4 py-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-chakra text-xs font-bold rounded-xl shrink-0 cursor-pointer whitespace-nowrap">
                  Enter Adventure
                </button>
              </div>
            )}
          </div>
        )}

        {/* MATCHING STATE */}
        {matchState === 'matching' && (
          <div className="py-16 flex flex-col items-center justify-center text-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
              className="w-14 h-14 rounded-full border-4 border-indigo-500 border-t-transparent mb-4"
            />
            <h4 className="font-chakra font-bold text-white text-xl">
              Connecting to Colosseum...
            </h4>
            <p className="text-slate-400 text-xs mt-1">
              {roomCode ? `Room #${roomCode} · Pairing rival challenger...` : 'Searching for stage-matched rival...'}
            </p>
          </div>
        )}

        {/* BATTLING STATE */}
        {matchState === 'battling' && playerFighter && opponentFighter && (
          <div className="flex flex-col space-y-3 py-2">
            {/* Arena Battle Stage */}
            <div
              className={`relative w-full h-56 sm:h-64 bg-gradient-to-b ${arenaTheme.skyGradient} rounded-2xl border ${arenaTheme.borderClass} p-3.5 sm:p-4 flex justify-between items-center overflow-hidden [--battle-dash:125px] sm:[--battle-dash:260px] ${
                arenaShake ? 'battle-arena-shake' : ''
              }`}
            >
              <ColosseumBackdropArt arena={arenaTheme} />

              <BattleAttackVfx activeVfx={activeVfx} />

              <div className="absolute top-2 left-1/2 -translate-x-1/2 px-3 py-1 bg-slate-950/90 border border-slate-700 rounded-lg font-chakra text-xs font-semibold text-amber-300 z-20 whitespace-nowrap">
                {isPlayerTurn ? 'Your Turn — Select Command' : `${opponentFighter.name} Acting...`}
              </div>

              {/* Player Fighter Side */}
              <div className={`flex flex-col items-center relative ${playerEffect === 'melee_rush' ? 'z-20' : 'z-10'}`}>
                <div className="w-32 sm:w-40 bg-slate-950/90 border border-cyan-500/40 rounded-xl p-2 mb-2 text-xs font-chakra tabular-nums">
                  <div className="flex justify-between items-center text-cyan-200 font-bold gap-1">
                    <span className="truncate">{playerFighter.name}</span>
                    <span className="text-[10px] text-slate-300 shrink-0">
                      {ATTACK_ELEMENT_META[playerFighter.element || 'neutral'].shortLabel}
                    </span>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-300 mt-0.5 mb-0.5">
                    <span>HP {playerFighter.currentHp}/{playerFighter.maxHp}</span>
                    <span className="text-cyan-300">MP {playerFighter.mp ?? 0}/{playerFighter.maxMp ?? 60}</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 transition-all duration-300"
                      style={{ width: `${(playerFighter.currentHp / playerFighter.maxHp) * 100}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1 mt-1">
                    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 transition-all duration-300"
                        style={{ width: `${((playerFighter.mp ?? 0) / (playerFighter.maxMp || 1)) * 100}%` }}
                      />
                    </div>
                    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${playerFighter.sp}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div
                  className={`relative flex items-center justify-center ${
                    playerEffect === 'melee_rush'
                      ? 'battle-melee-right'
                      : playerEffect === 'ranged_cast'
                      ? 'battle-cast-right'
                      : playerEffect === 'lunge'
                      ? 'battle-lunge-right'
                      : playerEffect === 'hit'
                      ? 'battle-shake-hit'
                      : ''
                  }`}
                >
                  <DigimonSprite
                    species={DIGIMON_DATABASE[playerFighter.speciesId]}
                    action={playerActionAnim}
                    facing="right"
                    scale={1.0}
                  />

                  {activeVfx?.isSignature && activeVfx.attacker === 'player' && (
                    <div
                      className="absolute inset-0 -m-3 rounded-full border-2 animate-pulse pointer-events-none z-20 opacity-65"
                      style={{ borderColor: activeVfx.spec.colorHex }}
                    />
                  )}

                  {(isDefending || playerEffect === 'shield') && (
                    <div className="absolute inset-0 -m-3 rounded-full border-2 border-cyan-400 bg-cyan-400/20 battle-shield-aura pointer-events-none z-20 flex items-center justify-center">
                      <Shield className="w-7 h-7 text-cyan-300" />
                    </div>
                  )}

                  {(isCharged || playerEffect === 'charge') && (
                    <div className="absolute inset-0 -m-3 rounded-full border-2 border-amber-400 bg-amber-400/20 battle-charge-aura pointer-events-none z-20 flex items-center justify-center">
                      <Zap className="w-7 h-7 text-amber-300" />
                    </div>
                  )}

                  {damagePopups
                    .filter((p) => p.target === 'player')
                    .map((p) => (
                      <div
                        key={p.id}
                        className={`absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-pixel text-xs [text-shadow:0_2px_4px_rgba(0,0,0,0.95)] pointer-events-none z-40 battle-damage-float ${p.color}`}
                      >
                        {p.text}
                      </div>
                    ))}
                </div>
              </div>

              <div className="hidden sm:flex flex-col items-center opacity-55 z-10">
                <span className="font-chakra font-bold text-xl text-slate-300">VS</span>
                <span className="text-[10px] font-chakra uppercase tracking-wider text-slate-300/80">
                  {arenaTheme.name}
                </span>
              </div>

              {/* Opponent Fighter Side */}
              <div className={`flex flex-col items-center relative ${opponentEffect === 'melee_rush' ? 'z-20' : 'z-10'}`}>
                <div className="w-32 sm:w-40 bg-slate-950/90 border border-rose-500/40 rounded-xl p-2 mb-2 text-xs font-chakra tabular-nums">
                  <div className="flex justify-between items-center text-rose-200 font-bold gap-1">
                    <span className="truncate">{opponentFighter.name}</span>
                    <span className="text-[10px] text-slate-300 shrink-0">
                      {ATTACK_ELEMENT_META[opponentFighter.element || 'neutral'].shortLabel}
                    </span>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-300 mt-0.5 mb-0.5">
                    <span>HP {opponentFighter.currentHp}/{opponentFighter.maxHp}</span>
                    <span className="text-amber-300">SP {opponentFighter.sp}</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-400 transition-all duration-300"
                      style={{ width: `${(opponentFighter.currentHp / opponentFighter.maxHp) * 100}%` }}
                    />
                  </div>
                  <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden mt-1">
                    <div
                      className="h-full bg-amber-400 transition-all duration-300"
                      style={{ width: `${opponentFighter.sp}%` }}
                    />
                  </div>
                </div>

                <div
                  className={`relative flex items-center justify-center ${
                    opponentEffect === 'melee_rush'
                      ? 'battle-melee-left'
                      : opponentEffect === 'ranged_cast'
                      ? 'battle-cast-left'
                      : opponentEffect === 'lunge'
                      ? 'battle-lunge-left'
                      : opponentEffect === 'hit'
                      ? 'battle-shake-hit'
                      : ''
                  }`}
                >
                  <DigimonSprite
                    species={DIGIMON_DATABASE[opponentFighter.speciesId]}
                    action={opponentActionAnim}
                    facing="left"
                    scale={1.0}
                  />

                  {activeVfx?.isSignature && activeVfx.attacker === 'opponent' && (
                    <div
                      className="absolute inset-0 -m-3 rounded-full border-2 animate-pulse pointer-events-none z-20 opacity-65"
                      style={{ borderColor: activeVfx.spec.colorHex }}
                    />
                  )}

                  {damagePopups
                    .filter((p) => p.target === 'opponent')
                    .map((p) => (
                      <div
                        key={p.id}
                        className={`absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-pixel text-xs [text-shadow:0_2px_4px_rgba(0,0,0,0.95)] pointer-events-none z-40 battle-damage-float ${p.color}`}
                      >
                        {p.text}
                      </div>
                    ))}
                </div>
              </div>
            </div>

            {/* Equipped Techniques Row (Up to 4 Learned Attacks using MP) */}
            {playerFighter.equippedMoves && playerFighter.equippedMoves.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-chakra text-slate-400 px-0.5">
                  <span>Equipped Techniques (1.5x Advantage · 0.75x Resisted)</span>
                  <span className="text-cyan-300 font-semibold tabular-nums">
                    MP {playerFighter.mp ?? 0}/{playerFighter.maxMp ?? 60}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {playerFighter.equippedMoves.map((move) => {
                    const hasMp = (playerFighter.mp ?? 0) >= move.mpCost;
                    const mult = getElementDamageMultiplier(
                      move.element,
                      opponentFighter.element || 'neutral'
                    );
                    const elMeta = ATTACK_ELEMENT_META[move.element];
                    return (
                      <button
                        key={move.id}
                        disabled={!isPlayerTurn || !hasMp}
                        onClick={() => handleUseLearnedTechnique(move)}
                        className={`min-h-[52px] px-2.5 py-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer active:scale-95 disabled:opacity-40 ${
                          mult > 1
                            ? 'bg-emerald-950/60 hover:bg-emerald-900/60 border-emerald-400/70'
                            : mult < 1
                            ? 'bg-slate-900/90 hover:bg-slate-800 border-slate-700/75 opacity-85'
                            : 'bg-slate-800/90 hover:bg-slate-700 border-slate-600/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          <span className="font-chakra font-bold text-xs text-white truncate">
                            {move.name}
                          </span>
                          {mult > 1 ? (
                            <span className="text-[10px] font-chakra font-bold text-emerald-300 shrink-0">
                              1.5x
                            </span>
                          ) : mult < 1 ? (
                            <span className="text-[10px] font-chakra font-bold text-slate-400 shrink-0">
                              0.75x
                            </span>
                          ) : null}
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-chakra text-slate-300 w-full mt-0.5">
                          <span>{elMeta.shortLabel} · {move.power}P</span>
                          <span className="text-cyan-300 font-semibold">{move.mpCost} MP</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Core Combat Actions */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                disabled={!isPlayerTurn}
                onClick={handlePlayerAttack}
                className="min-h-[50px] px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-600 rounded-xl flex flex-col items-center justify-center font-chakra text-sm font-bold text-white cursor-pointer active:scale-95 transition-all"
              >
                <span className="flex items-center gap-1.5">
                  <Swords className="w-4 h-4 text-slate-200" /> Strike
                </span>
                <span className="text-[10px] font-normal text-slate-400">+20 SP · +8 MP</span>
              </button>

              <button
                disabled={!isPlayerTurn || playerFighter.sp < 50}
                onClick={handlePlayerSpecial}
                className="min-h-[50px] px-3 py-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 border border-amber-300 rounded-xl flex flex-col items-center justify-center font-chakra text-sm font-bold cursor-pointer active:scale-95 transition-all"
              >
                <span className="flex items-center gap-1.5 max-w-full truncate">
                  <Flame className="w-4 h-4 shrink-0" />
                  <span className="truncate">{playerFighter.signatureMove.name}</span>
                </span>
                <span className="text-[10px] font-semibold opacity-80">50 SP Signature</span>
              </button>

              <button
                disabled={!isPlayerTurn}
                onClick={handlePlayerDefend}
                className="min-h-[50px] px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-600 rounded-xl flex flex-col items-center justify-center font-chakra text-sm font-bold text-white cursor-pointer active:scale-95 transition-all"
              >
                <span className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-cyan-400" /> Shield
                </span>
                <span className="text-[10px] font-normal text-slate-400">-60% DMG · +12 MP</span>
              </button>

              <button
                disabled={!isPlayerTurn}
                onClick={handlePlayerCharge}
                className="min-h-[50px] px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-600 rounded-xl flex flex-col items-center justify-center font-chakra text-sm font-bold text-white cursor-pointer active:scale-95 transition-all"
              >
                <span className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-400" /> Charge
                </span>
                <span className="text-[10px] font-normal text-slate-400">+35 SP · +18 MP</span>
              </button>
            </div>

            {/* In-Battle Recovery Disks Pouch */}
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
                      disabled={!isPlayerTurn || !canHeal}
                      onClick={() => handleUseBattleRecovery(tier)}
                      className="min-h-[38px] px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-emerald-500/35 rounded-xl flex items-center gap-1.5 font-chakra text-xs font-semibold text-emerald-200 cursor-pointer tabular-nums"
                    >
                      <PixelRecoveryDiskIcon tier={tier} className="w-4 h-4" />
                      <span>
                        {spec.shortName} (+{spec.hpPercent >= 1 ? '100%' : getHealAmountForTier(tier, playerFighter.maxHp)}) · x{stock}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Combat Log */}
            <div className="h-24 bg-slate-950 border border-slate-800 rounded-xl p-2.5 overflow-y-auto font-chakra text-xs space-y-1">
              {battleLogs.map((log) => (
                <div
                  key={log.id}
                  className={
                    log.type === 'special'
                      ? 'text-amber-300 font-semibold'
                      : log.type === 'damage'
                      ? 'text-rose-300'
                      : 'text-slate-300'
                  }
                >
                  {log.text}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VICTORY STATE */}
        {matchState === 'victory' && (
          <div className="relative overflow-hidden py-10 flex flex-col items-center justify-center text-center">
            <PixelConfettiBurst />
            <Trophy className="w-16 h-16 text-amber-400 mb-2 animate-bounce" />
            <h4 className="font-chakra font-bold text-white text-3xl">Victory Achieved!</h4>
            <p className="text-slate-300 text-sm mt-1 max-w-sm">
              Your Digimon fought strategically and earned triumphant glory in the Digital Colosseum.
            </p>
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 my-5 flex flex-wrap items-center justify-center gap-5 font-chakra font-bold text-sm tabular-nums">
              <span className="text-amber-400">+100 Bits</span>
              <span className="text-cyan-400">+30 DP</span>
              <span className="text-emerald-400">+1 Battle Win</span>
              {playerFighter && (
                <span className="text-slate-200">
                  HP Carried Over: {playerFighter.currentHp}/{playerFighter.maxHp}
                </span>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleRematch}
                disabled={Boolean(playerFighter && playerFighter.currentHp <= 0)}
                className="min-h-[44px] bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white font-chakra text-sm px-6 py-3 rounded-xl font-bold shadow-lg shadow-indigo-500/30 cursor-pointer"
              >
                Battle Another Rival
              </button>
              <button
                onClick={handleClaimVictory}
                className="min-h-[44px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-chakra text-sm px-6 py-3 rounded-xl font-bold cursor-pointer"
              >
                Claim Spoils &amp; Return
              </button>
            </div>
          </div>
        )}

        {/* DEFEAT STATE */}
        {matchState === 'defeat' && (
          <div className="py-10 flex flex-col items-center justify-center text-center">
            <h4 className="font-chakra font-bold text-white text-3xl">Defeated in Combat</h4>
            <p className="text-slate-400 text-sm mt-1 max-w-sm">
              Your partner was knocked to 0 HP! Use Recovery Disks or rest outside battle to regenerate HP before fighting again.
            </p>
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 my-5 font-chakra text-sm text-slate-300 tabular-nums">
              +25 Consolation Bits · +8 DP · Remaining HP: 0/{playerFighter?.maxHp ?? persistentMaxHp}
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleClaimDefeat}
                className="min-h-[44px] bg-slate-700 hover:bg-slate-600 text-white font-chakra text-sm px-6 py-3 rounded-xl font-bold cursor-pointer"
              >
                Return &amp; Recover
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
