import React from 'react';
import { PartnerAuraId } from '../types/digimon';

interface PartnerAuraLayerProps {
  auraId?: PartnerAuraId | null;
}

export const PartnerAuraLayer: React.FC<PartnerAuraLayerProps> = ({ auraId }) => {
  if (!auraId || auraId === 'none') return null;

  if (auraId === 'crest_flame') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 flex items-center justify-center"
      >
        <div
          className="w-full h-full rounded-full animate-pulse"
          style={{
            background:
              'radial-gradient(circle, rgba(249,115,22,0.38) 0%, rgba(250,204,21,0.16) 45%, rgba(249,115,22,0) 72%)',
          }}
        />
        <svg viewBox="0 0 48 48" className="absolute inset-0 w-full h-full overflow-visible">
          <rect x="6" y="14" width="3" height="3" fill="#fb923c" className="animate-ping" />
          <rect x="39" y="10" width="3" height="3" fill="#fde047" className="animate-pulse" />
          <rect x="10" y="34" width="3" height="3" fill="#ef4444" className="animate-pulse" />
          <rect x="36" y="32" width="3" height="3" fill="#f97316" className="animate-ping" />
        </svg>
      </div>
    );
  }

  if (auraId === 'cyber_grid') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 flex items-center justify-center"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(6,182,212,0.34) 0%, rgba(56,189,248,0.14) 50%, rgba(6,182,212,0) 74%)',
          }}
        />
        <svg viewBox="0 0 48 48" className="absolute inset-0 w-full h-full overflow-visible">
          <rect
            x="4"
            y="4"
            width="40"
            height="40"
            rx="6"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity="0.65"
          />
          <rect x="3" y="16" width="3" height="3" fill="#67e8f9" className="animate-pulse" />
          <rect x="42" y="28" width="3" height="3" fill="#38bdf8" className="animate-pulse" />
          <rect x="22" y="2" width="4" height="2" fill="#22d3ee" />
        </svg>
      </div>
    );
  }

  if (auraId === 'dark_miasma') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 flex items-center justify-center"
      >
        <div
          className="w-full h-full rounded-full animate-pulse"
          style={{
            background:
              'radial-gradient(circle, rgba(139,92,246,0.42) 0%, rgba(236,72,153,0.18) 48%, rgba(88,28,135,0) 74%)',
          }}
        />
        <svg viewBox="0 0 48 48" className="absolute inset-0 w-full h-full overflow-visible">
          <rect x="8" y="8" width="3" height="3" fill="#c084fc" className="animate-ping" />
          <rect x="38" y="14" width="3" height="3" fill="#f472b6" className="animate-pulse" />
          <rect x="14" y="38" width="3" height="3" fill="#a855f7" className="animate-pulse" />
          <rect x="34" y="36" width="3" height="3" fill="#e879f9" className="animate-ping" />
        </svg>
      </div>
    );
  }

  if (auraId === 'sakura_breeze') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 flex items-center justify-center"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(244,114,182,0.34) 0%, rgba(253,224,71,0.15) 48%, rgba(244,114,182,0) 74%)',
          }}
        />
        <svg viewBox="0 0 48 48" className="absolute inset-0 w-full h-full overflow-visible">
          <rect x="7" y="11" width="3" height="2" fill="#f9a8d4" className="animate-bounce" />
          <rect x="38" y="16" width="3" height="2" fill="#fbcfe8" className="animate-pulse" />
          <rect x="11" y="35" width="3" height="2" fill="#fde047" className="animate-pulse" />
          <rect x="36" y="33" width="3" height="2" fill="#f472b6" className="animate-bounce" />
        </svg>
      </div>
    );
  }

  if (auraId === 'lightning_surge') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 flex items-center justify-center"
      >
        <div
          className="w-full h-full rounded-full animate-pulse"
          style={{
            background:
              'radial-gradient(circle, rgba(250,204,21,0.38) 0%, rgba(34,211,238,0.18) 50%, rgba(234,179,8,0) 74%)',
          }}
        />
        <svg viewBox="0 0 48 48" className="absolute inset-0 w-full h-full overflow-visible">
          <path d="M9 12 L13 18 L10 18 L14 25" stroke="#fde047" strokeWidth="1.5" fill="none" />
          <path d="M39 11 L35 17 L38 17 L34 24" stroke="#22d3ee" strokeWidth="1.5" fill="none" />
          <rect x="6" y="30" width="3" height="3" fill="#fef08a" className="animate-ping" />
          <rect x="39" y="30" width="3" height="3" fill="#67e8f9" className="animate-ping" />
        </svg>
      </div>
    );
  }

  return null;
};
