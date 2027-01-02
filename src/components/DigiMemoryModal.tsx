import React, { useEffect, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { Capacitor } from '@capacitor/core';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, Award, Bookmark, Camera, Check, Copy, Download, ExternalLink, Flame, Share2, Sparkles, Swords, Trash2, Trophy, Users, X } from 'lucide-react';
import { BattleHighlightEntry, DigiMemoryEntry, DigimonSpecies, PetState, ScrapbookCardEntry } from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import { DigimonSprite } from './DigimonSprite';
import {
  RenderedPngExport,
  renderDigiMemoryCardExport,
  revokePngExport,
  savePngExportFile,
  shareOrCopyPngExport,
  uploadPngExportForDirectDownload,
} from '../utils/digiMemories';
import { renderScrapbookCardExport } from '../utils/tamerFeaturesEngine';
import { sound } from '../utils/audio';

interface DigiMemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  species?: DigimonSpecies;
  memories: DigiMemoryEntry[];
  initialPreview?: DigiMemoryEntry | null;
  onSparLegend?: (entryId: string) => void;
  onSetAssistSpecies?: (speciesId: string) => void;
  onDeleteScrapbookCard?: (cardId: string) => void;
}

const KIND_LABELS: Record<DigiMemoryEntry['kind'], string> = {
  evolution: 'Digivolution Milestone',
  raid_clear: 'Weekly Raid Victory',
  adventure_clear: 'Biome Expedition Clear',
  colosseum_streak: 'Colosseum Triumph',
  spire_clear: 'Infinity Spire Milestone',
  grand_prix_win: 'Grand Prix Championship',
  trial_clear: 'Elemental Trial Victory',
};

