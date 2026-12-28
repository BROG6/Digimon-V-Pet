import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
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

interface PlazaLandmarkSpec {
  id: ColosseumArenaModeId;
  x: number;
  y: number;
  title: string;
  subtitle: string;
  badgeClass: string;
  pathColor: string;
  pathBorder: string;
}

const PLAZA_LANDMARKS: PlazaLandmarkSpec[] = [
  {
    id: 'quick',
    x: 50,
    y: 19,
    title: 'Colosseum',
    subtitle: `${BATTLE_ENERGY_COST} EN · Duel`,
    badgeClass: 'bg-amber-950/95 text-amber-200 border-amber-400/70',
    pathColor: '#d6c19e',
    pathBorder: '#7c6244',
  },
  {
    id: 'adventure',
    x: 17,
    y: 38,
    title: 'Adventure',
    subtitle: 'Forest Trail',
    badgeClass: 'bg-emerald-950/95 text-emerald-200 border-emerald-400/65',
    pathColor: '#9c7148',
    pathBorder: '#573a21',
  },
  {
    id: 'grandPrix',
    x: 83,
    y: 38,
    title: 'Grand Prix',
    subtitle: 'Cup Pavilion',
    badgeClass: 'bg-yellow-950/95 text-yellow-200 border-yellow-400/70',
    pathColor: '#be123c',
    pathBorder: '#f59e0b',
  },
  {
    id: 'spire',
    x: 19,
    y: 78,
    title: 'Dark Spire',
    subtitle: 'Endless',
    badgeClass: 'bg-purple-950/95 text-purple-200 border-purple-400/70',
    pathColor: '#58486d',
    pathBorder: '#2a1e3a',
  },
  {
    id: 'trials',
    x: 81,
    y: 78,
    title: 'Trials',
    subtitle: 'Data Portal',
    badgeClass: 'bg-cyan-950/95 text-cyan-200 border-cyan-300/75',
    pathColor: '#0e7490',
    pathBorder: '#67e8f9',
  },
];

/** Crisp pixel-styled Colosseum stadium building with arches, flags, and braziers */
const PixelColosseumBuilding: React.FC = () => (
  <svg
    viewBox="0 0 64 46"
    className="w-[74px] h-[54px] sm:w-[82px] sm:h-[58px] drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)] pointer-events-none"
    shapeRendering="crispEdges"
  >
    {/* Flags on top */}
    <rect x="18" y="2" width="1" height="10" fill="#78350f" />
    <rect x="19" y="2" width="6" height="4" fill="#dc2626" />
    <rect x="20" y="3" width="2" height="2" fill="#fde047" />
    <rect x="45" y="2" width="1" height="10" fill="#78350f" />
    <rect x="39" y="2" width="6" height="4" fill="#dc2626" />
    <rect x="42" y="3" width="2" height="2" fill="#fde047" />
    <rect x="31" y="0" width="2" height="10" fill="#a16207" />
    <rect x="33" y="0" width="7" height="5" fill="#f59e0b" />
    <rect x="35" y="1" width="3" height="2" fill="#fef08a" />

    {/* Upper sandstone rim & broken battlement depth */}
    <rect x="8" y="12" width="48" height="4" fill="#fde68a" />
    <rect x="6" y="14" width="52" height="4" fill="#e7cfa0" />
    <rect x="12" y="12" width="4" height="2" fill="#fffbeb" />
    <rect x="22" y="12" width="6" height="2" fill="#fffbeb" />
    <rect x="36" y="12" width="6" height="2" fill="#fffbeb" />
    <rect x="48" y="12" width="4" height="2" fill="#fffbeb" />

    {/* Middle curved stadium wall */}
    <rect x="4" y="18" width="56" height="10" fill="#d6b98b" />
    <rect x="4" y="18" width="56" height="2" fill="#b49467" />
    {/* Upper tier arches */}
    {[8, 16, 24, 34, 42, 50].map((ax) => (
      <g key={`ua-${ax}`}>
        <rect x={ax} y="20" width="5" height="7" fill="#3b2619" />
        <rect x={ax + 1} y="19" width="3" height="2" fill="#3b2619" />
        <rect x={ax + 1} y="22" width="3" height="4" fill="#573924" />
      </g>
    ))}

    {/* Cornice divider band */}
    <rect x="2" y="28" width="60" height="2" fill="#f5e3be" />
    <rect x="3" y="30" width="58" height="1" fill="#8c6d46" />

    {/* Lower wall & grand main gate */}
    <rect x="3" y="31" width="58" height="11" fill="#c2a273" />
    {[6, 14, 45, 53].map((ax) => (
      <g key={`la-${ax}`}>
        <rect x={ax} y="33" width="5" height="8" fill="#2c1c12" />
        <rect x={ax + 1} y="32" width="3" height="2" fill="#2c1c12" />
      </g>
    ))}

    {/* Central Grand Arch Entry */}
    <rect x="23" y="30" width="18" height="12" fill="#e7cfa0" />
    <rect x="25" y="32" width="14" height="10" fill="#1e130c" />
    <rect x="27" y="30" width="10" height="3" fill="#1e130c" />
    {/* Warm inner arena glow */}
    <rect x="28" y="35" width="8" height="7" fill="#7c2d12" opacity="0.8" />
    <rect x="29" y="37" width="6" height="5" fill="#f59e0b" opacity="0.55" />

    {/* Twin glowing entrance braziers */}
    <rect x="21" y="38" width="3" height="4" fill="#475569" />
    <rect x="21" y="35" width="3" height="3" fill="#f97316" />
    <rect x="22" y="34" width="1" height="2" fill="#fef08a" />
    <rect x="40" y="38" width="3" height="4" fill="#475569" />
    <rect x="40" y="35" width="3" height="3" fill="#f97316" />
    <rect x="41" y="34" width="1" height="2" fill="#fef08a" />

    {/* Front marble stairs */}
    <rect x="20" y="42" width="24" height="2" fill="#e7cfa0" />
    <rect x="18" y="44" width="28" height="2" fill="#b49467" />
  </svg>
);

