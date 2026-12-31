import React, { useState, useEffect, useRef } from 'react';
import { useModalBack } from './ModalBackContext';
import { Capacitor } from '@capacitor/core';
import { motion, AnimatePresence, useAnimationControls } from 'motion/react';
import { PetState, DigimonSpecies, FurnitureItem, JukeboxTrackId, RoomWeatherTheme, ScrapbookCardEntry, SpriteMicroMood, VisitorGiftReward } from '../types/digimon';
import { FURNITURE_SHOP, ROOM_THEMES } from '../data/digidex';
import { getActivePartnerAura } from '../utils/companionAddons';
import { createScrapbookCardFromPet } from '../utils/tamerFeaturesEngine';
import { JUKEBOX_TRACKS, JUKEBOX_TRACK_MAP } from '../utils/jukeboxAudio';
import { DigimonSprite } from './DigimonSprite';
import {
  PixelCloud,
  PixelCradleEgg,
  PixelFurnitureSprite,
  PixelIslandPeaks,
  PixelLaserOrbIcon,
  PixelMoon,
  PixelPalmTree,
  PixelRoomCrownIcon,
  PixelRoomFlowerIcon,
  PixelRoomShellIcon,
  PixelRoomStarfishIcon,
  PixelSun,
  PixelTorchSconce,
  PixelToyBallIcon,
} from './PixelFurnitureIcons';
import { RoomAmbientKind, sound, triggerHaptic } from '../utils/audio';
import { computeTamerRankProgress, getTamerRankTier } from '../utils/tamerRank';
import { getEffectiveBattleStats } from '../data/battleTechniques';
import { getEffectivePetCurrentHp, isWithinSleepWindow } from '../utils/carePacing';
import { checkEvolutionEligibility } from '../utils/evolutionEngine';
import {
  FurnitureTapReward,
  getFurnitureTapReward,
  pickAutonomousFurnitureGoal,
  pickDropInVisitor,
  pickSpeciesHabit,
} from '../utils/livingCompanion';
import {
  FURNITURE_SYNERGY_SETS,
  canSpawnWeatherCrystal,
  getRoomFurnitureSynergies,
  getRoomWeatherSpec,
  getWeatherCrystalRewardSpec,
  normalizeRoomWeather,
} from '../utils/roomWeather';
import { ROOM_DAYTIME_THEMES, getRoomHdBackground } from '../utils/roomBackgrounds';
import {
  Home,
  X,
  Trash2,
  Check,
  Moon,
  Sun,
  CloudRain,
  Snowflake,
  Sparkles,
  Lock,
  Award,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Camera,
  Pencil,
  Download,
  ExternalLink,
  Copy,
  Share2,
  BookmarkPlus,
  Radio,
  ArrowLeft,
} from 'lucide-react';
import type { DayNightPreference } from '../utils/dayNightCycle';
import {
  RenderedPngExport,
  canvasToPngExportSync,
  revokePngExport,
  savePngExportFile,
  shareOrCopyPngExport,
  uploadPngExportForDirectDownload,
} from '../utils/digiMemories';

const WEATHER_PARTICLES = Array.from({ length: 28 }, (_, idx) => ({
  id: idx,
  left: ((idx * 17 + 7) % 94) + 3,
  delay: ((idx * 0.31) % 2.8).toFixed(2),
  duration: (2.0 + ((idx * 0.39) % 2.2)).toFixed(2),
  drift: idx % 2 === 0 ? 16 : -16,
  size: idx % 3 === 0 ? 'lg' : idx % 3 === 1 ? 'md' : 'sm',
}));

const RAIN_SPLASHES = [
  { id: 0, left: '16%', bottom: '12%', delay: '0.1s' },
  { id: 1, left: '37%', bottom: '20%', delay: '0.7s' },
  { id: 2, left: '58%', bottom: '10%', delay: '1.2s' },
  { id: 3, left: '78%', bottom: '24%', delay: '0.45s' },
  { id: 4, left: '88%', bottom: '14%', delay: '1.55s' },
];

interface RoomFurnitureDisplaySpec {
  sizeClass: string;
  shadowClass: string;
  isWallDecor?: boolean;
}

const ROOM_FURNITURE_DISPLAY: Record<string, RoomFurnitureDisplaySpec> = {
  'meat-grill': {
    sizeClass: 'w-18 h-16 sm:w-22 sm:h-20',
    shadowClass: 'w-14 sm:w-16 h-2 -mt-1 bg-black/45',
  },
  'digivice-pedestal': {
    sizeClass: 'w-14 h-20 sm:w-16 sm:h-24',
    shadowClass: 'w-10 sm:w-12 h-2 -mt-1 bg-black/40',
  },
  'colosseum-trophy': {
    sizeClass: 'w-14 h-16 sm:w-16 sm:h-18',
    shadowClass: 'w-10 sm:w-12 h-2 -mt-1 bg-black/40',
  },
  'egg-incubator': {
    sizeClass: 'w-16 h-18 sm:w-18 sm:h-22',
    shadowClass: 'w-12 sm:w-14 h-2 -mt-1 bg-black/40',
  },
  'punching-bag': {
    sizeClass: 'w-18 h-24 sm:w-20 sm:h-28',
    shadowClass: 'w-14 sm:w-16 h-2 -mt-1 bg-black/45',
  },
  'crest-banner': {
    sizeClass: 'w-16 h-18 sm:w-18 sm:h-22',
    shadowClass: 'w-10 sm:w-12 h-1.5 mt-0.5 bg-black/25',
    isWallDecor: true,
  },
  'knight-statue': {
    sizeClass: 'w-16 h-24 sm:w-20 sm:h-28',
    shadowClass: 'w-13 sm:w-16 h-2 -mt-1 bg-black/45',
  },
  'neon-arcade-cab': {
    sizeClass: 'w-16 h-22 sm:w-20 sm:h-26',
    shadowClass: 'w-13 sm:w-16 h-2 -mt-1 bg-black/45',
  },
  'sovereign-throne': {
    sizeClass: 'w-18 h-22 sm:w-22 sm:h-26',
    shadowClass: 'w-15 sm:w-18 h-2 -mt-1 bg-black/45',
  },
  'cozy-cushion': {
    sizeClass: 'w-20 h-16 sm:w-24 sm:h-20',
    shadowClass: 'w-18 sm:w-22 h-2 -mt-1 bg-black/40',
  },
};

function getRoomFurnitureDisplay(item: FurnitureItem): RoomFurnitureDisplaySpec {
  if (ROOM_FURNITURE_DISPLAY[item.id]) {
    return ROOM_FURNITURE_DISPLAY[item.id];
  }
  if (item.category === 'bed') {
    return ROOM_FURNITURE_DISPLAY['cozy-cushion'];
  }
  if (item.category === 'toy') {
    return ROOM_FURNITURE_DISPLAY['punching-bag'];
  }
  return ROOM_FURNITURE_DISPLAY['colosseum-trophy'];
}

const ROOM_FLOOR_MIN_Y = 59;
const ROOM_FLOOR_MAX_Y = 91;

function clampRoomFloorY(y: number): number {
  return Math.max(ROOM_FLOOR_MIN_Y, Math.min(ROOM_FLOOR_MAX_Y, y));
}

function getRoomDepthScale(depthY: number): number {
  const t = (clampRoomFloorY(depthY) - ROOM_FLOOR_MIN_Y) / (ROOM_FLOOR_MAX_Y - ROOM_FLOOR_MIN_Y);
  return Number((0.74 + t * 0.44).toFixed(3));
}

function getRoomDepthZIndex(y: number, isWallDecor: boolean = false): number {
  if (isWallDecor) return 16;
  return 20 + Math.round(Math.max(0, Math.min(95, y)) * 0.35);
}

interface DigiRoomProps {
  pet: PetState;
  species?: DigimonSpecies;
  isOpen: boolean;
  onClose: () => void;
  onBuyFurniture: (item: FurnitureItem) => void;
  onPlaceFurniture: (furnitureId: string, x: number, y: number) => void;
  onRemoveFurniture: (instanceId: string) => void;
  onUpdateFurniturePosition?: (instanceId: string, x: number, y: number) => void;
  onChangeTheme: (themeId: string) => void;
  weather?: RoomWeatherTheme;
  isNightTime?: boolean;
  dayNightPref?: DayNightPreference;
  onCycleDayNight?: () => void;
  onOpenTamerRank?: () => void;
  onTouchBond?: (kind: 'rub' | 'poke' | 'dangle', bondGain: number) => void;
  onVisitorGift?: (gift: VisitorGiftReward) => void;
  onFurnitureAction?: (reward: FurnitureTapReward) => void;
  onClaimWeatherCrystal?: () => void;
  onSaveScrapbookCard?: (card: ScrapbookCardEntry) => void;
  onSelectJukeboxTrack?: (trackId: JukeboxTrackId | null) => void;
}

