import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useModalBack } from './ModalBackContext';
import { motion } from 'motion/react';
import { PetState, DigimonSpecies, DigiEggInfo, TamerBondProfile } from '../types/digimon';
import { DigimonSprite } from './DigimonSprite';
import {
  extractTamerProfileFacts,
  fetchDigimonAiDialogue,
  pickDigimonTalkGreeting,
  DigimonChatTurn,
} from '../utils/digimonPersonality';
import {
  clearDigimonVoiceOverride,
  digimonVoice,
  DigimonVoiceProfile,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  NeuralVoiceStatus,
  resolveDigimonVoicePreviewLine,
  resolveDigimonVoiceProfile,
  setDigimonVoiceOverride,
  SpeechRecognitionHandle,
  startVoiceRecognition,
  unlockVoiceAudio,
  VOICE_OVERRIDE_CHANGED_EVENT,
  VOICE_PRESET_TAGS,
  VOICE_PRESETS,
  VoicePresetTag,
} from '../utils/digimonVoice';
import {
  CLOUD_RUN_PUBLIC_URL,
  getCustomUpdateUrl,
  isAiStudioPortalUrl,
  setCustomUpdateUrl,
} from '../utils/appUpdater';
import { sound } from '../utils/audio';
import { Capacitor } from '@capacitor/core';
import {
  Sparkles,
  Send,
  X,
  MessageSquare,
  User,
  Check,
  Pencil,
  Globe,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Radio,
  Square,
  SlidersHorizontal,
  RotateCcw,
  Play,
  ArrowLeft,
} from 'lucide-react';

interface DigimonTalkModalProps {
  pet: PetState;
  species?: DigimonSpecies;
  egg?: DigiEggInfo;
  isOpen: boolean;
  onClose: () => void;
  onUpdatePlayerName?: (name: string) => void;
  onUpdateTamerProfile?: (profile: TamerBondProfile) => void;
}

type VoiceStatus = 'idle' | 'listening' | 'thinking' | 'speaking';

interface TalkMessage extends DigimonChatTurn {
  viaVoice?: boolean;
}

const VOICE_AUTOSPEAK_KEY = 'digipet_voice_autospeak';

function readInitialAutoSpeak(): boolean {
  try {
    const raw = localStorage.getItem(VOICE_AUTOSPEAK_KEY);
    if (raw === 'false') return false;
    if (raw === 'true') return true;
  } catch {}
  return !sound.getMuted();
}

