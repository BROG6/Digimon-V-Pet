import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Camera, Download, Sparkles, Trophy, X } from 'lucide-react';
import { DigiMemoryEntry, DigimonSpecies, PetState } from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import { DigimonSprite } from './DigimonSprite';
import { renderDigiMemoryCardDataUrl, triggerPngDownload } from '../utils/digiMemories';
import { sound } from '../utils/audio';

interface DigiMemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  species?: DigimonSpecies;
  memories: DigiMemoryEntry[];
  initialPreview?: DigiMemoryEntry | null;
}

const KIND_LABELS: Record<DigiMemoryEntry['kind'], string> = {
  evolution: 'Digivolution Milestone',
  raid_clear: 'Weekly Raid Victory',
  adventure_clear: 'Biome Expedition Clear',
  colosseum_streak: 'Colosseum Triumph',
  spire_clear: 'Infinity Spire Milestone',
};

export const DigiMemoryModal: React.FC<DigiMemoryModalProps> = ({
  isOpen,
  onClose,
  pet,
  species,
  memories,
  initialPreview = null,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialPreview) {
      setSelectedId(initialPreview.id);
    } else if (memories.length > 0) {
      setSelectedId(memories[0].id);
    } else {
      setSelectedId(null);
    }
  }, [isOpen, initialPreview, memories]);

  const activeEntry =
    memories.find((m) => m.id === selectedId) ||
    initialPreview ||
    memories[0] ||
    null;

  const activeSpecies = activeEntry
    ? DIGIMON_DATABASE[activeEntry.speciesId] || species
    : species;

  const handleDownloadCard = async () => {
    if (!activeEntry) return;
    sound.playButton();
    setDownloading(true);
    try {
      const dataUrl = await renderDigiMemoryCardDataUrl({
        entry: activeEntry,
        species: activeSpecies,
        tamerName: pet.playerName || 'Digidestined',
      });
      if (dataUrl) {
        const slug = activeEntry.digimonName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        triggerPngDownload(dataUrl, `digi-memory-${slug}-${activeEntry.kind}.png`);
      }
    } finally {
      setDownloading(false);
    }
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
            className="w-full max-w-3xl bg-slate-900 border border-cyan-500/45 rounded-3xl p-4 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto space-y-5"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-cyan-300 font-chakra text-xs font-bold uppercase tracking-wider">
                  <Camera className="w-4 h-4" />
                  <span>Digi-Memories Archive</span>
                </div>
                <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl mt-0.5">
                  Commemorative Trading Cards
                </h3>
                <p className="text-slate-400 text-xs sm:text-sm font-chakra">
                  Milestones are captured automatically when evolving to Ultimate/Mega, clearing Wave 6 biomes, defeating Raid Bosses, or hitting Colosseum streaks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  onClose();
                }}
                aria-label="Close Digi-Memories"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!activeEntry ? (
              <div className="p-8 rounded-2xl bg-slate-950/80 border border-slate-800 text-center space-y-3">
                <Trophy className="w-12 h-12 text-slate-500 mx-auto" />
                <h4 className="font-chakra font-bold text-white text-lg">No Digi-Memories Recorded Yet</h4>
                <p className="text-slate-400 text-sm font-chakra max-w-md mx-auto">
                  Reach Ultimate or Mega Digivolution, clear Wave 6 of any Adventure Biome, slay the Weekly Raid Boss, or save a battle Memory Card after victory to build your collection.
                </p>
              </div>
            ) : (
              <>
                {/* Selected Holographic Card Preview */}
                <div
                  className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/80 border-2 shadow-xl space-y-4"
                  style={{ borderColor: activeSpecies?.colorTheme || '#38bdf8' }}
                >
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-36 h-36 rounded-2xl bg-slate-950/90 border border-slate-700/80 flex items-center justify-center shrink-0 relative overflow-hidden">
                      <div
                        className="absolute inset-0 opacity-20"
                        style={{
                          background: `radial-gradient(circle, ${activeSpecies?.colorTheme || '#38bdf8'} 0%, transparent 70%)`,
                        }}
                      />
                      {activeSpecies && (
                        <DigimonSprite
                          species={activeSpecies}
                          action="happy"
                          facing="right"
                          scale={1.15}
                          showMoodIndicator={false}
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px] font-chakra font-bold uppercase tracking-wider text-cyan-300">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{KIND_LABELS[activeEntry.kind]}</span>
                      </div>
                      <h4 className="font-chakra font-bold text-white text-xl sm:text-2xl truncate">
                        {activeEntry.title}
                      </h4>
                      <p className="text-slate-300 text-xs sm:text-sm font-chakra">
                        {activeEntry.subtitle}
                      </p>
                      <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs font-chakra">
                        <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-200 font-bold">
                          {activeEntry.digimonName} · {activeEntry.stage.toUpperCase()}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 tabular-nums">
                          {activeEntry.statSummary}
                        </span>
                      </div>
                      <div className="text-[11px] font-chakra text-slate-400 tabular-nums pt-0.5">
                        Tamer: {pet.playerName || 'Digidestined'} ·{' '}
                        {new Date(activeEntry.timestamp).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/90">
                    <span className="text-xs font-chakra text-slate-400">
                      Export high-resolution commemorative card PNG
                    </span>
                    <button
                      type="button"
                      disabled={downloading}
                      onClick={handleDownloadCard}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-slate-950 font-chakra font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>{downloading ? 'Rendering Card...' : 'Download PNG Card'}</span>
                    </button>
                  </div>
                </div>

                {/* Saved Memories Grid */}
                {memories.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-chakra font-bold text-slate-300 uppercase tracking-wider">
                      Recorded Memories ({memories.length}/16)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                      {memories.map((entry) => {
                        const sp = DIGIMON_DATABASE[entry.speciesId];
                        const active = activeEntry.id === entry.id;
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => {
                              sound.playButton();
                              setSelectedId(entry.id);
                            }}
                            className={`p-2.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-colors ${
                              active
                                ? 'bg-cyan-950/60 border-cyan-400'
                                : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            <div className="w-11 h-11 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                              {sp && (
                                <DigimonSprite
                                  species={sp}
                                  action="idle"
                                  facing="right"
                                  scale={0.5}
                                  showMoodIndicator={false}
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-chakra font-bold text-xs text-white truncate">
                                {entry.title}
                              </div>
                              <div className="text-[11px] font-chakra text-cyan-300 truncate">
                                {entry.digimonName} · {KIND_LABELS[entry.kind]}
                              </div>
                              <div className="text-[10px] font-chakra text-slate-400 tabular-nums">
                                {new Date(entry.timestamp).toLocaleDateString()}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
