import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { DigimonSpecies, DigiEggInfo, PartnerAuraId, SpriteMicroMood } from '../types/digimon';
import { 
  YUKIMIBOTAMON_SPRITESHEET_PATH,
  BOTAMON_FRAMES 
} from '../utils/battleSpiritSprites';
import { NEW_DIGIMON_SPRITES, SpriteFrame } from '../utils/newDigimonSprites';
import { getEffectiveSpriteConfig, normalizeDigidestinedSheetPath } from '../utils/customSpriteManager';
import { resolvePackedAssetUrl } from '../utils/assetPack';
import {
  PixelBananaIcon,
  PixelBerryIcon,
  PixelBroccoliIcon,
  PixelCarrotIcon,
  PixelFishIcon,
  PixelMeatIcon,
  PixelMelonIcon,
  PixelMushroomIcon,
  PixelSirloinIcon,
  PixelVitaminIcon,
} from './PixelItemIcons';
import { PartnerAuraLayer } from './PartnerAuraLayer';
import { Classic2DEggView, Classic2DSpriteView } from './Classic2DSprite';
import {
  SpriteArtMode,
  is2DExclusiveEgg,
  resolveClassic2DEggUrl,
  resolveClassic2DSprite,
  shouldUseClassic2DSprite,
  useSpriteArtMode,
} from '../utils/classic2dSprites';

// Cached HTMLImageElement loader so spritesheet frames blit onto native-pixel canvases
// without reallocating oversized DOM/GPU textures mid-attack.
const spriteImageCache = new Map<string, HTMLImageElement>();
const spriteImageListeners = new Map<string, Set<() => void>>();

function acquireSpriteImage(rawSrc: string, onLoad: () => void): HTMLImageElement | null {
  const src = normalizeDigidestinedSheetPath(rawSrc);
  if (typeof window === 'undefined' || !src) return null;
  const cached = spriteImageCache.get(src);
  if (cached) {
    if (cached.complete && cached.naturalWidth > 0) {
      return cached;
    }
    let listeners = spriteImageListeners.get(src);
    if (!listeners) {
      listeners = new Set();
      spriteImageListeners.set(src, listeners);
    }
    listeners.add(onLoad);
    return null;
  }

  const img = new Image();
  spriteImageCache.set(src, img);
  const listeners = new Set<() => void>([onLoad]);
  spriteImageListeners.set(src, listeners);

  const flush = () => {
    const activeListeners = spriteImageListeners.get(src);
    if (!activeListeners) return;
    spriteImageListeners.delete(src);
    activeListeners.forEach((cb) => cb());
  };

  img.onload = flush;
  img.onerror = () => {
    spriteImageListeners.delete(src);
  };
  img.src = resolvePackedAssetUrl(src);

  if (img.complete && img.naturalWidth > 0) {
    spriteImageListeners.delete(src);
    return img;
  }
  return null;
}

function unsubscribeSpriteImage(rawSrc: string, onLoad: () => void) {
  const src = normalizeDigidestinedSheetPath(rawSrc);
  const listeners = spriteImageListeners.get(src);
  if (listeners) {
    listeners.delete(onLoad);
  }
}

interface CachedFrameResult {
  url: string | null;
  filterApplied: boolean;
  tainted: boolean;
}

const MAX_FRAME_CACHE_ENTRIES = 1200;
const frameDataUrlCache = new Map<string, CachedFrameResult>();
let scratchFrameCanvas: HTMLCanvasElement | null = null;

function getCroppedFrameDataUrl(
  rawSheetSrc: string,
  frame: SpriteFrame,
  filter?: string
): CachedFrameResult {
  const sheetSrc = normalizeDigidestinedSheetPath(rawSheetSrc);
  if (typeof document === 'undefined' || !sheetSrc || frame.w <= 0 || frame.h <= 0) {
    return { url: null, filterApplied: false, tainted: false };
  }

  const filterKey = filter || '';
  const cacheKey = `${sheetSrc}|${frame.x},${frame.y},${frame.w},${frame.h},${frame.rotate || 0}|${filterKey}`;
  const cached = frameDataUrlCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const img = spriteImageCache.get(sheetSrc);
  if (!img || !img.complete || img.naturalWidth === 0) {
    return { url: null, filterApplied: false, tainted: false };
  }

  const isRot90 = frame.rotate === 90 || frame.rotate === -90 || frame.rotate === 270;
  const destW = Math.max(1, Math.round(isRot90 ? frame.h : frame.w));
  const destH = Math.max(1, Math.round(isRot90 ? frame.w : frame.h));

  if (!scratchFrameCanvas) {
    scratchFrameCanvas = document.createElement('canvas');
  }
  scratchFrameCanvas.width = destW;
  scratchFrameCanvas.height = destH;
  const ctx = scratchFrameCanvas.getContext('2d');
  if (!ctx) {
    return { url: null, filterApplied: false, tainted: true };
  }

  ctx.clearRect(0, 0, destW, destH);
  ctx.imageSmoothingEnabled = false;

  let filterApplied = false;
  if (filterKey && 'filter' in ctx) {
    try {
      ctx.filter = filterKey;
      filterApplied = true;
    } catch {
      filterApplied = false;
    }
  } else {
    filterApplied = !filterKey;
  }

  if (frame.rotate) {
    ctx.save();
    ctx.translate(destW * 0.5, destH * 0.5);
    ctx.rotate((frame.rotate * Math.PI) / 180);
    ctx.drawImage(
      img,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      -frame.w * 0.5,
      -frame.h * 0.5,
      frame.w,
      frame.h
    );
    ctx.restore();
  } else {
    ctx.drawImage(
      img,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      0,
      0,
      frame.w,
      frame.h
    );
  }

  if ('filter' in ctx) {
    try {
      ctx.filter = 'none';
    } catch {}
  }

  try {
    const url = scratchFrameCanvas.toDataURL('image/png');
    if (frameDataUrlCache.size >= MAX_FRAME_CACHE_ENTRIES) {
      const oldestKey = frameDataUrlCache.keys().next().value;
      if (oldestKey) frameDataUrlCache.delete(oldestKey);
    }
    const result: CachedFrameResult = { url, filterApplied, tainted: false };
    frameDataUrlCache.set(cacheKey, result);
    return result;
  } catch {
    const fallbackResult: CachedFrameResult = { url: null, filterApplied: false, tainted: true };
    frameDataUrlCache.set(cacheKey, fallbackResult);
    return fallbackResult;
  }
}

interface PixelSpriteCanvasProps {
  sheetSrc: string;
  frame: SpriteFrame;
  canvasW: number;
  canvasH: number;
  drawX: number;
  drawY: number;
  displayW: number;
  displayH: number;
  style?: React.CSSProperties;
  filter?: string;
}

const PixelSpriteCanvasFallback: React.FC<PixelSpriteCanvasProps> = ({
  sheetSrc,
  frame,
  canvasW,
  canvasH,
  drawX,
  drawY,
  displayW,
  displayH,
  style,
  filter,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageReadyTick, setImageReadyTick] = useState(0);

  const resolvedSheetSrc = normalizeDigidestinedSheetPath(sheetSrc);

  useEffect(() => {
    if (!resolvedSheetSrc) return;
    let cancelled = false;
    const notify = () => {
      if (!cancelled) setImageReadyTick((t) => t + 1);
    };
    const ready = acquireSpriteImage(resolvedSheetSrc, notify);
    if (ready) {
      setImageReadyTick((t) => t + 1);
    }
    return () => {
      cancelled = true;
      unsubscribeSpriteImage(resolvedSheetSrc, notify);
    };
  }, [resolvedSheetSrc]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasW, canvasH);
    const img = spriteImageCache.get(resolvedSheetSrc);
    if (!img || !img.complete || img.naturalWidth === 0 || frame.w <= 0 || frame.h <= 0) {
      return;
    }

    ctx.imageSmoothingEnabled = false;
    if (frame.rotate) {
      const isRot90 = frame.rotate === 90 || frame.rotate === -90 || frame.rotate === 270;
      const destW = isRot90 ? frame.h : frame.w;
      const destH = isRot90 ? frame.w : frame.h;
      const cx = drawX + destW * 0.5;
      const cy = drawY + destH * 0.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((frame.rotate * Math.PI) / 180);
      ctx.drawImage(
        img,
        frame.x,
        frame.y,
        frame.w,
        frame.h,
        -frame.w * 0.5,
        -frame.h * 0.5,
        frame.w,
        frame.h
      );
      ctx.restore();
    } else {
      ctx.drawImage(
        img,
        frame.x,
        frame.y,
        frame.w,
        frame.h,
        drawX,
        drawY,
        frame.w,
        frame.h
      );
    }
  }, [sheetSrc, frame, canvasW, canvasH, drawX, drawY, imageReadyTick]);

  return (
    <canvas
      ref={canvasRef}
      width={canvasW}
      height={canvasH}
      className="pixel-art max-w-none max-h-none pointer-events-none select-none"
      style={{
        width: `${displayW}px`,
        height: `${displayH}px`,
        maxWidth: 'none',
        maxHeight: 'none',
        imageRendering: 'pixelated',
        filter,
        ...style,
      }}
    />
  );
};

interface PixelSpriteFrameProps {
  sheetSrc: string;
  frame: SpriteFrame;
  frameDisplayW: number;
  frameDisplayH: number;
  frameLeftPx: number;
  frameTopPx: number;
  fallbackCanvasW: number;
  fallbackCanvasH: number;
  fallbackDrawX: number;
  fallbackDrawY: number;
  fallbackDisplayW: number;
  fallbackDisplayH: number;
  fallbackStyle?: React.CSSProperties;
  filter?: string;
}

const PixelSpriteFrame: React.FC<PixelSpriteFrameProps> = ({
  sheetSrc,
  frame,
  frameDisplayW,
  frameDisplayH,
  frameLeftPx,
  frameTopPx,
  fallbackCanvasW,
  fallbackCanvasH,
  fallbackDrawX,
  fallbackDrawY,
  fallbackDisplayW,
  fallbackDisplayH,
  fallbackStyle,
  filter,
}) => {
  const [, setImageReadyTick] = useState(0);

  useEffect(() => {
    if (!sheetSrc) return;
    let cancelled = false;
    const notify = () => {
      if (!cancelled) setImageReadyTick((t) => t + 1);
    };
    const ready = acquireSpriteImage(sheetSrc, notify);
    if (ready) {
      setImageReadyTick((t) => t + 1);
    }
    return () => {
      cancelled = true;
      unsubscribeSpriteImage(sheetSrc, notify);
    };
  }, [sheetSrc]);

  const cropped = getCroppedFrameDataUrl(sheetSrc, frame, filter);

  if (cropped.tainted) {
    return (
      <PixelSpriteCanvasFallback
        sheetSrc={sheetSrc}
        frame={frame}
        canvasW={fallbackCanvasW}
        canvasH={fallbackCanvasH}
        drawX={fallbackDrawX}
        drawY={fallbackDrawY}
        displayW={fallbackDisplayW}
        displayH={fallbackDisplayH}
        style={fallbackStyle}
        filter={filter}
      />
    );
  }

  if (!cropped.url) {
    return null;
  }

  return (
    <img
      src={cropped.url}
      alt=""
      draggable={false}
      decoding="sync"
      className="pixel-art max-w-none max-h-none pointer-events-none select-none"
      style={{
        position: 'absolute',
        left: `${frameLeftPx}px`,
        top: `${frameTopPx}px`,
        width: `${frameDisplayW}px`,
        height: `${frameDisplayH}px`,
        maxWidth: 'none',
        maxHeight: 'none',
        imageRendering: 'pixelated',
        filter: cropped.filterApplied ? undefined : filter,
      }}
    />
  );
};

