import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { DigimonSpecies, PetState, TrainingStatKey } from '../types/digimon';
import {
  GYM_STATIONS,
  getStationPreferenceMultiplier,
} from '../data/battleTechniques';
import { TRAINING_ENERGY_COST } from '../utils/carePacing';
import { formatWeatherBonusTag, normalizeRoomWeather } from '../utils/roomWeather';
import { sound, triggerHaptic } from '../utils/audio';
import { DigimonSprite } from './DigimonSprite';

interface TrainingGymMapProps {
  species?: DigimonSpecies;
  partnerName: string;
  roomWeather?: PetState['roomWeather'];
  hasEnoughEnergy: boolean;
  onSelectStation: (statKey: TrainingStatKey) => void;
}

interface NodeCoord {
  x: number; // percent 0..100
  y: number; // percent 0..100
  shortLabel: string;
  ringClass: string;
  activeRingClass: string;
  badgeClass: string;
  pathColor: string;
}

const STATION_MAP_LAYOUT: Record<TrainingStatKey, NodeCoord> = {
  hp: {
    x: 18,
    y: 22,
    shortLabel: 'HP',
    ringClass: 'border-emerald-400/50 bg-emerald-950/75 hover:border-emerald-300',
    activeRingClass: 'border-emerald-300 bg-emerald-900/90 shadow-[0_0_16px_rgba(52,211,153,0.55)]',
    badgeClass: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    pathColor: '#34d399',
  },
  mp: {
    x: 50,
    y: 16,
    shortLabel: 'MP',
    ringClass: 'border-cyan-400/50 bg-cyan-950/75 hover:border-cyan-300',
    activeRingClass: 'border-cyan-300 bg-cyan-900/90 shadow-[0_0_16px_rgba(34,211,238,0.55)]',
    badgeClass: 'bg-cyan-500/25 text-cyan-200 border-cyan-400/50',
    pathColor: '#22d3ee',
  },
  offense: {
    x: 82,
    y: 22,
    shortLabel: 'OFF',
    ringClass: 'border-rose-400/50 bg-rose-950/75 hover:border-rose-300',
    activeRingClass: 'border-rose-300 bg-rose-900/90 shadow-[0_0_16px_rgba(251,113,133,0.55)]',
    badgeClass: 'bg-rose-500/25 text-rose-200 border-rose-400/50',
    pathColor: '#fb7185',
  },
  defense: {
    x: 18,
    y: 79,
    shortLabel: 'DEF',
    ringClass: 'border-sky-400/50 bg-sky-950/75 hover:border-sky-300',
    activeRingClass: 'border-sky-300 bg-sky-900/90 shadow-[0_0_16px_rgba(56,189,248,0.55)]',
    badgeClass: 'bg-sky-500/25 text-sky-200 border-sky-400/50',
    pathColor: '#38bdf8',
  },
  speed: {
    x: 50,
    y: 84,
    shortLabel: 'SPD',
    ringClass: 'border-amber-400/50 bg-amber-950/75 hover:border-amber-300',
    activeRingClass: 'border-amber-300 bg-amber-900/90 shadow-[0_0_16px_rgba(251,191,36,0.55)]',
    badgeClass: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
    pathColor: '#fbbf24',
  },
  brains: {
    x: 82,
    y: 79,
    shortLabel: 'BRN',
    ringClass: 'border-violet-400/50 bg-violet-950/75 hover:border-violet-300',
    activeRingClass: 'border-violet-300 bg-violet-900/90 shadow-[0_0_16px_rgba(167,139,250,0.55)]',
    badgeClass: 'bg-violet-500/25 text-violet-200 border-violet-400/50',
    pathColor: '#a78bfa',
  },
};

const PIXEL_STYLE: React.CSSProperties = { imageRendering: 'pixelated' };

