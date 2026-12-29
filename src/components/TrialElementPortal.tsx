import React from 'react';
import { motion } from 'motion/react';
import type { TrialElementId } from './ColosseumTrialsModal';

interface ElementalPortalTheme {
  core: string;
  inner: string;
  mid: string;
  rim: string;
  spark: string;
  glow: string;
  floorGlow: string;
  label: string;
  accentText: string;
}

export const PORTAL_THEMES: Record<TrialElementId, ElementalPortalTheme> = {
  fire: {
    core: '#fef08a',
    inner: '#fb923c',
    mid: '#ea580c',
    rim: '#9a3412',
    spark: '#fde047',
    glow: 'rgba(249,115,22,0.55)',
    floorGlow: 'rgba(234,88,12,0.38)',
    label: 'FIRE',
    accentText: 'text-orange-300',
  },
  ice: {
    core: '#ecfeff',
    inner: '#67e8f9',
    mid: '#06b6d4',
    rim: '#155e75',
    spark: '#cffafe',
    glow: 'rgba(34,211,238,0.55)',
    floorGlow: 'rgba(6,182,212,0.35)',
    label: 'ICE',
    accentText: 'text-cyan-200',
  },
  air: {
    core: '#f0f9ff',
    inner: '#7dd3fc',
    mid: '#38bdf8',
    rim: '#1e3a8a',
    spark: '#fef08a',
    glow: 'rgba(56,189,248,0.55)',
    floorGlow: 'rgba(99,102,241,0.35)',
    label: 'TEMPEST',
    accentText: 'text-sky-200',
  },
  nature: {
    core: '#ecfccb',
    inner: '#4ade80',
    mid: '#16a34a',
    rim: '#14532d',
    spark: '#a3e635',
    glow: 'rgba(34,197,94,0.5)',
    floorGlow: 'rgba(22,163,74,0.35)',
    label: 'NATURE',
    accentText: 'text-emerald-300',
  },
  holy: {
    core: '#ffffff',
    inner: '#fef08a',
    mid: '#f59e0b',
    rim: '#92400e',
    spark: '#fef9c3',
    glow: 'rgba(251,191,36,0.58)',
    floorGlow: 'rgba(245,158,11,0.35)',
    label: 'HOLY',
    accentText: 'text-amber-200',
  },
  dark: {
    core: '#f5d0fe',
    inner: '#c084fc',
    mid: '#7e22ce',
    rim: '#3b0764',
    spark: '#f472b6',
    glow: 'rgba(168,85,247,0.58)',
    floorGlow: 'rgba(126,34,206,0.4)',
    label: 'DARK',
    accentText: 'text-purple-300',
  },
};

const TRIAL_PORTAL_IMAGES: Record<TrialElementId, { src: string; alt: string }> = {
  fire: { src: '/assets/backgrounds/trials/portal-fire.jpg', alt: 'Solar Forge elemental portal' },
  ice: { src: '/assets/backgrounds/trials/portal-ice.jpg', alt: 'Absolute Zero elemental portal' },
  air: { src: '/assets/backgrounds/trials/portal-air.jpg', alt: 'Tempest Spire elemental portal' },
  nature: { src: '/assets/backgrounds/trials/portal-nature.jpg', alt: 'Verdant Titan elemental portal' },
  holy: { src: '/assets/backgrounds/trials/portal-holy.jpg', alt: 'Seraphic Sanctum elemental portal' },
  dark: { src: '/assets/backgrounds/trials/portal-dark.jpg', alt: 'Dark Area Abyss elemental portal' },
};

interface ElementalPortalCardProps {
  elementId: TrialElementId;
  title: string;
  selected: boolean;
  onClick: () => void;
}

