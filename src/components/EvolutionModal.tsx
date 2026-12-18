import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DigimonSpecies } from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';
import { sound } from '../utils/audio';
import { PixelConfettiBurst } from './PixelConfettiBurst';
import { Sparkles, Award, Flame } from 'lucide-react';

interface EvolutionModalProps {
  prevSpecies?: DigimonSpecies;
  newSpecies: DigimonSpecies;
  isOpen: boolean;
  onClose: () => void;
}

const SMOOTH_EASE = [0.16, 1, 0.3, 1] as const;

// Background rising digital matrix particles (0/1 bits + pixel blocks)
const AMBIENT_STREAM_BITS = Array.from({ length: 24 }, (_, idx) => {
  const leftPct = 4 + ((idx * 17) % 92);
  const startY = 180 + ((idx * 37) % 140);
  const travelY = -(360 + ((idx * 53) % 180));
  return {
    id: idx,
    leftPct,
    startY,
    travelY,
    duration: 2.4 + (idx % 5) * 0.45,
    delay: (idx % 7) * 0.22,
    glyph: idx % 3 === 0 ? '1' : idx % 3 === 1 ? '0' : null,
    size: idx % 4 === 0 ? 5 : 3,
  };
});

// Phase 1: Spiraling charge motes gathering around the partner
const CHARGE_ORBIT_MOTES = Array.from({ length: 12 }, (_, idx) => {
  const angle = (idx * (360 / 12) * Math.PI) / 180;
  const radius = 64 + (idx % 3) * 14;
  return {
    id: idx,
    angle,
    xStart: Math.round(Math.cos(angle) * (radius + 36)),
    yStart: Math.round(Math.sin(angle) * (radius + 36)),
    xMid: Math.round(Math.cos(angle + 0.8) * radius),
    yMid: Math.round(Math.sin(angle + 0.8) * radius),
    xEnd: Math.round(Math.cos(angle + 1.5) * 16),
    yEnd: Math.round(Math.sin(angle + 1.5) * 16),
    delay: (idx % 4) * 0.18,
    size: idx % 2 === 0 ? 6 : 4,
    isDiamond: idx % 3 === 0,
  };
});

// Phase 2: High-velocity helical vortex convergence shards
const VORTEX_SHARDS = Array.from({ length: 26 }, (_, idx) => {
  const baseAngle = (idx * (360 / 26) * Math.PI) / 180;
  const spiralAngle = baseAngle + 1.35;
  const outerR = 148 + (idx % 4) * 24;
  const midR = 54 + (idx % 3) * 12;
  return {
    id: idx,
    x0: Math.round(Math.cos(baseAngle) * outerR),
    y0: Math.round(Math.sin(baseAngle) * outerR),
    x1: Math.round(Math.cos(spiralAngle) * midR),
    y1: Math.round(Math.sin(spiralAngle) * midR),
    rot0: Math.round((baseAngle * 180) / Math.PI),
    rot1: Math.round((spiralAngle * 180) / Math.PI) + 180,
    delay: (idx % 6) * 0.11,
    duration: 0.95 + (idx % 3) * 0.18,
    size: idx % 3 === 0 ? 8 : idx % 3 === 1 ? 6 : 4,
    shape: idx % 4 === 0 ? 'diamond' : idx % 4 === 1 ? 'streak' : 'pixel',
  };
});

// Phase 2 -> 3 Crescendo: Outward radial light streaks & sparks on evolution flash
const SUPERNOVA_RAYS = Array.from({ length: 16 }, (_, idx) => {
  const deg = idx * (360 / 16);
  const rad = (deg * Math.PI) / 180;
  const dist = 165 + (idx % 3) * 45;
  return {
    id: idx,
    deg,
    tx: Math.round(Math.cos(rad) * dist),
    ty: Math.round(Math.sin(rad) * dist),
    length: idx % 2 === 0 ? 34 : 22,
    delay: (idx % 3) * 0.025,
  };
});

const SUPERNOVA_SPARKS = Array.from({ length: 22 }, (_, idx) => {
  const deg = idx * (360 / 22) + 8;
  const rad = (deg * Math.PI) / 180;
  const dist = 110 + ((idx * 31) % 130);
  return {
    id: idx,
    tx: Math.round(Math.cos(rad) * dist),
    ty: Math.round(Math.sin(rad) * dist),
    size: idx % 3 === 0 ? 7 : 5,
    delay: (idx % 5) * 0.02,
    rot: (idx % 2 === 0 ? 1 : -1) * (90 + idx * 15),
  };
});

