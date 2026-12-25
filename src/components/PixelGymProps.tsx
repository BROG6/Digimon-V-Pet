import React from 'react';
import { motion } from 'motion/react';
import { PixelGridIcon } from './PixelItemIcons';

// ============================================================================
// 1. WOODEN GYM SIGNPOST (All Training Stations)
// ============================================================================
export const PixelGymSignpost: React.FC<{ label: string; className?: string }> = ({
  label,
  className = '',
}) => (
  <div className={`relative inline-flex flex-col items-center select-none pointer-events-none ${className}`}>
    <div className="relative w-14 sm:w-16">
      <svg
        viewBox="0 0 32 42"
        shapeRendering="crispEdges"
        className="w-full h-auto block drop-shadow-[0_3px_0_rgba(0,0,0,0.45)]"
        style={{ imageRendering: 'pixelated' }}
        aria-label={`${label} Station Signpost`}
      >
        {/* Grass Base Pad */}
        <rect x="6" y="38" width="20" height="3" fill="#1e1712" />
        <rect x="7" y="37" width="18" height="1" fill="#1e1712" />
        <rect x="7" y="38" width="18" height="2" fill="#47943b" />
        <rect x="8" y="38" width="16" height="1" fill="#74cc55" />
        <rect x="7" y="39" width="4" height="1" fill="#2c632b" />
        <rect x="21" y="39" width="4" height="1" fill="#2c632b" />
        {/* Tiny grass blades */}
        <rect x="9" y="36" width="1" height="2" fill="#47943b" />
        <rect x="22" y="36" width="1" height="2" fill="#47943b" />

        {/* Vertical Wooden Post */}
        <rect x="13" y="1" width="6" height="38" fill="#1e130c" />
        <rect x="14" y="2" width="4" height="36" fill="#7a4424" />
        <rect x="14" y="2" width="1" height="36" fill="#9c5a30" />
        <rect x="17" y="2" width="1" height="36" fill="#522a15" />
        {/* Rounded pixel cap */}
        <rect x="14" y="0" width="4" height="1" fill="#1e130c" />
        <rect x="14" y="1" width="3" height="1" fill="#b46e3c" />

        {/* Upper Wooden Plank */}
        <rect x="1" y="5" width="30" height="9" fill="#1e130c" />
        <rect x="2" y="6" width="28" height="7" fill="#7a4424" />
        <rect x="2" y="6" width="28" height="1" fill="#a86234" />
        <rect x="2" y="12" width="28" height="1" fill="#4f2914" />
        <rect x="2" y="9" width="3" height="1" fill="#5e321a" />
        <rect x="27" y="10" width="3" height="1" fill="#5e321a" />

        {/* Lower Wooden Plank */}
        <rect x="1" y="15" width="30" height="9" fill="#1e130c" />
        <rect x="2" y="16" width="28" height="7" fill="#6f3c1f" />
        <rect x="2" y="16" width="28" height="1" fill="#9c5a30" />
        <rect x="2" y="22" width="28" height="1" fill="#472412" />
        <rect x="2" y="19" width="4" height="1" fill="#542c16" />
        <rect x="28" y="18" width="2" height="1" fill="#542c16" />

        {/* Plank Gap Shadow */}
        <rect x="1" y="14" width="30" height="1" fill="#1e130c" />

        {/* Nailed Parchment Board */}
        <rect x="5" y="7" width="22" height="15" fill="#2c1a0e" />
        <rect x="6" y="8" width="20" height="13" fill="#d8ab79" />
        <rect x="6" y="8" width="20" height="1" fill="#f0cba0" />
        <rect x="6" y="8" width="1" height="13" fill="#edd0aa" />
        <rect x="6" y="20" width="20" height="1" fill="#b48356" />
        <rect x="25" y="9" width="1" height="12" fill="#b48356" />
        {/* Crisp diagonal paper shade band */}
        <rect x="15" y="16" width="10" height="4" fill="#cb9a69" />
        <rect x="19" y="12" width="6" height="4" fill="#cb9a69" />
        {/* Wood grain / ink scribble ticks */}
        <rect x="8" y="19" width="5" height="1" fill="#a67549" />
        <rect x="19" y="10" width="4" height="1" fill="#a67549" />
        {/* Corner Iron Nails */}
        <rect x="7" y="9" width="1" height="1" fill="#4a2815" />
        <rect x="24" y="9" width="1" height="1" fill="#4a2815" />
        <rect x="7" y="19" width="1" height="1" fill="#4a2815" />
        <rect x="24" y="19" width="1" height="1" fill="#4a2815" />
      </svg>
      <div className="absolute inset-x-[18%] top-[19%] h-[30%] flex items-center justify-center">
        <span className="font-pixel text-[8px] sm:text-[9px] font-bold text-[#3b200c] tracking-tight leading-none drop-shadow-[0_1px_0_rgba(255,235,205,0.75)]">
          {label}
        </span>
      </div>
    </div>
  </div>
);

