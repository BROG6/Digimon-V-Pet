import type { JukeboxTrackId } from '../types/digimon';
import { getSpeciesSignatureFavoriteFood } from './livingCompanion';

export type SeasonalOverlayMode = 'auto' | 'none' | 'spring' | 'summer' | 'autumn' | 'winter';

export type ShellFinishMode = 'glossy' | 'scratched' | 'brushed' | 'clear-smoke';

export interface HandheldScreenPrefs {
  lcdGrid: boolean;
  warmBacklight: boolean;
  clockMode: boolean;
  lcdGhosting: boolean;
  bootChime: boolean;
  shellFinish: ShellFinishMode;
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
const KEY_PENDULUM = 'digipet_pendulum_charge_v1';
const KEY_WARP_MILESTONES = 'digipet_warp_milestones_v1';
const KEY_FAVORITES = 'digipet_species_favorites_v1';
const KEY_BATTLE_STREAK = 'digipet_battle_streak_v1';
const KEY_DREAMS = 'digipet_dream_log_v1';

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
        lcdGhosting: Boolean(p.lcdGhosting),
        bootChime: p.bootChime !== false,
        shellFinish:
          p.shellFinish === 'scratched' ||
          p.shellFinish === 'brushed' ||
          p.shellFinish === 'clear-smoke'
            ? p.shellFinish
            : 'glossy',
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
  return {
    lcdGrid: false,
    warmBacklight: false,
    clockMode: false,
    lcdGhosting: false,
    bootChime: true,
    shellFinish: 'glossy',
    seasonalOverlay: 'auto',
  };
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

const KEY_PEDOMETER_ENABLED = 'digipet_pedometer_enabled';

export function loadPedometerEnabled(): boolean {
  try {
    return localStorage.getItem(KEY_PEDOMETER_ENABLED) === 'true';
  } catch {
    return false;
  }
}

export function savePedometerEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(KEY_PEDOMETER_ENABLED, enabled ? 'true' : 'false');
  } catch {}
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

export interface PendulumChargeState {
  hits: number; // 0..10
  updatedAt: number;
}

export const PENDULUM_MAX_HITS = 10;

export function loadPendulumCharge(): PendulumChargeState {
  try {
    const raw = localStorage.getItem(KEY_PENDULUM);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        hits: Math.max(0, Math.min(PENDULUM_MAX_HITS, Number(p.hits) || 0)),
        updatedAt: Number(p.updatedAt) || 0,
      };
    }
  } catch {}
  return { hits: 0, updatedAt: 0 };
}

export function addPendulumHit(delta = 1): PendulumChargeState {
  const cur = loadPendulumCharge();
  const next: PendulumChargeState = {
    hits: Math.min(PENDULUM_MAX_HITS, cur.hits + Math.max(1, delta)),
    updatedAt: Date.now(),
  };
  try {
    localStorage.setItem(KEY_PENDULUM, JSON.stringify(next));
  } catch {}
  return next;
}

export function consumePendulumCharge(): { consumedHits: number; bonusPct: number; next: PendulumChargeState } {
  const cur = loadPendulumCharge();
  const next: PendulumChargeState = { hits: 0, updatedAt: Date.now() };
  if (cur.hits > 0) {
    try {
      localStorage.setItem(KEY_PENDULUM, JSON.stringify(next));
    } catch {}
  }
  return {
    consumedHits: cur.hits,
    bonusPct: cur.hits >= PENDULUM_MAX_HITS ? 25 : cur.hits * 2,
    next,
  };
}

export interface WarpMilestoneState {
  totalWarps: number;
  plus1Warps: number;
  plus2Warps: number;
  megaWarps: number;
  goldCrestUnlocked: boolean;
}

export const WARP_MEGA_BADGE_TARGET = 3;

export function loadWarpMilestones(): WarpMilestoneState {
  try {
    const raw = localStorage.getItem(KEY_WARP_MILESTONES);
    if (raw) {
      const p = JSON.parse(raw);
      const megaWarps = Math.max(0, Number(p.megaWarps) || 0);
      return {
        totalWarps: Math.max(0, Number(p.totalWarps) || 0),
        plus1Warps: Math.max(0, Number(p.plus1Warps) || 0),
        plus2Warps: Math.max(0, Number(p.plus2Warps) || 0),
        megaWarps,
        goldCrestUnlocked: Boolean(p.goldCrestUnlocked) || megaWarps >= WARP_MEGA_BADGE_TARGET,
      };
    }
  } catch {}
  return { totalWarps: 0, plus1Warps: 0, plus2Warps: 0, megaWarps: 0, goldCrestUnlocked: false };
}

