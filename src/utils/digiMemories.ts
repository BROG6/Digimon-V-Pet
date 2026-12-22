import { Capacitor } from '@capacitor/core';
import { DigiMemoryEntry, DigimonSpecies, PetState } from '../types/digimon';
import { NEW_DIGIMON_SPRITES } from './newDigimonSprites';
import { getEffectiveSpriteConfig, normalizeDigidestinedSheetPath } from './customSpriteManager';
import { resolveSpeakEndpointCandidates } from './appUpdater';
import { saveNativePngToGallery, shareNativePngImage } from './nativeOverlay';

export interface RenderedPngExport {
  dataUrl: string;
  objectUrl: string;
  blob: Blob;
  filename: string;
  downloaded: boolean;
  serverDownloadUrl?: string;
}

export function appendDigiMemory(
  pet: PetState,
  entry: Omit<DigiMemoryEntry, 'id' | 'timestamp'> & { timestamp?: number }
): PetState {
  const now = entry.timestamp ?? Date.now();
  const nextItem: DigiMemoryEntry = {
    id: `mem-${now}-${Math.random().toString(36).slice(2, 6)}`,
    kind: entry.kind,
    title: entry.title.slice(0, 60),
    subtitle: entry.subtitle.slice(0, 100),
    speciesId: entry.speciesId,
    digimonName: entry.digimonName.slice(0, 40),
    stage: entry.stage,
    timestamp: now,
    statSummary: entry.statSummary.slice(0, 80),
  };

  const prev = pet.companionSystems?.digiMemories || [];
  // Avoid duplicate identical milestone within 10 seconds
  if (
    prev.length > 0 &&
    prev[0].kind === nextItem.kind &&
    prev[0].title === nextItem.title &&
    prev[0].speciesId === nextItem.speciesId &&
    Math.abs(now - prev[0].timestamp) < 10_000
  ) {
    return pet;
  }

  return {
    ...pet,
    companionSystems: {
      ...(pet.companionSystems || {}),
      digiMemories: [nextItem, ...prev].slice(0, 16),
    },
  };
}

function loadImageTag(src: string, useCrossOrigin: boolean): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(val);
    };
    const timer = window.setTimeout(() => finish(null), 5000);
    const img = new Image();
    if (useCrossOrigin) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = src;
  });
}

export async function loadImageSafeForCanvas(rawSrc: string): Promise<{
  img: HTMLImageElement | null;
  revokeUrl: string | null;
}> {
  if (!rawSrc || typeof window === 'undefined') {
    return { img: null, revokeUrl: null };
  }

  if (rawSrc.startsWith('data:') || rawSrc.startsWith('blob:')) {
    const img = await loadImageTag(rawSrc, false);
    return { img, revokeUrl: null };
  }

  // Fetching to an ObjectURL keeps the sprite sheet same-origin and untainted on canvas export
  try {
    const res = await fetch(rawSrc, { mode: 'cors', credentials: 'same-origin' });
    if (res.ok) {
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const img = await loadImageTag(objUrl, false);
      if (img) {
        return { img, revokeUrl: objUrl };
      }
      URL.revokeObjectURL(objUrl);
    }
  } catch {
    // Fall through to standard Image load
  }

  const corsImg = await loadImageTag(rawSrc, true);
  if (corsImg) {
    return { img: corsImg, revokeUrl: null };
  }

  return { img: null, revokeUrl: null };
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  } catch {
    return null;
  }
}

export function revokePngExport(exp: RenderedPngExport | null | undefined): void {
  if (!exp?.objectUrl) return;
  try {
    URL.revokeObjectURL(exp.objectUrl);
  } catch {}
}

