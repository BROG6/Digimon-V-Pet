import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { DigiviceModelColorway } from '../utils/digiviceModels';

export interface SculptedDigiviceShellProps {
  colorway: DigiviceModelColorway;
  canEvolve?: boolean;
  hwBtnPulse: { btn: 'A' | 'B' | 'C' | 'RESET'; nonce: number } | null;
  lcdScreen: React.ReactNode;
  onNextMenu: () => void;
  onStartHoldB: () => void;
  onEndHoldB: () => void;
  onCancelHoldB: () => void;
  onCancel: () => void;
  onReset: () => void;
}

/**
 * 1998 / 20th Bandai Digimon Pendulum — chamfered octagonal body, grip notches,
 * stepped square bezel with 4 locking lugs, right curved pill panel with 3 domed
 * buttons + reset dot, and chrome swivel clasp chain on the right edge.
 */
export const PendulumShell: React.FC<SculptedDigiviceShellProps> = ({
  colorway: c,
  canEvolve,
  hwBtnPulse,
  lcdScreen,
  onNextMenu,
  onStartHoldB,
  onEndHoldB,
  onCancelHoldB,
  onCancel,
  onReset,
}) => {
  const bodyGradId = `pen-body-${c.id}`;
  const bezelGradId = `pen-bezel-${c.id}`;
  const panelGradId = `pen-panel-${c.id}`;
  const isPressed = hwBtnPulse?.btn === 'B' || hwBtnPulse?.btn === 'RESET';

  return (
    <motion.div
      animate={isPressed ? { y: [0, 1.5, 0], scale: [1, 0.996, 1] } : { y: 0, scale: 1 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="relative w-[404px] h-[260px] shrink-0 select-none"
    >
      {/* Top battle-link connector tab & contact pin */}
      <div
        className="absolute left-[88px] top-[12px] w-[14px] h-[14px] rounded-t-[4px] border-2 z-0 pointer-events-none"
        style={{
          background: `linear-gradient(180deg, ${c.shellTop}, ${c.shellMid})`,
          borderColor: c.shellBorder,
        }}
        aria-hidden="true"
      />
      <div
        className="absolute left-[162px] top-[10px] w-[20px] h-[14px] rounded-t-[3px] bg-gradient-to-b from-[#e2e8f0] via-[#64748b] to-[#1e293b] border border-[#0f172a] z-0 pointer-events-none flex items-center justify-center"
        aria-hidden="true"
      >
        <span className="w-2.5 h-[2px] bg-[#090d16] rounded-full" />
      </div>

      {/* Right-edge chrome keychain ring, chain links & swivel lobster clasp */}
      <div
        className="absolute -right-[38px] top-[110px] flex flex-col items-center pointer-events-none z-0"
        aria-hidden="true"
      >
        <div className="w-[22px] h-[22px] rounded-full border-[3.5px] border-slate-300 shadow-[0_2px_4px_rgba(0,0,0,0.65)] -ml-6" />
        <div className="w-[10px] h-[14px] rounded-full border-[2.5px] border-slate-300 -mt-1.5 -ml-2 rotate-[12deg] shadow-sm" />
        <div className="w-[10px] h-[14px] rounded-full border-[2.5px] border-slate-400 -mt-1.5 ml-0.5 -rotate-[10deg] shadow-sm" />
        <div className="w-[14px] h-[20px] rounded-full border-[3px] border-slate-300 -mt-1.5 ml-1 shadow-sm" />
        <div className="w-[26px] h-[34px] -mt-1 ml-1 rounded-[8px] bg-gradient-to-br from-[#f8fafc] via-[#94a3b8] to-[#475569] border-2 border-[#334155] shadow-[0_6px_12px_rgba(0,0,0,0.65)] flex items-center justify-center">
          <div className="w-[10px] h-[16px] rounded-full bg-slate-900/35 border border-white/40" />
        </div>
      </div>

      {/* Sculpted Pendulum Chamfered Body & Stepped Orange Bezel SVG */}
      <svg
        viewBox="0 0 404 260"
        className="absolute inset-0 w-full h-full z-10 pointer-events-none drop-shadow-[0_22px_34px_rgba(0,0,0,0.82)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={c.shellTop} />
            <stop offset="52%" stopColor={c.shellMid} />
            <stop offset="100%" stopColor={c.shellBottom} />
          </linearGradient>
          <linearGradient id={bezelGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={c.accentLight} />
            <stop offset="50%" stopColor={c.accentHex} />
            <stop offset="100%" stopColor={c.accentDark} />
          </linearGradient>
          <linearGradient id={panelGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(0,0,0,0.22)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.08)" />
          </linearGradient>
        </defs>

        {/* Outer authentic chamfered octagonal Pendulum body */}
        <path
          d="M 18 42
             L 86 22
             L 272 22
             L 382 44
             C 392 46, 396 54, 396 64
             L 396 196
             C 396 206, 392 214, 382 216
             L 272 238
             L 86 238
             L 18 218
             C 10 215, 6 206, 6 196
             L 6 64
             C 6 54, 10 45, 18 42 Z"
          fill={`url(#${bodyGradId})`}
          stroke={c.shellBorder}
          strokeWidth="4"
        />

        {/* Top & bottom molded grip ridge notches */}
        {[112, 146, 182, 218, 252].map((x) => (
          <g key={`pen-ridge-${x}`} fill="rgba(0,0,0,0.24)">
            <rect x={x} y="24" width="12" height="5" rx="1.5" />
            <rect x={x} y="231" width="12" height="5" rx="1.5" />
          </g>
        ))}

        {/* Crisp top bevel sheen */}
        <path
          d="M 22 46 L 88 28 L 270 28 L 376 48"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2"
          opacity="0.28"
        />

        {/* Right curved recessed button bay panel */}
        <path
          d="M 288 44
             L 378 52
             C 385 53, 388 59, 388 67
             L 388 193
             C 388 201, 385 207, 378 208
             L 288 216
             C 272 200, 266 168, 266 130
             C 266 92, 272 60, 288 44 Z"
          fill={`url(#${panelGradId})`}
          stroke={c.shellBorder}
          strokeWidth="2"
          opacity="0.85"
        />

        {/* Stepped vibrant bezel with chamfered side ears */}
        <path
          d="M 42 52
             L 222 52
             C 232 52, 238 58, 238 68
             L 238 88
             L 246 96
             L 246 164
             L 238 172
             L 238 192
             C 238 202, 232 208, 222 208
             L 42 208
             C 32 208, 26 202, 26 192
             L 26 172
             L 18 164
             L 18 96
             L 26 88
             L 26 68
             C 26 58, 32 52, 42 52 Z"
          fill={`url(#${bezelGradId})`}
          stroke={canEvolve ? '#fde047' : c.accentDark}
          strokeWidth={canEvolve ? 4 : 3}
        />

        {/* 2 Top & 2 Bottom iconic stepped bezel lugs */}
        <rect x="66" y="42" width="18" height="14" rx="4" fill={c.accentLight} stroke={c.accentDark} strokeWidth="2.5" />
        <rect x="180" y="42" width="18" height="14" rx="4" fill={c.accentLight} stroke={c.accentDark} strokeWidth="2.5" />
        <rect x="66" y="204" width="18" height="14" rx="4" fill={c.accentHex} stroke={c.accentDark} strokeWidth="2.5" />
        <rect x="180" y="204" width="18" height="14" rx="4" fill={c.accentHex} stroke={c.accentDark} strokeWidth="2.5" />

        {/* Inner recessed LCD frame */}
        <rect
          x="45"
          y="46"
          width="174"
          height="168"
          rx="12"
          fill="#090d16"
          stroke={c.accentDark}
          strokeWidth="2.5"
        />

        {/* Subtle circular wells behind A, B, C & Reset */}
        <circle cx="328" cy="74" r="24" fill="rgba(0,0,0,0.45)" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
        <circle cx="328" cy="130" r="24" fill="rgba(0,0,0,0.45)" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
        <circle cx="328" cy="186" r="24" fill="rgba(0,0,0,0.45)" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
        <circle cx="294" cy="164" r="10.5" fill="rgba(0,0,0,0.55)" />
      </svg>

      {/* LIVE SQUARE LCD SCREEN SLOT */}
      <div className="absolute left-[132px] top-[130px] -translate-x-1/2 -translate-y-1/2 w-[166px] h-[162px] z-20 rounded-[10px] overflow-hidden">
        {lcdScreen}
      </div>

      {/* BUTTON A (Top Orange Domed Circle — Select) */}
      <div className="absolute left-[328px] top-[74px] -translate-x-1/2 -translate-y-1/2 z-30">
        <AnimatePresence>
          {hwBtnPulse?.btn === 'A' && (
            <motion.span
              key={`pen-ripple-A-${hwBtnPulse.nonce}`}
              initial={{ scale: 0.72, opacity: 0.9 }}
              animate={{ scale: 1.5, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
              className="pointer-events-none absolute -inset-1 rounded-full border-2 border-amber-300"
            />
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          aria-label="Button A: Select Icon"
          onClick={onNextMenu}
          whileHover={{ scale: 1.05 }}
          whileTap={{ y: 2.5, scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 760, damping: 24, mass: 0.5 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 3.5px 0 ${c.btnShadow}, 0 6px 10px rgba(0,0,0,0.5), inset 0 2px 3px rgba(255,255,255,0.42)`,
          }}
          className="relative w-[38px] h-[38px] rounded-full border-2 cursor-pointer overflow-hidden"
          title="Button A: Select Icon"
        >
          <span className="pointer-events-none absolute inset-x-1.5 top-1 h-2.5 rounded-full bg-white/30 blur-[0.5px]" />
        </motion.button>
      </div>

      {/* BUTTON B (Middle Orange Domed Circle — Confirm / Hold for Bond Peek) */}
      <div className="absolute left-[328px] top-[130px] -translate-x-1/2 -translate-y-1/2 z-30">
        <AnimatePresence>
          {hwBtnPulse?.btn === 'B' && (
            <motion.span
              key={`pen-ripple-B-${hwBtnPulse.nonce}`}
              initial={{ scale: 0.72, opacity: 0.9 }}
              animate={{ scale: 1.5, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.34, ease: 'easeOut' }}
              className="pointer-events-none absolute -inset-1 rounded-full border-2 border-cyan-300"
            />
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          aria-label="Button B: Confirm"
          onPointerDown={onStartHoldB}
          onPointerUp={onEndHoldB}
          onPointerLeave={onCancelHoldB}
          onPointerCancel={onCancelHoldB}
          whileHover={{ scale: 1.05 }}
          whileTap={{ y: 2.5, scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 760, damping: 24, mass: 0.5 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 3.5px 0 ${c.btnShadow}, 0 6px 10px rgba(0,0,0,0.5), inset 0 2px 3px rgba(255,255,255,0.42)`,
          }}
          className="relative w-[38px] h-[38px] rounded-full border-2 cursor-pointer overflow-hidden"
          title="Button B: Confirm (Hold for Bond peek)"
        >
          <span className="pointer-events-none absolute inset-x-1.5 top-1 h-2.5 rounded-full bg-white/30 blur-[0.5px]" />
        </motion.button>
      </div>

      {/* BUTTON C (Bottom Orange Domed Circle — Cancel) */}
      <div className="absolute left-[328px] top-[186px] -translate-x-1/2 -translate-y-1/2 z-30">
        <AnimatePresence>
          {hwBtnPulse?.btn === 'C' && (
            <motion.span
              key={`pen-ripple-C-${hwBtnPulse.nonce}`}
              initial={{ scale: 0.72, opacity: 0.9 }}
              animate={{ scale: 1.5, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
              className="pointer-events-none absolute -inset-1 rounded-full border-2 border-rose-300"
            />
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          aria-label="Button C: Cancel"
          onClick={onCancel}
          whileHover={{ scale: 1.05 }}
          whileTap={{ y: 2.5, scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 760, damping: 24, mass: 0.5 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 3.5px 0 ${c.btnShadow}, 0 6px 10px rgba(0,0,0,0.5), inset 0 2px 3px rgba(255,255,255,0.42)`,
          }}
          className="relative w-[38px] h-[38px] rounded-full border-2 cursor-pointer overflow-hidden"
          title="Button C: Cancel"
        >
          <span className="pointer-events-none absolute inset-x-1.5 top-1 h-2.5 rounded-full bg-white/30 blur-[0.5px]" />
        </motion.button>
      </div>

      {/* SMALL RECESSED RESET BUTTON (left between B and C) */}
      <motion.button
        type="button"
        aria-label="Reset Digimon or Hatch New Egg"
        onClick={onReset}
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.85 }}
        title="Reset Digimon / Hatch New Egg"
        style={{
          background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
          borderColor: c.btnBorder,
        }}
        className="absolute left-[294px] top-[164px] -translate-x-1/2 -translate-y-1/2 w-[15px] h-[15px] rounded-full border shadow-inner z-30 cursor-pointer"
      />
    </motion.div>
  );
};

/**
 * 1999 Bandai Digivice (Adventure) — compass silhouette, angled ribbed antenna,
 * embossed Digi-Code rune ring, left round D-pad (A), right stacked oval buttons (B/C).
 */
export const Adventure1999Shell: React.FC<SculptedDigiviceShellProps> = ({
  colorway: c,
  canEvolve,
  hwBtnPulse,
  lcdScreen,
  onNextMenu,
  onStartHoldB,
  onEndHoldB,
  onCancelHoldB,
  onCancel,
  onReset,
}) => {
  const gradId = `adv1999-grad-${c.id}`;
  const ringId = `adv1999-ring-${c.id}`;
  const isPressed = hwBtnPulse?.btn === 'B' || hwBtnPulse?.btn === 'RESET';

  // Radial Digi-Code style glyph blocks around the LCD ring
  const runeAngles = Array.from({ length: 24 }, (_, i) => i * 15);

  return (
    <motion.div
      animate={isPressed ? { y: [0, 1.5, 0], scale: [1, 0.996, 1] } : { y: 0, scale: 1 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="relative w-[396px] h-[304px] shrink-0 select-none"
    >
      {/* Top-left ribbed angled stubby antenna */}
      <div
        className="absolute left-[46px] top-[14px] w-[18px] h-[44px] -rotate-[34deg] origin-bottom z-0 pointer-events-none"
        aria-hidden="true"
      >
        <div className="w-full h-full rounded-t-[5px] bg-gradient-to-r from-[#3f3f46] via-[#18181b] to-[#09090b] border border-black/80 shadow-[0_3px_6px_rgba(0,0,0,0.65)] flex flex-col justify-evenly px-0.5 py-1">
          <span className="h-[2px] bg-white/20 rounded-full" />
          <span className="h-[2px] bg-white/15 rounded-full" />
          <span className="h-[2px] bg-white/20 rounded-full" />
          <span className="h-[2px] bg-white/15 rounded-full" />
          <span className="h-[2px] bg-white/10 rounded-full" />
        </div>
      </div>

      {/* Twin top strap nubs */}
      <div
        className="absolute left-[104px] top-[6px] w-[20px] h-[22px] rounded-t-[6px] border-2 z-0 pointer-events-none"
        style={{
          background: `linear-gradient(180deg, ${c.shellTop}, ${c.shellMid})`,
          borderColor: c.shellBorder,
        }}
        aria-hidden="true"
      />
      <div
        className="absolute right-[104px] top-[6px] w-[20px] h-[22px] rounded-t-[6px] border-2 z-0 pointer-events-none"
        style={{
          background: `linear-gradient(180deg, ${c.shellTop}, ${c.shellMid})`,
          borderColor: c.shellBorder,
        }}
        aria-hidden="true"
      />

      {/* Sculpted Compass/Ear Shell Body SVG */}
      <svg
        viewBox="0 0 396 304"
        className="absolute inset-0 w-full h-full z-10 pointer-events-none drop-shadow-[0_22px_36px_rgba(0,0,0,0.78)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={gradId} cx="36%" cy="28%" r="74%">
            <stop offset="0%" stopColor={c.shellTop} stopOpacity={c.translucent ? 0.96 : 1} />
            <stop offset="52%" stopColor={c.shellMid} stopOpacity={c.translucent ? 0.93 : 1} />
            <stop offset="100%" stopColor={c.shellBottom} stopOpacity={1} />
          </radialGradient>
          <radialGradient id={ringId} cx="50%" cy="42%" r="55%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
            <stop offset="72%" stopColor={c.shellMid} stopOpacity="0.25" />
            <stop offset="100%" stopColor={c.shellBorder} stopOpacity="0.52" />
          </radialGradient>
        </defs>

        {/* Outer authentic 1999 Digivice rounded body with side ears & arched crest */}
        <path
          d="M 102 22
             L 294 22
             C 306 22, 314 38, 324 54
             C 334 68, 356 70, 372 78
             C 386 86, 390 108, 390 156
             C 390 204, 386 224, 372 232
             C 356 240, 336 242, 322 256
             C 308 270, 294 288, 258 292
             L 138 292
             C 102 288, 88 270, 74 256
             C 60 242, 40 240, 24 232
             C 10 224, 6 204, 6 156
             C 6 108, 10 86, 24 78
             C 40 70, 62 68, 72 54
             C 82 38, 90 22, 102 22 Z"
          fill={`url(#${gradId})`}
          stroke={c.shellBorder}
          strokeWidth="4.5"
        />

        {/* Subtle translucent internal ribs & screw bosses */}
        {c.translucent && (
          <g opacity="0.24" stroke="#ffffff" strokeWidth="1.4" fill="none">
            <path d="M 38 96 C 68 94, 86 78, 96 48" />
            <path d="M 358 96 C 328 94, 310 78, 300 48" />
            <circle cx="88" cy="64" r="5" />
            <circle cx="308" cy="64" r="5" />
            <circle cx="88" cy="248" r="5" />
            <circle cx="308" cy="248" r="5" />
            <circle cx="198" cy="276" r="4" />
          </g>
        )}

        {/* Top molded specular highlight */}
        <path
          d="M 110 34 C 165 26, 231 26, 286 34 C 266 54, 130 54, 110 34 Z"
          fill="#ffffff"
          opacity={c.translucent ? 0.34 : 0.22}
        />

        {/* Embossed outer halo ring around the screen */}
        <circle
          cx="198"
          cy="156"
          r="122"
          fill={`url(#${ringId})`}
          stroke={c.shellBorder}
          strokeWidth="2.5"
          opacity="0.95"
        />

        {/* Subtle embossed Digi-Code glyph segments on the outer bezel ring */}
        <g opacity={c.translucent ? 0.42 : 0.35}>
          {runeAngles.map((deg) => (
            <rect
              key={deg}
              x="194"
              y="40"
              width={deg % 30 === 0 ? 8 : 4}
              height={deg % 45 === 0 ? 7 : 4}
              rx="1"
              fill={deg % 30 === 0 ? '#ffffff' : c.shellBorder}
              transform={`rotate(${deg} 198 156)`}
            />
          ))}
        </g>

        {/* Signature black/white Digi-Code inner bezel circle */}
        <circle
          cx="198"
          cy="156"
          r="107"
          fill="#090d16"
          stroke={canEvolve ? '#fde047' : '#e2e8f0'}
          strokeWidth={canEvolve ? 3 : 2}
        />
        <g opacity="0.88">
          {Array.from({ length: 16 }, (_, i) => i * 22.5).map((deg) => (
            <g key={`in-${deg}`} transform={`rotate(${deg} 198 156)`}>
              <rect x="192" y="54" width="12" height="2.2" fill="#e2e8f0" rx="0.6" />
              <rect x="195" y="58.5" width="6" height="2.2" fill="#e2e8f0" rx="0.6" />
              <rect x="191" y="62.5" width="3" height="2" fill="#e2e8f0" rx="0.5" />
              <rect x="202" y="62.5" width="3" height="2" fill="#e2e8f0" rx="0.5" />
            </g>
          ))}
        </g>

        {/* Inner recessed square LCD frame inside Digi-Code ring */}
        <rect
          x="129"
          y="97"
          width="138"
          height="118"
          rx="10"
          fill="#05080f"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="2"
        />

        {/* Left circular recessed button well */}
        <circle cx="48" cy="156" r="32" fill="rgba(0,0,0,0.38)" stroke={c.shellBorder} strokeWidth="2.5" />

        {/* Right dual oval recessed button wells */}
        <ellipse cx="348" cy="116" rx="33" ry="22" fill="rgba(0,0,0,0.38)" stroke={c.shellBorder} strokeWidth="2.5" />
        <ellipse cx="348" cy="196" rx="33" ry="22" fill="rgba(0,0,0,0.38)" stroke={c.shellBorder} strokeWidth="2.5" />
      </svg>

      {/* Evolution glow ring */}
      {canEvolve && (
        <div
          aria-hidden="true"
          className="absolute left-[198px] top-[156px] -translate-x-1/2 -translate-y-1/2 w-[218px] h-[218px] rounded-full ring-4 ring-amber-300/80 animate-pulse z-15 pointer-events-none"
        />
      )}

      {/* LIVE LCD SCREEN WINDOW (Centered cleanly inside the Digi-Code Ring) */}
      <div className="absolute left-[198px] top-[156px] -translate-x-1/2 -translate-y-1/2 w-[132px] h-[112px] z-20 rounded-[8px] overflow-hidden">
        {lcdScreen}
      </div>

      {/* LEFT BUTTON A (Round D-Pad — Select Icon) */}
      <div className="absolute left-[48px] top-[156px] -translate-x-1/2 -translate-y-1/2 z-30">
        <AnimatePresence>
          {hwBtnPulse?.btn === 'A' && (
            <motion.span
              key={`adv-ripple-A-${hwBtnPulse.nonce}`}
              initial={{ scale: 0.72, opacity: 0.9 }}
              animate={{ scale: 1.5, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
              className="pointer-events-none absolute -inset-1 rounded-full border-2 border-amber-300"
            />
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          aria-label="Button A: Select Icon"
          onClick={onNextMenu}
          whileHover={{ scale: 1.04 }}
          whileTap={{ y: 2.5, scale: 0.93 }}
          transition={{ type: 'spring', stiffness: 760, damping: 24, mass: 0.5 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 4px 0 ${c.btnShadow}, 0 6px 10px rgba(0,0,0,0.55), inset 0 2px 3px rgba(255,255,255,0.45)`,
          }}
          className="relative w-[52px] h-[52px] rounded-full border-2 cursor-pointer flex items-center justify-center overflow-hidden"
          title="Button A: Select Icon"
        >
          <span className="pointer-events-none absolute inset-x-2 top-1.5 h-3 rounded-full bg-white/30 blur-[0.5px]" />
          <span className="pointer-events-none w-8 h-1 rounded-full bg-black/25 shadow-[0_1px_0_rgba(255,255,255,0.25)]" />
        </motion.button>
      </div>

      {/* RIGHT TOP BUTTON B (Oval — Confirm / Hold for Bond Peek) */}
      <div className="absolute left-[348px] top-[116px] -translate-x-1/2 -translate-y-1/2 z-30">
        <AnimatePresence>
          {hwBtnPulse?.btn === 'B' && (
            <motion.span
              key={`adv-ripple-B-${hwBtnPulse.nonce}`}
              initial={{ scale: 0.72, opacity: 0.9 }}
              animate={{ scale: 1.5, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.34, ease: 'easeOut' }}
              className="pointer-events-none absolute -inset-1 rounded-full border-2 border-cyan-300"
            />
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          aria-label="Button B: Confirm"
          onPointerDown={onStartHoldB}
          onPointerUp={onEndHoldB}
          onPointerLeave={onCancelHoldB}
          onPointerCancel={onCancelHoldB}
          whileHover={{ scale: 1.04 }}
          whileTap={{ y: 2.5, scale: 0.93 }}
          transition={{ type: 'spring', stiffness: 760, damping: 24, mass: 0.5 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 4px 0 ${c.btnShadow}, 0 6px 10px rgba(0,0,0,0.55), inset 0 2px 3px rgba(255,255,255,0.45)`,
          }}
          className="relative w-[56px] h-[34px] rounded-full border-2 cursor-pointer overflow-hidden"
          title="Button B: Confirm (Hold for Bond peek)"
        >
          <span className="pointer-events-none absolute inset-x-2.5 top-1 h-2.5 rounded-full bg-white/30 blur-[0.5px]" />
        </motion.button>
      </div>

      {/* RIGHT BOTTOM BUTTON C (Oval — Cancel) */}
      <div className="absolute left-[348px] top-[196px] -translate-x-1/2 -translate-y-1/2 z-30">
        <AnimatePresence>
          {hwBtnPulse?.btn === 'C' && (
            <motion.span
              key={`adv-ripple-C-${hwBtnPulse.nonce}`}
              initial={{ scale: 0.72, opacity: 0.9 }}
              animate={{ scale: 1.5, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
              className="pointer-events-none absolute -inset-1 rounded-full border-2 border-rose-300"
            />
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          aria-label="Button C: Cancel"
          onClick={onCancel}
          whileHover={{ scale: 1.04 }}
          whileTap={{ y: 2.5, scale: 0.93 }}
          transition={{ type: 'spring', stiffness: 760, damping: 24, mass: 0.5 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 4px 0 ${c.btnShadow}, 0 6px 10px rgba(0,0,0,0.55), inset 0 2px 3px rgba(255,255,255,0.45)`,
          }}
          className="relative w-[56px] h-[34px] rounded-full border-2 cursor-pointer overflow-hidden"
          title="Button C: Cancel"
        >
          <span className="pointer-events-none absolute inset-x-2.5 top-1 h-2.5 rounded-full bg-white/30 blur-[0.5px]" />
        </motion.button>
      </div>

      {/* Bottom tiny recessed Reset pinhole */}
      <button
        type="button"
        aria-label="Reset Digimon or Hatch New Egg"
        onClick={onReset}
        title="Reset Digimon / Hatch New Egg"
        className="absolute left-[198px] bottom-[15px] -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-black/70 border border-white/25 shadow-inner z-30 cursor-pointer hover:scale-110 transition-transform"
      />
    </motion.div>
  );
};

/**
 * 2000 Bandai D-3 (Digimon Adventure 02) — photo-accurate asymmetric shell
 * tapering down to a flat chin pedestal, sculpted rubberized grip bolsters
 * with concave finger notches, curved kidney/crescent "DIGIMON LINK SYSTEM"
 * visor, charcoal D-wedge A/B buttons, concave ivory C thumb-dish with
 * embossed side triangles, and recessed orange power button.
 */
export const D3Shell: React.FC<SculptedDigiviceShellProps> = ({
  colorway: c,
  canEvolve,
  hwBtnPulse,
  lcdScreen,
  onNextMenu,
  onStartHoldB,
  onEndHoldB,
  onCancelHoldB,
  onCancel,
  onReset,
}) => {
  const bodyGradId = `d3-body-${c.id}`;
  const bodyEdgeId = `d3-body-edge-${c.id}`;
  const gripGradId = `d3-grip-${c.id}`;
  const gripLeftGradId = `d3-gripl-${c.id}`;
  const visorGradId = `d3-visor-${c.id}`;
  const visorGlossId = `d3-visorg-${c.id}`;
  const antCapGradId = `d3-antcap-${c.id}`;
  const discBowlId = `d3-discbowl-${c.id}`;
  const discRimId = `d3-discrim-${c.id}`;
  const btnAGradId = `d3-btna-${c.id}`;
  const btnBGradId = `d3-btnb-${c.id}`;
  const shadowId = `d3-softsh-${c.id}`;
  const isPressed = hwBtnPulse?.btn === 'B' || hwBtnPulse?.btn === 'RESET';
  const isDarkBody = c.id === 'd3-black';

  return (
    <motion.div
      animate={isPressed ? { y: [0, 1.5, 0], scale: [1, 0.996, 1] } : { y: 0, scale: 1 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="relative w-[360px] h-[400px] shrink-0 select-none"
    >
      {/* Sculpted Photo-Accurate Bandai D-3 Hardware SVG */}
      <svg
        viewBox="0 0 360 400"
        className="absolute inset-0 w-full h-full z-10 pointer-events-none drop-shadow-[0_22px_34px_rgba(0,0,0,0.68)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={bodyGradId} cx="42%" cy="28%" r="74%">
            <stop offset="0%" stopColor={c.shellTop} stopOpacity={c.translucent ? 0.95 : 1} />
            <stop offset="56%" stopColor={c.shellMid} stopOpacity={c.translucent ? 0.92 : 1} />
            <stop offset="100%" stopColor={c.shellBottom} stopOpacity="1" />
          </radialGradient>
          <linearGradient id={bodyEdgeId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={isDarkBody ? 0.14 : 0.65} />
            <stop offset="50%" stopColor={c.shellBorder} stopOpacity="0.35" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.32" />
          </linearGradient>
          <linearGradient id={gripGradId} x1="15%" y1="0%" x2="88%" y2="100%">
            <stop offset="0%" stopColor={c.accentLight} />
            <stop offset="32%" stopColor={c.accentHex} />
            <stop offset="80%" stopColor={c.accentDark} />
            <stop offset="100%" stopColor={c.accentDark} />
          </linearGradient>
          <linearGradient id={gripLeftGradId} x1="85%" y1="0%" x2="10%" y2="100%">
            <stop offset="0%" stopColor={c.accentLight} />
            <stop offset="38%" stopColor={c.accentHex} />
            <stop offset="85%" stopColor={c.accentDark} />
            <stop offset="100%" stopColor={c.accentDark} />
          </linearGradient>
          <radialGradient id={visorGradId} cx="35%" cy="22%" r="82%">
            <stop offset="0%" stopColor="#262930" />
            <stop offset="28%" stopColor="#0c0e12" />
            <stop offset="78%" stopColor="#040507" />
            <stop offset="100%" stopColor="#14181f" />
          </radialGradient>
          <linearGradient id={visorGlossId} x1="0%" y1="0%" x2="15%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
            <stop offset="42%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={antCapGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4c4b4e" />
            <stop offset="32%" stopColor="#232326" />
            <stop offset="78%" stopColor="#111214" />
            <stop offset="100%" stopColor="#2a2b2f" />
          </linearGradient>
          <radialGradient id={discRimId} cx="34%" cy="28%" r="72%">
            <stop offset="0%" stopColor={isDarkBody ? '#3f3f46' : '#f7f6f0'} />
            <stop offset="68%" stopColor={isDarkBody ? '#232328' : '#e4e1d7'} />
            <stop offset="100%" stopColor={isDarkBody ? '#0d0d10' : '#bbb7aa'} />
          </radialGradient>
          <radialGradient id={discBowlId} cx="62%" cy="66%" r="64%">
            <stop offset="0%" stopColor={isDarkBody ? '#45454c' : '#fcfbf7'} />
            <stop offset="56%" stopColor={isDarkBody ? '#26262c' : '#ebe8df'} />
            <stop offset="100%" stopColor={isDarkBody ? '#111115' : '#c6c2b6'} />
          </radialGradient>
          <filter id={shadowId} x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.24" />
          </filter>
        </defs>

        {/* Top crown link prong nubs (low, subtle, true to real D-3) */}
        <path
          d="M 96 42 L 101 26 C 103 20, 113 20, 116 26 L 122 39 Z"
          fill={isDarkBody ? '#27272a' : '#dedbd1'}
          stroke={c.shellBorder}
          strokeWidth="1"
          opacity="0.92"
        />
        <path
          d="M 103 34 C 105 26, 112 26, 114 34"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.2"
          opacity="0.45"
        />
        <path
          d="M 216 39 L 222 28 C 224 23, 238 24, 240 31 L 243 44 Z"
          fill={c.shellMid}
          stroke={c.shellBorder}
          strokeWidth="1"
          opacity="0.92"
        />

        {/* Top-left tapered dark matte rubber antenna cap (integrated smoothly) */}
        <g transform="rotate(-4 42 82)">
          <path
            d="M 27 104 L 32 48 C 33 41, 49 41, 51 48 L 57 104 Z"
            fill={`url(#${antCapGradId})`}
            stroke="rgba(0,0,0,0.45)"
            strokeWidth="0.9"
          />
          <path
            d="M 35 49 L 33 96"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.16"
          />
        </g>

        {/* Lower white molded antenna sleeve flowing organically into left shoulder */}
        <path
          d="M 24 166
             L 26 106
             C 27 98, 55 96, 59 102
             L 66 128
             L 48 168 Z"
          fill={`url(#${bodyGradId})`}
          stroke={c.shellBorder}
          strokeWidth="1"
        />
        <path
          d="M 32 104 L 31 156"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity={isDarkBody ? 0.1 : 0.65}
        />

        {/* Subtle two-piece rear housing rim depth (no heavy cartoon outline) */}
        <path
          d="M 164 25
             C 230 25, 286 48, 312 90
             C 334 126, 336 178, 322 228
             C 306 286, 266 338, 224 365
             L 200 374
             L 196 385
             C 194 391, 180 393, 166 393
             C 152 393, 138 391, 136 385
             L 132 374
             L 108 365
             C 68 336, 38 286, 26 226
             C 18 184, 20 144, 38 110
             C 56 76, 78 46, 114 33
             C 132 27, 148 25, 164 25 Z"
          fill={c.shellBottom}
          opacity="0.88"
        />

        {/* Main D-3 Body Shell — wide shoulders tapering cleanly to a pointed flat-tab chin */}
        <path
          d="M 164 26
             C 228 26, 282 48, 308 88
             C 330 124, 332 174, 318 224
             C 302 280, 262 332, 220 358
             C 208 366, 202 368, 196 368
             L 192 382
             C 190 387, 178 389, 166 389
             C 154 389, 142 387, 140 382
             L 136 368
             C 130 368, 124 366, 112 358
             C 72 330, 42 280, 30 222
             C 22 182, 26 144, 42 110
             C 58 76, 80 46, 116 34
             C 134 28, 148 26, 164 26 Z"
          fill={`url(#${bodyGradId})`}
          stroke={`url(#${bodyEdgeId})`}
          strokeWidth="1.8"
        />

        {/* Subtle glossy molded crown highlight across top white ABS shell */}
        <path
          d="M 102 44 C 142 28, 196 28, 240 42 C 216 52, 126 52, 102 44 Z"
          fill="#ffffff"
          opacity={isDarkBody ? 0.1 : 0.72}
        />

        {/* Bottom flat chin pedestal bevel highlight & recessed shadow line */}
        <path
          d="M 136 366 C 148 362, 184 362, 196 366 L 192 382 C 190 386, 178 388, 166 388 C 154 388, 142 386, 140 382 Z"
          fill={isDarkBody ? '#1c1c20' : '#e6e3da'}
          stroke="rgba(0,0,0,0.16)"
          strokeWidth="1.2"
        />
        <path
          d="M 142 369 L 190 369"
          stroke="#ffffff"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity={isDarkBody ? 0.12 : 0.65}
        />

        {/* Ambient occlusion seam shadow under Left & Right molded rubber grips */}
        <path
          d="M 27 166 C 42 162, 56 172, 62 186 C 72 214, 86 246, 92 276 C 98 308, 104 332, 114 352 C 102 356, 90 350, 82 338 C 72 326, 70 318, 60 306 C 52 296, 56 284, 46 272 C 38 262, 42 248, 34 236 C 26 220, 24 196, 27 166 Z"
          fill="rgba(0,0,0,0.18)"
          transform="translate(2.5, 2)"
        />
        <path
          d="M 276 52 C 316 74, 336 124, 334 182 C 332 212, 326 236, 314 252 C 306 264, 308 274, 296 290 C 284 304, 282 316, 266 332 C 254 344, 244 354, 232 354 C 222 354, 214 348, 218 338 C 234 302, 244 266, 250 228 C 256 190, 268 176, 284 166 C 296 158, 300 132, 296 108 C 292 84, 282 68, 268 58 C 268 54, 272 51, 276 52 Z"
          fill="rgba(0,0,0,0.2)"
          transform="translate(-2.5, 2)"
        />

        {/* Lower-Left Molded Rubber Grip Bolster (with 3 authentic scalloped finger notches!) */}
        <path
          d="M 27 162
             C 38 158, 52 166, 59 180
             C 70 206, 86 242, 92 274
             C 98 304, 102 330, 110 348
             C 104 356, 94 354, 86 344
             C 76 332, 74 322, 66 312
             C 62 308, 60 302, 60 296
             C 52 292, 46 282, 46 272
             C 40 264, 36 254, 38 242
             C 32 232, 27 220, 28 206
             C 24 192, 24 174, 27 162 Z"
          fill={`url(#${gripLeftGradId})`}
          stroke={c.accentDark}
          strokeWidth="1.2"
        />
        {/* Soft inner ridge bevel highlight on left rubber grip */}
        <path
          d="M 48 174 C 60 204, 76 244, 83 278 C 89 306, 93 328, 100 344"
          fill="none"
          stroke={c.accentLight}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.48"
        />

        {/* Right Full-Height Sweeping Molded Rubber Grip Bolster (with scalloped notches!) */}
        <path
          d="M 274 51
             C 314 74, 336 122, 334 180
             C 332 206, 326 226, 318 240
             C 314 248, 314 256, 308 266
             C 300 278, 300 286, 290 298
             C 280 310, 278 318, 266 332
             C 254 344, 244 352, 232 350
             C 224 348, 218 342, 222 332
             C 236 298, 244 264, 250 226
             C 256 188, 268 174, 284 162
             C 298 152, 302 128, 298 106
             C 294 84, 284 68, 270 58
             C 268 54, 270 50, 274 51 Z"
          fill={`url(#${gripGradId})`}
          stroke={c.accentDark}
          strokeWidth="1.2"
        />
        {/* Crisp inner molded chamfer highlight along right grip contour */}
        <path
          d="M 278 60 C 296 78, 308 108, 305 138 C 302 162, 286 174, 272 186 C 258 198, 250 248, 234 322"
          fill="none"
          stroke={c.accentLight}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.46"
        />

        {/* Subtle recessed outer shadow frame under glossy black visor */}
        <path
          d="M 150 40
             C 206 40, 250 54, 262 67
             C 267 73, 261 84, 246 89
             C 228 96, 222 126, 224 156
             C 226 186, 232 202, 212 211
             C 192 219, 174 221, 148 221
             C 88 221, 52 182, 52 130
             C 52 78, 92 40, 150 40 Z"
          fill="rgba(0,0,0,0.22)"
          transform="translate(0, 1.5)"
        />

        {/* Authentic Asymmetric Crescent/Kidney Glossy Black Visor */}
        <path
          d="M 150 41
             C 205 41, 248 55, 260 67
             C 265 73, 259 83, 245 88
             C 227 95, 221 125, 223 155
             C 225 184, 230 200, 211 209
             C 191 217, 173 219, 148 219
             C 89 219, 53 181, 53 130
             C 53 79, 93 41, 150 41 Z"
          fill={`url(#${visorGradId})`}
          stroke={canEvolve ? '#fde047' : 'rgba(255,255,255,0.12)'}
          strokeWidth={canEvolve ? 3 : 1.4}
        />

        {/* Soft curved acrylic glass reflection sweeping across top-left visor */}
        <path
          d="M 68 112 C 68 74, 102 48, 150 48 C 194 48, 228 58, 244 70 C 206 66, 134 68, 86 92 C 76 98, 70 105, 68 112 Z"
          fill={`url(#${visorGlossId})`}
        />

        {/* Tiny blue D3 emblem + crisp italic "DIGIMON LINK SYSTEM" text */}
        <g transform="translate(88, 59)">
          <path d="M 0 1 L 10 1 C 14 1, 16 3, 15 6 C 14 9, 11 10, 7 10 L 0 10 Z" fill={c.accentLight} opacity="0.9" />
          <path d="M 4 3.5 L 10 3.5 C 12 3.5, 12 7.5, 9 7.5 L 4 7.5" fill="none" stroke="#05080f" strokeWidth="1.4" />
        </g>
        <text
          x="166"
          y="69"
          textAnchor="middle"
          fill="#e5e7eb"
          fontSize="7.4"
          fontWeight="800"
          fontStyle="italic"
          letterSpacing="0.7"
          fontFamily="Chakra Petch, sans-serif"
          opacity="0.9"
        >
          DIGIMON LINK SYSTEM
        </text>

        {/* Sunken matte dark inner LCD frame inside the crescent visor */}
        <rect
          x="87"
          y="84"
          width="120"
          height="104"
          rx="6"
          fill="#05070a"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.4"
        />

        {/* Sculpted white pocket recessed wells cradling the charcoal A/B wedge buttons */}
        <path
          d="M 248 92 C 266 84, 286 90, 294 106 C 299 116, 294 128, 280 128 L 246 122 C 238 118, 238 98, 248 92 Z"
          fill="rgba(0,0,0,0.16)"
        />
        <path
          d="M 239 138 C 254 132, 276 138, 282 152 C 287 164, 276 180, 258 180 C 244 180, 234 170, 233 156 C 232 146, 234 141, 239 138 Z"
          fill="rgba(0,0,0,0.16)"
        />

        {/* Deep concave circular seat well framing the oversized bottom thumb disc */}
        <circle
          cx="166"
          cy="300"
          r="56"
          fill={`url(#${discRimId})`}
          stroke="rgba(0,0,0,0.22)"
          strokeWidth="1.5"
        />
      </svg>

      {/* LIVE LCD SCREEN WINDOW (Centered precisely inside sunken visor bezel) */}
      <div className="absolute left-[147px] top-[136px] -translate-x-1/2 -translate-y-1/2 w-[116px] h-[99px] z-20 rounded-[5px] overflow-hidden">
        {lcdScreen}
      </div>

      {/* RIGHT UPPER CHARCOAL PEBBLE/WEDGE BUTTON A (Select Icon) */}
      <div className="absolute left-[268px] top-[108px] -translate-x-1/2 -translate-y-1/2 z-30">
        <AnimatePresence>
          {hwBtnPulse?.btn === 'A' && (
            <motion.span
              key={`d3-ripple-A-${hwBtnPulse.nonce}`}
              initial={{ scale: 0.72, opacity: 0.85 }}
              animate={{ scale: 1.48, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="pointer-events-none absolute -inset-1 rounded-full border-2 border-amber-300"
            />
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          aria-label="Button A: Select Icon"
          onClick={onNextMenu}
          whileHover={{ scale: 1.04 }}
          whileTap={{ y: 1.8, scale: 0.94 }}
          className="relative w-[52px] h-[40px] cursor-pointer flex items-center justify-center focus:outline-none"
          title="Button A: Select Icon"
        >
          <svg viewBox="0 0 54 42" className="w-full h-full drop-shadow-[0_3px_3px_rgba(0,0,0,0.45)]">
            <defs>
              <linearGradient id={btnAGradId} x1="25%" y1="0%" x2="75%" y2="100%">
                <stop offset="0%" stopColor="#525256" />
                <stop offset="45%" stopColor={c.btnTop} />
                <stop offset="100%" stopColor={c.btnBottom} />
              </linearGradient>
            </defs>
            <path
              d="M 10 22 C 6 12, 16 4, 30 7 C 44 10, 50 20, 48 31 C 46 37, 36 37, 22 33 C 14 31, 12 27, 10 22 Z"
              fill={`url(#${btnAGradId})`}
              stroke="rgba(0,0,0,0.65)"
              strokeWidth="1.2"
            />
            <path
              d="M 15 16 C 18 9, 28 8, 38 12"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.22"
            />
          </svg>
        </motion.button>
      </div>

      {/* RIGHT LOWER CHARCOAL PEBBLE/WEDGE BUTTON B (Confirm / Hold Bond Peek) */}
      <div className="absolute left-[259px] top-[157px] -translate-x-1/2 -translate-y-1/2 z-30">
        <AnimatePresence>
          {hwBtnPulse?.btn === 'B' && (
            <motion.span
              key={`d3-ripple-B-${hwBtnPulse.nonce}`}
              initial={{ scale: 0.72, opacity: 0.85 }}
              animate={{ scale: 1.48, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
              className="pointer-events-none absolute -inset-1 rounded-full border-2 border-cyan-300"
            />
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          aria-label="Button B: Confirm"
          onPointerDown={onStartHoldB}
          onPointerUp={onEndHoldB}
          onPointerLeave={onCancelHoldB}
          onPointerCancel={onCancelHoldB}
          whileHover={{ scale: 1.04 }}
          whileTap={{ y: 1.8, scale: 0.94 }}
          className="relative w-[50px] h-[44px] cursor-pointer flex items-center justify-center focus:outline-none"
          title="Button B: Confirm (Hold for Bond peek)"
        >
          <svg viewBox="0 0 52 46" className="w-full h-full drop-shadow-[0_3px_3px_rgba(0,0,0,0.45)]">
            <defs>
              <linearGradient id={btnBGradId} x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#525256" />
                <stop offset="45%" stopColor={c.btnTop} />
                <stop offset="100%" stopColor={c.btnBottom} />
              </linearGradient>
            </defs>
            <path
              d="M 8 18 C 8 9, 19 6, 32 10 C 44 14, 48 24, 43 34 C 38 41, 25 41, 15 35 C 9 31, 8 24, 8 18 Z"
              fill={`url(#${btnBGradId})`}
              stroke="rgba(0,0,0,0.65)"
              strokeWidth="1.2"
            />
            <path
              d="M 14 14 C 19 10, 29 11, 37 16"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.22"
            />
          </svg>
        </motion.button>
      </div>

      {/* BOTTOM OVERSIZED CONCAVE IVORY THUMB-DISH (C: Cancel / Back) */}
      <div className="absolute left-[166px] top-[300px] -translate-x-1/2 -translate-y-1/2 z-30">
        <AnimatePresence>
          {hwBtnPulse?.btn === 'C' && (
            <motion.span
              key={`d3-ripple-C-${hwBtnPulse.nonce}`}
              initial={{ scale: 0.82, opacity: 0.85 }}
              animate={{ scale: 1.32, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="pointer-events-none absolute -inset-1 rounded-full border-2 border-rose-300"
            />
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          aria-label="Button C: Cancel"
          onClick={onCancel}
          whileHover={{ scale: 1.02 }}
          whileTap={{ y: 1.8, scale: 0.96 }}
          className="relative w-[100px] h-[100px] rounded-full cursor-pointer flex items-center justify-center focus:outline-none"
          title="Button C: Cancel"
        >
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)]">
            <circle
              cx="50"
              cy="50"
              r="47"
              fill={`url(#${discBowlId})`}
              stroke={isDarkBody ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.16)'}
              strokeWidth="1.2"
            />
            {/* Soft inner concave bowl depression matching the real D-3 dish */}
            <circle
              cx="50"
              cy="50"
              r="34"
              fill="none"
              stroke={isDarkBody ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.06)'}
              strokeWidth="5"
            />
            {/* Authentic embossed left & right directional triangles (◁ ▷) */}
            <polygon
              points="20,44 20,56 7,50"
              fill={isDarkBody ? '#52525b' : '#dcd8cd'}
              stroke={isDarkBody ? 'rgba(0,0,0,0.5)' : 'rgba(130,124,110,0.42)'}
              strokeWidth="0.9"
            />
            <polygon
              points="80,44 80,56 93,50"
              fill={isDarkBody ? '#52525b' : '#dcd8cd'}
              stroke={isDarkBody ? 'rgba(0,0,0,0.5)' : 'rgba(130,124,110,0.42)'}
              strokeWidth="0.9"
            />
          </svg>
        </motion.button>
      </div>

      {/* Authentic tiny recessed orange-red circular power/reset button (⏻) */}
      <motion.button
        type="button"
        aria-label="Reset Digimon or Hatch New Egg"
        onClick={onReset}
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.88 }}
        title="Reset Digimon / Hatch New Egg"
        className="absolute left-[216px] top-[232px] -translate-x-1/2 -translate-y-1/2 w-[23px] h-[23px] rounded-full bg-[#e6613e] border border-[#b94326] shadow-[0_1.5px_3px_rgba(0,0,0,0.34),inset_0_1px_1.5px_rgba(255,255,255,0.45)] flex items-center justify-center z-30 cursor-pointer"
      >
        <span className="w-[13px] h-[13px] rounded-full border-[1.4px] border-white/90 flex items-center justify-center">
          <span className="w-[1.5px] h-[6px] bg-white/90 rounded-full" />
        </span>
      </motion.button>
    </motion.div>
  );
};

/**
 * 2001 Bandai US D-Power (Digimon Tamers) — photo-accurate angular brushed-silver
 * shell with squared-off flared side wings, top woven strap & black carabiner clip,
 * thick stepped metallic circular bezel ring, tiny amber reset pin dot, and sleek
 * horizontal oval 4-way crescent/petal directional pad.
 */
export const DPowerShell: React.FC<SculptedDigiviceShellProps> = ({
  colorway: c,
  canEvolve,
  hwBtnPulse,
  lcdScreen,
  onNextMenu,
  onStartHoldB,
  onEndHoldB,
  onCancelHoldB,
  onCancel,
  onReset,
}) => {
  const bodyGradId = `dp-body-${c.id}`;
  const bodyEdgeId = `dp-body-edge-${c.id}`;
  const ringGradId = `dp-ring-${c.id}`;
  const ringInnerGradId = `dp-ring-in-${c.id}`;
  const strapGradId = `dp-strap-${c.id}`;
  const wellGradId = `dp-well-${c.id}`;
  const petalGradId = `dp-petal-${c.id}`;
  const isPressed = hwBtnPulse?.btn === 'B' || hwBtnPulse?.btn === 'RESET';
  const ledColor = c.ledHex || '#f59e0b';

  return (
    <motion.div
      animate={isPressed ? { y: [0, 1.5, 0], scale: [1, 0.996, 1] } : { y: 0, scale: 1 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="relative w-[340px] h-[420px] shrink-0 select-none"
    >
      {/* Sculpted Photo-Accurate US D-Power Hardware SVG */}
      <svg
        viewBox="0 0 340 420"
        className="absolute inset-0 w-full h-full z-10 pointer-events-none drop-shadow-[0_22px_34px_rgba(0,0,0,0.72)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bodyGradId} x1="18%" y1="10%" x2="82%" y2="92%">
            <stop offset="0%" stopColor={c.shellTop} />
            <stop offset="46%" stopColor={c.shellMid} />
            <stop offset="100%" stopColor={c.shellBottom} />
          </linearGradient>
          <linearGradient id={bodyEdgeId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
            <stop offset="50%" stopColor={c.shellBorder} stopOpacity="0.4" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.52" />
          </linearGradient>
          <linearGradient id={ringGradId} x1="14%" y1="8%" x2="86%" y2="92%">
            <stop offset="0%" stopColor={c.accentLight} />
            <stop offset="36%" stopColor={c.accentHex} />
            <stop offset="78%" stopColor={c.accentDark} />
            <stop offset="100%" stopColor={c.accentHex} />
          </linearGradient>
          <linearGradient id={ringInnerGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(0,0,0,0.52)" />
            <stop offset="50%" stopColor="rgba(0,0,0,0.1)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.28)" />
          </linearGradient>
          <linearGradient id={strapGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={c.accentDark} />
            <stop offset="28%" stopColor={c.accentHex} />
            <stop offset="72%" stopColor={c.accentLight} />
            <stop offset="100%" stopColor={c.accentDark} />
          </linearGradient>
          <radialGradient id={wellGradId} cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor="rgba(0,0,0,0.34)" />
            <stop offset="80%" stopColor="rgba(0,0,0,0.16)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.28)" />
          </radialGradient>
          <linearGradient id={petalGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={c.btnTop} />
            <stop offset="100%" stopColor={c.btnBottom} />
          </linearGradient>
        </defs>

        {/* Top molded black carabiner clip */}
        <path
          d="M 164 6
             C 178 6, 187 14, 186 28
             L 183 56
             L 157 56
             L 155 24
             C 154 12, 158 6, 164 6 Z
             M 166 15
             C 162 15, 161 19, 162 25
             L 163 48
             L 176 48
             L 178 26
             C 179 19, 174 15, 166 15 Z"
          fill="#26282e"
          fillRule="evenodd"
          stroke="#0a0c10"
          strokeWidth="1.2"
        />
        {/* Spring-gate diagonal cut highlight on carabiner */}
        <line x1="154" y1="32" x2="162" y2="30" stroke="#090b0f" strokeWidth="2.2" />
        <path d="M 166 10 C 174 10, 180 14, 180 22" fill="none" stroke="#ffffff" strokeWidth="1.4" opacity="0.26" />

        {/* Black horizontal strap buckle bar */}
        <rect
          x="138"
          y="54"
          width="64"
          height="16"
          rx="4"
          fill="#202227"
          stroke="#090b0f"
          strokeWidth="1.2"
        />
        <rect x="148" y="59" width="44" height="6" rx="2" fill="#0d0f14" />

        {/* Short flat colored woven nylon strap tab */}
        <rect
          x="148"
          y="69"
          width="44"
          height="46"
          rx="2"
          fill={`url(#${strapGradId})`}
          stroke="rgba(0,0,0,0.38)"
          strokeWidth="1"
        />
        {[77, 84, 91, 98, 105].map((y) => (
          <line
            key={`dp-weave-${y}`}
            x1="150"
            y1={y}
            x2="190"
            y2={y}
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
          />
        ))}

        {/* Rear dark rim depth shell matching exact squared-off wing silhouette */}
        <path
          d="M 134 106
             L 206 106
             L 216 122
             L 296 158
             C 305 162, 310 170, 310 180
             L 310 246
             C 310 256, 305 264, 296 270
             L 234 344
             C 220 378, 198 400, 170 400
             C 142 400, 120 378, 106 344
             L 44 270
             C 35 264, 30 256, 30 246
             L 30 180
             C 30 170, 35 162, 44 158
             L 124 122 Z"
          fill={c.shellBottom}
          opacity="0.9"
        />

        {/* Iconic US D-Power Angular Brushed-Silver Body with Squared-Off Flared Wings */}
        <path
          d="M 136 104
             L 204 104
             L 212 120
             L 293 156
             C 302 160, 306 168, 306 178
             L 306 244
             C 306 254, 302 262, 293 268
             L 231 341
             C 217 374, 196 394, 170 394
             C 144 394, 123 374, 109 341
             L 47 268
             C 38 262, 34 254, 34 244
             L 34 178
             C 34 168, 38 160, 47 156
             L 128 120 Z"
          fill={`url(#${bodyGradId})`}
          stroke={`url(#${bodyEdgeId})`}
          strokeWidth="1.8"
        />

        {/* Top squared shoulder collar tabs flanking the strap */}
        <path
          d="M 128 106 L 146 106 L 146 122 L 122 122 Z"
          fill={c.shellTop}
          opacity="0.72"
        />
        <path
          d="M 194 106 L 212 106 L 218 122 L 194 122 Z"
          fill={c.shellTop}
          opacity="0.72"
        />
        {/* Recessed horizontal slot holding the strap inside the top collar */}
        <rect x="145" y="109" width="50" height="8" rx="2" fill="rgba(0,0,0,0.42)" />

        {/* Machined inner bevel ridge echoing the squared-off wing silhouette */}
        <path
          d="M 134 128
             L 206 128
             L 285 163
             C 292 166, 295 172, 295 180
             L 295 242
             C 295 250, 292 256, 285 260
             L 223 334
             C 210 364, 192 382, 170 382
             C 148 382, 130 364, 117 334
             L 55 260
             C 48 256, 45 250, 45 242
             L 45 180
             C 45 172, 48 166, 55 163 Z"
          fill="none"
          stroke="rgba(255,255,255,0.42)"
          strokeWidth="1.6"
        />

        {/* Subtle metallic wing specular bevels on left & right squared ears */}
        <path
          d="M 40 176 L 54 170 L 54 252 L 40 244 Z"
          fill="#ffffff"
          opacity="0.32"
        />
        <path
          d="M 300 176 L 286 170 L 286 252 L 300 244 Z"
          fill="#000000"
          opacity="0.08"
        />

        {/* Outer circular molded recess separating silver body from colored ring */}
        <circle
          cx="170"
          cy="224"
          r="102"
          fill="rgba(0,0,0,0.16)"
          stroke="rgba(255,255,255,0.34)"
          strokeWidth="1.2"
        />
        <circle cx="170" cy="226" r="98" fill="rgba(0,0,0,0.28)" />

        {/* Thick Glossy Colored Metallic Ring Bezel */}
        <circle
          cx="170"
          cy="224"
          r="97"
          fill={`url(#${ringGradId})`}
          stroke={c.accentDark}
          strokeWidth="1.6"
        />

        {/* Inner stepped bevel on colored ring */}
        <circle
          cx="170"
          cy="224"
          r="89"
          fill="none"
          stroke={`url(#${ringInnerGradId})`}
          strokeWidth="4.5"
        />

        {/* Subtle glossy specular highlight along top-left arc of colored ring */}
        <path
          d="M 98 176 A 84 84 0 0 1 242 176"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.8"
          strokeLinecap="round"
          opacity="0.28"
        />

        {canEvolve && (
          <circle
            cx="170"
            cy="224"
            r="104"
            fill="none"
            stroke="#fde047"
            strokeWidth="3.5"
            className="animate-pulse"
          />
        )}

        {/* Deep Matte Black Circular Inner Dial Face */}
        <circle
          cx="170"
          cy="224"
          r="76"
          fill="#0b0e14"
          stroke={c.accentDark}
          strokeWidth="1.8"
        />
        <circle
          cx="170"
          cy="224"
          r="73.5"
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="1.2"
        />

        {/* Recessed rectangular LCD aperture strictly inside r=76 circle */}
        <rect
          x="114"
          y="178"
          width="112"
          height="92"
          rx="6"
          fill="#030509"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.4"
        />

        {/* Horizontal oval recessed bezel basin cradling the 4-way petal D-pad */}
        <ellipse
          cx="170"
          cy="348"
          rx="52"
          ry="31"
          fill={`url(#${wellGradId})`}
          stroke="rgba(0,0,0,0.18)"
          strokeWidth="1.2"
        />
      </svg>

      {/* LIVE LCD SCREEN WINDOW (Dead-center strictly inside the black dial) */}
      <div className="absolute left-[170px] top-[224px] -translate-x-1/2 -translate-y-1/2 w-[108px] h-[88px] z-20 rounded-[6px] overflow-hidden">
        {lcdScreen}
      </div>

      {/* Tiny Glowing Amber/Orange Reset Pin Dot at 7:30 o'clock */}
      <motion.button
        type="button"
        aria-label="Reset Digimon or Hatch New Egg"
        onClick={onReset}
        whileHover={{ scale: 1.2 }}
        whileTap={{ scale: 0.85 }}
        title="Reset Digimon / Hatch New Egg"
        className="absolute left-[88px] top-[286px] -translate-x-1/2 -translate-y-1/2 w-[14px] h-[14px] rounded-full bg-[#cbd5e1] border border-[#64748b] shadow-[0_1px_3px_rgba(0,0,0,0.4)] flex items-center justify-center z-30 cursor-pointer"
      >
        <span
          className="w-[8px] h-[8px] rounded-full"
          style={{
            backgroundColor: ledColor,
            boxShadow: `0 0 6px ${ledColor}`,
          }}
        />
      </motion.button>

      {/* ICONIC US D-POWER 4-WAY HORIZONTAL OVAL CRESCENT/PETAL D-PAD */}
      <div className="absolute left-[170px] top-[348px] -translate-x-1/2 -translate-y-1/2 w-[100px] h-[58px] z-30">
        {/* UP — Button A: Select Icon */}
        <motion.button
          type="button"
          aria-label="Button A: Select Icon"
          onClick={onNextMenu}
          whileHover={{ scale: 1.04 }}
          whileTap={{ y: 1.2, scale: 0.95 }}
          className="absolute left-1/2 -translate-x-1/2 top-[1px] w-[58px] h-[22px] cursor-pointer focus:outline-none"
          title="Up (A): Select Icon"
        >
          <svg viewBox="0 0 58 22" className="w-full h-full drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.35)]">
            <path
              d="M 4 14 C 12 2, 46 2, 54 14 C 46 19, 36 20, 29 20 C 22 20, 12 19, 4 14 Z"
              fill={`url(#${petalGradId})`}
              stroke={c.btnBorder}
              strokeWidth="1"
            />
            <path d="M 14 9 C 22 4, 36 4, 44 9" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.35" />
          </svg>
        </motion.button>

        {/* DOWN — Button C: Cancel / Back */}
        <motion.button
          type="button"
          aria-label="Button C: Back"
          onClick={onCancel}
          whileHover={{ scale: 1.04 }}
          whileTap={{ y: 1.2, scale: 0.95 }}
          className="absolute left-1/2 -translate-x-1/2 bottom-[1px] w-[58px] h-[22px] cursor-pointer focus:outline-none"
          title="Down (C): Cancel"
        >
          <svg viewBox="0 0 58 22" className="w-full h-full drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.35)]">
            <path
              d="M 4 8 C 12 3, 22 2, 29 2 C 36 2, 46 3, 54 8 C 46 20, 12 20, 4 8 Z"
              fill={`url(#${petalGradId})`}
              stroke={c.btnBorder}
              strokeWidth="1"
            />
            <path d="M 14 8 C 22 5, 36 5, 44 8" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.22" />
          </svg>
        </motion.button>

        {/* LEFT — Button C: Cancel */}
        <motion.button
          type="button"
          aria-label="Button C: Cancel"
          onClick={onCancel}
          whileHover={{ scale: 1.04 }}
          whileTap={{ y: 1.2, scale: 0.95 }}
          className="absolute left-[1px] top-1/2 -translate-y-1/2 w-[30px] h-[34px] cursor-pointer focus:outline-none"
          title="Left (C): Cancel"
        >
          <svg viewBox="0 0 30 34" className="w-full h-full drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.35)]">
            <path
              d="M 2 17 C 2 9, 10 3, 18 5 C 24 8, 28 12, 28 17 C 28 22, 24 26, 18 29 C 10 31, 2 25, 2 17 Z"
              fill={`url(#${petalGradId})`}
              stroke={c.btnBorder}
              strokeWidth="1"
            />
            <path d="M 8 11 C 6 14, 6 20, 8 23" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.3" />
          </svg>
        </motion.button>

        {/* RIGHT — Button B: Confirm (Hold for Bond Peek) */}
        <motion.button
          type="button"
          aria-label="Button B: Confirm"
          onPointerDown={onStartHoldB}
          onPointerUp={onEndHoldB}
          onPointerLeave={onCancelHoldB}
          onPointerCancel={onCancelHoldB}
          whileHover={{ scale: 1.04 }}
          whileTap={{ y: 1.2, scale: 0.95 }}
          className="absolute right-[1px] top-1/2 -translate-y-1/2 w-[30px] h-[34px] cursor-pointer focus:outline-none"
          title="Right (B): Confirm (Hold for Bond peek)"
        >
          <svg viewBox="0 0 30 34" className="w-full h-full drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.35)]">
            <path
              d="M 28 17 C 28 9, 20 3, 12 5 C 6 8, 2 12, 2 17 C 2 22, 6 26, 12 29 C 20 31, 28 25, 28 17 Z"
              fill={`url(#${petalGradId})`}
              stroke={c.btnBorder}
              strokeWidth="1"
            />
            <path d="M 22 11 C 24 14, 24 20, 22 23" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.28" />
          </svg>
        </motion.button>
      </div>
    </motion.div>
  );
};
