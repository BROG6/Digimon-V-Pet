import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Gift,
  Check,
  CheckCircle2,
  Cloud,
  RefreshCw,
} from 'lucide-react';
import { DIGIMON_DATABASE } from '../data/digidex';
import { CLASSIC_2D_STATS } from '../data/classic2dCatalog';
import { DigimonSprite } from './DigimonSprite';
import { GoogleGLogo } from './CloudSaveModal';
import {
  SpriteArtMode,
  getSpriteArtMode,
  setSpriteArtMode,
} from '../utils/classic2dSprites';
import {
  formatBirthdayLabel,
  getDaysUntilBirthday,
  isTamerBirthdayToday,
} from '../utils/realWorldAwareness';
import { sound } from '../utils/audio';

type OnboardingStep = 1 | 2 | 3;

interface FirstLaunchSetupModalProps {
  isOpen: boolean;
  initialBirthday?: string;
  authUser: User | null;
  isSigningIn: boolean;
  syncError: string | null;
  onSignInGoogle: () => void;
  onCancelSignIn?: () => void;
  onComplete: (result: { spriteMode: SpriteArtMode; birthday: string }) => void;
}

const STEP_LABELS: { step: OnboardingStep; label: string }[] = [
  { step: 1, label: 'Sprite Style' },
  { step: 2, label: 'Birthday' },
  { step: 3, label: 'Account' },
];

