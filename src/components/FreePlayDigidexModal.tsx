import React, { useEffect, useMemo, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { DIGIMON_DATABASE } from '../data/digidex';
import {
  ATTACK_ELEMENT_META,
  getBaseBattleStatsForSpecies,
  getSpeciesElementType,
} from '../data/battleTechniques';
import { DigimonSpecies, DigimonStage } from '../types/digimon';
import { sound } from '../utils/audio';
import { DigimonSprite } from './DigimonSprite';
import {
  AlertTriangle,
  BookOpen,
  Lock,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Swords,
  X,
  ArrowLeft,
} from 'lucide-react';

interface FreePlayDigidexModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSpeciesId: string;
  isFreePlayActive: boolean;
  onSelectSpecies: (species: DigimonSpecies) => void;
  onExitFreePlay?: () => void;
}

const STAGE_FILTERS: Array<{ id: 'all' | DigimonStage; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'fresh', label: 'Fresh' },
  { id: 'in-training', label: 'In-Training' },
  { id: 'rookie', label: 'Rookie' },
  { id: 'champion', label: 'Champion' },
  { id: 'ultimate', label: 'Ultimate' },
  { id: 'mega', label: 'Mega' },
];

const STAGE_ORDER: Record<DigimonStage, number> = {
  egg: 0,
  fresh: 1,
  'in-training': 2,
  rookie: 3,
  champion: 4,
  ultimate: 5,
  mega: 6,
};

