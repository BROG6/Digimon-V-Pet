import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { AttackElement } from '../types/digimon';

export type RetroAttackKind =
  | 'fireball'
  | 'bubble'
  | 'ice_stars'
  | 'lightning'
  | 'holy_comet'
  | 'dark_rings'
  | 'dark_orb'
  | 'claw_slash'
  | 'wind_blade'
  | 'missile'
  | 'blossom'
  | 'poop'
  | 'bomb'
  | 'heart'
  | 'music';

export interface RetroPixelAttackVfxProps {
  element?: AttackElement | string;
  moveName?: string;
  fromLeft: boolean;
  startX?: string;
  endX?: string;
  yPct?: string;
  isCrit?: boolean;
  sizePx?: number;
  nonce: number;
  mode?: 'battle' | 'float';
  /** Optional pixel-based fixed screen coordinates for Float Overlay */
  fixedStart?: { x: number; y: number };
  fixedEnd?: { x: number; y: number };
}

export function resolveRetroAttackKind(element?: string, moveName?: string): RetroAttackKind {
  const name = (moveName || '').toLowerCase();
  const el = (element || 'neutral').toLowerCase();

  if (/poop|dung|sludge|stink|filth|waste|mud/.test(name)) return 'poop';
  if (/heart|love|charm|kiss|sweet/.test(name)) return 'heart';
  if (/song|melody|symphony|serenade|music|note|lullaby|chorus|roar|sonic/.test(name)) {
    return el === 'dark' ? 'dark_rings' : 'music';
  }
  if (/bomb|grenade|mine|dynamite|explode|blast|meteor|cannon/.test(name) && el !== 'fire') {
    return 'bomb';
  }
  if (/thunder|lightning|volt|spark|shock|electric|plasma|bolt|zap/.test(name)) return 'lightning';
  if (/blizzard|frost|ice|freeze|snow|glacier|chill|hail|icicle/.test(name)) return 'ice_stars';
  if (/petal|blossom|flower|cherry|rose|bloom|vine|leaf|thorn|seed|pollen|poison|spore/.test(name)) {
    return 'blossom';
  }
  if (/claw|scratch|slash|fang|bite|punch|fist|knuckle|paw|chop|kick|strike|slam/.test(name)) {
    return 'claw_slash';
  }
  if (/missile|rocket|torpedo|bullet|arrow|spear|lance|dart|dagger|knife|sword|saber|blade|kunai/.test(name)) {
    return 'missile';
  }
  if (/wind|gale|gust|tornado|twister|cyclone|feather|wing|air|crescent|wave|aqua|water|bubble|hydro/.test(name)) {
    return /bubble|pearl|water|aqua|hydro/.test(name) ? 'bubble' : 'wind_blade';
  }
  if (/holy|angel|light|solar|sun|heaven|divine|halo|star|corona|ray|beam|gold|celest/.test(name)) {
    return 'holy_comet';
  }
  if (/shadow|dark|night|void|evil|chaos|skull|death|hell|doom|curse|bat|ghost/.test(name)) {
    return /ring|scream|wave|howl|echo/.test(name) ? 'dark_rings' : 'dark_orb';
  }
  if (/fire|flame|blaze|burn|ember|inferno|magma|lava|pyro|pepper|heat|flare/.test(name)) {
    return 'fireball';
  }

  switch (el) {
    case 'fire':
      return 'fireball';
    case 'ice':
      return 'ice_stars';
    case 'air':
      return 'wind_blade';
    case 'electric':
      return 'lightning';
    case 'water':
      return 'bubble';
    case 'nature':
      return 'blossom';
    case 'holy':
      return 'holy_comet';
    case 'dark':
      return 'dark_rings';
    case 'hand':
      return 'claw_slash';
    case 'weapon':
      return 'missile';
    case 'filth':
      return 'poop';
    case 'earth':
      return 'bomb';
    default:
      return 'bubble';
  }
}

