import React, { useEffect, useMemo, useState } from 'react';
import {
  GoogleAuthProvider,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import { CheckCircle2, AlertTriangle, ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { GoogleGLogo } from './CloudSaveModal';

function getBridgeParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    state: (params.get('state') || '').trim(),
    mode: (params.get('mode') || 'android').trim(),
    origin: (params.get('origin') || '').trim(),
  };
}

export const AuthBridgePage: React.FC = () => {
  const { state, mode, origin } = useMemo(() => getBridgeParams(), []);
  const [status, setStatus] = useState<'ready' | 'signing_in' | 'completed' | 'error'>('ready');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [deepLinkUrl, setDeepLinkUrl] = useState<string | null>(null);

  const deliverCredentials = async (idToken?: string, accessToken?: string, email?: string | null) => {
    if (!idToken && !accessToken) {
      setStatus('error');
      setErrorMessage('Google sign-in completed, but no OAuth credential token was returned.');
      return;
    }

    setUserEmail(email || null);

    // 1. If opened as a local dev popup from http://localhost, postMessage directly back
    if (
      mode === 'popup' &&
      window.opener &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
    ) {
      try {
        window.opener.postMessage(
          {
            type: 'digipet_auth_bridge',
            state,
            idToken: idToken || '',
            accessToken: accessToken || '',
          },
          origin
        );
        setStatus('completed');
        window.setTimeout(() => {
          try {
            window.close();
          } catch {}
        }, 450);
        return;
      } catch {}
    }

    // 2. Best-effort single-use server handoff (allows automatic pickup in APK and external web builds)
    let handoffOk = false;
    if (state) {
      try {
        const res = await fetch('/api/auth-bridge/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state, idToken, accessToken }),
        });
        handoffOk = res.ok;
      } catch {}
    }

    // 2b. External HTML5 web build (e.g. itch.io / Netlify / GitHub Pages):
    // Do NOT trigger the Android deep link — the opener tab/iframe picks up tokens via polling.
    if (mode === 'web') {
      if (!handoffOk) {
        setStatus('error');
        setErrorMessage('Google sign-in succeeded, but could not send the session back to DigiPet. Please try again.');
        return;
      }
      setDeepLinkUrl(null);
      setStatus('completed');
      window.setTimeout(() => {
        try {
          window.close();
        } catch {}
      }, 650);
      return;
    }

    // 3. Build Android deep link callback URL
    const hashParams = new URLSearchParams();
    if (state) hashParams.set('state', state);
    if (idToken) hashParams.set('idToken', idToken);
    if (accessToken) hashParams.set('accessToken', accessToken);
    const appUri = `com.digipet.companion://auth-callback#${hashParams.toString()}`;
    setDeepLinkUrl(appUri);
    setStatus('completed');

    // Attempt automatic deep link return to DigiPet Android app
    window.setTimeout(() => {
      try {
        window.location.href = appUri;
      } catch {}
    }, 150);
  };

  // Handle return from signInWithRedirect fallback if used on mobile Chrome
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getRedirectResult(auth);
        if (cancelled || !res) return;
        const oauthCred = GoogleAuthProvider.credentialFromResult(res);
        await deliverCredentials(
          oauthCred?.idToken || undefined,
          oauthCred?.accessToken || undefined,
          res.user?.email
        );
      } catch (err: unknown) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.includes('auth/no-auth-event')) {
          setStatus('error');
          setErrorMessage(msg);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleStartGoogleSignIn = async () => {
    setStatus('signing_in');
    setErrorMessage(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const oauthCred = GoogleAuthProvider.credentialFromResult(result);
      await deliverCredentials(
        oauthCred?.idToken || undefined,
        oauthCred?.accessToken || undefined,
        result.user?.email
      );
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : String(err);
      if (
        raw.includes('auth/popup-blocked') ||
        raw.includes('auth/operation-not-supported-in-this-environment')
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirErr: unknown) {
          setStatus('error');
          setErrorMessage(redirErr instanceof Error ? redirErr.message : String(redirErr));
          return;
        }
      }
      setStatus('error');
      if (raw.includes('auth/popup-closed-by-user')) {
        setErrorMessage('Sign-in popup was closed before completing Google login. Tap Continue with Google to try again.');
      } else {
        setErrorMessage(raw);
      }
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex items-center justify-center p-5">
      <div className="w-full max-w-sm bg-slate-900 border-2 border-cyan-500/70 rounded-3xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-cyan-950 border border-cyan-500/50 flex items-center justify-center text-cyan-300 shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-pixel text-xs text-cyan-300 tracking-wide">
              DIGIPET GOOGLE SIGN-IN
            </h1>
            <p className="text-xs font-chakra text-slate-400 mt-0.5">
              Secure Google Cloud Save authentication
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="rounded-2xl bg-rose-950/60 border border-rose-500/50 p-3 flex items-start gap-2 text-rose-200 text-xs font-chakra">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {status === 'completed' ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-emerald-950/60 border border-emerald-500/50 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-300 font-chakra font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>Google Account Verified!</span>
              </div>
              {userEmail && (
                <p className="text-xs font-chakra text-emerald-100/90 pl-7 break-all">
                  {userEmail}
                </p>
              )}
              <p className="text-xs font-chakra text-slate-300 pt-1">
                {mode === 'web'
                  ? 'You are signed in! You can close this window and return to DigiPet.'
                  : "Returning you to DigiPet. If the app doesn't switch automatically, tap the button below."}
              </p>
            </div>

            {mode === 'web' ? (
              <button
                type="button"
                onClick={() => {
                  try {
                    window.close();
                  } catch {}
                }}
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-chakra font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Close This Window</span>
              </button>
            ) : deepLinkUrl ? (
              <a
                href={deepLinkUrl}
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-chakra font-bold text-sm flex items-center justify-center gap-2 shadow-lg"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Return to DigiPet App</span>
              </a>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs font-chakra text-slate-300 leading-relaxed">
              Tap below to verify your Google account in Chrome, then you&apos;ll be returned straight to DigiPet with Cloud Save linked.
            </p>

            <button
              type="button"
              disabled={status === 'signing_in'}
              onClick={handleStartGoogleSignIn}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-65 text-slate-900 font-chakra font-bold text-sm flex items-center justify-center gap-2.5 shadow-lg transition-all active:scale-[0.98] cursor-pointer"
            >
              {status === 'signing_in' ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-slate-700" />
                  <span>Opening Google Sign-In...</span>
                </>
              ) : (
                <>
                  <GoogleGLogo className="w-5 h-5" />
                  <span>Continue with Google</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
