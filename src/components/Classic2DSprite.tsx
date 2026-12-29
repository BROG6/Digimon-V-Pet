import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { DigimonSpecies, PartnerAuraId, SpriteMicroMood } from '../types/digimon';
import { PartnerAuraLayer } from './PartnerAuraLayer';
import type { DigimonPose } from './DigimonSprite';

type CellCoord = [col: number, row: number];

// Tortoiseshel 48x64 V-Pet sheet cell mapping (3 columns x 4 rows of 16x16, faces LEFT natively)
const POSE_CELLS: Record<string, { cells: CellCoord[]; intervalMs: number }> = {
  standing: { cells: [[0, 0], [1, 0]], intervalMs: 420 },
  walking: { cells: [[0, 0], [1, 0]], intervalMs: 220 },
  sitting: { cells: [[1, 1], [0, 0]], intervalMs: 700 },
  happy: { cells: [[0, 1], [1, 2], [0, 1], [0, 0]], intervalMs: 220 },
  eating: { cells: [[0, 0], [2, 0], [1, 2], [2, 0]], intervalMs: 240 },
  sleeping: { cells: [[1, 1], [2, 1]], intervalMs: 650 },
  sick: { cells: [[0, 3], [1, 3]], intervalMs: 520 },
  faint: { cells: [[1, 3]], intervalMs: 600 },
  attack_melee: { cells: [[0, 0], [2, 3], [2, 0], [2, 3]], intervalMs: 120 },
  attack_ranged: { cells: [[0, 0], [2, 3], [2, 0], [2, 3]], intervalMs: 130 },
  training: { cells: [[0, 0], [2, 3], [1, 0], [0, 1]], intervalMs: 185 },
  pooping: { cells: [[0, 2], [2, 2]], intervalMs: 360 },
  hatching: { cells: [[0, 1], [2, 0]], intervalMs: 260 },
};

function getStagePixelSize(stage?: DigimonSpecies['stage']): number {
  switch (stage) {
    case 'fresh':
      return 42;
    case 'in-training':
      return 46;
    case 'rookie':
      return 52;
    case 'champion':
      return 58;
    case 'ultimate':
      return 62;
    case 'mega':
      return 66;
    default:
      return 52;
  }
}

interface Classic2DSpriteProps {
  url: string;
  kind: 'sheet' | 'idle';
  species: DigimonSpecies;
  activePose: DigimonPose;
  scale: number;
  facing: 'left' | 'right';
  lcdMode: boolean;
  auraId?: PartnerAuraId | null;
  isOverclocked?: boolean;
  microMood?: SpriteMicroMood | null;
  onClick?: () => void;
  className?: string;
  moodOverlay?: React.ReactNode;
  extraOverlay?: React.ReactNode;
}

