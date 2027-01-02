import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PetState, DigimonSpecies, DigiEggInfo, RoomWeatherTheme, SpriteMicroMood, VisitorGiftReward, KeychainCharmId } from '../types/digimon';
import { DigimonSprite, DigimonPose } from './DigimonSprite';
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
  Coins,
  Flame,
  Zap,
} from 'lucide-react';
import {
  DIGIVICE_SHELL_SPECS,
  LCD_THEME_SPECS,
  getActiveBiomeBonus,
  getActiveLcdThemeSpec,
  getActiveShellThemeId,
  isLcdThemeUnlocked,
  isShellThemeUnlocked,
} from '../utils/legacyAndThemes';
import { ClassicLcdBackdrop } from './ClassicLcdBackdrop';
import type { DigiviceBezelVariant } from '../utils/lcdAmbience';
import { getActiveSeason, rollMorningDream, type HandheldScreenPrefs } from '../utils/handheldExtras';
import {
  clampLcdDepthPos,
  getLcdDepthScale,
  getLcdDepthSpec,
  getLcdDepthZIndex,
  pickLcdRoamTarget,
} from '../utils/lcdDepth';
import {
  DIGIVICE_MODEL_COLORWAYS,
  DIGIVICE_MODEL_SPECS,
  getActiveModelColorway,
  type DigiviceModelId,
} from '../utils/digiviceModels';
import {
  PendulumShell,
  Adventure1999Shell,
  D3Shell,
  DPowerShell,
} from './DigiviceModelShells';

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
  isMenuOpen?: boolean;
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
    eatItem?: 'meat' | 'vitamin' | 'sirloin' | 'mushroom' | 'berry' | 'carrot' | 'broccoli' | 'banana' | 'melon' | 'fish';
    microMood?: SpriteMicroMood;
    speech?: string;
  } | null;
  onPetDigimon?: () => void;
  roomWeather?: RoomWeatherTheme;
  onTouchBond?: (kind: 'rub' | 'poke' | 'dangle', bondGain: number) => void;
  onVisitorGift?: (gift: VisitorGiftReward) => void;
  onSelectCharm?: (charmId: KeychainCharmId) => void;
  onSelectShellTheme?: (shellId: string) => void;
  onSelectLcdTheme?: (lcdId: string) => void;
  bezelVariant?: DigiviceBezelVariant;
  deviceModel?: DigiviceModelId;
  deviceModelColors?: Partial<Record<Exclude<DigiviceModelId, 'brick'>, string>>;
  onSelectDeviceModel?: (modelId: DigiviceModelId) => void;
  onSelectDeviceModelColor?: (modelId: Exclude<DigiviceModelId, 'brick'>, colorId: string) => void;
  dayNightPref?: 'auto' | 'day' | 'night';
  onOpenCustomization?: () => void;
  onOpenExtras?: () => void;
  screenPrefs?: HandheldScreenPrefs;
  trainingHotStreak?: boolean;
  onRivalSpar?: (rivalSpeciesId: string, rivalName: string) => void;
  onToggleMuteShortcut?: () => void;
  keyboardActive?: boolean;
  onOpenSoundTest?: () => void;
  bootFlashNonce?: number;
  onMorningDream?: (bonusBits: number, text: string) => void;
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

