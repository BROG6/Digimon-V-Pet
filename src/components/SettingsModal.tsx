import React, { useEffect, useState } from 'react';
import { useModalBack } from './ModalBackContext';
import {
  ArrowLeft,
  Bell,
  BellOff,
  BookOpen,
  Check,
  Cloud,
  Download,
  ExternalLink,
  EyeOff,
  Lock,
  Monitor,
  Moon,
  Radio,
  RotateCcw,
  Settings,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Swords,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import type { User } from 'firebase/auth';
import { ATTACK_ELEMENT_META } from '../data/battleTechniques';
import { AttackElement, JukeboxTrackId, PartnerAuraId, PetState } from '../types/digimon';
import { sound } from '../utils/audio';
import { JUKEBOX_TRACKS } from '../utils/jukeboxAudio';
import { battleSoundLibrary } from '../utils/battleSoundLibrary';
import { DayNightPreference } from '../utils/dayNightCycle';
import { PolishPrefKey, usePolishPrefs } from '../utils/polishPrefs';
import type { HandheldScreenPrefs, SeasonalOverlayMode, ShellFinishMode } from '../utils/handheldExtras';
import {
  DIGIVICE_SHELL_SPECS,
  LCD_THEME_SPECS,
  getActiveLcdThemeSpec,
  getActiveShellThemeId,
  getLcdThemeProgress,
  hasMiniGameMedalForTheme,
  isLcdThemeUnlocked,
  isShellThemeUnlocked,
} from '../utils/legacyAndThemes';
import {
  PARTNER_AURA_SPECS,
  getActivePartnerAura,
  isPartnerAuraUnlocked,
} from '../utils/companionAddons';
import {
  DEFAULT_OVERLAY_SCALE,
  MAX_OVERLAY_SCALE,
  MIN_OVERLAY_SCALE,
  OVERLAY_SCALE_CHANGED_EVENT,
  getSavedOverlayScale,
  setSavedOverlayScale,
} from '../utils/petOverlayEngine';
import { syncNativeOverlayScale } from '../utils/nativeOverlay';
import { CloudSyncStatus, GoogleGLogo } from './CloudSaveModal';
import { ClassicLcdBackdrop } from './ClassicLcdBackdrop';
import {
  BEZEL_VARIANT_SPECS,
  type DigiviceBezelVariant,
} from '../utils/lcdAmbience';
import {
  DIGIVICE_MODEL_COLORWAYS,
  DIGIVICE_MODEL_SPECS,
  getActiveModelColorway,
  type DigiviceModelId,
} from '../utils/digiviceModels';
import {
  formatBirthdayLabel,
  getDaysUntilBirthday,
  isTamerBirthdayToday,
} from '../utils/realWorldAwareness';
import { CLASSIC_2D_STATS } from '../data/classic2dCatalog';
import {
  is2DExclusiveEgg,
  is2DExclusiveSpecies,
  setSpriteArtMode,
  useSpriteArtMode,
} from '../utils/classic2dSprites';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isMuted: boolean;
  onToggleMasterSound: () => void;
  battleSfxEnabled: boolean;
  onToggleBattleSfx: () => void;
  alertsEnabled: boolean;
  onToggleCareAlerts: () => void;
  dayNightPref: DayNightPreference;
  isNightMode: boolean;
  onCycleDayNight: () => void;
  oledModeEnabled?: boolean;
  onToggleOledMode?: () => void;
  onEnterOledBlackout?: () => void;
  extraTopPad: number;
  onToggleExtraTopPad: () => void;
  onOpenUpdates: () => void;
  hasUpdateAvailable?: boolean;
  cloudUser?: User | null;
  cloudSyncStatus?: CloudSyncStatus;
  onOpenCloudSave?: () => void;
  onOpenFloatMenu?: () => void;
  isFloatOverlayActive?: boolean;
  isFloatAway?: boolean;
  floatPermNeeded?: boolean;
  onOpenFreePlayDigidex?: () => void;
  isFreePlayActive?: boolean;
  freePlaySpeciesName?: string;
  freePlayStage?: string;
  onExitFreePlay?: () => void;
  onMakeFreePlayPermanent?: () => void;
  pet?: PetState;
  onSelectShellTheme?: (shellId: string) => void;
  onSelectLcdTheme?: (lcdId: string) => void;
  bezelVariant?: DigiviceBezelVariant;
  onSelectBezelVariant?: (variant: DigiviceBezelVariant) => void;
  deviceModel?: DigiviceModelId;
  deviceModelColors?: Partial<Record<Exclude<DigiviceModelId, 'brick'>, string>>;
  onSelectDeviceModel?: (model: DigiviceModelId) => void;
  onSelectDeviceModelColor?: (model: Exclude<DigiviceModelId, 'brick'>, colorId: string) => void;
  lcdAmbienceEnabled?: boolean;
  onToggleLcdAmbience?: () => void;
  onSelectAura?: (auraId: PartnerAuraId) => void;
  onSelectJukeboxTrack?: (trackId: JukeboxTrackId | null) => void;
  screenPrefs?: HandheldScreenPrefs;
  onChangeScreenPrefs?: (next: HandheldScreenPrefs) => void;
  sceneJukeboxPins?: Record<string, JukeboxTrackId | null>;
  onPinSceneJukebox?: (sceneId: string, trackId: JukeboxTrackId | null) => void;
  onUpdateTamerBirthday?: (birthday: string) => void;
}

