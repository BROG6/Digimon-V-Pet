import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useReducedMotion } from 'motion/react';
import {
  AttackElement,
  DigimonStage,
  PetState,
  DigimonSpecies,
  DigiEggInfo,
  SpriteMicroMood,
  VisitorGiftReward,
} from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import {
  getEffectiveBattleStats,
  getElementDamageMultiplier,
  getEquippedBattleMoves,
  getOpponentTechniquesForSpecies,
  getSpeciesElementType,
} from '../data/battleTechniques';
import {
  computeColosseumOpponentStats,
  getStageOrderIndex,
  pickColosseumCpuOpponent,
} from '../utils/battleMechanics';
import {
  getEffectivePetCurrentHp,
  getRecoveryStockCount,
  HEAL_ITEM_ORDER,
  HealItemTier,
} from '../utils/carePacing';
import { getActivePartnerAura } from '../utils/companionAddons';
import { DigimonSprite } from './DigimonSprite';
import { RetroPixelAttackVfx } from './RetroPixelAttackVfx';
import { getSpriteArtMode, isSpeciesAllowedInSpriteMode } from '../utils/classic2dSprites';
import {
  PixelMeatIcon,
  PixelSirloinIcon,
  PixelMushroomIcon,
  PixelBerryIcon,
  PixelCarrotIcon,
  PixelBroccoliIcon,
  PixelBananaIcon,
  PixelMelonIcon,
  PixelFishIcon,
  PixelVitaminIcon,
  PixelPoopIcon,
} from './PixelItemIcons';
import { PixelToyBallIcon, PixelLaserOrbIcon } from './PixelFurnitureIcons';
import { sound, triggerHaptic } from '../utils/audio';
import { getBatteryStatus, DeviceBatteryInfo } from '../utils/battery';
import {
  Battery,
  BatteryCharging,
  Clock,
  Sparkles,
  Heart,
  Minimize2,
  Volume2,
  VolumeX,
  Gamepad2,
  Home,
  Smartphone,
  MessageSquare,
  Send,
  LayoutGrid,
  Monitor,
  Shield,
  Swords,
  X
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { getCombinedCombatBonuses } from '../utils/digiChipsAndMastery';
import { fetchDigimonAiDialogue, getContextualQuote, DigimonChatTurn } from '../utils/digimonPersonality';
import { digimonVoice, resolveDigimonVoiceProfile, unlockVoiceAudio } from '../utils/digimonVoice';
import {
  FoodKind,
  FOOD_LABELS,
  getSpeciesFoodAffinity,
  pickDropInVisitor,
  pickSpeciesHabit,
  pickSpontaneousCheckInQuote,
} from '../utils/livingCompanion';
import {
  OverlayPetState,
  GridLayoutPresetId,
  GRID_LAYOUT_PRESETS,
  GRID_RATIOS_CHANGED_EVENT,
  getSavedGridPreset,
  setSavedGridPreset,
  getGridRowRatios,
  OVERLAY_SCALE_CHANGED_EVENT,
  getSavedOverlayScale,
  isFlyingSpecies,
  MAX_ROAM_ROW_RATIO,
  computeRoamableRowYs,
  snapToNearestSurfaceRow,
  computeParabolicJumpPoint,
  stepWaypointFlight,
  pickOffScreenTrigger,
} from '../utils/petOverlayEngine';

export interface FloatInvasionResult {
  won: boolean;
  enemySpeciesId: string;
  enemyName: string;
  enemyStage: DigimonStage;
  remainingHp: number;
  maxHp: number;
  damageTaken: number;
  bitsDelta: number;
  battleExpGain: number;
  dpGain: number;
  happinessDelta: number;
  isBossRift?: boolean;
  dataShardsGain?: number;
  bossCoreGain?: number;
  recoverySmallGain?: number;
  assistsUsed?: number;
}

interface FloatInvasionState {
  id: number;
  phase: 'intro' | 'fighting' | 'resolved';
  isBossRift: boolean;
  enemySpecies: DigimonSpecies;
  enemyName: string;
  enemyStage: DigimonStage;
  enemyX: number;
  enemyY: number;
  enemyFacing: 'left' | 'right';
  enemyAction: 'idle' | 'walk' | 'happy' | 'sick' | 'faint';
  playerHp: number;
  playerMaxHp: number;
  startingPlayerHp: number;
  enemyHp: number;
  enemyMaxHp: number;
  playerOffense: number;
  playerDefense: number;
  playerSpeed: number;
  enemyOffense: number;
  enemyDefense: number;
  enemySpeed: number;
  playerElement: AttackElement;
  enemyElement: AttackElement;
  playerMoveName: string;
  playerMovePower: number;
  playerMoveElement: AttackElement;
  enemyMoveName: string;
  enemyMovePower: number;
  enemyMoveElement: AttackElement;
  nextAttacker: 'player' | 'enemy';
  playerGuardReady: boolean;
  lastAssistAt: number;
  assistsUsed: number;
  assistFeedbackText: string | null;
  playerCritBonus: number;
  playerLifestealPct: number;
  playerBitsMult: number;
  activeStrike: {
    attacker: 'player' | 'enemy';
    damage: number;
    crit: boolean;
    moveName: string;
    element?: AttackElement;
    nonce: number;
  } | null;
  playerLunging: boolean;
  enemyLunging: boolean;
  playerHurtFlash: boolean;
  enemyHurtFlash: boolean;
  won: boolean | null;
  bannerText: string;
}

interface FloatingOverlayProps {
  pet: PetState;
  species?: DigimonSpecies;
  egg?: DigiEggInfo;
  onFeedMeat: () => void;
  onFeedFood?: (food: FoodKind) => { ok: boolean; refused?: boolean } | boolean | void;
  onGiveVitamin: () => { ok: boolean; overused?: boolean } | void;
  onUseRecoveryItem?: (tier: HealItemTier, opts?: { inBattle?: boolean }) => boolean;
  onCleanPoop: () => void;
  onPet: () => void;
  onForageReward?: (reward: 'meat' | 'friends') => void;
  onOpenRoom: () => void;
  onOpenColosseum: () => void;
  onOpenDigivice: () => void;
  onOpenTraining: () => void;
  onOpenStats?: () => void;
  onOpenNativePip?: () => void;
  onUpdatePlayerName?: (name: string) => void;
  onTouchBond?: (kind: 'rub' | 'poke' | 'dangle', bondGain: number) => void;
  onVisitorGift?: (gift: VisitorGiftReward) => void;
  onRoomPlay?: () => void;
  onFloatInvasionComplete?: (result: FloatInvasionResult) => void;
  isOverlayActive: boolean;
  onToggleOverlay: () => void;
  roomExitTrigger?: { nonce: number; speechText?: string } | null;
  onRoomExitComplete?: (nonce: number) => void;
}

const SPRITE_FOOT_OFFSET = 86;
const SPRITE_BOX_WIDTH = 96;
const JUMP_DURATION_MS = 560;
const POOP_HITBOX_SIZE = 44;
const POOP_TOP_SAFE_Y = 84;

interface FloatPoopSpot {
  id: number;
  x: number;
  y: number;
  rowIndex: number;
}

function clampFloatPoopSpot(rawX: number, rawY: number, w: number, h: number): { x: number; y: number } {
  const minX = 12;
  const maxX = Math.max(minX + 20, w - POOP_HITBOX_SIZE - 12);
  const minY = POOP_TOP_SAFE_Y;
  const maxY = Math.max(minY + 32, h - POOP_HITBOX_SIZE - 16);
  return {
    x: Math.round(Math.max(minX, Math.min(maxX, rawX))),
    y: Math.round(Math.max(minY, Math.min(maxY, rawY))),
  };
}

function pickScatteredPoopSpot(
  id: number,
  existing: FloatPoopSpot[],
  w: number,
  h: number,
  rowYs: number[],
  isFlying: boolean
): FloatPoopSpot {
  const minX = 16;
  const maxX = Math.max(minX + 24, w - POOP_HITBOX_SIZE - 16);
  const validRows = rowYs
    .map((ry, idx) => ({ ry, idx }))
    .filter((entry) => entry.ry >= POOP_TOP_SAFE_Y + 36 && entry.ry <= h - 18);

  let best: FloatPoopSpot | null = null;
  let bestMinDist = -1;

  for (let attempt = 0; attempt < 18; attempt++) {
    let candRow = -1;
    let rawY: number;
    if (!isFlying && (validRows.length > 0 || rowYs.length > 0)) {
      const pool = validRows.length > 0 ? validRows : rowYs.map((ry, idx) => ({ ry, idx }));
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      candRow = chosen.idx;
      rawY = chosen.ry - 40;
    } else {
      const minFlyY = Math.max(POOP_TOP_SAFE_Y + 12, h * 0.45);
      const maxFlyY = Math.max(minFlyY + 40, h - POOP_HITBOX_SIZE - 24);
      rawY = minFlyY + Math.random() * (maxFlyY - minFlyY);
    }
    const rawX = minX + Math.random() * (maxX - minX);
    const clamped = clampFloatPoopSpot(rawX, rawY, w, h);

    let minDist = Number.POSITIVE_INFINITY;
    for (const spot of existing) {
      const d = Math.hypot(clamped.x - spot.x, clamped.y - spot.y);
      if (d < minDist) minDist = d;
    }
    if (minDist > bestMinDist) {
      bestMinDist = minDist;
      best = { id, x: clamped.x, y: clamped.y, rowIndex: candRow };
    }
    if (minDist >= 56) break;
  }

  return best || { id, ...clampFloatPoopSpot(w * 0.5, h * 0.7, w, h), rowIndex: -1 };
}

const PRESET_ORDER: GridLayoutPresetId[] = ['asus-4row', 'compact-5row', 'dock-only'];

const FLOAT_EVO_SPARKS = Array.from({ length: 12 }, (_, idx) => {
  const angle = (idx * (360 / 12) * Math.PI) / 180;
  const dist = 36 + (idx % 3) * 14;
  return {
    id: idx,
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist),
    size: idx % 2 === 0 ? 5 : 4,
    delay: (idx % 4) * 0.04,
  };
});

