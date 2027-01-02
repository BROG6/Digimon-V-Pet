import React, { useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { ArrowLeft, Check, Crosshair, Flame, Gift, ScrollText, Sparkles, X } from 'lucide-react';
import { PetState } from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import { ensureTodayDailyBounties } from '../utils/dailyBounties';
import { ensureTodayWantedContracts } from '../utils/companionAddons';
import { DigimonSprite } from './DigimonSprite';
import { sound } from '../utils/audio';

interface DailyBountiesModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  onClaimBounty: (bountyId: string) => void;
  onClaimContract?: (contractId: string) => void;
}

export const DailyBountiesModal: React.FC<DailyBountiesModalProps> = ({
  isOpen,
  onClose,
  pet,
  onClaimBounty,
  onClaimContract,
}) => {
  const goBack = useModalBack();
  const [tab, setTab] = useState<'bounties' | 'wanted'>('bounties');

  if (!isOpen) return null;

  const bountyState = ensureTodayDailyBounties(pet.dailyBounties);
  const completedCount = bountyState.bounties.filter((b) => b.claimed).length;
  const readyCount = bountyState.bounties.filter((b) => !b.claimed && b.progress >= b.target).length;
  const nextSweepBonus = Math.min(200, 50 + ((bountyState.streak || 0) + 1) * 20);

  const wantedBoard = ensureTodayWantedContracts(pet);
  const wantedReadyCount = wantedBoard.contracts.filter(
    (c) => !c.claimed && c.progress >= c.target
  ).length;

  return (
    <div
      onClick={onClose}
      className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/90 backdrop-blur-md android-safe-modal"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        data-dv-accent="amber" className="dv-modal-card relative w-full max-w-xl bg-slate-900 border-2 border-cyan-500/50 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => goBack(() => {
                sound.playButton();
                onClose();
              })}
              aria-label="Back"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h3 className="font-chakra font-bold text-white text-lg truncate">
                {tab === 'bounties' ? 'DAILY TAMER BOUNTIES' : 'WANTED BOSS CONTRACTS'}
              </h3>
              <p className="text-slate-400 text-xs truncate">
                {tab === 'bounties'
                  ? `${bountyState.dateKey} · Complete all 3 for a Daily Sweep Bonus`
                  : `${wantedBoard.dateKey} · Tactical combat hunts for Cores & Shards`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            aria-label="Close Daily Bounties"
            className="dv-modal-close min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Switcher */}
        <div className="mt-3 grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('bounties');
            }}
            className={`min-h-[38px] rounded-lg font-chakra text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'bounties'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <ScrollText className="w-3.5 h-3.5" />
            <span>Daily Bounties</span>
            {readyCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-pixel">
                {readyCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              setTab('wanted');
            }}
            className={`min-h-[38px] rounded-lg font-chakra text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'wanted'
                ? 'bg-rose-500 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Wanted Contracts</span>
            {wantedReadyCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-pixel">
                {wantedReadyCount}
              </span>
            )}
          </button>
        </div>

        {tab === 'bounties' ? (
          <>
            {/* Streak Summary Banner */}
            <div className="mt-3 p-3 rounded-2xl bg-slate-950/85 border border-amber-500/35 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                  <Flame className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-chakra font-bold text-sm text-white">
                    {bountyState.streak > 0
                      ? `${bountyState.streak}-Day Bounty Streak`
                      : 'Start a Daily Streak!'}
                  </div>
                  <div className="text-[11px] font-chakra text-slate-400">
                    {completedCount === 3
                      ? 'All 3 bounties claimed today — come back tomorrow!'
                      : `Claim all 3 today for +${nextSweepBonus} Sweep Bonus Bits`}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 font-pixel text-[9px] tabular-nums">
                <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300">
                  {completedCount}/3 CLAIMED
                </span>
                {readyCount > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 animate-pulse">
                    {readyCount} READY
                  </span>
                )}
              </div>
            </div>

            {/* Bounty List */}
            <div className="mt-3 flex-1 overflow-y-auto space-y-2.5 pr-1">
              {bountyState.bounties.map((bounty) => {
                const pct = Math.min(100, Math.round((bounty.progress / bounty.target) * 100));
                const isComplete = bounty.progress >= bounty.target;
                const canClaim = isComplete && !bounty.claimed;

                return (
                  <div
                    key={bounty.id}
                    className={`p-3.5 rounded-2xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      bounty.claimed
                        ? 'bg-emerald-950/20 border-emerald-500/30 opacity-80'
                        : canClaim
                        ? 'bg-amber-950/25 border-amber-400/60 shadow-lg shadow-amber-500/10'
                        : 'bg-slate-950/85 border-slate-800'
                    }`}
                  >
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-chakra font-bold text-white text-sm sm:text-base truncate">
                          {bounty.title}
                        </h4>
                        <span className="font-pixel text-[10px] text-cyan-300 tabular-nums shrink-0">
                          {bounty.progress}/{bounty.target}
                        </span>
                      </div>
                      <p className="text-xs font-chakra text-slate-300">{bounty.description}</p>

                      <div className="w-full h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            bounty.claimed
                              ? 'bg-emerald-400'
                              : canClaim
                              ? 'bg-amber-400'
                              : 'bg-cyan-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] font-pixel text-amber-300">
                        <Gift className="w-3 h-3 shrink-0" />
                        <span>{bounty.rewardLabel}</span>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center justify-end">
                      {bounty.claimed ? (
                        <div className="min-h-[44px] px-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-pixel text-[10px] flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5" />
                          <span>CLAIMED</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canClaim}
                          onClick={() => {
                            sound.playSuccess();
                            onClaimBounty(bounty.id);
                          }}
                          className={`min-h-[44px] px-4 rounded-xl font-pixel text-[10px] font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed ${
                            canClaim
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md shadow-amber-500/25 active:scale-95'
                              : 'bg-slate-800 text-slate-500 border border-slate-700 opacity-70'
                          }`}
                        >
                          <Gift className="w-3.5 h-3.5" />
                          <span>{canClaim ? 'CLAIM' : 'IN PROGRESS'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mt-3 flex-1 overflow-y-auto space-y-2.5 pr-1">
            {wantedBoard.contracts.map((contract) => {
              const targetSpecies = DIGIMON_DATABASE[contract.targetSpeciesId];
              const pct = Math.min(100, Math.round((contract.progress / contract.target) * 100));
              const ready = !contract.claimed && contract.progress >= contract.target;

              return (
                <div
                  key={contract.id}
                  className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    contract.claimed
                      ? 'bg-emerald-950/20 border-emerald-500/30 opacity-80'
                      : ready
                      ? 'bg-rose-950/25 border-amber-400/65 shadow-lg shadow-rose-500/10'
                      : 'bg-slate-950/85 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                      <DigimonSprite species={targetSpecies} scale={0.48} showMoodIndicator={false} />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-1.5 py-0.5 rounded font-pixel text-[8px] font-bold ${
                            contract.rankLabel === 'S-RANK'
                              ? 'bg-rose-500/25 border border-rose-400/60 text-rose-200'
                              : contract.rankLabel === 'A-RANK'
                              ? 'bg-amber-500/25 border border-amber-400/60 text-amber-200'
                              : 'bg-cyan-500/25 border border-cyan-400/60 text-cyan-200'
                          }`}
                        >
                          {contract.rankLabel}
                        </span>
                        <h4 className="font-chakra font-bold text-white text-sm truncate">
                          {contract.title}
                        </h4>
                        <span className="font-pixel text-[9px] text-slate-300 tabular-nums ml-auto">
                          {contract.progress}/{contract.target}
                        </span>
                      </div>
                      <p className="text-xs font-chakra text-slate-300">{contract.description}</p>
                      <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-rose-500 to-amber-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-chakra font-semibold text-amber-300">
                        <span className="flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />+{contract.rewardShards} Shards
                        </span>
                        {contract.rewardCores > 0 && (
                          <span className="text-rose-300">+{contract.rewardCores} Boss Core</span>
                        )}
                        <span className="text-emerald-300">+{contract.rewardBits} Bits</span>
                        {contract.rewardItem && (
                          <span className="text-cyan-300">
                            +{contract.rewardItemQty || 1}{' '}
                            {contract.rewardItem === 'recovery_max' ? 'Omni Disk' : 'Hyper Disk'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center justify-end">
                    {contract.claimed ? (
                      <div className="min-h-[42px] px-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-pixel text-[9px] flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5" />
                        <span>CLAIMED</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!ready || !onClaimContract}
                        onClick={() => {
                          sound.playSuccess();
                          onClaimContract?.(contract.id);
                        }}
                        className={`min-h-[42px] px-3.5 rounded-xl font-pixel text-[9px] font-bold flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed ${
                          ready
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                            : 'bg-slate-800 text-slate-500 border border-slate-700'
                        }`}
                      >
                        <Gift className="w-3.5 h-3.5" />
                        <span>{ready ? 'COLLECT' : 'HUNTING'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div className="pt-3 mt-2 border-t border-slate-800 flex items-center justify-between text-slate-400 font-pixel text-[9px] shrink-0">
          <span>Refreshes automatically each local day</span>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            className="text-slate-300 hover:text-white underline cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
