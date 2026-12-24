import React, { useMemo, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import {
  BatteryCharging,
  Compass,
  Radar,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Target,
  Trophy,
  X,
  Zap,
  ArrowLeft,
} from 'lucide-react';
import {
  AncientExcavationResult,
  DigimonSpecies,
  PetState,
} from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';
import {
  PixelRelicChest,
  PixelStaticSpark,
  PixelStoneSlabGlyph,
  PixelSupplyCrate,
} from './PixelArcadeSprites';
import { PixelStageBackdrop } from './PixelStageBackdrop';
import ancientRuinsDigBg from '../assets/images/ancient_ruins_dig_bg_1797706065613.jpg';
import { getActivePartnerAura } from '../utils/companionAddons';
import {
  EXCAVATION_BIT_COST,
  EXCAVATION_ENERGY_COST,
  getAccountTitleAndDigidexPerks,
} from '../utils/tamerWave2Engine';
import { sound, triggerHaptic } from '../utils/audio';

interface AncientRuinsExcavationGameProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  species?: DigimonSpecies;
  onComplete: (result: AncientExcavationResult) => void;
}

type ExcavationPhase = 'title' | 'playing' | 'summary';
type TileContent = 'empty' | 'supply' | 'vault' | 'trap';

interface RuinsTile {
  index: number;
  row: number;
  col: number;
  content: TileContent;
  scanned: boolean;
  flagged: boolean;
  nearestCacheDist: number | null;
  lootLabel?: string;
}

interface LootTally {
  bitsGain: number;
  shardsGain: number;
  coresGain: number;
  vitaminsGain: number;
  sirloinGain: number;
  mushroomGain: number;
  berryGain: number;
  meatGain: number;
  recoverySmallGain: number;
  recoveryMediumGain: number;
  rareRelicsFound: number;
}

const GRID_SIZE = 4;
const TOTAL_TILES = GRID_SIZE * GRID_SIZE;
const INITIAL_BATTERY = 10;
const CACHE_TARGET_COUNT = 5;

function createEmptyLoot(): LootTally {
  return {
    bitsGain: 0,
    shardsGain: 0,
    coresGain: 0,
    vitaminsGain: 0,
    sirloinGain: 0,
    mushroomGain: 0,
    berryGain: 0,
    meatGain: 0,
    recoverySmallGain: 0,
    recoveryMediumGain: 0,
    rareRelicsFound: 0,
  };
}

function buildRuinsBoard(): RuinsTile[] {
  const contents: TileContent[] = [
    'vault',
    'supply',
    'supply',
    'supply',
    'supply',
    'trap',
    'trap',
    'trap',
    'empty',
    'empty',
    'empty',
    'empty',
    'empty',
    'empty',
    'empty',
    'empty',
  ];
  for (let i = contents.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [contents[i], contents[j]] = [contents[j], contents[i]];
  }
  return contents.map((content, index) => ({
    index,
    row: Math.floor(index / GRID_SIZE),
    col: index % GRID_SIZE,
    content,
    scanned: false,
    flagged: false,
    nearestCacheDist: null,
  }));
}

function computeNearestUndiscoveredCacheDistance(
  board: RuinsTile[],
  row: number,
  col: number
): number | null {
  let minD: number | null = null;
  for (const tile of board) {
    if ((tile.content === 'supply' || tile.content === 'vault') && !tile.scanned) {
      const dist = Math.abs(tile.row - row) + Math.abs(tile.col - col);
      if (minD === null || dist < minD) {
        minD = dist;
      }
    }
  }
  return minD;
}