export const FloatingOverlay: React.FC<FloatingOverlayProps> = ({
  pet,
  species,
  egg,
  onFeedMeat,
  onFeedFood,
  onGiveVitamin,
  onUseRecoveryItem,
  onCleanPoop,
  onPet,
  onForageReward,
  onOpenRoom,
  onOpenColosseum,
  onOpenDigivice,
  onOpenTraining: _onOpenTraining,
  onOpenNativePip,
  onUpdatePlayerName,
  onTouchBond,
  onVisitorGift,
  onRoomPlay,
  onFloatInvasionComplete,
  isOverlayActive,
  onToggleOverlay,
  roomExitTrigger,
  onRoomExitComplete,
}) => {
  const winW = typeof window !== 'undefined' ? window.innerWidth : 380;
  const winH = typeof window !== 'undefined' ? window.innerHeight : 760;

  const [gridPreset, setGridPreset] = useState<GridLayoutPresetId>(() => getSavedGridPreset());
  const [floatScale, setFloatScale] = useState<number>(() => getSavedOverlayScale());

  useEffect(() => {
    const onScaleChange = () => setFloatScale(getSavedOverlayScale());
    window.addEventListener(OVERLAY_SCALE_CHANGED_EVENT, onScaleChange);
    return () => window.removeEventListener(OVERLAY_SCALE_CHANGED_EVENT, onScaleChange);
  }, []);

  const initialRowYs = computeRoamableRowYs(winH, getGridRowRatios(getSavedGridPreset()));
  const initialY = (initialRowYs[initialRowYs.length - 1] ?? winH - 120) - SPRITE_FOOT_OFFSET;
  const initialX = Math.max(16, winW / 2 - 48);

  const xMotion = useMotionValue(initialX);
  const yMotion = useMotionValue(initialY);

  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [currentAction, setCurrentAction] = useState<'idle' | 'walk' | 'sleep' | 'sick' | 'faint' | 'eat' | 'happy' | 'sit' | 'poop'>('idle');
  const [floatMicroMood, setFloatMicroMood] = useState<SpriteMicroMood | null>(null);
  const [activeEatItem, setActiveEatItem] = useState<'meat' | 'vitamin' | 'sirloin' | 'mushroom' | 'berry' | 'carrot' | 'broccoli' | 'banana' | 'melon' | 'fish'>('meat');
  const [speechBubble, setSpeechBubble] = useState<string | null>(null);
  const [bubblePlacement, setBubblePlacement] = useState<{ align: 'left' | 'center' | 'right'; below: boolean }>({
    align: 'center',
    below: false,
  });
  const [carriedItem, setCarriedItem] = useState<'meat' | null>(null);
  const [dustMote, setDustMote] = useState<{ id: number; x: number; y: number; vx: number; vy: number } | null>(null);
  const [floatBall, setFloatBall] = useState<{
    id: number;
    lastActiveAt: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    rotation: number;
    dragging: boolean;
    lastKickAt: number;
  } | null>(null);
  const [floatVisitor, setFloatVisitor] = useState<{
    species: DigimonSpecies;
    greeting: string;
    reply: string;
    gift: VisitorGiftReward;
    x: number;
    y: number;
    claimed: boolean;
  } | null>(null);
  const [isOffScreenHidden, setIsOffScreenHidden] = useState<boolean>(false);
  const [isEvolvingFlash, setIsEvolvingFlash] = useState<boolean>(false);
  const prefersReducedMotion = useReducedMotion();
  const [isDraggingPet, setIsDraggingPet] = useState<boolean>(false);
  const [isOverDismissZone, setIsOverDismissZone] = useState<boolean>(false);
  const [poopSpots, setPoopSpots] = useState<FloatPoopSpot[]>([]);
  const [isFloatLaserMode, setIsFloatLaserMode] = useState<boolean>(false);
  const [floatLaser, setFloatLaser] = useState<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });
  const [floatTossedFood, setFloatTossedFood] = useState<{
    id: number;
    food: FoodKind;
    x: number;
    y: number;
    vx: number;
    vy: number;
    rotation: number;
  } | null>(null);
  const [floatInvasion, setFloatInvasion] = useState<FloatInvasionState | null>(null);
  const [unconsciousAfterLoss, setUnconsciousAfterLoss] = useState<boolean>(false);

  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isChatInputOpen, setIsChatInputOpen] = useState<boolean>(false);
  const [chatInputText, setChatInputText] = useState<string>('');
  const [isEditingOverlayName, setIsEditingOverlayName] = useState<boolean>(false);
  const [draftOverlayName, setDraftOverlayName] = useState<string>(pet.playerName || '');
  const [chatHistory, setChatHistory] = useState<DigimonChatTurn[]>([]);
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  const [battery, setBattery] = useState<DeviceBatteryInfo>({ level: 85, charging: false, supported: false });
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('');
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());

  const floatInvasionRef = useRef<FloatInvasionState | null>(null);
  floatInvasionRef.current = floatInvasion;
  const onFloatInvasionCompleteRef = useRef(onFloatInvasionComplete);
  onFloatInvasionCompleteRef.current = onFloatInvasionComplete;
  const lastInvasionAtRef = useRef<number>(0);
  const floatOpenedAtRef = useRef<number>(Date.now());
  const resolvedInvasionIdRef = useRef<number>(0);

  const isDraggingRef = useRef<boolean>(false);
  const isMenuOpenRef = useRef<boolean>(false);
  isMenuOpenRef.current = isMenuOpen;
  const eatLockUntilRef = useRef<number>(0);
  const speechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const carriedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const poopAnimTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const microMoodTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visitorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapCountRef = useRef<number>(0);
  const lastTapMsRef = useRef<number>(0);
  const singleTapPokeTimesRef = useRef<number[]>([]);
  const dragStartXRef = useRef<number>(0);
  const lastDragXRef = useRef<number>(0);
  const dragDirRef = useRef<number>(0);
  const dragFlipCountRef = useRef<number>(0);
  const rubTriggeredDuringDragRef = useRef<boolean>(false);
  const prevSpeciesIdRef = useRef<string | undefined>(species?.id);
  const prevPoopCountRef = useRef<number>(pet.poopCount);
  const wasActiveForPoopRef = useRef<boolean>(false);
  const nextPoopIdRef = useRef<number>(1);
  const dustMoteRef = useRef<{ id: number; x: number; y: number; vx: number; vy: number } | null>(null);
  dustMoteRef.current = dustMote;
  const floatBallRef = useRef<{
    id: number;
    lastActiveAt: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    rotation: number;
    dragging: boolean;
    lastKickAt: number;
  } | null>(null);
  floatBallRef.current = floatBall;
  const floatBallDragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    lastClientX: number;
    lastClientY: number;
    lastTime: number;
    vxSample: number;
    vySample: number;
  }>({
    active: false,
    pointerId: null,
    lastClientX: 0,
    lastClientY: 0,
    lastTime: 0,
    vxSample: 0,
    vySample: 0,
  });
  const lastFloatToyBondAtRef = useRef<number>(0);
  const floatLaserRef = useRef(floatLaser);
  floatLaserRef.current = floatLaser;
  const floatTossedFoodRef = useRef(floatTossedFood);
  floatTossedFoodRef.current = floatTossedFood;
  const activeFood: FoodKind = pet.lastFedFood || 'meat';
  const getFoodStock = (food: FoodKind): number => {
    if (food === 'meat') return pet.bigMeatStock;
    if (food === 'sirloin') return pet.sirloinStock ?? 0;
    if (food === 'mushroom') return pet.mushroomStock ?? 0;
    if (food === 'berry') return pet.berryStock ?? 0;
    if (food === 'carrot') return pet.carrotStock ?? 0;
    if (food === 'broccoli') return pet.broccoliStock ?? 0;
    if (food === 'banana') return pet.bananaStock ?? 0;
    if (food === 'melon') return pet.melonStock ?? 0;
    return pet.fishStock ?? 0;
  };
  const activeFoodStock = getFoodStock(activeFood);
  const activeFoodShort =
    activeFood === 'meat'
      ? 'MEAT'
      : activeFood === 'sirloin'
      ? 'SIRLOIN'
      : activeFood === 'mushroom'
      ? 'SHROOM'
      : activeFood === 'berry'
      ? 'BERRY'
      : activeFood === 'carrot'
      ? 'CARROT'
      : activeFood === 'broccoli'
      ? 'BROCC'
      : activeFood === 'banana'
      ? 'BANANA'
      : activeFood === 'melon'
      ? 'MELON'
      : 'FISH';
  const activeFoodRef = useRef<FoodKind>(activeFood);
  activeFoodRef.current = activeFood;
  const activeFoodStockRef = useRef<number>(activeFoodStock);
  activeFoodStockRef.current = activeFoodStock;
  const petFoodContextRef = useRef({ speciesId: pet.currentSpeciesId, species });
  petFoodContextRef.current = { speciesId: pet.currentSpeciesId, species };
  const onFeedMeatRef = useRef(onFeedMeat);
  onFeedMeatRef.current = onFeedMeat;
  const onFeedFoodRef = useRef(onFeedFood);
  onFeedFoodRef.current = onFeedFood;
  const onRoomPlayRef = useRef(onRoomPlay);
  onRoomPlayRef.current = onRoomPlay;
  const onTouchBondRef = useRef(onTouchBond);
  onTouchBondRef.current = onTouchBond;
  const onVisitorGiftRef = useRef(onVisitorGift);
  onVisitorGiftRef.current = onVisitorGift;
  const isFlying = isFlyingSpecies(species);
  const isPetSleeping = Boolean(pet.isSleeping || pet.lightsOff);
  const petCurrentEffectiveHp =
    pet.stage !== 'egg' && !pet.isDead && !pet.isFrozen
      ? getEffectivePetCurrentHp(pet, getEffectiveBattleStats(pet, species).maxHp)
      : 1;
  const isUnconscious =
    pet.stage !== 'egg' && !pet.isDead && !pet.isFrozen && (unconsciousAfterLoss || petCurrentEffectiveHp <= 0);
  const nextEmergencyTier: HealItemTier | null =
    HEAL_ITEM_ORDER.find((t) => getRecoveryStockCount(pet, t) > 0) ?? null;
  const totalRecoveryDiskCount = HEAL_ITEM_ORDER.reduce(
    (sum, t) => sum + getRecoveryStockCount(pet, t),
    0
  );

  useEffect(() => {
    if (petCurrentEffectiveHp > 0 && unconsciousAfterLoss) {
      setUnconsciousAfterLoss(false);
    }
  }, [petCurrentEffectiveHp, unconsciousAfterLoss]);

  useEffect(() => {
    if (isUnconscious && !floatInvasionRef.current) {
      setCurrentAction('faint');
    }
  }, [isUnconscious]);

  const isUnconsciousRef = useRef<boolean>(isUnconscious);
  isUnconsciousRef.current = isUnconscious;

  const petVitalsRef = useRef({
    hunger: pet.hunger,
    happiness: pet.happiness,
    isSick: pet.isSick,
    isSleeping: isPetSleeping,
    isUnconscious,
  });
  petVitalsRef.current = {
    hunger: pet.hunger,
    happiness: pet.happiness,
    isSick: pet.isSick,
    isSleeping: isPetSleeping,
    isUnconscious,
  };

  const onForageRewardRef = useRef(onForageReward);
  onForageRewardRef.current = onForageReward;

  const onRoomExitCompleteRef = useRef(onRoomExitComplete);
  onRoomExitCompleteRef.current = onRoomExitComplete;
  const pendingRoomExitNonceRef = useRef<number | null>(null);
  const lastRoomExitNonceRef = useRef<number | null>(null);
  const roomExitSprintAtRef = useRef<number>(0);
  const roomExitSpeedRef = useRef<number>(10);
  const startRoomExitRef = useRef<((speechText?: string, nonce?: number) => void) | null>(null);

  const physicsRef = useRef<{
    petState: OverlayPetState;
    offScreenPhase: 'none' | 'exiting' | 'hidden' | 'entering';
    posX: number;
    posY: number;
    targetX: number;
    targetY: number;
    rowIndex: number;
    jumpStartX: number;
    jumpStartY: number;
    jumpEndX: number;
    jumpEndY: number;
    jumpTargetRow: number;
    jumpStartMs: number;
    stateUntilMs: number;
    offScreenWakeMs: number;
    lastOffScreenAtMs: number;
    exitToRight: boolean;
    enterFromTop: boolean;
    forageKind: 'initial_entry' | 'forage_meat' | 'visit_friends' | 'room_exit';
    cyclesSinceForage: number;
    hoverPhase: number;
  }>({
    petState: isFlying ? 'FLYING' : 'IDLE',
    offScreenPhase: 'none',
    posX: initialX,
    posY: initialY,
    targetX: initialX,
    targetY: initialY,
    rowIndex: Math.max(0, initialRowYs.length - 1),
    jumpStartX: initialX,
    jumpStartY: initialY,
    jumpEndX: initialX,
    jumpEndY: initialY,
    jumpTargetRow: Math.max(0, initialRowYs.length - 1),
    jumpStartMs: 0,
    stateUntilMs: Date.now() + 1400,
    offScreenWakeMs: 0,
    lastOffScreenAtMs: Date.now(),
    exitToRight: true,
    enterFromTop: false,
    forageKind: 'forage_meat',
    cyclesSinceForage: 0,
    hoverPhase: 0,
  });

  // Initialize battery and clock
  useEffect(() => {
    getBatteryStatus().then((b) => setBattery(b));

    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const timer = setInterval(updateTime, 10000);
    return () => clearInterval(timer);
  }, []);

  // Re-snap grounded pet immediately when grid preset changes
  const handleCycleGridPreset = () => {
    sound.playButton();
    const nextIdx = (PRESET_ORDER.indexOf(gridPreset) + 1) % PRESET_ORDER.length;
    const nextPreset = PRESET_ORDER[nextIdx];
    setSavedGridPreset(nextPreset);
    setGridPreset(nextPreset);

    const w = typeof window !== 'undefined' ? window.innerWidth : 380;
    const h = typeof window !== 'undefined' ? window.innerHeight : 760;
    const rowYs = computeRoamableRowYs(h, getGridRowRatios(nextPreset));
    if (!isFlying) {
      const p = physicsRef.current;
      const snapped = snapToNearestSurfaceRow(p.posY + SPRITE_FOOT_OFFSET, rowYs);
      p.rowIndex = snapped.rowIndex;
      p.posY = snapped.y - SPRITE_FOOT_OFFSET;
      yMotion.set(p.posY);
    }
    setPoopSpots((prev) =>
      prev.map((spot) => {
        if (!isFlying && spot.rowIndex >= 0 && rowYs.length > 0) {
          const idx = Math.max(0, Math.min(spot.rowIndex, rowYs.length - 1));
          return {
            ...spot,
            rowIndex: idx,
            ...clampFloatPoopSpot(spot.x, rowYs[idx] - 40, w, h),
          };
        }
        return { ...spot, ...clampFloatPoopSpot(spot.x, spot.y, w, h) };
      })
    );
  };

  useEffect(() => {
    const syncLayoutMetrics = () => {
      const nextPreset = getSavedGridPreset();
      setGridPreset(nextPreset);
      const w = typeof window !== 'undefined' ? window.innerWidth : 380;
      const h = typeof window !== 'undefined' ? window.innerHeight : 760;
      const rowYs = computeRoamableRowYs(h, getGridRowRatios(nextPreset));
      if (!isFlying) {
        const p = physicsRef.current;
        const idx = Math.max(0, Math.min(p.rowIndex, rowYs.length - 1));
        p.rowIndex = idx;
        p.posY = (rowYs[idx] ?? h - 120) - SPRITE_FOOT_OFFSET;
        yMotion.set(p.posY);
      }
      setPoopSpots((prev) =>
        prev.map((spot) => {
          if (!isFlying && spot.rowIndex >= 0 && rowYs.length > 0) {
            const idx = Math.max(0, Math.min(spot.rowIndex, rowYs.length - 1));
            return {
              ...spot,
              rowIndex: idx,
              ...clampFloatPoopSpot(spot.x, rowYs[idx] - 40, w, h),
            };
          }
          return { ...spot, ...clampFloatPoopSpot(spot.x, spot.y, w, h) };
        })
      );
    };
    window.addEventListener(GRID_RATIOS_CHANGED_EVENT, syncLayoutMetrics);
    window.addEventListener('resize', syncLayoutMetrics);
    return () => {
      window.removeEventListener(GRID_RATIOS_CHANGED_EVENT, syncLayoutMetrics);
      window.removeEventListener('resize', syncLayoutMetrics);
    };
  }, [isFlying, yMotion]);

  const updateBubblePlacement = () => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 380;
    const px = xMotion.get();
    const py = yMotion.get();
    const align: 'left' | 'center' | 'right' =
      px < 90 ? 'left' : px + SPRITE_BOX_WIDTH > w - 90 ? 'right' : 'center';
    const below = py < 150;
    setBubblePlacement({ align, below });
  };

  // Show speech helper for state engine & user interactions
  const showShortSpeech = (msg: string, durationMs: number = 4500) => {
    if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
    updateBubblePlacement();
    setSpeechBubble(msg);
    const readMs = Math.max(durationMs, Math.min(9500, 2600 + msg.length * 45));
    speechTimerRef.current = setTimeout(() => {
      setSpeechBubble(null);
    }, readMs);
  };

  const triggerFloatMicroMood = (mood: SpriteMicroMood, durationMs: number = 2200) => {
    if (microMoodTimerRef.current) clearTimeout(microMoodTimerRef.current);
    setFloatMicroMood(mood);
    microMoodTimerRef.current = setTimeout(() => {
      setFloatMicroMood(null);
    }, durationMs);
  };

  const wasOverlayActiveRef = useRef<boolean>(false);

  // Main 5-State Overlay Engine Loop (~30fps)
  useEffect(() => {
    if (!isOverlayActive) {
      wasOverlayActiveRef.current = false;
      return;
    }

    const justActivated = !wasOverlayActiveRef.current;
    wasOverlayActiveRef.current = true;

    const getBounds = () => {
      const w = typeof window !== 'undefined' ? window.innerWidth : 380;
      const h = typeof window !== 'undefined' ? window.innerHeight : 760;
      const rowYs = computeRoamableRowYs(h, getGridRowRatios(gridPreset));
      const minX = 12;
      const maxX = Math.max(minX + 40, w - SPRITE_BOX_WIDTH - 12);
      const minSkyY = 76;
      const maxAppFootY = rowYs[rowYs.length - 1] ?? Math.round(h * MAX_ROAM_ROW_RATIO);
      const maxSkyY = Math.max(minSkyY + 80, maxAppFootY - SPRITE_FOOT_OFFSET);
      return { w, h, rowYs, minX, maxX, minSkyY, maxSkyY };
    };

    if (isPetSleeping) {
      const p = physicsRef.current;
      const { rowYs, minX, maxX, minSkyY, maxSkyY } = getBounds();
      p.petState = 'IDLE';
      p.offScreenPhase = 'none';
      setIsOffScreenHidden(false);
      p.posX = Math.max(minX, Math.min(maxX, p.posX));
      if (!isFlying) {
        const snapped = snapToNearestSurfaceRow(p.posY + SPRITE_FOOT_OFFSET, rowYs);
        p.rowIndex = snapped.rowIndex;
        p.posY = snapped.y - SPRITE_FOOT_OFFSET;
      } else {
        p.posY = Math.max(minSkyY, Math.min(maxSkyY, p.posY));
      }
      xMotion.set(p.posX);
      yMotion.set(p.posY);
      setCurrentAction('sleep');
      return;
    }

    setCurrentAction((prev) => (prev === 'sleep' ? (petVitalsRef.current.isSick ? 'sick' : 'idle') : prev));

    const pickFlyWaypoint = (p: typeof physicsRef.current) => {
      const { minX, maxX, minSkyY, maxSkyY } = getBounds();
      p.targetX = minX + Math.random() * (maxX - minX);
      p.targetY = minSkyY + Math.random() * (maxSkyY - minSkyY);
      setFacing(p.targetX >= p.posX ? 'right' : 'left');
    };

    const chooseNextBehavior = (now: number) => {
      const p = physicsRef.current;
      const { w, rowYs, minX, maxX } = getBounds();

      if (isFlying) {
        p.petState = 'FLYING';
        pickFlyWaypoint(p);
        setCurrentAction('walk');
        return;
      }

      p.rowIndex = Math.max(0, Math.min(p.rowIndex, rowYs.length - 1));

      if (rowYs.length > 1 && Math.random() < 0.42) {
        let nextRow = p.rowIndex;
        if (p.rowIndex === 0) {
          nextRow = 1;
        } else if (p.rowIndex === rowYs.length - 1) {
          nextRow = p.rowIndex - 1;
        } else {
          nextRow = Math.random() < 0.5 ? p.rowIndex - 1 : p.rowIndex + 1;
        }
        p.jumpStartX = p.posX;
        p.jumpStartY = p.posY;
        p.jumpTargetRow = nextRow;
        p.jumpEndX = minX + Math.random() * (maxX - minX);
        p.jumpEndY = rowYs[nextRow] - SPRITE_FOOT_OFFSET;
        p.jumpStartMs = now;
        p.petState = 'JUMPING';
        setFacing(p.jumpEndX >= p.jumpStartX ? 'right' : 'left');
        setCurrentAction('walk');
      } else {
        p.petState = 'WALKING_GRID';
        let nextX = minX + Math.random() * (maxX - minX);
        if (Math.abs(nextX - p.posX) < 36) {
          nextX = p.posX < w * 0.45 ? maxX - 10 : minX + 10;
        }
        p.targetX = nextX;
        p.targetY = rowYs[p.rowIndex] - SPRITE_FOOT_OFFSET;
        setFacing(p.targetX >= p.posX ? 'right' : 'left');
        setCurrentAction('walk');
      }
    };

    const startOffScreen = (kind: 'forage_meat' | 'visit_friends') => {
      const p = physicsRef.current;
      const { w } = getBounds();
      p.cyclesSinceForage = 0;
      p.lastOffScreenAtMs = Date.now();
      p.petState = 'OFF_SCREEN';
      p.offScreenPhase = 'exiting';
      p.forageKind = kind;
      p.exitToRight = p.posX > w * 0.4;
      p.targetX = p.exitToRight ? w + 120 : -140;
      setFacing(p.exitToRight ? 'right' : 'left');
      setCurrentAction('walk');
      setIsMenuOpen(false);
      showShortSpeech(
        kind === 'forage_meat' ? 'Going foraging for food! 🍖' : 'Visiting Digi-friends! 👋',
        2600
      );
    };

    startRoomExitRef.current = (speechText?: string, nonce?: number) => {
      const p = physicsRef.current;
      if (typeof nonce === 'number') {
        pendingRoomExitNonceRef.current = nonce;
      }
      if (p.petState === 'OFF_SCREEN' && p.offScreenPhase === 'hidden') {
        const doneNonce = pendingRoomExitNonceRef.current;
        pendingRoomExitNonceRef.current = null;
        p.offScreenPhase = 'none';
        p.forageKind = 'forage_meat';
        p.petState = isFlying ? 'FLYING' : 'IDLE';
        if (doneNonce !== null) {
          onRoomExitCompleteRef.current?.(doneNonce);
        }
        return;
      }

      const { w } = getBounds();
      const petCenterX = p.posX + SPRITE_BOX_WIDTH * 0.5;
      p.petState = 'OFF_SCREEN';
      p.offScreenPhase = 'exiting';
      p.forageKind = 'room_exit';
      p.exitToRight = petCenterX >= w * 0.5;
      p.targetX = p.exitToRight ? w + 110 : -130;
      const dist = Math.abs(p.targetX - p.posX);
      // Keep sprint crisp (~0.85s) across phone and desktop viewports
      roomExitSpeedRef.current = Math.max(9, Math.min(28, dist / 26));
      roomExitSprintAtRef.current = Date.now() + 240;
      eatLockUntilRef.current = 0;
      isMenuOpenRef.current = false;
      setIsOffScreenHidden(false);
      setIsMenuOpen(false);
      setFacing(p.exitToRight ? 'right' : 'left');
      setCurrentAction('happy');
      showShortSpeech(speechText || 'Going to my room! 🏠', 2200);
    };

    const completeCycle = (now: number) => {
      const p = physicsRef.current;
      p.cyclesSinceForage += 1;
      const decision = pickOffScreenTrigger({
        hunger: petVitalsRef.current.hunger,
        happiness: petVitalsRef.current.happiness,
        cyclesSinceForage: p.cyclesSinceForage,
        lastOffScreenAtMs: p.lastOffScreenAtMs,
        nowMs: now,
      });

      if (decision.trigger) {
        startOffScreen(decision.kind);
        return;
      }

      if (Math.random() < 0.78) {
        p.petState = 'IDLE';
        p.stateUntilMs = now + 5500 + Math.random() * 6000;
        setCurrentAction(
          petVitalsRef.current.isSick
            ? 'sick'
            : Math.random() < 0.4
            ? 'sit'
            : 'idle'
        );
      } else {
        chooseNextBehavior(now);
      }
    };

    const finishReEntry = (now: number) => {
      const p = physicsRef.current;
      const wasInitialEntry = p.forageKind === 'initial_entry';
      p.offScreenPhase = 'none';
      p.lastOffScreenAtMs = now;
      p.petState = isFlying ? 'FLYING' : 'IDLE';
      p.stateUntilMs = now + 3500;

      if (wasInitialEntry) {
        p.forageKind = 'forage_meat';
        setCurrentAction(petVitalsRef.current.isSick ? 'sick' : 'idle');
        if (isFlying) {
          pickFlyWaypoint(p);
          setCurrentAction('walk');
        }
        return;
      }

      setCurrentAction(petVitalsRef.current.isSick ? 'sick' : 'happy');

      if (p.forageKind === 'forage_meat') {
        setCarriedItem('meat');
        showShortSpeech('Found Big Meat! 🍖 (+1 Stock)', 3200);
        onForageRewardRef.current?.('meat');
        if (carriedTimerRef.current) clearTimeout(carriedTimerRef.current);
        carriedTimerRef.current = setTimeout(() => {
          setCarriedItem(null);
        }, 2200);
      } else {
        showShortSpeech('Back from visiting friends! 🤝', 3600);
        onForageRewardRef.current?.('friends');
      }
      sound.playAlert();
    };

    if (justActivated && !pet.isFrozen) {
      const p = physicsRef.current;
      const { w, h, rowYs } = getBounds();
      p.petState = 'OFF_SCREEN';
      p.offScreenPhase = 'entering';
      p.enterFromTop = false;
      p.forageKind = 'initial_entry';
      p.posX = -SPRITE_BOX_WIDTH - 12;
      if (isFlying) {
        p.posY = h * 0.38;
        p.targetY = p.posY;
      } else {
        p.rowIndex = Math.max(0, rowYs.length - 1);
        p.posY = (rowYs[p.rowIndex] ?? h - 120) - SPRITE_FOOT_OFFSET;
        p.targetY = p.posY;
      }
      p.targetX = Math.max(36, Math.round((w - SPRITE_BOX_WIDTH) * 0.36));
      xMotion.set(p.posX);
      yMotion.set(p.posY);
      setIsOffScreenHidden(false);
      setFacing('right');
      setCurrentAction('walk');
    } else if (!isFlying && physicsRef.current.petState !== 'OFF_SCREEN') {
      const { rowYs } = getBounds();
      const snapped = snapToNearestSurfaceRow(physicsRef.current.posY + SPRITE_FOOT_OFFSET, rowYs);
      physicsRef.current.rowIndex = snapped.rowIndex;
      physicsRef.current.posY = snapped.y - SPRITE_FOOT_OFFSET;
      yMotion.set(physicsRef.current.posY);
    } else if (isFlying && physicsRef.current.petState !== 'FLYING' && physicsRef.current.petState !== 'OFF_SCREEN') {
      physicsRef.current.petState = 'FLYING';
      pickFlyWaypoint(physicsRef.current);
    }

    if (justActivated) {
      floatOpenedAtRef.current = Date.now();
    }

    const tick = setInterval(() => {
      const p = physicsRef.current;
      if (p.petState === 'OFF_SCREEN' && p.forageKind === 'room_exit' && p.offScreenPhase === 'exiting') {
        const now = Date.now();
        if (now < roomExitSprintAtRef.current) {
          return;
        }
        const { w } = getBounds();
        setCurrentAction('walk');
        const speed = roomExitSpeedRef.current;
        p.posX += p.exitToRight ? speed : -speed;
        xMotion.set(p.posX);
        if ((p.exitToRight && p.posX >= w + 90) || (!p.exitToRight && p.posX <= -120)) {
          const doneNonce = pendingRoomExitNonceRef.current;
          pendingRoomExitNonceRef.current = null;
          p.offScreenPhase = 'none';
          p.forageKind = 'forage_meat';
          p.petState = isFlying ? 'FLYING' : 'IDLE';
          if (doneNonce !== null) {
            onRoomExitCompleteRef.current?.(doneNonce);
          }
        }
        return;
      }
      if (
        isDraggingRef.current ||
        isMenuOpenRef.current ||
        isChatInputOpen ||
        petVitalsRef.current.isSleeping ||
        isUnconsciousRef.current ||
        Boolean(floatInvasionRef.current) ||
        Date.now() < eatLockUntilRef.current
      ) {
        return;
      }

      const now = Date.now();
      const { w, h, rowYs, minX, maxX } = getBounds();

      // Priority 1: Steer toward tossed snack if active!
      const foodObj = floatTossedFoodRef.current;
      if (foodObj && !isOffScreenHidden) {
        const floorY = h - 56;
        let nx = foodObj.x + foodObj.vx;
        let nvy = foodObj.vy + 0.55;
        let ny = foodObj.y + nvy;
        let nvx = foodObj.vx;
        if (nx <= 14) {
          nx = 14;
          nvx = Math.abs(nvx) * 0.85;
        } else if (nx >= w - 46) {
          nx = w - 46;
          nvx = -Math.abs(nvx) * 0.85;
        }
        if (ny >= floorY) {
          ny = floorY;
          nvy = Math.abs(nvy) > 1.8 ? -Math.abs(nvy) * 0.62 : 0;
          nvx *= 0.92;
        } else if (ny < 76) {
          ny = 76;
          nvy = Math.abs(nvy) * 0.6;
        }

        const petCenterX = p.posX + SPRITE_BOX_WIDTH * 0.5;
        const petCenterY = p.posY + 46;
        const dxToMeat = nx + 16 - petCenterX;
        const dyToMeat = ny + 16 - petCenterY;
        const distToMeat = Math.hypot(dxToMeat, dyToMeat);

        if (distToMeat <= 44) {
          setFloatTossedFood(null);
          const feedRes = onFeedFoodRef.current
            ? onFeedFoodRef.current(foodObj.food)
            : foodObj.food === 'meat'
            ? (onFeedMeatRef.current?.(), { ok: true })
            : { ok: false };
          const wasRefused =
            typeof feedRes === 'object' && feedRes !== null && Boolean(feedRes.refused);
          const wasBlocked =
            feedRes === false || (typeof feedRes === 'object' && feedRes !== null && !feedRes.ok);

          if (wasRefused) {
            sound.playNudgeAnnoyed();
            triggerHaptic('alert');
            triggerFloatMicroMood('annoyed', 2100);
            showShortSpeech(`Blech! No ${FOOD_LABELS[foodObj.food]}! 💢`, 2800);
            return;
          }
          if (wasBlocked) {
            return;
          }

          eatLockUntilRef.current = now + 2200;
          setActiveEatItem(foodObj.food);
          setCurrentAction('eat');
          onTouchBondRef.current?.('rub', 2);
          onRoomPlayRef.current?.();
          sound.playEat();
          triggerHaptic('success');
          const { speciesId: ctxSpeciesId, species: ctxSpecies } = petFoodContextRef.current;
          const catchAffinity = getSpeciesFoodAffinity(ctxSpeciesId, ctxSpecies, foodObj.food);
          if (catchAffinity.level !== 'neutral') {
            triggerFloatMicroMood(catchAffinity.microMood || 'purr', 2200);
            showShortSpeech(catchAffinity.reactionLine, 2800);
          } else {
            triggerFloatMicroMood('purr', 2200);
            showShortSpeech(`Caught the flying ${FOOD_LABELS[foodObj.food]}! Yum! ✨`, 2600);
          }
          window.setTimeout(() => {
            setCurrentAction('happy');
            window.setTimeout(() => {
              setCurrentAction(petVitalsRef.current.isSleeping ? 'sleep' : petVitalsRef.current.isSick ? 'sick' : 'idle');
            }, 900);
          }, 1200);
          return;
        }

        setFloatTossedFood({
          ...foodObj,
          x: nx,
          y: ny,
          vx: nvx,
          vy: nvy,
          rotation: (foodObj.rotation + nvx * 9) % 360,
        });

        p.posX = Math.max(minX, Math.min(maxX, p.posX + Math.sign(dxToMeat) * Math.min(3.6, Math.abs(dxToMeat))));
        if (isFlying) {
          p.posY = Math.max(76, Math.min(h - 120, p.posY + Math.sign(dyToMeat) * Math.min(3.2, Math.abs(dyToMeat))));
        } else {
          const snapped = snapToNearestSurfaceRow(ny + 24, rowYs);
          p.rowIndex = snapped.rowIndex;
          const targetRowY = (rowYs[p.rowIndex] ?? h - 120) - SPRITE_FOOT_OFFSET;
          p.posY += Math.sign(targetRowY - p.posY) * Math.min(4.2, Math.abs(targetRowY - p.posY));
        }
        setFacing(dxToMeat >= 0 ? 'right' : 'left');
        setCurrentAction('walk');
        xMotion.set(p.posX);
        yMotion.set(p.posY);
        return;
      }

      // Priority 2: Follow Holo-Laser dot while pointer is held down!
      const laserObj = floatLaserRef.current;
      if (laserObj.active && !isOffScreenHidden) {
        const petCenterX = p.posX + SPRITE_BOX_WIDTH * 0.5;
        const petCenterY = p.posY + 46;
        const dx = laserObj.x - petCenterX;
        const dy = laserObj.y - petCenterY;
        setFacing(dx >= 0 ? 'right' : 'left');

        if (Math.hypot(dx, dy) <= 32) {
          setCurrentAction('happy');
          triggerFloatMicroMood('purr', 1500);
          if (now - lastFloatToyBondAtRef.current >= 4500) {
            lastFloatToyBondAtRef.current = now;
            sound.playChirp();
            triggerHaptic('light');
            onTouchBondRef.current?.('rub', 1);
            onRoomPlayRef.current?.();
            showShortSpeech('Caught the Holo-Laser! 🔆', 1800);
          }
        } else {
          const speed = 3.8;
          p.posX = Math.max(minX, Math.min(maxX, p.posX + Math.sign(dx) * Math.min(speed, Math.abs(dx))));
          if (isFlying) {
            p.posY = Math.max(76, Math.min(h - 120, p.posY + Math.sign(dy) * Math.min(speed, Math.abs(dy))));
          } else {
            const snapped = snapToNearestSurfaceRow(laserObj.y + 16, rowYs);
            p.rowIndex = snapped.rowIndex;
            const targetRowY = (rowYs[p.rowIndex] ?? h - 120) - SPRITE_FOOT_OFFSET;
            p.posY += Math.sign(targetRowY - p.posY) * Math.min(4.5, Math.abs(targetRowY - p.posY));
          }
          setCurrentAction('walk');
          triggerFloatMicroMood('curious', 900);
          xMotion.set(p.posX);
          yMotion.set(p.posY);
        }
        return;
      }

      switch (p.petState) {
        case 'WALKING_GRID': {
          const speed = 2.4;
          const dx = p.targetX - p.posX;
          if (Math.abs(dx) <= speed) {
            p.posX = p.targetX;
            p.posY = rowYs[Math.min(p.rowIndex, rowYs.length - 1)] - SPRITE_FOOT_OFFSET;
            xMotion.set(p.posX);
            yMotion.set(p.posY);
            completeCycle(now);
          } else {
            p.posX += dx > 0 ? speed : -speed;
            p.posY = rowYs[Math.min(p.rowIndex, rowYs.length - 1)] - SPRITE_FOOT_OFFSET;
            xMotion.set(p.posX);
            yMotion.set(p.posY);
          }
          break;
        }

        case 'JUMPING': {
          const t = (now - p.jumpStartMs) / JUMP_DURATION_MS;
          if (t >= 1) {
            p.posX = p.jumpEndX;
            p.posY = p.jumpEndY;
            p.rowIndex = p.jumpTargetRow;
            xMotion.set(p.posX);
            yMotion.set(p.posY);
            completeCycle(now);
          } else {
            const pt = computeParabolicJumpPoint(
              p.jumpStartX,
              p.jumpStartY,
              p.jumpEndX,
              p.jumpEndY,
              t,
              58
            );
            p.posX = pt.x;
            p.posY = pt.y;
            xMotion.set(p.posX);
            yMotion.set(p.posY);
          }
          break;
        }

        case 'FLYING': {
          const res = stepWaypointFlight(p.posX, p.posY, p.targetX, p.targetY, 2.7);
          p.hoverPhase += 0.14;
          const hoverY = Math.sin(p.hoverPhase) * 5;
          p.posX = res.x;
          p.posY = res.y;
          xMotion.set(p.posX);
          yMotion.set(p.posY + hoverY);
          if (res.arrived) {
            completeCycle(now);
          }
          break;
        }

        case 'IDLE': {
          if (isFlying) {
            p.hoverPhase += 0.1;
            yMotion.set(p.posY + Math.sin(p.hoverPhase) * 4);
          }
          if (now >= p.stateUntilMs) {
            chooseNextBehavior(now);
          }
          break;
        }

        case 'OFF_SCREEN': {
          const speed = 3.6;
          if (p.offScreenPhase === 'exiting') {
            p.posX += p.exitToRight ? speed : -speed;
            xMotion.set(p.posX);
            if ((p.exitToRight && p.posX >= w + 90) || (!p.exitToRight && p.posX <= -120)) {
              p.offScreenPhase = 'hidden';
              p.offScreenWakeMs = now + 20000 + Math.random() * 15000;
              setIsOffScreenHidden(true);
            }
          } else if (p.offScreenPhase === 'hidden') {
            if (now >= p.offScreenWakeMs) {
              setIsOffScreenHidden(false);
              p.offScreenPhase = 'entering';
              p.enterFromTop = Math.random() < 0.38;

              if (p.enterFromTop) {
                p.posX = minX + Math.random() * (maxX - minX);
                p.posY = -110;
                p.targetX = p.posX;
                if (isFlying) {
                  p.targetY = h * (0.28 + Math.random() * 0.36);
                } else {
                  p.rowIndex = Math.floor(Math.random() * rowYs.length);
                  p.targetY = rowYs[p.rowIndex] - SPRITE_FOOT_OFFSET;
                }
              } else {
                const fromLeft = p.exitToRight;
                p.posX = fromLeft ? -110 : w + 30;
                if (isFlying) {
                  p.posY = h * (0.28 + Math.random() * 0.42);
                  p.targetY = p.posY;
                } else {
                  p.rowIndex = Math.floor(Math.random() * rowYs.length);
                  p.posY = rowYs[p.rowIndex] - SPRITE_FOOT_OFFSET;
                  p.targetY = p.posY;
                }
                p.targetX = fromLeft ? 48 : Math.max(48, maxX - 36);
                setFacing(fromLeft ? 'right' : 'left');
              }

              xMotion.set(p.posX);
              yMotion.set(p.posY);
              setCurrentAction('walk');
            }
          } else if (p.offScreenPhase === 'entering') {
            if (p.enterFromTop) {
              p.posY += 4.5;
              if (p.posY >= p.targetY) {
                p.posY = p.targetY;
                yMotion.set(p.posY);
                finishReEntry(now);
              } else {
                yMotion.set(p.posY);
              }
            } else {
              const dx = p.targetX - p.posX;
              if (Math.abs(dx) <= speed) {
                p.posX = p.targetX;
                xMotion.set(p.posX);
                finishReEntry(now);
              } else {
                setFacing(dx > 0 ? 'right' : 'left');
                p.posX += dx > 0 ? speed : -speed;
                xMotion.set(p.posX);
              }
            }
          }
          break;
        }
      }
    }, 33);

    return () => {
      clearInterval(tick);
      startRoomExitRef.current = null;
      if (carriedTimerRef.current) clearTimeout(carriedTimerRef.current);
    };
  }, [isOverlayActive, isFlying, gridPreset, isPetSleeping, isChatInputOpen, xMotion, yMotion]);

  useEffect(() => {
    if (!roomExitTrigger || !isOverlayActive) return;
    if (lastRoomExitNonceRef.current === roomExitTrigger.nonce) return;
    lastRoomExitNonceRef.current = roomExitTrigger.nonce;
    startRoomExitRef.current?.(roomExitTrigger.speechText, roomExitTrigger.nonce);
  }, [roomExitTrigger, isOverlayActive]);

  // Live in-place evolution reaction while overlay remains open
  useEffect(() => {
    const nextId = species?.id;
    const prevId = prevSpeciesIdRef.current;
    prevSpeciesIdRef.current = nextId;

    if (!isOverlayActive || !nextId || !prevId || nextId === prevId) return;

    sound.playEvolution();
    setIsOffScreenHidden(false);
    setIsEvolvingFlash(true);
    setCurrentAction('happy');
    showShortSpeech(`⚡ Digivolved into ${species?.name || 'Digimon'}!`, 5200);

    const p = physicsRef.current;
    p.offScreenPhase = 'none';
    if (isFlyingSpecies(species)) {
      p.petState = 'FLYING';
      const w = typeof window !== 'undefined' ? window.innerWidth : 380;
      const h = typeof window !== 'undefined' ? window.innerHeight : 760;
      p.targetX = 24 + Math.random() * Math.max(60, w - SPRITE_BOX_WIDTH - 48);
      p.targetY = 90 + Math.random() * Math.max(80, h - 220);
      setFacing(p.targetX >= p.posX ? 'right' : 'left');
    } else if (p.petState === 'FLYING') {
      const h = typeof window !== 'undefined' ? window.innerHeight : 760;
      const rowYs = computeRoamableRowYs(h, getGridRowRatios(gridPreset));
      const snapped = snapToNearestSurfaceRow(p.posY + SPRITE_FOOT_OFFSET, rowYs);
      p.rowIndex = snapped.rowIndex;
      p.posY = snapped.y - SPRITE_FOOT_OFFSET;
      yMotion.set(p.posY);
      p.petState = 'IDLE';
      p.stateUntilMs = Date.now() + 2000;
    }

    const flashTimer = setTimeout(() => {
      setIsEvolvingFlash(false);
      setCurrentAction(petVitalsRef.current.isSick ? 'sick' : 'idle');
    }, 1600);

    return () => clearTimeout(flashTimer);
  }, [species?.id, isOverlayActive]);

  // Keep stationary on-screen poop piles synced with pet.poopCount
  useEffect(() => {
    const targetCount = Math.max(0, Math.min(4, Math.round(pet.poopCount || 0)));

    if (!isOverlayActive) {
      wasActiveForPoopRef.current = false;
      prevPoopCountRef.current = targetCount;
      setPoopSpots([]);
      return;
    }

    const justActivatedNow = !wasActiveForPoopRef.current;
    wasActiveForPoopRef.current = true;
    const prevCount = prevPoopCountRef.current;
    prevPoopCountRef.current = targetCount;

    const w = typeof window !== 'undefined' ? window.innerWidth : 380;
    const h = typeof window !== 'undefined' ? window.innerHeight : 760;
    const rowYs = computeRoamableRowYs(h, getGridRowRatios(gridPreset));
    const p = physicsRef.current;
    const canDropAtPet = !justActivatedNow && targetCount > prevCount && !isOffScreenHidden && !isPetSleeping;

    setPoopSpots((prev) => {
      if (targetCount === 0) return [];
      if (prev.length > targetCount) return prev.slice(0, targetCount);
      if (prev.length === targetCount) return prev;

      const nextList = [...prev];
      if (canDropAtPet && nextList.length < targetCount) {
        const rawDropX = facing === 'right' ? p.posX - 18 : p.posX + SPRITE_BOX_WIDTH - 26;
        const rawDropY = p.posY + SPRITE_FOOT_OFFSET - 40;
        const clamped = clampFloatPoopSpot(rawDropX, rawDropY, w, h);
        nextList.push({
          id: nextPoopIdRef.current++,
          x: clamped.x,
          y: clamped.y,
          rowIndex: isFlying ? -1 : p.rowIndex,
        });
      }
      while (nextList.length < targetCount) {
        nextList.push(pickScatteredPoopSpot(nextPoopIdRef.current++, nextList, w, h, rowYs, isFlying));
      }
      return nextList;
    });

    if (canDropAtPet) {
      sound.playAlert();
      showShortSpeech('Oops... needed to go! 💩', 3200);
      if (!isDraggingRef.current && Date.now() >= eatLockUntilRef.current) {
        setCurrentAction('poop');
        if (poopAnimTimerRef.current) clearTimeout(poopAnimTimerRef.current);
        poopAnimTimerRef.current = setTimeout(() => {
          setCurrentAction(petVitalsRef.current.isSleeping ? 'sleep' : petVitalsRef.current.isSick ? 'sick' : 'idle');
        }, 1250);
      }
    }
  }, [pet.poopCount, isOverlayActive, gridPreset, isFlying, isOffScreenHidden, isPetSleeping, facing]);

  useEffect(() => {
    return () => {
      if (poopAnimTimerRef.current) clearTimeout(poopAnimTimerRef.current);
      if (microMoodTimerRef.current) clearTimeout(microMoodTimerRef.current);
      if (visitorTimerRef.current) clearTimeout(visitorTimerRef.current);
    };
  }, []);

  // Screen awareness: welcome back, battery check-in, edge peeking, species habits, digital dust mote & drop-in visitors
  useEffect(() => {
    if (!isOverlayActive || pet.isDead || pet.isFrozen) {
      setDustMote(null);
      setFloatVisitor(null);
      setFloatInvasion(null);
      setFloatMicroMood(null);
      return;
    }

    const lastSeen = pet.tamerProfile?.lastInteractionAt;
    if (!isPetSleeping && lastSeen && Date.now() - lastSeen > 2 * 60 * 60 * 1000) {
      const welcomeTimer = setTimeout(() => {
        if (!isDraggingRef.current && !isOffScreenHidden && !floatInvasionRef.current) {
          sound.playChirp();
          triggerFloatMicroMood('purr', 2200);
          showShortSpeech(
            pickSpontaneousCheckInQuote({
              speciesName: species?.name,
              playerName: pet.playerName,
              tamerProfile: pet.tamerProfile,
              happiness: pet.happiness,
              hunger: pet.hunger,
              energy: pet.energy,
              weather: pet.roomWeather,
              reason: 'welcome_back',
            }),
            4800
          );
        }
      }, 2400);
      return () => clearTimeout(welcomeTimer);
    }
  }, [isOverlayActive]);

  useEffect(() => {
    if (!isOverlayActive || pet.isDead || pet.isFrozen || isPetSleeping) return;

    const awarenessTimer = setInterval(() => {
      if (
        isDraggingRef.current ||
        isMenuOpenRef.current ||
        isChatInputOpen ||
        isOffScreenHidden ||
        isUnconsciousRef.current ||
        Boolean(floatInvasionRef.current) ||
        Date.now() < eatLockUntilRef.current
      ) {
        return;
      }

      const now = Date.now();
      const roll = Math.random();
      const w = typeof window !== 'undefined' ? window.innerWidth : 380;
      const h = typeof window !== 'undefined' ? window.innerHeight : 760;
      const rowYs = computeRoamableRowYs(h, getGridRowRatios(gridPreset));

      // 0. Occasional Wild Digimon Invasion auto-battle (respects cooldown & non-egg/alive HP > 0)
      const sinceOpenMs = now - floatOpenedAtRef.current;
      const sinceLastInvasionMs = now - lastInvasionAtRef.current;
      if (
        pet.stage !== 'egg' &&
        !floatVisitor &&
        !floatBallRef.current &&
        !floatTossedFoodRef.current &&
        sinceOpenMs >= 45000 &&
        sinceLastInvasionMs >= 65000 &&
        roll < 0.22
      ) {
        const combatBonuses = getCombinedCombatBonuses(pet);
        const playerEffective = getEffectiveBattleStats(pet, species);
        const playerMaxHp = Math.max(40, Math.round(playerEffective.maxHp * combatBonuses.hpMult));
        const startHp = Math.min(playerMaxHp, getEffectivePetCurrentHp(pet, playerEffective.maxHp));
        if (startHp > 0) {
          const isBossRift = Math.random() < 0.05;
          let match = pickColosseumCpuOpponent(pet.stage, pet.currentSpeciesId, DIGIMON_DATABASE);
          if (match.species.stage === 'egg') {
            match = pickColosseumCpuOpponent('rookie', pet.currentSpeciesId, DIGIMON_DATABASE);
          }
          if (isBossRift) {
            const activeMode = getSpriteArtMode();
            const bossCandidates = Object.values(DIGIMON_DATABASE).filter(
              (s) =>
                (s.stage === 'mega' || s.stage === 'ultimate') &&
                s.id !== pet.currentSpeciesId &&
                isSpeciesAllowedInSpriteMode(s, activeMode)
            );
            if (bossCandidates.length > 0) {
              const bossPick = bossCandidates[Math.floor(Math.random() * bossCandidates.length)];
              match = {
                ...match,
                species: bossPick,
                stageGap: getStageOrderIndex(bossPick.stage) - getStageOrderIndex(pet.stage),
              };
            }
          }
          const enemySp = match.species;
          const enemyStats = computeColosseumOpponentStats({
            oppSpecies: enemySp,
            playerEffective,
            playerSpecies: species,
          });
          const pAtk = Math.round(playerEffective.offense * combatBonuses.atkMult);
          const pDef = Math.round(playerEffective.defense * combatBonuses.defMult);
          const pSpd = Math.round(playerEffective.speed * combatBonuses.spdMult);

          // Wild ambushers & Boss Rifts preserve each species' stat profile with fair raid scaling
          const clampBoss = (val: number, min: number, max: number) =>
            Math.max(min, Math.min(max, Math.round(val)));
          const difficultyMult = isBossRift ? 1.0 : match.stageGap >= 0 ? 1.06 : 0.96;
          const enemyMaxHp = isBossRift
            ? clampBoss(enemyStats.maxHp * 1.8, Math.round(playerMaxHp * 1.45), Math.round(playerMaxHp * 2.25))
            : Math.max(45, Math.round(enemyStats.maxHp * difficultyMult));
          const enemyOffense = isBossRift
            ? clampBoss(enemyStats.offense * 0.98, Math.round(pAtk * 0.7), Math.round(pAtk * 1.15))
            : Math.max(12, Math.round(enemyStats.offense * difficultyMult));
          const enemyDefense = isBossRift
            ? clampBoss(enemyStats.defense * 0.92, Math.round(pDef * 0.68), Math.round(pDef * 1.12))
            : Math.max(10, Math.round(enemyStats.defense * difficultyMult));
          const enemySpeed = isBossRift
            ? clampBoss(enemyStats.speed * 0.96, Math.round(pSpd * 0.68), Math.round(pSpd * 1.15))
            : Math.max(10, Math.round(enemyStats.speed));

          const p = physicsRef.current;
          const battleRowY = isFlying
            ? Math.max(125, Math.min(h - 210, p.posY))
            : (rowYs[Math.min(p.rowIndex, Math.max(0, rowYs.length - 1))] ?? h - 140) - SPRITE_FOOT_OFFSET;
          const centerX = w * 0.5;
          const playerBattleX = Math.max(18, Math.min(w - SPRITE_BOX_WIDTH * 2 - 44, centerX - 118));
          const enemyBattleX = Math.min(w - SPRITE_BOX_WIDTH - 16, playerBattleX + 132);

          p.petState = 'IDLE';
          p.posX = playerBattleX;
          p.posY = battleRowY;
          xMotion.set(playerBattleX);
          yMotion.set(battleRowY);
          setFacing('right');
          setCurrentAction('idle');

          const playerMoves = getEquippedBattleMoves(pet, species);
          const pBestMove =
            playerMoves.find((m) => m.name === species?.signatureMove?.name) ||
            playerMoves[0];
          const pMoveName = species?.signatureMove?.name || pBestMove?.name || 'Digi-Strike';
          const pMovePower = Math.max(38, species?.signatureMove?.power || pBestMove?.power || 48);
          const pElement = getSpeciesElementType(species);
          const pMoveElement = pBestMove?.element || pElement;

          const eTechs = getOpponentTechniquesForSpecies(enemySp);
          const eMoveName = enemySp.signatureMove?.name || eTechs[0]?.name || 'Wild Clash';
          const eMovePower = Math.max(38, enemySp.signatureMove?.power || enemyStats.sigPower || 48);
          const eElement = getSpeciesElementType(enemySp);
          const eMoveElement = eTechs[0]?.element || eElement;

          lastInvasionAtRef.current = now;
          sound.playAlert();
          triggerHaptic('heavy');
          triggerFloatMicroMood('annoyed', 2200);
          setDustMote(null);
          showShortSpeech(
            isBossRift
              ? `⚠️ BOSS RIFT: ${enemySp.name} tore open! Tap to Assist!`
              : `⚠️ Wild ${enemySp.name} invaded!`,
            2600
          );

          setFloatInvasion({
            id: now,
            phase: 'intro',
            isBossRift,
            enemySpecies: enemySp,
            enemyName: enemySp.name,
            enemyStage: enemySp.stage,
            enemyX: enemyBattleX,
            enemyY: battleRowY,
            enemyFacing: 'left',
            enemyAction: 'idle',
            playerHp: startHp,
            playerMaxHp,
            startingPlayerHp: startHp,
            enemyHp: enemyMaxHp,
            enemyMaxHp,
            playerOffense: pAtk,
            playerDefense: pDef,
            playerSpeed: pSpd,
            enemyOffense,
            enemyDefense,
            enemySpeed,
            playerElement: pElement,
            enemyElement: eElement,
            playerMoveName: pMoveName,
            playerMovePower: pMovePower,
            playerMoveElement: pMoveElement,
            enemyMoveName: eMoveName,
            enemyMovePower: eMovePower,
            enemyMoveElement: eMoveElement,
            nextAttacker: pSpd >= enemySpeed ? 'player' : 'enemy',
            playerGuardReady: false,
            lastAssistAt: 0,
            assistsUsed: 0,
            assistFeedbackText: null,
            playerCritBonus: combatBonuses.critChanceBonus,
            playerLifestealPct: combatBonuses.lifestealPct,
            playerBitsMult: combatBonuses.bitsMult,
            activeStrike: null,
            playerLunging: false,
            enemyLunging: false,
            playerHurtFlash: false,
            enemyHurtFlash: false,
            won: null,
            bannerText: isBossRift
              ? `BOSS RIFT: ${enemySp.name.toUpperCase()} (${enemySp.stage.toUpperCase()})!`
              : `WILD ${enemySp.name.toUpperCase()} (${enemySp.stage.toUpperCase()}) INVADED!`,
          });
          return;
        }
      }

      // 1. Spawn a friendly Drop-In Visitor (if none active)
      if (roll < 0.32 && !floatVisitor) {
        const plan = pickDropInVisitor(pet.currentSpeciesId, pet.unlockedSpeciesIds, pet.playerName);
        if (plan) {
          const p = physicsRef.current;
          const placeLeft = p.posX > w * 0.5;
          const vx = placeLeft ? 18 : Math.max(18, w - 104);
          const vy = isFlying
            ? Math.max(110, Math.min(h - 190, p.posY))
            : (rowYs[Math.min(p.rowIndex, Math.max(0, rowYs.length - 1))] ?? h - 120) - 72;
          setFloatVisitor({
            ...plan,
            x: vx,
            y: vy,
            claimed: false,
          });
          sound.playVisitorChime();
          setFacing(vx >= p.posX ? 'right' : 'left');
          showShortSpeech(`${plan.species.name} dropped by! Tap their 🎁!`, 4200);
          if (visitorTimerRef.current) clearTimeout(visitorTimerRef.current);
          visitorTimerRef.current = setTimeout(() => {
            setFloatVisitor(null);
          }, 13500);
          return;
        }
      }

      // 2. Spawn a drifting digital dust mote for the Digimon to notice/chase
      if (roll < 0.36 && !dustMoteRef.current) {
        const moteX = Math.max(36, Math.min(w - 48, 40 + Math.random() * (w - 90)));
        const moteY = Math.max(120, Math.min(h - 170, 140 + Math.random() * (h - 330)));
        setDustMote({
          id: Date.now(),
          x: moteX,
          y: moteY,
          vx: (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.45),
          vy: (Math.random() - 0.5) * 0.5,
        });
        triggerFloatMicroMood('curious', 2400);
        setFacing(moteX >= physicsRef.current.posX ? 'right' : 'left');
        if (Math.random() < 0.55) {
          showShortSpeech('Ooh, a drifting pixel spark! ✨', 2800);
        }
        return;
      }

      // 3. Edge peeking curiosity
      if (roll < 0.52) {
        const p = physicsRef.current;
        const peekLeft = Math.random() < 0.5;
        p.petState = 'WALKING_GRID';
        p.targetX = peekLeft ? 6 : Math.max(12, w - SPRITE_BOX_WIDTH - 6);
        setFacing(peekLeft ? 'right' : 'left');
        triggerFloatMicroMood('curious', 2500);
        showShortSpeech(
          battery.level <= 20
            ? pickSpontaneousCheckInQuote({
                playerName: pet.playerName,
                happiness: pet.happiness,
                hunger: pet.hunger,
                energy: pet.energy,
                batteryLevel: battery.level,
                batteryCharging: battery.charging,
                reason: 'battery',
              })
            : 'Keeping watch from the edge of your screen! 👀',
          3600
        );
        return;
      }

      // 4. Battery / time-of-day / species habit
      if (roll < 0.72 && (battery.level <= 20 || battery.charging)) {
        triggerFloatMicroMood(battery.charging ? 'bask' : 'curious', 2500);
        showShortSpeech(
          pickSpontaneousCheckInQuote({
            speciesName: species?.name,
            playerName: pet.playerName,
            tamerProfile: pet.tamerProfile,
            happiness: pet.happiness,
            hunger: pet.hunger,
            energy: pet.energy,
            batteryLevel: battery.level,
            batteryCharging: battery.charging,
            reason: 'battery',
          }),
          4200
        );
        return;
      }

      const habit = pickSpeciesHabit({
        speciesId: pet.currentSpeciesId,
        species,
        hunger: pet.hunger,
        energy: pet.energy,
        happiness: pet.happiness,
        isSick: pet.isSick,
        weather: pet.roomWeather,
      });
      triggerFloatMicroMood(habit.mood, 2500);
      if (habit.mood === 'yawn') sound.playYawn();
      else if (habit.mood === 'sneeze') sound.playSneeze();
      else sound.playChirp();
      showShortSpeech(habit.caption, 3200);
    }, 26000);

    return () => clearInterval(awarenessTimer);
  }, [
    isOverlayActive,
    pet.isDead,
    pet.isFrozen,
    isPetSleeping,
    isChatInputOpen,
    isOffScreenHidden,
    gridPreset,
    isFlying,
    floatVisitor,
    battery.level,
    battery.charging,
    pet.currentSpeciesId,
    pet.unlockedSpeciesIds,
    pet.playerName,
    pet.happiness,
    pet.hunger,
    pet.energy,
    pet.isSick,
    pet.roomWeather,
    pet.stage,
    species,
  ]);

  // Automatic Invasion Battle Combat Loop in Float Mode
  useEffect(() => {
    const invId = floatInvasion?.id;
    if (!invId || !isOverlayActive) return;

    const introTimer = window.setTimeout(() => {
      setFloatInvasion((prev) =>
        prev && prev.id === invId && prev.phase === 'intro'
          ? { ...prev, phase: 'fighting', bannerText: `AUTO-BATTLE VS ${prev.enemyName.toUpperCase()}!` }
          : prev
      );
    }, 950);

    let clearAfterTimer: number | null = null;
    let fxResetTimer: number | null = null;

    const combatTick = window.setInterval(() => {
      const prev = floatInvasionRef.current;
      if (!prev || prev.id !== invId || prev.phase !== 'fighting') return;

      const isPlayerTurn = prev.nextAttacker === 'player';
      const atk = isPlayerTurn ? prev.playerOffense : prev.enemyOffense;
      const def = isPlayerTurn ? prev.enemyDefense : prev.playerDefense;
      const spd = isPlayerTurn ? prev.playerSpeed : prev.enemySpeed;
      const moveName = isPlayerTurn ? prev.playerMoveName : prev.enemyMoveName;
      const power = isPlayerTurn ? prev.playerMovePower : prev.enemyMovePower;
      const moveEl = isPlayerTurn ? prev.playerMoveElement : prev.enemyMoveElement;
      const defEl = isPlayerTurn ? prev.enemyElement : prev.playerElement;

      const elMult = getElementDamageMultiplier(moveEl, defEl);
      const critChance = Math.min(0.45, 0.08 + spd / 1200 + (isPlayerTurn ? prev.playerCritBonus : 0));
      const crit = Math.random() < critChance;
      const variance = 0.9 + Math.random() * 0.22;
      const rawBase = Math.max(10, atk * 0.68 - def * 0.28) * (0.85 + power / 110);
      const guardedEnemyHit = !isPlayerTurn && prev.playerGuardReady;
      const dmg = Math.max(
        guardedEnemyHit ? 3 : 6,
        Math.round(rawBase * elMult * (crit ? 1.45 : 1) * variance * (guardedEnemyHit ? 0.4 : 1))
      );

      const vampHeal =
        isPlayerTurn && prev.playerLifestealPct > 0 ? Math.round(dmg * prev.playerLifestealPct) : 0;
      const nextEnemyHp = isPlayerTurn ? Math.max(0, prev.enemyHp - dmg) : prev.enemyHp;
      const nextPlayerHp = isPlayerTurn
        ? Math.min(prev.playerMaxHp, prev.playerHp + vampHeal)
        : Math.max(0, prev.playerHp - dmg);
      const ended = nextEnemyHp <= 0 || nextPlayerHp <= 0;
      const playerWon = ended ? nextEnemyHp <= 0 : false;

      if (crit) {
        sound.playBlast();
        triggerHaptic('heavy');
      } else {
        sound.playPunch();
        triggerHaptic('medium');
      }

      setCurrentAction(isPlayerTurn ? 'happy' : 'sick');

      if (fxResetTimer !== null) window.clearTimeout(fxResetTimer);
      fxResetTimer = window.setTimeout(() => {
        setFloatInvasion((cur) =>
          cur && cur.id === invId
            ? {
                ...cur,
                playerLunging: false,
                enemyLunging: false,
                playerHurtFlash: false,
                enemyHurtFlash: false,
                enemyAction: cur.phase === 'resolved' ? (cur.won ? 'faint' : 'happy') : 'idle',
              }
            : cur
        );
        if (!ended) {
          setCurrentAction(petVitalsRef.current.isSick ? 'sick' : 'idle');
        }
      }, 360);

      if (ended) {
        const damageTaken = Math.max(0, prev.startingPlayerHp - nextPlayerHp);
        const enemyIdx = Math.max(1, getStageOrderIndex(prev.enemyStage));
        const baseWinBits = prev.isBossRift ? 48 + enemyIdx * 18 : Math.max(18, 22 + enemyIdx * 14);
        const bitsDelta = playerWon ? Math.round(baseWinBits * prev.playerBitsMult) : 0;
        const battleExpGain = playerWon
          ? prev.isBossRift
            ? 34 + enemyIdx * 10
            : Math.max(12, 10 + enemyIdx * 7)
          : 4;
        const dpGain = playerWon ? (prev.isBossRift ? 8 + enemyIdx : 4 + enemyIdx) : 1;
        const happinessDelta = playerWon ? (prev.isBossRift ? 8 : 4) : -12;
        const dataShardsGain = playerWon ? (prev.isBossRift ? 3 : 1) : 0;
        const bossCoreGain = playerWon && prev.isBossRift ? 1 : 0;
        const recoverySmallGain = playerWon && prev.isBossRift ? 1 : 0;

        if (resolvedInvasionIdRef.current !== invId) {
          resolvedInvasionIdRef.current = invId;
          onFloatInvasionCompleteRef.current?.({
            won: playerWon,
            enemySpeciesId: prev.enemySpecies.id,
            enemyName: prev.enemyName,
            enemyStage: prev.enemyStage,
            remainingHp: nextPlayerHp,
            maxHp: prev.playerMaxHp,
            damageTaken,
            bitsDelta,
            battleExpGain,
            dpGain,
            happinessDelta,
            isBossRift: prev.isBossRift,
            dataShardsGain,
            bossCoreGain,
            recoverySmallGain,
            assistsUsed: prev.assistsUsed,
          });
        }

        if (playerWon) {
          sound.playVictory();
          triggerHaptic('success');
          setCurrentAction('happy');
          triggerFloatMicroMood('purr', 2600);
          showShortSpeech(
            prev.isBossRift
              ? `BOSS RIFT CLEARED! +${bitsDelta} Bits, +3 Shards, +1 Core!`
              : `Beat wild ${prev.enemyName}! +${bitsDelta} Bits (${nextPlayerHp}/${prev.playerMaxHp} HP)`,
            4000
          );
        } else {
          sound.playFaint();
          triggerHaptic('heavy');
          setUnconsciousAfterLoss(true);
          setCurrentAction('faint');
          triggerFloatMicroMood('annoyed', 2800);
          showShortSpeech(
            `Unconscious! Open the app or double-tap for an emergency Med disk. (0/${prev.playerMaxHp})`,
            5200
          );
        }

        clearAfterTimer = window.setTimeout(() => {
          setFloatInvasion((cur) => (cur && cur.id === invId ? null : cur));
          setCurrentAction(
            !playerWon || isUnconsciousRef.current
              ? 'faint'
              : petVitalsRef.current.isSleeping
                ? 'sleep'
                : petVitalsRef.current.isSick
                  ? 'sick'
                  : 'idle'
          );
        }, 3400);

        setFloatInvasion({
          ...prev,
          phase: 'resolved',
          won: playerWon,
          playerHp: nextPlayerHp,
          enemyHp: nextEnemyHp,
          playerGuardReady: false,
          assistFeedbackText: guardedEnemyHit ? 'GUARDED! -60%' : null,
          enemyAction: playerWon ? 'faint' : 'happy',
          playerLunging: isPlayerTurn,
          enemyLunging: !isPlayerTurn,
          playerHurtFlash: !isPlayerTurn,
          enemyHurtFlash: isPlayerTurn,
          activeStrike: {
            attacker: prev.nextAttacker,
            damage: dmg,
            crit,
            moveName,
            element: moveEl,
            nonce: Date.now(),
          },
          bannerText: playerWon
            ? prev.isBossRift
              ? `RIFT CLEARED! +${bitsDelta} BITS · +3 SHARDS · +1 CORE`
              : `VICTORY! +${bitsDelta} BITS · HP ${nextPlayerHp}/${prev.playerMaxHp}`
            : `DEFEATED BY ${prev.enemyName.toUpperCase()}! HP 0/${prev.playerMaxHp}`,
        });
        return;
      }

      setFloatInvasion({
        ...prev,
        playerHp: nextPlayerHp,
        enemyHp: nextEnemyHp,
        nextAttacker: isPlayerTurn ? 'enemy' : 'player',
        playerGuardReady: guardedEnemyHit ? false : prev.playerGuardReady,
        assistFeedbackText: guardedEnemyHit ? 'GUARDED! -60%' : null,
        enemyAction: isPlayerTurn ? 'sick' : 'happy',
        playerLunging: isPlayerTurn,
        enemyLunging: !isPlayerTurn,
        playerHurtFlash: !isPlayerTurn,
        enemyHurtFlash: isPlayerTurn,
        activeStrike: {
          attacker: prev.nextAttacker,
          damage: dmg,
          crit,
          moveName,
          element: moveEl,
          nonce: Date.now(),
        },
      });
    }, 880);

    return () => {
      window.clearTimeout(introTimer);
      window.clearInterval(combatTick);
      if (clearAfterTimer !== null) window.clearTimeout(clearAfterTimer);
      if (fxResetTimer !== null) window.clearTimeout(fxResetTimer);
    };
  }, [floatInvasion?.id, isOverlayActive]);

  // Animate digital dust mote gently and let the Digimon catch it if nearby
  useEffect(() => {
    if (!dustMote || !isOverlayActive) return;
    const moteTick = setInterval(() => {
      setDustMote((prev) => {
        if (!prev) return null;
        const w = typeof window !== 'undefined' ? window.innerWidth : 380;
        const h = typeof window !== 'undefined' ? window.innerHeight : 760;
        let nx = prev.x + prev.vx;
        let ny = prev.y + prev.vy + Math.sin(Date.now() * 0.004) * 0.35;
        let nvx = prev.vx;
        let nvy = prev.vy;
        if (nx < 20 || nx > w - 42) nvx = -nvx;
        if (ny < 95 || ny > h - 140) nvy = -nvy;
        nx = Math.max(20, Math.min(w - 42, nx));
        ny = Math.max(95, Math.min(h - 140, ny));

        const p = physicsRef.current;
        const petCenterX = p.posX + SPRITE_BOX_WIDTH * 0.5;
        const petCenterY = p.posY + 42;
        if (Math.hypot(nx - petCenterX, ny - petCenterY) < 42 && !isOffScreenHidden) {
          sound.playChirp();
          triggerFloatMicroMood('purr', 1800);
          setCurrentAction('happy');
          onTouchBondRef.current?.('rub', 2);
          showShortSpeech('Caught the pixel spark! ✨', 2400);
          setTimeout(() => {
            setCurrentAction(petVitalsRef.current.isSleeping ? 'sleep' : petVitalsRef.current.isSick ? 'sick' : 'idle');
          }, 1200);
          return null;
        }
        if (Date.now() - prev.id > 15000) return null;
        return { ...prev, x: nx, y: ny, vx: nvx, vy: nvy };
      });
    }, 60);
    return () => clearInterval(moteTick);
  }, [dustMote?.id, isOverlayActive, isOffScreenHidden]);

  // Clear float ball when exiting Float Mode
  useEffect(() => {
    if (!isOverlayActive) {
      setFloatBall(null);
    }
  }, [isOverlayActive]);

  // Interactive Flickable & Kickable Digi-Ball in Float Mode
  useEffect(() => {
    if (!floatBall || !isOverlayActive) return;

    const ballTick = setInterval(() => {
      const w = typeof window !== 'undefined' ? window.innerWidth : 380;
      const h = typeof window !== 'undefined' ? window.innerHeight : 760;
      const floorY = h - 54;
      const ceilingY = 72;
      const now = Date.now();

      setFloatBall((prev) => {
        if (!prev) return null;
        let nx = prev.x;
        let ny = prev.y;
        let nvx = prev.vx;
        let nvy = prev.vy;
        let nRot = prev.rotation;
        let lastKickAt = prev.lastKickAt;
        let lastActiveAt = prev.lastActiveAt;

        if (!prev.dragging) {
          nvy += 0.58;
          nx += nvx;
          ny += nvy;

          if (nx < 10) {
            nx = 10;
            nvx = Math.abs(nvx) * 0.86;
            if (Math.abs(nvx) > 1.2) sound.playToyBounce();
          } else if (nx > w - 46) {
            nx = w - 46;
            nvx = -Math.abs(nvx) * 0.86;
            if (Math.abs(nvx) > 1.2) sound.playToyBounce();
          }

          if (ny <= ceilingY) {
            ny = ceilingY;
            nvy = Math.abs(nvy) * 0.72;
            sound.playToyBounce();
          } else if (ny >= floorY) {
            ny = floorY;
            if (Math.abs(nvy) > 2.2) {
              if (Math.abs(nvy) > 3.6) {
                sound.playToyBounce();
              }
              nvy = -Math.abs(nvy) * 0.72;
            } else {
              nvy = 0;
            }
            nvx *= 0.95;
            if (Math.abs(nvx) < 0.08) nvx = 0;
          }

          nRot = (nRot + nvx * 9) % 360;
        }

        const p = physicsRef.current;
        if (!isDraggingRef.current && !isOffScreenHidden && !petVitalsRef.current.isSleeping) {
          const petCx = p.posX + SPRITE_BOX_WIDTH * 0.5;
          const petCy = p.posY + SPRITE_FOOT_OFFSET * 0.6;
          const dx = nx + 16 - petCx;
          const dy = ny + 16 - petCy;
          const dist = Math.hypot(dx, dy);

          if (!prev.dragging && dist < 48 && now - lastKickAt >= 850) {
            const kickDir =
              petCx < 72 ? 1 : petCx > w - 72 ? -1 : dx >= 0 ? 1 : -1;
            nvx = kickDir * (6.2 + Math.random() * 3.8);
            nvy = -(6.8 + Math.random() * 4.2);
            lastKickAt = now;
            lastActiveAt = now;
            sound.playToyBounce();
            triggerHaptic('light');
            setFacing(kickDir > 0 ? 'right' : 'left');
            setCurrentAction('happy');
            triggerFloatMicroMood('purr', 1700);
            if (now - lastFloatToyBondAtRef.current >= 4500) {
              lastFloatToyBondAtRef.current = now;
              sound.playChirp();
              onTouchBondRef.current?.('rub', 2);
              onRoomPlayRef.current?.();
              showShortSpeech('Kicked it! Flick it back! ⚽ (+2 Bond)', 2400);
            }
          } else if (dist > 34) {
            const chaseSpeed = prev.dragging ? 3.0 : 4.6;
            const stepX = dx > 0 ? Math.min(chaseSpeed, dx) : Math.max(-chaseSpeed, dx);
            const stepY = dy > 0 ? Math.min(chaseSpeed * 0.85, dy) : Math.max(-chaseSpeed * 0.85, dy);
            p.posX = Math.max(10, Math.min(w - SPRITE_BOX_WIDTH - 10, p.posX + stepX));
            p.posY = Math.max(76, Math.min(h - SPRITE_FOOT_OFFSET - 12, p.posY + stepY));
            xMotion.set(p.posX);
            yMotion.set(p.posY);
            setFacing(dx >= 0 ? 'right' : 'left');
            setCurrentAction('walk');
          } else if (prev.dragging) {
            setFacing(dx >= 0 ? 'right' : 'left');
            setCurrentAction('idle');
          }
        }

        if (!prev.dragging && now - lastActiveAt > 24000) {
          setCurrentAction(petVitalsRef.current.isSleeping ? 'sleep' : petVitalsRef.current.isSick ? 'sick' : 'idle');
          return null;
        }
        return {
          ...prev,
          x: nx,
          y: ny,
          vx: nvx,
          vy: nvy,
          rotation: nRot,
          lastKickAt,
          lastActiveAt,
        };
      });
    }, 36);

    return () => clearInterval(ballTick);
  }, [floatBall?.id, isOverlayActive, isOffScreenHidden, xMotion, yMotion]);

  // Safety watchdog to prevent talk function from ever getting stuck
  useEffect(() => {
    if (!isAiThinking) return;
    const safetyTimer = setTimeout(() => {
      setIsAiThinking(false);
    }, 13000);
    return () => clearTimeout(safetyTimer);
  }, [isAiThinking]);

  // Generate context-aware speech bubble (with species lore and Gemini AI)
  const triggerSpeech = async (customMessage?: string) => {
    if (speechTimerRef.current) clearTimeout(speechTimerRef.current);

    updateBubblePlacement();
    if (customMessage) {
      unlockVoiceAudio();
      setSpeechBubble('💭 ...');
      setIsAiThinking(true);
      sound.playButton();

      const priorHistory = chatHistory.slice(-8);
      setChatHistory((prev) => [...prev, { role: 'user', text: customMessage }]);

      const profile = resolveDigimonVoiceProfile(pet.currentSpeciesId, pet.stage, species);
      const canAutoSpeak = (() => {
        try {
          return localStorage.getItem('digipet_voice_autospeak') !== 'false';
        } catch {
          return true;
        }
      })();

      try {
        const result = await fetchDigimonAiDialogue({
          speciesName: species?.name || pet.nickname || 'Digimon',
          speciesId: pet.currentSpeciesId,
          stage: pet.stage,
          attribute: species?.attribute,
          type: species?.type,
          description: species?.description,
          signatureMove: species?.signatureMove?.name,
          crestName: egg?.crestName,
          tamerName: egg?.tamerName,
          playerName: pet.playerName,
          tamerProfile: pet.tamerProfile,
          hunger: pet.hunger,
          happiness: pet.happiness,
          energy: pet.energy,
          strength: pet.strength,
          weight: pet.weight,
          isSick: pet.isSick,
          poopCount: pet.poopCount,
          battlesWon: pet.battlesWon,
          battlesTotal: pet.battlesTotal,
          careMistakes: pet.careMistakes,
          userMessage: customMessage,
          history: priorHistory,
          voicePersona: profile.persona,
          voiceMode: canAutoSpeak && !sound.getMuted(),
          roomWeather: pet.roomWeather,
        });

        setChatHistory((prev) => [...prev, { role: 'model', text: result.text }]);
        updateBubblePlacement();
        setSpeechBubble(result.text);
        if (result.source === 'ai' && canAutoSpeak && !sound.getMuted()) {
          digimonVoice.speak(result.text, profile);
        } else {
          sound.playAlert();
        }
        onTouchBondRef.current?.('rub', 2);
        setCurrentAction('happy');
        setTimeout(() => {
          setCurrentAction(pet.isSick ? 'sick' : 'idle');
        }, 1500);

        const aiReadMs = Math.max(9000, Math.min(14000, 3500 + result.text.length * 45));
        speechTimerRef.current = setTimeout(() => {
          setSpeechBubble(null);
        }, aiReadMs);
      } catch (err) {
        console.warn('Speech trigger error:', err);
        const fallback = getContextualQuote(pet.currentSpeciesId, {
          playerName: pet.playerName,
          tamerProfile: pet.tamerProfile,
          isSick: pet.isSick,
          hunger: pet.hunger,
          poopCount: pet.poopCount,
          happiness: pet.happiness,
          roomWeather: pet.roomWeather,
          careMistakes: pet.careMistakes,
        });
        updateBubblePlacement();
        setSpeechBubble(fallback);
        sound.playAlert();
      } finally {
        setIsAiThinking(false);
      }
      return;
    }

    const msg = getContextualQuote(pet.currentSpeciesId, {
      playerName: pet.playerName,
      tamerProfile: pet.tamerProfile,
      isSick: pet.isSick,
      hunger: pet.hunger,
      poopCount: pet.poopCount,
      happiness: pet.happiness,
      isSleeping: pet.isSleeping,
      batteryLevel: battery.level,
      currentTimeStr,
      careMistakes: pet.careMistakes,
      roomWeather: pet.roomWeather,
    });

    updateBubblePlacement();
    setSpeechBubble(msg);
    sound.playAlert();

    const quoteReadMs = Math.max(5000, Math.min(9000, 2600 + msg.length * 45));
    speechTimerRef.current = setTimeout(() => {
      setSpeechBubble(null);
    }, quoteReadMs);
  };

  const handleSendUserChat = (text: string) => {
    if (!text || !text.trim() || isAiThinking) return;
    const clean = text.trim();
    setChatInputText('');
    triggerSpeech(clean);
  };

  const triggerFloatInvasionAssist = () => {
    const cur = floatInvasionRef.current;
    if (!cur || cur.phase !== 'fighting') return;
    const now = Date.now();
    if (now - cur.lastAssistAt < 1800) return;

    if (cur.nextAttacker === 'enemy') {
      sound.playButton();
      triggerHaptic('light');
      setFloatInvasion((prev) =>
        prev && prev.id === cur.id && prev.phase === 'fighting'
          ? {
              ...prev,
              playerGuardReady: true,
              lastAssistAt: now,
              assistsUsed: prev.assistsUsed + 1,
              assistFeedbackText: 'GUARD READY (-60%)!',
            }
          : prev
      );
      return;
    }

    const elMult = getElementDamageMultiplier(cur.playerMoveElement, cur.enemyElement);
    const pulseDmg = Math.max(8, Math.round(cur.playerOffense * 0.42 * elMult));
    const nextEnemyHp = Math.max(0, cur.enemyHp - pulseDmg);
    const wonOnPulse = nextEnemyHp <= 0;
    const nextAssistsUsed = cur.assistsUsed + 1;

    sound.playBlast();
    triggerHaptic('medium');
    setCurrentAction('happy');

    if (wonOnPulse) {
      const damageTaken = Math.max(0, cur.startingPlayerHp - cur.playerHp);
      const enemyIdx = Math.max(1, getStageOrderIndex(cur.enemyStage));
      const baseWinBits = cur.isBossRift ? 48 + enemyIdx * 18 : Math.max(18, 22 + enemyIdx * 14);
      const bitsDelta = Math.round(baseWinBits * cur.playerBitsMult);
      const battleExpGain = cur.isBossRift ? 34 + enemyIdx * 10 : Math.max(12, 10 + enemyIdx * 7);
      const dpGain = cur.isBossRift ? 8 + enemyIdx : 4 + enemyIdx;
      const happinessDelta = cur.isBossRift ? 8 : 4;
      const dataShardsGain = cur.isBossRift ? 3 : 1;
      const bossCoreGain = cur.isBossRift ? 1 : 0;
      const recoverySmallGain = cur.isBossRift ? 1 : 0;

      if (resolvedInvasionIdRef.current !== cur.id) {
        resolvedInvasionIdRef.current = cur.id;
        onFloatInvasionCompleteRef.current?.({
          won: true,
          enemySpeciesId: cur.enemySpecies.id,
          enemyName: cur.enemyName,
          enemyStage: cur.enemyStage,
          remainingHp: cur.playerHp,
          maxHp: cur.playerMaxHp,
          damageTaken,
          bitsDelta,
          battleExpGain,
          dpGain,
          happinessDelta,
          isBossRift: cur.isBossRift,
          dataShardsGain,
          bossCoreGain,
          recoverySmallGain,
          assistsUsed: nextAssistsUsed,
        });
      }

      sound.playVictory();
      triggerHaptic('success');
      triggerFloatMicroMood('purr', 2600);
      showShortSpeech(
        cur.isBossRift
          ? `ASSIST KO! BOSS RIFT CLEARED! +${bitsDelta} Bits, +3 Shards, +1 Core!`
          : `Assist KO vs ${cur.enemyName}! +${bitsDelta} Bits`,
        4000
      );

      setFloatInvasion((prev) =>
        prev && prev.id === cur.id
          ? {
              ...prev,
              phase: 'resolved',
              won: true,
              enemyHp: 0,
              lastAssistAt: now,
              assistsUsed: nextAssistsUsed,
              assistFeedbackText: 'ASSIST KO!',
              enemyAction: 'faint',
              playerLunging: true,
              enemyHurtFlash: true,
              activeStrike: {
                attacker: 'player',
                damage: pulseDmg,
                crit: true,
                moveName: 'Assist Pulse',
                element: cur.playerMoveElement,
                nonce: now,
              },
              bannerText: cur.isBossRift
                ? `RIFT CLEARED! +${bitsDelta} BITS · +3 SHARDS · +1 CORE`
                : `VICTORY! +${bitsDelta} BITS · HP ${prev.playerHp}/${prev.playerMaxHp}`,
            }
          : prev
      );
      window.setTimeout(() => {
        setFloatInvasion((c) => (c && c.id === cur.id ? null : c));
        setCurrentAction(petVitalsRef.current.isSleeping ? 'sleep' : petVitalsRef.current.isSick ? 'sick' : 'idle');
      }, 3400);
      return;
    }

    setFloatInvasion((prev) =>
      prev && prev.id === cur.id && prev.phase === 'fighting'
        ? {
            ...prev,
            enemyHp: nextEnemyHp,
            lastAssistAt: now,
            assistsUsed: nextAssistsUsed,
            assistFeedbackText: `ASSIST PULSE -${pulseDmg}!`,
            playerLunging: true,
            enemyHurtFlash: true,
            enemyAction: 'sick',
            activeStrike: {
              attacker: 'player',
              damage: pulseDmg,
              crit: false,
              moveName: 'Assist Pulse',
              element: cur.playerMoveElement,
              nonce: now,
            },
          }
        : prev
    );
    window.setTimeout(() => {
      setFloatInvasion((prev) =>
        prev && prev.id === cur.id
          ? { ...prev, playerLunging: false, enemyHurtFlash: false, enemyAction: 'idle' }
          : prev
      );
      setCurrentAction(petVitalsRef.current.isSick ? 'sick' : 'idle');
    }, 320);
  };

  const handleSpriteClick = () => {
    if (floatInvasionRef.current) {
      if (floatInvasionRef.current.phase === 'fighting') {
        triggerFloatInvasionAssist();
      }
      return;
    }
    const now = Date.now();
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);

    if (lastTapMsRef.current > 0 && now - lastTapMsRef.current <= 320) {
      tapCountRef.current += 1;
    } else {
      tapCountRef.current = 1;
    }
    lastTapMsRef.current = now;

    if (tapCountRef.current >= 3) {
      tapCountRef.current = 0;
      lastTapMsRef.current = 0;
      setIsMenuOpen(false);
      sound.playButton();
      onToggleOverlay();
      return;
    }

    const currentTapCount = tapCountRef.current;
    tapTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
      lastTapMsRef.current = 0;
      if (currentTapCount === 2) {
        singleTapPokeTimesRef.current = [];
        sound.playButton();
        setIsMenuOpen((prev) => !prev);
      } else {
        const pokeNow = Date.now();
        const recentPokes = singleTapPokeTimesRef.current.filter((t) => pokeNow - t < 7000);
        recentPokes.push(pokeNow);
        singleTapPokeTimesRef.current = recentPokes;

        if (!isPetSleeping && recentPokes.length >= 4) {
          singleTapPokeTimesRef.current = [];
          sound.playNudgeAnnoyed();
          triggerHaptic('medium');
          triggerFloatMicroMood('annoyed', 2100);
          onTouchBondRef.current?.('poke', 0);

          const w = typeof window !== 'undefined' ? window.innerWidth : 380;
          const p = physicsRef.current;
          const dodgeRight = p.posX < w * 0.5;
          const nextX = Math.max(12, Math.min(w - SPRITE_BOX_WIDTH - 12, p.posX + (dodgeRight ? 42 : -42)));
          p.posX = nextX;
          p.targetX = nextX;
          xMotion.set(nextX);
          setFacing(dodgeRight ? 'left' : 'right');
          showShortSpeech('Hey! Stop poking me! 💢', 2400);
          return;
        }

        if (isUnconsciousRef.current) {
          sound.playAlert();
          showShortSpeech(
            totalRecoveryDiskCount > 0
              ? '💫 Unconscious... Open the app or double-tap for an emergency Med!'
              : '💫 Unconscious... No Recovery Disks! Open the app to check on them.',
            3800
          );
          return;
        }

        sound.playChirp();
        if (!speechBubble) {
          triggerSpeech();
        }
      }
    }, currentTapCount === 2 ? 260 : 280);
  };

  const handlePetDigimon = () => {
    sound.playButton();
    setCurrentAction('happy');
    onPet();
    setTimeout(() => {
      setCurrentAction(petVitalsRef.current.isSleeping ? 'sleep' : pet.isSick ? 'sick' : 'idle');
    }, 1500);
  };

  const handleFeedActiveFood = () => {
    const food = activeFood;
    const stock = activeFoodStock;
    if (stock <= 0) {
      if (onFeedFood) {
        onFeedFood(food);
      } else {
        onFeedMeat();
      }
      return;
    }
    const feedRes = onFeedFood
      ? onFeedFood(food)
      : food === 'meat'
      ? (onFeedMeat(), { ok: true })
      : { ok: false };
    const wasRefused = typeof feedRes === 'object' && feedRes !== null && Boolean(feedRes.refused);
    const wasBlocked = feedRes === false || (typeof feedRes === 'object' && feedRes !== null && !feedRes.ok);
    if (wasRefused) {
      triggerFloatMicroMood('annoyed', 2100);
      showShortSpeech(`Blech! No ${FOOD_LABELS[food]}! 💢`, 2800);
      return;
    }
    if (wasBlocked) return;

    const affinity = getSpeciesFoodAffinity(pet.currentSpeciesId, species, food);
    eatLockUntilRef.current = Date.now() + 2650;
    setActiveEatItem(food);
    setCurrentAction('eat');
    setTimeout(() => {
      setCurrentAction('happy');
      if (affinity.level !== 'neutral') {
        if (affinity.microMood) triggerFloatMicroMood(affinity.microMood, 2100);
        showShortSpeech(affinity.reactionLine, 3200);
      }
      setTimeout(() => {
        setCurrentAction(petVitalsRef.current.isSleeping ? 'sleep' : pet.isSick ? 'sick' : 'idle');
      }, 900);
    }, 1700);
  };

  const handleGiveVitamin = () => {
    if (pet.vitaminStock <= 0) {
      onGiveVitamin();
      return;
    }
    const result = onGiveVitamin();
    if (result && typeof result === 'object' && !result.ok) {
      return;
    }
    const wasOverused = Boolean(result && typeof result === 'object' && result.overused);
    eatLockUntilRef.current = Date.now() + 2650;
    setActiveEatItem('vitamin');
    setCurrentAction('eat');
    setTimeout(() => {
      if (wasOverused) {
        setCurrentAction('sick');
        triggerFloatMicroMood('annoyed', 2600);
        showShortSpeech('Ugh... too many vitamins! My tummy hurts... 🤢', 3400);
      } else {
        setCurrentAction('happy');
      }
      setTimeout(() => {
        setCurrentAction(petVitalsRef.current.isSleeping ? 'sleep' : (wasOverused || petVitalsRef.current.isSick) ? 'sick' : 'idle');
      }, 1000);
    }, 1500);
  };

  const handleUseEmergencyMed = () => {
    if (!nextEmergencyTier || !onUseRecoveryItem) {
      sound.playAlert();
      showShortSpeech('No Recovery Disks left! Tap Open App to heal them.', 3600);
      return;
    }
    const ok = onUseRecoveryItem(nextEmergencyTier);
    if (!ok) {
      sound.playAlert();
      return;
    }
    setUnconsciousAfterLoss(false);
    setIsMenuOpen(false);
    sound.playVictory();
    triggerHaptic('success');
    setCurrentAction('happy');
    showShortSpeech('Back on my feet! Thanks for the emergency Med! ♥', 3200);
    setTimeout(() => {
      setCurrentAction(petVitalsRef.current.isSleeping ? 'sleep' : petVitalsRef.current.isSick ? 'sick' : 'idle');
    }, 1400);
  };

  const toggleSound = () => {
    const next = sound.toggleMute();
    setIsMuted(next);
  };

  const handleTossFloatBall = () => {
    if (floatBall) {
      sound.playButton();
      setFloatBall(null);
      setCurrentAction(petVitalsRef.current.isSleeping ? 'sleep' : petVitalsRef.current.isSick ? 'sick' : 'idle');
      return;
    }
    if (isPetSleeping || pet.isDead || pet.isFrozen) {
      sound.playAlert();
      return;
    }
    const w = typeof window !== 'undefined' ? window.innerWidth : 380;
    const p = physicsRef.current;
    const tossRight = p.posX < w * 0.5;
    const startX = Math.max(20, Math.min(w - 50, p.posX + (tossRight ? 64 : -32)));
    const startY = Math.max(92, p.posY - 12);
    const now = Date.now();
    sound.playToyBounce();
    triggerHaptic('light');
    setIsOffScreenHidden(false);
    p.offScreenPhase = 'none';
    setFloatBall({
      id: now,
      lastActiveAt: now,
      x: startX,
      y: startY,
      vx: tossRight ? 5.2 : -5.2,
      vy: -6.5,
      rotation: 0,
      dragging: false,
      lastKickAt: 0,
    });
    triggerFloatMicroMood('curious', 1800);
    showShortSpeech('Grab & flick the ball! ⚽', 2200);
  };

  const handleFloatBallPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!floatBallRef.current) return;
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const now = Date.now();
    floatBallDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      lastTime: now,
      vxSample: 0,
      vySample: 0,
    };
    triggerHaptic('light');
    setFloatBall((prev) => (prev ? { ...prev, dragging: true, vx: 0, vy: 0, lastActiveAt: now } : null));
  };

  const handleFloatBallPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = floatBallDragRef.current;
    if (!drag.active || (drag.pointerId !== null && drag.pointerId !== e.pointerId)) return;
    e.stopPropagation();

    const w = typeof window !== 'undefined' ? window.innerWidth : 380;
    const h = typeof window !== 'undefined' ? window.innerHeight : 760;
    const now = Date.now();
    const dt = Math.max(8, now - drag.lastTime);
    const dx = e.clientX - drag.lastClientX;
    const dy = e.clientY - drag.lastClientY;

    const instVx = (dx / dt) * 36;
    const instVy = (dy / dt) * 36;
    drag.vxSample = drag.vxSample * 0.45 + instVx * 0.55;
    drag.vySample = drag.vySample * 0.45 + instVy * 0.55;
    drag.lastClientX = e.clientX;
    drag.lastClientY = e.clientY;
    drag.lastTime = now;

    setFloatBall((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        x: Math.max(10, Math.min(w - 46, prev.x + dx)),
        y: Math.max(72, Math.min(h - 54, prev.y + dy)),
        rotation: (prev.rotation + dx * 2.5) % 360,
        lastActiveAt: now,
      };
    });
  };

  const handleFloatBallPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = floatBallDragRef.current;
    if (!drag.active) return;
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    drag.active = false;
    drag.pointerId = null;

    const launchVx = Math.max(-18, Math.min(18, drag.vxSample));
    let launchVy = Math.max(-18, Math.min(16, drag.vySample));
    if (Math.hypot(launchVx, launchVy) < 1.8) {
      launchVy = -6.5;
    }
    const now = Date.now();
    sound.playToyBounce();
    setFloatBall((prev) =>
      prev
        ? {
            ...prev,
            dragging: false,
            vx: launchVx,
            vy: launchVy,
            lastActiveAt: now,
          }
        : null
    );
  };

  const handleToggleFloatLaserMode = () => {
    if (isFloatLaserMode) {
      sound.playButton();
      setIsFloatLaserMode(false);
      setFloatLaser({ active: false, x: 0, y: 0 });
      return;
    }
    if (isPetSleeping || pet.isDead || pet.isFrozen) {
      sound.playAlert();
      return;
    }
    sound.playArcadeBlip();
    triggerHaptic('light');
    setIsOffScreenHidden(false);
    physicsRef.current.offScreenPhase = 'none';
    setIsFloatLaserMode(true);
    showShortSpeech('Press & hold anywhere — I will chase the laser! 🔆', 2600);
  };

  const renderFoodIcon = (food: FoodKind, className: string) => {
    if (food === 'sirloin') return <PixelSirloinIcon className={className} />;
    if (food === 'mushroom') return <PixelMushroomIcon className={className} />;
    if (food === 'berry') return <PixelBerryIcon className={className} />;
    if (food === 'carrot') return <PixelCarrotIcon className={className} />;
    if (food === 'broccoli') return <PixelBroccoliIcon className={className} />;
    if (food === 'banana') return <PixelBananaIcon className={className} />;
    if (food === 'melon') return <PixelMelonIcon className={className} />;
    if (food === 'fish') return <PixelFishIcon className={className} />;
    return <PixelMeatIcon className={className} />;
  };

  const handleTossFloatFood = () => {
    if (pet.isDead || pet.isFrozen || isPetSleeping) {
      sound.playAlert();
      return;
    }
    const food = activeFoodRef.current;
    if (activeFoodStockRef.current <= 0) {
      sound.playAlert();
      showShortSpeech(`Out of ${FOOD_LABELS[food]}! Grab some in Shop 🛒`, 2400);
      return;
    }
    const w = typeof window !== 'undefined' ? window.innerWidth : 380;
    const p = physicsRef.current;
    const tossRight = p.posX < w * 0.5;
    const startX = Math.max(24, Math.min(w - 56, tossRight ? w * 0.78 : w * 0.22));
    sound.playToyBounce();
    triggerHaptic('light');
    setIsOffScreenHidden(false);
    p.offScreenPhase = 'none';
    setFloatTossedFood({
      id: Date.now(),
      food,
      x: startX,
      y: 96,
      vx: tossRight ? -3.4 : 3.4,
      vy: -2.2,
      rotation: 0,
    });
    showShortSpeech(`Ooh! Flying ${FOOD_LABELS[food]}!! ✨`, 2200);
  };

  if (!isOverlayActive) return null;

  const shortPresetLabel =
    gridPreset === 'asus-4row'
      ? '4-ROW'
      : gridPreset === 'compact-5row'
      ? '5-ROW'
      : 'DOCK';

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden font-display">
      {/* Floating System HUD Bar */}
      <motion.div
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="absolute top-[max(calc(env(safe-area-inset-top,0px)+0.75rem),3rem)] sm:top-4 left-1/2 -translate-x-1/2 pointer-events-auto bg-slate-900/95 backdrop-blur-md border border-cyan-500/30 shadow-2xl shadow-cyan-950/50 rounded-full px-3.5 py-1.5 flex items-center gap-2.5 sm:gap-3 text-xs text-slate-200 max-w-[95vw] overflow-x-auto"
      >
        <div className="flex items-center gap-1.5 text-cyan-400 font-pixel text-[10px] shrink-0">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{isFlying ? 'FLIGHT' : 'GRID'}</span>
        </div>

        {!isFlying && (
          <>
            <div className="h-3 w-[1px] bg-slate-700 shrink-0" />
            <button
              onClick={handleCycleGridPreset}
              className="flex items-center gap-1 text-[10px] font-pixel text-amber-300 hover:text-amber-200 transition-colors cursor-pointer shrink-0"
              title={`Launcher Grid: ${GRID_LAYOUT_PRESETS[gridPreset].label} (tap to cycle)`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{shortPresetLabel}</span>
            </button>
          </>
        )}

        <div className="h-3 w-[1px] bg-slate-700 shrink-0" />

        {/* Battery Monitor */}
        <div className="flex items-center gap-1 text-slate-300 shrink-0">
          {battery.charging ? (
            <BatteryCharging className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          ) : (
            <Battery className="w-3.5 h-3.5 text-amber-400" />
          )}
          <span>{battery.level}%</span>
        </div>

        <div className="h-3 w-[1px] bg-slate-700 shrink-0" />

        {/* Clock */}
        <div className="flex items-center gap-1 text-slate-300 shrink-0">
          <Clock className="w-3.5 h-3.5 text-sky-400" />
          <span>{currentTimeStr}</span>
        </div>

        <div className="h-3 w-[1px] bg-slate-700 shrink-0" />

        {/* Toss / Toggle Digi-Ball button */}
        <button
          onClick={handleTossFloatBall}
          className={`px-2 py-0.5 rounded-full border flex items-center gap-1 text-[10px] font-pixel transition-all active:scale-90 shrink-0 cursor-pointer ${
            floatBall
              ? 'bg-cyan-500/30 border-cyan-400 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.35)]'
              : 'bg-cyan-950/80 hover:bg-cyan-500/30 border-cyan-500/40 text-cyan-200'
          }`}
          title={floatBall ? 'Put away Digi-Ball' : 'Toss Bouncy Digi-Ball (grab & flick it around the screen!)'}
        >
          <PixelToyBallIcon className="w-3.5 h-3.5" />
          <span>{floatBall ? 'STOP' : 'TOY'}</span>
        </button>

        {/* Holo-Laser Hold button */}
        <button
          onClick={handleToggleFloatLaserMode}
          className={`px-2 py-0.5 rounded-full border flex items-center gap-1 text-[10px] font-pixel transition-all active:scale-90 shrink-0 cursor-pointer ${
            isFloatLaserMode
              ? 'bg-fuchsia-500/35 border-fuchsia-400 text-fuchsia-100 shadow-[0_0_10px_rgba(232,121,249,0.4)]'
              : 'bg-fuchsia-950/80 hover:bg-fuchsia-500/30 border-fuchsia-500/40 text-fuchsia-200'
          }`}
          title={isFloatLaserMode ? 'Turn off Holo-Laser' : 'Turn on Holo-Laser (press & hold screen to steer your Digimon!)'}
        >
          <PixelLaserOrbIcon className="w-3.5 h-3.5" />
          <span>{isFloatLaserMode ? 'LASER ON' : 'LASER'}</span>
        </button>

        {/* Last Fed Food Toss snack button */}
        <button
          onClick={handleTossFloatFood}
          className="px-2 py-0.5 rounded-full border flex items-center gap-1 text-[10px] font-pixel transition-all active:scale-90 shrink-0 cursor-pointer bg-amber-950/80 hover:bg-amber-500/30 border-amber-500/45 text-amber-200"
          title={`Toss a ${FOOD_LABELS[activeFood]} onto screen (${activeFoodStock} left)`}
        >
          {renderFoodIcon(activeFood, 'w-3.5 h-3.5')}
          <span>{activeFoodShort}</span>
        </button>

        <div className="h-3 w-[1px] bg-slate-700 shrink-0" />

        {/* Mute button */}
        <button
          onClick={toggleSound}
          className="p-1 hover:text-cyan-400 transition-colors shrink-0 cursor-pointer"
          title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
        </button>

        {/* Pop out to Native Android Overlay or Open Float App Menu on PC/Web */}
        {onOpenNativePip && (
          <>
            <div className="h-3 w-[1px] bg-slate-700 shrink-0" />
            <button
              onClick={onOpenNativePip}
              className="bg-purple-500/25 hover:bg-purple-500/40 text-purple-200 border border-purple-500/40 px-2.5 py-0.5 rounded-full flex items-center gap-1 text-[11px] font-medium transition-all cursor-pointer shadow-sm shadow-purple-500/20 active:scale-95 shrink-0"
              title={
                Capacitor.isNativePlatform()
                  ? 'Pop out to Native Android Floating Window (over all apps)'
                  : 'Open Float App Menu (Grid, Preview & Desktop PiP)'
              }
            >
              {Capacitor.isNativePlatform() ? (
                <>
                  <Smartphone className="w-3.5 h-3.5 text-purple-400" />
                  <span>Float Over Apps</span>
                </>
              ) : (
                <>
                  <Monitor className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Float Menu</span>
                </>
              )}
            </button>
          </>
        )}

        <div className="h-3 w-[1px] bg-slate-700 shrink-0" />

        {/* Switch back to Main Digivice */}
        <button
          onClick={onToggleOverlay}
          className="bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 border border-cyan-500/40 px-2.5 py-0.5 rounded-full flex items-center gap-1 text-[11px] font-medium transition-all cursor-pointer shrink-0"
        >
          <Minimize2 className="w-3 h-3" />
          <span>Dock</span>
        </button>
      </motion.div>

      {/* Drag-to-Bottom Dismiss Drop Target */}
      <AnimatePresence>
        {isDraggingPet && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1, scale: isOverDismissZone ? 1.15 : 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 pointer-events-none flex flex-col items-center gap-1"
          >
            <div
              className={`w-12 h-12 rounded-full border-2 flex items-center justify-center shadow-xl transition-colors ${
                isOverDismissZone
                  ? 'bg-rose-500 border-white text-white shadow-rose-500/50'
                  : 'bg-slate-900/90 border-rose-400/80 text-rose-300'
              }`}
            >
              <X className="w-6 h-6" />
            </div>
            <span
              className={`font-pixel text-[8px] px-2 py-0.5 rounded-full ${
                isOverDismissZone
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-900/85 text-rose-200'
              }`}
            >
              {isOverDismissZone ? 'RELEASE TO CLOSE' : 'DROP TO CLOSE'}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stationary On-Screen Poop Piles (remain grounded on screen even when Digimon roams or goes off-screen) */}
      <AnimatePresence>
        {poopSpots.map((spot) => (
          <motion.button
            key={`float-poop-${spot.id}`}
            type="button"
            initial={{ scale: 0.25, opacity: 0, y: -10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.2, opacity: 0, y: -12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            style={{ left: spot.x, top: spot.y }}
            onClick={(e) => {
              e.stopPropagation();
              onCleanPoop();
            }}
            aria-label="Clean Digimon poop"
            title="Tap to flush poop!"
            className="fixed z-20 w-11 h-11 flex flex-col items-center justify-end pb-1 pointer-events-auto cursor-pointer group focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-lg select-none"
          >
            <div className="flex items-end gap-1.5 mb-0.5 pointer-events-none" aria-hidden="true">
              <motion.span
                animate={{ y: [0, -3, 0], opacity: [0.45, 0.9, 0.45] }}
                transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                className="w-1 h-2 bg-lime-400/80 rounded-full"
              />
              <motion.span
                animate={{ y: [-1, -4, -1], opacity: [0.35, 0.85, 0.35] }}
                transition={{ repeat: Infinity, duration: 1.8, delay: 0.35, ease: 'easeInOut' }}
                className="w-1 h-2.5 bg-amber-300/80 rounded-full"
              />
            </div>
            <motion.div
              animate={{ rotate: [-3, 3, -3] }}
              transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
              className="filter drop-shadow-[0_3px_4px_rgba(0,0,0,0.55)] group-hover:scale-110 group-active:scale-90 transition-transform"
            >
              <PixelPoopIcon className="w-8 h-8" />
            </motion.div>
            <span
              aria-hidden="true"
              className="w-6 h-1 bg-black/40 rounded-full -mt-0.5 pointer-events-none"
            />
          </motion.button>
        ))}
      </AnimatePresence>

      {/* Drifting Digital Dust Mote (tappable or catchable by Digimon) */}
      <AnimatePresence>
        {dustMote && (
          <motion.button
            key={`float-mote-${dustMote.id}`}
            type="button"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0.9, 1.25, 0.9], opacity: [0.7, 1, 0.7] }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
            style={{ left: dustMote.x, top: dustMote.y }}
            onClick={(e) => {
              e.stopPropagation();
              sound.playChirp();
              triggerHaptic('light');
              triggerFloatMicroMood('purr', 1800);
              onTouchBondRef.current?.('rub', 2);
              showShortSpeech('Caught that pixel spark! ✨', 2400);
              setDustMote(null);
            }}
            aria-label="Catch floating pixel spark"
            className="fixed z-20 w-11 h-11 flex items-center justify-center pointer-events-auto cursor-pointer select-none"
          >
            <span className="w-3.5 h-3.5 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,0.95)] ring-2 ring-cyan-300/70" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Grabbable, Flickable & Kickable Pixel Digi-Ball Toy in Float Mode */}
      {floatBall && (
        <div
          onPointerDown={handleFloatBallPointerDown}
          onPointerMove={handleFloatBallPointerMove}
          onPointerUp={handleFloatBallPointerUp}
          onPointerCancel={handleFloatBallPointerUp}
          style={{ left: floatBall.x, top: floatBall.y }}
          title="Grab & flick the Digi-Ball!"
          className="fixed z-30 pointer-events-auto cursor-grab active:cursor-grabbing touch-none select-none p-1.5"
        >
          <div style={{ transform: `rotate(${floatBall.rotation}deg)` }}>
            <PixelToyBallIcon className="w-8 h-8 drop-shadow-[0_4px_6px_rgba(0,0,0,0.6)]" />
          </div>
        </div>
      )}

      {/* Tossed Flying Food in Float Mode */}
      {floatTossedFood && (
        <div
          style={{ left: floatTossedFood.x, top: floatTossedFood.y }}
          className="fixed z-30 pointer-events-none select-none"
        >
          <div style={{ transform: `rotate(${floatTossedFood.rotation}deg)` }}>
            {renderFoodIcon(floatTossedFood.food, 'w-8 h-8 drop-shadow-[0_4px_8px_rgba(251,191,36,0.65)]')}
          </div>
        </div>
      )}

      {/* Full-Screen Pointer-Capture Layer when Holo-Laser Mode is active */}
      {isFloatLaserMode && (
        <div
          onPointerDown={(e) => {
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            setFloatLaser({ active: true, x: e.clientX, y: e.clientY });
          }}
          onPointerMove={(e) => {
            if (!floatLaserRef.current.active) return;
            setFloatLaser({ active: true, x: e.clientX, y: e.clientY });
          }}
          onPointerUp={(e) => {
            try {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            } catch {
              // ignore
            }
            setFloatLaser((prev) => ({ ...prev, active: false }));
          }}
          onPointerCancel={() => setFloatLaser((prev) => ({ ...prev, active: false }))}
          className="fixed inset-0 z-10 pointer-events-auto touch-none cursor-crosshair"
        />
      )}

      {/* Active Holo-Laser Target Dot */}
      {isFloatLaserMode && floatLaser.active && (
        <div
          style={{ left: floatLaser.x, top: floatLaser.y }}
          className="fixed -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none select-none flex items-center justify-center"
        >
          <span className="absolute w-9 h-9 rounded-full bg-fuchsia-400/35 animate-ping" />
          <PixelLaserOrbIcon className="w-6 h-6 drop-shadow-[0_0_12px_rgba(232,121,249,0.95)]" />
        </div>
      )}

      {/* Friendly Drop-In Visitor Cameo in Float Mode */}
      <AnimatePresence>
        {floatVisitor && (
          <motion.div
            key={`float-visitor-${floatVisitor.species.id}`}
            initial={{ scale: 0.4, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.4, opacity: 0, y: 12 }}
            style={{ left: floatVisitor.x, top: floatVisitor.y }}
            className="fixed z-20 flex flex-col items-center pointer-events-auto select-none"
          >
            <div className="mb-1 max-w-[150px] bg-amber-50/95 text-slate-900 border-2 border-slate-900 rounded-xl px-2 py-0.5 text-[9px] font-bold shadow-lg text-center leading-tight">
              {floatVisitor.greeting}
            </div>
            <div className="relative flex items-center">
              <div className="opacity-95 filter drop-shadow-md">
                <DigimonSprite
                  species={floatVisitor.species}
                  action={floatVisitor.claimed ? 'happy' : 'idle'}
                  facing={floatVisitor.x > winW * 0.5 ? 'left' : 'right'}
                  scale={Number((0.62 * floatScale).toFixed(2))}
                />
              </div>
              {!floatVisitor.claimed && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    sound.playVisitorChime();
                    triggerHaptic('success');
                    onVisitorGiftRef.current?.(floatVisitor.gift);
                    setFloatVisitor((prev) => (prev ? { ...prev, claimed: true } : null));
                    showShortSpeech(
                      `${floatVisitor.reply} (${floatVisitor.gift.label}!)`,
                      4200
                    );
                    triggerFloatMicroMood('purr', 2200);
                    if (visitorTimerRef.current) clearTimeout(visitorTimerRef.current);
                    visitorTimerRef.current = setTimeout(() => setFloatVisitor(null), 2600);
                  }}
                  aria-label={`Accept gift from ${floatVisitor.species.name}`}
                  className="ml-0.5 min-w-[44px] min-h-[44px] px-2 py-1 rounded-2xl bg-amber-400 hover:bg-amber-300 border-2 border-slate-950 text-slate-950 font-pixel text-[9px] shadow-xl flex flex-col items-center justify-center cursor-pointer active:scale-90 transition-transform animate-bounce"
                >
                  <span>🎁</span>
                  <span>GIFT</span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Wild Invasion Auto-Battle Alert Banner & Invader Sprite */}
      <AnimatePresence>
        {floatInvasion && (
          <>
            <motion.div
              key={`invasion-banner-${floatInvasion.id}`}
              initial={{ opacity: 0, y: -12, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.92 }}
              className={`fixed top-[max(calc(env(safe-area-inset-top,0px)+3.5rem),5.75rem)] sm:top-16 left-1/2 -translate-x-1/2 z-40 pointer-events-none px-3.5 py-1.5 rounded-xl border-2 shadow-2xl flex items-center gap-2 font-pixel text-[9px] sm:text-[10px] tracking-wide whitespace-nowrap max-w-[92vw] truncate ${
                floatInvasion.phase === 'resolved'
                  ? floatInvasion.won
                    ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
                    : 'bg-rose-950/95 border-rose-400 text-rose-200'
                  : floatInvasion.isBossRift
                  ? 'bg-purple-950/95 border-fuchsia-400 text-fuchsia-200'
                  : 'bg-rose-950/95 border-amber-400 text-amber-200'
              }`}
            >
              <Swords className={`w-3.5 h-3.5 shrink-0 ${floatInvasion.isBossRift ? 'text-fuchsia-300' : 'text-amber-300'}`} />
              <span className="truncate">{floatInvasion.bannerText}</span>
            </motion.div>

            {/* Invader Digimon Fighter */}
            <motion.div
              key={`invasion-enemy-${floatInvasion.id}`}
              initial={{ x: winW + 40, opacity: 0 }}
              animate={{
                x: floatInvasion.enemyX + (floatInvasion.enemyLunging ? -22 : 0),
                y: floatInvasion.enemyY,
                opacity: floatInvasion.phase === 'resolved' && floatInvasion.won ? 0.45 : 1,
                scale: floatInvasion.enemyHurtFlash ? 0.92 : 1,
              }}
              exit={{ x: winW + 60, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="fixed top-0 left-0 z-30 flex flex-col items-center pointer-events-none select-none"
            >
              {/* Enemy Name & HP Bar */}
              <div
                className={`mb-1 px-2 py-0.5 rounded-lg bg-slate-950/95 border shadow-lg min-w-[96px] ${
                  floatInvasion.isBossRift ? 'border-fuchsia-400/85' : 'border-rose-500/70'
                }`}
              >
                <div
                  className={`flex items-center justify-between gap-1.5 text-[9px] font-chakra font-bold tabular-nums ${
                    floatInvasion.isBossRift ? 'text-fuchsia-200' : 'text-rose-200'
                  }`}
                >
                  <span className="truncate max-w-[64px]">
                    {floatInvasion.isBossRift ? 'RIFT ' : ''}{floatInvasion.enemyName}
                  </span>
                  <span>
                    {floatInvasion.enemyHp}/{floatInvasion.enemyMaxHp}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mt-0.5">
                  <div
                    className={`h-full transition-all duration-300 ${
                      floatInvasion.isBossRift
                        ? 'bg-gradient-to-r from-fuchsia-500 to-purple-400'
                        : 'bg-gradient-to-r from-rose-500 to-orange-400'
                    }`}
                    style={{
                      width: `${Math.max(0, Math.min(100, (floatInvasion.enemyHp / Math.max(1, floatInvasion.enemyMaxHp)) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Damage / Attack Popup on Enemy */}
              <AnimatePresence>
                {floatInvasion.activeStrike && floatInvasion.activeStrike.attacker === 'player' && (
                  <motion.div
                    key={`hit-e-${floatInvasion.activeStrike.nonce}`}
                    initial={{ opacity: 1, y: 0, scale: 0.7 }}
                    animate={{ opacity: 0, y: -26, scale: 1.15 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.72 }}
                    className="absolute -top-7 left-1/2 -translate-x-1/2 font-pixel text-[11px] text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] whitespace-nowrap z-40"
                  >
                    {floatInvasion.activeStrike.crit ? 'CRIT ' : ''}-{floatInvasion.activeStrike.damage}!
                  </motion.div>
                )}
              </AnimatePresence>

              <div
                className={`transition-transform duration-150 ${
                  floatInvasion.enemyHurtFlash ? 'brightness-200 saturate-200' : ''
                } ${
                  floatInvasion.isBossRift
                    ? 'drop-shadow-[0_0_12px_rgba(217,70,239,0.65)]'
                    : ''
                }`}
              >
                <DigimonSprite
                  species={floatInvasion.enemySpecies}
                  action={floatInvasion.enemyAction}
                  facing={floatInvasion.enemyFacing}
                  scale={Number((0.8 * floatScale).toFixed(2))}
                />
              </div>
            </motion.div>

            {/* Retro 2D Digivice Pixel Attack Projectile */}
            {floatInvasion.activeStrike && (() => {
              const fromLeft = floatInvasion.activeStrike.attacker === 'player';
              const playerPt = { x: xMotion.get() + 48, y: yMotion.get() + 62 };
              const enemyPt = { x: floatInvasion.enemyX + 48, y: floatInvasion.enemyY + 62 };
              return (
                <RetroPixelAttackVfx
                  key={`float-vfx-${floatInvasion.activeStrike.nonce}`}
                  mode="float"
                  element={
                    floatInvasion.activeStrike.element ||
                    (fromLeft ? floatInvasion.playerMoveElement : floatInvasion.enemyMoveElement)
                  }
                  moveName={floatInvasion.activeStrike.moveName}
                  fromLeft={fromLeft}
                  fixedStart={fromLeft ? playerPt : enemyPt}
                  fixedEnd={fromLeft ? enemyPt : playerPt}
                  isCrit={floatInvasion.activeStrike.crit}
                  sizePx={Math.round((floatInvasion.activeStrike.crit ? 56 : 46) * Math.max(0.75, floatScale))}
                  nonce={floatInvasion.activeStrike.nonce}
                />
              );
            })()}
          </>
        )}
      </AnimatePresence>

      {/* Floating Digimon Companion Hitbox */}
      <motion.div
        drag={!isOffScreenHidden && !floatInvasion}
        dragMomentum={false}
        style={{ x: xMotion, y: yMotion }}
        onDragStart={() => {
          isDraggingRef.current = true;
          dragStartXRef.current = xMotion.get();
          lastDragXRef.current = xMotion.get();
          dragDirRef.current = 0;
          dragFlipCountRef.current = 0;
          rubTriggeredDuringDragRef.current = false;
          if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
          tapCountRef.current = 0;
          lastTapMsRef.current = 0;
          setIsMenuOpen(false);
          setIsDraggingPet(true);
          setIsOverDismissZone(false);
          if (!isPetSleeping) {
            if (microMoodTimerRef.current) clearTimeout(microMoodTimerRef.current);
            setFloatMicroMood('dangling');
          }
          setCurrentAction('walk');
        }}
        onDrag={() => {
          const curX = xMotion.get();
          const curY = yMotion.get();
          const screenH = typeof window !== 'undefined' ? window.innerHeight : 760;
          const over = curY + SPRITE_FOOT_OFFSET >= screenH - 105;
          setIsOverDismissZone(over);

          // Gentle back-and-forth wiggle in place counts as rubbing/petting
          const dx = curX - lastDragXRef.current;
          if (Math.abs(dx) >= 4) {
            const nextDir = dx > 0 ? 1 : -1;
            if (dragDirRef.current !== 0 && nextDir !== dragDirRef.current && Math.abs(curX - dragStartXRef.current) < 85) {
              dragFlipCountRef.current += 1;
              if (dragFlipCountRef.current >= 4 && !rubTriggeredDuringDragRef.current && !over) {
                rubTriggeredDuringDragRef.current = true;
                sound.playPurr();
                triggerHaptic('light');
                triggerFloatMicroMood('purr', 2200);
                onTouchBondRef.current?.('rub', 3);
                showShortSpeech('Purring~ that feels cozy! 💕', 2600);
              }
            }
            dragDirRef.current = nextDir;
            lastDragXRef.current = curX;
          }
        }}
        onDragEnd={() => {
          isDraggingRef.current = false;
          setIsDraggingPet(false);
          const screenW = typeof window !== 'undefined' ? window.innerWidth : 380;
          const screenH = typeof window !== 'undefined' ? window.innerHeight : 760;
          const shouldClose = yMotion.get() + SPRITE_FOOT_OFFSET >= screenH - 105;
          setIsOverDismissZone(false);
          if (shouldClose) {
            setFloatMicroMood(null);
            sound.playButton();
            onToggleOverlay();
            return;
          }
          const clampedX = Math.max(10, Math.min(screenW - SPRITE_BOX_WIDTH - 10, xMotion.get()));
          const rowYs = computeRoamableRowYs(screenH, getGridRowRatios(gridPreset));
          const maxAppTopY = (rowYs[rowYs.length - 1] ?? Math.round(screenH * MAX_ROAM_ROW_RATIO)) - SPRITE_FOOT_OFFSET;
          let droppedY = Math.max(70, Math.min(maxAppTopY, yMotion.get()));

          const p = physicsRef.current;
          if (!isFlying) {
            const snapped = snapToNearestSurfaceRow(droppedY + SPRITE_FOOT_OFFSET, rowYs);
            p.rowIndex = snapped.rowIndex;
            droppedY = snapped.y - SPRITE_FOOT_OFFSET;
            p.petState = 'IDLE';
            p.stateUntilMs = Date.now() + 3200;
          } else {
            p.petState = 'IDLE';
            p.stateUntilMs = Date.now() + 2600;
          }

          p.posX = clampedX;
          p.posY = droppedY;
          xMotion.set(clampedX);
          yMotion.set(droppedY);
          if (!rubTriggeredDuringDragRef.current) {
            setFloatMicroMood(null);
            onTouchBondRef.current?.('dangle', 1);
          }
          setCurrentAction(isPetSleeping ? 'sleep' : pet.isSick ? 'sick' : 'idle');
        }}
        className={`absolute top-0 left-0 flex flex-col items-center select-none transition-opacity duration-200 ${
          isOffScreenHidden
            ? 'opacity-0 pointer-events-none'
            : 'pointer-events-auto cursor-grab active:cursor-grabbing'
        }`}
      >
        {/* Double-Tap Care HUD Top Bar: Hunger Hearts & Happiness Stars */}
        <AnimatePresence>
          {isMenuOpen && !isOffScreenHidden && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 6 }}
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-slate-950/95 backdrop-blur-md border border-cyan-400/50 rounded-full px-2.5 py-1 shadow-xl z-40 whitespace-nowrap pointer-events-auto"
            >
              <div className="flex items-center gap-0.5 text-[11px] leading-none" title={`Hunger: ${pet.hunger}%`}>
                <span className="font-pixel text-[8px] text-amber-300 mr-0.5">H</span>
                {Array.from({ length: 4 }).map((_, i) => {
                  const filled = i < (pet.hunger <= 0 ? 0 : Math.min(4, Math.ceil((pet.hunger / 100) * 4)));
                  return (
                    <span
                      key={`h-${i}`}
                      className={filled ? 'text-rose-400 drop-shadow-[0_0_4px_rgba(251,113,133,0.65)]' : 'text-slate-600'}
                    >
                      {filled ? '♥' : '♡'}
                    </span>
                  );
                })}
              </div>
              <div className="w-[1px] h-2.5 bg-slate-700" />
              <div className="flex items-center gap-0.5 text-[11px] leading-none" title={`Happiness: ${pet.happiness}%`}>
                {Array.from({ length: 4 }).map((_, i) => {
                  const filled = i < (pet.happiness <= 0 ? 0 : Math.min(4, Math.ceil((pet.happiness / 100) * 4)));
                  return (
                    <span
                      key={`s-${i}`}
                      className={filled ? 'text-amber-300 drop-shadow-[0_0_4px_rgba(252,211,77,0.65)]' : 'text-slate-600'}
                    >
                      {filled ? '★' : '☆'}
                    </span>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Speech Dialogue Bubble - Anchored by bottom/top edge so long messages never clip behind sprite or screen edges */}
        <AnimatePresence>
          {speechBubble && !isOffScreenHidden && (
            <motion.div
              initial={{ scale: 0, opacity: 0, y: bubblePlacement.below ? -8 : 8 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0, opacity: 0, y: bubblePlacement.below ? -8 : 8 }}
              className={`absolute pointer-events-none max-w-[min(260px,calc(100vw-24px))] w-max z-10 select-none ${
                bubblePlacement.below
                  ? (isMenuOpen ? 'top-full mt-16' : 'top-full mt-2')
                  : (isMenuOpen ? 'bottom-full mb-9' : 'bottom-full mb-2')
              } ${
                bubblePlacement.align === 'left'
                  ? 'left-0'
                  : bubblePlacement.align === 'right'
                  ? 'right-0'
                  : 'left-1/2 -translate-x-1/2'
              }`}
            >
              <div className="relative bg-white/95 backdrop-blur-md text-slate-900 border-2 border-slate-950 rounded-2xl px-3.5 py-2 shadow-2xl text-xs font-bold text-center filter drop-shadow-xl leading-snug whitespace-normal break-words">
                <span>{speechBubble}</span>
                {bubblePlacement.below ? (
                  <>
                    <div
                      className={`absolute -top-2 w-0 h-0 border-x-8 border-x-transparent border-b-8 border-b-white ${
                        bubblePlacement.align === 'left'
                          ? 'left-6'
                          : bubblePlacement.align === 'right'
                          ? 'right-6'
                          : 'left-1/2 -translate-x-1/2'
                      }`}
                    />
                    <div
                      className={`absolute -top-2.5 w-0 h-0 border-x-[9px] border-x-transparent border-b-[9px] border-b-slate-950 -z-10 ${
                        bubblePlacement.align === 'left'
                          ? 'left-[23px]'
                          : bubblePlacement.align === 'right'
                          ? 'right-[23px]'
                          : 'left-1/2 -translate-x-1/2'
                      }`}
                    />
                  </>
                ) : (
                  <>
                    <div
                      className={`absolute -bottom-2 w-0 h-0 border-x-8 border-x-transparent border-t-8 border-t-white ${
                        bubblePlacement.align === 'left'
                          ? 'left-6'
                          : bubblePlacement.align === 'right'
                          ? 'right-6'
                          : 'left-1/2 -translate-x-1/2'
                      }`}
                    />
                    <div
                      className={`absolute -bottom-2.5 w-0 h-0 border-x-[9px] border-x-transparent border-t-[9px] border-t-slate-950 -z-10 ${
                        bubblePlacement.align === 'left'
                          ? 'left-[23px]'
                          : bubblePlacement.align === 'right'
                          ? 'right-[23px]'
                          : 'left-1/2 -translate-x-1/2'
                      }`}
                    />
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Carried Forage Item Badge (Meat found off-screen) */}
        <AnimatePresence>
          {carriedItem === 'meat' && !isOffScreenHidden && (
            <motion.div
              initial={{ scale: 0, y: 6 }}
              animate={{ scale: 1, y: [0, -3, 0] }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ y: { repeat: Infinity, duration: 0.9 } }}
              className="absolute -top-5 -right-3 z-30 bg-indigo-950/90 border-2 border-amber-400 rounded-xl p-1 shadow-lg pointer-events-none"
            >
              <PixelMeatIcon className="w-5 h-5" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Player Invasion HP Bar & Damage Popup */}
        {floatInvasion && !isOffScreenHidden && (
          <div className="mb-1 px-2 py-0.5 rounded-lg bg-slate-950/95 border border-cyan-400/75 shadow-lg min-w-[96px] z-30 pointer-events-none">
            <div className="flex items-center justify-between gap-1.5 text-[9px] font-chakra font-bold text-cyan-200 tabular-nums">
              <span className="truncate max-w-[64px]">{pet.nickname?.trim() || species?.name || 'YOU'}</span>
              <span>
                {floatInvasion.playerHp}/{floatInvasion.playerMaxHp}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mt-0.5">
              <div
                className={`h-full transition-all duration-300 ${
                  floatInvasion.playerHp / Math.max(1, floatInvasion.playerMaxHp) <= 0.3
                    ? 'bg-rose-500'
                    : 'bg-emerald-400'
                }`}
                style={{
                  width: `${Math.max(0, Math.min(100, (floatInvasion.playerHp / Math.max(1, floatInvasion.playerMaxHp)) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        <AnimatePresence>
          {floatInvasion?.activeStrike && floatInvasion.activeStrike.attacker === 'enemy' && (
            <motion.div
              key={`hit-p-${floatInvasion.activeStrike.nonce}`}
              initial={{ opacity: 1, y: 0, scale: 0.7 }}
              animate={{ opacity: 0, y: -26, scale: 1.15 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.72 }}
              className="absolute -top-6 left-1/2 -translate-x-1/2 font-pixel text-[11px] text-rose-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] whitespace-nowrap z-40 pointer-events-none"
            >
              {floatInvasion.activeStrike.crit ? 'CRIT ' : ''}-{floatInvasion.activeStrike.damage}!
            </motion.div>
          )}
        </AnimatePresence>

        {/* Digimon Sprite (with in-place evolution aura) */}
        <div
          className={`relative z-20 transition-all duration-200 ${
            isEvolvingFlash ? 'scale-125 brightness-150 drop-shadow-[0_0_16px_rgba(250,204,21,0.95)]' : ''
          } ${floatInvasion?.playerLunging ? 'translate-x-4' : ''} ${
            floatInvasion?.playerHurtFlash ? 'brightness-200 scale-95' : ''
          } ${isUnconscious && !floatInvasion ? 'opacity-85 grayscale-[0.5]' : ''}`}
        >
          <AnimatePresence>
            {isEvolvingFlash && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none z-0"
              >
                <motion.div
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={
                    prefersReducedMotion
                      ? { scale: 1.25, opacity: 0.65 }
                      : { scale: [0.6, 1.5, 1.9], opacity: [0.95, 0.75, 0] }
                  }
                  exit={{ opacity: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0.3 : 1.4, ease: 'easeOut' }}
                  className="absolute -inset-6 rounded-full bg-radial from-amber-300/80 via-cyan-400/40 to-transparent"
                />
                {!prefersReducedMotion && (
                  <>
                    <motion.div
                      initial={{ scale: 0.5, opacity: 0.9 }}
                      animate={{ scale: 2.1, opacity: 0 }}
                      transition={{ duration: 0.95, ease: 'easeOut' }}
                      className="absolute -inset-3 rounded-full border-2 border-cyan-300/80"
                    />
                    {FLOAT_EVO_SPARKS.map((spark) => (
                      <motion.span
                        key={`float-evo-${spark.id}`}
                        initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                        animate={{
                          x: spark.dx,
                          y: spark.dy,
                          scale: [0.6, 1.2, 0.2],
                          opacity: [1, 1, 0],
                        }}
                        transition={{ duration: 0.85, delay: spark.delay, ease: 'easeOut' }}
                        style={{
                          width: `${spark.size}px`,
                          height: `${spark.size}px`,
                          backgroundColor: spark.id % 2 === 0 ? '#fde047' : '#38bdf8',
                        }}
                        className="absolute rounded-[1px]"
                      />
                    ))}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          <DigimonSprite
            species={species}
            egg={pet.stage === 'egg' ? egg : undefined}
            action={currentAction}
            eatItem={activeEatItem}
            facing={facing}
            microMood={floatMicroMood}
            scale={Number((0.8 * floatScale).toFixed(2))}
            auraId={pet.stage !== 'egg' && !pet.isDead ? getActivePartnerAura(pet) : undefined}
            onClick={handleSpriteClick}
          />
          {isUnconscious && !floatInvasion && (
            <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-30 rounded-full border border-rose-400/90 bg-rose-950/95 px-2 py-0.5 text-[8px] font-pixel font-bold tracking-wider text-rose-200 shadow-lg whitespace-nowrap animate-pulse">
              KO · MED
            </div>
          )}
        </div>

        {/* Tap-to-Assist Control During Float Invasion */}
        {floatInvasion && floatInvasion.phase === 'fighting' && !isOffScreenHidden && (
          <div className="mt-1.5 flex flex-col items-center gap-1 z-40 pointer-events-auto">
            {floatInvasion.assistFeedbackText && (
              <div className="px-2 py-0.5 rounded bg-slate-950/90 border border-cyan-400/70 font-pixel text-[8px] text-cyan-200 whitespace-nowrap shadow">
                {floatInvasion.assistFeedbackText}
              </div>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerFloatInvasionAssist();
              }}
              className={`min-h-[44px] px-3 py-1.5 rounded-xl border font-chakra font-bold text-[11px] shadow-xl flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform whitespace-nowrap ${
                floatInvasion.playerGuardReady
                  ? 'bg-sky-500 border-sky-300 text-slate-950'
                  : floatInvasion.nextAttacker === 'enemy'
                  ? 'bg-cyan-950/95 hover:bg-cyan-900 border-cyan-400 text-cyan-200'
                  : 'bg-amber-950/95 hover:bg-amber-900 border-amber-400 text-amber-200'
              }`}
            >
              {floatInvasion.nextAttacker === 'enemy' ? (
                <>
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>{floatInvasion.playerGuardReady ? 'GUARD SET' : 'ASSIST GUARD'}</span>
                </>
              ) : (
                <>
                  <Swords className="w-3.5 h-3.5 shrink-0" />
                  <span>ASSIST PULSE</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Compact Double-Tap 4-Button Care HUD Below Digimon */}
        <AnimatePresence>
          {isMenuOpen && !isOffScreenHidden && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 6 }}
              onClick={(e) => e.stopPropagation()}
              className={`absolute top-full mt-1.5 left-1/2 -translate-x-1/2 bg-slate-950/95 backdrop-blur-md border rounded-2xl p-1.5 shadow-2xl gap-1 z-50 text-slate-100 w-max pointer-events-auto ${
                isUnconscious
                  ? 'border-rose-500/70 grid grid-cols-2'
                  : 'border-cyan-500/40 grid grid-cols-4'
              }`}
            >
              {isUnconscious ? (
                <>
                  <button
                    onClick={handleUseEmergencyMed}
                    className={`flex flex-col items-center justify-center px-3 py-1.5 rounded-xl border transition-transform active:scale-90 cursor-pointer min-w-[74px] ${
                      nextEmergencyTier
                        ? 'bg-emerald-950/90 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/50'
                        : 'bg-slate-800/80 text-slate-400 border-slate-600/50'
                    }`}
                    title={nextEmergencyTier ? `Use Emergency Recovery Disk (${totalRecoveryDiskCount} left)` : 'No Recovery Disks in bag'}
                  >
                    <Shield className="w-4 h-4" />
                    <span className="text-[8px] font-pixel mt-0.5">
                      MED {totalRecoveryDiskCount}
                    </span>
                  </button>
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      sound.playButton();
                      onOpenDigivice();
                    }}
                    className="flex flex-col items-center justify-center px-3 py-1.5 rounded-xl bg-rose-950/85 hover:bg-rose-500/30 text-rose-200 border border-rose-500/50 transition-transform active:scale-90 cursor-pointer min-w-[74px]"
                    title="Open Digivice to check on partner"
                  >
                    <Smartphone className="w-4 h-4 text-rose-300" />
                    <span className="text-[8px] font-pixel mt-0.5">OPEN APP</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleFeedActiveFood}
                    className="flex flex-col items-center justify-center px-2 py-1.5 rounded-xl bg-slate-800/85 hover:bg-amber-500/30 text-amber-300 border border-amber-500/35 transition-transform active:scale-90 cursor-pointer min-w-[52px]"
                    title={`Feed ${FOOD_LABELS[activeFood]} (${activeFoodStock})`}
                  >
                    {renderFoodIcon(activeFood, 'w-4 h-4')}
                    <span className="text-[8px] font-pixel mt-0.5">{activeFoodShort} {activeFoodStock}</span>
                  </button>

                  <button
                    onClick={handleGiveVitamin}
                    className="flex flex-col items-center justify-center px-2 py-1.5 rounded-xl bg-slate-800/85 hover:bg-purple-500/30 text-purple-300 border border-purple-500/35 transition-transform active:scale-90 cursor-pointer min-w-[52px]"
                    title={`Give Vitamin (${pet.vitaminStock})`}
                  >
                    <PixelVitaminIcon className="w-4 h-4" />
                    <span className="text-[8px] font-pixel mt-0.5">VIT {pet.vitaminStock}</span>
                  </button>

                  <button
                    onClick={handlePetDigimon}
                    className="flex flex-col items-center justify-center px-2 py-1.5 rounded-xl bg-slate-800/85 hover:bg-rose-500/30 text-rose-300 border border-rose-500/35 transition-transform active:scale-90 cursor-pointer min-w-[46px]"
                    title="Praise Digimon"
                  >
                    <Heart className="w-4 h-4 text-rose-400 fill-rose-400" />
                    <span className="text-[8px] font-pixel mt-0.5">PRAISE</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      unlockVoiceAudio();
                      setIsChatInputOpen(true);
                      sound.playButton();
                    }}
                    className="flex flex-col items-center justify-center px-2 py-1.5 rounded-xl bg-cyan-950/80 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 transition-transform active:scale-90 cursor-pointer min-w-[46px]"
                    title="Chat with Digimon"
                  >
                    <MessageSquare className="w-4 h-4 text-cyan-400" />
                    <span className="text-[8px] font-pixel mt-0.5">CHAT</span>
                  </button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Interactive AI Talk Popover */}
      <AnimatePresence>
        {isChatInputOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            className="fixed bottom-[max(calc(env(safe-area-inset-bottom,0px)+1rem),1rem)] left-1/2 -translate-x-1/2 w-[min(92vw,360px)] bg-slate-950/95 backdrop-blur-md border-2 border-cyan-500/60 rounded-2xl p-3 shadow-2xl z-50 text-slate-100 flex flex-col gap-2 pointer-events-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 gap-2">
              <div className="flex items-center gap-1.5 text-xs font-chakra font-bold text-cyan-300 truncate">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse shrink-0" />
                <span className="truncate">TALK TO {species?.name?.toUpperCase() || 'DIGIMON'}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {onUpdatePlayerName && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      setDraftOverlayName(pet.playerName || '');
                      setIsEditingOverlayName((prev) => !prev);
                    }}
                    className="px-2 py-0.5 rounded-full bg-slate-900 border border-amber-500/40 text-amber-300 text-[10px] font-chakra hover:bg-slate-800 cursor-pointer"
                  >
                    {pet.playerName?.trim() ? `You: ${pet.playerName}` : 'Set Name'}
                  </button>
                )}
                <button
                  onClick={() => setIsChatInputOpen(false)}
                  className="text-slate-400 hover:text-white p-0.5 rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {isEditingOverlayName && onUpdatePlayerName && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sound.playButton();
                  onUpdatePlayerName(draftOverlayName.trim());
                  setIsEditingOverlayName(false);
                }}
                className="flex items-center gap-1.5 bg-slate-900/90 border border-amber-500/40 rounded-xl px-2 py-1"
              >
                <input
                  type="text"
                  value={draftOverlayName}
                  onChange={(e) => setDraftOverlayName(e.target.value)}
                  maxLength={20}
                  placeholder="Your name..."
                  className="flex-1 bg-transparent text-xs text-white focus:outline-none placeholder:text-slate-500"
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 rounded-lg bg-amber-500 text-slate-950 font-pixel text-[9px] font-bold cursor-pointer"
                >
                  SAVE
                </button>
              </form>
            )}

            {chatHistory.length > 0 && (
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 bg-slate-900/70 border border-slate-800 rounded-xl p-2">
                {chatHistory.slice(-6).map((turn, idx) => (
                  <div
                    key={idx}
                    className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-2.5 py-1 text-[11px] leading-snug ${
                        turn.role === 'user'
                          ? 'bg-cyan-600 text-white'
                          : 'bg-slate-800 text-slate-100 border border-slate-700'
                      }`}
                    >
                      {turn.text}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1">
              {['How are you feeling?', 'Tell me your attack!', 'Ready to battle?', 'Want some meat?'].map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => handleSendUserChat(prompt)}
                  disabled={isAiThinking}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendUserChat(chatInputText);
              }}
              className="flex items-center gap-1.5 pt-0.5"
            >
              <input
                type="text"
                value={chatInputText}
                onChange={(e) => setChatInputText(e.target.value)}
                placeholder={isAiThinking ? `${species?.name || 'Digimon'} is thinking...` : `Say something to ${species?.name || 'Digimon'}...`}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-sans placeholder:text-slate-500"
              />
              <button
                type="submit"
                onPointerDown={() => unlockVoiceAudio()}
                disabled={!chatInputText.trim() || isAiThinking}
                className="p-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 rounded-xl cursor-pointer disabled:opacity-40 transition-all active:scale-95 shadow-md shadow-cyan-500/20 flex items-center justify-center"
              >
                {isAiThinking ? (
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