/** 4-frame retro V-Pet pixel sprite projectile (24x16 grid, crispEdges). Facing RIGHT. */
const ProjectileFrameSvg: React.FC<{ kind: RetroAttackKind; frame: number }> = ({ kind, frame }) => {
  const f = frame & 3;

  switch (kind) {
    case 'fireball': {
      // Classic Pepper Breath rolling fireball with trailing flame sparks
      const tailShift = f % 2 === 0 ? 0 : 1;
      return (
        <g>
          {/* Tail flames */}
          <rect x={1 + tailShift} y={5} width={4} height={2} fill="#dc2626" />
          <rect x={0 + (f & 1)} y={7} width={5} height={3} fill="#ef4444" />
          <rect x={2 + (f === 2 ? 1 : 0)} y={10} width={4} height={2} fill="#b91c1c" />
          <rect x={4} y={4} width={4} height={2} fill="#f97316" />
          <rect x={4} y={10} width={5} height={2} fill="#ea580c" />
          {f % 2 === 1 && <rect x={1} y={4} width={2} height={1} fill="#fde047" />}
          {f === 0 && <rect x={2} y={12} width={2} height={1} fill="#fb923c" />}
          {/* Outer fireball shell */}
          <rect x={8} y={3} width={10} height={10} fill="#991b1b" />
          <rect x={7} y={4} width={12} height={8} fill="#dc2626" />
          <rect x={8} y={4} width={11} height={7} fill="#ef4444" />
          <rect x={10} y={2} width={6} height={1} fill="#ef4444" />
          <rect x={10} y={13} width={6} height={1} fill="#dc2626" />
          {/* Hot orange/yellow core shifting subtly per frame */}
          <rect x={9} y={5} width={8} height={6} fill="#f97316" />
          <rect x={11 + (f % 2)} y={5} width={5} height={5} fill="#facc15" />
          <rect x={12 + (f % 2)} y={6} width={3} height={3} fill="#fef9c3" />
          <rect x={14} y={7} width={2} height={1} fill="#ffffff" />
          {/* Leading flame tip */}
          <rect x={19} y={6 + (f & 1)} width={2} height={3} fill="#f97316" />
          <rect x={21} y={7} width={1} height={2} fill="#fde047" />
        </g>
      );
    }

    case 'bubble': {
      // Classic cyan energy orb / bubble shot
      const oy = f === 1 ? -1 : f === 3 ? 1 : 0;
      const sx = f % 2 === 0 ? 1 : 0;
      return (
        <g transform={`translate(0 ${oy})`}>
          <rect x={4 - sx} y={7} width={3} height={2} fill="#0ea5e9" opacity="0.65" />
          <rect x={2} y={8 - (f & 1)} width={2} height={1} fill="#7dd3fc" opacity="0.6" />
          {/* Outer pixel ring */}
          <rect x={9} y={3} width={8} height={1} fill="#0c4a6e" />
          <rect x={9} y={12} width={8} height={1} fill="#0c4a6e" />
          <rect x={7} y={5} width={1} height={6} fill="#0c4a6e" />
          <rect x={18} y={5} width={1} height={6} fill="#0c4a6e" />
          <rect x={8} y={4} width={1} height={1} fill="#0284c7" />
          <rect x={17} y={4} width={1} height={1} fill="#0284c7" />
          <rect x={8} y={11} width={1} height={1} fill="#0284c7" />
          <rect x={17} y={11} width={1} height={1} fill="#0284c7" />
          {/* Fill */}
          <rect x={8} y={5} width={10} height={6} fill="#06b6d4" />
          <rect x={9} y={4} width={8} height={8} fill="#22d3ee" />
          <rect x={10} y={5} width={6} height={6} fill="#67e8f9" />
          {/* Highlight & shimmer */}
          <rect x={10 + (f === 2 ? 1 : 0)} y={5} width={3} height={2} fill="#ecfeff" />
          <rect x={11} y={6} width={2} height={1} fill="#ffffff" />
          <rect x={14} y={9} width={2} height={1} fill="#0891b2" />
        </g>
      );
    }

    case 'ice_stars': {
      // Cluster of sparkling 4-point pixel frost stars
      const s1 = f % 2 === 0 ? 1 : 0;
      return (
        <g>
          {/* Large star */}
          <rect x={12} y={2} width={2} height={10} fill="#38bdf8" />
          <rect x={8} y={6} width={10} height={2} fill="#38bdf8" />
          <rect x={11} y={5} width={4} height={4} fill="#bae6fd" />
          <rect x={12} y={6} width={2} height={2} fill="#ffffff" />
          {s1 === 1 && (
            <>
              <rect x={10} y={4} width={1} height={1} fill="#e0f2fe" />
              <rect x={15} y={4} width={1} height={1} fill="#e0f2fe" />
              <rect x={10} y={9} width={1} height={1} fill="#e0f2fe" />
              <rect x={15} y={9} width={1} height={1} fill="#e0f2fe" />
            </>
          )}
          {/* Top-left sparkle */}
          <rect x={4 + (f & 1)} y={2} width={1} height={5} fill="#7dd3fc" />
          <rect x={2 + (f & 1)} y={4} width={5} height={1} fill="#7dd3fc" />
          <rect x={4 + (f & 1)} y={4} width={1} height={1} fill="#ffffff" />
          {/* Bottom-right sparkle */}
          <rect x={19} y={9 - s1} width={1} height={5} fill="#e0f2fe" />
          <rect x={17} y={11 - s1} width={5} height={1} fill="#e0f2fe" />
          <rect x={19} y={11 - s1} width={1} height={1} fill="#ffffff" />
          {/* Trailing shard */}
          <rect x={2} y={10} width={3} height={2} fill="#0ea5e9" />
          <rect x={3} y={10} width={2} height={1} fill="#ffffff" />
        </g>
      );
    }

    case 'lightning': {
      // Zig-zag electric bolt pulsing cyan/yellow
      const alt = f % 2 === 0;
      const body = alt ? '#facc15' : '#38bdf8';
      const core = alt ? '#fef9c3' : '#e0f2fe';
      return (
        <g>
          <rect x={0} y={7} width={5} height={2} fill={body} />
          <rect x={4} y={4} width={4} height={4} fill={body} />
          <rect x={6} y={7} width={5} height={4} fill={body} />
          <rect x={10} y={3} width={4} height={5} fill={body} />
          <rect x={12} y={6} width={5} height={5} fill={body} />
          <rect x={16} y={4} width={4} height={4} fill={body} />
          <rect x={19} y={6} width={4} height={3} fill={body} />
          {/* Bright inner zigzag */}
          <rect x={2} y={7} width={3} height={1} fill={core} />
          <rect x={5} y={5} width={2} height={2} fill={core} />
          <rect x={7} y={8} width={3} height={2} fill={core} />
          <rect x={11} y={4} width={2} height={3} fill={core} />
          <rect x={13} y={7} width={3} height={2} fill={core} />
          <rect x={17} y={5} width={2} height={2} fill={core} />
          <rect x={20} y={7} width={2} height={1} fill="#ffffff" />
          {/* Sparks */}
          <rect x={alt ? 8 : 14} y={1} width={2} height={2} fill="#fef08a" />
          <rect x={alt ? 15 : 6} y={12} width={2} height={2} fill="#7dd3fc" />
        </g>
      );
    }

    case 'wind_blade': {
      // Cyan crescent wave blade (Row 2 Col 3 in the sprite sheet)
      const wobble = f === 1 ? -1 : f === 3 ? 1 : 0;
      return (
        <g transform={`translate(0 ${wobble})`}>
          {/* Trailing wind streaks */}
          <rect x={0 + (f & 1)} y={4} width={8} height={1} fill="#7dd3fc" opacity="0.7" />
          <rect x={2} y={7} width={9} height={2} fill="#38bdf8" opacity="0.8" />
          <rect x={1 + (f % 2)} y={11} width={7} height={1} fill="#7dd3fc" opacity="0.7" />
          {/* Crescent body */}
          <rect x={9} y={1} width={7} height={2} fill="#0284c7" />
          <rect x={12} y={3} width={6} height={2} fill="#0ea5e9" />
          <rect x={14} y={5} width={6} height={6} fill="#38bdf8" />
          <rect x={12} y={11} width={6} height={2} fill="#0ea5e9" />
          <rect x={9} y={13} width={7} height={2} fill="#0284c7" />
          {/* White leading razor edge */}
          <rect x={14} y={2} width={3} height={1} fill="#e0f2fe" />
          <rect x={17} y={3} width={2} height={2} fill="#ffffff" />
          <rect x={19} y={5} width={2} height={6} fill="#ffffff" />
          <rect x={17} y={11} width={2} height={2} fill="#ffffff" />
          <rect x={14} y={13} width={3} height={1} fill="#e0f2fe" />
        </g>
      );
    }

    case 'holy_comet': {
      // Golden solar comet beam (Row 7 Col 2 / Row 4 Col 1)
      const t = f % 2;
      return (
        <g>
          {/* Radiant golden tail */}
          <rect x={0} y={7} width={11} height={2} fill="#f59e0b" />
          <rect x={2 + t} y={5} width={9} height={1} fill="#fcd34d" />
          <rect x={3 - t} y={10} width={8} height={1} fill="#fcd34d" />
          <rect x={5} y={6} width={7} height={4} fill="#fde047" />
          {/* Comet orb */}
          <rect x={11} y={3} width={8} height={10} fill="#f59e0b" />
          <rect x={10} y={4} width={10} height={8} fill="#facc15" />
          <rect x={12} y={4} width={7} height={7} fill="#fef08a" />
          <rect x={14} y={5} width={5} height={5} fill="#ffffff" />
          {/* Halo sparkles */}
          <rect x={13 + t} y={1} width={2} height={2} fill="#fef9c3" />
          <rect x={13 - t} y={13} width={2} height={2} fill="#fef9c3" />
          <rect x={20} y={6} width={2} height={4} fill="#fef08a" />
          <rect x={22} y={7} width={1} height={2} fill="#ffffff" />
        </g>
      );
    }

    case 'dark_rings': {
      // Expanding purple sonic rings (Row 3 Col 2)
      const shift = f * 2;
      const ring = (rx: number, h: number, color: string) => {
        const yTop = Math.floor((16 - h) / 2);
        return (
          <g>
            <rect x={rx + 1} y={yTop} width={2} height={1} fill={color} />
            <rect x={rx + 1} y={yTop + h - 1} width={2} height={1} fill={color} />
            <rect x={rx} y={yTop + 1} width={1} height={h - 2} fill={color} />
            <rect x={rx + 3} y={yTop + 1} width={1} height={h - 2} fill={color} />
          </g>
        );
      };
      return (
        <g>
          {ring(2 + (shift % 4), 8, '#7e22ce')}
          {ring(8 + (shift % 3), 10, '#a855f7')}
          {ring(14 + (shift % 3), 12, '#d8b4fe')}
          <rect x={19} y={6} width={2} height={4} fill="#f3e8ff" opacity={f % 2 === 0 ? 1 : 0.6} />
        </g>
      );
    }

    case 'dark_orb': {
      // Dark void orb (Row 2 Col 4)
      const alt = f % 2 === 0;
      return (
        <g>
          <rect x={2 + (f & 1)} y={5} width={4} height={2} fill="#581c87" />
          <rect x={1} y={8} width={5} height={2} fill="#3b0764" />
          <rect x={8} y={3} width={10} height={10} fill="#1e1b4b" />
          <rect x={7} y={4} width={12} height={8} fill="#3b0764" />
          <rect x={9} y={4} width={8} height={8} fill="#0f172a" />
          {/* Swirl highlight */}
          <rect x={alt ? 10 : 12} y={5} width={4} height={2} fill="#a855f7" />
          <rect x={alt ? 12 : 10} y={9} width={4} height={2} fill="#10b981" />
          <rect x={12} y={7} width={2} height={2} fill="#e9d5ff" />
          <rect x={19} y={6} width={2} height={4} fill="#9333ea" opacity="0.7" />
        </g>
      );
    }

    case 'claw_slash': {
      // Red sweeping triple claw slash (Row 2 Col 1)
      const off = f * 2;
      return (
        <g>
          {/* Upper claw */}
          <rect x={3 + off} y={2} width={10} height={2} fill="#991b1b" />
          <rect x={5 + off} y={2} width={9} height={1} fill="#ef4444" />
          <rect x={9 + off} y={3} width={7} height={1} fill="#fecaca" />
          {/* Middle claw */}
          <rect x={1 + off} y={6} width={13} height={2} fill="#dc2626" />
          <rect x={4 + off} y={6} width={11} height={2} fill="#ef4444" />
          <rect x={10 + off} y={7} width={6} height={1} fill="#ffffff" />
          {/* Lower claw */}
          <rect x={3 + off} y={11} width={10} height={2} fill="#991b1b" />
          <rect x={5 + off} y={11} width={9} height={1} fill="#ef4444" />
          <rect x={9 + off} y={12} width={7} height={1} fill="#fecaca" />
        </g>
      );
    }

    case 'missile': {
      // Classic V-Pet rocket/missile with fiery thruster (Row 2 Col 7)
      const jet = f % 2 === 0 ? 5 : 3;
      return (
        <g>
          {/* Exhaust flame */}
          <rect x={6 - jet} y={6} width={jet} height={4} fill="#ef4444" />
          <rect x={6 - Math.max(2, jet - 1)} y={7} width={Math.max(2, jet - 1)} height={2} fill="#fde047" />
          {/* Fins */}
          <rect x={6} y={4} width={3} height={2} fill="#dc2626" />
          <rect x={6} y={10} width={3} height={2} fill="#dc2626" />
          {/* Metal body */}
          <rect x={6} y={6} width={12} height={4} fill="#475569" />
          <rect x={7} y={6} width={11} height={2} fill="#cbd5e1" />
          <rect x={10} y={6} width={2} height={4} fill="#ef4444" />
          {/* Nosecone */}
          <rect x={18} y={6} width={2} height={4} fill="#dc2626" />
          <rect x={20} y={7} width={2} height={2} fill="#f87171" />
        </g>
      );
    }

    case 'blossom': {
      // Pink cherry blossom / green leaf flurry (Row 5 Col 3)
      const spin = f % 2;
      return (
        <g>
          {/* Blossom 1 */}
          <rect x={13} y={3} width={2} height={2} fill="#f472b6" />
          <rect x={13} y={9} width={2} height={2} fill="#f472b6" />
          <rect x={10} y={6} width={2} height={2} fill="#f9a8d4" />
          <rect x={16} y={6} width={2} height={2} fill="#f9a8d4" />
          <rect x={13} y={6} width={2} height={2} fill="#fef08a" />
          {/* Floating leaves / petals */}
          <rect x={4 + spin} y={4} width={3} height={2} fill="#4ade80" />
          <rect x={6 - spin} y={11} width={3} height={2} fill="#fbcfe8" />
          <rect x={19} y={3 + spin} width={2} height={2} fill="#22c55e" />
          <rect x={20} y={10 - spin} width={2} height={2} fill="#f472b6" />
        </g>
      );
    }

    case 'poop': {
      // Iconic V-Pet poop toss (Row 2 Col 6!)
      const bob = f === 1 ? -1 : f === 3 ? 1 : 0;
      return (
        <g transform={`translate(0 ${bob})`}>
          <rect x={11} y={2} width={2} height={2} fill="#a855f7" />
          <rect x={9} y={4} width={6} height={3} fill="#c084fc" />
          <rect x={7} y={7} width={10} height={3} fill="#9333ea" />
          <rect x={6} y={10} width={12} height={3} fill="#7e22ce" />
          {/* Shine & outline accents */}
          <rect x={10} y={5} width={2} height={1} fill="#f3e8ff" />
          <rect x={8} y={8} width={2} height={1} fill="#e9d5ff" />
          <rect x={4 - (f & 1)} y={5} width={2} height={1} fill="#a3e635" />
          <rect x={3} y={9 + (f & 1)} width={2} height={1} fill="#a3e635" />
        </g>
      );
    }

    case 'bomb': {
      // Round pixel bomb with burning fuse (Row 6 Col 6)
      const spark = f % 2 === 0;
      return (
        <g>
          {/* Fuse & spark */}
          <rect x={11} y={2} width={2} height={2} fill="#78716c" />
          <rect x={13} y={1} width={2} height={2} fill={spark ? '#facc15' : '#ef4444'} />
          <rect x={15} y={spark ? 0 : 2} width={2} height={2} fill={spark ? '#ffffff' : '#f97316'} />
          {/* Bomb sphere */}
          <rect x={8} y={4} width={8} height={10} fill="#0f172a" />
          <rect x={7} y={5} width={10} height={8} fill="#1e293b" />
          <rect x={8} y={5} width={6} height={6} fill="#334155" />
          <rect x={9} y={6} width={2} height={2} fill="#94a3b8" />
          <rect x={10} y={6} width={1} height={1} fill="#ffffff" />
        </g>
      );
    }

    case 'heart': {
      // Pixel pink hearts (Row 1 Col 8)
      const bob = f % 2 === 0 ? 0 : -1;
      return (
        <g transform={`translate(0 ${bob})`}>
          <rect x={9} y={4} width={3} height={2} fill="#ec4899" />
          <rect x={14} y={4} width={3} height={2} fill="#ec4899" />
          <rect x={8} y={6} width={10} height={3} fill="#f472b6" />
          <rect x={9} y={9} width={8} height={2} fill="#ec4899" />
          <rect x={11} y={11} width={4} height={2} fill="#be185d" />
          <rect x={12} y={13} width={2} height={1} fill="#be185d" />
          <rect x={10} y={5} width={2} height={1} fill="#fce7f3" />
          <rect x={3} y={8} width={3} height={2} fill="#f9a8d4" />
        </g>
      );
    }

    case 'music': {
      // Golden musical notes (Row 7 Col 1)
      const bob = f % 2 === 0 ? 0 : -2;
      return (
        <g transform={`translate(0 ${bob})`}>
          <rect x={6} y={4} width={10} height={2} fill="#facc15" />
          <rect x={6} y={4} width={2} height={8} fill="#eab308" />
          <rect x={14} y={4} width={2} height={7} fill="#eab308" />
          <rect x={4} y={10} width={4} height={3} fill="#fde047" />
          <rect x={12} y={9} width={4} height={3} fill="#fde047" />
          <rect x={5} y={10} width={1} height={1} fill="#ffffff" />
          <rect x={13} y={9} width={1} height={1} fill="#ffffff" />
        </g>
      );
    }
  }
};

