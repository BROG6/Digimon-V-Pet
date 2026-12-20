import React, { useState, useEffect, useRef } from 'react';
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
} from 'lucide-react';
import { DigimonSpecies, PetState } from '../types/digimon';
import { LCD_THEME_SPECS, getActiveLcdThemeSpec, isLcdThemeUnlocked } from '../utils/legacyAndThemes';
import {
  STEP_MILESTONES,
  StepCounterState,
  StampCardState,
  MoodDiaryEntry,
  SavedSnapshot,
  getTodayKey,
  loadSnapshots,
  saveSnapshot,
} from '../utils/handheldExtras';
import { sound } from '../utils/audio';

export type ExtrasTabId = 'map' | 'steps' | 'stamps' | 'snap' | 'diary';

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
}) => {
  const [tab, setTab] = useState<ExtrasTabId>(initialTab);
  const [motionEnabled, setMotionEnabled] = useState(false);
  const [caption, setCaption] = useState('');
  const [snapshots, setSnapshots] = useState<SavedSnapshot[]>(() => loadSnapshots());
  const [snapPreviewUrl, setSnapPreviewUrl] = useState<string | null>(null);
  const [snapBusy, setSnapBusy] = useState(false);
  const lastShakeRef = useRef<number>(0);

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

  // Mobile shake-to-walk accelerometer listener when toggled on
  useEffect(() => {
    if (!isOpen || !motionEnabled) return;
    const handleMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
      const now = Date.now();
      if (mag > 15 && now - lastShakeRef.current > 360) {
        lastShakeRef.current = now;
        sound.playButton();
        onAddSteps(2);
      }
    };
    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [isOpen, motionEnabled, onAddSteps]);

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

  const toggleMotion = async () => {
    if (motionEnabled) {
      setMotionEnabled(false);
      return;
    }
    try {
      const dme = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
      if (typeof dme?.requestPermission === 'function') {
        const res = await dme.requestPermission();
        if (res !== 'granted') return;
      }
      setMotionEnabled(true);
      sound.playHappy();
    } catch {
      setMotionEnabled(true);
    }
  };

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

      // Draw partner nameplate stamp in lower center of scene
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

      // Bezel outline
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.strokeRect(vx, vy, vw, vh);

      // Postcard text band
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(28, 272, vw, 64);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 16px monospace';
      const label = (caption.trim() || `${partnerName} at ${activeLcd.name}`).slice(0, 38);
      ctx.fillText(label, 42, 300);

      ctx.fillStyle = '#94a3b8';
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

  const downloadDataUrl = (url: string, name: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
  };

  const tabs: { id: ExtrasTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'map', label: 'Map', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'steps', label: 'Steps', icon: <Footprints className="w-3.5 h-3.5" /> },
    { id: 'stamps', label: 'Stamps', icon: <Star className="w-3.5 h-3.5" /> },
    { id: 'snap', label: 'Snap', icon: <Camera className="w-3.5 h-3.5" /> },
    { id: 'diary', label: 'Diary', icon: <BookOpen className="w-3.5 h-3.5" /> },
  ];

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
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <h2 className="font-chakra font-bold text-sm sm:text-base text-white tracking-wide">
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
            <div className="grid grid-cols-5 gap-1 p-2 bg-slate-950/50 border-b border-slate-800">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setTab(t.id);
                  }}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 px-1 rounded-xl font-chakra text-[11px] font-bold transition-colors cursor-pointer ${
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
                      }}
                      className="col-span-2 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 active:scale-95 text-slate-950 font-chakra font-bold text-sm flex items-center justify-center gap-2 shadow cursor-pointer"
                    >
                      <Footprints className="w-4 h-4" />
                      SHAKE / WALK (+5 Steps)
                    </button>
                    <button
                      type="button"
                      onClick={toggleMotion}
                      className={`col-span-2 py-2.5 rounded-xl border font-chakra text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                        motionEnabled
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <Smartphone className="w-4 h-4" />
                      {motionEnabled ? 'Shake Sensor Active' : 'Enable Mobile Shake Sensor'}
                    </button>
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
                </div>
              )}

              {tab === 'snap' && (
                <div className="space-y-3">
                  <div className="text-xs font-chakra text-slate-300">
                    Create a framed postcard of <span className="text-white font-bold">{partnerName}</span> at <span className="text-cyan-300 font-bold">{activeLcd.name}</span>.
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
                        onClick={() => downloadDataUrl(snapPreviewUrl, `${partnerName}-${activeLcd.id}`)}
                        className="px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-chakra font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        PNG
                      </button>
                    )}
                  </div>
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
                            onClick={() => downloadDataUrl(s.dataUrl, s.caption)}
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
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