/** Crisp HD 32-bit pixel-art elemental portal card with animated leaking motes */
export const ElementalPortalCard: React.FC<ElementalPortalCardProps> = ({
  elementId,
  title,
  selected,
  onClick,
}) => {
  const theme = PORTAL_THEMES[elementId];
  const portalImg = TRIAL_PORTAL_IMAGES[elementId];
  const shortTitle = title.replace(' Trial', '');

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      whileHover={{ y: -2 }}
      className={`relative group rounded-2xl p-2.5 border transition-all cursor-pointer overflow-hidden flex flex-col justify-between text-left aspect-[4/3] min-h-[128px] sm:min-h-[146px] bg-slate-950 ${
        selected
          ? 'border-white/75 shadow-lg'
          : 'border-slate-700/80 hover:border-slate-400/80'
      }`}
      style={
        selected
          ? { boxShadow: `0 0 22px ${theme.glow}, inset 0 0 18px ${theme.floorGlow}` }
          : undefined
      }
    >
      {/* Full-bleed HD pixel-art portal gateway */}
      <img
        src={portalImg.src}
        alt={portalImg.alt}
        referrerPolicy="no-referrer"
        draggable={false}
        className={`absolute inset-0 w-full h-full object-cover object-center select-none [image-rendering:pixelated] transition-all duration-300 ${
          selected
            ? 'scale-[1.06] brightness-110 contrast-[1.06] saturate-[1.12]'
            : 'brightness-[0.86] group-hover:brightness-100 group-hover:scale-[1.04]'
        }`}
      />

      {/* Subtle scanline texture matching the arena stages */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.12] pointer-events-none"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(2,6,23,0.85) 3px)',
        }}
      />

      {/* Top/bottom readability scrim leaving the glowing vortex center unobstructed */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(2,6,23,0.68) 0%, rgba(2,6,23,0.06) 28%, rgba(2,6,23,0.04) 68%, rgba(2,6,23,0.82) 100%)',
        }}
      />

      {/* Active portal inner rim shimmer */}
      {selected && (
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none rounded-2xl"
          animate={{ opacity: [0.35, 0.8, 0.35] }}
          transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            boxShadow: `inset 0 0 22px ${theme.glow}`,
          }}
        />
      )}

      {/* Animated leaking elemental particles drifting out of the archway */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        {[
          { left: '24%', top: '62%', dy: -22, delay: 0 },
          { left: '74%', top: '56%', dy: -24, delay: 0.5 },
          { left: '49%', top: '34%', dy: -16, delay: 0.95 },
        ].map((p, idx) => (
          <motion.span
            key={idx}
            className="absolute block w-1.5 h-1.5"
            style={{
              left: p.left,
              top: p.top,
              backgroundColor: theme.spark,
              boxShadow: `0 0 8px ${theme.spark}`,
            }}
            animate={
              elementId === 'ice'
                ? { y: [0, 20, 0], opacity: [0.25, 0.95, 0.25] }
                : elementId === 'air'
                ? { x: [0, idx % 2 === 0 ? -10 : 10, 0], opacity: [0.15, 0.95, 0.15] }
                : { y: [0, p.dy, 0], opacity: [0.2, 0.95, 0.2] }
            }
            transition={{
              duration: selected ? 1.7 : 2.6,
              delay: p.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Top element tag & open indicator */}
      <div className="w-full flex items-center justify-between text-[7px] font-pixel relative z-10">
        <span className={`${theme.accentText} drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]`}>
          {theme.label}
        </span>
        {selected && (
          <span
            className="px-1.5 py-0.5 rounded bg-slate-950/75 border border-white/35 text-white leading-none"
          >
            OPEN
          </span>
        )}
      </div>

      {/* Portal Name */}
      <div className="relative z-10 w-full text-center">
        <div className="font-chakra font-bold text-xs sm:text-[13px] text-white truncate drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)]">
          {shortTitle}
        </div>
      </div>
    </motion.button>
  );
};

const TRIAL_ARENA_IMAGES: Record<TrialElementId, { src: string; alt: string; fallback: string; scrimTop: string; scrimBottom: string }> = {
  fire: {
    src: '/assets/backgrounds/trials/fire.jpg',
    alt: 'Solar Forge volcanic caldera arena',
    fallback: 'linear-gradient(180deg, #1b0708 0%, #4d1210 55%, #140807 100%)',
    scrimTop: 'rgba(20, 6, 6, 0.62)',
    scrimBottom: 'rgba(15, 5, 5, 0.72)',
  },
  ice: {
    src: '/assets/backgrounds/trials/ice.jpg',
    alt: 'Absolute Zero glacial sanctuary arena',
    fallback: 'linear-gradient(180deg, #071326 0%, #0c2d48 55%, #082032 100%)',
    scrimTop: 'rgba(4, 14, 30, 0.66)',
    scrimBottom: 'rgba(6, 18, 34, 0.74)',
  },
  air: {
    src: '/assets/backgrounds/trials/air.jpg',
    alt: 'Tempest Spire floating sky-island arena',
    fallback: 'linear-gradient(180deg, #0a1026 0%, #172554 55%, #0f172a 100%)',
    scrimTop: 'rgba(5, 10, 28, 0.62)',
    scrimBottom: 'rgba(8, 13, 28, 0.72)',
  },
  nature: {
    src: '/assets/backgrounds/trials/nature.jpg',
    alt: 'Verdant Titan ancient sanctuary forest arena',
    fallback: 'linear-gradient(180deg, #041913 0%, #064e3b 55%, #052e16 100%)',
    scrimTop: 'rgba(3, 18, 12, 0.64)',
    scrimBottom: 'rgba(4, 16, 12, 0.74)',
  },
  holy: {
    src: '/assets/backgrounds/trials/holy.jpg',
    alt: 'Seraphic Sanctum heavenly marble temple arena',
    fallback: 'linear-gradient(180deg, #17204a 0%, #4b3d6b 55%, #2b2116 100%)',
    scrimTop: 'rgba(15, 14, 30, 0.72)',
    scrimBottom: 'rgba(15, 12, 24, 0.78)',
  },
  dark: {
    src: '/assets/backgrounds/trials/dark.jpg',
    alt: 'Dark Area Abyss void arena',
    fallback: 'linear-gradient(180deg, #090312 0%, #1e0734 55%, #0c0416 100%)',
    scrimTop: 'rgba(8, 3, 18, 0.62)',
    scrimBottom: 'rgba(8, 3, 18, 0.74)',
  },
};

interface TrialArenaBackdropProps {
  elementId: TrialElementId;
  waveNumber?: number;
  subtle?: boolean;
}

/**
 * Crisp HD 32-bit pixel-art arena backdrop tailored to each Elemental Trial realm,
 * styled to match the Digivice stage backgrounds with scanlines and readability scrims.
 */
export const TrialArenaBackdrop: React.FC<TrialArenaBackdropProps> = ({
  elementId,
  waveNumber = 1,
  subtle = false,
}) => {
  const isBossWave = waveNumber >= 3;
  const arena = TRIAL_ARENA_IMAGES[elementId];
  const theme = PORTAL_THEMES[elementId];

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none overflow-hidden select-none"
      style={{ background: arena.fallback }}
    >
      <img
        src={arena.src}
        alt={arena.alt}
        referrerPolicy="no-referrer"
        draggable={false}
        className={`w-full h-full object-cover object-bottom select-none [image-rendering:pixelated] transition-all duration-500 ${
          subtle
            ? 'opacity-85 brightness-[0.82]'
            : isBossWave
            ? 'opacity-100 contrast-[1.06] saturate-[1.12] brightness-[0.96]'
            : 'opacity-100'
        }`}
      />

      {/* Subtle CRT scanline texture matching PixelStageBackdrop */}
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(2,6,23,0.85) 3px)',
        }}
      />

      {/* Top/bottom readability vignette so fighter HP bars & combat log stay crisp on bright realms */}
      {!subtle && (
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${arena.scrimTop} 0%, rgba(2,6,23,0.16) 28%, rgba(2,6,23,0.04) 64%, ${arena.scrimBottom} 100%)`,
          }}
        />
      )}

      {/* Boss-wave elemental edge aura */}
      {!subtle && isBossWave && (
        <div
          className="absolute inset-0"
          style={{
            boxShadow: `inset 0 0 44px ${theme.glow}`,
          }}
        />
      )}
    </div>
  );
};

interface ElementalAmbientParticlesProps {
  elementId: TrialElementId;
}

/** Element-tailored floating particles for the Trials combat arena */
export const ElementalAmbientParticles: React.FC<ElementalAmbientParticlesProps> = ({ elementId }) => {
  const theme = PORTAL_THEMES[elementId];
  const points = [
    { left: '8%', top: '28%', delay: 0, size: 5 },
    { left: '20%', top: '76%', delay: 0.4, size: 6 },
    { left: '36%', top: '20%', delay: 0.9, size: 4 },
    { left: '52%', top: '68%', delay: 0.2, size: 5 },
    { left: '68%', top: '34%', delay: 1.2, size: 6 },
    { left: '82%', top: '74%', delay: 0.6, size: 5 },
    { left: '92%', top: '30%', delay: 1.5, size: 4 },
  ];

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {points.map((pt, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{
            left: pt.left,
            top: pt.top,
            width: elementId === 'air' ? pt.size * 2.6 : pt.size,
            height: elementId === 'air' ? 2 : pt.size,
            backgroundColor: theme.spark,
            boxShadow: `0 0 8px ${theme.glow}`,
          }}
          animate={
            elementId === 'ice'
              ? { y: [0, 34, 0], x: [0, i % 2 === 0 ? 8 : -8, 0], opacity: [0.25, 0.95, 0.25] }
              : elementId === 'air'
              ? { x: [0, -28, 0], opacity: [0, 0.85, 0] }
              : elementId === 'nature'
              ? { y: [0, -18, 0], x: [0, i % 2 === 0 ? 10 : -10, 0], opacity: [0.2, 0.85, 0.2] }
              : elementId === 'dark'
              ? { y: [0, -24, 0], scale: [1, 1.35, 1], opacity: [0.2, 0.9, 0.2] }
              : { y: [0, -28, 0], opacity: [0.25, 0.95, 0.25] }
          }
          transition={{
            duration: elementId === 'air' ? 1.8 + (i % 3) * 0.4 : 2.8 + (i % 3) * 0.65,
            delay: pt.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
};
