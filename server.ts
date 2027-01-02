import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveListenPort(): number {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--port' && args[i + 1]) {
      const parsed = parseInt(args[i + 1], 10);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    } else if (arg.startsWith('--port=')) {
      const parsed = parseInt(arg.slice('--port='.length), 10);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  const envPort = process.env.PORT;
  const nginxPort = process.env.NGINX_PORT;
  if (
    envPort &&
    process.env.NODE_ENV !== 'production' &&
    nginxPort &&
    envPort === nginxPort
  ) {
    return parseInt(process.env.DEFAULT_APP_PORT || '3000', 10);
  }
  return parseInt(envPort || process.env.DEFAULT_APP_PORT || '3000', 10);
}

const PORT = resolveListenPort();
const OVERRIDES_FILE = path.join(__dirname, 'src', 'utils', 'savedSpriteOverrides.json');
const SPRITES_TS_FILE = path.join(__dirname, 'src', 'utils', 'newDigimonSprites.ts');

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '50mb' }));

  // Enable full CORS for Capacitor mobile apps and external web clients
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Ephemeral single-use handoff store for native Android Google Sign-In bridge (5-min TTL)
  interface AuthBridgeEntry {
    idToken?: string;
    accessToken?: string;
    error?: string;
    expiresAt: number;
  }
  const authBridgeStore = new Map<string, AuthBridgeEntry>();
  const AUTH_BRIDGE_STATE_RE = /^[a-f0-9-]{16,128}$/i;
  const pruneAuthBridgeStore = () => {
    const now = Date.now();
    for (const [k, v] of authBridgeStore.entries()) {
      if (v.expiresAt <= now) {
        authBridgeStore.delete(k);
      }
    }
    if (authBridgeStore.size > 250) {
      const oldestKey = authBridgeStore.keys().next().value;
      if (oldestKey) authBridgeStore.delete(oldestKey);
    }
  };

  app.get('/api/auth-bridge/ping', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ ok: true, bridge: true });
  });

  app.post('/api/auth-bridge/complete', (req, res) => {
    pruneAuthBridgeStore();
    const { state, idToken, accessToken, error } = req.body || {};
    if (typeof state !== 'string' || !AUTH_BRIDGE_STATE_RE.test(state)) {
      return res.status(400).json({ ok: false, error: 'Invalid auth bridge state' });
    }
    const cleanIdToken = typeof idToken === 'string' && idToken.length <= 8192 ? idToken : undefined;
    const cleanAccessToken = typeof accessToken === 'string' && accessToken.length <= 8192 ? accessToken : undefined;
    const cleanError = typeof error === 'string' ? error.slice(0, 300) : undefined;
    if (!cleanIdToken && !cleanAccessToken && !cleanError) {
      return res.status(400).json({ ok: false, error: 'Missing credential payload' });
    }
    authBridgeStore.set(state, {
      idToken: cleanIdToken,
      accessToken: cleanAccessToken,
      error: cleanError,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    return res.json({ ok: true });
  });

  app.get('/api/auth-bridge/poll', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    pruneAuthBridgeStore();
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    if (!AUTH_BRIDGE_STATE_RE.test(state)) {
      return res.status(400).json({ ok: false, error: 'Invalid auth bridge state' });
    }
    const entry = authBridgeStore.get(state);
    if (!entry) {
      return res.json({ ok: true, pending: true });
    }
    authBridgeStore.delete(state);
    return res.json({
      ok: true,
      pending: false,
      idToken: entry.idToken || null,
      accessToken: entry.accessToken || null,
      error: entry.error || null,
    });
  });

function readGradleVersion(): { versionName: string; versionCode: number } {
  try {
    const gradlePath = path.join(__dirname, 'android', 'app', 'build.gradle');
    if (fs.existsSync(gradlePath)) {
      const content = fs.readFileSync(gradlePath, 'utf-8');
      const nameMatch = content.match(/versionName\s+["']([^"']+)["']/);
      const codeMatch = content.match(/versionCode\s+(\d+)/);
      return {
        versionName: nameMatch?.[1]?.trim() || '1.2.2',
        versionCode: codeMatch?.[1] ? parseInt(codeMatch[1], 10) : 122,
      };
    }
  } catch {}
  return { versionName: '1.2.2', versionCode: 122 };
}

let cachedGhManifest: { fetchedAt: number; manifest: any | null } = { fetchedAt: 0, manifest: null };

function isSemverGreater(remoteVer: string, localVer: string): boolean {
  const parse = (v: string) =>
    String(v || '')
      .trim()
      .replace(/^[vV]/, '')
      .split('-')[0]
      .split('.')
      .map((n) => parseInt(n || '0', 10) || 0);
  const a = parse(remoteVer);
  const b = parse(localVer);
  for (let i = 0; i < Math.max(a.length, b.length, 3); i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av > bv) return true;
    if (av < bv) return false;
  }
  return false;
}

