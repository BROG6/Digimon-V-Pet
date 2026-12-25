import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { TrainingStatKey } from '../types/digimon';
import { PixelGymFloor } from './PixelGymProps';

const PIXEL_STYLE: React.CSSProperties = { imageRendering: 'pixelated' };

/**
 * Full-bleed Indoor / Outdoor Digi-Gym backdrop from uploaded training room backgrounds.
 */
export const TrainingRoomBackdrop: React.FC<{ statKey: TrainingStatKey }> = ({ statKey }) => {
  const isOutdoor = statKey === 'hp' || statKey === 'mp';
  const src = isOutdoor
    ? '/assets/backgrounds/training/gym-outdoor.webp'
    : '/assets/backgrounds/training/gym-indoor.webp';

  return (
    <>
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-bottom pointer-events-none select-none"
      />
      {/* Subtle top + bottom vignette for crisp HUD & sprite readability */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isOutdoor
            ? 'linear-gradient(180deg, rgba(2,6,23,0.48) 0%, rgba(2,6,23,0.08) 42%, rgba(2,6,23,0.34) 100%)'
            : 'linear-gradient(180deg, rgba(2,6,23,0.40) 0%, rgba(2,6,23,0.04) 48%, rgba(2,6,23,0.12) 100%)',
        }}
      />
    </>
  );
};

/**
 * 1. HP STATION: Heavy Boulder + Impact Dust from Traning_Out_Rock.png
 */
export const SpriteBoulderProp: React.FC<{
  cracked?: boolean;
  isExecuting?: boolean;
  hitNonce?: number;
}> = ({ cracked = false, isExecuting = false, hitNonce = 0 }) => (
  <div className="relative inline-flex items-end justify-center select-none pointer-events-none">
    <img
      src="/assets/training/boulder.png"
      alt="Heavy Training Boulder"
      className="w-28 h-auto drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]"
      style={PIXEL_STYLE}
    />
    {isExecuting && (
      <motion.img
        key={`boulder-dust-${hitNonce}`}
        src="/assets/training/boulder-dust.png"
        alt=""
        initial={{ opacity: 0.95, x: -6, scale: 0.75 }}
        animate={{ opacity: [0.95, 0.8, 0], x: 14, scale: [0.85, 1.15, 1.25] }}
        transition={{ duration: 0.55 }}
        className="absolute -left-6 bottom-0 w-20 h-auto pointer-events-none z-20"
        style={PIXEL_STYLE}
      />
    )}
    {cracked && (
      <motion.img
        key={`boulder-star-${hitNonce}`}
        src="/assets/training/impact-star.png"
        alt=""
        initial={{ opacity: 1, scale: 0.5 }}
        animate={{ opacity: [1, 1, 0], scale: [0.75, 1.15, 1.3] }}
        transition={{ duration: 0.36 }}
        className="absolute -left-5 top-5 w-12 h-auto pointer-events-none z-30"
        style={PIXEL_STYLE}
      />
    )}
  </div>
);

/**
 * 2. MP STATION: Waterfall Cliff, Flowing Stream, Pool & 6-Frame Splash Spray
 *    from Traning_Out_Falls_Back / Front & Fx_Traning_Falls_Water
 */
const PIXEL_STREAM_STREAKS = [
  { x: 0, w: 2, yOffset: 0, len: 5, color: '#e8fbff' },
  { x: 3, w: 1, yOffset: 4, len: 4, color: '#8ef4ff' },
  { x: 5, w: 2, yOffset: 7, len: 6, color: '#e8fbff' },
  { x: 8, w: 1, yOffset: 2, len: 4, color: '#1a92c9' },
  { x: 10, w: 2, yOffset: 5, len: 5, color: '#8ef4ff' },
];

