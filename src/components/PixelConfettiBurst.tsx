import React from 'react';
import { motion } from 'motion/react';

interface PixelConfettiBurstProps {
  colors?: string[];
  className?: string;
}

const DEFAULT_CONFETTI_COLORS = [
  '#fbbf24',
  '#38bdf8',
  '#34d399',
  '#f472b6',
  '#a78bfa',
  '#fb7185',
];

const BURST_PIECES = Array.from({ length: 24 }, (_, idx) => {
  const angle = ((idx * 15 - 165) * Math.PI) / 180;
  const dist = 70 + ((idx * 37) % 120);
  const dx = Math.round(Math.cos(angle) * dist);
  const dy = Math.round(Math.sin(angle) * dist * 0.85 - 24);
  const rot = (idx % 2 === 0 ? 1 : -1) * (120 + ((idx * 43) % 220));
  const delay = ((idx % 6) * 0.035).toFixed(3);
  const size = idx % 3 === 0 ? 8 : idx % 3 === 1 ? 6 : 5;
  return { id: idx, dx, dy, rot, delay: Number(delay), size };
});

export const PixelConfettiBurst: React.FC<PixelConfettiBurstProps> = ({
  colors = DEFAULT_CONFETTI_COLORS,
  className = '',
}) => {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden z-30 flex items-center justify-center ${className}`}
    >
      {BURST_PIECES.map((piece) => {
        const color = colors[piece.id % colors.length];
        return (
          <motion.span
            key={piece.id}
            initial={{ x: 0, y: 12, opacity: 1, scale: 0.4, rotate: 0 }}
            animate={{
              x: piece.dx,
              y: [12, piece.dy, piece.dy + 68],
              opacity: [0, 1, 1, 0],
              scale: [0.5, 1.15, 0.9, 0.6],
              rotate: piece.rot,
            }}
            transition={{
              duration: 1.25,
              delay: piece.delay,
              ease: 'easeOut',
            }}
            style={{
              width: `${piece.size}px`,
              height: `${piece.size}px`,
              backgroundColor: color,
            }}
            className="absolute rounded-[1px] shadow-sm"
          />
        );
      })}
    </div>
  );
};