// Repeating HD pixel-art dirt ground tile (square pixels at any viewport width)
const PIXEL_DIRT_TILE_SVG = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='22' shape-rendering='crispEdges'>` +
    `<rect width='64' height='22' fill='#473425'/>` +
    // Top outline & sunlit ridge rim
    `<rect x='0' y='0' width='64' height='1' fill='#281b12'/>` +
    `<rect x='0' y='1' width='64' height='2' fill='#70553c'/>` +
    `<rect x='4' y='1' width='9' height='1' fill='#87684b'/>` +
    `<rect x='22' y='1' width='12' height='1' fill='#87684b'/>` +
    `<rect x='45' y='1' width='10' height='1' fill='#87684b'/>` +
    // Upper soil band + Bayer pixel dithering
    `<rect x='0' y='3' width='64' height='4' fill='#5b4430'/>` +
    `<rect x='2' y='3' width='2' height='1' fill='#70553c'/>` +
    `<rect x='14' y='3' width='3' height='1' fill='#70553c'/>` +
    `<rect x='36' y='3' width='2' height='1' fill='#70553c'/>` +
    `<rect x='52' y='3' width='4' height='1' fill='#70553c'/>` +
    `<rect x='8' y='6' width='2' height='1' fill='#473425'/>` +
    `<rect x='20' y='6' width='2' height='1' fill='#473425'/>` +
    `<rect x='30' y='6' width='3' height='1' fill='#473425'/>` +
    `<rect x='44' y='6' width='2' height='1' fill='#473425'/>` +
    `<rect x='58' y='6' width='2' height='1' fill='#473425'/>` +
    // Mid earth band + pixel pebbles
    `<rect x='0' y='7' width='64' height='7' fill='#473425'/>` +
    `<rect x='5' y='9' width='3' height='2' fill='#3a291d'/>` +
    `<rect x='5' y='9' width='2' height='1' fill='#6d5a4a'/>` +
    `<rect x='19' y='11' width='2' height='1' fill='#6d5a4a'/>` +
    `<rect x='31' y='8' width='3' height='2' fill='#332419'/>` +
    `<rect x='32' y='8' width='2' height='1' fill='#7a6554'/>` +
    `<rect x='49' y='10' width='4' height='2' fill='#332419'/>` +
    `<rect x='49' y='10' width='3' height='1' fill='#6d5a4a'/>` +
    `<rect x='60' y='8' width='2' height='1' fill='#5b4430'/>` +
    // Lower shaded band + soil cracks
    `<rect x='0' y='14' width='64' height='5' fill='#38281c'/>` +
    `<rect x='3' y='14' width='3' height='1' fill='#473425'/>` +
    `<rect x='16' y='14' width='2' height='1' fill='#473425'/>` +
    `<rect x='27' y='14' width='4' height='1' fill='#473425'/>` +
    `<rect x='41' y='14' width='3' height='1' fill='#473425'/>` +
    `<rect x='55' y='14' width='2' height='1' fill='#473425'/>` +
    `<rect x='11' y='16' width='2' height='1' fill='#574232'/>` +
    `<rect x='38' y='17' width='3' height='1' fill='#281b12'/>` +
    `<rect x='52' y='15' width='2' height='1' fill='#281b12'/>` +
    // Deep bottom edge
    `<rect x='0' y='19' width='64' height='3' fill='#281b12'/>` +
    `<rect x='6' y='19' width='2' height='1' fill='#38281c'/>` +
    `<rect x='24' y='19' width='3' height='1' fill='#38281c'/>` +
    `<rect x='46' y='19' width='2' height='1' fill='#38281c'/>` +
  `</svg>`
);

const PIXEL_GRASS_TRIM_SVG = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='8' shape-rendering='crispEdges'>` +
    `<rect x='0' y='2' width='64' height='2' fill='#1f1914'/>` +
    `<rect x='0' y='3' width='64' height='3' fill='#47943b'/>` +
    `<rect x='2' y='2' width='8' height='2' fill='#74cc55'/>` +
    `<rect x='18' y='2' width='6' height='2' fill='#74cc55'/>` +
    `<rect x='36' y='2' width='10' height='2' fill='#74cc55'/>` +
    `<rect x='54' y='2' width='6' height='2' fill='#74cc55'/>` +
    // Blades sticking up
    `<rect x='5' y='0' width='2' height='2' fill='#74cc55'/>` +
    `<rect x='21' y='1' width='1' height='1' fill='#74cc55'/>` +
    `<rect x='40' y='0' width='2' height='2' fill='#74cc55'/>` +
    `<rect x='56' y='1' width='2' height='1' fill='#74cc55'/>` +
    // Hanging moss teeth over the dirt edge
    `<rect x='0' y='6' width='4' height='1' fill='#2c632b'/>` +
    `<rect x='8' y='6' width='5' height='1' fill='#2c632b'/>` +
    `<rect x='19' y='6' width='3' height='2' fill='#2c632b'/>` +
    `<rect x='29' y='6' width='6' height='1' fill='#2c632b'/>` +
    `<rect x='42' y='6' width='4' height='2' fill='#2c632b'/>` +
    `<rect x='53' y='6' width='5' height='1' fill='#2c632b'/>` +
  `</svg>`
);

