import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { motion } from 'motion/react';
import { ArrowLeft, Brain, Cpu, Play, RotateCcw, Trophy, X, Zap } from 'lucide-react';
import { DigimonSpecies, FirewallBreakerResult, PartnerAuraId } from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';
import { PixelFirewallShield, PixelVirusBug } from './PixelArcadeSprites';
import { PixelStageBackdrop } from './PixelStageBackdrop';
import serverCoreBg from '../assets/images/rhythm_firewall_server_bg_1797706064776.jpg';
import { sound, triggerHaptic } from '../utils/audio';

interface FirewallBreakerGameProps {
  isOpen: boolean;
  onClose: () => void;
  species?: DigimonSpecies;
  auraId?: PartnerAuraId;
  bestScore?: number;
  onGameComplete: (result: FirewallBreakerResult) => void;
}

const GRID_SIZE = 4;
const GAME_DURATION_SEC = 30;

function toggleCrossCell(board: boolean[], idx: number): boolean[] {
  const next = [...board];
  const row = Math.floor(idx / GRID_SIZE);
  const col = idx % GRID_SIZE;
  const targets = [idx];
  if (row > 0) targets.push((row - 1) * GRID_SIZE + col);
  if (row < GRID_SIZE - 1) targets.push((row + 1) * GRID_SIZE + col);
  if (col > 0) targets.push(row * GRID_SIZE + (col - 1));
  if (col < GRID_SIZE - 1) targets.push(row * GRID_SIZE + (col + 1));

  for (const t of targets) {
    next[t] = !next[t];
  }
  return next;
}

function generateSolvableBoard(boardIndex: number): boolean[] {
  // Higher boards apply slightly deeper scrambles while staying quick and fair
  const scrambleCount = Math.min(6, 3 + Math.floor(boardIndex / 2));
  let board = Array(GRID_SIZE * GRID_SIZE).fill(false) as boolean[];
  const indices = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => i);

  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  for (let i = 0; i < scrambleCount; i++) {
    board = toggleCrossCell(board, indices[i]);
  }

  // Guarantee at least one corrupted virus node exists
  if (board.every((cell) => !cell)) {
    board = toggleCrossCell(board, Math.floor(Math.random() * (GRID_SIZE * GRID_SIZE)));
  }

  return board;
}

function computeRankLabel(score: number, boardsCleared: number): 'S' | 'A' | 'B' | 'C' {
  if (boardsCleared >= 4 || score >= 620) return 'S';
  if (boardsCleared >= 2 || score >= 340) return 'A';
  if (boardsCleared >= 1 || score >= 150) return 'B';
  return 'C';
}