export function recordWarpEvent(
  stepsUp: number,
  isMegaWarp: boolean
): { next: WarpMilestoneState; newlyUnlockedGoldCrest: boolean } {
  const cur = loadWarpMilestones();
  const megaWarps = cur.megaWarps + (isMegaWarp ? 1 : 0);
  const goldCrestUnlocked = cur.goldCrestUnlocked || megaWarps >= WARP_MEGA_BADGE_TARGET;
  const newlyUnlockedGoldCrest = !cur.goldCrestUnlocked && goldCrestUnlocked;
  const next: WarpMilestoneState = {
    totalWarps: cur.totalWarps + 1,
    plus1Warps: cur.plus1Warps + (!isMegaWarp && stepsUp === 1 ? 1 : 0),
    plus2Warps: cur.plus2Warps + (!isMegaWarp && stepsUp >= 2 ? 1 : 0),
    megaWarps,
    goldCrestUnlocked,
  };
  try {
    localStorage.setItem(KEY_WARP_MILESTONES, JSON.stringify(next));
  } catch {}
  return { next, newlyUnlockedGoldCrest };
}

// ------------------------------------------------------------------
// Tomorrow Weather Forecast (deterministic by tomorrow's calendar date)
// ------------------------------------------------------------------
export interface TomorrowForecast {
  weather: 'sunny' | 'rainy' | 'snowy';
  label: string;
  tip: string;
  suggestedBiomeId: string;
}

export function getTomorrowForecast(): TomorrowForecast {
  const t = new Date();
  t.setDate(t.getDate() + 1);
  const seed = t.getFullYear() * 372 + (t.getMonth() + 1) * 31 + t.getDate();
  const bucket = Math.abs(seed) % 3;
  if (bucket === 0) {
    return {
      weather: 'sunny',
      label: 'Sunny Skies',
      tip: 'Great day for File Island Meadow or Tropical Beach!',
      suggestedBiomeId: 'adventure-beach',
    };
  }
  if (bucket === 1) {
    return {
      weather: 'rainy',
      label: 'Passing Rain',
      tip: 'Cozy mood boost in Ancient Forest or Campfire Night.',
      suggestedBiomeId: 'adventure-camp',
    };
  }
  return {
    weather: 'snowy',
    label: 'Chilly Snowfall',
    tip: 'Ideal for Frozen Peaks & high-focus winter drills.',
    suggestedBiomeId: 'adventure-mountain',
  };
}

// ------------------------------------------------------------------
// Sleep-Talk Dreams & Morning Moods
// ------------------------------------------------------------------
const DREAM_TEMPLATES = [
  'Dreamed of beating a giant dragon!',
  'Dreamed of a mountain of crispy meat!',
  'Dreamed of surfing across the File Island river!',
  'Dreamed of finding a glowing golden Crest!',
  'Dreamed of racing through a neon cyber city!',
  'Dreamed of napping by a warm campfire!',
];

export interface MorningDreamState {
  dateKey: string;
  text: string;
  bonusBits: number;
}

export function rollMorningDream(speciesName: string): { isNew: boolean; dream: MorningDreamState } {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(KEY_DREAMS);
    if (raw) {
      const parsed = JSON.parse(raw) as MorningDreamState;
      if (parsed?.dateKey === today) return { isNew: false, dream: parsed };
    }
  } catch {}
  const idx = Math.floor(Math.random() * DREAM_TEMPLATES.length);
  const dream: MorningDreamState = {
    dateKey: today,
    text: `${speciesName}: "${DREAM_TEMPLATES[idx]}"`,
    bonusBits: 15,
  };
  try {
    localStorage.setItem(KEY_DREAMS, JSON.stringify(dream));
  } catch {}
  return { isNew: true, dream };
}

