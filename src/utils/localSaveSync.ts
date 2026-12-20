/**
 * Debounced, idle-scheduled localStorage sync with reference/payload deduplication
 * and synchronous flush on page hide / unload to keep UI frames fast without data loss.
 */

interface PendingSaveEntry {
  key: string;
  value: unknown;
  firstQueuedAt: number;
  debounceMs: number;
  maxWaitMs: number;
  timerId: number | null;
  idleId: number | null;
}

const DEFAULT_DEBOUNCE_MS = 220;
const DEFAULT_MAX_WAIT_MS = 900;

const pendingByKey = new Map<string, PendingSaveEntry>();
const lastWrittenRef = new Map<string, unknown>();
const lastWrittenPayload = new Map<string, string>();

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
  cancelIdleCallback?: (handle: number) => void;
};

function cancelScheduled(entry: PendingSaveEntry) {
  if (typeof window === 'undefined') return;
  if (entry.timerId !== null) {
    window.clearTimeout(entry.timerId);
    entry.timerId = null;
  }
  if (entry.idleId !== null) {
    const win = window as IdleWindow;
    if (typeof win.cancelIdleCallback === 'function') {
      win.cancelIdleCallback(entry.idleId);
    }
    entry.idleId = null;
  }
}

function commitValue(key: string, value: unknown): boolean {
  if (typeof window === 'undefined') return false;
  if (lastWrittenRef.has(key) && lastWrittenRef.get(key) === value) {
    return false;
  }
  let serialized: string;
  try {
    serialized = JSON.stringify(value);
  } catch {
    return false;
  }
  if (lastWrittenPayload.get(key) === serialized) {
    lastWrittenRef.set(key, value);
    return false;
  }
  try {
    window.localStorage.setItem(key, serialized);
    lastWrittenRef.set(key, value);
    lastWrittenPayload.set(key, serialized);
    return true;
  } catch {
    // Storage quota exceeded or blocked in private browsing
    return false;
  }
}

function commitPendingKey(key: string): boolean {
  const entry = pendingByKey.get(key);
  if (!entry) return false;
  cancelScheduled(entry);
  pendingByKey.delete(key);
  return commitValue(entry.key, entry.value);
}

function scheduleEntryRun(entry: PendingSaveEntry) {
  if (typeof window === 'undefined') return;
  const elapsed = Date.now() - entry.firstQueuedAt;
  const remainingMaxWait = Math.max(0, entry.maxWaitMs - elapsed);
  const delay = Math.min(entry.debounceMs, remainingMaxWait);

  entry.timerId = window.setTimeout(() => {
    entry.timerId = null;
    const win = window as IdleWindow;
    if (remainingMaxWait > 0 && typeof win.requestIdleCallback === 'function') {
      entry.idleId = win.requestIdleCallback(
        () => {
          entry.idleId = null;
          commitPendingKey(entry.key);
        },
        { timeout: Math.min(250, Math.max(50, remainingMaxWait)) }
      );
    } else {
      commitPendingKey(entry.key);
    }
  }, delay);
}

/**
 * Queues a localStorage write using debounce + maxWait + requestIdleCallback.
 * Exact same object references are ignored in O(1) without calling JSON.stringify.
 */
export function scheduleLocalSave(
  key: string,
  value: unknown,
  opts?: { debounceMs?: number; maxWaitMs?: number }
): void {
  if (typeof window === 'undefined') return;
  if (lastWrittenRef.has(key) && lastWrittenRef.get(key) === value) {
    return;
  }

  const debounceMs = opts?.debounceMs ?? DEFAULT_DEBOUNCE_MS;
  const maxWaitMs = opts?.maxWaitMs ?? DEFAULT_MAX_WAIT_MS;
  const existing = pendingByKey.get(key);

  if (existing) {
    cancelScheduled(existing);
    existing.value = value;
    // Keep the tighter urgency if a real change arrives while an idle tick is queued
    existing.debounceMs = Math.min(existing.debounceMs, debounceMs);
    existing.maxWaitMs = Math.min(existing.maxWaitMs, maxWaitMs);
    if (debounceMs <= DEFAULT_DEBOUNCE_MS) {
      existing.debounceMs = debounceMs;
      existing.maxWaitMs = maxWaitMs;
    }
    scheduleEntryRun(existing);
    return;
  }

  const entry: PendingSaveEntry = {
    key,
    value,
    firstQueuedAt: Date.now(),
    debounceMs,
    maxWaitMs,
    timerId: null,
    idleId: null,
  };
  pendingByKey.set(key, entry);
  scheduleEntryRun(entry);
}

/**
 * Writes synchronously right now and updates deduplication cache so a follow-up
 * React effect seeing the same object reference skips redundant serialization.
 */
export function writeLocalSaveImmediate(key: string, value: unknown): boolean {
  const existing = pendingByKey.get(key);
  if (existing) {
    cancelScheduled(existing);
    pendingByKey.delete(key);
  }
  return commitValue(key, value);
}

/**
 * Flushes a specific key (or all pending keys) synchronously.
 */
export function flushLocalSaves(key?: string): void {
  if (key !== undefined) {
    commitPendingKey(key);
    return;
  }
  for (const pendingKey of Array.from(pendingByKey.keys())) {
    commitPendingKey(pendingKey);
  }
}

/**
 * Clears pending writes and cache metadata for a key (e.g. when deleting/replacing it externally).
 */
export function clearLocalSaveCache(key: string): void {
  const existing = pendingByKey.get(key);
  if (existing) {
    cancelScheduled(existing);
    pendingByKey.delete(key);
  }
  lastWrittenRef.delete(key);
  lastWrittenPayload.delete(key);
}

/**
 * Registers browser lifecycle listeners so queued saves always flush before tab close / backgrounding.
 */
export function registerLocalSaveLifecycleListeners(): () => void {
  if (typeof window === 'undefined') return () => {};

  const flushAll = () => flushLocalSaves();
  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      flushLocalSaves();
    }
  };

  window.addEventListener('pagehide', flushAll);
  window.addEventListener('beforeunload', flushAll);
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    window.removeEventListener('pagehide', flushAll);
    window.removeEventListener('beforeunload', flushAll);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    flushLocalSaves();
  };
}
