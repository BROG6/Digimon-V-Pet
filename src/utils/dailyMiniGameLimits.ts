export type DailyMiniGameId =
  | 'food'
  | 'sparring'
  | 'dataDash'
  | 'rhythm'
  | 'firewall'
  | 'fishing'
  | 'excavation';

const STORAGE_KEY = 'digipet_daily_minigame_claims_v1';

interface StoredClaims {
  dateKey: string;
  claimed: Partial<Record<DailyMiniGameId, boolean>>;
}

export function getLocalDateKey(now: number = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function readStoredClaims(now: number = Date.now()): StoredClaims {
  const today = getLocalDateKey(now);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { dateKey: today, claimed: {} };
    const parsed = JSON.parse(raw) as Partial<StoredClaims>;
    if (!parsed || parsed.dateKey !== today || !parsed.claimed || typeof parsed.claimed !== 'object') {
      return { dateKey: today, claimed: {} };
    }
    return { dateKey: today, claimed: { ...parsed.claimed } };
  } catch {
    return { dateKey: today, claimed: {} };
  }
}

export function hasClaimedMiniGameToday(gameId: DailyMiniGameId, now: number = Date.now()): boolean {
  const state = readStoredClaims(now);
  return Boolean(state.claimed[gameId]);
}

export function markMiniGameClaimedToday(gameId: DailyMiniGameId, now: number = Date.now()): void {
  const state = readStoredClaims(now);
  state.claimed[gameId] = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted webviews.
  }
}

export function getClaimedMiniGamesToday(now: number = Date.now()): Record<DailyMiniGameId, boolean> {
  const state = readStoredClaims(now);
  return {
    food: Boolean(state.claimed.food),
    sparring: Boolean(state.claimed.sparring),
    dataDash: Boolean(state.claimed.dataDash),
    rhythm: Boolean(state.claimed.rhythm),
    firewall: Boolean(state.claimed.firewall),
    fishing: Boolean(state.claimed.fishing),
    excavation: Boolean(state.claimed.excavation),
  };
}

/**
 * Scales down mini-game rewards so daily payouts feel balanced rather than farmable.
 */
export function scaleMiniGameReward(value: number, factor: number = 0.55, cap?: number): number {
  if (value <= 0) return 0;
  const scaled = Math.max(1, Math.round(value * factor));
  return cap !== undefined ? Math.min(cap, scaled) : scaled;
}
