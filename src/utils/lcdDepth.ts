import type { LcdThemeId } from './legacyAndThemes';

export type LcdLandmarkKind =
  | 'hill'
  | 'river'
  | 'shore'
  | 'pier'
  | 'cliff'
  | 'railing'
  | 'ruins'
  | 'courtyard'
  | 'meadow';

export interface LcdDepthSceneSpec {
  /** Walkable horizontal bounds in % of LCD inner width (0..100). */
  minX: number;
  maxX: number;
  /** Walkable vertical foot bounds in % from TOP of LCD screen (matches image Y% under object-cover object-bottom). */
  minY: number;
  maxY: number;
  /** Comfortable resting/foreground depth Y% (used for eating, sleeping, eggs, walk-ins). */
  defaultY: number;
  /** Sprite scale multiplier at minY (farthest point on the walkable plane). */
  minScale: number;
  /** Sprite scale multiplier at maxY (closest foreground point). */
  maxScale: number;
  /** When true, scene stays strictly classic 2D (horizontal walking only, fixed scale & floor Y). */
  is2D?: boolean;
  /** Signature visual landmark the Digimon can stroll up to and admire. */
  landmark: LcdLandmarkKind;
  /** Optional curve returning the exact farthest walkable Y% at a given screen X% (0..100). */
  getHorizonY?: (xPct: number) => number;
  /** Optional curve returning the closest foreground walkable Y% at a given screen X% (0..100). */
  getForegroundY?: (xPct: number) => number;
  /** Optional favorite landmark spots the Digimon likes to visit autonomously. */
  scenicSpots?: Array<{ x: number; y: number }>;
}

const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

/**
 * Per-LCD-scene walkable depth planes calibrated to each background image's
 * exact horizon/shoreline/pier/hill geometry under `object-cover object-bottom`.
 * Screen X% maps onto the centered ~65% crop (source x ≈ 17.5%..82.5%) of 16:9 artwork,
 * while Y% maps 1:1 to source image height (0% = top, 100% = bottom).
 */