export const FirewallBreakerGame: React.FC<FirewallBreakerGameProps> = ({
  isOpen,
  onClose,
  species,
  auraId,
  bestScore = 0,
  onGameComplete,
}) => {
  const goBack = useModalBack();
  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [board, setBoard] = useState<boolean[]>(() => generateSolvableBoard(0));
  const [boardsCleared, setBoardsCleared] = useState<number>(0);
  const [movesOnBoard, setMovesOnBoard] = useState<number>(0);
  const [nodesPurged, setNodesPurged] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(GAME_DURATION_SEC);
  const [clearFlash, setClearFlash] = useState<boolean>(false);
  const [lastTappedIdx, setLastTappedIdx] = useState<number | null>(null);
  const [finalResult, setFinalResult] = useState<FirewallBreakerResult | null>(null);

  const scoreRef = useRef<number>(0);
  const boardsClearedRef = useRef<number>(0);
  const nodesPurgedRef = useRef<number>(0);
  const timeLeftRef = useRef<number>(GAME_DURATION_SEC);
  const completedRef = useRef<boolean>(false);

  const resetRunState = useCallback(() => {
    scoreRef.current = 0;
    boardsClearedRef.current = 0;
    nodesPurgedRef.current = 0;
    timeLeftRef.current = GAME_DURATION_SEC;
    completedRef.current = false;
    setBoard(generateSolvableBoard(0));
    setBoardsCleared(0);
    setMovesOnBoard(0);
    setNodesPurged(0);
    setScore(0);
    setTimeLeft(GAME_DURATION_SEC);
    setClearFlash(false);
    setLastTappedIdx(null);
    setFinalResult(null);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setPhase('ready');
      resetRunState();
    }
  }, [isOpen, resetRunState]);

  const finishGame = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    const totalScore = Math.max(0, Math.round(scoreRef.current));
    const cleared = boardsClearedRef.current;
    const purged = nodesPurgedRef.current;
    const rankLabel = computeRankLabel(totalScore, cleared);

    const brainsGain = Math.max(2, Math.min(14, 2 + cleared * 2 + Math.floor(totalScore / 180)));
    const defenseGain = Math.max(1, Math.min(10, 1 + cleared + Math.floor(purged / 14)));
    const bitsGain = Math.max(25, Math.min(260, 25 + cleared * 40 + Math.round(totalScore / 10)));
    const expGain = Math.max(12, Math.min(140, 12 + cleared * 22 + Math.floor(totalScore / 16)));
    const shardsGained = cleared >= 3 ? 2 : cleared >= 1 ? 1 : 0;

    const result: FirewallBreakerResult = {
      score: totalScore,
      boardsCleared: cleared,
      nodesPurged: purged,
      brainsGain,
      defenseGain,
      bitsGain,
      expGain,
      shardsGained,
      rankLabel,
    };

    setFinalResult(result);
    setPhase('summary');
    sound.playSuccess();
    onGameComplete(result);
  }, [onGameComplete]);

  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    let lastTs = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.25, Math.max(0.05, (now - lastTs) / 1000));
      lastTs = now;
      timeLeftRef.current = Math.max(0, timeLeftRef.current - dt);
      setTimeLeft(timeLeftRef.current);
      if (timeLeftRef.current <= 0) {
        window.clearInterval(timer);
        finishGame();
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [isOpen, phase, finishGame]);

  const handleCellTap = (idx: number) => {
    if (phase !== 'playing' || clearFlash) return;

    const prevCorrupted = board.filter(Boolean).length;
    const nextBoard = toggleCrossCell(board, idx);
    const nextCorrupted = nextBoard.filter(Boolean).length;
    const newlyClearedNodes = Math.max(0, prevCorrupted - nextCorrupted);

    setLastTappedIdx(idx);
    setMovesOnBoard((m) => m + 1);

    if (newlyClearedNodes > 0) {
      nodesPurgedRef.current += newlyClearedNodes;
      setNodesPurged(nodesPurgedRef.current);
      scoreRef.current += newlyClearedNodes * 12;
    }

    if (nextCorrupted === 0) {
      // Sector purged!
      const nextClearedCount = boardsClearedRef.current + 1;
      boardsClearedRef.current = nextClearedCount;
      setBoardsCleared(nextClearedCount);

      const efficiencyBonus = Math.max(30, 120 - movesOnBoard * 10);
      const speedBonus = Math.round(timeLeftRef.current * 2);
      scoreRef.current += 100 + efficiencyBonus + speedBonus;
      setScore(scoreRef.current);

      // Award +2s time extension for clearing a board (capped at 30s)
      timeLeftRef.current = Math.min(GAME_DURATION_SEC, timeLeftRef.current + 2);
      setTimeLeft(timeLeftRef.current);

      setBoard(nextBoard);
      setClearFlash(true);
      sound.playSuccess();
      triggerHaptic('medium');

      window.setTimeout(() => {
        setClearFlash(false);
        setMovesOnBoard(0);
        setBoard(generateSolvableBoard(nextClearedCount));
      }, 320);
      return;
    }

    setScore(scoreRef.current);
    setBoard(nextBoard);
    sound.playButton();
    triggerHaptic('light');
  };

  const handleRefreshSector = () => {
    if (phase !== 'playing' || clearFlash) return;
    // Slight 2-second time cost to reroll a tricky grid
    timeLeftRef.current = Math.max(1, timeLeftRef.current - 2);
    setTimeLeft(timeLeftRef.current);
    setMovesOnBoard(0);
    setBoard(generateSolvableBoard(boardsClearedRef.current));
    sound.playButton();
    triggerHaptic('light');
  };

  if (!isOpen) return null;

  const corruptedCount = board.filter(Boolean).length;
  const timeRatioPct = Math.max(0, Math.min(100, (timeLeft / GAME_DURATION_SEC) * 100));

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/90 backdrop-blur-md android-safe-modal"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-[#0d1626] border-2 border-indigo-400/70 p-4 sm:p-5 shadow-[0_6px_0_rgba(2,6,23,0.9),0_0_32px_rgba(99,102,241,0.24)] space-y-4"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => goBack(() => {
                sound.playButton();
                onClose();
              })}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h3 className="font-chakra font-bold text-white text-base sm:text-lg truncate">
                FIREWALL BREAKER
              </h3>
              <p className="text-[11px] font-chakra text-indigo-300 truncate">
                4×4 Logic Purge · Brains, Defense &amp; Data Shards
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close Firewall Breaker"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Ready Phase */}
        {phase === 'ready' && (
          <div className="space-y-4 text-center">
            <div className="relative rounded-xl border-2 border-indigo-400/55 overflow-hidden p-4 sm:p-5 flex flex-col items-center gap-3">
              <PixelStageBackdrop
                src={serverCoreBg}
                alt="Digital Core server vault"
                fallbackClassName="bg-slate-950"
                scrimClassName="bg-indigo-950/65"
                imgClassName="hue-rotate-15"
              />
              <div className="relative z-20 [image-rendering:pixelated]">
                <DigimonSprite species={species} action="idle" scale={2} auraId={auraId} />
              </div>
              <div className="relative z-20 space-y-1.5 max-w-sm">
                <h4 className="font-pixel text-xs text-cyan-200 tracking-wide drop-shadow-[0_2px_0_rgba(2,6,23,0.95)]">
                  PURGE VIRUS NODES!
                </h4>
                <p className="text-xs font-chakra text-slate-200 leading-relaxed">
                  Tapping a sector flips that tile and its <strong>4 neighbors</strong> (Up, Down, Left, Right). Turn every node into a cyan shield to breach the firewall!
                </p>
              </div>
              <div className="relative z-20 grid grid-cols-3 gap-2 w-full text-[11px] font-chakra pt-1">
                <div className="p-2 rounded-lg bg-[#071122]/90 border-2 border-cyan-500/35 text-cyan-200 font-semibold">
                  +Brains &amp; DEF
                </div>
                <div className="p-2 rounded-lg bg-[#071122]/90 border-2 border-amber-500/35 text-amber-200 font-semibold">
                  +2s Per Clear
                </div>
                <div className="p-2 rounded-lg bg-[#071122]/90 border-2 border-fuchsia-500/35 text-fuchsia-200 font-semibold">
                  Data Shards
                </div>
              </div>
              {bestScore > 0 && (
                <div className="relative z-20 text-[10px] font-pixel text-indigo-200 tabular-nums drop-shadow-[0_2px_0_rgba(2,6,23,0.95)]">
                  BEST: {bestScore.toLocaleString()} PTS
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playButton();
                triggerHaptic('medium');
                resetRunState();
                setPhase('playing');
              }}
              className="w-full min-h-[48px] rounded-lg bg-indigo-400 hover:bg-indigo-300 text-slate-950 font-pixel text-xs border-2 border-indigo-200 shadow-[0_4px_0_#3730a3] active:translate-y-0.5 active:shadow-[0_2px_0_#3730a3] flex items-center justify-center gap-2 cursor-pointer transition-all whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>BREACH FIREWALL (30S)</span>
            </button>
          </div>
        )}

        {/* Playing Phase */}
        {phase === 'playing' && (
          <div className="space-y-3">
            {/* Compact HUD */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-xl bg-slate-950/90 border border-slate-800">
                <div className="font-pixel text-[8px] text-slate-400">SCORE</div>
                <div className="font-chakra font-bold text-sm text-indigo-300 tabular-nums">
                  {score.toLocaleString()}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/90 border border-slate-800">
                <div className="font-pixel text-[8px] text-slate-400">CLEARED</div>
                <div className="font-chakra font-bold text-sm text-emerald-300 tabular-nums">
                  {boardsCleared} {boardsCleared === 1 ? 'Board' : 'Boards'}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/90 border border-slate-800">
                <div className="font-pixel text-[8px] text-slate-400">TIME LEFT</div>
                <div
                  className={`font-chakra font-bold text-sm tabular-nums ${
                    timeLeft <= 6 ? 'text-rose-400 animate-pulse' : 'text-cyan-300'
                  }`}
                >
                  {timeLeft.toFixed(1)}s
                </div>
              </div>
            </div>

            {/* Timer Bar */}
            <div className="w-full h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  timeLeft <= 6 ? 'bg-rose-500' : 'bg-indigo-400'
                }`}
                style={{ width: `${timeRatioPct}%` }}
              />
            </div>

            {/* Status Strip */}
            <div className="flex items-center justify-between text-xs font-chakra px-1">
              <span className="text-slate-300">
                Active Viruses:{' '}
                <strong className={corruptedCount === 0 ? 'text-emerald-300' : 'text-rose-400'}>
                  {corruptedCount}/16
                </strong>
              </span>
              <span className="text-slate-400 tabular-nums">Moves: {movesOnBoard}</span>
            </div>

            {/* 4x4 Interactive Grid */}
            <div
              className={`relative p-3 rounded-xl border-2 overflow-hidden transition-colors ${
                clearFlash
                  ? 'border-emerald-300 shadow-lg shadow-emerald-500/25'
                  : 'border-indigo-400/60'
              }`}
            >
              <PixelStageBackdrop
                src={serverCoreBg}
                alt="Digital Core firewall vault"
                fallbackClassName="bg-slate-950"
                scrimClassName={clearFlash ? 'bg-emerald-950/60' : 'bg-indigo-950/62'}
                imgClassName="hue-rotate-15"
              />
              <div className="relative z-20 grid grid-cols-4 gap-2 max-w-[320px] mx-auto">
                {board.map((isVirus, idx) => {
                  const isLastTapped = lastTappedIdx === idx;
                  return (
                    <motion.button
                      key={idx}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => handleCellTap(idx)}
                      aria-label={`Sector ${idx + 1}: ${isVirus ? 'Virus' : 'Clean'}`}
                      className={`aspect-square min-h-[60px] rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer transition-all select-none shadow-[0_3px_0_rgba(2,6,23,0.9)] ${
                        clearFlash
                          ? 'bg-emerald-900/85 border-emerald-300 text-emerald-100'
                          : isVirus
                          ? 'bg-rose-950/88 hover:bg-rose-900/90 border-rose-400 text-rose-200'
                          : 'bg-[#071528]/88 hover:bg-cyan-950/90 border-cyan-400/75 text-cyan-200'
                      } ${isLastTapped ? 'ring-2 ring-white/60' : ''}`}
                    >
                      {isVirus ? (
                        <PixelVirusBug className="w-8 h-8" />
                      ) : (
                        <PixelFirewallShield className="w-7 h-7" />
                      )}
                      <span className="font-pixel text-[7px] mt-1 tracking-wider">
                        {isVirus ? 'VIRUS' : 'SAFE'}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Utility Footer */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                  <DigimonSprite
                    species={species}
                    action={clearFlash ? 'happy' : 'idle'}
                    scale={0.75}
                    auraId={auraId}
                  />
                </div>
                <span className="text-[11px] font-chakra text-slate-400 truncate">
                  {clearFlash
                    ? 'Sector cleared! +2.0s & Loading next grid...'
                    : 'Tap a node to flip it + its 4 orthogonal neighbors'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleRefreshSector}
                className="min-h-[38px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-chakra font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                title="Generate a fresh 4x4 grid (-2s)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Grid (-2s)</span>
              </button>
            </div>
          </div>
        )}

        {/* Summary Phase */}
        {phase === 'summary' && finalResult && (
          <div className="p-5 rounded-xl bg-slate-950/90 border-2 border-emerald-500/45 text-center space-y-4">
            <div className="flex items-center justify-center gap-3">
              <Trophy className="w-9 h-9 text-amber-400" />
              <div className="px-3 py-1 rounded-xl bg-indigo-500/20 border border-indigo-400/50 font-pixel text-sm text-indigo-200">
                RANK {finalResult.rankLabel}
              </div>
            </div>

            <div>
              <h4 className="font-chakra font-bold text-white text-xl tabular-nums">
                {finalResult.score.toLocaleString()} Points
              </h4>
              <p className="text-xs font-chakra text-slate-400 mt-0.5 tabular-nums">
                {finalResult.boardsCleared} Firewalls Breached · {finalResult.nodesPurged} Nodes Purged ·{' '}
                {finalResult.score > bestScore
                  ? 'New Personal Best!'
                  : `Best: ${bestScore.toLocaleString()}`}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-chakra tabular-nums">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-indigo-300 font-bold flex items-center justify-center gap-1.5">
                <Brain className="w-3.5 h-3.5" />
                <span>+{finalResult.brainsGain} Brains · +{finalResult.defenseGain} DEF</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-amber-300 font-bold">
                +{finalResult.bitsGain} Bits
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-cyan-300 font-bold flex items-center justify-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                <span>+{finalResult.expGain} Battle EXP</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-fuchsia-300 font-bold">
                {finalResult.shardsGained > 0
                  ? `+${finalResult.shardsGained} Data Shard${finalResult.shardsGained > 1 ? 's' : ''}`
                  : 'Clear 1+ Grid for Shards'}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  resetRunState();
                  setPhase('playing');
                }}
                className="min-h-[44px] rounded-xl bg-indigo-400 hover:bg-indigo-300 text-slate-950 font-chakra font-bold text-sm cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  onClose();
                }}
                className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-chakra font-bold text-sm cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
