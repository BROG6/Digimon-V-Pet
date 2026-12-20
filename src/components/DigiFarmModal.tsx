import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, Compass, Clock, CheckCircle2, Radar, RotateCcw, Swords, Users, X, Sparkles } from 'lucide-react';
import { AssistStanceId, DigiFarmMissionId, DigimonSpecies, PetState } from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import { DigimonSprite } from './DigimonSprite';
import {
  DIGI_FARM_MISSIONS,
  getActiveBattleAssistSpecies,
  getAssistAttributeBonusLabel,
  getAssistPartnerCandidates,
  getAvailableFarmSlots,
  getEligibleFarmPartners,
  getStageYieldMultiplier,
} from '../utils/digiFarm';
import {
  ASSIST_STANCES,
  getAssistAffinityInfo,
  getAssistStanceSpec,
} from '../utils/tamerExpansionEngine';
import { ensureVirusOutbreak, isVirusOutbreakActive } from '../utils/tamerFeaturesEngine';
import { computeTamerRankProgress } from '../utils/tamerRank';
import { sound } from '../utils/audio';

interface DigiFarmModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  unlockedSpeciesIds: string[];
  onDispatchExpedition: (
    slotIndex: number,
    missionId: DigiFarmMissionId,
    speciesId: string
  ) => void;
  onClaimExpedition: (slotIndex: number) => void;
  onRecallExpedition: (slotIndex: number) => void;
  onSelectAssistPartner: (speciesId: string | null) => void;
  onSelectAssistStance?: (stanceId: AssistStanceId) => void;
  onChallengeOutbreak?: () => void;
  onScanOutbreak?: () => void;
}

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

const FARM_SELECTION_STORAGE_KEY = 'digipet_farm_last_selection_v1';

interface SavedFarmSelection {
  missionId: DigiFarmMissionId;
  partnerId: string;
  bySlot?: Record<string, { missionId: DigiFarmMissionId; partnerId: string }>;
}

