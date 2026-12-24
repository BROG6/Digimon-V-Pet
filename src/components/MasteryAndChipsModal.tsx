import React, { useMemo, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import {
  ArrowLeft,
  Award,
  Check,
  Flame,
  Layers,
  Lock,
  RefreshCw,
  ScrollText,
  ShoppingBag,
  Sliders,
  Sparkles,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { CrestMasteryNodeId, DigiChipId, HardwareModId, PetState, TamerTitleId } from '../types/digimon';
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
  MASTERY_CHALLENGES,
  TAMER_TITLES,
  getAvailableChipSlots,
  getBattleExpMasteryRank,
  getCraftMaterials,
  getMasteryState,
  getUnlockedTitleIds,
} from '../utils/digiChipsAndMastery';
import { computeTamerRankProgress } from '../utils/tamerRank';
import { sound } from '../utils/audio';
import {
  SKILL_SCROLLS,
  getMoveMasteryInfo,
  getOwnedSkillScrollCounts,
} from '../utils/techniqueMastery';
import {
  HARDWARE_MOD_SPECS,
  getHardwareModBonuses,
  getHardwareModLevel,
} from '../utils/hardwareMods';
import { TAMER_TITLE_PERKS } from '../utils/tamerWave2Engine';
import { PixelRelicIcon } from './PixelItemIcons';

interface MasteryAndChipsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  initialTab?: 'chips' | 'lab' | 'mods' | 'crest' | 'mastery';
  onBuyChip: (chipId: DigiChipId) => void;
  onToggleEquipChip: (chipId: DigiChipId) => void;
  onEquipTitle: (titleId: TamerTitleId) => void;
  onClaimChallenge: (challengeId: string) => void;
  onCraftChip?: (chipId: DigiChipId) => void;
  onCraftSkillScroll?: (scrollId: string) => void;
  onDismantleForShards?: (recipeId: DismantleRecipe['id']) => void;
  onUpgradeMod?: (modId: HardwareModId) => void;
  onTriggerOverclock?: () => void;
  onUnlockCrestNode?: (nodeId: CrestMasteryNodeId) => void;
}