const ThemeBackdropDecor: React.FC<{ themeId: string }> = ({ themeId }) => {
  if (themeId === 'file-island') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
        {/* Crisp Pixel Sun & Drifting Pixel Clouds */}
        <div className="absolute top-4 left-7 opacity-95 drop-shadow-[0_0_16px_rgba(253,224,71,0.55)]">
          <PixelSun className="w-12 h-12 sm:w-14 sm:h-14" />
        </div>
        <div className="room-slow-drift absolute top-6 left-28 opacity-90">
          <PixelCloud className="w-16 h-6" />
        </div>
        <div className="room-slow-drift absolute top-10 right-16 opacity-80" style={{ animationDelay: '-3.5s' }}>
          <PixelCloud className="w-20 h-7" />
        </div>

        {/* Pixel File Island Peaks (Mt. Infinity) */}
        <div className="absolute bottom-[45%] inset-x-0 opacity-85">
          <PixelIslandPeaks className="w-full h-14 sm:h-16" />
        </div>

        {/* Digital Ocean Band & Crisp Pixel Surf */}
        <div className="absolute bottom-[44%] inset-x-0 h-11 bg-gradient-to-b from-cyan-500/85 via-sky-500/80 to-teal-400/80 border-t-2 border-sky-200/50 overflow-hidden">
          <div className="room-wave-slide absolute top-2 left-4 right-4 flex justify-between opacity-80">
            <span className="w-12 h-1 bg-white/75" />
            <span className="w-16 h-1 bg-cyan-100/80" />
            <span className="w-10 h-1 bg-white/75" />
            <span className="w-14 h-1 bg-cyan-100/80" />
          </div>
          <div className="room-wave-slide absolute bottom-1.5 left-0 right-0 flex justify-around opacity-90" style={{ animationDelay: '-2s' }}>
            <span className="w-16 h-1.5 bg-white/85" />
            <span className="w-20 h-1.5 bg-white/80" />
            <span className="w-14 h-1.5 bg-white/85" />
          </div>
        </div>

        {/* Left & Right Swaying Pixel Palm Trees */}
        <div className="room-gentle-sway absolute bottom-[43%] left-2 drop-shadow-md">
          <PixelPalmTree className="w-20 h-24 sm:w-24 sm:h-28" />
        </div>
        <div className="room-gentle-sway absolute bottom-[43%] right-2 drop-shadow-md" style={{ animationDelay: '-2.2s' }}>
          <PixelPalmTree flipped className="w-20 h-24 sm:w-24 sm:h-28" />
        </div>

        {/* Pixel Beach Starfish & Seashell Details on Shore */}
        <div className="absolute bottom-[18%] left-[15%] opacity-90">
          <PixelRoomShellIcon className="w-5 h-3.5" />
        </div>
        <div className="absolute bottom-[12%] right-[18%] opacity-90">
          <PixelRoomStarfishIcon className="w-4 h-4" />
        </div>
      </div>
    );
  }

  if (themeId === 'starlit-island') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
        {/* Night Pixel Peaks & Moon Halo */}
        <div className="absolute top-6 right-10 w-24 h-24 rounded-full bg-indigo-400/15 blur-xl" />
        <div className="absolute bottom-[45%] inset-x-0 opacity-85">
          <PixelIslandPeaks dark className="w-full h-14 sm:h-16" />
        </div>

        {/* Nocturnal Digital Ocean with Moonlight Reflection */}
        <div className="absolute bottom-[44%] inset-x-0 h-11 bg-gradient-to-b from-blue-950/90 via-indigo-950/90 to-slate-900/90 border-t border-indigo-400/30 overflow-hidden">
          <div className="absolute right-12 top-1 w-14 h-9 bg-gradient-to-b from-amber-100/35 to-transparent blur-[2px]" />
          <div className="room-wave-slide absolute top-3 right-10 flex flex-col gap-1.5 items-center opacity-75">
            <span className="w-12 h-0.5 bg-amber-100/75" />
            <span className="w-8 h-0.5 bg-sky-200/65" />
            <span className="w-16 h-0.5 bg-cyan-300/50" />
          </div>
          <div className="room-wave-slide absolute bottom-1 inset-x-4 flex justify-between opacity-70">
            <span className="w-16 h-1 bg-cyan-400/45" />
            <span className="w-20 h-1 bg-sky-300/40" />
            <span className="w-14 h-1 bg-cyan-400/45" />
          </div>
        </div>

        {/* Pixel Silhouette Night Palm Trees */}
        <div className="room-gentle-sway absolute bottom-[43%] left-2 opacity-90">
          <PixelPalmTree silhouette className="w-20 h-24 sm:w-24 sm:h-28" />
        </div>
        <div className="room-gentle-sway absolute bottom-[43%] right-3 opacity-80" style={{ animationDelay: '-1.8s' }}>
          <PixelPalmTree silhouette flipped className="w-16 h-20 sm:w-20 sm:h-24" />
        </div>
        <div className="absolute bottom-[16%] right-[22%] w-2 h-2 bg-cyan-300/60" />
        <div className="absolute bottom-[24%] left-[24%] w-1.5 h-1.5 bg-indigo-300/60" />
      </div>
    );
  }

  if (themeId === 'cyber-matrix') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
        {/* Cyber Grid Wall & Perspective Matrix Floor */}
        <div className="absolute inset-x-0 top-0 h-[55%] bg-[linear-gradient(to_right,rgba(16,185,129,0.1)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,185,129,0.1)_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="absolute inset-x-0 bottom-0 h-[45%] bg-[linear-gradient(to_right,rgba(52,211,153,0.16)_1px,transparent_1px),linear-gradient(to_bottom,rgba(52,211,153,0.18)_1px,transparent_1px)] [background-size:28px_18px]" />

        {/* Server Monolith Skyline at Horizon */}
        <div className="absolute bottom-[45%] inset-x-0 flex items-end justify-between px-4 opacity-75">
          {[16, 26, 12, 22, 14, 28, 18, 24].map((h, i) => (
            <div
              key={i}
              style={{ height: `${h * 3}px` }}
              className="w-7 sm:w-9 bg-slate-950/90 border-x border-t border-emerald-500/40 rounded-t-sm flex flex-col justify-evenly px-1.5"
            >
              <span className="h-0.5 bg-emerald-400/70 rounded" />
              <span className="h-0.5 bg-cyan-400/55 rounded" />
              <span className="h-0.5 bg-emerald-400/45 rounded" />
            </div>
          ))}
        </div>

        {/* Central Holo-Core Ring */}
        <div className="room-float-bob absolute top-10 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full border border-emerald-400/40 flex items-center justify-center shadow-[0_0_24px_rgba(16,185,129,0.22)]">
          <div className="w-14 h-14 rotate-45 border border-cyan-400/45" />
        </div>
      </div>
    );
  }

  if (themeId === 'primary-village') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
        {/* Sunny File Island sky rays & clouds */}
        <div className="absolute -top-6 left-1/3 w-36 h-44 bg-gradient-to-b from-amber-100/30 to-transparent rotate-12" />
        <div className="room-slow-drift absolute top-4 left-12 opacity-85">
          <PixelCloud className="w-16 h-6" />
        </div>
        <div className="room-slow-drift absolute top-7 right-12 opacity-80" style={{ animationDelay: '-3s' }}>
          <PixelCloud className="w-18 h-6" />
        </div>
        <div className="absolute bottom-[45%] inset-x-0 opacity-50">
          <PixelIslandPeaks className="w-full h-14" />
        </div>

        {/* File City skyline silhouettes (Tool Shop, Item Bank, Jijimon's House, Restaurant) */}
        <div className="absolute bottom-[45%] inset-x-2 flex items-end justify-between gap-2 opacity-90">
          {/* Red Tool Shop */}
          <div className="w-16 h-12 bg-red-700 border-2 border-stone-900 rounded-t-md flex flex-col items-center justify-end pb-1">
            <div className="w-6 h-5 bg-stone-950 rounded-t-sm" />
          </div>
          {/* Black Item Bank */}
          <div className="w-14 h-12 bg-stone-900 border-2 border-stone-700 flex flex-col items-center justify-between py-1">
            <span className="font-pixel text-[5px] text-amber-400">BANK</span>
            <div className="w-5 h-4 bg-black" />
          </div>
          {/* Jijimon's House */}
          <div className="w-20 flex flex-col items-center">
            <div className="w-0 h-0 border-l-[40px] border-r-[40px] border-b-[18px] border-l-transparent border-r-transparent border-b-red-800" />
            <div className="w-16 h-9 bg-amber-200 border-2 border-amber-900 flex items-end justify-center">
              <div className="w-6 h-5 bg-stone-950 rounded-t-full" />
            </div>
          </div>
          {/* Green Restaurant */}
          <div className="w-20 h-11 bg-emerald-600 border-2 border-emerald-950 flex flex-col items-center justify-between py-1">
            <span className="font-pixel text-[5px] text-emerald-100">DINER</span>
            <div className="w-8 h-3 bg-slate-300 border border-slate-700" />
          </div>
        </div>

        {/* Subtle circuit-board plaza lines & manhole cover */}
        <div
          className="absolute bottom-0 inset-x-0 h-[45%] opacity-25"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent, transparent 22px, rgba(226,232,240,0.45) 22px, rgba(226,232,240,0.45) 24px), repeating-linear-gradient(0deg, transparent, transparent 26px, rgba(226,232,240,0.3) 26px, rgba(226,232,240,0.3) 28px)',
          }}
        />
        <div className="absolute bottom-[10%] left-[60%] w-12 h-4 rounded-full bg-stone-700/80 border border-stone-900" />
      </div>
    );
  }

  if (themeId === 'colosseum-arena') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
        {/* Sweeping Stadium Floodlight Cones */}
        <div className="absolute -top-8 left-[10%] w-28 h-52 bg-gradient-to-b from-cyan-300/20 via-sky-200/8 to-transparent rotate-[18deg] blur-sm" />
        <div className="absolute -top-8 right-[10%] w-28 h-52 bg-gradient-to-b from-amber-300/20 via-amber-200/8 to-transparent -rotate-[18deg] blur-sm" />

        {/* Championship Banners */}
        <div className="absolute top-0 left-5 w-8 h-24 bg-gradient-to-b from-indigo-600/65 to-indigo-900/20 border-x border-amber-300/35 [clip-path:polygon(0_0,100%_0,100%_82%,50%_100%,0_82%)]" />
        <div className="absolute top-0 right-5 w-8 h-24 bg-gradient-to-b from-rose-600/65 to-rose-900/20 border-x border-amber-300/35 [clip-path:polygon(0_0,100%_0,100%_82%,50%_100%,0_82%)]" />

        {/* Tiered Stadium Bleachers */}
        <div className="absolute bottom-[45%] inset-x-0 h-16 flex flex-col justify-end opacity-65">
          <div className="h-4 mx-6 bg-slate-900/80 border-t border-indigo-400/25 rounded-t-lg" />
          <div className="h-5 mx-2 bg-slate-900/90 border-t border-indigo-400/35" />
          <div className="h-5 bg-slate-950/90 border-t border-cyan-400/35" />
        </div>

        {/* Illuminated Arena Battle Ring on Floor */}
        <div className="absolute bottom-[12%] left-1/2 -translate-x-1/2 w-[78%] h-20 rounded-full border-2 border-indigo-400/40 bg-indigo-500/5 shadow-[inset_0_0_24px_rgba(99,102,241,0.18)]" />
        <div className="absolute bottom-[17%] left-1/2 -translate-x-1/2 w-[48%] h-12 rounded-full border border-amber-300/30" />
      </div>
    );
  }

  if (themeId === 'ancient-temple') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
        {/* Diagonal Jungle Sunbeams */}
        <div className="absolute -top-6 left-1/4 w-28 h-full bg-gradient-to-b from-amber-200/25 via-amber-100/8 to-transparent -skew-x-12" />
        <div className="absolute -top-6 right-1/3 w-20 h-full bg-gradient-to-b from-emerald-200/15 via-amber-100/5 to-transparent -skew-x-12" />

        {/* Central Ancient Digi-Arch & Pedestal */}
        <div className="absolute bottom-[45%] left-1/2 -translate-x-1/2 w-40 h-28 border-t-8 border-x-8 border-stone-700/65 rounded-t-full flex items-center justify-center">
          <div className="w-12 h-12 rounded-full border-2 border-cyan-300/40 bg-cyan-400/10 flex items-center justify-center shadow-[0_0_16px_rgba(34,211,238,0.25)]">
            <span className="font-pixel text-[10px] text-cyan-200/65">◈</span>
          </div>
        </div>

        {/* Carved Stone Pillars with Glowing Digi-Code Runes */}
        <div className="absolute top-0 left-5 w-9 h-[56%] bg-stone-700/65 border-x border-emerald-400/30 flex flex-col items-center justify-center gap-3">
          <span className="w-3 h-3 rotate-45 border border-cyan-300/65 bg-cyan-400/20" />
          <span className="w-3 h-3 rounded-full border border-emerald-300/65 bg-emerald-400/20" />
          <span className="w-3 h-3 rotate-45 border border-cyan-300/65 bg-cyan-400/20" />
        </div>
        <div className="absolute top-0 right-5 w-9 h-[56%] bg-stone-700/65 border-x border-emerald-400/30 flex flex-col items-center justify-center gap-3">
          <span className="w-3 h-3 rotate-45 border border-cyan-300/65 bg-cyan-400/20" />
          <span className="w-3 h-3 rounded-full border border-emerald-300/65 bg-emerald-400/20" />
          <span className="w-3 h-3 rotate-45 border border-cyan-300/65 bg-cyan-400/20" />
        </div>

        {/* Hanging Jungle Vines */}
        <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute top-0 inset-x-0 w-full h-14 opacity-75">
          <path d="M0,0 Q35,38 75,18 Q115,44 165,12" stroke="#15803d" strokeWidth="4" fill="none" />
          <path d="M235,8 Q285,42 325,18 Q365,36 400,10" stroke="#166534" strokeWidth="4" fill="none" />
          <circle cx="52" cy="26" r="5" fill="#22c55e" />
          <circle cx="122" cy="30" r="5" fill="#16a34a" />
          <circle cx="290" cy="28" r="5" fill="#22c55e" />
          <circle cx="355" cy="22" r="5" fill="#16a34a" />
        </svg>

        {/* Mossy Flagstone Floor Seams */}
        <div className="absolute inset-x-0 bottom-0 h-[45%] bg-[linear-gradient(to_right,rgba(16,185,129,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.22)_1px,transparent_1px)] [background-size:48px_24px]" />
      </div>
    );
  }

  if (themeId === 'neon-arcade') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
        {/* Synth-Wave Horizon Grid & Retro Sunset */}
        <div className="absolute inset-x-0 top-0 h-[55%] bg-[linear-gradient(to_right,rgba(34,211,238,0.09)_1px,transparent_1px),linear-gradient(to_bottom,rgba(232,121,249,0.09)_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="absolute bottom-[45%] left-1/2 -translate-x-1/2 w-32 h-16 rounded-t-full bg-gradient-to-b from-amber-400/65 via-fuchsia-500/55 to-purple-700/45 overflow-hidden shadow-[0_0_24px_rgba(232,121,249,0.45)]">
          <div className="mt-4 h-1 bg-slate-950/70" />
          <div className="mt-2 h-1.5 bg-slate-950/70" />
          <div className="mt-2 h-2 bg-slate-950/70" />
        </div>

        {/* Neon Dojo Header Bar */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-56 h-1.5 rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-cyan-400 opacity-85 shadow-[0_0_16px_rgba(232,121,249,0.85)]" />

        {/* Arcade Cabinet & Dojo Holo-Screen Silhouettes */}
        <div className="absolute bottom-[45%] left-5 w-11 h-24 bg-slate-950/85 border border-cyan-400/50 rounded-t-md p-1 flex flex-col gap-1">
          <div className="h-8 bg-cyan-500/25 border border-cyan-300/60 rounded-xs" />
          <div className="h-1 bg-fuchsia-400/70 rounded" />
        </div>
        <div className="absolute bottom-[45%] right-5 w-11 h-24 bg-slate-950/85 border border-fuchsia-400/50 rounded-t-md p-1 flex flex-col gap-1">
          <div className="h-8 bg-fuchsia-500/25 border border-fuchsia-300/60 rounded-xs" />
          <div className="h-1 bg-cyan-400/70 rounded" />
        </div>

        {/* Neon Synth Floor Grid */}
        <div className="absolute inset-x-0 bottom-0 h-[45%] bg-[linear-gradient(to_right,rgba(232,121,249,0.18)_1px,transparent_1px),linear-gradient(to_bottom,rgba(34,211,238,0.16)_1px,transparent_1px)] [background-size:30px_16px]" />
      </div>
    );
  }

  if (themeId === 'celestial-sky') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
        {/* Sacred Sun Ring & Prismatic Sky Beams */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-32 h-32 rounded-full border-2 border-amber-200/60 shadow-[0_0_32px_rgba(253,224,71,0.4)] flex items-center justify-center">
          <div className="w-22 h-22 rounded-full border border-white/50" />
        </div>
        <div className="absolute top-0 left-1/3 w-24 h-full bg-gradient-to-b from-white/25 via-amber-100/10 to-transparent rotate-12" />

        {/* Marble Sky-Citadel Pillars */}
        <div className="absolute bottom-[45%] left-6 w-7 h-28 bg-gradient-to-b from-white/65 to-amber-100/45 border-x border-amber-200/70 rounded-t-sm" />
        <div className="absolute bottom-[45%] right-6 w-7 h-28 bg-gradient-to-b from-white/65 to-amber-100/45 border-x border-amber-200/70 rounded-t-sm" />

        {/* Billowing Pixel Horizon Clouds */}
        <div className="room-slow-drift absolute bottom-[43%] left-0 right-0 flex justify-around items-end opacity-90">
          <PixelCloud className="w-20 h-7" />
          <PixelCloud className="w-24 h-8" />
          <PixelCloud className="w-20 h-7" />
        </div>
        <div className="room-slow-drift absolute top-7 left-10 opacity-75">
          <PixelCloud className="w-16 h-6" />
        </div>
        <div className="room-slow-drift absolute top-11 right-12 opacity-75" style={{ animationDelay: '-4s' }}>
          <PixelCloud className="w-18 h-6" />
        </div>
      </div>
    );
  }

  if (themeId === 'sovereign-throne') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
        {/* Molten Gold Gothic Arch & Pixel Sovereign Crest */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-52 h-[56%] border-x-2 border-amber-400/45 bg-gradient-to-b from-amber-500/15 to-transparent rounded-t-full" />
        <div className="absolute top-6 left-1/2 -translate-x-1/2 flex flex-col items-center opacity-85">
          <PixelRoomCrownIcon className="w-9 h-5 drop-shadow-[0_0_10px_rgba(251,191,36,0.55)]" />
          <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-amber-400/75 to-transparent mt-1" />
        </div>

        {/* Crimson Royal Banners & Pixel Torch Wall Sconces */}
        <div className="absolute top-0 left-6 w-9 h-28 bg-gradient-to-b from-rose-700/80 to-rose-950/60 border-x border-amber-400/55 [clip-path:polygon(0_0,100%_0,100%_85%,50%_100%,0_85%)] flex justify-center pt-4">
          <span className="w-2 h-2 rotate-45 bg-amber-300/80" />
        </div>
        <div className="absolute top-0 right-6 w-9 h-28 bg-gradient-to-b from-rose-700/80 to-rose-950/60 border-x border-amber-400/55 [clip-path:polygon(0_0,100%_0,100%_85%,50%_100%,0_85%)] flex justify-center pt-4">
          <span className="w-2 h-2 rotate-45 bg-amber-300/80" />
        </div>
        <div className="absolute bottom-[49%] left-18 drop-shadow-[0_0_12px_rgba(251,191,36,0.85)] animate-pulse">
          <PixelTorchSconce className="w-6 h-8" />
        </div>
        <div className="absolute bottom-[49%] right-18 drop-shadow-[0_0_12px_rgba(251,191,36,0.85)] animate-pulse">
          <PixelTorchSconce className="w-6 h-8" />
        </div>

        {/* Imperial Red & Gold Throne Carpet */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-36 h-[45%] bg-gradient-to-b from-rose-800/70 to-rose-950/85 border-x-2 border-amber-400/55" />
      </div>
    );
  }

  if (themeId === 'infinity-nexus') {
    return (
      <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
        {/* Cosmic Nebula & Rotating Astral Digi-Code Rings */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_32%,rgba(192,132,252,0.3),transparent_62%)]" />
        <div className="absolute top-8 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full border border-fuchsia-400/40 animate-pulse flex items-center justify-center">
          <div className="w-28 h-28 rounded-full border border-cyan-400/45 rotate-45" />
        </div>

        {/* Floating Crystal Data Monoliths */}
        <div className="room-float-bob absolute bottom-[48%] left-10 w-6 h-14 bg-gradient-to-b from-cyan-300/55 to-fuchsia-500/40 border border-cyan-200/60 [clip-path:polygon(50%_0,100%_25%,85%_100%,15%_100%,0_25%)]" />
        <div className="room-float-bob absolute bottom-[50%] right-10 w-7 h-16 bg-gradient-to-b from-fuchsia-300/55 to-indigo-500/40 border border-fuchsia-200/60 [clip-path:polygon(50%_0,100%_25%,85%_100%,15%_100%,0_25%)]" style={{ animationDelay: '-1.8s' }} />

        {/* Astral Horizon Starlight Grid */}
        <div className="absolute inset-x-0 bottom-0 h-[45%] bg-[linear-gradient(to_right,rgba(192,132,252,0.16)_1px,transparent_1px),linear-gradient(to_bottom,rgba(56,189,248,0.14)_1px,transparent_1px)] [background-size:32px_18px]" />
      </div>
    );
  }

  return null;
};

const RoomThemeStageLayer: React.FC<{
  theme: (typeof ROOM_THEMES)[number];
  className?: string;
}> = ({ theme, className = '' }) => {
  const hdBg = getRoomHdBackground(theme.id);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [theme.id]);

  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}>
      {/* Fallback Gradient Layer */}
      <div className={`absolute inset-0 bg-gradient-to-b ${theme.skyColor} opacity-95`} />
      <div
        className={`absolute bottom-0 left-0 right-0 h-[45%] bg-gradient-to-t ${theme.floorColor} border-t-2 border-black/20 shadow-inner`}
      />

      {hdBg && !imgFailed ? (
        <>
          <img
            src={hdBg}
            alt={theme.name}
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-bottom select-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10" />
        </>
      ) : (
        <ThemeBackdropDecor themeId={theme.id} />
      )}
    </div>
  );
};

