import React, { useState, useEffect } from 'react';
import { useModalBack } from './ModalBackContext';
import { Capacitor } from '@capacitor/core';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Compass,
  Footprints,
  Star,
  Camera,
  BookOpen,
  Download,
  Lock,
  Sparkles,
  Check,
  Smartphone,
  Trophy,
  Award,
  Sun,
  CloudRain,
  Snowflake,
  Flame,
  Heart,
  ArrowLeft,
} from 'lucide-react';
import { DigimonSpecies, PetState } from '../types/digimon';
import {
  LCD_THEME_SPECS,
  getActiveLcdThemeSpec,
  hasMiniGameMedalForTheme,
  isLcdThemeUnlocked,
} from '../utils/legacyAndThemes';
import { getEffectiveSpriteConfig, normalizeDigidestinedSheetPath } from '../utils/customSpriteManager';
import { saveNativePngToGallery } from '../utils/nativeOverlay';
import {
  BattleStreakState,
  FavoritesDiscoveryState,
  PENDULUM_MAX_HITS,
  PendulumChargeState,
  STEP_MILESTONES,
  StepCounterState,
  StampCardState,
  MoodDiaryEntry,
  SavedSnapshot,
  WARP_MEGA_BADGE_TARGET,
  WarpMilestoneState,
  getSpeciesFavorites,
  getTodayKey,
  getTomorrowForecast,
  getWinStreakTitle,
  loadSnapshots,
  saveSnapshot,
} from '../utils/handheldExtras';
import { sound } from '../utils/audio';
import type { PedometerStatus } from '../utils/nativeOverlay';

type PostcardFrameId = 'classic' | 'gold-crest' | 'cyber-grid' | 'sunset';
type PostcardStickerId = 'crest' | 'flame' | 'heart' | 'star' | 'digivice';

export type ExtrasTabId = 'map' | 'steps' | 'stamps' | 'snap' | 'diary' | 'trophies';

interface DigiviceExtrasModalProps {
  isOpen: boolean;
  onClose: () => void;
  pet: PetState;
  species?: DigimonSpecies;
  initialTab?: ExtrasTabId;
  stepState: StepCounterState;
  onAddSteps: (delta: number) => void;
  stampState: StampCardState;
  onClaimStamp: () => void;
  diaryEntries: MoodDiaryEntry[];
  onTravelToScene: (lcdId: string) => void;
  pendulumState?: PendulumChargeState;
  onAddPendulumHit?: () => void;
  warpMilestones?: WarpMilestoneState;
  battleStreak?: BattleStreakState;
  trainingStreakCount?: number;
  favoritesDiscovery?: FavoritesDiscoveryState;
  pedometerEnabled?: boolean;
  pedometerBusy?: boolean;
  pedometerStatus?: PedometerStatus | null;
  onTogglePedometer?: (nextEnabled: boolean) => void;
}

