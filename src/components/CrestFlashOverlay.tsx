import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { CrestType } from '../types/digimon';
import { sound } from '../utils/audio';

const CREST_META: Record<string, { label: string; color: string; glow: string }> = {
  courage: { label: 'CREST OF COURAGE', color: '#fb923c', glow: 'rgba(251,146,60,0.45)' },
  friendship: { label: 'CREST OF FRIENDSHIP', color: '#38bdf8', glow: 'rgba(56,189,248,0.45)' },
  love: { label: 'CREST OF LOVE', color: '#f43f5e', glow: 'rgba(244,63,94,0.45)' },
  knowledge: { label: 'CREST OF KNOWLEDGE', color: '#c084fc', glow: 'rgba(192,132,252,0.45)' },
  sincerity: { label: 'CREST OF SINCERITY', color: '#4ade80', glow: 'rgba(74,222,128,0.45)' },
  reliability: { label: 'CREST OF RELIABILITY', color: '#94a3b8', glow: 'rgba(148,163,184,0.45)' },
  hope: { label: 'CREST OF HOPE', color: '#facc15', glow: 'rgba(250,204,21,0.45)' },
  light: { label: 'CREST OF LIGHT', color: '#f472b6', glow: 'rgba(244,114,182,0.45)' },
  kindness: { label: 'CREST OF KINDNESS', color: '#34d399', glow: 'rgba(52,211,153,0.45)' },
  miracles: { label: 'CREST OF MIRACLES', color: '#fbbf24', glow: 'rgba(251,191,36,0.5)' },
};

const PixelCrestEmblem: React.FC<{ crest: string; color: string }> = ({ crest, color }) => {
  return (
    <svg
      viewBox="0 0 32 32"
      className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]"
      shapeRendering="crispEdges"
    >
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
          <polygon points="16,9 21,16 16,23 11,16" fill="#ffffff" opacity="0.9" />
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
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!visible) return;
    sound.playEvolution();
    const timer = window.setTimeout(() => {
      onCompleteRef.current();
    }, isMega ? 1650 : 1300);
    return () => window.clearTimeout(timer);
  }, [visible, isMega]);

  const durationSec = isMega ? 1.6 : 1.25;

  const overlay = (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 1, 0] }}
          exit={{ opacity: 0 }}
          transition={{ duration: durationSec, times: [0, 0.14, 0.78, 1], ease: 'easeOut' }}
          onClick={() => onCompleteRef.current()}
          className="fixed inset-0 z-[220] flex flex-col items-center justify-center cursor-pointer bg-[radial-gradient(circle_at_center,rgba(2,6,23,0.45)_0%,rgba(2,6,23,0.72)_100%)]"
        >
          <motion.div
            initial={{ scale: 0.45, rotate: -14, opacity: 0 }}
            animate={{
              scale: [0.45, 1.15, 1.0, 1.18],
              rotate: [0, 5, -2, 0],
              opacity: [0, 1, 1, 0],
            }}
            transition={{ duration: durationSec, times: [0, 0.28, 0.74, 1], ease: 'easeOut' }}
            className="flex flex-col items-center gap-3 px-6 py-5 rounded-3xl bg-slate-950/70 border-2 shadow-2xl"
            style={{
              borderColor: meta.color,
              boxShadow: `0 0 28px 2px ${meta.glow}, 0 12px 36px rgba(0,0,0,0.75)`,
            }}
          >
            <div className="p-3 rounded-full bg-slate-950/60 border border-white/15">
              <PixelCrestEmblem crest={crest} color={meta.color} />
            </div>
            <div className="font-pixel text-[10px] tracking-[0.22em] uppercase text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {meta.label}
            </div>
            <div
              className="font-pixel text-lg sm:text-2xl font-bold tracking-wider uppercase text-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
              style={{ color: isMega ? '#fde047' : meta.color }}
            >
              {headline}
            </div>
            {subline && (
              <div className="font-chakra text-sm sm:text-base font-bold text-white tracking-wide text-center drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                {subline}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return overlay;
  return createPortal(overlay, document.body);
};
