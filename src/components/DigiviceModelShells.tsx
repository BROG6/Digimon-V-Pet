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
 * 2000 Bandai D-3 (Digimon Adventure 02) — authentic asymmetric ergonomic shell,
 * top-left vertical antenna, bold ribbed rubber side grips, wide black arched
 * "DIGIMON LINK SYSTEM" visor with recessed rectangular LCD, twin slanted A/B
 * buttons in white side pocket, bottom circular disc pad (C), power reset dot.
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
  const gradId = `d3-body-${c.id}`;
  const gripGradId = `d3-grip-${c.id}`;
  const isPressed = hwBtnPulse?.btn === 'B' || hwBtnPulse?.btn === 'RESET';
  const isDarkBody = c.id === 'd3-black';

  return (
    <motion.div
      animate={isPressed ? { y: [0, 1.5, 0], scale: [1, 0.996, 1] } : { y: 0, scale: 1 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="relative w-[360px] h-[380px] shrink-0 select-none"
    >
      {/* Top-left chunky vertical antenna (real D-3 silhouette) */}
      <div
        className="absolute left-[44px] top-[8px] w-[28px] h-[82px] z-0 pointer-events-none flex flex-col items-center"
        aria-hidden="true"
      >
        <div className="w-[18px] h-[38px] rounded-t-[6px] bg-gradient-to-r from-[#3f3f46] via-[#18181b] to-[#09090b] border-2 border-black shadow-md flex flex-col justify-evenly px-0.5 py-1">
          <span className="h-[2px] bg-white/15 rounded-full" />
          <span className="h-[2px] bg-white/12 rounded-full" />
          <span className="h-[2px] bg-white/12 rounded-full" />
        </div>
        <div
          className="w-[28px] h-[44px] rounded-t-[5px] border-x-2 border-t-2"
          style={{
            background: `linear-gradient(90deg, ${c.shellTop}, ${c.shellMid}, ${c.shellBottom})`,
            borderColor: c.shellBorder,
          }}
        />
      </div>

      {/* Authentic Asymmetric D-3 Body, Ribbed Side Grips & Visor SVG */}
      <svg
        viewBox="0 0 360 380"
        className="absolute inset-0 w-full h-full z-10 pointer-events-none drop-shadow-[0_24px_38px_rgba(0,0,0,0.82)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={gradId} cx="38%" cy="22%" r="78%">
            <stop offset="0%" stopColor={c.shellTop} stopOpacity={c.translucent ? 0.96 : 1} />
            <stop offset="56%" stopColor={c.shellMid} stopOpacity={c.translucent ? 0.94 : 1} />
            <stop offset="100%" stopColor={c.shellBottom} stopOpacity={1} />
          </radialGradient>
          <linearGradient id={gripGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={c.accentLight} />
            <stop offset="45%" stopColor={c.accentHex} />
            <stop offset="100%" stopColor={c.accentDark} />
          </linearGradient>
        </defs>

        {/* Twin top battle-link contact tabs */}
        <rect x="114" y="18" width="16" height="16" rx="4" fill={c.shellMid} stroke={c.shellBorder} strokeWidth="2.5" />
        <rect x="224" y="18" width="16" height="16" rx="4" fill={c.shellMid} stroke={c.shellBorder} strokeWidth="2.5" />

        {/* Main chunky asymmetric ergonomic D-3 shell */}
        <path
          d="M 176 26
             C 256 26, 316 64, 330 132
             C 344 198, 334 268, 294 318
             C 264 356, 224 366, 174 366
             C 118 366, 72 350, 48 308
             C 26 270, 22 212, 28 158
             C 34 94, 48 48, 86 38
             C 114 30, 146 26, 176 26 Z"
          fill={`url(#${gradId})`}
          stroke={c.shellBorder}
          strokeWidth="4.5"
        />

        {/* Lower-left molded colored rubber grip with deep horizontal ribs */}
        <path
          d="M 27 170
             L 56 178
             C 62 232, 74 282, 92 330
             L 68 336
             C 42 308, 26 254, 24 202 Z"
          fill={`url(#${gripGradId})`}
          stroke={c.accentDark}
          strokeWidth="3"
        />
        <g stroke={c.accentDark} strokeWidth="3" strokeLinecap="round" opacity="0.72">
          <line x1="27" y1="204" x2="54" y2="208" />
          <line x1="30" y1="234" x2="58" y2="238" />
          <line x1="36" y1="264" x2="66" y2="266" />
          <line x1="46" y1="294" x2="76" y2="294" />
        </g>

        {/* Right full-height bulbous colored rubber grip with diagonal ribs */}
        <path
          d="M 274 44
             C 314 66, 336 112, 338 172
             C 340 236, 320 296, 284 334
             L 256 320
             C 278 278, 288 228, 288 178
             C 288 122, 276 82, 256 58 Z"
          fill={`url(#${gripGradId})`}
          stroke={c.accentDark}
          strokeWidth="3"
        />
        <g stroke={c.accentDark} strokeWidth="3" strokeLinecap="round" opacity="0.72">
          <line x1="296" y1="100" x2="322" y2="92" />
          <line x1="302" y1="138" x2="332" y2="130" />
          <line x1="304" y1="178" x2="334" y2="172" />
          <line x1="298" y1="218" x2="328" y2="214" />
          <line x1="288" y1="256" x2="318" y2="254" />
          <line x1="274" y1="292" x2="302" y2="292" />
        </g>

        {/* Glossy white/dark curved front faceplate seam */}
        <path
          d="M 68 56 C 122 36, 212 36, 256 60 C 280 96, 288 148, 284 210 C 280 264, 260 318, 224 344 C 176 356, 122 350, 92 324 C 68 276, 56 218, 56 154 C 56 108, 60 72, 68 56 Z"
          fill="none"
          stroke={isDarkBody ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.14)'}
          strokeWidth="2"
        />

        {/* Upper-left tiny speaker dot matrix */}
        <g fill={c.shellBorder} opacity="0.55">
          <circle cx="52" cy="112" r="2.2" />
          <circle cx="60" cy="118" r="2.2" />
          <circle cx="52" cy="126" r="2.2" />
          <circle cx="60" cy="132" r="2.2" />
          <circle cx="52" cy="140" r="2.2" />
        </g>

        {/* Wide glossy black arched "DIGIMON LINK SYSTEM" visor */}
        <path
          d="M 166 52
             C 226 52, 266 78, 266 138
             C 266 196, 240 226, 166 226
             C 94 226, 68 196, 68 138
             C 68 78, 108 52, 166 52 Z"
          fill="#090d16"
          stroke={canEvolve ? '#fde047' : '#334155'}
          strokeWidth={canEvolve ? 3.5 : 2.5}
        />

        {/* Curved glossy top visor highlight */}
        <path
          d="M 86 96 C 110 64, 222 64, 246 96 C 216 80, 118 80, 86 96 Z"
          fill="#ffffff"
          opacity="0.09"
        />

        {/* Crisp embossed header lettering inside the black visor */}
        <text
          x="166"
          y="78"
          textAnchor="middle"
          fill="#e2e8f0"
          fontSize="8.2"
          fontWeight="800"
          letterSpacing="0.85"
          fontFamily="Chakra Petch, sans-serif"
          opacity="0.92"
        >
          DIGIMON LINK SYSTEM
        </text>

        {/* Recessed inner rectangular LCD aperture well (strictly inside visor) */}
        <rect
          x="90"
          y="90"
          width="152"
          height="124"
          rx="10"
          fill="#04070d"
          stroke="#1e293b"
          strokeWidth="2"
        />

        {/* Recessed right-arc pocket cradling the twin slanted A/B buttons */}
        <path
          d="M 250 88
             C 292 92, 304 122, 302 154
             C 300 184, 286 208, 250 212
             C 262 182, 262 120, 250 88 Z"
          fill={isDarkBody ? '#27272a' : '#f8fafc'}
          stroke={c.shellBorder}
          strokeWidth="2.5"
        />

        {/* Bottom circular recessed dish framing the iconic white D-3 disc */}
        <circle
          cx="166"
          cy="294"
          r="50"
          fill="rgba(0,0,0,0.12)"
          stroke={c.shellBorder}
          strokeWidth="2.5"
        />

        {/* Subtle bottom lanyard bumper */}
        <rect
          x="146"
          y="350"
          width="40"
          height="18"
          rx="6"
          fill={c.shellMid}
          stroke={c.shellBorder}
          strokeWidth="2.5"
        />
      </svg>

      {/* LIVE LCD SCREEN WINDOW (Centered cleanly inside the black visor recess) */}
      <div className="absolute left-[166px] top-[152px] -translate-x-1/2 -translate-y-1/2 w-[144px] h-[118px] z-20 rounded-[8px] overflow-hidden">
        {lcdScreen}
      </div>

      {/* RIGHT UPPER SLANTED BUTTON A (Select Icon) */}
      <div className="absolute left-[280px] top-[125px] -translate-x-1/2 -translate-y-1/2 z-30">
        <AnimatePresence>
          {hwBtnPulse?.btn === 'A' && (
            <motion.span
              key={`d3-ripple-A-${hwBtnPulse.nonce}`}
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
          whileTap={{ y: 2, scale: 0.93 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 3px 0 ${c.btnShadow}, 0 5px 8px rgba(0,0,0,0.45)`,
          }}
          className="w-[34px] h-[36px] -rotate-[8deg] rounded-tr-[18px] rounded-tl-[8px] rounded-br-[6px] rounded-bl-[10px] border-2 cursor-pointer"
          title="Button A: Select Icon"
        />
      </div>

      {/* RIGHT LOWER SLANTED BUTTON B (Confirm / Hold for Bond Peek) */}
      <div className="absolute left-[280px] top-[172px] -translate-x-1/2 -translate-y-1/2 z-30">
        <AnimatePresence>
          {hwBtnPulse?.btn === 'B' && (
            <motion.span
              key={`d3-ripple-B-${hwBtnPulse.nonce}`}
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
          whileTap={{ y: 2, scale: 0.93 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 3px 0 ${c.btnShadow}, 0 5px 8px rgba(0,0,0,0.45)`,
          }}
          className="w-[34px] h-[36px] rotate-[8deg] rounded-br-[18px] rounded-bl-[8px] rounded-tr-[6px] rounded-tl-[10px] border-2 cursor-pointer"
          title="Button B: Confirm (Hold for Bond peek)"
        />
      </div>

      {/* BOTTOM OVERSIZED CIRCULAR DIAL DISC (C: Cancel / Back) */}
      <div className="absolute left-[166px] top-[294px] -translate-x-1/2 -translate-y-1/2 z-30">
        <AnimatePresence>
          {hwBtnPulse?.btn === 'C' && (
            <motion.span
              key={`d3-ripple-C-${hwBtnPulse.nonce}`}
              initial={{ scale: 0.78, opacity: 0.9 }}
              animate={{ scale: 1.38, opacity: 0 }}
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
          whileHover={{ scale: 1.03 }}
          whileTap={{ y: 2, scale: 0.94 }}
          style={{
            background: isDarkBody
              ? 'radial-gradient(circle at 38% 30%, #3f3f46, #18181b 70%)'
              : 'radial-gradient(circle at 38% 30%, #ffffff, #cbd5e1 85%)',
            borderColor: c.shellBorder,
            boxShadow: `0 4px 0 rgba(0,0,0,0.35), inset 0 2px 6px rgba(255,255,255,0.5)`,
          }}
          className="relative w-[84px] h-[84px] rounded-full border-2 cursor-pointer flex items-center justify-center"
          title="Button C: Cancel"
        >
          <span
            className="w-[50px] h-[50px] rounded-full border opacity-65 pointer-events-none"
            style={{
              borderColor: c.shellBorder,
              boxShadow: 'inset 0 2px 7px rgba(0,0,0,0.28)',
            }}
          />
          {/* Subtle cardinal indentation marks */}
          <span className="absolute top-1.5 w-2 h-0.5 rounded-full bg-black/25 pointer-events-none" />
          <span className="absolute bottom-1.5 w-2 h-0.5 rounded-full bg-black/25 pointer-events-none" />
          <span className="absolute left-1.5 h-2 w-0.5 rounded-full bg-black/25 pointer-events-none" />
          <span className="absolute right-1.5 h-2 w-0.5 rounded-full bg-black/25 pointer-events-none" />
        </motion.button>
      </div>

      {/* Iconic small orange-red circular power/reset button */}
      <motion.button
        type="button"
        aria-label="Reset Digimon or Hatch New Egg"
        onClick={onReset}
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.88 }}
        title="Reset Digimon / Hatch New Egg"
        className="absolute left-[226px] top-[236px] w-[22px] h-[22px] rounded-full bg-white border-2 border-[#ea580c] shadow-md flex items-center justify-center z-30 cursor-pointer"
      >
        <span className="w-[10px] h-[10px] rounded-full border-2 border-[#ea580c] flex items-center justify-center">
          <span className="w-[2px] h-[5px] bg-[#ea580c] -mt-1.5 rounded-full" />
        </span>
      </motion.button>
    </motion.div>
  );
};

/**
 * 2001 Bandai D-Power / D-Ark (Digimon Tamers) — sleek metallic pear/teardrop
 * body, low-profile horizontal curved black card-slasher slot with 3 brass pins,
 * thick beveled colored circular ring with deeply recessed rectangular LCD,
 * glowing mini LED reset button, and cohesive 4-way rounded cross pad.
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
  const ringGradId = `dp-ring-${c.id}`;
  const isPressed = hwBtnPulse?.btn === 'B' || hwBtnPulse?.btn === 'RESET';
  const ledColor = c.ledHex || '#ef4444';

  return (
    <motion.div
      animate={isPressed ? { y: [0, 1.5, 0], scale: [1, 0.996, 1] } : { y: 0, scale: 1 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="relative w-[340px] h-[396px] shrink-0 select-none"
    >
      {/* Sleek Low-Profile Curved Black Card-Slasher Hood & 3 Brass Pins */}
      <div
        className="absolute left-1/2 -translate-x-1/2 top-[22px] w-[148px] h-[64px] z-0 pointer-events-none flex flex-col items-center justify-end"
        aria-hidden="true"
      >
        <div className="w-[136px] h-[52px] rounded-t-[26px] rounded-b-[6px] bg-gradient-to-b from-[#3f3f46] via-[#1f2937] to-[#09090b] border-2 border-[#09090b] shadow-[0_6px_14px_rgba(0,0,0,0.65)] flex flex-col justify-between px-4 pt-2 pb-1.5">
          <div className="flex justify-evenly items-center">
            <span className="w-3 h-3 rounded-full bg-gradient-to-br from-[#fef08a] to-[#b45309] border border-[#451a03] shadow-inner" />
            <span className="w-3 h-3 rounded-full bg-gradient-to-br from-[#fef08a] to-[#b45309] border border-[#451a03] shadow-inner" />
            <span className="w-3 h-3 rounded-full bg-gradient-to-br from-[#fef08a] to-[#b45309] border border-[#451a03] shadow-inner" />
          </div>
          {/* Recessed horizontal card-slash channel slit */}
          <div className="h-[4px] w-full bg-black/80 rounded-full border-t border-white/10" />
        </div>
      </div>

      {/* Sculpted Metallic Pear/Teardrop Chassis & Beveled Colored Ring SVG */}
      <svg
        viewBox="0 0 340 396"
        className="absolute inset-0 w-full h-full z-10 pointer-events-none drop-shadow-[0_24px_40px_rgba(0,0,0,0.82)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={bodyGradId} cx="34%" cy="28%" r="76%">
            <stop offset="0%" stopColor={c.shellTop} />
            <stop offset="56%" stopColor={c.shellMid} />
            <stop offset="100%" stopColor={c.shellBottom} />
          </radialGradient>
          <linearGradient id={ringGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={c.accentLight} />
            <stop offset="48%" stopColor={c.accentHex} />
            <stop offset="100%" stopColor={c.accentDark} />
          </linearGradient>
        </defs>

        {/* Shoulder hinge brackets framing the card-slasher slot */}
        <path
          d="M 88 86 C 92 64, 106 58, 118 70 L 122 86 Z M 252 86 C 248 64, 234 58, 222 70 L 218 86 Z"
          fill={c.shellMid}
          stroke={c.shellBorder}
          strokeWidth="3"
        />

        {/* Authentic sleek D-Power pear/teardrop metallic shell */}
        <path
          d="M 170 78
             C 262 78, 318 130, 318 202
             C 318 250, 290 278, 260 302
             C 242 318, 236 382, 170 384
             C 104 382, 98 318, 80 302
             C 50 278, 22 250, 22 202
             C 22 130, 78 78, 170 78 Z"
          fill={`url(#${bodyGradId})`}
          stroke={c.shellBorder}
          strokeWidth="4.5"
        />

        {/* Brushed metallic curved side contour highlights */}
        <path
          d="M 42 206 C 40 150, 74 110, 116 96 C 86 124, 62 164, 64 210 C 66 244, 82 268, 98 286 C 68 270, 44 244, 42 206 Z"
          fill="#ffffff"
          opacity="0.36"
        />
        <path
          d="M 298 206 C 300 150, 266 110, 224 96 C 254 124, 278 164, 276 210 C 274 244, 258 268, 242 286 C 272 270, 296 244, 298 206 Z"
          fill="#ffffff"
          opacity="0.24"
        />

        {/* Outer metallic bevel flange */}
        <circle
          cx="170"
          cy="200"
          r="110"
          fill="rgba(0,0,0,0.18)"
          stroke={c.shellBorder}
          strokeWidth="2.5"
        />

        {/* Bold thick colored circular ring bezel */}
        <circle
          cx="170"
          cy="200"
          r="105"
          fill={`url(#${ringGradId})`}
          stroke={c.accentDark}
          strokeWidth="3.5"
        />

        {/* Glossy arc reflection along top of colored ring */}
        <path
          d="M 94 148 A 92 92 0 0 1 246 148"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.26"
        />

        {/* Subtle technical tick marks around the colored ring */}
        <g stroke="#ffffff" strokeWidth="2" opacity="0.35">
          {[0, 90, 180, 270].map((deg) => (
            <line
              key={`dp-tick-${deg}`}
              x1="170"
              y1="99"
              x2="170"
              y2="108"
              transform={`rotate(${deg} 170 200)`}
            />
          ))}
        </g>

        {canEvolve && (
          <circle
            cx="170"
            cy="200"
            r="112"
            fill="none"
            stroke="#fde047"
            strokeWidth="4"
            className="animate-pulse"
          />
        )}

        {/* Recessed circular black inner dial face */}
        <circle
          cx="170"
          cy="200"
          r="84"
          fill="#090d16"
          stroke={c.accentDark}
          strokeWidth="3"
        />

        {/* Crisp rectangular inner LCD aperture recess (strictly inside r=84 circle!) */}
        <rect
          x="105"
          y="146"
          width="130"
          height="108"
          rx="11"
          fill="#04070d"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="2"
        />

        {/* Lower-right molded 3-slot speaker vent */}
        <g stroke={c.shellBorder} strokeWidth="2.5" strokeLinecap="round" opacity="0.45">
          <line x1="252" y1="274" x2="264" y2="266" />
          <line x1="258" y1="282" x2="270" y2="274" />
          <line x1="264" y1="290" x2="276" y2="282" />
        </g>

        {/* Bottom sunken oval collar framing the unified 4-way directional cross */}
        <ellipse
          cx="170"
          cy="334"
          rx="58"
          ry="37"
          fill="rgba(0,0,0,0.28)"
          stroke={c.shellBorder}
          strokeWidth="2.5"
        />
      </svg>

      {/* LIVE LCD SCREEN WINDOW (Centered strictly inside the circular D-Power ring) */}
      <div className="absolute left-[170px] top-[200px] -translate-x-1/2 -translate-y-1/2 w-[124px] h-[102px] z-20 rounded-[9px] overflow-hidden">
        {lcdScreen}
      </div>

      {/* Bottom-left glowing mini LED indicator / Reset button */}
      <motion.button
        type="button"
        aria-label="Reset Digimon or Hatch New Egg"
        onClick={onReset}
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.88 }}
        title="Reset Digimon / Hatch New Egg"
        className="absolute left-[76px] top-[274px] w-[22px] h-[22px] rounded-full bg-[#f8fafc] border-2 border-[#64748b] shadow-md flex items-center justify-center z-30 cursor-pointer"
      >
        <span
          className="w-[10px] h-[10px] rounded-full shadow-inner"
          style={{
            backgroundColor: ledColor,
            boxShadow: `0 0 8px ${ledColor}`,
          }}
        />
      </motion.button>

      {/* UNIFIED 4-WAY DIRECTIONAL CROSS PAD (Up=A, Right=B, Left/Down=C) */}
      <div className="absolute left-[170px] top-[334px] -translate-x-1/2 -translate-y-1/2 w-[98px] h-[64px] z-30">
        {/* Backing plate tying the 4-way petals together cleanly */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[48px] h-[36px] rounded-[12px] pointer-events-none"
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            border: `2px solid ${c.btnBorder}`,
          }}
        />

        {/* UP — Button A: Select Icon */}
        <motion.button
          type="button"
          aria-label="Button A: Select Icon"
          onClick={onNextMenu}
          whileHover={{ scale: 1.05 }}
          whileTap={{ y: 1.5, scale: 0.94 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 2.5px 0 ${c.btnShadow}, inset 0 2px 3px rgba(255,255,255,0.38)`,
          }}
          className="absolute left-1/2 -translate-x-1/2 top-[2px] w-[36px] h-[25px] rounded-t-full rounded-b-[8px] border-2 cursor-pointer"
          title="Up (A): Select Icon"
        />

        {/* RIGHT — Button B: Confirm (Hold for Bond Peek) */}
        <motion.button
          type="button"
          aria-label="Button B: Confirm"
          onPointerDown={onStartHoldB}
          onPointerUp={onEndHoldB}
          onPointerLeave={onCancelHoldB}
          onPointerCancel={onCancelHoldB}
          whileHover={{ scale: 1.05 }}
          whileTap={{ y: 1.5, scale: 0.94 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 2.5px 0 ${c.btnShadow}, inset 0 2px 3px rgba(255,255,255,0.38)`,
          }}
          className="absolute right-[4px] top-1/2 -translate-y-1/2 w-[34px] h-[24px] rounded-r-full rounded-l-[8px] border-2 cursor-pointer"
          title="Right (B): Confirm (Hold for Bond peek)"
        />

        {/* LEFT — Button C: Cancel */}
        <motion.button
          type="button"
          aria-label="Button C: Cancel"
          onClick={onCancel}
          whileHover={{ scale: 1.05 }}
          whileTap={{ y: 1.5, scale: 0.94 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 2.5px 0 ${c.btnShadow}, inset 0 2px 3px rgba(255,255,255,0.38)`,
          }}
          className="absolute left-[4px] top-1/2 -translate-y-1/2 w-[34px] h-[24px] rounded-l-full rounded-r-[8px] border-2 cursor-pointer"
          title="Left (C): Cancel"
        />

        {/* DOWN — Button C: Cancel */}
        <motion.button
          type="button"
          aria-label="Button C: Back"
          onClick={onCancel}
          whileHover={{ scale: 1.05 }}
          whileTap={{ y: 1.5, scale: 0.94 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 2.5px 0 ${c.btnShadow}, inset 0 2px 3px rgba(255,255,255,0.38)`,
          }}
          className="absolute left-1/2 -translate-x-1/2 bottom-[2px] w-[36px] h-[25px] rounded-b-full rounded-t-[8px] border-2 cursor-pointer"
          title="Down (C): Cancel"
        />

        {/* Center thumb-dimple hub unifying the cross pad */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[18px] h-[14px] rounded-full bg-black/25 border border-black/35 shadow-inner pointer-events-none"
        />
      </div>
    </motion.div>
  );
};
