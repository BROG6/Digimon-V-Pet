import { DigimonSpriteConfig, NEW_DIGIMON_SPRITES } from './newDigimonSprites';
import bakedSpriteOverrides from './savedSpriteOverrides.json';

const STORAGE_KEY = 'digipet_custom_sprites_v4';
const HIDE_GALLERY_KEY = 'digipet_hide_gallery_button_v1';

// Available uploaded spritesheets in /public/assets/
export interface AvailableSpritesheet {
  filename: string;
  path: string;
  speciesKeywords: string[];
  displayName: string;
}

export function normalizeDigidestinedSheetPath(path?: string): string {
  if (!path) return '';
  if (path.includes('/assets/digidestined/') && path.endsWith('.png')) {
    return `${path.slice(0, -4)}.webp`;
  }
  return path;
}

export function normalizeSpriteConfigPaths(config: DigimonSpriteConfig): DigimonSpriteConfig {
  if (!config) return config;
  const normalizedSheetPath = normalizeDigidestinedSheetPath(config.sheetPath);
  const frames = { ...config.frames };
  for (const poseKey of Object.keys(frames) as Array<keyof typeof frames>) {
    const list = frames[poseKey];
    if (Array.isArray(list)) {
      frames[poseKey] = list.map((f) =>
        f && f.sheetPath
          ? { ...f, sheetPath: normalizeDigidestinedSheetPath(f.sheetPath) }
          : f
      );
    }
  }
  return {
    ...config,
    sheetPath: normalizedSheetPath || config.sheetPath,
    frames,
  };
}

const DIGIDESTINED_SPRITESHEETS: AvailableSpritesheet[] = Object.keys(NEW_DIGIMON_SPRITES).map((id) => ({
  filename: `${id}.webp`,
  path: `/assets/digidestined/${id}.webp`,
  speciesKeywords: [id],
  displayName: `${id.charAt(0).toUpperCase() + id.slice(1)} (Original Digidestined)`,
}));

export const ALL_AVAILABLE_SPRITESHEETS: AvailableSpritesheet[] = [
  ...DIGIDESTINED_SPRITESHEETS,
  // Alternate & multi-sheet variants stored in /assets/digidestined/
  { filename: 'wargreymon_2.webp', path: '/assets/digidestined/wargreymon_2.webp', speciesKeywords: ['wargreymon'], displayName: 'WarGreymon (Sheet 2 - Alt)' },
  { filename: 'garudamon_2.webp', path: '/assets/digidestined/garudamon_2.webp', speciesKeywords: ['garudamon'], displayName: 'Garudamon (Sheet 2)' },
  { filename: 'garudamon_3.webp', path: '/assets/digidestined/garudamon_3.webp', speciesKeywords: ['garudamon'], displayName: 'Garudamon (Sheet 3)' },
  { filename: 'phoenixmon_3.webp', path: '/assets/digidestined/phoenixmon_3.webp', speciesKeywords: ['phoenixmon'], displayName: 'Phoenixmon (Sheet 3)' },
  { filename: 'phoenixmon_4.webp', path: '/assets/digidestined/phoenixmon_4.webp', speciesKeywords: ['phoenixmon'], displayName: 'Phoenixmon (Sheet 4)' },
  { filename: 'phoenixmon_5.webp', path: '/assets/digidestined/phoenixmon_5.webp', speciesKeywords: ['phoenixmon'], displayName: 'Phoenixmon (Sheet 5)' },
  { filename: 'magnaangemon_2.webp', path: '/assets/digidestined/magnaangemon_2.webp', speciesKeywords: ['magnaangemon'], displayName: 'MagnaAngemon (Sheet 2)' },
  { filename: 'magnaangemon_3.webp', path: '/assets/digidestined/magnaangemon_3.webp', speciesKeywords: ['magnaangemon'], displayName: 'MagnaAngemon (Sheet 3)' },
  { filename: 'magnaangemon_4.webp', path: '/assets/digidestined/magnaangemon_4.webp', speciesKeywords: ['magnaangemon'], displayName: 'MagnaAngemon (Sheet 4)' },
  { filename: 'angewomon_2.webp', path: '/assets/digidestined/angewomon_2.webp', speciesKeywords: ['angewomon'], displayName: 'Angewomon (Sheet 2)' },
  { filename: 'magnadramon_2.webp', path: '/assets/digidestined/magnadramon_2.webp', speciesKeywords: ['magnadramon'], displayName: 'Magnadramon (Sheet 2)' },
  { filename: 'rosemon_2.webp', path: '/assets/digidestined/rosemon_2.webp', speciesKeywords: ['rosemon'], displayName: 'Rosemon (Sheet 2)' },
  { filename: 'seraphimon_2.webp', path: '/assets/digidestined/seraphimon_2.webp', speciesKeywords: ['seraphimon'], displayName: 'Seraphimon (Sheet 2)' },
  { filename: 'vikemon_2.webp', path: '/assets/digidestined/vikemon_2.webp', speciesKeywords: ['vikemon'], displayName: 'Vikemon (Sheet 2)' },
  { filename: 'weregarurumon_2.webp', path: '/assets/digidestined/weregarurumon_2.webp', speciesKeywords: ['weregarurumon'], displayName: 'WereGarurumon (Sheet 2)' },
  { filename: 'zudomon_2.webp', path: '/assets/digidestined/zudomon_2.webp', speciesKeywords: ['zudomon'], displayName: 'Zudomon (Sheet 2)' },
  { filename: 'zudomon_3.webp', path: '/assets/digidestined/zudomon_3.webp', speciesKeywords: ['zudomon'], displayName: 'Zudomon (Sheet 3)' },
  { filename: 'herculeskabuterimon_2.webp', path: '/assets/digidestined/herculeskabuterimon_2.webp', speciesKeywords: ['herculeskabuterimon'], displayName: 'HerculesKabuterimon (Sheet 2)' },
  { filename: 'metalgarurumon_4.webp', path: '/assets/digidestined/metalgarurumon_4.webp', speciesKeywords: ['metalgarurumon'], displayName: 'MetalGarurumon (Sheet 4)' },
  { filename: 'metalgreymon_2.webp', path: '/assets/digidestined/metalgreymon_2.webp', speciesKeywords: ['metalgreymon'], displayName: 'MetalGreymon (Sheet 2)' },
];