export const MasteryAndChipsModal: React.FC<MasteryAndChipsModalProps> = ({
  isOpen,
  onClose,
  pet,
  initialTab = 'chips',
  onBuyChip,
  onToggleEquipChip,
  onEquipTitle,
  onClaimChallenge,
  onCraftChip,
  onCraftSkillScroll,
  onDismantleForShards,
  onUpgradeMod,
  onTriggerOverclock,
  onUnlockCrestNode,
}) => {
  const goBack = useModalBack();
  const [tab, setTab] = useState<'chips' | 'lab' | 'mods' | 'crest' | 'mastery'>(initialTab);
  const [labSubTab, setLabSubTab] = useState<'fuse' | 'scrolls' | 'recycle'>('fuse');
  const [crestSubTab, setCrestSubTab] = useState<'tree' | 'overclock'>('tree');
  const overclockInfo = useMemo(() => getXOverclockBonuses(pet), [pet]);
  const unlockedCrestNodes = useMemo(() => getUnlockedCrestNodes(pet), [pet]);
  const hwBonuses = useMemo(() => getHardwareModBonuses(pet), [pet]);
  const tamerRank = useMemo(() => computeTamerRankProgress(pet).rank, [pet]);
  const maxSlots = getAvailableChipSlots(tamerRank);
  const ownedChips = pet.companionSystems?.ownedChips || [];
  const equippedChips = pet.companionSystems?.equippedChips || [];
  const mastery = useMemo(() => getMasteryState(pet), [pet]);
  const unlockedTitles = useMemo(() => getUnlockedTitleIds(pet), [pet]);
  const equippedTitle = pet.companionSystems?.equippedTitle || 'digital_rookie';
  const battleMastery = useMemo(() => getBattleExpMasteryRank(pet.battleExp), [pet.battleExp]);
  const craftMats = useMemo(() => getCraftMaterials(pet), [pet]);
  const ownedScrollCounts = useMemo(() => getOwnedSkillScrollCounts(pet), [pet]);
  const masteredMoveCount = useMemo(() => {
    const prof = pet.companionSystems?.moveProficiency || {};
    return Object.values(prof).filter((uses) => getMoveMasteryInfo(uses).level >= 2).length;
  }, [pet.companionSystems?.moveProficiency]);

  React.useEffect(() => {
    if (isOpen) setTab(initialTab);
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const visibleGridChips = DIGI_CHIPS.filter(
    (chip) => !chip.craftOnly || ownedChips.includes(chip.id)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-slate-900 border border-indigo-500/45 rounded-3xl p-4 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto space-y-5">
        <div className="flex items-start justify-between gap-2.5">
          <button
            type="button"
            onClick={() => goBack(() => {
              sound.playButton();
              onClose();
            })}
            aria-label="Back"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-indigo-300 text-xs font-chakra font-bold">
              <Layers className="w-4 h-4 shrink-0" />
              <span>Digivice Loadout, Chip Lab &amp; Mastery</span>
            </div>
            <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl mt-0.5">
              Digi-Chips, Fusion Lab &amp; Mastery
            </h3>
            <p className="text-slate-400 text-xs sm:text-sm font-chakra">
              Socket passive Digi-Chips, fuse Overclocked Mk.II chips, and advance your Battle EXP Mastery Rank.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            aria-label="Close Digi-Chips and Mastery"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('chips');
            }}
            className={`min-h-[38px] px-1 py-1.5 rounded-lg text-[11px] sm:text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
              tab === 'chips'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Chips</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('lab');
            }}
            className={`min-h-[38px] px-1 py-1.5 rounded-lg text-[11px] sm:text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
              tab === 'lab'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span>Lab</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('mods');
            }}
            className={`min-h-[38px] px-1 py-1.5 rounded-lg text-[11px] sm:text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
              tab === 'mods'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span>Mods</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('crest');
            }}
            className={`min-h-[38px] px-1 py-1.5 rounded-lg text-[11px] sm:text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
              tab === 'crest'
                ? 'bg-rose-500 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5 shrink-0" />
            <span>Crest</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('mastery');
            }}
            className={`min-h-[38px] px-1 py-1.5 rounded-lg text-[11px] sm:text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
              tab === 'mastery'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>Rank {battleMastery.roman}</span>
          </button>
        </div>

        {tab === 'chips' && (
          <div className="space-y-4">
            {/* Active Slots Summary */}
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-chakra">
                <span className="font-bold text-slate-200">
                  Equipped Loadout ({equippedChips.length}/{maxSlots} Slots)
                </span>
                <span className="text-amber-300 font-bold tabular-nums">
                  {pet.digiBits.toLocaleString()} Bits
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {Array.from({ length: maxSlots }).map((_, slotIdx) => {
                  const chipId = equippedChips[slotIdx];
                  const spec = chipId ? DIGI_CHIP_MAP[chipId] : null;
                  return (
                    <div
                      key={slotIdx}
                      className={`p-2.5 rounded-xl border text-xs font-chakra flex items-center justify-between gap-2 ${
                        spec
                          ? `bg-slate-900 ${spec.borderClass}`
                          : 'bg-slate-950 border-dashed border-slate-700 text-slate-500'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className={`font-bold truncate ${spec ? spec.accentClass : ''}`}>
                          {spec ? spec.name : `Empty Slot ${slotIdx + 1}`}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {spec ? spec.shortEffect : 'Select an owned chip below'}
                        </div>
                      </div>
                      {spec && (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playButton();
                            onToggleEquipChip(spec.id);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold shrink-0 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {tamerRank < 3 && (
                <p className="text-[11px] font-chakra text-slate-400">
                  Reach Tamer Rank 3 to unlock your 3rd Digi-Chip slot.
                </p>
              )}
            </div>

            {/* Catalog */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleGridChips.map((chip) => {
                const isOwned = ownedChips.includes(chip.id);
                const isEquipped = equippedChips.includes(chip.id);
                const rankLocked = !isOwned && tamerRank < chip.minTamerRank;
                const canAfford = pet.digiBits >= chip.price;

                return (
                  <div
                    key={chip.id}
                    className={`p-3.5 rounded-2xl bg-slate-950/75 border flex flex-col justify-between gap-2.5 ${
                      isEquipped ? chip.borderClass : 'border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-chakra text-slate-400">
                        <span>{chip.craftOnly ? 'Mk.II Overclocked' : `${chip.category} Chip`}</span>
                        <span>{chip.craftOnly ? 'Crafted' : `Rank ${chip.minTamerRank}+`}</span>
                      </div>
                      <h4 className={`font-chakra font-bold text-sm mt-0.5 ${chip.accentClass}`}>
                        {chip.name}
                      </h4>
                      <div className="text-xs font-chakra font-semibold text-white mt-0.5">
                        {chip.shortEffect}
                      </div>
                      <p className="text-[11px] font-chakra text-slate-400 mt-1 leading-relaxed">
                        {chip.description}
                      </p>
                    </div>

                    {isOwned ? (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          onToggleEquipChip(chip.id);
                        }}
                        className={`min-h-[42px] px-3 py-1.5 rounded-xl font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          isEquipped
                            ? 'bg-emerald-500/20 border border-emerald-400/55 text-emerald-200'
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Equipped</span>
                          </>
                        ) : (
                          <span>Equip Chip</span>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={rankLocked || !canAfford}
                        onClick={() => {
                          sound.playArcadeSuccess();
                          onBuyChip(chip.id);
                        }}
                        className="min-h-[42px] px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                      >
                        {rankLocked ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Requires Rank {chip.minTamerRank}</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Install ({chip.price} Bits)</span>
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

        {tab === 'lab' && (
          <div className="space-y-4">
            {/* Crafting Inventory Banner */}
            <div className="p-4 rounded-2xl bg-slate-950/85 border border-cyan-500/35 grid grid-cols-3 gap-3 text-center tabular-nums">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] font-chakra text-cyan-300 font-bold">Data Shards</div>
                <div className="font-chakra font-bold text-white text-xl mt-0.5">
                  {craftMats.dataShards}
                </div>
                <div className="text-[10px] font-chakra text-slate-400">
                  Spire · Grand Prix · Dismantle
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] font-chakra text-rose-300 font-bold">Boss Cores</div>
                <div className="font-chakra font-bold text-white text-xl mt-0.5">
                  {craftMats.bossCores}
                </div>
                <div className="text-[10px] font-chakra text-slate-400">
                  Boss Rifts · Grand Prix · Raid
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] font-chakra text-amber-300 font-bold">DigiBits</div>
                <div className="font-chakra font-bold text-white text-xl mt-0.5">
                  {pet.digiBits.toLocaleString()}
                </div>
                <div className="text-[10px] font-chakra text-slate-400">Fusion Fee Budget</div>
              </div>
            </div>

            {/* Lab Sub-Tabs */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-950/90 border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setLabSubTab('fuse');
                }}
                className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                  labSubTab === 'fuse'
                    ? 'bg-cyan-500 text-slate-950'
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

            {/* Overclocked Mk.II Recipes */}
            {labSubTab === 'fuse' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-chakra px-1">
                <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <Zap className="w-4 h-4" />
                  <span>Overclocked Mk.II Chip Fusion</span>
                </span>
                <span className="text-slate-400">Requires base Mk.I chip + materials</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CRAFTABLE_DIGI_CHIPS.map((chip) => {
                  const cost = chip.craftCost!;
                  const baseSpec = DIGI_CHIP_MAP[cost.baseChipId];
                  const alreadyCrafted = ownedChips.includes(chip.id);
                  const hasBase = ownedChips.includes(cost.baseChipId);
                  const hasShards = craftMats.dataShards >= cost.shards;
                  const hasCores = craftMats.bossCores >= cost.cores;
                  const hasBits = pet.digiBits >= cost.bits;
                  const canCraft = !alreadyCrafted && hasBase && hasShards && hasCores && hasBits && Boolean(onCraftChip);

                  return (
                    <div
                      key={chip.id}
                      className={`p-3.5 rounded-2xl bg-slate-950/80 border flex flex-col justify-between gap-3 ${
                        alreadyCrafted ? 'border-emerald-500/45' : chip.borderClass
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-chakra">
                          <span className="text-cyan-300 font-bold">Tier-2 Fusion</span>
                          <span className="text-slate-400">{chip.category}</span>
                        </div>
                        <h4 className={`font-chakra font-bold text-sm ${chip.accentClass}`}>
                          {chip.name}
                        </h4>
                        <div className="text-xs font-chakra font-semibold text-white">
                          {chip.shortEffect}
                        </div>
                        <p className="text-[11px] font-chakra text-slate-400 leading-relaxed">
                          {chip.description}
                        </p>

                        <div className="pt-1.5 grid grid-cols-2 gap-1.5 text-[11px] font-chakra tabular-nums">
                          <div className={hasBase ? 'text-emerald-300' : 'text-rose-300'}>
                            {hasBase ? '✓' : '✕'} {baseSpec?.shortEffect ? baseSpec.name : 'Base Chip'}
                          </div>
                          <div className={hasShards ? 'text-cyan-300' : 'text-rose-300'}>
                            {craftMats.dataShards}/{cost.shards} Data Shards
                          </div>
                          <div className={hasCores ? 'text-amber-300' : 'text-rose-300'}>
                            {craftMats.bossCores}/{cost.cores} Boss Core{cost.cores > 1 ? 's' : ''}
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
                          <span>{equippedChips.includes(chip.id) ? 'Crafted & Equipped' : 'Crafted — Equip'}</span>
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
            </div>
            )}

            {/* Skill Scroll Synthesis */}
            {labSubTab === 'scrolls' && (
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-amber-500/35 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-chakra">
                <span className="font-bold text-amber-300 flex items-center gap-1.5">
                  <ScrollText className="w-4 h-4 shrink-0" />
                  <span>Skill Scroll Synthesis (Cross-Element Techniques)</span>
                </span>
                <span className="text-slate-400">Read crafted scrolls in Training Arena &rarr; Moves</span>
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
                        <p className="text-[11px] text-slate-300 leading-snug">{scroll.description}</p>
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

            {/* Dismantle Excess Supplies */}
            {labSubTab === 'recycle' && (
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-chakra">
                <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4" />
                  <span>Recycle Excess Items into Data Shards</span>
                </span>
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

        {tab === 'mods' && (
          <div className="space-y-4">
            {/* Material Stock Banner */}
            <div className="p-3.5 rounded-2xl bg-slate-950/85 border border-emerald-500/35 grid grid-cols-3 gap-2.5 text-center tabular-nums">
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] font-chakra text-cyan-300 font-bold">Data Shards</div>
                <div className="font-chakra font-bold text-white text-lg">{craftMats.dataShards}</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] font-chakra text-rose-300 font-bold">Boss Cores</div>
                <div className="font-chakra font-bold text-white text-lg">{craftMats.bossCores}</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] font-chakra text-amber-300 font-bold">DigiBits</div>
                <div className="font-chakra font-bold text-white text-lg">{pet.digiBits.toLocaleString()}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {HARDWARE_MOD_SPECS.map((mod) => {
                const level = getHardwareModLevel(pet, mod.id);
                const isMax = level >= 3;
                const nextCost = !isMax ? mod.levels[level] : null;
                const canAfford = Boolean(
                  nextCost &&
                    onUpgradeMod &&
                    craftMats.dataShards >= nextCost.shards &&
                    craftMats.bossCores >= nextCost.cores &&
                    pet.digiBits >= nextCost.bits
                );

                return (
                  <div
                    key={mod.id}
                    className={`p-3.5 rounded-2xl bg-slate-950/80 border flex flex-col justify-between gap-3 ${mod.borderClass}`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-chakra font-bold text-sm ${mod.accentClass}`}>
                          {mod.name}
                        </span>
                        <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-pixel tabular-nums ${mod.badgeClass}`}>
                          Lv.{level}/3
                        </span>
                      </div>
                      <div className="text-xs font-chakra font-semibold text-white">
                        {mod.tagline}
                      </div>
                      <p className="text-[11px] font-chakra text-slate-400 leading-relaxed">
                        {mod.description}
                      </p>

                      {/* Level Tier Pips */}
                      <div className="space-y-1 pt-1">
                        {mod.levels.map((lv) => {
                          const unlocked = level >= lv.level;
                          return (
                            <div
                              key={lv.level}
                              className={`text-[11px] font-chakra px-2 py-1 rounded-lg border flex items-center justify-between gap-2 ${
                                unlocked
                                  ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                                  : 'bg-slate-900/70 border-slate-800 text-slate-400'
                              }`}
                            >
                              <span className="font-bold">Lv.{lv.level}</span>
                              <span className="truncate">{lv.summary}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {isMax ? (
                      <div className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/55 text-emerald-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" />
                        <span>MAX LEVEL INSTALLED</span>
                      </div>
                    ) : nextCost ? (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          sound.playArcadeSuccess();
                          onUpgradeMod?.(mod.id);
                        }}
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>
                          Upgrade Lv.{nextCost.level} ({nextCost.shards}S
                          {nextCost.cores > 0 ? ` · ${nextCost.cores}C` : ''} · {nextCost.bits.toLocaleString()}B)
                        </span>
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'mastery' && (
          <div className="space-y-4">
            {/* Battle EXP Combat Mastery Rank */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-950/55 via-slate-950 to-amber-950/40 border border-orange-400/45 space-y-3 tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Swords className="w-5 h-5 text-orange-300 shrink-0" />
                  <div>
                    <div className="text-[11px] font-chakra text-orange-300 font-bold uppercase tracking-wider">
                      Battle EXP Combat Mastery
                    </div>
                    <h4 className="font-chakra font-bold text-white text-base">
                      Tier {battleMastery.roman} · {battleMastery.title}
                    </h4>
                  </div>
                </div>
                <div className="text-right text-xs font-chakra">
                  <div className="font-bold text-amber-300">
                    {battleMastery.currentExp.toLocaleString()} Battle EXP
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {battleMastery.nextExp !== null
                      ? `Next Tier at ${battleMastery.nextExp.toLocaleString()} EXP`
                      : 'Max Combat Rank'}
                  </div>
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-[width] duration-500"
                  style={{ width: `${battleMastery.progressPct}%` }}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-chakra">
                <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-[10px] text-slate-400">ATK / DEF / SPD</div>
                  <div className="font-bold text-emerald-300">
                    +{Math.round(battleMastery.statBoostPct * 100)}%
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Crit Bonus</div>
                  <div className="font-bold text-amber-300">
                    +{Math.round(battleMastery.critBonus * 100)}%
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Start MP Bonus</div>
                  <div className="font-bold text-cyan-300">+{battleMastery.startMpBonus} MP</div>
                </div>
                <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Attack Slots</div>
                  <div className="font-bold text-white">{battleMastery.maxEquippedAttacks} Slots</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-chakra text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{battleMastery.unlockNote}</span>
                </span>
                <span className="text-cyan-300 font-semibold tabular-nums">
                  Mastered Moves (Lv.2+): {masteredMoveCount} · Trials Cleared: {pet.companionSystems?.trialsCleared ?? 0}
                </span>
              </div>
            </div>

            {/* Title Selector */}
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-chakra font-bold text-amber-300">
                <Award className="w-4 h-4 shrink-0" />
                <span>
                  Equippable Tamer Titles ({unlockedTitles.length}/{TAMER_TITLES.length} Unlocked)
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TAMER_TITLES.map((titleSpec) => {
                  const isUnlocked = unlockedTitles.includes(titleSpec.id);
                  const isActive = equippedTitle === titleSpec.id;
                  const perkSpec = TAMER_TITLE_PERKS[titleSpec.id];
                  return (
                    <button
                      key={titleSpec.id}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => {
                        sound.playButton();
                        onEquipTitle(titleSpec.id);
                      }}
                      title={`${titleSpec.description} · Passive Perk: ${perkSpec?.shortLabel || ''}`}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        isActive
                          ? 'bg-amber-500/20 border-amber-400 text-white cursor-pointer'
                          : isUnlocked
                          ? 'bg-slate-900 border-slate-700 hover:border-amber-400/60 text-slate-200 cursor-pointer'
                          : 'bg-slate-950 border-slate-800/70 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      <div
                        className={`text-xs font-chakra font-bold truncate ${
                          isUnlocked ? titleSpec.accentClass : 'text-slate-600'
                        }`}
                      >
                        {titleSpec.label}
                      </div>
                      <div className="text-[10px] font-chakra text-emerald-300/90 font-semibold truncate mt-0.5">
                        {perkSpec?.shortLabel}
                      </div>
                      <div className="text-[10px] font-chakra text-slate-400 truncate mt-0.5">
                        {isActive ? 'Equipped' : isUnlocked ? 'Unlocked · Tap to display' : titleSpec.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mastery Challenges */}
            <div className="space-y-2.5">
              {MASTERY_CHALLENGES.map((ch) => {
                const current = Math.min(ch.target, ch.getProgress(pet));
                const pct = Math.round((current / Math.max(1, ch.target)) * 100);
                const claimed = mastery.claimedChallengeIds.includes(ch.id);
                const ready = !claimed && current >= ch.target;

                return (
                  <div
                    key={ch.id}
                    className={`p-3.5 rounded-2xl bg-slate-950/80 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      ready ? 'border-amber-400/60' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-chakra">
                        <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="font-bold text-white">{ch.title}</span>
                        <span className="text-slate-400 tabular-nums">
                          {current}/{ch.target}
                        </span>
                      </div>
                      <p className="text-xs font-chakra text-slate-400">{ch.description}</p>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-400 to-amber-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => {
                        sound.playSuccess();
                        onClaimChallenge(ch.id);
                      }}
                      className={`min-h-[42px] px-4 py-2 rounded-xl font-chakra font-bold text-xs shrink-0 flex items-center gap-1.5 tabular-nums ${
                        claimed
                          ? 'bg-emerald-950/60 border border-emerald-500/35 text-emerald-300'
                          : ready
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {claimed ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Claimed</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Claim +{ch.rewardBits} Bits</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'crest' && (
          <div className="space-y-4">
            {/* Material Header */}
            <div className="p-3.5 rounded-2xl bg-slate-950/85 border border-rose-500/35 flex flex-wrap items-center justify-between gap-2 text-xs font-chakra">
              <div className="text-slate-200 font-bold">
                Crest Forge &amp; Overclock
              </div>
              <div className="flex items-center gap-3 tabular-nums flex-wrap">
                <span className="text-cyan-300 font-bold">
                  {craftMats.dataShards} Shards
                </span>
                <span className="text-rose-300 font-bold">
                  {craftMats.bossCores} Cores
                </span>
                <span className="text-amber-300 font-bold">
                  {pet.digiBits.toLocaleString()} Bits
                </span>
              </div>
            </div>

            {/* Crest Sub-Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-950/90 border border-slate-800">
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
                <span>Crest Tree ({unlockedCrestNodes.length}/{CREST_MASTERY_NODES.length})</span>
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

            {/* X-Overclock Awakening Card */}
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

            {/* Permanent Crest Mastery Tree */}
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
                              {hasCrest || unlocked ? node.shortEffect : 'Discover the matching Crest relic to reveal'}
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
                            <span>Find Relic Crest First</span>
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
                            Unlock ({node.coreCost} Cores · {node.shardCost} Shards · {node.bitCost.toLocaleString()} Bits)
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