// Phase 3: Lingering rising aura embers around the newly evolved Digimon
const REVEAL_EMBERS = Array.from({ length: 16 }, (_, idx) => {
  const x = -110 + ((idx * 29) % 220);
  const driftX = x + (idx % 2 === 0 ? 16 : -16);
  return {
    id: idx,
    x,
    driftX,
    yStart: 78 + (idx % 4) * 14,
    yEnd: -(76 + (idx % 3) * 26),
    duration: 2.1 + (idx % 4) * 0.35,
    delay: (idx % 6) * 0.28,
    size: idx % 3 === 0 ? 6 : 4,
  };
});

export const EvolutionModal: React.FC<EvolutionModalProps> = ({
  prevSpecies,
  newSpecies,
  isOpen,
  onClose,
}) => {
  const [phase, setPhase] = useState<'charging' | 'wireframe' | 'reveal'>('charging');
  const [flashBurst, setFlashBurst] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const accentColor = newSpecies.colorTheme || '#38bdf8';
  const prevColor = prevSpecies?.colorTheme || '#f59e0b';

  useEffect(() => {
    if (!isOpen) {
      setPhase('charging');
      setFlashBurst(false);
      return;
    }

    sound.playDigivolve();

    if (prefersReducedMotion) {
      setPhase('reveal');
      sound.playVictory();
      return;
    }

    setPhase('charging');
    setFlashBurst(false);

    // Phase 1 -> Phase 2 (energy convergence & silhouette morph)
    const t1 = window.setTimeout(() => {
      setPhase('wireframe');
    }, 1550);

    // Pre-reveal light flash crescendo right before Phase 3
    const tFlash = window.setTimeout(() => {
      setFlashBurst(true);
    }, 3250);

    // Phase 2 -> Phase 3 (burst reveal)
    const t2 = window.setTimeout(() => {
      setPhase('reveal');
      sound.playVictory();
    }, 3550);

    const tFlashClear = window.setTimeout(() => {
      setFlashBurst(false);
    }, 4050);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(tFlash);
      window.clearTimeout(t2);
      window.clearTimeout(tFlashClear);
    };
  }, [isOpen, newSpecies, prefersReducedMotion]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="evolution-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: SMOOTH_EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-xl overflow-hidden"
        >
          {/* Background Matrix & Digital Streams */}
          <div className="absolute inset-0 scanlines opacity-45 pointer-events-none" />

          {/* Ambient Rising Digital Data Stream Particles */}
          {!prefersReducedMotion && (
            <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
              {AMBIENT_STREAM_BITS.map((bit) => (
                <motion.span
                  key={`stream-${bit.id}`}
                  initial={{ y: bit.startY, opacity: 0 }}
                  animate={{
                    y: [bit.startY, bit.travelY],
                    opacity: [0, phase === 'wireframe' ? 0.72 : 0.42, 0],
                  }}
                  transition={{
                    duration: phase === 'wireframe' ? bit.duration * 0.65 : bit.duration,
                    delay: bit.delay,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  style={{
                    left: `${bit.leftPct}%`,
                    top: '55%',
                    color: bit.id % 2 === 0 ? accentColor : '#7dd3fc',
                    backgroundColor: bit.glyph ? 'transparent' : bit.id % 2 === 0 ? prevColor : '#38bdf8',
                    width: bit.glyph ? 'auto' : `${bit.size}px`,
                    height: bit.glyph ? 'auto' : `${bit.size}px`,
                  }}
                  className="absolute font-pixel text-[10px] select-none rounded-[1px]"
                >
                  {bit.glyph}
                </motion.span>
              ))}
            </div>
          )}

          {/* Preload target species sprite cleanly during earlier phases so reveal never pops */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute opacity-0 w-0 h-0 overflow-hidden"
          >
            <DigimonSprite species={newSpecies} action="cheer" scale={1.4} showMoodIndicator={false} />
          </div>

          {/* Ambient Radial Glow (compositor-only opacity/scale) */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? { opacity: 0.35 }
                : phase === 'charging'
                ? { scale: [0.92, 1.08, 0.96], opacity: [0.24, 0.44, 0.28] }
                : phase === 'wireframe'
                ? { scale: [1, 1.38, 0.88], opacity: [0.42, 0.76, 0.88] }
                : { scale: 1.18, opacity: 0.38 }
            }
            transition={{
              duration: phase === 'reveal' ? 0.65 : 1.5,
              repeat: phase === 'reveal' ? 0 : Infinity,
              ease: 'easeInOut',
            }}
            style={{
              background: `radial-gradient(circle, ${
                phase === 'charging' ? prevColor : accentColor
              }66 0%, rgba(56,189,248,0.18) 45%, transparent 72%)`,
            }}
            className="absolute w-[540px] h-[540px] rounded-full pointer-events-none"
          />

          {/* Rotating Digital Circle Auras */}
          {!prefersReducedMotion && (
            <>
              <motion.div
                animate={{
                  rotate: 360,
                  scale: phase === 'wireframe' ? 0.84 : phase === 'reveal' ? 1.08 : 1,
                  opacity: phase === 'wireframe' ? 0.6 : 0.32,
                }}
                transition={{
                  rotate: { repeat: Infinity, duration: phase === 'wireframe' ? 3.2 : 8, ease: 'linear' },
                  scale: { duration: 0.7, ease: SMOOTH_EASE },
                  opacity: { duration: 0.5 },
                }}
                className="absolute w-[440px] h-[440px] rounded-full border-2 border-dashed border-cyan-400/45 pointer-events-none"
              />
              <motion.div
                animate={{
                  rotate: -360,
                  scale: phase === 'wireframe' ? 0.74 : phase === 'reveal' ? 1.14 : 1,
                  opacity: phase === 'wireframe' ? 0.5 : 0.24,
                }}
                transition={{
                  rotate: { repeat: Infinity, duration: phase === 'wireframe' ? 4.5 : 12, ease: 'linear' },
                  scale: { duration: 0.8, ease: SMOOTH_EASE },
                  opacity: { duration: 0.5 },
                }}
                className="absolute w-[540px] h-[540px] rounded-full border border-dashed border-amber-400/35 pointer-events-none"
              />
            </>
          )}

          {/* Smooth White/Cyan Evolution Bloom Flash + Supernova Particle Rays */}
          <AnimatePresence>
            {flashBurst && !prefersReducedMotion && (
              <motion.div
                key="evo-flash-burst"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 pointer-events-none z-30 flex items-center justify-center overflow-hidden"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: [0, 0.94, 0], scale: [0.6, 1.38, 1.9] }}
                  transition={{ duration: 0.72, times: [0, 0.35, 1], ease: SMOOTH_EASE }}
                  style={{
                    background: `radial-gradient(circle, rgba(255,255,255,0.96) 0%, ${accentColor}aa 40%, rgba(15,23,42,0) 75%)`,
                  }}
                  className="absolute inset-0"
                />
                {SUPERNOVA_RAYS.map((ray) => (
                  <motion.span
                    key={`ray-${ray.id}`}
                    initial={{ x: 0, y: 0, scaleX: 0.3, opacity: 0.95, rotate: ray.deg }}
                    animate={{
                      x: ray.tx,
                      y: ray.ty,
                      scaleX: [0.4, 1.6, 0.2],
                      opacity: [0, 1, 0],
                    }}
                    transition={{ duration: 0.62, delay: ray.delay, ease: SMOOTH_EASE }}
                    style={{
                      width: `${ray.length}px`,
                      height: '3px',
                      backgroundColor: ray.id % 2 === 0 ? '#ffffff' : accentColor,
                      boxShadow: `0 0 10px ${accentColor}`,
                    }}
                    className="absolute rounded-full"
                  />
                ))}
                {SUPERNOVA_SPARKS.map((spark) => (
                  <motion.span
                    key={`spark-${spark.id}`}
                    initial={{ x: 0, y: 0, scale: 0.5, opacity: 1, rotate: 0 }}
                    animate={{
                      x: spark.tx,
                      y: spark.ty,
                      scale: [0.6, 1.35, 0.2],
                      opacity: [1, 1, 0],
                      rotate: spark.rot,
                    }}
                    transition={{ duration: 0.68, delay: spark.delay, ease: 'easeOut' }}
                    style={{
                      width: `${spark.size}px`,
                      height: `${spark.size}px`,
                      backgroundColor:
                        spark.id % 3 === 0 ? '#fde047' : spark.id % 3 === 1 ? '#ffffff' : accentColor,
                      boxShadow: `0 0 8px ${spark.id % 2 === 0 ? '#fde047' : accentColor}`,
                    }}
                    className="absolute rounded-[1px]"
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative z-10 flex flex-col items-center text-center max-w-lg w-full">
            <AnimatePresence mode="wait">
              {/* Phase 1: Charging Digisoul with actual previous Digimon */}
              {phase === 'charging' && (
                <motion.div
                  key="phase-charging"
                  initial={{ scale: 0.9, opacity: 0, y: 12 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 1.08, opacity: 0, y: -8 }}
                  transition={{ duration: 0.38, ease: SMOOTH_EASE }}
                  className="flex flex-col items-center w-full"
                >
                  <div className="text-amber-300 font-pixel text-[11px] tracking-widest mb-2">
                    DIGIVICE SYNCHRONIZING
                  </div>
                  <h2 className="text-3xl font-bold font-chakra text-white mb-6">
                    DIGITAL DNA SURGING!
                  </h2>

                  <div className="relative w-48 h-48 flex items-center justify-center mb-4">
                    {/* Orbiting & spiraling energy motes */}
                    {!prefersReducedMotion &&
                      CHARGE_ORBIT_MOTES.map((mote) => (
                        <motion.span
                          key={`charge-${mote.id}`}
                          initial={{ x: mote.xStart, y: mote.yStart, opacity: 0, scale: 0.5 }}
                          animate={{
                            x: [mote.xStart, mote.xMid, mote.xEnd],
                            y: [mote.yStart, mote.yMid, mote.yEnd],
                            opacity: [0, 0.95, 0],
                            scale: [0.55, 1.15, 0.3],
                            rotate: mote.isDiamond ? [45, 135] : [0, 90],
                          }}
                          transition={{
                            duration: 1.25,
                            delay: mote.delay,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                          style={{
                            width: `${mote.size}px`,
                            height: `${mote.size}px`,
                            backgroundColor: mote.id % 2 === 0 ? prevColor : '#7dd3fc',
                            boxShadow: `0 0 8px ${mote.id % 2 === 0 ? prevColor : '#38bdf8'}`,
                          }}
                          className="absolute rounded-[1px] pointer-events-none"
                        />
                      ))}

                    {/* Dual expanding energy pulse rings */}
                    {!prefersReducedMotion && (
                      <>
                        <motion.div
                          animate={{ scale: [0.85, 1.32], opacity: [0.7, 0] }}
                          transition={{ repeat: Infinity, duration: 1.15, ease: 'easeOut' }}
                          className="absolute inset-3 rounded-full border-2 border-amber-400/75 pointer-events-none"
                        />
                        <motion.div
                          animate={{ scale: [0.82, 1.38], opacity: [0.55, 0] }}
                          transition={{ repeat: Infinity, duration: 1.15, delay: 0.45, ease: 'easeOut' }}
                          className="absolute inset-3 rounded-full border border-cyan-300/65 pointer-events-none"
                        />
                      </>
                    )}

                    <div className="relative w-36 h-36 rounded-full bg-slate-900/90 border-2 border-amber-400/75 flex items-center justify-center shadow-[0_0_32px_rgba(245,158,11,0.35)]">
                      {prevSpecies ? (
                        <motion.div
                          animate={prefersReducedMotion ? undefined : { scale: [1, 1.07, 1], y: [0, -3, 0] }}
                          transition={{ repeat: Infinity, duration: 0.95, ease: 'easeInOut' }}
                        >
                          <DigimonSprite species={prevSpecies} action="cheer" scale={1.15} showMoodIndicator={false} />
                        </motion.div>
                      ) : (
                        <Sparkles className="w-14 h-14 text-amber-300" />
                      )}
                    </div>
                  </div>

                  <p className="text-slate-300 font-pixel text-[11px]">
                    {prevSpecies?.name || 'Partner'} is Digivolving...
                  </p>
                </motion.div>
              )}

              {/* Phase 2: Luminous Energy Convergence & Silhouette Morph */}
              {phase === 'wireframe' && (
                <motion.div
                  key="phase-wireframe"
                  initial={{ scale: 0.88, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 1.18, opacity: 0 }}
                  transition={{ duration: 0.36, ease: SMOOTH_EASE }}
                  className="flex flex-col items-center w-full"
                >
                  <div className="text-cyan-300 font-pixel text-[11px] tracking-widest mb-2">
                    DIGIVOLUTION IN PROGRESS
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-bold font-chakra text-white mb-5 uppercase">
                    {prevSpecies?.name ? `${prevSpecies.name} DIGIVOLVE TO...` : 'DIGIVOLVING...'}
                  </h2>

                  <div className="relative w-56 h-56 flex items-center justify-center">
                    {/* Contracting Data-Lock Rings */}
                    {!prefersReducedMotion && (
                      <>
                        <motion.div
                          animate={{ scale: [1.35, 0.72], opacity: [0, 0.75, 0] }}
                          transition={{ repeat: Infinity, duration: 0.95, ease: 'easeIn' }}
                          style={{ borderColor: accentColor }}
                          className="absolute inset-4 rounded-full border-2 pointer-events-none"
                        />
                        <motion.div
                          animate={{ scale: [1.45, 0.68], opacity: [0, 0.6, 0] }}
                          transition={{ repeat: Infinity, duration: 0.95, delay: 0.45, ease: 'easeIn' }}
                          className="absolute inset-4 rounded-full border border-white/60 pointer-events-none"
                        />
                      </>
                    )}

                    {/* High-velocity Helical Vortex Shards converging to Core */}
                    {!prefersReducedMotion &&
                      VORTEX_SHARDS.map((p) => (
                        <motion.span
                          key={`vortex-${p.id}`}
                          initial={{ x: p.x0, y: p.y0, opacity: 0, scale: 0.55, rotate: p.rot0 }}
                          animate={{
                            x: [p.x0, p.x1, 0],
                            y: [p.y0, p.y1, 0],
                            opacity: [0, 0.98, 0],
                            scale: [0.6, 1.25, 0.2],
                            rotate: [p.rot0, p.rot1],
                          }}
                          transition={{
                            duration: p.duration,
                            delay: p.delay,
                            repeat: Infinity,
                            ease: 'easeIn',
                          }}
                          style={{
                            width: p.shape === 'streak' ? `${p.size * 2.2}px` : `${p.size}px`,
                            height: p.shape === 'streak' ? '2px' : `${p.size}px`,
                            backgroundColor:
                              p.id % 3 === 0 ? accentColor : p.id % 3 === 1 ? '#7dd3fc' : '#fde047',
                            boxShadow: `0 0 8px ${p.id % 2 === 0 ? accentColor : '#7dd3fc'}`,
                          }}
                          className="absolute rounded-[1px] pointer-events-none"
                        />
                      ))}

                    {/* Morphing Luminous Core + Silhouette Crossfade */}
                    <motion.div
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : { scale: [0.94, 1.12, 0.82, 1.24], rotate: [0, 90, 180, 270] }
                      }
                      transition={{ duration: 1.9, ease: 'easeInOut' }}
                      className="absolute w-40 h-40 rounded-full bg-gradient-to-tr from-cyan-400/40 via-white/45 to-amber-300/40 border-2 border-cyan-200/70 shadow-[0_0_55px_rgba(56,189,248,0.65)]"
                    />

                    <motion.div
                      initial={{ opacity: 1, scale: 1 }}
                      animate={{ opacity: [1, 0.45, 0], scale: [1, 1.08, 0.72] }}
                      transition={{ duration: 1.05, ease: 'easeInOut' }}
                      className="relative z-10 brightness-[2.6] contrast-200 saturate-0"
                    >
                      {prevSpecies ? (
                        <DigimonSprite species={prevSpecies} action="idle" scale={1.18} showMoodIndicator={false} />
                      ) : (
                        <Sparkles className="w-16 h-16 text-white" />
                      )}
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, scale: 0.65 }}
                      animate={{ opacity: [0, 0.55, 0.95], scale: [0.65, 1.02, 1.16] }}
                      transition={{ duration: 1.25, delay: 0.55, ease: SMOOTH_EASE }}
                      className="absolute z-10 brightness-[2.8] contrast-200 saturate-0"
                    >
                      <DigimonSprite species={newSpecies} action="cheer" scale={1.32} showMoodIndicator={false} />
                    </motion.div>
                  </div>
                </motion.div>
              )}

              {/* Phase 3: The Big Reveal */}
              {phase === 'reveal' && (
                <motion.div
                  key="phase-reveal"
                  initial={{ scale: 0.84, opacity: 0, y: 16 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.95, opacity: 0 }}
                  transition={{ duration: 0.48, ease: SMOOTH_EASE }}
                  className="relative flex flex-col items-center w-full"
                >
                  {!prefersReducedMotion && (
                    <>
                      <PixelConfettiBurst colors={[accentColor, '#fbbf24', '#38bdf8', '#ffffff']} />
                      {/* Expanding Reveal Shockwave Ring */}
                      <motion.div
                        aria-hidden="true"
                        initial={{ scale: 0.45, opacity: 0.9 }}
                        animate={{ scale: 2.35, opacity: 0 }}
                        transition={{ duration: 0.95, ease: SMOOTH_EASE }}
                        style={{ borderColor: accentColor }}
                        className="absolute top-28 w-36 h-36 rounded-full border-2 pointer-events-none z-20"
                      />
                    </>
                  )}

                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.08, ease: SMOOTH_EASE }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 border border-amber-400/40 rounded-full text-amber-300 font-pixel text-[11px] mb-2"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>EVOLUTION SUCCESSFUL!</span>
                  </motion.div>

                  <motion.h1
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.38, delay: 0.12, ease: SMOOTH_EASE }}
                    className="text-4xl sm:text-5xl font-bold font-chakra text-white tracking-wider mb-1"
                  >
                    {newSpecies.name}!
                  </motion.h1>
                  <div className="text-sm font-pixel text-amber-400 mb-4 tabular-nums">
                    STAGE: {newSpecies.stage.toUpperCase()} ({newSpecies.type})
                  </div>

                  {/* New Digimon Sprite Display with Lingering Rising Aura Embers */}
                  <motion.div
                    initial={{ scale: 0.78, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.48, delay: 0.14, ease: SMOOTH_EASE }}
                    className="relative h-44 w-full flex items-center justify-center my-2"
                  >
                    {!prefersReducedMotion &&
                      REVEAL_EMBERS.map((ember) => (
                        <motion.span
                          key={`ember-${ember.id}`}
                          aria-hidden="true"
                          initial={{ x: ember.x, y: ember.yStart, opacity: 0, scale: 0.5 }}
                          animate={{
                            x: [ember.x, ember.driftX],
                            y: [ember.yStart, ember.yEnd],
                            opacity: [0, 0.9, 0],
                            scale: [0.5, 1.15, 0.35],
                          }}
                          transition={{
                            duration: ember.duration,
                            delay: ember.delay,
                            repeat: Infinity,
                            ease: 'easeOut',
                          }}
                          style={{
                            width: `${ember.size}px`,
                            height: `${ember.size}px`,
                            backgroundColor: ember.id % 2 === 0 ? accentColor : '#fde047',
                            boxShadow: `0 0 8px ${ember.id % 2 === 0 ? accentColor : '#fbbf24'}`,
                          }}
                          className="absolute rounded-[1px] pointer-events-none"
                        />
                      ))}
                    <DigimonSprite species={newSpecies} action="cheer" scale={1.4} />
                  </motion.div>

                  {/* Signature Move Box */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.22, ease: SMOOTH_EASE }}
                    className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4 my-4 w-full text-left"
                  >
                    <div className="flex items-center gap-2 text-rose-400 font-pixel text-xs mb-1">
                      <Flame className="w-4 h-4" />
                      <span>SIGNATURE ATTACK: {newSpecies.signatureMove.name}</span>
                    </div>
                    <p className="text-slate-300 text-xs font-chakra">
                      {newSpecies.signatureMove.description} (Power: {newSpecies.signatureMove.power})
                    </p>
                  </motion.div>

                  <motion.button
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.38, delay: 0.28, ease: SMOOTH_EASE }}
                    onClick={onClose}
                    className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-pixel text-xs px-8 py-3.5 rounded-xl font-bold tracking-wider shadow-lg shadow-orange-500/40 active:scale-95 transition-transform cursor-pointer"
                  >
                    COMMENCE NEW STAGE!
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