export const PixelGymFloor: React.FC<{
  showGrassTrim?: boolean;
  className?: string;
}> = ({ showGrassTrim = false, className = '' }) => (
  <div
    className={`absolute inset-x-0 bottom-0 h-[44px] pointer-events-none select-none ${className}`}
    style={{
      backgroundImage: `url("data:image/svg+xml,${PIXEL_DIRT_TILE_SVG}")`,
      backgroundRepeat: 'repeat-x',
      backgroundPosition: 'bottom left',
      backgroundSize: '128px 44px',
      imageRendering: 'pixelated',
    }}
  >
    {showGrassTrim && (
      <div
        className="absolute inset-x-0 -top-[6px] h-[16px] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,${PIXEL_GRASS_TRIM_SVG}")`,
          backgroundRepeat: 'repeat-x',
          backgroundPosition: 'top left',
          backgroundSize: '128px 16px',
          imageRendering: 'pixelated',
        }}
      />
    )}
  </div>
);

// Repeating HD pixel-art indoor dojo stone/mat floor matched to gym-indoor.webp palette
const PIXEL_INDOOR_TILE_SVG = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='22' shape-rendering='crispEdges'>` +
    // Cool ivory-taupe stone tile base matching gym-indoor.webp bottom tiles
    `<rect width='64' height='22' fill='#c4bbb8'/>` +
    // Top trim wall-baseboard edge (subtle slate-plum bevel)
    `<rect x='0' y='0' width='64' height='1' fill='#5a4b5d'/>` +
    `<rect x='0' y='1' width='64' height='1' fill='#8e7c8a'/>` +
    `<rect x='0' y='2' width='64' height='1' fill='#dcd4d1'/>` +
    // Alternating subtle tile shade blocks & crisp grout lines (upper row y=3..11)
    `<rect x='0' y='3' width='31' height='8' fill='#cfc6c3'/>` +
    `<rect x='32' y='3' width='31' height='8' fill='#c2b8b6'/>` +
    `<rect x='1' y='4' width='29' height='1' fill='#dfd8d5'/>` +
    `<rect x='33' y='4' width='29' height='1' fill='#d2cac8'/>` +
    `<rect x='31' y='3' width='1' height='8' fill='#8c7c88'/>` +
    `<rect x='63' y='3' width='1' height='8' fill='#8c7c88'/>` +
    `<rect x='0' y='11' width='64' height='1' fill='#806e7c'/>` +
    // Center plum-mauve dojo runner stripe with clean pixel specular ticks
    `<rect x='0' y='12' width='64' height='5' fill='#988593'/>` +
    `<rect x='0' y='12' width='64' height='1' fill='#b09fa9'/>` +
    `<rect x='8' y='13' width='10' height='1' fill='#a694a0'/>` +
    `<rect x='38' y='13' width='12' height='1' fill='#a694a0'/>` +
    `<rect x='15' y='12' width='1' height='5' fill='#7b6878'/>` +
    `<rect x='47' y='12' width='1' height='5' fill='#7b6878'/>` +
    `<rect x='0' y='16' width='64' height='1' fill='#756373'/>` +
    // Foreground beveled stone tiles (bottom row y=17..21)
    `<rect x='0' y='17' width='31' height='4' fill='#bfb5b3'/>` +
    `<rect x='32' y='17' width='31' height='4' fill='#b4a9a8'/>` +
    `<rect x='16' y='17' width='1' height='4' fill='#7f6e7c'/>` +
    `<rect x='48' y='17' width='1' height='4' fill='#7f6e7c'/>` +
    `<rect x='0' y='21' width='64' height='1' fill='#6d586e'/>` +
    // Tiny subtle stone pixel speckles
    `<rect x='11' y='7' width='2' height='1' fill='#b9afb0'/>` +
    `<rect x='44' y='8' width='2' height='1' fill='#b3a7a8'/>` +
    `<rect x='25' y='18' width='2' height='1' fill='#d0c7c4'/>` +
    `<rect x='54' y='19' width='2' height='1' fill='#a09396'/>` +
  `</svg>`
);

export const PixelIndoorGymFloor: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`absolute inset-x-0 bottom-0 h-[44px] pointer-events-none select-none ${className}`}
    style={{
      backgroundImage: `url("data:image/svg+xml,${PIXEL_INDOOR_TILE_SVG}")`,
      backgroundRepeat: 'repeat-x',
      backgroundPosition: 'bottom left',
      backgroundSize: '128px 44px',
      imageRendering: 'pixelated',
    }}
  />
);