export const AncientRuinsExcavationGame: React.FC<AncientRuinsExcavationGameProps> = ({
  isOpen,
  onClose,
  pet,
  species,
  onComplete,
}) => {
  const goBack = useModalBack();
  const [phase, setPhase] = useState<ExcavationPhase>('title');
  const [board, setBoard] = useState<RuinsTile[]>(() => buildRuinsBoard());
  const [battery, setBattery] = useState<number>(INITIAL_BATTERY);
  const [flagMode, setFlagMode] = useState<boolean>(false);
  const [usedEnergy, setUsedEnergy] = useState<boolean>(false);
  const [cachesFound, setCachesFound] = useState<number>(0);
  const [trapsHit, setTrapsHit] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [loot, setLoot] = useState<LootTally>(() => createEmptyLoot());
  const [lastLog, setLastLog] = useState<string>(
    'Tap any ruin slab to fire a sonar pulse. Numbers show distance to nearest cache!'
  );
  const [resultReported, setResultReported] = useState<boolean>(false);

  const accountPerks = useMemo(() => getAccountTitleAndDigidexPerks(pet), [pet]);
  const prevRecord = pet.companionSystems?.excavationRecord;
  const canAffordBits = (pet.digiBits ?? 0) >= EXCAVATION_BIT_COST;
  const canAffordEnergy = (pet.energy ?? 0) >= EXCAVATION_ENERGY_COST;

  if (!isOpen) return null;

  const finalizeExcavation = (
    nextScore: number,
    nextCaches: number,
    nextTraps: number,
    nextLoot: LootTally,
    didUseEnergy: boolean
  ) => {
    setPhase('summary');
    if (resultReported) return;
    setResultReported(true);
    sound.playVictory();
    triggerHaptic('success');
    onComplete({
      score: nextScore,
      cachesFound: nextCaches,
      trapsHit: nextTraps,
      rareRelicsFound: nextLoot.rareRelicsFound,
      bitsGain: nextLoot.bitsGain,
      shardsGain: nextLoot.shardsGain,
      coresGain: nextLoot.coresGain,
      vitaminsGain: nextLoot.vitaminsGain,
      sirloinGain: nextLoot.sirloinGain,
      mushroomGain: nextLoot.mushroomGain,
      berryGain: nextLoot.berryGain,
      meatGain: nextLoot.meatGain,
      recoverySmallGain: nextLoot.recoverySmallGain,
      recoveryMediumGain: nextLoot.recoveryMediumGain,
      usedEnergy: didUseEnergy,
    });
  };

  const startExcavation = (payWithEnergy: boolean) => {
    if (payWithEnergy && !canAffordEnergy) {
      sound.playAlert();
      return;
    }
    if (!payWithEnergy && !canAffordBits) {
      sound.playAlert();
      return;
    }
    sound.playButton();
    triggerHaptic('medium');
    setBoard(buildRuinsBoard());
    setBattery(INITIAL_BATTERY);
    setFlagMode(false);
    setUsedEnergy(payWithEnergy);
    setCachesFound(0);
    setTrapsHit(0);
    setScore(0);
    setLoot(createEmptyLoot());
    setResultReported(false);
    setLastLog('Sonar charged (10 pulses). Avoid Corruption Static (-1 extra pulse).');
    setPhase('playing');
  };

  const handleTilePress = (idx: number) => {
    if (phase !== 'playing') return;
    const target = board[idx];
    if (!target || target.scanned) return;

    if (flagMode) {
      sound.playButton();
      setBoard((prev) =>
        prev.map((t) => (t.index === idx ? { ...t, flagged: !t.flagged } : t))
      );
      return;
    }

    if (target.flagged) {
      sound.playAlert();
      setLastLog('Tile flagged as hazard — unflag or switch to Mark Hazard to clear flag.');
      return;
    }

    const luckBonus = accountPerks.rareFindLuckBonus;
    let nextBattery = Math.max(0, battery - 1);
    let nextCaches = cachesFound;
    let nextTraps = trapsHit;
    let nextScore = score;
    const nextLoot = { ...loot };
    let lootLabel = 'Clear Stone';

    if (target.content === 'vault') {
      sound.playVictory();
      triggerHaptic('success');
      nextCaches += 1;
      nextScore += 180;
      nextLoot.rareRelicsFound += 1;
      const gotCore = Math.random() < Math.min(0.85, 0.35 + luckBonus);
      const gotSirloin = Math.random() < Math.min(0.95, 0.65 + luckBonus);
      const shards = Math.random() < Math.min(0.95, 0.55 + luckBonus) ? 3 : 2;
      const bits = 160 + Math.floor(Math.random() * 65);
      nextLoot.bitsGain += bits;
      nextLoot.shardsGain += shards;
      if (gotCore) nextLoot.coresGain += 1;
      if (gotSirloin) nextLoot.sirloinGain += 1;
      nextLoot.vitaminsGain += 1;
      lootLabel = gotCore
        ? `Vault: +1 Boss Core, +${shards} Shards`
        : `Vault: +${shards} Shards, +1 Vitamin`;
      setLastLog(`✨ Ancient Vault Unearthed! +${bits} Bits, +${shards} Data Shards${gotCore ? ', +1 Boss Core!' : ', +1 Vitamin!'}`);
    } else if (target.content === 'supply') {
      sound.playSuccess();
      triggerHaptic('medium');
      nextCaches += 1;
      nextScore += 95;
      const roll = Math.random();
      const rareCutoff = Math.min(0.45, 0.25 + luckBonus * 0.7);
      if (roll < rareCutoff) {
        const shards = 2;
        const bits = 85;
        nextLoot.shardsGain += shards;
        nextLoot.bitsGain += bits;
        nextLoot.recoveryMediumGain += 1;
        lootLabel = 'Rec-Disk & 2 Shards';
        setLastLog(`💎 Supply Cache! +${bits} Bits, +2 Shards & +1 Recovery Disk!`);
      } else if (roll < 0.62) {
        const bits = 75;
        nextLoot.bitsGain += bits;
        nextLoot.vitaminsGain += 1;
        nextLoot.sirloinGain += 1;
        lootLabel = 'Vitamin & Sirloin';
        setLastLog(`📦 Ration Cache! +${bits} Bits, +1 Vitamin & +1 Prime Sirloin!`);
      } else if (roll < 0.84) {
        const bits = 65;
        nextLoot.bitsGain += bits;
        nextLoot.mushroomGain += 1;
        nextLoot.berryGain += 1;
        nextLoot.shardsGain += 1;
        lootLabel = 'Forage & Shard';
        setLastLog(`🍄 Flora Vault! +${bits} Bits, +1 Mushroom, +1 Berry & +1 Shard!`);
      } else {
        const bits = 70;
        nextLoot.bitsGain += bits;
        nextLoot.meatGain += 2;
        nextLoot.recoverySmallGain += 1;
        lootLabel = 'Meat & Floppy S';
        setLastLog(`🍖 Supply Crate! +${bits} Bits, +2 Big Meat & +1 HP Floppy S!`);
      }
    } else if (target.content === 'trap') {
      sound.playAlert();
      triggerHaptic('alert');
      nextTraps += 1;
      nextBattery = Math.max(0, nextBattery - 1);
      nextScore = Math.max(0, nextScore - 20);
      lootLabel = 'Static (-1 Pulse)';
      setLastLog('⚡ Corruption Static! Lost 1 extra Scan Battery pulse!');
    } else {
      sound.playButton();
      nextScore += 15;
    }

    // Build tentative next board before calculating distance to remaining unfound caches
    const tempBoard = board.map((t) =>
      t.index === idx
        ? {
            ...t,
            scanned: true,
            flagged: false,
            lootLabel,
          }
        : t
    );

    const updatedDist = computeNearestUndiscoveredCacheDistance(tempBoard, target.row, target.col);
    if (target.content === 'empty') {
      setLastLog(
        updatedDist === 1
          ? '📡 Sonar Ping: Distance 1 — Cache right beside this tile!'
          : updatedDist === 2
          ? '📡 Sonar Ping: Distance 2 — Warm reading nearby.'
          : updatedDist !== null
          ? `📡 Sonar Ping: Distance ${updatedDist} to nearest cache.`
          : 'All caches located!'
      );
    }

    const finalBoard = tempBoard.map((t) =>
      t.scanned && t.content === 'empty'
        ? {
            ...t,
            nearestCacheDist: computeNearestUndiscoveredCacheDistance(tempBoard, t.row, t.col),
          }
        : t
    );

    const clearBonus =
      nextCaches >= CACHE_TARGET_COUNT ? Math.max(0, nextBattery * 25) + 120 : 0;
    if (clearBonus > 0) {
      nextLoot.bitsGain += 75;
    }
    const finalScore = nextScore + clearBonus;

    setBoard(finalBoard);
    setBattery(nextBattery);
    setCachesFound(nextCaches);
    setTrapsHit(nextTraps);
    setScore(finalScore);
    setLoot(nextLoot);

    if (nextCaches >= CACHE_TARGET_COUNT || nextBattery <= 0) {
      window.setTimeout(() => {
        finalizeExcavation(finalScore, nextCaches, nextTraps, nextLoot, usedEnergy);
      }, 360);
    }
  };

  const handleClose = () => {
    sound.playButton();
    setPhase('title');
    onClose();
  };

  const summaryItems: string[] = [
    `+${loot.bitsGain} Bits`,
    loot.shardsGain > 0 ? `+${loot.shardsGain} Shards` : '',
    loot.coresGain > 0 ? `+${loot.coresGain} Boss Core` : '',
    loot.vitaminsGain > 0 ? `+${loot.vitaminsGain} Vitamin` : '',
    loot.sirloinGain > 0 ? `+${loot.sirloinGain} Sirloin` : '',
    loot.mushroomGain > 0 ? `+${loot.mushroomGain} Mushroom` : '',
    loot.berryGain > 0 ? `+${loot.berryGain} Berry` : '',
    loot.meatGain > 0 ? `+${loot.meatGain} Big Meat` : '',
    loot.recoveryMediumGain > 0 ? `+${loot.recoveryMediumGain} Rec-Disk` : '',
    loot.recoverySmallGain > 0 ? `+${loot.recoverySmallGain} Floppy S` : '',
  ].filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-3 sm:p-4 overflow-y-auto android-safe-modal">
      <div className="w-full max-w-xl bg-[#16110c] border-2 border-amber-400/70 rounded-2xl p-4 sm:p-5 shadow-[0_6px_0_rgba(2,6,23,0.9),0_0_32px_rgba(245,158,11,0.2)] relative my-auto max-h-[94vh] overflow-y-auto space-y-4">
        <div className="flex items-start justify-between gap-2.5">
          <button
            type="button"
            onClick={() => goBack(handleClose)}
            aria-label="Back"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-amber-300 text-xs font-chakra font-bold">
              <Radar className="w-4 h-4 shrink-0" />
              <span>File Island Subterranean Sonar</span>
            </div>
            <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl truncate">
              Ancient Ruins Excavation
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Ancient Ruins Excavation"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {phase === 'title' && (
          <div className="space-y-4">
            <div className="relative rounded-xl border-2 border-amber-400/55 overflow-hidden p-4 sm:p-5 flex items-center gap-4">
              <PixelStageBackdrop
                src={ancientRuinsDigBg}
                alt="Ancient desert digital temple ruins"
                fallbackClassName="bg-amber-950"
                scrimClassName="bg-stone-950/62"
              />
              <div className="relative z-20 w-20 h-20 rounded-lg bg-stone-950/80 border-2 border-amber-400/60 flex items-center justify-center shrink-0 [image-rendering:pixelated]">
                <DigimonSprite
                  species={species}
                  action="idle"
                  scale={1.45}
                  auraId={getActivePartnerAura(pet)}
                />
              </div>
              <div className="relative z-20 space-y-1 min-w-0">
                <p className="font-pixel text-xs text-amber-300 tracking-wide drop-shadow-[0_2px_0_rgba(2,6,23,0.95)]">
                  4X4 RADAR DIG
                </p>
                <p className="text-xs font-chakra text-stone-100 leading-relaxed">
                  Sweep 16 carved temple slabs with 10 Scan Battery pulses. Empty tiles show distance to the nearest Relic Vault or Supply Crate. Dodge Corruption Static (-1 extra pulse).
                </p>
                <p className="text-[11px] font-chakra text-amber-200/90 tabular-nums">
                  Best: <strong className="text-amber-300">{prevRecord?.bestScore ?? 0}</strong> ·{' '}
                  Caches: <strong className="text-cyan-300">{prevRecord?.cachesFound ?? 0}</strong>
                  {accountPerks.rareFindLuckBonus > 0
                    ? ` · Luck +${Math.round(accountPerks.rareFindLuckBonus * 100)}%`
                    : ''}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!canAffordBits}
                onClick={() => startExcavation(false)}
                className="min-h-[48px] px-4 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-pixel text-[11px] border-2 border-amber-200 shadow-[0_4px_0_#92400e] active:translate-y-0.5 active:shadow-[0_2px_0_#92400e] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-4 h-4 shrink-0" />
                <span>DIG ({EXCAVATION_BIT_COST} BITS)</span>
              </button>
              <button
                type="button"
                disabled={!canAffordEnergy}
                onClick={() => startExcavation(true)}
                className="min-h-[48px] px-4 py-3 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 text-slate-950 font-pixel text-[11px] border-2 border-cyan-200 shadow-[0_4px_0_#0e7490] active:translate-y-0.5 active:shadow-[0_2px_0_#0e7490] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Zap className="w-4 h-4 shrink-0" />
                <span>DIG ({EXCAVATION_ENERGY_COST} EN)</span>
              </button>
            </div>
          </div>
        )}

        {phase === 'playing' && (
          <div className="space-y-3.5">
            {/* Compact HUD Strip */}
            <div className="grid grid-cols-3 gap-2 text-center font-chakra bg-slate-950/85 border border-slate-800 rounded-2xl p-2.5">
              <div>
                <div className="text-[10px] text-slate-400 uppercase tracking-wider flex items-center justify-center gap-1">
                  <BatteryCharging className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Battery</span>
                </div>
                <div
                  className={`text-lg font-bold tabular-nums ${
                    battery <= 3 ? 'text-rose-400' : 'text-cyan-300'
                  }`}
                >
                  {battery} / {INITIAL_BATTERY}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase tracking-wider flex items-center justify-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Caches</span>
                </div>
                <div className="text-lg font-bold text-amber-300 tabular-nums">
                  {cachesFound} / {CACHE_TARGET_COUNT}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase tracking-wider flex items-center justify-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Score</span>
                </div>
                <div className="text-lg font-bold text-emerald-300 tabular-nums">{score}</div>
              </div>
            </div>

            {/* Tool Switch: Scan vs Flag Hazard */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setFlagMode(false);
                }}
                className={`min-h-[44px] rounded-lg font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  !flagMode
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Target className="w-4 h-4 shrink-0" />
                <span>Sonar Scan</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setFlagMode(true);
                }}
                className={`min-h-[44px] rounded-lg font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  flagMode
                    ? 'bg-rose-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Mark Static</span>
              </button>
            </div>

            {/* 4x4 Excavation Grid */}
            <div className="relative p-3 rounded-xl border-2 border-amber-400/60 overflow-hidden">
              <PixelStageBackdrop
                src={ancientRuinsDigBg}
                alt="Ancient desert temple excavation courtyard"
                fallbackClassName="bg-amber-950"
                scrimClassName="bg-stone-950/55"
              />
              <div className="relative z-20 grid grid-cols-4 gap-2 max-w-[360px] mx-auto">
                {board.map((tile) => {
                  const isVault = tile.scanned && tile.content === 'vault';
                  const isSupply = tile.scanned && tile.content === 'supply';
                  const isTrap = tile.scanned && tile.content === 'trap';
                  const isEmpty = tile.scanned && tile.content === 'empty';
                  const dist = tile.nearestCacheDist;

                  return (
                    <button
                      key={tile.index}
                      type="button"
                      onClick={() => handleTilePress(tile.index)}
                      disabled={tile.scanned}
                      className={`aspect-square min-h-[68px] rounded-lg border-2 flex flex-col items-center justify-center p-1 font-chakra transition-all cursor-pointer select-none shadow-[0_3px_0_rgba(2,6,23,0.88)] ${
                        isVault
                          ? 'bg-amber-900/90 border-amber-300 text-amber-100'
                          : isSupply
                          ? 'bg-emerald-950/90 border-emerald-400 text-emerald-100'
                          : isTrap
                          ? 'bg-rose-950/92 border-rose-400 text-rose-100'
                          : isEmpty
                          ? dist === 1
                            ? 'bg-cyan-950/90 border-cyan-400/80 text-cyan-200'
                            : 'bg-stone-950/88 border-stone-700 text-stone-300'
                          : tile.flagged
                          ? 'bg-rose-950/88 border-rose-400 text-rose-200 hover:bg-rose-900/90'
                          : 'bg-[#3b2919]/92 hover:bg-[#4e3621] border-amber-500/60 text-amber-200 active:translate-y-0.5'
                      }`}
                    >
                      {!tile.scanned ? (
                        tile.flagged ? (
                          <>
                            <PixelStaticSpark className="w-7 h-7 opacity-90" />
                            <span className="font-pixel text-[7px] mt-1">STATIC?</span>
                          </>
                        ) : (
                          <>
                            <PixelStoneSlabGlyph className="w-7 h-7" />
                            <span className="font-pixel text-[7px] text-amber-200/80 mt-1 tabular-nums">
                              {tile.row + 1},{tile.col + 1}
                            </span>
                          </>
                        )
                      ) : isVault ? (
                        <>
                          <PixelRelicChest className="w-8 h-8" />
                          <span className="font-pixel text-[7px] leading-tight mt-0.5">VAULT</span>
                        </>
                      ) : isSupply ? (
                        <>
                          <PixelSupplyCrate className="w-8 h-8" />
                          <span className="font-pixel text-[7px] leading-tight mt-0.5">CACHE</span>
                        </>
                      ) : isTrap ? (
                        <>
                          <PixelStaticSpark className="w-8 h-8" />
                          <span className="font-pixel text-[7px] leading-tight mt-0.5">-1 BAT</span>
                        </>
                      ) : (
                        <>
                          <span className="font-pixel text-base leading-none tabular-nums">
                            {dist ?? '-'}
                          </span>
                          <span className="font-pixel text-[7px] uppercase tracking-wider mt-1">
                            {dist === 1 ? 'HOT' : dist === 2 ? 'WARM' : 'DIST'}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Sonar Feedback Bar */}
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-chakra text-slate-200">
              {lastLog}
            </div>
          </div>
        )}

        {phase === 'summary' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-950/90 border border-amber-500/40 text-center space-y-2">
              <div className="text-xs font-chakra uppercase tracking-wider text-amber-300 font-bold">
                {cachesFound >= CACHE_TARGET_COUNT
                  ? 'Full Ruins Vault Cleared!'
                  : 'Sonar Battery Depleted'}
              </div>
              <div className="font-chakra font-extrabold text-3xl text-white tabular-nums">
                {score} pts
              </div>
              <p className="text-xs font-chakra text-slate-300 tabular-nums">
                Caches Unearthed: {cachesFound}/{CACHE_TARGET_COUNT} · Traps Tripped: {trapsHit}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5">
              <div className="text-xs font-chakra font-bold text-cyan-300">Excavated Haul</div>
              <p className="text-xs font-chakra text-slate-200 leading-relaxed">
                {summaryItems.length > 0 ? summaryItems.join(' · ') : 'No supply caches recovered.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!canAffordBits && !canAffordEnergy}
                onClick={() => startExcavation(canAffordEnergy && !canAffordBits)}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-chakra font-bold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>
                  Dig Again ({canAffordBits ? `${EXCAVATION_BIT_COST} Bits` : `${EXCAVATION_ENERGY_COST} Energy`})
                </span>
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-chakra font-bold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Done</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