export function canvasToPngExportSync(
  canvas: HTMLCanvasElement,
  filename: string,
  autoTriggerDownload: boolean = true
): RenderedPngExport | null {
  if (typeof document === 'undefined') return null;

  let dataUrl = '';
  try {
    dataUrl = canvas.toDataURL('image/png');
  } catch {
    return null;
  }
  if (!dataUrl) return null;

  const blob = dataUrlToBlob(dataUrl);
  if (!blob) return null;

  let objectUrl = '';
  try {
    objectUrl = URL.createObjectURL(blob);
  } catch {
    objectUrl = dataUrl;
  }

  const downloaded = autoTriggerDownload
    ? triggerPngDownload(objectUrl, filename, dataUrl)
    : false;

  return {
    dataUrl,
    objectUrl,
    blob,
    filename,
    downloaded,
  };
}

export async function canvasToPngExport(
  canvas: HTMLCanvasElement,
  filename: string,
  autoTriggerDownload: boolean = true
): Promise<RenderedPngExport | null> {
  return canvasToPngExportSync(canvas, filename, autoTriggerDownload);
}

export async function uploadPngExportForDirectDownload(
  exported: RenderedPngExport
): Promise<string | null> {
  if (typeof window === 'undefined' || !exported.dataUrl) return null;

  const endpoints: string[] = [];
  if (typeof window.location?.origin === 'string' && window.location.origin.startsWith('http')) {
    endpoints.push('/api/export-png');
  }
  try {
    const speakUrls = resolveSpeakEndpointCandidates();
    for (const u of speakUrls) {
      const candidate = u.replace(/\/api\/digimon-speak\/?$/, '/api/export-png');
      if (candidate && !endpoints.includes(candidate)) {
        endpoints.push(candidate);
      }
    }
  } catch {}

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataUrl: exported.dataUrl,
          filename: exported.filename,
        }),
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (data?.ok && typeof data.downloadUrl === 'string') {
        const base = endpoint.startsWith('http')
          ? endpoint.replace(/\/api\/export-png\/?$/, '')
          : '';
        return `${base}${data.downloadUrl}`;
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

export function triggerPngDownload(
  source: Blob | string,
  filename: string,
  fallbackDataUrl?: string
): boolean {
  if (typeof document === 'undefined') return false;
  if (Capacitor.isNativePlatform()) {
    const nativeDataUrl =
      fallbackDataUrl || (typeof source === 'string' && source.startsWith('data:') ? source : '');
    if (nativeDataUrl) {
      void saveNativePngToGallery(nativeDataUrl, filename);
      return true;
    }
    return false;
  }
  try {
    let href = '';
    let temporaryObjectUrl: string | null = null;
    if (source instanceof Blob) {
      temporaryObjectUrl = URL.createObjectURL(source);
      href = temporaryObjectUrl;
    } else if (source.startsWith('data:')) {
      const parsed = dataUrlToBlob(source);
      if (parsed) {
        temporaryObjectUrl = URL.createObjectURL(parsed);
        href = temporaryObjectUrl;
      } else {
        href = source;
      }
    } else {
      href = source;
    }

    if (!href && fallbackDataUrl) {
      href = fallbackDataUrl;
    }
    if (!href) return false;

    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));

    window.setTimeout(() => {
      try {
        if (link.parentNode) link.parentNode.removeChild(link);
      } catch {}
    }, 2000);

    if (temporaryObjectUrl) {
      window.setTimeout(() => {
        try {
          URL.revokeObjectURL(temporaryObjectUrl!);
        } catch {}
      }, 60_000);
    }
    return true;
  } catch {
    return false;
  }
}

