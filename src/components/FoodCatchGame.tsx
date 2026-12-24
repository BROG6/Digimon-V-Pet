import React, { useState, useEffect, useRef } from 'react';
import { useModalBack } from './ModalBackContext';
import { motion, AnimatePresence } from 'motion/react';
import { DigimonSpecies } from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';
import { PixelMeatIcon, PixelVitaminIcon, PixelBadMeatIcon } from './PixelItemIcons';
import { PixelStageBackdrop } from './PixelStageBackdrop';
import foodCatchMeadowBg from '../assets/images/food_catch_meadow_bg_1797706064788.jpg';
import { sound } from '../utils/audio';
import { ArrowLeft, Trophy, Clock, X } from 'lucide-react';

interface FoodCatchGameProps {
  species?: DigimonSpecies;
  isOpen: boolean;
  onClose: () => void;
  onGameComplete: (score: number, meatEarned: number, vitaminsEarned: number, coinsEarned: number) => void;
}

interface FallingItem {
  id: number;
  x: number; // percentage 5% to 90%
  y: number; // percentage 0% to 100%
  type: 'meat' | 'vitamin' | 'badfood';
  speed: number;
}

export const FoodCatchGame: React.FC<FoodCatchGameProps> = ({
  species,
  isOpen,
  onClose,
  onGameComplete,
}) => {
  const goBack = useModalBack();
  const [basketX, setBasketX] = useState<number>(50); // percentage
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [isStunned, setIsStunned] = useState<boolean>(false);
  const [items, setItems] = useState<FallingItem[]>([]);
  const [score, setScore] = useState<number>(0);
  const [vitaminsCaught, setVitaminsCaught] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(25);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const nextIdRef = useRef<number>(1);
  const gameLoopRef = useRef<number | null>(null);
  const basketXRef = useRef<number>(50);
  const itemsRef = useRef<FallingItem[]>([]);
  const moveStopTimerRef = useRef<number | null>(null);
  const stunUntilRef = useRef<number>(0);
  const stunTimerRef = useRef<number | null>(null);

  // Keep basketXRef in sync with state
  useEffect(() => {
    basketXRef.current = basketX;
  }, [basketX]);

  // Move Digimon catcher with facing direction & walking/idle state (blocked briefly if stunned)
  const moveCatcherTo = (targetX: number) => {
    if (performance.now() < stunUntilRef.current) return;
    const clamped = Math.max(10, Math.min(90, targetX));
    const delta = clamped - basketXRef.current;
    if (Math.abs(delta) > 0.15) {
      setFacing(delta > 0 ? 'right' : 'left');
      setIsMoving(true);
      if (moveStopTimerRef.current !== null) {
        window.clearTimeout(moveStopTimerRef.current);
      }
      moveStopTimerRef.current = window.setTimeout(() => {
        setIsMoving(false);
        moveStopTimerRef.current = null;
      }, 150);
    }
    basketXRef.current = clamped;
    setBasketX(clamped);
  };

  useEffect(() => {
    return () => {
      if (moveStopTimerRef.current !== null) {
        window.clearTimeout(moveStopTimerRef.current);
      }
      if (stunTimerRef.current !== null) {
        window.clearTimeout(stunTimerRef.current);
      }
    };
  }, []);

  // Start game
  const startGame = () => {
    sound.playButton();
    setScore(0);
    setVitaminsCaught(0);
    setTimeLeft(25);
    itemsRef.current = [];
    setItems([]);
    setIsMoving(false);
    stunUntilRef.current = 0;
    if (stunTimerRef.current !== null) {
      window.clearTimeout(stunTimerRef.current);
      stunTimerRef.current = null;
    }
    setIsStunned(false);
    setIsPlaying(true);
    setIsGameOver(false);
  };

  // Timer countdown
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          endGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying]);

  // Main game animation loop - normalized with delta time for 60Hz/90Hz/120Hz/144Hz displays
  const lastTimeRef = useRef<number>(0);
  const spawnTimerAccumulatorRef = useRef<number>(0);

  useEffect(() => {
    if (!isPlaying) return;

    lastTimeRef.current = performance.now();
    spawnTimerAccumulatorRef.current = 0;

    const loop = (timestamp: number) => {
      // Calculate delta time in ms, capped to prevent massive leaps when tab is backgrounded
      const deltaMs = Math.min(64, Math.max(8, timestamp - lastTimeRef.current));
      lastTimeRef.current = timestamp;
      const deltaFactor = deltaMs / 16.667; // 1.0 at standard 60 FPS

      const workingItems = [...itemsRef.current];

      // Spawn an item every ~330ms (fast arcade pacing)
      spawnTimerAccumulatorRef.current += deltaMs;
      if (spawnTimerAccumulatorRef.current >= 330) {
        spawnTimerAccumulatorRef.current = 0;
        const types: ('meat' | 'vitamin' | 'badfood')[] = [
          'meat',
          'meat',
          'meat',
          'vitamin',
          'badfood',
        ];
        const randomType = types[Math.floor(Math.random() * types.length)];
        workingItems.push({
          id: nextIdRef.current++,
          x: Math.random() * 80 + 10,
          y: -5,
          type: randomType,
          speed: Math.random() * 0.28 + 0.85,
        });
      }

      // Update falling items positions & check collisions against current basketX
      const remaining: FallingItem[] = [];
      const currentBasketX = basketXRef.current;
      let deltaScore = 0;
      let deltaVitamins = 0;
      let hitBadFood = false;

      for (const item of workingItems) {
        const nextY = item.y + item.speed * deltaFactor;

        // Check if caught at basket level (around 75% - 85% y)
        if (nextY >= 75 && nextY <= 85) {
          const distanceX = Math.abs(item.x - currentBasketX);
          if (distanceX < 13) {
            if (item.type === 'meat') {
              sound.playEat();
              deltaScore += 10;
            } else if (item.type === 'vitamin') {
              sound.playMedicine();
              deltaScore += 25;
              deltaVitamins += 1;
            } else if (item.type === 'badfood') {
              sound.playPunch();
              deltaScore -= 15;
              hitBadFood = true;
            }
            continue;
          }
        }

        if (nextY < 100) {
          remaining.push({ ...item, y: nextY });
        }
      }

      itemsRef.current = remaining;
      setItems(remaining);

      if (deltaScore !== 0) {
        setScore((s) => Math.max(0, s + deltaScore));
      }
      if (deltaVitamins > 0) {
        setVitaminsCaught((v) => v + deltaVitamins);
      }
      if (hitBadFood) {
        stunUntilRef.current = performance.now() + 650;
        setIsMoving(false);
        setIsStunned(true);
        if (stunTimerRef.current !== null) {
          window.clearTimeout(stunTimerRef.current);
        }
        stunTimerRef.current = window.setTimeout(() => {
          setIsStunned(false);
          stunTimerRef.current = null;
        }, 650);
      }

      gameLoopRef.current = requestAnimationFrame(loop);
    };

    gameLoopRef.current = requestAnimationFrame(loop);
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [isPlaying]);

  const endGame = () => {
    setIsPlaying(false);
    setIsMoving(false);
    stunUntilRef.current = 0;
    if (stunTimerRef.current !== null) {
      window.clearTimeout(stunTimerRef.current);
      stunTimerRef.current = null;
    }
    setIsStunned(false);
    setIsGameOver(true);
    sound.playVictory();
  };

  const handleClaimReward = () => {
    const meatEarned = Math.floor(score / 30) + 1;
    const coinsEarned = score * 2;
    onGameComplete(score, meatEarned, vitaminsCaught, coinsEarned);
    onClose();
  };

  // Keyboard navigation & mouse drag support
  useEffect(() => {
    if (!isPlaying) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') {
        moveCatcherTo(basketXRef.current - 10);
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        moveCatcherTo(basketXRef.current + 10);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying]);

  const handleAreaMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPlaying) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = ((e.clientX - rect.left) / rect.width) * 100;
    moveCatcherTo(percent);
  };

  const handleAreaTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isPlaying) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const touch = e.touches[0];
    const percent = ((touch.clientX - rect.left) / rect.width) * 100;
    moveCatcherTo(percent);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/90 backdrop-blur-md android-safe-modal">
      <div className="relative w-full max-w-lg bg-[#0d1626] border-2 border-amber-400/75 rounded-2xl p-4 sm:p-5 shadow-[0_6px_0_rgba(2,6,23,0.9),0_0_32px_rgba(245,158,11,0.18)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-slate-800/90">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => goBack(onClose)}
              aria-label="Back"
              className="min-w-[44px] min-h-[44px] rounded-lg bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="font-pixel text-[9px] text-emerald-300 uppercase tracking-wider">
                File Island Meadow
              </div>
              <h3 className="font-chakra font-bold text-white text-lg truncate">
                Meat Tree Catch
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Meat Catch"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Game Stats Bar */}
        <div className="grid grid-cols-3 gap-2 py-2 px-3 bg-[#071122] rounded-lg mt-3 border-2 border-emerald-500/40 font-pixel text-[10px] tabular-nums shadow-[inset_0_2px_0_rgba(255,255,255,0.06)]">
          <div className="flex items-center justify-center gap-1.5 text-amber-300">
            <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{score}</span>
          </div>
          <div className="flex items-center justify-center gap-1.5 text-purple-300 border-x border-slate-800">
            <PixelVitaminIcon className="w-4 h-4 shrink-0" />
            <span>x{vitaminsCaught}</span>
          </div>
          <div className="flex items-center justify-center gap-1.5 text-cyan-300">
            <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>{timeLeft}S</span>
          </div>
        </div>

        {/* Playfield Area */}
        <div
          onMouseMove={handleAreaMouseMove}
          onMouseDown={handleAreaMouseMove}
          onTouchMove={handleAreaTouchMove}
          onTouchStart={handleAreaTouchMove}
          className="relative w-full h-[320px] rounded-xl border-2 border-amber-400/60 mt-3 overflow-hidden cursor-crosshair touch-none select-none shadow-[inset_0_0_24px_rgba(2,6,23,0.45)]"
        >
          <PixelStageBackdrop
            src={foodCatchMeadowBg}
            alt="Sunny File Island pixel meadow"
            fallbackClassName="bg-gradient-to-b from-sky-700 via-sky-500 to-emerald-700"
            scrimClassName="bg-gradient-to-b from-slate-950/20 via-transparent to-slate-950/35"
          />

          {/* Falling items */}
          {items.map((item) => (
            <div
              key={item.id}
              className="absolute z-20 transition-none flex items-center justify-center drop-shadow-[0_3px_2px_rgba(2,6,23,0.85)] [image-rendering:pixelated]"
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              {item.type === 'meat' && <PixelMeatIcon className="w-9 h-9" />}
              {item.type === 'vitamin' && <PixelVitaminIcon className="w-8 h-8" />}
              {item.type === 'badfood' && <PixelBadMeatIcon className="w-9 h-9" />}
            </div>
          ))}

          {/* Player Catcher */}
          <div
            className="absolute bottom-2.5 z-20 transition-transform duration-75"
            style={{
              left: `${basketX}%`,
              transform: 'translateX(-50%)',
            }}
          >
            <motion.div
              animate={isStunned ? { x: [-4, 4, -3, 3, 0] } : { x: 0 }}
              transition={{ duration: 0.28 }}
              className="relative flex flex-col items-center"
            >
              <div
                className={`px-2 py-0.5 rounded-sm mb-1 flex items-center justify-center text-[8px] font-pixel border-2 shadow-[0_2px_0_rgba(2,6,23,0.85)] whitespace-nowrap ${
                  isStunned
                    ? 'bg-purple-950/95 border-purple-400 text-purple-200 animate-pulse'
                    : 'bg-slate-950/90 border-amber-400 text-amber-300'
                }`}
              >
                {isStunned ? 'STUNNED!' : 'CATCH!'}
              </div>
              <div className="[image-rendering:pixelated] drop-shadow-[0_4px_0_rgba(2,6,23,0.45)]">
                <DigimonSprite
                  species={species}
                  action={isStunned ? 'sick' : isMoving ? 'walk' : 'idle'}
                  facing={facing}
                  scale={0.85}
                />
              </div>
              <div className="w-12 h-1.5 -mt-1 bg-slate-950/45 rounded-full" />
            </motion.div>
          </div>

          {/* Start Screen Overlay */}
          {!isPlaying && !isGameOver && (
            <div className="absolute inset-0 z-30 bg-slate-950/65 flex flex-col items-center justify-center p-5 text-center">
              <div className="w-full max-w-xs bg-[#0b1424]/92 border-2 border-amber-400/75 rounded-xl p-4 shadow-[0_4px_0_rgba(2,6,23,0.95)] flex flex-col items-center">
                <PixelMeatIcon className="w-11 h-11 mb-2 drop-shadow-lg" />
                <h4 className="font-pixel text-xs text-amber-300 tracking-wide">
                  FEEDING FRENZY!
                </h4>
                <p className="text-slate-200 text-xs mt-2 mb-4 leading-relaxed font-chakra">
                  Catch falling Meat <PixelMeatIcon className="w-4 h-4 inline align-text-bottom" /> and Pills{' '}
                  <PixelVitaminIcon className="w-4 h-4 inline align-text-bottom" />. Dodge Bad Meat{' '}
                  <PixelBadMeatIcon className="w-4 h-4 inline align-text-bottom" /> to avoid getting stunned!
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className="w-full min-h-[46px] bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-xs px-5 py-3 rounded-lg border-2 border-amber-200 shadow-[0_4px_0_#92400e] active:translate-y-0.5 active:shadow-[0_2px_0_#92400e] transition-all cursor-pointer whitespace-nowrap"
                >
                  START GAME
                </button>
              </div>
            </div>
          )}

          {/* Game Over Screen */}
          {isGameOver && (
            <div className="absolute inset-0 z-30 bg-slate-950/75 flex flex-col items-center justify-center p-5 text-center">
              <div className="w-full max-w-xs bg-[#0b1424]/95 border-2 border-emerald-400/75 rounded-xl p-4 shadow-[0_4px_0_rgba(2,6,23,0.95)] flex flex-col items-center">
                <Trophy className="w-10 h-10 text-amber-300 mb-1.5" />
                <h4 className="font-pixel text-xs text-white tracking-wide">FEAST COMPLETE!</h4>
                <div className="font-pixel text-sm text-amber-300 mt-2 tabular-nums">
                  SCORE: {score}
                </div>
                <div className="w-full bg-slate-950 border-2 border-slate-800 rounded-lg p-2.5 my-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs font-chakra tabular-nums">
                  <span className="text-amber-300 font-bold inline-flex items-center gap-1">
                    <PixelMeatIcon className="w-4 h-4" /> +{Math.floor(score / 30) + 1} Meat
                  </span>
                  <span className="text-purple-300 font-bold inline-flex items-center gap-1">
                    <PixelVitaminIcon className="w-4 h-4" /> +{vitaminsCaught} Vit
                  </span>
                  <span className="text-emerald-300 font-bold">+{score * 2} Bits</span>
                </div>
                <button
                  type="button"
                  onClick={handleClaimReward}
                  className="w-full min-h-[46px] bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-pixel text-xs px-5 py-3 rounded-lg border-2 border-emerald-200 shadow-[0_4px_0_#065f46] active:translate-y-0.5 active:shadow-[0_2px_0_#065f46] transition-all cursor-pointer whitespace-nowrap"
                >
                  CLAIM REWARDS
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick controls hint */}
        <div className="text-center text-[10px] font-chakra text-slate-400 mt-2.5">
          Slide, tap, or press Left / Right Arrow keys to steer your Digimon
        </div>
      </div>
    </div>
  );
};
