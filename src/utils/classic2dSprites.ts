import { useEffect, useState } from 'react';
import type { DigimonSpecies } from '../types/digimon';
import {
  CLASSIC_2D_BASE_URL,
  CLASSIC_2D_EGG_ASSETS,
  CLASSIC_2D_EXCLUSIVE_IDS,
  CLASSIC_2D_SPECIES_SPRITES,
  Classic2DSpriteEntry,
} from './../data/classic2dCatalog';
import { resolvePackedAssetUrl } from './assetPack';

export type SpriteArtMode = 'hd' | '2d';

const STORAGE_KEY = 'digipet_sprite_mode';
const EVENT_NAME = 'digipet-sprite-mode-changed';

export const CLASSIC_2D_EXCLUSIVE_EGG_IDS = new Set<string>([
  'egg-ghost2d',
  'egg-xproto2d',
  'egg-demon2d',
  'egg-twin2d',
  'egg-eclipse2d',
  'egg-pulse2d',
]);

let cachedMode: SpriteArtMode | null = null;

export function getSpriteArtMode(): SpriteArtMode {
  if (cachedMode) return cachedMode;
  if (typeof window === 'undefined') return 'hd';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    cachedMode = raw === '2d' ? '2d' : 'hd';
    return cachedMode;
  } catch {
    return 'hd';
  }
}

export function setSpriteArtMode(next: SpriteArtMode): void {
  cachedMode = next;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent<SpriteArtMode>(EVENT_NAME, { detail: next }));
}

export function useSpriteArtMode(): SpriteArtMode {
  const [mode, setMode] = useState<SpriteArtMode>(() => getSpriteArtMode());

  useEffect(() => {
    const onChanged = (e: Event) => {
      const detail = (e as CustomEvent<SpriteArtMode>).detail;
      setMode(detail === '2d' ? '2d' : 'hd');
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const next: SpriteArtMode = e.newValue === '2d' ? '2d' : 'hd';
        cachedMode = next;
        setMode(next);
      }
    };
    window.addEventListener(EVENT_NAME, onChanged);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(EVENT_NAME, onChanged);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return mode;
}

export function resolveClassic2DSprite(
  speciesId?: string,
  spriteId?: string
): { url: string; kind: Classic2DSpriteEntry['kind']; key: string } | null {
  const keys = [speciesId, spriteId].filter(Boolean) as string[];
  for (const k of keys) {
    const entry = CLASSIC_2D_SPECIES_SPRITES[k] || CLASSIC_2D_SPECIES_SPRITES[k.toLowerCase()];
    if (entry) {
      return {
        url: resolvePackedAssetUrl(encodeURI(`${CLASSIC_2D_BASE_URL}/${entry.path}`)),
        kind: entry.kind,
        key: k,
      };
    }
  }
  return null;
}

export function hasClassic2DSprite(speciesId?: string, spriteId?: string): boolean {
  return resolveClassic2DSprite(speciesId, spriteId) !== null;
}

export function resolveClassic2DEggUrl(eggId?: string): string | null {
  if (!eggId) return null;
  const file = CLASSIC_2D_EGG_ASSETS[eggId];
  if (!file) return null;
  return resolvePackedAssetUrl(encodeURI(`${CLASSIC_2D_BASE_URL}/${file}`));
}

export function is2DExclusiveSpecies(speciesId?: string): boolean {
  if (!speciesId) return false;
  return CLASSIC_2D_EXCLUSIVE_IDS.has(speciesId) || CLASSIC_2D_EXCLUSIVE_IDS.has(speciesId.toLowerCase());
}

export function is2DExclusiveEgg(eggId?: string): boolean {
  if (!eggId) return false;
  return CLASSIC_2D_EXCLUSIVE_EGG_IDS.has(eggId);
}

/**
 * Check whether a species belongs in the active art mode's roster / enemy pool.
 * - 'hd' mode: strictly excludes 2D-exclusive Digimon.
 * - '2d' mode: strictly includes only Digimon that have a Classic 2D sprite (crossovers + 2D exclusives).
 */
export function isSpeciesAllowedInSpriteMode(
  species: Pick<DigimonSpecies, 'id' | 'spriteId'>,
  mode: SpriteArtMode = getSpriteArtMode()
): boolean {
  if (mode === '2d') {
    return hasClassic2DSprite(species.id, species.spriteId);
  }
  return !is2DExclusiveSpecies(species.id);
}

export function filterDatabaseBySpriteMode(
  database: Record<string, DigimonSpecies>,
  mode: SpriteArtMode = getSpriteArtMode()
): Record<string, DigimonSpecies> {
  const out: Record<string, DigimonSpecies> = {};
  for (const [key, sp] of Object.entries(database)) {
    if (isSpeciesAllowedInSpriteMode(sp, mode)) {
      out[key] = sp;
    }
  }
  return Object.keys(out).length > 0 ? out : database;
}

function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministically maps a species ID into the active sprite mode's allowed roster.
 * Returns the original ID when it is already valid for the mode.
 */
export function resolveSpeciesIdForSpriteMode(
  speciesId: string,
  database: Record<string, DigimonSpecies>,
  mode: SpriteArtMode = getSpriteArtMode()
): string {
  const existing = database[speciesId];
  if (existing && isSpeciesAllowedInSpriteMode(existing, mode)) {
    return speciesId;
  }
  const targetStage = existing?.stage;
  const allAllowed = Object.values(database).filter(
    (sp) => sp.stage !== 'egg' && isSpeciesAllowedInSpriteMode(sp, mode)
  );
  if (allAllowed.length === 0) return speciesId;

  const sameStage = targetStage
    ? allAllowed.filter((sp) => sp.stage === targetStage)
    : [];
  const pool = sameStage.length > 0 ? sameStage : allAllowed;
  const idx = stableHash(`${mode}:${speciesId}`) % pool.length;
  return pool[idx].id;
}

/**
 * Determine whether a species should render using the Classic 2D sprite pack.
 * - Exclusive 2D species ALWAYS use their 2D sprite (even when user prefers HD).
 * - Crossover species follow the user's `spriteArtMode` preference ('hd' | '2d').
 */
export function shouldUseClassic2DSprite(
  mode: SpriteArtMode,
  speciesId?: string,
  spriteId?: string,
  hasHdSprite?: boolean
): boolean {
  const found = resolveClassic2DSprite(speciesId, spriteId);
  if (!found) return false;
  if (mode === '2d') return true;
  if (is2DExclusiveSpecies(speciesId) || !hasHdSprite) return true;
  return false;
}