export async function savePngExportFile(
  exported: RenderedPngExport
): Promise<'picker' | 'gallery' | 'download' | 'failed'> {
  if (Capacitor.isNativePlatform()) {
    const nativeRes = await saveNativePngToGallery(exported.dataUrl, exported.filename);
    if (nativeRes?.success) {
      return 'gallery';
    }
    return 'failed';
  }

  if (typeof window !== 'undefined') {
    const picker = (window as unknown as {
      showSaveFilePicker?: (opts?: {
        suggestedName?: string;
        types?: Array<{ description?: string; accept: Record<string, string[]> }>;
      }) => Promise<{
        createWritable: () => Promise<{ write: (data: Blob) => Promise<void>; close: () => Promise<void> }>;
      }>;
    }).showSaveFilePicker;

    let isTopWindow = false;
    try {
      isTopWindow = window.self === window.top;
    } catch {
      isTopWindow = false;
    }

    if (isTopWindow && typeof picker === 'function') {
      try {
        const handle = await picker({
          suggestedName: exported.filename,
          types: [{ description: 'PNG Image', accept: { 'image/png': ['.png'] } }],
        });
        const writable = await handle.createWritable();
        await writable.write(exported.blob);
        await writable.close();
        return 'picker';
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return 'failed';
        }
      }
    }
  }

  const ok = triggerPngDownload(
    exported.objectUrl || exported.blob,
    exported.filename,
    exported.dataUrl
  );
  return ok ? 'download' : 'failed';
}

export async function shareOrCopyPngExport(
  exported: RenderedPngExport,
  mode: 'share' | 'copy'
): Promise<'shared' | 'copied' | 'unsupported' | 'failed'> {
  if (mode === 'share' && Capacitor.isNativePlatform()) {
    const ok = await shareNativePngImage(exported.dataUrl, exported.filename);
    return ok ? 'shared' : 'failed';
  }

  if (mode === 'share' && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([exported.blob], exported.filename, { type: 'image/png' });
      const canShareFiles =
        typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : true;
      if (canShareFiles) {
        await navigator.share({
          files: [file],
          title: exported.filename,
        });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'failed';
      }
    }
    return 'unsupported';
  }

  if (
    mode === 'copy' &&
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': exported.blob }),
      ]);
      return 'copied';
    } catch {
      return 'failed';
    }
  }

  return 'unsupported';
}

