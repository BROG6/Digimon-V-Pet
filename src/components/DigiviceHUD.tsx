import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PetState, DigimonSpecies, DigiEggInfo, RoomWeatherTheme, SpriteMicroMood, VisitorGiftReward, KeychainCharmId } from '../types/digimon';
import { DigimonSprite, DigimonPose } from './DigimonSprite';
import {
  PixelMeatIcon,
  PixelSirloinIcon,
  PixelMushroomIcon,
  PixelBerryIcon,
  PixelVitaminIcon,
  PixelPoopIcon,
} from './PixelItemIcons';
import { sound, triggerHaptic } from '../utils/audio';
import { digimonVoice, resolveDigimonVoiceProfile, unlockVoiceAudio } from '../utils/digimonVoice';
import { checkEvolutionEligibility, formatDurationMs } from '../utils/evolutionEngine';
import { getEffectivePetCurrentHp, isWithinSleepWindow } from '../utils/carePacing';
import { getEffectiveBattleStats } from '../data/battleTechniques';
import {
  FoodKind,
  FOOD_LABELS,
  pickDropInVisitor,
  pickSpeciesHabit,
  pickSpontaneousCheckInQuote,
} from '../utils/livingCompanion';
import { getActivePartnerAura } from '../utils/companionAddons';
import { isXOverclockActive } from '../utils/tamerExpansionEngine';
import { 
  Heart, 
  Scale, 
  Utensils, 
  Dumbbell, 
  Swords, 
  Sparkles, 
  Moon, 
  Sun, 
  Activity, 
  Home,
  ShoppingBag,
  ExternalLink,
  Snowflake,
  RotateCw,
  Lock,
  Sliders,
} from 'lucide-react';
import {
  DIGIVICE_SHELL_SPECS,
  getActiveLcdThemeSpec,
  getActiveShellThemeId,
  isShellThemeUnlocked,
} from '../utils/legacyAndThemes';

interface DigiviceHUDProps {
  pet: PetState;
  species?: DigimonSpecies;
  egg?: DigiEggInfo;
  isHatchingEgg?: boolean;
  evoRemainingMs?: number;
  onFeedMeat: () => void;
  onFeedFood?: (food: FoodKind) => { ok: boolean; refused?: boolean } | boolean | void;
  onGiveVitamin: () => { ok: boolean; overused?: boolean } | void;
  onCleanPoop: () => void;
  onToggleLights: () => void;
  onToggleFridge?: () => void;
  onCureSick: () => void;
  onScoldDigimon?: () => void;
  refusedFood?: { food: FoodKind; refusedAt: number } | null;
  onOpenTraining: () => void;
  onOpenColosseum: () => void;
  onOpenRoom: () => void;
  onOpenDigidex: () => void;
  onOpenStatsModal?: () => void;
  onOpenShop?: () => void;
  onEvolveTrigger?: () => void;
  onResetEgg?: () => void;
  canEvolve: boolean;
  isNightTime?: boolean;
  isFloatingActive?: boolean;
  isTrainingOpen?: boolean;
  holdHidden?: boolean;
  exitAction?: {
    type: 'float' | 'training';
    nonce: number;
    bubbleText?: string;
    exitToRight?: boolean;
  } | null;
  onExitActionComplete?: (type: 'float' | 'training', nonce: number, exitedRight: boolean) => void;
  externalAction?: {
    pose: DigimonPose | 'flushing';
    nonce: number;
    eatItem?: 'meat' | 'vitamin' | 'sirloin' | 'mushroom' | 'berry';
    microMood?: SpriteMicroMood;
    speech?: string;
  } | null;
  onPetDigimon?: () => void;
  roomWeather?: RoomWeatherTheme;
  onTouchBond?: (kind: 'rub' | 'poke' | 'dangle', bondGain: number) => void;
  onVisitorGift?: (gift: VisitorGiftReward) => void;
  onSelectCharm?: (charmId: KeychainCharmId) => void;
  onSelectShellTheme?: (shellId: string) => void;
  onOpenCustomization?: () => void;
}

const KEYCHAIN_CHARMS: Array<{
  id: KeychainCharmId;
  label: string;
  unlockHint: string;
}> = [
  { id: 'crest', label: 'Crest Gem', unlockHint: 'Starter charm' },
  { id: 'egg', label: 'Digitama', unlockHint: 'Hatch a Digi-Egg' },
  { id: 'meat', label: 'Big Meat', unlockHint: 'Feed or Capsule' },
  { id: 'trophy', label: 'Gold Cup', unlockHint: '3+ Battle Wins' },
  { id: 'star', label: 'Prism Star', unlockHint: 'Rank 3 or Capsule' },
];

const PixelKeychainCharmSvg: React.FC<{ charmId: KeychainCharmId; crestColor?: string }> = ({
  charmId,
  crestColor = '#f59e0b',
}) => {
  if (charmId === 'meat') {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="w-7 h-7 pixel-art drop-shadow-md">
        <rect x="6" y="1" width="4" height="2" fill="#e2e8f0" />
        <rect x="7" y="3" width="2" height="2" fill="#cbd5e1" />
        <rect x="4" y="5" width="8" height="7" fill="#dc2626" />
        <rect x="5" y="6" width="6" height="5" fill="#ef4444" />
        <rect x="5" y="7" width="3" height="2" fill="#fca5a5" />
        <rect x="6" y="12" width="4" height="2" fill="#f8fafc" />
        <rect x="5" y="14" width="6" height="1" fill="#cbd5e1" />
      </svg>
    );
  }
  if (charmId === 'trophy') {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="w-7 h-7 pixel-art drop-shadow-md">
        <rect x="4" y="2" width="8" height="2" fill="#fde047" />
        <rect x="3" y="4" width="10" height="4" fill="#facc15" />
        <rect x="5" y="8" width="6" height="2" fill="#eab308" />
        <rect x="7" y="10" width="2" height="3" fill="#ca8a04" />
        <rect x="5" y="13" width="6" height="2" fill="#b45309" />
        <rect x="5" y="4" width="2" height="3" fill="#fef9c3" />
      </svg>
    );
  }
  if (charmId === 'egg') {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="w-7 h-7 pixel-art drop-shadow-md">
        <rect x="6" y="2" width="4" height="2" fill="#e0f2fe" />
        <rect x="4" y="4" width="8" height="8" fill="#bae6fd" />
        <rect x="5" y="12" width="6" height="2" fill="#7dd3fc" />
        <rect x="5" y="6" width="2" height="2" fill="#38bdf8" />
        <rect x="9" y="8" width="2" height="2" fill="#0284c7" />
        <rect x="6" y="4" width="2" height="2" fill="#ffffff" />
      </svg>
    );
  }
  if (charmId === 'star') {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="w-7 h-7 pixel-art drop-shadow-md">
        <rect x="7" y="1" width="2" height="3" fill="#fde047" />
        <rect x="2" y="5" width="12" height="3" fill="#facc15" />
        <rect x="4" y="4" width="8" height="6" fill="#fde047" />
        <rect x="5" y="8" width="6" height="3" fill="#eab308" />
        <rect x="4" y="11" width="3" height="3" fill="#f59e0b" />
        <rect x="9" y="11" width="3" height="3" fill="#f59e0b" />
        <rect x="7" y="6" width="2" height="2" fill="#ffffff" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="w-7 h-7 pixel-art drop-shadow-md">
      <rect x="7" y="1" width="2" height="2" fill="#cbd5e1" />
      <rect x="4" y="3" width="8" height="9" fill="#334155" />
      <rect x="5" y="4" width="6" height="7" fill={crestColor} />
      <rect x="6" y="5" width="2" height="2" fill="#ffffff" />
      <rect x="6" y="12" width="4" height="2" fill="#475569" />
    </svg>
  );
};

// Authentic Bandai 1997 / Digimon Color Toy Shell Colorways (Original Photo & Releases)
export const SHELL_STYLES = [
  { 
    id: 'brick-red', 
    name: 'Red Brick (Original 1997 / 25th Photo)', 
    bg: 'bg-gradient-to-br from-[#9e2a2b] via-[#852322] to-[#6d1b1a]', 
    border: 'border-[#4e1313]', 
    mortar: '#4a1111', 
    cageColor: '#64748b', 
    btnBg: 'bg-gradient-to-b from-[#facc15] via-[#eab308] to-[#ca8a04]', 
    btnBorder: 'border-[#854d0e]', 
    btnShadow: '#713f12', 
    colorHex: '#9e2a2b',
    isPhotoMatch: true 
  },
  { 
    id: 'brick-brown', 
    name: 'Brown Brick (1997 Ver.1)', 
    bg: 'bg-gradient-to-br from-[#78350f] via-[#5c2708] to-[#451a03]', 
    border: 'border-[#331302]', 
    mortar: '#331302', 
    cageColor: '#64748b', 
    btnBg: 'bg-gradient-to-b from-[#4b5563] via-[#374151] to-[#1f2937]', 
    btnBorder: 'border-[#111827]', 
    btnShadow: '#0f172a', 
    colorHex: '#78350f' 
  },
  { 
    id: 'smoke-grey', 
    name: 'Smoke Grey (Ver.2)', 
    bg: 'bg-gradient-to-br from-[#475569] via-[#334155] to-[#1e293b]', 
    border: 'border-[#0f172a]', 
    mortar: '#0f172a', 
    cageColor: '#94a3b8', 
    btnBg: 'bg-gradient-to-b from-[#334155] to-[#0f172a]', 
    btnBorder: 'border-[#020617]', 
    btnShadow: '#020617', 
    colorHex: '#475569' 
  },
  { 
    id: 'cyber-yellow', 
    name: 'Cyber Yellow (Ver.3)', 
    bg: 'bg-gradient-to-br from-[#d97706] via-[#b45309] to-[#92400e]', 
    border: 'border-[#713f12]', 
    mortar: '#713f12', 
    cageColor: '#64748b', 
    btnBg: 'bg-gradient-to-b from-[#374151] to-[#18181b]', 
    btnBorder: 'border-[#09090b]', 
    btnShadow: '#09090b', 
    colorHex: '#d97706' 
  },
  { 
    id: 'bone-white', 
    name: 'D-1 Arctic White (Ver.4)', 
    bg: 'bg-gradient-to-br from-[#f1f5f9] via-[#e2e8f0] to-[#cbd5e1]', 
    border: 'border-[#64748b]', 
    mortar: '#94a3b8', 
    cageColor: '#334155', 
    btnBg: 'bg-gradient-to-b from-[#475569] to-[#1e293b]', 
    btnBorder: 'border-[#0f172a]', 
    btnShadow: '#0f172a', 
    colorHex: '#f1f5f9' 
  },
  { 
    id: 'forest-green', 
    name: 'Clear Forest Green (Ver.5)', 
    bg: 'bg-gradient-to-br from-[#065f46] via-[#047857] to-[#064e3b]', 
    border: 'border-[#022c22]', 
    mortar: '#022c22', 
    cageColor: '#64748b', 
    btnBg: 'bg-gradient-to-b from-[#374151] to-[#1f2937]', 
    btnBorder: 'border-[#111827]', 
    btnShadow: '#0f172a', 
    colorHex: '#059669' 
  },
  { 
    id: 'cobalt-blue', 
    name: 'Cobalt Blue (25th Special)', 
    bg: 'bg-gradient-to-br from-[#1d4ed8] via-[#1e40af] to-[#1e3a8a]', 
    border: 'border-[#172554]', 
    mortar: '#172554', 
    cageColor: '#94a3b8', 
    btnBg: 'bg-gradient-to-b from-[#374151] to-[#1f2937]', 
    btnBorder: 'border-[#111827]', 
    btnShadow: '#0f172a', 
    colorHex: '#1d4ed8' 
  },
  { 
    id: 'royal-gold', 
    name: 'Royal Gold (Anniversary)', 
    bg: 'bg-gradient-to-br from-[#d97706] via-[#b45309] to-[#78350f]', 
    border: 'border-[#451a03]', 
    mortar: '#451a03', 
    cageColor: '#334155', 
    btnBg: 'bg-gradient-to-b from-[#27272a] to-[#09090b]', 
    btnBorder: 'border-[#09090b]', 
    btnShadow: '#000000', 
    colorHex: '#b45309' 
  },
  {
    id: 'sovereign-gold',
    name: 'Sovereign Crest Gold (Prestige)',
    bg: 'bg-gradient-to-br from-[#facc15] via-[#ca8a04] to-[#713f12]',
    border: 'border-[#422006]',
    mortar: '#422006',
    cageColor: '#fef08a',
    btnBg: 'bg-gradient-to-b from-[#f8fafc] to-[#cbd5e1]',
    btnBorder: 'border-[#64748b]',
    btnShadow: '#334155',
    colorHex: '#eab308',
  },
  {
    id: 'crimson-x',
    name: 'Crimson-X Overclock (Prestige)',
    bg: 'bg-gradient-to-br from-[#e11d48] via-[#9f1239] to-[#4c0519]',
    border: 'border-[#2d0210]',
    mortar: '#2d0210',
    cageColor: '#fda4af',
    btnBg: 'bg-gradient-to-b from-[#38bdf8] to-[#0284c7]',
    btnBorder: 'border-[#0369a1]',
    btnShadow: '#0c4a6e',
    colorHex: '#be123c',
  },
  {
    id: 'dark-obsidian',
    name: 'Dark Area Obsidian (Prestige)',
    bg: 'bg-gradient-to-br from-[#312e81] via-[#1e1b4b] to-[#09090b]',
    border: 'border-[#020617]',
    mortar: '#020617',
    cageColor: '#a78bfa',
    btnBg: 'bg-gradient-to-b from-[#a855f7] to-[#6b21a8]',
    btnBorder: 'border-[#3b0764]',
    btnShadow: '#1e1b4b',
    colorHex: '#1e1b4b',
  },
  {
    id: 'holo-prism',
    name: 'Holo-Prism Chrome (Prestige)',
    bg: 'bg-gradient-to-br from-[#06b6d4] via-[#6366f1] to-[#ec4899]',
    border: 'border-[#083344]',
    mortar: '#0f172a',
    cageColor: '#f8fafc',
    btnBg: 'bg-gradient-to-b from-[#f472b6] to-[#db2777]',
    btnBorder: 'border-[#831843]',
    btnShadow: '#500724',
    colorHex: '#06b6d4',
  },
];