const renderPixelStreakColumn = (
  xStart: number,
  yTop: number,
  yBottom: number,
  width: number,
  frame: number,
  phaseOffset = 0,
  keyPrefix = 'col'
) => {
  const height = yBottom - yTop;
  const period = 12;
  const shift = ((frame * 3 + phaseOffset) % period);
  const rects: React.ReactNode[] = [];
  for (let i = 0; i < PIXEL_STREAM_STREAKS.length; i++) {
    const s = PIXEL_STREAM_STREAKS[i];
    if (s.x >= width) continue;
    const w = Math.min(s.w, width - s.x);
    for (let y = yTop - period; y < yBottom; y += period) {
      const py = y + ((s.yOffset + shift) % period);
      const clippedTop = Math.max(yTop, py);
      const clippedBot = Math.min(yBottom, py + s.len);
      if (clippedBot > clippedTop) {
        rects.push(
          <rect
            key={`${keyPrefix}-${i}-${y}`}
            x={xStart + s.x}
            y={clippedTop}
            width={w}
            height={clippedBot - clippedTop}
            fill={s.color}
          />
        );
      }
    }
  }
  return (
    <g>
      <rect x={xStart} y={yTop} width={width} height={height} fill="#2dcbf0" />
      {/* Dark pixel edge outlines grounding the stream against rock */}
      <rect x={xStart} y={yTop} width={1} height={height} fill="#145b8f" />
      <rect x={xStart + width - 1} y={yTop} width={1} height={height} fill="#145b8f" />
      {rects}
    </g>
  );
};

// Stepped pixel oval clipping polygon (180x28 coordinate space)
const POND_CLIP_PATH = (
  <>
    <rect x="24" y="2" width="132" height="2" />
    <rect x="14" y="4" width="152" height="2" />
    <rect x="8" y="6" width="164" height="2" />
    <rect x="4" y="8" width="172" height="3" />
    <rect x="2" y="11" width="176" height="6" />
    <rect x="4" y="17" width="172" height="3" />
    <rect x="8" y="20" width="164" height="2" />
    <rect x="14" y="22" width="152" height="2" />
    <rect x="24" y="24" width="132" height="2" />
  </>
);