export const LCD_DEPTH_SPECS: Record<string, LcdDepthSceneSpec> = {
  // Default 25th Color Brick: rolling olive meadow hill rising gently toward left-center
  'dm-color-brick': {
    minX: 12,
    maxX: 88,
    minY: 43,
    maxY: 74,
    defaultY: 67,
    minScale: 0.46,
    maxScale: 0.94,
    landmark: 'hill',
    getHorizonY: (x) => {
      // Source image has a gentle dome hill peaking around source x=38% (screen x≈32%) at y=43%,
      // sloping gently down toward right edge (screen x=100%) at y=50%.
      const dist = (x - 31) / 48;
      const dome = Math.max(0, 1 - dist * dist) * 6.5;
      return clamp(49.5 - dome, 43, 50);
    },
    scenicSpots: [
      { x: 31, y: 43.5 },
      { x: 64, y: 48.5 },
      { x: 18, y: 46.5 },
    ],
  },

  // Pendulum Color LCD: wide dusty sage plain up to stepped cliff plateau
  'dm-pendulum-color': {
    minX: 12,
    maxX: 88,
    minY: 57,
    maxY: 74,
    defaultY: 68,
    minScale: 0.56,
    maxScale: 0.94,
    landmark: 'hill',
    scenicSpots: [
      { x: 52, y: 57.5 },
      { x: 24, y: 58 },
      { x: 78, y: 58 },
    ],
  },

  // Adventure Riverbank: golden dirt clearing running right up to the river edge (y≈58%)
  'adventure-river': {
    minX: 12,
    maxX: 88,
    minY: 58,
    maxY: 75,
    defaultY: 68,
    minScale: 0.58,
    maxScale: 0.94,
    landmark: 'river',
    getHorizonY: (x) => {
      // Subtle gentle curve matching the riverbank shoreline (slightly bowed toward viewer on sides)
      if (x < 22) return 59.5;
      if (x > 80) return 59;
      return 57.5 + Math.abs(x - 50) * 0.03;
    },
    scenicSpots: [
      { x: 48, y: 58 },
      { x: 20, y: 60 },
      { x: 78, y: 59 },
    ],
  },

  // Adventure Summer Camp: cabin clearing & grassy slope back to treeline
  'adventure-camp': {
    minX: 12,
    maxX: 88,
    minY: 58,
    maxY: 75,
    defaultY: 68,
    minScale: 0.56,
    maxScale: 0.94,
    landmark: 'meadow',
    scenicSpots: [
      { x: 64, y: 58.5 },
      { x: 32, y: 60 },
      { x: 50, y: 63 },
    ],
  },

  // File Island Beach: golden sand right up to white ocean surf (y≈59%)
  'adventure-beach': {
    minX: 12,
    maxX: 88,
    minY: 58,
    maxY: 75,
    defaultY: 68,
    minScale: 0.58,
    maxScale: 0.94,
    landmark: 'shore',
    getHorizonY: (x) => 58 + Math.sin((x / 100) * Math.PI * 2.2) * 1.2,
    scenicSpots: [
      { x: 28, y: 58.5 },
      { x: 56, y: 59 },
      { x: 80, y: 58.5 },
    ],
  },

  // Gear Savanna: dry golden earth stretching back toward half-buried cogwheels
  'adventure-savanna': {
    minX: 13,
    maxX: 87,
    minY: 54,
    maxY: 75,
    defaultY: 68,
    minScale: 0.54,
    maxScale: 0.94,
    landmark: 'ruins',
    scenicSpots: [
      { x: 32, y: 54.5 },
      { x: 70, y: 55.5 },
      { x: 50, y: 59 },
    ],
  },

  // Infinity Mountain: stone cliff trail overlooking clouds & obelisk peak
  'adventure-mountain': {
    minX: 12,
    maxX: 86,
    minY: 67,
    maxY: 76,
    defaultY: 72,
    minScale: 0.72,
    maxScale: 0.94,
    landmark: 'cliff',
    getHorizonY: (x) => (x < 28 ? 63 : 69),
    scenicSpots: [
      { x: 18, y: 63.5 },
      { x: 52, y: 69.5 },
      { x: 78, y: 69.5 },
    ],
  },

  // Odaiba Sunset Bridge: wide bayside promenade right up to the waterfront guardrail
  'adventure-odaiba': {
    minX: 12,
    maxX: 88,
    minY: 61,
    maxY: 75,
    defaultY: 69,
    minScale: 0.62,
    maxScale: 0.94,
    landmark: 'railing',
    scenicSpots: [
      { x: 34, y: 61.5 },
      { x: 66, y: 61.5 },
    ],
  },

  // File Island Meadow (HD): sunlit meadow sloping back to distant rolling hills
  classic: {
    minX: 14,
    maxX: 86,
    minY: 63,
    maxY: 76,
    defaultY: 71,
    minScale: 0.62,
    maxScale: 0.94,
    landmark: 'hill',
    getHorizonY: (x) => (x > 35 && x < 72 ? 62 : 65),
    scenicSpots: [
      { x: 54, y: 62.5 },
      { x: 30, y: 65.5 },
      { x: 74, y: 65.5 },
    ],
  },

  // Ancient Digi-Forest: mossy clearing reaching back toward sunlit distant glade
  'ancient-forest': {
    minX: 16,
    maxX: 84,
    minY: 67,
    maxY: 77,
    defaultY: 73,
    minScale: 0.64,
    maxScale: 0.94,
    landmark: 'meadow',
    getHorizonY: (x) => (x > 30 && x < 70 ? 66 : 71),
    scenicSpots: [
      { x: 50, y: 66.5 },
      { x: 36, y: 68.5 },
      { x: 66, y: 68.5 },
    ],
  },

  // Digital Lake: wooden fishing pier stretching out from left shore across the shimmering lake
  'digital-lake': {
    minX: 10,
    maxX: 74,
    minY: 59,
    maxY: 64.5,
    defaultY: 62,
    minScale: 0.72,
    maxScale: 0.88,
    landmark: 'pier',
    scenicSpots: [
      { x: 72, y: 61.5 },
      { x: 46, y: 61.5 },
      { x: 16, y: 61.5 },
    ],
  },

  // Sunburst Desert: foreground flat sand & walkable rolling golden dune edge
  'amber-tamer': {
    minX: 12,
    maxX: 88,
    minY: 64,
    maxY: 76,
    defaultY: 72,
    minScale: 0.64,
    maxScale: 0.94,
    landmark: 'hill',
    getHorizonY: (x) => {
      // Slightly deeper path toward center dunes between the flanking mesas
      if (x > 32 && x < 68) return 63.5;
      return 68.5;
    },
    scenicSpots: [
      { x: 50, y: 64 },
      { x: 36, y: 66 },
      { x: 66, y: 66 },
    ],
  },

  // Sparring Dojo: wooden courtyard stretching up to the back railing
  'training-dojo': {
    minX: 14,
    maxX: 86,
    minY: 62,
    maxY: 76,
    defaultY: 70,
    minScale: 0.64,
    maxScale: 0.94,
    landmark: 'courtyard',
    scenicSpots: [
      { x: 50, y: 62.5 },
      { x: 24, y: 64 },
      { x: 76, y: 64 },
    ],
  },

  // Ancient Ruins: excavation stone tile courtyard back to temple steps
  'ancient-ruins': {
    minX: 15,
    maxX: 85,
    minY: 59,
    maxY: 76,
    defaultY: 69,
    minScale: 0.6,
    maxScale: 0.94,
    landmark: 'ruins',
    scenicSpots: [
      { x: 62, y: 59.5 },
      { x: 38, y: 62 },
      { x: 50, y: 66 },
    ],
  },

  // Frozen Peaks: cobblestone snowy lookout overlooking glacier valley
  'frozen-peaks': {
    minX: 12,
    maxX: 88,
    minY: 71,
    maxY: 78,
    defaultY: 75,
    minScale: 0.78,
    maxScale: 0.95,
    landmark: 'cliff',
    getHorizonY: (x) => (x > 40 && x < 62 ? 69.5 : 73.5),
    scenicSpots: [
      { x: 51, y: 70 },
      { x: 26, y: 74 },
      { x: 74, y: 74 },
    ],
  },

  // Neon Cyber City: futuristic rooftop skybridge deck overlooking monorail
  'cobalt-d3': {
    minX: 12,
    maxX: 88,
    minY: 72,
    maxY: 79,
    defaultY: 75.5,
    minScale: 0.78,
    maxScale: 0.94,
    landmark: 'railing',
    scenicSpots: [
      { x: 40, y: 72.5 },
      { x: 66, y: 72.5 },
    ],
  },

  // Primary Blossom: petal-dusted dirt trail & meadow edge
  'sakura-garden': {
    minX: 13,
    maxX: 87,
    minY: 71,
    maxY: 79,
    defaultY: 75.5,
    minScale: 0.74,
    maxScale: 0.95,
    landmark: 'meadow',
    scenicSpots: [
      { x: 40, y: 71.5 },
      { x: 64, y: 72 },
    ],
  },

  // Volcanic Caldera: rocky ledge overlooking glowing magma canyon
  'crimson-burst': {
    minX: 14,
    maxX: 86,
    minY: 71,
    maxY: 78,
    defaultY: 75,
    minScale: 0.76,
    maxScale: 0.94,
    landmark: 'cliff',
    scenicSpots: [
      { x: 52, y: 71.5 },
      { x: 30, y: 72.5 },
      { x: 72, y: 72.5 },
    ],
  },

  // Classic Old-Style Monochrome Dot-Matrix LCDs: strictly 2D horizontal walking at fixed scale
  'dm-1997': {
    minX: 14,
    maxX: 86,
    minY: 75,
    maxY: 75,
    defaultY: 75,
    minScale: 0.92,
    maxScale: 0.92,
    is2D: true,
    landmark: 'meadow',
  },
  'dm-pendulum': {
    minX: 14,
    maxX: 86,
    minY: 75,
    maxY: 75,
    defaultY: 75,
    minScale: 0.92,
    maxScale: 0.92,
    is2D: true,
    landmark: 'cliff',
  },
  'dm-d2-sky': {
    minX: 14,
    maxX: 86,
    minY: 75,
    maxY: 75,
    defaultY: 75,
    minScale: 0.92,
    maxScale: 0.92,
    is2D: true,
    landmark: 'shore',
  },
  'dm-d3-matrix': {
    minX: 14,
    maxX: 86,
    minY: 75,
    maxY: 75,
    defaultY: 75,
    minScale: 0.92,
    maxScale: 0.92,
    is2D: true,
    landmark: 'courtyard',
  },
  'dm-d-ark': {
    minX: 14,
    maxX: 86,
    minY: 75,
    maxY: 75,
    defaultY: 75,
    minScale: 0.92,
    maxScale: 0.92,
    is2D: true,
    landmark: 'courtyard',
  },
};

