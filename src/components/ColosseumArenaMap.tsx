import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Award, Compass, Flame, Layers, Swords } from 'lucide-react';
import { DigimonSpecies } from '../types/digimon';
import { BATTLE_ENERGY_COST } from '../utils/carePacing';
import { sound, triggerHaptic } from '../utils/audio';
import { DigimonSprite } from './DigimonSprite';

export type ColosseumArenaModeId = 'quick' | 'adventure' | 'grandPrix' | 'spire' | 'trials';

interface ColosseumArenaMapProps {
  species?: DigimonSpecies;
  partnerName: string;
  canStartQuickMatch: boolean;
  quickMatchStatusLabel?: string;
  bonusBitsPct?: number;
  spireBestFloor: number;
  grandPrixTitles: number;
  trialsCleared: number;
  hasAdventure: boolean;
  hasSpire: boolean;
  hasGrandPrix: boolean;
  hasTrials: boolean;
  onSelectMode: (modeId: ColosseumArenaModeId) => void;
}

interface ArenaGateSpec {
  id: ColosseumArenaModeId;
  x: number;
  y: number;
  title: string;
  subtitle: string;
  ringClass: string;
  activeRingClass: string;
  badgeClass: string;
  iconWrapClass: string;
  pathColor: string;
}

const ARENA_GATES: ArenaGateSpec[] = [
  {
    id: 'quick',
    x: 50,
    y: 17,
    title: 'Arena Duel',
    subtitle: `${BATTLE_ENERGY_COST} EN · Rival`,
    ringClass: 'border-amber-400/65 bg-indigo-950/85 hover:border-amber-300',
    activeRingClass: 'border-amber-200 bg-amber-900/85 shadow-[0_0_20px_rgba(251,191,36,0.65)]',
    badgeClass: 'bg-amber-500/25 text-amber-200 border-amber-400/55',
    iconWrapClass: 'bg-amber-500/20 border-amber-400/55 text-amber-200',
    pathColor: '#fbbf24',
  },
  {
    id: 'adventure',
    x: 18,
    y: 38,
    title: 'Adventure',
    subtitle: '7 Biomes',
    ringClass: 'border-emerald-400/55 bg-emerald-950/80 hover:border-emerald-300',
    activeRingClass: 'border-emerald-300 bg-emerald-900/90 shadow-[0_0_16px_rgba(52,211,153,0.6)]',
    badgeClass: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    iconWrapClass: 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200',
    pathColor: '#34d399',
  },
  {
    id: 'grandPrix',
    x: 82,
    y: 38,
    title: 'Grand Prix',
    subtitle: '4-Round Cup',
    ringClass: 'border-yellow-400/55 bg-amber-950/80 hover:border-yellow-300',
    activeRingClass: 'border-yellow-300 bg-amber-900/90 shadow-[0_0_16px_rgba(250,204,21,0.6)]',
    badgeClass: 'bg-yellow-500/25 text-yellow-200 border-yellow-400/50',
    iconWrapClass: 'bg-yellow-500/20 border-yellow-400/45 text-yellow-200',
    pathColor: '#facc15',
  },
  {
    id: 'spire',
    x: 20,
    y: 78,
    title: 'Spire',
    subtitle: 'Endless',
    ringClass: 'border-purple-400/55 bg-purple-950/80 hover:border-purple-300',
    activeRingClass: 'border-purple-300 bg-purple-900/90 shadow-[0_0_16px_rgba(192,132,252,0.6)]',
    badgeClass: 'bg-purple-500/25 text-purple-200 border-purple-400/50',
    iconWrapClass: 'bg-purple-500/20 border-purple-400/45 text-purple-200',
    pathColor: '#c084fc',
  },
  {
    id: 'trials',
    x: 80,
    y: 78,
    title: 'Trials',
    subtitle: 'Elemental',
    ringClass: 'border-rose-400/55 bg-rose-950/80 hover:border-rose-300',
    activeRingClass: 'border-rose-300 bg-rose-900/90 shadow-[0_0_16px_rgba(251,113,133,0.6)]',
    badgeClass: 'bg-rose-500/25 text-rose-200 border-rose-400/50',
    iconWrapClass: 'bg-rose-500/20 border-rose-400/45 text-rose-200',
    pathColor: '#fb7185',
  },
];

// Decorative spectator dot positions placed along the outer stadium stands
const CROWD_DOTS = [
  { x: 10, y: 14, c: '#fde68a' }, { x: 15, y: 10, c: '#93c5fd' }, { x: 22, y: 8, c: '#fca5a5' },
  { x: 29, y: 6, c: '#cbd5e1' }, { x: 36, y: 5, c: '#fcd34d' }, { x: 64, y: 5, c: '#67e8f9' },
  { x: 71, y: 6, c: '#fca5a5' }, { x: 78, y: 8, c: '#fde68a' }, { x: 85, y: 10, c: '#c4b5fd' },
  { x: 90, y: 14, c: '#93c5fd' }, { x: 5, y: 26, c: '#cbd5e1' }, { x: 95, y: 26, c: '#fcd34d' },
  { x: 4, y: 56, c: '#fca5a5' }, { x: 96, y: 56, c: '#67e8f9' }, { x: 7, y: 68, c: '#fde68a' },
  { x: 93, y: 68, c: '#c4b5fd' }, { x: 34, y: 93, c: '#93c5fd' }, { x: 44, y: 95, c: '#fcd34d' },
  { x: 56, y: 95, c: '#fca5a5' }, { x: 66, y: 93, c: '#67e8f9' },
];