// ============================================================================
// 2. HP STATION: HEAVY MOSSY BOULDER (26x20 Crisp Pixel Art)
// ============================================================================
const BOULDER_PALETTE: Record<string, string> = {
  K: '#18181b', // Dark rock outline
  G: '#4ade80', // Bright moss highlight
  g: '#15803d', // Deep moss shadow
  H: '#a8a29e', // Top stone highlight
  L: '#78716c', // Light granite
  M: '#57534e', // Mid rock body
  D: '#44403c', // Shaded granite
  S: '#292524', // Deep rock crease & base
};

const BOULDER_GRID = [
  '........KKKKKKKKKK........',
  '......KKGGggggHHHHKK......',
  '....KKGGGGggggHHHHLLKK....',
  '...KGGGgggHHHHLLLLMMMMK...',
  '..KGGggHHHHLLLLMMMMSMMMK..',
  '.KHHHLLLLMMMMMMMSMMDDDDDK.',
  '.KHLLLMMMMMSMMMMDDDDDDDDK.',
  'KHLMMMMMSSMMDDDDDDDDDDDDDK',
  'KLMMMMSDDDDDDDDSSSDDDDDDDK',
  'KMMMSDDDDDDDDSSDDDDDDDDDDK',
  'KMMDDSSSDDDDDDDDDDDDDDDDSK',
  'KMDDDDSSSDDDDDDDDDDDDDSSSK',
  'KDDDDDDDDDDDDDDDDDDSSSSSSK',
  'KDDDDDDDDDDDDDSSSSSSSSSSSK',
  '.KDDDDDDSSSSSSSSSSSSSSSSK.',
  '.KSSSSSSSSSSSSSSSSSSSSSSK.',
  '..KKKKKKKKKKKKKKKKKKKKKK..',
];