// Authentic 1997 Digital Monster Straight-Groove Molded Cracked Brick Shell Texture
const CrackedBrickShellSvg: React.FC<{ isLightShell?: boolean }> = ({ isLightShell = false }) => {
  const grooveDark = isLightShell ? 'rgba(51,65,85,0.68)' : 'rgba(18,8,5,0.82)';
  const grooveMid = isLightShell ? 'rgba(71,85,105,0.28)' : 'rgba(28,12,6,0.42)';
  const bevelLight = isLightShell ? 'rgba(255,255,255,0.9)' : 'rgba(255,244,224,0.26)';
  const bevelShadow = isLightShell ? 'rgba(30,41,59,0.28)' : 'rgba(0,0,0,0.48)';
  const crackDark = isLightShell ? 'rgba(51,65,85,0.62)' : 'rgba(14,6,3,0.78)';
  const crackHi = isLightShell ? 'rgba(255,255,255,0.75)' : 'rgba(255,244,224,0.22)';

  // Exact inner shell dimensions: 400x256 outer box minus 3px border on each side = 394x250
  // Crisp, strictly straight horizontal & vertical molded masonry courses
  const horizontalSeams: Array<[number, number, number]> = [
    // [y, x1, x2]
    // Top course aligned with upper edge of the metal screen cage
    [22, 0, 394],
    // Right button panel straight horizontal courses (between keyhole & 3 buttons)
    [68, 258, 394],
    [125, 258, 394],
    [182, 258, 394],
    // Bottom course aligned with lower edge of the metal screen cage
    [228, 0, 394],
    // Left narrow side border horizontal courses beside cage
    [72, 0, 18],
    [128, 0, 18],
    [184, 0, 18],
  ];

  const verticalSeams: Array<[number, number, number]> = [
    // [x, y1, y2]
    // Top row vertical brick joints (0..22)
    [64, 0, 22],
    [144, 0, 22],
    [224, 0, 22],
    [306, 0, 22],
    // Right face staggered vertical brick joints (strictly 90° perpendicular)
    [282, 22, 68],
    [346, 22, 68],
    [314, 68, 125],
    [282, 125, 182],
    [346, 125, 182],
    [314, 182, 228],
    // Bottom row staggered vertical brick joints (228..250)
    [52, 228, 250],
    [136, 228, 250],
    [216, 228, 250],
    [298, 228, 250],
    [362, 228, 250],
  ];

  // Crisp, short straight-segmented molded hairline cracks & corner chips (matching real toy mold)
  const crackPaths = [
    // Top row chips
    'M36 0 L41 11',
    'M106 22 L101 11 L107 6',
    'M184 0 L189 10 L185 16',
    'M264 22 L259 12',
    'M342 0 L342 12 M342 12 L334 22 M342 12 L351 20',
    // Right upper course
    'M306 22 L313 36 L309 44',
    'M394 46 L380 51',
    'M264 68 L272 56',
    // Mid-right bricks around buttons & keyhole
    'M276 88 L286 95 L283 106',
    'M394 98 L382 103 L387 112',
    'M298 125 L292 138 L299 144',
    'M332 152 L326 164',
    'M394 156 L381 162',
    'M268 182 L276 196 L271 206',
    'M348 182 L342 194',
    'M394 206 L382 211 L386 220',
    // Bottom row chips
    'M24 228 L19 240',
    'M94 250 L99 238 L94 233',
    'M178 228 L173 239 L179 245',
    'M256 228 L252 241',
    'M330 250 L335 239',
    // Left border hairline nicks
    'M0 44 L10 49',
    'M0 156 L11 151',
    'M0 208 L9 213',
  ];

  return (
    <svg
      viewBox="0 0 394 250"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <filter id="digiviceMoldGrain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="7" result="noise" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.16  0 0 0 0 0.14  0 0 0 0.08 0" />
        </filter>
        <linearGradient id="digiviceFaceSheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={isLightShell ? '0.32' : '0.14'} />
          <stop offset="18%" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="82%" stopColor="#000000" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#000000" stopOpacity={isLightShell ? '0.14' : '0.28'} />
        </linearGradient>
        <radialGradient id="digiviceCornerVignette" cx="50%" cy="50%" r="76%">
          <stop offset="68%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor={isLightShell ? '#334155' : '#0f0704'} stopOpacity={isLightShell ? '0.16' : '0.32'} />
        </radialGradient>
      </defs>

      {/* Subtle injection-molded matte plastic texture */}
      <rect x="0" y="0" width="394" height="250" filter="url(#digiviceMoldGrain)" opacity={isLightShell ? '0.45' : '0.7'} />

      {/* Pass 1: Soft outer recessed chamfer across all straight grooves */}
      <g fill="none" strokeLinecap="butt">
        {horizontalSeams.map(([y, x1, x2], idx) => (
          <line key={`hm-${idx}`} x1={x1} y1={y} x2={x2} y2={y} stroke={grooveMid} strokeWidth="5" />
        ))}
        {verticalSeams.map(([x, y1, y2], idx) => (
          <line key={`vm-${idx}`} x1={x} y1={y1} x2={x} y2={y2} stroke={grooveMid} strokeWidth="5" />
        ))}
      </g>

      {/* Pass 2: Crisp top/left shadow bevel & bottom/right raised highlight */}
      <g fill="none" strokeLinecap="butt">
        {horizontalSeams.map(([y, x1, x2], idx) => (
          <React.Fragment key={`hb-${idx}`}>
            <line x1={x1} y1={y - 1.5} x2={x2} y2={y - 1.5} stroke={bevelShadow} strokeWidth="1" />
            <line x1={x1} y1={y + 1.8} x2={x2} y2={y + 1.8} stroke={bevelLight} strokeWidth="1.2" />
          </React.Fragment>
        ))}
        {verticalSeams.map(([x, y1, y2], idx) => (
          <React.Fragment key={`vb-${idx}`}>
            <line x1={x - 1.5} y1={y1} x2={x - 1.5} y2={y2} stroke={bevelShadow} strokeWidth="1" />
            <line x1={x + 1.8} y1={y1} x2={x + 1.8} y2={y2} stroke={bevelLight} strokeWidth="1.2" />
          </React.Fragment>
        ))}
      </g>

      {/* Pass 3: Unbroken dark straight mortar groove cores meeting cleanly at every T-junction */}
      <g fill="none" strokeLinecap="butt">
        {horizontalSeams.map(([y, x1, x2], idx) => (
          <line key={`hc-${idx}`} x1={x1} y1={y} x2={x2} y2={y} stroke={grooveDark} strokeWidth="2.2" />
        ))}
        {verticalSeams.map(([x, y1, y2], idx) => (
          <line key={`vc-${idx}`} x1={x} y1={y1} x2={x} y2={y2} stroke={grooveDark} strokeWidth="2.2" />
        ))}
      </g>

      {/* Sharp Angular Molded Hairline Cracks & Edge Chips */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="miter" shapeRendering="geometricPrecision">
        {crackPaths.map((d, idx) => (
          <React.Fragment key={`c-${idx}`}>
            <path d={d} stroke={crackHi} strokeWidth="1.0" transform="translate(0.9, 0.9)" />
            <path d={d} stroke={crackDark} strokeWidth="1.45" />
          </React.Fragment>
        ))}
      </g>

      {/* Clean molded plastic lighting sheen & gentle edge vignette */}
      <rect x="0" y="0" width="394" height="250" fill="url(#digiviceFaceSheen)" />
      <rect x="0" y="0" width="394" height="250" fill="url(#digiviceCornerVignette)" />

      {/* Crisp inner rounded perimeter rim highlight */}
      <rect
        x="2"
        y="2"
        width="390"
        height="246"
        rx="11"
        ry="11"
        fill="none"
        stroke={bevelLight}
        strokeWidth="1.4"
        opacity="0.7"
        shapeRendering="geometricPrecision"
      />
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
  isMenuOpen = false,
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
  onSelectLcdTheme,
  bezelVariant = 'brick',
  deviceModel = 'brick',
  deviceModelColors,
  onSelectDeviceModel,
  onSelectDeviceModelColor,
  dayNightPref = 'auto',
  onOpenCustomization,
  onOpenExtras,
  screenPrefs,
  trainingHotStreak = false,
  onRivalSpar,
  onToggleMuteShortcut,
  keyboardActive = true,
  onOpenSoundTest,
  bootFlashNonce = 0,
  onMorningDream,
}) => {
  const isMenuOpenRef = useRef<boolean>(isMenuOpen);
  isMenuOpenRef.current = isMenuOpen;
  const prevIsMenuOpenRef = useRef<boolean>(isMenuOpen);
  const lastLcdSpokeAtRef = useRef<number>(0);

  useEffect(() => {
    const wasOpen = prevIsMenuOpenRef.current;
    prevIsMenuOpenRef.current = isMenuOpen;
    if (!wasOpen && isMenuOpen) {
      if (digimonVoice.isSpeaking() && Date.now() - lastLcdSpokeAtRef.current < 8500) {
        digimonVoice.stopSpeaking();
      }
    }
  }, [isMenuOpen]);

  const [shellIndex, setShellIndex] = useState<number>(() => {
    const activeId = getActiveShellThemeId(pet);
    const idx = SHELL_STYLES.findIndex((s) => s.id === activeId);
    return idx >= 0 ? idx : 0;
  });
  const [selectedMenuIdx, setSelectedMenuIdx] = useState<number>(0);
  const [activeSubMenu, setActiveSubMenu] = useState<'screen' | 'stats' | 'food' | 'lights' | 'heal'>('screen');
  const [isModelMenuOpen, setIsModelMenuOpen] = useState<boolean>(true);
  const [isCustomizeTrayOpen, setIsCustomizeTrayOpen] = useState<boolean>(false);
  const [selectedFood, setSelectedFood] = useState<FoodKind>(() => pet.lastFedFood || 'meat');
  const [statsPage, setStatsPage] = useState<number>(0);
  const [isCharmMenuOpen, setIsCharmMenuOpen] = useState<boolean>(false);
  const [charmJingleNonce, setCharmJingleNonce] = useState<number>(0);
  const [hwBtnPulse, setHwBtnPulse] = useState<{
    btn: 'A' | 'B' | 'C' | 'RESET';
    nonce: number;
  } | null>(null);
  const hwBtnTimerRef = useRef<number | null>(null);
  const holdBPeekTimerRef = useRef<number | null>(null);
  const holdBTriggeredRef = useRef<boolean>(false);
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const initialLcdSpec = getLcdDepthSpec(getActiveLcdThemeSpec(pet).id);
  const prevMonXRef = useRef<number>(50);
  const prevMonYRef = useRef<number>(initialLcdSpec.defaultY);
  const [ghostX, setGhostX] = useState<number>(50);
  const [ghostY, setGhostY] = useState<number>(initialLcdSpec.defaultY);
  const [bondPeekText, setBondPeekText] = useState<string | null>(null);
  const bondPeekHideTimerRef = useRef<number | null>(null);
  const hwSeqRef = useRef<Array<'A' | 'B' | 'C'>>([]);
  const [showBootSweep, setShowBootSweep] = useState<boolean>(false);
  const bootSweepTimerRef = useRef<number | null>(null);
  const didBootMountRef = useRef<boolean>(false);
  const prevLightsOffRef = useRef<boolean>(Boolean(pet.lightsOff));

  const triggerBootSweep = (playChime: boolean) => {
    setShowBootSweep(true);
    if (playChime && screenPrefs?.bootChime !== false) {
      sound.playHardwareButton('confirm');
      window.setTimeout(() => sound.playHappy(), 140);
    }
    if (bootSweepTimerRef.current) window.clearTimeout(bootSweepTimerRef.current);
    bootSweepTimerRef.current = window.setTimeout(() => {
      setShowBootSweep(false);
    }, 680);
  };

  const triggerHwBtnPulse = (btn: 'A' | 'B' | 'C' | 'RESET') => {
    setHwBtnPulse({ btn, nonce: Date.now() });
    if (btn === 'RESET') {
      hwSeqRef.current = [];
    } else {
      const nextSeq = [...hwSeqRef.current, btn].slice(-4);
      hwSeqRef.current = nextSeq;
      if (
        nextSeq.length === 4 &&
        nextSeq[0] === 'A' &&
        nextSeq[1] === 'A' &&
        nextSeq[2] === 'B' &&
        nextSeq[3] === 'C'
      ) {
        hwSeqRef.current = [];
        sound.playEvolution();
        onOpenSoundTest?.();
      }
    }
    if (hwBtnTimerRef.current) {
      window.clearTimeout(hwBtnTimerRef.current);
    }
    hwBtnTimerRef.current = window.setTimeout(() => {
      setHwBtnPulse(null);
    }, 320);
  };

  const triggerBondPeek = () => {
    const bondScore = Math.max(0, pet.tamerProfile?.bondScore ?? 0);
    const evoInfo = checkEvolutionEligibility(pet, species);
    const nextHint = evoInfo.goalsMet
      ? 'DIGIVOLVE READY!'
      : species?.nextEvolutions?.length
      ? `${evoInfo.reason.slice(0, 26)}${evoInfo.reason.length > 26 ? '…' : ''}`
      : 'Peak Stage';
    setBondPeekText(`BOND ${bondScore} • ${nextHint}`);
    triggerHwBtnPulse('B');
    sound.playHardwareButton('select');
    if (bondPeekHideTimerRef.current) {
      window.clearTimeout(bondPeekHideTimerRef.current);
    }
    bondPeekHideTimerRef.current = window.setTimeout(() => {
      setBondPeekText(null);
    }, 2800);
  };

  const startHoldBPeek = () => {
    holdBTriggeredRef.current = false;
    if (holdBPeekTimerRef.current) {
      window.clearTimeout(holdBPeekTimerRef.current);
    }
    holdBPeekTimerRef.current = window.setTimeout(() => {
      holdBTriggeredRef.current = true;
      triggerBondPeek();
    }, 520);
  };

  const cancelHoldBPeek = () => {
    if (holdBPeekTimerRef.current) {
      window.clearTimeout(holdBPeekTimerRef.current);
      holdBPeekTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (hwBtnTimerRef.current) window.clearTimeout(hwBtnTimerRef.current);
      if (holdBPeekTimerRef.current) window.clearTimeout(holdBPeekTimerRef.current);
      if (bondPeekHideTimerRef.current) window.clearTimeout(bondPeekHideTimerRef.current);
      if (bootSweepTimerRef.current) window.clearTimeout(bootSweepTimerRef.current);
    };
  }, []);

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
  const activeLcdTheme = getActiveLcdThemeSpec(pet);
  const activeLcdId = activeLcdTheme.id;
  const activeDepthSpec = getLcdDepthSpec(activeLcdId);
  const [monX, setMonX] = useState<number>(50); // percentage within scene bounds
  const [monY, setMonY] = useState<number>(activeDepthSpec.defaultY); // % from top of LCD matching image Y%
  const [walkDurationMs, setWalkDurationMs] = useState<number>(1600);
  const [walkTapRipple, setWalkTapRipple] = useState<{ x: number; y: number; nonce: number } | null>(null);
  const walkTapRippleTimerRef = useRef<number | null>(null);
  const walkArrivalTimerRef = useRef<number | null>(null);
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [internalPose, setInternalPose] = useState<DigimonPose>('standing');
  const [suppressLeftTransition, setSuppressLeftTransition] = useState<boolean>(false);
  const [activeEatItem, setActiveEatItem] = useState<'meat' | 'vitamin' | 'sirloin' | 'mushroom' | 'berry' | 'carrot' | 'broccoli' | 'banana' | 'melon' | 'fish'>('meat');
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
    y: number;
    facing: 'left' | 'right';
    greeting: string;
    gift: VisitorGiftReward;
    giftClaimed: boolean;
    isRival?: boolean;
  } | null>(null);
  const [clockLabel, setClockLabel] = useState<string>(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  useEffect(() => {
    if (!screenPrefs?.clockMode) return;
    const updateClock = () => {
      const d = new Date();
      setClockLabel(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    };
    updateClock();
    const id = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(id);
  }, [screenPrefs?.clockMode]);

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
  const didSpeakEvoLockedKeyRef = useRef<string | null>(null);

  const getEvoLockedSpeech = () => {
    const tamerName = pet.playerName?.trim() || 'Tamer';
    const monName = species?.name || pet.nickname?.trim() || 'Digimon';
    return `Sorry ${tamerName}, I wasn't able to digivolve this time. Looks like I'll be staying a ${monName} until I re-hatch.`;
  };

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
    const effectiveDuration = Math.max(durationMs, Math.min(8500, text.length * 68));
    lcdSpeechRef.current = text;
    setLcdSpeech(text);
    lcdSpeechTimerRef.current = window.setTimeout(() => {
      lcdSpeechRef.current = null;
      setLcdSpeech(null);
      lcdSpeechTimerRef.current = null;
    }, effectiveDuration);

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
      !isMenuOpenRef.current &&
      (opts?.forceVoice || !digimonVoice.isSpeaking())
    ) {
      const profile = resolveDigimonVoiceProfile(pet.currentSpeciesId, pet.stage, species);
      lastLcdSpokeAtRef.current = Date.now();
      digimonVoice.speak(text, profile);
    }
  };

  useEffect(() => {
    if (!didBootMountRef.current) {
      didBootMountRef.current = true;
      if (screenPrefs?.bootChime !== false) {
        triggerBootSweep(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (bootFlashNonce > 0) {
      triggerBootSweep(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bootFlashNonce]);

  useEffect(() => {
    const wasOff = prevLightsOffRef.current;
    prevLightsOffRef.current = Boolean(pet.lightsOff);
    if (wasOff && !pet.lightsOff && pet.stage !== 'egg' && !pet.isDead) {
      triggerBootSweep(true);
      const rolled = rollMorningDream(pet.nickname?.trim() || species?.name || 'Partner');
      showLcdSpeech(rolled.dream.text, 4400, { voice: true });
      if (rolled.isNew) {
        onMorningDream?.(rolled.dream.bonusBits, rolled.dream.text);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pet.lightsOff]);

  useEffect(() => {
    if (pet.poopCount > 0) {
      prevPoopCountRef.current = pet.poopCount;
    }
  }, [pet.poopCount]);

  // PROPORTIONAL UNIFORM SCALING (Preserves authentic aspect ratio for each hardware model)
  const isBrickModel = deviceModel === 'brick';
  const activeModelSpec =
    DIGIVICE_MODEL_SPECS.find((m) => m.id === deviceModel) || DIGIVICE_MODEL_SPECS[0];
  const activeMenuStyle = activeModelSpec.menuStyle;
  const activeModelColorway =
    deviceModel !== 'brick'
      ? getActiveModelColorway(deviceModel, deviceModelColors?.[deviceModel])
      : null;
  const BASE_WIDTH = activeModelSpec.baseWidth;
  const BASE_HEIGHT = activeModelSpec.baseHeight;
  const containerRef = useRef<HTMLDivElement>(null);
  const [hudScale, setHudScale] = useState<number>(1);

  useEffect(() => {
    setActiveSubMenu('screen');
    setIsModelMenuOpen(activeMenuStyle !== 'list-strip');
  }, [deviceModel, activeMenuStyle]);

  useEffect(() => {
    const updateScale = () => {
      const containerW = containerRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : BASE_WIDTH);
      const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
      const isPortraitTall = deviceModel === 'd3' || deviceModel === 'd-power';
      const availH = Math.max(230, winH - (isBrickModel ? 290 : isPortraitTall ? 230 : 268));
      const scaleByW = containerW / BASE_WIDTH;
      const scaleByH = availH / BASE_HEIGHT;
      const minScale = isBrickModel ? 0.78 : 0.65;
      const nextScale = Math.max(minScale, Math.min(scaleByW, scaleByH));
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
  }, [BASE_WIDTH, BASE_HEIGHT, isBrickModel, deviceModel]);

  // Active shell theme
  const currentShell = SHELL_STYLES[shellIndex];

  const FOOD_ORDER: FoodKind[] = [
    'meat',
    'sirloin',
    'fish',
    'mushroom',
    'carrot',
    'broccoli',
    'berry',
    'banana',
    'melon',
  ];
  const getFoodStock = (food: FoodKind): number => {
    if (food === 'meat') return pet.bigMeatStock ?? 0;
    if (food === 'sirloin') return pet.sirloinStock ?? 0;
    if (food === 'mushroom') return pet.mushroomStock ?? 0;
    if (food === 'berry') return pet.berryStock ?? 0;
    if (food === 'carrot') return pet.carrotStock ?? 0;
    if (food === 'broccoli') return pet.broccoliStock ?? 0;
    if (food === 'banana') return pet.bananaStock ?? 0;
    if (food === 'melon') return pet.melonStock ?? 0;
    return pet.fishStock ?? 0;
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
  const handleIconClick = (idx: number, id: string, silent = false) => {
    if (isExitingAway) return;
    if (!silent) {
      sound.playButton();
    }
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
    const targetDepthY = getLcdDepthSpec(activeLcdId).defaultY;

    setSuppressLeftTransition(true);
    setWalkDurationMs(1600);
    setMonX(enterFromLeft ? -26 : 126);
    setMonY(targetDepthY);
    setFacing(enterFromLeft ? 'right' : 'left');
    setInternalPose('walking');

    const t1 = window.setTimeout(() => {
      setSuppressLeftTransition(false);
      setMonX(50);
      setMonY(targetDepthY);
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

  // Re-clamp partner smoothly onto the new biome's walkable ground whenever the LCD theme changes
  useEffect(() => {
    const spec = getLcdDepthSpec(activeLcdId);
    const clamped = clampLcdDepthPos(activeLcdId, monX, monY);
    if (pet.isDead || pet.isFrozen || pet.stage === 'egg') {
      setMonX(activeLcdId === 'digital-lake' ? 44 : 50);
      setMonY(spec.defaultY);
    } else if (Math.abs(clamped.x - monX) > 0.2 || Math.abs(clamped.y - monY) > 0.2) {
      setWalkDurationMs(700);
      setMonX(clamped.x);
      setMonY(clamped.y);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLcdId]);

  // Autonomous 2.5D Digimon movement loop inside LCD (walks across depth up to rivers, hills, piers & edges)
  useEffect(() => {
    if (isHiddenOnFloat || isExitingAway || isActionLockedRef.current) {
      return;
    }
    const spec = getLcdDepthSpec(activeLcdId);
    if (pet.isDead) {
      setMonX(activeLcdId === 'digital-lake' ? 44 : 50);
      setMonY(spec.defaultY);
      setFacing('right');
      setInternalPose('dead');
      return;
    }
    if (pet.isFrozen) {
      setMonX(activeLcdId === 'digital-lake' ? 44 : 50);
      setMonY(spec.defaultY);
      setFacing('right');
      setInternalPose('standing');
      return;
    }
    if (pet.stage === 'egg') {
      setMonX(activeLcdId === 'digital-lake' ? 44 : 50);
      setMonY(spec.defaultY);
      setFacing('right');
      setInternalPose(isHatchingEgg ? 'hatching' : 'standing');
      return;
    }
    if (pet.isSleeping || pet.lightsOff) {
      const rest = clampLcdDepthPos(activeLcdId, Math.max(24, Math.min(76, monX)), spec.defaultY);
      setMonX(rest.x);
      setMonY(rest.y);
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
      if (roll < 0.56) {
        const target = pickLcdRoamTarget(activeLcdId, monX, monY);
        const dist = Math.hypot(target.x - monX, (target.y - monY) * 1.45);
        const dur = Math.round(Math.max(850, Math.min(2200, dist * 34)));
        const newFacing = target.x >= monX ? 'right' : 'left';
        setFacing(newFacing);
        setWalkDurationMs(dur);
        setInternalPose('walking');
        isMovingRef.current = true;

        setTimeout(() => {
          if (!isActionLockedRef.current) {
            setMonX(target.x);
            setMonY(target.y);
          }
        }, 80);

        if (walkArrivalTimerRef.current) window.clearTimeout(walkArrivalTimerRef.current);
        walkArrivalTimerRef.current = window.setTimeout(() => {
          if (!isActionLockedRef.current) {
            setInternalPose(target.isScenic ? 'standing' : Math.random() < 0.3 ? 'sitting' : 'standing');
          }
          isMovingRef.current = false;
          walkArrivalTimerRef.current = null;
        }, dur + 180);
      } else if (roll < 0.80) {
        // Look around or sit
        setInternalPose(Math.random() < 0.5 ? 'sitting' : 'standing');
        setFacing((prev) => (prev === 'left' ? 'right' : 'left'));
      } else if (roll < 0.92) {
        // Cute happy jump
        setInternalPose('happy');
        setTimeout(() => {
          if (!isActionLockedRef.current) setInternalPose('standing');
        }, 1400);
      }
    }, 4400);

    return () => clearInterval(moveInterval);
  }, [activeLcdId, isHiddenOnFloat, pet.isDead, pet.isFrozen, pet.stage, isHatchingEgg, pet.isSleeping, pet.lightsOff, pet.isSick, activeSubMenu, monX, monY]);

  // Button A: Cycle selection forward (adapts per Digivice menu style)
  const handleNextMenu = () => {
    if (isExitingAway) return;
    triggerHwBtnPulse('A');
    sound.playHardwareButton('select');
    if (activeSubMenu === 'stats') {
      setStatsPage((prev) => (prev + 1) % 3);
      return;
    }
    if (
      (activeMenuStyle === 'banner-scroll' ||
        activeMenuStyle === 'list-strip' ||
        activeMenuStyle === 'carousel-wheel') &&
      !isModelMenuOpen
    ) {
      setIsModelMenuOpen(true);
      return;
    }
    const nextIdx = (selectedMenuIdx + 1) % menuItems.length;
    setSelectedMenuIdx(nextIdx);
  };

  // Button B: Confirm selection
  const handleSelectMenu = () => {
    if (isExitingAway) return;
    triggerHwBtnPulse('B');
    sound.playHardwareButton('confirm');
    if (
      (activeMenuStyle === 'banner-scroll' ||
        activeMenuStyle === 'list-strip' ||
        activeMenuStyle === 'carousel-wheel') &&
      !isModelMenuOpen &&
      activeSubMenu === 'screen'
    ) {
      setIsModelMenuOpen(true);
      return;
    }
    const item = menuItems[selectedMenuIdx];
    handleIconClick(selectedMenuIdx, item.id, true);
  };

  // Button C: Cancel / Back to main LCD screen (or hide overlay menu)
  const handleCancel = () => {
    if (isExitingAway) return;
    triggerHwBtnPulse('C');
    sound.playHardwareButton('cancel');
    if (activeSubMenu !== 'screen') {
      setActiveSubMenu('screen');
    } else if (
      (activeMenuStyle === 'banner-scroll' ||
        activeMenuStyle === 'list-strip' ||
        activeMenuStyle === 'carousel-wheel') &&
      isModelMenuOpen
    ) {
      setIsModelMenuOpen(false);
    } else {
      setSelectedMenuIdx(0);
    }
  };

  // Track subtle trailing ghost position when LCD Pixel Ghosting is enabled
  useEffect(() => {
    if (!screenPrefs?.lcdGhosting) {
      prevMonXRef.current = monX;
      prevMonYRef.current = monY;
      setGhostX(monX);
      setGhostY(monY);
      return;
    }
    setGhostX(prevMonXRef.current);
    setGhostY(prevMonYRef.current);
    prevMonXRef.current = monX;
    prevMonYRef.current = monY;
  }, [monX, monY, screenPrefs?.lcdGhosting]);

  // Invisible desktop keyboard controls mapped to hardware A / B / C (+ A+C mute combo & Hold B Bond peek)
  const hwActionsRef = useRef({ handleNextMenu, handleSelectMenu, handleCancel, triggerBondPeek, onToggleMuteShortcut });
  hwActionsRef.current = { handleNextMenu, handleSelectMenu, handleCancel, triggerBondPeek, onToggleMuteShortcut };

  useEffect(() => {
    if (!keyboardActive) return;

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) return;
      const key = e.key.toLowerCase();
      const mapped =
        key === 'z' || key === 'arrowright' || key === 'arrowdown'
          ? 'A'
          : key === 'x' || key === 'enter' || key === ' '
          ? 'B'
          : key === 'c' || key === 'escape' || key === 'backspace'
          ? 'C'
          : null;
      if (!mapped) return;

      e.preventDefault();
      if (e.repeat) return;

      const pressed = pressedKeysRef.current;
      pressed.add(mapped);

      // Secret classic toy combo: A + C toggles mute quickly
      if (pressed.has('A') && pressed.has('C') && hwActionsRef.current.onToggleMuteShortcut) {
        pressed.delete('A');
        pressed.delete('C');
        hwActionsRef.current.onToggleMuteShortcut();
        triggerHwBtnPulse('RESET');
        return;
      }

      if (mapped === 'A') {
        hwActionsRef.current.handleNextMenu();
      } else if (mapped === 'B') {
        startHoldBPeek();
      } else if (mapped === 'C') {
        hwActionsRef.current.handleCancel();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const mapped =
        key === 'z' || key === 'arrowright' || key === 'arrowdown'
          ? 'A'
          : key === 'x' || key === 'enter' || key === ' '
          ? 'B'
          : key === 'c' || key === 'escape' || key === 'backspace'
          ? 'C'
          : null;
      if (!mapped) return;

      pressedKeysRef.current.delete(mapped);
      if (mapped === 'B') {
        const wasPeek = holdBTriggeredRef.current;
        cancelHoldBPeek();
        if (!wasPeek && !isEditableTarget(e.target)) {
          hwActionsRef.current.handleSelectMenu();
        }
        holdBTriggeredRef.current = false;
      }
    };

    const onBlur = () => {
      pressedKeysRef.current.clear();
      cancelHoldBPeek();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [keyboardActive]);

  const playPoseSequence = (pose: DigimonPose | 'flushing', eatItem: 'meat' | 'vitamin' | 'sirloin' | 'mushroom' | 'berry' | 'carrot' | 'broccoli' | 'banana' | 'melon' | 'fish' = 'meat') => {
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
      // Bring Digimon forward inside LCD facing right so the food prop is crisp and never clipped
      const spec = getLcdDepthSpec(activeLcdId);
      setWalkDurationMs(550);
      setMonX(activeLcdId === 'digital-lake' ? 40 : 46);
      setMonY(spec.defaultY);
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
      if (walkArrivalTimerRef.current) window.clearTimeout(walkArrivalTimerRef.current);
      if (walkTapRippleTimerRef.current) window.clearTimeout(walkTapRippleTimerRef.current);
    };
  }, []);

  // Welcome-back check-in if returning after > 2 hours away, or when roomWeather changes
  useEffect(() => {
    if (
      pet.isDead ||
      pet.isFrozen ||
      pet.stage === 'egg' ||
      pet.isSleeping ||
      pet.lightsOff ||
      isHiddenOnFloat ||
      isMenuOpen
    ) {
      // Keep weather ref synced silently while a menu/battle is open so closing it doesn't replay stale lines
      if (roomWeather) {
        lastCheckInWeatherRef.current = roomWeather;
      }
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
          if (isMenuOpenRef.current) return;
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
  }, [roomWeather, pet.isDead, pet.isFrozen, pet.stage, pet.isSleeping, pet.lightsOff, isHiddenOnFloat, isMenuOpen]);

  // Speak heartfelt apology line once per session when evolution is locked
  useEffect(() => {
    if (
      !pet.evolutionLocked ||
      pet.isDead ||
      pet.isFrozen ||
      pet.stage === 'egg' ||
      pet.isSleeping ||
      pet.lightsOff ||
      isHiddenOnFloat ||
      isMenuOpen ||
      activeSubMenu !== 'screen'
    ) {
      return;
    }
    const key = `${pet.currentSpeciesId}:${pet.stageEnteredAt ?? 0}`;
    if (didSpeakEvoLockedKeyRef.current === key) return;
    didSpeakEvoLockedKeyRef.current = key;
    const timer = window.setTimeout(() => {
      if (lcdSpeechRef.current || isMenuOpenRef.current) return;
      triggerLcdMicroMood('shiver', 2200);
      showLcdSpeech(getEvoLockedSpeech(), 6500, { voice: true });
    }, 1200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pet.evolutionLocked,
    pet.currentSpeciesId,
    pet.stageEnteredAt,
    pet.isDead,
    pet.isFrozen,
    pet.stage,
    pet.isSleeping,
    pet.lightsOff,
    isHiddenOnFloat,
    isMenuOpen,
    activeSubMenu,
  ]);

  // Autonomous idle personality habits & spontaneous routine check-ins inside LCD
  useEffect(() => {
    if (
      isHiddenOnFloat ||
      isMenuOpen ||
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
      if (isMenuOpenRef.current || isActionLockedRef.current || isMovingRef.current || gestureRef.current.active) return;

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
        if (pet.evolutionLocked && Math.random() < 0.45) {
          triggerLcdMicroMood('shiver', 2000);
          showLcdSpeech(getEvoLockedSpeech(), 6500, { voice: true });
        } else {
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
      }
    }, 16500);

    return () => window.clearInterval(habitTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isHiddenOnFloat,
    isMenuOpen,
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
      isMenuOpen ||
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
      const spec = getLcdDepthSpec(activeLcdId);
      const startX = enterLeft ? -24 : 124;
      const stopPos = clampLcdDepthPos(
        activeLcdId,
        enterLeft ? 22 : 76,
        spec.minY + (spec.maxY - spec.minY) * 0.55
      );
      setFacing(enterLeft ? 'left' : 'right');
      const isRival = Math.random() < 0.35;
      setLcdVisitor({
        species: plan.species,
        x: startX,
        y: stopPos.y,
        facing: enterLeft ? 'right' : 'left',
        greeting: isRival ? `${plan.species.name} wants to spar!` : plan.greeting,
        gift: plan.gift,
        giftClaimed: false,
        isRival,
      });
      sound.playVisitorChime();

      walkTimer = window.setTimeout(() => {
        setLcdVisitor((prev) => (prev ? { ...prev, x: stopPos.x } : null));
        showLcdSpeech(
          isRival
            ? `Rival ${plan.species.name} appeared! Tap to SPAR!`
            : `${plan.species.name} visited! Tap them!`,
          3200
        );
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

  // Tap any spot on the LCD scenery to walk right up to a river edge, distant hill, pier, or foreground path
  const handleLcdSceneTap = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canInteractWithLcdPet || isActionLockedRef.current || activeSubMenu !== 'screen') return;
    if ((e.target as HTMLElement).closest('button, [data-lcd-entity="true"]')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    const target = clampLcdDepthPos(activeLcdId, rawX, rawY);
    const dist = Math.hypot(target.x - monX, (target.y - monY) * 1.45);
    if (dist < 2.5) return;

    unlockVoiceAudio();
    const dur = Math.round(Math.max(480, Math.min(1850, dist * 28)));
    setSuppressLeftTransition(false);
    setFacing(target.x >= monX ? 'right' : 'left');
    setWalkDurationMs(dur);
    setInternalPose('walking');
    isMovingRef.current = true;
    setMonX(target.x);
    setMonY(target.y);
    setWalkTapRipple({ x: target.x, y: target.y, nonce: Date.now() });

    if (walkTapRippleTimerRef.current) window.clearTimeout(walkTapRippleTimerRef.current);
    walkTapRippleTimerRef.current = window.setTimeout(() => {
      setWalkTapRipple(null);
      walkTapRippleTimerRef.current = null;
    }, 620);

    if (walkArrivalTimerRef.current) window.clearTimeout(walkArrivalTimerRef.current);
    walkArrivalTimerRef.current = window.setTimeout(() => {
      if (!isActionLockedRef.current) {
        setInternalPose('standing');
      }
      isMovingRef.current = false;
      walkArrivalTimerRef.current = null;
    }, dur + 120);
  };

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
    <div ref={containerRef} className="w-full flex flex-col items-center justify-center py-1 px-0 select-none">

      {/* COMPACT HARDWARE BAR: STATUS, BITS & COLLAPSIBLE SHELL CUSTOMIZER */}
      <div
        className="w-full flex items-center justify-between gap-2 mb-2 px-3 sm:px-2 z-10 font-chakra"
        style={{ maxWidth: `${Math.max(360, Math.round(BASE_WIDTH * hudScale) + 16)}px` }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {canEvolve && (
            <motion.button
              animate={{ scale: [1, 1.04, 1] }}
              transition={{ repeat: Infinity, duration: 1.1 }}
              onClick={onEvolveTrigger}
              className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-chakra text-[11px] px-2.5 py-1 rounded-full font-bold shadow-md shadow-amber-500/30 active:scale-95 transition-transform flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Evolution criteria met! Tap to Digivolve"
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>Digivolve Ready</span>
            </motion.button>
          )}
          {!canEvolve && trainingHotStreak && (
            <div
              className="px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-500/20 via-orange-500/25 to-amber-500/20 border border-amber-400/70 text-amber-300 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shadow-sm shadow-amber-500/20"
              title="3+ consecutive days of training (+10% bonus training Bits)"
            >
              <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span>Hot Streak</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* DigiBits & Shop */}
          <button
            type="button"
            onClick={onOpenShop}
            className="h-7 px-2.5 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-amber-400/65 text-amber-300 text-[11px] font-bold tabular-nums flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shadow-sm shadow-amber-950/40"
            title="Open File City Shop"
          >
            <Coins className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
            <span>{pet.digiBits.toLocaleString()}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-bold uppercase leading-none">
              Shop
            </span>
          </button>

          {/* Toggle Shell/Model/Scene/Extras Tray */}
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              triggerHaptic('light');
              setIsCustomizeTrayOpen((prev) => !prev);
            }}
            className={`h-7 px-2.5 rounded-full border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              isCustomizeTrayOpen
                ? 'bg-cyan-500/25 border-cyan-400/75 text-cyan-100 shadow-sm shadow-cyan-500/25'
                : 'bg-indigo-950/75 hover:bg-indigo-900/80 border-cyan-500/45 text-cyan-200'
            }`}
            title="Customize Digivice model, color, scene, and extras"
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span>Shell</span>
          </button>
        </div>
      </div>

      {/* COLLAPSIBLE CUSTOMIZE TRAY (Model + Colors + Scene + Themes + Extras) */}
      <AnimatePresence initial={false}>
        {isCustomizeTrayOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="w-full px-3 sm:px-2 mb-2.5 z-10"
            style={{ maxWidth: `${Math.max(360, Math.round(BASE_WIDTH * hudScale) + 16)}px` }}
          >
            <div className="bg-slate-950/92 border border-cyan-500/40 rounded-2xl p-2.5 flex flex-col gap-2 font-chakra shadow-xl shadow-slate-950/60">
              {/* Hardware Model Segmented Row */}
              {onSelectDeviceModel && (
                <div className="flex flex-wrap items-center justify-center gap-1">
                  {DIGIVICE_MODEL_SPECS.map((m) => {
                    const active = deviceModel === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          onSelectDeviceModel(m.id);
                        }}
                        title={`${m.name} (${m.era}) — ${m.description}`}
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-amber-500/25 border-amber-400/85 text-amber-200 shadow-sm shadow-amber-500/20'
                            : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-100'
                        }`}
                      >
                        {m.shortName}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Shell Colorways */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 py-0.5">
                {isBrickModel ? (
                  SHELL_STYLES.map((shell, idx) => {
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
                        className={`relative w-5 h-5 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                          shellIndex === idx
                            ? 'scale-115 border-amber-300 ring-2 ring-amber-400/40'
                            : unlocked
                            ? 'border-black/60 opacity-85 hover:opacity-100 hover:scale-110'
                            : 'border-zinc-700 opacity-40 hover:opacity-75'
                        }`}
                      >
                        {!unlocked && <Lock className="w-2.5 h-2.5 text-white drop-shadow" />}
                      </button>
                    );
                  })
                ) : (
                  DIGIVICE_MODEL_COLORWAYS[deviceModel].map((cw) => {
                    const isSelected = activeModelColorway?.id === cw.id;
                    return (
                      <button
                        key={cw.id}
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          onSelectDeviceModelColor?.(deviceModel, cw.id);
                        }}
                        title={cw.name}
                        style={{
                          background: `linear-gradient(135deg, ${cw.previewPrimary} 52%, ${cw.previewSecondary} 52%)`,
                        }}
                        className={`relative w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                          isSelected
                            ? 'scale-115 border-amber-300 ring-2 ring-amber-400/40'
                            : 'border-black/60 opacity-85 hover:opacity-100 hover:scale-110'
                        }`}
                      />
                    );
                  })
                )}
              </div>

              {/* Quick Actions: Scene, Themes, Extras */}
              <div className="flex items-center justify-center gap-1.5 pt-1 border-t border-cyan-500/20">
                {onSelectLcdTheme && (() => {
                  const unlockedLcds = LCD_THEME_SPECS.filter((l) => isLcdThemeUnlocked(l.id, pet));
                  const activeLcdNow = getActiveLcdThemeSpec(pet);
                  const biomeInfo = getActiveBiomeBonus(pet, species);
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        if (unlockedLcds.length <= 1) return;
                        const idx = unlockedLcds.findIndex((l) => l.id === activeLcdNow.id);
                        const next = unlockedLcds[(idx + 1) % unlockedLcds.length];
                        sound.playButton();
                        onSelectLcdTheme(next.id);
                      }}
                      title={`Scene: ${activeLcdNow.name}${biomeInfo?.active ? ` (${biomeInfo.shortTag})` : ''} — Tap to cycle`}
                      className="flex-1 py-1.5 px-2.5 rounded-full bg-slate-900/90 hover:bg-amber-500/15 border border-amber-400/50 text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Scene</span>
                    </button>
                  );
                })()}
                {onOpenCustomization && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      onOpenCustomization();
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-full bg-slate-900/90 hover:bg-cyan-500/15 border border-cyan-400/50 text-cyan-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <Sliders className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>Themes</span>
                  </button>
                )}
                {onOpenExtras && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      onOpenExtras();
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-full bg-slate-900/90 hover:bg-amber-500/15 border border-amber-400/55 text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Extras</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* 1997 BANDAI BRICK DIGIVICE HARDWARE CHASSIS (PROPORTIONAL SCALING)   */}
      {/* ==================================================================== */}
      <div
        onPointerDown={() => unlockVoiceAudio()}
        className="relative flex justify-center shrink-0"
        style={{
          width: `${Math.round(BASE_WIDTH * hudScale)}px`,
          height: `${Math.round(BASE_HEIGHT * hudScale)}px`,
          marginTop: `${Math.round((deviceModel === 'd3' || deviceModel === 'd-power' ? 2 : 10) * hudScale)}px`,
          marginBottom: `${Math.round((isBrickModel ? 46 : deviceModel === 'd3' || deviceModel === 'd-power' ? 4 : 14) * hudScale)}px`,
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
        
        {/* Top authentic 1997 battle-link connector prongs & molded plastic tab */}
        {isBrickModel && (
          <div className="absolute -top-3.5 left-[34%] -translate-x-1/2 flex items-end gap-2.5 pointer-events-none z-20">
            {/* Left metallic battle contact blade */}
            <div className="relative w-3 h-2.5 rounded-t-[2px] bg-gradient-to-b from-[#f1f5f9] via-[#94a3b8] to-[#475569] border border-[#334155] shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_-1px_3px_rgba(0,0,0,0.4)]">
              <span className="absolute inset-y-0.5 left-[2px] w-[1px] bg-white/75" />
            </div>
            {/* Central molded plastic separator lug matching shell colorway */}
            <div
              className="w-6 h-3.5 rounded-t-[3px] border border-black/65 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.28),0_-2px_4px_rgba(0,0,0,0.45)] flex items-center justify-center"
              style={{ backgroundColor: currentShell.colorHex }}
            >
              <span className="w-3 h-[1.5px] bg-black/35 rounded-full" />
            </div>
            {/* Right metallic battle contact blade */}
            <div className="relative w-3 h-2.5 rounded-t-[2px] bg-gradient-to-b from-[#f1f5f9] via-[#94a3b8] to-[#475569] border border-[#334155] shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_-1px_3px_rgba(0,0,0,0.4)]">
              <span className="absolute inset-y-0.5 left-[2px] w-[1px] bg-white/75" />
            </div>
          </div>
        )}

        {/* Master Hardware Casing (Brick vs Sculpted 1999 / D-3 / D-Power) */}
        <motion.div
          animate={
            isBrickModel
              ? hwBtnPulse?.btn === 'B' || hwBtnPulse?.btn === 'RESET'
                ? { y: [0, 1.5, 0], scale: [1, 0.996, 1] }
                : { y: 0, scale: 1 }
              : undefined
          }
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className={
            isBrickModel
              ? `relative w-[400px] h-[256px] rounded-[15px] ${currentShell.bg} border-[3px] ${currentShell.border} p-3.5 shadow-[0_28px_56px_rgba(0,0,0,0.86),0_6px_0_rgba(0,0,0,0.48),inset_0_3px_4px_rgba(255,255,255,0.34),inset_0_-6px_10px_rgba(0,0,0,0.58)] flex items-center justify-between overflow-hidden`
              : 'relative w-full h-full'
          }
        >
          {/* Sculpted Digivice Shell Body (behind the single live LCD screen) */}
          {!isBrickModel && activeModelColorway && (() => {
            const shellProps = {
              colorway: activeModelColorway,
              canEvolve,
              hwBtnPulse,
              lcdScreen: null,
              onNextMenu: handleNextMenu,
              onStartHoldB: startHoldBPeek,
              onEndHoldB: () => {
                const wasPeek = holdBTriggeredRef.current;
                cancelHoldBPeek();
                holdBTriggeredRef.current = false;
                if (wasPeek) return;
                handleSelectMenu();
              },
              onCancelHoldB: cancelHoldBPeek,
              onCancel: handleCancel,
              onReset: () => {
                triggerHwBtnPulse('RESET');
                sound.playHardwareButton('reset');
                if (onResetEgg) {
                  onResetEgg();
                } else {
                  handleCancel();
                }
              },
            };
            if (deviceModel === 'pendulum') return <PendulumShell {...shellProps} />;
            if (deviceModel === 'adventure-1999') return <Adventure1999Shell {...shellProps} />;
            if (deviceModel === 'd3') return <D3Shell {...shellProps} />;
            if (deviceModel === 'd-power') return <DPowerShell {...shellProps} />;
            return null;
          })()}

          {isBrickModel && (
            <>
              {/* Deeply sculpted cracked stone masonry & weathered mortar washes */}
              <CrackedBrickShellSvg isLightShell={currentShell.id === 'bone-white'} />

              {/* Shell Finish / Patina Overlay */}
              {screenPrefs?.shellFinish === 'scratched' && (
                <div
                  className="absolute inset-0 pointer-events-none z-[1] opacity-40"
                  style={{
                    backgroundImage:
                      'linear-gradient(128deg, transparent 22%, rgba(255,255,255,0.28) 22.4%, transparent 23%), linear-gradient(32deg, transparent 62%, rgba(255,255,255,0.2) 62.3%, transparent 62.9%), linear-gradient(155deg, transparent 46%, rgba(0,0,0,0.32) 46.3%, transparent 46.9%), linear-gradient(12deg, transparent 78%, rgba(255,255,255,0.22) 78.3%, transparent 78.8%)',
                  }}
                />
              )}
              {screenPrefs?.shellFinish === 'brushed' && (
                <div
                  className="absolute inset-0 pointer-events-none z-[1] opacity-30 mix-blend-overlay"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(0deg, rgba(255,255,255,0.35) 0px, rgba(255,255,255,0.35) 1px, transparent 1px, transparent 3px), linear-gradient(135deg, rgba(255,255,255,0.25), transparent 50%, rgba(0,0,0,0.25))',
                  }}
                />
              )}
              {screenPrefs?.shellFinish === 'clear-smoke' && (
                <div
                  className="absolute inset-0 pointer-events-none z-[1] opacity-55"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 28% 22%, rgba(148,163,184,0.38), rgba(15,23,42,0.52) 62%, rgba(2,6,23,0.72) 100%)',
                    boxShadow: 'inset 0 0 18px rgba(15,23,42,0.75)',
                  }}
                />
              )}
            </>
          )}

          {/* LEFT CHASSIS: BRUSHED METAL SCREEN CAGE & EXPANDED LCD SCREEN */}
          <div className={isBrickModel ? 'relative z-10 w-[266px] h-[220px] flex items-center justify-center shrink-0' : 'contents'}>
            
            {/* BEZEL FRAME VARIANT */}
            {isBrickModel && (
            bezelVariant === 'color-brick-white' ? (
              <>
                <div className="absolute top-0 left-0 right-4 h-3.5 bg-gradient-to-b from-[#ffffff] via-[#f1f5f9] to-[#cbd5e1] border border-[#94a3b8] shadow-md z-30 flex justify-around">
                  <div className="w-3 h-5 bg-gradient-to-b from-[#f8fafc] to-[#cbd5e1] border border-[#94a3b8] shadow-sm -mt-0.5" />
                  <div className="w-3 h-5 bg-gradient-to-b from-[#f8fafc] to-[#cbd5e1] border border-[#94a3b8] shadow-sm -mt-0.5" />
                </div>
                <div className="absolute bottom-0 left-0 right-4 h-3.5 bg-gradient-to-b from-[#f1f5f9] via-[#e2e8f0] to-[#cbd5e1] border border-[#94a3b8] shadow-md z-30 flex justify-around">
                  <div className="w-3 h-5 bg-gradient-to-t from-[#f8fafc] to-[#cbd5e1] border border-[#94a3b8] shadow-sm -mb-0.5 self-end" />
                  <div className="w-3 h-5 bg-gradient-to-t from-[#f8fafc] to-[#cbd5e1] border border-[#94a3b8] shadow-sm -mb-0.5 self-end" />
                </div>
                <div className="absolute top-0 bottom-0 left-0 w-3.5 bg-gradient-to-r from-[#ffffff] via-[#f1f5f9] to-[#cbd5e1] border-t border-b border-l border-[#94a3b8] z-30" />
                <div className="absolute top-0 bottom-0 right-4 w-3.5 bg-gradient-to-r from-[#e2e8f0] via-[#ffffff] to-[#cbd5e1] z-30 flex items-center">
                  <div
                    className="absolute left-2 w-8 h-12 bg-gradient-to-r from-[#e2e8f0] via-[#ffffff] to-[#cbd5e1] rounded-r-md border border-[#94a3b8] shadow-lg flex items-center justify-center pointer-events-none"
                    title="25th Color Brick White Latch"
                  >
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 rounded-full bg-[#cbd5e1] shadow-inner border border-[#94a3b8]/60" />
                      <div className="w-1.5 h-3 bg-[#cbd5e1] -mt-0.5 rounded-b-xs shadow-inner border-x border-b border-[#94a3b8]/60" />
                    </div>
                  </div>
                </div>
              </>
            ) : bezelVariant === 'pendulum-clip' ? (
              <>
                <div className="absolute top-0 left-0 right-4 h-3.5 bg-gradient-to-b from-[#475569] via-[#334155] to-[#0f172a] border border-[#64748b] rounded-t-md shadow-md z-30 flex items-center justify-between px-4">
                  <div className="w-6 h-1 bg-cyan-400/70 rounded-full" />
                  <div className="w-6 h-1 bg-cyan-400/70 rounded-full" />
                </div>
                <div className="absolute bottom-0 left-0 right-4 h-3.5 bg-gradient-to-b from-[#334155] via-[#1e293b] to-[#0f172a] border border-[#64748b] rounded-b-md shadow-md z-30 flex items-center justify-center">
                  <div className="w-16 h-1 bg-slate-500/70 rounded-full" />
                </div>
                <div className="absolute top-0 bottom-0 left-0 w-3.5 bg-gradient-to-r from-[#334155] via-[#475569] to-[#1e293b] border-y border-l border-[#64748b] rounded-l-md z-30 flex flex-col justify-center gap-2 items-center">
                  <div className="w-1 h-4 bg-black/50 rounded-full" />
                  <div className="w-1 h-4 bg-black/50 rounded-full" />
                </div>
                <div className="absolute top-0 bottom-0 right-4 w-3.5 bg-gradient-to-r from-[#1e293b] via-[#475569] to-[#334155] border-y border-r border-[#64748b] rounded-r-md z-30 flex items-center">
                  <div className="absolute left-2 w-6 h-14 bg-gradient-to-r from-[#334155] via-[#64748b] to-[#1e293b] rounded-r-lg border border-[#94a3b8]/60 shadow-lg pointer-events-none flex items-center justify-center">
                    <div className="w-1.5 h-8 rounded-full bg-[#0f172a] shadow-inner" />
                  </div>
                </div>
              </>
            ) : bezelVariant === 'adventure-ring' ? (
              <>
                <div
                  data-urgent={canEvolve ? 'true' : undefined}
                  className={`absolute top-0.5 bottom-0.5 left-0.5 right-4 rounded-[22px] border-[6px] pointer-events-none z-30 shadow-[inset_0_0_12px_rgba(30,58,138,0.45),0_4px_12px_rgba(0,0,0,0.45)] transition-all ${
                    canEvolve
                      ? 'border-amber-300 ring-2 ring-amber-400/80 animate-pulse'
                      : 'border-[#e0f2fe] ring-2 ring-[#1d4ed8]/60'
                  }`}
                >
                  {/* Digi-Code rune ticks around the Adventure 25th ring */}
                  <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 flex gap-2">
                    <span className="w-2 h-1 bg-[#1e40af] rounded-xs" />
                    <span className="w-1 h-1 bg-[#1e40af] rounded-xs" />
                    <span className="w-2 h-1 bg-[#1e40af] rounded-xs" />
                    <span className="w-1 h-1 bg-[#1e40af] rounded-xs" />
                    <span className="w-2 h-1 bg-[#1e40af] rounded-xs" />
                  </div>
                  <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 flex gap-2">
                    <span className="w-2 h-1 bg-[#1e40af] rounded-xs" />
                    <span className="w-1 h-1 bg-[#1e40af] rounded-xs" />
                    <span className="w-2 h-1 bg-[#1e40af] rounded-xs" />
                    <span className="w-1 h-1 bg-[#1e40af] rounded-xs" />
                    <span className="w-2 h-1 bg-[#1e40af] rounded-xs" />
                  </div>
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 -ml-1.5 flex flex-col gap-2">
                    <span className="w-1 h-2 bg-[#1e40af] rounded-xs" />
                    <span className="w-1 h-2 bg-[#1e40af] rounded-xs" />
                  </div>
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 -mr-1.5 flex flex-col gap-2">
                    <span className="w-1 h-2 bg-[#1e40af] rounded-xs" />
                    <span className="w-1 h-2 bg-[#1e40af] rounded-xs" />
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Classic 1997 Weathered Steel Cage with Inward Locking Clips & Bold Padlock Keyhole */}
                <div className="absolute top-0 left-0 right-4 h-3.5 bg-gradient-to-b from-[#b4c0be] via-[#7c8a88] to-[#4a5452] rounded-t-[4px] border border-[#222927] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_2px_4px_rgba(0,0,0,0.55)] z-30 flex justify-around px-6">
                  <div className="w-3.5 h-5 bg-gradient-to-b from-[#a8b5b2] via-[#6e7b78] to-[#3f4845] rounded-b-[2px] border border-[#1d2321] shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_2px_3px_rgba(0,0,0,0.6)] -mt-0.5" />
                  <div className="w-3.5 h-5 bg-gradient-to-b from-[#a8b5b2] via-[#6e7b78] to-[#3f4845] rounded-b-[2px] border border-[#1d2321] shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_2px_3px_rgba(0,0,0,0.6)] -mt-0.5" />
                </div>
                <div className="absolute bottom-0 left-0 right-4 h-3.5 bg-gradient-to-b from-[#73807e] via-[#576361] to-[#333c3a] rounded-b-[4px] border border-[#222927] shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_2px_5px_rgba(0,0,0,0.65)] z-30 flex justify-around px-6">
                  <div className="w-3.5 h-5 bg-gradient-to-t from-[#3f4845] via-[#6e7b78] to-[#a8b5b2] rounded-t-[2px] border border-[#1d2321] shadow-[inset_0_-1px_0_rgba(0,0,0,0.45),0_-1px_3px_rgba(0,0,0,0.55)] -mb-0.5 self-end" />
                  <div className="w-3.5 h-5 bg-gradient-to-t from-[#3f4845] via-[#6e7b78] to-[#a8b5b2] rounded-t-[2px] border border-[#1d2321] shadow-[inset_0_-1px_0_rgba(0,0,0,0.45),0_-1px_3px_rgba(0,0,0,0.55)] -mb-0.5 self-end" />
                </div>
                <div className="absolute top-0 bottom-0 left-0 w-3.5 bg-gradient-to-r from-[#b4c0be] via-[#7c8a88] to-[#4a5452] rounded-l-[4px] border-y border-l border-[#222927] shadow-[inset_1px_0_0_rgba(255,255,255,0.5),2px_0_4px_rgba(0,0,0,0.4)] z-30" />
                <div className="absolute top-0 bottom-0 right-4 w-3.5 bg-gradient-to-r from-[#4a5452] via-[#7c8a88] to-[#a8b5b2] rounded-r-[4px] border-y border-r border-[#222927] shadow-[-2px_0_4px_rgba(0,0,0,0.38),inset_-1px_0_0_rgba(255,255,255,0.45)] z-30">
                  {/* Thick raised padlock keyhole block matching the real Digivice */}
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -left-2.5 w-[38px] h-[54px] bg-gradient-to-br from-[#a3b0ad] via-[#7a8784] to-[#48524f] rounded-[6px] border-2 border-[#1f2624] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.55),inset_0_-2px_4px_rgba(0,0,0,0.45),2px_4px_9px_rgba(0,0,0,0.68)] flex items-center justify-center pointer-events-none"
                    title="Keyhole Latch"
                  >
                    <svg viewBox="0 0 28 40" className="w-6 h-8.5 drop-shadow-[0_1px_0_rgba(255,255,255,0.28)]" aria-hidden="true">
                      <path
                        d="M14 5 C8.8 5 5 8.8 5 13.8 C5 17.2 7 20.1 9.8 21.5 L7.2 34.5 C7 35.4 7.7 36 8.6 36 L19.4 36 C20.3 36 21 35.4 20.8 34.5 L18.2 21.5 C21 20.1 23 17.2 23 13.8 C23 8.8 19.2 5 14 5 Z"
                        fill="#05080d"
                      />
                    </svg>
                  </div>
                </div>
              </>
            )
            )}

            {/* THE LCD SCREEN WINDOW (FULL-COLOR DIGITAL WORLD LANDSCAPE) */}
            {(() => {
              const activeLcd = getActiveLcdThemeSpec(pet);
              const useLightLcdText =
                isLightsOff || isNightTime || Boolean(activeLcd.lightTextOnDay);
              const iconToneClass = useLightLcdText
                ? 'text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] hover:bg-black/25'
                : 'text-[#0f172a] drop-shadow-[0_1px_0_rgba(255,255,255,0.65)] hover:bg-white/30';
              const layout = activeModelSpec.screenLayout;
              const sculptedLcdStyle = layout
                ? {
                    left: layout.centerX,
                    top: layout.centerY,
                    width: layout.logicalWidth,
                    height: layout.logicalHeight,
                    transform: `translate(-50%, -50%) scale(${layout.scale})`,
                  }
                : undefined;
              const lcdRoundingClass = isBrickModel
                ? 'top-3 bottom-3 left-3 right-7 rounded-lg'
                : layout?.roundedClass || 'rounded-md';
              const ageHours = Math.floor(Math.max(0, Date.now() - pet.birthTimestamp) / 3600000);
              const stepDisplay = Math.min(
                99999,
                (pet.battlesTotal || 0) * 120 +
                  (pet.trainingCount || 0) * 85 +
                  ageHours * 60
              );
              const hpPct = Math.max(0, Math.min(100, Math.round((currentHp / Math.max(1, rpgStats.maxHp)) * 100)));
              const prevMenuIdx = (selectedMenuIdx - 1 + menuItems.length) % menuItems.length;
              const nextMenuIdx = (selectedMenuIdx + 1) % menuItems.length;
              return (
            <div 
              data-lcd-screen="true"
              onPointerDown={handleLcdSceneTap}
              style={sculptedLcdStyle}
              className={`absolute ${lcdRoundingClass} border-2 border-[#090d16] p-1.5 sm:p-2 overflow-hidden flex flex-col justify-between shadow-[inset_0_4px_10px_rgba(0,0,0,0.8)] z-20 transition-colors duration-700 ${
                activeSubMenu === 'screen' && canInteractWithLcdPet ? 'cursor-pointer' : ''
              } ${
                isLightsOff
                  ? 'bg-[#081813]'
                  : isNightTime
                  ? `${activeLcd.nightBgClass} ${activeLcd.screenToneClass}`
                  : `${activeLcd.dayBgClass} ${activeLcd.screenToneClass}`
              }`}
            >
              {/* Scenic HD Pixel-Art Background Image (when theme has artwork) */}
              {!isLightsOff && activeLcd.bgImage && (
                <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                  <img
                    src={activeLcd.bgImage}
                    alt={activeLcd.name}
                    referrerPolicy="no-referrer"
                    className={`absolute inset-0 w-full h-full object-cover object-bottom [image-rendering:pixelated] transition-all duration-700 ${
                      isNightTime ? 'brightness-75 saturate-90' : 'brightness-100'
                    }`}
                  />
                  {/* Readability & day/night atmosphere scrim */}
                  <div
                    className={`absolute inset-0 transition-opacity duration-700 ${
                      isNightTime
                        ? activeLcd.nightScrimClass || 'bg-indigo-950/55'
                        : activeLcd.dayScrimClass || ''
                    }`}
                  />
                  {/* Subtle pixel scanline sheen for crisp LCD feel */}
                  <div
                    className="absolute inset-0 opacity-[0.07]"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(0deg, rgba(0,0,0,0.9) 0px, rgba(0,0,0,0.9) 1px, transparent 1px, transparent 3px)',
                    }}
                  />
                </div>
              )}

              {/* Authentic Classic Original Digivice Dot-Matrix Hardware Landscapes */}
              {!isLightsOff && activeLcd.classicVariant && (
                <ClassicLcdBackdrop
                  variant={activeLcd.classicVariant}
                  isNightTime={isNightTime}
                />
              )}

              {/* Evening Natural Light Sky Overlay (Starlit Dots & Glowing Crescent Moon) */}
              {!isLightsOff && isNightTime && (
                <div className="absolute inset-0 pointer-events-none z-0">
                  <div className="absolute top-5 left-7 w-1 h-1 bg-amber-100/90 rounded-none animate-pulse" />
                  <div className="absolute top-8 left-16 w-1 h-1 bg-sky-100/75 rounded-none" />
                  <div className="absolute top-6 right-16 w-1 h-1 bg-sky-100/85 rounded-none animate-pulse" />
                  <div className="absolute top-11 right-24 w-0.5 h-0.5 bg-indigo-100/80 rounded-none" />
                  <div className="absolute top-3.5 right-6 w-3.5 h-3.5 rounded-full bg-amber-200/90 shadow-[0_0_8px_rgba(253,230,138,0.75)]">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#111536] translate-x-1 -translate-y-0.5" />
                  </div>
                </div>
              )}

              {/* Live Time-of-Day Dawn / Golden-Hour Sunset Tint */}
              {!isLightsOff && !isNightTime && dayNightPref === 'auto' && (() => {
                const hr = new Date().getHours();
                if (hr >= 5 && hr < 8) {
                  return (
                    <div className="absolute inset-0 pointer-events-none z-0 bg-gradient-to-b from-rose-300/25 via-amber-200/15 to-transparent" />
                  );
                }
                if (hr >= 17 && hr < 20) {
                  return (
                    <div className="absolute inset-0 pointer-events-none z-0 bg-gradient-to-b from-orange-400/25 via-rose-300/15 to-amber-950/15" />
                  );
                }
                return null;
              })()}

              {/* Room Weather Sync Overlay (mirrors Digi-Room rain/snow on LCD) */}
              {!isLightsOff && roomWeather === 'rainy' && (
                <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden bg-slate-900/15">
                  {[12, 24, 38, 52, 66, 78, 88].map((leftPct, i) => (
                    <span
                      key={leftPct}
                      className="absolute w-[1.5px] h-3 bg-sky-200/75 -rotate-12 animate-pulse"
                      style={{
                        top: `${(i * 19) % 68}%`,
                        left: `${leftPct}%`,
                        animationDuration: `${0.7 + (i % 3) * 0.25}s`,
                      }}
                    />
                  ))}
                </div>
              )}
              {!isLightsOff && roomWeather === 'snowy' && (
                <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden bg-sky-100/10">
                  {[10, 26, 44, 60, 74, 86].map((leftPct, i) => (
                    <span
                      key={leftPct}
                      className="absolute w-1 h-1 bg-white/90 animate-bounce"
                      style={{
                        top: `${16 + (i * 11) % 52}%`,
                        left: `${leftPct}%`,
                        animationDuration: `${2.4 + (i % 3) * 0.55}s`,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Subtle Biome Ambient Pixel Particles */}
              {!isLightsOff && activeLcd.ambientEffect === 'snow' && (
                <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                  <span className="absolute top-[18%] left-[14%] w-1 h-1 bg-white/90 animate-pulse" />
                  <span className="absolute top-[34%] left-[42%] w-1 h-1 bg-sky-50/85 animate-bounce" style={{ animationDuration: '3.4s' }} />
                  <span className="absolute top-[26%] right-[18%] w-1 h-1 bg-white/90 animate-bounce" style={{ animationDuration: '2.9s' }} />
                  <span className="absolute top-[52%] right-[32%] w-1 h-1 bg-white/80 animate-pulse" />
                  <span className="absolute top-[62%] left-[26%] w-1 h-1 bg-sky-100/80 animate-bounce" style={{ animationDuration: '3.8s' }} />
                </div>
              )}
              {!isLightsOff && activeLcd.ambientEffect === 'petals' && (
                <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                  <span className="absolute top-[20%] left-[18%] w-1.5 h-1 bg-pink-200/95 animate-bounce" style={{ animationDuration: '3.2s' }} />
                  <span className="absolute top-[38%] left-[58%] w-1.5 h-1 bg-rose-200/90 animate-pulse" />
                  <span className="absolute top-[28%] right-[16%] w-1.5 h-1 bg-pink-100/95 animate-bounce" style={{ animationDuration: '2.8s' }} />
                  <span className="absolute top-[58%] left-[32%] w-1 h-1 bg-pink-200/90 animate-pulse" />
                </div>
              )}
              {!isLightsOff && activeLcd.ambientEffect === 'embers' && (
                <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                  <span className="absolute bottom-[28%] left-[22%] w-1 h-1 bg-amber-300/90 animate-ping" style={{ animationDuration: '2.6s' }} />
                  <span className="absolute bottom-[36%] right-[24%] w-1 h-1 bg-orange-400/90 animate-pulse" />
                  <span className="absolute top-[42%] left-[64%] w-1 h-1 bg-yellow-300/85 animate-ping" style={{ animationDuration: '3.4s' }} />
                </div>
              )}
              {!isLightsOff && activeLcd.ambientEffect === 'fireflies' && (
                <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                  <span className="absolute bottom-[34%] left-[18%] w-1 h-1 bg-lime-200/90 shadow-[0_0_4px_#bef264] animate-pulse" />
                  <span className="absolute bottom-[46%] right-[20%] w-1 h-1 bg-amber-200/90 shadow-[0_0_4px_#fde68a] animate-pulse" style={{ animationDelay: '0.7s' }} />
                  <span className="absolute top-[44%] left-[54%] w-1 h-1 bg-emerald-200/80 shadow-[0_0_4px_#6ee7b7] animate-pulse" style={{ animationDelay: '1.3s' }} />
                </div>
              )}

              {/* Subtle Interactive-Feeling Biome Props */}
              {!isLightsOff && activeLcd.propKind === 'campfire' && isNightTime && (
                <div className="absolute bottom-[42px] left-[22%] pointer-events-none z-0 flex flex-col items-center">
                  <span className="w-2.5 h-2.5 bg-amber-400/90 rounded-full blur-[2px] animate-pulse" />
                  <span className="w-1.5 h-1.5 -mt-1.5 bg-yellow-200 animate-ping" style={{ animationDuration: '1.4s' }} />
                </div>
              )}
              {!isLightsOff && activeLcd.propKind === 'water' && (
                <div className="absolute bottom-[50%] left-[20%] right-[20%] pointer-events-none z-0 flex justify-around">
                  <span className="w-3 h-[1.5px] bg-white/55 animate-pulse" />
                  <span className="w-2.5 h-[1.5px] bg-white/45 animate-pulse" style={{ animationDelay: '0.8s' }} />
                </div>
              )}
              {!isLightsOff && (activeLcd.propKind === 'cyber' || activeLcd.propKind === 'odaiba') && (
                <div className="absolute top-[42%] left-[14%] right-[14%] pointer-events-none z-0 flex justify-between">
                  <span className="w-1 h-1 bg-cyan-300/90 shadow-[0_0_4px_#67e8f9] animate-pulse" />
                  <span className="w-1 h-1 bg-amber-300/90 shadow-[0_0_4px_#fcd34d] animate-ping" style={{ animationDuration: '2.2s' }} />
                </div>
              )}
              {!isLightsOff && activeLcd.propKind === 'meadow' && (
                <span className="absolute bottom-[34px] right-[16%] w-1.5 h-1.5 bg-amber-200/90 border border-white/60 rounded-none pointer-events-none z-0 animate-pulse" />
              )}
              {!isLightsOff && activeLcd.propKind === 'savanna' && (
                <span className="absolute bottom-[48%] left-[31%] w-1.5 h-1.5 bg-amber-200/75 pointer-events-none z-0 animate-ping" style={{ animationDuration: '3.2s' }} />
              )}
              {!isLightsOff && activeLcd.propKind === 'volcano' && (
                <div className="absolute bottom-[40%] left-1/2 -translate-x-1/2 w-12 h-4 bg-orange-500/20 blur-sm pointer-events-none z-0 animate-pulse" />
              )}

              {/* Dynamic Ambient Pixel Critters */}
              {!isLightsOff &&
                (activeLcd.propKind === 'meadow' ||
                  activeLcd.id === 'ancient-forest' ||
                  activeLcd.id === 'classic') &&
                !isNightTime && (
                  <motion.div
                    className="absolute top-[42%] left-[12%] pointer-events-none z-[1] flex items-center gap-0.5"
                    animate={{ x: [0, 38, 72, 26, 0], y: [0, -10, -3, -14, 0] }}
                    transition={{ repeat: Infinity, duration: 9, ease: 'easeInOut' }}
                  >
                    <span className="w-1 h-1.5 bg-amber-200/95 shadow-[0_0_3px_#fef08a] animate-pulse" />
                    <span className="w-1 h-1 bg-yellow-100/90 -mt-1" />
                  </motion.div>
                )}
              {!isLightsOff &&
                (isNightTime || activeLcd.propKind === 'campfire') && (
                  <div className="absolute inset-0 pointer-events-none z-[1] overflow-hidden">
                    <motion.span
                      className="absolute bottom-[38%] left-[18%] w-1 h-1 rounded-full bg-lime-200/95 shadow-[0_0_6px_#d9f99d]"
                      animate={{ x: [0, 14, -6, 0], y: [0, -12, -4, 0], opacity: [0.3, 1, 0.4, 0.3] }}
                      transition={{ repeat: Infinity, duration: 4.2, ease: 'easeInOut' }}
                    />
                    <motion.span
                      className="absolute bottom-[44%] right-[22%] w-1 h-1 rounded-full bg-amber-200/95 shadow-[0_0_6px_#fde68a]"
                      animate={{ x: [0, -16, 8, 0], y: [0, -10, -18, 0], opacity: [0.25, 0.95, 0.35, 0.25] }}
                      transition={{ repeat: Infinity, duration: 5.1, ease: 'easeInOut', delay: 1.1 }}
                    />
                  </div>
                )}
              {!isLightsOff && activeLcd.propKind === 'water' && (
                <motion.span
                  className="absolute bottom-[42%] left-[64%] w-2 h-1 rounded-full bg-sky-200/95 border-b border-cyan-500/80 pointer-events-none z-[1]"
                  animate={{ y: [6, -14, 6], x: [0, 10, 20], opacity: [0, 1, 0], rotate: [-25, 10, 35] }}
                  transition={{ repeat: Infinity, duration: 5.6, repeatDelay: 2.8, ease: 'easeInOut' }}
                />
              )}

              {/* Night Mode Landscape (Lights off) with smooth fade/dim transition */}
              <div
                className={`absolute inset-0 pointer-events-none z-0 transition-opacity duration-700 ease-in-out ${
                  isLightsOff ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div className="absolute inset-0 bg-[#04110c]/72" />
                <div className="absolute bottom-0 left-0 right-0 h-[32px] bg-[#0f291e] border-t border-[#22c55e]/40" />
              </div>

              {/* Boot-Up / Wake LCD Test Sweep Flash */}
              <AnimatePresence>
                {showBootSweep && (
                  <motion.div
                    initial={{ opacity: 0.95 }}
                    animate={{ opacity: [0.95, 0.55, 0] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                    className="absolute inset-0 pointer-events-none z-40 overflow-hidden bg-emerald-200/35"
                  >
                    <motion.div
                      initial={{ y: '-100%' }}
                      animate={{ y: '220%' }}
                      transition={{ duration: 0.55, ease: 'easeInOut' }}
                      className="w-full h-1/2 bg-gradient-to-b from-transparent via-white/80 to-transparent"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Fridge / Cold Mode Frost Overlay */}
              {pet.isFrozen && (
                <div className="absolute inset-0 pointer-events-none z-10 bg-sky-300/25 backdrop-blur-[1px] border border-cyan-200/40" />
              )}

              {/* Hold-B Secret Bond & Evolution Peek Overlay */}
              <AnimatePresence>
                {bondPeekText && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="absolute top-[34px] left-1/2 -translate-x-1/2 z-30 pointer-events-none px-2.5 py-1 rounded-md bg-slate-950/90 border border-amber-300/75 font-pixel text-[7.5px] text-amber-200 whitespace-nowrap shadow-lg"
                  >
                    {bondPeekText}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Handheld Screen Mode Overlays (Grid / Warm Backlight / Seasonal / Clock) */}
              {screenPrefs?.warmBacklight && !isLightsOff && (
                <div
                  className="absolute inset-0 pointer-events-none z-10 mix-blend-multiply"
                  style={{ background: 'radial-gradient(circle at 50% 40%, rgba(255,214,135,0.22), rgba(180,120,40,0.28))' }}
                />
              )}
              {screenPrefs?.lcdGrid && (
                <div
                  className="absolute inset-0 pointer-events-none z-10 opacity-25"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(15,23,42,0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.55) 1px, transparent 1px)',
                    backgroundSize: '4px 4px',
                  }}
                />
              )}
              {!isLightsOff && screenPrefs && (() => {
                const season = getActiveSeason(screenPrefs.seasonalOverlay);
                if (season === 'spring') {
                  return (
                    <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
                      <span className="absolute top-[16%] left-[22%] w-1.5 h-1 bg-pink-200/90 animate-bounce" style={{ animationDuration: '3.1s' }} />
                      <span className="absolute top-[42%] right-[18%] w-1.5 h-1 bg-rose-200/85 animate-pulse" />
                    </div>
                  );
                }
                if (season === 'summer') {
                  return (
                    <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
                      <span className="absolute top-[14%] right-[20%] w-1.5 h-1.5 rounded-full bg-amber-300/90 animate-ping" style={{ animationDuration: '2.6s' }} />
                      <span className="absolute top-[22%] left-[18%] w-1 h-1 rounded-full bg-cyan-200/85 animate-ping" style={{ animationDuration: '3.4s' }} />
                    </div>
                  );
                }
                if (season === 'autumn') {
                  return (
                    <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
                      <span className="absolute top-[20%] left-[28%] w-1.5 h-1 bg-orange-400/90 animate-bounce" style={{ animationDuration: '3.2s' }} />
                      <span className="absolute top-[36%] right-[24%] w-1.5 h-1 bg-amber-500/85 animate-pulse" />
                    </div>
                  );
                }
                if (season === 'winter') {
                  return (
                    <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
                      <span className="absolute top-[14%] left-[16%] w-1 h-1 bg-white/90 animate-bounce" style={{ animationDuration: '3.4s' }} />
                      <span className="absolute top-[30%] right-[22%] w-1 h-1 bg-sky-100/90 animate-pulse" />
                    </div>
                  );
                }
                return null;
              })()}
              {screenPrefs?.clockMode && activeSubMenu === 'screen' && (
                <div className="absolute top-[34px] left-1/2 -translate-x-1/2 z-15 pointer-events-none px-2 py-0.5 rounded bg-slate-950/65 border border-white/20 font-pixel text-[11px] tracking-widest text-amber-200 shadow">
                  {clockLabel}
                </div>
              )}

              {/* FULL-SCREEN 2.5D DEPTH STAGE (aligned 1:1 with background artwork so Digimon can walk right up to rivers, hills, piers & edges) */}
              {activeSubMenu === 'screen' && (() => {
                const effMonX = pet.stage === 'egg' || pet.isDead ? (activeLcdId === 'digital-lake' ? 44 : 50) : monX;
                const effMonY = pet.stage === 'egg' ? activeDepthSpec.defaultY : monY;
                const monScale = pet.stage === 'egg' ? 0.92 : getLcdDepthScale(activeLcdId, effMonY);
                const monZ = getLcdDepthZIndex(effMonY);
                const ghostScale = getLcdDepthScale(activeLcdId, ghostY);
                const visitorScale = lcdVisitor ? getLcdDepthScale(activeLcdId, lcdVisitor.y) : 0.78;
                const visitorZ = lcdVisitor ? getLcdDepthZIndex(lcdVisitor.y) : 12;
                const poopY = Math.min(activeDepthSpec.maxY, Math.max(activeDepthSpec.minY, activeDepthSpec.defaultY + 2.5));
                const poopZ = getLcdDepthZIndex(poopY);
                const shadowBaseW =
                  pet.stage === 'egg'
                    ? 26
                    : pet.stage === 'fresh'
                    ? 26
                    : pet.stage === 'in-training'
                    ? 30
                    : pet.stage === 'rookie'
                    ? 36
                    : pet.stage === 'champion'
                    ? 44
                    : pet.stage === 'ultimate'
                    ? 50
                    : 56;
                const depthRatio = Math.max(0.5, Math.min(1.05, monScale / 0.92));

                return (
                  <div className="absolute inset-0 pointer-events-none overflow-hidden z-[12]">
                    {/* Tap-to-Walk subtle ripple ring on ground */}
                    <AnimatePresence>
                      {walkTapRipple && (
                        <motion.span
                          key={`walk-ripple-${walkTapRipple.nonce}`}
                          initial={{ scale: 0.3, opacity: 0.85 }}
                          animate={{ scale: 1.9, opacity: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.55, ease: 'easeOut' }}
                          style={{
                            left: `${walkTapRipple.x}%`,
                            bottom: `${100 - walkTapRipple.y}%`,
                            transform: 'translate(-50%, 50%) scaleY(0.45)',
                          }}
                          className="absolute w-7 h-7 rounded-full border-2 border-white/90 shadow-[0_0_6px_rgba(255,255,255,0.65)] pointer-events-none z-[10]"
                        />
                      )}
                    </AnimatePresence>

                    {/* Depth-sorted Poop on LCD ground */}
                    {!isFlushing && pet.poopCount > 0 && (
                      <motion.div
                        data-lcd-entity="true"
                        animate={{ y: [-1, 1, -1] }}
                        transition={{ repeat: Infinity, duration: 0.8 }}
                        onClick={triggerPoopClean}
                        style={{
                          right: '14%',
                          bottom: `${100 - poopY}%`,
                          zIndex: poopZ,
                        }}
                        className="absolute pointer-events-auto cursor-pointer filter drop-shadow flex items-end gap-0.5"
                        title="Click to Flush!"
                      >
                        {Array.from({ length: Math.min(3, pet.poopCount) }).map((_, i) => (
                          <PixelPoopIcon key={i} className="w-5 h-5" />
                        ))}
                      </motion.div>
                    )}

                    {/* Friendly Drop-In Visitor inside LCD (depth-scaled & z-sorted) */}
                    {lcdVisitor && !isHiddenOnFloat && (
                      <div
                        data-lcd-entity="true"
                        className="absolute flex flex-col items-center pointer-events-auto transition-[left,bottom,transform] duration-[1300ms] ease-linear cursor-pointer origin-bottom"
                        style={{
                          left: `${lcdVisitor.x}%`,
                          bottom: `${100 - lcdVisitor.y}%`,
                          transform: `translateX(-50%) scale(${visitorScale})`,
                          zIndex: visitorZ,
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (lcdVisitor.giftClaimed) return;
                          sound.playVisitorChime();
                          triggerHaptic('success');
                          if (lcdVisitor.isRival && onRivalSpar) {
                            onRivalSpar(lcdVisitor.species.id, lcdVisitor.species.name);
                            showLcdSpeech(`Rival duel vs ${lcdVisitor.species.name}!`, 3000);
                          } else {
                            onVisitorGift?.(lcdVisitor.gift);
                            showLcdSpeech(`Gift from ${lcdVisitor.species.name}: ${lcdVisitor.gift.label}!`, 3000);
                          }
                          setLcdVisitor((prev) => (prev ? { ...prev, giftClaimed: true } : null));
                        }}
                        title={
                          lcdVisitor.isRival
                            ? `Tap to quick-spar rival ${lcdVisitor.species.name}!`
                            : `Tap ${lcdVisitor.species.name} to accept gift!`
                        }
                      >
                        {!lcdVisitor.giftClaimed && (
                          <motion.span
                            animate={{ y: [-2, -6, -2] }}
                            transition={{ repeat: Infinity, duration: 1.1 }}
                            className={`mb-0.5 border border-slate-950 rounded px-1 py-0.2 font-pixel text-[6.5px] font-bold whitespace-nowrap shadow ${
                              lcdVisitor.isRival
                                ? 'bg-rose-400 text-slate-950'
                                : 'bg-amber-300 text-slate-950'
                            }`}
                          >
                            {lcdVisitor.isRival ? '⚔️ SPAR!' : `🎁 ${lcdVisitor.gift.label}`}
                          </motion.span>
                        )}
                        <DigimonSprite
                          species={lcdVisitor.species}
                          action={lcdVisitor.x < 10 || lcdVisitor.x > 90 ? 'walk' : 'happy'}
                          facing={lcdVisitor.facing}
                          scale={0.86}
                          showMoodIndicator={false}
                        />
                      </div>
                    )}

                    {/* Optional subtle LCD pixel ghosting trail matching 2.5D depth */}
                    {screenPrefs?.lcdGhosting && !isHiddenOnFloat && pet.stage !== 'egg' && !pet.isDead && (
                      <div
                        className="absolute pointer-events-none opacity-22 transition-[left,bottom,transform] duration-[1900ms] ease-out blur-[0.4px] origin-bottom"
                        style={{
                          left: `${ghostX}%`,
                          bottom: `${100 - ghostY}%`,
                          transform: `translateX(-50%) scale(${ghostScale})`,
                          zIndex: Math.max(9, monZ - 1),
                        }}
                      >
                        <DigimonSprite
                          species={species}
                          pose={internalPose}
                          facing={facing}
                          lcdMode={false}
                          scale={1}
                          showMoodIndicator={false}
                        />
                      </div>
                    )}

                    {/* Speech bubble floating cleanly above the Digimon's depth-scaled position */}
                    <AnimatePresence>
                      {(exitBubbleText || lcdSpeech) && !isHiddenOnFloat && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.72, y: 4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.72, y: 4 }}
                          className="absolute z-[19] pointer-events-none select-none transition-[left,bottom] duration-[900ms] ease-linear max-w-[92%]"
                          style={{
                            left: `${Math.max(32, Math.min(68, effMonX))}%`,
                            bottom: `${Math.min(72, Math.max(38, 100 - effMonY + 26 * depthRatio))}%`,
                            transform: 'translateX(-50%)',
                          }}
                        >
                          <div className="relative bg-white/95 text-slate-950 border-2 border-slate-950 rounded-xl px-2.5 py-1 shadow-lg text-[8px] font-pixel font-bold whitespace-normal text-center leading-snug max-w-[205px]">
                            <span>{exitBubbleText || lcdSpeech}</span>
                            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-x-[5px] border-x-transparent border-t-[6px] border-t-slate-950" />
                            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-0 h-0 border-x-[4px] border-x-transparent border-t-[5px] border-t-white" />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Partner Digimon Sprite (depth-scaled, horizon-grounded, z-sorted) */}
                    {!isHiddenOnFloat && (
                      <div
                        data-lcd-entity="true"
                        onPointerDown={handleLcdSpritePointerDown}
                        onPointerMove={handleLcdSpritePointerMove}
                        onPointerUp={handleLcdSpritePointerUpOrCancel}
                        onPointerCancel={handleLcdSpritePointerUpOrCancel}
                        onPointerLeave={handleLcdSpritePointerUpOrCancel}
                        className={`absolute flex flex-col items-center pointer-events-auto touch-none origin-bottom ${
                          suppressLeftTransition
                            ? ''
                            : 'ease-linear'
                        }`}
                        style={{
                          left: `${effMonX}%`,
                          bottom: `${100 - effMonY}%`,
                          zIndex: monZ,
                          transform: `translate(-50%, ${lcdLiftY}px) scale(${monScale})`,
                          transitionProperty: suppressLeftTransition ? 'none' : 'left, bottom, transform',
                          transitionDuration: suppressLeftTransition
                            ? '0ms'
                            : isExitingAway
                            ? '900ms'
                            : `${walkDurationMs}ms`,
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
                          scale={1}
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
                        {/* Stage- & Depth-Scaled Ground Contact Shadow */}
                        {!isLightsOff && !pet.isDead && (
                          <div
                            className="rounded-full bg-black/32 blur-[1.4px] pointer-events-none -mt-1.5"
                            style={{
                              width: `${shadowBaseW}px`,
                              height: `${Math.max(3.5, Math.round(5.5 * depthRatio))}px`,
                              opacity: Math.max(0.45, Math.min(1, 0.45 + 0.55 * depthRatio)),
                            }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* TOP MODEL-AUTHENTIC LCD BAR */}
              {activeMenuStyle === 'matrix-8' && (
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
                            : iconToneClass
                        }`}
                        title={item.label}
                      >
                        {item.icon}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeMenuStyle === 'pendulum-dials' && (
                <div className="relative z-20 flex justify-between items-center px-0.5 pt-0.5">
                  {menuItems.slice(0, 4).map((item, idx) => {
                    const isSelected = selectedMenuIdx === idx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleIconClick(idx, item.id)}
                        className={`w-6.5 h-6.5 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#0f172a] text-amber-300 border-amber-300 scale-110 shadow-md ring-1 ring-amber-400'
                            : useLightLcdText
                            ? 'bg-black/35 border-white/40 text-white/90 hover:bg-black/55'
                            : 'bg-white/40 border-slate-900/45 text-[#0f172a] hover:bg-white/70'
                        }`}
                        title={item.label}
                      >
                        {item.icon}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeMenuStyle === 'banner-scroll' && (
                <div className={`relative z-20 flex items-center justify-between px-1.5 py-0.5 rounded-sm text-[7px] font-pixel font-bold tracking-tight ${
                  useLightLcdText
                    ? 'bg-black/45 text-sky-100 border border-white/15'
                    : 'bg-slate-900/15 text-[#0f172a] border border-slate-900/20'
                }`}>
                  <span className="truncate uppercase">
                    {pet.isDead ? 'R.I.P.' : pet.stage === 'egg' ? 'DIGITAMA' : pet.nickname?.trim() || species?.name || 'DIGIMON'}
                  </span>
                  <span className="shrink-0 flex items-center gap-1">
                    <span>{stepDisplay.toLocaleString()}</span>
                    <span className="opacity-70">STP</span>
                  </span>
                </div>
              )}

              {activeMenuStyle === 'list-strip' && (
                <div className="relative z-20 flex items-center justify-between px-1.5 py-0.5 rounded-sm bg-[#090d16]/85 border border-cyan-400/35 text-[6.5px] font-pixel text-cyan-200 tracking-wide">
                  <span className="font-bold">D-3</span>
                  <span className="truncate px-1 text-white/90 uppercase">
                    {pet.isDead ? 'MEMORIAL' : pet.stage === 'egg' ? 'EGG' : pet.nickname?.trim() || species?.name || 'PARTNER'}
                  </span>
                  <span className="text-amber-300 shrink-0">{clockLabel}</span>
                </div>
              )}

              {activeMenuStyle === 'carousel-wheel' && (
                <div className="relative z-20 flex items-center justify-between px-1.5 py-0.5 rounded-full bg-[#090d16]/82 border border-white/20 text-[6.5px] font-pixel text-white">
                  <span className="text-sky-300 font-bold">DP</span>
                  <div className="flex items-center gap-1 flex-1 mx-1.5">
                    <div className="h-1.5 flex-1 rounded-full bg-white/20 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${hpPct <= 35 ? 'bg-rose-400' : 'bg-emerald-400'}`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                    <span className="text-[6px] tabular-nums">{hpPct}%</span>
                  </div>
                  <span className="text-amber-300 shrink-0">CARD</span>
                </div>
              )}

              {/* LCD VIEW: MAIN SPRITE MOVING FREELY ACROSS DIGITAL WORLD */}
              {activeSubMenu === 'screen' && (
                <div className="relative flex-1 w-full overflow-hidden flex flex-col justify-between py-0.5 z-10">
                  
                  {/* Top LCD Telemetry Row (Brick shows classic header; sculpted models use their own top chrome) */}
                  {activeMenuStyle === 'matrix-8' && (
                  <div
                    data-lcd-light={useLightLcdText ? 'true' : 'false'}
                    className={`dv-lcd-telemetry relative z-20 flex justify-between items-center gap-1 px-1 text-[7.5px] sm:text-[8px] font-pixel font-bold select-none ${
                    useLightLcdText
                      ? 'text-sky-50 [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]'
                      : 'text-[#0d1a12]'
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
                  )}

                  {/* D-3 Link System Scrolling 3-Row Pop-Up Command List */}
                  {activeMenuStyle === 'list-strip' && isModelMenuOpen && (
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      className="absolute left-1/2 -translate-x-1/2 bottom-1 w-[86%] z-30 rounded-md bg-[#090d16]/90 border border-cyan-400/60 shadow-xl p-1 flex flex-col gap-0.5"
                    >
                      {[prevMenuIdx, selectedMenuIdx, nextMenuIdx].map((mIdx, row) => {
                        const mItem = menuItems[mIdx];
                        const isMid = row === 1;
                        return (
                          <button
                            key={`${mItem.id}-${row}`}
                            type="button"
                            onClick={() => {
                              if (isMid) {
                                handleIconClick(mIdx, mItem.id);
                              } else {
                                sound.playHardwareButton('select');
                                setSelectedMenuIdx(mIdx);
                              }
                            }}
                            className={`w-full flex items-center gap-1.5 px-1.5 py-0.5 rounded font-pixel text-[7px] transition-all cursor-pointer ${
                              isMid
                                ? 'bg-cyan-400/25 text-amber-200 border border-cyan-300/70 font-bold'
                                : 'text-slate-300/80 hover:text-white opacity-75'
                            }`}
                          >
                            <span className="w-2 text-[6px]">{isMid ? '▶' : ''}</span>
                            <span className="scale-75 shrink-0">{mItem.icon}</span>
                            <span className="truncate">{mItem.label.split(' / ')[0]}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Fridge Cold Mode Badge inside LCD */}
                  {pet.isFrozen && (
                    <div className="absolute top-4 left-1/2 -translate-x-1/2 text-[8px] font-pixel px-2 py-0.5 rounded font-bold bg-sky-950/90 text-cyan-200 border border-cyan-400/70 shadow z-30 whitespace-nowrap flex items-center gap-1">
                      <span className="inline-block hud-badge-pulse">❄️</span>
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
                      <div data-urgent="true" className="absolute top-4 right-1 text-[8px] font-pixel px-1.5 py-0.5 rounded animate-pulse font-bold bg-[#dc2626] text-white border border-rose-300 shadow z-30">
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

                  {/* Center spacer (entities render in the full-screen 2.5D depth stage layer above) */}
                  <div className="relative flex-1 w-full pointer-events-none" />

                  {/* Bottom LCD Telemetry Row */}
                  <div
                    data-lcd-light={useLightLcdText ? 'true' : 'false'}
                    className={`dv-lcd-telemetry relative z-20 flex justify-between items-center px-1 text-[7px] font-pixel font-bold select-none ${
                    useLightLcdText
                      ? 'text-emerald-50 [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]'
                      : 'text-[#0d1a12]'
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
                            pet.isSick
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
                    : selectedFood === 'berry'
                    ? 'BERRY'
                    : selectedFood === 'carrot'
                    ? 'CARROT'
                    : selectedFood === 'broccoli'
                    ? 'BROCC'
                    : selectedFood === 'banana'
                    ? 'BANANA'
                    : selectedFood === 'melon'
                    ? 'MELON'
                    : 'FISH';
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
                        {selectedFood === 'carrot' && <PixelCarrotIcon className="w-5 h-5" />}
                        {selectedFood === 'broccoli' && <PixelBroccoliIcon className="w-5 h-5" />}
                        {selectedFood === 'banana' && <PixelBananaIcon className="w-5 h-5" />}
                        {selectedFood === 'melon' && <PixelMelonIcon className="w-5 h-5" />}
                        {selectedFood === 'fish' && <PixelFishIcon className="w-5 h-5" />}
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
                      data-urgent={refusedFood ? 'true' : undefined}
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

              {/* BOTTOM MODEL-AUTHENTIC LCD MENU BAR */}
              {activeMenuStyle === 'matrix-8' && (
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
                            : iconToneClass
                        }`}
                        title={item.label}
                      >
                        {item.icon}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeMenuStyle === 'pendulum-dials' && (
                <div className="relative z-20 flex justify-between items-center px-0.5 pb-0.5">
                  {menuItems.slice(4).map((item, idx) => {
                    const actualIdx = idx + 4;
                    const isSelected = selectedMenuIdx === actualIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleIconClick(actualIdx, item.id)}
                        className={`w-6.5 h-6.5 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#0f172a] text-amber-300 border-amber-300 scale-110 shadow-md ring-1 ring-amber-400'
                            : useLightLcdText
                            ? 'bg-black/35 border-white/40 text-white/90 hover:bg-black/55'
                            : 'bg-white/40 border-slate-900/45 text-[#0f172a] hover:bg-white/70'
                        }`}
                        title={item.label}
                      >
                        {item.icon}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeMenuStyle === 'banner-scroll' && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="relative z-20 flex items-center justify-between gap-1 px-1 pb-0.5"
                >
                  {isModelMenuOpen ? (
                    <div className="w-full flex items-center justify-between rounded bg-[#090d16]/88 border border-amber-300/60 px-1 py-0.5 shadow-md">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playHardwareButton('select');
                          setSelectedMenuIdx(prevMenuIdx);
                        }}
                        className="px-1 text-[8px] font-pixel text-amber-200 hover:text-white cursor-pointer"
                        aria-label="Previous command"
                      >
                        ◀
                      </button>
                      <button
                        type="button"
                        onClick={() => handleIconClick(selectedMenuIdx, menuItems[selectedMenuIdx].id)}
                        className="flex items-center gap-1 text-[7.5px] font-pixel font-bold text-amber-300 hover:text-white cursor-pointer truncate"
                      >
                        <span className="scale-90 shrink-0">{menuItems[selectedMenuIdx].icon}</span>
                        <span className="truncate">{menuItems[selectedMenuIdx].label.split(' / ')[0]}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playHardwareButton('select');
                          setSelectedMenuIdx(nextMenuIdx);
                        }}
                        className="px-1 text-[8px] font-pixel text-amber-200 hover:text-white cursor-pointer"
                        aria-label="Next command"
                      >
                        ▶
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playHardwareButton('select');
                        setIsModelMenuOpen(true);
                      }}
                      className="mx-auto px-2.5 py-0.5 rounded-full bg-[#090d16]/75 border border-white/25 font-pixel text-[6.5px] text-white/90 cursor-pointer hover:bg-[#090d16]/90"
                    >
                      [A] COMMAND
                    </button>
                  )}
                </div>
              )}

              {activeMenuStyle === 'list-strip' && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="relative z-20 flex items-center justify-center pb-0.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      sound.playHardwareButton('select');
                      setIsModelMenuOpen((prev) => !prev);
                    }}
                    className={`px-2.5 py-0.5 rounded-full font-pixel text-[6.5px] border transition-all cursor-pointer ${
                      isModelMenuOpen
                        ? 'bg-cyan-500/30 border-cyan-300 text-cyan-100'
                        : 'bg-[#090d16]/78 border-white/25 text-white/90 hover:border-cyan-300/70'
                    }`}
                  >
                    {isModelMenuOpen ? '[C] CLOSE LIST' : '[A] MENU LIST'}
                  </button>
                </div>
              )}

              {activeMenuStyle === 'carousel-wheel' && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="relative z-20 flex items-center justify-center pb-0.5"
                >
                  {isModelMenuOpen ? (
                    <div className="w-full flex items-center justify-between gap-1 px-1">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playHardwareButton('select');
                          setSelectedMenuIdx(prevMenuIdx);
                        }}
                        className="w-6 h-6 rounded-full bg-[#090d16]/55 border border-white/25 text-white/65 flex items-center justify-center scale-90 hover:opacity-100 cursor-pointer"
                        title={menuItems[prevMenuIdx].label}
                      >
                        <span className="scale-75">{menuItems[prevMenuIdx].icon}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleIconClick(selectedMenuIdx, menuItems[selectedMenuIdx].id)}
                        className="flex-1 flex items-center justify-center gap-1 px-2 py-0.5 rounded-full bg-[#090d16]/90 border-2 border-amber-300 text-amber-300 font-pixel text-[6.5px] font-bold shadow-md cursor-pointer"
                        title={menuItems[selectedMenuIdx].label}
                      >
                        <span className="scale-85 shrink-0">{menuItems[selectedMenuIdx].icon}</span>
                        <span className="truncate">{menuItems[selectedMenuIdx].label.split(' / ')[0]}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playHardwareButton('select');
                          setSelectedMenuIdx(nextMenuIdx);
                        }}
                        className="w-6 h-6 rounded-full bg-[#090d16]/55 border border-white/25 text-white/65 flex items-center justify-center scale-90 hover:opacity-100 cursor-pointer"
                        title={menuItems[nextMenuIdx].label}
                      >
                        <span className="scale-75">{menuItems[nextMenuIdx].icon}</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playHardwareButton('select');
                        setIsModelMenuOpen(true);
                      }}
                      className="px-2.5 py-0.5 rounded-full bg-[#090d16]/78 border border-sky-300/45 font-pixel text-[6.5px] text-sky-200 cursor-pointer"
                    >
                      [A] WHEEL
                    </button>
                  )}
                </div>
              )}

            </div>
              );
            })()}

          </div>

          {/* RIGHT CHASSIS: MOLDED CIRCULAR WELLS & 3 BLANK DOMED BUTTONS (Exact Reference Layout) */}
          {isBrickModel && (
          <div className="relative z-10 shrink-0 flex flex-col items-center justify-center gap-3.5 h-[220px] pl-1 pr-2">

            {/* BUTTON A: Select (blank smooth domed cap) */}
            <div className="flex flex-col items-center">
              <div className="relative w-12 h-12 rounded-full border-2 border-black/60 bg-black/35 flex items-center justify-center shadow-[inset_0_3px_7px_rgba(0,0,0,0.82),0_1.5px_0_rgba(255,255,255,0.22)]">
                <AnimatePresence>
                  {hwBtnPulse?.btn === 'A' && (
                    <motion.span
                      key={`ripple-A-${hwBtnPulse.nonce}`}
                      initial={{ scale: 0.72, opacity: 0.85 }}
                      animate={{ scale: 1.48, opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.32, ease: 'easeOut' }}
                      className="pointer-events-none absolute inset-0 rounded-full border-2 border-amber-300/90"
                    />
                  )}
                </AnimatePresence>
                <motion.button
                  type="button"
                  aria-label="Button A: Select Icon"
                  onClick={handleNextMenu}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{
                    y: 3,
                    scale: 0.92,
                    boxShadow: `0 0 0 ${currentShell.btnShadow}, 0 1px 2px rgba(0,0,0,0.55), inset 0 2px 4px rgba(0,0,0,0.35)`,
                  }}
                  transition={{ type: 'spring', stiffness: 760, damping: 24, mass: 0.5 }}
                  style={{
                    boxShadow: `0 3px 0 ${currentShell.btnShadow}, 0 5px 8px rgba(0,0,0,0.58), inset 0 2px 3px rgba(255,255,255,0.42)`,
                  }}
                  className={`dv-hw-btn relative overflow-hidden w-9 h-9 rounded-full ${currentShell.btnBg} border-2 ${currentShell.btnBorder} cursor-pointer`}
                  title="Button A: Select Icon"
                >
                  <span className="pointer-events-none absolute inset-x-1.5 top-1 h-2.5 rounded-full bg-white/28 blur-[0.6px]" />
                </motion.button>
              </div>
            </div>

            {/* BUTTON B: Confirm (blank smooth domed cap) */}
            <div className="relative flex flex-col items-center">
              <div className="relative w-12 h-12 rounded-full border-2 border-black/60 bg-black/35 flex items-center justify-center shadow-[inset_0_3px_7px_rgba(0,0,0,0.82),0_1.5px_0_rgba(255,255,255,0.22)]">
                <AnimatePresence>
                  {hwBtnPulse?.btn === 'B' && (
                    <motion.span
                      key={`ripple-B-${hwBtnPulse.nonce}`}
                      initial={{ scale: 0.72, opacity: 0.9 }}
                      animate={{ scale: 1.56, opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.34, ease: 'easeOut' }}
                      className="pointer-events-none absolute inset-0 rounded-full border-2 border-cyan-300/90"
                    />
                  )}
                </AnimatePresence>
                <motion.button
                  type="button"
                  aria-label="Button B: Confirm"
                  onPointerDown={startHoldBPeek}
                  onPointerUp={() => {
                    const wasPeek = holdBTriggeredRef.current;
                    cancelHoldBPeek();
                    holdBTriggeredRef.current = false;
                    if (wasPeek) return;
                    handleSelectMenu();
                  }}
                  onPointerLeave={cancelHoldBPeek}
                  onPointerCancel={cancelHoldBPeek}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{
                    y: 3,
                    scale: 0.91,
                    boxShadow: `0 0 0 ${currentShell.btnShadow}, 0 1px 2px rgba(0,0,0,0.55), inset 0 2px 4px rgba(0,0,0,0.35)`,
                  }}
                  transition={{ type: 'spring', stiffness: 760, damping: 24, mass: 0.5 }}
                  style={{
                    boxShadow: `0 3px 0 ${currentShell.btnShadow}, 0 5px 8px rgba(0,0,0,0.58), inset 0 2px 3px rgba(255,255,255,0.42)`,
                  }}
                  className={`dv-hw-btn relative overflow-hidden w-9 h-9 rounded-full ${currentShell.btnBg} border-2 ${currentShell.btnBorder} cursor-pointer`}
                  title="Button B: Confirm (Hold for Bond peek)"
                >
                  <span className="pointer-events-none absolute inset-x-1.5 top-1 h-2.5 rounded-full bg-white/28 blur-[0.6px]" />
                </motion.button>
              </div>
              {/* RESET PINHOLE: Clean recessed dark hole between B and C, slightly left (matches reference) */}
              <motion.button
                type="button"
                aria-label="Reset Digimon or Hatch New Egg"
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.84, y: 0.5 }}
                transition={{ type: 'spring', stiffness: 800, damping: 22 }}
                onClick={() => {
                  triggerHwBtnPulse('RESET');
                  sound.playHardwareButton('reset');
                  if (onResetEgg) {
                    onResetEgg();
                  } else {
                    handleCancel();
                  }
                }}
                className="dv-hw-btn absolute -bottom-3 -left-3.5 w-3.5 h-3.5 rounded-full bg-[#1a1816] border border-black/80 shadow-[inset_0_2px_3px_rgba(0,0,0,0.95),0_1px_0_rgba(255,255,255,0.2)] cursor-pointer"
                title="Reset Digimon / Hatch New Egg"
              >
                <AnimatePresence>
                  {hwBtnPulse?.btn === 'RESET' && (
                    <motion.span
                      key={`ripple-RESET-${hwBtnPulse.nonce}`}
                      initial={{ scale: 0.6, opacity: 0.9 }}
                      animate={{ scale: 2.2, opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.34, ease: 'easeOut' }}
                      className="pointer-events-none absolute inset-0 rounded-full border border-amber-400"
                    />
                  )}
                </AnimatePresence>
              </motion.button>
            </div>

            {/* BUTTON C: Cancel (blank smooth domed cap) */}
            <div className="flex flex-col items-center">
              <div className="relative w-12 h-12 rounded-full border-2 border-black/60 bg-black/35 flex items-center justify-center shadow-[inset_0_3px_7px_rgba(0,0,0,0.82),0_1.5px_0_rgba(255,255,255,0.22)]">
                <AnimatePresence>
                  {hwBtnPulse?.btn === 'C' && (
                    <motion.span
                      key={`ripple-C-${hwBtnPulse.nonce}`}
                      initial={{ scale: 0.72, opacity: 0.85 }}
                      animate={{ scale: 1.48, opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.32, ease: 'easeOut' }}
                      className="pointer-events-none absolute inset-0 rounded-full border-2 border-rose-300/90"
                    />
                  )}
                </AnimatePresence>
                <motion.button
                  type="button"
                  aria-label="Button C: Cancel"
                  onClick={handleCancel}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{
                    y: 3,
                    scale: 0.92,
                    boxShadow: `0 0 0 ${currentShell.btnShadow}, 0 1px 2px rgba(0,0,0,0.55), inset 0 2px 4px rgba(0,0,0,0.35)`,
                  }}
                  transition={{ type: 'spring', stiffness: 760, damping: 24, mass: 0.5 }}
                  style={{
                    boxShadow: `0 3px 0 ${currentShell.btnShadow}, 0 5px 8px rgba(0,0,0,0.58), inset 0 2px 3px rgba(255,255,255,0.42)`,
                  }}
                  className={`dv-hw-btn relative overflow-hidden w-9 h-9 rounded-full ${currentShell.btnBg} border-2 ${currentShell.btnBorder} cursor-pointer`}
                  title="Button C: Cancel"
                >
                  <span className="pointer-events-none absolute inset-x-1.5 top-1 h-2.5 rounded-full bg-white/28 blur-[0.6px]" />
                </motion.button>
              </div>
            </div>

          </div>
          )}

        </motion.div>

        {/* BOTTOM-RIGHT MOLDED CORNER EYELET LUG & AUTHENTIC CHROME KEYCHAIN + DANGLING CHARM */}
        {isBrickModel && (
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
                        <div className={`shrink-0 ${!isUnlocked ? 'grayscale opacity-50' : isEquipped ? 'hud-crest-pulse' : ''}`}>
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
                      {isEquipped && <span className="font-pixel text-[8px] text-amber-300 inline-block hud-badge-pulse">★</span>}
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
            <div className="-mt-0.5 group-hover:scale-110 transition-transform hud-crest-pulse">
              <PixelKeychainCharmSvg charmId={activeCharm} crestColor={egg?.crestColor} />
            </div>
          </motion.div>
        </div>
        )}

      </div>
      </div>

    </div>
  );
};
