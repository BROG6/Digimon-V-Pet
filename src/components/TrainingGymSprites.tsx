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

  return (
    <div className="absolute inset-x-0 top-0 bottom-3 flex flex-col items-center pointer-events-none select-none overflow-hidden">
      {/* Upper Rock Ridge */}
      <img
        src="/assets/training/waterfall-cliff.png"
        alt=""
        className="w-60 h-auto -mt-1 z-10 drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)]"
        style={PIXEL_STYLE}
      />

      {/* Scrolling Waterfall Stream Column */}
      <div className="relative w-24 flex-1 -mt-5 overflow-hidden z-[5]">
        <motion.div
          animate={{ y: ['-50%', '0%'] }}
          transition={{ repeat: Infinity, duration: isExecuting ? 0.32 : 0.68, ease: 'linear' }}
          className="flex flex-col w-full"
        >
          <img src="/assets/training/waterfall-stream.png" alt="" className="w-24 h-24 object-cover" style={PIXEL_STYLE} />
          <img src="/assets/training/waterfall-stream.png" alt="" className="w-24 h-24 object-cover" style={PIXEL_STYLE} />
          <img src="/assets/training/waterfall-stream.png" alt="" className="w-24 h-24 object-cover" style={PIXEL_STYLE} />
          <img src="/assets/training/waterfall-stream.png" alt="" className="w-24 h-24 object-cover" style={PIXEL_STYLE} />
        </motion.div>

        {/* Animated 6-frame Waterfall Spray Overlay (285x190 => 3 cols x 2 rows of 95x95) */}
        <div
          className="absolute inset-x-0 bottom-0 mx-auto w-24 h-24 opacity-85"
          style={{
            backgroundImage: 'url(/assets/training/waterfall-spray.png)',
            backgroundSize: '300% 200%',
            backgroundPosition: `${col * 50}% ${row * 100}%`,
            backgroundRepeat: 'no-repeat',
            ...PIXEL_STYLE,
          }}
        />
      </div>

      {/* Foaming Splash Pool */}
      <motion.img
        src="/assets/training/waterfall-pool.png"
        alt=""
        animate={{ scaleX: isExecuting ? [1, 1.06, 1] : [1, 1.02, 1] }}
        transition={{ repeat: Infinity, duration: isExecuting ? 0.42 : 1.15 }}
        className="w-56 h-auto -mt-3 z-10"
        style={PIXEL_STYLE}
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