/** 4-frame retro V-Pet pixel starburst impact (Row 4 Col 7) */
const ImpactBurstSvg: React.FC<{ frame: number; color: string }> = ({ frame, color }) => {
  const f = frame & 3;
  if (f === 0) {
    return (
      <g>
        <rect x={7} y={7} width={6} height={6} fill="#f97316" />
        <rect x={8} y={8} width={4} height={4} fill="#fef08a" />
        <rect x={9} y={9} width={2} height={2} fill="#ffffff" />
        <rect x={9} y={4} width={2} height={3} fill={color} />
        <rect x={9} y={13} width={2} height={3} fill={color} />
        <rect x={4} y={9} width={3} height={2} fill={color} />
        <rect x={13} y={9} width={3} height={2} fill={color} />
      </g>
    );
  }
  if (f === 1) {
    return (
      <g>
        <rect x={5} y={5} width={10} height={10} fill={color} />
        <rect x={6} y={6} width={8} height={8} fill="#facc15" />
        <rect x={8} y={8} width={4} height={4} fill="#ffffff" />
        <rect x={9} y={1} width={2} height={4} fill={color} />
        <rect x={9} y={15} width={2} height={4} fill={color} />
        <rect x={1} y={9} width={4} height={2} fill={color} />
        <rect x={15} y={9} width={4} height={2} fill={color} />
        <rect x={3} y={3} width={2} height={2} fill="#fde047" />
        <rect x={15} y={3} width={2} height={2} fill="#fde047" />
        <rect x={3} y={15} width={2} height={2} fill="#fde047" />
        <rect x={15} y={15} width={2} height={2} fill="#fde047" />
      </g>
    );
  }
  if (f === 2) {
    return (
      <g>
        <rect x={5} y={2} width={10} height={2} fill={color} />
        <rect x={5} y={16} width={10} height={2} fill={color} />
        <rect x={2} y={5} width={2} height={10} fill={color} />
        <rect x={16} y={5} width={2} height={10} fill={color} />
        <rect x={3} y={3} width={3} height={3} fill="#fef08a" />
        <rect x={14} y={3} width={3} height={3} fill="#fef08a" />
        <rect x={3} y={14} width={3} height={3} fill="#fef08a" />
        <rect x={14} y={14} width={3} height={3} fill="#fef08a" />
      </g>
    );
  }
  return (
    <g opacity="0.75">
      <rect x={9} y={0} width={2} height={2} fill={color} />
      <rect x={9} y={18} width={2} height={2} fill={color} />
      <rect x={0} y={9} width={2} height={2} fill={color} />
      <rect x={18} y={9} width={2} height={2} fill={color} />
      <rect x={2} y={2} width={2} height={2} fill="#fde047" />
      <rect x={16} y={2} width={2} height={2} fill="#fde047" />
      <rect x={2} y={16} width={2} height={2} fill="#fde047" />
      <rect x={16} y={16} width={2} height={2} fill="#fde047" />
    </g>
  );
};

