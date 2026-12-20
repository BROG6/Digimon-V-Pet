import type { JukeboxTrackId } from '../types/digimon';

export type SeasonalOverlayMode = 'auto' | 'none' | 'spring' | 'summer' | 'autumn' | 'winter';

export interface HandheldScreenPrefs {
  lcdGrid: boolean;
  warmBacklight: boolean;
  clockMode: boolean;
  seasonalOverlay: SeasonalOverlayMode;
}

export interface StepCounterState {
  dateKey: string;
  steps: number;
  totalSteps: number;
  claimedMilestones: number[];
}

export interface StampCardState {
  stamps: number; // 0..7
  lastClaimDateKey: string;
}

export interface MoodDiaryEntry {
  dateKey: string;
  speciesName: string;
  biomeName: string;
  text: string;
  mood: string;
}

export interface TrainingStreakState {
  count: number;
  lastDateKey: string;
}

export interface SavedSnapshot {
  id: string;
  dateLabel: string;
  speciesName: string;
  sceneName: string;
  caption: string;
  dataUrl: string;
}

const KEY_SCREEN_PREFS = 'digipet_screen_prefs_v1';
const KEY_STEPS = 'digipet_step_counter_v1';
const KEY_STAMPS = 'digipet_daily_stamps_v1';
const KEY_TRAVEL_LOG = 'digipet_travel_log_v1';
const KEY_DIARY = 'digipet_mood_diary_v1';
const KEY_TRAIN_STREAK = 'digipet_training_streak_v1';
const KEY_SCENE_JUKEBOX = 'digipet_scene_jukebox_v1';
const KEY_SNAPSHOTS = 'digipet_snapshots_v1';

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getActiveSeason(mode: SeasonalOverlayMode): 'none' | 'spring' | 'summer' | 'autumn' | 'winter' {
  if (mode !== 'auto') return mode;
  const m = new Date().getMonth(); // 0..11
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

export function loadScreenPrefs(): HandheldScreenPrefs {
  try {
    const raw = localStorage.getItem(KEY_SCREEN_PREFS);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        lcdGrid: Boolean(p.lcdGrid),
        warmBacklight: Boolean(p.warmBacklight),
        clockMode: Boolean(p.clockMode),
        seasonalOverlay:
          p.seasonalOverlay === 'none' ||
          p.seasonalOverlay === 'spring' ||
          p.seasonalOverlay === 'summer' ||
          p.seasonalOverlay === 'autumn' ||
          p.seasonalOverlay === 'winter'
            ? p.seasonalOverlay
            : 'auto',
      };
    }
  } catch {}
  return { lcdGrid: false, warmBacklight: false, clockMode: false, seasonalOverlay: 'auto' };
}

export function saveScreenPrefs(prefs: HandheldScreenPrefs): void {
  try {
    localStorage.setItem(KEY_SCREEN_PREFS, JSON.stringify(prefs));
  } catch {}
}

export const STEP_MILESTONES = [
  { steps: 25, bits: 30, bond: 4, label: 'Trail Warmup' },
  { steps: 75, bits: 65, bond: 8, label: 'Island Hike' },
  { steps: 150, bits: 120, bond: 15, label: 'Summit Trek' },
  { steps: 250, bits: 220, bond: 25, label: 'Digital Explorer' },
];

export function loadStepState(): StepCounterState {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(KEY_STEPS);
    if (raw) {
      const p = JSON.parse(raw) as Partial<StepCounterState>;
      if (p.dateKey === today) {
        return {
          dateKey: today,
          steps: Math.max(0, Number(p.steps) || 0),
          totalSteps: Math.max(0, Number(p.totalSteps) || 0),
          claimedMilestones: Array.isArray(p.claimedMilestones) ? p.claimedMilestones : [],
        };
      }
      return {
        dateKey: today,
        steps: 0,
        totalSteps: Math.max(0, Number(p.totalSteps) || 0),
        claimedMilestones: [],
      };
    }
  } catch {}
  return { dateKey: today, steps: 0, totalSteps: 0, claimedMilestones: [] };
}

export function addSteps(delta: number): {
  next: StepCounterState;
  unlockedMilestone?: (typeof STEP_MILESTONES)[number];
} {
  const cur = loadStepState();
  const nextSteps = cur.steps + Math.max(1, delta);
  const nextTotal = cur.totalSteps + Math.max(1, delta);
  let unlockedMilestone: (typeof STEP_MILESTONES)[number] | undefined;
  const claimed = [...cur.claimedMilestones];
  for (const m of STEP_MILESTONES) {
    if (nextSteps >= m.steps && !claimed.includes(m.steps)) {
      claimed.push(m.steps);
      unlockedMilestone = m;
      break;
    }
  }
  const next: StepCounterState = {
    dateKey: cur.dateKey,
    steps: nextSteps,
    totalSteps: nextTotal,
    claimedMilestones: claimed,
  };
  try {
    localStorage.setItem(KEY_STEPS, JSON.stringify(next));
  } catch {}
  return { next, unlockedMilestone };
}