/** Crisp pixel forest trail & wooden signpost leading off the dirt track */
const PixelAdventureForest: React.FC = () => (
  <svg
    viewBox="0 0 64 46"
    className="w-[70px] h-[50px] sm:w-[76px] sm:h-[54px] drop-shadow-[0_4px_5px_rgba(0,0,0,0.6)] pointer-events-none"
    shapeRendering="crispEdges"
  >
    {/* Winding dirt path disappearing into trees */}
    <rect x="24" y="31" width="20" height="15" fill="#92663e" />
    <rect x="28" y="25" width="14" height="8" fill="#7c5432" />
    <rect x="30" y="21" width="8" height="5" fill="#5e3f24" />
    <rect x="27" y="36" width="3" height="2" fill="#b68a60" />
    <rect x="35" y="40" width="4" height="2" fill="#b68a60" />

    {/* Back dark pine */}
    <rect x="18" y="6" width="4" height="4" fill="#064e3b" />
    <rect x="14" y="10" width="12" height="5" fill="#065f46" />
    <rect x="11" y="15" width="18" height="6" fill="#047857" />
    <rect x="18" y="21" width="4" height="8" fill="#5c3a21" />

    {/* Right leafy canopy */}
    <rect x="40" y="5" width="14" height="4" fill="#166534" />
    <rect x="36" y="9" width="22" height="8" fill="#15803d" />
    <rect x="38" y="17" width="18" height="6" fill="#16a34a" />
    <rect x="40" y="10" width="6" height="4" fill="#4ade80" />
    <rect x="45" y="23" width="5" height="11" fill="#5c3a21" />

    {/* Front left bright pine */}
    <rect x="8" y="13" width="4" height="4" fill="#15803d" />
    <rect x="5" y="17" width="10" height="5" fill="#16a34a" />
    <rect x="2" y="22" width="16" height="7" fill="#22c55e" />
    <rect x="6" y="18" width="4" height="2" fill="#86efac" />
    <rect x="8" y="29" width="4" height="10" fill="#713f12" />

    {/* Ground bushes & wildflowers */}
    <rect x="1" y="34" width="18" height="8" fill="#14532d" />
    <rect x="4" y="32" width="10" height="4" fill="#16a34a" />
    <rect x="7" y="35" width="2" height="2" fill="#fde047" />
    <rect x="13" y="37" width="2" height="2" fill="#fb7185" />

    {/* Wooden trail signpost */}
    <rect x="47" y="30" width="3" height="13" fill="#78350f" />
    <rect x="42" y="30" width="12" height="5" fill="#d97706" />
    <rect x="43" y="31" width="9" height="3" fill="#fbbf24" />
    <rect x="54" y="31" width="2" height="3" fill="#d97706" />
    <rect x="44" y="32" width="5" height="1" fill="#78350f" />
  </svg>
);