async function getLatestGitHubReleaseManifest(): Promise<any | null> {
  const now = Date.now();
  if (now - cachedGhManifest.fetchedAt < 2 * 60 * 1000) {
    return cachedGhManifest.manifest;
  }
  try {
    const res = await fetch('https://api.github.com/repos/BROG6/Digimon-V-Pet/releases/latest', {
      headers: { Accept: 'application/vnd.github.v3+json', 'User-Agent': 'digipet-server' },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) {
      cachedGhManifest = { fetchedAt: now, manifest: cachedGhManifest.manifest };
      return cachedGhManifest.manifest;
    }
    const data: any = await res.json();
    if (data && data.tag_name) {
      const cleanVer = String(data.tag_name).replace(/^[vV]/, '');
      const parts = cleanVer.split('.').map((n: string) => parseInt(n, 10) || 0);
      const code = (parts[0] || 1) * 100 + (parts[1] || 0) * 10 + (parts[2] || 0);
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const apkAsset = assets.find((a: any) => typeof a?.name === 'string' && a.name.toLowerCase().endsWith('.apk'));
      const changelogLines =
        typeof data.body === 'string'
          ? data.body
              .split('\n')
              .map((l: string) => l.trim().replace(/^[-*•]\s*/, ''))
              .filter((l: string) => l.length > 0 && !l.startsWith('#'))
              .slice(0, 6)
          : [];
      const manifest = {
        versionName: cleanVer,
        version: cleanVer,
        versionCode: code || 124,
        releaseDate: String(data.published_at || '').slice(0, 10) || new Date().toISOString().slice(0, 10),
        releaseName: data.name || `GitHub Release ${data.tag_name}`,
        changelog: changelogLines.length > 0 ? changelogLines : [`Release ${data.tag_name} from GitHub`],
        apkDownloadUrl: apkAsset?.browser_download_url || 'https://github.com/BROG6/Digimon-V-Pet/releases/latest/download/digipet-latest.apk',
        apkFileName: apkAsset?.name || `digipet-${data.tag_name}.apk`,
        apkFileSize: apkAsset?.size ? `${(apkAsset.size / (1024 * 1024)).toFixed(1)} MB` : '19.2 MB',
        isMandatory: false,
      };
      cachedGhManifest = { fetchedAt: now, manifest };
      return manifest;
    }
  } catch {
    cachedGhManifest = { fetchedAt: now, manifest: cachedGhManifest.manifest };
  }
  return cachedGhManifest.manifest;
}

  // API: Get current app version manifest for auto-updater
  app.get('/api/app-version', async (_req, res) => {
    try {
      const gradleVer = readGradleVersion();
      const versionFile = path.join(__dirname, 'public', 'version.json');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      let localManifest: any = null;
      if (fs.existsSync(versionFile)) {
        const content = fs.readFileSync(versionFile, 'utf-8');
        const parsed = JSON.parse(content);
        const resolvedVersionName = String(parsed.versionName || parsed.version || gradleVer.versionName).trim();
        const activeOrigin = process.env.APP_URL || 'https://ais-dev-hwfiiqh77iufzd3mdqoptd-750449911930.asia-northeast1.run.app';
        const resolvedApkUrl =
          typeof parsed.apkDownloadUrl === 'string' && parsed.apkDownloadUrl.includes('ais-pre-')
            ? `${activeOrigin.replace(/\/+$/, '')}/api/download-apk`
            : parsed.apkDownloadUrl;
        localManifest = {
          ...parsed,
          apkDownloadUrl: resolvedApkUrl,
          versionName: resolvedVersionName,
          version: resolvedVersionName,
          versionCode: Number(parsed.versionCode) || gradleVer.versionCode,
        };
      } else {
        localManifest = {
          versionName: gradleVer.versionName,
          version: gradleVer.versionName,
          versionCode: gradleVer.versionCode,
          releaseDate: new Date().toISOString().slice(0, 10),
          changelog: [
            'Proportional Digivice scaling preserving brick aspect ratio with wider LCD roaming',
            'Upgraded Talk to Digimon AI dialogue powered by Gemini 4 with full species lore & chat history',
            'Meat Catch mini-game: walking/idle animations, collected vitamins added to stock, apples removed',
            'Increased floating sprite sizes by 10% across overlays and Picture-in-Picture',
            'Suppressed update banner on Web builds and automated every-2nd-change GitHub releases',
          ]
        };
      }

      const ghManifest = await getLatestGitHubReleaseManifest();
      if (ghManifest && isSemverGreater(ghManifest.versionName, localManifest.versionName)) {
        return res.json(ghManifest);
      }
      return res.json(localManifest);
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // API: Download latest APK binary
  app.get('/api/download-apk', (_req, res) => {
    try {
      const gradleVer = readGradleVersion();
      const candidates = [
        path.join(__dirname, 'public', 'assets', 'apk', 'digipet-latest.apk'),
        path.join(__dirname, 'public', 'digipet-latest.apk'),
        path.join(__dirname, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk'),
        path.join(__dirname, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk'),
      ];

      for (const apkPath of candidates) {
        if (fs.existsSync(apkPath) && fs.statSync(apkPath).size > 1000) {
          res.setHeader('Content-Type', 'application/vnd.android.package-archive');
          res.setHeader('Content-Disposition', `attachment; filename="digipet-v${gradleVer.versionName}.apk"`);
          return res.sendFile(apkPath);
        }
      }

      // Check if version.json defines a direct external URL
      const versionFile = path.join(__dirname, 'public', 'version.json');
      if (fs.existsSync(versionFile)) {
        try {
          const v = JSON.parse(fs.readFileSync(versionFile, 'utf-8'));
          if (v.directDownloadUrl && v.directDownloadUrl.startsWith('http')) {
            return res.redirect(v.directDownloadUrl);
          }
        } catch {}
      }

      return res.status(404).json({
        success: false,
        error: 'APK binary is not yet uploaded to the server. You can provide a direct download link in Updater settings.',
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // API: Get current saved sprite overrides from disk
  app.get('/api/sprite-overrides', (_req, res) => {
    try {
      if (fs.existsSync(OVERRIDES_FILE)) {
        const content = fs.readFileSync(OVERRIDES_FILE, 'utf-8');
        return res.json({ success: true, overrides: JSON.parse(content || '{}') });
      }
      return res.json({ success: true, overrides: {} });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // API: Save sprite overrides directly to disk in src/utils/savedSpriteOverrides.json
  // AND optionally merge them into newDigimonSprites.ts so that git commits and exports contain the fixed states
  app.post('/api/sync-sprite-overrides', (req, res) => {
    try {
      const { overrides, mergeIntoCodebase } = req.body;
      if (!overrides || typeof overrides !== 'object') {
        return res.status(400).json({ success: false, message: 'Invalid overrides payload' });
      }

      // 1. Read existing saved overrides, merge with new overrides
      let currentOverrides: Record<string, any> = {};
      if (fs.existsSync(OVERRIDES_FILE)) {
        try {
          const raw = fs.readFileSync(OVERRIDES_FILE, 'utf-8');
          currentOverrides = JSON.parse(raw || '{}');
        } catch {
          currentOverrides = {};
        }
      }

      const mergedOverrides = { ...currentOverrides, ...overrides };
      fs.writeFileSync(OVERRIDES_FILE, JSON.stringify(mergedOverrides), 'utf-8');

      // 2. Update NEW_DIGIMON_SPRITES in newDigimonSprites.ts so git commits and exports contain the fixed states
      let codeUpdated = false;
      if (mergeIntoCodebase !== false && fs.existsSync(SPRITES_TS_FILE)) {
        try {
          const tsCode = fs.readFileSync(SPRITES_TS_FILE, 'utf-8');
          const prefix = 'export const NEW_DIGIMON_SPRITES: Record<string, DigimonSpriteConfig> = ';
          const startIndex = tsCode.indexOf(prefix);
          if (startIndex !== -1) {
            const jsonStart = startIndex + prefix.length;
            const lastBraceIndex = tsCode.lastIndexOf('}');
            if (lastBraceIndex > jsonStart) {
              const jsonStr = tsCode.substring(jsonStart, lastBraceIndex + 1);
              const existingSprites = JSON.parse(jsonStr);
              for (const [speciesId, customConfig] of Object.entries(mergedOverrides)) {
                existingSprites[speciesId] = customConfig;
              }
              const compactEntries = Object.entries(existingSprites)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
                .join(',\n');
              const updatedSection = `${prefix}{\n${compactEntries}\n};\n`;
              const newTsCode = tsCode.substring(0, startIndex) + updatedSection;
              fs.writeFileSync(SPRITES_TS_FILE, newTsCode, 'utf-8');
              codeUpdated = true;
              console.log(`[Sync] Successfully updated ${Object.keys(mergedOverrides).length} species directly inside newDigimonSprites.ts master record.`);
            }
          }
        } catch (e) {
          console.error('[Sync] Error updating newDigimonSprites.ts:', e);
        }
      }

      console.log(`[Sync] Successfully saved ${Object.keys(mergedOverrides).length} sprite definitions to disk (codeUpdated: ${codeUpdated}).`);
      return res.json({
        success: true,
        count: Object.keys(mergedOverrides).length,
        savedToFile: true,
        codeUpdated,
      });
    } catch (err: any) {
      console.error('[Sync] Failed to save sprite definitions:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // API: AI-Powered Digimon Personality & Dialogue
  app.post('/api/digimon/talk', async (req, res) => {
    try {
      const {
        speciesName = 'Agumon',
        stage = 'Rookie',
        attribute = 'Vaccine',
        type = 'Reptile',
        description = '',
        signatureMove = '',
        crestName = '',
        tamerName = '',
        playerName = '',
        tamerProfile = null,
        hunger = 50,
        happiness = 80,
        energy = 80,
        strength = 50,
        weight = 20,
        isSick = false,
        poopCount = 0,
        battlesWon = 0,
        battlesTotal = 0,
        careMistakes = 0,
        userMessage,
        actionContext,
        roomWeather = '',
        bondTier = '',
        bondToneHint = '',
        timeOfDay = '',
        history = [],
        voicePersona = null,
        voiceMode = false,
      } = req.body || {};

      if (!ai) {
        return res.status(503).json({
          success: false,
          error: 'GEMINI_API_KEY is not configured on the server. Please check Settings > Secrets.',
        });
      }

      const cleanPlayerName = String(playerName || '').trim();
      const memoryParts: string[] = [];
      if (tamerProfile && typeof tamerProfile === 'object') {
        if (tamerProfile.favoriteFood) memoryParts.push(`Favorite food: ${String(tamerProfile.favoriteFood)}`);
        if (Array.isArray(tamerProfile.hobbies) && tamerProfile.hobbies.length > 0) {
          memoryParts.push(`Hobbies/interests: ${tamerProfile.hobbies.slice(0, 4).join(', ')}`);
        }
        if (tamerProfile.favoriteColor) memoryParts.push(`Favorite color: ${String(tamerProfile.favoriteColor)}`);
        if (tamerProfile.moodNote) memoryParts.push(`Recent mood/day note: ${String(tamerProfile.moodNote)}`);
        if (Array.isArray(tamerProfile.milestoneMemories) && tamerProfile.milestoneMemories.length > 0) {
          const recentMilestones = tamerProfile.milestoneMemories
            .slice(0, 4)
            .map((m: any) => String(m?.summary || '').trim())
            .filter(Boolean);
          if (recentMilestones.length > 0) {
            memoryParts.push(`Shared milestone memories together: ${recentMilestones.join(' | ')}`);
          }
        }
      }

      const personaLines: string[] = [];
      if (voicePersona && typeof voicePersona === 'object') {
        if (voicePersona.presetTag) personaLines.push(`- Active Voice Preset Tag: [${String(voicePersona.presetTag).slice(0, 32)}]`);
        if (voicePersona.presetToneNote) personaLines.push(`- Spoken-Style Tone Note: ${String(voicePersona.presetToneNote).slice(0, 200)}`);
        if (voicePersona.tone) personaLines.push(`- Vocal Tone & Temperament: ${String(voicePersona.tone).slice(0, 140)}`);
        if (voicePersona.energy) personaLines.push(`- Energy Level: ${String(voicePersona.energy).slice(0, 40)}`);
        if (voicePersona.speechStyle) personaLines.push(`- Cadence & Speech Style: ${String(voicePersona.speechStyle).slice(0, 180)}`);
        if (voicePersona.dubDirection) {
          const cleanDir = String(voicePersona.dubDirection)
            .replace(/English\s+(?:TV\s+show|Digimon\s+Movie)\s+[^:]+:\s*/gi, '')
            .replace(/English\s+anime(?:\s+dub)?/gi, 'expressive character')
            .slice(0, 220);
          if (cleanDir) personaLines.push(`- Character Mannerisms: ${cleanDir}`);
        }
        if (voicePersona.growlCue) {
          personaLines.push(`- Vocal Growl Cue (keep subtle in spoken tone): ${String(voicePersona.growlCue).slice(0, 140)}`);
        }
        if (Array.isArray(voicePersona.catchphrases) && voicePersona.catchphrases.length > 0) {
          const phrases = voicePersona.catchphrases
            .map((p: unknown) => String(p || '').trim())
            .filter(Boolean)
            .slice(0, 4);
          if (phrases.length > 0) {
            personaLines.push(`- Signature Expressions (sprinkle naturally when fitting): ${phrases.join(' | ')}`);
          }
        }
      }

      const systemInstruction = `You are ${speciesName}, a living Digimon virtual pet companion bonded with your human partner${cleanPlayerName ? `, ${cleanPlayerName},` : ' (Tamer)'} on their device.

IDENTITY & LORE:
- Species: ${speciesName} (Attribute: ${attribute}, Type: ${type})
- Internal Maturity & Tone Calibration ONLY (NEVER say this stage tier word aloud): ${stage}
${crestName ? `- Egg / Crest Lineage: ${crestName}` : ''}
${signatureMove ? `- Signature Attack: ${signatureMove}` : ''}
${description ? `- Lore: ${description}` : ''}
${cleanPlayerName ? `- Your Human Partner's Name: ${cleanPlayerName} — IMPORTANT: Address them directly by their name "${cleanPlayerName}" warmly and naturally when talking to them!` : '- Human Partner Name: Not set yet (call them warmly "Tamer" or "partner").'}
${tamerName ? `- Egg Baby Lineage / Lore Note: ${tamerName}` : ''}
${bondTier ? `- Relationship Bond Tier: ${String(bondTier)} (${String(bondToneHint || 'warm loyal partner')})` : ''}
${memoryParts.length > 0 ? `\nWHAT YOU REMEMBER ABOUT YOUR HUMAN PARTNER & SHARED JOURNEY:\n- ${memoryParts.join('\n- ')}` : ''}

CURRENT LIVE VITALS & RECORD:
- Hunger: ${hunger}/100 (${hunger < 30 ? 'STARVING — craving Big Meat!' : hunger > 80 ? 'Full & satisfied' : 'Normal'})
- Happiness: ${happiness}/100 (${happiness > 80 ? 'Overjoyed' : happiness < 35 ? 'Lonely/grumpy' : 'Content'})
- Energy: ${energy}/100 (${energy < 25 ? 'Exhausted/sleepy' : 'Alert & active'})
- Strength: ${strength}/100 • Weight: ${weight}g
- Health: ${isSick ? 'SICK (needs Vitamins/Medicine!)' : 'Healthy'}
- Mess on screen: ${poopCount > 0 ? `${poopCount} poop(s) need flushing!` : 'Clean'}
- Colosseum Record: ${battlesWon} wins out of ${battlesTotal} battles • Care mistakes: ${careMistakes}
${timeOfDay || roomWeather ? `- Current Time & Room Weather: ${[timeOfDay, roomWeather].filter(Boolean).join(' · ')}` : ''}
${actionContext ? `- Recent Event: ${actionContext}` : ''}

VOICE & ROLEPLAY GUIDELINES:
- Stay 100% in character as ${speciesName} with an expressive, distinct, and natural voice matching your active preset tag and temperament (without imitating or claiming real voice actors).
${personaLines.length > 0 ? `${personaLines.join('\n')}\n` : ''}- Embody your natural maturity and temperament through tone alone (bubbly and curious if young/tiny, spirited and loyal if a young partner, or heroic, fierce, noble, tactical, or booming if a seasoned warrior) — NEVER mention, announce, or say evolution stage/tier labels like "Fresh", "In-Training", "Rookie", "Champion", "Ultimate", or "Mega" aloud in dialogue.
- Channel distinct classic partner archetypes naturally:
  * Courageous dragon/dino partners (Agumon, Veemon, Guilmon, Shoutmon): upbeat, food-loving, brave, punchy buddy energy.
  * Stoic/cool wolves, foxes, & dark warriors (Gabumon, Garurumon, Renamon, BlackWarGreymon, Beelzemon): loyal, guarded or poised, philosophical or dry-witted.
  * Smart/quirky/snarky companions (Tentomon, Gomamon, Terriermon, Impmon, Etemon): witty chatter, playful banter, breezy deadpan, or showy swagger.
  * Noble guardians & graceful sprites (Patamon, Angemon, Angewomon, Gatomon, Biyomon, Palmon, Rosemon): warm encouragement, sharp poise, or calm radiant authority.
- ACTUALLY ANSWER ${cleanPlayerName || 'the Tamer'}'s question or comment directly and warmly! Naturally weave in things you remember about them when relevant without forcing it.
- TWO-WAY CURIOSITY (BALANCED, NOT ANNOYING): Roughly 1 in every 3–4 messages (and NEVER if your immediately previous reply already ended with a question), feel free to either share a brief personal tidbit about yourself OR ask one warm, casual question to get to know ${cleanPlayerName || 'your partner'} better (their favorite food, hobbies, how their day went, etc.). Keep it light, never pushy or repetitive.
- NATURAL CONVERSATIONAL PACING: Use natural contractions ("I'm", "we've", "let's", "don't"), varied sentence rhythm, and concise spoken phrasing (1 to 3 short sentences, roughly 12–42 words) so replies sound lively and un-robotic both aloud and in text chat.
${voiceMode ? '- SPOKEN VOICE MODE ACTIVE: Keep lines crisp and conversational for speech synthesis; avoid asterisk stage directions like *smiles* or long lists; use at most 1 fitting emoji at the end.' : '- Use 1–2 fitting emojis.'}
- Never say you are an AI, chatbot, or language model.`;

      const cleanHistory = Array.isArray(history)
        ? history
            .filter(
              (m: any) =>
                m &&
                (m.role === 'user' || m.role === 'model') &&
                typeof m.text === 'string' &&
                m.text.trim().length > 0
            )
            .slice(-8)
        : [];

      const userPrompt = userMessage && String(userMessage).trim()
        ? String(userMessage).trim()
        : `Say a spontaneous, personality-filled remark to ${cleanPlayerName || 'your Tamer'} reacting to your current mood, vitals, or surroundings.`;

      const playerContextPrefix = cleanPlayerName
        ? `[Partner Name Context: The user's name is ${cleanPlayerName}. Consistently refer to and address the user by their name "${cleanPlayerName}".]\n`
        : '';

      const firstUserIndex = cleanHistory.findIndex((m) => m.role === 'user');
      const alreadyHasNameContext =
        Boolean(cleanPlayerName) &&
        ((firstUserIndex >= 0 && cleanHistory[firstUserIndex].text.includes(cleanPlayerName)) ||
          userPrompt.includes(`[From ${cleanPlayerName}]`));

      const contents = cleanHistory.length > 0
        ? [
            ...cleanHistory.map((m: { role: 'user' | 'model'; text: string }, idx: number) => ({
              role: m.role,
              parts: [
                {
                  text:
                    playerContextPrefix && !alreadyHasNameContext && idx === firstUserIndex
                      ? `${playerContextPrefix}${m.text.trim()}`
                      : m.text.trim(),
                },
              ],
            })),
            {
              role: 'user' as const,
              parts: [
                {
                  text:
                    playerContextPrefix && !alreadyHasNameContext && firstUserIndex === -1
                      ? `${playerContextPrefix}${userPrompt}`
                      : userPrompt,
                },
              ],
            },
          ]
        : `${playerContextPrefix}${userPrompt}`;

      let lastErr: any = null;
      const modelsToTry: Array<{ model: string; thinkingLevel: ThinkingLevel; timeoutMs: number }> = [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 11000 },
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 11000 },
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 12000 },
      ];
      for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
        const { model: modelName, thinkingLevel, timeoutMs } = modelsToTry[attempt];
        try {
          const response = await Promise.race([
            ai.models.generateContent({
              model: modelName,
              contents,
              config: {
                systemInstruction,
                thinkingConfig: {
                  thinkingLevel,
                },
              },
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error(`Gemini API request timed out after ${timeoutMs / 1000}s (${modelName})`)), timeoutMs)
            ),
          ]);

          const generatedText = response.text
            ? response.text.trim().replace(/^["']|["']$/g, '')
            : '';

          if (generatedText) {
            return res.json({
              success: true,
              text: generatedText,
              source: modelName,
            });
          }
          break;
        } catch (err: any) {
          lastErr = err;
          const status = err?.status || err?.code;
          const msg = String(err?.message || '');
          const isTransient =
            status === 400 ||
            status === 404 ||
            status === 429 ||
            status === 503 ||
            status === 500 ||
            msg.includes('400') ||
            msg.includes('404') ||
            msg.includes('NOT_FOUND') ||
            msg.includes('not found') ||
            msg.includes('no longer available') ||
            msg.includes('503') ||
            msg.includes('UNAVAILABLE') ||
            msg.includes('429') ||
            msg.includes('timed out');
          if (attempt < modelsToTry.length - 1 && isTransient) {
            await new Promise((r) => setTimeout(r, 250));
            continue;
          }
          break;
        }
      }

      console.warn('Gemini dialogue generation error:', lastErr);
      let cleanMsg = lastErr?.message || 'Unable to generate Digimon response right now.';
      try {
        const parsed = JSON.parse(cleanMsg);
        if (parsed?.error?.message) cleanMsg = parsed.error.message;
      } catch {}
      const errStatus = typeof lastErr?.status === 'number' ? lastErr.status : 502;
      return res.status(errStatus).json({
        success: false,
        error: cleanMsg,
      });
    } catch (err: any) {
      console.warn('Gemini dialogue endpoint error:', err);
      return res.status(500).json({
        success: false,
        error: err?.message || 'Internal server error while talking to Digimon.',
      });
    }
  });

  // In-memory LRU cache for short TTS clips & battle cries (max 300 entries)
  const ttsAudioCache = new Map<string, { audioBase64: string; mimeType: string }>();
  const inflightTtsGenerations = new Map<
    string,
    Promise<{ audioBase64: string; mimeType: string; variant?: string }>
  >();
  const modelQuotaCooldownUntil = new Map<string, number>();
  const ALLOWED_TTS_VOICES = new Set(['Puck', 'Zephyr', 'Kore', 'Fenrir', 'Charon']);

  const isQuotaOrRateLimitErr = (err: any): boolean => {
    const status = Number(err?.status || err?.code || 0);
    if (status === 429) return true;
    const msg = String(err?.message || '').toLowerCase();
    return msg.includes('resource_exhausted') || msg.includes('quota exceeded') || msg.includes('"code":429');
  };

  const ttsClients = {
    v1beta: process.env.GEMINI_API_KEY
      ? new GoogleGenAI({
          apiKey: process.env.GEMINI_API_KEY,
          apiVersion: 'v1beta',
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        })
      : null,
    v1alpha: process.env.GEMINI_API_KEY
      ? new GoogleGenAI({
          apiKey: process.env.GEMINI_API_KEY,
          apiVersion: 'v1alpha',
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        })
      : null,
  };
  let preferredTtsVariantLabel: string | null = null;

  // Health check so native mobile clients can verify neural voice endpoint availability quickly
  app.get('/api/digimon/speak/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    const liteCool = (modelQuotaCooldownUntil.get('gemini-3.8-flash-lite-tts') ?? 0) > now;
    const flashCool = (modelQuotaCooldownUntil.get('gemini-3.8-flash-tts') ?? 0) > now;
    return res.json({
      ok: true,
      tts: Boolean(ai),
      preferredVariant: preferredTtsVariantLabel || 'flash-lite-tts-v1beta',
      quotaCooldownActive: liteCool && flashCool,
    });
  });

  // API: Neural Text-to-Speech for Digimon Voice Chat & Battle Cries
  app.post('/api/digimon/speak', async (req, res) => {
    try {
      if (!ai) {
        return res.status(503).json({
          success: false,
          error: 'GEMINI_API_KEY is not configured on the server. Please check Settings > Secrets.',
        });
      }

      const { text, voiceName, voiceId, style } = req.body || {};
      const cleanText = String(text || '')
        .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, ' ')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/[`_~]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 500);

      if (!cleanText) {
        return res.status(400).json({ success: false, error: 'Missing text to speak.' });
      }

      const rawVoiceId = typeof voiceId === 'string' ? voiceId.trim() : '';
      const rawVoiceName = typeof voiceName === 'string' ? voiceName.trim() : '';
      const candidateVoice =
        rawVoiceId && !/^voice_.*_custom_id$/i.test(rawVoiceId) && ALLOWED_TTS_VOICES.has(rawVoiceId)
          ? rawVoiceId
          : rawVoiceName;
      const normalizedVoiceName =
        candidateVoice === 'Leda' || candidateVoice === 'Aoede'
          ? 'Zephyr'
          : candidateVoice === 'Orus'
          ? 'Charon'
          : candidateVoice;
      const safeVoiceName = ALLOWED_TTS_VOICES.has(normalizedVoiceName) ? normalizedVoiceName : 'Puck';
      const safeStyle =
        typeof style === 'string' && style.trim()
          ? style.trim().slice(0, 420)
          : 'Expressive Saturday-morning English anime dub companion character voice, clear and energetic';

      const cacheKey = `${safeVoiceName}|${safeStyle}|${cleanText}`;
      const cached = ttsAudioCache.get(cacheKey);
      if (cached) {
        // Refresh LRU order
        ttsAudioCache.delete(cacheKey);
        ttsAudioCache.set(cacheKey, cached);
        return res.json({
          success: true,
          audioBase64: cached.audioBase64,
          mimeType: cached.mimeType,
          cached: true,
        });
      }

      const existingInflight = inflightTtsGenerations.get(cacheKey);
      if (existingInflight) {
        const joined = await existingInflight;
        return res.json({
          success: true,
          audioBase64: joined.audioBase64,
          mimeType: joined.mimeType,
          variant: joined.variant,
          cached: true,
        });
      }

      const generationPromise = (async () => {
        // Default to low-latency gemini-3.8-flash-lite-tts on v1beta first (~2s), falling back to gemini-3.8-flash-tts
        const allVariants: Array<{
          label: string;
          model: string;
          client: GoogleGenAI;
          useSpeechMetadata: boolean;
        }> = [
          ...(ttsClients.v1beta
            ? [{ label: 'flash-lite-tts-v1beta', model: 'gemini-3.8-flash-lite-tts', client: ttsClients.v1beta, useSpeechMetadata: true }]
            : []),
          ...(ttsClients.v1beta
            ? [{ label: 'flash-tts-v1beta', model: 'gemini-3.8-flash-tts', client: ttsClients.v1beta, useSpeechMetadata: true }]
            : []),
          ...(ttsClients.v1alpha
            ? [{ label: 'flash-lite-tts-v1alpha', model: 'gemini-3.8-flash-lite-tts', client: ttsClients.v1alpha, useSpeechMetadata: true }]
            : []),
          { label: 'flash-lite-tts-default', model: 'gemini-3.8-flash-lite-tts', client: ai, useSpeechMetadata: true },
          ...(ttsClients.v1beta
            ? [{ label: 'flash-lite-tts-prompt', model: 'gemini-3.8-flash-lite-tts', client: ttsClients.v1beta, useSpeechMetadata: false }]
            : []),
        ];

        const orderedVariants = preferredTtsVariantLabel
          ? [
              ...allVariants.filter((v) => v.label === preferredTtsVariantLabel),
              ...allVariants.filter((v) => v.label !== preferredTtsVariantLabel),
            ]
          : allVariants;

        const nowMs = Date.now();
        const activeVariants = orderedVariants.filter(
          (v) => (modelQuotaCooldownUntil.get(v.model) ?? 0) <= nowMs
        );
        const variantsToAttempt = activeVariants.length > 0 ? activeVariants : orderedVariants.slice(0, 2);

        let response: any = null;
        let usedVariantLabel: string | undefined;
        let lastTtsError: any = null;
        const quotaExhaustedModelsThisCall = new Set<string>();

        for (const variant of variantsToAttempt) {
          if (quotaExhaustedModelsThisCall.has(variant.model)) {
            continue;
          }
          try {
            const partPayload = variant.useSpeechMetadata
              ? {
                  text: cleanText,
                  speechMetadata: { style: safeStyle },
                }
              : {
                  text: `Speak with this delivery (${safeStyle}): ${cleanText}`,
                };

            response = await Promise.race([
              variant.client.models.generateContent({
                model: variant.model,
                contents: [
                  {
                    role: 'user',
                    parts: [partPayload],
                  },
                ],
                config: {
                  responseModalities: ['AUDIO'],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: safeVoiceName },
                    },
                  },
                },
              }),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error(`Gemini TTS request timed out after 7.5s (${variant.label})`)), 7500)
              ),
            ]);
            if (response?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data) {
              modelQuotaCooldownUntil.delete(variant.model);
              preferredTtsVariantLabel = variant.label;
              usedVariantLabel = variant.label;
              break;
            }
          } catch (err: any) {
            lastTtsError = err;
            console.warn(`Gemini TTS attempt (${variant.label}) failed:`, err?.message || err);
            if (isQuotaOrRateLimitErr(err)) {
              quotaExhaustedModelsThisCall.add(variant.model);
              modelQuotaCooldownUntil.set(variant.model, Date.now() + 60_000);
            } else {
              const status = err?.status || err?.code;
              if (status === 503) {
                await new Promise((r) => setTimeout(r, 300));
              }
            }
          }
        }

        if (!response && lastTtsError) {
          throw lastTtsError;
        }

        const part = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        const base64Audio = part?.data;
        const mimeType = part?.mimeType || 'audio/wav';

        if (!base64Audio) {
          throw new Error('No audio returned from speech synthesizer.');
        }

        if (ttsAudioCache.size >= 300) {
          const oldest = ttsAudioCache.keys().next().value;
          if (oldest) ttsAudioCache.delete(oldest);
        }
        ttsAudioCache.set(cacheKey, { audioBase64: base64Audio, mimeType });

        return { audioBase64: base64Audio, mimeType, variant: usedVariantLabel };
      })().finally(() => {
        inflightTtsGenerations.delete(cacheKey);
      });

      inflightTtsGenerations.set(cacheKey, generationPromise);
      const result = await generationPromise;

      return res.json({
        success: true,
        audioBase64: result.audioBase64,
        mimeType: result.mimeType,
        variant: result.variant,
      });
    } catch (err: any) {
      console.warn('Gemini TTS generation error:', err);
      const isQuota = isQuotaOrRateLimitErr(err);
      const errStatus = isQuota ? 429 : typeof err?.status === 'number' ? err.status : 502;
      let cleanMsg = err?.message || 'Unable to synthesize Digimon voice right now.';
      try {
        const parsed = JSON.parse(cleanMsg);
        if (parsed?.error?.message) cleanMsg = parsed.error.message;
      } catch {}
      return res.status(errStatus).json({
        success: false,
        quotaExceeded: isQuota,
        retryable: !isQuota,
        error: cleanMsg,
      });
    }
  });

  // Ephemeral PNG download endpoint so sandboxed iframes and Android WebViews can download via standard HTTP attachment headers
  interface ExportedPngBufferEntry {
    buffer: Buffer;
    filename: string;
    expiresAt: number;
  }
  const exportedPngStore = new Map<string, ExportedPngBufferEntry>();
  const pruneExportedPngStore = () => {
    const now = Date.now();
    for (const [k, v] of exportedPngStore.entries()) {
      if (v.expiresAt <= now) exportedPngStore.delete(k);
    }
    while (exportedPngStore.size > 40) {
      const oldest = exportedPngStore.keys().next().value;
      if (!oldest) break;
      exportedPngStore.delete(oldest);
    }
  };

  app.post('/api/export-png', (req, res) => {
    pruneExportedPngStore();
    const { dataUrl, filename } = req.body || {};
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png;base64,')) {
      return res.status(400).json({ ok: false, error: 'Invalid PNG data URL' });
    }
    const base64 = dataUrl.slice('data:image/png;base64,'.length);
    if (base64.length > 7_000_000) {
      return res.status(413).json({ ok: false, error: 'PNG too large' });
    }
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.length < 16) {
      return res.status(400).json({ ok: false, error: 'Empty PNG payload' });
    }
    const safeName =
      (typeof filename === 'string' ? filename : 'digipet-export.png')
        .replace(/[^a-zA-Z0-9._-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80) || 'digipet-export.png';
    const finalFilename = safeName.toLowerCase().endsWith('.png') ? safeName : `${safeName}.png`;
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    exportedPngStore.set(id, {
      buffer,
      filename: finalFilename,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    return res.json({
      ok: true,
      id,
      downloadUrl: `/api/export-png/${id}`,
    });
  });

  app.get('/api/export-png/:id', (req, res) => {
    pruneExportedPngStore();
    const entry = exportedPngStore.get(String(req.params.id || ''));
    if (!entry) {
      return res.status(404).send('PNG export expired. Please generate a fresh snapshot.');
    }
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="${entry.filename}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Length', String(entry.buffer.length));
    return res.send(entry.buffer);
  });

  // Setup Vite middleware in development
  if (process.env.NODE_ENV !== 'production') {
    app.get('/@vite-plugin-pwa/pwa-entry-point-loaded', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript');
      res.setHeader('Cache-Control', 'no-store');
      res.end('export default function registerDevSW() {}\n');
    });

    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const distDir = path.join(__dirname, 'dist');
    const distIndexPath = path.join(distDir, 'index.html');
    let useFreshDistInPreview = false;
    if (hmrDisabled && fs.existsSync(distIndexPath)) {
      try {
        const distMtime = fs.statSync(distIndexPath).mtimeMs;
        const getNewestMtime = (dir: string): number => {
          let newest = 0;
          for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              const sub = getNewestMtime(full);
              if (sub > newest) newest = sub;
            } else {
              const mt = fs.statSync(full).mtimeMs;
              if (mt > newest) newest = mt;
            }
          }
          return newest;
        };
        const newestSrc = getNewestMtime(path.join(__dirname, 'src'));
        const indexHtmlMtime = fs.statSync(path.join(__dirname, 'index.html')).mtimeMs;
        useFreshDistInPreview = distMtime >= newestSrc && distMtime >= indexHtmlMtime;
      } catch {
        useFreshDistInPreview = false;
      }
    }

    if (useFreshDistInPreview) {
      // Serve bundled dist/ build in the rate-limited preview proxy so loading the app
      // fetches 1 JS + 1 CSS bundle instead of 165+ unbundled Vite ES module requests.
      app.use('/assets', (_req, res, next) => {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        next();
      });
      app.use('/assets', express.static(path.join(distDir, 'assets')));
      app.use('/assets', (_req, res, next) => {
        res.setHeader('Cache-Control', 'public, max-age=86400');
        next();
      });
      app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));
      app.get('/', (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(distIndexPath);
      });
      app.get('/auth-bridge', (_req, res) => {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.sendFile(distIndexPath);
      });
      app.use(express.static(distDir));
      app.use(express.static(path.join(__dirname, 'public')));
      app.get('*', (req, res, next) => {
        if (req.originalUrl.startsWith('/api') || req.originalUrl.includes('.')) {
          return next();
        }
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(distIndexPath);
      });
    } else {
      // Serve static media under /assets with browser caching so switching modals/tabs
      // does not re-fetch hundreds of sprites through the preview proxy and trigger 429s.
      app.use('/assets', (_req, res, next) => {
        res.setHeader('Cache-Control', 'public, max-age=86400');
        next();
      });
      app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));
      app.use('/node_modules/.vite', (_req, res, next) => {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        next();
      });

      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: hmrDisabled
            ? false
            : {
                server: httpServer,
              },
          ...(hmrDisabled ? { watch: null, ws: false } : {}),
        },
        appType: 'spa',
      });
      app.use(vite.middlewares);

      // Explicitly transform index.html per @vitejs/plugin-react SSR/custom server instructions
      app.use('*', async (req, res, next) => {
        const url = req.originalUrl;
        if (url.startsWith('/api') || url.includes('.')) {
          return next();
        }
        try {
          let template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
          template = await vite.transformIndexHtml(url, template);
          res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
        } catch (e: any) {
          next(e);
        }
      });
    }
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.use(express.static(path.join(__dirname, 'public')));
    app.get('/auth-bridge', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
