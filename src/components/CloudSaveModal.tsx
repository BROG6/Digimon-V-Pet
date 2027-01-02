import React from 'react';
import { useModalBack } from './ModalBackContext';
import { User } from 'firebase/auth';
import {
  Cloud,
  CloudOff,
  CheckCircle2,
  RefreshCw,
  LogOut,
  Upload,
  Download,
  AlertTriangle,
  ShieldCheck,
  Smartphone,
  X,
  ArrowLeft,
} from 'lucide-react';
import { DIGIMON_DATABASE } from '../data/digidex';
import { PetState } from '../types/digimon';
import { CloudSaveSnapshot } from '../utils/cloudSave';
import { sound } from '../utils/audio';

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'conflict' | 'error';

interface CloudSaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  syncStatus: CloudSyncStatus;
  syncError: string | null;
  lastSyncedAt: number | null;
  localPet: PetState;
  cloudSnapshot: CloudSaveSnapshot | null;
  hasConflict: boolean;
  onSignInGoogle: () => void;
  onCancelSignIn?: () => void;
  onSignOutGoogle: () => void;
  onSaveNowToCloud: () => void;
  onRestoreFromCloud: () => void;
  onResolveUseCloud: () => void;
  onResolveKeepLocal: () => void;
}

function formatSyncTimestamp(ts: number | null | undefined): string {
  if (!ts || !Number.isFinite(ts)) return 'Never';
  try {
    return new Date(ts).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Recently';
  }
}

function describePetSummary(pet: PetState) {
  const species = DIGIMON_DATABASE[pet.currentSpeciesId];
  const displayName = pet.nickname?.trim() || species?.name || 'Digitama';
  const stageLabel = pet.isDead
    ? 'Memorian'
    : pet.stage === 'egg'
    ? 'Digitama'
    : pet.stage.toUpperCase();
  const dexCount = Array.isArray(pet.unlockedSpeciesIds) ? pet.unlockedSpeciesIds.length : 0;
  return {
    displayName,
    speciesName: species?.name || 'Egg',
    stageLabel,
    bits: pet.digiBits ?? 0,
    battlesWon: pet.lifetimeBattlesWon ?? pet.battlesWon ?? 0,
    dexCount,
  };
}

export const GoogleGLogo: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 5.04c1.64 0 3.12.56 4.28 1.66l3.21-3.21C17.55 1.69 14.97.6 12 .6 7.52.6 3.65 3.17 1.77 6.91l3.74 2.9C6.4 7.12 8.97 5.04 12 5.04z"
    />
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.82-.07-1.61-.21-2.37H12v4.49h6.44a5.5 5.5 0 0 1-2.39 3.61l3.7 2.87c2.16-1.99 3.74-4.93 3.74-8.6z"
    />
    <path
      fill="#FBBC05"
      d="M5.51 14.19a7.17 7.17 0 0 1 0-4.38L1.77 6.91a11.41 11.41 0 0 0 0 10.18l3.74-2.9z"
    />
    <path
      fill="#34A853"
      d="M12 23.4c3.24 0 5.96-1.07 7.95-2.91l-3.7-2.87c-1.07.72-2.44 1.15-4.25 1.15-3.03 0-5.6-2.08-6.49-4.77l-3.74 2.9C3.65 20.83 7.52 23.4 12 23.4z"
    />
  </svg>
);

