import React, { useMemo, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import {
  ArrowLeft,
  Check,
  Cpu,
  Crosshair,
  Flame,
  Layers,
  Lock,
  RefreshCw,
  ScrollText,
  ShoppingBag,
  Sliders,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  CrestMasteryNodeId,
  DigiChipId,
  DigimonSpecies,
  HardwareModId,
  PetState,
} from '../types/digimon';
import {
  CREST_MASTERY_NODES,
  OVERCLOCK_COST,
  OVERCLOCK_GRANT_BATTLES,
  canTriggerXOverclock,
  canUnlockCrestNode,
  getUnlockedCrestNodes,
  getXOverclockBonuses,
  hasRequiredCrestForNode,
} from '../utils/tamerExpansionEngine';
import {
  CRAFTABLE_DIGI_CHIPS,
  DIGI_CHIPS,
  DIGI_CHIP_MAP,
  DISMANTLE_RECIPES,
  DismantleRecipe,
  getAvailableChipSlots,
  getCraftMaterials,
} from '../utils/digiChipsAndMastery';
import { computeTamerRankProgress } from '../utils/tamerRank';
import { PixelChipIcon } from './PixelItemIcons';
import { sound } from '../utils/audio';
import {
  SKILL_SCROLLS,
  getOwnedSkillScrollCounts,
} from '../utils/techniqueMastery';
import {
  HARDWARE_MOD_MAP,
  HARDWARE_MOD_SPECS,
  getHardwareModLevel,
} from '../utils/hardwareMods';
import { PixelRelicIcon } from './PixelItemIcons';
import { DigimonSprite } from './DigimonSprite';

export type LabTabId = 'chips' | 'lab' | 'mods' | 'crest';

interface MasteryAndChipsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  species?: DigimonSpecies;
  initialTab?: LabTabId;
  onBuyChip: (chipId: DigiChipId) => void;
  onToggleEquipChip: (chipId: DigiChipId) => void;
  onCraftChip?: (chipId: DigiChipId) => void;
  onCraftSkillScroll?: (scrollId: string) => void;
  onDismantleForShards?: (recipeId: DismantleRecipe['id']) => void;
  onUpgradeMod?: (modId: HardwareModId) => void;
  onTriggerOverclock?: () => void;
  onUnlockCrestNode?: (nodeId: CrestMasteryNodeId) => void;
}

interface BodyHotspotSpec {
  modId: HardwareModId;
  partLabel: string;
  shortLabel: string;
  code: string;
  x: number; // percent
  y: number; // percent
  ringClass: string;
  dotClass: string;
  labelPosClass: string;
}

const MOD_BODY_HOTSPOTS: BodyHotspotSpec[] = [
  {
    modId: 'battle_scanner',
    partLabel: 'Head / Optics',
    shortLabel: 'HEAD',
    code: 'OPT-01',
    x: 50,
    y: 23,
    ringClass: 'border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.6)]',
    dotClass: 'bg-cyan-400',
    labelPosClass: 'left-1/2 -translate-x-1/2 -top-6',
  },
  {
    modId: 'vitality_coil',
    partLabel: 'Chest / Core',
    shortLabel: 'CORE',
    code: 'VIT-02',
    x: 50,
    y: 52,
    ringClass: 'border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.6)]',
    dotClass: 'bg-emerald-400',
    labelPosClass: 'left-8 top-1/2 -translate-y-1/2',
  },
  {
    modId: 'training_overdrive',
    partLabel: 'Arms / Claws',
    shortLabel: 'ARMS',
    code: 'AMP-03',
    x: 24,
    y: 54,
    ringClass: 'border-violet-400 text-violet-300 shadow-[0_0_12px_rgba(167,139,250,0.6)]',
    dotClass: 'bg-violet-400',
    labelPosClass: 'right-8 top-1/2 -translate-y-1/2',
  },
  {
    modId: 'lucky_extractor',
    partLabel: 'Feet / Base',
    shortLabel: 'BASE',
    code: 'EXT-04',
    x: 52,
    y: 80,
    ringClass: 'border-amber-400 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.6)]',
    dotClass: 'bg-amber-400',
    labelPosClass: 'left-1/2 -translate-x-1/2 top-7',
  },
];

