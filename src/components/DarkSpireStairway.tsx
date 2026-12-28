import React from 'react';
import { motion } from 'motion/react';
import { DigimonSpecies, PartnerAuraId } from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';

interface DarkSpireEntranceProps {
  species?: DigimonSpecies;
  partnerName: string;
  personalBest: number;
  totalCleared: number;
  auraId?: PartnerAuraId;
  isOverclocked?: boolean;
  onEnter: () => void;
  disabled?: boolean;
}

/** Atmospheric pixel-art Dark Spire doorway with winding stone stairs leading up inside */
export const DarkSpireEntranceScene: React.FC<DarkSpireEntranceProps> = ({
  species,
  partnerName,
  personalBest,
  totalCleared,
  auraId,
  isOverclocked,
  onEnter,
  disabled,
}) => {
  return (
    <div className="relative w-full h-[250px] sm:h-[276px] rounded-2xl overflow-hidden border border-purple-500/55 bg-[#120b1e] shadow-[inset_0_0_40px_rgba(0,0,0,0.75)] select-none">
      {/* Crisp pixel Dark Spire exterior & inner ascending stairway backdrop */}
      <svg
        viewBox="0 0 320 176"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
        shapeRendering="crispEdges"
      >
        <defs>
          <linearGradient id="spireSkyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e1033" />
            <stop offset="48%" stopColor="#2e1848" />
            <stop offset="100%" stopColor="#160c24" />
          </linearGradient>
          <radialGradient id="spireMoonGlow" cx="50%" cy="22%" r="48%">
            <stop offset="0%" stopColor="#c084fc" stopOpacity="0.4" />
            <stop offset="60%" stopColor="#6b21a8" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#120b1e" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Twilight purple sky & misty glow */}
        <rect x="0" y="0" width="320" height="176" fill="url(#spireSkyGrad)" />
        <rect x="0" y="0" width="320" height="176" fill="url(#spireMoonGlow)" />

        {/* Distant jagged pixel spires / dark forest ridge */}
        <polygon points="0,124 24,96 42,118 68,88 92,126 0,126" fill="#180e28" />
        <polygon points="228,126 254,90 274,114 298,86 320,118 320,126" fill="#180e28" />
        <rect x="0" y="122" width="320" height="54" fill="#1a1228" />

        {/* Subtle pixel clouds / violet fog bands */}
        <rect x="18" y="34" width="46" height="4" fill="#4c1d95" opacity="0.45" />
        <rect x="30" y="30" width="24" height="4" fill="#6b21a8" opacity="0.35" />
        <rect x="242" y="28" width="52" height="4" fill="#4c1d95" opacity="0.45" />
        <rect x="256" y="24" width="26" height="4" fill="#6b21a8" opacity="0.35" />

        {/* Towering Dark Spire / Control Obelisk silhouette rising into the sky */}
        <polygon points="104,132 132,0 188,0 216,132" fill="#241936" />
        <polygon points="104,132 132,0 156,0 150,132" fill="#322349" />
        <polygon points="150,132 156,0 188,0 216,132" fill="#191026" />
        {/* Sharp lavender rim edges */}
        <rect x="108" y="102" width="3" height="28" fill="#a855f7" opacity="0.4" />
        <rect x="115" y="72" width="3" height="30" fill="#c084fc" opacity="0.35" />
        <rect x="122" y="40" width="3" height="32" fill="#d8b4fe" opacity="0.35" />
        <rect x="128" y="6" width="3" height="34" fill="#e9d5ff" opacity="0.32" />
        <rect x="199" y="60" width="2" height="72" fill="#4c1d95" opacity="0.55" />

        {/* Glowing carved spire runes flanking the obelisk */}
        <rect x="114" y="54" width="4" height="2" fill="#c084fc" opacity="0.7" />
        <rect x="116" y="56" width="2" height="8" fill="#a855f7" opacity="0.7" />
        <rect x="196" y="48" width="4" height="2" fill="#a855f7" opacity="0.65" />
        <rect x="198" y="50" width="2" height="8" fill="#7e22ce" opacity="0.65" />
        <rect x="118" y="84" width="6" height="2" fill="#a855f7" opacity="0.55" />
        <rect x="194" y="80" width="6" height="2" fill="#9333ea" opacity="0.55" />

        {/* Grand Archway Entrance frame */}
        <rect x="114" y="34" width="92" height="98" fill="#2e2242" />
        <rect x="118" y="28" width="84" height="8" fill="#3b2c54" />
        <rect x="124" y="22" width="72" height="6" fill="#4c396b" />
        <rect x="112" y="34" width="12" height="98" fill="#453560" />
        <rect x="196" y="34" width="12" height="98" fill="#231934" />
        {/* Arch keystone */}
        <rect x="152" y="20" width="16" height="14" fill="#6b528e" />
        <rect x="157" y="24" width="6" height="6" fill="#c084fc" />
        <rect x="159" y="26" width="2" height="2" fill="#f3e8ff" />

        {/* Dark interior doorway receding up into the staircase */}
        <rect x="124" y="36" width="72" height="96" fill="#0d0618" />
        {/* Faint upper violet mist inside tower */}
        <rect x="126" y="38" width="68" height="26" fill="#2e1065" opacity="0.45" />
        <rect x="132" y="42" width="56" height="18" fill="#581c87" opacity="0.35" />
        <rect x="142" y="46" width="36" height="10" fill="#a855f7" opacity="0.3" />

        {/* Winding pixel staircase ascending deeper into the tower */}
        {[
          { x: 146, y: 54, w: 28, h: 4, top: '#6d578e', face: '#3a2b52' },
          { x: 143, y: 60, w: 34, h: 5, top: '#745e96', face: '#3f2e59' },
          { x: 140, y: 67, w: 40, h: 5, top: '#7b649e', face: '#43325e' },
          { x: 136, y: 74, w: 48, h: 6, top: '#8169a6', face: '#483566' },
          { x: 132, y: 82, w: 56, h: 6, top: '#886fae', face: '#4e396e' },
          { x: 128, y: 90, w: 64, h: 7, top: '#8e75b5', face: '#523c73' },
          { x: 124, y: 99, w: 72, h: 7, top: '#7d65a3', face: '#463363' },
          { x: 118, y: 108, w: 84, h: 8, top: '#6b558c', face: '#392852' },
          { x: 110, y: 118, w: 100, h: 9, top: '#5a4678', face: '#2e2044' },
        ].map((step, i) => (
          <g key={i}>
            <rect x={step.x} y={step.y} width={step.w} height={2} fill={step.top} />
            <rect x={step.x} y={step.y + 2} width={step.w} height={step.h - 2} fill={step.face} />
            {/* Side step highlights */}
            <rect x={step.x + 2} y={step.y} width={6} height={1} fill="#d8b4fe" opacity="0.35" />
          </g>
        ))}

        {/* Small upper landing glowing gate far up the stairs */}
        <rect x="152" y="42" width="16" height="12" fill="#3b0764" />
        <rect x="155" y="45" width="10" height="9" fill="#c084fc" opacity="0.55" />
        <rect x="158" y="47" width="4" height="7" fill="#f3e8ff" opacity="0.7" />

        {/* Twin cracked stone braziers flanking the stair entrance */}
        {[92, 214].map((bx, i) => (
          <g key={i}>
            <rect x={bx} y="106" width="14" height="22" fill="#36284d" />
            <rect x={bx - 2} y="102" width="18" height="4" fill="#4f3d6b" />
            <rect x={bx - 1} y="128" width="16" height="4" fill="#231933" />
            {/* Flickering pixel violet flames */}
            <rect x={bx + 2} y="96" width="10" height="6" fill="#a855f7" />
            <rect x={bx + 4} y="91" width="6" height="6" fill="#d8b4fe" />
            <rect x={bx + 6} y="88" width="2" height="4" fill="#faf5ff" />
          </g>
        ))}

        {/* Foreground cracked obsidian plaza stones */}
        <rect x="0" y="128" width="320" height="48" fill="#1b1329" />
        <rect x="0" y="128" width="320" height="2" fill="#43325e" />
        {[12, 46, 82, 118, 160, 198, 234, 272, 298].map((sx, idx) => (
          <rect
            key={idx}
            x={sx}
            y={136 + (idx % 2) * 12}
            width={24}
            height={8}
            fill={idx % 2 === 0 ? '#241a35' : '#2a1e3e'}
          />
        ))}
        {/* Wide base step in front of entrance */}
        <rect x="96" y="128" width="128" height="10" fill="#473663" />
        <rect x="96" y="128" width="128" height="2" fill="#8b70b8" />
        <rect x="86" y="138" width="148" height="10" fill="#3a2c52" />
        <rect x="86" y="138" width="148" height="2" fill="#6f5894" />
      </svg>

      {/* Drifting violet spire spores */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[
          { left: '16%', top: '30%', size: 4, delay: 0, dur: 4.5, color: '#e9d5ff' },
          { left: '28%', top: '62%', size: 3, delay: 0.9, dur: 3.8, color: '#c084fc' },
          { left: '42%', top: '24%', size: 4, delay: 1.5, dur: 5.1, color: '#a855f7' },
          { left: '58%', top: '38%', size: 3, delay: 0.4, dur: 4.1, color: '#f3e8ff' },
          { left: '72%', top: '28%', size: 4, delay: 2.1, dur: 4.9, color: '#c084fc' },
          { left: '84%', top: '58%', size: 3, delay: 1.2, dur: 3.6, color: '#a855f7' },
        ].map((p, idx) => (
          <motion.span
            key={idx}
            className="absolute block"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              boxShadow: `0 0 6px ${p.color}`,
            }}
            animate={{ y: [-4, -22, -4], opacity: [0.25, 0.95, 0.25] }}
            transition={{ duration: p.dur, delay: p.delay, repeat: Infinity, ease: 'easeInOut' }}
          />
        ))}
      </div>

      {/* Partner standing at the base of the Dark Spire stairs */}
      <motion.div
        className="absolute left-1/2 -translate-x-1/2 bottom-[38px] sm:bottom-[42px] flex flex-col items-center pointer-events-none"
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="w-12 h-2.5 rounded-full bg-black/55 blur-[1px] -mb-2" />
        <DigimonSprite
          species={species}
          action="idle"
          scale={1.45}
          auraId={auraId}
          isOverclocked={isOverclocked}
        />
      </motion.div>

      {/* Top HUD plaque */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
        <div className="px-2.5 py-1 rounded-xl bg-slate-950/85 border border-purple-400/50 backdrop-blur-sm">
          <div className="font-pixel text-[8px] text-purple-300 tracking-wide">DARK SPIRE GATE</div>
          <div className="font-chakra text-[11px] font-bold text-white tabular-nums">
            Best: <span className="text-amber-300">F{personalBest}</span> · Cleared: {totalCleared}
          </div>
        </div>
        <div className="px-2.5 py-1 rounded-xl bg-slate-950/85 border border-slate-700/80 font-chakra text-[10px] text-slate-300 font-semibold">
          {partnerName}
        </div>
      </div>

      {/* Bottom climb-the-stairs CTA */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[300px]">
        <button
          type="button"
          disabled={disabled}
          onClick={onEnter}
          className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-purple-600/95 hover:bg-purple-500 disabled:opacity-45 border border-purple-300/70 text-white font-pixel text-[9px] sm:text-[10px] tracking-wider shadow-[0_4px_16px_rgba(168,85,247,0.45)] flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
        >
          <span>▲</span>
          <span>ASCEND FLOOR 1</span>
          <span>▲</span>
        </button>
      </div>
    </div>
  );
};