const StationMapIcon: React.FC<{ statKey: TrainingStatKey }> = ({ statKey }) => {
  if (statKey === 'hp') {
    return (
      <img
        src="/assets/training/boulder.png"
        alt="HP Boulder"
        className="w-10 h-10 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)] pointer-events-none"
        style={PIXEL_STYLE}
      />
    );
  }
  if (statKey === 'mp') {
    return (
      <div className="relative w-10 h-9 rounded-lg overflow-hidden border border-cyan-300/45 bg-sky-950 shadow-inner pointer-events-none">
        <img
          src="/assets/training/waterfall-cliff.png"
          alt="MP Waterfall"
          className="w-full h-full object-cover object-center scale-125"
          style={PIXEL_STYLE}
        />
        <div className="absolute inset-x-1/2 -translate-x-1/2 top-1 bottom-0 w-2.5 bg-gradient-to-b from-cyan-100/95 via-sky-300/85 to-cyan-400/80 opacity-90" />
        <div className="absolute inset-x-0 bottom-0 h-2 bg-gradient-to-t from-cyan-200/85 to-transparent" />
      </div>
    );
  }
  if (statKey === 'offense') {
    return (
      <img
        src="/assets/training/sandbag.png"
        alt="Offense Punching Bag"
        className="w-9 h-10 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)] pointer-events-none"
        style={PIXEL_STYLE}
      />
    );
  }
  if (statKey === 'defense') {
    return (
      <div className="relative w-10 h-10 flex items-center justify-center pointer-events-none">
        <img
          src="/assets/training/punch-cannon.png"
          alt="Defense Rocket Punch"
          className="w-10 h-10 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]"
          style={PIXEL_STYLE}
        />
      </div>
    );
  }
  if (statKey === 'speed') {
    return (
      <img
        src="/assets/training/treadmill-unit.png"
        alt="Speed Treadmill"
        className="w-11 h-9 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)] pointer-events-none"
        style={PIXEL_STYLE}
      />
    );
  }
  return (
    <img
      src="/assets/training/blackboard.png"
      alt="Brains Blackboard"
      className="w-10 h-9 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)] pointer-events-none"
      style={PIXEL_STYLE}
    />
  );
};