const PIXEL_FRONT_LIP_SVG = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='6' shape-rendering='crispEdges'>` +
    `<rect x='0' y='0' width='64' height='1' fill='#281b12'/>` +
    `<rect x='0' y='1' width='64' height='1' fill='#6d523a'/>` +
    `<rect x='4' y='1' width='8' height='1' fill='#856649'/>` +
    `<rect x='26' y='1' width='11' height='1' fill='#856649'/>` +
    `<rect x='48' y='1' width='7' height='1' fill='#856649'/>` +
    `<rect x='0' y='2' width='64' height='2' fill='#463324'/>` +
    `<rect x='14' y='3' width='3' height='1' fill='#332419'/>` +
    `<rect x='41' y='2' width='2' height='1' fill='#5a4330'/>` +
    `<rect x='0' y='4' width='64' height='2' fill='#281b12'/>` +
  `</svg>`
);

export const SpriteWaterfallBackdrop: React.FC<{ isExecuting: boolean }> = ({ isExecuting }) => {
  const [sprayFrame, setSprayFrame] = useState(0);
  const [waterFrame, setWaterFrame] = useState(0);

  useEffect(() => {
    const ms = isExecuting ? 85 : 165;
    const id = window.setInterval(() => {
      setSprayFrame((f) => (f + 1) % 6);
      setWaterFrame((f) => (f + 1) % 4);
    }, ms);
    return () => window.clearInterval(id);
  }, [isExecuting]);

  const col = sprayFrame % 3;
  const row = Math.floor(sprayFrame / 3);
  const foamBob = waterFrame % 2;

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-[4]">
      {/* Scaled-up HD Pixel Mountain Rock + Ridge-Aligned Stepped Pixel Waterfall */}
      <div className="absolute bottom-[20px] left-1/2 -translate-x-1/2 w-[540px] sm:w-[680px] h-[196px] sm:h-[206px]">
        <img
          src="/assets/training/waterfall-cliff.png"
          alt=""
          className="absolute inset-0 w-full h-full object-fill drop-shadow-[0_4px_0_rgba(20,14,22,0.55)]"
          style={PIXEL_STYLE}
        />

        {/* Crisp HD Pixel Waterfall Overlay aligned directly to waterfall-cliff.png (310x86) */}
        <svg
          viewBox="0 0 310 86"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          className="absolute inset-0 w-full h-full pointer-events-none z-[4]"
          style={PIXEL_STYLE}
          aria-hidden="true"
        >
          {/* 1) Wet-rock recessed pixel shadow hugging the cliff ledges behind streams */}
          <g fill="#2b2139" opacity="0.52">
            <rect x="130" y="16" width="19" height="19" />
            <rect x="110" y="38" width="12" height="48" />
            <rect x="128" y="34" width="38" height="52" />
            <rect x="172" y="35" width="15" height="51" />
          </g>

          {/* 2) Upper Saddle Notch Cascade beside the main peak */}
          <rect x="133" y="14" width="12" height="3" fill="#145b8f" />
          <rect x="134" y="15" width="10" height="2" fill="#e8fbff" />
          {renderPixelStreakColumn(133, 16, 26, 11, waterFrame, 1, 'sad-hi')}
          {renderPixelStreakColumn(131, 25, 36, 16, waterFrame, 3, 'sad-lo')}
          {/* Saddle step-down foam collar */}
          <rect x="130" y={24 + foamBob} width="18" height="2" fill="#8ef4ff" />
          <rect x="132" y={24 + foamBob} width="14" height="1" fill="#f0fdff" />

          {/* 3) Bright Sandstone Terrace Spillway connecting saddle to front chutes */}
          <rect x="113" y="37" width="72" height="3" fill="#176a9e" />
          <rect x="124" y="35" width="52" height="4" fill="#2dcbf0" />
          <rect x="128" y={34 + foamBob} width="38" height="2" fill="#e8fbff" />
          <rect x="126" y={36 + foamBob} width="10" height="2" fill="#8ef4ff" />
          <rect x="158" y={36 + foamBob} width="14" height="2" fill="#8ef4ff" />

          {/* 4) Left Ridge Crack Spillover Ribbon */}
          {renderPixelStreakColumn(112, 39, 86, 8, waterFrame, 2, 'left')}
          <rect x="111" y={38 + foamBob} width="10" height="2" fill="#e8fbff" />
          <rect x="112" y={40 + foamBob} width="8" height="1" fill="#8ef4ff" />

          {/* 5) Main Jagged Central Terrace Cascade (splits around wet dark rock knob) */}
          {renderPixelStreakColumn(131, 36, 86, 12, waterFrame, 0, 'mid-l')}
          {renderPixelStreakColumn(143, 38, 86, 11, waterFrame, 2, 'mid-c')}
          {renderPixelStreakColumn(154, 37, 86, 10, waterFrame, 1, 'mid-r')}

          {/* Protruding wet boulder knob dividing the main fall mid-stream */}
          <rect x="146" y="54" width="6" height="7" fill="#3b2d3d" />
          <rect x="147" y="55" width="4" height="5" fill="#6c516a" />
          <rect x="147" y="55" width="3" height="2" fill="#917478" />
          <rect x="145" y={53 + foamBob} width="8" height="2" fill="#e8fbff" />
          <rect x="146" y={55 + foamBob} width="1" height="5" fill="#8ef4ff" />
          <rect x="151" y={55 + foamBob} width="1" height="5" fill="#8ef4ff" />

          {/* Stepped main terrace lip foam blocks */}
          <rect x="130" y={36 + foamBob} width="9" height="2" fill="#f0fdff" />
          <rect x="140" y={37 + foamBob} width="13" height="2" fill="#f0fdff" />
          <rect x="154" y={36 + foamBob} width="11" height="2" fill="#f0fdff" />
          <rect x="132" y={38 + foamBob} width="31" height="1" fill="#8ef4ff" />

          {/* 6) Right Ridge Shoulder Spillover Ribbon */}
          {renderPixelStreakColumn(174, 36, 86, 10, waterFrame, 3, 'right')}
          <rect x="173" y={35 + foamBob} width="12" height="2" fill="#e8fbff" />
          <rect x="174" y={37 + foamBob} width="10" height="1" fill="#8ef4ff" />

          {/* 7) Crisp Pixel Splash Foam & Bouncing Spray Pixels at the Waterline */}
          <g fill="#f0fdff">
            <rect x={110 + (waterFrame % 2)} y={82 - foamBob} width="12" height="3" />
            <rect x={128 - (waterFrame % 2)} y={81 - foamBob} width="39" height="4" />
            <rect x={172 + (waterFrame % 2)} y={82 - foamBob} width="14" height="3" />
          </g>
          <g fill="#8ef4ff">
            <rect x="108" y="84" width="16" height="2" />
            <rect x="126" y="84" width="43" height="2" />
            <rect x="170" y="84" width="18" height="2" />
          </g>
          {/* Flying 2x2 pixel spray droplets */}
          <rect x={126 - waterFrame * 2} y={76 - (waterFrame % 3) * 2} width="2" height="2" fill="#f0fdff" />
          <rect x={166 + waterFrame * 2} y={75 - ((waterFrame + 1) % 3) * 2} width="2" height="2" fill="#f0fdff" />
          <rect x={109 - waterFrame} y={77 - (waterFrame % 2) * 2} width="1.5" height="2" fill="#8ef4ff" />
          <rect x={185 + waterFrame} y={77 - ((waterFrame + 1) % 2) * 2} width="1.5" height="2" fill="#8ef4ff" />
        </svg>

        {/* Animated 6-frame Waterfall Spray Sprite where cascades strike the pool */}
        <div
          className="absolute left-1/2 -translate-x-1/2 bottom-[-6px] w-36 sm:w-44 h-24 opacity-95 z-[7]"
          style={{
            backgroundImage: 'url(/assets/training/waterfall-spray.png)',
            backgroundSize: '300% 200%',
            backgroundPosition: `${col * 50}% ${row * 100}%`,
            backgroundRepeat: 'no-repeat',
            ...PIXEL_STYLE,
          }}
        />
      </div>

      {/* Cohesive Repeating HD Pixel Dirt Ground matching all other training stations */}
      <PixelGymFloor showGrassTrim className="z-[5]" />

      {/* Recessed Stepped-Pixel Pond Basin seated cleanly inside the pixel dirt ground */}
      <div className="absolute bottom-[4px] left-1/2 -translate-x-1/2 w-[300px] sm:w-[360px] h-[48px] sm:h-[56px] z-[8] pointer-events-none">
        {/* Stepped Pixel Earth/Stone Rim & Shoreline Foam */}
        <svg
          viewBox="0 0 180 28"
          shapeRendering="crispEdges"
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={PIXEL_STYLE}
          aria-hidden="true"
        >
          <defs>
            <clipPath id="mp-pond-pixel-clip">{POND_CLIP_PATH}</clipPath>
          </defs>
          {/* Dark outer pixel outline */}
          <g fill="#211711">
            <rect x="22" y="0" width="136" height="28" />
            <rect x="12" y="2" width="156" height="24" />
            <rect x="6" y="4" width="168" height="20" />
            <rect x="2" y="6" width="176" height="16" />
            <rect x="0" y="9" width="180" height="10" />
          </g>
          {/* Wet stone & damp earth stepped inner bevel */}
          <g fill="#4d3f39">
            <rect x="23" y="1" width="134" height="26" />
            <rect x="13" y="3" width="154" height="22" />
            <rect x="7" y="5" width="166" height="18" />
            <rect x="3" y="7" width="174" height="14" />
            <rect x="1" y="10" width="178" height="8" />
          </g>
          {/* Sunlit upper back rim stone highlights */}
          <rect x="26" y="1" width="24" height="1" fill="#7c6860" />
          <rect x="132" y="1" width="22" height="1" fill="#7c6860" />
          <rect x="10" y="4" width="10" height="1" fill="#6b5952" />
          <rect x="160" y="4" width="10" height="1" fill="#6b5952" />
          {/* Deep pool water recess base */}
          <g fill="#165987" clipPath="url(#mp-pond-pixel-clip)">
            <rect x="0" y="0" width="180" height="28" />
          </g>
        </svg>

        {/* Crisp waterfall-pool.png masked to the stepped pixel oval */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            clipPath:
              'polygon(13% 7%, 87% 7%, 87% 14%, 92% 14%, 92% 21%, 96% 21%, 96% 29%, 98% 29%, 98% 61%, 96% 61%, 96% 71%, 92% 71%, 92% 79%, 87% 79%, 87% 86%, 13% 86%, 13% 79%, 8% 79%, 8% 71%, 4% 71%, 4% 61%, 2% 61%, 2% 29%, 4% 29%, 4% 21%, 8% 21%, 8% 14%, 13% 14%)',
          }}
        >
          <img
            src="/assets/training/waterfall-pool.png"
            alt=""
            className="w-full h-full object-cover object-center"
            style={{
              ...PIXEL_STYLE,
              transform: `scaleX(${isExecuting ? (waterFrame % 2 === 0 ? 1.03 : 0.99) : 1})`,
            }}
          />
        </div>

        {/* Animated Stepped-Pixel Ripples & Shoreline Foam */}
        <svg
          viewBox="0 0 180 28"
          shapeRendering="crispEdges"
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={PIXEL_STYLE}
          aria-hidden="true"
        >
          {/* Inner shore foam ring */}
          <g fill="#e8fbff" opacity="0.9">
            <rect x={22 + foamBob} y="5" width="14" height="1" />
            <rect x={144 - foamBob} y="5" width="14" height="1" />
            <rect x={10 + foamBob} y="10" width="8" height="1" />
            <rect x={162 - foamBob} y="10" width="8" height="1" />
            <rect x={16 + foamBob} y="19" width="12" height="1" />
            <rect x={152 - foamBob} y="19" width="12" height="1" />
            <rect x={44 + (waterFrame % 2) * 2} y="23" width="22" height="1" />
            <rect x={114 - (waterFrame % 2) * 2} y="23" width="22" height="1" />
          </g>
          {/* Center concentric pixel splash ripples */}
          <g fill="#8ef4ff" opacity="0.85">
            <rect x={68 - foamBob * 3} y="12" width="10" height="1" />
            <rect x={102 + foamBob * 3} y="12" width="10" height="1" />
            <rect x={60 - waterFrame * 2} y="16" width="16" height="1" />
            <rect x={104 + waterFrame * 2} y="16" width="16" height="1" />
            <rect x={76} y={19 + foamBob} width="28" height="1" />
          </g>
          {/* Deeper shadow pixels beneath front rim lip */}
          <rect x="26" y="25" width="128" height="1" fill="#0d3d61" opacity="0.7" />
        </svg>
      </div>

      {/* Left Stepped-Pixel Mossy Shoreline Bank + Outlined Cliff-Palette Pebbles & Reeds */}
      <svg
        viewBox="0 0 46 28"
        shapeRendering="crispEdges"
        className="absolute bottom-[4px] left-[calc(50%-224px)] sm:left-[calc(50%-252px)] w-[92px] h-[56px] z-[9] pointer-events-none"
        style={PIXEL_STYLE}
        aria-hidden="true"
      >
        {/* Dirt bank body curving down toward pool */}
        <rect x="0" y="7" width="30" height="21" fill="#473425" />
        <rect x="30" y="10" width="8" height="18" fill="#473425" />
        <rect x="38" y="14" width="4" height="14" fill="#473425" />
        {/* Dark stepped right bank edge */}
        <rect x="30" y="8" width="2" height="2" fill="#211711" />
        <rect x="38" y="12" width="2" height="2" fill="#211711" />
        <rect x="41" y="14" width="2" height="12" fill="#211711" />
        {/* Mossy Grass Cap (3-tone pixel clusters) */}
        <rect x="0" y="4" width="30" height="4" fill="#1e1812" />
        <rect x="0" y="5" width="30" height="4" fill="#47943b" />
        <rect x="2" y="5" width="11" height="2" fill="#74cc55" />
        <rect x="17" y="5" width="11" height="2" fill="#74cc55" />
        <rect x="28" y="7" width="9" height="4" fill="#1e1812" />
        <rect x="28" y="8" width="8" height="3" fill="#47943b" />
        <rect x="29" y="8" width="5" height="1" fill="#74cc55" />
        <rect x="3" y="9" width="5" height="2" fill="#2c632b" />
        <rect x="14" y="9" width="6" height="2" fill="#2c632b" />
        <rect x="26" y="11" width="5" height="2" fill="#2c632b" />
        {/* Tiny Pixel Grass Reeds */}
        <rect x="14" y="0" width="1" height="5" fill="#2c632b" />
        <rect x="15" y="2" width="1" height="3" fill="#74cc55" />
        <rect x="17" y="1" width="1" height="4" fill="#47943b" />
        {/* Outlined Cliff-Palette Stepping Stone #1 */}
        <rect x="27" y="15" width="11" height="6" fill="#3c2d3b" />
        <rect x="28" y="16" width="9" height="4" fill="#917478" />
        <rect x="28" y="16" width="6" height="2" fill="#b99c8c" />
        <rect x="33" y="18" width="4" height="2" fill="#6c516a" />
        {/* Small Pixel Pebble #2 */}
        <rect x="16" y="19" width="7" height="4" fill="#3c2d3b" />
        <rect x="17" y="20" width="5" height="2" fill="#917478" />
        <rect x="17" y="20" width="3" height="1" fill="#b99c8c" />
      </svg>

      {/* Right Stepped-Pixel Mossy Shoreline Bank + Outlined Cliff-Palette Pebbles & Reeds */}
      <svg
        viewBox="0 0 46 28"
        shapeRendering="crispEdges"
        className="absolute bottom-[4px] right-[calc(50%-224px)] sm:right-[calc(50%-252px)] w-[92px] h-[56px] z-[9] pointer-events-none"
        style={PIXEL_STYLE}
        aria-hidden="true"
      >
        {/* Dirt bank body curving down toward pool */}
        <rect x="16" y="7" width="30" height="21" fill="#473425" />
        <rect x="8" y="10" width="8" height="18" fill="#473425" />
        <rect x="4" y="14" width="4" height="14" fill="#473425" />
        {/* Dark stepped left bank edge */}
        <rect x="14" y="8" width="2" height="2" fill="#211711" />
        <rect x="6" y="12" width="2" height="2" fill="#211711" />
        <rect x="3" y="14" width="2" height="12" fill="#211711" />
        {/* Mossy Grass Cap (3-tone pixel clusters) */}
        <rect x="16" y="4" width="30" height="4" fill="#1e1812" />
        <rect x="16" y="5" width="30" height="4" fill="#47943b" />
        <rect x="18" y="5" width="11" height="2" fill="#74cc55" />
        <rect x="33" y="5" width="11" height="2" fill="#74cc55" />
        <rect x="9" y="7" width="9" height="4" fill="#1e1812" />
        <rect x="10" y="8" width="8" height="3" fill="#47943b" />
        <rect x="12" y="8" width="5" height="1" fill="#74cc55" />
        <rect x="38" y="9" width="5" height="2" fill="#2c632b" />
        <rect x="25" y="9" width="6" height="2" fill="#2c632b" />
        <rect x="15" y="11" width="5" height="2" fill="#2c632b" />
        {/* Tiny Pixel Grass Reeds */}
        <rect x="31" y="0" width="1" height="5" fill="#2c632b" />
        <rect x="30" y="2" width="1" height="3" fill="#74cc55" />
        <rect x="28" y="1" width="1" height="4" fill="#47943b" />
        {/* Outlined Cliff-Palette Stepping Stone #1 */}
        <rect x="8" y="15" width="11" height="6" fill="#3c2d3b" />
        <rect x="9" y="16" width="9" height="4" fill="#917478" />
        <rect x="9" y="16" width="6" height="2" fill="#b99c8c" />
        <rect x="14" y="18" width="4" height="2" fill="#6c516a" />
        {/* Small Pixel Pebble #2 */}
        <rect x="23" y="20" width="7" height="4" fill="#3c2d3b" />
        <rect x="24" y="21" width="5" height="2" fill="#917478" />
        <rect x="24" y="21" width="3" height="1" fill="#b99c8c" />
      </svg>

      {/* Crisp Repeating HD Pixel Foreground Earth Lip framing the front edge of the pond */}
      <div
        className="absolute inset-x-0 bottom-0 h-[8px] z-[10] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,${PIXEL_FRONT_LIP_SVG}")`,
          backgroundRepeat: 'repeat-x',
          backgroundPosition: 'bottom left',
          backgroundSize: '128px 12px',
          imageRendering: 'pixelated',
        }}
      />
    </div>
  );
};