export const DigiviceHUD: React.FC<DigiviceHUDProps> = ({
  pet,
  species,
  egg,
  isHatchingEgg = false,
  evoRemainingMs,
  onFeedMeat,
  onFeedFood,
  onGiveVitamin,
  onCleanPoop,
  onToggleLights,
  onToggleFridge,
  onCureSick,
  onScoldDigimon,
  refusedFood,
  onOpenTraining,
  onOpenColosseum,
  onOpenRoom,
  onOpenDigidex,
  onOpenStatsModal,
  onOpenShop,
  onEvolveTrigger,
  onResetEgg,
  canEvolve,
  isNightTime = false,
  isFloatingActive = false,
  isTrainingOpen = false,
  holdHidden = false,
  exitAction = null,
  onExitActionComplete,
  externalAction,
  onPetDigimon,
  roomWeather,
  onTouchBond,
  onVisitorGift,
  onSelectCharm,
  onSelectShellTheme,
  onOpenCustomization,
}) => {
  const [shellIndex, setShellIndex] = useState<number>(() => {
    const activeId = getActiveShellThemeId(pet);
    const idx = SHELL_STYLES.findIndex((s) => s.id === activeId);
    return idx >= 0 ? idx : 0;
  });
  const [selectedMenuIdx, setSelectedMenuIdx] = useState<number>(0);
  const [activeSubMenu, setActiveSubMenu] = useState<'screen' | 'stats' | 'food' | 'lights' | 'heal'>('screen');
  const [selectedFood, setSelectedFood] = useState<FoodKind>(() => pet.lastFedFood || 'meat');
  const [statsPage, setStatsPage] = useState<number>(0);
  const [isCharmMenuOpen, setIsCharmMenuOpen] = useState<boolean>(false);
  const [charmJingleNonce, setCharmJingleNonce] = useState<number>(0);

  useEffect(() => {
    const activeId = getActiveShellThemeId(pet);
    const idx = SHELL_STYLES.findIndex((s) => s.id === activeId);
    if (idx >= 0) {
      setShellIndex(idx);
    }
  }, [pet.companionSystems?.shellThemeId]);

  useEffect(() => {
    if (pet.lastFedFood) {
      setSelectedFood(pet.lastFedFood);
    }
  }, [pet.lastFedFood]);

  // Stats Calculations
  const ageMs = Date.now() - (pet.birthTimestamp || Date.now());
  const ageHours = Math.floor(ageMs / (1000 * 60 * 60));
  const ageDays = Math.floor(ageHours / 24);
  const winRate = pet.battlesTotal > 0 ? Math.round((pet.battlesWon / pet.battlesTotal) * 100) : 0;
  const rpgStats = getEffectiveBattleStats(pet, species);
  const currentHp = getEffectivePetCurrentHp(pet, rpgStats.maxHp);
  const isLowHp = currentHp <= Math.round(rpgStats.maxHp * 0.35);
  const totalAtk = rpgStats.offense;
  const isBedtime = !pet.lightsOff && isWithinSleepWindow(pet.stage);
  const evoElig = checkEvolutionEligibility(pet, species);

  // AUTONOMOUS MOVEMENT ENGINE INSIDE LCD SCREEN
  const [isExitingAway, setIsExitingAway] = useState<boolean>(false);
  const [exitBubbleText, setExitBubbleText] = useState<string | null>(null);
  const isAwayForFloat = Boolean((isFloatingActive || holdHidden) && !pet.isDead && pet.stage !== 'egg');
  const isAwayForTraining = Boolean(isTrainingOpen && !pet.isDead && pet.stage !== 'egg');
  const isHiddenOnFloat = !isExitingAway && (isAwayForFloat || isAwayForTraining);
  const [monX, setMonX] = useState<number>(50); // percentage 15% to 85%
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [internalPose, setInternalPose] = useState<DigimonPose>('standing');
  const [suppressLeftTransition, setSuppressLeftTransition] = useState<boolean>(false);
  const [activeEatItem, setActiveEatItem] = useState<'meat' | 'vitamin' | 'sirloin' | 'mushroom' | 'berry'>('meat');
  const [isFlushing, setIsFlushing] = useState<boolean>(false);
  const [flushKey, setFlushKey] = useState<number>(0);
  const [flushedPoopCount, setFlushedPoopCount] = useState<number>(0);
  const prevPoopCountRef = useRef<number>(pet.poopCount);
  const isMovingRef = useRef<boolean>(false);
  const isActionLockedRef = useRef<boolean>(false);
  const actionTimersRef = useRef<number[]>([]);
  const walkInTimersRef = useRef<number[]>([]);
  const exitTimersRef = useRef<number[]>([]);
  const lastHandledExitNonceRef = useRef<number>(0);
  const wasHiddenOnFloatRef = useRef<boolean>(isHiddenOnFloat);
  const walkInDeferredRef = useRef<boolean>(false);

  // LIVING COMPANION: tactile micro-mood, LCD thought bubble, and friendly visitor cameo
  const [lcdMicroMood, setLcdMicroMood] = useState<SpriteMicroMood | null>(null);
  const [lcdLiftY, setLcdLiftY] = useState<number>(0);
  const [lcdSpeech, setLcdSpeech] = useState<string | null>(null);
  const [lcdVisitor, setLcdVisitor] = useState<{
    species: DigimonSpecies;
    x: number;
    facing: 'left' | 'right';
    greeting: string;
    gift: VisitorGiftReward;
    giftClaimed: boolean;
  } | null>(null);

  const microMoodTimerRef = useRef<number | null>(null);
  const lcdSpeechTimerRef = useRef<number | null>(null);
  const lcdSpeechRef = useRef<string | null>(null);
  const holdDangleTimerRef = useRef<number | null>(null);
  const pokeTimesRef = useRef<number[]>([]);
  const gestureRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    lastX: number;
    lastDir: number;
    reversals: number;
    mode: 'none' | 'rub' | 'dangle';
  }>({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastDir: 0,
    reversals: 0,
    mode: 'none',
  });
  const suppressNextClickRef = useRef<boolean>(false);
  const lastRubAtRef = useRef<number>(0);
  const lastCheckInWeatherRef = useRef<RoomWeatherTheme | undefined>(roomWeather);
  const didWelcomeBackRef = useRef<boolean>(false);

  const canAutoSpeakLcd = (): boolean => {
    try {
      return localStorage.getItem('digipet_voice_autospeak') !== 'false';
    } catch {
      return true;
    }
  };

  const triggerLcdMicroMood = (mood: SpriteMicroMood, durationMs: number = 1900) => {
    if (microMoodTimerRef.current) window.clearTimeout(microMoodTimerRef.current);
    setLcdMicroMood(mood);
    microMoodTimerRef.current = window.setTimeout(() => {
      setLcdMicroMood(null);
      microMoodTimerRef.current = null;
    }, durationMs);
  };

  const showLcdSpeech = (
    text: string,
    durationMs: number = 3200,
    opts?: { voice?: boolean; forceVoice?: boolean }
  ) => {
    if (lcdSpeechTimerRef.current) window.clearTimeout(lcdSpeechTimerRef.current);
    lcdSpeechRef.current = text;
    setLcdSpeech(text);
    lcdSpeechTimerRef.current = window.setTimeout(() => {
      lcdSpeechRef.current = null;
      setLcdSpeech(null);
      lcdSpeechTimerRef.current = null;
    }, durationMs);

    if (
      opts?.voice &&
      !sound.getMuted() &&
      canAutoSpeakLcd() &&
      !pet.isDead &&
      !pet.isFrozen &&
      pet.stage !== 'egg' &&
      !pet.isSleeping &&
      !pet.lightsOff &&
      !isHiddenOnFloat &&
      (opts?.forceVoice || !digimonVoice.isSpeaking())
    ) {
      const profile = resolveDigimonVoiceProfile(pet.currentSpeciesId, pet.stage, species);
      digimonVoice.speak(text, profile);
    }
  };

  useEffect(() => {
    if (pet.poopCount > 0) {
      prevPoopCountRef.current = pet.poopCount;
    }
  }, [pet.poopCount]);

  // PROPORTIONAL UNIFORM SCALING (Preserves authentic 1997 brick aspect ratio until hitting edges)
  const BASE_WIDTH = 400;
  const BASE_HEIGHT = 256;
  const containerRef = useRef<HTMLDivElement>(null);
  const [hudScale, setHudScale] = useState<number>(1);

  useEffect(() => {
    const updateScale = () => {
      const containerW = containerRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : BASE_WIDTH);
      const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
      const availH = Math.max(210, winH - 375);
      const scaleByW = containerW / BASE_WIDTH;
      const scaleByH = availH / BASE_HEIGHT;
      const nextScale = Math.max(0.75, Math.min(scaleByW, scaleByH));
      setHudScale(Number(nextScale.toFixed(4)));
    };

    updateScale();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      ro = new ResizeObserver(updateScale);
      ro.observe(containerRef.current);
    }
    window.addEventListener('resize', updateScale);
    return () => {
      window.removeEventListener('resize', updateScale);
      ro?.disconnect();
    };
  }, []);

  // Active shell theme
  const currentShell = SHELL_STYLES[shellIndex];

  const FOOD_ORDER: FoodKind[] = ['meat', 'sirloin', 'mushroom', 'berry'];
  const getFoodStock = (food: FoodKind): number => {
    if (food === 'meat') return pet.bigMeatStock ?? 0;
    if (food === 'sirloin') return pet.sirloinStock ?? 0;
    if (food === 'mushroom') return pet.mushroomStock ?? 0;
    return pet.berryStock ?? 0;
  };
  const stockedFoods = FOOD_ORDER.filter((f) => getFoodStock(f) > 0);
  const handleCycleFood = () => {
    sound.playButton();
    triggerHaptic('light');
    const pool = stockedFoods.length > 0 ? stockedFoods : FOOD_ORDER;
    const idx = pool.indexOf(selectedFood);
    const nextFood = idx >= 0 ? pool[(idx + 1) % pool.length] : pool[0];
    setSelectedFood(nextFood);
  };

  // 1997 Top & Bottom LCD Icon Matrix (4 Top, 4 Bottom)
  const menuItems = [
    { id: 'stats', label: 'STATS', icon: <Scale className="w-3.5 h-3.5" /> },
    { id: 'food', label: 'FEED', icon: <Utensils className="w-3.5 h-3.5" /> },
    { id: 'train', label: 'TRAIN', icon: <Dumbbell className="w-3.5 h-3.5" /> },
    { id: 'battle', label: 'VS', icon: <Swords className="w-3.5 h-3.5" /> },
    { id: 'clean', label: 'FLUSH', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'lights', label: 'LIGHT / FRIDGE', icon: pet.isFrozen ? <Snowflake className="w-3.5 h-3.5 text-sky-700" /> : pet.lightsOff ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" /> },
    { id: 'heal', label: 'CARE / PRAISE / SCOLD', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'room', label: 'ROOM', icon: <Home className="w-3.5 h-3.5" /> },
  ];

  // Handle direct icon click (works for mouse, touch, and hardware buttons)
  const handleIconClick = (idx: number, id: string) => {
    if (isExitingAway) return;
    sound.playButton();
    setSelectedMenuIdx(idx);
    if (id === 'stats') {
      if (activeSubMenu === 'stats') {
        setStatsPage((prev) => (prev + 1) % 3);
      } else {
        setActiveSubMenu('stats');
      }
    } else if (id === 'food') {
      if (activeSubMenu === 'food') {
        setActiveSubMenu('screen');
      } else {
        setSelectedFood(pet.lastFedFood || 'meat');
        setActiveSubMenu('food');
      }
    } else if (id === 'train') {
      onOpenTraining();
    } else if (id === 'battle') {
      onOpenColosseum();
    } else if (id === 'clean') {
      triggerPoopClean();
    } else if (id === 'lights') {
      setActiveSubMenu(activeSubMenu === 'lights' ? 'screen' : 'lights');
    } else if (id === 'heal') {
      setActiveSubMenu(activeSubMenu === 'heal' ? 'screen' : 'heal');
    } else if (id === 'room') {
      onOpenRoom();
    }
  };

  const clearExitTimers = () => {
    exitTimersRef.current.forEach((t) => window.clearTimeout(t));
    exitTimersRef.current = [];
  };

  const clearWalkInTimers = () => {
    walkInTimersRef.current.forEach((t) => window.clearTimeout(t));
    walkInTimersRef.current = [];
  };

  const triggerWalkBackIn = () => {
    clearWalkInTimers();
    actionTimersRef.current.forEach((t) => window.clearTimeout(t));
    actionTimersRef.current = [];

    isActionLockedRef.current = true;
    isMovingRef.current = true;
    const enterFromLeft = Math.random() < 0.5;

    setSuppressLeftTransition(true);
    setMonX(enterFromLeft ? -26 : 126);
    setFacing(enterFromLeft ? 'right' : 'left');
    setInternalPose('walking');

    const t1 = window.setTimeout(() => {
      setSuppressLeftTransition(false);
      setMonX(50);
    }, 60);

    const t2 = window.setTimeout(() => {
      setInternalPose(pet.isSleeping || pet.lightsOff ? 'sleeping' : pet.isSick ? 'sick' : 'happy');
    }, 1680);

    const t3 = window.setTimeout(() => {
      isActionLockedRef.current = false;
      isMovingRef.current = false;
      setInternalPose(pet.isSleeping || pet.lightsOff ? 'sleeping' : pet.isSick ? 'sick' : 'standing');
    }, 2550);

    walkInTimersRef.current.push(t1, t2, t3);
  };

  // Handle exit sequences (walk off LCD to float overlay or training)
  useEffect(() => {
    if (!exitAction?.nonce || exitAction.nonce === lastHandledExitNonceRef.current) return;
    lastHandledExitNonceRef.current = exitAction.nonce;

    const { type, nonce, bubbleText, exitToRight } = exitAction;
    clearExitTimers();
    clearWalkInTimers();
    actionTimersRef.current.forEach((t) => window.clearTimeout(t));
    actionTimersRef.current = [];

    if (pet.isDead || pet.stage === 'egg') {
      onExitActionComplete?.(type, nonce, true);
      return;
    }

    const exitRight = typeof exitToRight === 'boolean' ? exitToRight : monX >= 35;
    isActionLockedRef.current = true;
    isMovingRef.current = true;
    setActiveSubMenu('screen');
    setSuppressLeftTransition(false);
    setIsExitingAway(true);
    setFacing(exitRight ? 'right' : 'left');

    if (type === 'training') {
      setExitBubbleText(bubbleText || 'Going to Training!');
      setInternalPose('standing');

      const tWalk = window.setTimeout(() => {
        setInternalPose('walking');
        setMonX(exitRight ? 126 : -26);
      }, 420);

      const tDone = window.setTimeout(() => {
        setExitBubbleText(null);
        setIsExitingAway(false);
        isActionLockedRef.current = false;
        isMovingRef.current = false;
        onExitActionComplete?.(type, nonce, exitRight);
      }, 1360);

      exitTimersRef.current.push(tWalk, tDone);
    } else {
      setExitBubbleText(null);
      setInternalPose('walking');

      const tWalk = window.setTimeout(() => {
        setMonX(exitRight ? 126 : -26);
      }, 40);

      const tDone = window.setTimeout(() => {
        setIsExitingAway(false);
        isActionLockedRef.current = false;
        isMovingRef.current = false;
        onExitActionComplete?.(type, nonce, exitRight);
      }, 980);

      exitTimersRef.current.push(tWalk, tDone);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exitAction?.nonce]);

  // Handle float / training transitions: disappear from LCD while away, walk back in on return
  useEffect(() => {
    const wasHidden = wasHiddenOnFloatRef.current;

    if (isHiddenOnFloat) {
      wasHiddenOnFloatRef.current = true;
      walkInDeferredRef.current = false;
      clearWalkInTimers();
      isActionLockedRef.current = false;
      isMovingRef.current = false;
      setSuppressLeftTransition(false);
      return;
    }

    if (isExitingAway) {
      return;
    }

    if (wasHidden && !isHiddenOnFloat) {
      wasHiddenOnFloatRef.current = false;
      if (activeSubMenu !== 'screen') {
        walkInDeferredRef.current = true;
      } else {
        triggerWalkBackIn();
      }
      return;
    }

    if (walkInDeferredRef.current && activeSubMenu === 'screen') {
      walkInDeferredRef.current = false;
      triggerWalkBackIn();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHiddenOnFloat, isExitingAway, activeSubMenu]);

  // Autonomous Digimon movement loop inside LCD
  useEffect(() => {
    if (isHiddenOnFloat || isExitingAway || isActionLockedRef.current) {
      return;
    }
    if (pet.isDead) {
      setMonX(50);
      setFacing('right');
      setInternalPose('dead');
      return;
    }
    if (pet.isFrozen) {
      setMonX(50);
      setFacing('right');
      setInternalPose('standing');
      return;
    }
    if (pet.stage === 'egg') {
      setMonX(50);
      setFacing('right');
      setInternalPose(isHatchingEgg ? 'hatching' : 'standing');
      return;
    }
    if (pet.isSleeping || pet.lightsOff) {
      setMonX((prev) => Math.max(24, Math.min(76, prev)));
      setInternalPose('sleeping');
      return;
    }
    if (pet.isSick && !isActionLockedRef.current) {
      setInternalPose('sick');
      return;
    }
    if (activeSubMenu !== 'screen') return;

    const moveInterval = setInterval(() => {
      if (isMovingRef.current || isActionLockedRef.current) return;

      const roll = Math.random();
      if (roll < 0.45) {
        // Walk widely across the expanded LCD screen (15% to 85%)
        const goLeft = monX > 72 ? true : monX < 28 ? false : Math.random() < 0.5;
        const step = 22 + Math.random() * 26;
        const targetX = goLeft
          ? Math.max(15, Math.round(monX - step))
          : Math.min(85, Math.round(monX + step));
        const newFacing = targetX > monX ? 'right' : 'left';
        setFacing(newFacing);
        setInternalPose('walking');
        isMovingRef.current = true;

        setTimeout(() => {
          if (!isActionLockedRef.current) setMonX(targetX);
        }, 100);

        setTimeout(() => {
          if (!isActionLockedRef.current) {
            setInternalPose(Math.random() < 0.3 ? 'sitting' : 'standing');
          }
          isMovingRef.current = false;
        }, 1800);
      } else if (roll < 0.75) {
        // Look around or sit
        setInternalPose(Math.random() < 0.5 ? 'sitting' : 'standing');
        setFacing((prev) => (prev === 'left' ? 'right' : 'left'));
      } else if (roll < 0.90) {
        // Cute happy jump
        setInternalPose('happy');
        setTimeout(() => {
          if (!isActionLockedRef.current) setInternalPose('standing');
        }, 1400);
      }
    }, 4200);

    return () => clearInterval(moveInterval);
  }, [isHiddenOnFloat, pet.isDead, pet.isFrozen, pet.stage, isHatchingEgg, pet.isSleeping, pet.lightsOff, pet.isSick, activeSubMenu, monX]);

  // Button A: Cycle selection forward
  const handleNextMenu = () => {
    if (isExitingAway) return;
    sound.playButton();
    if (activeSubMenu === 'stats') {
      setStatsPage((prev) => (prev + 1) % 3);
      return;
    }
    const nextIdx = (selectedMenuIdx + 1) % menuItems.length;
    setSelectedMenuIdx(nextIdx);
  };

  // Button B: Confirm selection
  const handleSelectMenu = () => {
    if (isExitingAway) return;
    const item = menuItems[selectedMenuIdx];
    handleIconClick(selectedMenuIdx, item.id);
  };

  // Button C: Cancel / Back to main LCD screen
  const handleCancel = () => {
    if (isExitingAway) return;
    sound.playButton();
    if (activeSubMenu !== 'screen') {
      setActiveSubMenu('screen');
    } else {
      setSelectedMenuIdx(0);
    }
  };

  const playPoseSequence = (pose: DigimonPose | 'flushing', eatItem: 'meat' | 'vitamin' | 'sirloin' | 'mushroom' | 'berry' = 'meat') => {
    clearExitTimers();
    setIsExitingAway(false);
    setExitBubbleText(null);
    clearWalkInTimers();
    setSuppressLeftTransition(false);
    actionTimersRef.current.forEach((t) => clearTimeout(t));
    actionTimersRef.current = [];
    isActionLockedRef.current = true;
    isMovingRef.current = true;
    setActiveSubMenu('screen');

    if (pose === 'flushing') {
      const poopBeforeFlush = Math.max(pet.poopCount, prevPoopCountRef.current);
      setFlushedPoopCount(poopBeforeFlush);
      setIsFlushing(true);
      setFlushKey((k) => k + 1);
      setInternalPose('standing');

      const t1 = window.setTimeout(() => {
        setIsFlushing(false);
        setFlushedPoopCount(0);
        prevPoopCountRef.current = 0;
        setInternalPose('happy');
        const t2 = window.setTimeout(() => {
          isActionLockedRef.current = false;
          isMovingRef.current = false;
          setInternalPose(pet.isSleeping || pet.lightsOff ? 'sleeping' : pet.isSick ? 'sick' : 'standing');
        }, 900);
        actionTimersRef.current.push(t2);
      }, 880);
      actionTimersRef.current.push(t1);
    } else if (pose === 'eating') {
      // Center Digimon inside LCD facing right so the meat prop is never clipped at screen edge
      setMonX(46);
      setFacing('right');
      setActiveEatItem(eatItem);
      setInternalPose('eating');

      const t1 = window.setTimeout(() => {
        setInternalPose('happy');
        const t2 = window.setTimeout(() => {
          isActionLockedRef.current = false;
          isMovingRef.current = false;
          setInternalPose(pet.isSleeping || pet.lightsOff ? 'sleeping' : pet.isSick ? 'sick' : 'standing');
        }, 1150);
        actionTimersRef.current.push(t2);
      }, 1750);
      actionTimersRef.current.push(t1);
    } else {
      setInternalPose(pose);
      const t1 = window.setTimeout(() => {
        isActionLockedRef.current = false;
        isMovingRef.current = false;
        setInternalPose(pet.isSleeping || pet.lightsOff ? 'sleeping' : pet.isSick ? 'sick' : 'standing');
      }, 1400);
      actionTimersRef.current.push(t1);
    }
  };

  useEffect(() => {
    if (externalAction?.nonce) {
      playPoseSequence(externalAction.pose, externalAction.eatItem || 'meat');
      if (externalAction.microMood) {
        triggerLcdMicroMood(externalAction.microMood, 2300);
      }
      if (externalAction.speech) {
        showLcdSpeech(externalAction.speech, 3200, { voice: true });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalAction?.nonce]);

  useEffect(() => {
    return () => {
      actionTimersRef.current.forEach((t) => clearTimeout(t));
      clearWalkInTimers();
      clearExitTimers();
      if (microMoodTimerRef.current) window.clearTimeout(microMoodTimerRef.current);
      if (lcdSpeechTimerRef.current) window.clearTimeout(lcdSpeechTimerRef.current);
      if (holdDangleTimerRef.current) window.clearTimeout(holdDangleTimerRef.current);
    };
  }, []);

  // Welcome-back check-in if returning after > 2 hours away, or when roomWeather changes
  useEffect(() => {
    if (pet.isDead || pet.isFrozen || pet.stage === 'egg' || pet.isSleeping || pet.lightsOff || isHiddenOnFloat) {
      return;
    }
    if (!didWelcomeBackRef.current) {
      didWelcomeBackRef.current = true;
      const lastSeen = pet.tamerProfile?.lastInteractionAt ?? 0;
      if (lastSeen > 0 && Date.now() - lastSeen > 2 * 60 * 60 * 1000) {
        const welcome = pickSpontaneousCheckInQuote({
          speciesName: species?.name,
          playerName: pet.playerName,
          tamerProfile: pet.tamerProfile,
          happiness: pet.happiness,
          hunger: pet.hunger,
          energy: pet.energy,
          reason: 'welcome_back',
        });
        const timer = window.setTimeout(() => {
          triggerLcdMicroMood('purr', 1800);
          showLcdSpeech(welcome, 3800, { voice: true });
          if (!canAutoSpeakLcd()) sound.playChirp();
        }, 900);
        return () => window.clearTimeout(timer);
      }
    }
    if (roomWeather && lastCheckInWeatherRef.current && lastCheckInWeatherRef.current !== roomWeather) {
      lastCheckInWeatherRef.current = roomWeather;
      const line = pickSpontaneousCheckInQuote({
        speciesName: species?.name,
        playerName: pet.playerName,
        tamerProfile: pet.tamerProfile,
        happiness: pet.happiness,
        hunger: pet.hunger,
        energy: pet.energy,
        weather: roomWeather,
        reason: 'weather',
      });
      showLcdSpeech(line, 3400, { voice: true });
    } else {
      lastCheckInWeatherRef.current = roomWeather;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomWeather, pet.isDead, pet.isFrozen, pet.stage, pet.isSleeping, pet.lightsOff, isHiddenOnFloat]);

  // Autonomous idle personality habits & spontaneous routine check-ins inside LCD
  useEffect(() => {
    if (
      isHiddenOnFloat ||
      isExitingAway ||
      pet.isDead ||
      pet.isFrozen ||
      pet.stage === 'egg' ||
      pet.isSleeping ||
      pet.lightsOff ||
      activeSubMenu !== 'screen'
    ) {
      return;
    }

    const habitTimer = window.setInterval(() => {
      if (isActionLockedRef.current || isMovingRef.current || gestureRef.current.active) return;

      const roll = Math.random();
      if (roll < 0.48) {
        const habit = pickSpeciesHabit({
          speciesId: pet.currentSpeciesId,
          species,
          hunger: pet.hunger,
          energy: pet.energy,
          happiness: pet.happiness,
          isSick: pet.isSick,
          weather: roomWeather,
        });
        triggerLcdMicroMood(habit.mood, 1750);
        const willSpeakCaption = Math.random() < 0.65 && !lcdSpeechRef.current;
        if (willSpeakCaption) {
          showLcdSpeech(habit.caption, 3000, { voice: true });
          if (!canAutoSpeakLcd()) {
            if (habit.mood === 'yawn') sound.playYawn();
            else if (habit.mood === 'sneeze') sound.playSneeze();
          }
        } else {
          if (habit.mood === 'yawn') sound.playYawn();
          else if (habit.mood === 'sneeze') sound.playSneeze();
        }
      } else if (roll < 0.68 && !lcdSpeechRef.current) {
        const checkIn = pickSpontaneousCheckInQuote({
          speciesName: species?.name,
          playerName: pet.playerName,
          tamerProfile: pet.tamerProfile,
          happiness: pet.happiness,
          hunger: pet.hunger,
          energy: pet.energy,
          weather: roomWeather,
          canEvolve,
          reason: canEvolve ? 'evo' : 'routine',
        });
        showLcdSpeech(checkIn, 3400, { voice: true });
        if (!canAutoSpeakLcd()) sound.playChirp();
      }
    }, 16500);

    return () => window.clearInterval(habitTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isHiddenOnFloat,
    isExitingAway,
    pet.isDead,
    pet.isFrozen,
    pet.stage,
    pet.isSleeping,
    pet.lightsOff,
    pet.currentSpeciesId,
    pet.hunger,
    pet.energy,
    pet.happiness,
    pet.isSick,
    roomWeather,
    canEvolve,
    activeSubMenu,
  ]);

  // Occasional friendly LCD Drop-In Visitor
  useEffect(() => {
    if (
      isHiddenOnFloat ||
      isExitingAway ||
      pet.isDead ||
      pet.isFrozen ||
      pet.stage === 'egg' ||
      pet.isSleeping ||
      pet.lightsOff ||
      activeSubMenu !== 'screen'
    ) {
      setLcdVisitor(null);
      return;
    }

    let walkTimer: number | undefined;
    let leaveTimer: number | undefined;
    let removeTimer: number | undefined;

    const visitScheduler = window.setInterval(() => {
      if (lcdVisitor || isActionLockedRef.current) return;
      if (Math.random() > 0.32) return;

      const plan = pickDropInVisitor(pet.currentSpeciesId, pet.unlockedSpeciesIds, pet.playerName);
      if (!plan) return;

      const enterLeft = monX >= 50;
      const startX = enterLeft ? -24 : 124;
      const stopX = enterLeft ? 20 : 80;
      setFacing(enterLeft ? 'left' : 'right');
      setLcdVisitor({
        species: plan.species,
        x: startX,
        facing: enterLeft ? 'right' : 'left',
        greeting: plan.greeting,
        gift: plan.gift,
        giftClaimed: false,
      });
      sound.playVisitorChime();

      walkTimer = window.setTimeout(() => {
        setLcdVisitor((prev) => (prev ? { ...prev, x: stopX } : null));
        showLcdSpeech(`${plan.species.name} visited! Tap them!`, 3200);
      }, 80);

      leaveTimer = window.setTimeout(() => {
        setLcdVisitor((prev) =>
          prev
            ? {
                ...prev,
                facing: enterLeft ? 'left' : 'right',
                x: startX,
              }
            : null
        );
      }, 10500);

      removeTimer = window.setTimeout(() => {
        setLcdVisitor(null);
      }, 12100);
    }, 52000);

    return () => {
      window.clearInterval(visitScheduler);
      if (walkTimer) window.clearTimeout(walkTimer);
      if (leaveTimer) window.clearTimeout(leaveTimer);
      if (removeTimer) window.clearTimeout(removeTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isHiddenOnFloat,
    isExitingAway,
    pet.isDead,
    pet.isFrozen,
    pet.stage,
    pet.isSleeping,
    pet.lightsOff,
    pet.currentSpeciesId,
    activeSubMenu,
  ]);

  const canInteractWithLcdPet =
    !pet.isDead && !pet.isFrozen && pet.stage !== 'egg' && !pet.isSleeping && !pet.lightsOff && !isExitingAway;

  const handleLcdSpritePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    unlockVoiceAudio();
    if (!canInteractWithLcdPet) return;
    if (holdDangleTimerRef.current) window.clearTimeout(holdDangleTimerRef.current);

    gestureRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastDir: 0,
      reversals: 0,
      mode: 'none',
    };
    suppressNextClickRef.current = false;

    holdDangleTimerRef.current = window.setTimeout(() => {
      if (gestureRef.current.active && gestureRef.current.mode === 'none') {
        gestureRef.current.mode = 'dangle';
        suppressNextClickRef.current = true;
        setLcdLiftY(-14);
        setLcdMicroMood('dangling');
        if (!canAutoSpeakLcd()) sound.playChirp();
        triggerHaptic('light');
        showLcdSpeech('Whoa—up in the air! 🐾', 2000, { voice: true, forceVoice: true });
      }
    }, 380);
  };

  const handleLcdSpritePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || !canInteractWithLcdPet) return;

    const dxTotal = e.clientX - g.startX;
    const dyTotal = e.clientY - g.startY;
    const dxStep = e.clientX - g.lastX;

    // Lifting up starts playful dangling
    if (dyTotal <= -12 && Math.abs(dyTotal) > Math.abs(dxTotal) && g.mode !== 'rub') {
      if (g.mode !== 'dangle') {
        g.mode = 'dangle';
        suppressNextClickRef.current = true;
        if (holdDangleTimerRef.current) window.clearTimeout(holdDangleTimerRef.current);
        setLcdLiftY(-14);
        setLcdMicroMood('dangling');
        if (!canAutoSpeakLcd()) sound.playChirp();
        showLcdSpeech('Whoa—set me down gently! ✨', 2000, { voice: true });
      }
      return;
    }

    // Back-and-forth horizontal stroke counts as rubbing/petting!
    if (Math.abs(dxStep) >= 5) {
      const dir = dxStep > 0 ? 1 : -1;
      if (g.lastDir !== 0 && dir !== g.lastDir) {
        g.reversals += 1;
      }
      g.lastDir = dir;
      g.lastX = e.clientX;

      if (g.reversals >= 2 && g.mode !== 'rub') {
        g.mode = 'rub';
        suppressNextClickRef.current = true;
        if (holdDangleTimerRef.current) window.clearTimeout(holdDangleTimerRef.current);
        setLcdLiftY(0);
        triggerLcdMicroMood('purr', 2100);
        const now = Date.now();
        if (now - lastRubAtRef.current > 1800) {
          lastRubAtRef.current = now;
          if (!canAutoSpeakLcd()) sound.playPurr();
          triggerHaptic('light');
          showLcdSpeech('Purrr~ right behind the ears! 💕', 2300, { voice: true });
          onTouchBond?.('rub', 3);
        }
      }
    }
  };

  const handleLcdSpritePointerUpOrCancel = () => {
    if (holdDangleTimerRef.current) {
      window.clearTimeout(holdDangleTimerRef.current);
      holdDangleTimerRef.current = null;
    }
    const mode = gestureRef.current.mode;
    gestureRef.current.active = false;
    gestureRef.current.mode = 'none';

    if (mode === 'dangle') {
      setLcdLiftY(0);
      setLcdMicroMood(null);
      onTouchBond?.('dangle', 1);
    }
  };

  const handleLcdSpriteTap = () => {
    if (!canInteractWithLcdPet) return;
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }

    const now = Date.now();
    pokeTimesRef.current = [...pokeTimesRef.current.filter((t) => now - t < 2000), now];

    if (pokeTimesRef.current.length >= 4) {
      pokeTimesRef.current = [];
      if (!canAutoSpeakLcd()) sound.playNudgeAnnoyed();
      triggerHaptic('medium');
      triggerLcdMicroMood('annoyed', 1800);
      showLcdSpeech('Hey! Stop poking me! 💢', 2400, { voice: true, forceVoice: true });
      const dodgeLeft = monX > 50;
      setFacing(dodgeLeft ? 'left' : 'right');
      setMonX((prev) => Math.max(16, Math.min(84, dodgeLeft ? prev - 14 : prev + 14)));
      onTouchBond?.('poke', 1);
      return;
    }
  };

  // Trigger animations
  const triggerFeedMeatAnimation = () => {
    onFeedMeat();
  };

  const triggerFeedVitaminAnimation = () => {
    onGiveVitamin();
  };

  const triggerPoopClean = () => {
    if (!pet.isDead && pet.stage !== 'egg') {
      sound.playClean();
    }
    onCleanPoop();
  };

  const handleKeychainJingle = () => {
    sound.playChirp();
    triggerHaptic('light');
    setCharmJingleNonce((n) => n + 1);
    setIsCharmMenuOpen((prev) => !prev);
  };

  const unlockedCharmSet = new Set<KeychainCharmId>(pet.unlockedCharms ?? ['crest']);
  const activeCharm: KeychainCharmId =
    pet.equippedCharm && unlockedCharmSet.has(pet.equippedCharm)
      ? pet.equippedCharm
      : 'crest';

  // High contrast screen colors based on lighting
  const isLightsOff = pet.lightsOff;
  const screenBg = isLightsOff ? 'bg-[#081813]' : 'bg-[#dcefd7]';
  const screenTextColor = isLightsOff ? 'text-[#4ade80]' : 'text-[#0a120c]';
  const screenBorderColor = isLightsOff ? 'border-[#22c55e]/50' : 'border-[#0a120c]/40';

  return (
    <div ref={containerRef} className="w-full flex flex-col items-center justify-center py-1 sm:py-2 px-0 select-none">
      
      {/* AUTHENTIC DIGIVICE TOY COLORWAYS SELECTOR */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1 mb-2.5 px-2">
        {SHELL_STYLES.map((shell, idx) => {
          const unlocked = isShellThemeUnlocked(shell.id, pet);
          const spec = DIGIVICE_SHELL_SPECS.find((s) => s.id === shell.id);
          return (
            <button
              key={shell.id}
              onClick={() => {
                if (!unlocked) {
                  sound.playAlert();
                  onOpenCustomization?.();
                  return;
                }
                sound.playButton();
                setShellIndex(idx);
                onSelectShellTheme?.(shell.id);
              }}
              title={unlocked ? shell.name : `Locked: ${spec?.unlockHint || 'Prestige Shell'}`}
              style={{ backgroundColor: shell.colorHex }}
              className={`relative w-4 h-4 rounded-full border-2 transition-transform cursor-pointer shadow-sm flex items-center justify-center ${
                shellIndex === idx
                  ? 'scale-125 border-white ring-2 ring-amber-400'
                  : unlocked
                  ? 'border-black/50 opacity-75 hover:opacity-100 hover:scale-110'
                  : 'border-slate-700 opacity-45 hover:opacity-75'
              }`}
            >
              {!unlocked && <Lock className="w-2 h-2 text-white drop-shadow" />}
            </button>
          );
        })}
        {onOpenCustomization && (
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onOpenCustomization();
            }}
            title="Customize Digivice Shells & LCD Palettes"
            className="ml-1 px-2 py-0.5 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-[10px] font-chakra font-bold text-cyan-300 flex items-center gap-1 cursor-pointer"
          >
            <Sliders className="w-2.5 h-2.5" />
            <span>Themes</span>
          </button>
        )}
      </div>

      {/* QUICK STATUS BAR: DIGIBITS & EVOLUTION BADGE (OUTSIDE THE TOY CASING) */}
      <div
        className="flex items-center justify-between mb-2 px-2 z-10"
        style={{ width: `${Math.round(BASE_WIDTH * hudScale)}px`, maxWidth: '100%' }}
      >
        <div className="flex items-center gap-2">
          {canEvolve && (
            <motion.button
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
              onClick={onEvolveTrigger}
              className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-[9px] px-3 py-1 rounded-full font-bold shadow-md border border-amber-300 active:scale-95 transition-transform flex items-center gap-1 cursor-pointer"
              title="Evolution criteria met! Click to Digivolve!"
            >
              <span>⚡</span>
              <span>DIGIVOLVE READY!</span>
            </motion.button>
          )}
        </div>

        {/* Clickable DigiBits & Shop Shortcut */}
        <div 
          onClick={onOpenShop}
          className="flex items-center gap-1.5 font-pixel text-[9px] text-amber-300 bg-slate-900/90 border border-amber-500/40 hover:border-amber-400 px-3 py-1 rounded-full cursor-pointer transition-all shadow-md active:scale-95 ml-auto"
          title="Click to open File City Item Shop!"
        >
          <span>🪙 {pet.digiBits} BITS</span>
          <span className="text-[7px] text-slate-950 bg-amber-400 font-bold px-1.5 py-0.2 rounded-full ml-1">SHOP 🛒</span>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 1997 BANDAI BRICK DIGIVICE HARDWARE CHASSIS (PROPORTIONAL SCALING)   */}
      {/* ==================================================================== */}
      <div
        onPointerDown={() => unlockVoiceAudio()}
        className="relative flex justify-center shrink-0"
        style={{
          width: `${Math.round(BASE_WIDTH * hudScale)}px`,
          height: `${Math.round(BASE_HEIGHT * hudScale)}px`,
          marginTop: `${Math.round(10 * hudScale)}px`,
          marginBottom: `${Math.round(46 * hudScale)}px`,
        }}
      >
      <div
        className="relative flex items-center shrink-0"
        style={{
          width: `${BASE_WIDTH}px`,
          height: `${BASE_HEIGHT}px`,
          transform: `scale(${hudScale})`,
          transformOrigin: 'top center',
        }}
      >
        
        {/* Top authentic molded connectors & pins on top edge */}
        <div className="absolute -top-3 left-1/3 -translate-x-1/2 flex items-end gap-3 pointer-events-none z-20">
          {/* Rectangular plastic peg */}
          <div className="w-5 h-3 bg-[#6b1b1b] rounded-t-sm border border-[#3b0f0f] shadow-inner" />
          {/* Metal electrical pins */}
          <div className="w-2.5 h-2 bg-[#94a3b8] rounded-t-sm border border-[#475569] shadow-sm" />
          <div className="w-2.5 h-2 bg-[#94a3b8] rounded-t-sm border border-[#475569] shadow-sm" />
        </div>

        {/* Master Brick Casing with Chamfered Corners (Authentic Aspect Ratio) */}
        <div 
          className={`relative w-[400px] h-[256px] ${currentShell.bg} border-4 ${currentShell.border} p-3.5 shadow-[0_25px_50px_rgba(0,0,0,0.85),inset_0_2px_4px_rgba(255,255,255,0.35),inset_0_-3px_6px_rgba(0,0,0,0.6)] flex items-center justify-between`}
          style={{
            // Authentic 45-degree chamfered beveled corners
            clipPath: 'polygon(16px 0, calc(100% - 16px) 0, 100% 16px, 100% calc(100% - 16px), calc(100% - 16px) 100%, 16px 100%, 0 calc(100% - 16px), 0 16px)',
          }}
        >
          {/* EMBOSSED BRICK WALL GROOVE PATTERN (MATCHING REFERENCE PHOTO) */}
          <div className="absolute inset-0 pointer-events-none opacity-40">
            {/* Horizontal stone mortar grooves */}
            <div className="absolute top-[22%] left-0 right-0 h-[2.5px] bg-black/55 shadow-[0_1px_1px_rgba(255,255,255,0.15)]" />
            <div className="absolute top-[48%] left-0 right-0 h-[2.5px] bg-black/55 shadow-[0_1px_1px_rgba(255,255,255,0.15)]" />
            <div className="absolute top-[75%] left-0 right-0 h-[2.5px] bg-black/55 shadow-[0_1px_1px_rgba(255,255,255,0.15)]" />
            
            {/* Vertical brick seams */}
            <div className="absolute top-0 bottom-[78%] left-[24%] w-[2.5px] bg-black/55" />
            <div className="absolute top-0 bottom-[78%] left-[68%] w-[2.5px] bg-black/55" />
            
            <div className="absolute top-[22%] bottom-[52%] left-[10%] w-[2.5px] bg-black/55" />
            <div className="absolute top-[22%] bottom-[52%] left-[44%] w-[2.5px] bg-black/55" />
            <div className="absolute top-[22%] bottom-[52%] left-[82%] w-[2.5px] bg-black/55" />
            
            <div className="absolute top-[48%] bottom-[25%] left-[28%] w-[2.5px] bg-black/55" />
            <div className="absolute top-[48%] bottom-[25%] left-[72%] w-[2.5px] bg-black/55" />

            <div className="absolute top-[75%] bottom-0 left-[16%] w-[2.5px] bg-black/55" />
            <div className="absolute top-[75%] bottom-0 left-[54%] w-[2.5px] bg-black/55" />
            <div className="absolute top-[75%] bottom-0 left-[86%] w-[2.5px] bg-black/55" />
          </div>

          {/* LEFT CHASSIS: BRUSHED METAL SCREEN CAGE & EXPANDED LCD SCREEN */}
          <div className="relative z-10 w-[266px] h-[220px] flex items-center justify-center shrink-0">
            
            {/* THE BRUSHED METAL CAGE (FRAMING THE LCD SCREEN) */}
            {/* Top Rail with Claws */}
            <div className="absolute top-0 left-0 right-4 h-3.5 bg-gradient-to-b from-[#94a3b8] via-[#64748b] to-[#475569] border border-[#334155] shadow-md z-30 flex justify-around">
              {/* Top Clamp 1 */}
              <div className="w-3 h-5 bg-gradient-to-b from-[#64748b] to-[#334155] border border-[#1e293b] shadow-sm -mt-0.5" />
              {/* Top Clamp 2 */}
              <div className="w-3 h-5 bg-gradient-to-b from-[#64748b] to-[#334155] border border-[#1e293b] shadow-sm -mt-0.5" />
            </div>

            {/* Bottom Rail with Claws */}
            <div className="absolute bottom-0 left-0 right-4 h-3.5 bg-gradient-to-b from-[#64748b] via-[#475569] to-[#334155] border border-[#1e293b] shadow-md z-30 flex justify-around">
              {/* Bottom Clamp 1 */}
              <div className="w-3 h-5 bg-gradient-to-t from-[#64748b] to-[#334155] border border-[#1e293b] shadow-sm -mb-0.5 self-end" />
              {/* Bottom Clamp 2 */}
              <div className="w-3 h-5 bg-gradient-to-t from-[#64748b] to-[#334155] border border-[#1e293b] shadow-sm -mb-0.5 self-end" />
            </div>

            {/* Left Vertical Bar */}
            <div className="absolute top-0 bottom-0 left-0 w-3.5 bg-gradient-to-r from-[#64748b] via-[#475569] to-[#334155] border-t border-b border-l border-[#1e293b] z-30" />

            {/* Right Vertical Bar & Iconic Keyhole Latch Plate */}
            <div className="absolute top-0 bottom-0 right-4 w-3.5 bg-gradient-to-r from-[#475569] via-[#64748b] to-[#334155] z-30 flex items-center">
              {/* Keyhole Latch Plate extending to the right over the brick plastic */}
              <div 
                className="absolute left-2 w-8 h-12 bg-gradient-to-r from-[#64748b] via-[#94a3b8] to-[#475569] rounded-r-md border border-[#1e293b] shadow-lg flex items-center justify-center pointer-events-none"
                title="Bandai Digital Monster Keyhole Latch"
              >
                {/* The Keyhole shape */}
                <div className="flex flex-col items-center">
                  <div className="w-3 h-3 rounded-full bg-[#0f172a] shadow-inner" />
                  <div className="w-1.5 h-3 bg-[#0f172a] -mt-0.5 rounded-b-xs shadow-inner" />
                </div>
              </div>
            </div>

            {/* THE LCD SCREEN WINDOW (FULL-COLOR DIGITAL WORLD LANDSCAPE) */}
            {(() => {
              const activeLcd = getActiveLcdThemeSpec(pet);
              return (
            <div 
              className={`absolute top-3 bottom-3 left-3 right-7 rounded-lg border-2 border-[#090d16] p-1.5 sm:p-2 overflow-hidden flex flex-col justify-between shadow-[inset_0_4px_10px_rgba(0,0,0,0.8)] z-20 transition-colors duration-700 ${
                isLightsOff
                  ? 'bg-[#081813]'
                  : isNightTime
                  ? `${activeLcd.nightBgClass} ${activeLcd.screenToneClass}`
                  : `${activeLcd.dayBgClass} ${activeLcd.screenToneClass}`
              }`}
            >
              {/* Landscape Pixel Art Elements (Daytime Digital World Hills & Grass) */}
              {!isLightsOff && !isNightTime && (
                <div className="absolute inset-0 pointer-events-none z-0">
                  {/* Pixel Clouds */}
                  <div className="absolute top-2 left-3 w-8 h-2 bg-white/70 rounded-full blur-[0.5px]" />
                  <div className="absolute top-4 right-6 w-12 h-2.5 bg-white/60 rounded-full blur-[0.5px]" />
                  
                  {/* Distant Teal Mountain Ridges */}
                  <svg viewBox="0 0 200 60" className="absolute bottom-[28px] left-0 right-0 w-full h-12 opacity-80" preserveAspectRatio="none">
                    <polygon points="0,60 30,25 70,60" fill="#0284c7" />
                    <polygon points="50,60 95,15 140,60" fill="#0369a1" />
                    <polygon points="120,60 160,28 200,60" fill="#0284c7" />
                  </svg>

                  {/* Green Grassy Ground */}
                  <div className="absolute bottom-0 left-0 right-0 h-[32px] bg-gradient-to-b from-[#22c55e] to-[#15803d] border-t border-[#16a34a] shadow-inner" />
                </div>
              )}

              {/* Evening Natural Light Landscape (Starlit Sky, Crescent Moon & Dimmed Grass) */}
              {!isLightsOff && isNightTime && (
                <div className="absolute inset-0 pointer-events-none z-0">
                  <div className="absolute top-3 left-6 w-1 h-1 bg-amber-100/80 rounded-full animate-pulse" />
                  <div className="absolute top-6 left-16 w-0.5 h-0.5 bg-sky-200/70 rounded-full" />
                  <div className="absolute top-4 right-14 w-1 h-1 bg-sky-100/75 rounded-full animate-pulse" />
                  <div className="absolute top-9 right-20 w-0.5 h-0.5 bg-indigo-200/70 rounded-full" />
                  {/* Glowing Crescent Moon */}
                  <div className="absolute top-3 right-5 w-4 h-4 rounded-full bg-amber-200/90 shadow-[0_0_8px_rgba(253,230,138,0.65)]">
                    <div className="w-3 h-3 rounded-full bg-[#111536] translate-x-1 -translate-y-0.5" />
                  </div>
                  {/* Nocturnal Mountain Silhouettes */}
                  <svg viewBox="0 0 200 60" className="absolute bottom-[28px] left-0 right-0 w-full h-12 opacity-85" preserveAspectRatio="none">
                    <polygon points="0,60 30,25 70,60" fill="#0f172a" />
                    <polygon points="50,60 95,15 140,60" fill="#1e1b4b" />
                    <polygon points="120,60 160,28 200,60" fill="#0f172a" />
                  </svg>
                  {/* Dimmed Moonlit Grassy Ground */}
                  <div className="absolute bottom-0 left-0 right-0 h-[32px] bg-gradient-to-b from-[#166534] to-[#052e16] border-t border-[#14532d] shadow-inner" />
                </div>
              )}

              {/* Night Mode Landscape (Lights off) */}
              {isLightsOff && (
                <div className="absolute inset-0 pointer-events-none z-0">
                  <div className="absolute bottom-0 left-0 right-0 h-[32px] bg-[#0f291e] border-t border-[#22c55e]/40" />
                </div>
              )}

              {/* Fridge / Cold Mode Frost Overlay */}
              {pet.isFrozen && (
                <div className="absolute inset-0 pointer-events-none z-10 bg-sky-300/25 backdrop-blur-[1px] border border-cyan-200/40" />
              )}

              {/* TOP 4 LCD STATUS ICONS */}
              <div className="relative z-20 flex justify-between items-center px-1 pt-0.5">
                {menuItems.slice(0, 4).map((item, idx) => {
                  const isSelected = selectedMenuIdx === idx;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleIconClick(idx, item.id)}
                      className={`w-7 h-7 rounded flex flex-col items-center justify-center transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#0f172a] text-amber-300 font-bold scale-110 border border-amber-300 shadow-md ring-1 ring-amber-400'
                          : isLightsOff || isNightTime
                          ? 'text-sky-200/90 hover:bg-white/10'
                          : 'text-[#0f172a] hover:bg-black/10'
                      }`}
                      title={item.label}
                    >
                      {item.icon}
                    </button>
                  );
                })}
              </div>

              {/* LCD VIEW: MAIN SPRITE MOVING FREELY ACROSS DIGITAL WORLD */}
              {activeSubMenu === 'screen' && (
                <div className="relative flex-1 w-full overflow-hidden flex flex-col justify-between py-0.5 z-10">
                  
                  {/* Top LCD Telemetry Row (matching Bandai 25th photo) */}
                  <div className={`relative z-20 flex justify-between items-center gap-1 px-1 text-[7.5px] sm:text-[8px] font-pixel font-bold select-none ${
                    isLightsOff || isNightTime
                      ? 'text-sky-100 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]'
                      : 'text-[#0f172a] drop-shadow-[0_1px_0_rgba(255,255,255,0.4)]'
                  }`}>
                    <span className="min-w-0 truncate uppercase tracking-tight">
                      {pet.isDead
                        ? 'MEMORIAL'
                        : pet.stage === 'egg'
                        ? 'DIGITAMA'
                        : pet.nickname?.trim() || species?.name || 'DIGIMON'}
                    </span>
                    <span className="shrink-0 whitespace-nowrap tracking-tight">
                      {pet.isDead ? (
                        'R.I.P. ☠'
                      ) : pet.stage === 'egg' ? (
                        isHatchingEgg ? 'HATCHING!' : `HATCH: ${formatDurationMs(evoRemainingMs ?? 60_000)}`
                      ) : (
                        <>
                          H:{'♥'.repeat(Math.min(4, Math.max(1, Math.ceil((pet.hunger / 100) * 4))))} S:{'★'.repeat(Math.min(4, Math.max(1, Math.ceil((pet.strength / 100) * 4))))}
                        </>
                      )}
                    </span>
                  </div>

                  {/* Fridge Cold Mode Badge inside LCD */}
                  {pet.isFrozen && (
                    <div className="absolute top-4 left-1/2 -translate-x-1/2 text-[8px] font-pixel px-2 py-0.5 rounded font-bold bg-sky-950/90 text-cyan-200 border border-cyan-400/70 shadow z-30 whitespace-nowrap flex items-center gap-1">
                      <span>❄️</span>
                      <span>FRIDGE • PAUSED</span>
                    </div>
                  )}

                  {/* Attention / Hunger / Toilet / Sickness / Bedtime / Refusal alert blinking icon */}
                  {!pet.isDead &&
                    !pet.isFrozen &&
                    pet.stage !== 'egg' &&
                    (Boolean(refusedFood) ||
                      pet.isSick ||
                      pet.hunger <= 25 ||
                      pet.poopCount > 0 ||
                      pet.careMistakes >= 6 ||
                      isBedtime) && (
                      <div className="absolute top-4 right-1 text-[8px] font-pixel px-1.5 py-0.5 rounded animate-pulse font-bold bg-[#dc2626] text-white border border-rose-300 shadow z-30">
                        {refusedFood
                          ? '[REFUSED!]'
                          : pet.careMistakes >= 6
                          ? '[DANGER!]'
                          : pet.hunger <= 25 && pet.poopCount > 0
                          ? '[FEED+WC!]'
                          : pet.hunger === 0
                          ? '[STARVING!]'
                          : pet.hunger <= 25
                          ? '[HUNGRY!]'
                          : isBedtime
                          ? '[BEDTIME!]'
                          : pet.poopCount > 0
                          ? `[POOP ${pet.poopCount}/4]`
                          : '[SICK!]'}
                      </div>
                    )}

                  {/* Poop on LCD screen if present */}
                  {!isFlushing && pet.poopCount > 0 && (
                    <motion.div
                      animate={{ y: [-1, 1, -1] }}
                      transition={{ repeat: Infinity, duration: 0.8 }}
                      onClick={triggerPoopClean}
                      className="absolute bottom-4 right-2 cursor-pointer z-20 filter drop-shadow flex items-end gap-0.5"
                      title="Click to Flush!"
                    >
                      {Array.from({ length: Math.min(3, pet.poopCount) }).map((_, i) => (
                        <PixelPoopIcon key={i} className="w-6 h-6" />
                      ))}
                    </motion.div>
                  )}

                  {/* Classic 1997 Digivice Screen Flush Wave sweeping right-to-left */}
                  <AnimatePresence>
                    {isFlushing && (
                      <motion.div
                        key={`flush-sweep-${flushKey}`}
                        initial={{ x: '115%' }}
                        animate={{ x: '-135%' }}
                        transition={{ duration: 0.85, ease: 'linear' }}
                        className="absolute inset-y-0 left-0 w-full z-40 pointer-events-none flex items-stretch"
                      >
                        {/* Swept poops pushed right off the left edge ahead of the water wall */}
                        {flushedPoopCount > 0 && (
                          <div className="self-end mb-4 -ml-7 mr-1 flex items-end gap-0.5">
                            {Array.from({ length: Math.min(3, flushedPoopCount) }).map((_, i) => (
                              <PixelPoopIcon key={i} className="w-6 h-6" />
                            ))}
                          </div>
                        )}

                        {/* Pixelated wavy water leading edge */}
                        <svg
                          viewBox="0 0 12 40"
                          preserveAspectRatio="none"
                          shapeRendering="crispEdges"
                          className="h-full w-6 shrink-0 pixel-art"
                          style={{ imageRendering: 'pixelated' }}
                          aria-hidden="true"
                        >
                          <rect x="4" y="0" width="8" height="4" fill="#38bdf8" />
                          <rect x="1" y="4" width="11" height="4" fill="#e0f2fe" />
                          <rect x="3" y="8" width="9" height="4" fill="#0284c7" />
                          <rect x="0" y="12" width="12" height="4" fill="#38bdf8" />
                          <rect x="2" y="16" width="10" height="4" fill="#ffffff" />
                          <rect x="4" y="20" width="8" height="4" fill="#0284c7" />
                          <rect x="1" y="24" width="11" height="4" fill="#38bdf8" />
                          <rect x="3" y="28" width="9" height="4" fill="#e0f2fe" />
                          <rect x="0" y="32" width="12" height="4" fill="#38bdf8" />
                          <rect x="2" y="36" width="10" height="4" fill="#0284c7" />
                        </svg>

                        {/* Trailing translucent LCD water sheet with bubbles */}
                        <div className="flex-1 h-full bg-gradient-to-r from-sky-400/75 via-cyan-300/45 to-transparent relative overflow-hidden">
                          <div className="absolute top-[18%] left-3 w-2 h-2 bg-white/90" />
                          <div className="absolute top-[44%] left-8 w-2.5 h-2.5 bg-sky-100/85" />
                          <div className="absolute top-[70%] left-4 w-2 h-2 bg-white/90" />
                          <div className="absolute top-[30%] left-16 w-1.5 h-1.5 bg-cyan-100/80" />
                          <div className="absolute top-[60%] left-20 w-2 h-2 bg-white/80" />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Center stage: Digimon Sprite walking and moving across full LCD width (hidden while float overlay or training is active) */}
                  <div className="relative flex-1 w-full pb-0.5">
                    <AnimatePresence>
                      {(exitBubbleText || lcdSpeech) && !isHiddenOnFloat && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.72, y: 4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.72, y: 4 }}
                          className="absolute top-0.5 z-10 pointer-events-none select-none transition-[left] duration-[900ms] ease-linear max-w-[92%]"
                          style={{
                            left: `${Math.max(32, Math.min(68, monX))}%`,
                            transform: 'translateX(-50%)',
                          }}
                        >
                          <div className="relative bg-white/95 text-slate-950 border-2 border-slate-950 rounded-xl px-2.5 py-1 shadow-lg text-[8px] font-pixel font-bold whitespace-normal text-center leading-tight max-w-[205px]">
                            <span>{exitBubbleText || lcdSpeech}</span>
                            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-x-[5px] border-x-transparent border-t-[6px] border-t-slate-950" />
                            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-0 h-0 border-x-[4px] border-x-transparent border-t-[5px] border-t-white" />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Friendly Drop-In Visitor inside LCD */}
                    {lcdVisitor && !isHiddenOnFloat && (
                      <div
                        className="absolute bottom-0.5 z-15 flex flex-col items-center transition-[left] duration-[1300ms] ease-linear cursor-pointer"
                        style={{
                          left: `${lcdVisitor.x}%`,
                          transform: 'translateX(-50%)',
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (lcdVisitor.giftClaimed) return;
                          sound.playVisitorChime();
                          triggerHaptic('success');
                          onVisitorGift?.(lcdVisitor.gift);
                          setLcdVisitor((prev) => (prev ? { ...prev, giftClaimed: true } : null));
                          showLcdSpeech(`Gift from ${lcdVisitor.species.name}: ${lcdVisitor.gift.label}!`, 3000);
                        }}
                        title={`Tap ${lcdVisitor.species.name} to accept gift!`}
                      >
                        {!lcdVisitor.giftClaimed && (
                          <motion.span
                            animate={{ y: [-2, -6, -2] }}
                            transition={{ repeat: Infinity, duration: 1.1 }}
                            className="mb-0.5 bg-amber-300 text-slate-950 border border-slate-950 rounded px-1 py-0.2 font-pixel text-[6.5px] font-bold whitespace-nowrap shadow"
                          >
                            🎁 {lcdVisitor.gift.label}
                          </motion.span>
                        )}
                        <DigimonSprite
                          species={lcdVisitor.species}
                          action={lcdVisitor.x < 10 || lcdVisitor.x > 90 ? 'walk' : 'happy'}
                          facing={lcdVisitor.facing}
                          scale={0.78}
                          showMoodIndicator={false}
                        />
                      </div>
                    )}

                    {!isHiddenOnFloat && (
                      <div
                        onPointerDown={handleLcdSpritePointerDown}
                        onPointerMove={handleLcdSpritePointerMove}
                        onPointerUp={handleLcdSpritePointerUpOrCancel}
                        onPointerCancel={handleLcdSpritePointerUpOrCancel}
                        onPointerLeave={handleLcdSpritePointerUpOrCancel}
                        className={`absolute bottom-0.5 flex flex-col items-center z-20 touch-none ${
                          suppressLeftTransition
                            ? ''
                            : isExitingAway
                            ? 'transition-[left,transform] duration-[900ms] ease-linear'
                            : 'transition-[left,transform] duration-[1600ms] ease-linear'
                        }`}
                        style={{
                          left: `${pet.stage === 'egg' || pet.isDead ? 50 : monX}%`,
                          transform: `translate(-50%, ${lcdLiftY}px)`,
                        }}
                      >
                        <DigimonSprite
                          species={pet.stage === 'egg' || pet.isDead ? undefined : species}
                          egg={pet.stage === 'egg' ? egg : undefined}
                          pose={
                            pet.isDead
                              ? 'dead'
                              : pet.stage === 'egg'
                              ? isHatchingEgg
                                ? 'hatching'
                                : 'standing'
                              : internalPose
                          }
                          isCracking={
                            pet.stage === 'egg' &&
                            !isHatchingEgg &&
                            typeof evoRemainingMs === 'number' &&
                            evoRemainingMs <= 10_000
                          }
                          eatItem={activeEatItem}
                          facing={pet.stage === 'egg' || pet.isDead ? 'right' : facing}
                          lcdMode={false}
                          scale={0.92}
                          auraId={pet.stage !== 'egg' && !pet.isDead ? getActivePartnerAura(pet) : undefined}
                          isOverclocked={pet.stage !== 'egg' && !pet.isDead && isXOverclockActive(pet)}
                          hunger={pet.hunger}
                          happiness={pet.happiness}
                          energy={pet.energy}
                          poopCount={pet.poopCount}
                          isSick={pet.isSick}
                          isSleepy={isBedtime}
                          isInjured={currentHp <= Math.round(rpgStats.maxHp * 0.45)}
                          canEvolve={canEvolve}
                          microMood={lcdMicroMood}
                          showMoodIndicator={
                            !pet.isDead &&
                            !pet.isFrozen &&
                            pet.stage !== 'egg' &&
                            !pet.isSleeping &&
                            !pet.lightsOff &&
                            !lcdMicroMood
                          }
                          onClick={canInteractWithLcdPet ? handleLcdSpriteTap : undefined}
                        />
                      </div>
                    )}
                  </div>

                  {/* Bottom LCD Telemetry Row (matching Bandai 25th photo) */}
                  <div className={`relative z-20 flex justify-between items-center px-1 text-[7px] font-pixel font-bold select-none ${
                    isLightsOff || isNightTime
                      ? 'text-emerald-100 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]'
                      : 'text-[#0f172a] drop-shadow-[0_1px_0_rgba(255,255,255,0.4)]'
                  }`}>
                    <span>
                      {pet.stage === 'egg'
                        ? (egg?.crestName || 'DIGITAMA').toUpperCase()
                        : `MISTAKES: ${pet.careMistakes || 0}`}
                    </span>
                    <span className="uppercase">
                      {pet.isDead
                        ? 'STATUS: DECEASED'
                        : isAwayForTraining
                        ? 'STATUS: TRAINING'
                        : isAwayForFloat
                        ? 'STATUS: AWAY'
                        : pet.isFrozen
                        ? 'STATUS: FROZEN'
                        : pet.stage === 'egg'
                        ? isHatchingEgg
                          ? 'HATCHING...'
                          : 'INCUBATING'
                        : `STATUS: ${
                            pet.evolutionLocked
                              ? 'EVO LOCKED'
                              : pet.isSick
                              ? 'SICK'
                              : pet.energy < 20
                              ? 'TIRED'
                              : 'OK'
                          }`}
                    </span>
                  </div>
                </div>
              )}

              {/* LCD VIEW: STATS SCREEN */}
              {activeSubMenu === 'stats' && (
                <div className={`relative z-20 flex-1 flex flex-col justify-between text-[9px] font-pixel px-1.5 py-1 bg-slate-950/90 rounded border border-slate-700 text-cyan-300`}>
                  <div className="flex justify-between items-center border-b border-slate-700 pb-0.5 mb-1 font-bold">
                    <span>STATS [{statsPage + 1}/3]</span>
                    <div className="flex gap-1 text-[7px]">
                      <button onClick={() => setStatsPage(0)} className={`px-1 rounded ${statsPage === 0 ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400'}`}>CARE</button>
                      <button onClick={() => setStatsPage(1)} className={`px-1 rounded ${statsPage === 1 ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400'}`}>RPG</button>
                      <button onClick={() => setStatsPage(2)} className={`px-1 rounded ${statsPage === 2 ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400'}`}>EVO</button>
                    </div>
                  </div>

                  {statsPage === 0 && (
                    <div className="space-y-0.5 text-[8px]">
                      <div className="flex justify-between text-white font-bold">
                        <span className="uppercase">{pet.nickname?.trim() || species?.name || 'DIGIMON'}</span>
                        <span className="text-[7px] text-amber-300 uppercase">{pet.stage}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>WEIGHT / AGE:</span>
                        <span className="font-bold text-white">{pet.weight}g / {ageDays}d</span>
                      </div>
                      <div className="flex justify-between">
                        <span>HUNGER / STR:</span>
                        <span className="font-bold text-amber-300">♥{pet.hunger}% ★{pet.strength}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>ENERGY / DP:</span>
                        <span className="font-bold text-white">{pet.energy}% / {pet.dpPoints}DP</span>
                      </div>
                    </div>
                  )}

                  {statsPage === 1 && (
                    <div className="space-y-0.5 text-[8px]">
                      <div className="flex justify-between">
                        <span>HP / MP:</span>
                        <span className="font-bold">
                          <span className={currentHp <= 0 ? 'text-rose-400' : isLowHp ? 'text-amber-300' : 'text-emerald-400'}>
                            {currentHp}/{rpgStats.maxHp}
                          </span>
                          <span className="text-slate-400"> · </span>
                          <span className="text-cyan-300">{rpgStats.maxMp}</span>
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>OFF / DEF:</span>
                        <span className="font-bold text-amber-300">{rpgStats.offense} / {rpgStats.defense}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>SPD / BRN:</span>
                        <span className="font-bold text-cyan-300">{rpgStats.speed} / {rpgStats.brains}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>SIGNATURE:</span>
                        <span className="font-bold text-cyan-200 truncate max-w-[80px]">{species?.signatureMove.name || 'Punch'}</span>
                      </div>
                    </div>
                  )}

                  {statsPage === 2 && (
                    <div className="space-y-0.5 text-[8px]">
                      <div className="flex justify-between">
                        <span>COLOSSEUM:</span>
                        <span className="font-bold text-white">{pet.battlesWon}W / {pet.battlesTotal}T ({winRate}%)</span>
                      </div>
                      <div className="flex justify-between">
                        <span>TRAINING:</span>
                        <span className="font-bold text-amber-300">{pet.trainingCount}x</span>
                      </div>
                      <div className="flex justify-between">
                        <span>EFFORT / WT:</span>
                        <span className="font-bold text-cyan-300">EF {evoElig.effort}/10 • {evoElig.weightClass}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>NEXT EVO:</span>
                        <span className="font-bold text-amber-400 uppercase truncate max-w-[92px]">
                          {pet.isDead
                            ? 'DECEASED'
                            : pet.evolutionLocked
                            ? 'LOCKED'
                            : pet.stage === 'mega'
                            ? 'MAX'
                            : '???'}
                        </span>
                      </div>
                    </div>
                  )}

                  {onOpenStatsModal && (
                    <button
                      onClick={onOpenStatsModal}
                      className="mt-0.5 py-0.5 px-2 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold rounded text-[7px] text-center"
                    >
                      OPEN FULL RADAR MODAL »
                    </button>
                  )}
                </div>
              )}

              {/* LCD VIEW: FOOD MENU WITH FOOD SCROLLER */}
              {activeSubMenu === 'food' && (() => {
                const foodStock = getFoodStock(selectedFood);
                const shortFoodName =
                  selectedFood === 'meat'
                    ? 'MEAT'
                    : selectedFood === 'sirloin'
                    ? 'SIRLOIN'
                    : selectedFood === 'mushroom'
                    ? 'SHROOM'
                    : 'BERRY';
                return (
                  <div className="relative z-20 flex-1 flex flex-col items-center justify-center gap-1 bg-slate-950/90 rounded border border-slate-700 px-2 py-1.5">
                    <div className="w-full flex items-center justify-between gap-1">
                      <span className="text-[7.5px] font-pixel text-amber-300 font-bold">NOURISHMENT</span>
                    </div>

                    <div className="flex items-center justify-center gap-1.5 w-full">
                      <button
                        type="button"
                        onClick={() => {
                          if (onFeedFood) {
                            onFeedFood(selectedFood);
                          } else if (selectedFood === 'meat') {
                            triggerFeedMeatAnimation();
                          }
                          setActiveSubMenu('screen');
                        }}
                        className="flex flex-col items-center p-1 min-w-[68px] bg-slate-900 border border-amber-500/60 hover:bg-slate-800 rounded cursor-pointer"
                        title={`Feed ${FOOD_LABELS[selectedFood]}`}
                      >
                        {selectedFood === 'meat' && <PixelMeatIcon className="w-5 h-5" />}
                        {selectedFood === 'sirloin' && <PixelSirloinIcon className="w-5 h-5" />}
                        {selectedFood === 'mushroom' && <PixelMushroomIcon className="w-5 h-5" />}
                        {selectedFood === 'berry' && <PixelBerryIcon className="w-5 h-5" />}
                        <span className="text-[6.5px] font-pixel text-white mt-0.5">
                          {shortFoodName} ({foodStock})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCycleFood}
                        className="flex flex-col items-center justify-center px-1.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-cyan-500/50 rounded text-cyan-300 cursor-pointer"
                        title="Scroll through available foods"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        <span className="text-[6px] font-pixel mt-0.5">NEXT</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          triggerFeedVitaminAnimation();
                          setActiveSubMenu('screen');
                        }}
                        className="flex flex-col items-center p-1 min-w-[54px] bg-slate-900 border border-purple-500/50 hover:bg-slate-800 rounded cursor-pointer"
                      >
                        <PixelVitaminIcon className="w-5 h-5" />
                        <span className="text-[6.5px] font-pixel text-white mt-0.5">VIT ({pet.vitaminStock})</span>
                      </button>
                    </div>

                    {onOpenShop && (
                      <button
                        type="button"
                        onClick={onOpenShop}
                        className="text-[6.5px] font-pixel text-amber-400 hover:underline cursor-pointer"
                      >
                        Need food? Buy at Shop »
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* LCD VIEW: LIGHT & FRIDGE SUB-MENU */}
              {activeSubMenu === 'lights' && (
                <div className="relative z-20 flex-1 flex flex-col items-center justify-center gap-1.5 bg-slate-950/90 rounded border border-slate-700 p-2">
                  <span className="text-[8px] font-pixel text-cyan-300 font-bold">LIGHT &amp; FRIDGE MODE</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        onToggleLights();
                        setActiveSubMenu('screen');
                      }}
                      className="flex flex-col items-center p-1.5 min-w-[68px] bg-slate-900 border border-amber-500/50 hover:bg-slate-800 rounded cursor-pointer"
                    >
                      <span className="text-sm">{pet.lightsOff ? '☀️' : '🌙'}</span>
                      <span className="text-[7px] font-pixel text-white mt-0.5">
                        {pet.lightsOff ? 'LIGHT ON' : 'LIGHT OFF'}
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        onToggleFridge?.();
                        setActiveSubMenu('screen');
                      }}
                      className={`flex flex-col items-center p-1.5 min-w-[68px] border hover:bg-slate-800 rounded cursor-pointer ${
                        pet.isFrozen
                          ? 'bg-sky-950/90 border-cyan-400 text-cyan-200'
                          : 'bg-slate-900 border-cyan-500/50 text-white'
                      }`}
                    >
                      <span className="text-sm">❄️</span>
                      <span className="text-[7px] font-pixel mt-0.5">
                        {pet.isFrozen ? 'UNFREEZE' : 'FRIDGE'}
                      </span>
                    </button>
                  </div>
                  <span className="text-[6.5px] font-pixel text-slate-400 text-center">
                    Fridge pauses game state to prevent care mistakes
                  </span>
                </div>
              )}

              {/* LCD VIEW: CARE / PRAISE / SCOLD / MEDICINE SUB-MENU */}
              {activeSubMenu === 'heal' && (
                <div className="relative z-20 flex-1 flex flex-col items-center justify-center gap-1.5 bg-slate-950/90 rounded border border-slate-700 p-2">
                  <span className="text-[8px] font-pixel text-rose-300 font-bold">
                    {refusedFood ? 'FOOD REFUSED! DISCIPLINE?' : 'PRAISE / SCOLD / CARE'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onPetDigimon?.();
                        setActiveSubMenu('screen');
                      }}
                      className="flex flex-col items-center p-1.5 min-w-[54px] bg-slate-900 border border-rose-500/50 hover:bg-slate-800 rounded cursor-pointer"
                    >
                      <span className="text-xs">💖</span>
                      <span className="text-[6.5px] font-pixel text-rose-200 mt-0.5">PRAISE</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onScoldDigimon?.();
                        setActiveSubMenu('screen');
                      }}
                      className={`flex flex-col items-center p-1.5 min-w-[54px] border hover:bg-slate-800 rounded cursor-pointer ${
                        refusedFood
                          ? 'bg-amber-950/90 border-amber-400 text-amber-200 animate-pulse'
                          : 'bg-slate-900 border-amber-500/50 text-amber-200'
                      }`}
                    >
                      <span className="text-xs">💢</span>
                      <span className="text-[6.5px] font-pixel mt-0.5">SCOLD</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCureSick();
                        setActiveSubMenu('screen');
                      }}
                      className="flex flex-col items-center p-1.5 min-w-[54px] bg-slate-900 border border-teal-500/50 hover:bg-slate-800 rounded cursor-pointer"
                    >
                      <span className="text-xs">💉</span>
                      <span className="text-[6.5px] font-pixel text-teal-200 mt-0.5">MED</span>
                    </button>
                  </div>
                  <span className="text-[6.5px] font-pixel text-slate-400 text-center">
                    {refusedFood
                      ? `Scold to eat ${FOOD_LABELS[refusedFood.food]} (-Happy, +Disc)`
                      : `Disc: ${pet.discipline}% · Happy: ${pet.happiness}%`}
                  </span>
                </div>
              )}

              {/* BOTTOM 4 LCD STATUS ICONS */}
              <div className="relative z-20 flex justify-between items-center px-1 pb-0.5">
                {menuItems.slice(4).map((item, idx) => {
                  const actualIdx = idx + 4;
                  const isSelected = selectedMenuIdx === actualIdx;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleIconClick(actualIdx, item.id)}
                      className={`w-7 h-7 rounded flex flex-col items-center justify-center transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#0f172a] text-amber-300 font-bold scale-110 border border-amber-300 shadow-md ring-1 ring-amber-400'
                          : isLightsOff || isNightTime
                          ? 'text-emerald-100/90 hover:bg-white/10'
                          : 'text-[#0f172a] hover:bg-black/10'
                      }`}
                      title={item.label}
                    >
                      {item.icon}
                    </button>
                  );
                })}
              </div>

            </div>
              );
            })()}

          </div>

          {/* RIGHT CHASSIS: MOLDED CIRCULAR WELLS & 3 DARK CHARCOAL BUTTONS (A, B, C) */}
          <div className="relative z-10 shrink-0 flex flex-col items-center justify-between h-[220px] pl-1 pr-1">
            
            {/* BUTTON A: Select (with molded UP arrow above it) */}
            <div className="flex flex-col items-center">
              {/* Molded Up Arrow in brick plastic */}
              <div className="text-[10px] font-bold text-black/60 mb-0.5 tracking-tighter drop-shadow-[0_1px_0_rgba(255,255,255,0.2)]">
                ▲
              </div>
              {/* Circular Recessed Bezel Well */}
              <div className="w-11 h-11 rounded-full border-2 border-black/40 bg-black/25 flex items-center justify-center shadow-inner">
                <button
                  onClick={handleNextMenu}
                  className={`w-8.5 h-8.5 rounded-full ${currentShell.btnBg} border-2 ${currentShell.btnBorder} shadow-[0_3px_0_${currentShell.btnShadow},0_4px_6px_rgba(0,0,0,0.6)] active:translate-y-1 active:shadow-none flex items-center justify-center cursor-pointer transition-transform`}
                  title="Button A: Select Icon"
                >
                  <span className="font-pixel font-bold text-[11px] text-amber-950 select-none drop-shadow-[0_1px_0_rgba(255,255,255,0.4)]">
                    A
                  </span>
                </button>
              </div>
            </div>

            {/* RESET PINHOLE: Between Button B and C, slightly to the left */}
            <div className="relative w-full flex items-center justify-start pl-0.5 -my-1">
              <div 
                onClick={() => {
                  sound.playButton();
                  if (onResetEgg) {
                    onResetEgg();
                  } else {
                    handleCancel();
                  }
                }}
                className="w-3.5 h-3.5 rounded-full bg-black/90 border border-slate-700 shadow-[inset_0_1px_3px_rgba(0,0,0,0.95)] cursor-pointer hover:bg-slate-900 flex items-center justify-center group"
                title="Reset Digimon / Hatch New Egg (1997 Pinhole)"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500/80 group-hover:bg-amber-400 group-hover:scale-125 transition-all" />
              </div>
            </div>

            {/* BUTTON B: Confirm */}
            <div className="flex flex-col items-center">
              <div className="w-11 h-11 rounded-full border-2 border-black/40 bg-black/25 flex items-center justify-center shadow-inner">
                <button
                  onClick={handleSelectMenu}
                  className={`w-8.5 h-8.5 rounded-full ${currentShell.btnBg} border-2 ${currentShell.btnBorder} shadow-[0_3px_0_${currentShell.btnShadow},0_4px_6px_rgba(0,0,0,0.6)] active:translate-y-1 active:shadow-none flex items-center justify-center cursor-pointer transition-transform`}
                  title="Button B: Confirm"
                >
                  <span className="font-pixel font-bold text-[11px] text-amber-950 select-none drop-shadow-[0_1px_0_rgba(255,255,255,0.4)]">
                    B
                  </span>
                </button>
              </div>
            </div>

            {/* BUTTON C: Cancel (with molded DOWN arrow below it) */}
            <div className="flex flex-col items-center">
              <div className="w-11 h-11 rounded-full border-2 border-black/40 bg-black/25 flex items-center justify-center shadow-inner">
                <button
                  onClick={handleCancel}
                  className={`w-8.5 h-8.5 rounded-full ${currentShell.btnBg} border-2 ${currentShell.btnBorder} shadow-[0_3px_0_${currentShell.btnShadow},0_4px_6px_rgba(0,0,0,0.6)] active:translate-y-1 active:shadow-none flex items-center justify-center cursor-pointer transition-transform`}
                  title="Button C: Cancel"
                >
                  <span className="font-pixel font-bold text-[11px] text-amber-950 select-none drop-shadow-[0_1px_0_rgba(255,255,255,0.4)]">
                    C
                  </span>
                </button>
              </div>
              {/* Molded Down Arrow in brick plastic */}
              <div className="text-[10px] font-bold text-black/60 mt-0.5 tracking-tighter drop-shadow-[0_1px_0_rgba(255,255,255,0.2)]">
                ▼
              </div>
            </div>

          </div>

        </div>

        {/* BOTTOM-RIGHT MOLDED CORNER EYELET LUG & AUTHENTIC CHROME KEYCHAIN + DANGLING CHARM */}
        <div className="absolute -bottom-20 right-2 z-30 flex flex-col items-center pointer-events-auto">
          {isCharmMenuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-full mb-2 right-0 w-52 p-2.5 rounded-2xl bg-slate-950/95 border border-amber-400/50 shadow-2xl space-y-1.5 z-50"
            >
              <div className="flex items-center justify-between text-[9px] font-pixel text-amber-300 border-b border-slate-800 pb-1">
                <span>SHELL CHARMS</span>
                <button
                  type="button"
                  onClick={() => setIsCharmMenuOpen(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="space-y-1">
                {KEYCHAIN_CHARMS.map((charm) => {
                  const isUnlocked = unlockedCharmSet.has(charm.id);
                  const isEquipped = activeCharm === charm.id;
                  return (
                    <button
                      key={charm.id}
                      type="button"
                      disabled={!isUnlocked || !onSelectCharm}
                      onClick={() => {
                        sound.playButton();
                        onSelectCharm?.(charm.id);
                        setCharmJingleNonce((n) => n + 1);
                        setIsCharmMenuOpen(false);
                      }}
                      className={`w-full px-2 py-1 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                        isEquipped
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200 cursor-pointer'
                          : isUnlocked
                          ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200 cursor-pointer'
                          : 'bg-slate-950 border-slate-800/80 text-slate-500 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className={`shrink-0 ${!isUnlocked ? 'grayscale opacity-50' : ''}`}>
                          <PixelKeychainCharmSvg charmId={charm.id} crestColor={egg?.crestColor} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-chakra font-bold text-[11px] truncate">
                            {charm.label}
                          </div>
                          <div className="font-chakra text-[9px] text-slate-400 truncate">
                            {isUnlocked ? (isEquipped ? 'Equipped' : 'Tap to equip') : charm.unlockHint}
                          </div>
                        </div>
                      </div>
                      {isEquipped && <span className="font-pixel text-[8px] text-amber-300">★</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <motion.div
            key={`charm-sway-${charmJingleNonce}`}
            initial={{ rotate: charmJingleNonce > 0 ? -14 : 0 }}
            animate={{ rotate: charmJingleNonce > 0 ? [14, -10, 6, -3, 0] : 0 }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
            style={{ transformOrigin: 'top center' }}
            onClick={handleKeychainJingle}
            className="cursor-pointer flex flex-col items-center group"
            title="Tap to jingle & swap Digivice Keychain Charm!"
          >
            {/* Triangular molded plastic lug on corner */}
            <div className="w-4 h-4 bg-[#781f1f] rounded-xs rotate-45 border border-[#3b0f0f] -mb-1 shadow" />

            {/* Silver Split Ring */}
            <div className="w-5 h-5 rounded-full border-2 border-slate-300 bg-transparent shadow -mb-1" />

            {/* Metal Chain Links */}
            <div className="flex flex-col items-center -space-y-1">
              <div className="w-2.5 h-3.5 rounded-full border-2 border-slate-300 bg-slate-400/40 shadow-sm" />
              <div className="w-2.5 h-3.5 rounded-full border-2 border-slate-300 bg-slate-400/40 shadow-sm" />
              <div className="w-2.5 h-3.5 rounded-full border-2 border-slate-300 bg-slate-400/40 shadow-sm" />
            </div>

            {/* Chrome Swivel Snap Hook Clasp */}
            <div className="w-4 h-6 bg-gradient-to-b from-slate-200 via-slate-300 to-slate-400 rounded-b-md rounded-t-sm border border-slate-500 shadow-md flex items-center justify-center -mt-0.5">
              <div className="w-1.5 h-2.5 border-r-2 border-slate-600 rounded-r-xs" />
            </div>

            {/* Dangling Collectible Pixel Charm */}
            <div className="-mt-0.5 group-hover:scale-110 transition-transform">
              <PixelKeychainCharmSvg charmId={activeCharm} crestColor={egg?.crestColor} />
            </div>
          </motion.div>
        </div>

      </div>
      </div>

    </div>
  );
};
