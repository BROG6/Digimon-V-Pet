import '@vitejs/plugin-react/preamble';
import {createRoot} from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import App from './App.tsx';
import { AuthBridgePage } from './components/AuthBridgePage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { isAssetPackEnabled, preloadAssetPacks } from './utils/assetPack';
import { applyPolishPrefs } from './utils/polishPrefs';
import './index.css';

applyPolishPrefs();


const isAuthBridgeMode =
  typeof window !== 'undefined' &&
  (window.location.pathname.startsWith('/auth-bridge') ||
    new URLSearchParams(window.location.search).get('authBridge') === '1');

if (!isAuthBridgeMode && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (Capacitor.isNativePlatform() || import.meta.env.DEV) {
    const hadController = !!navigator.serviceWorker.controller;
    Promise.all([
      navigator.serviceWorker.getRegistrations().then((regs) =>
        Promise.all(regs.map((r) => r.unregister()))
      ),
      'caches' in window
        ? caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
        : Promise.resolve(),
    ])
      .then(() => {
        if (hadController && !sessionStorage.getItem('digipet_sw_purged')) {
          sessionStorage.setItem('digipet_sw_purged', '1');
          window.location.reload();
        }
      })
      .catch(() => {});
  } else if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
}

const mountApp = () => {
  const rootEl = document.getElementById('root')!;
  rootEl.dataset.digipetMounted = '1';
  createRoot(rootEl).render(
    <ErrorBoundary>
      {isAuthBridgeMode ? <AuthBridgePage /> : <App />}
    </ErrorBoundary>
  );
};

if (isAssetPackEnabled()) {
  preloadAssetPacks().finally(mountApp);
} else {
  mountApp();
}