export function getMatchingSpritesheets(speciesId: string): AvailableSpritesheet[] {
  const cleanId = speciesId.toLowerCase().replace(/[^a-z0-9]/g, '');
  return ALL_AVAILABLE_SPRITESHEETS.filter((sheet) => 
    sheet.speciesKeywords.some((kw) => cleanId.includes(kw) || kw.includes(cleanId))
  );
}

// In-memory cache of saved overrides
let cachedOverrides: Record<string, DigimonSpriteConfig> | null = null;

// Initialize master sprites: merges baked overrides from git repository (savedSpriteOverrides.json)
// and localStorage directly into NEW_DIGIMON_SPRITES so they are the permanent canonical master sprites
export function loadStoredOverrides(): Record<string, DigimonSpriteConfig> {
  if (typeof window === 'undefined') {
    return (bakedSpriteOverrides as Record<string, DigimonSpriteConfig>) || {};
  }
  if (cachedOverrides !== null) return cachedOverrides;

  let localData: Record<string, DigimonSpriteConfig> = {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      localData = JSON.parse(raw) || {};
    }
  } catch (err) {
    console.error('Failed to load custom sprite overrides from storage:', err);
  }

  // Merge: baked overrides from repository first, overlaid by local browser tweaks
  const rawMerged: Record<string, DigimonSpriteConfig> = {
    ...(bakedSpriteOverrides as Record<string, DigimonSpriteConfig>),
    ...localData,
  };
  cachedOverrides = {};

  // Directly stamp into master NEW_DIGIMON_SPRITES record with normalized paths
  for (const [speciesId, config] of Object.entries(rawMerged)) {
    if (config) {
      const normalized = normalizeSpriteConfigPaths(config);
      cachedOverrides[speciesId] = normalized;
      NEW_DIGIMON_SPRITES[speciesId] = normalized;
    }
  }

  // If localData has overrides that haven't been synced to server yet, trigger background sync
  if (Object.keys(localData).length > 0) {
    setTimeout(() => {
      syncOverridesToRepository(true).catch(() => {});
    }, 1000);
  }

  return cachedOverrides;
}

