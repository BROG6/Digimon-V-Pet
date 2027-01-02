import { useEffect, useState } from 'react';

export interface PolishPrefs {
  readableText: boolean;
  crispIcons: boolean;
  calmMotion: boolean;
  lcdTactile: boolean;
  mobileFit: boolean;
}

export type PolishPrefKey = keyof PolishPrefs;

export const DEFAULT_POLISH_PREFS: PolishPrefs = {
  readableText: true,
  crispIcons: true,
  calmMotion: true,
  lcdTactile: true,
  mobileFit: true,
};

const STORAGE_KEY = 'digipet_polish_prefs';
const CHANGE_EVENT = 'digipet-polish-prefs-changed';

export function getPolishPrefs(): PolishPrefs {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_POLISH_PREFS };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_POLISH_PREFS };
    const parsed = JSON.parse(raw) as Partial<PolishPrefs> | null;
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_POLISH_PREFS };
    }
    return {
      readableText: typeof parsed.readableText === 'boolean' ? parsed.readableText : true,
      crispIcons: typeof parsed.crispIcons === 'boolean' ? parsed.crispIcons : true,
      calmMotion: typeof parsed.calmMotion === 'boolean' ? parsed.calmMotion : true,
      lcdTactile: typeof parsed.lcdTactile === 'boolean' ? parsed.lcdTactile : true,
      mobileFit: typeof parsed.mobileFit === 'boolean' ? parsed.mobileFit : true,
    };
  } catch {
    return { ...DEFAULT_POLISH_PREFS };
  }
}

export function applyPolishPrefs(prefs?: PolishPrefs): PolishPrefs {
  const active = prefs ?? getPolishPrefs();
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.polishText = active.readableText ? 'on' : 'off';
    root.dataset.polishIcons = active.crispIcons ? 'on' : 'off';
    root.dataset.polishMotion = active.calmMotion ? 'on' : 'off';
    root.dataset.polishLcd = active.lcdTactile ? 'on' : 'off';
    root.dataset.polishFit = active.mobileFit ? 'on' : 'off';
  }
  return active;
}

function saveAndBroadcast(next: PolishPrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private browsing errors
  }
  applyPolishPrefs(next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<PolishPrefs>(CHANGE_EVENT, { detail: next }));
  }
}

export function setPolishPref(key: PolishPrefKey, value: boolean): PolishPrefs {
  const next: PolishPrefs = { ...getPolishPrefs(), [key]: value };
  saveAndBroadcast(next);
  return next;
}

export function setAllPolishPrefs(enabled: boolean): PolishPrefs {
  const next: PolishPrefs = {
    readableText: enabled,
    crispIcons: enabled,
    calmMotion: enabled,
    lcdTactile: enabled,
    mobileFit: enabled,
  };
  saveAndBroadcast(next);
  return next;
}

export function usePolishPrefs(): [
  PolishPrefs,
  (key: PolishPrefKey, value: boolean) => void,
  (enabled: boolean) => void,
] {
  const [prefs, setPrefs] = useState<PolishPrefs>(() => getPolishPrefs());

  useEffect(() => {
    const handleChange = (event: Event) => {
      const custom = event as CustomEvent<PolishPrefs>;
      if (custom.detail) {
        setPrefs(custom.detail);
      } else {
        setPrefs(getPolishPrefs());
      }
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        const synced = applyPolishPrefs(getPolishPrefs());
        setPrefs(synced);
      }
    };
    window.addEventListener(CHANGE_EVENT, handleChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(CHANGE_EVENT, handleChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return [
    prefs,
    (key: PolishPrefKey, value: boolean) => {
      setPrefs(setPolishPref(key, value));
    },
    (enabled: boolean) => {
      setPrefs(setAllPolishPrefs(enabled));
    },
  ];
}
