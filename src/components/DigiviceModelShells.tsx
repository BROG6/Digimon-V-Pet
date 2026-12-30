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

      {/* LIVE LCD SCREEN WINDOW (Centered inside the Digi-Code Ring) */}
      <div className="absolute left-[198px] top-[156px] -translate-x-1/2 -translate-y-1/2 w-[184px] h-[160px] z-20">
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
 * 2000 Bandai D-3 (Digimon Adventure 02) — ergonomic oval body, vertical stubby
 * black antenna, ribbed colored side grips, arched "DIGIMON LINK SYSTEM" bezel,
 * dual dark buttons on right (A/B), recessed bottom dial pad (C) & orange reset dot.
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
  const isPressed = hwBtnPulse?.btn === 'B' || hwBtnPulse?.btn === 'RESET';
  const isDarkBody = c.id === 'd3-black';

  return (
    <motion.div
      animate={isPressed ? { y: [0, 1.5, 0], scale: [1, 0.996, 1] } : { y: 0, scale: 1 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="relative w-[344px] h-[368px] shrink-0 select-none"
    >
      {/* Top-left stubby cylindrical antenna */}
      <div
        className="absolute left-[38px] top-[14px] w-[22px] h-[72px] z-0 pointer-events-none flex flex-col items-center"
        aria-hidden="true"
      >
        <div className="w-[15px] h-[34px] rounded-t-[4px] bg-gradient-to-r from-[#3f3f46] via-[#18181b] to-[#09090b] border border-black/80 shadow-md" />
        <div
          className="w-[22px] h-[40px] rounded-t-[3px] border-x-2 border-t-2"
          style={{
            background: `linear-gradient(90deg, ${c.shellTop}, ${c.shellMid}, ${c.shellBottom})`,
            borderColor: c.shellBorder,
          }}
        />
      </div>

      {/* Sculpted D-3 Egg-Tapered Chassis & Ribbed Side Grips SVG */}
      <svg
        viewBox="0 0 344 368"
        className="absolute inset-0 w-full h-full z-10 pointer-events-none drop-shadow-[0_24px_38px_rgba(0,0,0,0.82)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={gradId} cx="42%" cy="22%" r="78%">
            <stop offset="0%" stopColor={c.shellTop} stopOpacity={c.translucent ? 0.96 : 1} />
            <stop offset="56%" stopColor={c.shellMid} stopOpacity={c.translucent ? 0.94 : 1} />
            <stop offset="100%" stopColor={c.shellBottom} stopOpacity={1} />
          </radialGradient>
        </defs>

        {/* Outer D-3 tapered oval body */}
        <path
          d="M 172 18
             C 262 18, 316 74, 312 162
             C 308 258, 256 350, 172 356
             C 88 350, 36 258, 32 162
             C 28 74, 82 18, 172 18 Z"
          fill={`url(#${gradId})`}
          stroke={c.shellBorder}
          strokeWidth="4.5"
        />

        {/* Top molded twin strap lugs */}
        <rect x="116" y="10" width="14" height="16" rx="4" fill={c.shellMid} stroke={c.shellBorder} strokeWidth="2.5" />
        <rect x="214" y="10" width="14" height="16" rx="4" fill={c.shellMid} stroke={c.shellBorder} strokeWidth="2.5" />

        {/* Left signature ribbed rubber grip */}
        <path
          d="M 28 158 L 58 170 L 76 306 L 56 320 C 44 294, 32 252, 26 208 Z"
          fill={c.accentHex}
          stroke={c.accentDark}
          strokeWidth="3"
        />
        <g stroke={c.accentDark} strokeWidth="2.5" opacity="0.72">
          <line x1="30" y1="196" x2="50" y2="198" />
          <line x1="34" y1="226" x2="54" y2="228" />
          <line x1="40" y1="256" x2="60" y2="258" />
          <line x1="48" y1="286" x2="68" y2="286" />
        </g>

        {/* Right signature full-height ribbed rubber grip */}
        <path
          d="M 268 48 C 306 72, 324 114, 324 166 C 322 224, 300 282, 270 318 L 248 304 L 274 176 L 248 64 Z"
          fill={c.accentHex}
          stroke={c.accentDark}
          strokeWidth="3"
        />
        <g stroke={c.accentDark} strokeWidth="2.5" opacity="0.72">
          <line x1="296" y1="192" x2="320" y2="190" />
          <line x1="290" y1="226" x2="314" y2="224" />
          <line x1="280" y1="258" x2="304" y2="254" />
          <line x1="268" y1="286" x2="292" y2="282" />
        </g>

        {/* Glossy black arched upper screen bezel */}
        <path
          d="M 164 46
             C 226 46, 258 88, 258 144
             C 258 198, 224 226, 162 226
             C 100 226, 70 198, 70 144
             C 70 88, 102 46, 164 46 Z"
          fill="#090d16"
          stroke={canEvolve ? '#fde047' : '#1e293b'}
          strokeWidth={canEvolve ? 3.5 : 2.5}
        />

        {/* Subtle arched header badge text inside the black bezel */}
        <text
          x="164"
          y="69"
          textAnchor="middle"
          fill="#e2e8f0"
          fontSize="8"
          fontWeight="800"
          letterSpacing="0.8"
          fontFamily="Chakra Petch, sans-serif"
          opacity="0.9"
        >
          DIGIMON LINK SYSTEM
        </text>

        {/* Recessed right-arc white pocket for the 2 stacked dark buttons */}
        <path
          d="M 244 82 C 282 88, 294 120, 292 152 C 290 182, 272 204, 244 206 C 254 176, 254 114, 244 82 Z"
          fill={isDarkBody ? '#27272a' : '#f8fafc'}
          stroke={c.shellBorder}
          strokeWidth="2.5"
        />

        {/* Recessed circular bottom dial well */}
        <circle
          cx="166"
          cy="288"
          r="46"
          fill="rgba(0,0,0,0.12)"
          stroke={c.shellBorder}
          strokeWidth="2.5"
        />

        {/* Bottom molded bumper tab */}
        <rect
          x="146"
          y="336"
          width="40"
          height="20"
          rx="6"
          fill={c.shellMid}
          stroke={c.shellBorder}
          strokeWidth="2.5"
        />
      </svg>

      {/* LIVE LCD SCREEN WINDOW */}
      <div className="absolute left-[164px] top-[148px] -translate-x-1/2 -translate-y-1/2 w-[166px] h-[138px] z-20 rounded-md overflow-hidden">
        {lcdScreen}
      </div>

      {/* RIGHT UPPER DARK BUTTON A (Select Icon) */}
      <div className="absolute left-[272px] top-[116px] -translate-x-1/2 -translate-y-1/2 z-30">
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
          className="w-[34px] h-[34px] rounded-tr-[18px] rounded-tl-[8px] rounded-br-[6px] rounded-bl-[10px] border-2 cursor-pointer"
          title="Button A: Select Icon"
        />
      </div>

      {/* RIGHT LOWER DARK BUTTON B (Confirm / Hold for Bond Peek) */}
      <div className="absolute left-[272px] top-[160px] -translate-x-1/2 -translate-y-1/2 z-30">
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
          className="w-[34px] h-[34px] rounded-br-[18px] rounded-bl-[8px] rounded-tr-[6px] rounded-tl-[10px] border-2 cursor-pointer"
          title="Button B: Confirm (Hold for Bond peek)"
        />
      </div>

      {/* BOTTOM CIRCULAR DIAL PAD (C: Cancel / Back) */}
      <div className="absolute left-[166px] top-[288px] -translate-x-1/2 -translate-y-1/2 z-30">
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
            boxShadow: `0 4px 0 rgba(0,0,0,0.35), inset 0 2px 5px rgba(255,255,255,0.45)`,
          }}
          className="relative w-[78px] h-[78px] rounded-full border-2 cursor-pointer flex items-center justify-center"
          title="Button C: Cancel"
        >
          <span
            className="w-[46px] h-[46px] rounded-full border opacity-60 pointer-events-none"
            style={{
              borderColor: c.shellBorder,
              boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.28)',
            }}
          />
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
        className="absolute left-[220px] top-[234px] w-[20px] h-[20px] rounded-full bg-white border-2 border-[#ea580c] shadow-md flex items-center justify-center z-30 cursor-pointer"
      >
        <span className="w-[9px] h-[9px] rounded-full border-2 border-[#ea580c] flex items-center justify-center">
          <span className="w-[2px] h-[5px] bg-[#ea580c] -mt-1.5 rounded-full" />
        </span>
      </motion.button>
    </motion.div>
  );
};