export function loadStampState(): StampCardState {
  try {
    const raw = localStorage.getItem(KEY_STAMPS);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        stamps: Math.max(0, Math.min(7, Number(p.stamps) || 0)),
        lastClaimDateKey: typeof p.lastClaimDateKey === 'string' ? p.lastClaimDateKey : '',
      };
    }
  } catch {}
  return { stamps: 0, lastClaimDateKey: '' };
}

export function claimTodayStamp(): {
  ok: boolean;
  next: StampCardState;
  bits: number;
  bond: number;
} {
  const today = getTodayKey();
  const cur = loadStampState();
  if (cur.lastClaimDateKey === today) {
    return { ok: false, next: cur, bits: 0, bond: 0 };
  }
  const nextStamps = cur.stamps >= 7 ? 1 : cur.stamps + 1;
  const next: StampCardState = { stamps: nextStamps, lastClaimDateKey: today };
  try {
    localStorage.setItem(KEY_STAMPS, JSON.stringify(next));
  } catch {}
  const isJackpot = nextStamps === 7;
  return {
    ok: true,
    next,
    bits: isJackpot ? 250 : 40 + nextStamps * 10,
    bond: isJackpot ? 20 : 5,
  };
}

export function recordTravelStop(themeId: string): { isFirstToday: boolean } {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(KEY_TRAVEL_LOG);
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    if (map[themeId] === today) return { isFirstToday: false };
    map[themeId] = today;
    localStorage.setItem(KEY_TRAVEL_LOG, JSON.stringify(map));
    return { isFirstToday: true };
  } catch {
    return { isFirstToday: false };
  }
}

export function loadMoodDiary(): MoodDiaryEntry[] {
  try {
    const raw = localStorage.getItem(KEY_DIARY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 14) : [];
  } catch {
    return [];
  }
}

export function ensureTodayDiaryEntry(input: {
  speciesName: string;
  biomeName: string;
  trainingCount: number;
  battlesWon: number;
  happiness: number;
}): MoodDiaryEntry[] {
  const today = getTodayKey();
  const existing = loadMoodDiary();
  if (existing.some((e) => e.dateKey === today)) return existing;

  const mood =
    input.happiness >= 80 ? 'Thrilled' : input.happiness >= 50 ? 'Content' : 'Sleepy';
  let highlight = `watched the skies drift over ${input.biomeName}`;
  if (input.battlesWon > 0) {
    highlight = `felt proud after winning battles near ${input.biomeName} (${input.battlesWon} total)`;
  } else if (input.trainingCount > 0) {
    highlight = `worked up a sweat training in ${input.biomeName} (${input.trainingCount} drills)`;
  }
  const entry: MoodDiaryEntry = {
    dateKey: today,
    speciesName: input.speciesName,
    biomeName: input.biomeName,
    text: `${input.speciesName} ${highlight}.`,
    mood,
  };
  const next = [entry, ...existing].slice(0, 14);
  try {
    localStorage.setItem(KEY_DIARY, JSON.stringify(next));
  } catch {}
  return next;
}

export function loadTrainingStreak(): TrainingStreakState {
  try {
    const raw = localStorage.getItem(KEY_TRAIN_STREAK);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        count: Math.max(0, Number(p.count) || 0),
        lastDateKey: typeof p.lastDateKey === 'string' ? p.lastDateKey : '',
      };
    }
  } catch {}
  return { count: 0, lastDateKey: '' };
}

export function recordTrainingStreak(): { count: number; hotStreak: boolean; bonusPct: number } {
  const today = getTodayKey();
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  const cur = loadTrainingStreak();
  let nextCount = cur.count;
  if (cur.lastDateKey === today) {
    nextCount = Math.max(1, cur.count);
  } else if (cur.lastDateKey === yesterday) {
    nextCount = cur.count + 1;
  } else {
    nextCount = 1;
  }
  const next: TrainingStreakState = { count: nextCount, lastDateKey: today };
  try {
    localStorage.setItem(KEY_TRAIN_STREAK, JSON.stringify(next));
  } catch {}
  const hotStreak = nextCount >= 3;
  return { count: nextCount, hotStreak, bonusPct: hotStreak ? 10 : 0 };
}

export function loadSceneJukeboxPins(): Record<string, JukeboxTrackId | null> {
  try {
    const raw = localStorage.getItem(KEY_SCENE_JUKEBOX);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSceneJukeboxPin(sceneId: string, trackId: JukeboxTrackId | null): void {
  try {
    const map = loadSceneJukeboxPins();
    map[sceneId] = trackId;
    localStorage.setItem(KEY_SCENE_JUKEBOX, JSON.stringify(map));
  } catch {}
}

export function loadSnapshots(): SavedSnapshot[] {
  try {
    const raw = localStorage.getItem(KEY_SNAPSHOTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

export function saveSnapshot(snap: SavedSnapshot): SavedSnapshot[] {
  const next = [snap, ...loadSnapshots()].slice(0, 8);
  try {
    localStorage.setItem(KEY_SNAPSHOTS, JSON.stringify(next));
  } catch {}
  return next;
}