const PREVIEW_ELEMENTS: AttackElement[] = [
  'fire',
  'ice',
  'air',
  'nature',
  'holy',
  'dark',
  'hand',
  'weapon',
  'filth',
  'neutral',
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  isMuted,
  onToggleMasterSound,
  battleSfxEnabled,
  onToggleBattleSfx,
  alertsEnabled,
  onToggleCareAlerts,
  dayNightPref,
  isNightMode,
  onCycleDayNight,
  oledModeEnabled = false,
  onToggleOledMode,
  onEnterOledBlackout,
  extraTopPad,
  onToggleExtraTopPad,
  onOpenUpdates,
  hasUpdateAvailable = false,
  cloudUser = null,
  cloudSyncStatus = 'idle',
  onOpenCloudSave,
  onOpenFloatMenu,
  isFloatOverlayActive = false,
  isFloatAway = false,
  floatPermNeeded = false,
  onOpenFreePlayDigidex,
  isFreePlayActive = false,
  freePlaySpeciesName = '',
  freePlayStage = '',
  onExitFreePlay,
  onMakeFreePlayPermanent,
  pet,
  onSelectShellTheme,
  onSelectLcdTheme,
  bezelVariant = 'brick',
  onSelectBezelVariant,
  deviceModel = 'brick',
  deviceModelColors,
  onSelectDeviceModel,
  onSelectDeviceModelColor,
  lcdAmbienceEnabled = false,
  onToggleLcdAmbience,
  onSelectAura,
  onSelectJukeboxTrack,
  screenPrefs,
  onChangeScreenPrefs,
  sceneJukeboxPins,
  onPinSceneJukebox,
  onUpdateTamerBirthday,
}) => {
  const goBack = useModalBack();
  const [previewElement, setPreviewElement] = useState<AttackElement>('fire');
  const [confirmPermanent, setConfirmPermanent] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'audio' | 'style' | 'device' | 'account'>('audio');
  const [polishPrefs, setPolishPrefValue, setAllPolishPrefValues] = usePolishPrefs();
  const [styleSubTab, setStyleSubTab] = useState<'shells' | 'lcd' | 'auras'>('shells');
  const spriteArtMode = useSpriteArtMode();
  const [floatScale, setFloatScale] = useState<number>(() => getSavedOverlayScale());

  useEffect(() => {
    setConfirmPermanent(false);
  }, [isOpen, isFreePlayActive]);

  useEffect(() => {
    if (!isOpen) return;
    setFloatScale(getSavedOverlayScale());
    const onScaleChanged = () => setFloatScale(getSavedOverlayScale());
    window.addEventListener(OVERLAY_SCALE_CHANGED_EVENT, onScaleChanged);
    return () => window.removeEventListener(OVERLAY_SCALE_CHANGED_EVENT, onScaleChanged);
  }, [isOpen]);

  const handleChangeFloatScale = (nextRaw: number) => {
    const saved = setSavedOverlayScale(nextRaw);
    setFloatScale(saved);
    syncNativeOverlayScale(saved).catch(() => {});
  };

  if (!isOpen) return null;

  const canPreviewBattleSfx = !isMuted && battleSfxEnabled;

  return (
    <div className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div
        data-dv-accent="cyan"
        className="dv-modal-card w-full max-w-md bg-slate-900 border-2 border-cyan-500/80 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
      >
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
              <h2 className="font-pixel text-xs text-cyan-300 tracking-wide">DIGIVICE SETTINGS</h2>
              <p className="text-[11px] font-chakra text-slate-400 truncate">
                Audio library, battle SFX &amp; device preferences
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.playButton();
              onClose();
            }}
            className="dv-modal-close p-1.5 rounded-xl bg-slate-700/70 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Primary Category Tabs */}
        <div className="px-4 pt-2.5 pb-2 bg-slate-900/95 border-b border-slate-800 shrink-0">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                setActiveTab('audio');
              }}
              className={`min-h-[36px] px-1.5 py-1 rounded-lg text-[11px] font-chakra font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                activeTab === 'audio' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5 shrink-0" />
              <span>Audio</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                setActiveTab('style');
              }}
              className={`min-h-[36px] px-1.5 py-1 rounded-lg text-[11px] font-chakra font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                activeTab === 'style' ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Style</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                setActiveTab('device');
              }}
              className={`min-h-[36px] px-1.5 py-1 rounded-lg text-[11px] font-chakra font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                activeTab === 'device' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>Device</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                setActiveTab('account');
              }}
              className={`min-h-[36px] px-1.5 py-1 rounded-lg text-[11px] font-chakra font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                activeTab === 'account' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Cloud className="w-3.5 h-3.5 shrink-0" />
              <span>Account</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Google Account & Cloud Save Section */}
          {activeTab === 'account' && onOpenCloudSave && (
            <section className="rounded-2xl bg-slate-950/75 border border-cyan-500/35 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-pixel text-[10px] text-cyan-300 flex items-center gap-1.5">
                  <Cloud className="w-3.5 h-3.5 text-cyan-400" />
                  GOOGLE CLOUD SAVE
                </span>
                {cloudUser && (
                  <span
                    className={`text-[9px] font-pixel px-2 py-0.5 rounded-md border ${
                      cloudSyncStatus === 'error'
                        ? 'bg-rose-950/80 border-rose-500/40 text-rose-300'
                        : cloudSyncStatus === 'syncing'
                        ? 'bg-amber-950/80 border-amber-500/40 text-amber-300'
                        : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
                    }`}
                  >
                    {cloudSyncStatus === 'syncing'
                      ? 'SYNCING'
                      : cloudSyncStatus === 'error'
                      ? 'ISSUE'
                      : 'SYNCED'}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  onClose();
                  onOpenCloudSave();
                }}
                className="w-full flex items-center justify-between gap-3 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 px-3 py-2.5 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {cloudUser?.photoURL ? (
                    <img
                      src={cloudUser.photoURL}
                      alt={cloudUser.displayName || 'Google avatar'}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full border border-cyan-400/60 shrink-0 object-cover"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0">
                      <GoogleGLogo className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-chakra font-bold text-sm text-slate-100 truncate">
                      {cloudUser ? cloudUser.displayName || 'Google Tamer' : 'Sign in with Google'}
                    </div>
                    <div className="text-[11px] font-chakra text-slate-400 truncate">
                      {cloudUser
                        ? cloudUser.email || 'Auto cloud backup enabled'
                        : 'Back up Digimon, DigiDex & Bits across devices'}
                    </div>
                  </div>
                </div>
                <span className="font-pixel text-[9px] px-2 py-1 rounded-lg bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 shrink-0">
                  {cloudUser ? 'MANAGE' : 'LOGIN'}
                </span>
              </button>
            </section>
          )}

          {/* Tamer Birthday Card */}
          {activeTab === 'account' && onUpdateTamerBirthday && (() => {
            const bday = pet?.tamerProfile?.tamerBirthday || '';
            const isToday = isTamerBirthdayToday(bday);
            const daysLeft = getDaysUntilBirthday(bday);
            return (
              <section className="rounded-2xl bg-slate-950/75 border border-amber-500/35 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[10px] text-amber-300">
                    🎂 TAMER BIRTHDAY
                  </span>
                  {bday && (
                    <span
                      className={`text-[10px] font-chakra font-bold ${
                        isToday ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      {isToday
                        ? 'Today! +35% Training XP'
                        : `${formatBirthdayLabel(bday)} · in ${daysLeft}d`}
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-chakra text-slate-400">
                  Your Digimon will wish you a Happy Birthday and give +35% bonus Training XP all day.
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={bday}
                    onChange={(e) => {
                      sound.playButton();
                      onUpdateTamerBirthday(e.target.value);
                    }}
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none text-sm font-chakra text-slate-100 [color-scheme:dark]"
                    aria-label="Your birthday"
                  />
                  {bday && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        onUpdateTamerBirthday('');
                      }}
                      className="min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-chakra font-bold text-slate-300 cursor-pointer shrink-0"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </section>
            );
          })()}

          {/* Audio & Battle Sound Library Section */}
          {activeTab === 'audio' && (
          <section className="rounded-2xl bg-slate-950/75 border border-slate-800 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-[10px] text-cyan-300 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                AUDIO &amp; BATTLE SOUND LIBRARY
              </span>
              {isMuted && (
                <span className="text-[10px] font-chakra font-bold px-2 py-0.5 rounded-md bg-rose-950/80 border border-rose-500/40 text-rose-300">
                  MASTER MUTED
                </span>
              )}
            </div>

            {/* Master Sound Switch */}
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-cyan-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-chakra font-bold text-sm text-slate-100">Master Sound</div>
                  <div className="text-[11px] font-chakra text-slate-400">
                    Controls all Digivice chimes, UI buttons &amp; game audio
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={!isMuted}
                onClick={onToggleMasterSound}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  !isMuted
                    ? 'bg-cyan-500 border-cyan-300'
                    : 'bg-slate-700 border-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    !isMuted ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Separate Battle Attack SFX Switch */}
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/90 border border-amber-500/30 px-3 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <Swords
                  className={`w-4 h-4 shrink-0 ${
                    battleSfxEnabled ? 'text-amber-400' : 'text-slate-500'
                  }`}
                />
                <div className="min-w-0">
                  <div className="font-chakra font-bold text-sm text-slate-100 flex items-center gap-1.5">
                    <span>Battle Attack SFX</span>
                    <span className="text-[9px] font-pixel px-1.5 py-0.5 rounded bg-amber-950/70 border border-amber-500/40 text-amber-300">
                      {battleSfxEnabled ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <div className="text-[11px] font-chakra text-slate-400">
                    Elemental physical &amp; ranged attack sounds in Colosseum &amp; Adventure
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={battleSfxEnabled}
                onClick={onToggleBattleSfx}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  battleSfxEnabled
                    ? 'bg-amber-500 border-amber-300'
                    : 'bg-slate-700 border-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    battleSfxEnabled ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Sound Library Preview Tester */}
            <div className="rounded-xl bg-slate-900/70 border border-slate-800/90 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-chakra">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Elemental SFX Sound Check
                </span>
                <span className="text-slate-400">
                  {ATTACK_ELEMENT_META[previewElement].label}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PREVIEW_ELEMENTS.map((el) => {
                  const meta = ATTACK_ELEMENT_META[el];
                  const selected = previewElement === el;
                  return (
                    <button
                      key={el}
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        setPreviewElement(el);
                      }}
                      className={`px-2 py-1 rounded-lg border text-[10px] font-pixel transition-all cursor-pointer ${
                        selected
                          ? `${meta.badgeClass} ring-1 ring-white/50 scale-[1.03]`
                          : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                      }`}
                    >
                      {meta.shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={!canPreviewBattleSfx}
                  onClick={() => battleSoundLibrary.playPreview('melee', previewElement)}
                  className={`py-2 px-2.5 rounded-xl border font-chakra font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                    canPreviewBattleSfx
                      ? 'bg-orange-950/60 hover:bg-orange-900/70 border-orange-500/50 text-orange-200 cursor-pointer active:scale-95'
                      : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>Test Physical</span>
                </button>
                <button
                  type="button"
                  disabled={!canPreviewBattleSfx}
                  onClick={() => battleSoundLibrary.playPreview('ranged', previewElement)}
                  className={`py-2 px-2.5 rounded-xl border font-chakra font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                    canPreviewBattleSfx
                      ? 'bg-cyan-950/60 hover:bg-cyan-900/70 border-cyan-500/50 text-cyan-200 cursor-pointer active:scale-95'
                      : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Test Ranged</span>
                </button>
              </div>
              {!canPreviewBattleSfx && (
                <p className="text-[10px] font-chakra text-slate-500 text-center">
                  {isMuted
                    ? 'Enable Master Sound above to preview attack SFX.'
                    : 'Enable Battle Attack SFX above to preview elemental sounds.'}
                </p>
              )}
            </div>

            {/* Partner Pixel Jukebox */}
            {onSelectJukeboxTrack && (
              <div className="rounded-xl bg-slate-900/75 border border-indigo-500/35 p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-chakra">
                  <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-indigo-400" />
                    Partner Pixel Jukebox
                  </span>
                  <span className="text-slate-400">
                    {pet?.companionSystems?.jukeboxTrackId ? 'Playing + Buff Active' : 'Muted / Off'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      onSelectJukeboxTrack(null);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-left font-chakra text-xs flex items-center justify-between cursor-pointer transition-colors ${
                      !pet?.companionSystems?.jukeboxTrackId
                        ? 'bg-slate-800 border-cyan-400 text-white font-bold'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    <span>Jukebox Off (Use Room Ambience)</span>
                    {!pet?.companionSystems?.jukeboxTrackId && <Check className="w-3.5 h-3.5 text-cyan-300" />}
                  </button>
                  {JUKEBOX_TRACKS.map((track) => {
                    const active = pet?.companionSystems?.jukeboxTrackId === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          onSelectJukeboxTrack(active ? null : track.id);
                        }}
                        className={`min-h-[42px] px-3 py-1.5 rounded-lg border text-left font-chakra text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          active
                            ? 'bg-indigo-500/20 border-indigo-400 text-white'
                            : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className={`font-bold truncate ${active ? track.accentClass : 'text-slate-200'}`}>
                            {track.name}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {track.buffLabel} · {track.subtitle}
                          </div>
                        </div>
                        {active && <Check className="w-3.5 h-3.5 text-indigo-300 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                {onPinSceneJukebox && pet && (() => {
                  const activeScene = getActiveLcdThemeSpec(pet);
                  const pinned = sceneJukeboxPins?.[activeScene.id] ?? '';
                  return (
                    <div className="space-y-1.5 pt-2 border-t border-indigo-500/20">
                      <div className="text-[11px] font-chakra font-bold text-slate-300">
                        Pin Track to {activeScene.name}
                      </div>
                      <select
                        value={pinned || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          onPinSceneJukebox(activeScene.id, val ? (val as JukeboxTrackId) : null);
                          sound.playButton();
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-chakra text-slate-100 focus:outline-none focus:border-cyan-400"
                      >
                        <option value="">No pinned track</option>
                        {JUKEBOX_TRACKS.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })()}
              </div>
            )}
          </section>
          )}

          {/* Free-Play Digidex Sandbox Section */}
          {activeTab === 'account' && onOpenFreePlayDigidex && (
            <section className="rounded-2xl bg-slate-950/75 border border-amber-500/35 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-pixel text-[10px] text-amber-300 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                  FREE-PLAY DIGIDEX
                </span>
                {isFreePlayActive && (
                  <span className="text-[9px] font-pixel px-2 py-0.5 rounded-md border bg-amber-950/80 border-amber-500/50 text-amber-200 flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" />
                    SANDBOX ON
                  </span>
                )}
              </div>

              {isFreePlayActive ? (
                <div className="space-y-2.5">
                  <div className="rounded-xl bg-amber-950/30 border border-amber-500/40 px-3 py-2.5">
                    <div className="font-chakra font-bold text-sm text-amber-100">
                      {freePlaySpeciesName || 'Digimon'}{' '}
                      <span className="text-xs text-amber-300 uppercase">
                        ({freePlayStage || 'Stage'} · Locked)
                      </span>
                    </div>
                    <div className="text-[11px] font-chakra text-slate-300">
                      Your normal Digivice save is safely backed up unless you make this partner permanent.
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        onClose();
                        onOpenFreePlayDigidex();
                      }}
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/45 text-cyan-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>Switch Digimon</span>
                    </button>

                    {onExitFreePlay && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          onExitFreePlay();
                          onClose();
                        }}
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-950/75 hover:bg-emerald-900/75 border border-emerald-500/50 text-emerald-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>Exit &amp; Restore Save</span>
                      </button>
                    )}
                  </div>

                  {onMakeFreePlayPermanent && (
                    !confirmPermanent ? (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          setConfirmPermanent(true);
                        }}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-amber-950/60 hover:bg-amber-900/60 border border-amber-500/45 text-amber-200 font-chakra font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5 shrink-0" />
                        <span>Make This Digimon Permanent</span>
                      </button>
                    ) : (
                      <div className="rounded-xl bg-rose-950/45 border border-rose-500/50 p-2.5 space-y-2">
                        <p className="text-[11px] font-chakra text-rose-100 leading-snug">
                          Replace your normal Digivice save with this stage-locked Digimon? Your old backed-up partner will be overwritten.
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playButton();
                              setConfirmPermanent(false);
                            }}
                            className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-chakra font-bold text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              sound.playButton();
                              onMakeFreePlayPermanent();
                              setConfirmPermanent(false);
                              onClose();
                            }}
                            className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-chakra font-bold text-xs cursor-pointer"
                          >
                            Confirm Permanent
                          </button>
                        </div>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    onClose();
                    onOpenFreePlayDigidex();
                  }}
                  className="w-full min-h-[44px] flex items-center justify-between gap-3 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-amber-500/35 px-3 py-2.5 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-chakra font-bold text-sm text-slate-100">
                        Open Free-Play Digidex
                      </div>
                      <div className="text-[11px] font-chakra text-slate-400 truncate">
                        Play any Digimon stage-locked (spoiler warning · keeps save safe)
                      </div>
                    </div>
                  </div>
                  <span className="font-pixel text-[9px] px-2 py-1 rounded-lg bg-amber-950/75 border border-amber-500/45 text-amber-300 shrink-0">
                    OPEN
                  </span>
                </button>
              )}
            </section>
          )}

          {/* Account Fallback when no cloud/sandbox handlers */}
          {activeTab === 'account' && !onOpenCloudSave && !onOpenFreePlayDigidex && (
            <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 text-xs font-chakra text-slate-400 text-center">
              Cloud Save and Free-Play options are unavailable in this session.
            </div>
          )}

          {/* Individual Polish Toggles (#2-#6) with instant per-item revert */}
          {activeTab === 'style' && (() => {
            const polishItems: Array<{
              key: PolishPrefKey;
              title: string;
              desc: string;
              accent: string;
            }> = [
              {
                key: 'readableText',
                title: '#2 Readable Menu Text',
                desc: 'Bumps tiny menu labels up to 10px+ without touching the Digivice LCD screen.',
                accent: 'bg-cyan-500 text-slate-950',
              },
              {
                key: 'crispIcons',
                title: '#3 Crisp Icons',
                desc: 'Uses clean vector icons in the Care sheet and Features header instead of emojis.',
                accent: 'bg-emerald-500 text-slate-950',
              },
              {
                key: 'calmMotion',
                title: '#4 Calm Animations',
                desc: 'Calms decorative pulsing while keeping urgent alerts (sick, refused food, invasion) live.',
                accent: 'bg-indigo-500 text-white',
              },
              {
                key: 'lcdTactile',
                title: '#5 Tactile & LCD Clarity',
                desc: 'Adds snappy press feel and subtle LCD text outline with no box or bar behind words.',
                accent: 'bg-amber-400 text-slate-950',
              },
              {
                key: 'mobileFit',
                title: '#6 Mobile Fit & Spacing',
                desc: 'Tightens home screen spacing and enlarges touch targets for easier phone play.',
                accent: 'bg-purple-500 text-white',
              },
            ];
            return (
              <section className="rounded-2xl bg-slate-950/75 border border-cyan-500/35 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-pixel text-[10px] text-cyan-300">
                    POLISH TOGGLES
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        setAllPolishPrefValues(true);
                      }}
                      className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-[10px] font-chakra font-bold text-cyan-200 cursor-pointer transition-colors"
                    >
                      All New
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        setAllPolishPrefValues(false);
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[10px] font-chakra font-bold text-slate-300 cursor-pointer transition-colors"
                    >
                      Revert All
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  {polishItems.map((item) => {
                    const enabled = polishPrefs[item.key];
                    return (
                      <div
                        key={item.key}
                        className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-chakra font-bold text-xs text-slate-100 leading-tight">
                            {item.title}
                          </div>
                          <div className="font-chakra text-[11px] text-slate-400 leading-snug mt-0.5">
                            {item.desc}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-slate-950 border border-slate-800 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playButton();
                              setPolishPrefValue(item.key, true);
                            }}
                            className={`px-2 py-1 rounded-md text-[10px] font-chakra font-bold cursor-pointer transition-colors ${
                              enabled ? item.accent : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            On
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              sound.playButton();
                              setPolishPrefValue(item.key, false);
                            }}
                            className={`px-2 py-1 rounded-md text-[10px] font-chakra font-bold cursor-pointer transition-colors ${
                              !enabled ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            Original
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })()}

          {/* Sprite Art Style: HD Sprites vs Classic 2D Mode */}
          {activeTab === 'style' && (() => {
            const isLockedTo2D = Boolean(
              pet && (is2DExclusiveEgg(pet.eggId) || is2DExclusiveSpecies(pet.currentSpeciesId))
            );
            const activeMode = isLockedTo2D ? '2d' : spriteArtMode;
            return (
              <section className="rounded-2xl bg-slate-950/75 border border-emerald-500/35 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[10px] text-emerald-300">
                    SPRITE ART MODE
                  </span>
                  <span className="text-[10px] font-chakra font-bold text-slate-400">
                    {CLASSIC_2D_STATS.crossoverAnimatedCount + CLASSIC_2D_STATS.crossoverIdleOnlyCount} crossovers · {CLASSIC_2D_STATS.exclusiveSpeciesCount} 2D-only
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800">
                  <button
                    type="button"
                    disabled={isLockedTo2D}
                    onClick={() => {
                      if (isLockedTo2D) return;
                      sound.playButton();
                      setSpriteArtMode('hd');
                    }}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-chakra font-bold transition-colors ${
                      isLockedTo2D
                        ? 'text-slate-500 cursor-not-allowed opacity-60'
                        : activeMode === 'hd'
                        ? 'bg-cyan-500 text-slate-950 cursor-pointer'
                        : 'text-slate-300 hover:text-white cursor-pointer'
                    }`}
                  >
                    HD Sprites
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      setSpriteArtMode('2d');
                    }}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-chakra font-bold transition-colors cursor-pointer ${
                      activeMode === '2d'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Classic 2D Mode
                  </button>
                </div>
                {isLockedTo2D ? (
                  <p className="text-[11px] font-chakra text-amber-300 leading-snug">
                    Locked to Classic 2D while raising a 2D-exclusive egg or partner. Pick a standard egg to switch back to HD Sprites.
                  </p>
                ) : (
                  <p className="text-[11px] font-chakra text-slate-400 leading-snug">
                    Swaps matching Digimon, eggs, and battles between HD pixel sheets and classic 2D V-Pet sprites. Picking one of the 6 2D-exclusive eggs locks this to Classic 2D until you hatch a standard egg.
                  </p>
                )}
              </section>
            );
          })()}

          {/* Digivice Shells & LCD Palettes */}
          {activeTab === 'style' && pet && (onSelectShellTheme || onSelectLcdTheme || onSelectAura) && (
            <section className="rounded-2xl bg-slate-950/75 border border-cyan-500/35 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-pixel text-[10px] text-cyan-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  SHELLS, LCD &amp; AURAS
                </span>
              </div>

              {/* Style Sub-Tabs */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setStyleSubTab('shells');
                  }}
                  className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-chakra font-bold transition-colors cursor-pointer ${
                    styleSubTab === 'shells'
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Shells
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setStyleSubTab('lcd');
                  }}
                  className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-chakra font-bold transition-colors cursor-pointer ${
                    styleSubTab === 'lcd'
                      ? 'bg-indigo-500 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  LCD Themes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setStyleSubTab('auras');
                  }}
                  className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-chakra font-bold transition-colors cursor-pointer ${
                    styleSubTab === 'auras'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Auras
                </button>
              </div>

              {styleSubTab === 'shells' && onSelectDeviceModel && (
                <div className="space-y-2 pb-2.5 border-b border-slate-800/80">
                  <div className="text-[11px] font-chakra font-bold text-slate-300">
                    Digivice Hardware Model
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DIGIVICE_MODEL_SPECS.map((m) => {
                      const active = deviceModel === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            sound.playButton();
                            onSelectDeviceModel(m.id);
                          }}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'bg-slate-800 border-amber-400 text-white'
                              : 'bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-300'
                          }`}
                        >
                          <div className="text-[11px] font-chakra font-bold flex items-center justify-between gap-1">
                            <span className="truncate">{m.name}</span>
                            {active && <Check className="w-3 h-3 text-amber-300 shrink-0" />}
                          </div>
                          <div className="text-[9px] font-chakra text-slate-400 leading-tight mt-0.5">
                            {m.era} · {m.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {deviceModel !== 'brick' && onSelectDeviceModelColor && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-chakra font-bold text-slate-300">
                        Real-Life Color Variations ({DIGIVICE_MODEL_COLORWAYS[deviceModel].length})
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {DIGIVICE_MODEL_COLORWAYS[deviceModel].map((cw) => {
                          const activeCw = getActiveModelColorway(
                            deviceModel,
                            deviceModelColors?.[deviceModel]
                          );
                          const active = activeCw.id === cw.id;
                          return (
                            <button
                              key={cw.id}
                              type="button"
                              onClick={() => {
                                sound.playButton();
                                onSelectDeviceModelColor(deviceModel, cw.id);
                              }}
                              className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 cursor-pointer ${
                                active
                                  ? 'bg-slate-800 border-amber-400 text-white'
                                  : 'bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-200'
                              }`}
                            >
                              <span
                                className="w-4 h-4 rounded-full border border-white/50 shrink-0 flex items-center justify-center overflow-hidden"
                                style={{
                                  background: `linear-gradient(135deg, ${cw.previewPrimary} 50%, ${cw.previewSecondary} 50%)`,
                                }}
                              >
                                {active && <Check className="w-2.5 h-2.5 text-white drop-shadow" />}
                              </span>
                              <div className="min-w-0">
                                <div className="text-[11px] font-chakra font-bold truncate">
                                  {cw.shortName}
                                </div>
                                <div className="text-[9px] font-chakra text-slate-400 truncate">
                                  {cw.name}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {styleSubTab === 'shells' && deviceModel === 'brick' && onSelectShellTheme && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-chakra font-bold text-slate-300">
                    Hardware Shells ({DIGIVICE_SHELL_SPECS.filter((s) => isShellThemeUnlocked(s.id, pet)).length}/
                    {DIGIVICE_SHELL_SPECS.length} Unlocked)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DIGIVICE_SHELL_SPECS.map((shell) => {
                      const unlocked = isShellThemeUnlocked(shell.id, pet);
                      const active = getActiveShellThemeId(pet) === shell.id;
                      return (
                        <button
                          key={shell.id}
                          type="button"
                          onClick={() => {
                            if (!unlocked) {
                              sound.playAlert();
                              return;
                            }
                            sound.playButton();
                            onSelectShellTheme(shell.id);
                          }}
                          className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 ${
                            active
                              ? 'bg-slate-800 border-amber-400 text-white cursor-pointer'
                              : unlocked
                              ? 'bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-200 cursor-pointer'
                              : 'bg-slate-950 border-slate-900 text-slate-500 opacity-75 cursor-not-allowed'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-white/40 shrink-0 flex items-center justify-center"
                            style={{ backgroundColor: shell.colorHex }}
                          >
                            {active ? (
                              <Check className="w-2.5 h-2.5 text-white drop-shadow" />
                            ) : !unlocked ? (
                              <Lock className="w-2.5 h-2.5 text-white drop-shadow" />
                            ) : null}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[11px] font-chakra font-bold truncate">
                              {shell.shortName}
                              {shell.prestige ? ' ★' : ''}
                            </div>
                            {!unlocked && (
                              <div className="text-[9px] font-chakra text-amber-300/80 truncate">
                                {shell.unlockHint}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {styleSubTab === 'shells' && deviceModel === 'brick' && (onSelectBezelVariant || (screenPrefs && onChangeScreenPrefs)) && (
                <div className="space-y-3 pt-2 border-t border-slate-800/80">
                  {onSelectBezelVariant && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-chakra font-bold text-slate-300">
                        Digivice Bezel Frame
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {BEZEL_VARIANT_SPECS.map((bz) => {
                          const active = bezelVariant === bz.id;
                          return (
                            <button
                              key={bz.id}
                              type="button"
                              onClick={() => {
                                sound.playButton();
                                onSelectBezelVariant(bz.id);
                              }}
                              className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                                active
                                  ? 'bg-slate-800 border-cyan-400 text-white'
                                  : 'bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-300'
                              }`}
                            >
                              <div className="text-[10.5px] font-chakra font-bold flex items-center justify-between gap-1">
                                <span className="truncate">{bz.name}</span>
                                {active && <Check className="w-3 h-3 text-cyan-300 shrink-0" />}
                              </div>
                              <div className="text-[9px] font-chakra text-slate-400 leading-tight mt-0.5">
                                {bz.description}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {screenPrefs && onChangeScreenPrefs && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-chakra font-bold text-slate-300">
                        Shell Finish / Patina
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'glossy', label: 'Glossy' },
                            { id: 'scratched', label: 'Scratched' },
                            { id: 'brushed', label: 'Brushed Metal' },
                            { id: 'clear-smoke', label: 'Clear Smoke' },
                          ] as Array<{ id: ShellFinishMode; label: string }>
                        ).map((fin) => (
                          <button
                            key={fin.id}
                            type="button"
                            onClick={() => {
                              sound.playButton();
                              onChangeScreenPrefs({ ...screenPrefs, shellFinish: fin.id });
                            }}
                            className={`px-2.5 py-1 rounded-lg border text-[10px] font-chakra font-bold cursor-pointer ${
                              screenPrefs.shellFinish === fin.id
                                ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {fin.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {styleSubTab === 'lcd' && (onToggleLcdAmbience || (screenPrefs && onChangeScreenPrefs)) && (
                <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-chakra font-bold text-slate-300">
                    <span>LCD Screen Effects &amp; Season</span>
                    {onToggleLcdAmbience && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playButton();
                          onToggleLcdAmbience();
                        }}
                        className={`px-2 py-0.5 rounded-lg border text-[10px] font-chakra font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                          lcdAmbienceEnabled
                            ? 'bg-emerald-900/60 border-emerald-400/70 text-emerald-200'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                        title="Play subtle ambient nature/city soundscape matching the active LCD background"
                      >
                        {lcdAmbienceEnabled ? <Volume2 className="w-2.5 h-2.5" /> : <VolumeX className="w-2.5 h-2.5" />}
                        <span>Ambience {lcdAmbienceEnabled ? 'ON' : 'OFF'}</span>
                      </button>
                    )}
                  </div>
                  {screenPrefs && onChangeScreenPrefs && (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {[
                          { key: 'lcdGrid' as const, label: 'Pixel Grid' },
                          { key: 'warmBacklight' as const, label: 'Warm Light' },
                          { key: 'clockMode' as const, label: 'Clock Mode' },
                          { key: 'lcdGhosting' as const, label: 'Ghosting' },
                          { key: 'bootChime' as const, label: 'Boot Chime' },
                        ].map((opt) => {
                          const active = screenPrefs[opt.key];
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => {
                                sound.playButton();
                                onChangeScreenPrefs({ ...screenPrefs, [opt.key]: !active });
                              }}
                              className={`py-1.5 px-2 rounded-lg border text-[10px] font-chakra font-bold cursor-pointer transition-colors ${
                                active
                                  ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                              }`}
                            >
                              {opt.label} {active ? 'ON' : 'OFF'}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(['auto', 'none', 'spring', 'summer', 'autumn', 'winter'] as SeasonalOverlayMode[]).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              sound.playButton();
                              onChangeScreenPrefs({ ...screenPrefs, seasonalOverlay: mode });
                            }}
                            className={`px-2 py-0.5 rounded-lg border text-[10px] font-chakra font-bold capitalize cursor-pointer ${
                              screenPrefs.seasonalOverlay === mode
                                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {styleSubTab === 'lcd' && onSelectLcdTheme && (() => {
                const classicThemes = LCD_THEME_SPECS.filter((l) => l.category === 'classic');
                const adventureThemes = LCD_THEME_SPECS.filter((l) => l.category === 'adventure');
                const hdThemes = LCD_THEME_SPECS.filter((l) => l.category === 'hd');
                const activeSpec = getActiveLcdThemeSpec(pet);
                const activeThemeId = activeSpec.id;
                const recommendedShell = activeSpec.recommendedShellId
                  ? DIGIVICE_SHELL_SPECS.find((s) => s.id === activeSpec.recommendedShellId)
                  : undefined;
                const canMatchShell = Boolean(
                  onSelectShellTheme &&
                    recommendedShell &&
                    isShellThemeUnlocked(recommendedShell.id, pet) &&
                    getActiveShellThemeId(pet) !== recommendedShell.id
                );

                const renderLcdCard = (lcd: (typeof LCD_THEME_SPECS)[number]) => {
                  const unlocked = isLcdThemeUnlocked(lcd.id, pet);
                  const active = activeThemeId === lcd.id;
                  const progress = !unlocked ? getLcdThemeProgress(lcd, pet) : null;
                  const hasMedal = unlocked && hasMiniGameMedalForTheme(lcd, pet);
                  return (
                    <button
                      key={lcd.id}
                      type="button"
                      onClick={() => {
                        if (!unlocked) {
                          sound.playAlert();
                          return;
                        }
                        sound.playButton();
                        onSelectLcdTheme(lcd.id);
                      }}
                      className={`p-1.5 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                        active
                          ? 'bg-slate-800 border-cyan-400 text-white shadow-[0_0_12px_rgba(34,211,238,0.2)] cursor-pointer'
                          : unlocked
                          ? 'bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-200 cursor-pointer'
                          : 'bg-slate-950 border-slate-900 text-slate-500 opacity-85 cursor-not-allowed'
                      }`}
                    >
                      <span
                        className={`relative w-16 h-11 rounded-lg border shrink-0 overflow-hidden flex items-center justify-center ${lcd.dayBgClass} ${
                          active ? 'border-cyan-300/80' : 'border-white/20'
                        }`}
                      >
                        {lcd.bgImage ? (
                          <img
                            src={lcd.bgImage}
                            alt={lcd.name}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-cover object-bottom [image-rendering:pixelated] ${
                              unlocked ? '' : 'grayscale opacity-45'
                            }`}
                          />
                        ) : lcd.classicVariant ? (
                          <ClassicLcdBackdrop variant={lcd.classicVariant} compact />
                        ) : null}
                        {active && (
                          <span className="absolute top-1 right-1 z-10 w-4 h-4 rounded-full bg-cyan-400 flex items-center justify-center shadow">
                            <Check className="w-2.5 h-2.5 text-slate-950" />
                          </span>
                        )}
                        {hasMedal && !active && (
                          <span
                            className="absolute top-1 right-1 z-10 w-4 h-4 rounded-full bg-amber-400/95 flex items-center justify-center shadow"
                            title="Mini-Game Medal Earned!"
                          >
                            <Star className="w-2.5 h-2.5 text-slate-950 fill-slate-950" />
                          </span>
                        )}
                        {!unlocked && (
                          <span className="absolute inset-0 z-10 bg-slate-950/55 flex items-center justify-center">
                            <Lock className="w-3.5 h-3.5 text-amber-200 drop-shadow" />
                          </span>
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-chakra font-bold flex items-center justify-between gap-1">
                          <span className="truncate">{lcd.name}</span>
                          {unlocked && lcd.biomeBonus && (
                            <span className="shrink-0 text-[8px] font-chakra font-semibold px-1 py-0.2 rounded bg-slate-950/70 text-emerald-300 border border-emerald-500/30">
                              {lcd.biomeBonus.shortTag}
                            </span>
                          )}
                        </div>
                        <div className="text-[9px] font-chakra text-slate-400 line-clamp-1 leading-tight">
                          {unlocked ? lcd.description : lcd.unlockHint}
                        </div>
                        {progress && (
                          <div className="mt-1 flex items-center gap-1.5">
                            <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-amber-400 to-cyan-400 rounded-full transition-all"
                                style={{ width: `${progress.pct}%` }}
                              />
                            </div>
                            <span className="text-[8px] font-chakra font-bold text-amber-300/90 shrink-0 tabular-nums">
                              {progress.label}
                            </span>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                };
                return (
                  <div className="space-y-3 pt-1 border-t border-slate-800/80">
                    {canMatchShell && recommendedShell && (
                      <div className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-cyan-950/40 border border-cyan-500/30">
                        <span className="text-[10px] font-chakra text-cyan-200">
                          Matching shell for <strong>{activeSpec.name}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playButton();
                            onSelectShellTheme?.(recommendedShell.id);
                          }}
                          className="px-2 py-0.5 rounded-md bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[9.5px] font-chakra font-bold cursor-pointer"
                        >
                          Equip {recommendedShell.shortName}
                        </button>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-chakra font-bold text-slate-300">
                        <span>Default &amp; Classic Digivice LCDs ({classicThemes.length}/{classicThemes.length} Unlocked)</span>
                        <span className="text-[9px] font-chakra font-semibold text-lime-300/90 uppercase tracking-wide">Default</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {classicThemes.map(renderLcdCard)}
                      </div>
                    </div>
                    <div className="space-y-1.5 pt-1.5 border-t border-slate-800/60">
                      <div className="flex items-center justify-between text-[11px] font-chakra font-bold text-slate-300">
                        <span>
                          Adventure 25th Style ({adventureThemes.filter((l) => isLcdThemeUnlocked(l.id, pet)).length}/
                          {adventureThemes.length} Unlocked)
                        </span>
                        <span className="text-[9px] font-chakra font-semibold text-amber-300/90 uppercase tracking-wide">16-Bit LCD</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {adventureThemes.map(renderLcdCard)}
                      </div>
                    </div>
                    <div className="space-y-1.5 pt-1.5 border-t border-slate-800/60">
                      <div className="flex items-center justify-between text-[11px] font-chakra font-bold text-slate-300">
                        <span>
                          HD Pixel Landscapes ({hdThemes.filter((l) => isLcdThemeUnlocked(l.id, pet)).length}/
                          {hdThemes.length} Unlocked)
                        </span>
                        <span className="text-[9px] font-chakra font-semibold text-cyan-300/90 uppercase tracking-wide">Unlockable</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {hdThemes.map(renderLcdCard)}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {styleSubTab === 'auras' && onSelectAura && (
                <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-[11px] font-chakra font-bold text-slate-300">
                    <span>
                      Partner Pixel Auras ({PARTNER_AURA_SPECS.filter((a) => isPartnerAuraUnlocked(a.id, pet)).length}/
                      {PARTNER_AURA_SPECS.length} Unlocked)
                    </span>
                    <span className="text-[10px] text-cyan-300 tabular-nums">
                      {pet.companionSystems?.dataShards ?? 0}S · {pet.companionSystems?.bossCores ?? 0}C
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {PARTNER_AURA_SPECS.map((aura) => {
                      const unlocked = isPartnerAuraUnlocked(aura.id, pet);
                      const active = getActivePartnerAura(pet) === aura.id;
                      const cost = aura.craftCost;
                      const canCraft = Boolean(
                        !unlocked &&
                          cost &&
                          (pet.companionSystems?.dataShards ?? 0) >= cost.shards &&
                          (pet.companionSystems?.bossCores ?? 0) >= cost.cores &&
                          pet.digiBits >= cost.bits
                      );
                      return (
                        <button
                          key={aura.id}
                          type="button"
                          onClick={() => {
                            if (!unlocked && !canCraft) {
                              sound.playAlert();
                              return;
                            }
                            sound.playSuccess();
                            onSelectAura(aura.id);
                          }}
                          className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 ${
                            active
                              ? 'bg-slate-800 border-pink-400 text-white cursor-pointer'
                              : unlocked || canCraft
                              ? 'bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-200 cursor-pointer'
                              : 'bg-slate-950 border-slate-900 text-slate-500 opacity-80 cursor-not-allowed'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-white/40 shrink-0 flex items-center justify-center"
                            style={{
                              background: `radial-gradient(circle, ${aura.secondaryHex} 0%, ${aura.previewHex} 100%)`,
                            }}
                          >
                            {active ? (
                              <Check className="w-2.5 h-2.5 text-slate-950" />
                            ) : !unlocked && !canCraft ? (
                              <Lock className="w-2.5 h-2.5 text-white drop-shadow" />
                            ) : null}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-chakra font-bold truncate">
                              {aura.name}
                            </div>
                            <div className="text-[9px] font-chakra truncate">
                              {unlocked ? (
                                <span className="text-slate-400">{aura.description}</span>
                              ) : canCraft && cost ? (
                                <span className="text-cyan-300 font-semibold">
                                  Forge ({cost.shards}S{cost.cores > 0 ? `·${cost.cores}C` : ''}·{cost.bits}B)
                                </span>
                              ) : (
                                <span className="text-amber-300/80">{aura.unlockHint}</span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Care & Display Preferences */}
          {activeTab === 'device' && (
          <section className="rounded-2xl bg-slate-950/75 border border-slate-800 p-3.5 space-y-2.5">
            <span className="font-pixel text-[10px] text-slate-400 block">
              CARE &amp; DISPLAY
            </span>

            {/* Display Over Other Apps / Float App Menu */}
            {onOpenFloatMenu && (
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  onClose();
                  onOpenFloatMenu();
                }}
                className="w-full flex items-center justify-between gap-3 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-indigo-500/35 px-3 py-2.5 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {Capacitor.isNativePlatform() ? (
                    <ExternalLink
                      className={`w-4 h-4 shrink-0 ${
                        isFloatAway
                          ? 'text-cyan-400'
                          : isFloatOverlayActive
                          ? 'text-emerald-400'
                          : floatPermNeeded
                          ? 'text-amber-400'
                          : 'text-indigo-400'
                      }`}
                    />
                  ) : (
                    <Monitor
                      className={`w-4 h-4 shrink-0 ${
                        isFloatOverlayActive ? 'text-emerald-400' : 'text-cyan-400'
                      }`}
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-chakra font-bold text-sm text-slate-100">
                      {Capacitor.isNativePlatform() ? 'Display Over Other Apps' : 'Float App (PC & PiP)'}
                    </div>
                    <div className="text-[11px] font-chakra text-slate-400 truncate">
                      {Capacitor.isNativePlatform()
                        ? 'Float app menu, permissions, grid rows & preview'
                        : 'Screen float, desktop PiP window, grid rows & preview'}
                    </div>
                  </div>
                </div>
                <span
                  className={`font-pixel text-[9px] px-2 py-1 rounded-lg border shrink-0 ${
                    isFloatAway
                      ? 'bg-cyan-950/70 border-cyan-500/50 text-cyan-300'
                      : isFloatOverlayActive
                      ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                      : floatPermNeeded
                      ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
                      : 'bg-slate-800 border-slate-700 text-indigo-300'
                  }`}
                >
                  {isFloatAway
                    ? 'AWAY'
                    : isFloatOverlayActive
                    ? 'ON'
                    : floatPermNeeded
                    ? 'PERM'
                    : 'OPEN'}
                </span>
              </button>
            )}

            {/* Float App Size Control */}
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-chakra font-bold text-sm text-slate-100">
                    Float App Size
                  </div>
                  <div className="text-[11px] font-chakra text-slate-400">
                    Adjust floating companion scale for your screen
                  </div>
                </div>
                <span className="font-pixel text-[10px] px-2 py-0.5 rounded-lg bg-cyan-950/70 border border-cyan-500/40 text-cyan-200 tabular-nums shrink-0">
                  {Math.round(floatScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={Math.round(MIN_OVERLAY_SCALE * 100)}
                max={Math.round(MAX_OVERLAY_SCALE * 100)}
                step={5}
                value={Math.round(floatScale * 100)}
                onChange={(e) => handleChangeFloatScale(Number(e.target.value) / 100)}
                aria-label="Float App Size"
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: 'Small', value: 0.6 },
                  { label: 'Default', value: DEFAULT_OVERLAY_SCALE },
                  { label: '100%', value: 1.0 },
                  { label: 'Large', value: 1.2 },
                ].map((preset) => {
                  const active = Math.abs(floatScale - preset.value) < 0.03;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        handleChangeFloatScale(preset.value);
                      }}
                      className={`py-1 rounded-lg font-chakra font-bold text-[11px] border transition-colors cursor-pointer ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-600'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Care Alerts */}
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {alertsEnabled ? (
                  <Bell className="w-4 h-4 text-amber-300 shrink-0" />
                ) : (
                  <BellOff className="w-4 h-4 text-slate-500 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-chakra font-bold text-sm text-slate-100">Care Alerts</div>
                  <div className="text-[11px] font-chakra text-slate-400">
                    Hunger, toilet &amp; sleep call notifications
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={alertsEnabled}
                onClick={onToggleCareAlerts}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  alertsEnabled
                    ? 'bg-emerald-500 border-emerald-300'
                    : 'bg-slate-700 border-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    alertsEnabled ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Day / Night Cycle */}
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                onCycleDayNight();
              }}
              className="w-full flex items-center justify-between gap-3 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 px-3 py-2.5 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                {isNightMode ? (
                  <Moon className="w-4 h-4 text-indigo-300 shrink-0" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-300 shrink-0" />
                )}
                <div>
                  <div className="font-chakra font-bold text-sm text-slate-100">Day / Night Cycle</div>
                  <div className="text-[11px] font-chakra text-slate-400">
                    Tap to switch theme schedule
                  </div>
                </div>
              </div>
              <span className="font-pixel text-[9px] px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-cyan-300">
                {dayNightPref === 'auto'
                  ? `AUTO (${isNightMode ? 'NIGHT' : 'DAY'})`
                  : dayNightPref.toUpperCase()}
              </span>
            </button>

            {/* Low-Power OLED Black Mode */}
            {onToggleOledMode && (
              <div className="w-full flex items-center justify-between gap-3 rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <EyeOff className="w-4 h-4 text-zinc-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-chakra font-bold text-sm text-slate-100">
                      OLED Black Theme
                    </div>
                    <div className="text-[11px] font-chakra text-slate-400">
                      Pure black UI &amp; pauses decorative glow pulses
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={oledModeEnabled}
                  aria-label="Toggle OLED Black Theme"
                  onClick={() => {
                    sound.playButton();
                    onToggleOledMode();
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                    oledModeEnabled
                      ? 'bg-emerald-600 border-emerald-400'
                      : 'bg-slate-800 border-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      oledModeEnabled ? 'translate-x-5.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            )}

            {/* Instant OLED Blackout Pocket Screen */}
            {onEnterOledBlackout && (
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  onClose();
                  onEnterOledBlackout();
                }}
                className="w-full flex items-center justify-between gap-3 rounded-xl bg-black hover:bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Moon className="w-4 h-4 text-zinc-400 shrink-0" />
                  <div>
                    <div className="font-chakra font-bold text-sm text-zinc-100">
                      Low-Power Black Screen
                    </div>
                    <div className="text-[11px] font-chakra text-zinc-500">
                      Dims to pure black clock to save OLED battery
                    </div>
                  </div>
                </div>
                <span className="font-pixel text-[9px] px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-300">
                  ENTER
                </span>
              </button>
            )}

            {/* Android Status Bar Clearance */}
            <button
              type="button"
              onClick={onToggleExtraTopPad}
              className="w-full flex items-center justify-between gap-3 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 px-3 py-2.5 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-4 h-4 text-sky-400 shrink-0" />
                <div>
                  <div className="font-chakra font-bold text-sm text-slate-100">Top Safe Padding</div>
                  <div className="text-[11px] font-chakra text-slate-400">
                    Adjust notch / status bar clearance
                  </div>
                </div>
              </div>
              <span className="font-pixel text-[9px] px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-sky-300">
                {extraTopPad === 0 ? 'STD' : `+${extraTopPad}PX`}
              </span>
            </button>

            {/* App Updates */}
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                onClose();
                onOpenUpdates();
              }}
              className="w-full flex items-center justify-between gap-3 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 px-3 py-2.5 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Download className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <div className="font-chakra font-bold text-sm text-slate-100">App Updates</div>
                  <div className="text-[11px] font-chakra text-slate-400">
                    Check version &amp; download APK updates
                  </div>
                </div>
              </div>
              <span
                className={`font-pixel text-[9px] px-2 py-1 rounded-lg border ${
                  hasUpdateAvailable
                    ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                {hasUpdateAvailable ? 'NEW' : 'OPEN'}
              </span>
            </button>

            {/* Keyboard Shortcuts Reference */}
            <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3 space-y-1 text-[11px] font-chakra text-slate-300">
              <div className="font-bold text-cyan-300">Computer Controls (Main Digivice)</div>
              <div>
                <span className="text-white font-bold">Button A (Select):</span> Z, →, or ↓
              </div>
              <div>
                <span className="text-white font-bold">Button B (Confirm):</span> X, Enter, or Space (hold to peek Bond &amp; Evolution)
              </div>
              <div>
                <span className="text-white font-bold">Button C (Cancel):</span> C, Esc, or Backspace ·{' '}
                <span className="text-amber-300/90 font-semibold">Z + C toggles mute</span>
              </div>
            </div>
          </section>
          )}
        </div>
      </div>
    </div>
  );
};