/** Crisp pixel Championship Trophy Pavilion & Podium for the Grand Prix */
const PixelGrandPrixPavilion: React.FC = () => (
  <svg
    viewBox="0 0 64 46"
    className="w-[70px] h-[50px] sm:w-[76px] sm:h-[54px] drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)] pointer-events-none"
    shapeRendering="crispEdges"
  >
    {/* Subtle celebratory confetti specks */}
    <rect x="8" y="5" width="2" height="2" fill="#facc15" />
    <rect x="54" y="7" width="2" height="2" fill="#38bdf8" />
    <rect x="14" y="13" width="2" height="2" fill="#fb7185" />
    <rect x="50" y="15" width="2" height="2" fill="#fde047" />

    {/* Royal blue/gold arched canopy */}
    <rect x="14" y="4" width="36" height="4" fill="#b45309" />
    <rect x="12" y="8" width="40" height="5" fill="#1d4ed8" />
    <rect x="14" y="9" width="36" height="2" fill="#3b82f6" />
    <rect x="12" y="13" width="40" height="2" fill="#facc15" />
    {/* Crown spire on canopy */}
    <rect x="29" y="0" width="6" height="4" fill="#facc15" />
    <rect x="31" y="1" width="2" height="2" fill="#fef9c3" />

    {/* Twin marble pillars with gold caps */}
    <rect x="13" y="15" width="5" height="24" fill="#e2e8f0" />
    <rect x="14" y="15" width="2" height="24" fill="#ffffff" />
    <rect x="12" y="15" width="7" height="2" fill="#f59e0b" />
    <rect x="46" y="15" width="5" height="24" fill="#e2e8f0" />
    <rect x="47" y="15" width="2" height="24" fill="#ffffff" />
    <rect x="45" y="15" width="7" height="2" fill="#f59e0b" />

    {/* Fluttering side crimson pennants */}
    <rect x="7" y="12" width="5" height="11" fill="#be123c" />
    <rect x="8" y="14" width="3" height="6" fill="#fbbf24" />
    <rect x="52" y="12" width="5" height="11" fill="#be123c" />
    <rect x="53" y="14" width="3" height="6" fill="#fbbf24" />

    {/* Golden Trophy Cup sitting on 1st place */}
    <rect x="26" y="17" width="12" height="2" fill="#f59e0b" />
    <rect x="24" y="18" width="2" height="4" fill="#fde047" />
    <rect x="38" y="18" width="2" height="4" fill="#fde047" />
    <rect x="27" y="19" width="10" height="6" fill="#facc15" />
    <rect x="29" y="20" width="4" height="4" fill="#fef9c3" />
    <rect x="30" y="25" width="4" height="3" fill="#eab308" />
    <rect x="28" y="28" width="8" height="2" fill="#b45309" />

    {/* 3-tier Champion Podium (2nd - 1st - 3rd) */}
    <rect x="24" y="30" width="16" height="11" fill="#f8fafc" />
    <rect x="24" y="30" width="16" height="2" fill="#facc15" />
    <rect x="31" y="33" width="2" height="6" fill="#eab308" />
    {/* 2nd place left */}
    <rect x="14" y="34" width="10" height="7" fill="#cbd5e1" />
    <rect x="14" y="34" width="10" height="2" fill="#94a3b8" />
    {/* 3rd place right */}
    <rect x="40" y="36" width="10" height="5" fill="#d97706" />
    <rect x="40" y="36" width="10" height="1" fill="#fcd34d" />

    {/* Red carpet base */}
    <rect x="10" y="41" width="44" height="5" fill="#9f1239" />
    <rect x="12" y="42" width="40" height="2" fill="#e11d48" />
    <rect x="10" y="41" width="44" height="1" fill="#facc15" />
  </svg>
);