export const DigimonTalkModal: React.FC<DigimonTalkModalProps> = ({
  pet,
  species,
  egg,
  isOpen,
  onClose,
  onUpdatePlayerName,
  onUpdateTamerProfile,
}) => {
  const goBack = useModalBack();
  const [messages, setMessages] = useState<TalkMessage[]>([]);
  const [inputText, setInputText] = useState<string>('');
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(() => readInitialAutoSpeak());
  const [isMasterMuted, setIsMasterMuted] = useState<boolean>(() => sound.getMuted());
  const [continuousMode, setContinuousMode] = useState<boolean>(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [micHardBlocked, setMicHardBlocked] = useState<boolean>(false);
  const [moodAction, setMoodAction] = useState<'idle' | 'happy'>('idle');
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [draftName, setDraftName] = useState<string>(pet.playerName || '');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [showServerConfig, setShowServerConfig] = useState<boolean>(false);
  const [serverUrlDraft, setServerUrlDraft] = useState<string>(() => {
    const saved = getCustomUpdateUrl();
    return saved && !isAiStudioPortalUrl(saved) ? saved : CLOUD_RUN_PUBLIC_URL;
  });
  const [showVoiceTuning, setShowVoiceTuning] = useState<boolean>(false);
  const [voiceOverrideRev, setVoiceOverrideRev] = useState<number>(0);
  const [neuralVoiceStatus, setNeuralVoiceStatus] = useState<NeuralVoiceStatus>(() =>
    digimonVoice.getNeuralVoiceStatus()
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionHandle | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef<number>(0);
  const continuousResumeTimerRef = useRef<number | null>(null);
  const pointerDownAtRef = useRef<number>(0);
  const pointerHeldSubmitRef = useRef<boolean>(false);
  const lastPartnerKeyRef = useRef<string>('');

  const isOpenRef = useRef<boolean>(isOpen);
  isOpenRef.current = isOpen;
  const autoSpeakRef = useRef<boolean>(autoSpeak);
  autoSpeakRef.current = autoSpeak;
  const continuousModeRef = useRef<boolean>(continuousMode);
  continuousModeRef.current = continuousMode;
  const isThinkingRef = useRef<boolean>(isThinking);
  isThinkingRef.current = isThinking;
  const hasMessagesRef = useRef<boolean>(false);
  hasMessagesRef.current = messages.length > 0;

  const speechRecSupported = useMemo(() => isSpeechRecognitionSupported(), []);
  const speechSynthSupported = useMemo(() => isSpeechSynthesisSupported(), []);
  const webAudioSupported = useMemo(() => Boolean(sound.getAudioContext()), []);

  useEffect(() => {
    const handleOverrideChange = () => {
      setVoiceOverrideRev((v) => v + 1);
    };
    window.addEventListener(VOICE_OVERRIDE_CHANGED_EVENT, handleOverrideChange);
    return () => {
      window.removeEventListener(VOICE_OVERRIDE_CHANGED_EVENT, handleOverrideChange);
    };
  }, []);

  const voiceProfile: DigimonVoiceProfile = useMemo(
    () => resolveDigimonVoiceProfile(pet.currentSpeciesId, pet.stage, species),
    [pet.currentSpeciesId, pet.stage, species, voiceOverrideRev]
  );
  const voiceProfileRef = useRef<DigimonVoiceProfile>(voiceProfile);
  voiceProfileRef.current = voiceProfile;
  const hasVoiceCustomization =
    voiceProfile.isCustomPreset || voiceProfile.pitchOffset !== 0 || voiceProfile.rateOffset !== 0;

  const speciesName = species?.name || pet.nickname || 'Digimon';
  const savedPlayerName = (pet.playerName || '').trim();
  const partnerKey = `${pet.currentSpeciesId || 'none'}:${pet.stage}`;

  const clearContinuousTimer = useCallback(() => {
    if (continuousResumeTimerRef.current !== null) {
      window.clearTimeout(continuousResumeTimerRef.current);
      continuousResumeTimerRef.current = null;
    }
  }, []);

  const stopAllVoiceActivity = useCallback(
    (abortInFlight = true) => {
      clearContinuousTimer();
      if (recognitionRef.current) {
        recognitionRef.current.abort();
        recognitionRef.current = null;
      }
      setIsListening(false);
      setInterimTranscript('');
      digimonVoice.stopSpeaking();
      setIsSpeaking(false);

      if (abortInFlight) {
        requestSeqRef.current += 1;
        if (abortControllerRef.current) {
          try {
            abortControllerRef.current.abort();
          } catch {}
          abortControllerRef.current = null;
        }
        setIsThinking(false);
      }
    },
    [clearContinuousTimer]
  );

  // Keep local speaking & neural voice status indicators synchronized with controller
  useEffect(() => {
    const unsubSpeak = digimonVoice.subscribe((speaking) => {
      setIsSpeaking(speaking);
    });
    const unsubStatus = digimonVoice.subscribeNeuralStatus((status) => {
      setNeuralVoiceStatus(status);
    });
    setNeuralVoiceStatus(digimonVoice.getNeuralVoiceStatus());
    return () => {
      unsubSpeak();
      unsubStatus();
    };
  }, []);

  // Stop speech if global sound gets muted and keep header icon reactive
  useEffect(() => {
    setIsMasterMuted(sound.getMuted());
    const handleMasterSoundChanged = (evt: Event) => {
      const muted = Boolean((evt as CustomEvent<{ muted?: boolean }>)?.detail?.muted);
      setIsMasterMuted(muted);
      if (muted) {
        clearContinuousTimer();
        digimonVoice.stopSpeaking();
        setIsSpeaking(false);
      }
    };
    window.addEventListener('digipet-master-sound-changed', handleMasterSoundChanged);
    return () => {
      window.removeEventListener('digipet-master-sound-changed', handleMasterSoundChanged);
    };
  }, [clearContinuousTimer]);

  // Cancel all speech/recognition/fetches whenever modal closes or unmounts
  useEffect(() => {
    if (!isOpen) {
      stopAllVoiceActivity(true);
    }
  }, [isOpen, stopAllVoiceActivity]);

  useEffect(() => {
    return () => {
      stopAllVoiceActivity(true);
    };
  }, [stopAllVoiceActivity]);

  const speakWithProfile = useCallback(
    (text: string, profile: DigimonVoiceProfile, allowContinuousResume: boolean) => {
      if (!isOpenRef.current || sound.getMuted()) return;
      digimonVoice.speak(text, profile, {
        onEnd: () => {
          if (
            allowContinuousResume &&
            isOpenRef.current &&
            continuousModeRef.current &&
            !isThinkingRef.current &&
            !sound.getMuted()
          ) {
            clearContinuousTimer();
            continuousResumeTimerRef.current = window.setTimeout(() => {
              continuousResumeTimerRef.current = null;
              if (
                isOpenRef.current &&
                continuousModeRef.current &&
                !isThinkingRef.current &&
                !digimonVoice.isSpeaking()
              ) {
                beginListeningRef.current();
              }
            }, 340);
          }
        },
      });
    },
    [clearContinuousTimer]
  );

  const latestPetContextRef = useRef({
    playerName: pet.playerName,
    currentSpeciesId: pet.currentSpeciesId,
    tamerProfile: pet.tamerProfile,
    hunger: pet.hunger,
    happiness: pet.happiness,
    isSick: pet.isSick,
    careMistakes: pet.careMistakes,
  });
  latestPetContextRef.current = {
    playerName: pet.playerName,
    currentSpeciesId: pet.currentSpeciesId,
    tamerProfile: pet.tamerProfile,
    hunger: pet.hunger,
    happiness: pet.happiness,
    isSick: pet.isSick,
    careMistakes: pet.careMistakes,
  };

  const onUpdateTamerProfileRef = useRef(onUpdateTamerProfile);
  onUpdateTamerProfileRef.current = onUpdateTamerProfile;

  // Sync profile + refresh greeting smoothly on open, species switch, or evolution
  useEffect(() => {
    if (!isOpen) return;

    const snap = latestPetContextRef.current;
    const saved = snap.playerName || '';
    setDraftName(saved);
    setIsEditingName(!saved.trim());
    setConnectionError(null);
    setVoiceError(null);
    const savedCustomServer = getCustomUpdateUrl();
    if (savedCustomServer && isAiStudioPortalUrl(savedCustomServer)) {
      setCustomUpdateUrl('');
      digimonVoice.resetSpeakHostCooldowns();
      setServerUrlDraft(CLOUD_RUN_PUBLIC_URL);
    } else {
      setServerUrlDraft(savedCustomServer || CLOUD_RUN_PUBLIC_URL);
    }

    const prevKey = lastPartnerKeyRef.current;
    const partnerChanged = prevKey !== '' && prevKey !== partnerKey;
    lastPartnerKeyRef.current = partnerKey;

    if (partnerChanged) {
      // Stop any stale voice/fetch from the previous form and welcome in the new voice profile
      stopAllVoiceActivity(true);
      const opener = pickDigimonTalkGreeting(snap.currentSpeciesId, {
        playerName: saved,
        tamerProfile: snap.tamerProfile,
        hunger: snap.hunger,
        happiness: snap.happiness,
        isSick: snap.isSick,
        careMistakes: snap.careMistakes,
      });
      setMessages([{ role: 'model', text: opener.text }]);
      if (autoSpeakRef.current && !sound.getMuted()) {
        speakWithProfile(opener.text, voiceProfileRef.current, false);
      }
      return;
    }

    if (!hasMessagesRef.current) {
      const opener = pickDigimonTalkGreeting(snap.currentSpeciesId, {
        playerName: saved,
        tamerProfile: snap.tamerProfile,
        hunger: snap.hunger,
        happiness: snap.happiness,
        isSick: snap.isSick,
        careMistakes: snap.careMistakes,
      });
      hasMessagesRef.current = true;
      setMessages([{ role: 'model', text: opener.text }]);
      if (opener.askedQuestion && onUpdateTamerProfileRef.current) {
        onUpdateTamerProfileRef.current({
          ...(snap.tamerProfile || {}),
          lastQuestionAskedAt: Date.now(),
        });
      }
      if (autoSpeakRef.current && !sound.getMuted()) {
        speakWithProfile(opener.text, voiceProfileRef.current, false);
      }
    }
  }, [isOpen, partnerKey, stopAllVoiceActivity, speakWithProfile]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking, interimTranscript]);

  const commitName = (raw: string): string => {
    const clean = raw.trim();
    if (clean !== savedPlayerName) {
      onUpdatePlayerName?.(clean);
    }
    if (clean) {
      setIsEditingName(false);
    }
    return clean;
  };

  const handleSend = useCallback(
    async (rawText: string, viaVoice = false) => {
      const clean = rawText.trim();
      if (!clean || isThinkingRef.current) return;

      clearContinuousTimer();
      digimonVoice.stopSpeaking();
      unlockVoiceAudio();

      const activePlayerName =
        isEditingName && draftName.trim()
          ? commitName(draftName)
          : savedPlayerName || draftName.trim();

      if (!viaVoice) {
        sound.playButton();
      }

      const activeSeq = ++requestSeqRef.current;
      if (abortControllerRef.current) {
        try {
          abortControllerRef.current.abort();
        } catch {}
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const userTurn: TalkMessage = { role: 'user', text: clean, viaVoice };
      setMessages((prev) => [...prev, userTurn]);
      if (!viaVoice) setInputText('');
      setVoiceError(null);
      setIsThinking(true);

      const currentHistorySnapshot = messages.slice(-8).map(({ role, text }) => ({ role, text }));
      const contextualHistory: DigimonChatTurn[] = activePlayerName
        ? [
            {
              role: 'user',
              text: `My name is ${activePlayerName}. Remember to address me directly by ${activePlayerName}.`,
            },
            {
              role: 'model',
              text: `Got it, ${activePlayerName}! I will always call you ${activePlayerName}.`,
            },
            ...currentHistorySnapshot,
          ]
        : currentHistorySnapshot;

      const extractedProfile = extractTamerProfileFacts(clean, pet.tamerProfile);
      const baseProfile = extractedProfile || pet.tamerProfile;
      const bumpedProfile = {
        ...(baseProfile || {}),
        bondScore: Math.min(9999, (baseProfile?.bondScore ?? 0) + 3),
        lastInteractionAt: Date.now(),
      };
      if (onUpdateTamerProfile) {
        onUpdateTamerProfile(bumpedProfile);
      }

      try {
        const result = await fetchDigimonAiDialogue({
          speciesName,
          speciesId: pet.currentSpeciesId,
          stage: pet.stage,
          attribute: species?.attribute,
          type: species?.type,
          description: species?.description,
          signatureMove: species?.signatureMove?.name,
          crestName: egg?.crestName,
          tamerName: egg?.tamerName,
          playerName: activePlayerName || undefined,
          tamerProfile: bumpedProfile,
          hunger: pet.hunger,
          happiness: pet.happiness,
          energy: pet.energy,
          strength: pet.strength,
          weight: pet.weight,
          isSick: pet.isSick,
          poopCount: pet.poopCount,
          battlesWon: pet.battlesWon,
          battlesTotal: pet.battlesTotal,
          careMistakes: pet.careMistakes,
          userMessage: clean,
          roomWeather: pet.roomWeather,
          history: contextualHistory,
          voicePersona: voiceProfileRef.current.persona,
          voiceMode: viaVoice || autoSpeakRef.current,
          signal: controller.signal,
        });

        if (result.aborted || activeSeq !== requestSeqRef.current || !isOpenRef.current) {
          return;
        }

        setMessages((prev) => [...prev, { role: 'model', text: result.text }]);
        if (result.source === 'ai') {
          setConnectionError(null);
          setMoodAction('happy');
          window.setTimeout(() => setMoodAction('idle'), 1500);

          if ((autoSpeakRef.current || viaVoice) && !sound.getMuted()) {
            speakWithProfile(
              result.text,
              voiceProfileRef.current,
              continuousModeRef.current
            );
          } else {
            sound.playAlert();
          }
        } else {
          if (result.error) {
            setConnectionError(result.error);
          }
          if (!sound.getMuted()) {
            sound.playAlert();
          }
          if (continuousModeRef.current) {
            setContinuousMode(false);
          }
        }
      } catch {
        if (activeSeq === requestSeqRef.current && isOpenRef.current) {
          setConnectionError('Could not reach Digi-Network right now.');
          if (!sound.getMuted()) sound.playAlert();
          setContinuousMode(false);
        }
      } finally {
        if (activeSeq === requestSeqRef.current) {
          abortControllerRef.current = null;
          setIsThinking(false);
        }
      }
    },
    [
      clearContinuousTimer,
      draftName,
      egg?.crestName,
      egg?.tamerName,
      isEditingName,
      messages,
      onUpdateTamerProfile,
      pet.battlesTotal,
      pet.battlesWon,
      pet.careMistakes,
      pet.currentSpeciesId,
      pet.energy,
      pet.happiness,
      pet.hunger,
      pet.isSick,
      pet.poopCount,
      pet.stage,
      pet.strength,
      pet.tamerProfile,
      pet.weight,
      savedPlayerName,
      speakWithProfile,
      species?.attribute,
      species?.description,
      species?.signatureMove?.name,
      species?.type,
      speciesName,
    ]
  );

  const handleSendRef = useRef(handleSend);
  handleSendRef.current = handleSend;

  const beginListening = useCallback(() => {
    if (!isOpenRef.current || isThinkingRef.current) return;

    clearContinuousTimer();
    digimonVoice.stopSpeaking();

    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }

    if (!speechRecSupported) {
      setMicHardBlocked(true);
      continuousModeRef.current = false;
      setContinuousMode(false);
      setVoiceError('Speech recognition is unavailable in this browser. Use text chat below!');
      return;
    }

    setMicHardBlocked(false);
    setVoiceError(null);
    setInterimTranscript('');
    setIsListening(true);

    const handle = startVoiceRecognition({
      onInterim: (text) => {
        if (isOpenRef.current) setInterimTranscript(text);
      },
      onFinal: (finalText) => {
        if (!isOpenRef.current) return;
        setInterimTranscript('');
        setIsListening(false);
        recognitionRef.current = null;
        if (finalText.trim()) {
          handleSendRef.current(finalText, true);
        }
      },
      onError: (friendlyReason, isHardBlock) => {
        if (!isOpenRef.current) return;
        setIsListening(false);
        setInterimTranscript('');
        setVoiceError(friendlyReason);
        if (isHardBlock) {
          setMicHardBlocked(true);
          continuousModeRef.current = false;
          setContinuousMode(false);
        }
      },
      onEnd: () => {
        if (!isOpenRef.current) return;
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;
      },
    });

    if (handle) {
      recognitionRef.current = handle;
    } else {
      setIsListening(false);
    }
  }, [clearContinuousTimer, speechRecSupported]);

  const beginListeningRef = useRef(beginListening);
  beginListeningRef.current = beginListening;

  const stopListening = useCallback((submitPartial: boolean) => {
    if (!recognitionRef.current) {
      setIsListening(false);
      return;
    }
    if (submitPartial) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.abort();
      recognitionRef.current = null;
      setIsListening(false);
      setInterimTranscript('');
    }
  }, []);

  const toggleAutoSpeak = () => {
    const next = !autoSpeak;
    setAutoSpeak(next);
    try {
      localStorage.setItem(VOICE_AUTOSPEAK_KEY, String(next));
    } catch {}
    if (next) {
      if (sound.getMuted()) {
        sound.setMuted(false);
      }
      unlockVoiceAudio();
      sound.playButton();
    } else {
      clearContinuousTimer();
      digimonVoice.stopSpeaking();
      setIsSpeaking(false);
    }
  };

  const toggleContinuousMode = () => {
    sound.playButton();
    if (!speechRecSupported) {
      setVoiceError('Hands-free voice requires microphone access. You can type below anytime.');
      return;
    }
    const next = !continuousMode;
    continuousModeRef.current = next;
    setContinuousMode(next);
    if (next) {
      setMicHardBlocked(false);
      setVoiceError(null);
      if (!autoSpeak) {
        setAutoSpeak(true);
        try {
          localStorage.setItem(VOICE_AUTOSPEAK_KEY, 'true');
        } catch {}
      }
      if (sound.getMuted()) sound.setMuted(false);
      if (!isListening && !isThinking && !isSpeaking) {
        beginListening();
      }
    } else {
      clearContinuousTimer();
      if (isListening) {
        stopListening(true);
      }
    }
  };

  const handleMicPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isThinking) return;
    e.preventDefault();
    unlockVoiceAudio();
    pointerDownAtRef.current = Date.now();
    pointerHeldSubmitRef.current = false;

    if (isListening) {
      // Tapping while already listening stops and submits immediately
      stopListening(true);
      return;
    }

    pointerHeldSubmitRef.current = true;
    beginListening();
  };

  const handleMicPointerUp = () => {
    if (!pointerHeldSubmitRef.current) return;
    pointerHeldSubmitRef.current = false;
    const heldMs = Date.now() - pointerDownAtRef.current;
    // If held intentionally (>= 380ms), finish push-to-talk cleanly on release;
    // quick taps stay open until natural pause or second tap.
    if (heldMs >= 380 && isListening) {
      stopListening(true);
    }
  };

  const handleClose = () => {
    setContinuousMode(false);
    stopAllVoiceActivity(true);
    onClose();
  };

  if (!isOpen) return null;

  const voiceStatus: VoiceStatus = isListening
    ? 'listening'
    : isThinking
    ? 'thinking'
    : isSpeaking
    ? 'speaking'
    : 'idle';

  const statusToneClasses =
    voiceStatus === 'listening'
      ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-200'
      : voiceStatus === 'speaking'
      ? 'bg-cyan-950/70 border-cyan-400/50 text-cyan-200'
      : voiceStatus === 'thinking'
      ? 'bg-amber-950/50 border-amber-500/40 text-amber-200'
      : 'bg-slate-950/80 border-slate-800 text-slate-300';

  return (
    <div
      onClick={handleClose}
      className="dv-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/90 backdrop-blur-md android-safe-modal"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        data-dv-accent="cyan" className="dv-modal-card relative w-full max-w-md bg-slate-900 border-2 border-cyan-500/60 rounded-3xl p-3.5 sm:p-4 shadow-2xl flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-800 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => goBack(handleClose)}
              aria-label="Back"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h3 className="font-chakra font-bold text-white text-sm sm:text-base flex items-center gap-1.5 truncate">
                <span className="truncate">TALK TO {speciesName.toUpperCase()}</span>
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                {pet.stage.toUpperCase()} · {voiceProfile.presetTag} · {voiceProfile.voiceLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                setShowVoiceTuning((v) => !v);
              }}
              aria-expanded={showVoiceTuning}
              aria-label="Toggle voice preset and pitch tuning"
              title="Voice preset & pitch/rate tuning"
              className={`min-w-[44px] min-h-[44px] px-2.5 rounded-xl border text-xs font-chakra font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                showVoiceTuning || hasVoiceCustomization
                  ? 'bg-violet-500/20 border-violet-400/60 text-violet-200 hover:bg-violet-500/30'
                  : 'bg-slate-800/90 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Preset</span>
            </button>

            <button
              type="button"
              onClick={toggleAutoSpeak}
              aria-label={autoSpeak && !isMasterMuted ? 'Mute voice replies' : 'Unmute auto-speak voice replies'}
              title={autoSpeak && !isMasterMuted ? 'Auto-speak ON (tap to mute)' : 'Voice muted (tap to unmute)'}
              className={`min-w-[44px] min-h-[44px] px-2.5 rounded-xl border text-xs font-chakra font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                autoSpeak && !isMasterMuted
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 hover:bg-cyan-500/30'
                  : 'bg-slate-800/90 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              {autoSpeak && !isMasterMuted ? (
                <>
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Voice</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Muted</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close talk dialog"
              className="dv-modal-close min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Partner Preview */}
        <div className="mt-2.5 py-2 px-3 bg-gradient-to-b from-sky-950/50 to-slate-950 border border-slate-800 rounded-2xl flex items-center gap-3">
          <div className="shrink-0 flex items-center justify-center min-w-[60px]">
            <DigimonSprite
              species={species}
              egg={pet.stage === 'egg' ? egg : undefined}
              action={pet.isSick ? 'sick' : moodAction}
              scale={0.82}
              showMoodIndicator={false}
            />
          </div>
          <div className="flex-1 min-w-0 text-xs text-slate-300">
            <div className="font-chakra font-bold text-cyan-300 text-xs mb-0.5 truncate">
              {speciesName} is with you{savedPlayerName ? `, ${savedPlayerName}` : ''}!
            </div>
            <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
              {species?.description ||
                `Your ${pet.stage} companion is ready to chat about adventures, training, or anything on your mind.`}
            </p>
            {pet.tamerProfile?.recentFacts && pet.tamerProfile.recentFacts.length > 0 && (
              <div className="mt-1 text-[10px] text-cyan-200/80 truncate">
                Remembers: {pet.tamerProfile.recentFacts.slice(0, 2).join(' · ')}
              </div>
            )}
          </div>
        </div>

        {/* Voice Status & Hands-Free Bar */}
        <div
          className={`mt-2 px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${statusToneClasses}`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {voiceStatus === 'listening' && (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                <span className="text-xs font-chakra font-bold truncate">
                  {interimTranscript ? `“${interimTranscript}”` : 'Listening... speak now'}
                </span>
              </>
            )}
            {voiceStatus === 'thinking' && (
              <>
                <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin shrink-0" />
                <span className="text-xs font-chakra font-bold truncate">
                  {speciesName} is thinking...
                </span>
              </>
            )}
            {voiceStatus === 'speaking' && (
              <>
                <div className="flex items-end gap-0.5 h-3.5 shrink-0" aria-hidden="true">
                  <span className="voice-eq-bar w-1 h-3 bg-cyan-300 rounded-full" />
                  <span
                    className="voice-eq-bar w-1 h-3.5 bg-cyan-400 rounded-full"
                    style={{ animationDelay: '0.15s' }}
                  />
                  <span
                    className="voice-eq-bar w-1 h-2.5 bg-cyan-300 rounded-full"
                    style={{ animationDelay: '0.3s' }}
                  />
                </div>
                <span className="text-xs font-chakra font-bold truncate">
                  {speciesName} is speaking...
                </span>
              </>
            )}
            {voiceStatus === 'idle' && (
              <>
                <Mic className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="text-[11px] font-chakra truncate">
                  {speechRecSupported && !micHardBlocked
                    ? continuousMode
                      ? 'Hands-free active · tap mic to speak'
                      : 'Hold or tap mic to talk · or type below'
                    : 'Type to chat · voice playback ready'}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {voiceStatus === 'speaking' && (
              <button
                type="button"
                onClick={() => {
                  digimonVoice.stopSpeaking();
                  clearContinuousTimer();
                }}
                aria-label="Stop speaking"
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 text-[11px] font-chakra font-bold flex items-center gap-1 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>
            )}

            {speechRecSupported && (
              <button
                type="button"
                onClick={toggleContinuousMode}
                aria-pressed={continuousMode}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-chakra font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                  continuousMode
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                    : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:text-white'
                }`}
                title="Automatically listen again after your Digimon finishes replying"
              >
                <Radio className="w-3 h-3 shrink-0" />
                <span>Hands-free</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Voice Preset & Pitch/Rate Fine-Tuning Drawer */}
        {showVoiceTuning && (
          <div className="mt-2 p-2.5 rounded-2xl bg-slate-950/95 border border-violet-500/35 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-chakra font-bold text-violet-200 flex items-center gap-1.5">
                  <span>VOICE PRESET</span>
                  <span className="px-1.5 py-0.5 rounded bg-violet-500/20 border border-violet-400/40 text-[10px] font-mono text-violet-200">
                    {voiceProfile.presetTag}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 truncate">
                  {VOICE_PRESETS[voiceProfile.presetTag].shortDesc}
                  {voiceProfile.isCustomPreset ? ' · custom override' : ' · auto-matched'}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (sound.getMuted()) sound.setMuted(false);
                    setAutoSpeak(true);
                    try {
                      localStorage.setItem(VOICE_AUTOSPEAK_KEY, 'true');
                    } catch {}
                    unlockVoiceAudio();
                    const previewLine = resolveDigimonVoicePreviewLine(speciesName, voiceProfile);
                    speakWithProfile(previewLine, voiceProfile, false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 text-[10px] font-chakra font-bold flex items-center gap-1 cursor-pointer"
                  title="Preview current voice preset and pitch/rate settings"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Preview</span>
                </button>

                {hasVoiceCustomization && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      clearDigimonVoiceOverride(pet.currentSpeciesId);
                      setVoiceOverrideRev((v) => v + 1);
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-[10px] font-chakra font-bold flex items-center gap-1 cursor-pointer"
                    title="Reset preset and pitch/rate sliders to species default"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Auto</span>
                  </button>
                )}
              </div>
            </div>

            {/* 7 Voice Preset Tags */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {VOICE_PRESET_TAGS.map((tag: VoicePresetTag) => {
                const cfg = VOICE_PRESETS[tag];
                const isSelected = voiceProfile.presetTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      setDigimonVoiceOverride(pet.currentSpeciesId, { presetTag: tag });
                      setVoiceOverrideRev((v) => v + 1);
                    }}
                    title={`${cfg.label}: ${cfg.shortDesc}`}
                    className={`px-2 py-1.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-violet-500/25 border-violet-400 text-white'
                        : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    <div className="text-[10px] font-mono font-bold truncate">{tag}</div>
                    <div className="text-[9px] text-slate-400 truncate">{cfg.shortDesc}</div>
                  </button>
                );
              })}
            </div>

            {/* Pitch & Rate Fine-Tuning */}
            <div className="grid grid-cols-2 gap-3 pt-0.5">
              <label className="block text-[10px] text-slate-300">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-chakra font-bold uppercase text-slate-400">Pitch</span>
                  <span className="font-mono text-cyan-300">
                    {voiceProfile.speech.pitch.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={-0.25}
                  max={0.25}
                  step={0.02}
                  value={voiceProfile.pitchOffset}
                  onChange={(e) => {
                    setDigimonVoiceOverride(pet.currentSpeciesId, {
                      pitchOffset: Number(e.target.value),
                    });
                    setVoiceOverrideRev((v) => v + 1);
                  }}
                  aria-label="Adjust voice pitch"
                  className="w-full accent-violet-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                />
              </label>

              <label className="block text-[10px] text-slate-300">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-chakra font-bold uppercase text-slate-400">Speed</span>
                  <span className="font-mono text-cyan-300">
                    {voiceProfile.speech.rate.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={-0.2}
                  max={0.2}
                  step={0.02}
                  value={voiceProfile.rateOffset}
                  onChange={(e) => {
                    setDigimonVoiceOverride(pet.currentSpeciesId, {
                      rateOffset: Number(e.target.value),
                    });
                    setVoiceOverrideRev((v) => v + 1);
                  }}
                  aria-label="Adjust speech speed"
                  className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                />
              </label>
            </div>

            {!speechSynthSupported && !webAudioSupported && !Capacitor.isNativePlatform() && (
              <p className="text-[10px] text-amber-300/90">
                Speech and audio playback APIs are limited in this browser—text chat remains active.
              </p>
            )}
          </div>
        )}

        {/* Graceful Mic / Speech Fallback Notice */}
        {voiceError && (
          <div className="mt-2 px-3 py-1.5 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-[11px] flex items-center justify-between gap-2">
            <span>{voiceError}</span>
            <button
              type="button"
              onClick={() => setVoiceError(null)}
              aria-label="Dismiss notice"
              className="p-1 text-amber-300 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Player / Tamer Name Bar */}
        <div className="my-2 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-300 shrink-0">
            <User className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-pixel text-[9px] text-amber-300">YOUR NAME:</span>
          </div>

          {isEditingName ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sound.playButton();
                commitName(draftName);
              }}
              className="flex-1 flex items-center gap-1.5 min-w-0"
            >
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={20}
                placeholder="Enter your name..."
                className="flex-1 min-w-0 bg-slate-900 border border-amber-500/40 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-amber-400 placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-[9px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Check className="w-3 h-3" />
                <span>SAVE</span>
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-chakra font-bold text-white truncate">
                {savedPlayerName || 'Tamer'}
              </span>
              <button
                type="button"
                onClick={() => {
                  sound.playButton();
                  setDraftName(savedPlayerName);
                  setIsEditingName(true);
                }}
                className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-[9px] font-pixel flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Pencil className="w-2.5 h-2.5" />
                <span>EDIT</span>
              </button>
            </div>
          )}
        </div>

        {/* Conversation Thread */}
        <div
          ref={scrollRef}
          className="flex-1 min-h-[145px] max-h-[260px] overflow-y-auto space-y-2.5 pr-1 mb-2.5 bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3"
        >
          {messages.length === 0 && !isThinking && (
            <div className="text-center text-slate-500 text-xs py-7 px-2">
              Say hello to <span className="text-cyan-300 font-bold">{speciesName}</span>
              {savedPlayerName ? `, ${savedPlayerName}` : ''} or tap the mic below!
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[86%] rounded-2xl px-3 py-2 text-xs leading-relaxed flex items-start gap-2 ${
                  msg.role === 'user'
                    ? 'bg-cyan-600 text-white rounded-br-sm'
                    : 'bg-slate-800 text-slate-100 border border-slate-700 rounded-bl-sm'
                }`}
              >
                {msg.role === 'user' && msg.viaVoice && (
                  <Mic className="w-3 h-3 mt-0.5 text-cyan-100 shrink-0" aria-hidden="true" />
                )}
                <span className="flex-1">{msg.text}</span>
                {msg.role === 'model' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (sound.getMuted()) sound.setMuted(false);
                      unlockVoiceAudio();
                      speakWithProfile(msg.text, voiceProfile, false);
                    }}
                    aria-label={`Play ${speciesName} reply aloud`}
                    title="Speak this reply"
                    className="p-1 -mr-1 -mt-0.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-700/60 cursor-pointer shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}

          {isThinking && (
            <div className="flex justify-start">
              <div className="bg-slate-800/90 border border-cyan-500/30 text-cyan-300 rounded-2xl rounded-bl-sm px-3 py-2 text-xs flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
                <span>{speciesName} is thinking...</span>
              </div>
            </div>
          )}
        </div>

        {/* Native APK Server URL & Voice Quota Helper */}
        {(connectionError ||
          neuralVoiceStatus === 'server-missing-route' ||
          neuralVoiceStatus === 'quota-limited') &&
          Capacitor.isNativePlatform() && (
            <div className="mb-2 p-2.5 rounded-xl bg-amber-950/50 border border-amber-500/40 text-[11px] space-y-2">
              <div className="flex items-center justify-between gap-2 text-amber-200">
                <span className="truncate">
                  {connectionError
                    ? 'Need a public .run.app Server URL for mobile AI Chat'
                    : neuralVoiceStatus === 'quota-limited'
                    ? 'Server voice quota reached — using device voice'
                    : 'Using device voice — deploy latest server or set .run.app URL'}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {neuralVoiceStatus === 'quota-limited' && !connectionError && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        digimonVoice.resetSpeakHostCooldowns();
                      }}
                      className="px-2 py-0.5 rounded-md bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 font-pixel text-[8px] cursor-pointer"
                    >
                      RETRY
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowServerConfig((v) => !v)}
                    className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300 font-pixel text-[8px] flex items-center gap-1 cursor-pointer"
                  >
                    <Globe className="w-2.5 h-2.5" />
                    <span>{showServerConfig ? 'HIDE' : 'SET URL'}</span>
                  </button>
                </div>
              </div>
              {showServerConfig && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="url"
                      value={serverUrlDraft}
                      onChange={(e) => setServerUrlDraft(e.target.value)}
                      placeholder={CLOUD_RUN_PUBLIC_URL}
                      className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-white focus:outline-none focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        sound.playButton();
                        const trimmed = serverUrlDraft.trim();
                        if (isAiStudioPortalUrl(trimmed)) {
                          setServerUrlDraft(CLOUD_RUN_PUBLIC_URL);
                          setCustomUpdateUrl(CLOUD_RUN_PUBLIC_URL);
                        } else {
                          setCustomUpdateUrl(trimmed);
                        }
                        digimonVoice.resetSpeakHostCooldowns();
                        setShowServerConfig(false);
                        setConnectionError(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-pixel text-[8px] font-bold shrink-0 cursor-pointer"
                    >
                      SAVE
                    </button>
                  </div>
                  {isAiStudioPortalUrl(serverUrlDraft) && (
                    <div className="text-[10px] text-amber-300/90">
                      ai.studio links require browser sign-in — tap SAVE to switch to the Cloud Run server URL.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

        {/* Quick Prompts */}
        <div className="flex flex-wrap gap-1.5 mb-2">
          {[
            'How are you feeling today?',
            'Tell me about yourself!',
            'Ask me a question!',
            'Any training advice?',
          ].map((prompt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                unlockVoiceAudio();
                handleSend(prompt, false);
              }}
              disabled={isThinking}
              className="text-[10px] px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 active:scale-95 transition-all cursor-pointer disabled:opacity-40"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Form + Push-to-Talk Voice Button */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            unlockVoiceAudio();
            handleSend(inputText, false);
          }}
          className="flex items-center gap-1.5 sm:gap-2"
        >
          <button
            type="button"
            disabled={isThinking || !speechRecSupported}
            onPointerDown={handleMicPointerDown}
            onPointerUp={handleMicPointerUp}
            onPointerCancel={handleMicPointerUp}
            onContextMenu={(e) => e.preventDefault()}
            aria-label={isListening ? 'Stop listening and send' : 'Hold or tap to talk'}
            title={
              !speechRecSupported
                ? 'Voice input unavailable — type to chat'
                : micHardBlocked
                ? 'Tap to retry microphone access'
                : isListening
                ? 'Listening... tap to send now'
                : 'Hold to talk (or tap for auto-stop)'
            }
            className={`min-w-[44px] min-h-[44px] px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 shrink-0 touch-none select-none cursor-pointer transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed ${
              isListening
                ? 'bg-emerald-500 text-slate-950 ring-2 ring-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.55)]'
                : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40'
            }`}
          >
            {!speechRecSupported || micHardBlocked ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className={`w-4 h-4 ${isListening ? 'animate-pulse' : ''}`} />
            )}
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={isListening ? 'Listening...' : `Ask ${speciesName} anything...`}
            className="flex-1 min-w-0 min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 placeholder:text-slate-500"
          />

          <button
            type="submit"
            onPointerDown={() => unlockVoiceAudio()}
            disabled={!inputText.trim() || isThinking}
            aria-label="Send message"
            className="min-w-[44px] min-h-[44px] px-3.5 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-bold rounded-xl cursor-pointer disabled:opacity-40 transition-all active:scale-95 flex items-center justify-center gap-1 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline text-xs font-pixel">SEND</span>
          </button>
        </form>
      </motion.div>
    </div>
  );
};