/**
 * 3. OFFENSE STATION: Digital-Crest Hanging Punching Bag + Floor Anchor + Wood Strike Post
 *    from Traning_SandBack.png & Traning_Out_Arts.png
 */
export const SpritePunchingBagProp: React.FC<{
  isExecuting: boolean;
  hitState: 'idle' | 'critical' | 'weak';
  hitNonce: number;
}> = ({ isExecuting, hitState, hitNonce }) => (
  <div className="relative flex flex-col items-center justify-end h-full select-none pointer-events-none">
    {/* Ceiling-hung Swinging Heavy Bag */}
    <motion.div
      key={`bag-swing-${hitNonce}`}
      animate={
        isExecuting
          ? hitState === 'critical'
            ? { rotate: [0, -24, 15, -8, 3, 0], x: [0, 12, -6, 3, 0] }
            : { rotate: [0, -12, 7, -3, 0], x: [0, 5, -2, 0] }
          : { rotate: [0, 1.2, 0, -1.2, 0] }
      }
      transition={
        isExecuting
          ? { duration: 0.65, ease: 'easeOut' }
          : { repeat: Infinity, duration: 3.2, ease: 'easeInOut' }
      }
      style={{ transformOrigin: 'top center' }}
      className="relative z-20 -mb-2"
    >
      <img
        src="/assets/training/sandbag.png"
        alt="Digital Heavy Punching Bag"
        className="w-12 h-auto drop-shadow-[0_4px_6px_rgba(0,0,0,0.55)]"
        style={PIXEL_STYLE}
      />
      {isExecuting && (
        <motion.img
          key={`bag-star-${hitNonce}`}
          src="/assets/training/impact-star.png"
          alt=""
          initial={{ opacity: 1, scale: 0.45 }}
          animate={{
            opacity: [1, 1, 0],
            scale: hitState === 'critical' ? [0.7, 1.25, 1.4] : [0.55, 0.9, 1],
          }}
          transition={{ duration: 0.34 }}
          className="absolute -left-7 top-16 w-12 h-auto pointer-events-none z-30"
          style={PIXEL_STYLE}
        />
      )}
    </motion.div>

    {/* Blue Floor Pad Under Bag */}
    <img
      src="/assets/training/sandbag-pad.png"
      alt=""
      className="w-24 h-auto z-10"
      style={PIXEL_STYLE}
    />
  </div>
);

