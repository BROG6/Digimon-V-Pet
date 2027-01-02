import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Clock, Compass, RotateCcw, Send, X } from 'lucide-react';
import { DigiFarmMissionId, DigimonSpecies, PetState } from '../types/digimon';
import { DIGIMON_DATABASE } from '../data/digidex';
import { DigimonSprite } from './DigimonSprite';
import { PixelGridIcon } from './PixelItemIcons';
import {
  PixelCloud,
  PixelIslandPeaks,
  PixelPalmTree,
  PixelRoomFlowerIcon,
  PixelSun,
} from './PixelFurnitureIcons';
import {
  DIGI_FARM_MISSIONS,
  computeEarlyRecallPreview,
  getAvailableFarmSlots,
  getEligibleFarmPartners,
  getStageYieldMultiplier,
} from '../utils/digiFarm';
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
  onClaimAllExpeditions: () => void;
  onRecallExpedition: (slotIndex: number) => void;
}

// ============================================================================
// HD 16/32-BIT PIXEL FARM PROPS (crisp espresso ink sel-out)
// ============================================================================

const PIXEL_BARN_SPEC = {
  label: 'Digi-Farm Barn',
  palette: {
    k: '#1c110d',
    r: '#dc2626',
    d: '#991b1b',
    h: '#f87171',
    w: '#f8fafc',
    s: '#cbd5e1',
    b: '#b45309',
    t: '#f59e0b',
    g: '#365314',
    n: '#451a03',
  },
  grid: [
    '............kkkkkk............',
    '..........kkhhhhhhkk..........',
    '........kkhhrrrrrrhhkk........',
    '......kkhrrrrrrrrrrrrhkk......',
    '....kkhrrrrrrrrrrrrrrrrhkk....',
    '..kkhrrrrrrrrrrrrrrrrrrrrhkk..',
    '.khrrrrrrrrrrrrrrrrrrrrrrrrhk.',
    'kkddddddddddddddddddddddddddkk',
    '.krrkwwwwwwwwwwwwwwwwwwwwkrrk.',
    '.krrkrrrrrrkbbbbbbkrrrrrrkrrk.',
    '.krrkrrrrrrkbtbbtbkrrrrrrkrrk.',
    '.krrkrrrrrrkbbbbbbkrrrrrrkrrk.',
    '.krrkrrrrrrkwwwwwwkrrrrrrkrrk.',
    '.krrkrrrrrwwwwwwwwwwrrrrrkrrk.',
    '.krrkrrrrwkwwddddwwkrrrrrkrrk.',
    '.krrkrrrrwkwddddddwkrrrrrkrrk.',
    '.krrkrrrrwkwddkkddwkrrrrrkrrk.',
    '.krrkrrrrwkwddnnndwkrrrrrkrrk.',
    '.krrkrrrrwkwddnnndwkrrrrrkrrk.',
    '.krrkrrrrwkwwwwwwwwkrrrrrkrrk.',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
};

const PIXEL_SIGNPOST_SPEC = {
  label: 'Expedition Trail Sign',
  palette: {
    k: '#1c110d',
    l: '#fcd34d',
    m: '#d97706',
    d: '#92400e',
    w: '#78350f',
    s: '#451a03',
    g: '#22c55e',
  },
  grid: [
    '.....kkkkkk........',
    '....kllllllkkkk....',
    '....kllmmmmmmmmkk..',
    '....kmmdddddddddmk.',
    '....kllllllllllkk..',
    '.....kkwwkkwwkk....',
    '.......kwddk.......',
    '....kkkkwddkkkk....',
    '...kmmmmmmmmmmk....',
    '...kddddddddddk....',
    '....kkkkwddkkkk....',
    '.......kwddk.......',
    '.......kwddk.......',
    '.......kwddk.......',
    '......gkwsskg......',
    '.....ggksssskgg....',
  ],
};

const PIXEL_HAY_BALE_SPEC = {
  label: 'Hay Bale',
  palette: {
    k: '#1c110d',
    h: '#fef08a',
    l: '#facc15',
    m: '#eab308',
    d: '#a16207',
    b: '#b45309',
  },
  grid: [
    '..kkkkkkkkkkkk..',
    '.khhhhllhhhhllk.',
    'khhllllmmllllmhk',
    'kllmmbllmmbllmmk',
    'kmmddbmmddbmmddk',
    'kddddbddddbddddk',
    '.kkkkkkkkkkkkkk.',
  ],
};

const PIXEL_AWAY_PACK_SPEC = {
  label: 'Scout Marker',
  palette: {
    k: '#1c110d',
    r: '#ef4444',
    h: '#fca5a5',
    w: '#f8fafc',
    p: '#78350f',
    s: '#451a03',
    g: '#22c55e',
    l: '#86efac',
  },
  grid: [
    '..kkkkkkkkk..',
    '..khhhhhrrk..',
    '..krrrwrrrk..',
    '..krrrrrrrk..',
    '..kkkkkkkkk..',
    '..kppk.......',
    '..kppk.......',
    '..kppk.......',
    '..kppk.......',
    '..kppk.......',
    '.gksskgg.....',
    'ggksskglg....',
  ],
};

const PIXEL_CROP_PLOT_SPEC = {
  label: 'Carrot Patch',
  palette: {
    k: '#1c110d',
    g: '#15803d',
    l: '#4ade80',
    o: '#f97316',
    d: '#57361f',
    s: '#3b2313',
  },
  grid: [
    '...g..l....g..l....g..l...',
    '..glg.g...glg.g...glg.g...',
    '...o.......o.......o......',
    '.kkkkkkkkkkkkkkkkkkkkkkkk.',
    'kddddddddddddddddddddddddk',
    'kssssssssssssssssssssssssk',
    'kddddddddddddddddddddddddk',
    '.kkkkkkkkkkkkkkkkkkkkkkkk.',
  ],
};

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

interface DepartingWalkState {
  speciesId: string;
  missionTitle: string;
  startedAt: number;
}

const SLOT_POSITIONS_2: Array<{ leftPct: number; bottomPct: number }> = [
  { leftPct: 28, bottomPct: 23 },
  { leftPct: 72, bottomPct: 21 },
];

const SLOT_POSITIONS_3: Array<{ leftPct: number; bottomPct: number }> = [
  { leftPct: 18, bottomPct: 23 },
  { leftPct: 50, bottomPct: 26 },
  { leftPct: 82, bottomPct: 21 },
];

export const DigiFarmModal: React.FC<DigiFarmModalProps> = ({
  isOpen,
  onClose,
  pet,
  unlockedSpeciesIds,
  onDispatchExpedition,
  onClaimExpedition,
  onClaimAllExpeditions,
  onRecallExpedition,
}) => {
  const goBack = useModalBack();
  const prefersReducedMotion = useReducedMotion();
  const [now, setNow] = useState<number>(() => Date.now());
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(0);
  const [selectedMissionId, setSelectedMissionId] = useState<DigiFarmMissionId>('forage_run');
  const [stagedPartnerBySlot, setStagedPartnerBySlot] = useState<Record<number, string>>({});
  const [confirmRecallSlot, setConfirmRecallSlot] = useState<number | null>(null);
  const [departingBySlot, setDepartingBySlot] = useState<Record<number, DepartingWalkState>>({});
  const departTimersRef = useRef<Record<number, number>>({});

  useEffect(() => {
    if (!isOpen) {
      Object.values(departTimersRef.current).forEach((t) => window.clearTimeout(t));
      departTimersRef.current = {};
      setDepartingBySlot({});
      return;
    }
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      Object.values(departTimersRef.current).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const tamerRank = useMemo(() => computeTamerRankProgress(pet).rank, [pet]);
  const totalSlots = getAvailableFarmSlots(tamerRank);
  const activeSlots = pet.companionSystems?.farmExpeditions || [];
  const slotPositions = totalSlots >= 3 ? SLOT_POSITIONS_3 : SLOT_POSITIONS_2;

  const eligiblePartners = useMemo(
    () => getEligibleFarmPartners(pet, unlockedSpeciesIds),
    [pet, unlockedSpeciesIds]
  );

  // Ready slots for Claim All
  const readySlots = useMemo(
    () => activeSlots.filter((s) => now >= s.endsAt),
    [activeSlots, now]
  );

  // On open, restore last saved mission & pre-stage idle slots so chosen Digimon stand on the farm
  useEffect(() => {
    if (!isOpen) return;
    const saved = loadSavedFarmSelection();
    const candidateMission = saved?.bySlot?.[String(selectedSlotIndex)]?.missionId || saved?.missionId;
    if (candidateMission && DIGI_FARM_MISSIONS.some((m) => m.id === candidateMission)) {
      setSelectedMissionId(candidateMission as DigiFarmMissionId);
    }

    setStagedPartnerBySlot((prev) => {
      const next = { ...prev };
      const taken = new Set<string>(activeSlots.map((s) => s.speciesId));
      // Keep any still-valid staged selections first
      for (let i = 0; i < totalSlots; i++) {
        const isActive = activeSlots.some((s) => s.slotIndex === i);
        if (isActive) {
          delete next[i];
          continue;
        }
        const cur = next[i];
        if (cur && eligiblePartners.some((p) => p.id === cur) && !taken.has(cur)) {
          taken.add(cur);
        } else {
          delete next[i];
        }
      }
      // Auto-populate any remaining idle slot with saved preference or first free unlocked Digimon
      for (let i = 0; i < totalSlots; i++) {
        if (activeSlots.some((s) => s.slotIndex === i) || next[i]) continue;
        const slotPref = saved?.bySlot?.[String(i)]?.partnerId;
        const globalPref = i === 0 ? saved?.partnerId : undefined;
        const pick =
          (slotPref && eligiblePartners.some((p) => p.id === slotPref) && !taken.has(slotPref)
            ? slotPref
            : undefined) ||
          (globalPref && eligiblePartners.some((p) => p.id === globalPref) && !taken.has(globalPref)
            ? globalPref
            : undefined) ||
          eligiblePartners.find((p) => !taken.has(p.id))?.id;
        if (pick) {
          next[i] = pick;
          taken.add(pick);
        }
      }
      return next;
    });
  }, [isOpen, totalSlots, activeSlots.length, eligiblePartners]);

  // Clamp selected slot index if rank changes
  useEffect(() => {
    if (selectedSlotIndex >= totalSlots) {
      setSelectedSlotIndex(0);
    }
  }, [selectedSlotIndex, totalSlots]);

  const handleSelectSlot = (slotIndex: number) => {
    sound.playButton();
    setSelectedSlotIndex(slotIndex);
    const saved = loadSavedFarmSelection();
    const slotSavedMission = saved?.bySlot?.[String(slotIndex)]?.missionId;
    if (slotSavedMission && DIGI_FARM_MISSIONS.some((m) => m.id === slotSavedMission)) {
      setSelectedMissionId(slotSavedMission as DigiFarmMissionId);
    }
  };

  const handleSelectMission = (missionId: DigiFarmMissionId) => {
    sound.playButton();
    setSelectedMissionId(missionId);
    const partnerId = stagedPartnerBySlot[selectedSlotIndex] || '';
    persistFarmSelection(selectedSlotIndex, missionId, partnerId);
  };

  const handleSelectPartnerForSlot = (partnerId: string) => {
    sound.playButton();
    setStagedPartnerBySlot((prev) => {
      const next = { ...prev };
      // If another idle slot was staging this exact Digimon, swap/clear that duplicate so one partner stands in one spot
      for (const keyStr of Object.keys(next)) {
        const k = Number(keyStr);
        if (k !== selectedSlotIndex && next[k] === partnerId) {
          delete next[k];
        }
      }
      next[selectedSlotIndex] = partnerId;
      return next;
    });
    persistFarmSelection(selectedSlotIndex, selectedMissionId, partnerId);
  };

  const handleSendOff = (slotIndex: number) => {
    const partnerId = stagedPartnerBySlot[slotIndex];
    if (!partnerId) {
      sound.playAlert();
      return;
    }
    const mission =
      DIGI_FARM_MISSIONS.find((m) => m.id === selectedMissionId) || DIGI_FARM_MISSIONS[0];
    sound.playButton();
    persistFarmSelection(slotIndex, mission.id, partnerId);

    // Start the walk-off animation immediately while keeping the sprite visible on the pasture
    setDepartingBySlot((prev) => ({
      ...prev,
      [slotIndex]: {
        speciesId: partnerId,
        missionTitle: mission.title,
        startedAt: Date.now(),
      },
    }));

    // Dispatch state right away so expedition timer begins immediately
    onDispatchExpedition(slotIndex, mission.id, partnerId);

    // Clear staged standing partner for that spot
    setStagedPartnerBySlot((prev) => {
      const next = { ...prev };
      delete next[slotIndex];
      return next;
    });

    if (departTimersRef.current[slotIndex]) {
      window.clearTimeout(departTimersRef.current[slotIndex]);
    }
    const durationMs = prefersReducedMotion ? 160 : 1550;
    departTimersRef.current[slotIndex] = window.setTimeout(() => {
      setDepartingBySlot((prev) => {
        const next = { ...prev };
        delete next[slotIndex];
        return next;
      });
      delete departTimersRef.current[slotIndex];
    }, durationMs);
  };

  const handleClaimSingle = (slotIndex: number) => {
    sound.playVictory();
    onClaimExpedition(slotIndex);
  };

  const handleClaimAll = () => {
    if (readySlots.length === 0) return;
    sound.playVictory();
    onClaimAllExpeditions();
  };

  const selectedActiveSlot = activeSlots.find((s) => s.slotIndex === selectedSlotIndex);
  const selectedDeparting = departingBySlot[selectedSlotIndex];
  const selectedStagedId = stagedPartnerBySlot[selectedSlotIndex];
  const selectedStagedSpecies: DigimonSpecies | undefined = selectedStagedId
    ? DIGIMON_DATABASE[selectedStagedId]
    : undefined;
  const selectedMission =
    DIGI_FARM_MISSIONS.find((m) => m.id === selectedMissionId) || DIGI_FARM_MISSIONS[0];

  // Track which partner IDs are currently staged in OTHER idle slots so buttons clearly indicate it
  const otherStagedIds = useMemo(() => {
    const s = new Set<string>();
    for (const [slotStr, spId] of Object.entries(stagedPartnerBySlot)) {
      if (Number(slotStr) !== selectedSlotIndex && spId) {
        s.add(spId);
      }
    }
    return s;
  }, [stagedPartnerBySlot, selectedSlotIndex]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-2.5 sm:p-4 overflow-y-auto"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            data-dv-accent="emerald" className="dv-modal-card w-full max-w-3xl bg-slate-900 border-2 border-emerald-700/70 rounded-3xl p-3.5 sm:p-5 shadow-2xl relative my-auto max-h-[94vh] overflow-y-auto space-y-4"
          >
            {/* Header with Claim All button */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => goBack(() => {
                    sound.playButton();
                    onClose();
                  })}
                  aria-label="Back"
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                <div className="flex items-center gap-2 text-emerald-300 font-chakra text-xs font-semibold">
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>File Island Pasture</span>
                </div>
                <div className="flex items-baseline gap-3 flex-wrap mt-0.5">
                  <h3 className="font-chakra font-bold text-white text-xl sm:text-2xl leading-tight">
                    Digi-Farm
                  </h3>
                  <span className="text-xs font-chakra text-slate-400 tabular-nums">
                    {activeSlots.length}/{totalSlots} Away
                    <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
                    {pet.companionSystems?.dataShards ?? 0} Shards
                    <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
                    {pet.companionSystems?.totalFarmClaims ?? 0} Returned
                    {tamerRank < 3 ? ' · 3rd spot at Rank 3' : ''}
                  </span>
                </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={readySlots.length === 0}
                  onClick={handleClaimAll}
                  className={`min-h-[40px] px-4 py-2 rounded-xl font-chakra font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
                    readySlots.length > 0
                      ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer shadow-lg shadow-emerald-500/20'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="tabular-nums">
                    {readySlots.length > 0 ? `Claim All (${readySlots.length})` : 'Claim All'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    onClose();
                  }}
                  aria-label="Close Digi-Farm"
                  className="dv-modal-close min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* ============================================================ */}
            {/* LIVING HD PIXEL DIGI-FARM PASTURE AREA                       */}
            {/* ============================================================ */}
            <div
              className="relative w-full h-[270px] sm:h-[310px] rounded-2xl overflow-hidden border-2 border-[#3b2313] shadow-inner select-none"
              style={{
                background:
                  'linear-gradient(180deg, #38bdf8 0%, #60a5fa 0%, #38bdf8 1%, #7dd3fc 34%, #bae6fd 52%, #e0f2fe 57%)',
                imageRendering: 'pixelated',
              }}
            >
              {/* Distant Sky & Sun */}
              <div className="pointer-events-none absolute top-3 right-5 sm:right-8">
                <PixelSun className="w-12 h-12 sm:w-14 sm:h-14" />
              </div>
              <motion.div
                className="pointer-events-none absolute top-4 left-[12%]"
                animate={prefersReducedMotion ? undefined : { x: [0, 22, 0] }}
                transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
              >
                <PixelCloud className="w-16 h-6 sm:w-20 sm:h-7 opacity-95" />
              </motion.div>
              <motion.div
                className="pointer-events-none absolute top-8 left-[52%]"
                animate={prefersReducedMotion ? undefined : { x: [0, -18, 0] }}
                transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
              >
                <PixelCloud className="w-12 h-5 sm:w-16 sm:h-6 opacity-85" />
              </motion.div>

              {/* Horizon Peaks & Palms */}
              <div className="pointer-events-none absolute left-0 right-0 bottom-[44%] flex items-end justify-between px-1 opacity-90">
                <PixelIslandPeaks className="w-36 h-12 sm:w-48 sm:h-16" />
                <PixelIslandPeaks className="w-40 h-14 sm:w-52 sm:h-16 -scale-x-100" />
              </div>
              <div className="pointer-events-none absolute right-[18%] bottom-[43%]">
                <PixelPalmTree className="w-10 h-14 sm:w-12 sm:h-16" />
              </div>

              {/* ======================================================== */}
              {/* HD 16-BIT PIXEL MEADOW, DITHERED TURF, TRAIL & SOIL BANK */}
              {/* ======================================================== */}
              <svg
                aria-hidden="true"
                viewBox="0 0 180 46"
                preserveAspectRatio="none"
                shapeRendering="crispEdges"
                className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[46%]"
              >
                <defs>
                  {/* Seamless crisp 8x8 pixel turf dither */}
                  <pattern id="farmTurfTile" width="8" height="8" patternUnits="userSpaceOnUse">
                    <rect width="8" height="8" fill="#22a54a" />
                    <rect x="0" y="0" width="2" height="1" fill="#34d35e" />
                    <rect x="5" y="1" width="1" height="1" fill="#34d35e" />
                    <rect x="2" y="3" width="2" height="1" fill="#1b8e3f" />
                    <rect x="6" y="4" width="2" height="1" fill="#2fc455" />
                    <rect x="1" y="6" width="1" height="1" fill="#4ade80" />
                    <rect x="4" y="6" width="2" height="1" fill="#187e38" />
                  </pattern>
                  {/* Sunlit upper meadow strip */}
                  <pattern id="farmUpperTurf" width="8" height="6" patternUnits="userSpaceOnUse">
                    <rect width="8" height="6" fill="#34c759" />
                    <rect x="1" y="0" width="2" height="1" fill="#86efac" />
                    <rect x="5" y="1" width="2" height="1" fill="#4ade80" />
                    <rect x="0" y="3" width="2" height="1" fill="#26ad4f" />
                    <rect x="4" y="4" width="3" height="1" fill="#26ad4f" />
                  </pattern>
                  {/* Warm sandy pixel dirt trail tile */}
                  <pattern id="farmDirtTile" width="10" height="6" patternUnits="userSpaceOnUse">
                    <rect width="10" height="6" fill="#d9b273" />
                    <rect x="1" y="1" width="2" height="1" fill="#e9cb93" />
                    <rect x="6" y="0" width="2" height="1" fill="#e6c486" />
                    <rect x="4" y="3" width="2" height="1" fill="#c29557" />
                    <rect x="8" y="4" width="2" height="1" fill="#b8894c" />
                    <rect x="0" y="4" width="1" height="1" fill="#c99c5e" />
                  </pattern>
                  {/* Foreground soil cliff strata */}
                  <pattern id="farmSoilTile" width="12" height="8" patternUnits="userSpaceOnUse">
                    <rect width="12" height="8" fill="#6d4323" />
                    <rect x="0" y="0" width="12" height="1" fill="#4a2c15" />
                    <rect x="2" y="2" width="2" height="1" fill="#855530" />
                    <rect x="8" y="3" width="2" height="1" fill="#59351b" />
                    <rect x="4" y="5" width="3" height="1" fill="#59351b" />
                    <rect x="1" y="6" width="1" height="1" fill="#9a6840" />
                    <rect x="10" y="6" width="1" height="1" fill="#855530" />
                  </pattern>
                </defs>

                {/* Horizon grass outline + sunlit hill lip */}
                <rect x="0" y="0" width="180" height="1" fill="#1c3f1d" />
                <rect x="0" y="1" width="180" height="6" fill="url(#farmUpperTurf)" />
                {/* Main dithered meadow field */}
                <rect x="0" y="7" width="180" height="33" fill="url(#farmTurfTile)" />
                {/* Soft sunlit patch under upper pasture */}
                <rect x="0" y="7" width="180" height="2" fill="#4ade80" opacity="0.4" />
                {/* Shadow band tucked behind the fence & barn */}
                <rect x="0" y="3" width="142" height="2" fill="#14532d" opacity="0.35" />

                {/* Hand-placed pixel grass tufts across the meadow */}
                {[
                  [6, 11], [19, 16], [34, 10], [49, 18], [64, 12], [78, 17],
                  [94, 11], [108, 16], [126, 12], [140, 17], [156, 13], [169, 10],
                  [11, 29], [27, 36], [54, 37], [86, 36], [118, 37], [148, 36],
                ].map(([gx, gy], idx) => (
                  <g key={`tuft-${idx}`}>
                    <rect x={gx} y={gy} width="1" height="2" fill="#14532d" />
                    <rect x={gx + 1} y={gy - 1} width="1" height="3" fill="#4ade80" />
                    <rect x={gx + 2} y={gy} width="1" height="2" fill="#166534" />
                  </g>
                ))}

                {/* Stepping-stone dirt spur from barn doorway to main trail */}
                <rect x="13" y="12" width="11" height="12" fill="#c9a265" />
                <rect x="14" y="13" width="9" height="10" fill="url(#farmDirtTile)" />
                <rect x="15" y="15" width="3" height="2" fill="#cbd5e1" />
                <rect x="15" y="15" width="2" height="1" fill="#f1f5f9" />
                <rect x="19" y="19" width="3" height="2" fill="#94a3b8" />
                <rect x="19" y="19" width="2" height="1" fill="#e2e8f0" />

                {/* Stepped pixel dirt expedition trail exiting right past the gate */}
                <rect x="20" y="22" width="160" height="13" fill="#6b4423" />
                <rect x="18" y="23" width="162" height="11" fill="#8f6234" />
                <rect x="20" y="24" width="160" height="9" fill="url(#farmDirtTile)" />
                {/* Worn bright center track */}
                <rect x="24" y="27" width="156" height="3" fill="#e8cb96" opacity="0.55" />
                {/* Scalloped overhanging grass lip along top & bottom of trail */}
                {[22, 34, 48, 63, 79, 95, 112, 128, 144, 160, 173].map((px, i) => (
                  <g key={`lip-${i}`}>
                    <rect x={px} y="22" width="5" height="2" fill="#15803d" />
                    <rect x={px + 1} y="22" width="3" height="1" fill="#4ade80" />
                    <rect x={px + 3} y="33" width="4" height="2" fill="#166534" />
                    <rect x={px + 4} y="34" width="2" height="1" fill="#14532d" />
                  </g>
                ))}
                {/* Scattered pixel pebbles & trail stepping stones */}
                {[
                  [31, 26], [46, 30], [67, 25], [88, 30], [107, 26], [132, 31],
                  [152, 27], [168, 30],
                ].map(([px, py], i) => (
                  <g key={`stone-${i}`}>
                    <rect x={px} y={py} width="3" height="2" fill="#64748b" />
                    <rect x={px} y={py} width="2" height="1" fill="#e2e8f0" />
                  </g>
                ))}

                {/* Deep meadow foreground shadow lip + stepped pixel soil cutaway */}
                <rect x="0" y="39" width="180" height="1" fill="#14532d" />
                <rect x="0" y="40" width="180" height="1" fill="#1c110d" />
                <rect x="0" y="41" width="180" height="5" fill="url(#farmSoilTile)" />
                {/* Hanging grass blades over soil edge */}
                {Array.from({ length: 22 }).map((_, i) => {
                  const hx = i * 8 + (i % 2) * 2;
                  const hh = i % 3 === 0 ? 3 : 2;
                  return (
                    <g key={`hang-${i}`}>
                      <rect x={hx} y="39" width="4" height="1" fill="#22c55e" />
                      <rect x={hx + 1} y="40" width="2" height={hh} fill="#15803d" />
                      <rect x={hx + 1} y="40" width="1" height={Math.max(1, hh - 1)} fill="#4ade80" />
                    </g>
                  );
                })}
              </svg>

              {/* ======================================================== */}
              {/* HD 16-BIT WOODEN SPLIT-RAIL FENCE + OPEN TRAIL GATE      */}
              {/* ======================================================== */}
              <svg
                aria-hidden="true"
                viewBox="0 0 180 18"
                preserveAspectRatio="none"
                shapeRendering="crispEdges"
                className="pointer-events-none absolute left-0 right-0 bottom-[40%] w-full h-[26px] sm:h-[30px] z-[1]"
              >
                {/* Ground contact shadow under fence */}
                <rect x="0" y="16" width="144" height="2" fill="#14532d" opacity="0.45" />

                {/* Upper & lower split-rails across the pasture (stopping cleanly at the gate x=142) */}
                <g>
                  {/* Top rail */}
                  <rect x="0" y="5" width="142" height="4" fill="#1c110d" />
                  <rect x="0" y="6" width="142" height="1" fill="#fcd34d" />
                  <rect x="0" y="7" width="142" height="1" fill="#b45309" />
                  {/* Rail bark grain seams */}
                  {[16, 44, 72, 100, 128].map((rx) => (
                    <rect key={`rg1-${rx}`} x={rx} y="7" width="6" height="1" fill="#78350f" />
                  ))}
                  {/* Bottom rail */}
                  <rect x="0" y="11" width="142" height="3" fill="#1c110d" />
                  <rect x="0" y="12" width="142" height="1" fill="#d97706" />
                  {[24, 58, 88, 118].map((rx) => (
                    <rect key={`rg2-${rx}`} x={rx} y="12" width="5" height="1" fill="#78350f" />
                  ))}
                </g>

                {/* Handcrafted oak fence posts with beveled caps, nail heads, & grass tufts */}
                {[6, 26, 46, 66, 86, 106, 126].map((px) => (
                  <g key={`post-${px}`}>
                    {/* Post ink outline */}
                    <rect x={px} y="2" width="6" height="15" fill="#1c110d" />
                    {/* Sunlit cap */}
                    <rect x={px + 1} y="3" width="4" height="1" fill="#fde68a" />
                    {/* Left sunlit cedar face & right shadow */}
                    <rect x={px + 1} y="4" width="2" height="12" fill="#d97706" />
                    <rect x={px + 3} y="4" width="2" height="12" fill="#92400e" />
                    {/* Iron nail heads */}
                    <rect x={px + 2} y="6" width="1" height="1" fill="#e2e8f0" />
                    <rect x={px + 2} y="12" width="1" height="1" fill="#94a3b8" />
                    {/* Base grass tuft */}
                    <rect x={px - 1} y="15" width="2" height="2" fill="#15803d" />
                    <rect x={px + 5} y="15" width="2" height="2" fill="#166534" />
                    <rect x={px} y="14" width="1" height="1" fill="#4ade80" />
                  </g>
                ))}

                {/* Tall chunky Gatepost marking the open Expedition Trail exit */}
                <g>
                  <rect x="140" y="0" width="8" height="17" fill="#1c110d" />
                  <rect x="141" y="1" width="6" height="1" fill="#fef08a" />
                  <rect x="141" y="2" width="3" height="14" fill="#d97706" />
                  <rect x="144" y="2" width="3" height="14" fill="#78350f" />
                  {/* Iron bracket strap */}
                  <rect x="141" y="6" width="6" height="1" fill="#475569" />
                  <rect x="141" y="12" width="6" height="1" fill="#475569" />
                  {/* Warm little brass lantern cap on gatepost */}
                  <rect x="142" y="1" width="4" height="2" fill="#fbbf24" opacity="0.35" />
                  <rect x="139" y="15" width="3" height="2" fill="#15803d" />
                  <rect x="147" y="15" width="3" height="2" fill="#14532d" />
                </g>
                {/* Far right closing corner post beyond trail sign */}
                <g>
                  <rect x="172" y="2" width="6" height="15" fill="#1c110d" />
                  <rect x="173" y="3" width="4" height="1" fill="#fde68a" />
                  <rect x="173" y="4" width="2" height="12" fill="#d97706" />
                  <rect x="175" y="4" width="2" height="12" fill="#78350f" />
                  <rect x="171" y="15" width="2" height="2" fill="#15803d" />
                </g>
              </svg>

              {/* Barn + Crop Patch + Hay Bale */}
              <div className="pointer-events-none absolute left-2 sm:left-4 bottom-[40%] z-[2]">
                <PixelGridIcon
                  grid={PIXEL_BARN_SPEC.grid}
                  palette={PIXEL_BARN_SPEC.palette}
                  size={84}
                  className="w-20 h-14 sm:w-28 sm:h-20"
                  label={PIXEL_BARN_SPEC.label}
                />
              </div>
              <div className="pointer-events-none absolute left-[24%] sm:left-[23%] bottom-[40%] z-[2] opacity-95">
                <PixelGridIcon
                  grid={PIXEL_CROP_PLOT_SPEC.grid}
                  palette={PIXEL_CROP_PLOT_SPEC.palette}
                  size={70}
                  className="w-16 h-6 sm:w-20 sm:h-7"
                  label={PIXEL_CROP_PLOT_SPEC.label}
                />
              </div>
              <div className="pointer-events-none absolute left-3 bottom-[20%] z-[3]">
                <PixelGridIcon
                  grid={PIXEL_HAY_BALE_SPEC.grid}
                  palette={PIXEL_HAY_BALE_SPEC.palette}
                  size={44}
                  className="w-10 h-5 sm:w-12 sm:h-6"
                  label={PIXEL_HAY_BALE_SPEC.label}
                />
              </div>

              {/* Scatter tiny pixel flowers on the grass */}
              <div className="pointer-events-none absolute left-[16%] bottom-[34%] z-[2]">
                <PixelRoomFlowerIcon className="w-4 h-4" />
              </div>
              <div className="pointer-events-none absolute left-[48%] bottom-[36%] z-[2]">
                <PixelRoomFlowerIcon className="w-3.5 h-3.5" />
              </div>
              <div className="pointer-events-none absolute right-[24%] bottom-[35%] z-[2]">
                <PixelRoomFlowerIcon className="w-4 h-4" />
              </div>

              {/* Right-Side Expedition Trail Signpost */}
              <div className="pointer-events-none absolute right-2 sm:right-4 bottom-[22%] z-[4] flex flex-col items-center">
                <span className="font-pixel text-[7px] text-amber-100 bg-[#5c3a21]/95 border border-[#1c110d] px-1.5 py-0.5 rounded mb-0.5 shadow">
                  TRAIL →
                </span>
                <PixelGridIcon
                  grid={PIXEL_SIGNPOST_SPEC.grid}
                  palette={PIXEL_SIGNPOST_SPEC.palette}
                  size={48}
                  className="w-11 h-11 sm:w-12 sm:h-12"
                  label={PIXEL_SIGNPOST_SPEC.label}
                />
              </div>

              {/* ======================================================== */}
              {/* INTERACTIVE DIGIMON STANDING SPOTS ON THE FARM           */}
              {/* ======================================================== */}
              {Array.from({ length: totalSlots }).map((_, slotIndex) => {
                const pos = slotPositions[slotIndex] || { leftPct: 35, bottomPct: 22 };
                const activeSlot = activeSlots.find((s) => s.slotIndex === slotIndex);
                const departing = departingBySlot[slotIndex];
                const isSelected = selectedSlotIndex === slotIndex;

                // Case 1: Currently walking off screen!
                if (departing) {
                  const walkSp = DIGIMON_DATABASE[departing.speciesId];
                  return (
                    <motion.div
                      key={`departing-${slotIndex}-${departing.startedAt}`}
                      initial={{ x: 0, opacity: 1 }}
                      animate={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { x: 680, opacity: [1, 1, 1, 0.25] }
                      }
                      transition={{
                        duration: prefersReducedMotion ? 0.16 : 1.5,
                        ease: 'easeIn',
                      }}
                      className="absolute z-20 flex flex-col items-center pointer-events-none"
                      style={{
                        left: `${pos.leftPct}%`,
                        bottom: `${pos.bottomPct}%`,
                        transform: 'translateX(-50%)',
                      }}
                    >
                      <div className="mb-1 px-2 py-0.5 rounded-lg bg-slate-950/90 border border-amber-300/70 font-pixel text-[7px] text-amber-200 whitespace-nowrap shadow">
                        Off to {departing.missionTitle}!
                      </div>
                      <div className="relative">
                        {walkSp && (
                          <DigimonSprite
                            species={walkSp}
                            action="walk"
                            facing="right"
                            scale={0.9}
                            showMoodIndicator={false}
                          />
                        )}
                        {/* Trail dust puffs */}
                        {!prefersReducedMotion && (
                          <motion.span
                            aria-hidden="true"
                            initial={{ opacity: 0.9, scale: 0.5, x: -12 }}
                            animate={{ opacity: 0, scale: 1.5, x: -34 }}
                            transition={{ duration: 0.55, repeat: 2 }}
                            className="absolute bottom-1 -left-2 w-4 h-4 rounded-full bg-amber-100/80"
                          />
                        )}
                      </div>
                    </motion.div>
                  );
                }

                // Case 2: Out on expedition (away) or Ready to claim (returned!)
                if (activeSlot) {
                  const partnerSp = DIGIMON_DATABASE[activeSlot.speciesId];
                  const mission =
                    DIGI_FARM_MISSIONS.find((m) => m.id === activeSlot.missionId) ||
                    DIGI_FARM_MISSIONS[0];
                  const remainingMs = Math.max(0, activeSlot.endsAt - now);
                  const ready = remainingMs === 0;
                  const progressPct = Math.min(
                    100,
                    Math.max(0, ((now - activeSlot.startedAt) / Math.max(1, activeSlot.durationMs)) * 100)
                  );

                  if (ready) {
                    return (
                      <button
                        key={`farm-spot-${slotIndex}`}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            handleClaimSingle(slotIndex);
                          } else {
                            handleSelectSlot(slotIndex);
                          }
                        }}
                        style={{
                          left: `${pos.leftPct}%`,
                          bottom: `${pos.bottomPct}%`,
                          transform: 'translateX(-50%)',
                        }}
                        className="absolute z-10 flex flex-col items-center cursor-pointer group focus-visible:outline-none"
                        title={`Claim ${partnerSp?.name || 'Partner'}'s rewards`}
                      >
                        <motion.span
                          animate={prefersReducedMotion ? undefined : { y: [0, -4, 0] }}
                          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                          className="mb-0.5 px-2 py-0.5 rounded-lg bg-emerald-400 text-slate-950 border border-[#1c110d] font-pixel text-[7px] font-bold shadow whitespace-nowrap"
                        >
                          READY!
                        </motion.span>
                        <div className="relative flex items-end justify-center">
                          <div
                            className={`absolute -bottom-1 w-14 h-4 rounded-full ${
                              isSelected ? 'bg-emerald-300/70' : 'bg-black/30'
                            } blur-[1px] transition-colors`}
                          />
                          {partnerSp && (
                            <DigimonSprite
                              species={partnerSp}
                              action="happy"
                              facing="right"
                              scale={0.92}
                              showMoodIndicator={false}
                            />
                          )}
                        </div>
                        <span
                          className={`mt-1 px-1.5 py-0.5 rounded bg-slate-950/85 font-chakra font-bold text-[10px] leading-none whitespace-nowrap border ${
                            isSelected ? 'border-emerald-300 text-emerald-200' : 'border-slate-700 text-white'
                          }`}
                        >
                          {partnerSp?.name || activeSlot.speciesId}
                        </span>
                      </button>
                    );
                  }

                  // Away on patrol: charming trail marker post
                  return (
                    <button
                      key={`farm-spot-${slotIndex}`}
                      type="button"
                      onClick={() => handleSelectSlot(slotIndex)}
                      style={{
                        left: `${pos.leftPct}%`,
                        bottom: `${pos.bottomPct}%`,
                        transform: 'translateX(-50%)',
                      }}
                      className="absolute z-10 flex flex-col items-center cursor-pointer group focus-visible:outline-none"
                      title={`${partnerSp?.name || 'Partner'} is away on ${mission.title}`}
                    >
                      <span className="mb-0.5 px-1.5 py-0.5 rounded bg-slate-950/85 border border-cyan-400/50 font-pixel text-[7px] text-cyan-200 whitespace-nowrap tabular-nums">
                        {formatCountdown(remainingMs)}
                      </span>
                      <div className="relative flex flex-col items-center">
                        <div
                          className={`absolute -bottom-1 w-10 h-2.5 rounded-full ${
                            isSelected ? 'bg-cyan-300/55' : 'bg-black/30'
                          }`}
                        />
                        <PixelGridIcon
                          grid={PIXEL_AWAY_PACK_SPEC.grid}
                          palette={PIXEL_AWAY_PACK_SPEC.palette}
                          size={38}
                          className="w-9 h-9 opacity-95 group-hover:scale-105 transition-transform"
                          label="Scout away marker"
                        />
                      </div>
                      <div className="w-16 h-1.5 bg-slate-950/90 border border-slate-700 rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full bg-cyan-400 transition-[width] duration-500"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span
                        className={`mt-1 px-1.5 py-0.5 rounded bg-slate-950/90 font-chakra font-bold text-[10px] leading-none max-w-[92px] truncate border ${
                          isSelected ? 'border-cyan-300 text-cyan-200' : 'border-cyan-500/45 text-slate-200'
                        }`}
                      >
                        {partnerSp?.name || activeSlot.speciesId}
                      </span>
                    </button>
                  );
                }

                // Case 3: Idle spot — show the selected Digimon STANDING right on the grass!
                const stagedId = stagedPartnerBySlot[slotIndex];
                const stagedSp = stagedId ? DIGIMON_DATABASE[stagedId] : undefined;

                return (
                  <button
                    key={`farm-spot-${slotIndex}`}
                    type="button"
                    onClick={() => handleSelectSlot(slotIndex)}
                    style={{
                      left: `${pos.leftPct}%`,
                      bottom: `${pos.bottomPct}%`,
                      transform: 'translateX(-50%)',
                    }}
                    className="absolute z-10 flex flex-col items-center cursor-pointer group focus-visible:outline-none"
                    title={stagedSp ? `${stagedSp.name} (Spot ${slotIndex + 1})` : `Spot ${slotIndex + 1} (Empty)`}
                  >
                    <div className="relative flex items-end justify-center min-w-[64px] min-h-[58px]">
                      <div
                        className={`absolute -bottom-1 rounded-full transition-all ${
                          isSelected
                            ? 'w-16 h-4 bg-emerald-300/65 ring-2 ring-emerald-200/80'
                            : 'w-12 h-3 bg-black/30 group-hover:bg-emerald-200/40'
                        }`}
                      />
                      {stagedSp ? (
                        <motion.div
                          animate={prefersReducedMotion ? undefined : { y: [0, -2, 0] }}
                          transition={{
                            duration: 2.2 + slotIndex * 0.4,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                        >
                          <DigimonSprite
                            species={stagedSp}
                            action="idle"
                            facing={slotIndex === 0 ? 'right' : 'left'}
                            scale={0.9}
                            showMoodIndicator={false}
                          />
                        </motion.div>
                      ) : (
                        <span className="mb-2 px-2 py-1 rounded-lg bg-slate-950/70 border border-dashed border-emerald-300/70 font-pixel text-[7px] text-emerald-200 whitespace-nowrap">
                          + PICK
                        </span>
                      )}
                    </div>
                    <span
                      className={`mt-1 px-1.5 py-0.5 rounded bg-slate-950/85 font-chakra font-bold text-[10px] leading-none whitespace-nowrap border ${
                        isSelected
                          ? 'border-emerald-300 text-emerald-200'
                          : 'border-slate-700 text-white'
                      }`}
                    >
                      {stagedSp ? stagedSp.name : `Spot ${slotIndex + 1}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Spot Selector Tabs (non-scrolling grid so every name is immediately readable) */}
            <div
              className={`grid gap-1.5 ${totalSlots >= 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
            >
              {Array.from({ length: totalSlots }).map((_, idx) => {
                const slot = activeSlots.find((s) => s.slotIndex === idx);
                const isSelected = selectedSlotIndex === idx;
                const spName = slot
                  ? DIGIMON_DATABASE[slot.speciesId]?.name || slot.speciesId
                  : stagedPartnerBySlot[idx]
                  ? DIGIMON_DATABASE[stagedPartnerBySlot[idx]]?.name || 'Ready'
                  : 'Empty';
                const isReady = slot ? now >= slot.endsAt : false;
                const statusLabel = isReady ? 'Ready' : slot ? 'Away' : 'Idle';
                return (
                  <button
                    key={`spot-tab-${idx}`}
                    type="button"
                    onClick={() => {
                      setConfirmRecallSlot(null);
                      handleSelectSlot(idx);
                    }}
                    className={`min-h-[48px] px-2 py-1.5 rounded-xl border text-left flex flex-col justify-center gap-0.5 min-w-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      isSelected
                        ? isReady
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                          : 'bg-slate-800 border-emerald-400/80 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] font-chakra leading-none">
                      <span className="text-slate-400 font-semibold">Spot {idx + 1}</span>
                      <span
                        className={`font-bold ${
                          isReady
                            ? 'text-emerald-300'
                            : slot
                            ? 'text-cyan-300'
                            : 'text-slate-500'
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-chakra font-bold leading-tight truncate w-full ${
                        isReady ? 'text-emerald-200' : isSelected ? 'text-white' : 'text-slate-200'
                      }`}
                    >
                      {spName}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* ============================================================ */}
            {/* CONTEXTUAL DOCK FOR THE SELECTED FARM SPOT                   */}
            {/* ============================================================ */}
            {selectedDeparting ? (
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/40 flex items-center justify-between gap-3">
                <div className="font-chakra text-sm text-emerald-200">
                  <strong>{DIGIMON_DATABASE[selectedDeparting.speciesId]?.name || 'Partner'}</strong> is heading down the trail to{' '}
                  <strong>{selectedDeparting.missionTitle}</strong>…
                </div>
              </div>
            ) : selectedActiveSlot ? (
              (() => {
                const partnerSp = DIGIMON_DATABASE[selectedActiveSlot.speciesId];
                const mission =
                  DIGI_FARM_MISSIONS.find((m) => m.id === selectedActiveSlot.missionId) ||
                  DIGI_FARM_MISSIONS[0];
                const remainingMs = Math.max(0, selectedActiveSlot.endsAt - now);
                const ready = remainingMs === 0;
                const progressPct = Math.min(
                  100,
                  Math.max(
                    0,
                    ((now - selectedActiveSlot.startedAt) /
                      Math.max(1, selectedActiveSlot.durationMs)) *
                      100
                  )
                );

                return (
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className={`text-xs font-chakra font-bold ${mission.accentClass}`}>
                          {mission.title}
                        </div>
                        <h4 className="font-chakra font-bold text-white text-base">
                          {partnerSp?.name || selectedActiveSlot.speciesId}{' '}
                          <span className="text-xs font-normal text-slate-400 tabular-nums">
                            {partnerSp
                              ? `· ${partnerSp.stage} · ${getStageYieldMultiplier(partnerSp.stage)}x yield`
                              : ''}
                          </span>
                        </h4>
                      </div>

                      {ready ? (
                        <button
                          type="button"
                          onClick={() => handleClaimSingle(selectedSlotIndex)}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-chakra font-bold text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Claim Rewards</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playButton();
                            setConfirmRecallSlot((cur) =>
                              cur === selectedSlotIndex ? null : selectedSlotIndex
                            );
                          }}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-rose-950/75 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-200 font-chakra font-semibold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Recall Early</span>
                        </button>
                      )}
                    </div>

                    {!ready && confirmRecallSlot === selectedSlotIndex && (() => {
                      const preview = computeEarlyRecallPreview(selectedActiveSlot, now);
                      return (
                        <div className="p-3 rounded-xl bg-rose-950/45 border border-rose-500/50 space-y-2.5">
                          <div className="space-y-1 font-chakra">
                            <div className="text-xs font-bold text-rose-200">
                              Recall {partnerSp?.name || 'partner'} early?
                            </div>
                            <p className="text-[11px] text-rose-100/85 leading-relaxed">
                              Ending this expedition early forfeits ~{preview.forfeitedPct}% of progress, plus all bonus Cores, Disks, Food, and Scrolls. You will only salvage:{' '}
                              <strong className="text-amber-200">{preview.summaryText}</strong>.
                            </p>
                          </div>
                          <div className="flex items-center gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                sound.playButton();
                                setConfirmRecallSlot(null);
                              }}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-chakra font-semibold text-xs cursor-pointer"
                            >
                              Keep Exploring
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                sound.playAlert();
                                setConfirmRecallSlot(null);
                                onRecallExpedition(selectedSlotIndex);
                              }}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-chakra font-bold text-xs cursor-pointer"
                            >
                              Confirm Recall
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="space-y-1.5 tabular-nums font-chakra">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={
                            ready
                              ? 'text-emerald-300 font-bold flex items-center gap-1.5'
                              : 'text-slate-300 flex items-center gap-1.5'
                          }
                        >
                          {ready ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              <span>Returned safely — rewards ready to collect</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-4 h-4 text-cyan-400" />
                              <span>{formatCountdown(remainingMs)} remaining</span>
                            </>
                          )}
                        </span>
                        <span className="text-slate-400">{Math.round(progressPct)}%</span>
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

                    <p className="text-xs font-chakra text-slate-400">{mission.lootPreview}</p>
                  </div>
                );
              })()
            ) : (
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                {/* Pick which Digimon stands in this pasture spot */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-chakra">
                    <span className="font-bold text-slate-200">
                      Standing in Spot {selectedSlotIndex + 1}
                    </span>
                    <span className="text-slate-400">
                      Pick a Digimon to place it on the farm
                    </span>
                  </div>

                  {eligiblePartners.length === 0 ? (
                    <p className="text-xs font-chakra text-slate-400 py-1">
                      Unlock more Digimon in your Digidex to place partners on the farm and send expeditions.
                    </p>
                  ) : (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {eligiblePartners.map((sp) => {
                        const active = selectedStagedId === sp.id;
                        const inOtherSpot = otherStagedIds.has(sp.id);
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => handleSelectPartnerForSlot(sp.id)}
                            className={`min-h-[48px] px-2.5 py-1.5 rounded-xl border text-left flex items-center gap-2 shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                              active
                                ? 'bg-emerald-950/70 border-emerald-400 text-white'
                                : 'bg-slate-900/90 border-slate-800 hover:border-slate-600 text-slate-300'
                            }`}
                          >
                            <div className="w-9 h-9 rounded-lg bg-slate-950 flex items-center justify-center shrink-0 overflow-hidden">
                              <DigimonSprite
                                species={sp}
                                action="idle"
                                facing="right"
                                scale={0.44}
                                showMoodIndicator={false}
                              />
                            </div>
                            <div className="min-w-0 pr-1">
                              <div className="font-chakra font-bold text-xs whitespace-nowrap">
                                {sp.name}
                              </div>
                              <div className="text-[11px] font-chakra text-emerald-300/90 tabular-nums whitespace-nowrap">
                                {sp.stage} · {getStageYieldMultiplier(sp.stage)}x
                                {inOtherSpot ? ' · Moved' : ''}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Pick Expedition Route */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {DIGI_FARM_MISSIONS.map((m) => {
                    const active = selectedMissionId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSelectMission(m.id)}
                        className={`min-h-[54px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                          active
                            ? `bg-slate-800 ${m.borderClass}`
                            : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className={`font-chakra font-bold text-xs leading-tight ${active ? m.accentClass : 'text-white'}`}>
                          {m.title}
                        </div>
                        <div className="text-[11px] font-chakra text-slate-400 tabular-nums">
                          {m.durationLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Loot preview + Send Off */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="text-xs font-chakra text-slate-300 leading-snug">
                    <span className="font-semibold text-white">{selectedMission.title}:</span>{' '}
                    {selectedMission.lootPreview}
                  </div>
                  <button
                    type="button"
                    disabled={!selectedStagedSpecies}
                    onClick={() => handleSendOff(selectedSlotIndex)}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-45 text-slate-950 font-chakra font-bold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <span>
                      {selectedStagedSpecies
                        ? `Send ${selectedStagedSpecies.name}`
                        : 'Pick a Digimon'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