export const PixelBoulderProp: React.FC<{
  cracked?: boolean;
  className?: string;
}> = ({ cracked = false, className = 'w-24 h-auto' }) => (
  <div className="relative inline-flex items-center justify-center select-none pointer-events-none">
    <PixelGridIcon grid={BOULDER_GRID} palette={BOULDER_PALETTE} className={className} label="Heavy Boulder" />
    {cracked && (
      <svg
        viewBox="0 0 26 17"
        shapeRendering="crispEdges"
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ imageRendering: 'pixelated' }}
      >
        <rect x="7" y="6" width="2" height="1" fill="#fef08a" />
        <rect x="9" y="7" width="2" height="1" fill="#fde047" />
        <rect x="11" y="8" width="2" height="2" fill="#f59e0b" />
        <rect x="9" y="10" width="2" height="1" fill="#fef08a" />
      </svg>
    )}
  </div>
);

// ============================================================================
// 3. MP STATION: WATERFALL CLIFF & SPLASH POOL (Pixel Art)
// ============================================================================
const CLIFF_PALETTE: Record<string, string> = {
  K: '#141824',
  G: '#22c55e',
  g: '#166534',
  R: '#64748b',
  M: '#475569',
  D: '#334155',
  W: '#e0f2fe',
  C: '#7dd3fc',
  B: '#0284c7',
  b: '#0369a1',
};

const CLIFF_TOP_GRID = [
  'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
  'KGGGGggGGGGggGGGGGGGGggGGGGggGGK',
  'KRRRRMMWWWWCCCCBBBBWWWWCCCCMMRRK',
  'KMMMMDDWWWWCCCCBBBBWWWWCCCCDDMMK',
  'KDDDDDDWWWWCCCCBBBBWWWWCCCCDDDDK',
];

const WATER_STREAM_GRID = [
  '..KWWCCBBWWCCBBCCWWBBCCWWCCBBK..',
  '..KCCWWBBCCWWBBWWCCBBWWCCWWBBK..',
  '..KWWBBCCWWCCBBCCWWBBCCWWCCBBK..',
  '..KBBWWCCBBWWCCWWCCBBWWCCWWBBK..',
  '..KWWCCBBWWCCBBCCWWBBCCWWCCBBK..',
  '..KCCWWBBCCWWBBWWCCBBWWCCWWBBK..',
];

const SPLASH_POOL_GRID = [
  '..KWWWWCCCCBBBBBBBBCCCCWWWWWWK..',
  '.KWCCBBBBWWCCCCCCCCWWBBBBBBCCWK.',
  'KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK',
  '.KKKKKKKKKKKKKKKKKKKKKKKKKKKKKK.',
];