export type DigimonPose = 
  | 'standing' 
  | 'walking' 
  | 'sitting' 
  | 'training' 
  | 'attack_melee'
  | 'attack_ranged'
  | 'pooping' 
  | 'eating' 
  | 'sleeping' 
  | 'sick' 
  | 'faint'
  | 'happy'
  | 'hatching'
  | 'dead';

interface DigimonSpriteProps {
  species?: DigimonSpecies;
  egg?: DigiEggInfo;
  action?:
    | 'idle'
    | 'walk'
    | 'eat'
    | 'sleep'
    | 'sick'
    | 'faint'
    | 'attack'
    | 'attack_melee'
    | 'attack_ranged'
    | 'happy'
    | 'cheer'
    | 'sit'
    | 'poop'
    | 'train'
    | 'hatch'
    | 'dead';
  pose?: DigimonPose;
  eatItem?: 'meat' | 'vitamin' | 'sirloin' | 'mushroom' | 'berry' | 'carrot' | 'broccoli' | 'banana' | 'melon' | 'fish';
  isCracking?: boolean;
  scale?: number;
  facing?: 'left' | 'right';
  lcdMode?: boolean;
  hunger?: number;
  happiness?: number;
  energy?: number;
  poopCount?: number;
  isSick?: boolean;
  isSleepy?: boolean;
  isInjured?: boolean;
  canEvolve?: boolean;
  showMoodIndicator?: boolean;
  microMood?: SpriteMicroMood | null;
  auraId?: PartnerAuraId | null;
  isOverclocked?: boolean;
  forceSpriteMode?: SpriteArtMode;
  onClick?: () => void;
  className?: string;
}

type NeedKind =
  | 'meat'
  | 'poop'
  | 'zzz'
  | 'sweat'
  | 'bandaid'
  | 'needle'
  | 'evo'
  | 'fly'
  | 'heart'
  | 'question';

const NEED_TOOLTIPS: Record<NeedKind, string> = {
  meat: 'Hungry! Feed Big Meat or treats',
  poop: 'Has pooped! Flush to clean up',
  zzz: 'Sleepy! Turn off the lights to rest',
  sweat: 'Low Energy! Rest, sleep, or feed Energy items',
  bandaid: 'Injured (Low Battle HP)! Heal with Recovery Disks or rest',
  needle: 'Sick! Cure with Vitamin / Medicine or Omni-Disk',
  evo: 'Ready to Digivolve!',
  fly: 'Critically unhappy! Pet, play, or feed treats',
  heart: 'Happy & Well-Fed',
  question: 'Curious / Peckish',
};

function getActiveDigimonNeeds(params: {
  hunger?: number;
  happiness?: number;
  energy?: number;
  poopCount?: number;
  isSick?: boolean;
  isSleepy?: boolean;
  isInjured?: boolean;
  canEvolve?: boolean;
}): NeedKind[] {
  const needs: NeedKind[] = [];
  if (params.isSick) needs.push('needle');
  if (params.isInjured) needs.push('bandaid');
  if ((params.poopCount ?? 0) > 0) needs.push('poop');
  if (typeof params.hunger === 'number' && params.hunger <= 25) needs.push('meat');
  if (typeof params.energy === 'number' && params.energy <= 25) needs.push('sweat');
  if (params.isSleepy) needs.push('zzz');
  if (typeof params.happiness === 'number' && params.happiness <= 20) needs.push('fly');
  if (params.canEvolve) needs.push('evo');
  return needs;
}

function getAmbientMoodKind(hunger?: number, happiness?: number): NeedKind | null {
  if (typeof hunger !== 'number' && typeof happiness !== 'number') return null;
  const h = typeof hunger === 'number' ? hunger : 80;
  const hap = typeof happiness === 'number' ? happiness : 80;

  if (h <= 40 || hap <= 45) return 'sweat';
  if (h < 70 || hap < 70) return 'question';
  return 'heart';
}