/**
 * 2001 Bandai D-Power / D-Ark (Digimon Tamers) — metallic silver teardrop body,
 * flip-top black card-slasher slot with 3 brass sensor pins, bold colored ring bezel,
 * mini LED reset button, and 4-way rounded directional pad.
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
      className="relative w-[336px] h-[396px] shrink-0 select-none"
    >
      {/* Flip-Top Black Card-Slasher Flap & 3 Brass Sensor Pins */}
      <div
        className="absolute left-1/2 -translate-x-1/2 top-[2px] w-[108px] h-[88px] z-0 pointer-events-none flex flex-col items-center"
        aria-hidden="true"
      >
        <div className="w-[100px] h-[68px] rounded-t-[8px] rounded-b-[4px] bg-gradient-to-b from-[#3f3f46] via-[#27272a] to-[#09090b] border-2 border-[#09090b] shadow-[0_8px_16px_rgba(0,0,0,0.65)] flex flex-col justify-between p-1.5">
          <div className="flex justify-evenly items-center pt-0.5">
            <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#fde68a] to-[#b45309] border border-[#451a03]" />
            <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#fde68a] to-[#b45309] border border-[#451a03]" />
            <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#fde68a] to-[#b45309] border border-[#451a03]" />
          </div>
          <div className="h-[3px] w-full bg-black/65 rounded-full" />
        </div>
        {/* Hinge bar */}
        <div className="w-[82px] h-[22px] bg-gradient-to-b from-[#09090b] via-[#27272a] to-[#09090b] border-x-2 border-black shadow-inner" />
      </div>

      {/* Sculpted Metallic Teardrop Body & Bold Colored Ring SVG */}
      <svg
        viewBox="0 0 336 396"
        className="absolute inset-0 w-full h-full z-10 pointer-events-none drop-shadow-[0_24px_40px_rgba(0,0,0,0.82)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={bodyGradId} cx="32%" cy="28%" r="74%">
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

        {/* Top shoulder hinge lugs */}
        <path
          d="M 106 84 L 118 68 L 130 84 Z M 206 84 L 218 68 L 230 84 Z"
          fill={c.shellMid}
          stroke={c.shellBorder}
          strokeWidth="3"
        />

        {/* Metallic Teardrop Main Chassis */}
        <path
          d="M 168 82
             C 256 82, 314 134, 314 206
             C 314 252, 286 278, 258 302
             C 238 320, 224 384, 168 384
             C 112 384, 98 320, 78 302
             C 50 278, 22 252, 22 206
             C 22 134, 80 82, 168 82 Z"
          fill={`url(#${bodyGradId})`}
          stroke={c.shellBorder}
          strokeWidth="4.5"
        />

        {/* Brushed metallic side highlights */}
        <path
          d="M 46 212 C 44 156, 76 116, 118 102 C 88 128, 66 168, 68 214 C 70 248, 86 272, 102 288 C 72 272, 48 248, 46 212 Z"
          fill="#ffffff"
          opacity="0.34"
        />
        <path
          d="M 290 212 C 292 156, 260 116, 218 102 C 248 128, 270 168, 268 214 C 266 248, 250 272, 234 288 C 264 272, 288 248, 290 212 Z"
          fill="#ffffff"
          opacity="0.24"
        />

        {/* Bold colored circular ring around the round LCD bezel */}
        <circle
          cx="168"
          cy="196"
          r="102"
          fill={`url(#${ringGradId})`}
          stroke={c.accentDark}
          strokeWidth="3.5"
        />
        {canEvolve && (
          <circle
            cx="168"
            cy="196"
            r="106"
            fill="none"
            stroke="#fde047"
            strokeWidth="4"
            className="animate-pulse"
          />
        )}

        {/* Recessed black inner ring housing the LCD window */}
        <circle
          cx="168"
          cy="196"
          r="80"
          fill="#090d16"
          stroke={c.accentDark}
          strokeWidth="2.5"
        />

        {/* Bottom oval well framing the 4-way colored directional cluster */}
        <ellipse
          cx="168"
          cy="334"
          rx="58"
          ry="38"
          fill="rgba(0,0,0,0.22)"
          stroke={c.shellBorder}
          strokeWidth="2.5"
        />
      </svg>

      {/* LIVE LCD SCREEN WINDOW (Centered inside the round D-Power bezel) */}
      <div className="absolute left-[168px] top-[196px] -translate-x-1/2 -translate-y-1/2 w-[142px] h-[126px] z-20 rounded-[14px] overflow-hidden">
        {lcdScreen}
      </div>

      {/* Bottom-left mini LED indicator / Reset button */}
      <motion.button
        type="button"
        aria-label="Reset Digimon or Hatch New Egg"
        onClick={onReset}
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.88 }}
        title="Reset Digimon / Hatch New Egg"
        className="absolute left-[84px] top-[270px] w-[22px] h-[22px] rounded-full bg-[#f8fafc] border-2 border-[#64748b] shadow-md flex items-center justify-center z-30 cursor-pointer"
      >
        <span
          className="w-[10px] h-[10px] rounded-full shadow-inner"
          style={{
            backgroundColor: ledColor,
            boxShadow: `0 0 8px ${ledColor}`,
          }}
        />
      </motion.button>

      {/* 4-WAY DIRECTIONAL PAD (Top = A Select, Right = B Confirm, Bottom/Left = C Cancel) */}
      <div className="absolute left-[168px] top-[334px] -translate-x-1/2 -translate-y-1/2 w-[108px] h-[68px] z-30">
        {/* UP — Button A: Select Icon */}
        <motion.button
          type="button"
          aria-label="Button A: Select Icon"
          onClick={onNextMenu}
          whileHover={{ scale: 1.06 }}
          whileTap={{ y: 2, scale: 0.92 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 3px 0 ${c.btnShadow}, inset 0 2px 3px rgba(255,255,255,0.4)`,
          }}
          className="absolute left-1/2 -translate-x-1/2 top-[2px] w-[42px] h-[24px] rounded-t-full rounded-b-[10px] border-2 cursor-pointer"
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
          whileHover={{ scale: 1.06 }}
          whileTap={{ y: 2, scale: 0.92 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 3px 0 ${c.btnShadow}, inset 0 2px 3px rgba(255,255,255,0.4)`,
          }}
          className="absolute right-[2px] top-1/2 -translate-y-1/2 w-[34px] h-[26px] rounded-r-full rounded-l-[10px] border-2 cursor-pointer"
          title="Right (B): Confirm (Hold for Bond peek)"
        />

        {/* LEFT — Button C: Cancel */}
        <motion.button
          type="button"
          aria-label="Button C: Cancel"
          onClick={onCancel}
          whileHover={{ scale: 1.06 }}
          whileTap={{ y: 2, scale: 0.92 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 3px 0 ${c.btnShadow}, inset 0 2px 3px rgba(255,255,255,0.4)`,
          }}
          className="absolute left-[2px] top-1/2 -translate-y-1/2 w-[34px] h-[26px] rounded-l-full rounded-r-[10px] border-2 cursor-pointer"
          title="Left (C): Cancel"
        />

        {/* DOWN — Button C: Cancel */}
        <motion.button
          type="button"
          aria-label="Button C: Back"
          onClick={onCancel}
          whileHover={{ scale: 1.06 }}
          whileTap={{ y: 2, scale: 0.92 }}
          style={{
            background: `linear-gradient(180deg, ${c.btnTop}, ${c.btnBottom})`,
            borderColor: c.btnBorder,
            boxShadow: `0 3px 0 ${c.btnShadow}, inset 0 2px 3px rgba(255,255,255,0.4)`,
          }}
          className="absolute left-1/2 -translate-x-1/2 bottom-[2px] w-[42px] h-[24px] rounded-b-full rounded-t-[10px] border-2 cursor-pointer"
          title="Down (C): Cancel"
        />
      </div>
    </motion.div>
  );
};