const FALLBACK_DEPTH_SPEC: LcdDepthSceneSpec = LCD_DEPTH_SPECS['dm-color-brick'];

export function getLcdDepthSpec(lcdId?: LcdThemeId | string): LcdDepthSceneSpec {
  if (!lcdId) return FALLBACK_DEPTH_SPEC;
  return LCD_DEPTH_SPECS[lcdId] || FALLBACK_DEPTH_SPEC;
}

export function clampLcdDepthPos(
  lcdId: LcdThemeId | string | undefined,
  rawX: number,
  rawY: number
): { x: number; y: number } {
  const spec = getLcdDepthSpec(lcdId);
  const x = clamp(rawX, spec.minX, spec.maxX);
  if (spec.is2D) {
    return {
      x: Number(x.toFixed(1)),
      y: spec.defaultY,
    };
  }
  const topY = spec.getHorizonY ? spec.getHorizonY(x) : spec.minY;
  const botY = spec.getForegroundY ? spec.getForegroundY(x) : spec.maxY;
  const y = clamp(rawY, Math.min(topY, botY), Math.max(topY, botY));
  return {
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
  };
}

/**
 * Matches DigiRoom's getRoomDepthScale(y): linearly interpolates sprite scale
 * from `minScale` at the distant horizon/hill/river edge to `maxScale` in the foreground.
 * Returns a fixed constant scale on classic 2D dot-matrix LCD themes.
 */