export const PixelWaterfallBackdrop: React.FC<{ isExecuting: boolean }> = ({ isExecuting }) => (
  <div className="absolute inset-x-0 top-0 bottom-5 flex flex-col items-center pointer-events-none select-none overflow-hidden">
    {/* Mossy Rocky Cliff Top */}
    <PixelGridIcon grid={CLIFF_TOP_GRID} palette={CLIFF_PALETTE} className="w-44 h-7 z-10" />

    {/* Scrolling Pixel Waterfall Columns */}
    <div className="relative w-44 flex-1 overflow-hidden flex flex-col">
      <motion.div
        animate={{ y: ['-50%', '0%'] }}
        transition={{ repeat: Infinity, duration: isExecuting ? 0.34 : 0.72, ease: 'linear' }}
        className="flex flex-col w-full"
      >
        <PixelGridIcon grid={WATER_STREAM_GRID} palette={CLIFF_PALETTE} className="w-44 h-16" />
        <PixelGridIcon grid={WATER_STREAM_GRID} palette={CLIFF_PALETTE} className="w-44 h-16" />
        <PixelGridIcon grid={WATER_STREAM_GRID} palette={CLIFF_PALETTE} className="w-44 h-16" />
        <PixelGridIcon grid={WATER_STREAM_GRID} palette={CLIFF_PALETTE} className="w-44 h-16" />
      </motion.div>
    </div>

    {/* Foaming Splash Pool */}
    <motion.div
      animate={{ scaleX: isExecuting ? [1, 1.07, 1] : [1, 1.02, 1] }}
      transition={{ repeat: Infinity, duration: isExecuting ? 0.45 : 1.1 }}
      className="-mt-2 z-10"
    >
      <PixelGridIcon grid={SPLASH_POOL_GRID} palette={CLIFF_PALETTE} className="w-48 h-6" />
    </motion.div>
  </div>
);

// ============================================================================
// 4. OFFENSE STATION: ANCIENT TREE TRUNK (Digimon World 1 Pixel Art)
// ============================================================================
const TREE_PALETTE: Record<string, string> = {
  K: '#1a1109',
  L: '#4ade80', // Leaf highlight
  G: '#22c55e', // Leaf green
  g: '#15803d', // Mid canopy
  d: '#14532d', // Deep canopy shadow
  H: '#b47440', // Bark highlight
  B: '#8a5228', // Bark midtone
  S: '#5c3314', // Bark shadow
  T: '#eab308', // Carved target ring
  R: '#dc2626', // Bullseye center
};

const TREE_GRID = [
  '......KKKKKKKKKKKKKK......',
  '....KKLLLLGGGGGGGGggKK....',
  '..KKLLLLGGGGGGGGggggddKK..',
  '.KLLGGGGGGggggggddddddggK.',
  '.KGGggggggddddddgggdddggK.',
  'KGGgggddddddddggggggggddgK',
  'KggdddddddddggggggddddddgK',
  '.KddddddddddddddddddddddK.',
  '..KKKKKKKKSSSSSSSSKKKKKK..',
  '........KHHBBBBSSK........',
  '........KHBSSSSBSK........',
  '.......KKHBTTTTBSKK.......',
  '.......KHBBTRRTBBSK.......',
  '.......KHBBTTTTBBSK.......',
  '.......KHHBSSSSBSKK.......',
  '.......KHHBBBBBSSK........',
  '.......KHBSSBBBBSSK.......',
  '.......KHHBSSSSBSSK.......',
  '......KKHHBBBBBBSSKK......',
  '.....KKHHBBSSSSBBSSKK.....',
  '....KHHBBBSSSSSSBBBSSK....',
  '...KKKKKKKKKKKKKKKKKKKK...',
];

export const PixelAncientTree: React.FC<{ className?: string }> = ({
  className = 'w-24 h-auto',
}) => <PixelGridIcon grid={TREE_GRID} palette={TREE_PALETTE} className={className} label="Ancient Tree" />;

// ============================================================================
// 5. DEFENSE STATION: GIANT SPRING PUNCHING GLOVE (Digimon World 1 Machine)
// ============================================================================
const GLOVE_PALETTE: Record<string, string> = {
  K: '#160909', // Crisp outline
  H: '#ef4444', // Glove bright red highlight
  R: '#b91c1c', // Glove crimson body
  D: '#7f1d1d', // Glove deep shadow
  W: '#e2e8f0', // Wrist cuff highlight
  C: '#94a3b8', // Steel cuff & spring
  S: '#475569', // Dark steel
  F: '#334155', // Launcher frame
  B: '#1e293b', // Heavy iron anchor
};

