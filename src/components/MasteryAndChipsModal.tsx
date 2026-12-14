import React, { useMemo, useState } from 'react';
import { Award, Check, Layers, Lock, ShoppingBag, Sparkles, Trophy, X } from 'lucide-react';
import { DigiChipId, PetState, TamerTitleId } from '../types/digimon';
import {
  DIGI_CHIPS,
  DIGI_CHIP_MAP,
  MASTERY_CHALLENGES,
  TAMER_TITLES,
  getAvailableChipSlots,
  getMasteryState,
  getUnlockedTitleIds,
} from '../utils/digiChipsAndMastery';
import { computeTamerRankProgress } from '../utils/tamerRank';
import { sound } from '../utils/audio';

interface MasteryAndChipsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  initialTab?: 'chips' | 'mastery';
  onBuyChip: (chipId: DigiChipId) => void;
  onToggleEquipChip: (chipId: DigiChipId) => void;
  onEquipTitle: (titleId: TamerTitleId) => void;
  onClaimChallenge: (challengeId: string) => void;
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
}) => {
  const [tab, setTab] = useState<'chips' | 'mastery'>(initialTab);
  const tamerRank = useMemo(() => computeTamerRankProgress(pet).rank, [pet]);
  const maxSlots = getAvailableChipSlots(tamerRank);
  const ownedChips = pet.companionSystems?.ownedChips || [];
  const equippedChips = pet.companionSystems?.equippedChips || [];
  const mastery = useMemo(() => getMasteryState(pet), [pet]);
  const unlockedTitles = useMemo(() => getUnlockedTitleIds(pet), [pet]);
  const equippedTitle = pet.companionSystems?.equippedTitle || 'digital_rookie';

  React.useEffect(() => {
    if (isOpen) setTab(initialTab);
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-slate-900 border border-indigo-500/45 rounded-3xl p-4 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-indigo-300 text-xs font-chakra font-bold">
              <Layers className="w-4 h-4 shrink-0" />
              <span>Digivice Loadout &amp; Progression</span>
            </div>
            <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl mt-0.5">
              Digi-Chips &amp; Tamer Mastery
            </h3>
            <p className="text-slate-400 text-xs sm:text-sm font-chakra">
              Socket passive tactical Digi-Chips into your Digivice and unlock equippable Tamer Titles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            aria-label="Close Digi-Chips and Mastery"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('chips');
            }}
            className={`flex-1 min-h-[40px] px-3 py-2 rounded-lg text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'chips'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Digi-Chips ({equippedChips.length}/{maxSlots} Equipped)
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('mastery');
            }}
            className={`flex-1 min-h-[40px] px-3 py-2 rounded-lg text-xs font-chakra font-bold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'mastery'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Mastery &amp; Titles ({unlockedTitles.length}/{TAMER_TITLES.length})
          </button>
        </div>

        {tab === 'chips' ? (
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
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold shrink-0 cursor-pointer"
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
              {DIGI_CHIPS.map((chip) => {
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
                        <span>{chip.category} Chip</span>
                        <span>Rank {chip.minTamerRank}+</span>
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
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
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
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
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
        ) : (
          <div className="space-y-4">
            {/* Title Selector */}
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-chakra font-bold text-amber-300">
                <Award className="w-4 h-4 shrink-0" />
                <span>Equippable Tamer Titles (Displayed in Plaza &amp; Leaderboards)</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TAMER_TITLES.map((titleSpec) => {
                  const isUnlocked = unlockedTitles.includes(titleSpec.id);
                  const isActive = equippedTitle === titleSpec.id;
                  return (
                    <button
                      key={titleSpec.id}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => {
                        sound.playButton();
                        onEquipTitle(titleSpec.id);
                      }}
                      title={titleSpec.description}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        isActive
                          ? 'bg-amber-500/20 border-amber-400 text-white cursor-pointer'
                          : isUnlocked
                          ? 'bg-slate-900 border-slate-700 hover:border-amber-400/60 text-slate-200 cursor-pointer'
                          : 'bg-slate-950 border-slate-800/70 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      <div className={`text-xs font-chakra font-bold truncate ${isUnlocked ? titleSpec.accentClass : 'text-slate-600'}`}>
                        {titleSpec.label}
                      </div>
                      <div className="text-[10px] font-chakra text-slate-400 truncate mt-0.5">
                        {isActive ? 'Equipped' : isUnlocked ? 'Click to equip' : titleSpec.description}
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
                      className={`min-h-[40px] px-4 py-2 rounded-xl font-chakra font-bold text-xs shrink-0 flex items-center gap-1.5 tabular-nums ${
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
      </div>
    </div>
  );
};