export const DigiMemoryModal: React.FC<DigiMemoryModalProps> = ({
  isOpen,
  onClose,
  pet,
  species,
  memories,
  initialPreview = null,
  onSparLegend,
  onSetAssistSpecies,
  onDeleteScrapbookCard,
}) => {
  const goBack = useModalBack();
  const prefersReducedMotion = useReducedMotion();
  const [viewMode, setViewMode] = useState<'memories' | 'highlights' | 'hof' | 'scrapbook'>('memories');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedScrapId, setSelectedScrapId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [exportedPng, setExportedPng] = useState<RenderedPngExport | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [scrapExportedPng, setScrapExportedPng] = useState<RenderedPngExport | null>(null);
  const [scrapExportStatus, setScrapExportStatus] = useState<string | null>(null);
  const [scrapDownloading, setScrapDownloading] = useState<boolean>(false);
  const preRenderedRef = useRef<{ key: string; exp: RenderedPngExport } | null>(null);
  const hallOfFame = pet.companionSystems?.hallOfFame || [];
  const scrapbookCards: ScrapbookCardEntry[] = pet.companionSystems?.scrapbookCards || [];
  const battleHighlights: BattleHighlightEntry[] = pet.companionSystems?.battleHighlights || [];

  useEffect(() => {
    if (!isOpen) {
      setExportedPng(null);
      setExportStatus(null);
      setExportError(null);
      setScrapExportedPng((prev) => {
        if (prev) revokePngExport(prev);
        return null;
      });
      setScrapExportStatus(null);
      if (preRenderedRef.current) {
        revokePngExport(preRenderedRef.current.exp);
        preRenderedRef.current = null;
      }
      return;
    }
    if (initialPreview) {
      setSelectedId(initialPreview.id);
    } else if (memories.length > 0) {
      setSelectedId(memories[0].id);
    } else {
      setSelectedId(null);
    }
    if (scrapbookCards.length > 0) {
      setSelectedScrapId((prev) =>
        prev && scrapbookCards.some((c) => c.id === prev) ? prev : scrapbookCards[0].id
      );
    } else {
      setSelectedScrapId(null);
    }
    setExportedPng(null);
    setExportStatus(null);
    setExportError(null);
    setScrapExportedPng(null);
    setScrapExportStatus(null);
  }, [isOpen, initialPreview, memories, scrapbookCards]);

  const activeScrapCard =
    scrapbookCards.find((c) => c.id === selectedScrapId) || scrapbookCards[0] || null;
  const activeScrapSpecies = activeScrapCard
    ? DIGIMON_DATABASE[activeScrapCard.speciesId] || species
    : species;

  const handleRenderScrapbookPng = async () => {
    if (!activeScrapCard) return;
    sound.playButton();
    setScrapDownloading(true);
    setScrapExportStatus(null);
    try {
      const result = await renderScrapbookCardExport({
        card: activeScrapCard,
        species: activeScrapSpecies,
        autoTriggerDownload: false,
      });
      if (!result) {
        sound.playAlert();
        setScrapExportStatus('Could not render Snapshot PNG on this device.');
        return;
      }
      setScrapExportedPng((prev) => {
        if (prev) revokePngExport(prev);
        return result;
      });
      const mode = await savePngExportFile(result);
      if (mode === 'gallery') {
        sound.playSuccess();
        setScrapExportStatus('Saved to Gallery (Pictures/DigiPet)!');
      } else if (mode === 'picker') {
        sound.playSuccess();
        setScrapExportStatus('Saved Snapshot PNG!');
      } else if (mode === 'failed') {
        sound.playAlert();
        setScrapExportStatus('Could not save PNG on this device.');
      } else {
        sound.playSuccess();
        setScrapExportStatus('PNG rendered — use Save PNG, Copy, or Direct Download below.');
      }
      if (!Capacitor.isNativePlatform()) {
        const serverUrl = await uploadPngExportForDirectDownload(result);
        if (serverUrl) {
          setScrapExportedPng((prev) =>
            prev && prev.filename === result.filename ? { ...prev, serverDownloadUrl: serverUrl } : prev
          );
        }
      }
    } finally {
      setScrapDownloading(false);
    }
  };

  const activeEntry =
    memories.find((m) => m.id === selectedId) ||
    initialPreview ||
    memories[0] ||
    null;

  const activeSpecies = activeEntry
    ? DIGIMON_DATABASE[activeEntry.speciesId] || species
    : species;

  const tamerName = pet.playerName || 'Digidestined';

  useEffect(() => {
    if (!isOpen || !activeEntry) return;
    const cacheKey = `${activeEntry.id}|${tamerName}`;
    if (preRenderedRef.current?.key === cacheKey) return;

    let cancelled = false;
    void (async () => {
      const rendered = await renderDigiMemoryCardExport({
        entry: activeEntry,
        species: activeSpecies,
        tamerName,
        autoTriggerDownload: false,
      });
      if (cancelled) {
        revokePngExport(rendered);
        return;
      }
      if (!rendered) return;
      if (preRenderedRef.current) {
        revokePngExport(preRenderedRef.current.exp);
      }
      preRenderedRef.current = { key: cacheKey, exp: rendered };

      if (!Capacitor.isNativePlatform()) {
        const serverUrl = await uploadPngExportForDirectDownload(rendered);
        if (!cancelled && serverUrl && preRenderedRef.current?.key === cacheKey) {
          preRenderedRef.current.exp = { ...rendered, serverDownloadUrl: serverUrl };
          setExportedPng((prev) =>
            prev && prev.filename === rendered.filename ? { ...prev, serverDownloadUrl: serverUrl } : prev
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeEntry, activeSpecies, tamerName]);

  const handleDownloadCard = async () => {
    if (!activeEntry) return;
    sound.playButton();
    setExportError(null);
    setExportStatus(null);

    const cacheKey = `${activeEntry.id}|${tamerName}`;
    const cached = preRenderedRef.current?.key === cacheKey ? preRenderedRef.current.exp : null;

    if (cached) {
      setExportedPng(cached);
      const mode = await savePngExportFile(cached);
      if (mode === 'gallery') {
        sound.playSuccess();
        setExportStatus('Saved to Gallery (Pictures/DigiPet)!');
      } else if (mode === 'picker') {
        sound.playSuccess();
        setExportStatus('Saved PNG card!');
      } else if (mode === 'failed') {
        sound.playAlert();
        setExportError('Could not save PNG card to device storage.');
      } else {
        sound.playSuccess();
        setExportStatus(
          'Download started — if blocked by browser preview, use Direct Download or Copy below.'
        );
      }
      if (!Capacitor.isNativePlatform() && !cached.serverDownloadUrl) {
        const serverUrl = await uploadPngExportForDirectDownload(cached);
        if (serverUrl) {
          const updated = { ...cached, serverDownloadUrl: serverUrl };
          if (preRenderedRef.current?.key === cacheKey) preRenderedRef.current.exp = updated;
          setExportedPng(updated);
        }
      }
      return;
    }

    setDownloading(true);
    try {
      const result = await renderDigiMemoryCardExport({
        entry: activeEntry,
        species: activeSpecies,
        tamerName,
        autoTriggerDownload: false,
      });
      if (!result) {
        sound.playAlert();
        setExportError('Could not render PNG card on this device.');
        return;
      }
      preRenderedRef.current = { key: cacheKey, exp: result };
      setExportedPng(result);
      const mode = await savePngExportFile(result);
      if (mode === 'gallery') {
        sound.playSuccess();
        setExportStatus('Saved to Gallery (Pictures/DigiPet)!');
      } else if (mode === 'picker') {
        sound.playSuccess();
        setExportStatus('Saved PNG card!');
      } else if (mode === 'failed') {
        sound.playAlert();
        setExportError('Could not save PNG card to device storage.');
      } else {
        sound.playSuccess();
        setExportStatus(
          'PNG ready! Use Save PNG or Direct Download below if your browser preview blocked auto-download.'
        );
      }
      if (!Capacitor.isNativePlatform()) {
        const serverUrl = await uploadPngExportForDirectDownload(result);
        if (serverUrl) {
          const updated = { ...result, serverDownloadUrl: serverUrl };
          if (preRenderedRef.current?.key === cacheKey) preRenderedRef.current.exp = updated;
          setExportedPng(updated);
        }
      }
    } catch {
      sound.playAlert();
      setExportError('PNG export encountered an error. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const canShareFiles =
    Capacitor.isNativePlatform() ||
    (typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  const canCopyClipboard =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.clipboard?.write) &&
    typeof ClipboardItem !== 'undefined';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-4 overflow-y-auto"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            data-dv-accent="indigo" className="dv-modal-card w-full max-w-3xl bg-slate-900 border border-cyan-500/45 rounded-3xl p-4 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto space-y-5"
          >
            {/* Header */}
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
                className="dv-modal-close min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Segmented Mode Switch */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setViewMode('memories');
                }}
                className={`min-h-[38px] rounded-lg font-chakra text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors px-2 ${
                  viewMode === 'memories'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Camera className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Memories ({memories.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setViewMode('highlights');
                }}
                className={`min-h-[38px] rounded-lg font-chakra text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors px-2 ${
                  viewMode === 'highlights'
                    ? 'bg-rose-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Highlights ({battleHighlights.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setViewMode('scrapbook');
                }}
                className={`min-h-[38px] rounded-lg font-chakra text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors px-2 ${
                  viewMode === 'scrapbook'
                    ? 'bg-indigo-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Scrapbook ({scrapbookCards.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setViewMode('hof');
                }}
                className={`min-h-[38px] rounded-lg font-chakra text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors px-2 ${
                  viewMode === 'hof'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Hall of Fame ({hallOfFame.length})</span>
              </button>
            </div>

            {viewMode === 'highlights' ? (
              battleHighlights.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-950/80 border border-slate-800 text-center space-y-3">
                  <Flame className="w-12 h-12 text-rose-400/75 mx-auto" />
                  <h4 className="font-chakra font-bold text-white text-lg">
                    Clutch Highlight Reel Empty
                  </h4>
                  <p className="text-slate-400 text-sm font-chakra max-w-md mx-auto">
                    Win dramatic battles — low-HP comebacks, Miracle Reboots, Elemental Chain finishers, Raid Boss kills, or deep Infinity Spire clears — and your top 5 highlights are saved here!
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-xs font-chakra text-slate-400">
                    Automatically curates your top 5 most dramatic victories ranked by clutch score.
                  </div>
                  <div className="space-y-2.5 max-h-[58vh] overflow-y-auto pr-1">
                    {battleHighlights.map((hl, idx) => {
                      const sp = DIGIMON_DATABASE[hl.speciesId];
                      return (
                        <div
                          key={hl.id}
                          className="p-3.5 rounded-2xl bg-slate-950/85 border border-rose-500/35 flex flex-col sm:flex-row sm:items-center gap-3.5"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-14 h-14 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                              {sp && (
                                <DigimonSprite
                                  species={sp}
                                  action="happy"
                                  facing="right"
                                  scale={0.62}
                                  showMoodIndicator={false}
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-2 text-[11px] font-chakra font-bold text-rose-300 uppercase tracking-wider">
                                <span>#{idx + 1} · {hl.mode}</span>
                                <span className="text-amber-300 tabular-nums">
                                  Drama {hl.dramaScore}
                                </span>
                              </div>
                              <h4 className="font-chakra font-bold text-white text-sm sm:text-base truncate">
                                {hl.title}
                              </h4>
                              <p className="text-xs font-chakra text-slate-300 leading-snug">
                                {hl.summary}
                              </p>
                              <div className="text-[11px] font-chakra text-slate-400 tabular-nums">
                                Peak Hit: <strong className="text-amber-200">{hl.maxHit} DMG</strong> · Lowest HP:{' '}
                                <strong className={hl.lowestHpPct <= 20 ? 'text-rose-300' : 'text-emerald-300'}>
                                  {hl.lowestHpPct}%
                                </strong>{' '}
                                · {new Date(hl.timestamp).toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                          {hl.tags.length > 0 && (
                            <div className="flex flex-wrap sm:flex-col items-end gap-1 shrink-0">
                              {hl.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[10px] font-chakra font-bold text-cyan-200 whitespace-nowrap"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )
            ) : viewMode === 'scrapbook' ? (
              !activeScrapCard ? (
                <div className="p-8 rounded-2xl bg-slate-950/80 border border-slate-800 text-center space-y-3">
                  <Bookmark className="w-12 h-12 text-indigo-400/70 mx-auto" />
                  <h4 className="font-chakra font-bold text-white text-lg">
                    Scrapbook Empty
                  </h4>
                  <p className="text-slate-400 text-sm font-chakra max-w-md mx-auto">
                    Visit your <strong>Digi-Room</strong> and press <strong>Snap Card</strong> to preserve your partner&apos;s look, aura, weather, room decor, and stats as a collectible Scrapbook Card!
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Selected Scrapbook Card Preview */}
                  <div
                    className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/75 border-2 shadow-xl space-y-4"
                    style={{ borderColor: activeScrapSpecies?.colorTheme || '#818cf8' }}
                  >
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="w-36 h-36 rounded-2xl bg-slate-950/90 border border-slate-700/80 flex items-center justify-center shrink-0 relative overflow-hidden">
                        <div
                          className="absolute inset-0 opacity-20"
                          style={{
                            background: `radial-gradient(circle, ${activeScrapSpecies?.colorTheme || '#818cf8'} 0%, transparent 70%)`,
                          }}
                        />
                        {activeScrapSpecies && (
                          <DigimonSprite
                            species={activeScrapSpecies}
                            action="happy"
                            facing="right"
                            scale={1.15}
                            auraId={activeScrapCard.auraId}
                            showMoodIndicator={false}
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px] font-chakra font-bold uppercase tracking-wider text-indigo-300">
                          <Bookmark className="w-3.5 h-3.5" />
                          <span>Digi-Room Snapshot · {activeScrapCard.weather}</span>
                        </div>
                        <h4 className="font-chakra font-bold text-white text-xl sm:text-2xl truncate">
                          {activeScrapCard.title}
                        </h4>
                        <p className="text-slate-300 text-xs sm:text-sm font-chakra">
                          {activeScrapCard.caption}
                        </p>
                        <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs font-chakra">
                          <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-200 font-bold">
                            {activeScrapCard.digimonName} · {activeScrapCard.stage.toUpperCase()}
                          </span>
                          {activeScrapCard.quirkLabel && (
                            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 font-bold">
                              {activeScrapCard.quirkLabel}
                            </span>
                          )}
                          <span className="px-2.5 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 tabular-nums">
                            HP {activeScrapCard.stats.maxHp} · ATK {activeScrapCard.stats.offense} · SPD {activeScrapCard.stats.speed}
                          </span>
                        </div>
                        <div className="text-[11px] font-chakra text-slate-400 tabular-nums pt-0.5">
                          Tamer: {activeScrapCard.tamerName} ({activeScrapCard.tamerTitle}) ·{' '}
                          {new Date(activeScrapCard.timestamp).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/90">
                      {onDeleteScrapbookCard ? (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playButton();
                            onDeleteScrapbookCard(activeScrapCard.id);
                            setScrapExportedPng(null);
                            setScrapExportStatus(null);
                          }}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Card</span>
                        </button>
                      ) : (
                        <span />
                      )}

                      <button
                        type="button"
                        disabled={scrapDownloading}
                        onClick={handleRenderScrapbookPng}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-400 hover:bg-indigo-300 disabled:opacity-50 text-slate-950 font-chakra font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>{scrapDownloading ? 'Rendering...' : 'Export Snapshot PNG'}</span>
                      </button>
                    </div>

                    {scrapExportStatus && (
                      <div className="text-xs font-chakra text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>{scrapExportStatus}</span>
                      </div>
                    )}

                    {scrapExportedPng && (
                      <div className="p-3 rounded-xl bg-slate-950/90 border border-indigo-500/40 space-y-2.5">
                        <img
                          src={scrapExportedPng.dataUrl}
                          alt={`${activeScrapCard.digimonName} Scrapbook Card PNG`}
                          className="w-full max-w-md mx-auto rounded-xl border border-slate-700 shadow-lg select-all"
                        />
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              sound.playButton();
                              const mode = await savePngExportFile(scrapExportedPng);
                              if (mode === 'gallery') {
                                sound.playSuccess();
                                setScrapExportStatus('Saved to Gallery (Pictures/DigiPet)!');
                              } else if (mode === 'picker') {
                                sound.playSuccess();
                                setScrapExportStatus('Saved Snapshot PNG!');
                              } else if (mode === 'failed') {
                                sound.playAlert();
                                setScrapExportStatus('Could not save PNG on this device.');
                              } else {
                                sound.playSuccess();
                              }
                            }}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/50 text-indigo-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Save PNG</span>
                          </button>
                          {scrapExportedPng.serverDownloadUrl && (
                            <a
                              href={scrapExportedPng.serverDownloadUrl}
                              download={scrapExportedPng.filename}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => sound.playButton()}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Direct Download</span>
                            </a>
                          )}
                          {canCopyClipboard && (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await shareOrCopyPngExport(scrapExportedPng, 'copy');
                                if (res === 'copied') {
                                  sound.playSuccess();
                                  setScrapExportStatus('Copied Snapshot PNG to clipboard!');
                                }
                              }}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy PNG</span>
                            </button>
                          )}
                          {canShareFiles && (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await shareOrCopyPngExport(scrapExportedPng, 'share');
                                if (res === 'shared') {
                                  sound.playSuccess();
                                  setScrapExportStatus('Shared Snapshot PNG!');
                                } else if (res === 'failed') {
                                  sound.playAlert();
                                  setScrapExportStatus('Could not open share sheet.');
                                }
                              }}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/50 text-indigo-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>Share</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Scrapbook Grid */}
                  <div className="space-y-2">
                    <div className="text-xs font-chakra font-bold text-slate-300 uppercase tracking-wider">
                      Saved Snapshots ({scrapbookCards.length}/12)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                      {scrapbookCards.map((card) => {
                        const sp = DIGIMON_DATABASE[card.speciesId];
                        const active = activeScrapCard.id === card.id;
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => {
                              sound.playButton();
                              setSelectedScrapId(card.id);
                              setScrapExportedPng(null);
                              setScrapExportStatus(null);
                            }}
                            className={`p-2.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-colors ${
                              active
                                ? 'bg-indigo-950/60 border-indigo-400'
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
                                  auraId={card.auraId}
                                  showMoodIndicator={false}
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-chakra font-bold text-xs text-white truncate">
                                {card.title}
                              </div>
                              <div className="text-[11px] font-chakra text-indigo-300 truncate">
                                {card.digimonName} · {card.weather.toUpperCase()}
                              </div>
                              <div className="text-[10px] font-chakra text-slate-400 tabular-nums">
                                {new Date(card.timestamp).toLocaleDateString()}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )
            ) : viewMode === 'hof' ? (
              hallOfFame.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-950/80 border border-slate-800 text-center space-y-3">
                  <Award className="w-12 h-12 text-amber-400/70 mx-auto" />
                  <h4 className="font-chakra font-bold text-white text-lg">
                    Hall of Fame Empty
                  </h4>
                  <p className="text-slate-400 text-sm font-chakra max-w-md mx-auto">
                    Raise a Rookie+ partner (or battle/train) and begin a new Digi-Egg generation to enshrine your past partner here. Enshrined legends can be sparred in the Colosseum or summoned as Tag-Team Assists!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-1">
                  {hallOfFame.map((entry) => {
                    const sp = DIGIMON_DATABASE[entry.speciesId];
                    const isAssist = pet.companionSystems?.assistPartnerSpeciesId === entry.speciesId;
                    return (
                      <div
                        key={entry.id}
                        className="p-3.5 rounded-2xl bg-slate-950/85 border border-amber-500/35 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-16 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                            {sp && (
                              <DigimonSprite
                                species={sp}
                                action="happy"
                                scale={0.76}
                                showMoodIndicator={false}
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-pixel text-[8px]">
                                GEN {entry.generation}
                              </span>
                              <span className="font-chakra font-bold text-sm text-white truncate">
                                {entry.digimonName}
                              </span>
                            </div>
                            <div className="text-[11px] font-chakra text-cyan-300 truncate">
                              {sp?.name || entry.speciesId} · {entry.stage.toUpperCase()}
                            </div>
                            <div className="text-[10px] font-chakra text-slate-400 tabular-nums mt-0.5">
                              {entry.wins}W-{entry.losses}L · HP {entry.stats.maxHp} · ATK {entry.stats.offense} · SPD {entry.stats.speed}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                          {onSparLegend && (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playButton();
                                onClose();
                                onSparLegend(entry.id);
                              }}
                              className="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 font-chakra font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Swords className="w-3.5 h-3.5" />
                              <span>Spar Legend</span>
                            </button>
                          )}
                          {onSetAssistSpecies && (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playSuccess();
                                onSetAssistSpecies(entry.speciesId);
                              }}
                              className={`flex-1 min-h-[36px] px-2.5 py-1.5 rounded-xl border font-chakra font-bold text-xs flex items-center justify-center gap-1 cursor-pointer ${
                                isAssist
                                  ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200'
                                  : 'bg-indigo-500/20 hover:bg-indigo-500/30 border-indigo-400/50 text-indigo-200'
                              }`}
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>{isAssist ? 'Assist Active' : 'Set Assist'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : !activeEntry ? (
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

                  {exportError && (
                    <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-chakra">
                      {exportError}
                    </div>
                  )}

                  {exportedPng && (
                    <div className="p-3 rounded-xl bg-slate-950/90 border border-cyan-500/40 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-chakra text-emerald-300 flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>{exportStatus || 'PNG Card Rendered!'}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setExportedPng(null)}
                          className="text-[11px] font-chakra text-slate-400 hover:text-white cursor-pointer"
                        >
                          Hide Preview
                        </button>
                      </div>
                      <img
                        src={exportedPng.dataUrl}
                        alt={`${activeEntry.digimonName} Digi-Memory PNG Card`}
                        className="w-full max-w-md mx-auto rounded-xl border border-slate-700 shadow-lg select-all"
                      />
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            sound.playButton();
                            const mode = await savePngExportFile(exportedPng);
                            if (mode === 'gallery') {
                              sound.playSuccess();
                              setExportStatus('Saved to Gallery (Pictures/DigiPet)!');
                            } else if (mode === 'picker') {
                              sound.playSuccess();
                              setExportStatus('Saved PNG file!');
                            } else if (mode === 'download') {
                              sound.playSuccess();
                              setExportStatus('Download triggered — try Direct Download if preview blocks downloads.');
                            } else {
                              sound.playAlert();
                              setExportError('Could not save PNG file on this device.');
                            }
                          }}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Save PNG</span>
                        </button>
                        {exportedPng.serverDownloadUrl && (
                          <a
                            href={exportedPng.serverDownloadUrl}
                            download={exportedPng.filename}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => sound.playButton()}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Direct Download</span>
                          </a>
                        )}
                        {canCopyClipboard && (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await shareOrCopyPngExport(exportedPng, 'copy');
                              if (res === 'copied') {
                                sound.playSuccess();
                                setExportStatus('Copied PNG image to clipboard!');
                              } else {
                                sound.playAlert();
                                setExportStatus('Clipboard blocked — long-press or right-click the card image to save.');
                              }
                            }}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy PNG</span>
                          </button>
                        )}
                        {canShareFiles && (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await shareOrCopyPngExport(exportedPng, 'share');
                              if (res === 'shared') {
                                sound.playSuccess();
                                setExportStatus('Shared PNG image!');
                              } else if (res === 'unsupported') {
                                setExportStatus('Share not supported here — use Save File or right-click the image.');
                              }
                            }}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/50 text-indigo-200 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>Share</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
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
                              setExportedPng(null);
                              setExportStatus(null);
                              setExportError(null);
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
