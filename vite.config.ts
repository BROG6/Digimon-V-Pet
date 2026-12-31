import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

function readAndroidGradleVersion() {
  try {
    const gradlePath = path.resolve(import.meta.dirname, 'android/app/build.gradle');
    const content = fs.readFileSync(gradlePath, 'utf-8');
    const nameMatch = content.match(/versionName\s+["']([^"']+)["']/);
    const codeMatch = content.match(/versionCode\s+(\d+)/);
    return {
      versionName: nameMatch?.[1]?.trim() || '1.2.2',
      versionCode: codeMatch?.[1] ? parseInt(codeMatch[1], 10) : 122,
    };
  } catch {
    return { versionName: '1.2.2', versionCode: 122 };
  }
}

function portableStaticHtmlPlugin(): Plugin {
  return {
    name: 'digipet-portable-static-html',
    apply: 'build',
    transformIndexHtml(html) {
      return html
        .replace(
          /<script\s+type="module">\s*import\s+RefreshRuntime\s+from\s+["']\/@react-refresh["'];[\s\S]*?<\/script>\s*/i,
          ''
        )
        .replace(/href="\/apple-touch-icon\.png"/g, 'href="./apple-touch-icon.png"')
        .replace(/href="\/manifest\.webmanifest"/g, 'href="./manifest.webmanifest"');
    },
  };
}

export default defineConfig(() => {
  const gradleVersion = readAndroidGradleVersion();
  const isCapacitorBuild = process.env.CAPACITOR_BUILD === '1';
  const isStaticHtmlBuild = process.env.STATIC_HTML_BUILD === '1';

  return {
    base: isStaticHtmlBuild ? './' : '/',
    define: {
      __GRADLE_VERSION_NAME__: JSON.stringify(gradleVersion.versionName),
      __GRADLE_VERSION_CODE__: JSON.stringify(gradleVersion.versionCode),
      __APP_DEFAULT_URL__: JSON.stringify(
        process.env.APP_URL || 'https://ais-dev-hwfiiqh77iufzd3mdqoptd-750449911930.asia-northeast1.run.app'
      ),
      __USE_ASSET_PACKS__: JSON.stringify(isStaticHtmlBuild),
    },
    plugins: [
      react(),
      tailwindcss(),
      ...(isStaticHtmlBuild ? [portableStaticHtmlPlugin()] : []),
    ],
    build: {
      outDir: isStaticHtmlBuild ? 'dist-html' : 'dist',
      copyPublicDir: isCapacitorBuild || isStaticHtmlBuild,
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
        'lucide-react': path.resolve(import.meta.dirname, 'src/utils/lucideIcons.tsx'),
        'firebase/app': path.resolve(import.meta.dirname, 'src/utils/firebaseShims/app.ts'),
        'firebase/auth': path.resolve(import.meta.dirname, 'src/utils/firebaseShims/auth.ts'),
        'firebase/firestore': path.resolve(import.meta.dirname, 'src/utils/firebaseShims/firestore.ts'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
