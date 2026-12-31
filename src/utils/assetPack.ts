declare const __USE_ASSET_PACKS__: boolean | undefined;

interface PackEntry {
  buffer: ArrayBuffer;
  offset: number;
  length: number;
  mime: string;
}

const PACK_FILES = [
  './packs/digitama.pack',
  './packs/vfx.pack',
  './packs/digidestined.pack',
] as const;

const packIndex = new Map<string, PackEntry>();
const blobUrlCache = new Map<string, string>();
let preloadPromise: Promise<void> | null = null;

export function isAssetPackEnabled(): boolean {
  return typeof __USE_ASSET_PACKS__ !== 'undefined' && __USE_ASSET_PACKS__ === true;
}

function normalizeAssetKey(rawUrl: string): string {
  const withoutOrigin = rawUrl.replace(/^https?:\/\/[^/]+/i, '');
  const clean = withoutOrigin.split(/[?#]/)[0].replace(/^\.?\//, '');
  try {
    return decodeURIComponent(clean);
  } catch {
    return clean;
  }
}

function parseBinaryPack(buffer: ArrayBuffer): number {
  if (buffer.byteLength < 8) return 0;
  const view = new DataView(buffer);
  const magic =
    String.fromCharCode(
      view.getUint8(0),
      view.getUint8(1),
      view.getUint8(2),
      view.getUint8(3)
    );
  if (magic !== 'DGPK') {
    throw new Error(`Invalid asset pack header: ${magic}`);
  }
  const headerLen = view.getUint32(4, true);
  const dataStart = 8 + headerLen;
  if (dataStart > buffer.byteLength) {
    throw new Error('Truncated asset pack header');
  }
  const headerBytes = new Uint8Array(buffer, 8, headerLen);
  const headerText = new TextDecoder('utf-8').decode(headerBytes);
  const manifest = JSON.parse(headerText) as Record<string, [number, number, string]>;
  let count = 0;
  for (const [key, meta] of Object.entries(manifest)) {
    const [offset, length, mime] = meta;
    packIndex.set(normalizeAssetKey(key), {
      buffer,
      offset: dataStart + offset,
      length,
      mime,
    });
    count += 1;
  }
  return count;
}

function updateLoadingOverlay(loadedBytes: number, totalBytes: number): void {
  if (typeof document === 'undefined') return;
  const root = document.getElementById('root');
  if (!root || root.dataset.digipetMounted === '1') return;

  let container = document.getElementById('digipet-pack-loader');
  if (!container) {
    container = document.createElement('div');
    container.id = 'digipet-pack-loader';
    container.style.cssText =
      'position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#020617;color:#e2e8f0;font-family:"Chakra Petch",sans-serif;z-index:9999;';
    container.innerHTML =
      '<div style="font-size:15px;letter-spacing:0.08em;text-transform:uppercase;font-weight:700;color:#fbbf24;">Loading DigiPet Assets</div>' +
      '<div style="width:220px;height:8px;border-radius:9999px;background:#1e293b;overflow:hidden;border:1px solid #334155;">' +
      '<div id="digipet-pack-bar" style="width:0%;height:100%;background:linear-gradient(90deg,#f59e0b,#ef4444);transition:width 120ms ease;"></div>' +
      '</div>' +
      '<div id="digipet-pack-pct" style="font-size:12px;color:#94a3b8;">Preparing sprites...</div>';
    root.appendChild(container);
  }

  const bar = document.getElementById('digipet-pack-bar');
  const pct = document.getElementById('digipet-pack-pct');
  if (totalBytes > 0) {
    const ratio = Math.min(100, Math.round((loadedBytes / totalBytes) * 100));
    if (bar) bar.style.width = `${ratio}%`;
    if (pct) pct.textContent = `${ratio}%`;
  }
}

async function fetchPackWithProgress(
  url: string,
  onProgress: (delta: number, total: number | null) => void
): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load ${url} (${res.status})`);
  }
  const contentLengthHeader = res.headers.get('content-length');
  const total = contentLengthHeader ? parseInt(contentLengthHeader, 10) : null;
  if (!res.body || typeof res.body.getReader !== 'function') {
    const buf = await res.arrayBuffer();
    onProgress(buf.byteLength, total ?? buf.byteLength);
    return buf;
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  let announcedTotal = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.byteLength;
      onProgress(value.byteLength, !announcedTotal && total ? total : null);
      if (total) announcedTotal = true;
    }
  }

  const merged = new Uint8Array(received);
  let pos = 0;
  for (const chunk of chunks) {
    merged.set(chunk, pos);
    pos += chunk.byteLength;
  }
  return merged.buffer;
}

/**
 * Loads binary sprite/VFX asset packs in portable HTML5 builds only.
 * In AI Studio dev, standard web server, and Android Capacitor builds this is an instant no-op.
 */
export function preloadAssetPacks(): Promise<void> {
  if (!isAssetPackEnabled() || typeof window === 'undefined') {
    return Promise.resolve();
  }
  if (preloadPromise) return preloadPromise;

  preloadPromise = (async () => {
    const fallbackEstimateBytes = 27 * 1024 * 1024;
    let totalBytes = 0;
    let loadedBytes = 0;
    updateLoadingOverlay(0, fallbackEstimateBytes);

    await Promise.all(
      PACK_FILES.map(async (packUrl) => {
        try {
          const buf = await fetchPackWithProgress(packUrl, (delta, knownTotal) => {
            loadedBytes += delta;
            if (knownTotal) totalBytes += knownTotal;
            updateLoadingOverlay(loadedBytes, Math.max(totalBytes, fallbackEstimateBytes));
          });
          parseBinaryPack(buf);
        } catch (err) {
          console.warn(`[AssetPack] Could not load ${packUrl}:`, err);
        }
      })
    );
  })();

  return preloadPromise;
}

/**
 * Resolves a public asset URL to a cached Blob URL when loaded from a binary HTML5 pack.
 * Returns the original URL untouched when packs are disabled or if the path is not packed.
 */
export function resolvePackedAssetUrl(url: string): string {
  if (!url || !isAssetPackEnabled() || packIndex.size === 0) return url;
  if (url.startsWith('blob:') || url.startsWith('data:')) return url;

  const key = normalizeAssetKey(url);
  const cachedBlob = blobUrlCache.get(key);
  if (cachedBlob) return cachedBlob;

  const entry = packIndex.get(key);
  if (!entry) return url;

  const slice = new Uint8Array(entry.buffer, entry.offset, entry.length);
  const blobUrl = URL.createObjectURL(new Blob([slice], { type: entry.mime }));
  blobUrlCache.set(key, blobUrl);
  return blobUrl;
}