function loadSavedFarmSelection(): SavedFarmSelection | null {
  try {
    const raw = window.localStorage.getItem(FARM_SELECTION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedFarmSelection;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function persistFarmSelection(
  slotIndex: number | null,
  missionId: DigiFarmMissionId,
  partnerId: string
): void {
  try {
    const existing = loadSavedFarmSelection();
    const bySlot = { ...(existing?.bySlot || {}) };
    if (slotIndex !== null) {
      bySlot[String(slotIndex)] = { missionId, partnerId };
    }
    const payload: SavedFarmSelection = {
      missionId,
      partnerId,
      bySlot,
    };
    window.localStorage.setItem(FARM_SELECTION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export const DigiFarmModal: React.FC<DigiFarmModalProps> = ({
  isOpen,
  onClose,
  pet,
  unlockedSpeciesIds,
  onDispatchExpedition,
  onClaimExpedition,
  onRecallExpedition,
  onSelectAssistPartner,
  onSelectAssistStance,
  onChallengeOutbreak,
  onScanOutbreak,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [now, setNow] = useState<number>(() => Date.now());
  const [dispatchingSlot, setDispatchingSlot] = useState<number | null>(null);
  const [selectedMissionId, setSelectedMissionId] = useState<DigiFarmMissionId>('forage_run');
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('');

  useEffect(() => {
    if (!isOpen) {
      setDispatchingSlot(null);
      return;
    }
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  const tamerRank = useMemo(() => computeTamerRankProgress(pet).rank, [pet]);
  const totalSlots = getAvailableFarmSlots(tamerRank);
  const activeSlots = pet.companionSystems?.farmExpeditions || [];
  const eligiblePartners = useMemo(
    () => getEligibleFarmPartners(pet, unlockedSpeciesIds),
    [pet, unlockedSpeciesIds]
  );
  const assistCandidates = useMemo(
    () => getAssistPartnerCandidates(pet, unlockedSpeciesIds),
    [pet, unlockedSpeciesIds]
  );
  const currentAssistSpecies: DigimonSpecies | undefined = useMemo(
    () => getActiveBattleAssistSpecies(pet),
    [pet]
  );

  const openDispatchPicker = (slotIndex: number) => {
    sound.playButton();
    const saved = loadSavedFarmSelection();
    const slotSaved = saved?.bySlot?.[String(slotIndex)];
    const candidateMissionId = slotSaved?.missionId || saved?.missionId;
    const validMissionId = DIGI_FARM_MISSIONS.some((m) => m.id === candidateMissionId)
      ? (candidateMissionId as DigiFarmMissionId)
      : 'forage_run';

    const preferredPartnerId = slotSaved?.partnerId || saved?.partnerId || '';
    const hasPreferredPartner = eligiblePartners.some((p) => p.id === preferredPartnerId);
    const hasGlobalPartner =
      !hasPreferredPartner &&
      saved?.partnerId &&
      eligiblePartners.some((p) => p.id === saved.partnerId);

    const resolvedPartnerId = hasPreferredPartner
      ? preferredPartnerId
      : hasGlobalPartner
      ? (saved!.partnerId as string)
      : eligiblePartners[0]?.id || '';

    setDispatchingSlot(slotIndex);
    setSelectedMissionId(validMissionId);
    setSelectedPartnerId(resolvedPartnerId);
  };

  const handleSelectMission = (missionId: DigiFarmMissionId) => {
    sound.playButton();
    setSelectedMissionId(missionId);
    persistFarmSelection(dispatchingSlot, missionId, selectedPartnerId);
  };

  const handleSelectPartner = (partnerId: string) => {
    sound.playButton();
    setSelectedPartnerId(partnerId);
    persistFarmSelection(dispatchingSlot, selectedMissionId, partnerId);
  };

  const handleConfirmDispatch = () => {
    if (dispatchingSlot === null || !selectedPartnerId) {
      sound.playAlert();
      return;
    }
    sound.playButton();
    persistFarmSelection(dispatchingSlot, selectedMissionId, selectedPartnerId);
    onDispatchExpedition(dispatchingSlot, selectedMissionId, selectedPartnerId);
    setDispatchingSlot(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 overflow-y-auto"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-3xl bg-slate-900 border border-emerald-500/45 rounded-3xl p-4 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto space-y-5"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-emerald-300 font-chakra text-xs font-bold uppercase tracking-wider">
                  <Compass className="w-4 h-4" />
                  <span>Digi-Farm &amp; Tag-Team Reserve</span>
                </div>
                <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl mt-0.5">
                  Passive Expeditions
                </h3>
                <p className="text-slate-400 text-xs sm:text-sm font-chakra">
                  Dispatch unlocked Digidex partners for Bits, Food, Vitamins, and Recovery Disks while you raise your active partner.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  onClose();
                }}
                aria-label="Close Digi-Farm"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Expedition Summary Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs font-chakra tabular-nums">
              <span className="text-slate-300">
                Active Slots: <strong className="text-white">{activeSlots.length}/{totalSlots}</strong>{' '}
                {tamerRank < 3 && (
                  <span className="text-slate-400">(3rd slot at Rank 3)</span>
                )}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-cyan-300 font-semibold">
                  Shards: <strong>{pet.companionSystems?.dataShards ?? 0}</strong>
                </span>
                <span className="text-rose-300 font-semibold">
                  Cores: <strong>{pet.companionSystems?.bossCores ?? 0}</strong>
                </span>
                <span className="text-emerald-300 font-semibold">
                  Completed: {pet.companionSystems?.totalFarmClaims ?? 0}
                </span>
              </div>
            </div>

            {/* Code Red: Virus Outbreak Alert */}
            {(() => {
              const outbreak = ensureVirusOutbreak(pet, now);
              const outbreakActive = isVirusOutbreakActive(outbreak, now);
              const outbreakBoss = DIGIMON_DATABASE[outbreak.bossSpeciesId];
              const canBattle = !pet.isDead && !pet.isFrozen && pet.stage !== 'egg' && pet.stage !== 'fresh';
              const curShards = pet.companionSystems?.dataShards ?? 0;
              const curBits = pet.digiBits ?? 0;
              const canScan = curShards >= 1 || curBits >= 75;
              const scanCostLabel = curShards >= 1 ? '1 Shard' : '75 Bits';

              return (
                <div
                  className={`p-4 rounded-2xl border space-y-3 ${
                    outbreakActive
                      ? 'bg-gradient-to-br from-rose-950/60 via-slate-950 to-slate-950 border-rose-500/65 shadow-lg shadow-rose-500/15'
                      : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-14 h-14 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden ${
                          outbreakActive
                            ? 'bg-rose-950/60 border-rose-500/50'
                            : 'bg-slate-900 border-slate-800'
                        }`}
                      >
                        {outbreakActive && outbreakBoss ? (
                          <DigimonSprite
                            species={outbreakBoss}
                            action="attack"
                            facing="left"
                            scale={0.72}
                            showMoodIndicator={false}
                          />
                        ) : (
                          <Radar className="w-6 h-6 text-slate-500" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded font-pixel text-[8px] font-bold flex items-center gap-1 ${
                              outbreakActive
                                ? 'bg-rose-500 text-white'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            <AlertTriangle className="w-3 h-3" />
                            <span>{outbreakActive ? outbreak.tierLabel : 'OUTBREAK CLEARED'}</span>
                          </span>
                          {outbreakActive ? (
                            <span className="text-[11px] font-chakra font-bold text-rose-300 tabular-nums">
                              Expires in {formatCountdown(outbreak.expiresAt - now)}
                            </span>
                          ) : (
                            <span className="text-[11px] font-chakra text-slate-400 tabular-nums">
                              Next Rift in {formatCountdown(Math.max(0, outbreak.nextSpawnAt - now))}
                            </span>
                          )}
                        </div>

                        <h4 className="font-chakra font-bold text-white text-sm sm:text-base truncate mt-0.5">
                          {outbreakActive ? outbreak.title : 'Rift Sector Secure'}
                        </h4>

                        <p className="text-xs font-chakra text-slate-300 tabular-nums">
                          {outbreakActive
                            ? `Rewards: +${outbreak.rewardBits} Bits · +${outbreak.rewardShards} Shards · +${outbreak.rewardCores} Boss Core${outbreak.rewardCores > 1 ? 's' : ''}`
                            : 'Scan for an immediate rogue Boss Rift or wait for the next 3-hour anomaly.'}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {outbreakActive && onChallengeOutbreak ? (
                        <button
                          type="button"
                          disabled={!canBattle}
                          onClick={() => {
                            sound.playButton();
                            onClose();
                            onChallengeOutbreak();
                          }}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white font-chakra font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Swords className="w-4 h-4" />
                          <span>{canBattle ? 'Intercept Boss' : 'Need In-Training+'}</span>
                        </button>
                      ) : (
                        onScanOutbreak && (
                          <button
                            type="button"
                            disabled={!canScan}
                            onClick={() => {
                              sound.playButton();
                              onScanOutbreak();
                            }}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-40 border border-cyan-400/50 text-cyan-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                          >
                            <Radar className="w-4 h-4" />
                            <span>Scan Rift ({scanCostLabel})</span>
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Expedition Slot Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {Array.from({ length: totalSlots }).map((_, slotIndex) => {
                const slot = activeSlots.find((s) => s.slotIndex === slotIndex);
                if (!slot) {
                  return (
                    <div
                      key={`farm-empty-${slotIndex}`}
                      className="p-4 rounded-2xl bg-slate-950/70 border border-dashed border-slate-700 flex flex-col justify-between gap-3 min-h-[164px]"
                    >
                      <div>
                        <div className="text-xs font-chakra font-bold text-slate-400 uppercase tracking-wider">
                          Expedition Slot {slotIndex + 1}
                        </div>
                        <p className="text-sm font-chakra text-slate-300 mt-1">
                          Idle — Ready to send an unlocked Digimon out on patrol.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={eligiblePartners.length === 0}
                        onClick={() => openDispatchPicker(slotIndex)}
                        className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-slate-950 font-chakra font-bold text-sm cursor-pointer transition-colors"
                      >
                        {eligiblePartners.length === 0
                          ? 'Unlock More Digimon First'
                          : 'Dispatch Expedition'}
                      </button>
                    </div>
                  );
                }

                const partnerSp = DIGIMON_DATABASE[slot.speciesId];
                const mission =
                  DIGI_FARM_MISSIONS.find((m) => m.id === slot.missionId) || DIGI_FARM_MISSIONS[0];
                const remainingMs = Math.max(0, slot.endsAt - now);
                const ready = remainingMs === 0;
                const progressPct = Math.min(
                  100,
                  Math.max(0, ((now - slot.startedAt) / Math.max(1, slot.durationMs)) * 100)
                );

                return (
                  <div
                    key={`farm-slot-${slotIndex}`}
                    className={`p-4 rounded-2xl bg-slate-950/85 border ${
                      ready ? 'border-emerald-400/70 shadow-lg shadow-emerald-500/10' : mission.borderClass
                    } flex flex-col justify-between gap-3`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                        {partnerSp && (
                          <DigimonSprite
                            species={partnerSp}
                            action={ready ? 'happy' : 'walk'}
                            facing="right"
                            scale={0.78}
                            showMoodIndicator={false}
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`text-[11px] font-chakra font-bold uppercase tracking-wider ${mission.accentClass}`}>
                          {mission.title}
                        </div>
                        <h4 className="font-chakra font-bold text-white text-base truncate">
                          {partnerSp?.name || slot.speciesId}
                        </h4>
                        <div className="text-[11px] font-chakra text-slate-400 tabular-nums">
                          {partnerSp ? `${partnerSp.stage.toUpperCase()} · ${getStageYieldMultiplier(partnerSp.stage)}x Yield` : ''}
                        </div>
                      </div>
                    </div>

                    {/* Progress bar + countdown */}
                    <div className="space-y-1.5 tabular-nums font-chakra">
                      <div className="flex items-center justify-between text-xs">
                        <span className={ready ? 'text-emerald-300 font-bold flex items-center gap-1' : 'text-slate-300 flex items-center gap-1'}>
                          {ready ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Ready to Claim!</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5 text-cyan-400" />
                              <span>{formatCountdown(remainingMs)} remaining</span>
                            </>
                          )}
                        </span>
                        <span className="text-[11px] text-slate-400">{Math.round(progressPct)}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                        <div
                          className={`h-full transition-[width] duration-500 ${
                            ready ? 'bg-emerald-400' : 'bg-cyan-400'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {ready ? (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playVictory();
                            onClaimExpedition(slotIndex);
                          }}
                          className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-chakra font-bold text-sm cursor-pointer"
                        >
                          Claim Spoils
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playButton();
                            onRecallExpedition(slotIndex);
                          }}
                          className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-rose-950/75 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-200 font-chakra font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Recall Early</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Dispatch Mission & Partner Picker Drawer */}
            {dispatchingSlot !== null && (
              <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/50 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-chakra font-bold text-white text-base flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span>Configure Slot {dispatchingSlot + 1} Expedition</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setDispatchingSlot(null)}
                    className="text-xs font-chakra text-slate-400 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                {/* Mission Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DIGI_FARM_MISSIONS.map((m) => {
                    const active = selectedMissionId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSelectMission(m.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                          active
                            ? `bg-slate-900 ${m.borderClass} ring-1 ring-emerald-400/50`
                            : 'bg-slate-900/60 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`font-chakra font-bold text-sm ${m.accentClass}`}>{m.title}</span>
                          <span className="text-[11px] font-chakra text-slate-300 font-semibold">{m.durationLabel}</span>
                        </div>
                        <p className="text-[11px] font-chakra text-slate-400 leading-snug">{m.lootPreview}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Partner Selection */}
                <div className="space-y-2">
                  <div className="text-xs font-chakra font-semibold text-slate-300">
                    Choose Scout Partner (Higher Stages Boost Yield):
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-1">
                    {eligiblePartners.map((sp) => {
                      const active = selectedPartnerId === sp.id;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => handleSelectPartner(sp.id)}
                          className={`p-2 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition-colors ${
                            active
                              ? 'bg-emerald-950/60 border-emerald-400 text-white'
                              : 'bg-slate-900/80 border-slate-800 hover:border-slate-600 text-slate-300'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-lg bg-slate-950 flex items-center justify-center shrink-0 overflow-hidden">
                            <DigimonSprite
                              species={sp}
                              action="idle"
                              facing="right"
                              scale={0.48}
                              showMoodIndicator={false}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-chakra font-bold text-xs truncate">{sp.name}</div>
                            <div className="text-[10px] font-chakra text-emerald-300">
                              {sp.stage} · {getStageYieldMultiplier(sp.stage)}x
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!selectedPartnerId}
                  onClick={handleConfirmDispatch}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-45 text-slate-950 font-chakra font-bold text-sm cursor-pointer"
                >
                  Send Partner on Expedition
                </button>
              </div>
            )}

            {/* Tag-Team Assist Partner Configurator */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-cyan-500/35 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-chakra font-bold uppercase tracking-wider text-cyan-300">
                    <Users className="w-4 h-4" />
                    <span>Tag-Team Assist Partner</span>
                  </div>
                  <p className="text-xs font-chakra text-slate-400 mt-0.5">
                    Summon once per Adventure, Colosseum, or Spire battle for a signature strike + attribute buff.
                    {activeSlots.length > 0 && (
                      <span className="text-amber-300/90">
                        {' '}
                        (Partners out on Digi-Farm patrols cannot serve as battle backup.)
                      </span>
                    )}
                  </p>
                </div>
                {currentAssistSpecies && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="px-3 py-1.5 rounded-xl bg-cyan-950/70 border border-cyan-400/50 text-xs font-chakra text-cyan-200">
                      <strong>{currentAssistSpecies.name}</strong> · {getAssistAttributeBonusLabel(currentAssistSpecies.attribute)}
                    </div>
                    {(() => {
                      const aff = getAssistAffinityInfo(pet, currentAssistSpecies.id);
                      return (
                        <div className="px-2.5 py-1.5 rounded-xl bg-amber-950/60 border border-amber-400/45 text-xs font-chakra font-bold text-amber-200 tabular-nums">
                          Tag Link Lv.{aff.level} ({aff.label})
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

              {assistCandidates.length === 0 ? (
                <p className="text-xs font-chakra text-slate-400">
                  Unlock additional Digimon in your Digidex to assign a Tag-Team Assist partner.
                </p>
              ) : (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      onSelectAssistPartner(null);
                    }}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-chakra font-bold shrink-0 cursor-pointer ${
                      !currentAssistSpecies
                        ? 'bg-slate-700 border-slate-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    None
                  </button>
                  {assistCandidates.map((sp) => {
                    const active = currentAssistSpecies?.id === sp.id;
                    const aff = getAssistAffinityInfo(pet, sp.id);
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          onSelectAssistPartner(sp.id);
                        }}
                        className={`min-h-[38px] px-3 rounded-xl border text-xs font-chakra font-semibold shrink-0 flex items-center gap-1.5 cursor-pointer transition-colors ${
                          active
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        <span>{sp.name}</span>
                        <span className="text-[10px] text-amber-300/90 tabular-nums">Lv.{aff.level}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Assist Tactical Stances */}
              {onSelectAssistStance && (
                <div className="pt-1 border-t border-slate-800/90 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-chakra">
                    <span className="font-bold text-slate-300 uppercase tracking-wider">
                      Assist Tactical Stance
                    </span>
                    <span className="text-cyan-300 font-semibold">
                      {getAssistStanceSpec(pet.companionSystems?.assistStance).name}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {ASSIST_STANCES.map((st) => {
                      const active = (pet.companionSystems?.assistStance || 'vanguard') === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            sound.playButton();
                            onSelectAssistStance(st.id);
                          }}
                          className={`p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? `${st.borderClass} ring-1 ring-white/25`
                              : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <div className={`text-xs font-chakra font-bold ${active ? st.accentClass : 'text-white'}`}>
                            {st.name}
                          </div>
                          <div className="text-[10px] font-chakra text-slate-300 mt-0.5 leading-snug">
                            {st.shortLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
