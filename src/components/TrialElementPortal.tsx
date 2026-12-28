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

interface ElementalPortalCardProps {
  elementId: TrialElementId;
  title: string;
  selected: boolean;
  onClick: () => void;
}

/** Crisp pixel-art elemental portal with its element leaking out & swirling around the ring */
export const ElementalPortalCard: React.FC<ElementalPortalCardProps> = ({
  elementId,
  title,
  selected,
  onClick,
}) => {
  const theme = PORTAL_THEMES[elementId];
  const shortTitle = title.replace(' Trial', '');

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      whileHover={{ y: -2 }}
      className={`relative group rounded-2xl p-2.5 sm:p-3 border transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-between text-center min-h-[132px] sm:min-h-[144px] ${
        selected
          ? 'bg-slate-900/95 border-white/60 shadow-lg'
          : 'bg-slate-950/85 border-slate-800 hover:border-slate-600'
      }`}
      style={
        selected
          ? { boxShadow: `0 0 22px ${theme.glow}, inset 0 0 18px ${theme.floorGlow}` }
          : undefined
      }
    >
      {/* Ambient spilled elemental glow on the chamber floor */}
      <div
        className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-[90%] h-8 rounded-full blur-md pointer-events-none transition-opacity ${
          selected ? 'opacity-90' : 'opacity-45 group-hover:opacity-75'
        }`}
        style={{ backgroundColor: theme.floorGlow }}
      />

      {/* Active indicator pill */}
      <div className="w-full flex items-center justify-between text-[7px] font-pixel relative z-10 mb-0.5">
        <span className={theme.accentText}>{theme.label}</span>
        {selected && (
          <span
            className="px-1 py-0.5 rounded bg-white/15 text-white leading-none"
          >
            OPEN
          </span>
        )}
      </div>

      {/* Pixel-art Portal + Leaking Element Effects */}
      <div className="relative w-[78px] h-[72px] flex items-center justify-center z-10">
        <motion.svg
          viewBox="0 0 64 58"
          className="w-full h-full overflow-visible"
          shapeRendering="crispEdges"
          animate={selected ? { scale: [1, 1.05, 1] } : { scale: 1 }}
          transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Stone pedestal base */}
          <rect x="14" y="49" width="36" height="5" fill="#334155" />
          <rect x="18" y="47" width="28" height="3" fill="#475569" />

          {/* Jagged digital corona ring */}
          <rect x="20" y="5" width="24" height="4" fill={theme.inner} />
          <rect x="14" y="9" width="36" height="4" fill={theme.spark} />
          <rect x="10" y="13" width="44" height="24" fill={theme.mid} />
          <rect x="8" y="17" width="48" height="16" fill={theme.inner} />
          <rect x="14" y="37" width="36" height="4" fill={theme.mid} />
          <rect x="20" y="41" width="24" height="4" fill={theme.rim} />

          {/* Jagged rim spikes */}
          <rect x="30" y="1" width="4" height="4" fill={theme.core} />
          <rect x="4" y="23" width="4" height="4" fill={theme.spark} />
          <rect x="56" y="23" width="4" height="4" fill={theme.spark} />
          <rect x="11" y="7" width="3" height="3" fill={theme.core} />
          <rect x="50" y="7" width="3" height="3" fill={theme.core} />
          <rect x="9" y="38" width="4" height="3" fill={theme.inner} />
          <rect x="51" y="38" width="4" height="3" fill={theme.inner} />

          {/* Inner swirling vortex */}
          <rect x="16" y="13" width="32" height="24" fill={theme.rim} />
          <rect x="18" y="15" width="28" height="20" fill={theme.mid} />
          <rect x="20" y="17" width="24" height="16" fill={theme.inner} />
          <rect x="24" y="20" width="16" height="10" fill={theme.core} />
          {/* Circuit rings inside portal */}
          <rect x="18" y="24" width="6" height="1" fill={theme.core} opacity="0.8" />
          <rect x="40" y="24" width="6" height="1" fill={theme.core} opacity="0.8" />
          <rect x="31" y="14" width="2" height="4" fill={theme.core} opacity="0.75" />
          <rect x="31" y="32" width="2" height="4" fill={theme.core} opacity="0.75" />

          {/* Element-specific leaking / surrounding pixel art */}
          {elementId === 'fire' && (
            <g>
              {/* Flickering flame tongues leaking out top & sides */}
              <rect x="18" y="2" width="4" height="6" fill="#f97316" />
              <rect x="19" y="0" width="2" height="3" fill="#fef08a" />
              <rect x="42" y="1" width="4" height="7" fill="#ea580c" />
              <rect x="43" y="-1" width="2" height="3" fill="#fde047" />
              {/* Dripping magma onto pedestal */}
              <rect x="20" y="42" width="4" height="7" fill="#ea580c" />
              <rect x="21" y="46" width="2" height="4" fill="#fde047" />
              <rect x="40" y="42" width="4" height="6" fill="#f97316" />
              <rect x="12" y="51" width="12" height="2" fill="#f97316" opacity="0.8" />
              <rect x="38" y="51" width="14" height="2" fill="#fb923c" opacity="0.8" />
            </g>
          )}

          {elementId === 'ice' && (
            <g>
              {/* Sharp pixel icicles hanging off & frost crystals sprouting */}
              <rect x="14" y="39" width="3" height="9" fill="#cffafe" />
              <rect x="15" y="48" width="1" height="3" fill="#ffffff" />
              <rect x="25" y="41" width="3" height="7" fill="#67e8f9" />
              <rect x="44" y="38" width="3" height="10" fill="#cffafe" />
              <rect x="45" y="48" width="1" height="3" fill="#ffffff" />
              {/* Crystal horns at rim */}
              <rect x="6" y="11" width="5" height="3" fill="#a5f3fc" />
              <rect x="4" y="9" width="3" height="3" fill="#ffffff" />
              <rect x="53" y="11" width="5" height="3" fill="#a5f3fc" />
              <rect x="57" y="9" width="3" height="3" fill="#ffffff" />
              {/* Frost creeping on pedestal */}
              <rect x="10" y="49" width="14" height="3" fill="#a5f3fc" opacity="0.75" />
              <rect x="40" y="49" width="14" height="3" fill="#a5f3fc" opacity="0.75" />
            </g>
          )}

          {elementId === 'air' && (
            <g>
              {/* Jagged lightning bolts arcing off the ring */}
              <polygon points="8,10 14,15 10,17 15,24 9,19 12,16" fill="#fef08a" />
              <polygon points="56,12 50,18 54,20 49,28 56,21 52,19" fill="#fef08a" />
              {/* Horizontal wind streaks */}
              <rect x="1" y="31" width="9" height="2" fill="#bae6fd" />
              <rect x="54" y="16" width="9" height="2" fill="#bae6fd" />
              <rect x="50" y="36" width="11" height="2" fill="#7dd3fc" />
            </g>
          )}

          {elementId === 'nature' && (
            <g>
              {/* Creeping emerald vines wrapping outside the portal */}
              <rect x="10" y="12" width="4" height="10" fill="#15803d" />
              <rect x="7" y="15" width="4" height="4" fill="#4ade80" />
              <rect x="8" y="30" width="5" height="12" fill="#166534" />
              <rect x="5" y="34" width="4" height="3" fill="#86efac" />
              <rect x="50" y="14" width="4" height="14" fill="#15803d" />
              <rect x="54" y="18" width="4" height="4" fill="#4ade80" />
              <rect x="48" y="35" width="5" height="11" fill="#166534" />
              {/* Tiny blossoms / sprouts on floor */}
              <rect x="12" y="46" width="3" height="3" fill="#4ade80" />
              <rect x="13" y="45" width="2" height="2" fill="#facc15" />
              <rect x="49" y="46" width="3" height="3" fill="#4ade80" />
              <rect x="49" y="45" width="2" height="2" fill="#f472b6" />
            </g>
          )}

          {elementId === 'holy' && (
            <g>
              {/* Sunburst rays radiating out from the sanctum ring */}
              <rect x="31" y="-2" width="2" height="6" fill="#fef08a" />
              <rect x="13" y="2" width="3" height="5" fill="#fde047" />
              <rect x="48" y="2" width="3" height="5" fill="#fde047" />
              <rect x="2" y="15" width="5" height="2" fill="#fef9c3" />
              <rect x="57" y="15" width="5" height="2" fill="#fef9c3" />
              <rect x="2" y="32" width="5" height="2" fill="#fde047" />
              <rect x="57" y="32" width="5" height="2" fill="#fde047" />
              {/* Floating halo diamond sparkles */}
              <rect x="18" y="43" width="3" height="3" fill="#fef08a" />
              <rect x="43" y="43" width="3" height="3" fill="#fef08a" />
            </g>
          )}

          {elementId === 'dark' && (
            <g>
              {/* Shadowy abyss tendrils leaking outward */}
              <rect x="4" y="14" width="6" height="3" fill="#581c87" />
              <rect x="1" y="12" width="4" height="3" fill="#3b0764" />
              <rect x="54" y="16" width="6" height="3" fill="#581c87" />
              <rect x="59" y="14" width="4" height="3" fill="#3b0764" />
              {/* Floating corrupted data squares */}
              <rect x="6" y="33" width="4" height="4" fill="#c084fc" />
              <rect x="54" y="31" width="4" height="4" fill="#f472b6" />
              <rect x="21" y="2" width="3" height="3" fill="#7e22ce" />
              <rect x="42" y="1" width="3" height="3" fill="#f472b6" />
              {/* Dark ooze pool at base */}
              <rect x="10" y="49" width="44" height="4" fill="#581c87" opacity="0.85" />
            </g>
          )}
        </motion.svg>

        {/* Animated leaking elemental particles around the portal */}
        {[
          { left: '6%', top: '65%', dy: -16, delay: 0 },
          { left: '84%', top: '58%', dy: -18, delay: 0.45 },
          { left: '48%', top: '12%', dy: -12, delay: 0.85 },
        ].map((p, idx) => (
          <motion.span
            key={idx}
            className="absolute block w-1.5 h-1.5 pointer-events-none"
            style={{
              left: p.left,
              top: p.top,
              backgroundColor: theme.spark,
              boxShadow: `0 0 6px ${theme.spark}`,
            }}
            animate={
              elementId === 'ice'
                ? { y: [0, 14, 0], opacity: [0.3, 1, 0.3] }
                : elementId === 'air'
                ? { x: [0, idx % 2 === 0 ? -5 : 5, 0], opacity: [0.2, 1, 0.2] }
                : { y: [0, p.dy, 0], opacity: [0.25, 1, 0.25] }
            }
            transition={{
              duration: selected ? 1.55 : 2.5,
              delay: p.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Portal Name */}
      <div className="relative z-10 w-full mt-1">
        <div className="font-chakra font-bold text-xs text-white truncate">{shortTitle}</div>
      </div>
    </motion.button>
  );
};

interface ElementalAmbientParticlesProps {
  elementId: TrialElementId;
}

/** Subtle floating elemental leak particles for the Trials combat arena background */
export const ElementalAmbientParticles: React.FC<ElementalAmbientParticlesProps> = ({ elementId }) => {
  const theme = PORTAL_THEMES[elementId];
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {[
        { left: '10%', top: '26%', delay: 0 },
        { left: '24%', top: '72%', delay: 0.6 },
        { left: '46%', top: '18%', delay: 1.1 },
        { left: '64%', top: '66%', delay: 0.3 },
        { left: '80%', top: '34%', delay: 1.4 },
        { left: '92%', top: '62%', delay: 0.9 },
      ].map((pt, i) => (
        <motion.span
          key={i}
          className="absolute block w-1.5 h-1.5"
          style={{
            left: pt.left,
            top: pt.top,
            backgroundColor: theme.spark,
            boxShadow: `0 0 8px ${theme.glow}`,
          }}
          animate={
            elementId === 'ice'
              ? { y: [0, 26, 0], opacity: [0.2, 0.85, 0.2] }
              : { y: [0, -22, 0], opacity: [0.2, 0.9, 0.2] }
          }
          transition={{ duration: 3.1 + (i % 3) * 0.6, delay: pt.delay, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
};