export const MasteryAndChipsModal: React.FC<MasteryAndChipsModalProps> = ({
  isOpen,
  onClose,
  pet,
  species,
  initialTab = 'chips',
  onBuyChip,
  onToggleEquipChip,
  onCraftChip,
  onCraftSkillScroll,
  onDismantleForShards,
  onUpgradeMod,
  onTriggerOverclock,
  onUnlockCrestNode,
}) => {
  const goBack = useModalBack();
  const [tab, setTab] = useState<LabTabId>(initialTab);
  const [labSubTab, setLabSubTab] = useState<'fuse' | 'scrolls' | 'recycle'>('fuse');
  const [crestSubTab, setCrestSubTab] = useState<'tree' | 'overclock'>('tree');
  const [selectedModId, setSelectedModId] = useState<HardwareModId>('battle_scanner');
  const [installFlashMod, setInstallFlashMod] = useState<HardwareModId | null>(null);
  const [benchPulse, setBenchPulse] = useState<number>(0);

  const overclockInfo = useMemo(() => getXOverclockBonuses(pet), [pet]);
  const unlockedCrestNodes = useMemo(() => getUnlockedCrestNodes(pet), [pet]);
  const tamerRank = useMemo(() => computeTamerRankProgress(pet).rank, [pet]);
  const maxSlots = getAvailableChipSlots(tamerRank);
  const ownedChips = pet.companionSystems?.ownedChips || [];
  const equippedChips = pet.companionSystems?.equippedChips || [];
  const craftMats = useMemo(() => getCraftMaterials(pet), [pet]);
  const ownedScrollCounts = useMemo(() => getOwnedSkillScrollCounts(pet), [pet]);

  React.useEffect(() => {
    if (isOpen) setTab(initialTab);
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const visibleGridChips = DIGI_CHIPS.filter(
    (chip) => !chip.craftOnly || ownedChips.includes(chip.id)
  );

  const selectedMod = HARDWARE_MOD_MAP[selectedModId] || HARDWARE_MOD_SPECS[0];
  const selectedHotspot =
    MOD_BODY_HOTSPOTS.find((h) => h.modId === selectedMod.id) || MOD_BODY_HOTSPOTS[0];
  const selectedModLevel = getHardwareModLevel(pet, selectedMod.id);
  const selectedModMax = selectedModLevel >= 3;
  const selectedNextCost = !selectedModMax ? selectedMod.levels[selectedModLevel] : null;
  const canAffordSelectedMod = Boolean(
    selectedNextCost &&
      onUpgradeMod &&
      craftMats.dataShards >= selectedNextCost.shards &&
      craftMats.bossCores >= selectedNextCost.cores &&
      pet.digiBits >= selectedNextCost.bits
  );

  const triggerModInstall = () => {
    if (!canAffordSelectedMod) return;
    sound.playArcadeSuccess();
    onUpgradeMod?.(selectedMod.id);
    setInstallFlashMod(selectedMod.id);
    window.setTimeout(() => {
      setInstallFlashMod((cur) => (cur === selectedMod.id ? null : cur));
    }, 650);
  };

  const partnerName = pet.nickname?.trim() || species?.name || 'Partner';

  return (
    <div className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      <div data-dv-accent="cyan" className="dv-modal-card w-full max-w-3xl bg-[#07131a] border-2 border-cyan-500/45 rounded-3xl p-4 sm:p-6 shadow-[0_0_48px_rgba(6,182,212,0.18)] relative my-auto max-h-[92vh] overflow-y-auto space-y-4 bg-[linear-gradient(to_right,rgba(34,211,238,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(34,211,238,0.05)_1px,transparent_1px)] bg-[size:22px_22px]">
        {/* Lab Console Header */}
        <div className="flex items-start justify-between gap-2.5 pb-3 border-b border-cyan-500/25">
          <button
            type="button"
            onClick={() =>
              goBack(() => {
                sound.playButton();
                onClose();
              })
            }
            aria-label="Back"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-900/90 border border-cyan-500/30 hover:bg-cyan-950/60 text-cyan-200 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-cyan-300 text-[11px] font-pixel tracking-wide">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                <span className="w-2 h-2 rounded-full bg-amber-400/75" />
              </span>
              <span className="truncate">DIGI-RESEARCH LAB // MK-IV</span>
            </div>
            <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl mt-0.5 flex items-center gap-2">
              <Cpu className="w-5 h-5 text-cyan-400 shrink-0" />
              <span className="truncate">Chip Workbench &amp; Mod Lab</span>
            </h3>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-chakra text-slate-300 mt-0.5 tabular-nums">
              <span className="text-cyan-300 font-bold">{craftMats.dataShards} Shards</span>
              <span className="text-rose-300 font-bold">{craftMats.bossCores} Cores</span>
              <span className="text-amber-300 font-bold">{pet.digiBits.toLocaleString()} Bits</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            aria-label="Close Lab"
            className="dv-modal-close min-w-[44px] min-h-[44px] rounded-xl bg-slate-900/90 border border-cyan-500/30 hover:bg-cyan-950/60 text-cyan-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Lab Station Tabs */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-950/90 border border-cyan-500/30">
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('chips');
            }}
            className={`min-h-[38px] px-1.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 ${
              tab === 'chips'
                ? 'bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            <span>Chips</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('lab');
            }}
            className={`min-h-[38px] px-1.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 ${
              tab === 'lab'
                ? 'bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span>Fusion</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('mods');
            }}
            className={`min-h-[38px] px-1.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 ${
              tab === 'mods'
                ? 'bg-violet-400 text-slate-950 shadow-[0_0_12px_rgba(167,139,250,0.4)]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5 shrink-0" />
            <span>Mods</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('crest');
            }}
            className={`min-h-[38px] px-1.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 ${
              tab === 'crest'
                ? 'bg-rose-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.4)]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5 shrink-0" />
            <span>Crest</span>
          </button>
        </div>

        {/* ============================================================
         * CHIPS TAB — PHYSICAL PCB WORKBENCH
         * ============================================================ */}
        {tab === 'chips' && (
          <div className="space-y-4">
            {/* Illuminated PCB Circuit Board Workbench */}
            <div className="relative rounded-2xl border-2 border-emerald-500/45 bg-[#041d17] p-3.5 sm:p-4 overflow-hidden shadow-inner">
              {/* Subtle solder grid */}
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(16,185,129,0.09)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,185,129,0.09)_1px,transparent_1px)] bg-[size:16px_16px]" />
              {/* Corner brass mounting screws */}
              <span className="absolute top-2 left-2 w-2.5 h-2.5 rounded-full bg-amber-300/80 border border-amber-700 shadow-inner" />
              <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-amber-300/80 border border-amber-700 shadow-inner" />
              <span className="absolute bottom-2 left-2 w-2.5 h-2.5 rounded-full bg-amber-300/80 border border-amber-700 shadow-inner" />
              <span className="absolute bottom-2 right-2 w-2.5 h-2.5 rounded-full bg-amber-300/80 border border-amber-700 shadow-inner" />

              {/* Top PCB Silkscreen Bar */}
              <div className="relative flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-emerald-500/25">
                <div className="flex items-center gap-2 font-pixel text-[9px] text-emerald-300">
                  <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                  <span>PCB WORKBENCH · REV 4.2</span>
                </div>
                <span className="font-chakra text-[11px] font-bold text-amber-200 tabular-nums">
                  {equippedChips.length}/{maxSlots} SOCKETS ACTIVE
                </span>
              </div>

              {/* SVG Copper/Cyan Circuit Traces connecting bus to 3 chip sockets */}
              <div className="relative mt-3">
                <svg
                  className="pointer-events-none hidden sm:block absolute inset-x-0 -top-3 w-full h-5"
                  viewBox="0 0 600 20"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M 100 0 L 100 10 L 300 10 M 300 0 L 300 20 M 500 0 L 500 10 L 300 10"
                    fill="none"
                    stroke={equippedChips.length > 0 ? '#34d399' : '#065f46'}
                    strokeWidth="2.5"
                    strokeDasharray={benchPulse > 0 ? '8 4' : undefined}
                  />
                  <circle cx="100" cy="10" r="3" fill="#6ee7b7" />
                  <circle cx="300" cy="10" r="3.5" fill="#fbbf24" />
                  <circle cx="500" cy="10" r="3" fill="#6ee7b7" />
                </svg>

                {/* 3 Physical IC Chip Sockets */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {[0, 1, 2].map((slotIdx) => {
                    const isLocked = slotIdx >= maxSlots;
                    const chipId = !isLocked ? equippedChips[slotIdx] : undefined;
                    const spec = chipId ? DIGI_CHIP_MAP[chipId] : null;

                    return (
                      <div key={slotIdx} className="relative flex flex-col items-stretch">
                        {/* Top silkscreen label */}
                        <div className="flex items-center justify-between px-1 mb-1 font-pixel text-[8px] text-emerald-300/80">
                          <span>SOCKET 0{slotIdx + 1}</span>
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isLocked
                                ? 'bg-slate-600'
                                : spec
                                ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                                : 'bg-amber-400/60 animate-pulse'
                            }`}
                          />
                        </div>

                        {/* IC Socket Housing with metallic pins */}
                        <div
                          className={`relative rounded-xl border-2 px-3 py-3 min-h-[88px] flex flex-col justify-between transition-all ${
                            isLocked
                              ? 'bg-slate-950/85 border-slate-700/80 border-dashed text-slate-500'
                              : spec
                              ? `bg-slate-900 shadow-[0_0_16px_rgba(16,185,129,0.22)] ${spec.borderClass}`
                              : 'bg-[#03130f] border-dashed border-emerald-500/45 text-emerald-400/60'
                          }`}
                        >
                          {/* Decorative gold IC pins along left & right */}
                          {!isLocked && (
                            <>
                              <div className="pointer-events-none absolute -left-[5px] top-3 bottom-3 flex flex-col justify-between">
                                {[0, 1, 2, 3].map((p) => (
                                  <span
                                    key={p}
                                    className={`w-1.5 h-1.5 rounded-[1px] ${
                                      spec ? 'bg-amber-300' : 'bg-emerald-700/70'
                                    }`}
                                  />
                                ))}
                              </div>
                              <div className="pointer-events-none absolute -right-[5px] top-3 bottom-3 flex flex-col justify-between">
                                {[0, 1, 2, 3].map((p) => (
                                  <span
                                    key={p}
                                    className={`w-1.5 h-1.5 rounded-[1px] ${
                                      spec ? 'bg-amber-300' : 'bg-emerald-700/70'
                                    }`}
                                  />
                                ))}
                              </div>
                            </>
                          )}

                          {isLocked ? (
                            <div className="flex-1 flex flex-col items-center justify-center gap-1 text-center">
                              <Lock className="w-4 h-4 text-slate-500" />
                              <span className="font-pixel text-[8px] text-slate-400">
                                RANK 3 LOCK
                              </span>
                            </div>
                          ) : spec ? (
                            <>
                              <div className="flex items-start gap-2">
                                <div className="w-8 h-8 rounded-lg bg-slate-950/90 border border-slate-700/80 flex items-center justify-center shrink-0">
                                  <PixelChipIcon category={spec.category} className="w-6 h-6" />
                                </div>
                                <div className="space-y-0.5 min-w-0">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className={`font-chakra font-bold text-xs truncate ${spec.accentClass}`}>
                                      {spec.name}
                                    </span>
                                  </div>
                                  <div className="text-[11px] font-chakra text-slate-200 leading-tight">
                                    {spec.shortEffect}
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  sound.playButton();
                                  onToggleEquipChip(spec.id);
                                  setBenchPulse((p) => p + 1);
                                }}
                                className="mt-2 w-full py-1 rounded-lg bg-slate-800 hover:bg-rose-950/70 border border-slate-700 hover:border-rose-500/50 text-slate-200 hover:text-rose-200 text-[10px] font-pixel cursor-pointer transition-colors"
                              >
                                EJECT
                              </button>
                            </>
                          ) : (
                            <div className="flex-1 flex flex-col items-center justify-center gap-1 text-center">
                              <Layers className="w-4 h-4 text-emerald-500/60" />
                              <span className="font-pixel text-[8px] text-emerald-400/70">
                                OPEN SOCKET
                              </span>
                              <span className="font-chakra text-[10px] text-slate-400">
                                Tap module below
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Central Core Bus Silkscreen */}
                <div className="mt-3 pt-2 border-t border-emerald-500/20 flex items-center justify-between gap-2 text-[10px] font-chakra text-emerald-300/80">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-sm bg-amber-300/90" />
                    <span>DIGI-BUS LINK: {equippedChips.length > 0 ? 'SOLDERED & ONLINE' : 'STANDBY'}</span>
                  </span>
                  {tamerRank < 3 && (
                    <span className="text-slate-400">Rank 3 unlocks Socket 03</span>
                  )}
                </div>
              </div>
            </div>

            {/* IC Module Parts Tray */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleGridChips.map((chip) => {
                const isOwned = ownedChips.includes(chip.id);
                const isEquipped = equippedChips.includes(chip.id);
                const rankLocked = !isOwned && tamerRank < chip.minTamerRank;
                const canAfford = pet.digiBits >= chip.price;

                return (
                  <div
                    key={chip.id}
                    className={`relative p-3.5 rounded-2xl bg-slate-950/85 border flex flex-col justify-between gap-2.5 overflow-hidden ${
                      isEquipped
                        ? `${chip.borderClass} shadow-[0_0_14px_rgba(16,185,129,0.16)]`
                        : 'border-cyan-500/20'
                    }`}
                  >
                    {/* Tiny corner IC pin marks */}
                    <div className="flex items-center justify-between gap-2 text-[10px] font-pixel text-slate-400">
                      <span className={chip.craftOnly ? 'text-cyan-300' : 'text-emerald-300/90'}>
                        {chip.craftOnly ? 'MK.II OVERCLOCK' : `${chip.category.toUpperCase()} IC`}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {isEquipped && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                        <span>{chip.craftOnly ? 'CRAFTED' : `RANK ${chip.minTamerRank}+`}</span>
                      </span>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                        <PixelChipIcon category={chip.category} className="w-7 h-7" />
                      </div>
                      <div className="min-w-0">
                        <h4 className={`font-chakra font-bold text-sm ${chip.accentClass}`}>
                          {chip.name}
                        </h4>
                        <div className="text-xs font-chakra font-semibold text-white mt-0.5">
                          {chip.shortEffect}
                        </div>
                        <p className="text-[11px] font-chakra text-slate-400 mt-1 leading-relaxed">
                          {chip.description}
                        </p>
                      </div>
                    </div>

                    {isOwned ? (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          onToggleEquipChip(chip.id);
                          setBenchPulse((p) => p + 1);
                        }}
                        className={`min-h-[42px] px-3 py-1.5 rounded-xl font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          isEquipped
                            ? 'bg-emerald-500/20 border border-emerald-400/55 text-emerald-200'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Slotted on Board</span>
                          </>
                        ) : (
                          <>
                            <Cpu className="w-3.5 h-3.5" />
                            <span>Slot into Board</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={rankLocked || !canAfford}
                        onClick={() => {
                          sound.playArcadeSuccess();
                          onBuyChip(chip.id);
                          setBenchPulse((p) => p + 1);
                        }}
                        className="min-h-[42px] px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                      >
                        {rankLocked ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Requires Rank {chip.minTamerRank}</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Fabricate ({chip.price} Bits)</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ============================================================
         * FUSION LAB TAB
         * ============================================================ */}
        {tab === 'lab' && (
          <div className="space-y-4">
            {/* Crafting Stock Banner */}
            <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-cyan-500/35 grid grid-cols-3 gap-2.5 text-center tabular-nums">
              <div className="p-2 rounded-xl bg-slate-900/90 border border-cyan-500/25">
                <div className="text-[10px] font-pixel text-cyan-300">SHARDS</div>
                <div className="font-chakra font-bold text-white text-xl mt-0.5">
                  {craftMats.dataShards}
                </div>
                <div className="text-[10px] font-chakra text-slate-400">
                  Spire · GP · Recycle
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-900/90 border border-rose-500/25">
                <div className="text-[10px] font-pixel text-rose-300">CORES</div>
                <div className="font-chakra font-bold text-white text-xl mt-0.5">
                  {craftMats.bossCores}
                </div>
                <div className="text-[10px] font-chakra text-slate-400">
                  Rifts · GP · Raid
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-900/90 border border-amber-500/25">
                <div className="text-[10px] font-pixel text-amber-300">BITS</div>
                <div className="font-chakra font-bold text-white text-xl mt-0.5">
                  {pet.digiBits.toLocaleString()}
                </div>
                <div className="text-[10px] font-chakra text-slate-400">Fusion Budget</div>
              </div>
            </div>

            {/* Lab Sub-Tabs */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-950/90 border border-cyan-500/25">
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setLabSubTab('fuse');
                }}
                className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                  labSubTab === 'fuse'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Zap className="w-3 h-3 shrink-0" />
                <span>Fuse Mk.II</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setLabSubTab('scrolls');
                }}
                className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                  labSubTab === 'scrolls'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ScrollText className="w-3 h-3 shrink-0" />
                <span>Skill Scrolls</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setLabSubTab('recycle');
                }}
                className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                  labSubTab === 'recycle'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <RefreshCw className="w-3 h-3 shrink-0" />
                <span>Recycle</span>
              </button>
            </div>

            {labSubTab === 'fuse' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CRAFTABLE_DIGI_CHIPS.map((chip) => {
                  const cost = chip.craftCost!;
                  const baseSpec = DIGI_CHIP_MAP[cost.baseChipId];
                  const alreadyCrafted = ownedChips.includes(chip.id);
                  const hasBase = ownedChips.includes(cost.baseChipId);
                  const hasShards = craftMats.dataShards >= cost.shards;
                  const hasCores = craftMats.bossCores >= cost.cores;
                  const hasBits = pet.digiBits >= cost.bits;
                  const canCraft =
                    !alreadyCrafted &&
                    hasBase &&
                    hasShards &&
                    hasCores &&
                    hasBits &&
                    Boolean(onCraftChip);

                  return (
                    <div
                      key={chip.id}
                      className={`p-3.5 rounded-2xl bg-slate-950/85 border flex flex-col justify-between gap-3 ${
                        alreadyCrafted ? 'border-emerald-500/45' : chip.borderClass
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-pixel">
                          <span className="text-cyan-300">MK.II FUSION</span>
                          <span className="text-slate-400">{chip.category.toUpperCase()}</span>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                            <PixelChipIcon category={chip.category} className="w-7 h-7" />
                          </div>
                          <div className="min-w-0">
                            <h4 className={`font-chakra font-bold text-sm ${chip.accentClass}`}>
                              {chip.name}
                            </h4>
                            <div className="text-xs font-chakra font-semibold text-white">
                              {chip.shortEffect}
                            </div>
                            <p className="text-[11px] font-chakra text-slate-400 leading-relaxed">
                              {chip.description}
                            </p>
                          </div>
                        </div>

                        <div className="pt-1.5 grid grid-cols-2 gap-1.5 text-[11px] font-chakra tabular-nums">
                          <div className={hasBase ? 'text-emerald-300' : 'text-rose-300'}>
                            {hasBase ? '✓' : '✕'} {baseSpec?.name || 'Base Chip'}
                          </div>
                          <div className={hasShards ? 'text-cyan-300' : 'text-rose-300'}>
                            {craftMats.dataShards}/{cost.shards} Shards
                          </div>
                          <div className={hasCores ? 'text-amber-300' : 'text-rose-300'}>
                            {craftMats.bossCores}/{cost.cores} Core{cost.cores > 1 ? 's' : ''}
                          </div>
                          <div className={hasBits ? 'text-amber-200' : 'text-rose-300'}>
                            {cost.bits.toLocaleString()} Bits
                          </div>
                        </div>
                      </div>

                      {alreadyCrafted ? (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playButton();
                            onToggleEquipChip(chip.id);
                          }}
                          className={`min-h-[42px] px-3 py-2 rounded-xl font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                            equippedChips.includes(chip.id)
                              ? 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-200'
                              : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {equippedChips.includes(chip.id) ? 'Crafted & Slotted' : 'Crafted — Slot'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canCraft}
                          onClick={() => {
                            sound.playArcadeSuccess();
                            onCraftChip?.(chip.id);
                          }}
                          className="min-h-[42px] px-3 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>
                            {!hasBase
                              ? 'Need Base Chip'
                              : !hasShards || !hasCores
                              ? 'Need Materials'
                              : !hasBits
                              ? 'Need Bits'
                              : `Fuse ${chip.name}`}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {labSubTab === 'scrolls' && (
              <div className="p-3.5 rounded-2xl bg-slate-950/85 border border-amber-500/35 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-chakra">
                  <span className="font-bold text-amber-300 flex items-center gap-1.5">
                    <ScrollText className="w-4 h-4 shrink-0" />
                    <span>Skill Scroll Synthesis</span>
                  </span>
                  <span className="text-slate-400">Read scrolls in Training &rarr; Moves</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SKILL_SCROLLS.map((scroll) => {
                    const alreadyKnown = (pet.learnedAttackIds || []).includes(scroll.moveId);
                    const bagQty = ownedScrollCounts[scroll.id] || 0;
                    const canAfford =
                      craftMats.dataShards >= scroll.craftShards &&
                      pet.digiBits >= scroll.craftBits &&
                      Boolean(onCraftSkillScroll);
                    return (
                      <div
                        key={scroll.id}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-2 text-xs font-chakra ${scroll.accentClass}`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-white">{scroll.name}</span>
                            {alreadyKnown ? (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[10px] font-bold">
                                Known
                              </span>
                            ) : bagQty > 0 ? (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-bold tabular-nums">
                                Bag: {bagQty}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[11px] text-slate-300 leading-snug">
                            {scroll.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford || alreadyKnown}
                          onClick={() => {
                            sound.playArcadeSuccess();
                            onCraftSkillScroll?.(scroll.id);
                          }}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs cursor-pointer tabular-nums"
                        >
                          {alreadyKnown
                            ? 'Already Learned'
                            : `Craft (${scroll.craftShards} Shards · ${scroll.craftBits.toLocaleString()} Bits)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {labSubTab === 'recycle' && (
              <div className="p-3.5 rounded-2xl bg-slate-950/85 border border-emerald-500/30 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-chakra font-bold text-emerald-300">
                  <RefreshCw className="w-4 h-4" />
                  <span>Recycle Excess Items into Data Shards</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DISMANTLE_RECIPES.map((rec) => {
                    const ownedQty = Math.max(0, Math.round(Number(pet[rec.stockField]) || 0));
                    const canRecycle = ownedQty >= rec.costQty && Boolean(onDismantleForShards);
                    return (
                      <div
                        key={rec.id}
                        className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs font-chakra tabular-nums"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">{rec.label}</div>
                          <div className="text-[11px] text-slate-400">
                            Stock: {ownedQty} · Yields{' '}
                            <strong className="text-cyan-300">+{rec.shardsGained} Shards</strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canRecycle}
                          onClick={() => {
                            sound.playButton();
                            onDismantleForShards?.(rec.id);
                          }}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs shrink-0 cursor-pointer"
                        >
                          Recycle
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
         * BODY MODS TAB — INTERACTIVE DIGIMON ANATOMY SCANNER + ZOOM LOUPE
         * ============================================================ */}
        {tab === 'mods' && (
          <div className="space-y-4">
            {/* Quick Body-Part Selector Strip */}
            <div className="grid grid-cols-4 gap-1.5">
              {MOD_BODY_HOTSPOTS.map((hs) => {
                const mod = HARDWARE_MOD_MAP[hs.modId];
                const lv = getHardwareModLevel(pet, hs.modId);
                const isSelected = selectedModId === hs.modId;
                return (
                  <button
                    key={hs.modId}
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      setSelectedModId(hs.modId);
                    }}
                    className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                      isSelected
                        ? `${mod.badgeClass} border-2 shadow-md`
                        : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="font-pixel text-[8px]">{hs.shortLabel}</div>
                    <div className="font-chakra font-bold text-[11px] tabular-nums mt-0.5">
                      Lv.{lv}/3
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Scanner Chamber + Zoomed Inspector Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
              {/* LEFT: Full Digimon Bio-Scan Chamber with clickable body hotspots */}
              <div className="relative rounded-2xl border-2 border-cyan-500/45 bg-[radial-gradient(circle_at_50%_55%,rgba(8,145,178,0.22),rgba(3,10,16,0.96)_72%)] p-3 min-h-[260px] flex flex-col justify-between overflow-hidden">
                {/* Scanline grid */}
                <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(to_bottom,rgba(34,211,238,0.05)_0px,rgba(34,211,238,0.05)_1px,transparent_1px,transparent_4px)]" />
                {/* Framing brackets */}
                <span className="pointer-events-none absolute top-2.5 left-2.5 w-4 h-4 border-t-2 border-l-2 border-cyan-400/70" />
                <span className="pointer-events-none absolute top-2.5 right-2.5 w-4 h-4 border-t-2 border-r-2 border-cyan-400/70" />
                <span className="pointer-events-none absolute bottom-2.5 left-2.5 w-4 h-4 border-b-2 border-l-2 border-cyan-400/70" />
                <span className="pointer-events-none absolute bottom-2.5 right-2.5 w-4 h-4 border-b-2 border-r-2 border-cyan-400/70" />

                <div className="relative flex items-center justify-between text-[9px] font-pixel text-cyan-300/90 z-10">
                  <span>BIO-SCAN // {partnerName.toUpperCase()}</span>
                  <span className="text-emerald-300">TAP PART</span>
                </div>

                {/* Centered Digimon + Interactive Hotspots */}
                <div className="relative mx-auto my-2 w-[210px] h-[200px] flex items-center justify-center select-none">
                  {/* Holographic floor ring */}
                  <div className="pointer-events-none absolute bottom-4 w-36 h-6 rounded-full border border-cyan-400/45 bg-cyan-500/10 shadow-[0_0_20px_rgba(34,211,238,0.28)]" />

                  <div
                    className={`relative transition-transform duration-300 ${
                      installFlashMod ? 'scale-105 brightness-125' : ''
                    }`}
                  >
                    <DigimonSprite species={species} action="idle" scale={2.1} />
                  </div>

                  {/* Clickable Body Hotspots */}
                  {MOD_BODY_HOTSPOTS.map((hs) => {
                    const lv = getHardwareModLevel(pet, hs.modId);
                    const isSelected = selectedModId === hs.modId;
                    const justFlashed = installFlashMod === hs.modId;
                    return (
                      <button
                        key={hs.modId}
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          setSelectedModId(hs.modId);
                        }}
                        aria-label={`Inspect ${hs.partLabel} mod`}
                        style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
                        className={`group absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer flex items-center justify-center transition-transform ${
                          isSelected ? 'scale-115' : 'hover:scale-110'
                        }`}
                      >
                        <span
                          className={`relative w-7 h-7 rounded-full border-2 flex items-center justify-center bg-slate-950/65 backdrop-blur-[1px] ${
                            hs.ringClass
                          } ${isSelected || justFlashed ? 'animate-pulse' : 'opacity-80'}`}
                        >
                          <span className={`w-2 h-2 rounded-full ${hs.dotClass}`} />
                        </span>
                        <span
                          className={`pointer-events-none absolute whitespace-nowrap px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-700 font-pixel text-[7px] text-white ${hs.labelPosClass}`}
                        >
                          {hs.shortLabel} {lv}/3
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative text-center text-[10px] font-chakra text-cyan-200/80 z-10">
                  Tap <strong className="text-cyan-300">Head</strong>,{' '}
                  <strong className="text-emerald-300">Core</strong>,{' '}
                  <strong className="text-violet-300">Arms</strong>, or{' '}
                  <strong className="text-amber-300">Base</strong> to zoom in &amp; upgrade
                </div>
              </div>

              {/* RIGHT: Zoomed-In Body-Part Loupe + Upgrade Console */}
              <div
                className={`rounded-2xl border-2 bg-slate-950/90 p-3.5 flex flex-col justify-between gap-3 ${selectedMod.borderClass}`}
              >
                {/* Zoomed Loupe Viewport */}
                <div className="flex items-center gap-3">
                  <div
                    className={`relative w-28 h-28 rounded-2xl border-2 overflow-hidden shrink-0 bg-[radial-gradient(circle,rgba(15,23,42,0.9),rgba(2,6,23,1))] ${selectedMod.borderClass}`}
                  >
                    <div
                      className="w-full h-full flex items-center justify-center transition-all duration-300 ease-out"
                      style={{
                        transformOrigin: `${selectedHotspot.x}% ${selectedHotspot.y}%`,
                        transform: installFlashMod === selectedMod.id ? 'scale(2.55)' : 'scale(2.25)',
                      }}
                    >
                      <DigimonSprite species={species} action="idle" scale={1.5} />
                    </div>
                    {/* Tactical crosshair overlay */}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <span className="w-12 h-12 rounded-full border border-white/45 border-dashed" />
                      <span className="absolute w-16 h-px bg-cyan-300/35" />
                      <span className="absolute h-16 w-px bg-cyan-300/35" />
                    </div>
                    <div className="pointer-events-none absolute top-1 left-1.5 font-pixel text-[7px] text-cyan-200 bg-slate-950/80 px-1 rounded">
                      2.3X
                    </div>
                    <div className="pointer-events-none absolute bottom-1 right-1 font-pixel text-[7px] text-amber-200 bg-slate-950/80 px-1 rounded tabular-nums">
                      {selectedHotspot.code}
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-pixel text-[8px] text-slate-400">
                        {selectedHotspot.partLabel.toUpperCase()}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[9px] font-pixel tabular-nums ${selectedMod.badgeClass}`}
                      >
                        Lv.{selectedModLevel}/3
                      </span>
                    </div>
                    <h4 className={`font-chakra font-bold text-base leading-tight ${selectedMod.accentClass}`}>
                      {selectedMod.name}
                    </h4>
                    <div className="text-[11px] font-chakra font-semibold text-white">
                      {selectedMod.tagline}
                    </div>
                  </div>
                </div>

                <p className="text-[11px] font-chakra text-slate-300 leading-relaxed">
                  {selectedMod.description}
                </p>

                {/* Upgrade Tier Pips */}
                <div className="space-y-1">
                  {selectedMod.levels.map((lv) => {
                    const unlocked = selectedModLevel >= lv.level;
                    return (
                      <div
                        key={lv.level}
                        className={`text-[11px] font-chakra px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 ${
                          unlocked
                            ? 'bg-emerald-950/40 border-emerald-500/45 text-emerald-200'
                            : 'bg-slate-900/75 border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="font-bold shrink-0">
                          {unlocked ? '✓ ' : ''}Lv.{lv.level}
                        </span>
                        <span className="truncate">{lv.summary}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Action Button */}
                {selectedModMax ? (
                  <div className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/55 text-emerald-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5">
                    <Check className="w-4 h-4" />
                    <span>MAX MOD INSTALLED</span>
                  </div>
                ) : selectedNextCost ? (
                  <button
                    type="button"
                    disabled={!canAffordSelectedMod}
                    onClick={triggerModInstall}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>
                      Install Lv.{selectedNextCost.level} ({selectedNextCost.shards}S
                      {selectedNextCost.cores > 0 ? ` · ${selectedNextCost.cores}C` : ''} ·{' '}
                      {selectedNextCost.bits.toLocaleString()}B)
                    </span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
         * CREST FORGE & OVERCLOCK TAB
         * ============================================================ */}
        {tab === 'crest' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-950/90 border border-rose-500/30">
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setCrestSubTab('tree');
                }}
                className={`min-h-[36px] px-2 py-1 rounded-lg text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                  crestSubTab === 'tree'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Crest Tree ({unlockedCrestNodes.length}/{CREST_MASTERY_NODES.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setCrestSubTab('overclock');
                }}
                className={`min-h-[36px] px-2 py-1 rounded-lg text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                  crestSubTab === 'overclock'
                    ? 'bg-rose-500 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>
                  X-Overclock{overclockInfo.active ? ` (${overclockInfo.battlesRemaining})` : ''}
                </span>
              </button>
            </div>

            {crestSubTab === 'overclock' && (
              <div
                className={`p-4 rounded-2xl border space-y-3 ${
                  overclockInfo.active
                    ? 'bg-gradient-to-r from-rose-950/55 via-amber-950/35 to-slate-950 border-rose-400/70'
                    : 'bg-slate-950/85 border-rose-500/40'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Flame className="w-4 h-4 text-rose-400 shrink-0" />
                      <h4 className="font-chakra font-bold text-white text-base">
                        X-Overclock Awakening
                      </h4>
                      {overclockInfo.active && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-500 text-white font-pixel text-[9px] tabular-nums">
                          ACTIVE · {overclockInfo.battlesRemaining} BATTLES
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-chakra text-slate-300">
                      Spend Boss Cores + Data Shards to ignite a crimson-gold X-Energy state for{' '}
                      <strong className="text-amber-300">{OVERCLOCK_GRANT_BATTLES} battles</strong>:{' '}
                      <strong className="text-rose-300">+18% ATK, +15% DEF, +16% SPD</strong>,{' '}
                      <strong className="text-cyan-300">+35% Overdrive Charge</strong>, and{' '}
                      <strong className="text-emerald-300">32% Twin-Strike</strong> follow-up hits!
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!canTriggerXOverclock(pet) || !onTriggerOverclock}
                    onClick={() => {
                      sound.playSuccess();
                      onTriggerOverclock?.();
                    }}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-35 disabled:cursor-not-allowed text-white font-chakra font-bold text-xs shrink-0 cursor-pointer tabular-nums"
                  >
                    Ignite ({OVERCLOCK_COST.cores} Cores · {OVERCLOCK_COST.shards} Shards)
                  </button>
                </div>
              </div>
            )}

            {crestSubTab === 'tree' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-chakra">
                  <span className="font-bold text-amber-300 uppercase tracking-wider">
                    Permanent Account Perks
                  </span>
                  <span className="text-slate-400">
                    Find each Armor Crest first · Kept across hatches
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CREST_MASTERY_NODES.map((node) => {
                    const unlocked = unlockedCrestNodes.includes(node.id);
                    const hasCrest = hasRequiredCrestForNode(pet, node);
                    const canUnlock = canUnlockCrestNode(pet, node.id);

                    return (
                      <div
                        key={node.id}
                        className={`p-3.5 rounded-2xl border flex flex-col justify-between gap-2.5 ${
                          unlocked
                            ? 'bg-emerald-950/25 border-emerald-500/45'
                            : hasCrest
                            ? node.borderClass
                            : 'bg-slate-950/75 border-slate-800'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="relative w-11 h-11 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                            <div
                              className={
                                hasCrest || unlocked
                                  ? ''
                                  : 'brightness-0 blur-[5px] opacity-40 select-none pointer-events-none'
                              }
                            >
                              <PixelRelicIcon relicId={node.requiredRelicId} className="w-8 h-8" />
                            </div>
                            {!hasCrest && !unlocked && (
                              <div className="absolute inset-0 flex items-center justify-center">
                                <Lock className="w-4 h-4 text-slate-400" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-1.5 flex-wrap">
                              <span
                                className={`font-chakra font-bold text-sm ${
                                  hasCrest || unlocked ? node.accentClass : 'text-slate-400'
                                }`}
                              >
                                {hasCrest || unlocked ? node.name : 'Locked Crest Mastery'}
                              </span>
                              <span
                                className={`text-[10px] font-chakra font-bold px-2 py-0.5 rounded border ${
                                  hasCrest || unlocked
                                    ? 'text-slate-300 bg-slate-900/90 border-slate-700'
                                    : 'text-slate-500 bg-slate-950 border-slate-800'
                                }`}
                              >
                                {hasCrest || unlocked ? `Crest of ${node.crestLabel}` : 'Locked Crest'}
                              </span>
                            </div>
                            <div
                              className={`text-xs font-chakra font-bold ${
                                hasCrest || unlocked ? 'text-emerald-300' : 'text-slate-500'
                              }`}
                            >
                              {hasCrest || unlocked
                                ? node.shortEffect
                                : `Clear ${node.adventureZoneName} Wave 6 to reveal`}
                            </div>
                            {(hasCrest || unlocked) && (
                              <p className="text-[11px] font-chakra text-slate-300 leading-snug">
                                {node.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {unlocked ? (
                          <div className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5">
                            <Check className="w-3.5 h-3.5" />
                            <span>Permanent Node Active</span>
                          </div>
                        ) : !hasCrest ? (
                          <div className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 font-chakra font-bold text-xs flex items-center justify-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            <span>Clear {node.adventureZoneName}</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canUnlock || !onUnlockCrestNode}
                            onClick={() => {
                              sound.playSuccess();
                              onUnlockCrestNode?.(node.id);
                            }}
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 font-chakra font-bold text-xs cursor-pointer tabular-nums"
                          >
                            Unlock ({node.coreCost} Cores · {node.shardCost} Shards ·{' '}
                            {node.bitCost.toLocaleString()} Bits)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