/** Pixel-styled Control Spire / Dark Tower inspired by the user's attached reference */
const PixelDarkTowerSpire: React.FC = () => (
  <svg
    viewBox="0 0 64 56"
    className="w-[68px] h-[58px] sm:w-[74px] sm:h-[62px] drop-shadow-[0_4px_10px_rgba(168,85,247,0.55)] pointer-events-none"
    shapeRendering="crispEdges"
  >
    {/* Misty violet sky halo behind tower */}
    <rect x="16" y="8" width="32" height="36" fill="#6b21a8" opacity="0.22" />
    <rect x="21" y="4" width="22" height="42" fill="#c084fc" opacity="0.2" />

    {/* Base dark foliage/rocks */}
    <rect x="6" y="44" width="52" height="10" fill="#1e102e" />
    <rect x="10" y="41" width="14" height="6" fill="#3b0764" />
    <rect x="40" y="42" width="16" height="6" fill="#3b0764" />
    <rect x="18" y="46" width="28" height="8" fill="#0f071a" />

    {/* Tall tapered faceted Control Spire obelisk */}
    {/* Sharp peak */}
    <rect x="31" y="1" width="2" height="4" fill="#f3e8ff" />
    <rect x="30" y="5" width="2" height="5" fill="#d8b4fe" />
    <rect x="32" y="5" width="2" height="5" fill="#1e122b" />
    {/* Facet tier 1 */}
    <rect x="29" y="10" width="3" height="8" fill="#e9d5ff" />
    <rect x="28" y="14" width="1" height="4" fill="#c084fc" />
    <rect x="32" y="10" width="3" height="8" fill="#190e26" />
    <rect x="35" y="14" width="1" height="4" fill="#0f0719" />
    {/* Facet tier 2 */}
    <rect x="27" y="18" width="5" height="11" fill="#a855f7" />
    <rect x="28" y="18" width="3" height="11" fill="#e9d5ff" />
    <rect x="27" y="23" width="1" height="6" fill="#7e22ce" />
    <rect x="32" y="18" width="5" height="11" fill="#1e122c" />
    <rect x="35" y="22" width="2" height="7" fill="#0d0614" />
    {/* Facet tier 3 */}
    <rect x="25" y="29" width="7" height="12" fill="#9333ea" />
    <rect x="26" y="29" width="4" height="12" fill="#d8b4fe" />
    <rect x="25" y="29" width="1" height="12" fill="#581c87" />
    <rect x="32" y="29" width="7" height="12" fill="#1a0f26" />
    <rect x="36" y="29" width="3" height="12" fill="#0a0410" />
    {/* Broad tower base */}
    <rect x="22" y="41" width="10" height="11" fill="#7e22ce" />
    <rect x="24" y="41" width="6" height="11" fill="#c084fc" />
    <rect x="32" y="41" width="10" height="11" fill="#140b1e" />
    <rect x="37" y="41" width="5" height="11" fill="#07030b" />

    {/* Center crisp spine dividing lit & shadowed obsidian facets */}
    <rect x="31" y="6" width="1" height="46" fill="#faf5ff" opacity="0.85" />
    <rect x="32" y="6" width="1" height="46" fill="#09030f" />

    {/* Floating dark & luminous spore specks matching the anime shot */}
    <rect x="13" y="10" width="2" height="2" fill="#0f071a" className="animate-pulse" />
    <rect x="47" y="12" width="2" height="2" fill="#f5d0fe" className="animate-pulse" />
    <rect x="17" y="24" width="2" height="2" fill="#f3e8ff" />
    <rect x="44" y="27" width="2" height="2" fill="#1e102e" />
    <rect x="11" y="34" width="2" height="2" fill="#e879f9" />
    <rect x="51" y="33" width="2" height="2" fill="#ffffff" />
    <rect x="21" y="18" width="1" height="1" fill="#ffffff" />
    <rect x="41" y="20" width="2" height="2" fill="#0f071a" />
  </svg>
);