export const SpriteWoodDummyProp: React.FC<{ className?: string }> = ({ className = '' }) => (
  <img
    src="/assets/training/wood-dummy.png"
    alt="Dojo Strike Post"
    className={`w-12 h-auto select-none pointer-events-none drop-shadow-[0_4px_5px_rgba(0,0,0,0.5)] ${className}`}
    style={PIXEL_STYLE}
  />
);

/**
 * 4. DEFENSE STATION: Rocket-Fist Cannon Launcher from Traning_Punch.png
 */
export const SpriteRocketPunchMachine: React.FC<{
  isFiring: boolean;
  hitState: 'idle' | 'critical' | 'weak';
  hitNonce: number;
}> = ({ isFiring, hitState, hitNonce }) => (
  <div className="relative flex flex-col items-center select-none pointer-events-none">
    <div className="relative flex items-center">
      {/* Rocket Fist Projectile */}
      <motion.img
        key={`rocket-fist-${hitNonce}-${isFiring ? 'fire' : 'idle'}`}
        src={isFiring ? '/assets/training/punch-fist-fire.png' : '/assets/training/punch-fist-idle.png'}
        alt="Rocket Punch Fist"
        animate={
          isFiring
            ? {
                x: hitState === 'critical' ? [8, -76, -68, 4] : [8, -88, -78, 4],
                scale: [0.95, 1.08, 1.05, 1],
              }
            : { x: 6, scale: 1 }
        }
        transition={
          isFiring
            ? { duration: 0.56, times: [0, 0.28, 0.48, 1], ease: 'easeOut' }
            : { duration: 0.2 }
        }
        className="w-14 h-auto -mr-7 z-20 drop-shadow-[0_3px_5px_rgba(0,0,0,0.6)]"
        style={PIXEL_STYLE}
      />

      {/* Heavy Cannon Barrel */}
      <motion.img
        key={`cannon-recoil-${hitNonce}`}
        src="/assets/training/punch-cannon.png"
        alt="Rocket Fist Cannon"
        animate={isFiring ? { x: [0, 7, 2, 0] } : { x: 0 }}
        transition={{ duration: 0.36, ease: 'easeOut' }}
        className="w-24 h-auto z-10 drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]"
        style={PIXEL_STYLE}
      />
    </div>

    {/* Mounted Cannon Anchor Base */}
    <img
      src="/assets/training/punch-base.png"
      alt=""
      className="w-16 h-auto -mt-3 ml-5 z-0"
      style={PIXEL_STYLE}
    />
  </div>
);