// Execute initial load to ensure NEW_DIGIMON_SPRITES is immediately primed
try {
  loadStoredOverrides();
} catch (e) {
  // safe fallback
}

export function getEffectiveSpriteConfig(speciesId: string): DigimonSpriteConfig | undefined {
  const overrides = loadStoredOverrides();
  if (overrides[speciesId]) {
    NEW_DIGIMON_SPRITES[speciesId] = overrides[speciesId];
    return overrides[speciesId];
  }
  return NEW_DIGIMON_SPRITES[speciesId];
}

export function saveCustomSpriteConfig(speciesId: string, config: DigimonSpriteConfig): void {
  const normalized = normalizeSpriteConfigPaths(config);
  // Immediately update NEW_DIGIMON_SPRITES in memory so it is the permanent new master sprite
  NEW_DIGIMON_SPRITES[speciesId] = normalized;

  if (typeof window === 'undefined') return;
  const current = loadStoredOverrides();
  current[speciesId] = normalized;
  cachedOverrides = { ...current };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedOverrides));
    window.dispatchEvent(new CustomEvent('digipet-sprites-updated', { detail: { speciesId, config } }));

    // Seamlessly persist to project files so newDigimonSprites.ts and GitHub downloads permanently have the fixed sprites
    syncOverridesToRepository(true).catch(() => {});
  } catch (err) {
    console.error('Failed to save master sprite definition:', err);
  }
}

export function resetCustomSpriteConfig(speciesId: string): void {
  if (typeof window === 'undefined') return;
  const current = loadStoredOverrides();
  delete current[speciesId];
  cachedOverrides = { ...current };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedOverrides));
    window.dispatchEvent(new CustomEvent('digipet-sprites-updated', { detail: { speciesId } }));
    syncOverridesToRepository(true).catch(() => {});
  } catch (err) {
    console.error('Failed to reset custom sprite config:', err);
  }
}

export function isSpeciesCustomized(speciesId: string): boolean {
  const overrides = loadStoredOverrides();
  return Boolean(overrides[speciesId]);
}

export function getCustomizedSpeciesCount(): number {
  const overrides = loadStoredOverrides();
  return Object.keys(overrides).length;
}

export function exportAllCustomSpritesJSON(): string {
  const current = loadStoredOverrides();
  return JSON.stringify(current, null, 2);
}

export function downloadCustomSpritesJSON(): void {
  if (typeof window === 'undefined') return;
  try {
    const data = exportAllCustomSpritesJSON();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `digipet-custom-sprites-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error('Failed to download custom sprites backup:', err);
  }
}

// Sync all overrides to the backend server (which writes to src/utils/savedSpriteOverrides.json and newDigimonSprites.ts)
export async function syncOverridesToRepository(mergeIntoCodebase = true): Promise<{ success: boolean; count?: number; message?: string }> {
  try {
    const current = loadStoredOverrides();
    const res = await fetch('/api/sync-sprite-overrides', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ overrides: current, mergeIntoCodebase }),
    });
    if (!res.ok) {
      throw new Error(`Server returned ${res.status}`);
    }
    const data = await res.json();
    return { success: true, count: data.count };
  } catch (err: any) {
    console.warn('[Sync] Could not sync to server (offline or static build):', err.message);
    return { success: false, message: err.message };
  }
}

export function importCustomSpritesJSON(jsonStr: string): boolean {
  try {
    const parsed = JSON.parse(jsonStr);
    if (typeof parsed === 'object' && parsed !== null) {
      const current = loadStoredOverrides();
      cachedOverrides = { ...current, ...parsed };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedOverrides));
      window.dispatchEvent(new CustomEvent('digipet-sprites-updated', { detail: { bulk: true } }));
      syncOverridesToRepository(true).catch(() => {});
      return true;
    }
  } catch (err) {
    console.error('Failed to import custom sprites:', err);
  }
  return false;
}

// Gallery button visibility preference
export function getHideGalleryButtonPref(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(HIDE_GALLERY_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setHideGalleryButtonPref(hide: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(HIDE_GALLERY_KEY, hide ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('digipet-gallery-visibility-changed', { detail: { hide } }));
  } catch (err) {
    console.error('Failed to save hide gallery preference:', err);
  }
}
