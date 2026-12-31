import fs from 'fs';
import path from 'path';
import { execFileSync, execSync } from 'child_process';

const root = process.cwd();
const outDir = path.join(root, 'dist-html');
const releaseDir = path.join(root, 'release-html');
const shouldZip = process.argv.includes('--zip');

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf-8'));
const version = String(pkg.version || '1.0.0').trim();

function rewriteRelativePaths(content) {
  return content
    // Asset URLs inside JS/CSS/JSON strings and template literals
    .replace(/(["'`])\/assets\//g, '$1./assets/')
    .replace(/url\(\s*(["']?)\/assets\//g, 'url($1./assets/')
    // Root-relative local version check
    .replace(/(["'`])\/version\.json\1/g, '$1./version.json$1')
    // Avoid registering a root-scoped service worker on portals like itch.io or GitHub Pages subpaths
    .replace(
      /navigator\.serviceWorker\.register\(\s*(["'])\/sw\.js\1\s*\)/g,
      'Promise.resolve()'
    );
}

function walkFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

console.log(`[HTML Build] Building portable HTML5 bundle v${version}...`);
fs.rmSync(outDir, { recursive: true, force: true });

execSync('npx vite build', {
  stdio: 'inherit',
  env: {
    ...process.env,
    STATIC_HTML_BUILD: '1',
  },
});

const MIME_BY_EXT = {
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
};

function createBinaryPack(sourceDir, packOutputPath) {
  if (!fs.existsSync(sourceDir)) return { fileCount: 0, byteSize: 0 };
  const files = walkFiles(sourceDir).sort();
  if (files.length === 0) return { fileCount: 0, byteSize: 0 };

  const manifest = {};
  const chunks = [];
  let offset = 0;

  for (const fullPath of files) {
    const relFromOut = path.relative(outDir, fullPath).split(path.sep).join('/');
    const buf = fs.readFileSync(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_BY_EXT[ext] || 'application/octet-stream';
    manifest[relFromOut] = [offset, buf.length, mime];
    chunks.push(buf);
    offset += buf.length;
  }

  const headerBuf = Buffer.from(JSON.stringify(manifest), 'utf-8');
  const prefixBuf = Buffer.alloc(8);
  prefixBuf.write('DGPK', 0, 'ascii');
  prefixBuf.writeUInt32LE(headerBuf.length, 4);

  fs.mkdirSync(path.dirname(packOutputPath), { recursive: true });
  const fd = fs.openSync(packOutputPath, 'w');
  try {
    fs.writeSync(fd, prefixBuf);
    fs.writeSync(fd, headerBuf);
    for (const chunk of chunks) {
      fs.writeSync(fd, chunk);
    }
  } finally {
    fs.closeSync(fd);
  }

  // Remove the unpacked loose directory inside dist-html so file count drops dramatically
  fs.rmSync(sourceDir, { recursive: true, force: true });
  return { fileCount: files.length, byteSize: 8 + headerBuf.length + offset };
}

// Exclude temporary chat/reference screenshots if present
const aistudioDir = path.join(outDir, 'assets', 'aistudio');
if (fs.existsSync(aistudioDir)) {
  fs.rmSync(aistudioDir, { recursive: true, force: true });
}

// Pack high-file-count sprite & VFX directories into 3 lossless binary archives (DGPK)
// so itch.io's 1,000-file ZIP limit is easily satisfied without removing any content.
const packTargets = [
  { dir: path.join(outDir, 'assets', '2D Sprites'), out: path.join(outDir, 'packs', 'digitama.pack'), label: '2D Sprites' },
  { dir: path.join(outDir, 'assets', 'vfx'), out: path.join(outDir, 'packs', 'vfx.pack'), label: 'VFX Sheets' },
  { dir: path.join(outDir, 'assets', 'digidestined'), out: path.join(outDir, 'packs', 'digidestined.pack'), label: 'Digidestined Sheets' },
];
let totalPackedFiles = 0;
for (const target of packTargets) {
  const result = createBinaryPack(target.dir, target.out);
  totalPackedFiles += result.fileCount;
  if (result.fileCount > 0) {
    const mb = (result.byteSize / (1024 * 1024)).toFixed(2);
    console.log(`[HTML Build] Packed ${result.fileCount} ${target.label} files -> ${path.relative(outDir, target.out)} (${mb} MB)`);
  }
}

// Make manifest.webmanifest subpath-safe
const manifestPath = path.join(outDir, 'manifest.webmanifest');
if (fs.existsSync(manifestPath)) {
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    manifest.id = './';
    manifest.start_url = './';
    manifest.scope = './';
    if (Array.isArray(manifest.icons)) {
      manifest.icons = manifest.icons.map((icon) => ({
        ...icon,
        src: typeof icon.src === 'string' && icon.src.startsWith('/') ? `.${icon.src}` : icon.src,
      }));
    }
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
  } catch (err) {
    console.warn('[HTML Build] Could not rewrite manifest.webmanifest:', err);
  }
}

// Replace root-scoped service worker with a safe no-op script in portable builds
const swPath = path.join(outDir, 'sw.js');
if (fs.existsSync(swPath)) {
  fs.writeFileSync(
    swPath,
    '// Service worker disabled in portable HTML5 bundle for portal/subpath compatibility.\n',
    'utf-8'
  );
}

// Rewrite root-absolute URLs in generated HTML/JS/CSS bundles so subpaths (itch.io, GitHub Pages, etc.) work cleanly
const assetsOutDir = path.join(outDir, 'assets');
let patchedFiles = 0;
for (const file of walkFiles(assetsOutDir)) {
  if (!/\.(js|mjs|css|html|json)$/i.test(file)) continue;
  const original = fs.readFileSync(file, 'utf-8');
  const updated = rewriteRelativePaths(original);
  if (updated !== original) {
    fs.writeFileSync(file, updated, 'utf-8');
    patchedFiles += 1;
  }
}

const indexPath = path.join(outDir, 'index.html');
if (fs.existsSync(indexPath)) {
  const original = fs.readFileSync(indexPath, 'utf-8');
  const updated = rewriteRelativePaths(original)
    .replace(/href="\/(favicon\.ico|pwa-\d+x\d+\.png|pwa-maskable-\d+x\d+\.png|apple-touch-icon\.png|manifest\.webmanifest)"/g, 'href="./$1"');
  if (updated !== original) {
    fs.writeFileSync(indexPath, updated, 'utf-8');
    patchedFiles += 1;
  }
}

// Add short hosting guide inside the zip root
fs.writeFileSync(
  path.join(outDir, 'HOW_TO_HOST.txt'),
  [
    `DigiPet HTML5 Web Build v${version}`,
    '================================',
    '',
    'This folder is a self-contained static HTML5 web build with relative paths.',
    'Keep index.html and all asset folders together when uploading or sharing.',
    '',
    'Where you can upload the ZIP directly:',
    '- itch.io: Create/edit project -> Kind: HTML -> Upload digipet-html-latest.zip -> check "This file will be played in the browser".',
    '- Netlify Drop: Extract the zip and drag the folder onto https://app.netlify.com/drop',
    '- GitHub Pages: Extract the zip into your gh-pages branch or docs/ folder.',
    '- Cloudflare Pages / Vercel / Neocities: Upload the extracted files as a static site.',
    '',
    'Running locally on your computer:',
    '- Modern browsers restrict ES modules over file:// URLs.',
    '- Open a terminal in the extracted folder and run: npx serve .  (or python3 -m http.server 8080)',
    '- Then visit http://localhost:3000 or http://localhost:8080 in your browser.',
    '',
    'Note: Game progress saves automatically in your browser localStorage.',
    '',
  ].join('\n'),
  'utf-8'
);

console.log(`[HTML Build] Done. Patched ${patchedFiles} bundle file(s) for relative subpath hosting.`);

if (shouldZip) {
  fs.rmSync(releaseDir, { recursive: true, force: true });
  fs.mkdirSync(releaseDir, { recursive: true });
  const latestZip = path.join(releaseDir, 'digipet-html-latest.zip');
  const versionZip = path.join(releaseDir, `digipet-html-v${version}.zip`);

  let zipped = false;
  try {
    execFileSync('zip', ['-rq', latestZip, '.'], { cwd: outDir, stdio: 'inherit' });
    zipped = true;
  } catch {
    // Fallback to Python zipfile if system zip binary is unavailable
    try {
      const pyScript = [
        'import os, sys, zipfile',
        'src, dst = sys.argv[1], sys.argv[2]',
        'with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as zf:',
        '    for dirpath, _, filenames in os.walk(src):',
        '        for name in filenames:',
        '            full = os.path.join(dirpath, name)',
        '            arc = os.path.relpath(full, src)',
        '            zf.write(full, arc)',
      ].join('\n');
      execFileSync('python3', ['-c', pyScript, outDir, latestZip], { stdio: 'inherit' });
      zipped = true;
    } catch (pyErr) {
      console.error('[HTML Build] Neither `zip` nor `python3` was available to create the archive.', pyErr);
      process.exit(1);
    }
  }

  if (zipped) {
    fs.copyFileSync(latestZip, versionZip);
    const sizeMb = (fs.statSync(latestZip).size / (1024 * 1024)).toFixed(1);
    console.log(`[HTML Build] Created ${path.relative(root, latestZip)} (${sizeMb} MB) and ${path.relative(root, versionZip)}.`);
  }
}