/** Crisp pixel glowing cyan/white Digital Portal inspired by the Cyber Sleuth reference */
const PixelDigitalPortal: React.FC = () => (
  <svg
    viewBox="0 0 56 56"
    className="w-[68px] h-[58px] sm:w-[74px] sm:h-[62px] drop-shadow-[0_0_12px_rgba(56,189,248,0.85)] pointer-events-none"
    shapeRendering="crispEdges"
  >
    {/* Soft outer digital glow */}
    <circle cx="28" cy="28" r="24" fill="#0ea5e9" opacity="0.2" />

    {/* Jagged bright white/cyan outer energy ring (pixelated corona) */}
    <rect x="20" y="4" width="16" height="3" fill="#ffffff" />
    <rect x="16" y="6" width="5" height="3" fill="#e0f2fe" />
    <rect x="35" y="6" width="5" height="3" fill="#e0f2fe" />
    <rect x="12" y="9" width="5" height="3" fill="#7dd3fc" />
    <rect x="39" y="9" width="5" height="3" fill="#7dd3fc" />
    <rect x="8" y="13" width="5" height="4" fill="#e0f2fe" />
    <rect x="43" y="13" width="5" height="4" fill="#e0f2fe" />
    <rect x="5" y="18" width="4" height="20" fill="#ffffff" />
    <rect x="47" y="18" width="4" height="20" fill="#ffffff" />
    <rect x="8" y="39" width="5" height="4" fill="#e0f2fe" />
    <rect x="43" y="39" width="5" height="4" fill="#e0f2fe" />
    <rect x="12" y="44" width="5" height="3" fill="#7dd3fc" />
    <rect x="39" y="44" width="5" height="3" fill="#7dd3fc" />
    <rect x="16" y="47" width="5" height="3" fill="#e0f2fe" />
    <rect x="35" y="47" width="5" height="3" fill="#e0f2fe" />
    <rect x="20" y="49" width="16" height="3" fill="#ffffff" />

    {/* Jagged radiating pixel spikes */}
    <rect x="24" y="1" width="2" height="3" fill="#ffffff" />
    <rect x="31" y="2" width="3" height="2" fill="#7dd3fc" />
    <rect x="2" y="25" width="3" height="2" fill="#e0f2fe" />
    <rect x="3" y="30" width="2" height="3" fill="#7dd3fc" />
    <rect x="51" y="23" width="3" height="2" fill="#e0f2fe" />
    <rect x="52" y="29" width="3" height="2" fill="#7dd3fc" />
    <rect x="25" y="52" width="2" height="3" fill="#e0f2fe" />
    <rect x="31" y="52" width="3" height="2" fill="#7dd3fc" />

    {/* Inner electric-blue digital sphere */}
    <circle cx="28" cy="28" r="19" fill="#0284c7" />
    <circle cx="28" cy="28" r="16" fill="#0ea5e9" />
    <circle cx="28" cy="28" r="12" fill="#38bdf8" />
    <circle cx="28" cy="28" r="7" fill="#bae6fd" />

    {/* Glowing circuit / data-ring grid traces inside portal */}
    <circle cx="28" cy="28" r="14" fill="none" stroke="#e0f2fe" strokeWidth="1.2" strokeDasharray="4 2" opacity="0.85" />
    <circle cx="28" cy="28" r="9.5" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="3 2" opacity="0.8" />
    <rect x="14" y="27" width="28" height="1" fill="#e0f2fe" opacity="0.7" />
    <rect x="27" y="14" width="1" height="28" fill="#e0f2fe" opacity="0.7" />
    <rect x="19" y="19" width="5" height="1" fill="#ffffff" />
    <rect x="19" y="19" width="1" height="5" fill="#ffffff" />
    <rect x="32" y="36" width="5" height="1" fill="#ffffff" />
    <rect x="36" y="32" width="1" height="5" fill="#ffffff" />

    {/* Floating digital spark pixels */}
    <rect x="6" y="8" width="2" height="2" fill="#7dd3fc" className="animate-pulse" />
    <rect x="49" y="7" width="2" height="2" fill="#ffffff" className="animate-pulse" />
    <rect x="4" y="42" width="2" height="2" fill="#38bdf8" />
    <rect x="50" y="44" width="2" height="2" fill="#bae6fd" />
  </svg>
);