const GLOVE_HEAD_GRID = [
  '...KKKKKKKKK......',
  '.KKHHHHHHHHHKK....',
  'KHHHHHRRRRRRRRK...',
  'KHHHRRRRRRRRRRWKK.',
  'KHRRRRRRRRRRRRWCCK',
  'KRRRRDDDDDDDDDWCCK',
  'KRRDDDDDDDDDDDWSSK',
  '.KKDDDDDDDDDDDWSSK',
  '...KKKKKKKKKKKWKK.',
  '..............KK..',
];

const LAUNCHER_BASE_GRID = [
  'KBBBBK',
  'KFFFFK',
  'KFCCFK',
  'KFSSFK',
  'KFFFFK',
  'KBBBBK',
  'KBBBBK',
  'KKKKKK',
];

export const PixelGloveMachine: React.FC<{
  isFiring: boolean;
  hitNonce: number;
}> = ({ isFiring, hitNonce }) => (
  <div className="relative flex items-center justify-end select-none pointer-events-none">
    {/* Animated Giant Glove + Extending Spring */}
    <motion.div
      key={`glove-arm-${hitNonce}`}
      animate={
        isFiring
          ? { x: [12, -52, -48, 8, 0] }
          : { x: 0 }
      }
      transition={{
        duration: 0.56,
        times: [0, 0.25, 0.45, 0.78, 1],
        ease: 'easeOut',
      }}
      className="relative flex items-center z-20 -mr-1"
    >
      <PixelGridIcon grid={GLOVE_HEAD_GRID} palette={GLOVE_PALETTE} className="w-16 h-auto" label="Giant Punching Glove" />
      {/* Accordion Coil Spring */}
      <svg
        viewBox="0 0 28 12"
        shapeRendering="crispEdges"
        className="w-10 h-5 -ml-1 pixel-art"
        style={{ imageRendering: 'pixelated' }}
      >
        <rect x="0" y="5" width="4" height="2" fill="#94a3b8" />
        <rect x="4" y="2" width="3" height="8" fill="#cbd5e1" />
        <rect x="7" y="4" width="3" height="4" fill="#475569" />
        <rect x="10" y="2" width="3" height="8" fill="#cbd5e1" />
        <rect x="13" y="4" width="3" height="4" fill="#475569" />
        <rect x="16" y="2" width="3" height="8" fill="#cbd5e1" />
        <rect x="19" y="4" width="3" height="4" fill="#475569" />
        <rect x="22" y="5" width="6" height="2" fill="#94a3b8" />
      </svg>
    </motion.div>

    {/* Anchored Heavy Iron Launcher Post */}
    <PixelGridIcon grid={LAUNCHER_BASE_GRID} palette={GLOVE_PALETTE} className="w-6 h-auto z-10" />
  </div>
);

// ============================================================================
// 6. BRAINS STATION: BLACKBOARD & PIXEL BOOK + PENCIL (Digimon World 1)
// ============================================================================
export const PixelBlackboardProp: React.FC<{ className?: string }> = ({
  className = 'w-36 h-auto',
}) => (
  <img
    src="/assets/training/blackboard.png"
    alt="Training Blackboard"
    className={`select-none pointer-events-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.55)] ${className}`}
  />
);

const BOOK_PALETTE: Record<string, string> = {
  K: '#0f172a',
  P: '#fef3c7',
  S: '#fde68a',
  B: '#94a3b8',
  Y: '#facc15',
  O: '#f97316',
  R: '#fb7185',
};

const NOTEBOOK_GRID = [
  '.KKKKKK.KKKKKK.',
  'KPPPPPPKPPPPPPK',
  'KPBBPPPKPBBPPPK',
  'KPPPPPPKPPBBPPK',
  'KPBBPPPKPPPPPPK',
  'KSSSSSSKSSSSSSK',
  '.KKKKKKKKKKKKK.',
];

const PENCIL_GRID = [
  '.....KKK',
  '....KRRK',
  '...KYYYK',
  '..KYYYOK',
  '.KYYOK..',
  'KPPK....',
  'KKK.....',
];