export const TrainingGymMap: React.FC<TrainingGymMapProps> = ({
  species,
  partnerName,
  roomWeather,
  hasEnoughEnergy,
  onSelectStation,
}) => {
  const [petPos, setPetPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [petAction, setPetAction] = useState<'idle' | 'walk' | 'happy'>('idle');
  const [targetStationId, setTargetStationId] = useState<TrainingStatKey | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const weatherTheme = normalizeRoomWeather(roomWeather);

  const handleStationClick = (stationId: TrainingStatKey) => {
    if (!hasEnoughEnergy) {
      sound.playHardwareButton('cancel');
      return;
    }
    clearTimers();
    const dest = STATION_MAP_LAYOUT[stationId];
    // Walk to a cozy spot slightly inward from the prop icon so Digimon doesn't hide behind the card
    const dx = dest.x - 50;
    const dy = dest.y - 50;
    const walkX = 50 + dx * 0.62;
    const walkY = 50 + dy * 0.62;

    sound.playButton();
    triggerHaptic('light');
    setTargetStationId(stationId);
    setFacing(walkX < petPos.x ? 'left' : walkX > petPos.x ? 'right' : facing);
    setPetAction('walk');
    setPetPos({ x: walkX, y: walkY });

    const tArrive = window.setTimeout(() => {
      setPetAction('happy');
      triggerHaptic('medium');
      const tEnter = window.setTimeout(() => {
        onSelectStation(stationId);
      }, 210);
      timersRef.current.push(tEnter);
    }, 560);
    timersRef.current.push(tArrive);
  };

  const targetStation = targetStationId
    ? GYM_STATIONS.find((s) => s.id === targetStationId)
    : undefined;

  return (
    <div className="space-y-2">
      <div
        className="relative w-full h-[304px] sm:h-[336px] rounded-2xl border-2 border-emerald-700/70 overflow-hidden select-none shadow-inner"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, #3f6a46 0%, #274f35 48%, #163325 100%)',
        }}
      >
        {/* Subtle Green Gym lawn grid texture */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Weather ambient tint */}
        {weatherTheme === 'sunny' && (
          <div className="absolute inset-0 bg-gradient-to-br from-amber-300/18 via-transparent to-transparent pointer-events-none" />
        )}
        {weatherTheme === 'rainy' && (
          <div className="absolute inset-0 bg-sky-950/35 pointer-events-none" />
        )}
        {weatherTheme === 'snowy' && (
          <div className="absolute inset-0 bg-cyan-100/15 shadow-[inset_0_0_28px_rgba(186,230,253,0.3)] pointer-events-none" />
        )}

        {/* Stone Courtyard Path Spokes connecting center plaza to each station */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          {GYM_STATIONS.map((station) => {
            const coord = STATION_MAP_LAYOUT[station.id];
            const isTarget = targetStationId === station.id;
            return (
              <g key={`path-${station.id}`}>
                {/* Outer border dirt/stone path */}
                <line
                  x1={50}
                  y1={50}
                  x2={coord.x}
                  y2={coord.y}
                  stroke={isTarget ? coord.pathColor : 'rgba(217, 194, 152, 0.34)'}
                  strokeWidth={isTarget ? 2.6 : 2.1}
                  strokeDasharray={isTarget ? 'none' : '2.2 1.6'}
                  strokeLinecap="round"
                  opacity={isTarget ? 0.95 : 0.75}
                />
              </g>
            );
          })}
          {/* Warm circular stone center plaza */}
          <ellipse
            cx={50}
            cy={50}
            rx={15}
            ry={14}
            fill="rgba(214, 194, 156, 0.24)"
            stroke="rgba(234, 214, 178, 0.45)"
            strokeWidth={0.8}
          />
          <ellipse
            cx={50}
            cy={50}
            rx={11.5}
            ry={10.5}
            fill="rgba(16, 40, 29, 0.32)"
            stroke="rgba(234, 214, 178, 0.28)"
            strokeWidth={0.5}
          />
        </svg>

        {/* Decorative courtyard corner shrubs */}
        <span
          aria-hidden="true"
          className="absolute top-2.5 left-2.5 w-3 h-3 rounded-full bg-emerald-500/35 border border-emerald-300/20 pointer-events-none"
        />
        <span
          aria-hidden="true"
          className="absolute top-2.5 right-2.5 w-3 h-3 rounded-full bg-emerald-500/35 border border-emerald-300/20 pointer-events-none"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-2.5 left-2.5 w-3 h-3 rounded-full bg-emerald-500/35 border border-emerald-300/20 pointer-events-none"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-2.5 right-2.5 w-3 h-3 rounded-full bg-emerald-500/35 border border-emerald-300/20 pointer-events-none"
        />

        {/* 6 Surrounding Training Station Nodes */}
        {GYM_STATIONS.map((station) => {
          const coord = STATION_MAP_LAYOUT[station.id];
          const isTarget = targetStationId === station.id;
          const pref = getStationPreferenceMultiplier(station.id, species);
          const weatherTag = formatWeatherBonusTag(roomWeather, station.id);
          const hasBoost = Boolean(weatherTag) || pref.multiplier > 1.0;

          return (
            <button
              key={station.id}
              type="button"
              disabled={!hasEnoughEnergy}
              onClick={() => handleStationClick(station.id)}
              style={{
                left: `${coord.x}%`,
                top: `${coord.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              title={`${station.statLabel} · ${station.stationName}`}
              className={`absolute z-10 w-[86px] sm:w-[98px] px-1.5 py-1.5 rounded-2xl border-2 backdrop-blur-sm flex flex-col items-center justify-center gap-0.5 transition-all ${
                !hasEnoughEnergy
                  ? 'opacity-45 cursor-not-allowed border-slate-700 bg-slate-950/80'
                  : isTarget
                  ? `cursor-pointer scale-105 ${coord.activeRingClass}`
                  : `cursor-pointer active:scale-95 ${coord.ringClass}`
              }`}
            >
              {hasBoost && (
                <span
                  aria-label="Bonus active"
                  className="absolute -top-1.5 -right-1.5 px-1 py-0.5 rounded-full bg-amber-400 text-slate-950 font-chakra font-black text-[8px] leading-none shadow"
                >
                  {weatherTag ? 'WX+' : '★'}
                </span>
              )}
              <StationMapIcon statKey={station.id} />
              <span
                className={`px-1.5 py-0.5 rounded-md border font-chakra font-bold text-[10px] leading-none tracking-wide ${coord.badgeClass}`}
              >
                {coord.shortLabel}
              </span>
            </button>
          );
        })}

        {/* Walking Digimon Avatar in Center Plaza */}
        <motion.div
          animate={{
            left: `${petPos.x}%`,
            top: `${petPos.y}%`,
          }}
          transition={{
            duration: petAction === 'walk' ? 0.56 : 0.25,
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
          <div className="w-10 h-2 -mt-1 rounded-full bg-black/45 blur-[1px]" />
        </motion.div>
      </div>

      {/* Compact contextual map hint bar */}
      <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-emerald-500/25 flex items-center justify-between gap-2 text-[11px] font-chakra">
        <span className="text-emerald-200 truncate">
          {!hasEnoughEnergy
            ? `Rest to reach ${TRAINING_ENERGY_COST} Energy before training.`
            : targetStation
            ? `Walking to ${targetStation.stationName}...`
            : `Tap a station for ${partnerName} to walk over and train!`}
        </span>
        {targetStation ? (
          <span className="text-amber-300 font-bold shrink-0">
            -{TRAINING_ENERGY_COST}⚡
          </span>
        ) : (
          <span className="text-slate-400 shrink-0 tabular-nums">
            {TRAINING_ENERGY_COST}⚡ / session
          </span>
        )}
      </div>
    </div>
  );
};