export const FirstLaunchSetupModal: React.FC<FirstLaunchSetupModalProps> = ({
  isOpen,
  initialBirthday = '',
  authUser,
  isSigningIn,
  syncError,
  onSignInGoogle,
  onCancelSignIn,
  onComplete,
}) => {
  const [step, setStep] = useState<OnboardingStep>(1);
  const [selectedMode, setSelectedMode] = useState<SpriteArtMode>(() => getSpriteArtMode());
  const [birthday, setBirthday] = useState<string>(initialBirthday);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setSelectedMode(getSpriteArtMode());
      setBirthday(initialBirthday);
    }
  }, [isOpen, initialBirthday]);

  if (!isOpen) return null;

  const previewSpecies =
    DIGIMON_DATABASE['agumon'] ||
    Object.values(DIGIMON_DATABASE).find((sp) => sp.stage === 'rookie');

  const isBirthdayToday = isTamerBirthdayToday(birthday);
  const daysUntilBirthday = getDaysUntilBirthday(birthday);
  const crossoverCount =
    CLASSIC_2D_STATS.crossoverAnimatedCount + CLASSIC_2D_STATS.crossoverIdleOnlyCount;

  const handleSelectMode = (mode: SpriteArtMode) => {
    sound.playButton();
    setSelectedMode(mode);
    setSpriteArtMode(mode);
  };

  const handleContinueFromStyle = () => {
    sound.playButton();
    setSpriteArtMode(selectedMode);
    setStep(2);
  };

  const handleSkipBirthday = () => {
    sound.playButton();
    setBirthday('');
    setStep(3);
  };

  const handleContinueFromBirthday = () => {
    sound.playButton();
    setStep(3);
  };

  const handleFinish = () => {
    sound.playButton();
    setSpriteArtMode(selectedMode);
    onComplete({
      spriteMode: selectedMode,
      birthday: birthday.trim(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="first-launch-title"
      className="dv-modal-backdrop fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-slate-950/92 backdrop-blur-md android-safe-modal"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        data-dv-accent="cyan" className="dv-modal-card w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-3xl p-5 sm:p-7 shadow-2xl shadow-black/70 max-h-[92vh] overflow-y-auto"
      >
        {/* Top Step Navigation */}
        <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-800">
          <div className="flex items-center gap-3 sm:gap-5 min-w-0">
            {STEP_LABELS.map(({ step: num, label }) => {
              const isActive = step === num;
              const isCompleted = step > num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    if (num <= step) {
                      sound.playButton();
                      setStep(num);
                    }
                  }}
                  disabled={num > step}
                  className={`flex items-center gap-1.5 text-xs font-chakra font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[36px] ${
                    isActive
                      ? 'text-cyan-300'
                      : isCompleted
                      ? 'text-emerald-300 hover:text-emerald-200 cursor-pointer'
                      : 'text-slate-500 cursor-default'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold tabular-nums border ${
                      isActive
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : isCompleted
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-slate-700 bg-slate-800 text-slate-500'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3 h-3" /> : num}
                  </span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          <span className="text-[11px] font-chakra text-slate-500 tabular-nums shrink-0 hidden sm:inline">
            Step {step} of 3
          </span>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-style"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-5"
            >
              <div className="space-y-1.5">
                <h2
                  id="first-launch-title"
                  className="text-xl sm:text-2xl font-chakra font-bold text-white tracking-tight text-balance"
                >
                  Choose Your Sprite Style
                </h2>
                <p className="text-sm font-chakra text-slate-300 leading-relaxed">
                  Pick how Digimon, eggs, and battles look right from the start.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* HD Sprites Option */}
                <button
                  type="button"
                  onClick={() => handleSelectMode('hd')}
                  aria-pressed={selectedMode === 'hd'}
                  className={`group relative flex flex-col items-center text-center rounded-2xl p-4 sm:p-5 border-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    selectedMode === 'hd'
                      ? 'bg-slate-800/95 border-cyan-400 shadow-lg shadow-cyan-950/50'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="h-24 w-full flex items-center justify-center mb-3">
                    {previewSpecies && (
                      <DigimonSprite
                        species={previewSpecies}
                        forceSpriteMode="hd"
                        scale={1.1}
                      />
                    )}
                  </div>
                  <div className="font-chakra font-bold text-base text-white flex items-center gap-1.5">
                    <span>HD Sprites</span>
                    {selectedMode === 'hd' && (
                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs font-chakra text-slate-400 mt-1 leading-snug">
                    Modern full-color pixel sheets · 15 eggs
                  </p>
                </button>

                {/* Classic 2D Option */}
                <button
                  type="button"
                  onClick={() => handleSelectMode('2d')}
                  aria-pressed={selectedMode === '2d'}
                  className={`group relative flex flex-col items-center text-center rounded-2xl p-4 sm:p-5 border-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    selectedMode === '2d'
                      ? 'bg-slate-800/95 border-emerald-400 shadow-lg shadow-emerald-950/50'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="h-24 w-full flex items-center justify-center mb-3">
                    {previewSpecies && (
                      <DigimonSprite
                        species={previewSpecies}
                        forceSpriteMode="2d"
                        scale={1.1}
                      />
                    )}
                  </div>
                  <div className="font-chakra font-bold text-base text-white flex items-center gap-1.5">
                    <span>Classic 2D</span>
                    {selectedMode === '2d' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs font-chakra text-slate-400 mt-1 leading-snug">
                    Retro V-Pet sprites · 21 eggs ({CLASSIC_2D_STATS.exclusiveSpeciesCount} 2D-only)
                  </p>
                </button>
              </div>

              <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-3.5 py-2.5 text-xs font-chakra text-slate-300 leading-relaxed">
                You can switch between HD and Classic 2D anytime in Settings —{' '}
                <span className="text-amber-300 font-semibold">
                  as long as you haven&apos;t picked a 2D-exclusive egg.
                </span>{' '}
                ({crossoverCount} Digimon support both styles.)
              </div>

              <div className="flex items-center justify-end pt-2">
                <button
                  type="button"
                  onClick={handleContinueFromStyle}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-chakra font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-birthday"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-5"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center shrink-0">
                  <Gift className="w-5 h-5 text-amber-300" />
                </div>
                <div className="space-y-1">
                  <h2
                    id="first-launch-title"
                    className="text-xl sm:text-2xl font-chakra font-bold text-white tracking-tight text-balance"
                  >
                    When Is Your Birthday?
                  </h2>
                  <p className="text-sm font-chakra text-slate-300 leading-relaxed">
                    Your Digimon will wish you a Happy Birthday and grant +35% bonus Training XP all day.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <label
                  htmlFor="first-launch-birthday"
                  className="block text-xs font-chakra font-semibold text-slate-300"
                >
                  Birthdate (optional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="first-launch-birthday"
                    type="date"
                    value={birthday}
                    onChange={(e) => setBirthday(e.target.value)}
                    className="flex-1 min-h-[48px] px-3.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-sm font-chakra text-slate-100 [color-scheme:dark]"
                  />
                  {birthday && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        setBirthday('');
                      }}
                      className="min-h-[48px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-chakra font-semibold text-slate-200 cursor-pointer shrink-0"
                    >
                      Clear
                    </button>
                  )}
                </div>
                {birthday && (
                  <p
                    className={`text-xs font-chakra font-semibold tabular-nums ${
                      isBirthdayToday ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {isBirthdayToday
                      ? 'Happy Birthday! +35% Training XP starts today.'
                      : `${formatBirthdayLabel(birthday)} · in ${daysUntilBirthday} days`}
                  </p>
                )}
              </div>

              <p className="text-xs font-chakra text-slate-400">
                You can skip this for now and add or update your birthday later in Settings.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setStep(1);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-chakra font-semibold text-sm flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleSkipBirthday}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 hover:text-white font-chakra font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    onClick={handleContinueFromBirthday}
                    className="min-h-[44px] px-6 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-chakra font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-account"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-5"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center shrink-0">
                  <Cloud className="w-5 h-5 text-cyan-300" />
                </div>
                <div className="space-y-1">
                  <h2
                    id="first-launch-title"
                    className="text-xl sm:text-2xl font-chakra font-bold text-white tracking-tight text-balance"
                  >
                    Sign In for Cloud Save
                  </h2>
                  <p className="text-sm font-chakra text-slate-300 leading-relaxed">
                    Back up your Digimon and Digidex across devices and unlock online PvP battles.
                  </p>
                </div>
              </div>

              {authUser ? (
                <div className="rounded-2xl bg-emerald-950/35 border border-emerald-500/40 p-4 flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-chakra font-bold text-white truncate">
                      {authUser.displayName || 'Google Account Connected'}
                    </div>
                    {authUser.email && (
                      <div className="text-xs font-chakra text-emerald-200/80 truncate">
                        {authUser.email}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      onSignInGoogle();
                    }}
                    disabled={isSigningIn}
                    className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-white hover:bg-slate-100 disabled:bg-slate-200 text-slate-900 font-chakra font-bold text-sm flex items-center justify-center gap-2.5 shadow-md transition-colors cursor-pointer disabled:cursor-wait"
                  >
                    {isSigningIn ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-slate-700" />
                        <span>Signing in...</span>
                      </>
                    ) : (
                      <>
                        <GoogleGLogo className="w-5 h-5 shrink-0" />
                        <span>Sign in with Google</span>
                      </>
                    )}
                  </button>

                  {isSigningIn && onCancelSignIn && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        onCancelSignIn();
                      }}
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-chakra font-semibold text-slate-300 cursor-pointer"
                    >
                      Cancel sign-in
                    </button>
                  )}

                  {syncError && (
                    <div className="rounded-xl bg-rose-950/50 border border-rose-500/40 px-3.5 py-2.5 text-xs font-chakra text-rose-200">
                      {syncError}
                    </div>
                  )}
                </div>
              )}

              <p className="text-xs font-chakra text-slate-400">
                {authUser
                  ? 'Your progress will stay synced automatically whenever you play.'
                  : 'Optional — you can play locally right now and sign in anytime from Settings.'}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setStep(2);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-chakra font-semibold text-sm flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className={`min-h-[44px] px-6 py-2.5 rounded-xl font-chakra font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    authUser
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                  }`}
                >
                  <span>{authUser ? 'Choose Your Egg' : 'Skip & Choose Egg'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
