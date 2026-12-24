import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { TrainingStatKey } from '../types/digimon';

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
          background:
            'linear-gradient(180deg, rgba(2,6,23,0.48) 0%, rgba(2,6,23,0.08) 42%, rgba(2,6,23,0.34) 100%)',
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
export const SpriteWaterfallBackdrop: React.FC<{ isExecuting: boolean }> = ({ isExecuting }) => {
  const [sprayFrame, setSprayFrame] = useState(0);

  useEffect(() => {
    const ms = isExecuting ? 95 : 185;
    const id = window.setInterval(() => {
      setSprayFrame((f) => (f + 1) % 6);
    }, ms);
    return () => window.clearInterval(id);
  }, [isExecuting]);

  const col = sprayFrame % 3;
  const row = Math.floor(sprayFrame / 3);
  const fastDur = isExecuting ? 0.34 : 0.72;

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-[4]">
      {/* Full-scale Mountain Rock + Ridge-Contoured Waterfall anchored cleanly on the shoreline */}
      <div className="absolute bottom-[18px] left-1/2 -translate-x-1/2 w-[540px] sm:w-[680px] h-[196px] sm:h-[206px]">
        {/* Scaled-up Mountain Rock rising from behind the pond banks */}
        <img
          src="/assets/training/waterfall-cliff.png"
          alt=""
          className="absolute inset-0 w-full h-full object-fill drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]"
          style={PIXEL_STYLE}
        />

        {/* 1) Upper Saddle Trickle emerging from the rocky notch beside the main peak */}
        <div
          className="absolute left-[40%] top-[19%] w-[10%] h-[28%] overflow-hidden z-[4]"
          style={{
            clipPath: 'polygon(22% 0%, 62% 0%, 76% 32%, 86% 64%, 100% 100%, 4% 100%, 10% 62%, 22% 30%)',
            filter: 'drop-shadow(0 0 2px rgba(15,23,42,0.55))',
          }}
        >
          <motion.div
            animate={{ y: ['-50%', '0%'] }}
            transition={{ repeat: Infinity, duration: fastDur * 1.15, ease: 'linear' }}
            className="flex flex-col w-full h-[200%]"
          >
            <img src="/assets/training/waterfall-stream.png" alt="" className="w-full h-1/2 object-cover" style={PIXEL_STYLE} />
            <img src="/assets/training/waterfall-stream.png" alt="" className="w-full h-1/2 object-cover" style={PIXEL_STYLE} />
          </motion.div>
          {/* Subtle rock highlight shading inside the crease */}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/35 via-transparent to-cyan-100/25 pointer-events-none" />
        </div>

        {/* 2) Wet-rock recessed shadow under the stepped middle shelf lip */}
        <div
          className="absolute left-[31%] top-[39%] bottom-[2px] w-[36%] bg-slate-950/38 pointer-events-none z-[2]"
          style={{
            clipPath:
              'polygon(4% 16%, 20% 8%, 36% 12%, 52% 2%, 68% 9%, 84% 4%, 96% 18%, 100% 100%, 0% 100%)',
          }}
        />

        {/* 3) Left Ridge Crack Spillover ribbon */}
        <div
          className="absolute left-[33.5%] top-[43%] bottom-[4px] w-[4.8%] overflow-hidden z-[5] opacity-90"
          style={{
            clipPath:
              'polygon(24% 0%, 72% 4%, 84% 26%, 72% 52%, 94% 78%, 100% 100%, 6% 100%, 14% 70%, 0% 42%, 18% 18%)',
          }}
        >
          <motion.div
            animate={{ y: ['-50%', '0%'] }}
            transition={{ repeat: Infinity, duration: fastDur * 1.05, ease: 'linear' }}
            className="flex flex-col w-full h-[200%]"
          >
            <img src="/assets/training/waterfall-stream.png" alt="" className="w-full h-1/2 object-cover" style={PIXEL_STYLE} />
            <img src="/assets/training/waterfall-stream.png" alt="" className="w-full h-1/2 object-cover" style={PIXEL_STYLE} />
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-950/45 via-transparent to-cyan-950/45 pointer-events-none" />
        </div>

        {/* 4) Right Ridge Shoulder Spillover ribbon */}
        <div
          className="absolute left-[59.5%] top-[40%] bottom-[4px] w-[4.6%] overflow-hidden z-[5] opacity-90"
          style={{
            clipPath:
              'polygon(28% 2%, 78% 0%, 92% 28%, 80% 56%, 100% 82%, 96% 100%, 4% 100%, 10% 72%, 0% 46%, 18% 22%)',
          }}
        >
          <motion.div
            animate={{ y: ['-50%', '0%'] }}
            transition={{ repeat: Infinity, duration: fastDur * 0.96, ease: 'linear' }}
            className="flex flex-col w-full h-[200%]"
          >
            <img src="/assets/training/waterfall-stream.png" alt="" className="w-full h-1/2 object-cover" style={PIXEL_STYLE} />
            <img src="/assets/training/waterfall-stream.png" alt="" className="w-full h-1/2 object-cover" style={PIXEL_STYLE} />
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-950/45 via-transparent to-cyan-950/45 pointer-events-none" />
        </div>

        {/* 5) Main Jagged Cascade pouring over the angled cliff terrace ledge */}
        <div
          className="absolute left-[40.5%] top-[43%] bottom-[2px] w-[17%] overflow-hidden z-[5]"
          style={{
            clipPath:
              'polygon(2% 10%, 14% 4%, 27% 11%, 41% 1%, 56% 7%, 70% 0%, 84% 6%, 96% 12%, 100% 34%, 94% 56%, 100% 79%, 96% 100%, 3% 100%, 7% 78%, 0% 54%, 6% 30%)',
          }}
        >
          <motion.div
            animate={{ y: ['-50%', '0%'] }}
            transition={{ repeat: Infinity, duration: fastDur, ease: 'linear' }}
            className="flex flex-col w-full h-[200%]"
          >
            <img src="/assets/training/waterfall-stream.png" alt="" className="w-full h-1/2 object-cover" style={PIXEL_STYLE} />
            <img src="/assets/training/waterfall-stream.png" alt="" className="w-full h-1/2 object-cover" style={PIXEL_STYLE} />
          </motion.div>
          {/* Side edge darkening & organic white vertical foam streaks */}
          <div className="absolute inset-0 shadow-[inset_4px_0_8px_rgba(12,74,110,0.45),inset_-4px_0_8px_rgba(12,74,110,0.45)] pointer-events-none" />
          <motion.div
            animate={{ y: ['-40%', '20%'] }}
            transition={{ repeat: Infinity, duration: fastDur * 0.85, ease: 'linear' }}
            className="absolute inset-0 opacity-65 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(90deg, transparent 10%, rgba(240,249,255,0.8) 16%, transparent 22%, transparent 45%, rgba(240,249,255,0.85) 52%, transparent 59%, transparent 76%, rgba(224,242,254,0.75) 83%, transparent 90%)',
            }}
          />
        </div>

        {/* 6) Stepped white-cyan foam tufts hugging the rock ledge lips */}
        <motion.div
          animate={{
            scaleY: isExecuting ? [0.95, 1.25, 0.95] : [0.92, 1.08, 0.92],
            opacity: isExecuting ? [0.9, 1, 0.9] : [0.78, 0.92, 0.78],
          }}
          transition={{ repeat: Infinity, duration: isExecuting ? 0.34 : 0.9, ease: 'easeInOut' }}
          className="absolute left-[40%] top-[41.5%] w-[18.5%] h-3.5 z-[6] pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 18% 58%, rgba(240,249,255,0.95) 0%, rgba(125,211,252,0.7) 55%, transparent 78%), radial-gradient(ellipse at 50% 42%, rgba(255,255,255,0.98) 0%, rgba(125,211,252,0.8) 52%, transparent 80%), radial-gradient(ellipse at 82% 55%, rgba(240,249,255,0.95) 0%, rgba(125,211,252,0.7) 55%, transparent 78%)',
          }}
        />
        <motion.div
          animate={{ opacity: isExecuting ? [0.75, 1, 0.75] : [0.55, 0.75, 0.55] }}
          transition={{ repeat: Infinity, duration: isExecuting ? 0.38 : 1.05, ease: 'easeInOut' }}
          className="absolute left-[33%] top-[41.5%] w-[6%] h-2.5 z-[6] rounded-full bg-sky-100/85 blur-[0.6px] pointer-events-none"
        />
        <motion.div
          animate={{ opacity: isExecuting ? [0.75, 1, 0.75] : [0.55, 0.75, 0.55] }}
          transition={{ repeat: Infinity, duration: isExecuting ? 0.36 : 1.0, ease: 'easeInOut' }}
          className="absolute left-[59%] top-[38.5%] w-[5.5%] h-2.5 z-[6] rounded-full bg-sky-100/85 blur-[0.6px] pointer-events-none"
        />

        {/* Animated 6-frame Waterfall Spray Overlay where cascades hit the pool */}
        <div
          className="absolute left-1/2 -translate-x-1/2 bottom-[-6px] w-36 sm:w-44 h-24 opacity-90 z-[7]"
          style={{
            backgroundImage: 'url(/assets/training/waterfall-spray.png)',
            backgroundSize: '300% 200%',
            backgroundPosition: `${col * 50}% ${row * 100}%`,
            backgroundRepeat: 'no-repeat',
            ...PIXEL_STYLE,
          }}
        />
      </div>

      {/* Cohesive Dirt Ground Base surrounding the pond across the entire arena bottom */}
      <div
        className="absolute inset-x-0 bottom-0 h-11 border-t-2 border-[#6e553b]/85 pointer-events-none z-[5]"
        style={{
          background: 'linear-gradient(180deg, #5b4733 0%, #443425 65%, #32251a 100%)',
        }}
      >
        {/* Subtle earthy soil speckles matching the other training stations */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(#d6b892 1px, transparent 1px)',
            backgroundSize: '10px 10px',
          }}
        />
        {/* Soft mossy grass strip hugging the top rim of the ground */}
        <div
          className="absolute inset-x-0 -top-[2px] h-2 opacity-90 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(63,115,52,0.95) 0%, rgba(77,124,63,0.9) 24%, rgba(63,115,52,0) 31%, rgba(63,115,52,0) 69%, rgba(77,124,63,0.9) 76%, rgba(63,115,52,0.95) 100%)',
          }}
        />
      </div>

      {/* Recessed Pond Basin (rounded shoreline sitting INSIDE the dirt ground) */}
      <div className="absolute bottom-[6px] left-1/2 -translate-x-1/2 w-[264px] sm:w-[320px] h-[36px] z-[8] pointer-events-none">
        {/* Dark wet earth & stone rim framing the pond edge */}
        <div
          className="absolute -inset-x-2 -top-[3px] -bottom-[3px] rounded-[50%] border border-[#2b1f15]/90"
          style={{
            background: 'linear-gradient(180deg, #3c3026 0%, #2a2018 100%)',
            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.55)',
          }}
        />
        {/* Rounded clipped water surface so there are no harsh vertical cut edges */}
        <div
          className="relative w-full h-full overflow-hidden rounded-[50%]"
          style={{
            boxShadow: 'inset 0 3px 6px rgba(12,74,110,0.55)',
          }}
        >
          <motion.img
            src="/assets/training/waterfall-pool.png"
            alt=""
            animate={{ scaleX: isExecuting ? [1, 1.05, 1] : [1, 1.02, 1] }}
            transition={{ repeat: Infinity, duration: isExecuting ? 0.42 : 1.15 }}
            className="w-full h-full object-cover object-center"
            style={PIXEL_STYLE}
          />
        </div>
      </div>

      {/* Left & Right Curved Mossy Shoreline Banks + Small Stepping Pebbles */}
      <div
        className="absolute bottom-0 left-0 w-[calc(50%-118px)] sm:w-[calc(50%-144px)] h-[46px] z-[9] pointer-events-none rounded-tr-[32px]"
        style={{
          background: 'linear-gradient(180deg, #4b7441 0%, #4b7441 16%, #5b4733 22%, #443425 70%, #32251a 100%)',
          boxShadow: 'inset -3px 2px 0 rgba(34,24,18,0.5)',
        }}
      >
        <div
          className="absolute right-2 top-3 w-4 h-2.5 rounded-[50%] bg-[#6e6a6a] border border-[#2b2628]"
        />
        <div
          className="absolute right-6 top-6 w-3 h-2 rounded-[50%] bg-[#87807e] border border-[#2b2628]"
        />
      </div>
      <div
        className="absolute bottom-0 right-0 w-[calc(50%-118px)] sm:w-[calc(50%-144px)] h-[46px] z-[9] pointer-events-none rounded-tl-[32px]"
        style={{
          background: 'linear-gradient(180deg, #4b7441 0%, #4b7441 16%, #5b4733 22%, #443425 70%, #32251a 100%)',
          boxShadow: 'inset 3px 2px 0 rgba(34,24,18,0.5)',
        }}
      >
        <div
          className="absolute left-2 top-3 w-4 h-2.5 rounded-[50%] bg-[#6e6a6a] border border-[#2b2628]"
        />
        <div
          className="absolute left-7 top-6 w-3.5 h-2 rounded-[50%] bg-[#87807e] border border-[#2b2628]"
        />
      </div>

      {/* Subtle foreground earth lip along the very front edge of the pond */}
      <div
        className="absolute inset-x-0 bottom-0 h-[7px] z-[10] pointer-events-none border-t border-[#6e553b]/55"
        style={{
          background: 'linear-gradient(180deg, #4a392a 0%, #2f2318 100%)',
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
