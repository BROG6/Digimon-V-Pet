import { DigiMemoryEntry, DigimonSpecies, PetState } from '../types/digimon';
import { NEW_DIGIMON_SPRITES } from './newDigimonSprites';
import { getEffectiveSpriteConfig, normalizeDigidestinedSheetPath } from './customSpriteManager';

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

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function renderDigiMemoryCardDataUrl(params: {
  entry: DigiMemoryEntry;
  species?: DigimonSpecies;
  tamerName?: string;
}): Promise<string> {
  const { entry, species, tamerName } = params;
  const width = 760;
  const height = 440;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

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

  // Draw Digimon sprite frame if available
  const lookupId = species?.spriteId || entry.speciesId;
  const effectiveCfg = getEffectiveSpriteConfig(lookupId) || NEW_DIGIMON_SPRITES[lookupId];
  if (effectiveCfg) {
    const frame = effectiveCfg.frames?.standing?.[0] || effectiveCfg.frames?.walking?.[0];
    const src = normalizeDigidestinedSheetPath(frame?.sheetPath || effectiveCfg.sheetPath);
    const img = await loadImage(src);
    if (img && frame && frame.w > 0 && frame.h > 0) {
      const scale = Math.min((boxSize - 36) / frame.w, (boxSize - 36) / frame.h);
      const drawW = frame.w * scale;
      const drawH = frame.h * scale;
      const dx = boxX + (boxSize - drawW) / 2;
      const dy = boxY + (boxSize - drawH) / 2;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (species?.spriteFilter) {
        ctx.filter = species.spriteFilter;
      }
      ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, dx, dy, drawW, drawH);
      ctx.restore();
    }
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

  return canvas.toDataURL('image/png');
}

export function triggerPngDownload(dataUrl: string, filename: string): void {
  if (!dataUrl || typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