function renderGateIcon(id: ColosseumArenaModeId) {
  switch (id) {
    case 'quick':
      return <Swords className="w-5 h-5" />;
    case 'adventure':
      return <Compass className="w-5 h-5" />;
    case 'grandPrix':
      return <Award className="w-5 h-5" />;
    case 'spire':
      return <Layers className="w-5 h-5" />;
    case 'trials':
    default:
      return <Flame className="w-5 h-5" />;
  }
}

export const ColosseumArenaMap: React.FC<ColosseumArenaMapProps> = ({
  species,
  partnerName,
  canStartQuickMatch,
  quickMatchStatusLabel,
  bonusBitsPct = 0,
  spireBestFloor,
  grandPrixTitles,
  trialsCleared,
  hasAdventure,
  hasSpire,
  hasGrandPrix,
  hasTrials,
  onSelectMode,
}) => {
  const [petPos, setPetPos] = useState<{ x: number; y: number }>({ x: 50, y: 54 });
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [petAction, setPetAction] = useState<'idle' | 'walk' | 'happy'>('idle');
  const [targetModeId, setTargetModeId] = useState<ColosseumArenaModeId | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const visibleGates = ARENA_GATES.filter((g) => {
    if (g.id === 'adventure') return hasAdventure;
    if (g.id === 'spire') return hasSpire;
    if (g.id === 'grandPrix') return hasGrandPrix;
    if (g.id === 'trials') return hasTrials;
    return true;
  });

  const handleGateClick = (gate: ArenaGateSpec) => {
    if (gate.id === 'quick' && !canStartQuickMatch) {
      sound.playHardwareButton('cancel');
      return;
    }
    clearTimers();
    const dx = gate.x - 50;
    const dy = gate.y - 54;
    const walkX = 50 + dx * 0.56;
    const walkY = 54 + dy * 0.56;

    sound.playButton();
    triggerHaptic('light');
    setTargetModeId(gate.id);
    setFacing(walkX < petPos.x ? 'left' : walkX > petPos.x ? 'right' : facing);
    setPetAction('walk');
    setPetPos({ x: walkX, y: walkY });

    const tArrive = window.setTimeout(() => {
      setPetAction('happy');
      triggerHaptic('medium');
      const tEnter = window.setTimeout(() => {
        onSelectMode(gate.id);
        setTargetModeId(null);
        setPetAction('idle');
        setPetPos({ x: 50, y: 54 });
      }, 200);
      timersRef.current.push(tEnter);
    }, 520);
    timersRef.current.push(tArrive);
  };

  const getSubtitle = (gate: ArenaGateSpec): string => {
    if (gate.id === 'quick') {
      if (!canStartQuickMatch && quickMatchStatusLabel) return quickMatchStatusLabel;
      return bonusBitsPct > 0 ? `+${bonusBitsPct}% Bits` : `${BATTLE_ENERGY_COST} EN · Duel`;
    }
    if (gate.id === 'spire') return `Best F${spireBestFloor}`;
    if (gate.id === 'grandPrix') return `${grandPrixTitles} Titles`;
    if (gate.id === 'trials') return `${trialsCleared} Cleared`;
    return gate.subtitle;
  };

  const targetGate = targetModeId ? ARENA_GATES.find((g) => g.id === targetModeId) : undefined;

  return (
    <div className="space-y-2">
      <div
        className="relative w-full h-[312px] sm:h-[344px] rounded-2xl border-2 border-amber-700/75 overflow-hidden select-none shadow-inner"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 54%, #6b533b 0%, #4b392c 36%, #2b2122 68%, #161117 100%)',
        }}
      >
        {/* Subtle stone & sand arena floor SVG: tiered amphitheater seating, chalk ring, spoke paths */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {/* Outer amphitheater seating tiers */}
          <ellipse cx="50" cy="54" rx="49" ry="46" fill="none" stroke="rgba(180, 145, 108, 0.22)" strokeWidth="2.2" />
          <ellipse cx="50" cy="54" rx="43" ry="40" fill="none" stroke="rgba(180, 145, 108, 0.28)" strokeWidth="1.4" />
          <ellipse cx="50" cy="54" rx="37" ry="34" fill="rgba(217, 179, 130, 0.08)" stroke="rgba(234, 199, 148, 0.42)" strokeWidth="1.1" />

          {/* Stadium radial sand floor segments */}
          <ellipse cx="50" cy="54" rx="22" ry="19" fill="rgba(234, 199, 148, 0.14)" stroke="rgba(255, 241, 204, 0.45)" strokeWidth="0.7" />
          <ellipse cx="50" cy="54" rx="11" ry="9.5" fill="rgba(251, 191, 36, 0.12)" stroke="rgba(253, 224, 71, 0.45)" strokeWidth="0.6" />
          <line x1="14" y1="54" x2="86" y2="54" stroke="rgba(255, 241, 204, 0.18)" strokeWidth="0.5" strokeDasharray="1.8 1.5" />

          {/* Glowing spoke walkways from center ring to each Colosseum gate */}
          {visibleGates.map((gate) => {
            const isTarget = targetModeId === gate.id;
            return (
              <line
                key={`arena-path-${gate.id}`}
                x1="50"
                y1="54"
                x2={gate.x}
                y2={gate.y}
                stroke={isTarget ? gate.pathColor : 'rgba(245, 210, 152, 0.34)'}
                strokeWidth={isTarget ? 2.5 : 1.7}
                strokeDasharray={isTarget ? 'none' : '2.2 1.6'}
                strokeLinecap="round"
                opacity={isTarget ? 0.95 : 0.72}
              />
            );
          })}

          {/* Spectator silhouettes / crowd light sparkles in upper stands */}
          {CROWD_DOTS.map((d, i) => (
            <circle
              key={`crowd-${i}`}
              cx={d.x}
              cy={d.y}
              r={i % 3 === 0 ? 0.95 : 0.72}
              fill={d.c}
              opacity={i % 2 === 0 ? 0.45 : 0.28}
            />
          ))}
        </svg>

        {/* Corner flickering arena braziers */}
        <span
          aria-hidden="true"
          className="absolute top-3 left-3 w-3.5 h-3.5 rounded-full bg-orange-400/80 shadow-[0_0_14px_rgba(251,146,60,0.95)] animate-pulse pointer-events-none"
        />
        <span
          aria-hidden="true"
          className="absolute top-3 right-3 w-3.5 h-3.5 rounded-full bg-orange-400/80 shadow-[0_0_14px_rgba(251,146,60,0.95)] animate-pulse pointer-events-none"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-3 left-3 w-3 h-3 rounded-full bg-amber-400/75 shadow-[0_0_12px_rgba(251,191,36,0.9)] animate-pulse pointer-events-none"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-3 right-3 w-3 h-3 rounded-full bg-amber-400/75 shadow-[0_0_12px_rgba(251,191,36,0.9)] animate-pulse pointer-events-none"
        />

        {/* Colosseum Gate Nodes */}
        {visibleGates.map((gate) => {
          const disabled = gate.id === 'quick' && !canStartQuickMatch;
          const isTarget = targetModeId === gate.id;
          return (
            <button
              key={gate.id}
              type="button"
              disabled={disabled}
              onClick={() => handleGateClick(gate)}
              style={{
                left: `${gate.x}%`,
                top: `${gate.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute z-10 w-[94px] sm:w-[108px] px-1.5 py-1.5 rounded-2xl border-2 backdrop-blur-sm flex flex-col items-center justify-center gap-0.5 transition-all ${
                disabled
                  ? 'opacity-50 cursor-not-allowed border-slate-700 bg-slate-950/80'
                  : isTarget
                  ? `cursor-pointer scale-105 ${gate.activeRingClass}`
                  : `cursor-pointer active:scale-95 ${gate.ringClass}`
              }`}
            >
              <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${gate.iconWrapClass}`}>
                {renderGateIcon(gate.id)}
              </div>
              <span className="font-chakra font-bold text-white text-[10.5px] leading-tight whitespace-nowrap">
                {gate.title}
              </span>
              <span className={`px-1.5 py-0.5 rounded-md border font-chakra font-bold text-[8.5px] leading-none whitespace-nowrap ${gate.badgeClass}`}>
                {getSubtitle(gate)}
              </span>
            </button>
          );
        })}

        {/* Partner Digimon standing in the center Colosseum ring */}
        <motion.div
          animate={{
            left: `${petPos.x}%`,
            top: `${petPos.y}%`,
          }}
          transition={{
            duration: petAction === 'walk' ? 0.52 : 0.25,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{ transform: 'translate(-50%, -50%)' }}
          className="absolute z-20 flex flex-col items-center pointer-events-none"
        >
          <DigimonSprite
            species={species}
            action={petAction}
            facing={facing}
            scale={0.96}
            showMoodIndicator={false}
          />
          <div className="w-11 h-2.5 -mt-1 rounded-full bg-black/50 blur-[1px]" />
        </motion.div>
      </div>

      {/* Compact Arena Hint Bar matching TrainingGymMap */}
      <div className="px-3 py-1.5 rounded-xl bg-slate-950/85 border border-amber-500/30 flex items-center justify-between gap-2 text-[11px] font-chakra">
        <span className="text-amber-100 truncate">
          {targetGate
            ? `${partnerName} is entering ${targetGate.title}...`
            : `Tap an arena gate for ${partnerName} to walk over and compete!`}
        </span>
        <span className="text-amber-300 font-bold shrink-0 tabular-nums">
          {BATTLE_ENERGY_COST}⚡ / duel
        </span>
      </div>
    </div>
  );
};