export const DigiviceExtrasModal: React.FC<DigiviceExtrasModalProps> = ({
  isOpen,
  onClose,
  pet,
  species,
  initialTab = 'map',
  stepState,
  onAddSteps,
  stampState,
  onClaimStamp,
  diaryEntries,
  onTravelToScene,
  pendulumState,
  onAddPendulumHit,
  warpMilestones,
  battleStreak,
  trainingStreakCount = 0,
  favoritesDiscovery,
  pedometerEnabled = false,
  pedometerBusy = false,
  pedometerStatus = null,
  onTogglePedometer,
}) => {
  const goBack = useModalBack();
  const [tab, setTab] = useState<ExtrasTabId>(initialTab);
  const [caption, setCaption] = useState('');
  const [postcardFrame, setPostcardFrame] = useState<PostcardFrameId>('classic');
  const [includeCrestMark, setIncludeCrestMark] = useState(true);
  const [selectedStickers, setSelectedStickers] = useState<PostcardStickerId[]>(['star']);
  const [snapshots, setSnapshots] = useState<SavedSnapshot[]>(() => loadSnapshots());
  const [snapPreviewUrl, setSnapPreviewUrl] = useState<string | null>(null);
  const [snapBusy, setSnapBusy] = useState(false);

  const partnerName = pet.nickname?.trim() || species?.name || 'Partner';

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setSnapshots(loadSnapshots());
      if (!caption) {
        const scene = getActiveLcdThemeSpec(pet);
        setCaption(`${partnerName} at ${scene.name}`);
      }
    }
  }, [isOpen, initialTab]);

  const activeLcd = getActiveLcdThemeSpec(pet);
  const travelStops = LCD_THEME_SPECS.filter(
    (s) => s.category === 'adventure' || s.category === 'hd'
  );
  const todayKey = getTodayKey();
  const stampClaimedToday = stampState.lastClaimDateKey === todayKey;

  const nextMilestone =
    STEP_MILESTONES.find((m) => stepState.steps < m.steps) ||
    STEP_MILESTONES[STEP_MILESTONES.length - 1];
  const stepPct = Math.min(100, Math.round((stepState.steps / nextMilestone.steps) * 100));

  const isNativePedometer = Boolean(pedometerStatus);
  const pedometerSubtext = (() => {
    if (isNativePedometer) {
      if (pedometerStatus?.available === false) {
        return 'No step or motion sensor detected on this device.';
      }
      if (pedometerStatus?.permissionRequired) {
        return 'Allow Physical Activity permission to count steps when closed.';
      }
      if (pedometerEnabled) {
        const sensorLabel =
          pedometerStatus?.sensorType === 'step_counter'
            ? 'low-power hardware step sensor'
            : pedometerStatus?.sensorType === 'step_detector'
              ? 'hardware step detector'
              : 'motion sensor';
        return `Counting via ${sensorLabel} — works even when the app is closed.`;
      }
      return 'Off — turn on to count steps in the background with screen off.';
    }
    return pedometerEnabled
      ? 'Active while app is open. Install the Android app for closed-app counting.'
      : 'Counts steps/shakes while the app is open (Android app counts when closed).';
  })();

  const handleCaptureSnapshot = async () => {
    if (snapBusy) return;
    setSnapBusy(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Postcard frame background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Inner LCD viewport
      const vx = 28;
      const vy = 26;
      const vw = canvas.width - 56;
      const vh = 232;

      if (activeLcd.bgImage) {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img, vx, vy, vw, vh);
            resolve();
          };
          img.onerror = () => {
            ctx.fillStyle = activeLcd.previewHex || '#1e293b';
            ctx.fillRect(vx, vy, vw, vh);
            resolve();
          };
          img.src = activeLcd.bgImage!;
        });
      } else {
        const grad = ctx.createLinearGradient(vx, vy, vx, vy + vh);
        grad.addColorStop(0, activeLcd.previewHex || '#b5c28e');
        grad.addColorStop(1, '#7c8b63');
        ctx.fillStyle = grad;
        ctx.fillRect(vx, vy, vw, vh);
        // Subtle dot-matrix grid
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        for (let gx = vx; gx < vx + vw; gx += 6) {
          ctx.fillRect(gx, vy, 1, vh);
        }
        for (let gy = vy; gy < vy + vh; gy += 6) {
          ctx.fillRect(vx, gy, vw, 1);
        }
      }

      // Composite live partner pixel sprite frame onto postcard canvas
      let drewSprite = false;
      const spriteCfg = species?.id ? getEffectiveSpriteConfig(species.id) : undefined;
      const firstFrame =
        spriteCfg?.frames?.happy?.[0] || spriteCfg?.frames?.standing?.[0];
      if (spriteCfg && firstFrame && spriteCfg.sheetPath) {
        const sheetSrc = normalizeDigidestinedSheetPath(spriteCfg.sheetPath);
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            try {
              ctx.imageSmoothingEnabled = false;
              const isRot = firstFrame.rotate === 90 || firstFrame.rotate === -90 || firstFrame.rotate === 270;
              const fw = Math.max(1, firstFrame.w);
              const fh = Math.max(1, firstFrame.h);
              const drawScale = Math.min(4.2, Math.max(2, Math.floor(110 / Math.max(fw, fh))));
              const dw = (isRot ? fh : fw) * drawScale;
              const dh = (isRot ? fw : fh) * drawScale;
              const cx = vx + vw / 2;
              const bottomY = vy + vh - 22;
              // Soft ground contact shadow
              ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
              ctx.beginPath();
              ctx.ellipse(cx, bottomY, Math.max(22, dw * 0.36), 6, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.drawImage(
                img,
                firstFrame.x,
                firstFrame.y,
                fw,
                fh,
                cx - dw / 2,
                bottomY - dh,
                dw,
                dh
              );
              drewSprite = true;
            } catch {}
            resolve();
          };
          img.onerror = () => resolve();
          img.src = sheetSrc;
        });
      }

      if (!drewSprite) {
        const badgeText = partnerName.toUpperCase();
        ctx.font = 'bold 14px monospace';
        const tw = ctx.measureText(badgeText).width;
        const bx = vx + (vw - (tw + 24)) / 2;
        const by = vy + vh - 46;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(bx, by, tw + 24, 28);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, tw + 24, 28);
        ctx.fillStyle = '#fde68a';
        ctx.fillText(badgeText, bx + 12, by + 19);
      }

      // Optional Crest Watermark
      if (includeCrestMark && species?.crest) {
        ctx.fillStyle = 'rgba(15,23,42,0.7)';
        ctx.fillRect(vx + vw - 98, vy + 8, 90, 20);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`★ ${species.crest.toUpperCase()}`, vx + vw - 92, vy + 22);
      }

      // Optional Postcard Caption Stickers
      if (selectedStickers.length > 0) {
        const stickerMap: Record<PostcardStickerId, { sym: string; bg: string; fg: string }> = {
          crest: { sym: '✦', bg: '#78350f', fg: '#fde68a' },
          flame: { sym: '▲', bg: '#7c2d12', fg: '#fdba74' },
          heart: { sym: '♥', bg: '#831843', fg: '#fbcfe8' },
          star: { sym: '★', bg: '#1e3a8a', fg: '#fef08a' },
          digivice: { sym: '▣', bg: '#164e63', fg: '#67e8f9' },
        };
        selectedStickers.slice(0, 5).forEach((sid, idx) => {
          const st = stickerMap[sid];
          const sx = vx + 10 + idx * 28;
          const sy = vy + 8;
          ctx.fillStyle = st.bg;
          ctx.fillRect(sx, sy, 22, 22);
          ctx.strokeStyle = st.fg;
          ctx.lineWidth = 2;
          ctx.strokeRect(sx, sy, 22, 22);
          ctx.fillStyle = st.fg;
          ctx.font = 'bold 13px monospace';
          ctx.fillText(st.sym, sx + 5, sy + 16);
        });
      }

      // Frame border styling
      const frameColor =
        postcardFrame === 'gold-crest'
          ? '#fbbf24'
          : postcardFrame === 'cyber-grid'
          ? '#22d3ee'
          : postcardFrame === 'sunset'
          ? '#fb7185'
          : '#38bdf8';
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = postcardFrame === 'gold-crest' ? 6 : 4;
      ctx.strokeRect(vx, vy, vw, vh);
      if (postcardFrame === 'cyber-grid') {
        ctx.strokeStyle = 'rgba(34,211,238,0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(vx + 6, vy + 6, vw - 12, vh - 12);
      }

      // Postcard text band
      ctx.fillStyle = postcardFrame === 'sunset' ? '#3b0764' : '#1e293b';
      ctx.fillRect(28, 272, vw, 64);
      ctx.fillStyle = postcardFrame === 'cyber-grid' ? '#67e8f9' : '#fbbf24';
      ctx.font = 'bold 16px monospace';
      const label = (caption.trim() || `${partnerName} at ${activeLcd.name}`).slice(0, 38);
      ctx.fillText(label, 42, 300);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px monospace';
      const dateStr = new Date().toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
      ctx.fillText(`${activeLcd.name}  •  ${dateStr}`, 42, 322);

      const dataUrl = canvas.toDataURL('image/png');
      setSnapPreviewUrl(dataUrl);
      const updated = saveSnapshot({
        id: `snap_${Date.now()}`,
        dateLabel: dateStr,
        speciesName: partnerName,
        sceneName: activeLcd.name,
        caption: label,
        dataUrl,
      });
      setSnapshots(updated);
      sound.playHappy();
    } finally {
      setSnapBusy(false);
    }
  };

  const [snapStatus, setSnapStatus] = useState<string | null>(null);

  const downloadDataUrl = async (url: string, name: string) => {
    const filename = `${(name || 'digipet-snapshot').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'digipet-snapshot'}.png`;
    if (Capacitor.isNativePlatform()) {
      setSnapStatus('Saving PNG to Gallery...');
      const res = await saveNativePngToGallery(url, filename);
      if (res?.success) {
        sound.playSuccess();
        setSnapStatus(`Saved to Gallery (${res.savedPath || `Pictures/DigiPet/${filename}`})!`);
      } else {
        sound.playAlert();
        setSnapStatus(res?.error || 'Could not save PNG to Gallery on this device.');
      }
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      try {
        a.remove();
      } catch {}
    }, 1000);
    setSnapStatus('PNG download started!');
  };

  const tabs: { id: ExtrasTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'map', label: 'Map', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'steps', label: 'Steps', icon: <Footprints className="w-3.5 h-3.5" /> },
    { id: 'stamps', label: 'Stamps', icon: <Star className="w-3.5 h-3.5" /> },
    { id: 'snap', label: 'Snap', icon: <Camera className="w-3.5 h-3.5" /> },
    { id: 'diary', label: 'Diary', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'trophies', label: 'Trophies', icon: <Trophy className="w-3.5 h-3.5" /> },
  ];

  const forecast = getTomorrowForecast();
  const miniGameMedalsCount = LCD_THEME_SPECS.filter((l) => hasMiniGameMedalForTheme(l, pet)).length;
  const activeFavs = getSpeciesFavorites(pet.currentSpeciesId);
  const discoveredFavFood = Boolean(favoritesDiscovery?.foods.includes(pet.currentSpeciesId));
  const discoveredFavScene = Boolean(favoritesDiscovery?.scenes.includes(pet.currentSpeciesId));

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, y: 12, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 12, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[86vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/70">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => goBack(onClose)}
                  aria-label="Back"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <h2 className="font-chakra font-bold text-sm sm:text-base text-white tracking-wide truncate">
                  Digivice Field Extras
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-2 bg-slate-950/50 border-b border-slate-800">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setTab(t.id);
                  }}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 px-1 rounded-xl font-chakra text-[10.5px] font-bold transition-colors cursor-pointer ${
                    tab === t.id
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {tab === 'map' && (
                <>
                  {/* Mini-Weather Forecast Signpost */}
                  <div className="rounded-xl bg-slate-950/85 border border-cyan-500/35 px-3 py-2.5 flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-amber-300 shrink-0">
                      {forecast.weather === 'sunny' ? (
                        <Sun className="w-4 h-4 text-amber-300" />
                      ) : forecast.weather === 'rainy' ? (
                        <CloudRain className="w-4 h-4 text-sky-300" />
                      ) : (
                        <Snowflake className="w-4 h-4 text-cyan-200" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-pixel text-cyan-300 uppercase">
                        Tomorrow&apos;s Forecast · {forecast.label}
                      </div>
                      <div className="text-[11px] font-chakra text-slate-300 leading-snug">
                        {forecast.tip}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-300 font-chakra">
                    Tap any unlocked File Island stop to travel there. Your first visit of the day earns <span className="text-amber-300 font-bold">+15 Bits & +2 Bond</span>.
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {travelStops.map((stop) => {
                      const unlocked = isLcdThemeUnlocked(stop.id, pet);
                      const isCurrent = activeLcd.id === stop.id;
                      return (
                        <button
                          key={stop.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            if (!unlocked) return;
                            sound.playHappy();
                            onTravelToScene(stop.id);
                          }}
                          className={`relative rounded-xl border overflow-hidden text-left transition-all ${
                            isCurrent
                              ? 'border-amber-400 ring-2 ring-amber-400/40 cursor-pointer'
                              : unlocked
                              ? 'border-slate-700 hover:border-cyan-400 cursor-pointer'
                              : 'border-slate-800 opacity-55 cursor-not-allowed'
                          }`}
                        >
                          <div className="h-20 w-full relative bg-slate-950">
                            {stop.bgImage && (
                              <img
                                src={stop.bgImage}
                                alt={stop.name}
                                className="w-full h-full object-cover [image-rendering:pixelated]"
                              />
                            )}
                            {!unlocked && (
                              <div className="absolute inset-0 bg-slate-950/65 flex items-center justify-center">
                                <Lock className="w-5 h-5 text-slate-300" />
                              </div>
                            )}
                            {isCurrent && (
                              <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-pixel text-[8px] font-bold">
                                HERE
                              </div>
                            )}
                            <div className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/65 text-[9px] font-chakra font-bold text-cyan-200 uppercase">
                              {stop.category === 'adventure' ? 'Adv 25th' : 'HD Biome'}
                            </div>
                          </div>
                          <div className="px-2 py-1.5 bg-slate-950/90">
                            <div className="font-chakra font-bold text-xs text-white truncate">
                              {stop.name}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {unlocked ? 'Tap to visit' : stop.unlockHint || 'Locked'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {tab === 'steps' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 text-center">
                    <div className="font-pixel text-[10px] text-cyan-300 uppercase tracking-widest mb-1">
                      Classic Pedometer
                    </div>
                    <div className="font-pixel text-3xl text-amber-300 tabular-nums">
                      {stepState.steps}
                    </div>
                    <div className="font-chakra text-xs text-slate-400 mt-1">
                      Steps Today · Lifetime: {stepState.totalSteps}
                    </div>
                    <div className="mt-3 h-2.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-amber-400 transition-all"
                        style={{ width: `${stepPct}%` }}
                      />
                    </div>
                    <div className="mt-1 text-[11px] font-chakra text-slate-300">
                      Next milestone: {nextMilestone.label} ({stepState.steps}/{nextMilestone.steps})
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        onAddSteps(5);
                        onAddPendulumHit?.();
                      }}
                      className="col-span-2 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 active:scale-95 text-slate-950 font-chakra font-bold text-sm flex items-center justify-center gap-2 shadow cursor-pointer"
                    >
                      <Footprints className="w-4 h-4" />
                      SHAKE / WALK (+5 Steps · +1 Pendulum Hit)
                    </button>
                    {pendulumState && (
                      <div className="col-span-2 rounded-xl bg-slate-950/80 border border-cyan-500/35 p-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-chakra">
                          <span className="font-bold text-cyan-300">Pendulum Shake Charge</span>
                          <span className="font-bold text-amber-300 tabular-nums">
                            {pendulumState.hits}/{PENDULUM_MAX_HITS} hits
                            {pendulumState.hits > 0
                              ? ` (+${pendulumState.hits >= PENDULUM_MAX_HITS ? 25 : pendulumState.hits * 2}% next battle/drill)`
                              : ''}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              pendulumState.hits >= PENDULUM_MAX_HITS
                                ? 'bg-gradient-to-r from-amber-300 to-pink-400'
                                : 'bg-gradient-to-r from-cyan-400 to-indigo-400'
                            }`}
                            style={{ width: `${Math.round((pendulumState.hits / PENDULUM_MAX_HITS) * 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <div
                      className={`col-span-2 rounded-xl border p-3 flex items-center justify-between gap-3 transition-colors ${
                        pedometerEnabled
                          ? 'bg-emerald-950/35 border-emerald-500/50'
                          : 'bg-slate-950/80 border-slate-800'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Smartphone
                            className={`w-4 h-4 shrink-0 ${
                              pedometerEnabled ? 'text-emerald-300' : 'text-slate-400'
                            }`}
                          />
                          <span className="font-chakra text-xs font-bold text-slate-100">
                            Background Pedometer
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded font-pixel text-[8px] uppercase ${
                              pedometerEnabled
                                ? 'bg-emerald-500/25 text-emerald-200'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {pedometerEnabled ? 'ON' : 'OFF'}
                          </span>
                        </div>
                        <p className="mt-1 font-chakra text-[11px] leading-snug text-slate-400">
                          {pedometerSubtext}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={pedometerEnabled}
                        aria-label="Toggle background pedometer"
                        disabled={pedometerBusy || (isNativePedometer && pedometerStatus?.available === false)}
                        onClick={() => {
                          sound.playButton();
                          onTogglePedometer?.(!pedometerEnabled);
                        }}
                        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          pedometerEnabled
                            ? 'bg-emerald-500 border-emerald-300'
                            : 'bg-slate-800 border-slate-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                            pedometerEnabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {STEP_MILESTONES.map((m) => {
                      const claimed = stepState.claimedMilestones.includes(m.steps);
                      return (
                        <div
                          key={m.steps}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-chakra ${
                            claimed
                              ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                              : 'bg-slate-950/60 border-slate-800 text-slate-300'
                          }`}
                        >
                          <span className="font-bold flex items-center gap-1.5">
                            {claimed && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                            {m.steps} steps — {m.label}
                          </span>
                          <span className="text-amber-300 font-semibold">
                            +{m.bits} Bits · +{m.bond} Bond
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'stamps' && (
                <div className="space-y-4">
                  <div className="text-xs font-chakra text-slate-300">
                    Collect a daily Tamer stamp for Bits & Bond. Day 7 awards a <span className="text-amber-300 font-bold">250 Bits + 20 Bond</span> jackpot!
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                      const stamped = day <= stampState.stamps;
                      return (
                        <div
                          key={day}
                          className={`aspect-square rounded-xl border flex flex-col items-center justify-center font-pixel text-[10px] ${
                            stamped
                              ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                              : day === 7
                              ? 'bg-indigo-950/40 border-indigo-500/40 text-indigo-300'
                              : 'bg-slate-950/70 border-slate-800 text-slate-500'
                          }`}
                        >
                          <span>D{day}</span>
                          {stamped ? (
                            <Check className="w-3.5 h-3.5 mt-0.5 text-amber-300" />
                          ) : (
                            <span className="text-[9px] mt-0.5 opacity-70">{day === 7 ? '★' : '○'}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={stampClaimedToday}
                    onClick={onClaimStamp}
                    className={`w-full py-3 rounded-xl font-chakra font-bold text-sm transition-all ${
                      stampClaimedToday
                        ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                        : 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 hover:brightness-110 active:scale-95 cursor-pointer shadow'
                    }`}
                  >
                    {stampClaimedToday
                      ? "Today's Stamp Claimed ✓"
                      : `Claim Day ${stampState.stamps >= 7 ? 1 : stampState.stamps + 1} Stamp`}
                  </button>
                  {warpMilestones && (
                    <div className="rounded-xl bg-slate-950/80 border border-amber-500/35 p-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-chakra">
                        <span className="font-bold text-amber-300">Warp Digivolve Milestones</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900 border border-amber-400/50 text-amber-200">
                          {warpMilestones.goldCrestUnlocked
                            ? 'Gold Crest Master ★'
                            : `${warpMilestones.megaWarps}/${WARP_MEGA_BADGE_TARGET} Mega Warps`}
                        </span>
                      </div>
                      <div className="text-[11px] font-chakra text-slate-300">
                        Total Battle Warps: <span className="text-white font-bold">{warpMilestones.totalWarps}</span> · +1 Stage: {warpMilestones.plus1Warps} · +2 Stage: {warpMilestones.plus2Warps} · Mega: {warpMilestones.megaWarps}
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-300 to-fuchsia-400 transition-all"
                          style={{
                            width: `${Math.min(100, Math.round((warpMilestones.megaWarps / WARP_MEGA_BADGE_TARGET) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === 'snap' && (
                <div className="space-y-3">
                  <div className="text-xs font-chakra text-slate-300">
                    Create a framed postcard of <span className="text-white font-bold">{partnerName}</span> at <span className="text-cyan-300 font-bold">{activeLcd.name}</span>.
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'classic', label: 'Classic' },
                        { id: 'gold-crest', label: 'Gold Crest' },
                        { id: 'cyber-grid', label: 'Cyber Grid' },
                        { id: 'sunset', label: 'Sunset' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          setPostcardFrame(f.id);
                        }}
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-chakra font-bold cursor-pointer ${
                          postcardFrame === f.id
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        setIncludeCrestMark((v) => !v);
                      }}
                      className={`ml-auto px-2 py-0.5 rounded-full border text-[10px] font-chakra font-bold cursor-pointer ${
                        includeCrestMark
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      Crest Stamp {includeCrestMark ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-chakra font-bold text-slate-400 mr-1">Stickers:</span>
                    {(
                      [
                        { id: 'crest', label: 'Crest', icon: <Sparkles className="w-3 h-3" /> },
                        { id: 'flame', label: 'Flame', icon: <Flame className="w-3 h-3" /> },
                        { id: 'heart', label: 'Heart', icon: <Heart className="w-3 h-3" /> },
                        { id: 'star', label: 'Star', icon: <Star className="w-3 h-3" /> },
                        { id: 'digivice', label: 'Brick', icon: <Award className="w-3 h-3" /> },
                      ] as const
                    ).map((st) => {
                      const active = selectedStickers.includes(st.id);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            sound.playButton();
                            setSelectedStickers((prev) =>
                              prev.includes(st.id)
                                ? prev.filter((x) => x !== st.id)
                                : [...prev, st.id]
                            );
                          }}
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-chakra font-bold flex items-center gap-1 cursor-pointer ${
                            active
                              ? 'bg-pink-500/20 border-pink-400 text-pink-200'
                              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                          }`}
                        >
                          {st.icon}
                          <span>{st.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    maxLength={40}
                    placeholder="Write a postcard caption..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-chakra focus:outline-none focus:border-cyan-400"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={snapBusy}
                      onClick={handleCaptureSnapshot}
                      className="flex-1 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-chakra font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      {snapBusy ? 'Developing...' : 'Take Postcard Snapshot'}
                    </button>
                    {snapPreviewUrl && (
                      <button
                        type="button"
                        onClick={() => void downloadDataUrl(snapPreviewUrl, `${partnerName}-${activeLcd.id}`)}
                        className="px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        PNG
                      </button>
                    )}
                  </div>
                  {snapStatus && (
                    <div className="px-3 py-2 rounded-xl bg-slate-950 border border-cyan-500/40 text-xs font-chakra text-cyan-200">
                      {snapStatus}
                    </div>
                  )}
                  {snapPreviewUrl && (
                    <img
                      src={snapPreviewUrl}
                      alt="Latest postcard snapshot"
                      className="w-full rounded-xl border border-slate-700 shadow"
                    />
                  )}
                  {snapshots.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-800">
                      <div className="font-chakra text-xs font-bold text-slate-400">
                        Saved Gallery ({snapshots.length})
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {snapshots.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => void downloadDataUrl(s.dataUrl, s.caption)}
                            className="rounded-lg overflow-hidden border border-slate-800 hover:border-cyan-400 text-left cursor-pointer bg-slate-950"
                            title="Click to download PNG"
                          >
                            <img src={s.dataUrl} alt={s.caption} className="w-full h-24 object-cover" />
                            <div className="px-2 py-1 text-[10px] font-chakra text-slate-300 truncate">
                              {s.dateLabel} · {s.sceneName}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === 'diary' && (
                <div className="space-y-2.5">
                  <div className="text-xs font-chakra text-slate-300">
                    Nightly mood postcards logged automatically from your partner&apos;s adventures.
                  </div>
                  {diaryEntries.length === 0 ? (
                    <div className="p-6 rounded-xl bg-slate-950/60 border border-slate-800 text-center text-xs text-slate-400 font-chakra">
                      No diary entries yet — check back after caring for your partner!
                    </div>
                  ) : (
                    diaryEntries.map((entry) => (
                      <div
                        key={entry.dateKey}
                        className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px] font-chakra">
                          <span className="font-bold text-amber-300">{entry.dateKey}</span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 text-[10px] font-bold">
                            {entry.mood}
                          </span>
                        </div>
                        <p className="font-chakra text-xs sm:text-sm text-slate-100 leading-relaxed">
                          &ldquo;{entry.text}&rdquo;
                        </p>
                        <div className="text-[10px] font-chakra text-slate-400">
                          Scene: {entry.biomeName}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'trophies' && (
                <div className="space-y-3">
                  <div className="text-xs font-chakra text-slate-300">
                    Earned ribbons, medals, and favorite discoveries for <span className="text-white font-bold">{partnerName}</span>.
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      {
                        label: 'Mini-Game Medals',
                        detail: `${miniGameMedalsCount} biome medals earned`,
                        unlocked: miniGameMedalsCount > 0,
                      },
                      {
                        label: 'Gold Crest Master',
                        detail: warpMilestones?.goldCrestUnlocked
                          ? '3+ Mega Warps unlocked!'
                          : `${warpMilestones?.megaWarps ?? 0}/${WARP_MEGA_BADGE_TARGET} Mega Warps`,
                        unlocked: Boolean(warpMilestones?.goldCrestUnlocked),
                      },
                      {
                        label: 'Hot Streak Champ',
                        detail: `${trainingStreakCount} consecutive training days`,
                        unlocked: trainingStreakCount >= 3,
                      },
                      {
                        label: '7-Day Stamp Star',
                        detail: `${stampState.stamps}/7 stamps on current card`,
                        unlocked: stampState.stamps >= 7,
                      },
                      {
                        label: 'Walk-In Rival Champ',
                        detail: `${battleStreak?.rivalWins ?? 0} rival duel wins`,
                        unlocked: (battleStreak?.rivalWins ?? 0) >= 1,
                      },
                      {
                        label: 'Win Streak Contender',
                        detail: `Best ${battleStreak?.bestStreak ?? 0} • ${getWinStreakTitle(battleStreak?.currentStreak ?? 0)}`,
                        unlocked: (battleStreak?.bestStreak ?? 0) >= 3,
                      },
                      {
                        label: 'Favorite Snack Found',
                        detail: discoveredFavFood
                          ? `Loves ${activeFavs.food.toUpperCase()}!`
                          : 'Try feeding different foods',
                        unlocked: discoveredFavFood,
                      },
                      {
                        label: 'Favorite Scene Found',
                        detail: discoveredFavScene
                          ? `Feels at home in ${LCD_THEME_SPECS.find((l) => l.id === activeFavs.sceneId)?.name || activeFavs.sceneId}`
                          : 'Travel scenes to discover it',
                        unlocked: discoveredFavScene,
                      },
                    ].map((r) => (
                      <div
                        key={r.label}
                        className={`rounded-xl border p-2.5 flex items-start gap-2.5 ${
                          r.unlocked
                            ? 'bg-amber-950/25 border-amber-400/55 text-amber-100'
                            : 'bg-slate-950/70 border-slate-800 text-slate-400 opacity-75'
                        }`}
                      >
                        <div
                          className={`p-1.5 rounded-lg border shrink-0 ${
                            r.unlocked
                              ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                              : 'bg-slate-900 border-slate-800 text-slate-500'
                          }`}
                        >
                          {r.unlocked ? <Award className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <div className="font-chakra font-bold text-xs truncate">
                            {r.label}
                          </div>
                          <div className="text-[10.5px] font-chakra text-slate-300 leading-snug">
                            {r.detail}
                          </div>
                        </div>
                      </div>
                    ))}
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