export async function renderDigiMemoryCardExport(params: {
  entry: DigiMemoryEntry;
  species?: DigimonSpecies;
  tamerName?: string;
  autoTriggerDownload?: boolean;
}): Promise<RenderedPngExport | null> {
  const { entry, species, tamerName, autoTriggerDownload = true } = params;
  const width = 760;
  const height = 440;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const accent = species?.colorTheme || '#38bdf8';

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#090f20');
  grad.addColorStop(0.55, '#111827');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle retro grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Outer card frame
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, width - 28, height - 28);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Sprite pedestal
  const boxX = 48;
  const boxY = 74;
  const boxSize = 244;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(boxX, boxY, boxSize, boxSize);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxSize, boxSize);

  const glow = ctx.createRadialGradient(
    boxX + boxSize / 2,
    boxY + boxSize / 2,
    12,
    boxX + boxSize / 2,
    boxY + boxSize / 2,
    115
  );
  glow.addColorStop(0, `${accent}44`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(boxX, boxY, boxSize, boxSize);

  // Draw Digimon sprite frame via isolated scratch canvas so taint can never break export
  let drewSprite = false;
  const lookupId = species?.spriteId || entry.speciesId;
  const effectiveCfg = getEffectiveSpriteConfig(lookupId) || NEW_DIGIMON_SPRITES[lookupId];
  if (effectiveCfg) {
    const frame = effectiveCfg.frames?.standing?.[0] || effectiveCfg.frames?.walking?.[0];
    const src = normalizeDigidestinedSheetPath(frame?.sheetPath || effectiveCfg.sheetPath);
    const { img, revokeUrl } = await loadImageSafeForCanvas(src);
    try {
      if (img && frame && frame.w > 0 && frame.h > 0) {
        const isRot90 = frame.rotate === 90 || frame.rotate === -90 || frame.rotate === 270;
        const srcDrawW = Math.max(1, isRot90 ? frame.h : frame.w);
        const srcDrawH = Math.max(1, isRot90 ? frame.w : frame.h);
        const scale = Math.min((boxSize - 36) / srcDrawW, (boxSize - 36) / srcDrawH);
        const drawW = Math.max(1, Math.round(srcDrawW * scale));
        const drawH = Math.max(1, Math.round(srcDrawH * scale));

        const scratch = document.createElement('canvas');
        scratch.width = drawW;
        scratch.height = drawH;
        const sctx = scratch.getContext('2d');
        if (sctx) {
          sctx.imageSmoothingEnabled = false;
          if (species?.spriteFilter && 'filter' in sctx) {
            try {
              sctx.filter = species.spriteFilter;
            } catch {}
          }
          if (frame.rotate) {
            sctx.save();
            sctx.translate(drawW * 0.5, drawH * 0.5);
            sctx.rotate((frame.rotate * Math.PI) / 180);
            const rw = frame.w * scale;
            const rh = frame.h * scale;
            sctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, -rw * 0.5, -rh * 0.5, rw, rh);
            sctx.restore();
          } else {
            sctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, 0, 0, drawW, drawH);
          }
          // Verify untainted before blitting to card canvas
          try {
            scratch.toDataURL('image/png');
            const dx = boxX + Math.round((boxSize - drawW) / 2);
            const dy = boxY + Math.round((boxSize - drawH) / 2);
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(scratch, dx, dy);
            ctx.restore();
            drewSprite = true;
          } catch {
            drewSprite = false;
          }
        }
      }
    } finally {
      if (revokeUrl) {
        try {
          URL.revokeObjectURL(revokeUrl);
        } catch {}
      }
    }
  }

  if (!drewSprite) {
    ctx.fillStyle = accent;
    ctx.font = 'bold 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(entry.digimonName.slice(0, 2).toUpperCase(), boxX + boxSize / 2, boxY + boxSize / 2 + 16);
    ctx.textAlign = 'left';
  }

  // Right-side typography
  const textX = 324;
  const kindLabel =
    entry.kind === 'evolution'
      ? 'DIGIVOLUTION MILESTONE'
      : entry.kind === 'raid_clear'
      ? 'WEEKLY RAID VICTORY'
      : entry.kind === 'adventure_clear'
      ? 'BIOME EXPEDITION CLEAR'
      : entry.kind === 'spire_clear'
      ? 'INFINITY SPIRE MILESTONE'
      : entry.kind === 'grand_prix_win'
      ? 'GRAND PRIX CHAMPIONSHIP'
      : entry.kind === 'trial_clear'
      ? 'ELEMENTAL TRIAL VICTORY'
      : 'COLOSSEUM STREAK';

  ctx.fillStyle = accent;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(kindLabel, textX, 92);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(entry.title.slice(0, 26), textX, 134);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '18px sans-serif';
  ctx.fillText(entry.subtitle.slice(0, 42), textX, 170);

  // Divider
  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.fillRect(textX, 194, 385, 2);

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`${entry.digimonName} · ${entry.stage.toUpperCase()}`, textX, 232);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '16px monospace';
  ctx.fillText(entry.statSummary.slice(0, 44), textX, 268);

  const dateLabel = new Date(entry.timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  ctx.fillStyle = '#67e8f9';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Tamer: ${(tamerName || 'Digidestined').slice(0, 22)} · ${dateLabel}`, textX, 312);

  // Bottom footer bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(48, 344, width - 96, 52);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.strokeRect(48, 344, width - 96, 52);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('DIGI-MEMORY ARCHIVE CARD', 68, 375);

  ctx.fillStyle = accent;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'right';
  ctx.fillText((species?.signatureMove.name || 'SIGNATURE').toUpperCase(), width - 68, 375);
  ctx.textAlign = 'left';

  const slug = entry.digimonName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'digimon';
  return canvasToPngExportSync(
    canvas,
    `digi-memory-${slug}-${entry.kind}.png`,
    autoTriggerDownload
  );
}

export async function renderDigiMemoryCardDataUrl(params: {
  entry: DigiMemoryEntry;
  species?: DigimonSpecies;
  tamerName?: string;
}): Promise<string> {
  const exported = await renderDigiMemoryCardExport(params);
  return exported?.dataUrl || '';
}