export function getLcdDepthScale(
  lcdId: LcdThemeId | string | undefined,
  depthY: number
): number {
  const spec = getLcdDepthSpec(lcdId);
  if (spec.is2D) return spec.maxScale;
  const span = Math.max(1, spec.maxY - spec.minY);
  const t = clamp((depthY - spec.minY) / span, 0, 1);
  return Number((spec.minScale + t * (spec.maxScale - spec.minScale)).toFixed(3));
}

/**
 * Depth-sorted z-index inside the LCD stage layer so sprites, visitors, and poop
 * properly layer front-to-back while staying beneath the z-20 LCD menu icons.
 */
export function getLcdDepthZIndex(depthY: number): number {
  return 10 + Math.round(clamp(depthY, 0, 100) * 0.08);
}

/**
 * Picks a natural autonomous roaming target inside the current biome's walkable plane,
 * giving a 45% chance to stroll right up to a scenic edge (riverbank, shoreline, hill crest, pier end).
 * On classic 2D dot-matrix LCDs, walks strictly left/right along the fixed floor line.
 */
export function pickLcdRoamTarget(
  lcdId: LcdThemeId | string | undefined,
  curX: number,
  curY: number
): { x: number; y: number; isScenic: boolean } {
  const spec = getLcdDepthSpec(lcdId);

  if (spec.is2D) {
    const goLeft = curX > spec.maxX - 14 ? true : curX < spec.minX + 14 ? false : Math.random() < 0.5;
    const stepX = 18 + Math.random() * 28;
    const x = clamp(curX + (goLeft ? -stepX : stepX), spec.minX, spec.maxX);
    return { x: Number(x.toFixed(1)), y: spec.defaultY, isScenic: false };
  }

  if (spec.scenicSpots && spec.scenicSpots.length > 0 && Math.random() < 0.45) {
    const candidates = spec.scenicSpots.filter(
      (pt) => Math.hypot(pt.x - curX, pt.y - curY) > 10
    );
    const pool = candidates.length > 0 ? candidates : spec.scenicSpots;
    const spot = pool[Math.floor(Math.random() * pool.length)];
    const jittered = clampLcdDepthPos(
      lcdId,
      spot.x + (Math.random() - 0.5) * 8,
      spot.y + (Math.random() - 0.5) * 1.5
    );
    return { ...jittered, isScenic: true };
  }

  const goLeft = curX > spec.maxX - 14 ? true : curX < spec.minX + 14 ? false : Math.random() < 0.5;
  const stepX = 16 + Math.random() * 28;
  const rawX = goLeft ? curX - stepX : curX + stepX;
  const spanY = Math.max(1, spec.maxY - spec.minY);
  const rawY = spec.minY + Math.random() * spanY;
  const clamped = clampLcdDepthPos(lcdId, rawX, rawY);
  return { ...clamped, isScenic: clamped.y <= (spec.getHorizonY ? spec.getHorizonY(clamped.x) : spec.minY) + 2 };
}