export const CloudSaveModal: React.FC<CloudSaveModalProps> = ({
  isOpen,
  onClose,
  user,
  authReady,
  isSigningIn,
  syncStatus,
  syncError,
  lastSyncedAt,
  localPet,
  cloudSnapshot,
  hasConflict,
  onSignInGoogle,
  onCancelSignIn,
  onSignOutGoogle,
  onSaveNowToCloud,
  onRestoreFromCloud,
  onResolveUseCloud,
  onResolveKeepLocal,
}) => {
  const goBack = useModalBack();
  if (!isOpen) return null;

  const localSummary = describePetSummary(localPet);
  const cloudSummary = cloudSnapshot ? describePetSummary(cloudSnapshot.pet) : null;

  return (
    <div className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div data-dv-accent="cyan" className="dv-modal-card w-full max-w-md bg-slate-900 border-2 border-cyan-500/80 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="dv-modal-header bg-slate-800/95 px-4 py-3.5 border-b border-slate-700 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => goBack(() => {
                sound.playButton();
                onClose();
              })}
              className="p-1.5 rounded-xl bg-slate-700/70 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h2 className="font-pixel text-xs text-cyan-300 tracking-wide">
                {hasConflict ? 'CLOUD SAVE SYNC' : 'GOOGLE CLOUD SAVE'}
              </h2>
              <p className="text-[11px] font-chakra text-slate-400">
                Save your Digimon progress across devices
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            className="dv-modal-close p-1.5 rounded-xl bg-slate-700/70 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Close cloud save modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {syncError && (
            <div className="rounded-2xl bg-rose-950/60 border border-rose-500/50 p-3 flex items-start gap-2.5 text-rose-200 text-xs font-chakra">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">{syncError}</span>
            </div>
          )}

          {!authReady && (
            <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-300 font-chakra text-sm">
              <RefreshCw className="w-6 h-6 text-cyan-400 animate-spin" />
              <span>Checking Google account session...</span>
            </div>
          )}

          {/* Signed Out View */}
          {authReady && !user && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-cyan-300 font-pixel text-[10px]">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>PROTECT YOUR PARTNER DATA</span>
                </div>
                <p className="text-xs font-chakra text-slate-300 leading-relaxed">
                  Right now your Digimon ({localSummary.displayName}, {localSummary.bits} Bits) is stored only on this browser/device. Sign in with Google to automatically save your Digimon, DigiDex unlocks, furniture, and battle records to the cloud.
                </p>
              </div>

              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => {
                  sound.playButton();
                  onSignInGoogle();
                }}
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 font-chakra font-bold text-sm flex items-center justify-center gap-2.5 shadow-lg transition-all active:scale-[0.98] cursor-pointer"
              >
                {isSigningIn ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-slate-700" />
                    <span>Waiting for Google Sign-In...</span>
                  </>
                ) : (
                  <>
                    <GoogleGLogo className="w-5 h-5" />
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              {isSigningIn && (
                <div className="rounded-2xl bg-cyan-950/40 border border-cyan-500/35 p-3 text-center space-y-2">
                  <p className="text-[11px] font-chakra text-cyan-200/90">
                    Finish signing in inside your browser window, then return to DigiPet to link your Cloud Save.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      onCancelSignIn?.();
                    }}
                    className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-chakra font-semibold cursor-pointer"
                  >
                    Cancel Sign-In
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Conflict Resolution View */}
          {authReady && user && hasConflict && cloudSnapshot && cloudSummary && (
            <div className="space-y-3.5">
              <div className="rounded-2xl bg-amber-950/50 border border-amber-500/50 p-3 text-xs font-chakra text-amber-200">
                Both this device and your Google Cloud account have saved Digimon data. Choose which save to keep:
              </div>

              <div className="grid grid-cols-1 gap-3">
                {/* Cloud Save Option */}
                <div className="rounded-2xl bg-slate-950/90 border border-cyan-500/40 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-pixel text-[10px] text-cyan-300 flex items-center gap-1.5">
                      <Cloud className="w-3.5 h-3.5" />
                      GOOGLE CLOUD SAVE
                    </span>
                    <span className="text-[11px] font-chakra text-slate-400">
                      {formatSyncTimestamp(cloudSnapshot.serverUpdatedAtMs || cloudSnapshot.clientUpdatedAt)}
                    </span>
                  </div>
                  <div className="text-sm font-chakra font-bold text-white">
                    {cloudSummary.displayName}{' '}
                    <span className="text-xs font-normal text-amber-300">
                      ({cloudSummary.stageLabel})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] font-chakra text-slate-300 tabular-nums">
                    <span>🪙 {cloudSummary.bits} Bits</span>
                    <span>⚔️ {cloudSummary.battlesWon} Wins</span>
                    <span>📖 {cloudSummary.dexCount} DigiDex</span>
                  </div>
                  <button
                    type="button"
                    disabled={syncStatus === 'syncing'}
                    onClick={() => {
                      sound.playButton();
                      onResolveUseCloud();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Load Cloud Save onto This Device</span>
                  </button>
                </div>

                {/* Local Device Option */}
                <div className="rounded-2xl bg-slate-950/90 border border-slate-700 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-pixel text-[10px] text-amber-300 flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5" />
                      THIS DEVICE
                    </span>
                    <span className="text-[11px] font-chakra text-slate-400">Current</span>
                  </div>
                  <div className="text-sm font-chakra font-bold text-white">
                    {localSummary.displayName}{' '}
                    <span className="text-xs font-normal text-amber-300">
                      ({localSummary.stageLabel})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] font-chakra text-slate-300 tabular-nums">
                    <span>🪙 {localSummary.bits} Bits</span>
                    <span>⚔️ {localSummary.battlesWon} Wins</span>
                    <span>📖 {localSummary.dexCount} DigiDex</span>
                  </div>
                  <button
                    type="button"
                    disabled={syncStatus === 'syncing'}
                    onClick={() => {
                      sound.playButton();
                      onResolveKeepLocal();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/50 text-amber-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Keep This Device &amp; Overwrite Cloud</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Signed In & Active Sync View */}
          {authReady && user && !hasConflict && (
            <div className="space-y-4">
              {/* Google Profile Card */}
              <div className="rounded-2xl bg-slate-950/85 border border-slate-800 p-3.5 flex items-center gap-3">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Google avatar'}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full border-2 border-cyan-400/60 object-cover shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-cyan-950 border-2 border-cyan-400/60 flex items-center justify-center font-pixel text-xs text-cyan-200 shrink-0">
                    {(user.displayName || user.email || 'T')[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-chakra font-bold text-sm text-white truncate">
                    {user.displayName || 'Digimon Tamer'}
                  </div>
                  <div className="text-[11px] font-chakra text-slate-400 truncate">
                    {user.email}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-pixel text-[8px] shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  LINKED
                </span>
              </div>

              {/* Active Save & Sync Status */}
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-chakra">
                  <span className="font-bold text-slate-300">Auto Cloud Sync</span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-semibold ${
                      syncStatus === 'syncing'
                        ? 'text-amber-300'
                        : syncStatus === 'error'
                        ? 'text-rose-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {syncStatus === 'syncing' && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    {syncStatus === 'syncing'
                      ? 'Saving...'
                      : syncStatus === 'error'
                      ? 'Sync Issue'
                      : 'Active & Saved'}
                  </span>
                </div>

                <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 space-y-1">
                  <div className="text-xs font-chakra text-white font-bold">
                    Partner: {localSummary.displayName}{' '}
                    <span className="text-amber-300 font-normal">({localSummary.stageLabel})</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] font-chakra text-slate-400 tabular-nums">
                    <span>🪙 {localSummary.bits} Bits</span>
                    <span>⚔️ {localSummary.battlesWon} Wins</span>
                    <span>📖 {localSummary.dexCount} DigiDex</span>
                  </div>
                  <div className="text-[11px] font-chakra text-slate-500 pt-0.5">
                    Last Cloud Backup: {formatSyncTimestamp(lastSyncedAt)}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={syncStatus === 'syncing'}
                    onClick={() => {
                      sound.playButton();
                      onSaveNowToCloud();
                    }}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Save Now</span>
                  </button>
                  <button
                    type="button"
                    disabled={syncStatus === 'syncing' || !cloudSnapshot}
                    onClick={() => {
                      sound.playButton();
                      onRestoreFromCloud();
                    }}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-700 text-slate-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Load Cloud</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  onSignOutGoogle();
                }}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/40 text-slate-300 hover:text-rose-200 font-chakra font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of Google</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