export const PixelBookPencilOverhead: React.FC<{ isExecuting: boolean }> = ({ isExecuting }) => (
  <div className="relative flex items-center gap-1 bg-slate-950/80 border border-violet-400/50 rounded-lg px-1.5 py-1 shadow-md">
    <PixelGridIcon grid={NOTEBOOK_GRID} palette={BOOK_PALETTE} className="w-6 h-auto" />
    <motion.div
      animate={
        isExecuting
          ? { x: [-2, 3, -1, 3, -2], y: [0, -2, 1, -2, 0] }
          : { x: [0, 1.5, 0], y: [0, -1, 0] }
      }
      transition={{ repeat: Infinity, duration: isExecuting ? 0.28 : 1.1 }}
    >
      <PixelGridIcon grid={PENCIL_GRID} palette={BOOK_PALETTE} className="w-4 h-auto" />
    </motion.div>
  </div>
);

// ============================================================================
// 7. SHARED PIXEL FX: IMPACT SPARKS, SLASH ARC & DUST PUFFS
// ============================================================================
export const PixelImpactSparks: React.FC<{
  nonce: number;
  variant?: 'orange' | 'cyan' | 'emerald';
  className?: string;
}> = ({ nonce, variant = 'orange', className = '' }) => {
  const c1 = variant === 'cyan' ? '#7dd3fc' : variant === 'emerald' ? '#6ee7b7' : '#fed7aa';
  const c2 = variant === 'cyan' ? '#38bdf8' : variant === 'emerald' ? '#34d399' : '#fb923c';
  const c3 = variant === 'cyan' ? '#e0f2fe' : variant === 'emerald' ? '#fef08a' : '#fef08a';

  return (
    <motion.svg
      key={`sparks-${nonce}`}
      initial={{ opacity: 1, scale: 0.55 }}
      animate={{ opacity: [1, 1, 0], scale: [0.7, 1.25, 1.4] }}
      transition={{ duration: 0.38 }}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      className={`w-12 h-12 pointer-events-none pixel-art ${className}`}
      style={{ imageRendering: 'pixelated' }}
    >
      <rect x="11" y="2" width="2" height="4" fill={c3} />
      <rect x="11" y="18" width="2" height="4" fill={c2} />
      <rect x="2" y="11" width="4" height="2" fill={c2} />
      <rect x="18" y="11" width="4" height="2" fill={c3} />
      <rect x="5" y="5" width="3" height="3" fill={c1} />
      <rect x="16" y="5" width="3" height="3" fill={c2} />
      <rect x="5" y="16" width="3" height="3" fill={c2} />
      <rect x="16" y="16" width="3" height="3" fill={c1} />
      <rect x="9" y="9" width="6" height="6" fill={c3} />
    </motion.svg>
  );
};

export const PixelDustPuff: React.FC<{
  nonce: number;
  direction?: 'left' | 'right';
  className?: string;
}> = ({ nonce, direction = 'left', className = '' }) => (
  <motion.svg
    key={`dust-${nonce}`}
    initial={{ opacity: 0.9, x: 0, scale: 0.7 }}
    animate={{
      opacity: [0.9, 0.75, 0],
      x: direction === 'left' ? -18 : 18,
      y: -6,
      scale: [0.8, 1.2, 1.35],
    }}
    transition={{ duration: 0.45 }}
    viewBox="0 0 16 12"
    shapeRendering="crispEdges"
    className={`w-7 h-5 pointer-events-none pixel-art ${className}`}
    style={{ imageRendering: 'pixelated' }}
  >
    <rect x="3" y="4" width="6" height="4" fill="#d6d3d1" />
    <rect x="6" y="2" width="6" height="5" fill="#e7e5e4" />
    <rect x="9" y="5" width="5" height="4" fill="#a8a29e" />
    <rect x="2" y="6" width="3" height="3" fill="#a8a29e" />
  </motion.svg>
);
