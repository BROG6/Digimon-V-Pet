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

const EVO_PARTICLES = Array.from({ length: 14 }, (_, idx) => {
  const angle = (idx * (360 / 14) * Math.PI) / 180;
  const radius = 58 + (idx % 3) * 26;
  return {
    id: idx,
    x: Math.round(Math.cos(angle) * radius),
    y: Math.round(Math.sin(angle) * radius),
    delay: (idx % 5) * 0.14,
    size: idx % 2 === 0 ? 6 : 4,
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
                ? { scale: [0.92, 1.08, 0.96], opacity: [0.24, 0.42, 0.28] }
                : phase === 'wireframe'
                ? { scale: [1, 1.35, 0.85], opacity: [0.4, 0.72, 0.85] }
                : { scale: 1.15, opacity: 0.36 }
            }
            transition={{
              duration: phase === 'reveal' ? 0.65 : 1.6,
              repeat: phase === 'reveal' ? 0 : Infinity,
              ease: 'easeInOut',
            }}
            style={{
              background: `radial-gradient(circle, ${
                phase === 'charging' ? prevColor : accentColor
              }55 0%, rgba(56,189,248,0.16) 45%, transparent 72%)`,
            }}
            className="absolute w-[520px] h-[520px] rounded-full pointer-events-none"
          />

          {/* Rotating Digital Circle Auras */}
          {!prefersReducedMotion && (
            <>
              <motion.div
                animate={{
                  rotate: 360,
                  scale: phase === 'wireframe' ? 0.84 : phase === 'reveal' ? 1.08 : 1,
                  opacity: phase === 'wireframe' ? 0.55 : 0.3,
                }}
                transition={{
                  rotate: { repeat: Infinity, duration: phase === 'wireframe' ? 3.5 : 8, ease: 'linear' },
                  scale: { duration: 0.7, ease: SMOOTH_EASE },
                  opacity: { duration: 0.5 },
                }}
                className="absolute w-[440px] h-[440px] rounded-full border-2 border-dashed border-cyan-400/40 pointer-events-none"
              />
              <motion.div
                animate={{
                  rotate: -360,
                  scale: phase === 'wireframe' ? 0.74 : phase === 'reveal' ? 1.14 : 1,
                  opacity: phase === 'wireframe' ? 0.45 : 0.22,
                }}
                transition={{
                  rotate: { repeat: Infinity, duration: phase === 'wireframe' ? 5 : 12, ease: 'linear' },
                  scale: { duration: 0.8, ease: SMOOTH_EASE },
                  opacity: { duration: 0.5 },
                }}
                className="absolute w-[540px] h-[540px] rounded-full border border-dashed border-amber-400/30 pointer-events-none"
              />
            </>
          )}

          {/* Smooth White/Cyan Evolution Bloom Flash Overlay */}
          <AnimatePresence>
            {flashBurst && !prefersReducedMotion && (
              <motion.div
                key="evo-flash-burst"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: [0, 0.92, 0], scale: [0.6, 1.35, 1.85] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.72, times: [0, 0.35, 1], ease: SMOOTH_EASE }}
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(125,211,252,0.7) 42%, rgba(15,23,42,0) 75%)',
                }}
                className="absolute inset-0 pointer-events-none z-30"
              />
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

                  <div className="relative w-44 h-44 flex items-center justify-center mb-4">
                    {/* Smooth expanding energy ring */}
                    {!prefersReducedMotion && (
                      <motion.div
                        animate={{ scale: [0.85, 1.28], opacity: [0.65, 0] }}
                        transition={{ repeat: Infinity, duration: 1.2, ease: 'easeOut' }}
                        className="absolute inset-3 rounded-full border-2 border-amber-400/70 pointer-events-none"
                      />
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

                  <div className="relative w-48 h-48 flex items-center justify-center">
                    {/* Converging digital energy motes */}
                    {!prefersReducedMotion &&
                      EVO_PARTICLES.map((p) => (
                        <motion.span
                          key={p.id}
                          initial={{ x: p.x * 1.45, y: p.y * 1.45, opacity: 0, scale: 0.5 }}
                          animate={{
                            x: [p.x * 1.45, p.x * 0.25, 0],
                            y: [p.y * 1.45, p.y * 0.25, 0],
                            opacity: [0, 0.95, 0],
                            scale: [0.6, 1.15, 0.25],
                          }}
                          transition={{
                            duration: 1.25,
                            delay: p.delay,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                          style={{
                            width: `${p.size}px`,
                            height: `${p.size}px`,
                            backgroundColor: p.id % 2 === 0 ? '#7dd3fc' : '#fde047',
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
                  <PixelConfettiBurst colors={[accentColor, '#fbbf24', '#ffffff']} />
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
                  <div className="text-sm font-pixel text-amber-400 mb-4">
                    STAGE: {newSpecies.stage.toUpperCase()} ({newSpecies.type})
                  </div>

                  {/* New Digimon Sprite Display */}
                  <motion.div
                    initial={{ scale: 0.78, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.48, delay: 0.14, ease: SMOOTH_EASE }}
                    className="h-44 flex items-center justify-center my-2"
                  >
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