export const DigiRoom: React.FC<DigiRoomProps> = ({
  pet,
  species,
  isOpen,
  onClose,
  onBuyFurniture,
  onPlaceFurniture,
  onRemoveFurniture,
  onUpdateFurniturePosition,
  onChangeTheme,
  weather,
  isNightTime = false,
  dayNightPref = 'auto',
  onCycleDayNight,
  onOpenTamerRank,
  onTouchBond,
  onVisitorGift,
  onFurnitureAction,
  onClaimWeatherCrystal,
  onSaveScrapbookCard,
  onSelectJukeboxTrack,
}) => {
  const goBack = useModalBack();
  const [activeTab, setActiveTab] = useState<'room' | 'shop' | 'themes'>('room');
  const [jukeboxDrawerOpen, setJukeboxDrawerOpen] = useState<boolean>(false);
  const [interactMsg, setInteractMsg] = useState<string | null>(null);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [isEditRoomMode, setIsEditRoomMode] = useState<boolean>(false);
  const [outgoingThemeId, setOutgoingThemeId] = useState<string | null>(null);
  const [themeTransitionEpoch, setThemeTransitionEpoch] = useState<number>(0);
  const prevThemeIdRef = useRef<string>(pet.activeRoomTheme);
  const lastViewedThemeRef = useRef<string>(pet.activeRoomTheme);

  const [digimonPos, setDigimonPos] = useState<number>(45);
  const [digimonDepthY, setDigimonDepthY] = useState<number>(76);
  const [digimonLiftY, setDigimonLiftY] = useState<number>(0);
  const [digimonFacing, setDigimonFacing] = useState<'left' | 'right'>('right');
  const [digimonAction, setDigimonAction] = useState<'walk' | 'idle' | 'happy' | 'sit' | 'sleep'>('idle');
  const [roomMicroMood, setRoomMicroMood] = useState<SpriteMicroMood | null>(null);
  const [roomThought, setRoomThought] = useState<string | null>(null);
  const [roomTapParticles, setRoomTapParticles] = useState<
    Array<{
      id: number;
      kind: 'heart' | 'sparkle' | 'star' | 'note' | 'zzz' | 'puff';
      startX: number;
      startY: number;
      dx: number;
      dy: number;
      rotate: number;
      color: string;
      scale: number;
      delay: number;
      duration: number;
    }>
  >([]);
  const tapBounceControls = useAnimationControls();
  const [activeFurnitureInstanceId, setActiveFurnitureInstanceId] = useState<string | null>(null);
  const [ambientMuted, setAmbientMuted] = useState<boolean>(() => sound.getAmbientMuted());
  const [roomBall, setRoomBall] = useState<{
    id: number;
    lastActiveAt: number;
    x: number;
    y: number;
    depthY: number;
    vx: number;
    vy: number;
    vDepth: number;
    rotation: number;
    dragging: boolean;
    lastKickAt: number;
  } | null>(null);
  const [isLaserMode, setIsLaserMode] = useState<boolean>(false);
  const [laserPointer, setLaserPointer] = useState<{
    active: boolean;
    xPct: number;
    yPct: number;
  }>({ active: false, xPct: 50, yPct: 72 });
  const [roomVisitor, setRoomVisitor] = useState<{
    species: DigimonSpecies;
    x: number;
    facing: 'left' | 'right';
    greeting: string;
    gift: VisitorGiftReward;
    giftClaimed: boolean;
  } | null>(null);
  const [roomSnapshotExport, setRoomSnapshotExport] = useState<RenderedPngExport | null>(null);

  const roomContainerRef = useRef<HTMLDivElement>(null);
  const roomPetElRef = useRef<HTMLDivElement>(null);
  const roomMicroTimerRef = useRef<number | null>(null);
  const roomThoughtTimerRef = useRef<number | null>(null);
  const floorWalkTimerRef = useRef<number | null>(null);
  const roomAutonomyLockRef = useRef<boolean>(false);
  const digimonPosRef = useRef<number>(45);
  digimonPosRef.current = digimonPos;
  const digimonDepthYRef = useRef<number>(76);
  digimonDepthYRef.current = digimonDepthY;
  const furnitureCooldownsRef = useRef<Record<string, number>>({});
  const roomBallRef = useRef<typeof roomBall>(null);
  roomBallRef.current = roomBall;
  const laserPointerRef = useRef(laserPointer);
  laserPointerRef.current = laserPointer;
  const ballDragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    lastClientX: number;
    lastClientY: number;
    lastTime: number;
    vxSample: number;
    vySample: number;
    vDepthSample: number;
  }>({
    active: false,
    pointerId: null,
    lastClientX: 0,
    lastClientY: 0,
    lastTime: 0,
    vxSample: 0,
    vySample: 0,
    vDepthSample: 0,
  });
  const lastToyBondAtRef = useRef<number>(0);
  const roomPokeTimesRef = useRef<number[]>([]);
  const roomLastRubRef = useRef<number>(0);
  const roomSuppressClickRef = useRef<boolean>(false);
  const roomTapParticleSeqRef = useRef<number>(0);
  const roomTapTimersRef = useRef<number[]>([]);
  const roomTapActionTimerRef = useRef<number | null>(null);
  const roomLastTapThoughtAtRef = useRef<number>(0);
  const roomLastTapBondAtRef = useRef<number>(0);
  const roomTapThoughtIdxRef = useRef<number>(0);
  const roomTapSoundFlipRef = useRef<boolean>(false);
  const roomGestureRef = useRef<{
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

  const triggerRoomMicroMood = (mood: SpriteMicroMood, durationMs: number = 2100) => {
    if (roomMicroTimerRef.current) window.clearTimeout(roomMicroTimerRef.current);
    setRoomMicroMood(mood);
    roomMicroTimerRef.current = window.setTimeout(() => {
      setRoomMicroMood(null);
      roomMicroTimerRef.current = null;
    }, durationMs);
  };

  const showRoomThought = (text: string, durationMs: number = 3200) => {
    if (roomThoughtTimerRef.current) window.clearTimeout(roomThoughtTimerRef.current);
    setRoomThought(text);
    roomThoughtTimerRef.current = window.setTimeout(() => {
      setRoomThought(null);
      roomThoughtTimerRef.current = null;
    }, durationMs);
  };

  const roomBattleStats = getEffectiveBattleStats(pet, species);
  const roomCurrentHp = getEffectivePetCurrentHp(pet, roomBattleStats.maxHp);
  const isRoomInjured = roomCurrentHp <= Math.round(roomBattleStats.maxHp * 0.45);
  const isRoomSleepy =
    !pet.lightsOff && (isWithinSleepWindow(pet.stage, new Date(), pet.hatchTrait) || pet.energy < 40);
  const roomCanEvolve = checkEvolutionEligibility(pet, species).goalsMet;
  const activeWeatherForAutonomy = normalizeRoomWeather(weather ?? pet.roomWeather);
  const furnitureSynergies = getRoomFurnitureSynergies(pet.placedFurniture);
  const weatherCrystalSpec = getWeatherCrystalRewardSpec(activeWeatherForAutonomy, isNightTime);
  const weatherCrystalReady = Boolean(onClaimWeatherCrystal && canSpawnWeatherCrystal(pet));

  useEffect(() => {
    return () => {
      if (roomMicroTimerRef.current) window.clearTimeout(roomMicroTimerRef.current);
      if (roomThoughtTimerRef.current) window.clearTimeout(roomThoughtTimerRef.current);
      if (floorWalkTimerRef.current) window.clearTimeout(floorWalkTimerRef.current);
      if (roomTapActionTimerRef.current) window.clearTimeout(roomTapActionTimerRef.current);
      roomTapTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      roomTapTimersRef.current = [];
      sound.stopRoomAmbient();
    };
  }, []);

  // Gentle cozy ambient soundscape while viewing DigiRoom (yields cleanly to active Pixel Jukebox track)
  const activeJukeboxId = pet.companionSystems?.jukeboxTrackId || null;
  useEffect(() => {
    if (!isOpen || activeTab !== 'room' || ambientMuted || sound.getMuted() || Boolean(activeJukeboxId)) {
      sound.stopRoomAmbient();
      return;
    }

    let mode: RoomAmbientKind = 'beach';
    if (activeWeatherForAutonomy === 'rainy') mode = 'rain';
    else if (activeWeatherForAutonomy === 'snowy') mode = 'snow_wind';
    else if (
      pet.activeRoomTheme === 'cyber-matrix' ||
      pet.activeRoomTheme === 'neon-arcade' ||
      pet.activeRoomTheme === 'infinity-nexus'
    ) {
      mode = 'cyber';
    } else if (pet.activeRoomTheme === 'sovereign-throne') {
      mode = 'hearth';
    } else if (isNightTime || pet.activeRoomTheme === 'starlit-island') {
      mode = 'night_crickets';
    }

    sound.startRoomAmbient(mode);
    return () => {
      sound.stopRoomAmbient();
    };
  }, [isOpen, activeTab, ambientMuted, activeWeatherForAutonomy, pet.activeRoomTheme, isNightTime, activeJukeboxId]);

  // Clear active room toys when closing DigiRoom or leaving room view
  useEffect(() => {
    if (!isOpen || activeTab !== 'room') {
      setRoomBall(null);
      setIsLaserMode(false);
      setLaserPointer((prev) => ({ ...prev, active: false }));
      roomAutonomyLockRef.current = false;
    }
  }, [isOpen, activeTab]);

  // Flickable & Kickable 2.5D Digi-Ball Physics & Chase Loop
  useEffect(() => {
    if (!roomBall || !isOpen || activeTab !== 'room') return;

    const tick = window.setInterval(() => {
      const now = Date.now();
      setRoomBall((prev) => {
        if (!prev) return null;

        let nx = prev.x;
        let ny = prev.y;
        let nDepthY = prev.depthY;
        let nvx = prev.vx;
        let nvy = prev.vy;
        let nvDepth = prev.vDepth;
        let nRot = prev.rotation;
        let lastKickAt = prev.lastKickAt;
        let lastActiveAt = prev.lastActiveAt;

        if (!prev.dragging) {
          nvy += 0.65; // gravity
          nx += nvx;
          ny += nvy;
          nDepthY += nvDepth;

          if (nDepthY < ROOM_FLOOR_MIN_Y + 1) {
            nDepthY = ROOM_FLOOR_MIN_Y + 1;
            nvDepth = Math.abs(nvDepth) * 0.72;
          } else if (nDepthY > ROOM_FLOOR_MAX_Y - 1) {
            nDepthY = ROOM_FLOOR_MAX_Y - 1;
            nvDepth = -Math.abs(nvDepth) * 0.72;
          }

          if (ny >= 0) {
            ny = 0;
            if (Math.abs(nvy) > 1.35) {
              if (Math.abs(nvy) > 2.4) {
                sound.playToyBounce();
              }
              nvy = -Math.abs(nvy) * 0.72;
            } else {
              nvy = 0;
            }
            nvx *= 0.94;
            nvDepth *= 0.92;
            if (Math.abs(nvx) < 0.04) nvx = 0;
            if (Math.abs(nvDepth) < 0.04) nvDepth = 0;
          } else {
            nvDepth *= 0.98;
            if (ny <= -220) {
              ny = -220;
              nvy = Math.abs(nvy) * 0.65;
              sound.playToyBounce();
            }
          }

          if (nx < 8) {
            nx = 8;
            nvx = Math.abs(nvx) * 0.84;
            if (Math.abs(nvx) > 0.7) sound.playToyBounce();
          } else if (nx > 92) {
            nx = 92;
            nvx = -Math.abs(nvx) * 0.84;
            if (Math.abs(nvx) > 0.7) sound.playToyBounce();
          }

          nRot = (nRot + nvx * 11) % 360;
        }

        // Digimon chases the ball across X and depth Y & kicks it playfully around the room
        const curPetX = digimonPosRef.current;
        const curPetY = digimonDepthYRef.current;
        const dxToBall = nx - curPetX;
        const dyToBall = nDepthY - curPetY;
        const distToBall = Math.hypot(dxToBall, dyToBall * 1.15);

        if (!pet.isSleeping && !pet.isDead && pet.stage !== 'egg') {
          if (!prev.dragging && Math.abs(dxToBall) <= 6.8 && Math.abs(dyToBall) <= 6.0 && ny >= -36 && now - lastKickAt >= 850) {
            const kickDir = curPetX < 24 ? 1 : curPetX > 76 ? -1 : dxToBall >= 0 ? 1 : -1;
            const depthKickDir = curPetY < 66 ? 1 : curPetY > 83 ? -1 : Math.random() < 0.5 ? 1 : -1;
            nvx = kickDir * (1.85 + Math.random() * 1.15);
            nvy = -(5.4 + Math.random() * 3.4);
            nvDepth = depthKickDir * (0.45 + Math.random() * 0.85);
            lastKickAt = now;
            lastActiveAt = now;
            sound.playToyBounce();
            triggerHaptic('light');
            setDigimonFacing(kickDir > 0 ? 'right' : 'left');
            setDigimonAction('happy');
            triggerRoomMicroMood('purr', 1700);
            if (now - lastToyBondAtRef.current >= 4500) {
              lastToyBondAtRef.current = now;
              sound.playChirp();
              onTouchBond?.('rub', 1);
              showRoomThought('Goal! Kicked the Digi-Ball! ⚽✨', 2200);
              setInteractMsg('⚽ Kicked the ball! Grab & flick it anywhere!');
            }
          } else if (distToBall > 4.4) {
            const stepSpeed = prev.dragging ? 1.55 : 2.25;
            const stepRatio = Math.min(1, stepSpeed / Math.max(0.01, distToBall));
            const stepX = Math.max(12, Math.min(88, curPetX + dxToBall * stepRatio));
            const stepY = clampRoomFloorY(curPetY + dyToBall * stepRatio * 0.9);
            if (Math.abs(dxToBall) > 1.2) {
              setDigimonFacing(dxToBall >= 0 ? 'right' : 'left');
            }
            setDigimonAction('walk');
            setDigimonPos(stepX);
            setDigimonDepthY(stepY);
          } else if (prev.dragging) {
            setDigimonFacing(dxToBall >= 0 ? 'right' : 'left');
            setDigimonAction('idle');
          }
        }

        if (!prev.dragging && now - lastActiveAt > 24000) {
          roomAutonomyLockRef.current = false;
          setDigimonAction(pet.isSleeping ? 'sleep' : 'idle');
          setInteractMsg(null);
          return null;
        }

        return {
          ...prev,
          x: nx,
          y: ny,
          depthY: nDepthY,
          vx: nvx,
          vy: nvy,
          vDepth: nvDepth,
          rotation: nRot,
          lastKickAt,
          lastActiveAt,
        };
      });
    }, 50);

    return () => window.clearInterval(tick);
  }, [roomBall?.id, isOpen, activeTab, pet.isSleeping, pet.isDead, pet.stage, onTouchBond]);

  // Hold-on-Screen Holo-Laser Follow Loop (2.5D X + Back/Forward Depth)
  useEffect(() => {
    if (!isLaserMode || !laserPointer.active || !isOpen || activeTab !== 'room') return;

    const tick = window.setInterval(() => {
      if (pet.isSleeping || pet.isDead || pet.stage === 'egg') return;
      const target = laserPointerRef.current;
      if (!target.active) return;

      const curPetX = digimonPosRef.current;
      const curPetY = digimonDepthYRef.current;
      const targetY = clampRoomFloorY(target.yPct);
      const dx = target.xPct - curPetX;
      const dy = targetY - curPetY;
      const dist = Math.hypot(dx, dy);
      const now = Date.now();

      if (Math.abs(dx) > 1.2) {
        setDigimonFacing(dx >= 0 ? 'right' : 'left');
      }

      if (dist <= 4.2) {
        if (target.yPct >= 54) {
          setDigimonAction('happy');
          triggerRoomMicroMood('purr', 1500);
          if (now - lastToyBondAtRef.current >= 4500) {
            lastToyBondAtRef.current = now;
            sound.playChirp();
            triggerHaptic('light');
            onTouchBond?.('rub', 2);
            showRoomThought('Caught the Holo-Laser! 🔆 (+2 Bond)', 2000);
          }
        } else {
          setDigimonAction('idle');
          triggerRoomMicroMood('curious', 1200);
        }
      } else {
        const stepSpeed = 2.75;
        const stepRatio = Math.min(1, stepSpeed / Math.max(0.01, dist));
        const stepX = Math.max(10, Math.min(90, curPetX + dx * stepRatio));
        const stepY = clampRoomFloorY(curPetY + dy * stepRatio);
        setDigimonAction('walk');
        setDigimonPos(stepX);
        setDigimonDepthY(stepY);
        triggerRoomMicroMood('curious', 900);
      }
    }, 50);

    return () => window.clearInterval(tick);
  }, [isLaserMode, laserPointer.active, isOpen, activeTab, pet.isSleeping, pet.isDead, pet.stage, onTouchBond]);

  // Trigger smooth cross-fade + digital wipe when theme changes (or upon returning to VIEW ROOM after picking a theme)
  useEffect(() => {
    if (!isOpen) {
      prevThemeIdRef.current = pet.activeRoomTheme;
      lastViewedThemeRef.current = pet.activeRoomTheme;
      setOutgoingThemeId(null);
      return;
    }

    if (activeTab === 'room') {
      const fromTheme =
        prevThemeIdRef.current !== pet.activeRoomTheme
          ? prevThemeIdRef.current
          : lastViewedThemeRef.current !== pet.activeRoomTheme
          ? lastViewedThemeRef.current
          : null;

      prevThemeIdRef.current = pet.activeRoomTheme;
      lastViewedThemeRef.current = pet.activeRoomTheme;

      if (fromTheme) {
        setOutgoingThemeId(fromTheme);
        setThemeTransitionEpoch((e) => e + 1);
        const timer = window.setTimeout(() => {
          setOutgoingThemeId(null);
        }, 600);
        return () => window.clearTimeout(timer);
      }
    } else {
      prevThemeIdRef.current = pet.activeRoomTheme;
    }
  }, [isOpen, activeTab, pet.activeRoomTheme]);

  // Autonomous Room Loop: 2.5D furniture visits, free-roam back/forward depth, weather behaviors & species habits
  useEffect(() => {
    if (!isOpen || activeTab !== 'room') return;

    if (pet.isSleeping) {
      setDigimonAction('sleep');
      setActiveFurnitureInstanceId(null);
      return;
    }

    let arrivalTimer: number | undefined;
    let settleTimer: number | undefined;

    const interval = window.setInterval(() => {
      if (roomAutonomyLockRef.current || roomGestureRef.current.active) return;

      const curX = digimonPosRef.current;
      const rand = Math.random();
      // 46% chance: autonomously pick placed furniture based on hunger/energy/weather/time
      if (pet.placedFurniture.length > 0 && rand < 0.46) {
        const goal = pickAutonomousFurnitureGoal({
          placedFurniture: pet.placedFurniture,
          hunger: pet.hunger,
          energy: pet.energy,
          happiness: pet.happiness,
          weather: activeWeatherForAutonomy,
          isNightTime,
        });
        if (goal) {
          roomAutonomyLockRef.current = true;
          setDigimonFacing(goal.x >= curX ? 'right' : 'left');
          setDigimonAction('walk');
          setDigimonPos(goal.x);
          setDigimonDepthY(clampRoomFloorY(goal.y));
          setActiveFurnitureInstanceId(goal.instanceId);

          arrivalTimer = window.setTimeout(() => {
            setDigimonAction(goal.pose);
            if (goal.microMood) triggerRoomMicroMood(goal.microMood, 2600);
            showRoomThought(goal.caption, 3200);
            settleTimer = window.setTimeout(() => {
              roomAutonomyLockRef.current = false;
              setActiveFurnitureInstanceId(null);
              if (!pet.isSleeping) setDigimonAction('idle');
            }, 2800);
          }, 2200);
          return;
        }
      }

      // Free roaming in both horizontal and forward/backward depth + weather/species reactions
      if (rand < 0.78) {
        const targetX = Math.floor(Math.random() * 65 + 18);
        const targetDepthY = Math.floor(Math.random() * 29 + 60); // 60 (back) .. 88 (front)
        setDigimonFacing(targetX >= curX ? 'right' : 'left');
        setDigimonAction('walk');
        setDigimonPos(targetX);
        setDigimonDepthY(clampRoomFloorY(targetDepthY));
        setActiveFurnitureInstanceId(null);

        arrivalTimer = window.setTimeout(() => {
          const habit = pickSpeciesHabit({
            speciesId: pet.currentSpeciesId,
            species,
            hunger: pet.hunger,
            energy: pet.energy,
            happiness: pet.happiness,
            isSick: pet.isSick,
            weather: activeWeatherForAutonomy,
          });
          setDigimonAction(Math.random() > 0.4 ? 'idle' : 'sit');
          if (Math.random() < 0.6) {
            triggerRoomMicroMood(habit.mood, 2000);
            if (habit.mood === 'yawn') sound.playYawn();
            else if (habit.mood === 'sneeze') sound.playSneeze();
            if (Math.random() < 0.55) showRoomThought(habit.caption, 2600);
          }
        }, 2200);
      } else {
        setActiveFurnitureInstanceId(null);
        setDigimonAction('happy');
        if (activeWeatherForAutonomy === 'rainy') {
          showRoomThought('Splash splash! Rain puddles feel fun! 🌧️', 2600);
        } else if (activeWeatherForAutonomy === 'sunny') {
          triggerRoomMicroMood('bask', 2000);
        }
        arrivalTimer = window.setTimeout(() => setDigimonAction('idle'), 1700);
      }
    }, 4800);

    return () => {
      window.clearInterval(interval);
      if (arrivalTimer) window.clearTimeout(arrivalTimer);
      if (settleTimer) window.clearTimeout(settleTimer);
      roomAutonomyLockRef.current = false;
    };
  }, [
    isOpen,
    activeTab,
    pet.isSleeping,
    pet.placedFurniture,
    pet.hunger,
    pet.energy,
    pet.happiness,
    pet.isSick,
    pet.currentSpeciesId,
    species,
    activeWeatherForAutonomy,
    isNightTime,
  ]);

  // Occasional Friendly Drop-In Visitor inside DigiRoom
  useEffect(() => {
    if (!isOpen || activeTab !== 'room' || pet.isSleeping || pet.isDead || pet.stage === 'egg') {
      setRoomVisitor(null);
      return;
    }

    let enterTimer: number | undefined;
    let leaveTimer: number | undefined;
    let clearTimer: number | undefined;

    const triggerVisit = () => {
      if (roomVisitor) return;
      const plan = pickDropInVisitor(pet.currentSpeciesId, pet.unlockedSpeciesIds, pet.playerName);
      if (!plan) return;
      const enterLeft = digimonPos >= 50;
      const startX = enterLeft ? -14 : 114;
      const stopX = enterLeft ? 22 : 78;
      setRoomVisitor({
        species: plan.species,
        x: startX,
        facing: enterLeft ? 'right' : 'left',
        greeting: plan.greeting,
        gift: plan.gift,
        giftClaimed: false,
      });
      sound.playVisitorChime();

      enterTimer = window.setTimeout(() => {
        setRoomVisitor((prev) => (prev ? { ...prev, x: stopX } : null));
        showRoomThought(`${plan.species.name} dropped by to visit! 👋`, 3600);
      }, 90);

      leaveTimer = window.setTimeout(() => {
        setRoomVisitor((prev) =>
          prev
            ? {
                ...prev,
                facing: enterLeft ? 'left' : 'right',
                x: startX,
              }
            : null
        );
      }, 12500);

      clearTimer = window.setTimeout(() => {
        setRoomVisitor(null);
      }, 14500);
    };

    const initialCheck = window.setTimeout(() => {
      if (Math.random() < 0.45) triggerVisit();
    }, 6500);

    const repeatCheck = window.setInterval(() => {
      if (Math.random() < 0.35) triggerVisit();
    }, 40000);

    return () => {
      window.clearTimeout(initialCheck);
      window.clearInterval(repeatCheck);
      if (enterTimer) window.clearTimeout(enterTimer);
      if (leaveTimer) window.clearTimeout(leaveTimer);
      if (clearTimer) window.clearTimeout(clearTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, activeTab, pet.isSleeping, pet.isDead, pet.stage, pet.currentSpeciesId]);

  if (!isOpen) return null;

  const rankProgress = computeTamerRankProgress(pet);
  const currentTheme = ROOM_THEMES.find((t) => t.id === pet.activeRoomTheme) || ROOM_THEMES[0];
  const outgoingTheme = outgoingThemeId
    ? ROOM_THEMES.find((t) => t.id === outgoingThemeId) || null
    : null;
  const unlockedThemes = ROOM_THEMES.filter((t) => rankProgress.rank >= (t.minTamerRank ?? 1));
  const stepTheme = (delta: -1 | 1) => {
    if (unlockedThemes.length <= 1) return;
    sound.playButton();
    const curIdx = Math.max(
      0,
      unlockedThemes.findIndex((t) => t.id === currentTheme.id)
    );
    const nextIdx = (curIdx + delta + unlockedThemes.length) % unlockedThemes.length;
    onChangeTheme(unlockedThemes[nextIdx].id);
  };
  const activeWeather: RoomWeatherTheme = normalizeRoomWeather(weather ?? pet.roomWeather);
  const activeWeatherSpec = getRoomWeatherSpec(activeWeather);

  const handleToggleRoomBall = () => {
    if (roomBall) {
      sound.playButton();
      setRoomBall(null);
      roomAutonomyLockRef.current = false;
      if (!pet.isSleeping) setDigimonAction('idle');
      setInteractMsg(null);
      return;
    }
    if (pet.isDead || pet.isFrozen || pet.stage === 'egg' || pet.isSleeping) {
      sound.playAlert();
      setInteractMsg(pet.isSleeping ? '💤 Let your Digimon sleep first!' : '⚠️ Toys require a hatched, awake partner!');
      setTimeout(() => setInteractMsg(null), 2400);
      return;
    }
    setIsEditRoomMode(false);
    setSelectedFurnitureId(null);
    setIsLaserMode(false);
    setLaserPointer((prev) => ({ ...prev, active: false }));
    roomAutonomyLockRef.current = true;
    const startLeft = digimonPos >= 50;
    const startX = startLeft ? 18 : 82;
    const startDepthY = clampRoomFloorY(digimonDepthYRef.current + (Math.random() * 14 - 7));
    const vx = startLeft ? 2.0 : -2.0;
    const now = Date.now();
    sound.playToyBounce();
    triggerHaptic('light');
    setRoomBall({
      id: now,
      lastActiveAt: now,
      x: startX,
      y: -52,
      depthY: startDepthY,
      vx,
      vy: -4.4,
      vDepth: (Math.random() - 0.5) * 0.7,
      rotation: 0,
      dragging: false,
      lastKickAt: 0,
    });
    triggerRoomMicroMood('curious', 1800);
    setDigimonFacing(startX >= digimonPos ? 'right' : 'left');
    setInteractMsg('⚽ Grab & flick the ball! Your partner will kick it too!');
  };

  const handleToggleLaserMode = () => {
    if (isLaserMode) {
      sound.playButton();
      setIsLaserMode(false);
      setLaserPointer((prev) => ({ ...prev, active: false }));
      roomAutonomyLockRef.current = false;
      if (!pet.isSleeping) setDigimonAction('idle');
      setInteractMsg(null);
      return;
    }
    if (pet.isDead || pet.isFrozen || pet.stage === 'egg' || pet.isSleeping) {
      sound.playAlert();
      setInteractMsg(pet.isSleeping ? '💤 Let your Digimon sleep first!' : '⚠️ Laser requires a hatched, awake partner!');
      setTimeout(() => setInteractMsg(null), 2400);
      return;
    }
    setIsEditRoomMode(false);
    setSelectedFurnitureId(null);
    setRoomBall(null);
    roomAutonomyLockRef.current = true;
    sound.playArcadeBlip();
    triggerHaptic('light');
    setIsLaserMode(true);
    setLaserPointer({ active: false, xPct: Math.min(85, Math.max(15, digimonPos)), yPct: 72 });
    triggerRoomMicroMood('curious', 1800);
    setInteractMsg('🔆 Press & hold anywhere in the room to shine the Holo-Laser!');
  };

  const handleToggleEditRoomMode = () => {
    sound.playButton();
    triggerHaptic('light');
    if (isEditRoomMode) {
      setIsEditRoomMode(false);
      setSelectedFurnitureId(null);
      setInteractMsg('✔ Room layout saved!');
      setTimeout(() => setInteractMsg(null), 2000);
      return;
    }
    setRoomBall(null);
    setIsLaserMode(false);
    setLaserPointer((prev) => ({ ...prev, active: false }));
    roomAutonomyLockRef.current = false;
    setSelectedFurnitureId(null);
    setIsEditRoomMode(true);
    setInteractMsg('🛠️ Edit Mode: Drag furniture to move or tap an item to remove');
  };

  const updateLaserCoordsFromEvent = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = roomContainerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    const xPct = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(10, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    return { xPct, yPct };
  };

  const handleRoomLaserPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isLaserMode) return;
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
    const coords = updateLaserCoordsFromEvent(e);
    if (!coords) return;
    roomAutonomyLockRef.current = true;
    sound.playToyBounce();
    setLaserPointer({ active: true, xPct: coords.xPct, yPct: coords.yPct });
  };

  const handleRoomLaserPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isLaserMode || !laserPointerRef.current.active) return;
    const coords = updateLaserCoordsFromEvent(e);
    if (!coords) return;
    setLaserPointer({ active: true, xPct: coords.xPct, yPct: coords.yPct });
  };

  const handleRoomLaserPointerRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isLaserMode || !laserPointerRef.current.active) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    setLaserPointer((prev) => ({ ...prev, active: false }));
    if (!pet.isSleeping) setDigimonAction('idle');
    triggerRoomMicroMood('curious', 1400);
  };

  const handleRoomBallPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!roomBallRef.current) return;
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const now = Date.now();
    ballDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      lastTime: now,
      vxSample: 0,
      vySample: 0,
      vDepthSample: 0,
    };
    roomAutonomyLockRef.current = true;
    triggerHaptic('light');
    setRoomBall((prev) =>
      prev ? { ...prev, dragging: true, vx: 0, vy: 0, vDepth: 0, lastActiveAt: now } : null
    );
  };

  const handleRoomBallPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = ballDragRef.current;
    if (!drag.active || (drag.pointerId !== null && drag.pointerId !== e.pointerId)) return;
    e.stopPropagation();
    const rect = roomContainerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const now = Date.now();
    const dt = Math.max(8, now - drag.lastTime);
    const dxPx = e.clientX - drag.lastClientX;
    const dyPx = e.clientY - drag.lastClientY;
    const dxPct = (dxPx / rect.width) * 100;
    const dyPct = (dyPx / rect.height) * 100;

    // Convert pointer speed into 50ms simulation tick velocity with exponential smoothing
    const instVx = (dxPct / dt) * 50;
    const instVy = (dyPx / dt) * 50;
    const instVDepth = ((dyPct * 0.45) / dt) * 50;
    drag.vxSample = drag.vxSample * 0.45 + instVx * 0.55;
    drag.vySample = drag.vySample * 0.45 + instVy * 0.55;
    drag.vDepthSample = drag.vDepthSample * 0.45 + instVDepth * 0.55;
    drag.lastClientX = e.clientX;
    drag.lastClientY = e.clientY;
    drag.lastTime = now;

    setRoomBall((prev) => {
      if (!prev) return null;
      const nextX = Math.max(8, Math.min(92, prev.x + dxPct));
      const nextY = Math.max(-220, Math.min(0, prev.y + dyPx));
      const nextDepthY = clampRoomFloorY(prev.depthY + dyPct * 0.5);
      return {
        ...prev,
        x: nextX,
        y: nextY,
        depthY: nextDepthY,
        rotation: (prev.rotation + dxPx * 2.5) % 360,
        lastActiveAt: now,
      };
    });
  };

  const handleRoomBallPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = ballDragRef.current;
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

    const launchVx = Math.max(-5.5, Math.min(5.5, drag.vxSample));
    const launchVDepth = Math.max(-1.6, Math.min(1.6, drag.vDepthSample));
    let launchVy = Math.max(-15, Math.min(14, drag.vySample));
    if (Math.hypot(launchVx, launchVy) < 1.2) {
      launchVy = -4.6;
    }
    const now = Date.now();
    sound.playToyBounce();
    setRoomBall((prev) =>
      prev
        ? {
            ...prev,
            dragging: false,
            vx: launchVx,
            vy: launchVy,
            vDepth: launchVDepth,
            lastActiveAt: now,
          }
        : null
    );
  };

  const handleToggleAmbient = () => {
    const nextMuted = !ambientMuted;
    setAmbientMuted(nextMuted);
    sound.setAmbientMuted(nextMuted);
    sound.playButton();
    setInteractMsg(nextMuted ? '🔇 Room ambient soundscape muted' : '🔊 Cozy room soundscape enabled');
    setTimeout(() => setInteractMsg(null), 2200);
  };

  const handleRoomFloorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isEditRoomMode) {
      setSelectedFurnitureId(null);
      return;
    }
    if (isLaserMode || roomBallRef.current || pet.isSleeping || pet.isDead || pet.isFrozen || pet.stage === 'egg') {
      return;
    }
    const rect = roomContainerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    const xPct = Math.max(12, Math.min(88, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = clampRoomFloorY(((e.clientY - rect.top) / rect.height) * 100);

    setSelectedFurnitureId(null);
    setActiveFurnitureInstanceId(null);
    setDigimonFacing(xPct >= digimonPosRef.current ? 'right' : 'left');
    setDigimonAction('walk');
    setDigimonPos(Math.round(xPct));
    setDigimonDepthY(Math.round(yPct));
    sound.playButton();

    if (floorWalkTimerRef.current) window.clearTimeout(floorWalkTimerRef.current);
    floorWalkTimerRef.current = window.setTimeout(() => {
      if (!pet.isSleeping && !roomBallRef.current && !isLaserMode) {
        setDigimonAction('idle');
      }
      floorWalkTimerRef.current = null;
    }, 1850);
  };

  const handleFurnitureClick = (
    item: FurnitureItem,
    instanceId: string,
    xPos: number,
    yPos: number,
    e?: React.MouseEvent
  ) => {
    e?.stopPropagation();
    if (isEditRoomMode) {
      sound.playButton();
      setSelectedFurnitureId((prev) => (prev === instanceId ? null : instanceId));
      return;
    }
    setSelectedFurnitureId(null);
    const now = Date.now();
    const lastUsed = furnitureCooldownsRef.current[instanceId] ?? 0;
    const cooldownMs = 15_000;

    if (pet.isDead || pet.isFrozen || pet.isSleeping || pet.stage === 'egg') {
      sound.playButton();
      const effect = item.interactEffect || `Selected ${item.name}.`;
      setInteractMsg(effect);
      setTimeout(() => setInteractMsg(null), 2600);
      return;
    }

    if (now - lastUsed < cooldownMs) {
      sound.playButton();
      const secsLeft = Math.ceil((cooldownMs - (now - lastUsed)) / 1000);
      setInteractMsg(`${item.interactEffect || item.name} · Perk ready in ${secsLeft}s`);
      setTimeout(() => setInteractMsg(null), 2400);
      return;
    }

    furnitureCooldownsRef.current[instanceId] = now;
    const reward = getFurnitureTapReward(item.id, item.name);
    if (reward.sfx === 'sizzle') sound.playGrillSizzle();
    else if (reward.sfx === 'punch') sound.playPunch();
    else if (reward.sfx === 'arcade') sound.playArcadeBlip();
    else if (reward.sfx === 'chime') sound.playVisitorChime();
    else sound.playHappy();
    triggerHaptic('medium');

    roomAutonomyLockRef.current = true;
    const targetX = Math.max(16, Math.min(84, xPos));
    const targetY = clampRoomFloorY(yPos + 3);
    setDigimonFacing(targetX >= digimonPos ? 'right' : 'left');
    setDigimonAction('walk');
    setDigimonPos(targetX);
    setDigimonDepthY(targetY);
    setActiveFurnitureInstanceId(instanceId);
    onFurnitureAction?.(reward);
    setInteractMsg(`✨ ${reward.caption}`);

    window.setTimeout(() => {
      setDigimonAction(reward.pose);
      triggerRoomMicroMood(reward.microMood, 2200);
      showRoomThought(reward.caption, 2800);
      window.setTimeout(() => {
        roomAutonomyLockRef.current = false;
        setActiveFurnitureInstanceId(null);
        setInteractMsg(null);
        if (!pet.isSleeping) setDigimonAction('idle');
      }, 2200);
    }, 900);
  };

  const handleBuy = (item: FurnitureItem) => {
    const reqRank = item.minTamerRank ?? 1;
    if (rankProgress.rank < reqRank) {
      sound.playAlert();
      return;
    }
    if (pet.digiBits < item.price) {
      sound.playAlert();
      return;
    }
    sound.playMedicine();
    onBuyFurniture(item);

    const defaultSlots = [
      { x: 20, y: 72 },
      { x: 38, y: 76 },
      { x: 58, y: 70 },
      { x: 78, y: 76 },
      { x: 28, y: 56 },
      { x: 70, y: 56 },
      { x: 48, y: 80 },
    ];
    const slot = defaultSlots[pet.placedFurniture.length % defaultSlots.length];
    onPlaceFurniture(item.id, slot.x, slot.y);
  };

  const spawnRoomTapParticles = (
    count: number,
    mode: 'happy' | 'rub' | 'sleepy' | 'annoyed' = 'happy'
  ) => {
    const happyKinds: Array<'heart' | 'sparkle' | 'star' | 'note'> = [
      'heart',
      'sparkle',
      'star',
      'note',
    ];
    const rubKinds: Array<'heart' | 'sparkle' | 'star'> = ['heart', 'heart', 'sparkle', 'star'];
    const sleepyKinds: Array<'zzz' | 'heart'> = ['zzz', 'zzz', 'heart'];
    const happyColors = ['#ff5d8f', '#ff8fab', '#ffd166', '#ffe066', '#72efdd', '#c77dff'];
    const rubColors = ['#ff4d88', '#ff99c8', '#ffd166', '#fff3b0'];
    const sleepyColors = ['#c4b5fd', '#bae6fd', '#fbcfe8'];
    const annoyedColors = ['#fb923c', '#facc15', '#f87171'];

    const batch: typeof roomTapParticles = [];
    let maxLifetimeMs = 1000;

    for (let i = 0; i < count; i++) {
      roomTapParticleSeqRef.current += 1;
      const spread = count > 1 ? (i / (count - 1) - 0.5) * 2 : 0;
      const jitterX = (Math.random() - 0.5) * 20;
      const startX = spread * 22 + jitterX * 0.55;
      const startY =
        mode === 'sleepy'
          ? -12 - Math.random() * 14
          : -8 + (Math.random() - 0.5) * 28;
      const dx =
        mode === 'sleepy'
          ? 12 + Math.random() * 20
          : spread * (28 + Math.random() * 22) + (Math.random() - 0.5) * 18;
      const dy =
        mode === 'sleepy'
          ? -(38 + Math.random() * 26)
          : mode === 'annoyed'
          ? -(26 + Math.random() * 24)
          : -(44 + Math.random() * 40);
      const rotate =
        mode === 'annoyed'
          ? (Math.random() - 0.5) * 50
          : (Math.random() - 0.5) * 32;
      const delay = i * 0.045 + Math.random() * 0.04;
      const duration = mode === 'sleepy' ? 1.25 + Math.random() * 0.35 : 0.85 + Math.random() * 0.35;
      const scale = mode === 'sleepy' ? 0.78 + Math.random() * 0.25 : 0.82 + Math.random() * 0.42;

      const kind =
        mode === 'sleepy'
          ? sleepyKinds[i % sleepyKinds.length]
          : mode === 'annoyed'
          ? 'puff'
          : mode === 'rub'
          ? rubKinds[Math.floor(Math.random() * rubKinds.length)]
          : happyKinds[i % happyKinds.length];

      const palette =
        mode === 'sleepy'
          ? sleepyColors
          : mode === 'annoyed'
          ? annoyedColors
          : mode === 'rub'
          ? rubColors
          : happyColors;
      const color = palette[Math.floor(Math.random() * palette.length)];

      const lifetimeMs = Math.ceil((delay + duration) * 1000) + 80;
      if (lifetimeMs > maxLifetimeMs) maxLifetimeMs = lifetimeMs;

      batch.push({
        id: roomTapParticleSeqRef.current,
        kind,
        startX,
        startY,
        dx,
        dy,
        rotate,
        color,
        scale,
        delay,
        duration,
      });
    }

    const batchIds = new Set(batch.map((p) => p.id));
    setRoomTapParticles((prev) => [...prev.slice(-18), ...batch]);

    const timerId = window.setTimeout(() => {
      setRoomTapParticles((prev) => prev.filter((p) => !batchIds.has(p.id)));
      roomTapTimersRef.current = roomTapTimersRef.current.filter((id) => id !== timerId);
    }, maxLifetimeMs);
    roomTapTimersRef.current.push(timerId);
  };

  const triggerTapBounce = (mode: 'happy' | 'sleepy' | 'annoyed') => {
    if (mode === 'sleepy') {
      void tapBounceControls.start({
        scaleX: [1, 1.07, 0.98, 1],
        scaleY: [1, 0.94, 1.02, 1],
        y: [0, 2, -2, 0],
        transition: { duration: 0.45, ease: 'easeOut' },
      });
      return;
    }
    if (mode === 'annoyed') {
      void tapBounceControls.start({
        x: [0, -7, 7, -4, 4, 0],
        scaleX: [1, 1.12, 0.94, 1],
        scaleY: [1, 0.9, 1.06, 1],
        transition: { duration: 0.36, ease: 'easeInOut' },
      });
      return;
    }
    void tapBounceControls.start({
      scaleX: [1, 1.2, 0.88, 1.06, 1],
      scaleY: [1, 0.8, 1.18, 0.94, 1],
      y: [0, 4, -14, -3, 0],
      transition: { duration: 0.46, times: [0, 0.18, 0.48, 0.78, 1], ease: 'easeOut' },
    });
  };

  const handleDigimonPet = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (roomSuppressClickRef.current) {
      roomSuppressClickRef.current = false;
      return;
    }
    if (pet.isDead || pet.stage === 'egg') return;

    const now = Date.now();
    if (pet.isSleeping) {
      triggerTapBounce('sleepy');
      spawnRoomTapParticles(3, 'sleepy');
      triggerHaptic('light');
      if (now - roomLastTapThoughtAtRef.current > 1800) {
        roomLastTapThoughtAtRef.current = now;
        showRoomThought('Zzz... mmm, warm... 💤', 2100);
      }
      return;
    }

    roomPokeTimesRef.current = [...roomPokeTimesRef.current.filter((t) => now - t < 2000), now];
    if (roomPokeTimesRef.current.length >= 4) {
      roomPokeTimesRef.current = [];
      sound.playNudgeAnnoyed();
      triggerHaptic('medium');
      triggerTapBounce('annoyed');
      spawnRoomTapParticles(4, 'annoyed');
      triggerRoomMicroMood('annoyed', 1900);
      showRoomThought('Hey! Stop poking me! 💢', 2400);
      const dodgeLeft = digimonPos > 50;
      setDigimonFacing(dodgeLeft ? 'left' : 'right');
      setDigimonPos((prev) => Math.max(15, Math.min(85, dodgeLeft ? prev - 14 : prev + 14)));
      setDigimonDepthY((prev) => clampRoomFloorY(prev > 76 ? prev - 7 : prev + 7));
      onTouchBond?.('poke', 1);
      return;
    }

    // Happy interactive touch reaction
    const happyLines = [
      'Hehe, that tickles! ♥',
      'Yay! More pats please! ✨',
      'So happy right now! ♪',
      'Best tamer ever! ★',
      'Ooh, right there! 💕',
      'Wanna play together? 🌟',
    ];
    roomTapSoundFlipRef.current = !roomTapSoundFlipRef.current;
    if (roomTapSoundFlipRef.current) {
      sound.playHappy();
    } else {
      sound.playChirp();
    }
    triggerHaptic('light');
    triggerTapBounce('happy');
    spawnRoomTapParticles(7, 'happy');
    triggerRoomMicroMood('purr', 1500);
    setDigimonAction('happy');
    if (roomTapActionTimerRef.current) window.clearTimeout(roomTapActionTimerRef.current);
    roomTapActionTimerRef.current = window.setTimeout(() => {
      setDigimonAction((prev) => (prev === 'happy' ? 'idle' : prev));
      roomTapActionTimerRef.current = null;
    }, 1150);

    if (now - roomLastTapThoughtAtRef.current > 1100) {
      roomLastTapThoughtAtRef.current = now;
      const line = happyLines[roomTapThoughtIdxRef.current % happyLines.length];
      roomTapThoughtIdxRef.current += 1;
      showRoomThought(line, 2000);
    }

    if (now - roomLastTapBondAtRef.current > 1500) {
      roomLastTapBondAtRef.current = now;
      onTouchBond?.('poke', 1);
    }
  };

  const handleRoomPetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pet.isSleeping || pet.isDead || pet.stage === 'egg') return;
    roomGestureRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastDir: 0,
      reversals: 0,
      mode: 'none',
    };
    roomSuppressClickRef.current = false;
  };

  const handleRoomPetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = roomGestureRef.current;
    if (!g.active || pet.isSleeping) return;
    const dxTotal = e.clientX - g.startX;
    const dyTotal = e.clientY - g.startY;
    const dxStep = e.clientX - g.lastX;

    if (dyTotal <= -14 && Math.abs(dyTotal) > Math.abs(dxTotal) && g.mode !== 'rub') {
      if (g.mode !== 'dangle') {
        g.mode = 'dangle';
        roomSuppressClickRef.current = true;
        setDigimonLiftY(-38);
        setRoomMicroMood('dangling');
        sound.playChirp();
        triggerHaptic('light');
        showRoomThought('Whoa—my feet left the floor! 🐾', 2200);
      }
      return;
    }

    if (Math.abs(dxStep) >= 5) {
      const dir = dxStep > 0 ? 1 : -1;
      if (g.lastDir !== 0 && dir !== g.lastDir) {
        g.reversals += 1;
      }
      g.lastDir = dir;
      g.lastX = e.clientX;
      if (g.reversals >= 2 && g.mode !== 'rub') {
        g.mode = 'rub';
        roomSuppressClickRef.current = true;
        setDigimonLiftY(0);
        triggerRoomMicroMood('purr', 2100);
        triggerTapBounce('happy');
        spawnRoomTapParticles(6, 'rub');
        const now = Date.now();
        if (now - roomLastRubRef.current > 1800) {
          roomLastRubRef.current = now;
          sound.playPurr();
          triggerHaptic('light');
          showRoomThought('Purrr~ belly rubs are the best! 💕', 2400);
          onTouchBond?.('rub', 3);
        }
      }
    }
  };

  const handleRoomPetPointerUpOrCancel = () => {
    const mode = roomGestureRef.current.mode;
    roomGestureRef.current.active = false;
    roomGestureRef.current.mode = 'none';
    if (mode === 'dangle') {
      setDigimonLiftY(0);
      setRoomMicroMood(null);
      onTouchBond?.('dangle', 1);
    }
  };

  const handleTakePolaroidSnapshot = async () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 380;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Retro off-white Polaroid frame
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 320, 380);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 316, 376);

      const sx = 18;
      const sy = 18;
      const sw = 284;
      const sh = 250;

      // Scene backdrop colors matching active theme & day/night
      const darkScene =
        isNightTime ||
        currentTheme.id === 'starlit-island' ||
        currentTheme.id === 'infinity-nexus' ||
        currentTheme.id === 'cyber-matrix' ||
        currentTheme.id === 'colosseum-arena' ||
        currentTheme.id === 'neon-arcade' ||
        currentTheme.id === 'sovereign-throne';

      const skyTop = darkScene
        ? '#0f172a'
        : currentTheme.id === 'sunny-meadow'
        ? '#38bdf8'
        : currentTheme.id === 'celestial-sky'
        ? '#7dd3fc'
        : currentTheme.id === 'ancient-temple'
        ? '#065f46'
        : '#0ea5e9';
      const skyBottom = darkScene
        ? '#1e1b4b'
        : currentTheme.id === 'sunny-meadow'
        ? '#bae6fd'
        : '#38bdf8';
      const groundColor =
        currentTheme.id === 'sunny-meadow'
          ? '#22c55e'
          : currentTheme.id === 'ancient-temple'
          ? '#166534'
          : currentTheme.id === 'sovereign-throne'
          ? '#7f1d1d'
          : darkScene
          ? '#1e293b'
          : '#0284c7';

      const skyGrad = ctx.createLinearGradient(0, sy, 0, sy + Math.round(sh * 0.62));
      skyGrad.addColorStop(0, skyTop);
      skyGrad.addColorStop(1, skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(sx, sy, sw, Math.round(sh * 0.62));

      // Ground plane
      ctx.fillStyle = groundColor;
      ctx.fillRect(sx, sy + Math.round(sh * 0.58), sw, Math.round(sh * 0.42));
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(sx, sy + Math.round(sh * 0.58), sw, 3);

      // Sun / Moon & Weather accents
      if (darkScene) {
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(sx + sw - 46, sy + 18, 18, 18);
        ctx.fillStyle = skyTop;
        ctx.fillRect(sx + sw - 40, sy + 16, 14, 14);
        ctx.fillStyle = '#e0f2fe';
        [36, 84, 142, 198].forEach((starX, idx) => {
          ctx.fillRect(sx + starX, sy + 20 + (idx % 2) * 16, 3, 3);
        });
      } else {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(sx + 20, sy + 18, 22, 22);
      }

      if (activeWeather === 'rainy') {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.fillStyle = '#7dd3fc';
        for (let i = 0; i < 22; i++) {
          const rx = sx + ((i * 29 + 11) % (sw - 8));
          const ry = sy + ((i * 37 + 9) % (sh - 24));
          ctx.fillRect(rx, ry, 2, 12);
        }
      } else if (activeWeather === 'snowy') {
        ctx.fillStyle = 'rgba(224, 242, 254, 0.2)';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 24; i++) {
          const rx = sx + ((i * 31 + 7) % (sw - 10));
          const ry = sy + ((i * 23 + 13) % (sh - 20));
          ctx.fillRect(rx, ry, 4, 4);
        }
      }

      // Draw active Digimon sprite crisp on the floor scaled by 2.5D depth
      ctx.imageSmoothingEnabled = false;
      const spriteNode = roomPetElRef.current?.querySelector('canvas, img') as
        | HTMLCanvasElement
        | HTMLImageElement
        | null;
      const targetCenterX = sx + Math.round((digimonPos / 100) * sw);
      const depthScaleFactor = getRoomDepthScale(digimonDepthY);
      const depthNorm =
        (clampRoomFloorY(digimonDepthY) - ROOM_FLOOR_MIN_Y) / (ROOM_FLOOR_MAX_Y - ROOM_FLOOR_MIN_Y);
      const groundBaselineY = sy + Math.round(sh * (0.68 + depthNorm * 0.25));

      let drewSprite = false;
      if (spriteNode) {
        const naturalW =
          spriteNode instanceof HTMLImageElement
            ? spriteNode.naturalWidth || spriteNode.width || 48
            : spriteNode.width || 48;
        const naturalH =
          spriteNode instanceof HTMLImageElement
            ? spriteNode.naturalHeight || spriteNode.height || 48
            : spriteNode.height || 48;
        const maxDraw = Math.round(108 * depthScaleFactor);
        const ratio = Math.min(maxDraw / Math.max(1, naturalW), maxDraw / Math.max(1, naturalH));
        const dw = Math.max(28, Math.round(naturalW * ratio));
        const dh = Math.max(28, Math.round(naturalH * ratio));

        // Probe sprite via scratch canvas so any cross-origin image never taints the Polaroid export
        const scratch = document.createElement('canvas');
        scratch.width = dw;
        scratch.height = dh;
        const sctx = scratch.getContext('2d');
        if (sctx) {
          sctx.imageSmoothingEnabled = false;
          try {
            sctx.drawImage(spriteNode, 0, 0, dw, dh);
            scratch.toDataURL('image/png');
            ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
            ctx.fillRect(targetCenterX - Math.round(dw * 0.35), groundBaselineY - 4, Math.round(dw * 0.7), 6);

            ctx.save();
            ctx.translate(targetCenterX, groundBaselineY - dh);
            if (digimonFacing === 'left') {
              ctx.scale(-1, 1);
            }
            ctx.drawImage(scratch, -Math.round(dw / 2), 0, dw, dh);
            ctx.restore();
            drewSprite = true;
          } catch {
            drewSprite = false;
          }
        }
      }

      if (!drewSprite) {
        const boxSize = Math.round(46 * depthScaleFactor);
        ctx.fillStyle = species?.colorTheme || '#f59e0b';
        ctx.fillRect(
          targetCenterX - Math.round(boxSize / 2),
          groundBaselineY - boxSize - 4,
          boxSize,
          boxSize
        );
      }

      // Polaroid frame inner border
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.strokeRect(sx, sy, sw, sh);

      // Polaroid handwritten-style caption & date footer
      const partnerName = pet.nickname?.trim() || species?.name || 'Digitama';
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`${partnerName} · ${currentTheme.name}`, 20, 304, 280);

      ctx.fillStyle = '#475569';
      ctx.font = 'bold 13px monospace';
      const weatherTag = `${activeWeatherSpec.icon} ${activeWeatherSpec.label}`;
      const dateStr = new Date().toLocaleDateString([], {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
      ctx.fillText(`${weatherTag} · Mood ${pet.happiness}%`, 20, 330, 280);
      ctx.fillStyle = '#64748b';
      ctx.font = '12px monospace';
      ctx.fillText(`DIGITAL PARTNER MEMORY · ${dateStr}`, 20, 354, 280);

      const slug = partnerName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'digimon';
      const exported = canvasToPngExportSync(canvas, `room-snapshot-${slug}.png`, false);
      if (!exported) {
        sound.playAlert();
        setInteractMsg('Could not render PNG snapshot.');
        window.setTimeout(() => setInteractMsg(null), 2600);
        return;
      }

      if (roomSnapshotExport) {
        revokePngExport(roomSnapshotExport);
      }
      setRoomSnapshotExport(exported);
      const mode = await savePngExportFile(exported);
      if (mode === 'gallery') {
        sound.playSuccess();
        triggerHaptic('success');
        setInteractMsg('📸 Saved Polaroid to Gallery (Pictures/DigiPet)!');
      } else if (mode === 'picker') {
        sound.playSuccess();
        triggerHaptic('success');
        setInteractMsg('💾 Polaroid PNG saved!');
      } else if (mode === 'failed') {
        sound.playAlert();
        setInteractMsg('Could not save Polaroid PNG on this device.');
      } else {
        sound.playSuccess();
        triggerHaptic('success');
        setInteractMsg('📸 Polaroid snapshot ready! Use Save PNG or Direct Download below.');
      }
      window.setTimeout(() => setInteractMsg(null), 3200);

      if (!Capacitor.isNativePlatform()) {
        void uploadPngExportForDirectDownload(exported).then((serverUrl) => {
          if (serverUrl) {
            setRoomSnapshotExport((prev) =>
              prev && prev.filename === exported.filename ? { ...prev, serverDownloadUrl: serverUrl } : prev
            );
          }
        });
      }
    } catch {
      sound.playAlert();
      setInteractMsg('Snapshot export failed.');
      window.setTimeout(() => setInteractMsg(null), 2600);
    }
  };

  const handleSnapScrapbookCard = () => {
    if (!onSaveScrapbookCard) return;
    const card = createScrapbookCardFromPet(pet, species);
    onSaveScrapbookCard(card);
    sound.playSuccess();
    triggerHaptic('medium');
    setInteractMsg('📷 Saved Snapshot Card to Digi-Memories Scrapbook!');
    window.setTimeout(() => setInteractMsg(null), 3200);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/95 android-safe-modal"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl bg-slate-900 border-2 border-emerald-500/50 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col max-h-[95vh] overflow-y-auto"
      >
        {/* Header: Back & X always pinned to opposite corners on phone screens */}
        <div className="pb-3 border-b border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => goBack(() => {
                setIsEditRoomMode(false);
                setSelectedFurnitureId(null);
                onClose();
              })}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-slate-800/80 hover:bg-slate-700 border border-slate-700/80 text-slate-300 hover:text-white cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 min-w-0 flex items-center justify-center gap-2 text-center">
              <Home className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 shrink-0 hidden sm:block" />
              <div className="min-w-0">
                <h3 className="font-chakra font-bold text-white text-base sm:text-lg truncate leading-tight">
                  &ldquo;MY ROOM&rdquo; HABITAT
                </h3>
                <p className="text-slate-400 text-[11px] truncate hidden sm:block">
                  Interactive sanctuary · Unlock themes &amp; decor by raising Tamer Rank
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsEditRoomMode(false);
                setSelectedFurnitureId(null);
                onClose();
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-slate-800/80 hover:bg-slate-700 border border-slate-700/80 text-slate-300 hover:text-white cursor-pointer shrink-0"
              aria-label="Close Room"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Utility Row: wraps cleanly on narrow phone screens */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
              <span
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-chakra font-semibold text-slate-300 whitespace-nowrap select-none"
                title={`Current weather: ${activeWeatherSpec.label} (${activeWeatherSpec.trainingEffectLabel}). Shifts randomly on its own.`}
              >
                {activeWeather === 'sunny' ? (
                  <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                ) : activeWeather === 'rainy' ? (
                  <CloudRain className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                ) : (
                  <Snowflake className="w-3.5 h-3.5 text-cyan-200 shrink-0" />
                )}
                <span>{activeWeatherSpec.label}</span>
              </span>
              {onCycleDayNight && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    onCycleDayNight();
                  }}
                  className={`min-h-[38px] flex items-center gap-1.5 px-2.5 py-1 rounded-xl font-pixel text-[9px] border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    isNightTime
                      ? 'bg-indigo-950/90 border-indigo-400/60 text-indigo-200 hover:bg-indigo-900'
                      : 'bg-amber-950/60 border-amber-400/50 text-amber-200 hover:bg-amber-900/60'
                  }`}
                  title="Cycle Day/Night Lighting (Auto / Night / Day)"
                >
                  {isNightTime ? <Moon className="w-3.5 h-3.5 text-indigo-300" /> : <Sun className="w-3.5 h-3.5 text-amber-300" />}
                  <span>
                    {dayNightPref === 'auto'
                      ? isNightTime
                        ? 'AUTO: NIGHT'
                        : 'AUTO: DAY'
                      : dayNightPref === 'night'
                      ? 'NIGHT'
                      : 'DAY'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleAmbient}
                className={`min-h-[38px] flex items-center gap-1.5 px-2.5 py-1 rounded-xl font-pixel text-[9px] border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  !ambientMuted
                    ? 'bg-emerald-950/75 border-emerald-400/50 text-emerald-200 hover:bg-emerald-900/70'
                    : 'bg-slate-800/90 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
                title="Toggle Cozy Ambient Room Soundscape"
              >
                {ambientMuted ? (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                )}
                <span>{ambientMuted ? 'AUDIO OFF' : 'AUDIO'}</span>
              </button>
            </div>
            {activeTab === 'shop' && (
              <div className="flex items-center gap-1 px-2.5 py-1 bg-slate-800/90 rounded-xl font-pixel text-[11px] text-amber-300 border border-slate-700 whitespace-nowrap shrink-0 tabular-nums">
                <span>🪙</span>
                <span>{pet.digiBits}</span>
              </div>
            )}
          </div>
        </div>

        {/* Tab Navigation + Tamer Rank */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 mb-2">
          <div className="flex flex-wrap items-center gap-1.5 font-pixel text-[10px] sm:text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('room')}
              className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'room'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              ROOM
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditRoomMode(false);
                setSelectedFurnitureId(null);
                setActiveTab('shop');
              }}
              className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'shop'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              FURNITURE
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditRoomMode(false);
                setSelectedFurnitureId(null);
                setActiveTab('themes');
              }}
              className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'themes'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              THEMES
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!onOpenTamerRank) return;
              sound.playButton();
              onClose();
              onOpenTamerRank();
            }}
            className={`px-2.5 py-1.5 rounded-xl border ${rankProgress.currentTier.borderClass} ${rankProgress.currentTier.bgClass} font-pixel text-[9px] flex items-center gap-1.5 whitespace-nowrap ${
              onOpenTamerRank ? 'cursor-pointer hover:brightness-110' : 'cursor-default'
            }`}
          >
            <span>{rankProgress.badge}</span>
            <span className={rankProgress.currentTier.accentClass}>
              RANK {rankProgress.rank} · {rankProgress.title.toUpperCase()}
            </span>
            {onOpenTamerRank && <Award className="w-3 h-3 text-amber-300" />}
          </button>
        </div>

        {/* TAB 1: THE VIRTUAL ROOM */}
        {activeTab === 'room' && (
          <div className="flex flex-col gap-2.5">
            <div
              ref={roomContainerRef}
              onClick={handleRoomFloorClick}
              onPointerDown={handleRoomLaserPointerDown}
              onPointerMove={handleRoomLaserPointerMove}
              onPointerUp={handleRoomLaserPointerRelease}
              onPointerCancel={handleRoomLaserPointerRelease}
              className={`relative w-full h-[360px] sm:h-[420px] rounded-2xl overflow-hidden border-2 select-none flex flex-col justify-between bg-slate-950 ${
                isLaserMode ? 'border-fuchsia-400/80 cursor-crosshair touch-none' : 'border-slate-700'
              }`}
            >
            {/* Outgoing Theme Layer (cross-fades out underneath incoming wipe) */}
            {outgoingTheme && outgoingTheme.id !== currentTheme.id && (
              <RoomThemeStageLayer
                key={`outgoing-${outgoingTheme.id}-${themeTransitionEpoch}`}
                theme={outgoingTheme}
                className="room-theme-fade-exit z-0"
              />
            )}

            {/* Incoming / Active Theme Layer (digital wipe reveal on theme change) */}
            <RoomThemeStageLayer
              key={`active-${currentTheme.id}-${themeTransitionEpoch}`}
              theme={currentTheme}
              className={themeTransitionEpoch > 0 ? 'room-theme-wipe-enter z-[1]' : 'z-[1]'}
            />

            {/* Digital Wipe Scanline Beam */}
            {outgoingTheme && themeTransitionEpoch > 0 && (
              <div
                key={`scan-${themeTransitionEpoch}`}
                aria-hidden="true"
                className="room-scan-sweep-bar absolute inset-y-0 left-0 w-10 pointer-events-none z-[12] bg-gradient-to-r from-transparent via-cyan-300/65 to-transparent shadow-[0_0_24px_rgba(34,211,238,0.85)]"
              />
            )}

            {/* Evening Starlight & Ambient Dimmer Overlay (only on daytime themes so native night art stays crisp) */}
            {isNightTime && ROOM_DAYTIME_THEMES.has(currentTheme.id) && (
              <div className="absolute inset-0 pointer-events-none z-10">
                <div className="absolute inset-0 bg-slate-950/38" />
                <div className="absolute top-5 right-9 drop-shadow-[0_0_16px_rgba(253,230,138,0.6)]">
                  <PixelMoon className="w-9 h-8" />
                </div>
                <div className="absolute top-8 left-12 w-1.5 h-1.5 bg-amber-100/85 animate-pulse" />
                <div className="absolute top-14 left-36 w-1 h-1 bg-sky-100/80" />
                <div className="absolute top-10 left-1/2 w-1.5 h-1.5 bg-indigo-100/85 animate-pulse" />
                <div className="absolute top-16 right-28 w-1 h-1 bg-amber-100/75" />
              </div>
            )}

            {/* Weather System Atmospheric Overlay (Sunny / Rainy / Snowy) */}
            <div className="absolute inset-0 pointer-events-none z-15 overflow-hidden">
              {activeWeather === 'sunny' && (
                <>
                  {/* Warm Sunlit Ambience + Sunbeam Shafts */}
                  <div className="absolute inset-0 bg-gradient-to-br from-amber-300/18 via-transparent to-amber-500/10" />
                  <div className="absolute -top-8 -left-6 w-36 h-36 rounded-full bg-amber-200/35 blur-2xl animate-pulse" />
                  <div className="absolute -top-6 left-[18%] w-24 h-[120%] bg-gradient-to-b from-amber-200/24 via-amber-100/8 to-transparent -skew-x-12" />
                  <div className="absolute -top-6 left-[46%] w-16 h-[120%] bg-gradient-to-b from-yellow-100/18 via-amber-100/5 to-transparent -skew-x-12" />
                  <div className="absolute -top-6 right-[16%] w-20 h-[120%] bg-gradient-to-b from-amber-200/16 via-transparent to-transparent -skew-x-12" />
                  {WEATHER_PARTICLES.slice(0, 14).map((p) => (
                    <motion.div
                      key={`sun-mote-${p.id}`}
                      initial={{ y: 240 + (p.id % 5) * 28, x: 0, opacity: 0.1 }}
                      animate={{
                        y: [220 + (p.id % 5) * 25, 110 + (p.id % 4) * 30, 60 + (p.id % 3) * 30],
                        x: [0, p.drift * 0.7, p.drift * 0.2],
                        opacity: [0.15, 0.85, 0.15],
                      }}
                      transition={{
                        repeat: Infinity,
                        duration: Number(p.duration) * 1.9,
                        delay: Number(p.delay),
                        ease: 'easeInOut',
                      }}
                      style={{ left: `${p.left}%` }}
                      className="absolute top-0 w-1.5 h-1.5 rounded-full bg-amber-200 shadow-[0_0_8px_rgba(253,224,71,0.9)]"
                    />
                  ))}
                </>
              )}

              {activeWeather === 'rainy' && (
                <>
                  {/* Overcast Storm Tint & Mist */}
                  <div className="absolute inset-0 bg-gradient-to-b from-slate-900/38 via-sky-950/28 to-slate-950/32" />
                  <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-slate-900/45 to-transparent" />
                  {WEATHER_PARTICLES.map((p) => (
                    <motion.div
                      key={`rain-${p.id}`}
                      initial={{ y: -28, x: 0, opacity: 0.75 }}
                      animate={{ y: 455, x: -32, opacity: [0.3, 0.85, 0.25] }}
                      transition={{
                        repeat: Infinity,
                        duration: Number(p.duration) * 0.4,
                        delay: Number(p.delay) * 0.32,
                        ease: 'linear',
                      }}
                      style={{ left: `${p.left}%` }}
                      className={`absolute top-0 w-[1.5px] rounded-full bg-gradient-to-b from-sky-200/15 via-sky-300/85 to-cyan-100 ${
                        p.size === 'lg' ? 'h-5' : p.size === 'md' ? 'h-4' : 'h-3'
                      }`}
                    />
                  ))}
                  {RAIN_SPLASHES.map((splash) => (
                    <motion.div
                      key={`splash-${splash.id}`}
                      initial={{ scale: 0.2, opacity: 0.8 }}
                      animate={{ scale: [0.2, 1.4], opacity: [0.8, 0] }}
                      transition={{
                        repeat: Infinity,
                        duration: 1.15,
                        delay: parseFloat(splash.delay),
                        ease: 'easeOut',
                      }}
                      style={{ left: splash.left, bottom: splash.bottom }}
                      className="absolute w-5 h-2 rounded-full border border-sky-200/70"
                    />
                  ))}
                </>
              )}

              {activeWeather === 'snowy' && (
                <>
                  {/* Frost Vignette & Winter Chill */}
                  <div className="absolute inset-0 bg-gradient-to-b from-sky-100/14 via-cyan-100/8 to-white/15 shadow-[inset_0_0_28px_rgba(186,230,253,0.32)]" />
                  {WEATHER_PARTICLES.map((p) => (
                    <motion.div
                      key={`snow-${p.id}`}
                      initial={{ y: -20, x: 0, opacity: 0.85 }}
                      animate={{
                        y: 440,
                        x: [0, p.drift, -p.drift * 0.6, p.drift * 0.4],
                        opacity: [0.35, 0.95, 0.85, 0.2],
                      }}
                      transition={{
                        repeat: Infinity,
                        duration: Number(p.duration) * 1.45,
                        delay: Number(p.delay),
                        ease: 'linear',
                      }}
                      style={{ left: `${p.left}%` }}
                      className={`absolute top-0 rounded-full bg-white/95 shadow-[0_0_6px_rgba(224,242,254,0.9)] ${
                        p.size === 'lg'
                          ? 'w-2.5 h-2.5'
                          : p.size === 'md'
                          ? 'w-2 h-2'
                          : 'w-1.5 h-1.5 opacity-80'
                      }`}
                    />
                  ))}
                </>
              )}
            </div>

            {/* Clean viewable habitat canvas: zero headers or overlay bars inside */}

            {/* Placed Furniture Items */}
            {pet.placedFurniture.map((placed) => {
              const item = FURNITURE_SHOP.find((f) => f.id === placed.furnitureId);
              if (!item) return null;
              const isSelected = isEditRoomMode && selectedFurnitureId === placed.instanceId;
              const displaySpec = getRoomFurnitureDisplay(item);
              const depthZIndex = getRoomDepthZIndex(placed.y, Boolean(displaySpec.isWallDecor));

              return (
                <div
                  key={`${placed.instanceId}-${placed.x}-${placed.y}`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 ${isLaserMode ? 'pointer-events-none' : ''}`}
                  style={{
                    left: `${placed.x}%`,
                    top: `${placed.y}%`,
                    zIndex: isSelected ? 55 : depthZIndex,
                  }}
                >
                  <motion.div
                    drag={isEditRoomMode}
                    dragMomentum={false}
                    dragConstraints={roomContainerRef}
                    onDragEnd={(_e, info) => {
                      if (!isEditRoomMode) return;
                      if (roomContainerRef.current && onUpdateFurniturePosition) {
                        const rect = roomContainerRef.current.getBoundingClientRect();
                        const xPercent = Math.min(88, Math.max(12, placed.x + (info.offset.x / rect.width) * 100));
                        const yPercent = Math.min(86, Math.max(28, placed.y + (info.offset.y / rect.height) * 100));
                        onUpdateFurniturePosition(placed.instanceId, Math.round(xPercent), Math.round(yPercent));
                      }
                    }}
                    whileHover={isEditRoomMode ? { scale: 1.06 } : undefined}
                    onClick={(e) => handleFurnitureClick(item, placed.instanceId, placed.x, placed.y, e)}
                    className={`${
                      isEditRoomMode
                        ? 'cursor-grab active:cursor-grabbing touch-none'
                        : 'cursor-pointer'
                    } flex flex-col items-center group ${
                      isSelected ? 'ring-2 ring-amber-400 rounded-2xl p-1.5 bg-black/25' : ''
                    }`}
                  >
                    <div className="relative flex flex-col items-center pointer-events-none select-none">
                      {/* Cozy Night / Dark-Theme Lighting Glow Pools around luminous furniture */}
                      {(isNightTime ||
                        currentTheme.id === 'starlit-island' ||
                        currentTheme.id === 'infinity-nexus' ||
                        currentTheme.id === 'colosseum-arena' ||
                        currentTheme.id === 'neon-arcade' ||
                        currentTheme.id === 'cyber-matrix') &&
                        (item.id === 'meat-grill' ||
                          item.id === 'neon-arcade-cab' ||
                          item.id === 'egg-incubator' ||
                          item.id === 'digivice-pedestal' ||
                          item.id === 'sovereign-throne' ||
                          item.id === 'colosseum-trophy') && (
                          <div
                            aria-hidden="true"
                            className={`absolute -inset-6 rounded-full blur-xl pointer-events-none transition-opacity duration-500 ${
                              item.id === 'meat-grill'
                                ? 'bg-radial from-amber-500/45 via-orange-500/15 to-transparent'
                                : item.id === 'neon-arcade-cab'
                                ? 'bg-radial from-fuchsia-500/45 via-cyan-400/20 to-transparent'
                                : item.id === 'egg-incubator'
                                ? 'bg-radial from-emerald-400/40 via-cyan-300/15 to-transparent'
                                : item.id === 'digivice-pedestal'
                                ? 'bg-radial from-cyan-400/45 via-sky-500/15 to-transparent'
                                : 'bg-radial from-amber-300/40 via-yellow-500/15 to-transparent'
                            }`}
                          />
                        )}
                      <div
                        className={`relative filter drop-shadow-[0_4px_5px_rgba(0,0,0,0.5)] flex items-center justify-center transition-transform duration-300 ${
                          activeFurnitureInstanceId === placed.instanceId ? 'scale-110 brightness-110' : ''
                        }`}
                      >
                        <PixelFurnitureSprite
                          furnitureId={item.id}
                          className={displaySpec.sizeClass}
                        />
                      </div>
                      <div
                        aria-hidden="true"
                        className={`rounded-full blur-[2px] ${displaySpec.shadowClass}`}
                      />
                    </div>

                    {isEditRoomMode && (
                      <div
                        className={`flex items-center gap-1 transition-opacity bg-slate-900/95 text-white text-[9px] font-pixel px-2 py-0.5 rounded-full mt-1 border border-slate-700 shadow-lg whitespace-nowrap ${
                          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <span>{item.name}</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            sound.playAlert();
                            onRemoveFurniture(placed.instanceId);
                          }}
                          title="Remove furniture"
                          className="text-rose-400 hover:text-rose-300 ml-1 p-0.5 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </motion.div>
                </div>
              );
            })}

            {/* Friendly Drop-In Visitor inside DigiRoom */}
            {roomVisitor && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  if (roomVisitor.giftClaimed) return;
                  sound.playVisitorChime();
                  triggerHaptic('success');
                  onVisitorGift?.(roomVisitor.gift);
                  setRoomVisitor((prev) => (prev ? { ...prev, giftClaimed: true } : null));
                  setInteractMsg(`🎁 ${roomVisitor.species.name} shared a gift: ${roomVisitor.gift.label}!`);
                  setTimeout(() => setInteractMsg(null), 3200);
                }}
                style={{
                  left: `${roomVisitor.x}%`,
                  top: '83%',
                  zIndex: getRoomDepthZIndex(83),
                  transform: 'translate(-50%, -100%)',
                }}
                className={`absolute transition-[left] duration-[1800ms] ease-in-out flex flex-col items-center ${
                  isLaserMode ? 'pointer-events-none' : 'cursor-pointer'
                }`}
                title={`Tap ${roomVisitor.species.name} to greet & accept gift!`}
              >
                <div className="mb-1 bg-slate-950/90 text-amber-200 border border-amber-400/70 rounded-xl px-2 py-0.5 font-chakra text-[10px] font-bold whitespace-nowrap shadow-md">
                  {roomVisitor.giftClaimed ? `${roomVisitor.species.name}: Take care! 👋` : `🎁 ${roomVisitor.species.name}: ${roomVisitor.gift.label}`}
                </div>
                <DigimonSprite
                  species={roomVisitor.species}
                  action={roomVisitor.x < 5 || roomVisitor.x > 95 ? 'walk' : 'happy'}
                  facing={roomVisitor.facing}
                  scale={0.94}
                  showMoodIndicator={false}
                />
              </div>
            )}

            {/* Roaming 2.5D Digimon inside the room (walks left/right & back/forward with perspective depth scale) */}
            <motion.div
              animate={{
                left: `${digimonPos}%`,
                top: `${digimonDepthY}%`,
                scale: getRoomDepthScale(digimonDepthY),
              }}
              transition={{
                left: {
                  duration: roomBall || (isLaserMode && laserPointer.active) ? 0.08 : digimonAction === 'walk' ? 2.1 : 0.35,
                  ease: roomBall || (isLaserMode && laserPointer.active) ? 'linear' : 'easeInOut',
                },
                top: {
                  duration: roomBall || (isLaserMode && laserPointer.active) ? 0.08 : digimonAction === 'walk' ? 2.1 : 0.35,
                  ease: roomBall || (isLaserMode && laserPointer.active) ? 'linear' : 'easeInOut',
                },
                scale: {
                  duration: roomBall || (isLaserMode && laserPointer.active) ? 0.08 : digimonAction === 'walk' ? 2.1 : 0.35,
                  ease: roomBall || (isLaserMode && laserPointer.active) ? 'linear' : 'easeInOut',
                },
              }}
              style={{
                zIndex: getRoomDepthZIndex(digimonDepthY),
                transformOrigin: '0px 0px',
              }}
              className={`absolute w-0 h-0 ${isLaserMode ? 'pointer-events-none' : ''}`}
            >
              {/* Soft ground contact shadow anchored directly beneath feet */}
              <div
                aria-hidden="true"
                className="w-16 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/35 blur-[2px] pointer-events-none"
              />
              <div className="w-max -translate-x-1/2 -translate-y-full">
                <motion.div
                  ref={roomPetElRef}
                  animate={{ y: digimonLiftY }}
                  transition={{ y: { duration: 0.22, ease: 'easeOut' } }}
                  onPointerDown={handleRoomPetPointerDown}
                  onPointerMove={handleRoomPetPointerMove}
                  onPointerUp={handleRoomPetPointerUpOrCancel}
                  onPointerCancel={handleRoomPetPointerUpOrCancel}
                  onPointerLeave={handleRoomPetPointerUpOrCancel}
                  onClick={handleDigimonPet}
                  className={`touch-none flex flex-col items-center ${
                    isLaserMode ? 'pointer-events-none' : 'cursor-pointer'
                  }`}
                >
                <AnimatePresence>
                  {roomThought && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.85 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.85 }}
                      className="relative z-0 mb-1.5 bg-white/95 text-slate-950 border-2 border-slate-900 rounded-xl px-2.5 py-1 text-[11px] font-chakra font-bold shadow-lg max-w-[190px] text-center leading-tight pointer-events-none"
                    >
                      {roomThought}
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className="relative z-20">
                  <motion.div
                    animate={tapBounceControls}
                    style={{ transformOrigin: 'center bottom' }}
                  >
                    <DigimonSprite
                      species={species}
                      action={pet.isSleeping ? 'sleep' : digimonAction}
                      facing={digimonFacing}
                      scale={1.0}
                      hunger={pet.hunger}
                      happiness={pet.happiness}
                      energy={pet.energy}
                      poopCount={pet.poopCount}
                      isSick={pet.isSick}
                      isSleepy={isRoomSleepy}
                      isInjured={isRoomInjured}
                      canEvolve={roomCanEvolve}
                      microMood={roomMicroMood}
                      auraId={pet.stage !== 'egg' && !pet.isDead ? getActivePartnerAura(pet) : undefined}
                      showMoodIndicator={!pet.isDead && !pet.isFrozen && pet.stage !== 'egg' && !pet.isSleeping && !pet.lightsOff && !roomMicroMood}
                    />
                  </motion.div>

                  {/* Floating happy touch reaction particles */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 z-30 h-0 w-0 overflow-visible"
                  >
                    <AnimatePresence>
                      {roomTapParticles.map((p) => (
                        <motion.span
                          key={p.id}
                          initial={{
                            opacity: 0,
                            x: p.startX,
                            y: p.startY,
                            scale: 0.25,
                            rotate: 0,
                          }}
                          animate={{
                            opacity: [0, 1, 1, 0],
                            x: p.startX + p.dx,
                            y: p.startY + p.dy,
                            scale: [0.3, p.scale * 1.18, p.scale, p.scale * 0.72],
                            rotate: [0, p.rotate * 0.6, p.rotate],
                          }}
                          exit={{ opacity: 0 }}
                          transition={{
                            duration: p.duration,
                            delay: p.delay,
                            times: [0, 0.18, 0.68, 1],
                            ease: 'easeOut',
                          }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 select-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]"
                          style={{ color: p.color }}
                        >
                          {p.kind === 'heart' && (
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                              <path d="M8 14.2 6.8 13.1C2.9 9.6 0.5 7.4 0.5 4.7 0.5 2.5 2.2 0.8 4.4 0.8c1.2 0 2.4.6 3.6 1.7 1.2-1.1 2.4-1.7 3.6-1.7 2.2 0 3.9 1.7 3.9 3.9 0 2.7-2.4 4.9-6.3 8.4L8 14.2Z" />
                              <rect x="3.2" y="3" width="2" height="1.6" rx="0.8" fill="white" fillOpacity="0.6" />
                            </svg>
                          )}
                          {p.kind === 'sparkle' && (
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                              <path d="M8 0.5 9.9 6.1 15.5 8 9.9 9.9 8 15.5 6.1 9.9 0.5 8 6.1 6.1 8 0.5Z" />
                              <circle cx="8" cy="8" r="1.4" fill="white" fillOpacity="0.75" />
                            </svg>
                          )}
                          {p.kind === 'star' && (
                            <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
                              <path d="M8 0.8 10.1 5.4 15.2 6 11.4 9.5 12.4 14.6 8 12.1 3.6 14.6 4.6 9.5 0.8 6 5.9 5.4 8 0.8Z" />
                            </svg>
                          )}
                          {p.kind === 'note' && (
                            <svg width="15" height="16" viewBox="0 0 16 16" fill="currentColor">
                              <path d="M13 1.5v9.2a2.6 2.6 0 1 1-1.6-2.4V4.8L6.6 6v6a2.6 2.6 0 1 1-1.6-2.4V4.2L13 1.5Z" />
                            </svg>
                          )}
                          {p.kind === 'zzz' && (
                            <span className="font-chakra font-black text-[12px] tracking-tight leading-none">
                              Z
                            </span>
                          )}
                          {p.kind === 'puff' && (
                            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                              <path d="M8 1 9.6 5.8 14.5 4.2 11.2 8 14.5 11.8 9.6 10.2 8 15 6.4 10.2 1.5 11.8 4.8 8 1.5 4.2 6.4 5.8 8 1Z" />
                            </svg>
                          )}
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
                </motion.div>
              </div>
            </motion.div>

            {/* Interactive 2.5D Grab/Flick & Kickable Digi-Ball */}
            {roomBall && (
              <div
                onClick={(e) => e.stopPropagation()}
                onPointerDown={handleRoomBallPointerDown}
                onPointerMove={handleRoomBallPointerMove}
                onPointerUp={handleRoomBallPointerUp}
                onPointerCancel={handleRoomBallPointerUp}
                style={{
                  left: `${roomBall.x}%`,
                  top: `${roomBall.depthY}%`,
                  zIndex: getRoomDepthZIndex(roomBall.depthY),
                  transformOrigin: '50% 100%',
                  transform: `translate(-50%, -100%) scale(${getRoomDepthScale(roomBall.depthY)})`,
                }}
                title="Grab & flick the Digi-Ball!"
                className="absolute pointer-events-auto cursor-grab active:cursor-grabbing touch-none select-none p-1.5 flex flex-col items-center"
              >
                <div style={{ transform: `translateY(${roomBall.y}px) rotate(${roomBall.rotation}deg)` }}>
                  <PixelToyBallIcon className="w-8 h-8 drop-shadow-[0_4px_6px_rgba(0,0,0,0.55)]" />
                </div>
                <div
                  aria-hidden="true"
                  className="w-6 h-1.5 -mt-0.5 rounded-full bg-black/35 blur-[1.5px] pointer-events-none"
                />
              </div>
            )}

            {/* Interactive Collectible Weather Crystal */}
            {weatherCrystalReady && !isEditRoomMode && !isLaserMode && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  sound.playSuccess();
                  triggerHaptic('success');
                  onClaimWeatherCrystal?.();
                  setInteractMsg(
                    `${weatherCrystalSpec.icon} ${weatherCrystalSpec.label}: +${weatherCrystalSpec.shards} Shards, +${weatherCrystalSpec.bits} Bits, +${weatherCrystalSpec.happiness} Mood!`
                  );
                  window.setTimeout(() => setInteractMsg(null), 3200);
                }}
                style={{
                  left: activeWeatherForAutonomy === 'rainy' ? '22%' : activeWeatherForAutonomy === 'snowy' ? '76%' : '74%',
                  top: '77%',
                  zIndex: getRoomDepthZIndex(77),
                }}
                title={`Tap to harvest ${weatherCrystalSpec.label}!`}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer"
              >
                <span className="mb-1 px-2 py-0.5 rounded-full bg-slate-950/90 border border-cyan-400/70 text-[10px] font-chakra font-bold text-cyan-200 whitespace-nowrap shadow-md">
                  {weatherCrystalSpec.icon} {weatherCrystalSpec.label}
                </span>
                <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-cyan-400/90 via-indigo-400/85 to-fuchsia-400/90 border-2 border-white/80 shadow-[0_0_16px_rgba(34,211,238,0.8)] flex items-center justify-center animate-bounce group-hover:scale-110 transition-transform">
                  <Sparkles className="w-4 h-4 text-slate-950" />
                </span>
                <span className="w-7 h-1.5 mt-0.5 rounded-full bg-black/40 blur-[1.5px]" />
              </button>
            )}

            {/* Interactive Press-and-Hold Holo-Laser Dot */}
            {isLaserMode && laserPointer.active && (
              <div
                style={{
                  left: `${laserPointer.xPct}%`,
                  top: `${laserPointer.yPct}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-[60] pointer-events-none select-none flex items-center justify-center"
              >
                <span className="absolute w-9 h-9 rounded-full bg-fuchsia-400/35 animate-ping" />
                <PixelLaserOrbIcon className="w-6 h-6 drop-shadow-[0_0_12px_rgba(232,121,249,0.95)]" />
              </div>
            )}
            </div>

            {/* External Controls & Status Bar (outside viewable room area) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-2">
                <div className="bg-slate-950/80 px-2 py-0.5 rounded-xl text-slate-200 font-pixel text-[9px] sm:text-[10px] border border-slate-800 flex items-center gap-1">
                  {unlockedThemes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => stepTheme(-1)}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                      aria-label="Previous room theme"
                      title="Previous room theme"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  )}
                  <span className="px-1">{currentTheme.name}</span>
                  {unlockedThemes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => stepTheme(1)}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                      aria-label="Next room theme"
                      title="Next room theme"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div
                  className="bg-slate-950/80 p-1 rounded-xl border border-slate-800 flex flex-wrap items-center gap-1"
                  role="group"
                  aria-label="Room Toys"
                >
                  <button
                    type="button"
                    onClick={handleToggleRoomBall}
                    title={roomBall ? 'Put away Digi-Ball' : 'Toss Digi-Ball (grab & flick, or let your partner kick it!)'}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg border font-chakra text-[11px] font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap ${
                      roomBall
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                        : 'bg-slate-900/90 hover:bg-cyan-950/70 border-cyan-500/40 text-cyan-200'
                    }`}
                  >
                    <PixelToyBallIcon className="w-4 h-4" />
                    <span>{roomBall ? 'Put Ball' : 'Ball'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleLaserMode}
                    title={isLaserMode ? 'Turn off Holo-Laser' : 'Turn on Holo-Laser (press & hold in room so your partner follows it!)'}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg border font-chakra text-[11px] font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap ${
                      isLaserMode
                        ? 'bg-fuchsia-500/30 border-fuchsia-400 text-fuchsia-100 shadow-[0_0_12px_rgba(232,121,249,0.35)]'
                        : 'bg-slate-900/90 hover:bg-fuchsia-950/70 border-fuchsia-500/40 text-fuchsia-200'
                    }`}
                  >
                    <PixelLaserOrbIcon className="w-4 h-4" />
                    <span>{isLaserMode ? 'Laser On' : 'Laser'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleEditRoomMode}
                    title={isEditRoomMode ? 'Finish editing furniture layout' : 'Edit Room (drag furniture to move or remove items)'}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg border font-chakra text-[11px] font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap ${
                      isEditRoomMode
                        ? 'bg-emerald-500/30 border-emerald-400 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                        : 'bg-slate-900/90 hover:bg-emerald-950/70 border-emerald-500/45 text-emerald-200'
                    }`}
                  >
                    {isEditRoomMode ? <Check className="w-4 h-4 text-emerald-300" /> : <Pencil className="w-4 h-4 text-emerald-300" />}
                    <span>{isEditRoomMode ? 'Done Editing' : 'Edit Room'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleTakePolaroidSnapshot}
                    title="Capture & download a retro Polaroid snapshot of your Digimon in the room!"
                    className="min-h-[36px] px-2.5 py-1 rounded-lg border font-chakra text-[11px] font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap bg-slate-900/90 hover:bg-amber-950/70 border-amber-500/45 text-amber-200"
                  >
                    <Camera className="w-4 h-4 text-amber-300" />
                    <span>Snap</span>
                  </button>
                  {onSaveScrapbookCard && (
                    <button
                      type="button"
                      onClick={handleSnapScrapbookCard}
                      title="Save a collectible Partner Snapshot Card into your Digi-Memories Scrapbook!"
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border font-chakra text-[11px] font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap bg-slate-900/90 hover:bg-indigo-950/70 border-indigo-400/50 text-indigo-200"
                    >
                      <BookmarkPlus className="w-4 h-4 text-indigo-300" />
                      <span>Snap Card</span>
                    </button>
                  )}
                  {onSelectJukeboxTrack && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        setJukeboxDrawerOpen((prev) => !prev);
                      }}
                      title="Open Partner Pixel Jukebox (retro chiptune tracks + cozy room/training buffs)"
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg border font-chakra text-[11px] font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap ${
                        activeJukeboxId
                          ? 'bg-indigo-500/30 border-indigo-400 text-indigo-100'
                          : 'bg-slate-900/90 hover:bg-indigo-950/70 border-indigo-400/50 text-indigo-200'
                      }`}
                    >
                      <Radio className="w-4 h-4 text-indigo-300" />
                      <span>
                        {activeJukeboxId
                          ? JUKEBOX_TRACK_MAP[activeJukeboxId]?.name.split(' ')[0] || 'Jukebox'
                          : 'Jukebox'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {jukeboxDrawerOpen && onSelectJukeboxTrack && (
                <div className="p-2.5 rounded-xl bg-slate-950/90 border border-indigo-500/40 flex flex-wrap items-center gap-1.5 text-[11px] font-chakra">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      onSelectJukeboxTrack(null);
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer whitespace-nowrap ${
                      !activeJukeboxId
                        ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    Off
                  </button>
                  {JUKEBOX_TRACKS.map((trk) => {
                    const isPlaying = activeJukeboxId === trk.id;
                    return (
                      <button
                        key={trk.id}
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          onSelectJukeboxTrack(isPlaying ? null : trk.id);
                        }}
                        title={`${trk.name}: ${trk.buffLabel}`}
                        className={`min-h-[36px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer whitespace-nowrap ${
                          isPlaying
                            ? 'bg-indigo-400 text-slate-950 border-indigo-300'
                            : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-indigo-400/60'
                        }`}
                      >
                        {trk.name} ({trk.buffLabel})
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between sm:justify-end gap-2 text-[11px] font-chakra min-w-0">
                {interactMsg ? (
                  <span className="text-emerald-300 font-semibold truncate">{interactMsg}</span>
                ) : (
                  <span className="text-slate-400 truncate">
                    {isEditRoomMode
                      ? '🛠️ Edit Mode: Drag furniture to move or tap an item to remove.'
                      : `${activeWeatherSpec.icon} ${activeWeatherSpec.trainingEffectLabel} · Tap furniture for perks!`}
                  </span>
                )}
              </div>
            </div>

            {/* Room Furniture Set Synergies Strip */}
            <div className="px-2.5 py-2 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-chakra">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-slate-400 font-bold mr-0.5">Room Set Buffs:</span>
                {furnitureSynergies.progressBySet.map(({ spec, matchedCount, active }) => (
                  <span
                    key={spec.id}
                    title={`${spec.name}: ${spec.bonusText} (${matchedCount}/${spec.requiredCount} unique items placed)`}
                    className={`px-2 py-0.5 rounded-lg border font-semibold tabular-nums ${
                      active
                        ? spec.accentClass
                        : 'bg-slate-900/70 border-slate-800 text-slate-500'
                    }`}
                  >
                    {spec.name.replace(' Set', '')} {matchedCount}/{spec.requiredCount}
                    {active ? ` · ${spec.bonusText}` : ''}
                  </span>
                ))}
              </div>
              {weatherCrystalReady && (
                <span className="text-cyan-300 font-bold">
                  {weatherCrystalSpec.icon} Crystal Ready in Room!
                </span>
              )}
            </div>

            {roomSnapshotExport && (
              <div className="p-3 rounded-2xl bg-slate-950/90 border border-amber-500/45 flex flex-col sm:flex-row items-center gap-3">
                <img
                  src={roomSnapshotExport.dataUrl}
                  alt="Room Polaroid Snapshot PNG"
                  className="w-24 h-auto rounded-lg border border-slate-700 shadow-md shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
                  <div className="text-xs font-chakra font-bold text-amber-200">
                    Polaroid Snapshot Ready (Save or Copy PNG)
                  </div>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        sound.playButton();
                        const mode = await savePngExportFile(roomSnapshotExport);
                        if (mode === 'gallery') {
                          sound.playSuccess();
                          setInteractMsg('📸 Saved Polaroid to Gallery (Pictures/DigiPet)!');
                        } else if (mode === 'picker') {
                          sound.playSuccess();
                          setInteractMsg('💾 Polaroid PNG saved!');
                        } else if (mode === 'download') {
                          sound.playSuccess();
                          setInteractMsg('📥 Download started (use Direct Download if preview blocks downloads).');
                        } else {
                          sound.playAlert();
                          setInteractMsg('Could not save Polaroid PNG on this device.');
                        }
                      }}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-chakra font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save PNG</span>
                    </button>
                    {roomSnapshotExport.serverDownloadUrl && (
                      <a
                        href={roomSnapshotExport.serverDownloadUrl}
                        download={roomSnapshotExport.filename}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => sound.playButton()}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-chakra font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Direct Download</span>
                      </a>
                    )}
                    {typeof navigator !== 'undefined' &&
                      Boolean(navigator.clipboard?.write) &&
                      typeof ClipboardItem !== 'undefined' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await shareOrCopyPngExport(roomSnapshotExport, 'copy');
                            if (res === 'copied') {
                              sound.playSuccess();
                              setInteractMsg('📋 Snapshot copied to clipboard!');
                            } else {
                              sound.playAlert();
                              setInteractMsg('Clipboard unavailable — right-click or long-press the snapshot to save.');
                            }
                          }}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-chakra font-bold text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </button>
                      )}
                    {(Capacitor.isNativePlatform() ||
                      (typeof navigator !== 'undefined' && typeof navigator.share === 'function')) && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await shareOrCopyPngExport(roomSnapshotExport, 'share');
                          if (res === 'shared') {
                            sound.playSuccess();
                            setInteractMsg('📤 Snapshot shared!');
                          }
                        }}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/50 text-indigo-200 font-chakra font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setRoomSnapshotExport(null)}
                      className="min-h-[34px] px-2 py-1 rounded-lg text-slate-400 hover:text-white text-xs font-chakra cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: FURNITURE SHOP */}
        {activeTab === 'shop' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-2 max-h-[380px] overflow-y-auto pr-1">
            {FURNITURE_SHOP.map((item) => {
              const reqRank = item.minTamerRank ?? 1;
              const isUnlocked = rankProgress.rank >= reqRank;
              const reqTier = getTamerRankTier(reqRank);
              const isAffordable = pet.digiBits >= item.price;

              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
                    isUnlocked
                      ? 'bg-slate-950/80 border-slate-800 hover:border-emerald-500/40'
                      : 'bg-slate-950/55 border-slate-800/80 opacity-85'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`p-1.5 bg-slate-900/90 rounded-xl border border-slate-700/90 flex items-center justify-center shrink-0 ${
                        !isUnlocked ? 'grayscale opacity-70' : ''
                      }`}
                    >
                      <PixelFurnitureSprite furnitureId={item.id} className="w-12 h-12" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-chakra font-bold text-white text-sm">
                          {item.name}
                        </h4>
                        {reqRank > 1 && (
                          <span
                            className={`font-pixel text-[8px] px-1.5 py-0.5 rounded border inline-flex items-center gap-1 ${
                              isUnlocked
                                ? `${reqTier.bgClass} ${reqTier.borderClass} ${reqTier.accentClass}`
                                : 'bg-slate-900 border-slate-700 text-slate-400'
                            }`}
                          >
                            {!isUnlocked && <Lock className="w-2.5 h-2.5" />}
                            <span>RANK {reqRank}</span>
                          </span>
                        )}
                        {(() => {
                          const setSpec = FURNITURE_SYNERGY_SETS.find((s) => s.itemIds.includes(item.id));
                          if (!setSpec) return null;
                          return (
                            <span
                              title={setSpec.bonusText}
                              className={`font-chakra text-[10px] font-bold px-1.5 py-0.5 rounded border ${setSpec.accentClass}`}
                            >
                              {setSpec.name.replace(' Set', '')}
                            </span>
                          );
                        })()}
                      </div>
                      <p className="text-slate-400 text-xs mt-0.5">{item.description}</p>
                      <div className="text-amber-400 font-pixel text-[10px] mt-1 tabular-nums">
                        🪙 {item.price} BITS
                        {!isUnlocked && (
                          <span className="text-slate-400 ml-2">
                            · Requires {reqTier.title}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isUnlocked ? (
                    <button
                      disabled={!isAffordable}
                      onClick={() => handleBuy(item)}
                      className="min-h-[38px] bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-pixel text-[10px] px-3 py-2 rounded-xl font-bold whitespace-nowrap active:scale-95 transition-transform cursor-pointer shrink-0"
                    >
                      BUY &amp; PLACE
                    </button>
                  ) : (
                    <div className="min-h-[38px] px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-400 font-pixel text-[9px] flex items-center gap-1 whitespace-nowrap shrink-0">
                      <Lock className="w-3 h-3" />
                      <span>RANK {reqRank}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: THEMES */}
        {activeTab === 'themes' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-2 max-h-[380px] overflow-y-auto pr-1">
            {ROOM_THEMES.map((theme) => {
              const reqRank = theme.minTamerRank ?? 1;
              const isUnlocked = rankProgress.rank >= reqRank;
              const reqTier = getTamerRankTier(reqRank);
              const isSelected = theme.id === pet.activeRoomTheme;

              return (
                <button
                  type="button"
                  key={theme.id}
                  onClick={() => {
                    if (!isUnlocked) {
                      sound.playAlert();
                      setInteractMsg(`🔒 Requires Rank ${reqRank} (${reqTier.title}) to unlock ${theme.name}!`);
                      setTimeout(() => setInteractMsg(null), 2800);
                      return;
                    }
                    sound.playButton();
                    onChangeTheme(theme.id);
                  }}
                  className={`p-4 rounded-2xl border-2 text-left transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'bg-slate-800 border-emerald-400 shadow-lg shadow-emerald-500/20 cursor-pointer'
                      : isUnlocked
                      ? 'bg-slate-950/80 border-slate-800 hover:border-slate-700 cursor-pointer'
                      : 'bg-slate-950/55 border-slate-800/80 opacity-85 cursor-not-allowed'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="font-chakra font-bold text-white text-base truncate">
                        {theme.name}
                      </h4>
                      {isSelected ? (
                        <div className="text-emerald-400 flex items-center gap-1 font-pixel text-[9px] shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          <span>ACTIVE</span>
                        </div>
                      ) : !isUnlocked ? (
                        <div className="text-amber-300 flex items-center gap-1 font-pixel text-[9px] shrink-0 bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                          <Lock className="w-3 h-3" />
                          <span>RANK {reqRank}</span>
                        </div>
                      ) : reqRank > 1 ? (
                        <span
                          className={`font-pixel text-[8px] px-1.5 py-0.5 rounded border shrink-0 ${reqTier.bgClass} ${reqTier.borderClass} ${reqTier.accentClass}`}
                        >
                          RANK {reqRank} UNLOCKED
                        </span>
                      ) : null}
                    </div>
                    <p className="text-slate-400 text-xs">{theme.description}</p>
                    {!isUnlocked && (
                      <p className="text-[11px] font-chakra font-semibold text-amber-300 mt-1">
                        Unlocks at Rank {reqRank} · {reqTier.title} ({reqTier.minScore} Tamer Score)
                      </p>
                    )}
                  </div>
                  <div
                    className={`h-20 w-full rounded-xl bg-gradient-to-r ${theme.skyColor} mt-3 border border-black/40 relative overflow-hidden ${
                      !isUnlocked ? 'opacity-60 grayscale-[45%]' : ''
                    }`}
                  >
                    {getRoomHdBackground(theme.id) && (
                      <img
                        src={getRoomHdBackground(theme.id)}
                        alt={theme.name}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover object-bottom"
                      />
                    )}
                    {!isUnlocked && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-950/50">
                        <Lock className="w-4 h-4 text-slate-200" />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