/**
 * 5. SPEED STATION: Cyber Treadmill Deck + Animated Belt + Holographic Monitor + Rush Dust
 *    from Traning_Run_Front.png & Fx_Traning_Run_Rush.png
 */
export const SpriteTreadmillStation: React.FC<{
  isExecuting: boolean;
  hitState: 'idle' | 'critical' | 'weak';
  hitNonce: number;
  children: React.ReactNode;
}> = ({ isExecuting, hitState, hitNonce, children }) => {
  const [rushFrame, setRushFrame] = useState(0);

  useEffect(() => {
    if (!isExecuting) return;
    const id = window.setInterval(() => {
      setRushFrame((f) => (f + 1) % 3);
    }, 85);
    return () => window.clearInterval(id);
  }, [isExecuting]);

  return (
    <div className="relative w-full h-full flex items-end justify-center pb-0.5 z-10 select-none">
      {/* Assembled Treadmill Machine: Running Belt on Left, Monitor Unit on Right facing Left */}
      <div className="relative flex items-end justify-center">
        {/* Running Belt Deck + Digimon standing directly ON TOP of the belt */}
        <div className="relative z-10 w-36 sm:w-40 h-7 -mr-4 mb-0.5 overflow-visible">
          {/* Belt Track (flipped horizontally so rear roller pulley sits on the far-left tail) */}
          <img
            src="/assets/training/treadmill-belt.png"
            alt=""
            className="w-full h-full object-fill pointer-events-none"
            style={{ ...PIXEL_STYLE, transform: 'scaleX(-1)' }}
          />

          {/* Animated cyan conveyor tread chevrons moving right-to-left beneath right-facing runner */}
          <motion.div
            animate={{ backgroundPositionX: isExecuting ? ['0px', '-32px'] : ['0px', '-8px'] }}
            transition={{ repeat: Infinity, duration: isExecuting ? 0.22 : 1.5, ease: 'linear' }}
            className="absolute inset-x-2 top-2 h-1.5 opacity-85 overflow-hidden pointer-events-none"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(34,211,238,0.85) 0px, rgba(34,211,238,0.85) 6px, transparent 6px, transparent 16px)',
            }}
          />

          {/* Digimon centered directly on the treadmill running surface */}
          <div className="absolute left-1/2 -translate-x-1/2 bottom-[17px] z-20 flex flex-col items-center pointer-events-none">
            {isExecuting && (
              <div
                className="absolute -left-16 bottom-1 w-20 h-6 pointer-events-none z-10"
                style={{
                  backgroundImage: 'url(/assets/training/rush-fx.png)',
                  backgroundSize: '100% 300%',
                  backgroundPosition: `0% ${rushFrame * 50}%`,
                  backgroundRepeat: 'no-repeat',
                  ...PIXEL_STYLE,
                }}
              />
            )}
            <motion.div
              key={`treadmill-mon-${hitNonce}-${isExecuting ? 'run' : 'idle'}`}
              animate={
                isExecuting
                  ? {
                      y: hitState === 'critical' ? [0, -5, 0, -5, 0, -4, 0] : [0, -3, 0, -3, 0],
                      x: hitState === 'critical' ? [0, 5, 2, 6, 0] : [0, -3, 2, 0],
                    }
                  : { y: 0, x: 0 }
              }
              transition={{ duration: isExecuting ? 0.9 : 0.2, ease: 'easeInOut' }}
              className="relative z-20 flex flex-col items-center"
            >
              {children}
            </motion.div>
          </div>
        </div>

        {/* Main Motor & Holographic Monitor Housing (unflipped so screen faces LEFT toward the runner) */}
        <div className="relative z-20 pointer-events-none">
          <img
            src="/assets/training/treadmill-unit.png"
            alt="Cyber Treadmill"
            className="w-24 h-auto drop-shadow-[0_4px_6px_rgba(0,0,0,0.6)]"
            style={PIXEL_STYLE}
          />
          {/* Glowing Holographic HUD aligned cleanly inside the left-facing angled screen bezel */}
          <motion.div
            animate={{ opacity: isExecuting ? [0.6, 1, 0.65] : [0.3, 0.55, 0.3] }}
            transition={{ repeat: Infinity, duration: isExecuting ? 0.35 : 1.4 }}
            className="absolute pointer-events-none flex flex-col justify-center gap-1 px-1"
            style={{
              left: '54%',
              top: '4%',
              width: '20%',
              height: '37%',
              clipPath: 'polygon(0% 9%, 100% 0%, 100% 100%, 0% 92%)',
              background:
                'linear-gradient(180deg, rgba(34,211,238,0.45) 0%, rgba(14,165,233,0.22) 55%, rgba(34,211,238,0.5) 100%)',
            }}
          >
            <div className="w-full h-[2px] bg-cyan-200/85" />
            <div className="w-3/4 h-[2px] bg-cyan-300/75" />
            <div className="w-full h-[2px] bg-sky-200/80" />
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export const SpriteImpactStar: React.FC<{
  nonce: number;
  className?: string;
}> = ({ nonce, className = '' }) => (
  <motion.img
    key={`star-fx-${nonce}`}
    src="/assets/training/impact-star.png"
    alt=""
    initial={{ opacity: 1, scale: 0.5 }}
    animate={{ opacity: [1, 1, 0], scale: [0.7, 1.2, 1.35] }}
    transition={{ duration: 0.36 }}
    className={`w-12 h-auto pointer-events-none ${className}`}
    style={PIXEL_STYLE}
  />
);