export const FreePlayDigidexModal: React.FC<FreePlayDigidexModalProps> = ({
  isOpen,
  onClose,
  currentSpeciesId,
  isFreePlayActive,
  onSelectSpecies,
  onExitFreePlay,
}) => {
  const goBack = useModalBack();
  const [spoilerConfirmed, setSpoilerConfirmed] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [stageFilter, setStageFilter] = useState<'all' | DigimonStage>('all');
  const [selectedId, setSelectedId] = useState<string>('agumon');

  const allPlayableSpecies = useMemo(() => {
    return Object.values(DIGIMON_DATABASE)
      .filter((sp) => sp.stage !== 'egg')
      .sort((a, b) => {
        const stageDiff = (STAGE_ORDER[a.stage] ?? 9) - (STAGE_ORDER[b.stage] ?? 9);
        if (stageDiff !== 0) return stageDiff;
        return a.name.localeCompare(b.name);
      });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setSpoilerConfirmed(false);
    setSearchQuery('');
    setStageFilter('all');
    const match = allPlayableSpecies.find((sp) => sp.id === currentSpeciesId);
    setSelectedId(match ? match.id : allPlayableSpecies[0]?.id || 'agumon');
  }, [isOpen, currentSpeciesId, allPlayableSpecies]);

  const filteredSpecies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPlayableSpecies.filter((sp) => {
      if (stageFilter !== 'all' && sp.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        sp.name.toLowerCase().includes(q) ||
        sp.type.toLowerCase().includes(q) ||
        sp.attribute.toLowerCase().includes(q)
      );
    });
  }, [allPlayableSpecies, searchQuery, stageFilter]);

  const selectedSpecies = useMemo(() => {
    return (
      filteredSpecies.find((sp) => sp.id === selectedId) ||
      allPlayableSpecies.find((sp) => sp.id === selectedId) ||
      filteredSpecies[0] ||
      allPlayableSpecies[0]
    );
  }, [filteredSpecies, allPlayableSpecies, selectedId]);

  if (!isOpen) return null;

  if (!spoilerConfirmed) {
    return (
      <div className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/90 backdrop-blur-md android-safe-modal">
        <div data-dv-accent="amber" className="dv-modal-card w-full max-w-md bg-slate-900 border-2 border-amber-500/70 rounded-3xl p-5 shadow-2xl space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-pixel text-xs text-amber-300 tracking-wide">
                  SPOILER WARNING
                </h2>
                <p className="font-chakra font-bold text-white text-base">
                  Free-Play Digidex Mode
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                onClose();
              }}
              className="dv-modal-close min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              aria-label="Close spoiler warning"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="rounded-2xl bg-amber-950/35 border border-amber-500/40 p-3.5 space-y-2 text-xs sm:text-sm font-chakra text-amber-100 leading-relaxed">
            <p className="font-bold text-amber-200 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              Opening this will reveal every Digimon option!
            </p>
            <p className="text-slate-200">
              This Free-Play Digidex lets you preview and pick any Digimon across all stages, which will ruin the surprise of discovering evolutions on your own.
            </p>
            <p className="text-slate-300 text-xs">
              • Selected Digimon stay <strong className="text-white">locked in that stage</strong> (no evolution tips or unlock paths are shown).
              <br />• Your normal Digivice save is <strong className="text-emerald-300">completely untouched</strong> unless you choose to make it permanent in Settings.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                onClose();
              }}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-chakra font-bold text-sm cursor-pointer"
            >
              Go Back
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                setSpoilerConfirmed(true);
              }}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-chakra font-bold text-sm cursor-pointer"
            >
              Reveal All Digimon
            </button>
          </div>
        </div>
      </div>
    );
  }

  const baseStats = selectedSpecies ? getBaseBattleStatsForSpecies(selectedSpecies) : null;
  const elementKey = selectedSpecies ? getSpeciesElementType(selectedSpecies) : 'neutral';
  const elementMeta = ATTACK_ELEMENT_META[elementKey];

  return (
    <div className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/90 backdrop-blur-md android-safe-modal">
      <div data-dv-accent="amber" className="dv-modal-card w-full max-w-4xl bg-slate-900 border-2 border-cyan-500/70 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="dv-modal-header bg-slate-800/95 px-4 sm:px-5 py-3.5 border-b border-slate-700 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => goBack(() => {
                sound.playButton();
                onClose();
              })}
              className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="font-pixel text-xs text-cyan-300 tracking-wide truncate">
                FREE-PLAY DIGIDEX
              </h2>
              <p className="font-chakra text-xs text-slate-300 truncate">
                Pick any Digimon to play locked in its stage · Normal save stays safe
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isFreePlayActive && onExitFreePlay && (
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  onExitFreePlay();
                  onClose();
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900/80 border border-emerald-500/50 text-emerald-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Restore Normal Save</span>
                <span className="sm:hidden">Exit</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                onClose();
              }}
              className="dv-modal-close min-h-[44px] min-w-[44px] rounded-xl hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              aria-label="Close Free-Play Digidex"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search & Stage Filter */}
        <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/60 space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Digimon by name, type, or attribute..."
              className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-400 text-xs sm:text-sm text-white placeholder-slate-500 outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {STAGE_FILTERS.map((tab) => {
              const active = stageFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setStageFilter(tab.id);
                  }}
                  className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-chakra font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Split Catalog + Inspector */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Grid */}
          <div className="md:col-span-7 overflow-y-auto p-3 sm:p-4 border-b md:border-b-0 md:border-r border-slate-800 max-h-[38vh] md:max-h-none">
            {filteredSpecies.length === 0 ? (
              <div className="py-12 text-center text-xs font-chakra text-slate-400">
                No Digimon matched your search filter.
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {filteredSpecies.map((sp) => {
                  const isSelected = selectedSpecies?.id === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        setSelectedId(sp.id);
                      }}
                      className={`p-2 rounded-2xl border flex flex-col items-center justify-between gap-1 text-center transition-all cursor-pointer min-h-[100px] ${
                        isSelected
                          ? 'bg-cyan-950/55 border-cyan-400 ring-1 ring-cyan-400/50'
                          : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="w-12 h-12 flex items-center justify-center overflow-hidden">
                        <DigimonSprite species={sp} action="idle" scale={0.48} />
                      </div>
                      <div className="w-full">
                        <div className="font-chakra font-bold text-xs text-white truncate">
                          {sp.name}
                        </div>
                        <div className="text-[10px] font-chakra text-slate-400 uppercase">
                          {sp.stage}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detail & Launch */}
          <div className="md:col-span-5 overflow-y-auto p-4 bg-slate-950/45 flex flex-col justify-between gap-4">
            {selectedSpecies && baseStats && (
              <>
                <div className="space-y-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-20 h-20 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                      <DigimonSprite species={selectedSpecies} action="happy" scale={0.82} />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-chakra font-bold text-lg text-white truncate">
                        {selectedSpecies.name}
                      </h3>
                      <p className="text-xs font-chakra text-slate-400 truncate">
                        {selectedSpecies.japaneseName} · {selectedSpecies.type}
                      </p>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-pixel px-2 py-0.5 rounded border border-cyan-500/45 bg-cyan-950/60 text-cyan-200 uppercase">
                          {selectedSpecies.stage}
                        </span>
                        <span className="text-[10px] font-pixel px-2 py-0.5 rounded border border-slate-700 bg-slate-900 text-slate-300">
                          {selectedSpecies.attribute}
                        </span>
                        <span
                          className={`text-[10px] font-pixel px-2 py-0.5 rounded border ${elementMeta.badgeClass}`}
                        >
                          {elementMeta.shortLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs font-chakra text-slate-300 leading-relaxed bg-slate-900/75 border border-slate-800 rounded-xl p-2.5">
                    {selectedSpecies.description}
                  </p>

                  {/* Base Combat Stats */}
                  <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-pixel text-[10px] text-slate-400">
                        BASE COMBAT STATS
                      </span>
                      <span className="text-[10px] font-chakra text-amber-300 flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Stage Locked
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs font-chakra">
                      <div className="bg-slate-950/80 rounded-lg px-2 py-1.5 flex justify-between">
                        <span className="text-slate-400">HP</span>
                        <span className="font-bold text-emerald-300">{baseStats.maxHp}</span>
                      </div>
                      <div className="bg-slate-950/80 rounded-lg px-2 py-1.5 flex justify-between">
                        <span className="text-slate-400">MP</span>
                        <span className="font-bold text-sky-300">{baseStats.maxMp}</span>
                      </div>
                      <div className="bg-slate-950/80 rounded-lg px-2 py-1.5 flex justify-between">
                        <span className="text-slate-400">OFF</span>
                        <span className="font-bold text-orange-300">{baseStats.offense}</span>
                      </div>
                      <div className="bg-slate-950/80 rounded-lg px-2 py-1.5 flex justify-between">
                        <span className="text-slate-400">DEF</span>
                        <span className="font-bold text-indigo-300">{baseStats.defense}</span>
                      </div>
                      <div className="bg-slate-950/80 rounded-lg px-2 py-1.5 flex justify-between">
                        <span className="text-slate-400">SPD</span>
                        <span className="font-bold text-amber-300">{baseStats.speed}</span>
                      </div>
                      <div className="bg-slate-950/80 rounded-lg px-2 py-1.5 flex justify-between">
                        <span className="text-slate-400">BRN</span>
                        <span className="font-bold text-fuchsia-300">{baseStats.brains}</span>
                      </div>
                    </div>
                  </div>

                  {/* Signature Move */}
                  <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 space-y-1">
                    <div className="flex items-center justify-between text-xs font-chakra">
                      <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                        <Swords className="w-3.5 h-3.5" />
                        {selectedSpecies.signatureMove.name}
                      </span>
                      <span className="text-amber-300 font-bold">
                        PWR {selectedSpecies.signatureMove.power}
                      </span>
                    </div>
                    <p className="text-[11px] font-chakra text-slate-400 leading-snug">
                      {selectedSpecies.signatureMove.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      onSelectSpecies(selectedSpecies);
                      onClose();
                    }}
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-sky-400 hover:from-cyan-400 hover:to-sky-300 text-slate-950 font-chakra font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 cursor-pointer active:scale-[0.98]"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play as {selectedSpecies.name} (Stage Locked)</span>
                  </button>
                  <p className="text-[11px] font-chakra text-slate-400 text-center flex items-center justify-center gap-1">
                    <Sparkles className="w-3 h-3 text-cyan-400 shrink-0" />
                    Normal Digivice save stays untouched unless made permanent in Settings.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
