import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CrestType } from '../types/digimon';
import { sound } from '../utils/audio';

const CREST_META: Record<string, { label: string; color: string; glow: string }> = {
  courage: { label: 'CREST OF COURAGE', color: '#fb923c', glow: 'rgba(251,146,60,0.65)' },
  friendship: { label: 'CREST OF FRIENDSHIP', color: '#38bdf8', glow: 'rgba(56,189,248,0.65)' },
  love: { label: 'CREST OF LOVE', color: '#f43f5e', glow: 'rgba(244,63,94,0.65)' },
  knowledge: { label: 'CREST OF KNOWLEDGE', color: '#c084fc', glow: 'rgba(192,132,252,0.65)' },
  sincerity: { label: 'CREST OF SINCERITY', color: '#4ade80', glow: 'rgba(74,222,128,0.65)' },
  reliability: { label: 'CREST OF RELIABILITY', color: '#94a3b8', glow: 'rgba(148,163,184,0.65)' },
  hope: { label: 'CREST OF HOPE', color: '#facc15', glow: 'rgba(250,204,21,0.65)' },
  light: { label: 'CREST OF LIGHT', color: '#f472b6', glow: 'rgba(244,114,182,0.65)' },
  kindness: { label: 'CREST OF KINDNESS', color: '#34d399', glow: 'rgba(52,211,153,0.65)' },
  miracles: { label: 'CREST OF MIRACLES', color: '#fbbf24', glow: 'rgba(251,191,36,0.7)' },
};

const PixelCrestEmblem: React.FC<{ crest: string; color: string }> = ({ crest, color }) => {
  return (
    <svg viewBox="0 0 32 32" className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_0_18px_rgba(255,255,255,0.65)]" shapeRendering="crispEdges">
      {crest === 'courage' ? (
        <g fill={color}>
          <circle cx="16" cy="16" r="5" />
          <rect x="15" y="3" width="2" height="6" />
          <rect x="15" y="23" width="2" height="6" />
          <rect x="3" y="15" width="6" height="2" />
          <rect x="23" y="15" width="6" height="2" />
          <rect x="6" y="6" width="3" height="3" />
          <rect x="23" y="6" width="3" height="3" />
          <rect x="6" y="23" width="3" height="3" />
          <rect x="23" y="23" width="3" height="3" />
        </g>
      ) : crest === 'friendship' ? (
        <g fill={color}>
          <polygon points="16,4 22,12 18,12 24,22 16,28 8,22 14,12 10,12" />
          <rect x="15" y="12" width="2" height="10" fill="#0f172a" opacity="0.35" />
        </g>
      ) : crest === 'love' ? (
        <g fill={color}>
          <rect x="7" y="9" width="7" height="6" />
          <rect x="18" y="9" width="7" height="6" />
          <rect x="5" y="11" width="22" height="6" />
          <rect x="8" y="17" width="16" height="4" />
          <rect x="11" y="21" width="10" height="3" />
          <rect x="14" y="24" width="4" height="3" />
        </g>
      ) : crest === 'hope' ? (
        <g fill={color}>
          <circle cx="16" cy="16" r="4" />
          <polygon points="16,2 19,12 13,12" />
          <polygon points="16,30 19,20 13,20" />
          <polygon points="2,16 12,13 12,19" />
          <polygon points="30,16 20,13 20,19" />
        </g>
      ) : (
        <g fill={color}>
          <polygon points="16,3 27,16 16,29 5,16" />
          <polygon points="16,9 21,16 16,23 11,16" fill="#ffffff" opacity="0.8" />
        </g>
      )}
    </svg>
  );
};

interface CrestFlashOverlayProps {
  visible: boolean;
  crest: CrestType | string;
  headline: string;
  subline?: string;
  isMega?: boolean;
  onComplete: () => void;
}

export const CrestFlashOverlay: React.FC<CrestFlashOverlayProps> = ({
  visible,
  crest,
  headline,
  subline,
  isMega = false,
  onComplete,
}) => {
  const meta = CREST_META[crest] || CREST_META.courage;

  useEffect(() => {
    if (!visible) return;
    sound.playEvolution();
    const timer = window.setTimeout(() => {
      onComplete();
    }, isMega ? 1850 : 1450);
    return () => window.clearTimeout(timer);
  }, [visible, isMega, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[220] flex flex-col items-center justify-center pointer-events-none bg-slate-950/90 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.3, rotate: -20, opacity: 0 }}
            animate={{ scale: [0.3, 1.25, 1.05, 1.4], rotate: [0, 8, -4, 0], opacity: [0, 1, 1, 0] }}
            transition={{ duration: isMega ? 1.8 : 1.4, times: [0, 0.35, 0.72, 1] }}
            className="flex flex-col items-center gap-3"
          >
            <div
              className="p-6 rounded-full"
              style={{ boxShadow: `0 0 80px 24px ${meta.glow}` }}
            >
              <PixelCrestEmblem crest={crest} color={meta.color} />
            </div>
            <div className="font-pixel text-[10px] tracking-[0.25em] uppercase text-white/90">
              {meta.label}
            </div>
            <div
              className="font-pixel text-lg sm:text-2xl font-bold tracking-wider uppercase text-center px-4"
              style={{ color: isMega ? '#fde047' : meta.color }}
            >
              {headline}
            </div>
            {subline && (
              <div className="font-chakra text-sm sm:text-base font-bold text-white/95 tracking-wide">
                {subline}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