function getImpactAccentColor(kind: RetroAttackKind): string {
  switch (kind) {
    case 'ice_stars':
    case 'bubble':
    case 'wind_blade':
      return '#38bdf8';
    case 'lightning':
    case 'holy_comet':
    case 'music':
      return '#facc15';
    case 'dark_rings':
    case 'dark_orb':
      return '#a855f7';
    case 'blossom':
    case 'heart':
      return '#f472b6';
    case 'poop':
      return '#a3e635';
    default:
      return '#f97316';
  }
}

export const RetroPixelAttackVfx: React.FC<RetroPixelAttackVfxProps> = ({
  element,
  moveName,
  fromLeft,
  startX = fromLeft ? '20%' : '80%',
  endX = fromLeft ? '80%' : '20%',
  yPct = '62%',
  isCrit = false,
  sizePx,
  nonce,
  mode = 'battle',
  fixedStart,
  fixedEnd,
}) => {
  const [frame, setFrame] = useState(0);
  const [impactFrame, setImpactFrame] = useState<number>(-1);
  const kind = resolveRetroAttackKind(element, moveName);
  const impactColor = getImpactAccentColor(kind);

  const projDurationSec = mode === 'float' ? 0.34 : 0.42;
  const baseWidth = sizePx ?? (mode === 'float' ? (isCrit ? 52 : 44) : isCrit ? 96 : 80);
  const baseHeight = Math.round(baseWidth * (16 / 24));
  const impactSize = Math.round(baseWidth * (isCrit ? 0.92 : 0.78));

  useEffect(() => {
    setFrame(0);
    setImpactFrame(-1);
    const frameTimer = window.setInterval(() => {
      setFrame((f) => (f + 1) % 4);
    }, 68);

    const impactStart = window.setTimeout(() => {
      setImpactFrame(0);
      let step = 0;
      const stepTimer = window.setInterval(() => {
        step += 1;
        if (step > 3) {
          setImpactFrame(-1);
          window.clearInterval(stepTimer);
        } else {
          setImpactFrame(step);
        }
      }, 65);
    }, Math.round(projDurationSec * 820));

    return () => {
      window.clearInterval(frameTimer);
      window.clearTimeout(impactStart);
    };
  }, [nonce, projDurationSec]);

  const useFixed = Boolean(fixedStart && fixedEnd);

  return (
    <div
      className={
        useFixed
          ? 'fixed inset-0 pointer-events-none z-40 overflow-hidden'
          : 'absolute inset-0 pointer-events-none z-30 overflow-hidden'
      }
    >
      {/* Traveling 4-frame pixel projectile */}
      <motion.div
        key={`retro-proj-${nonce}`}
        initial={
          useFixed
            ? { x: fixedStart!.x - baseWidth / 2, y: fixedStart!.y - baseHeight / 2, opacity: 1, scale: 0.9 }
            : { left: startX, top: yPct, opacity: 1, scale: 0.9 }
        }
        animate={
          useFixed
            ? {
                x: fixedEnd!.x - baseWidth / 2,
                y: fixedEnd!.y - baseHeight / 2,
                opacity: [1, 1, 1, 0],
                scale: isCrit ? [0.95, 1.2, 1.15, 0.9] : [0.9, 1.05, 1.0, 0.85],
              }
            : {
                left: endX,
                top: yPct,
                opacity: [1, 1, 1, 0],
                scale: isCrit ? [0.95, 1.2, 1.15, 0.9] : [0.9, 1.05, 1.0, 0.85],
              }
        }
        transition={{ duration: projDurationSec, times: [0, 0.35, 0.88, 1], ease: 'linear' }}
        style={{
          width: baseWidth,
          height: baseHeight,
          transform: useFixed ? undefined : 'translate(-50%, -50%)',
        }}
        className={useFixed ? 'fixed top-0 left-0' : 'absolute -translate-x-1/2 -translate-y-1/2'}
      >
        <svg
          viewBox="0 0 24 16"
          width={baseWidth}
          height={baseHeight}
          shapeRendering="crispEdges"
          style={{
            transform: fromLeft ? undefined : 'scaleX(-1)',
            imageRendering: 'pixelated',
            filter: isCrit
              ? 'drop-shadow(0 0 6px rgba(250,204,21,0.9))'
              : 'drop-shadow(0 2px 3px rgba(0,0,0,0.55))',
          }}
        >
          <ProjectileFrameSvg kind={kind} frame={frame} />
        </svg>
      </motion.div>

      {/* 4-frame pixel starburst impact on defender */}
      {impactFrame >= 0 && (
        <div
          style={
            useFixed
              ? {
                  position: 'fixed',
                  left: fixedEnd!.x - impactSize / 2,
                  top: fixedEnd!.y - impactSize / 2,
                  width: impactSize,
                  height: impactSize,
                }
              : {
                  position: 'absolute',
                  left: endX,
                  top: yPct,
                  width: impactSize,
                  height: impactSize,
                  transform: 'translate(-50%, -50%)',
                }
          }
        >
          <svg
            viewBox="0 0 20 20"
            width={impactSize}
            height={impactSize}
            shapeRendering="crispEdges"
            style={{
              imageRendering: 'pixelated',
              filter: isCrit ? 'drop-shadow(0 0 8px rgba(250,204,21,0.95))' : 'drop-shadow(0 1px 3px rgba(0,0,0,0.6))',
            }}
          >
            <ImpactBurstSvg frame={impactFrame} color={impactColor} />
          </svg>
        </div>
      )}
    </div>
  );
};