function renderLandmarkArt(id: ColosseumArenaModeId) {
  switch (id) {
    case 'quick':
      return <PixelColosseumBuilding />;
    case 'adventure':
      return <PixelAdventureForest />;
    case 'grandPrix':
      return <PixelGrandPrixPavilion />;
    case 'spire':
      return <PixelDarkTowerSpire />;
    case 'trials':
    default:
      return <PixelDigitalPortal />;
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

  const visibleLandmarks = PLAZA_LANDMARKS.filter((g) => {
    if (g.id === 'adventure') return hasAdventure;
    if (g.id === 'spire') return hasSpire;
    if (g.id === 'grandPrix') return hasGrandPrix;
    if (g.id === 'trials') return hasTrials;
    return true;
  });

  const handleLandmarkClick = (landmark: PlazaLandmarkSpec) => {
    if (landmark.id === 'quick' && !canStartQuickMatch) {
      sound.playHardwareButton('cancel');
      return;
    }
    clearTimers();
    const dx = landmark.x - 50;
    const dy = landmark.y - 54;
    const walkX = 50 + dx * 0.56;
    const walkY = 54 + dy * 0.56;

    sound.playButton();
    triggerHaptic('light');
    setTargetModeId(landmark.id);
    setFacing(walkX < petPos.x ? 'left' : walkX > petPos.x ? 'right' : facing);
    setPetAction('walk');
    setPetPos({ x: walkX, y: walkY });

    const tArrive = window.setTimeout(() => {
      setPetAction('happy');
      triggerHaptic('medium');
      const tEnter = window.setTimeout(() => {
        onSelectMode(landmark.id);
        setTargetModeId(null);
        setPetAction('idle');
        setPetPos({ x: 50, y: 54 });
      }, 200);
      timersRef.current.push(tEnter);
    }, 520);
    timersRef.current.push(tArrive);
  };

  const getSubtitle = (landmark: PlazaLandmarkSpec): string => {
    if (landmark.id === 'quick') {
      if (!canStartQuickMatch && quickMatchStatusLabel) return quickMatchStatusLabel;
      return bonusBitsPct > 0 ? `+${bonusBitsPct}% Bits` : `${BATTLE_ENERGY_COST} EN · Duel`;
    }
    if (landmark.id === 'spire') return `Best F${spireBestFloor}`;
    if (landmark.id === 'grandPrix') return `${grandPrixTitles} Titles`;
    if (landmark.id === 'trials') return `${trialsCleared} Cleared`;
    return landmark.subtitle;
  };

  const targetLandmark = targetModeId ? PLAZA_LANDMARKS.find((g) => g.id === targetModeId) : undefined;

  return (
    <div className="space-y-2">
      <div
        className="relative w-full h-[332px] sm:h-[364px] rounded-2xl border-2 border-stone-600/85 overflow-hidden select-none shadow-inner"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 54%, #3c6e47 0%, #284f36 46%, #183029 82%, #131c24 100%)',
        }}
      >
        {/* Biome-tinted ground gradients around each corner landmark */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 18% 82%, rgba(88, 28, 135, 0.58) 0%, transparent 32%), radial-gradient(circle at 82% 82%, rgba(6, 182, 212, 0.42) 0%, transparent 30%), radial-gradient(circle at 83% 34%, rgba(180, 83, 9, 0.35) 0%, transparent 28%), radial-gradient(circle at 50% 14%, rgba(217, 179, 130, 0.25) 0%, transparent 30%)',
          }}
        />

        {/* Detailed Plaza Ground, Cobblestone Circle, Winding Paths & Shrubs SVG */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {/* Distinct styled walkways radiating from the central town plaza */}
          {/* Dirt track curving off to Adventure Forest */}
          {hasAdventure && (
            <g>
              <path d="M 46 53 Q 31 50 18 40" stroke="#573a21" strokeWidth="8.5" fill="none" strokeLinecap="round" />
              <path d="M 46 53 Q 31 50 18 40" stroke="#9c7148" strokeWidth="6.2" fill="none" strokeLinecap="round" />
              <path d="M 46 53 Q 31 50 18 40" stroke="#b68a60" strokeWidth="1.2" fill="none" strokeDasharray="2 3" opacity="0.7" />
            </g>
          )}

          {/* Stone plaza stairway up to Colosseum Building */}
          <g>
            <line x1="50" y1="52" x2="50" y2="23" stroke="#7c6244" strokeWidth="9.5" strokeLinecap="round" />
            <line x1="50" y1="52" x2="50" y2="23" stroke="#d6c19e" strokeWidth="7.2" strokeLinecap="round" />
            <line x1="50" y1="49" x2="50" y2="25" stroke="#efe2c6" strokeWidth="0.9" strokeDasharray="1.8 2.2" opacity="0.8" />
          </g>

          {/* Royal red carpet walkway to Grand Prix Pavilion */}
          {hasGrandPrix && (
            <g>
              <path d="M 54 53 Q 68 49 82 40" stroke="#f59e0b" strokeWidth="7.8" fill="none" strokeLinecap="round" />
              <path d="M 54 53 Q 68 49 82 40" stroke="#be123c" strokeWidth="5.8" fill="none" strokeLinecap="round" />
              <path d="M 54 53 Q 68 49 82 40" stroke="#fde68a" strokeWidth="0.8" fill="none" strokeDasharray="2 2.4" opacity="0.75" />
            </g>
          )}

          {/* Cracked dark-stone path to the Control Spire / Dark Tower */}
          {hasSpire && (
            <g>
              <path d="M 45 57 Q 31 66 20 77" stroke="#2a1e3a" strokeWidth="8.2" fill="none" strokeLinecap="round" />
              <path d="M 45 57 Q 31 66 20 77" stroke="#58486d" strokeWidth="5.8" fill="none" strokeLinecap="round" />
              <path d="M 45 57 Q 31 66 20 77" stroke="#c084fc" strokeWidth="0.9" fill="none" strokeDasharray="2 3" opacity="0.65" />
            </g>
          )}

          {/* Glowing cyber-circuit tile path to the Digital Portal Trials */}
          {hasTrials && (
            <g>
              <path d="M 55 57 Q 69 66 80 77" stroke="#083344" strokeWidth="8.2" fill="none" strokeLinecap="round" />
              <path d="M 55 57 Q 69 66 80 77" stroke="#0e7490" strokeWidth="5.8" fill="none" strokeLinecap="round" />
              <path d="M 55 57 Q 69 66 80 77" stroke="#67e8f9" strokeWidth="1.2" fill="none" strokeDasharray="2.2 2" opacity="0.9" />
            </g>
          )}

          {/* Active target highlight line */}
          {targetLandmark && (
            <line
              x1="50"
              y1="54"
              x2={targetLandmark.x}
              y2={targetLandmark.y}
              stroke="#fef08a"
              strokeWidth="1.8"
              strokeDasharray="2.4 1.6"
              strokeLinecap="round"
              opacity="0.9"
            />
          )}

          {/* Central Cobblestone Town Plaza */}
          <ellipse cx="50" cy="54" rx="22" ry="17" fill="#7c6852" stroke="#4a3c2e" strokeWidth="1.4" />
          <ellipse cx="50" cy="54" rx="19.5" ry="14.5" fill="#bfa684" stroke="#e7d4b3" strokeWidth="0.8" />
          <ellipse cx="50" cy="54" rx="13" ry="9.5" fill="#cbb595" stroke="#8e7355" strokeWidth="0.6" strokeDasharray="2 1.2" />
          {/* Plaza compass cross lines */}
          <line x1="34" y1="54" x2="66" y2="54" stroke="#8e7355" strokeWidth="0.5" opacity="0.55" />
          <line x1="50" y1="42" x2="50" y2="66" stroke="#8e7355" strokeWidth="0.5" opacity="0.55" />
          <ellipse cx="50" cy="54" rx="5.5" ry="4" fill="#d9c4a3" stroke="#f5e6c8" strokeWidth="0.6" />
        </svg>

        {/* Plaza edge decorative lanterns & shrubs */}
        <span aria-hidden="true" className="absolute top-[43%] left-[31%] w-2.5 h-2.5 rounded-full bg-amber-300/90 shadow-[0_0_9px_rgba(251,191,36,0.95)] pointer-events-none" />
        <span aria-hidden="true" className="absolute top-[43%] right-[31%] w-2.5 h-2.5 rounded-full bg-amber-300/90 shadow-[0_0_9px_rgba(251,191,36,0.95)] pointer-events-none" />
        <span aria-hidden="true" className="absolute bottom-[29%] left-[33%] w-2 h-2 rounded-full bg-purple-300/85 shadow-[0_0_8px_rgba(192,132,252,0.9)] pointer-events-none" />
        <span aria-hidden="true" className="absolute bottom-[29%] right-[33%] w-2 h-2 rounded-full bg-cyan-300/90 shadow-[0_0_8px_rgba(34,211,238,0.95)] pointer-events-none" />

        {/* Subtle grass bushes framing bottom center */}
        <div
          aria-hidden="true"
          className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-4 opacity-70 pointer-events-none"
        >
          <span className="w-3.5 h-2.5 rounded-full bg-emerald-700 border border-emerald-400/35" />
          <span className="w-2.5 h-2 rounded-full bg-emerald-600 border border-emerald-300/35" />
          <span className="w-4 h-2.5 rounded-full bg-emerald-700 border border-emerald-400/35" />
        </div>

        {/* Interactive Pixel Plaza Landmarks */}
        {visibleLandmarks.map((landmark) => {
          const disabled = landmark.id === 'quick' && !canStartQuickMatch;
          const isTarget = targetModeId === landmark.id;
          return (
            <button
              key={landmark.id}
              type="button"
              disabled={disabled}
              onClick={() => handleLandmarkClick(landmark)}
              style={{
                left: `${landmark.x}%`,
                top: `${landmark.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute z-10 flex flex-col items-center justify-center transition-transform ${
                disabled
                  ? 'opacity-55 grayscale-[0.4] cursor-not-allowed'
                  : isTarget
                  ? 'cursor-pointer scale-110'
                  : 'cursor-pointer hover:scale-105 active:scale-95'
              }`}
            >
              {renderLandmarkArt(landmark.id)}
              <div
                className={`-mt-1 px-2 py-0.5 rounded-lg border shadow-md flex flex-col items-center leading-none ${landmark.badgeClass}`}
              >
                <span className="font-chakra font-bold text-[10px] whitespace-nowrap">
                  {landmark.title}
                </span>
                <span className="font-chakra font-semibold text-[8px] opacity-85 whitespace-nowrap mt-[1px]">
                  {getSubtitle(landmark)}
                </span>
              </div>
            </button>
          );
        })}

        {/* Partner Digimon standing in the middle of the cobblestone plaza */}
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
          <div className="w-11 h-2.5 -mt-1 rounded-full bg-black/45 blur-[1px]" />
        </motion.div>
      </div>

      {/* Compact Plaza Hint Bar matching TrainingGymMap */}
      <div className="px-3 py-1.5 rounded-xl bg-slate-950/85 border border-stone-600/50 flex items-center justify-between gap-2 text-[11px] font-chakra">
        <span className="text-amber-100 truncate">
          {targetLandmark
            ? `${partnerName} is heading to the ${targetLandmark.title}...`
            : `Tap a landmark around the plaza for ${partnerName} to visit!`}
        </span>
        <span className="text-amber-300 font-bold shrink-0 tabular-nums">
          {BATTLE_ENERGY_COST}⚡ / duel
        </span>
      </div>
    </div>
  );
};