interface DarkSpireStairProgressProps {
  currentFloor: number;
  maxVisibleFloors?: number;
  compact?: boolean;
}

/** Compact live stairwell progress strip during Spire combat showing your climb */
export const DarkSpireStairProgress: React.FC<DarkSpireStairProgressProps> = ({
  currentFloor,
  maxVisibleFloors = 5,
}) => {
  const startFloor = Math.max(1, currentFloor - 1);
  const floors = Array.from({ length: maxVisibleFloors }, (_, i) => startFloor + i);

  return (
    <div className="flex items-end justify-between gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950/90 border border-purple-500/35 overflow-hidden">
      <div className="flex items-end gap-1 flex-1">
        {floors.map((f, idx) => {
          const isCurrent = f === currentFloor;
          const isCleared = f < currentFloor;
          const isGuardian = f % 3 === 0;
          const stepH = 12 + idx * 5;
          return (
            <div key={f} className="flex-1 flex flex-col items-center gap-0.5 min-w-0">
              <div className="text-[9px] font-pixel leading-none h-3 flex items-center">
                {isCurrent ? (
                  <span className="text-amber-300 animate-bounce">▼</span>
                ) : isGuardian ? (
                  <span className="text-rose-400">★</span>
                ) : isCleared ? (
                  <span className="text-emerald-400">✓</span>
                ) : null}
              </div>
              <div
                className={`w-full border transition-all flex items-center justify-center font-pixel text-[8px] tabular-nums ${
                  isCurrent
                    ? 'bg-purple-600/90 border-purple-300 text-white shadow-[0_0_8px_rgba(192,132,252,0.55)]'
                    : isCleared
                    ? 'bg-emerald-950/75 border-emerald-500/50 text-emerald-300'
                    : isGuardian
                    ? 'bg-rose-950/65 border-rose-500/45 text-rose-300'
                    : 'bg-slate-900 border-slate-700/80 text-slate-400'
                }`}
                style={{ height: stepH }}
              >
                F{f}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface DarkSpireClimbingCutsceneProps {
  species?: DigimonSpecies;
  fromFloor: number;
  toFloor: number;
  auraId?: PartnerAuraId;
  isOverclocked?: boolean;
}

/** Short animated pixel-stair climb played between Spire battles as rounds progress */
export const DarkSpireClimbingCutscene: React.FC<DarkSpireClimbingCutsceneProps> = ({
  species,
  fromFloor,
  toFloor,
  auraId,
  isOverclocked,
}) => {
  const isGuardian = toFloor % 3 === 0;
  return (
    <div className="relative w-full h-[220px] sm:h-[244px] rounded-2xl overflow-hidden border border-purple-400/60 bg-[#120b1e] shadow-[inset_0_0_32px_rgba(0,0,0,0.8)] select-none">
      {/* Diagonal pixel staircase ascending bottom-left to top-right */}
      <svg
        viewBox="0 0 320 160"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
        shapeRendering="crispEdges"
      >
        <rect x="0" y="0" width="320" height="160" fill="#170d26" />
        {/* Interior tower stone wall bricks */}
        {[0, 32, 64, 96, 128].map((rowY, r) => (
          <g key={r}>
            <rect x="0" y={rowY} width="320" height="1" fill="#2a1b42" />
            {[20, 74, 132, 190, 248, 296].map((colX, c) => (
              <rect key={c} x={colX + (r % 2) * 18} y={rowY} width="1" height="32" fill="#241638" />
            ))}
          </g>
        ))}

        {/* Narrow arched windows showing purple twilight sky */}
        {[64, 160, 256].map((wx, i) => (
          <g key={i}>
            <rect x={wx - 10} y={14 + (2 - i) * 10} width="20" height="36" fill="#2e1065" />
            <rect x={wx - 7} y={17 + (2 - i) * 10} width="14" height="30" fill="#581c87" opacity="0.65" />
            <rect x={wx - 2} y={17 + (2 - i) * 10} width="2" height="30" fill="#170d26" />
            <rect x={wx - 7} y={32 + (2 - i) * 10} width="14" height="2" fill="#170d26" />
          </g>
        ))}

        {/* Flickering wall torches */}
        {[112, 208].map((tx, i) => (
          <g key={i}>
            <rect x={tx} y={66 - i * 24} width="4" height="12" fill="#573a21" />
            <rect x={tx - 2} y={58 - i * 24} width="8" height="8" fill="#a855f7" />
            <rect x={tx} y={54 - i * 24} width="4" height="6" fill="#e9d5ff" />
          </g>
        ))}

        {/* Ascending pixel stone staircase from lower-left to upper-right */}
        {Array.from({ length: 10 }, (_, idx) => {
          const sx = 8 + idx * 30;
          const sy = 142 - idx * 10;
          return (
            <g key={idx}>
              <rect x={sx} y={sy} width="34" height="3" fill="#9a82c2" />
              <rect x={sx} y={sy + 3} width="34" height={160 - sy} fill={idx % 2 === 0 ? '#3a2b54' : '#32244a'} />
              <rect x={sx + 3} y={sy} width="10" height="1" fill="#e9d5ff" opacity="0.4" />
            </g>
          );
        })}

        {/* Upper landing doorway glow */}
        <rect x="268" y="18" width="44" height="36" fill={isGuardian ? '#4c0519' : '#3b0764'} />
        <rect
          x="274"
          y="24"
          width="32"
          height="30"
          fill={isGuardian ? '#fb7185' : '#c084fc'}
          opacity="0.55"
        />
      </svg>

      {/* Partner walking up the steps */}
      <motion.div
        className="absolute pointer-events-none"
        initial={{ left: '12%', bottom: '18%' }}
        animate={{ left: '68%', bottom: '56%' }}
        transition={{ duration: 0.95, ease: 'easeInOut' }}
      >
        <motion.div
          animate={{ y: [0, -7, 0, -7, 0, -6, 0] }}
          transition={{ duration: 0.95, ease: 'linear' }}
        >
          <DigimonSprite
            species={species}
            action="walk"
            facing="right"
            scale={1.45}
            auraId={auraId}
            isOverclocked={isOverclocked}
          />
        </motion.div>
      </motion.div>

      {/* Banner badge */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-xl bg-slate-950/90 border border-purple-400/65 text-center shadow-lg">
        <div className="font-pixel text-[8px] text-purple-300 tracking-wider">
          FLOOR {fromFloor} CLEARED
        </div>
        <div className={`font-chakra font-bold text-sm ${isGuardian ? 'text-rose-300' : 'text-amber-200'}`}>
          {isGuardian ? `▲ Ascending to Guardian Floor ${toFloor}!` : `▲ Climbing Stairs to Floor ${toFloor}...`}
        </div>
      </div>
    </div>
  );
};
