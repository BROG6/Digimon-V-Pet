import React, { useMemo } from 'react';
import { useModalBack } from './ModalBackContext';
import {
  BookOpen,
  Check,
  Compass,
  Heart,
  Mail,
  RefreshCw,
  ScrollText,
  Sparkles,
  Swords,
  X,
  Zap,
  ArrowLeft,
} from 'lucide-react';
import { DigimonSpecies, PetState } from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';
import { buildPartnerDigestReport } from '../utils/partnerDigest';
import {
  ensurePartnerWish,
  getActivePartnerAura,
} from '../utils/companionAddons';
import { ensurePartnerPostcard, isXOverclockActive } from '../utils/tamerExpansionEngine';
import { sound } from '../utils/audio';

interface PartnerDigestModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  species?: DigimonSpecies;
  onOpenFarm: () => void;
  onOpenBounties: () => void;
  onOpenDataDash: () => void;
  onOpenColosseum: () => void;
  onClaimWish?: () => void;
  onRerollWish?: () => void;
  onReplyPostcard?: (optionId: string) => void;
}

export const PartnerDigestModal: React.FC<PartnerDigestModalProps> = ({
  isOpen,
  onClose,
  pet,
  species,
  onOpenFarm,
  onOpenBounties,
  onOpenDataDash,
  onOpenColosseum,
  onClaimWish,
  onRerollWish,
  onReplyPostcard,
}) => {
  const goBack = useModalBack();
  const report = useMemo(
    () => buildPartnerDigestReport(pet, species),
    [pet, species]
  );
  const partnerWish = useMemo(() => ensurePartnerWish(pet), [pet]);
  const postcard = useMemo(() => ensurePartnerPostcard(pet, species), [pet, species]);

  if (!isOpen) return null;

  const wishReady = !partnerWish.claimed && partnerWish.progress >= partnerWish.target;
  const wishPct = Math.min(100, Math.round((partnerWish.progress / Math.max(1, partnerWish.target)) * 100));

  return (
    <div className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      <div data-dv-accent="amber" className="dv-modal-card w-full max-w-2xl bg-slate-900 border border-amber-500/45 rounded-3xl p-4 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto space-y-5">
        <div className="flex items-start justify-between gap-2.5">
          <button
            type="button"
            onClick={() => goBack(() => {
              sound.playButton();
              onClose();
            })}
            aria-label="Back"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-amber-300 text-xs font-chakra font-bold">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Partner Journal · {report.dateKey}</span>
            </div>
            <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl mt-0.5">
              Daily Digest &amp; Partner Wishes
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            aria-label="Close Partner Journal"
            className="dv-modal-close min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Partner Greeting Header */}
        <div className="p-4 rounded-2xl bg-slate-950/85 border border-slate-800 flex flex-col sm:flex-row items-center gap-4">
          <div className="w-24 h-24 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
            <DigimonSprite
              species={species}
              auraId={getActivePartnerAura(pet)}
              isOverclocked={isXOverclockActive(pet)}
              action="happy"
              scale={1.9}
            />
          </div>
          <div className="space-y-1.5 text-center sm:text-left">
            <h4 className="font-chakra font-bold text-white text-lg">
              {report.headline}
            </h4>
            <p className="text-xs font-chakra text-cyan-200 tabular-nums">
              {report.moodLine}
            </p>
            <p className="text-xs font-chakra text-slate-400">
              {report.weatherLine}
            </p>
          </div>
        </div>

        {/* Today's Partner Wish Card */}
        <div
          className={`p-4 rounded-2xl border space-y-2.5 ${
            partnerWish.claimed
              ? 'bg-emerald-950/25 border-emerald-500/35'
              : wishReady
              ? 'bg-pink-950/35 border-amber-400/65 shadow-lg shadow-pink-500/10'
              : 'bg-pink-950/20 border-pink-500/40'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-pink-400 shrink-0" />
              <span className="font-chakra font-bold text-sm text-white">
                Partner Wish: {partnerWish.title}
              </span>
            </div>
            <span className="font-pixel text-[10px] text-pink-300 tabular-nums">
              {partnerWish.progress}/{partnerWish.target}
            </span>
          </div>
          <p className="text-xs font-chakra text-slate-300">{partnerWish.promptText}</p>
          <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                partnerWish.claimed
                  ? 'bg-emerald-400'
                  : wishReady
                  ? 'bg-amber-400'
                  : 'bg-pink-400'
              }`}
              style={{ width: `${wishPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] font-chakra text-amber-300 font-semibold">
              Reward: +15 Mood · +12 Energy · +6 Bond · +2 Shards · +45 Bits
            </span>
            <div className="flex items-center gap-2">
              {!partnerWish.claimed && partnerWish.rerollsUsedToday < 1 && onRerollWish && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    onRerollWish();
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-chakra font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reroll (1/day)</span>
                </button>
              )}
              {partnerWish.claimed ? (
                <span className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-chakra font-bold text-xs flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>Fulfilled Today</span>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!wishReady || !onClaimWish}
                  onClick={() => {
                    sound.playSuccess();
                    onClaimWish?.();
                  }}
                  className={`min-h-[34px] px-3 py-1 rounded-xl font-chakra font-bold text-xs cursor-pointer disabled:cursor-not-allowed ${
                    wishReady
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {wishReady ? 'Claim Wish' : 'In Progress'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Partner Bedtime / Daily Postcard */}
        {postcard && (
          <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-500/45 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-300 shrink-0" />
                <span className="font-chakra font-bold text-sm text-white">
                  {postcard.headline}
                </span>
              </div>
              <span className="text-[11px] font-chakra font-bold text-indigo-300">
                {postcard.repliedOptionId ? 'Replied (+8 Bond · +1 Shard)' : 'Reply for +8 Bond & +1 Shard'}
              </span>
            </div>
            <p className="text-xs font-chakra text-slate-200 leading-relaxed italic">
              &ldquo;{postcard.body}&rdquo;
            </p>
            {postcard.repliedOptionId ? (
              <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs font-chakra text-emerald-200">
                {postcard.options.find((o) => o.id === postcard.repliedOptionId)?.replyLine ||
                  'Your partner smiled warmly at your message!'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {postcard.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!onReplyPostcard}
                    onClick={() => {
                      sound.playSuccess();
                      onReplyPostcard?.(opt.id);
                    }}
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/50 text-indigo-100 font-chakra font-bold text-xs cursor-pointer transition-colors"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Summary Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-chakra">
          <div className="p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800 space-y-1">
            <div className="font-bold text-indigo-300">Evolution Outlook</div>
            <p className="text-slate-200 leading-relaxed">{report.evolutionLine}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800 space-y-1">
            <div className="font-bold text-amber-300">Today’s Colosseum Mutator</div>
            <p className="text-white font-semibold">{report.mutatorName}</p>
            <p className="text-slate-400">{report.mutatorRule}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800 space-y-1">
            <div className="font-bold text-emerald-300">Digi-Farm Patrols</div>
            <p className="text-slate-200 tabular-nums">
              {report.farmReadyCount} ready to claim · {report.farmActiveCount} currently out
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800 space-y-1">
            <div className="font-bold text-cyan-300">Daily Bounties</div>
            <p className="text-slate-200 tabular-nums">
              {report.bountiesReadyCount} ready to claim · {report.bountiesPendingCount} remaining today
            </p>
          </div>
        </div>

        {/* Care Tips */}
        <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-chakra font-bold text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Today’s Priorities</span>
          </div>
          <ul className="space-y-1 text-xs font-chakra text-slate-300">
            {report.careTips.map((tip, idx) => (
              <li key={idx}>• {tip}</li>
            ))}
          </ul>
        </div>

        {/* Quick Jump Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
              onOpenFarm();
            }}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-950/70 hover:bg-emerald-900/80 border border-emerald-500/45 text-emerald-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Digi-Farm</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
              onOpenBounties();
            }}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-cyan-950/70 hover:bg-cyan-900/80 border border-cyan-500/45 text-cyan-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ScrollText className="w-3.5 h-3.5" />
            <span>Bounties</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
              onOpenDataDash();
            }}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-indigo-950/70 hover:bg-indigo-900/80 border border-indigo-500/45 text-indigo-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Data Dash</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playButton();
              onClose();
              onOpenColosseum();
            }}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Swords className="w-3.5 h-3.5" />
            <span>Colosseum</span>
          </button>
        </div>
      </div>
    </div>
  );
};