// ------------------------------------------------------------------
// Favorite scene pool per species (favorite food now derives from livingCompanion dietary profiles)
const FAV_SCENE_POOL = [
  'classic',
  'ancient-forest',
  'adventure-river',
  'adventure-camp',
  'adventure-beach',
  'adventure-savanna',
  'adventure-mountain',
  'adventure-odaiba',
] as const;

export function hashSpeciesKey(speciesId: string): number {
  let h = 0;
  for (let i = 0; i < speciesId.length; i++) {
    h = (h * 31 + speciesId.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getSpeciesFavorites(speciesId: string): { food: string; sceneId: string } {
  const safeId = speciesId || 'agumon';
  const h = hashSpeciesKey(safeId);
  return {
    food: getSpeciesSignatureFavoriteFood(safeId, h),
    sceneId: FAV_SCENE_POOL[(h >> 3) % FAV_SCENE_POOL.length],
  };
}

export interface FavoritesDiscoveryState {
  foods: string[]; // speciesIds whose favorite food was discovered
  scenes: string[]; // speciesIds whose favorite scene was discovered
}

export function loadFavoritesDiscovery(): FavoritesDiscoveryState {
  try {
    const raw = localStorage.getItem(KEY_FAVORITES);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        foods: Array.isArray(p.foods) ? p.foods : [],
        scenes: Array.isArray(p.scenes) ? p.scenes : [],
      };
    }
  } catch {}
  return { foods: [], scenes: [] };
}

export function recordFavoriteDiscovery(
  speciesId: string,
  kind: 'food' | 'scene'
): { newlyDiscovered: boolean; next: FavoritesDiscoveryState } {
  const cur = loadFavoritesDiscovery();
  const list = kind === 'food' ? cur.foods : cur.scenes;
  if (list.includes(speciesId)) return { newlyDiscovered: false, next: cur };
  const next: FavoritesDiscoveryState = {
    foods: kind === 'food' ? [...cur.foods, speciesId] : cur.foods,
    scenes: kind === 'scene' ? [...cur.scenes, speciesId] : cur.scenes,
  };
  try {
    localStorage.setItem(KEY_FAVORITES, JSON.stringify(next));
  } catch {}
  return { newlyDiscovered: true, next };
}

// ------------------------------------------------------------------
// Battle Win Streak Title, Victory Quips & Walk-in Rival Victories
// ------------------------------------------------------------------
export interface BattleStreakState {
  currentStreak: number;
  bestStreak: number;
  rivalWins: number;
}

export function loadBattleStreak(): BattleStreakState {
  try {
    const raw = localStorage.getItem(KEY_BATTLE_STREAK);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        currentStreak: Math.max(0, Number(p.currentStreak) || 0),
        bestStreak: Math.max(0, Number(p.bestStreak) || 0),
        rivalWins: Math.max(0, Number(p.rivalWins) || 0),
      };
    }
  } catch {}
  return { currentStreak: 0, bestStreak: 0, rivalWins: 0 };
}

export function getWinStreakTitle(streak: number): string {
  if (streak >= 10) return 'Unstoppable Legend';
  if (streak >= 6) return 'Arena Sovereign';
  if (streak >= 3) return 'File Island Contender';
  if (streak >= 1) return 'Rising Challenger';
  return 'Tamer Rookie';
}

export function getVictoryQuip(streak: number, wasMegaWarp: boolean): string {
  if (wasMegaWarp) return '"Nobody beats our Mega Warp bond!"';
  if (streak >= 6) return '"That streak is blazing hot!"';
  if (streak >= 3) return '"On a roll — who is next?"';
  return '"Nice teamwork, Tamer!"';
}

export function recordBattleOutcome(won: boolean, isRivalDuel = false): BattleStreakState {
  const cur = loadBattleStreak();
  const nextCurrent = won ? cur.currentStreak + 1 : 0;
  const next: BattleStreakState = {
    currentStreak: nextCurrent,
    bestStreak: Math.max(cur.bestStreak, nextCurrent),
    rivalWins: cur.rivalWins + (won && isRivalDuel ? 1 : 0),
  };
  try {
    localStorage.setItem(KEY_BATTLE_STREAK, JSON.stringify(next));
  } catch {}
  return next;
}