const PixelMoodIcon: React.FC<{ mood: NeedKind }> = ({ mood }) => {
  if (mood === 'meat') {
    return (
      <svg viewBox="0 0 16 16" className="w-4 h-4" shapeRendering="crispEdges">
        <rect x="2" y="5" width="2" height="5" fill="#fef3c7" />
        <rect x="1" y="4" width="2" height="2" fill="#fde68a" />
        <rect x="1" y="9" width="2" height="2" fill="#fde68a" />
        <rect x="4" y="3" width="9" height="9" fill="#9a3412" />
        <rect x="5" y="4" width="8" height="7" fill="#dc2626" />
        <rect x="11" y="5" width="3" height="5" fill="#ea580c" />
        <rect x="6" y="5" width="3" height="2" fill="#fca5a5" />
        <rect x="6" y="8" width="2" height="2" fill="#fef3c7" />
      </svg>
    );
  }
  if (mood === 'poop') {
    return (
      <svg viewBox="0 0 16 16" className="w-4 h-4" shapeRendering="crispEdges">
        <rect x="7" y="2" width="2" height="2" fill="#78350f" />
        <rect x="5" y="4" width="6" height="3" fill="#92400e" />
        <rect x="6" y="4" width="2" height="1" fill="#d97706" />
        <rect x="3" y="7" width="10" height="3" fill="#78350f" />
        <rect x="4" y="7" width="3" height="1" fill="#b45309" />
        <rect x="2" y="10" width="12" height="4" fill="#451a03" />
        <rect x="3" y="10" width="10" height="2" fill="#92400e" />
        <rect x="5" y="10" width="1" height="2" fill="#0f172a" />
        <rect x="10" y="10" width="1" height="2" fill="#0f172a" />
      </svg>
    );
  }
  if (mood === 'zzz') {
    return (
      <svg viewBox="0 0 16 16" className="w-4 h-4" shapeRendering="crispEdges">
        {/* Large Z */}
        <rect x="2" y="8" width="5" height="1" fill="#0284c7" />
        <rect x="5" y="9" width="2" height="1" fill="#0284c7" />
        <rect x="4" y="10" width="2" height="1" fill="#0284c7" />
        <rect x="3" y="11" width="2" height="1" fill="#0284c7" />
        <rect x="2" y="12" width="5" height="2" fill="#0369a1" />
        {/* Mid Z */}
        <rect x="7" y="4" width="4" height="1" fill="#2563eb" />
        <rect x="9" y="5" width="1" height="1" fill="#2563eb" />
        <rect x="8" y="6" width="1" height="1" fill="#2563eb" />
        <rect x="7" y="7" width="4" height="1" fill="#1d4ed8" />
        {/* Small Z */}
        <rect x="11" y="1" width="3" height="1" fill="#4f46e5" />
        <rect x="12" y="2" width="1" height="1" fill="#4f46e5" />
        <rect x="11" y="3" width="3" height="1" fill="#4338ca" />
      </svg>
    );
  }
  if (mood === 'bandaid') {
    return (
      <svg viewBox="0 0 16 16" className="w-4 h-4" shapeRendering="crispEdges">
        <rect x="2" y="5" width="12" height="6" fill="#92400e" />
        <rect x="3" y="6" width="10" height="4" fill="#fcd34d" />
        <rect x="6" y="6" width="4" height="4" fill="#fef3c7" />
        <rect x="7" y="7" width="2" height="2" fill="#ef4444" />
        <rect x="4" y="7" width="1" height="1" fill="#b45309" />
        <rect x="4" y="9" width="1" height="1" fill="#b45309" />
        <rect x="11" y="7" width="1" height="1" fill="#b45309" />
        <rect x="11" y="9" width="1" height="1" fill="#b45309" />
      </svg>
    );
  }
  if (mood === 'needle') {
    return (
      <svg viewBox="0 0 16 16" className="w-4 h-4" shapeRendering="crispEdges">
        {/* Needle tip */}
        <rect x="1" y="13" width="2" height="2" fill="#64748b" />
        <rect x="3" y="11" width="2" height="2" fill="#94a3b8" />
        {/* Barrel */}
        <rect x="5" y="7" width="5" height="5" fill="#0f172a" />
        <rect x="6" y="8" width="3" height="3" fill="#e2e8f0" />
        <rect x="6" y="9" width="2" height="2" fill="#22c55e" />
        {/* Plunger */}
        <rect x="10" y="4" width="2" height="3" fill="#cbd5e1" />
        <rect x="11" y="2" width="3" height="3" fill="#ef4444" />
        <rect x="9" y="6" width="3" height="1" fill="#475569" />
      </svg>
    );
  }
  if (mood === 'evo') {
    return (
      <svg viewBox="0 0 16 16" className="w-4 h-4" shapeRendering="crispEdges">
        {/* Digimon World "Black form" silhouette with evo sparkle */}
        <rect x="3" y="2" width="2" height="3" fill="#1e293b" />
        <rect x="11" y="2" width="2" height="3" fill="#1e293b" />
        <rect x="4" y="4" width="8" height="7" fill="#0f172a" />
        <rect x="5" y="6" width="2" height="2" fill="#fbbf24" />
        <rect x="9" y="6" width="2" height="2" fill="#fbbf24" />
        <rect x="3" y="11" width="10" height="3" fill="#0f172a" />
        <rect x="1" y="5" width="2" height="2" fill="#f59e0b" />
        <rect x="13" y="5" width="2" height="2" fill="#f59e0b" />
      </svg>
    );
  }
  if (mood === 'fly') {
    return (
      <svg viewBox="0 0 16 16" className="w-4 h-4" shapeRendering="crispEdges">
        {/* Buzzing wings */}
        <rect x="2" y="3" width="4" height="3" fill="#cbd5e1" />
        <rect x="10" y="3" width="4" height="3" fill="#cbd5e1" />
        <rect x="3" y="4" width="2" height="1" fill="#ffffff" />
        <rect x="11" y="4" width="2" height="1" fill="#ffffff" />
        {/* Body */}
        <rect x="6" y="5" width="4" height="6" fill="#0f172a" />
        <rect x="7" y="6" width="2" height="2" fill="#ef4444" />
        {/* Legs & buzz lines */}
        <rect x="4" y="9" width="2" height="2" fill="#334155" />
        <rect x="10" y="9" width="2" height="2" fill="#334155" />
        <rect x="1" y="10" width="2" height="1" fill="#64748b" />
        <rect x="13" y="10" width="2" height="1" fill="#64748b" />
      </svg>
    );
  }
  if (mood === 'heart') {
    return (
      <svg viewBox="0 0 16 16" className="w-4 h-4" shapeRendering="crispEdges">
        <rect x="2" y="2" width="4" height="2" fill="#9f1239" />
        <rect x="10" y="2" width="4" height="2" fill="#9f1239" />
        <rect x="1" y="4" width="14" height="4" fill="#f43f5e" />
        <rect x="3" y="3" width="3" height="2" fill="#fb7185" />
        <rect x="10" y="3" width="3" height="2" fill="#fb7185" />
        <rect x="3" y="4" width="2" height="2" fill="#ffe4e6" />
        <rect x="2" y="8" width="12" height="2" fill="#e11d48" />
        <rect x="4" y="10" width="8" height="2" fill="#e11d48" />
        <rect x="6" y="12" width="4" height="2" fill="#be123c" />
        <rect x="7" y="14" width="2" height="1" fill="#9f1239" />
      </svg>
    );
  }
  if (mood === 'sweat') {
    return (
      <svg viewBox="0 0 16 16" className="w-4 h-4" shapeRendering="crispEdges">
        <rect x="7" y="1" width="2" height="2" fill="#0369a1" />
        <rect x="6" y="3" width="4" height="2" fill="#38bdf8" />
        <rect x="5" y="5" width="6" height="3" fill="#38bdf8" />
        <rect x="4" y="8" width="8" height="4" fill="#0ea5e9" />
        <rect x="5" y="12" width="6" height="2" fill="#0284c7" />
        <rect x="6" y="14" width="4" height="1" fill="#0369a1" />
        <rect x="6" y="6" width="2" height="3" fill="#e0f2fe" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="w-4 h-4" shapeRendering="crispEdges">
      <rect x="2" y="1" width="12" height="14" rx="3" fill="#0f172a" opacity="0.88" />
      <rect x="5" y="3" width="6" height="2" fill="#fbbf24" />
      <rect x="9" y="5" width="2" height="2" fill="#fbbf24" />
      <rect x="7" y="7" width="2" height="3" fill="#fde047" />
      <rect x="7" y="11" width="2" height="2" fill="#fde047" />
    </svg>
  );
};

function sampleEvenly<T>(items: T[], maxCount: number): T[] {
  if (items.length <= maxCount) return items;
  if (maxCount <= 1) return items.slice(0, 1);
  const picked: T[] = [];
  for (let i = 0; i < maxCount; i++) {
    const idx = Math.min(items.length - 1, Math.round((i / (maxCount - 1)) * (items.length - 1)));
    picked.push(items[idx]);
  }
  return picked;
}

function resolvePoseFrames(
  config: NonNullable<ReturnType<typeof getEffectiveSpriteConfig>>,
  activePose: DigimonPose
): SpriteFrame[] {
  const standing = config.frames.standing || [];
  const walking = config.frames.walking || standing;
  const training = config.frames.training || standing;

  if (activePose === 'attack_melee') {
    const dedicatedMelee = config.frames.attack_melee;
    if (dedicatedMelee && dedicatedMelee.length > 0) {
      return dedicatedMelee;
    }
    const baseW = config.stageWidth || standing[0]?.w || training[0]?.w || 48;
    const baseH = config.stageHeight || standing[0]?.h || training[0]?.h || 48;
    const compactTrain = training.filter((f) => {
      const rot = f.rotate === 90 || f.rotate === -90 || f.rotate === 270;
      const fw = rot ? f.h : f.w;
      const fh = rot ? f.w : f.h;
      return fw <= baseW * 1.48 && fh <= baseH * 1.75;
    });
    const meleeSource =
      compactTrain.length >= 3
        ? compactTrain
        : training.slice(0, Math.max(3, Math.ceil(training.length * 0.45)));

    const dashFrames =
      walking.length >= 3
        ? [
            walking[0],
            walking[Math.floor(walking.length * 0.45)],
            walking[walking.length - 1],
          ]
        : walking.slice(0, 2);

    const strikeSample = sampleEvenly(meleeSource, 5);
    const peakIdx = Math.max(0, strikeSample.length - 2);
    const peakStrike = strikeSample[peakIdx] || strikeSample[0];
    const settleFrame = standing[0] || meleeSource[0];
    const sequence = [
      ...dashFrames,
      ...strikeSample,
      ...(peakStrike ? [peakStrike] : []),
      ...(settleFrame ? [settleFrame] : []),
    ].filter(Boolean);
    return sequence.length > 0 ? sequence : standing;
  }

  if (activePose === 'attack_ranged') {
    const dedicatedRanged = config.frames.attack_ranged;
    if (dedicatedRanged && dedicatedRanged.length > 0) {
      return dedicatedRanged;
    }
    if (training.length <= 1) return training.length > 0 ? training : standing;
    const splitIdx = Math.max(2, Math.floor(training.length * 0.35));
    const windupPart = sampleEvenly(training.slice(0, splitIdx), 3);
    const castPart = sampleEvenly(training.slice(splitIdx), 6);
    // Find widest/most-extended emission frame to emphasize ranged release
    let widestFrame = castPart[0] || training[training.length - 1];
    let widestW = 0;
    for (const f of castPart) {
      const rot = f.rotate === 90 || f.rotate === -90 || f.rotate === 270;
      const fw = rot ? f.h : f.w;
      if (fw >= widestW) {
        widestW = fw;
        widestFrame = f;
      }
    }
    const sequence = [
      ...windupPart,
      ...castPart.slice(0, Math.max(1, castPart.length - 1)),
      widestFrame,
      castPart[castPart.length - 1] || standing[0],
    ].filter(Boolean);
    return sequence.length > 0 ? sequence : standing;
  }

  const poseKey =
    activePose === 'pooping'
      ? 'sitting'
      : activePose === 'faint'
      ? 'sick'
      : activePose === 'hatching' || activePose === 'dead'
      ? 'standing'
      : activePose;
  const resolved = config.frames[poseKey] || standing;
  if (
    activePose === 'sitting' &&
    resolved.length >= 3 &&
    Math.abs((resolved[1]?.offsetY || 0) - (resolved[0]?.offsetY || 0)) >= 2
  ) {
    return resolved.slice(1);
  }
  return resolved;
}

export const DigimonSprite: React.FC<DigimonSpriteProps> = ({
  species,
  egg,
  action = 'idle',
  pose,
  eatItem = 'meat',
  isCracking = false,
  scale = 1,
  facing = 'right',
  lcdMode = false,
  hunger,
  happiness,
  energy,
  poopCount,
  isSick,
  isSleepy,
  isInjured,
  canEvolve,
  showMoodIndicator = true,
  microMood = null,
  auraId = null,
  isOverclocked = false,
  forceSpriteMode,
  onClick,
  className = '',
}) => {
  const globalSpriteArtMode = useSpriteArtMode();
  const spriteArtMode = forceSpriteMode ?? globalSpriteArtMode;
  // Determine active pose
  const activePose: DigimonPose = pose || (
    action === 'walk' ? 'walking' :
    action === 'eat' ? 'eating' :
    action === 'sleep' ? 'sleeping' :
    action === 'sick' ? 'sick' :
    action === 'faint' ? 'faint' :
    action === 'attack_melee' ? 'attack_melee' :
    action === 'attack_ranged' || action === 'attack' ? 'attack_ranged' :
    action === 'train' ? 'training' :
    action === 'happy' || action === 'cheer' ? 'happy' :
    action === 'sit' ? 'sitting' :
    action === 'poop' ? 'pooping' :
    action === 'hatch' ? 'hatching' :
    action === 'dead' ? 'dead' :
    'standing'
  );

  // Frame animation counter keyed by pose+species so pose transitions never paint a 1-frame stale index
  const spriteLookupKey = `${activePose}-${species?.spriteId || species?.id || 'none'}-${facing}`;
  const [frameState, setFrameState] = useState<{ key: string; idx: number }>({
    key: spriteLookupKey,
    idx: 0,
  });
  const frameIndex = frameState.key === spriteLookupKey ? frameState.idx : 0;
  const [eatBeat, setEatBeat] = useState<number>(0);
  const [spriteRevision, setSpriteRevision] = useState<number>(0);
  const [moodPulseKey, setMoodPulseKey] = useState<number>(0);
  const [isMoodVisible, setIsMoodVisible] = useState<boolean>(false);
  const [needCycleIdx, setNeedCycleIdx] = useState<number>(0);
  const [eggImgFailedId, setEggImgFailedId] = useState<string | null>(null);

  const canShowMood =
    showMoodIndicator &&
    !egg &&
    Boolean(species) &&
    (activePose === 'standing' ||
      activePose === 'walking' ||
      activePose === 'sitting' ||
      activePose === 'sick');

  const activeNeeds = canShowMood
    ? getActiveDigimonNeeds({
        hunger,
        happiness,
        energy,
        poopCount,
        isSick,
        isSleepy,
        isInjured,
        canEvolve,
      })
    : [];
  const activeNeedsKey = activeNeeds.join(',');
  const activeNeed: NeedKind | null =
    activeNeeds.length > 0 ? activeNeeds[needCycleIdx % activeNeeds.length] : null;
  const ambientMood = canShowMood && activeNeeds.length === 0 ? getAmbientMoodKind(hunger, happiness) : null;

  // Cycle active Digimon World Needs bubbles continuously when 2+ needs are active
  useEffect(() => {
    setNeedCycleIdx(0);
    if (!canShowMood || activeNeeds.length <= 1) return;
    const cycleTimer = window.setInterval(() => {
      setNeedCycleIdx((i) => (i + 1) % activeNeeds.length);
    }, 2600);
    return () => window.clearInterval(cycleTimer);
  }, [canShowMood, activeNeedsKey, activeNeeds.length]);

  // Periodic floating ambient mood pulse above the Digimon's head (when no urgent need bubble is active)
  useEffect(() => {
    if (!canShowMood || activeNeeds.length > 0 || !ambientMood) {
      setIsMoodVisible(false);
      return;
    }

    let hideTimeout: number | undefined;
    let intervalId: number | undefined;

    const triggerPulse = () => {
      setMoodPulseKey((k) => k + 1);
      setIsMoodVisible(true);
      if (hideTimeout) window.clearTimeout(hideTimeout);
      hideTimeout = window.setTimeout(() => {
        setIsMoodVisible(false);
      }, 2200);
    };

    const initialTimer = window.setTimeout(() => {
      triggerPulse();
      const repeatMs = ambientMood === 'sweat' ? 16000 : 22000;
      intervalId = window.setInterval(triggerPulse, repeatMs);
    }, 3500);

    return () => {
      window.clearTimeout(initialTimer);
      if (hideTimeout) window.clearTimeout(hideTimeout);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [canShowMood, activeNeeds.length, ambientMood]);

  // Listen for custom sprite edits from Sprite Studio
  useEffect(() => {
    const handleUpdate = () => {
      setSpriteRevision((r) => r + 1);
    };
    window.addEventListener('digipet-sprites-updated', handleUpdate);
    return () => window.removeEventListener('digipet-sprites-updated', handleUpdate);
  }, []);

  // Eating chomp cycle: 4 distinct beats (0: ready, 1: bite 1, 2: bite 2, 3: yum/swallow)
  useEffect(() => {
    if (activePose !== 'eating') {
      setEatBeat(0);
      return;
    }
    setEatBeat(0);
    const beatTimer = setInterval(() => {
      setEatBeat((prev) => (prev + 1) % 4);
    }, 420);
    return () => clearInterval(beatTimer);
  }, [activePose, species?.id]);

  useEffect(() => {
    setFrameState({ key: spriteLookupKey, idx: 0 });

    let count = 4;
    let hasSharedStage = false;
    const spriteLookupId = species?.spriteId || species?.id;
    const config = spriteLookupId ? getEffectiveSpriteConfig(spriteLookupId) : undefined;
    if (config) {
      const frames = resolvePoseFrames(config, activePose);
      count = Math.max(1, frames.length);
      hasSharedStage = Boolean(config.stageWidth && config.stageHeight);
    }

    if (count <= 1) return;

    // Faint (sleeping/sick/faint) and battle attacks play through cleanly once per trigger and settle on last frame.
    const isPlayOncePose =
      activePose === 'sleeping' ||
      activePose === 'sick' ||
      activePose === 'faint' ||
      activePose === 'attack_melee' ||
      activePose === 'attack_ranged';

    const intervalTime =
      activePose === 'eating'
        ? 210
        : activePose === 'sitting' || activePose === 'pooping'
        ? 380
        : activePose === 'attack_melee'
        ? 52
        : activePose === 'attack_ranged'
        ? 58
        : hasSharedStage || count >= 8
        ? 62.5
        : activePose === 'walking'
        ? 140
        : activePose === 'training'
        ? 150
        : 320;

    const timer = setInterval(() => {
      setFrameState((prev) => {
        const cur = prev.key === spriteLookupKey ? prev.idx : 0;
        const nextIdx = isPlayOncePose
          ? (cur < count - 1 ? cur + 1 : cur)
          : (cur + 1) % count;
        return { key: spriteLookupKey, idx: nextIdx };
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [activePose, species?.id, species?.spriteId, facing, spriteRevision, spriteLookupKey]);

  // Preload all sprite sheets & pre-slice core frames for this species so pose transitions never flash blank
  useEffect(() => {
    const spriteLookupId = species?.spriteId || species?.id;
    const config = spriteLookupId ? getEffectiveSpriteConfig(spriteLookupId) : undefined;
    if (!config) return;
    const effectiveFilter = lcdMode
      ? 'grayscale(100%) contrast(150%) brightness(0.65)'
      : species?.spriteFilter || undefined;

    const warmSpeciesFrames = () => {
      const posesToWarm: DigimonPose[] = [
        'standing',
        'walking',
        'sitting',
        'happy',
        'eating',
        'sleeping',
        'sick',
        'training',
      ];
      posesToWarm.forEach((p) => {
        const list = resolvePoseFrames(config, p);
        list.slice(0, 12).forEach((f) => {
          getCroppedFrameDataUrl(f.sheetPath || config.sheetPath, f, effectiveFilter);
        });
      });
    };

    const sheets = new Set<string>();
    if (config.sheetPath) sheets.add(config.sheetPath);
    Object.values(config.frames).forEach((list) => {
      list?.forEach((f) => {
        if (f.sheetPath) sheets.add(f.sheetPath);
      });
    });

    const onSheetReady = () => {
      warmSpeciesFrames();
    };
    let allReady = true;
    sheets.forEach((src) => {
      const img = acquireSpriteImage(src, onSheetReady);
      if (!img) allReady = false;
    });
    if (allReady) {
      warmSpeciesFrames();
    }
    return () => {
      sheets.forEach((src) => unsubscribeSpriteImage(src, onSheetReady));
    };
  }, [species?.id, species?.spriteId, species?.spriteFilter, lcdMode, spriteRevision]);

  // MEMORIAL / GRAVE RENDERER (HD 32x32 Pixel-Art V-Pet Memorial Stone)
  if (activePose === 'dead') {
    const stoneOutline = lcdMode ? '#0f1f14' : '#0f172a';
    const stoneDark = lcdMode ? '#1e3324' : '#475569';
    const stoneMid = lcdMode ? '#2f4a37' : '#64748b';
    const stoneBase = lcdMode ? '#41634a' : '#94a3b8';
    const stoneLight = lcdMode ? '#5f8567' : '#cbd5e1';
    const stoneSpec = lcdMode ? '#89ad8f' : '#e2e8f0';
    const carveDark = lcdMode ? '#0f1f14' : '#1e293b';
    const carveMid = lcdMode ? '#1e3324' : '#334155';
    const mossDark = lcdMode ? '#1a2e20' : '#15803d';
    const mossLight = lcdMode ? '#4a7054' : '#4ade80';
    const emblemGem = lcdMode ? '#a7d1ad' : '#38bdf8';

    return (
      <div
        onClick={onClick}
        className={`relative inline-flex flex-col items-center justify-end cursor-pointer select-none ${className}`}
        style={{
          transform: `scale(${scale * 0.88})`,
          transformOrigin: 'bottom center',
        }}
      >
        <div className="relative w-24 h-[108px] flex flex-col items-center justify-end">
          {/* Floating Pixel Halo & Spirit Wings */}
          <motion.div
            animate={{ y: [-2, -8, -2], opacity: [0.9, 1, 0.9] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
            className="relative mb-0.5 flex flex-col items-center pointer-events-none"
          >
            <svg
              viewBox="0 0 28 12"
              shapeRendering="crispEdges"
              className="w-14 h-6 [image-rendering:pixelated] drop-shadow-[0_0_6px_rgba(253,224,71,0.6)]"
              aria-hidden="true"
            >
              {/* Tiny Pixel Spirit Wings */}
              <rect x="2" y="5" width="4" height="1" fill={lcdMode ? '#89ad8f' : '#e2e8f0'} />
              <rect x="1" y="6" width="5" height="2" fill={lcdMode ? '#a7d1ad' : '#f8fafc'} />
              <rect x="3" y="8" width="4" height="1" fill={lcdMode ? '#5f8567' : '#cbd5e1'} />
              <rect x="5" y="9" width="2" height="1" fill={lcdMode ? '#41634a' : '#94a3b8'} />

              <rect x="22" y="5" width="4" height="1" fill={lcdMode ? '#89ad8f' : '#e2e8f0'} />
              <rect x="22" y="6" width="5" height="2" fill={lcdMode ? '#a7d1ad' : '#f8fafc'} />
              <rect x="21" y="8" width="4" height="1" fill={lcdMode ? '#5f8567' : '#cbd5e1'} />
              <rect x="21" y="9" width="2" height="1" fill={lcdMode ? '#41634a' : '#94a3b8'} />

              {/* Pixel Halo */}
              <rect x="10" y="1" width="8" height="1" fill={lcdMode ? '#0f1f14' : '#78350f'} />
              <rect x="9" y="2" width="10" height="1" fill={lcdMode ? '#a7d1ad' : '#fde047'} />
              <rect x="8" y="3" width="2" height="1" fill={lcdMode ? '#89ad8f' : '#fbbf24'} />
              <rect x="18" y="3" width="2" height="1" fill={lcdMode ? '#89ad8f' : '#fbbf24'} />
              <rect x="9" y="4" width="10" height="1" fill={lcdMode ? '#5f8567' : '#f59e0b'} />
              <rect x="11" y="2" width="3" height="1" fill={lcdMode ? '#dcfce7' : '#fef9c3'} />

              {/* Tiny soul orb floating inside */}
              <rect x="13" y="6" width="2" height="3" fill={lcdMode ? '#a7d1ad' : '#e0f2fe'} />
              <rect x="12" y="7" width="4" height="2" fill={lcdMode ? '#a7d1ad' : '#ffffff'} />
              <rect x="13" y="9" width="2" height="1" fill={lcdMode ? '#5f8567' : '#7dd3fc'} />
            </svg>

            <span
              className={`font-pixel text-[7px] px-1.5 py-0.5 leading-none border-2 shadow-[0_2px_0_rgba(2,6,23,0.9)] ${
                lcdMode
                  ? 'bg-[#dcefd7] text-[#0f1f14] border-[#0f1f14]'
                  : 'bg-slate-950/92 text-amber-200 border-amber-300/80'
              }`}
            >
              R.I.P.
            </span>
          </motion.div>

          {/* HD 32x32 Pixel-Art Carved Memorial Gravestone */}
          <svg
            viewBox="0 0 32 32"
            shapeRendering="crispEdges"
            className="w-[78px] h-[78px] [image-rendering:pixelated] drop-shadow-[0_3px_2px_rgba(2,6,23,0.55)]"
            aria-label="Memorial Gravestone"
          >
            {/* Ground Contact Shadow */}
            <rect x="5" y="29" width="22" height="2" fill="rgba(2,6,23,0.45)" />
            <rect x="7" y="30" width="18" height="1" fill="rgba(2,6,23,0.3)" />

            {/* Outer Dark Pixel Silhouette — Arch Headstone */}
            <rect x="11" y="3" width="10" height="1" fill={stoneOutline} />
            <rect x="9" y="4" width="2" height="1" fill={stoneOutline} />
            <rect x="21" y="4" width="2" height="1" fill={stoneOutline} />
            <rect x="8" y="5" width="1" height="2" fill={stoneOutline} />
            <rect x="23" y="5" width="1" height="2" fill={stoneOutline} />
            <rect x="7" y="7" width="1" height="16" fill={stoneOutline} />
            <rect x="24" y="7" width="1" height="16" fill={stoneOutline} />

            {/* Main Stone Tablet Fill */}
            <rect x="11" y="4" width="10" height="1" fill={stoneLight} />
            <rect x="9" y="5" width="14" height="2" fill={stoneBase} />
            <rect x="8" y="7" width="16" height="16" fill={stoneBase} />

            {/* Left & Top Crisp Specular Bevel Highlight */}
            <rect x="11" y="4" width="8" height="1" fill={stoneSpec} />
            <rect x="9" y="5" width="3" height="1" fill={stoneSpec} />
            <rect x="8" y="7" width="2" height="15" fill={stoneLight} />
            <rect x="8" y="7" width="1" height="12" fill={stoneSpec} />

            {/* Right & Bottom Deep Chiseled Shadow */}
            <rect x="22" y="5" width="1" height="2" fill={stoneMid} />
            <rect x="22" y="7" width="2" height="16" fill={stoneMid} />
            <rect x="23" y="8" width="1" height="15" fill={stoneDark} />
            <rect x="8" y="22" width="16" height="1" fill={stoneDark} />

            {/* Inner Recessed Arch Trim */}
            <rect x="12" y="6" width="8" height="1" fill={stoneMid} />
            <rect x="10" y="7" width="2" height="1" fill={stoneMid} />
            <rect x="20" y="7" width="2" height="1" fill={stoneMid} />
            <rect x="10" y="8" width="1" height="12" fill={stoneMid} />
            <rect x="21" y="8" width="1" height="12" fill={stoneLight} />
            <rect x="11" y="20" width="10" height="1" fill={stoneLight} />

            {/* Stone Dither & Weathered Cracks */}
            <rect x="12" y="8" width="1" height="1" fill={stoneLight} />
            <rect x="19" y="10" width="1" height="1" fill={stoneMid} />
            <rect x="11" y="17" width="1" height="2" fill={carveMid} />
            <rect x="12" y="18" width="1" height="1" fill={carveMid} />
            <rect x="19" y="16" width="1" height="1" fill={stoneDark} />
            <rect x="20" y="15" width="1" height="2" fill={stoneDark} />
            <rect x="13" y="19" width="1" height="1" fill={stoneMid} />

            {/* Deeply Carved Digital Crest / Cross Emblem */}
            {/* Vertical bar */}
            <rect x="15" y="9" width="2" height="9" fill={carveDark} />
            <rect x="14" y="10" width="1" height="7" fill={carveMid} />
            <rect x="17" y="10" width="1" height="7" fill={stoneLight} />
            {/* Horizontal bar */}
            <rect x="12" y="12" width="8" height="2" fill={carveDark} />
            <rect x="12" y="14" width="8" height="1" fill={stoneLight} />
            {/* Subtle glowing core pixel inside cross */}
            <rect x="15" y="12" width="2" height="2" fill={emblemGem} />
            <rect x="15" y="12" width="1" height="1" fill="#ffffff" opacity="0.85" />

            {/* Chipped Corner Notch */}
            <rect x="22" y="7" width="2" height="2" fill={stoneDark} />
            <rect x="23" y="6" width="1" height="1" fill={stoneOutline} />

            {/* Upper Stepped Stone Plinth */}
            <rect x="5" y="23" width="22" height="1" fill={stoneOutline} />
            <rect x="5" y="24" width="22" height="2" fill={stoneMid} />
            <rect x="6" y="24" width="19" height="1" fill={stoneLight} />
            <rect x="4" y="24" width="1" height="2" fill={stoneOutline} />
            <rect x="27" y="24" width="1" height="2" fill={stoneOutline} />

            {/* Lower Stepped Stone Base */}
            <rect x="3" y="26" width="26" height="1" fill={stoneOutline} />
            <rect x="3" y="27" width="26" height="2" fill={stoneDark} />
            <rect x="4" y="27" width="23" height="1" fill={stoneMid} />
            <rect x="2" y="27" width="1" height="2" fill={stoneOutline} />
            <rect x="29" y="27" width="1" height="2" fill={stoneOutline} />
            <rect x="3" y="29" width="26" height="1" fill={stoneOutline} />
            {/* Base mortar seams */}
            <rect x="11" y="27" width="1" height="2" fill={stoneOutline} />
            <rect x="20" y="27" width="1" height="2" fill={stoneOutline} />

            {/* Pixel Moss & Memorial Grass Tufts */}
            <rect x="7" y="21" width="2" height="2" fill={mossDark} />
            <rect x="8" y="20" width="2" height="2" fill={mossLight} />
            <rect x="6" y="23" width="3" height="1" fill={mossLight} />
            <rect x="22" y="22" width="3" height="2" fill={mossDark} />
            <rect x="23" y="21" width="2" height="2" fill={mossLight} />
            <rect x="4" y="28" width="2" height="1" fill={mossDark} />
            <rect x="25" y="26" width="3" height="1" fill={mossLight} />
            <rect x="26" y="25" width="2" height="1" fill={mossDark} />

            {/* Tiny Pixel Memorial Flower at Base Left */}
            <rect x="6" y="26" width="1" height="2" fill={mossLight} />
            <rect x="5" y="24" width="3" height="2" fill={lcdMode ? '#a7d1ad' : '#f8fafc'} />
            <rect x="6" y="24" width="1" height="1" fill={lcdMode ? '#1e3324' : '#fbbf24'} />
          </svg>
        </div>
      </div>
    );
  }

  // EGG RENDERER (Compact & perfectly centered relative to rookie/champion/mega sprites)
  if (egg || !species) {
    const eggInfo = egg || {
      id: 'egg-default',
      crest: 'courage' as const,
      crestName: 'Crest of Courage',
      crestColor: '#f97316',
      tamerName: 'Tai',
      partnerRookie: 'Agumon',
      description: '',
      eggPrimaryColor: '#fb923c',
      eggPatternColor: '#9a3412',
      eggPattern: 'flames' as const,
    };

    const isHatchAnim = activePose === 'hatching';
    const showCracks = isHatchAnim || isCracking;
    const resolvedEggId = eggInfo.id && eggInfo.id !== 'egg-default' ? eggInfo.id : 'egg-courage';
    const classicEggUrl =
      spriteArtMode === '2d' || is2DExclusiveEgg(resolvedEggId)
        ? resolveClassic2DEggUrl(resolvedEggId)
        : null;
    const usePixelEggAsset = !classicEggUrl && eggImgFailedId !== resolvedEggId;

    return (
      <div
        onClick={onClick}
        className={`relative inline-flex items-center justify-center cursor-pointer select-none ${className}`}
        style={{
          width: `${Math.round(44 * scale)}px`,
          height: `${Math.round(56 * scale)}px`,
        }}
      >
        {isHatchAnim && (
          <motion.div
            initial={{ opacity: 0.3, scale: 0.7 }}
            animate={{ opacity: [0.35, 0.75, 0.25], scale: [0.9, 1.5, 1.8] }}
            transition={{ repeat: Infinity, duration: 0.7 }}
            style={{ background: 'radial-gradient(circle, rgba(252,211,77,0.5) 0%, transparent 70%)' }}
            className="absolute inset-0 -m-3 rounded-full pointer-events-none"
          />
        )}

        <motion.div
          animate={
            isHatchAnim
              ? {
                  rotate: [-16, 16, -18, 18, -12, 12, 0],
                  y: [0, -7, 0, -10, -3, 0],
                  scale: [1, 1.08, 0.96, 1.12, 1],
                }
              : isCracking
              ? { rotate: [-7, 7, -6, 6, 0], y: [-2, 1, -2] }
              : activePose === 'happy'
              ? { rotate: [-10, 10, -10], y: [-4, 0, -4] }
              : { rotate: [-3, 3, -3], y: [-1.5, 1.5, -1.5] }
          }
          transition={{
            repeat: Infinity,
            duration: isHatchAnim ? 0.36 : isCracking ? 0.55 : activePose === 'happy' ? 0.6 : 1.8,
            ease: 'easeInOut' as const,
          }}
          className="relative w-full h-full flex items-center justify-center"
        >
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-[78%] h-[14%] bg-black/30 rounded-full pointer-events-none" />
          {classicEggUrl ? (
            <div className="w-[44px] h-[44px] flex items-center justify-center" style={{ width: `${Math.round(42 * scale)}px`, height: `${Math.round(42 * scale)}px` }}>
              <Classic2DEggView
                url={classicEggUrl}
                alt={eggInfo.crestName || 'Digi-Egg'}
                isHatching={isHatchAnim}
                isCracking={Boolean(isCracking)}
                lcdMode={lcdMode}
              />
            </div>
          ) : usePixelEggAsset ? (
            <img
              src={`/assets/eggs/${resolvedEggId}.png`}
              alt={eggInfo.crestName || 'Digi-Egg'}
              referrerPolicy="no-referrer"
              onError={() => setEggImgFailedId(resolvedEggId)}
              draggable={false}
              className="w-full h-full object-contain pixel-art drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]"
              style={{
                imageRendering: 'pixelated',
                filter: lcdMode ? 'grayscale(100%) contrast(150%) brightness(0.65)' : undefined,
              }}
            />
          ) : (
            <svg viewBox="0 0 100 130" className="w-full h-full overflow-visible">
              <defs>
                <radialGradient id={`eggGrad-${eggInfo.id}`} cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
                  <stop offset="40%" stopColor={eggInfo.eggPrimaryColor} />
                  <stop offset="100%" stopColor={eggInfo.eggPatternColor} />
                </radialGradient>
              </defs>
              <path
                d="M 50,8 C 25,8 10,45 10,80 C 10,110 26,126 50,126 C 74,126 90,110 90,80 C 90,45 75,8 50,8 Z"
                fill={lcdMode ? '#1e2b20' : `url(#eggGrad-${eggInfo.id})`}
                stroke={lcdMode ? '#152017' : '#1e293b'}
                strokeWidth="4"
              />
            </svg>
          )}

          {/* Hatching Cracks & Radiant Light Overlay */}
          {showCracks && (
            <svg viewBox="0 0 100 130" className="absolute inset-0 w-full h-full overflow-visible pointer-events-none">
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path
                  d="M 22,64 L 38,54 L 48,68 L 62,50 L 78,66"
                  stroke={isHatchAnim ? '#fef08a' : '#0f172a'}
                  strokeWidth={isHatchAnim ? '6' : '3.5'}
                />
                {isHatchAnim && (
                  <>
                    <path d="M 22,64 L 38,54 L 48,68 L 62,50 L 78,66" stroke="#ffffff" strokeWidth="2.5" />
                    <path d="M 48,68 L 42,88 L 55,102" stroke="#fef08a" strokeWidth="4" />
                  </>
                )}
              </g>
            </svg>
          )}

          {/* Flying Shell Sparks during Hatching */}
          {isHatchAnim && (
            <>
              <motion.div
                animate={{ x: [-4, -22], y: [-6, -24], opacity: [1, 0], rotate: [-20, -90] }}
                transition={{ repeat: Infinity, duration: 0.55 }}
                className="absolute top-2 left-1 w-2 h-2 bg-amber-200 border border-slate-900 rounded-xs"
              />
              <motion.div
                animate={{ x: [4, 22], y: [-8, -22], opacity: [1, 0], rotate: [20, 110] }}
                transition={{ repeat: Infinity, duration: 0.55, delay: 0.15 }}
                className="absolute top-3 right-1 w-2 h-2 bg-cyan-200 border border-slate-900 rounded-xs"
              />
            </>
          )}
        </motion.div>
      </div>
    );
  }

  // =========================================================================
  // CLASSIC 2D V-PET SPRITE RENDERER (2D Mode toggle OR 2D-exclusive Digimon)
  // =========================================================================
  const spriteLookupId = species.spriteId || species.id;
  const newConfig = getEffectiveSpriteConfig(spriteLookupId);
  if (shouldUseClassic2DSprite(spriteArtMode, species.id, species.spriteId, Boolean(newConfig))) {
    const classicEntry = resolveClassic2DSprite(species.id, species.spriteId);
    if (classicEntry) {
      const moodBubble = canShowMood && (activeNeed || (isMoodVisible && ambientMood)) ? (
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="px-1.5 py-0.5 rounded-full bg-slate-950/90 border border-cyan-400/50 text-[10px] leading-none shadow">
            {activeNeed === 'meat' ? '🍖' :
             activeNeed === 'poop' ? '💩' :
             activeNeed === 'zzz' ? '💤' :
             activeNeed === 'needle' ? '💉' :
             activeNeed === 'bandaid' ? '🩹' :
             activeNeed === 'evo' ? '✨' :
             activeNeed === 'fly' ? '🪰' :
             activeNeed === 'sweat' ? '💦' :
             ambientMood === 'heart' ? '💗' :
             ambientMood === 'sweat' ? '💧' : '💬'}
          </div>
        </div>
      ) : null;

      return (
        <Classic2DSpriteView
          url={classicEntry.url}
          kind={classicEntry.kind}
          species={species}
          activePose={activePose}
          scale={scale}
          facing={facing}
          lcdMode={lcdMode}
          auraId={auraId}
          isOverclocked={isOverclocked}
          microMood={microMood}
          onClick={onClick}
          className={className}
          moodOverlay={moodBubble}
        />
      );
    }
  }

  // =========================================================================
  // AUTHENTIC NEW SPRITE SHEET RENDERER (ALL DIGIMON SPECIES)
  // =========================================================================
  if (newConfig) {
    const poseFrames = resolvePoseFrames(newConfig, activePose);
    const currentFrame: SpriteFrame =
      poseFrames[Math.min(frameIndex, poseFrames.length - 1)] ||
      poseFrames[0] ||
      { x: 0, y: 0, w: 32, h: 32 };

    // Stage-based authentic pixel scale (tuned for crisp sizing across all stages)
    let stageMultiplier = 1.35;
    if (species.stage === 'fresh') stageMultiplier = 1.25;
    else if (species.stage === 'in-training') stageMultiplier = 1.3;
    else if (species.stage === 'rookie') stageMultiplier = 1.35;
    else if (species.stage === 'champion') stageMultiplier = 1.45;
    else if (species.stage === 'ultimate') stageMultiplier = 1.55;
    else if (species.stage === 'mega') stageMultiplier = 1.65;

    // Special tuning using constant stage dimensions (and oversized frame spans) so extra-large Digimon fit cleanly
    const isCurrentRotated = currentFrame.rotate === 90 || currentFrame.rotate === -90 || currentFrame.rotate === 270;
    const curUnscaledW = isCurrentRotated ? currentFrame.h : currentFrame.w;
    const curUnscaledH = isCurrentRotated ? currentFrame.w : currentFrame.h;
    const refH = Math.max(
      newConfig.stageHeight || curUnscaledH,
      (newConfig.stageWidth || curUnscaledW) * 0.78,
      activePose === 'sleeping' ? Math.max(curUnscaledH, curUnscaledW * 0.78) : 0
    );
    if (refH > 155) {
      stageMultiplier = Math.min(stageMultiplier, 0.72);
    } else if (refH > 130) {
      stageMultiplier = Math.min(stageMultiplier, 0.84);
    } else if (refH > 115) {
      stageMultiplier = Math.min(stageMultiplier, 0.95);
    } else if (refH > 95) {
      stageMultiplier = Math.min(stageMultiplier, 1.05);
    } else if (refH > 80) {
      stageMultiplier = Math.min(stageMultiplier, 1.15);
    } else if (refH > 65) {
      stageMultiplier = Math.min(stageMultiplier, 1.3);
    }

    // 20% smaller overall scale
    const pixelScale = (scale || 1) * stageMultiplier * 0.8;


    return (
      <div
        onClick={onClick}
        className={`relative inline-block cursor-pointer select-none ${className}`}
        style={{
          transform: `scaleX(${facing === 'left' ? -1 : 1})`,
        }}
      >
        {/* Status Emoticons */}
        {activePose === 'sleeping' && (
          <motion.div
            animate={{ y: [-4, -18], x: [0, 6], opacity: [0, 1, 0] }}
            transition={{ repeat: Infinity, duration: 1.8, ease: 'easeOut' as const }}
            className="absolute -top-5 right-0 font-pixel text-cyan-300 text-xs font-bold pointer-events-none z-20"
          >
            Zzz...
          </motion.div>
        )}

        {activePose === 'sick' && !canShowMood && (
          <motion.div
            animate={{ rotate: [-8, 8, -8] }}
            transition={{ repeat: Infinity, duration: 0.8 }}
            className="absolute -top-7 left-1/2 -translate-x-1/2 text-xs font-pixel text-purple-400 bg-purple-950/90 border border-purple-500 rounded-full px-2 py-0.5 z-20 whitespace-nowrap"
          >
            ☠️ SICK!
          </motion.div>
        )}

        {activePose === 'eating' && (
          <div className="absolute -right-5 top-[52%] -translate-y-1/2 pointer-events-none z-30 flex items-center">
            {/* Progressive Pixel Meat / Vitamin Prop in front of mouth (4-beat chomp cycle) */}
            <motion.div
              key={`food-beat-${eatItem}-${eatBeat}`}
              initial={eatBeat === 0 ? { y: -14, opacity: 0, scale: 0.7 } : { scale: 1.18 }}
              animate={
                eatBeat === 3
                  ? { y: 2, opacity: eatItem === 'vitamin' ? 0 : 0.85, scale: 0.9, rotate: -14 }
                  : { y: 0, opacity: 1, scale: 1, rotate: eatBeat % 2 === 1 ? -14 : 0 }
              }
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="relative"
            >
              {eatItem === 'vitamin' ? (
                <PixelVitaminIcon className="w-6 h-6" />
              ) : eatItem === 'sirloin' ? (
                <PixelSirloinIcon className="w-7 h-7" />
              ) : eatItem === 'mushroom' ? (
                <PixelMushroomIcon className="w-6 h-6" />
              ) : eatItem === 'berry' ? (
                <PixelBerryIcon className="w-6 h-6" />
              ) : eatItem === 'carrot' ? (
                <PixelCarrotIcon className="w-6 h-6" />
              ) : eatItem === 'broccoli' ? (
                <PixelBroccoliIcon className="w-6 h-6" />
              ) : eatItem === 'banana' ? (
                <PixelBananaIcon className="w-6 h-6" />
              ) : eatItem === 'melon' ? (
                <PixelMelonIcon className="w-6 h-6" />
              ) : eatItem === 'fish' ? (
                <PixelFishIcon className="w-7 h-7" />
              ) : (
                <PixelMeatIcon
                  biteStage={eatBeat === 0 ? 0 : eatBeat === 1 ? 1 : eatBeat === 2 ? 2 : 3}
                  className="w-7 h-7"
                />
              )}

              {/* Flying pixel crumbs on bite beats */}
              {(eatBeat === 1 || eatBeat === 2) && (
                <>
                  <motion.span
                    initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                    animate={{ x: -10, y: -12, opacity: 0, scale: 0.4 }}
                    transition={{ duration: 0.35 }}
                    className="absolute top-0 left-1 w-1.5 h-1.5 bg-amber-300 rounded-xs border border-slate-900"
                  />
                  <motion.span
                    initial={{ x: 2, y: 2, opacity: 1, scale: 1 }}
                    animate={{ x: -6, y: 10, opacity: 0, scale: 0.4 }}
                    transition={{ duration: 0.38 }}
                    className="absolute bottom-1 left-2 w-1.5 h-1.5 bg-rose-400 rounded-xs border border-slate-900"
                  />
                </>
              )}
            </motion.div>

            {/* Counter-flipped NOM! popup on swallow beat */}
            {eatBeat === 3 && (
              <motion.span
                initial={{ y: 2, opacity: 0, scale: 0.6 }}
                animate={{ y: -16, opacity: [0, 1, 0], scale: 1.05 }}
                transition={{ duration: 0.4 }}
                style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined }}
                className="absolute -top-4 -left-4 font-pixel text-[8px] font-bold text-amber-300 [text-shadow:0_1px_2px_rgba(0,0,0,0.95)] whitespace-nowrap"
              >
                NOM!
              </motion.span>
            )}
          </div>
        )}

        {activePose === 'happy' && (
          <>
            <motion.div
              animate={{ y: [0, -20], opacity: [1, 0] }}
              transition={{ repeat: Infinity, duration: 0.9 }}
              className="absolute -top-7 left-1/2 -translate-x-1/2 text-rose-500 text-lg pointer-events-none z-20"
            >
              ❤️
            </motion.div>
            <span
              aria-hidden="true"
              className="sprite-pet-sparkle-l absolute -left-2 top-1 text-[10px] text-amber-300 pointer-events-none z-20 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]"
            >
              ✦
            </span>
            <span
              aria-hidden="true"
              className="sprite-pet-sparkle-r absolute -right-2 top-2 text-[10px] text-rose-300 pointer-events-none z-20 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]"
            >
              ✦
            </span>
          </>
        )}

        {/* Living Tactile & Ambient Micro-Mood Overlays */}
        {microMood && (
          <div
            className="absolute inset-0 pointer-events-none z-25"
            style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined }}
            aria-hidden="true"
          >
            {microMood === 'purr' && (
              <>
                <motion.span
                  animate={{ y: [0, -14], opacity: [0.95, 0] }}
                  transition={{ repeat: Infinity, duration: 0.85 }}
                  className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs text-rose-400 drop-shadow"
                >
                  💕
                </motion.span>
                <span className="sprite-pet-sparkle-l absolute -left-1.5 top-2 text-[10px] text-pink-300">✦</span>
                <span className="sprite-pet-sparkle-r absolute -right-1.5 top-2 text-[10px] text-amber-200">✦</span>
              </>
            )}
            {microMood === 'annoyed' && (
              <motion.span
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: [1, 1.18, 1], opacity: 1 }}
                className="absolute -top-5 -right-1 font-pixel text-[11px] font-bold text-rose-500 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
              >
                💢
              </motion.span>
            )}
            {microMood === 'dangling' && (
              <motion.span
                animate={{ y: [-2, 2, -2], opacity: [0.8, 1, 0.8] }}
                transition={{ repeat: Infinity, duration: 0.5 }}
                className="absolute -top-5 left-1/2 -translate-x-1/2 font-pixel text-[9px] font-bold text-amber-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
              >
                !
              </motion.span>
            )}
            {microMood === 'yawn' && (
              <motion.span
                animate={{ y: [0, -8], opacity: [0.2, 0.95, 0] }}
                transition={{ duration: 1.3, ease: 'easeOut' }}
                className="absolute -top-4 right-0 font-pixel text-[8px] text-sky-200 drop-shadow"
              >
                ~haah
              </motion.span>
            )}
            {microMood === 'sneeze' && (
              <motion.span
                initial={{ scale: 0.5, x: 0, opacity: 1 }}
                animate={{ scale: 1.25, x: 10, y: -4, opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="absolute top-2 -right-2 text-xs"
              >
                💨
              </motion.span>
            )}
            {microMood === 'shiver' && (
              <motion.span
                animate={{ y: [0, -6], opacity: [0.7, 0] }}
                transition={{ repeat: Infinity, duration: 0.9 }}
                className="absolute top-1 -right-2 text-[10px]"
              >
                ❄️
              </motion.span>
            )}
            {microMood === 'bask' && (
              <motion.span
                animate={{ rotate: [0, 20, 0], opacity: [0.65, 1, 0.65] }}
                transition={{ repeat: Infinity, duration: 1.8 }}
                className="absolute -top-4 -right-1 text-[11px]"
              >
                ☀️
              </motion.span>
            )}
            {microMood === 'curious' && (
              <motion.span
                initial={{ y: 2, opacity: 0 }}
                animate={{ y: -4, opacity: 1 }}
                className="absolute -top-5 right-0 font-pixel text-[9px] font-bold text-cyan-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
              >
                ?
              </motion.span>
            )}
          </div>
        )}

        {/* Digimon World Needs Bubble (Persistent + Cycling) OR Periodic Ambient Mood Badge */}
        <div
          className="absolute -top-8 left-1/2 -translate-x-1/2 pointer-events-none z-25"
        >
          <div style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined }}>
            {activeNeed ? (
              <motion.div
                key={`need-${activeNeed}`}
                initial={{ opacity: 0, y: 3, scale: 0.8 }}
                animate={
                  activeNeed === 'fly'
                    ? { opacity: 1, y: [0, -3, 0, -2, 0], x: [-2, 2, -2, 1, 0], scale: 1 }
                    : activeNeed === 'sweat'
                    ? { opacity: 1, y: [-1, 2, -1], scale: 1 }
                    : { opacity: 1, y: [0, -3, 0], scale: 1 }
                }
                transition={{
                  opacity: { duration: 0.18 },
                  scale: { duration: 0.18 },
                  y: { repeat: Infinity, duration: activeNeed === 'fly' ? 0.65 : 1.5, ease: 'easeInOut' },
                  x: activeNeed === 'fly' ? { repeat: Infinity, duration: 0.45, ease: 'easeInOut' } : undefined,
                }}
                title={NEED_TOOLTIPS[activeNeed]}
                className={`relative flex items-center justify-center rounded-lg border-2 px-1.5 py-1 shadow-md ${
                  activeNeed === 'evo'
                    ? 'bg-amber-100 border-amber-700'
                    : activeNeed === 'needle' || activeNeed === 'bandaid'
                    ? 'bg-rose-50 border-rose-900'
                    : 'bg-[#fffbeb] border-slate-900'
                }`}
              >
                <PixelMoodIcon mood={activeNeed} />
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 border-r-2 border-b-2 ${
                    activeNeed === 'evo'
                      ? 'bg-amber-100 border-amber-700'
                      : activeNeed === 'needle' || activeNeed === 'bandaid'
                      ? 'bg-rose-50 border-rose-900'
                      : 'bg-[#fffbeb] border-slate-900'
                  }`}
                />
              </motion.div>
            ) : (
              <AnimatePresence>
                {isMoodVisible && ambientMood && (
                  <motion.div
                    key={`mood-${ambientMood}-${moodPulseKey}`}
                    initial={{ opacity: 0, y: 4, scale: 0.65 }}
                    animate={
                      ambientMood === 'sweat'
                        ? { opacity: [0, 1, 1, 0], y: [-5, 0, 2, 4], scale: [0.75, 1.08, 1, 0.85] }
                        : ambientMood === 'question'
                        ? { opacity: [0, 1, 1, 0], y: [2, -6, -8, -10], rotate: [-6, 6, -3, 0], scale: [0.7, 1.1, 1, 0.9] }
                        : { opacity: [0, 1, 1, 0], y: [3, -7, -11, -15], scale: [0.7, 1.15, 1.05, 0.9] }
                    }
                    exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.18 } }}
                    transition={{ duration: 2.1, ease: 'easeOut' }}
                    title={NEED_TOOLTIPS[ambientMood]}
                  >
                    <PixelMoodIcon mood={ambientMood} />
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* Shared-origin frame stacking (no artificial bobbing/shifting for baked 16fps frames) */}
        {(() => {
          const isRotated = currentFrame.rotate === 90 || currentFrame.rotate === -90 || currentFrame.rotate === 270;
          const usesSharedOrigin = Boolean(newConfig.stageWidth && newConfig.stageHeight);

          if (usesSharedOrigin) {
            const unscaledFrameW = isRotated ? currentFrame.h : currentFrame.w;
            const unscaledFrameH = isRotated ? currentFrame.w : currentFrame.h;
            const baseStageW = newConfig.stageWidth || unscaledFrameW;
            const baseStageH = newConfig.stageHeight || unscaledFrameH;
            const isRestingPose = activePose === 'sleeping' || activePose === 'faint';
            const boxStageW = isRestingPose ? Math.max(baseStageW, unscaledFrameW) : baseStageW;
            const boxStageH = isRestingPose ? Math.max(baseStageH, unscaledFrameH) : baseStageH;

            const getFramePlacement = (f: SpriteFrame) => {
              const rot = f.rotate === 90 || f.rotate === -90 || f.rotate === 270;
              const fw = rot ? f.h : f.w;
              const fh = rot ? f.w : f.h;
              const rawX = f.offsetX || 0;
              const rawY = (f.offsetY || 0) + (newConfig.groundOffset || 0);
              const fx = isRestingPose ? (boxStageW - fw) * 0.5 : rawX;
              const fy =
                isRestingPose
                  ? Math.max(0, Math.min(rawY, Math.max(0, boxStageH - fh)))
                  : rawY;
              return { fx, fy, fw, fh };
            };

            let minX = Number.POSITIVE_INFINITY;
            let minY = Number.POSITIVE_INFINITY;
            let maxX = Number.NEGATIVE_INFINITY;
            let maxY = Number.NEGATIVE_INFINITY;
            for (const f of poseFrames) {
              const { fx, fy, fw, fh } = getFramePlacement(f);
              minX = Math.min(minX, fx);
              minY = Math.min(minY, fy);
              maxX = Math.max(maxX, fx + fw);
              maxY = Math.max(maxY, fy + fh);
            }
            if (!Number.isFinite(minX)) {
              minX = 0;
              minY = 0;
              maxX = unscaledFrameW;
              maxY = unscaledFrameH;
            }
            const curPlacement = getFramePlacement(currentFrame);
            const canvasW = Math.max(1, Math.ceil(maxX - minX));
            const canvasH = Math.max(1, Math.ceil(maxY - minY));
            const drawX = Math.round(curPlacement.fx - minX);
            const drawY = Math.round(curPlacement.fy - minY);

            const stageW = boxStageW * pixelScale;
            const stageH = boxStageH * pixelScale;

            const chompAnim = activePose === 'eating'
              ? (eatBeat === 1 || eatBeat === 2
                  ? { x: 6, y: 0, scaleX: 1, scaleY: 1, rotate: 0 }
                  : eatBeat === 3
                  ? { x: 0, y: -4, scaleX: 1, scaleY: 1, rotate: 0 }
                  : { x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 })
              : activePose === 'attack_melee'
              ? {
                  x: [0, 5, 10, 4, 0],
                  y: [0, -3, -2, 0, 0],
                  scaleX: 1,
                  scaleY: 1,
                  rotate: [0, 4, 6, -2, 0],
                }
              : activePose === 'attack_ranged'
              ? {
                  x: [0, -5, 4, -1, 0],
                  y: [0, -1.5, -0.5, 0, 0],
                  scaleX: 1,
                  scaleY: 1,
                  rotate: [0, -2.5, 1.5, 0, 0],
                }
              : activePose === 'sleeping'
              ? { x: 0, y: 0, scaleX: [1, 1.035, 1], scaleY: [1, 1.045, 1], rotate: 0 }
              : activePose === 'faint' && poseFrames.length <= 2
              ? { x: 0, y: [0, 3, 7], scaleX: 1, scaleY: 1, rotate: [0, -10, -20], opacity: [1, 0.9, 0.75] }
              : { x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 };

            const spriteFilter = lcdMode
              ? 'grayscale(100%) contrast(150%) brightness(0.65)'
              : species.spriteFilter || undefined;
            const spriteInteractionCss =
              microMood
                ? `sprite-mood-${microMood}`
                : activePose === 'eating'
                ? 'sprite-anim-feed'
                : activePose === 'happy'
                ? 'sprite-anim-pet'
                : '';

            return (
              <motion.div
                animate={chompAnim}
                transition={
                  activePose === 'sleeping'
                    ? { repeat: Infinity, duration: 2.6, ease: 'easeInOut' }
                    : activePose === 'faint' && poseFrames.length <= 2
                    ? { duration: 0.55, ease: 'easeOut' }
                    : activePose === 'attack_melee'
                    ? { duration: 0.56, ease: 'easeOut' }
                    : activePose === 'attack_ranged'
                    ? { duration: 0.62, ease: 'easeOut' }
                    : { duration: activePose === 'eating' ? 0.14 : 0.08, ease: 'easeOut' }
                }
                className="relative overflow-visible pixel-art"
                style={{
                  width: `${stageW}px`,
                  height: `${stageH}px`,
                  transformOrigin: 'bottom center',
                }}
              >
                {activePose === 'eating' && !lcdMode && (
                  <div
                    aria-hidden="true"
                    className="sprite-feed-aura absolute -inset-1.5 rounded-full pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(251,191,36,0) 70%)',
                    }}
                  />
                )}
                {activePose === 'happy' && !lcdMode && (
                  <div
                    aria-hidden="true"
                    className="sprite-pet-aura absolute -inset-2 rounded-full pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(251,113,133,0.34) 0%, rgba(251,191,36,0.14) 45%, rgba(251,113,133,0) 72%)',
                    }}
                  />
                )}
                {!lcdMode && (
                  <PartnerAuraLayer
                    auraId={auraId}
                    isOverclocked={isOverclocked}
                    lowPose={activePose === 'sleeping' || activePose === 'faint' || activePose === 'sitting'}
                  />
                )}
                <div className={`relative w-full h-full ${spriteInteractionCss}`}>
                  <PixelSpriteFrame
                    sheetSrc={currentFrame.sheetPath || newConfig.sheetPath}
                    frame={currentFrame}
                    frameDisplayW={unscaledFrameW * pixelScale}
                    frameDisplayH={unscaledFrameH * pixelScale}
                    frameLeftPx={(curPlacement.fx - minX) * pixelScale + minX * pixelScale}
                    frameTopPx={(curPlacement.fy - minY) * pixelScale + minY * pixelScale}
                    fallbackCanvasW={canvasW}
                    fallbackCanvasH={canvasH}
                    fallbackDrawX={drawX}
                    fallbackDrawY={drawY}
                    fallbackDisplayW={canvasW * pixelScale}
                    fallbackDisplayH={canvasH * pixelScale}
                    filter={spriteFilter}
                    fallbackStyle={{
                      position: 'absolute',
                      left: `${minX * pixelScale}px`,
                      top: `${minY * pixelScale}px`,
                    }}
                  />
                </div>
              </motion.div>
            );
          }

          let maxFrameW = 1;
          let maxFrameH = 1;
          for (const f of poseFrames) {
            const rot = f.rotate === 90 || f.rotate === -90 || f.rotate === 270;
            maxFrameW = Math.max(maxFrameW, rot ? f.h : f.w);
            maxFrameH = Math.max(maxFrameH, rot ? f.w : f.h);
          }
          const curFrameW = isRotated ? currentFrame.h : currentFrame.w;
          const curFrameH = isRotated ? currentFrame.w : currentFrame.h;
          const drawX = Math.round((maxFrameW - curFrameW) * 0.5);
          const drawY = Math.round(maxFrameH - curFrameH);

          const displayW = maxFrameW * pixelScale;
          const displayH = maxFrameH * pixelScale;
          const effectiveGroundOffsetY = activePose === 'sleeping'
            ? 0
            : ((currentFrame.offsetY || 0) + (newConfig.groundOffset || 0)) * pixelScale;
          const spriteFilter = lcdMode
            ? 'grayscale(100%) contrast(150%) brightness(0.65)'
            : species.spriteFilter || undefined;

          const legacyInteractionCss =
            microMood
              ? `sprite-mood-${microMood}`
              : activePose === 'eating'
              ? 'sprite-anim-feed'
              : activePose === 'happy'
              ? 'sprite-anim-pet'
              : '';

          return (
            <motion.div
              animate={
                activePose === 'walking'
                  ? {
                      y: [
                        effectiveGroundOffsetY,
                        effectiveGroundOffsetY - 2.5,
                        effectiveGroundOffsetY,
                        effectiveGroundOffsetY - 1,
                      ],
                      x: 0,
                      scaleX: 1,
                      scaleY: 1,
                    }
                  : activePose === 'attack_melee'
                  ? {
                      x: [0, 5, 10, 4, 0],
                      y: [effectiveGroundOffsetY, effectiveGroundOffsetY - 3, effectiveGroundOffsetY, effectiveGroundOffsetY],
                      scaleX: 1,
                      scaleY: 1,
                      rotate: [0, 4, 6, 0],
                    }
                  : activePose === 'attack_ranged'
                  ? {
                      x: [0, -5, 4, -1, 0],
                      y: [effectiveGroundOffsetY, effectiveGroundOffsetY - 1.5, effectiveGroundOffsetY, effectiveGroundOffsetY],
                      scaleX: 1,
                      scaleY: 1,
                      rotate: [0, -2.5, 1.5, 0],
                    }
                  : activePose === 'training'
                  ? { x: [0, -2, 4, 0], y: effectiveGroundOffsetY, scaleX: 1, scaleY: 1, rotate: 0 }
                  : activePose === 'sleeping'
                  ? { x: 0, y: 0, scaleX: [1, 1.035, 1], scaleY: [1, 1.045, 1], rotate: 0 }
                  : activePose === 'faint' && poseFrames.length <= 2
                  ? { x: 0, y: [effectiveGroundOffsetY, effectiveGroundOffsetY + 3, effectiveGroundOffsetY + 7], scaleX: 1, scaleY: 1, rotate: [0, -10, -20], opacity: [1, 0.9, 0.75] }
                  : { x: 0, y: effectiveGroundOffsetY, scaleX: 1, scaleY: 1, rotate: 0 }
              }
              transition={
                activePose === 'walking'
                  ? { repeat: Infinity, duration: 0.56, ease: 'easeInOut' }
                  : activePose === 'faint' && poseFrames.length <= 2
                  ? { duration: 0.55, ease: 'easeOut' }
                  : activePose === 'attack_melee'
                  ? { duration: 0.56, ease: 'easeOut' }
                  : activePose === 'attack_ranged'
                  ? { duration: 0.62, ease: 'easeOut' }
                  : activePose === 'training'
                  ? { repeat: Infinity, duration: 0.6 }
                  : activePose === 'sleeping'
                  ? { repeat: Infinity, duration: 2.6, ease: 'easeInOut' }
                  : { duration: 0.12 }
              }
              className="relative overflow-visible pixel-art"
              style={{
                width: `${displayW}px`,
                height: `${displayH}px`,
                transformOrigin: 'bottom center',
              }}
            >
              {activePose === 'eating' && !lcdMode && (
                <div
                  aria-hidden="true"
                  className="sprite-feed-aura absolute -inset-1.5 rounded-full pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(251,191,36,0) 70%)',
                  }}
                />
              )}
              {activePose === 'happy' && !lcdMode && (
                <div
                  aria-hidden="true"
                  className="sprite-pet-aura absolute -inset-2 rounded-full pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(251,113,133,0.34) 0%, rgba(251,191,36,0.14) 45%, rgba(251,113,133,0) 72%)',
                  }}
                />
              )}
              {!lcdMode && (
                <PartnerAuraLayer
                  auraId={auraId}
                  isOverclocked={isOverclocked}
                  lowPose={activePose === 'sleeping' || activePose === 'faint' || activePose === 'sitting'}
                />
              )}
              <div className={`relative w-full h-full ${legacyInteractionCss}`}>
                <PixelSpriteFrame
                  sheetSrc={currentFrame.sheetPath || newConfig.sheetPath}
                  frame={currentFrame}
                  frameDisplayW={curFrameW * pixelScale}
                  frameDisplayH={curFrameH * pixelScale}
                  frameLeftPx={drawX * pixelScale}
                  frameTopPx={drawY * pixelScale}
                  fallbackCanvasW={maxFrameW}
                  fallbackCanvasH={maxFrameH}
                  fallbackDrawX={drawX}
                  fallbackDrawY={drawY}
                  fallbackDisplayW={displayW}
                  fallbackDisplayH={displayH}
                  filter={spriteFilter}
                />
              </div>
            </motion.div>
          );
        })()}
      </div>
    );
  }


  // Fallback if sprite sheet is loading or missing
  const fallbackColor = species.colorTheme || '#f59e0b';

  return (
    <div
      onClick={onClick}
      className={`relative inline-block cursor-pointer select-none ${className}`}
      style={{
        transform: `scale(${scale * 0.656}) scaleX(${facing === 'left' ? -1 : 1})`,
      }}
    >
      <motion.div
        animate={
          activePose === 'walking'
            ? { y: [0, -3, 0], x: 0, scaleX: 1, scaleY: 1, rotate: 0 }
            : activePose === 'attack_melee'
            ? { x: [0, 6, 10, 0], y: [0, -4, 0, 0], rotate: [0, 5, 7, 0], scaleX: 1, scaleY: 1 }
            : activePose === 'attack_ranged'
            ? { x: [0, -5, 3, 0], y: 0, rotate: [0, -3, 2, 0], scaleX: 1, scaleY: 1 }
            : activePose === 'training'
            ? { x: [0, -3, 6, 0], y: 0, scaleX: 1, scaleY: 1, rotate: 0 }
            : activePose === 'sleeping'
            ? { x: 0, y: 0, scaleX: [1, 1.035, 1], scaleY: [1, 1.045, 1], rotate: 0 }
            : activePose === 'faint'
            ? { x: 0, y: [0, 3, 7], scaleX: 1, scaleY: 1, rotate: [0, -10, -20], opacity: [1, 0.9, 0.72] }
            : { y: [0, -2, 0], x: 0, scaleX: 1, scaleY: 1, rotate: 0 }
        }
        transition={
          activePose === 'sleeping'
            ? { repeat: Infinity, duration: 2.6, ease: 'easeInOut' }
            : activePose === 'faint'
            ? { duration: 0.55, ease: 'easeOut' }
            : activePose === 'attack_melee' || activePose === 'attack_ranged'
            ? { duration: 0.56, ease: 'easeOut' }
            : { duration: 0.3 }
        }
        style={{ transformOrigin: 'bottom center' }}
        className={`relative flex items-center justify-center ${
          activePose === 'eating'
            ? 'sprite-anim-feed'
            : activePose === 'happy'
            ? 'sprite-anim-pet'
            : ''
        }`}
      >
        {!lcdMode && (
          <PartnerAuraLayer
            auraId={auraId}
            isOverclocked={isOverclocked}
            lowPose={activePose === 'sleeping' || activePose === 'faint' || activePose === 'sitting'}
          />
        )}
        <svg viewBox="0 0 110 100" className="relative w-20 h-20 overflow-visible pixel-art">
          <ellipse cx="55" cy="56" rx="24" ry="22" fill={fallbackColor} stroke="#0f172a" strokeWidth="3.5" />
          <ellipse cx="55" cy="62" rx="14" ry="12" fill="#fef08a" stroke="#0f172a" strokeWidth="2" />
          <circle cx="45" cy="48" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="65" cy="48" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="46" cy="48" r="2.5" fill="#0f172a" />
          <circle cx="64" cy="48" r="2.5" fill="#0f172a" />
        </svg>
      </motion.div>
    </div>
  );
};