export const Classic2DSpriteView: React.FC<Classic2DSpriteProps> = ({
  url,
  kind,
  species,
  activePose,
  scale,
  facing,
  lcdMode,
  auraId = null,
  isOverclocked = false,
  microMood = null,
  onClick,
  className = '',
  moodOverlay,
  extraOverlay,
}) => {
  const animSpec = POSE_CELLS[activePose] || POSE_CELLS.standing;
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    setStepIdx(0);
    if (kind !== 'sheet' || animSpec.cells.length <= 1) return;
    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % animSpec.cells.length);
    }, animSpec.intervalMs);
    return () => window.clearInterval(id);
  }, [kind, activePose, url, animSpec.cells.length, animSpec.intervalMs]);

  const [col, row] =
    kind === 'sheet'
      ? animSpec.cells[stepIdx % animSpec.cells.length] || [0, 0]
      : [0, 0];

  const basePx = getStagePixelSize(species.stage);
  const sizePx = Math.max(24, Math.round(basePx * scale));
  // Native 2D sheets face LEFT, so flip horizontally when facing RIGHT.
  const flipX = facing === 'right' ? -1 : 1;

  const effectiveFilter = lcdMode
    ? 'grayscale(100%) contrast(155%) brightness(0.68)'
    : undefined;

  const motionAnim =
    activePose === 'attack_melee'
      ? { x: [0, 7, 11, 0], y: [0, -4, 0, 0] }
      : activePose === 'attack_ranged'
      ? { x: [0, -5, 4, 0], y: [0, -2, 0, 0] }
      : activePose === 'happy'
      ? { y: [0, -7, 0, -4, 0] }
      : activePose === 'training'
      ? { x: [0, -3, 6, 0], y: [0, -3, 0, 0] }
      : activePose === 'walking'
      ? { y: [0, -2.5, 0] }
      : activePose === 'faint'
      ? { y: [0, 4], rotate: [0, facing === 'right' ? -18 : 18], opacity: 0.78 }
      : microMood === 'purr' || microMood === 'curious'
      ? { y: [0, -4, 0] }
      : microMood === 'annoyed'
      ? { x: [0, -2, 2, -2, 0] }
      : microMood === 'shiver'
      ? { x: [0, -1.5, 1.5, -1.5, 0] }
      : microMood === 'sneeze'
      ? { y: [0, -5, 1, 0], scaleY: [1, 1.06, 0.92, 1] }
      : activePose === 'sleeping'
      ? { scaleY: [1, 0.96, 1] }
      : { y: [0, -1.5, 0] };

  const motionDur =
    activePose === 'attack_melee' || activePose === 'attack_ranged'
      ? 0.48
      : activePose === 'happy'
      ? 0.78
      : activePose === 'walking'
      ? 0.44
      : activePose === 'sleeping'
      ? 2.2
      : 1.4;

  const isLoop =
    activePose !== 'faint' &&
    activePose !== 'attack_melee' &&
    activePose !== 'attack_ranged';

  return (
    <div
      onClick={onClick}
      className={`relative inline-flex items-end justify-center cursor-pointer select-none ${className}`}
      style={{
        width: `${sizePx}px`,
        height: `${sizePx}px`,
      }}
    >
      {moodOverlay}
      <motion.div
        animate={motionAnim}
        transition={{
          repeat: isLoop ? Infinity : 0,
          duration: motionDur,
          ease: 'easeInOut',
        }}
        className="relative flex items-end justify-center w-full h-full"
        style={{ transformOrigin: 'bottom center' }}
      >
        {!lcdMode && (
          <PartnerAuraLayer
            auraId={auraId}
            isOverclocked={isOverclocked}
            lowPose={activePose === 'sleeping' || activePose === 'faint' || activePose === 'sitting'}
          />
        )}
        {extraOverlay}
        {kind === 'sheet' ? (
          <div
            role="img"
            aria-label={species.name}
            className="pixel-art pointer-events-none select-none shrink-0"
            style={{
              width: `${sizePx}px`,
              height: `${sizePx}px`,
              backgroundImage: `url("${url}")`,
              backgroundRepeat: 'no-repeat',
              backgroundSize: '300% 400%',
              backgroundPosition: `${col * 50}% ${(row * 100) / 3}%`,
              imageRendering: 'pixelated',
              transform: `scaleX(${flipX})`,
              filter: effectiveFilter,
            }}
          />
        ) : (
          <img
            src={url}
            alt={species.name}
            draggable={false}
            className="pixel-art pointer-events-none select-none shrink-0"
            style={{
              width: `${sizePx}px`,
              height: `${sizePx}px`,
              objectFit: 'contain',
              imageRendering: 'pixelated',
              transform: `scaleX(${flipX})`,
              filter: effectiveFilter,
            }}
          />
        )}
      </motion.div>
    </div>
  );
};

interface Classic2DEggProps {
  url: string;
  alt: string;
  isHatching: boolean;
  isCracking: boolean;
  lcdMode: boolean;
}

export const Classic2DEggView: React.FC<Classic2DEggProps> = ({
  url,
  alt,
  isHatching,
  isCracking,
  lcdMode,
}) => {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    setFrame(isHatching ? 2 : 0);
    const id = window.setInterval(() => {
      if (isHatching) {
        setFrame((f) => (f === 2 ? 1 : 2));
      } else {
        setFrame((f) => (f === 0 ? 1 : 0));
      }
    }, isHatching ? 260 : isCracking ? 380 : 680);
    return () => window.clearInterval(id);
  }, [isHatching, isCracking]);

  return (
    <div
      role="img"
      aria-label={alt}
      className="w-full h-full pixel-art drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)] pointer-events-none select-none"
      style={{
        backgroundImage: `url("${url}")`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: '300% 100%',
        backgroundPosition: `${frame * 50}% 0%`,
        imageRendering: 'pixelated',
        filter: lcdMode ? 'grayscale(100%) contrast(155%) brightness(0.68)' : undefined,
      }}
    />
  );
};
