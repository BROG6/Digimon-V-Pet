/**
 * DigiPet Voice & Per-Digimon Vocal Persona Engine
 * Manages per-species / per-stage voice profiles, Web Speech API recognition & synthesis,
 * and Web Audio API vocal-character filters with clean queuing & cancellation.
 */

import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { DigimonSpecies, DigimonStage } from '../types/digimon';
import {
  AppUpdatePlugin,
  getPreferredSpeakUrl,
  resolveSpeakEndpointCandidates,
  setPreferredSpeakUrl,
} from './appUpdater';
import { sound } from './audio';

export type NeuralVoiceStatus =
  | 'unknown'
  | 'active'
  | 'quota-limited'
  | 'server-missing-route'
  | 'offline';

export type VoiceEnergyLevel = 'calm' | 'warm' | 'spirited' | 'explosive';

export type VoiceFilterPreset =
  | 'bubbly-warm'
  | 'bright-spark'
  | 'digital-radio'
  | 'deep-rumble'
  | 'celestial-reverb'
  | 'shadow-echo';

export type VoiceTimbrePreference = 'bright' | 'warm' | 'deep' | 'neutral';
export type VoiceGender = 'male' | 'female' | 'young';

export type VoicePresetTag =
  | 'fem-bright'
  | 'fem-warm'
  | 'fem-fierce'
  | 'masc-energetic'
  | 'masc-deep'
  | 'beast-raw'
  | 'mech-digital';

export type GeminiPrebuiltVoiceName = 'Puck' | 'Zephyr' | 'Kore' | 'Fenrir' | 'Charon';

export interface VoicePresetConfig {
  tag: VoicePresetTag;
  label: string;
  shortDesc: string;
  spokenStyleNote: string;
  neuralVoiceName: GeminiPrebuiltVoiceName;
  speech: DigimonVoiceSynthesisConfig;
  audioFx: DigimonAudioFilterConfig;
}

export const VOICE_PRESET_TAGS: VoicePresetTag[] = [
  'fem-bright',
  'fem-warm',
  'fem-fierce',
  'masc-energetic',
  'masc-deep',
  'beast-raw',
  'mech-digital',
];

export const VOICE_PRESETS: Record<VoicePresetTag, VoicePresetConfig> = {
  'fem-bright': {
    tag: 'fem-bright',
    label: 'Fem Bright',
    shortDesc: 'Light, energetic, upbeat',
    spokenStyleNote:
      'Light, energetic, upbeat feminine voice with bright warmth, quick contractions, and cheerful enthusiasm.',
    neuralVoiceName: 'Zephyr',
    speech: {
      pitch: 1.24,
      rate: 1.05,
      volume: 0.94,
      timbrePreference: 'bright',
      voiceGender: 'female',
    },
    audioFx: {
      preset: 'bright-spark',
      lowGainDb: 1.5,
      bandpassHz: 1650,
      bandpassQ: 0.95,
      lowpassHz: 7200,
      echoDelaySec: 0.02,
      echoFeedback: 0.05,
      echoWetMix: 0.06,
      cueBaseHz: 560,
      cueWaveform: 'sine',
    },
  },
  'fem-warm': {
    tag: 'fem-warm',
    label: 'Fem Warm',
    shortDesc: 'Smooth, calm, graceful',
    spokenStyleNote:
      'Smooth, calm, graceful feminine delivery—gentle warmth, poised phrasing, and relaxed conversational pacing.',
    neuralVoiceName: 'Kore',
    speech: {
      pitch: 1.04,
      rate: 0.94,
      volume: 0.95,
      timbrePreference: 'warm',
      voiceGender: 'female',
    },
    audioFx: {
      preset: 'celestial-reverb',
      lowGainDb: 2.5,
      bandpassHz: 1300,
      bandpassQ: 0.9,
      lowpassHz: 6800,
      echoDelaySec: 0.075,
      echoFeedback: 0.14,
      echoWetMix: 0.14,
      cueBaseHz: 460,
      cueWaveform: 'sine',
    },
  },
  'fem-fierce': {
    tag: 'fem-fierce',
    label: 'Fem Fierce',
    shortDesc: 'Confident, sharp, commanding',
    spokenStyleNote:
      'Confident, sharp, commanding feminine tone—crisp articulation, witty poise, and bold direct phrasing.',
    neuralVoiceName: 'Kore',
    speech: {
      pitch: 0.98,
      rate: 0.98,
      volume: 0.97,
      timbrePreference: 'neutral',
      voiceGender: 'female',
    },
    audioFx: {
      preset: 'bright-spark',
      lowGainDb: 2.5,
      bandpassHz: 1950,
      bandpassQ: 1.2,
      lowpassHz: 7600,
      echoDelaySec: 0.03,
      echoFeedback: 0.07,
      echoWetMix: 0.08,
      cueBaseHz: 390,
      cueWaveform: 'triangle',
    },
  },
  'masc-energetic': {
    tag: 'masc-energetic',
    label: 'Masc Energetic',
    shortDesc: 'Punchy, high-energy, spirited',
    spokenStyleNote:
      'Punchy, high-energy, spirited masculine buddy tone—lively expressiveness, casual contractions, and upbeat momentum.',
    neuralVoiceName: 'Puck',
    speech: {
      pitch: 1.08,
      rate: 1.06,
      volume: 0.96,
      timbrePreference: 'warm',
      voiceGender: 'male',
    },
    audioFx: {
      preset: 'bright-spark',
      lowGainDb: 2.0,
      bandpassHz: 1500,
      bandpassQ: 1.0,
      lowpassHz: 6800,
      echoDelaySec: 0.02,
      echoFeedback: 0.05,
      echoWetMix: 0.07,
      cueBaseHz: 430,
      cueWaveform: 'triangle',
    },
  },
  'masc-deep': {
    tag: 'masc-deep',
    label: 'Masc Deep',
    shortDesc: 'Deeper, heavier, steady/booming',
    spokenStyleNote:
      'Deeper, heavier, steady and booming masculine register—grounded authority, measured warmth, and resonant poise.',
    neuralVoiceName: 'Charon',
    speech: {
      pitch: 0.78,
      rate: 0.91,
      volume: 0.99,
      timbrePreference: 'deep',
      voiceGender: 'male',
    },
    audioFx: {
      preset: 'deep-rumble',
      lowGainDb: 5.5,
      bandpassHz: 980,
      bandpassQ: 1.05,
      lowpassHz: 5200,
      echoDelaySec: 0.055,
      echoFeedback: 0.14,
      echoWetMix: 0.15,
      cueBaseHz: 195,
      cueWaveform: 'triangle',
    },
  },
  'beast-raw': {
    tag: 'beast-raw',
    label: 'Beast Raw',
    shortDesc: 'Wild, dynamic, untamed',
    spokenStyleNote:
      'Wild, dynamic, untamed energy—fierce grit, impulsive warmth, and lively primal expression.',
    neuralVoiceName: 'Fenrir',
    speech: {
      pitch: 0.85,
      rate: 0.97,
      volume: 0.98,
      timbrePreference: 'deep',
      voiceGender: 'male',
    },
    audioFx: {
      preset: 'deep-rumble',
      lowGainDb: 6.0,
      bandpassHz: 1120,
      bandpassQ: 1.15,
      lowpassHz: 4800,
      echoDelaySec: 0.045,
      echoFeedback: 0.12,
      echoWetMix: 0.14,
      cueBaseHz: 225,
      cueWaveform: 'sawtooth',
    },
  },
  'mech-digital': {
    tag: 'mech-digital',
    label: 'Mech Digital',
    shortDesc: 'Crisp, structured, lightly processed',
    spokenStyleNote:
      'Crisp, structured, lightly processed digital cadence—articulate, tactical, and focused with clean rhythm.',
    neuralVoiceName: 'Fenrir',
    speech: {
      pitch: 0.89,
      rate: 0.96,
      volume: 0.96,
      timbrePreference: 'neutral',
      voiceGender: 'male',
    },
    audioFx: {
      preset: 'digital-radio',
      lowGainDb: 3.0,
      bandpassHz: 1850,
      bandpassQ: 1.75,
      lowpassHz: 6200,
      echoDelaySec: 0.024,
      echoFeedback: 0.1,
      echoWetMix: 0.09,
      cueBaseHz: 280,
      cueWaveform: 'square',
    },
  },
};

export interface CoreDigimonVoiceDesign {
  voiceId: string;
  stylePrompt: string;
  growlCue: string;
  pitch: number;
  rate: number;
}

export const CORE_DIGIMON_VOICES: Record<string, CoreDigimonVoiceDesign> = {
  // Replace these with the actual voice IDs generated by Voice Design in AI Studio
  agumon: {
    voiceId: 'voice_agumon_custom_id',
    stylePrompt:
      'Energetic, eager, and punchy with a playful raspy edge and a subtle excited growl.',
    growlCue: 'light growl on battle/excited lines',
    pitch: 1.15,
    rate: 1.05,
  },
  gabumon: {
    voiceId: 'voice_gabumon_custom_id',
    stylePrompt:
      'Gentle, calm, and slightly raspy with a loyal tone and a quiet protective growl when needed.',
    growlCue: 'soft low growl only when defensive',
    pitch: 0.95,
    rate: 0.95,
  },
  guilmon: {
    voiceId: 'voice_guilmon_custom_id',
    stylePrompt:
      'Childlike, curious, and wide-eyed with an innocent cadence and a playful puppy growl.',
    growlCue: 'playful growl when excited or hungry',
    pitch: 1.25,
    rate: 1.0,
  },
  terriermon: {
    voiceId: 'voice_terriermon_custom_id',
    stylePrompt:
      'Cheeky, relaxed, and upbeat with a quick, nonchalant delivery and rare comical growl.',
    growlCue: 'brief dry/comical growl if annoyed',
    pitch: 1.2,
    rate: 1.1,
  },
  growlmon: {
    voiceId: 'voice_growlmon_custom_id',
    stylePrompt:
      'Deep, rumbling, and fierce with a low fiery growl and bold, heavy delivery.',
    growlCue: 'low rumbling growl on battle, anger, or excitement',
    pitch: 0.78,
    rate: 0.92,
  },
};

export interface DigimonVoicePersona {
  tone: string;
  energy: VoiceEnergyLevel;
  speechStyle: string;
  dubDirection?: string;
  growlCue?: string;
  presetTag?: VoicePresetTag;
  presetToneNote?: string;
  catchphrases: string[];
}

export interface DigimonVoiceSynthesisConfig {
  pitch: number;
  rate: number;
  volume: number;
  timbrePreference: VoiceTimbrePreference;
  voiceGender?: VoiceGender;
}

export interface DigimonAudioFilterConfig {
  preset: VoiceFilterPreset;
  lowGainDb: number;
  bandpassHz: number;
  bandpassQ: number;
  lowpassHz: number;
  echoDelaySec: number;
  echoFeedback: number;
  echoWetMix: number;
  cueBaseHz: number;
  cueWaveform: OscillatorType;
}

export interface DigimonVoiceProfile {
  speciesId: string;
  stage: DigimonStage;
  voiceLabel: string;
  voiceId?: string;
  presetTag: VoicePresetTag;
  presetLabel: string;
  isCustomPreset: boolean;
  pitchOffset: number;
  rateOffset: number;
  persona: DigimonVoicePersona;
  speech: DigimonVoiceSynthesisConfig;
  audioFx: DigimonAudioFilterConfig;
}

type PartialVoiceOverride = {
  voiceLabel?: string;
  persona?: Partial<DigimonVoicePersona>;
  speech?: Partial<DigimonVoiceSynthesisConfig>;
  audioFx?: Partial<DigimonAudioFilterConfig>;
};

export interface DigimonVoiceUserOverride {
  presetTag?: VoicePresetTag;
  pitchOffset?: number;
  rateOffset?: number;
}

export const VOICE_OVERRIDES_STORAGE_KEY = 'digipet_voice_overrides_v1';
export const VOICE_OVERRIDE_CHANGED_EVENT = 'digipet-voice-override-changed';

export function normalizeVoiceSpeciesKey(speciesId?: string): string {
  return String(speciesId || 'digimon')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function clampPitchOffset(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.round(Math.max(-0.25, Math.min(0.25, num)) * 100) / 100;
}

function clampRateOffset(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.round(Math.max(-0.2, Math.min(0.2, num)) * 100) / 100;
}

function isValidVoicePresetTag(val: unknown): val is VoicePresetTag {
  return typeof val === 'string' && Object.prototype.hasOwnProperty.call(VOICE_PRESETS, val);
}

function readAllVoiceOverrides(): Record<string, DigimonVoiceUserOverride> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VOICE_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, DigimonVoiceUserOverride>;
  } catch {
    return {};
  }
}

function writeAllVoiceOverrides(map: Record<string, DigimonVoiceUserOverride>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VOICE_OVERRIDES_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

export function getDigimonVoiceOverride(speciesId?: string): DigimonVoiceUserOverride | null {
  const key = normalizeVoiceSpeciesKey(speciesId);
  const all = readAllVoiceOverrides();
  const entry = all[key];
  if (!entry || typeof entry !== 'object') return null;

  const clean: DigimonVoiceUserOverride = {};
  if (isValidVoicePresetTag(entry.presetTag)) {
    clean.presetTag = entry.presetTag;
  }
  const pitchOffset = clampPitchOffset(entry.pitchOffset);
  if (pitchOffset !== 0) {
    clean.pitchOffset = pitchOffset;
  }
  const rateOffset = clampRateOffset(entry.rateOffset);
  if (rateOffset !== 0) {
    clean.rateOffset = rateOffset;
  }
  return Object.keys(clean).length > 0 ? clean : null;
}

export function setDigimonVoiceOverride(
  speciesId: string | undefined,
  patch: Partial<DigimonVoiceUserOverride>
): void {
  const key = normalizeVoiceSpeciesKey(speciesId);
  const all = readAllVoiceOverrides();
  const prev = all[key] || {};
  const next: DigimonVoiceUserOverride = { ...prev };

  if ('presetTag' in patch) {
    if (isValidVoicePresetTag(patch.presetTag)) {
      next.presetTag = patch.presetTag;
    } else {
      delete next.presetTag;
    }
  }
  if ('pitchOffset' in patch) {
    const po = clampPitchOffset(patch.pitchOffset);
    if (po === 0) delete next.pitchOffset;
    else next.pitchOffset = po;
  }
  if ('rateOffset' in patch) {
    const ro = clampRateOffset(patch.rateOffset);
    if (ro === 0) delete next.rateOffset;
    else next.rateOffset = ro;
  }

  if (Object.keys(next).length === 0) {
    delete all[key];
  } else {
    all[key] = next;
  }

  writeAllVoiceOverrides(all);
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(
        new CustomEvent(VOICE_OVERRIDE_CHANGED_EVENT, { detail: { speciesId: key, override: next } })
      );
    } catch {}
  }
}

export function clearDigimonVoiceOverride(speciesId?: string): void {
  const key = normalizeVoiceSpeciesKey(speciesId);
  const all = readAllVoiceOverrides();
  if (key in all) {
    delete all[key];
    writeAllVoiceOverrides(all);
  }
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(
        new CustomEvent(VOICE_OVERRIDE_CHANGED_EVENT, { detail: { speciesId: key, override: null } })
      );
    } catch {}
  }
}

export function resolveDigimonVoicePreviewLine(
  speciesName: string,
  profile: DigimonVoiceProfile
): string {
  const cleanName = String(speciesName || 'Partner').trim();
  switch (profile.presetTag) {
    case 'fem-bright':
      return `Hey there! I'm ${cleanName}, and I'm totally ready for our next adventure!`;
    case 'fem-warm':
      return `Right here beside you. Take a breath, we've got this together.`;
    case 'fem-fierce':
      return `Don't blink—I'm ${cleanName}, and I never back down from a challenge.`;
    case 'masc-energetic':
      return `Let's go! I'm ${cleanName}, and I'm pumped to train and battle with you!`;
    case 'masc-deep':
      return `Stand steady. As ${cleanName}, I'll guard our path no matter what.`;
    case 'beast-raw':
      return `Rrah! Feel that spirit? Let's tear right into whatever comes next!`;
    case 'mech-digital':
      return `Systems locked and ready. ${cleanName} online—what's our next move?`;
  }
}

export const STAGE_VOICE_DEFAULTS: Record<
  DigimonStage,
  Omit<
    DigimonVoiceProfile,
    'speciesId' | 'stage' | 'presetTag' | 'presetLabel' | 'isCustomPreset' | 'pitchOffset' | 'rateOffset'
  >
> = {
  egg: {
    voiceLabel: 'Warm Digi-Egg Resonance',
    persona: {
      tone: 'gentle, sleepy, curious from inside the shell',
      energy: 'calm',
      speechStyle: 'Short cozy chirps and excited shell wiggles.',
      dubDirection: 'Tiny, cozy muffled chirps from inside a warm egg shell.',
      catchphrases: ['*tap-tap*', 'Warm and cozy!'],
    },
    speech: { pitch: 1.38, rate: 0.96, volume: 0.88, timbrePreference: 'bright', voiceGender: 'young' },
    audioFx: {
      preset: 'bubbly-warm',
      lowGainDb: 3.5,
      bandpassHz: 950,
      bandpassQ: 0.9,
      lowpassHz: 3200,
      echoDelaySec: 0.05,
      echoFeedback: 0.14,
      echoWetMix: 0.16,
      cueBaseHz: 520,
      cueWaveform: 'sine',
    },
  },
  fresh: {
    voiceLabel: 'Bubbly Hatchling Chirp',
    persona: {
      tone: 'adorable, innocent, bubbly, wide-eyed',
      energy: 'warm',
      speechStyle: 'Cute short phrases, happy bubble noises, eager curiosity.',
      dubDirection: 'Squeaky, adorable Saturday-morning anime hatchling cooing excitedly.',
      catchphrases: ['Bubu!', 'Bubble Blow!'],
    },
    speech: { pitch: 1.44, rate: 1.07, volume: 0.9, timbrePreference: 'bright', voiceGender: 'young' },
    audioFx: {
      preset: 'bubbly-warm',
      lowGainDb: 2.0,
      bandpassHz: 1450,
      bandpassQ: 1.0,
      lowpassHz: 5400,
      echoDelaySec: 0.03,
      echoFeedback: 0.08,
      echoWetMix: 0.1,
      cueBaseHz: 620,
      cueWaveform: 'sine',
    },
  },
  'in-training': {
    voiceLabel: 'Bouncy Sprout Voice',
    persona: {
      tone: 'playful, eager, affectionate, energetic hatchling',
      energy: 'spirited',
      speechStyle: 'Bouncy exclamations, snack talk, playful eagerness.',
      dubDirection: 'Bouncy, cheerful Saturday-morning anime baby partner eager for snacks and play.',
      catchphrases: ['Hop hop!', 'Ready to grow!'],
    },
    speech: { pitch: 1.29, rate: 1.08, volume: 0.92, timbrePreference: 'bright', voiceGender: 'young' },
    audioFx: {
      preset: 'bright-spark',
      lowGainDb: 1.5,
      bandpassHz: 1600,
      bandpassQ: 1.1,
      lowpassHz: 6200,
      echoDelaySec: 0.025,
      echoFeedback: 0.06,
      echoWetMix: 0.08,
      cueBaseHz: 540,
      cueWaveform: 'triangle',
    },
  },
  rookie: {
    voiceLabel: 'Spunky Partner Cadence',
    persona: {
      tone: 'loyal, spirited, expressive, adventurous',
      energy: 'spirited',
      speechStyle: 'Direct, lively sentences with signature spirit and warmth.',
      dubDirection: 'Spirited English anime Digimon partner; expressive, loyal, and punchy.',
      catchphrases: ['Right beside you, partner!'],
    },
    speech: { pitch: 1.08, rate: 1.03, volume: 0.95, timbrePreference: 'warm', voiceGender: 'male' },
    audioFx: {
      preset: 'bright-spark',
      lowGainDb: 2.0,
      bandpassHz: 1450,
      bandpassQ: 1.0,
      lowpassHz: 6400,
      echoDelaySec: 0.02,
      echoFeedback: 0.05,
      echoWetMix: 0.07,
      cueBaseHz: 420,
      cueWaveform: 'triangle',
    },
  },
  champion: {
    voiceLabel: 'Bold Guardian Tone',
    persona: {
      tone: 'confident, protective, strong-hearted warrior',
      energy: 'spirited',
      speechStyle: 'Steadier, heroic phrasing with battle-ready confidence.',
      dubDirection: 'Confident, heroic English anime guardian voice with dramatic punch.',
      catchphrases: ['Stand behind me!'],
    },
    speech: { pitch: 0.9, rate: 0.98, volume: 0.96, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: {
      preset: 'deep-rumble',
      lowGainDb: 4.5,
      bandpassHz: 1050,
      bandpassQ: 1.0,
      lowpassHz: 4800,
      echoDelaySec: 0.04,
      echoFeedback: 0.1,
      echoWetMix: 0.12,
      cueBaseHz: 260,
      cueWaveform: 'triangle',
    },
  },
  ultimate: {
    voiceLabel: 'Veteran Cyber Resonance',
    persona: {
      tone: 'composed, seasoned, formidable, deeply loyal',
      energy: 'warm',
      speechStyle: 'Focused, impactful statements balancing power and wisdom.',
      dubDirection: 'Commanding, seasoned English anime powerhouse fighter with veteran resolve.',
      catchphrases: ['Our bond breaks every limit!'],
    },
    speech: { pitch: 0.84, rate: 0.95, volume: 0.98, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: {
      preset: 'digital-radio',
      lowGainDb: 4.0,
      bandpassHz: 1550,
      bandpassQ: 1.55,
      lowpassHz: 5200,
      echoDelaySec: 0.065,
      echoFeedback: 0.16,
      echoWetMix: 0.18,
      cueBaseHz: 220,
      cueWaveform: 'sawtooth',
    },
  },
  mega: {
    voiceLabel: 'Sovereign Echo Register',
    persona: {
      tone: 'majestic, calm, noble, legend-tier clarity',
      energy: 'calm',
      speechStyle: 'Measured, resonant, dignified speech carrying hard-won devotion.',
      dubDirection: 'Resonant, majestic English anime climax hero or sovereign voice.',
      catchphrases: ['Together across all worlds.'],
    },
    speech: { pitch: 0.77, rate: 0.91, volume: 1.0, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: {
      preset: 'celestial-reverb',
      lowGainDb: 5.5,
      bandpassHz: 1200,
      bandpassQ: 1.15,
      lowpassHz: 5800,
      echoDelaySec: 0.11,
      echoFeedback: 0.24,
      echoWetMix: 0.26,
      cueBaseHz: 185,
      cueWaveform: 'triangle',
    },
  },
};

export const DIGIMON_VOICE_PROFILES: Record<string, PartialVoiceOverride> = {
  // === FRESH & IN-TRAINING (ENGLISH ANIME TV STYLE) ===
  botamon: {
    voiceLabel: 'Soft Fuzzy Squeak',
    persona: {
      tone: 'sleepy-cute, curious, soft bubbly infant',
      energy: 'warm',
      dubDirection: 'Soft, tiny giggling anime infant chirping innocently.',
      catchphrases: ['Bubu!', 'Bubble Blow!'],
    },
    speech: { pitch: 1.46, rate: 1.04, timbrePreference: 'bright', voiceGender: 'young' },
    audioFx: { preset: 'bubbly-warm', cueBaseHz: 660, cueWaveform: 'sine' },
  },
  koromon: {
    voiceLabel: 'Peppy Pink Bounce',
    persona: {
      tone: 'cheerful, bouncy, snack-obsessed ball of energy',
      energy: 'explosive',
      dubDirection: 'High, bouncy, slightly raspy-cute boyish puffball hyped for snacks and adventures.',
      catchphrases: ['Hop hop!', 'Snack time!'],
    },
    speech: { pitch: 1.30, rate: 1.10, timbrePreference: 'warm', voiceGender: 'young' },
    audioFx: { preset: 'bright-spark', cueBaseHz: 580, cueWaveform: 'triangle' },
  },
  tsunomon: {
    voiceLabel: 'Spunky Fluff Chirp',
    persona: {
      tone: 'proud little rascal, shy yet brave',
      energy: 'spirited',
      dubDirection: 'Earnest, shy-sweet boyish fluffball trying hard to act tough.',
    },
    speech: { pitch: 1.22, rate: 1.04, timbrePreference: 'warm', voiceGender: 'young' },
  },
  tokomon: {
    voiceLabel: 'Flutter-Ear Chirp',
    persona: {
      tone: 'sweet, cheerful, surprisingly feisty nibble',
      energy: 'spirited',
      dubDirection: 'Sweet, bright little kid voice full of wonder and sudden feisty energy.',
    },
    speech: { pitch: 1.35, rate: 1.08, timbrePreference: 'bright', voiceGender: 'young' },
  },
  nyaromon: {
    voiceLabel: 'Curious Kitten Mew',
    persona: {
      tone: 'playful, alert, whiskered curiosity',
      energy: 'warm',
      dubDirection: 'Cute, spunky little kitten-girl voice full of alert curiosity.',
    },
    speech: { pitch: 1.34, rate: 1.05, timbrePreference: 'bright', voiceGender: 'female' },
  },
  yokomon: {
    voiceLabel: 'Sweet Blossom Chirp',
    persona: {
      tone: 'affectionate, sunny little flower sprout',
      energy: 'warm',
      dubDirection: 'Bubbly, affectionate little girl sprite.',
    },
    speech: { pitch: 1.32, rate: 1.04, timbrePreference: 'bright', voiceGender: 'female' },
  },
  motimon: {
    voiceLabel: 'Polite Mochi Squeak',
    persona: {
      tone: 'curious, clever, polite squishy genius',
      energy: 'warm',
      dubDirection: 'Cheerful, inquisitive young boy puff with playful smarts.',
    },
    speech: { pitch: 1.24, rate: 1.06, timbrePreference: 'warm', voiceGender: 'young' },
  },
  tanemon: {
    voiceLabel: 'Sunny Sprout Giggle',
    persona: {
      tone: 'cheerful, expressive little sprout',
      energy: 'spirited',
      dubDirection: 'Bright, chatty young girl flower sprout.',
    },
    speech: { pitch: 1.32, rate: 1.05, timbrePreference: 'bright', voiceGender: 'female' },
  },
  bukamon: {
    voiceLabel: 'Playful Splash Kid',
    persona: {
      tone: 'easygoing, jokey little ocean tadpole',
      energy: 'spirited',
      dubDirection: 'Carefree, playful young boy voice ready to swim.',
    },
    speech: { pitch: 1.22, rate: 1.06, timbrePreference: 'warm', voiceGender: 'young' },
  },
  demiveemon: {
    voiceLabel: 'Peppy Mini Dragon',
    persona: {
      tone: 'eager, brave miniature hero',
      energy: 'explosive',
      dubDirection: 'Excited, punchy young boy dragon pumped to fight.',
    },
    speech: { pitch: 1.26, rate: 1.09, timbrePreference: 'warm', voiceGender: 'young' },
  },
  gigimon: {
    voiceLabel: 'Hungry Dino Pup',
    persona: {
      tone: 'innocent, mischievous, bread-loving hatchling',
      energy: 'warm',
      dubDirection: 'Cute, slightly gravelly baby dinosaur excited about snacks.',
    },
    speech: { pitch: 1.18, rate: 1.02, timbrePreference: 'warm', voiceGender: 'young' },
  },
  gummymon: {
    voiceLabel: 'Breezy Twin-Ear',
    persona: {
      tone: 'chill, cute, laid-back little bunny puff',
      energy: 'calm',
      dubDirection: 'Relaxed, slightly cheeky cute kid voice.',
    },
    speech: { pitch: 1.28, rate: 1.00, timbrePreference: 'bright', voiceGender: 'young' },
  },

  // === ICONIC ROOKIES (ENGLISH ANIME TV SHOW CAST) ===
  agumon: {
    voiceLabel: 'Fiery Upbeat Buddy',
    persona: {
      tone: 'enthusiastic, lightly raspy-husky, hungry, fiercely loyal boyish buddy',
      energy: 'explosive',
      speechStyle: 'Punchy upbeat replies with Big Meat enthusiasm, simple direct honesty, and fearless loyalty.',
      dubDirection: CORE_DIGIMON_VOICES.agumon.stylePrompt,
      growlCue: CORE_DIGIMON_VOICES.agumon.growlCue,
      catchphrases: ['Pepper Breath!', "I'm starving! Got any Big Meat?", 'Leave it to me, partner!'],
    },
    speech: {
      pitch: CORE_DIGIMON_VOICES.agumon.pitch,
      rate: CORE_DIGIMON_VOICES.agumon.rate,
      timbrePreference: 'warm',
      voiceGender: 'male',
    },
    audioFx: {
      preset: 'bright-spark',
      lowGainDb: 3.0,
      bandpassHz: 1380,
      cueBaseHz: 390,
      cueWaveform: 'triangle',
    },
  },
  blackagumon: {
    voiceLabel: 'Gritty Rebel Growl',
    persona: {
      tone: 'scrappy, defiant, rough-edged rebel',
      energy: 'spirited',
      speechStyle: 'Gruff short bursts hiding genuine respect for its Tamer.',
      dubDirection: 'Gruff, raspy, rebellious teenage monster voice with tough street attitude.',
      catchphrases: ['Black Flame!', "Don't hold back!"],
    },
    speech: { pitch: 0.89, rate: 1.01, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'shadow-echo', lowGainDb: 4.5, cueBaseHz: 290, cueWaveform: 'sawtooth' },
  },
  gabumon: {
    voiceLabel: 'Gentle Warm Pelt',
    persona: {
      tone: 'thoughtful, slightly shy, lightly husky, quietly devoted protector',
      energy: 'calm',
      speechStyle: 'Soft, reassuring, earnest tone with genuine warmth underneath bashfulness.',
      dubDirection: CORE_DIGIMON_VOICES.gabumon.stylePrompt,
      growlCue: CORE_DIGIMON_VOICES.gabumon.growlCue,
      catchphrases: ['Blue Blaster!', "I'll always be your friend.", 'Stay close to me.'],
    },
    speech: {
      pitch: CORE_DIGIMON_VOICES.gabumon.pitch,
      rate: CORE_DIGIMON_VOICES.gabumon.rate,
      timbrePreference: 'warm',
      voiceGender: 'male',
    },
    audioFx: {
      preset: 'bubbly-warm',
      lowGainDb: 4.0,
      bandpassHz: 980,
      lowpassHz: 4200,
      cueBaseHz: 330,
      cueWaveform: 'sine',
    },
  },
  patamon: {
    voiceLabel: 'Airy Hope Flutter',
    persona: {
      tone: 'bright, optimistic, squeaky-sweet, earnest kid energy',
      energy: 'spirited',
      speechStyle: 'Lighthearted upbeat speech full of wonder, innocence, and encouragement.',
      dubDirection: 'English TV show Patamon: sweet, bright, youthful squeaky-cute kid voice full of hope and bouncy enthusiasm.',
      catchphrases: ['Boom Bubble!', 'I can fly!', "Don't worry, we got this!"],
    },
    speech: { pitch: 1.30, rate: 1.06, timbrePreference: 'bright', voiceGender: 'young' },
    audioFx: {
      preset: 'bright-spark',
      lowGainDb: 1.5,
      bandpassHz: 1750,
      echoDelaySec: 0.04,
      echoWetMix: 0.14,
      cueBaseHz: 560,
      cueWaveform: 'sine',
    },
  },
  biyomon: {
    voiceLabel: 'Sweet Winged Song',
    persona: {
      tone: 'affectionate, caring, eager girl partner ready to soar',
      energy: 'warm',
      speechStyle: 'Warm, protective, enthusiastic phrasing with devoted friendliness.',
      dubDirection: 'English TV show Biyomon: bright, sweet, affectionate young girl voice full of eager devotion.',
      catchphrases: ['Spiral Twister!', 'Flying high!'],
    },
    speech: { pitch: 1.24, rate: 1.03, timbrePreference: 'bright', voiceGender: 'female' },
    audioFx: { preset: 'bright-spark', cueBaseHz: 520, cueWaveform: 'sine' },
  },
  palmon: {
    voiceLabel: 'Sassy Tropical Bloom',
    persona: {
      tone: 'spunky, expressive, fashion-savvy, big-hearted girl',
      energy: 'spirited',
      speechStyle: 'Lively, expressive exclamations with playful sass and loyalty.',
      dubDirection: 'English TV show Palmon: animated, sassy, slightly dramatic teenage girl voice with sunny charm.',
      catchphrases: ['Poison Ivy!', 'Time to bloom!'],
    },
    speech: { pitch: 1.22, rate: 1.06, timbrePreference: 'bright', voiceGender: 'female' },
    audioFx: { preset: 'bright-spark', cueBaseHz: 495, cueWaveform: 'triangle' },
  },
  tentomon: {
    voiceLabel: 'Prodigious Digi-Scholar',
    persona: {
      tone: 'fast-talking, witty, polite-yet-nerdy comic-relief scholar',
      energy: 'spirited',
      speechStyle: 'Brisk, clever phrasing with quick observations and signature "Prodigious!" enthusiasm.',
      dubDirection: 'English TV show Tentomon: fast-talking, lively, nerdy male voice with playful Brooklyn/New York wit; naturally exclaims "Prodigious!"',
      catchphrases: ['Prodigious!', 'Super Shocker!', 'According to my calculations!'],
    },
    speech: { pitch: 1.09, rate: 1.09, timbrePreference: 'warm', voiceGender: 'male' },
    audioFx: {
      preset: 'digital-radio',
      lowGainDb: 0.5,
      bandpassHz: 1950,
      bandpassQ: 1.9,
      cueBaseHz: 470,
      cueWaveform: 'square',
    },
  },
  gomamon: {
    voiceLabel: 'Breezy Sea Prankster',
    persona: {
      tone: 'carefree, wisecracking, upbeat teenage ocean joker',
      energy: 'spirited',
      speechStyle: 'Breezy humor, playful teasing, and unwavering encouragement.',
      dubDirection: 'English TV show Gomamon: breezy, wisecracking, upbeat teenage boy voice; cheerful jokester who keeps spirits high.',
      catchphrases: ['Marching Fishes!', "Let's make a splash!", 'No sweat!'],
    },
    speech: { pitch: 1.05, rate: 1.06, timbrePreference: 'warm', voiceGender: 'male' },
    audioFx: { preset: 'bubbly-warm', cueBaseHz: 395, cueWaveform: 'triangle' },
  },
  salamon: {
    voiceLabel: 'Gentle Holy Bark',
    persona: {
      tone: 'earnest, sweet, watchful holy pup',
      energy: 'warm',
      dubDirection: 'English TV show Salamon: gentle, sweet, earnest young girl voice with quiet courage.',
    },
    speech: { pitch: 1.24, rate: 1.01, timbrePreference: 'bright', voiceGender: 'female' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.14, cueBaseHz: 510 },
  },
  veemon: {
    voiceLabel: 'Turbo Hero Punch',
    persona: {
      tone: 'bold, high-octane, pumped-up shonen challenger',
      energy: 'explosive',
      speechStyle: 'Pumped-up, brash heroic lines brimming with confidence and action.',
      dubDirection: 'English TV show Veemon: high-energy, spunky, heroic Saturday-morning shonen boy voice full of bravado.',
      catchphrases: ['Vee-Headbutt!', 'Full throttle!', "Let's go, partner!"],
    },
    speech: { pitch: 1.11, rate: 1.08, timbrePreference: 'warm', voiceGender: 'male' },
    audioFx: { preset: 'bright-spark', cueBaseHz: 455, cueWaveform: 'sawtooth' },
  },
  hawkmon: {
    voiceLabel: 'Dapper Feather Gentleman',
    persona: {
      tone: 'polite, chivalrous, formal yet warm falcon',
      energy: 'warm',
      speechStyle: 'Courteous, refined phrasing with composed bravery.',
      dubDirection: 'English TV show Hawkmon: polite, dapper, formal gentlemanly voice speaking with crisp courtesy.',
      catchphrases: ['Feather Slash!', 'At your service!'],
    },
    speech: { pitch: 0.99, rate: 0.98, timbrePreference: 'neutral', voiceGender: 'male' },
    audioFx: { preset: 'bright-spark', cueBaseHz: 430, cueWaveform: 'triangle' },
  },
  armadillomon: {
    voiceLabel: 'Easygoing Canyon Drawl',
    persona: {
      tone: 'friendly, laid-back, sturdy Southern-twang pal',
      energy: 'calm',
      speechStyle: 'Relaxed, folksy charm with solid dependability.',
      dubDirection: 'English TV show Armadillomon: warm, laid-back buddy voice with gentle Southern country charm.',
      catchphrases: ['Diamond Shell!', 'No rush, partner!'],
    },
    speech: { pitch: 1.03, rate: 0.96, timbrePreference: 'warm', voiceGender: 'male' },
    audioFx: { preset: 'bubbly-warm', cueBaseHz: 370, cueWaveform: 'triangle' },
  },
  guilmon: {
    voiceLabel: 'Innocent Dino Rumble',
    persona: {
      tone: 'curious, childlike, breathy-gravelly dinosaur who refers to himself as "Guilmon" and loves bread',
      energy: 'warm',
      speechStyle: 'Simple, innocent third-person phrasing ("Guilmon likes that!") with eager dino curiosity.',
      dubDirection: CORE_DIGIMON_VOICES.guilmon.stylePrompt,
      growlCue: CORE_DIGIMON_VOICES.guilmon.growlCue,
      catchphrases: ['Pyro Sphere!', 'Guilmon is ready!', 'Got any bread?'],
    },
    speech: {
      pitch: CORE_DIGIMON_VOICES.guilmon.pitch,
      rate: CORE_DIGIMON_VOICES.guilmon.rate,
      timbrePreference: 'warm',
      voiceGender: 'male',
    },
    audioFx: { preset: 'deep-rumble', lowGainDb: 4.0, cueBaseHz: 310, cueWaveform: 'triangle' },
  },
  renamon: {
    voiceLabel: 'Moonlit Fox Precision',
    persona: {
      tone: 'calm, stoic, cool-toned, perceptive female guardian',
      energy: 'calm',
      speechStyle: 'Concise, poised sentences with sharp focus and quiet respect.',
      dubDirection: 'English TV show Renamon: calm, stoic, low-register composed female voice; cool, analytical, and quietly devoted.',
      catchphrases: ['Diamond Storm!', 'Stay focused.'],
    },
    speech: { pitch: 0.95, rate: 0.93, timbrePreference: 'neutral', voiceGender: 'female' },
    audioFx: {
      preset: 'celestial-reverb',
      lowGainDb: 2.0,
      bandpassHz: 1400,
      echoDelaySec: 0.08,
      echoFeedback: 0.18,
      echoWetMix: 0.2,
      cueBaseHz: 365,
      cueWaveform: 'sine',
    },
  },
  terriermon: {
    voiceLabel: 'Chill Moumantai Drawl',
    persona: {
      tone: 'relaxed, cheeky, deadpan-cool little partner',
      energy: 'calm',
      speechStyle: 'Casual, wry one-liners and calming "Moumantai!" / "Take it easy!" optimism.',
      dubDirection: CORE_DIGIMON_VOICES.terriermon.stylePrompt,
      growlCue: CORE_DIGIMON_VOICES.terriermon.growlCue,
      catchphrases: ['Moumantai!', 'Take it easy!', 'Blazing Fire!'],
    },
    speech: {
      pitch: CORE_DIGIMON_VOICES.terriermon.pitch,
      rate: CORE_DIGIMON_VOICES.terriermon.rate,
      timbrePreference: 'bright',
      voiceGender: 'young',
    },
  },
  wormmon: {
    voiceLabel: 'Kindhearted Gentle Boy',
    persona: {
      tone: 'gentle, soft-spoken, modest, steadfast friend',
      energy: 'calm',
      speechStyle: 'Sincere, encouraging, soft-spoken loyalty.',
      dubDirection: 'English TV show Wormmon: soft-spoken, gentle, humble young boy voice brimming with quiet kindness.',
      catchphrases: ['Sticky Net!', "I believe in you!"],
    },
    speech: { pitch: 1.16, rate: 0.96, timbrePreference: 'warm', voiceGender: 'male' },
  },
  demidevilmon: {
    voiceLabel: 'Wise-Guy Bat Imp',
    persona: {
      tone: 'scheming, nasal, cheeky mischievous wiseguy',
      energy: 'spirited',
      speechStyle: 'Snarky little-imp quips and dramatic exaggerations.',
      dubDirection: 'English TV show DemiDevimon: squeaky, nasal, mischievous wise-guy bat voice always plotting and complaining.',
      catchphrases: ['Demi Darts!', 'Hey, watch the wings!'],
    },
    speech: { pitch: 1.24, rate: 1.09, timbrePreference: 'warm', voiceGender: 'male' },
    audioFx: { preset: 'shadow-echo', cueBaseHz: 460, cueWaveform: 'sawtooth' },
  },
  demidevimon: {
    voiceLabel: 'Wise-Guy Bat Imp',
    persona: {
      tone: 'scheming, nasal, cheeky mischievous wiseguy',
      energy: 'spirited',
      dubDirection: 'English TV show DemiDevimon: squeaky, nasal, mischievous wise-guy bat voice always plotting and complaining.',
      catchphrases: ['Demi Darts!', 'Hey, watch the wings!'],
    },
    speech: { pitch: 1.24, rate: 1.09, timbrePreference: 'warm', voiceGender: 'male' },
    audioFx: { preset: 'shadow-echo', cueBaseHz: 460, cueWaveform: 'sawtooth' },
  },
  impmon: {
    voiceLabel: 'Street-Punk Wiseacre',
    persona: {
      tone: 'snarky, street-smart, tough-talking punk with a hidden soft spot',
      energy: 'explosive',
      speechStyle: 'Wisecracking Brooklyn-style swagger and "Bada-boom!" bravado.',
      dubDirection: 'English TV show Impmon: snarky, nasal, street-punk wiseacre boy voice full of attitude.',
      catchphrases: ['Bada-boom!', 'Yeah, whatever!'],
    },
    speech: { pitch: 1.14, rate: 1.08, timbrePreference: 'warm', voiceGender: 'male' },
    audioFx: { preset: 'shadow-echo', cueBaseHz: 410, cueWaveform: 'sawtooth' },
  },
  lalamon: {
    voiceLabel: 'Peppy Petal Melody',
    persona: {
      tone: 'upbeat, sensible, sweet-voiced partner',
      energy: 'warm',
      dubDirection: 'Bright, sensible, peppy young female companion voice.',
      catchphrases: ['Nuts Shoot!', 'Sing it loud!'],
    },
    speech: { pitch: 1.24, rate: 1.03, timbrePreference: 'bright', voiceGender: 'female' },
    audioFx: { preset: 'bright-spark', cueBaseHz: 510, cueWaveform: 'sine' },
  },
  shoutmon: {
    voiceLabel: 'Rockstar Mic Amp',
    persona: {
      tone: 'passionate, loud-hearted rock anthem energy',
      energy: 'explosive',
      dubDirection: 'Passionate, loud, fiery teen punk-rock hero voice.',
      catchphrases: ['Rock Soul!', 'Turn up the volume!'],
    },
    speech: { pitch: 1.11, rate: 1.10, timbrePreference: 'warm', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', bandpassHz: 1800, cueBaseHz: 465, cueWaveform: 'sawtooth' },
  },
  gaomon: {
    voiceLabel: 'Crisp Striker Salute',
    persona: {
      tone: 'disciplined, loyal, brisk martial boxer',
      energy: 'spirited',
      dubDirection: 'Crisp, disciplined, respectful young male boxer saying "Yes, sir!"',
      catchphrases: ['Rolling Upper!', 'Yes, partner!'],
    },
    speech: { pitch: 1.00, rate: 1.03, timbrePreference: 'warm', voiceGender: 'male' },
  },
  gotsumon: {
    voiceLabel: 'Stubborn Pebble Brawler',
    persona: {
      tone: 'blunt, tough-talking little rock rascal',
      energy: 'spirited',
      dubDirection: 'Gritty, scrappy, comedic tough-guy boy voice.',
      catchphrases: ['Angry Rock!', 'Hard as stone!'],
    },
    speech: { pitch: 0.98, rate: 1.02, timbrePreference: 'warm', voiceGender: 'male' },
  },

  // === CHAMPIONS (ENGLISH ANIME TV SHOW CAST) ===
  gatomon: {
    voiceLabel: 'Sharp-Witted Feline',
    persona: {
      tone: 'clever, street-smart, lightly husky, sharp-tongued yet deeply loyal',
      energy: 'warm',
      speechStyle: 'Crisp, street-smart confidence and dry wit with secret fondness for their partner.',
      dubDirection: 'English TV show Gatomon: street-smart, lightly husky, poised and sassy adult feline voice; clever and fiercely loyal.',
      catchphrases: ['Lightning Paw!', "Don't underestimate me!", 'Watch the claws!'],
    },
    speech: { pitch: 1.10, rate: 1.01, timbrePreference: 'neutral', voiceGender: 'female' },
    audioFx: {
      preset: 'bright-spark',
      bandpassHz: 1650,
      echoDelaySec: 0.04,
      echoWetMix: 0.12,
      cueBaseHz: 485,
      cueWaveform: 'triangle',
    },
  },
  blacktailmon: {
    voiceLabel: 'Alley-Cat Shadow Sass',
    persona: {
      tone: 'sly, street-wise, sharp-clawed rebel cat',
      energy: 'spirited',
      dubDirection: 'Lightly husky, sly, teasing female alley-cat voice.',
      catchphrases: ['Dark Paw!', 'Keep up!'],
    },
    speech: { pitch: 1.05, rate: 1.02, timbrePreference: 'neutral', voiceGender: 'female' },
    audioFx: { preset: 'shadow-echo', cueBaseHz: 440 },
  },
  greymon: {
    voiceLabel: 'Armored Roar Register',
    persona: {
      tone: 'fierce, gruff, proud, valiant dinosaur protector',
      energy: 'spirited',
      speechStyle: 'Direct, booming, fearless guardian statements.',
      dubDirection: 'English TV show Greymon: deep, gruff, gravelly roaring dinosaur protector; bold and commanding.',
      catchphrases: ['Nova Flame!', 'Mega Flame!', 'Stand strong!'],
    },
    speech: { pitch: 0.78, rate: 0.94, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: {
      preset: 'deep-rumble',
      lowGainDb: 6.0,
      bandpassHz: 880,
      lowpassHz: 3900,
      cueBaseHz: 195,
      cueWaveform: 'sawtooth',
    },
  },
  garurumon: {
    voiceLabel: 'Arctic Wolf Growl',
    persona: {
      tone: 'swift, vigilant, gravelly, cool-headed frost guardian',
      energy: 'warm',
      speechStyle: 'Steady, protective, gravelly wolf dignity.',
      dubDirection: 'English TV show Garurumon: low, husky-gravelly, loyal guardian wolf voice; calm under pressure.',
      catchphrases: ['Howling Blaster!', 'I will guard our pack.'],
    },
    speech: { pitch: 0.82, rate: 0.96, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: {
      preset: 'deep-rumble',
      lowGainDb: 5.0,
      echoDelaySec: 0.06,
      echoWetMix: 0.16,
      cueBaseHz: 220,
      cueWaveform: 'triangle',
    },
  },
  angemon: {
    voiceLabel: 'Celestial Baritone Choir',
    persona: {
      tone: 'deep, serene, righteous, compassionate male herald of hope',
      energy: 'calm',
      speechStyle: 'Measured, noble, resonant baritone declarations of courage and hope.',
      dubDirection: 'English TV show Angemon: deep, calm, resonant male baritone with solemn angelic warmth and quiet strength.',
      catchphrases: ['Hand of Fate!', 'Let light guide us.'],
    },
    speech: { pitch: 0.80, rate: 0.91, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: {
      preset: 'celestial-reverb',
      echoDelaySec: 0.11,
      echoFeedback: 0.24,
      echoWetMix: 0.26,
      cueBaseHz: 260,
      cueWaveform: 'sine',
    },
  },
  birdramon: {
    voiceLabel: 'Soaring Flame Cry',
    persona: {
      tone: 'radiant, soaring, fiercely maternal warmth',
      energy: 'spirited',
      dubDirection: 'English TV show Birdramon: powerful, fierce-warm dramatic adult female sky guardian.',
    },
    speech: { pitch: 1.02, rate: 0.98, timbrePreference: 'bright', voiceGender: 'female' },
    audioFx: { preset: 'celestial-reverb', cueBaseHz: 340 },
  },
  aquilamon: {
    voiceLabel: 'Desert Eagle Strike',
    persona: {
      tone: 'chivalrous, crisp, commanding raptor guardian',
      energy: 'spirited',
      dubDirection: 'English TV show Aquilamon: noble, commanding deep-toned gentleman warrior.',
    },
    speech: { pitch: 0.86, rate: 0.97, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'deep-rumble', cueBaseHz: 250 },
  },
  togemon: {
    voiceLabel: 'Punchy Cactus Grit',
    persona: {
      tone: 'gutsy, cheerful female brawler with prickly charm',
      energy: 'spirited',
      dubDirection: 'English TV show Togemon: tough-talking, enthusiastic female boxer.',
    },
    speech: { pitch: 1.02, rate: 1.01, timbrePreference: 'neutral', voiceGender: 'female' },
  },
  kabuterimon: {
    voiceLabel: 'Crackling Volt Carapace',
    persona: {
      tone: 'tactical, buzzing power, deep analytical male striker',
      energy: 'spirited',
      dubDirection: 'English TV show Kabuterimon: deep, resonant, brisk male electric warrior.',
    },
    speech: { pitch: 0.84, rate: 0.98, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', bandpassHz: 1650, cueBaseHz: 245, cueWaveform: 'sawtooth' },
  },
  ikkakumon: {
    voiceLabel: 'Booming Ocean Tide',
    persona: {
      tone: 'jovial, thunderous, booming arctic pal',
      energy: 'spirited',
      dubDirection: 'English TV show Ikkakumon: big, booming, hearty gruff male protector.',
    },
    speech: { pitch: 0.82, rate: 0.96, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'deep-rumble', lowGainDb: 5.5, cueBaseHz: 210 },
  },
  leomon: {
    voiceLabel: 'Noble Beast King',
    persona: {
      tone: 'chivalrous, wise, deep baritone lion mentor',
      energy: 'warm',
      dubDirection: 'English TV show Leomon: deep, noble, heroic baritone mentor full of honor and quiet gravity.',
      catchphrases: ['Fist of the Beast King!', 'Justice prevails!'],
    },
    speech: { pitch: 0.78, rate: 0.92, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'deep-rumble', lowGainDb: 5.5, cueBaseHz: 198, cueWaveform: 'triangle' },
  },
  ogremon: {
    voiceLabel: 'Brute Rival Growl',
    persona: {
      tone: 'gruff, proud, battle-hungry rival warrior',
      energy: 'spirited',
      dubDirection: 'English TV show Ogremon: gravelly, rough street-brawler brute with a code of honor.',
      catchphrases: ['Pummel Whack!', 'Give me a real fight!'],
    },
    speech: { pitch: 0.75, rate: 0.94, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'deep-rumble', lowGainDb: 6.0, cueBaseHz: 175, cueWaveform: 'sawtooth' },
  },
  exveemon: {
    voiceLabel: 'Sky Dragon Valor',
    persona: {
      tone: 'bold, heroic, confident dragon knight',
      energy: 'spirited',
      dubDirection: 'English TV show ExVeemon: confident, passionate teen hero dragon voice.',
      catchphrases: ['Vee-Laser!', 'X-Laser!', 'Stand back!'],
    },
    speech: { pitch: 0.94, rate: 1.01, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'deep-rumble', cueBaseHz: 280 },
  },
  stingmon: {
    voiceLabel: 'Emerald Edge Poise',
    persona: {
      tone: 'smooth, composed, sharp-eyed honorable knight',
      energy: 'calm',
      dubDirection: 'English TV show Stingmon: cool, calm, articulate gentleman warrior.',
      catchphrases: ['Spiking Finish!', 'Precision wins the day.'],
    },
    speech: { pitch: 0.91, rate: 0.96, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', cueBaseHz: 270 },
  },
  ankiromon: {
    voiceLabel: 'Armored Southern Bulk',
    persona: {
      tone: 'steadfast, easygoing, heavy-hitting armored guardian',
      energy: 'warm',
      dubDirection: 'English TV show Ankylomon: sturdy, deep, relaxed Southern-warm guardian.',
      catchphrases: ['Tail Hammer!', 'Solid as bedrock!'],
    },
    speech: { pitch: 0.84, rate: 0.94, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'deep-rumble', lowGainDb: 5.5, cueBaseHz: 205 },
  },
  ankylomon: {
    voiceLabel: 'Armored Southern Bulk',
    persona: {
      tone: 'steadfast, easygoing, heavy-hitting armored guardian',
      energy: 'warm',
      dubDirection: 'English TV show Ankylomon: sturdy, deep, relaxed Southern-warm guardian.',
      catchphrases: ['Tail Hammer!', 'Solid as bedrock!'],
    },
    speech: { pitch: 0.84, rate: 0.94, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'deep-rumble', lowGainDb: 5.5, cueBaseHz: 205 },
  },
  growlmon: {
    voiceLabel: 'Crimson Dragon Roar',
    persona: {
      tone: 'booming, fierce, fiercely protective dragon',
      energy: 'spirited',
      dubDirection: CORE_DIGIMON_VOICES.growlmon.stylePrompt,
      growlCue: CORE_DIGIMON_VOICES.growlmon.growlCue,
      catchphrases: ['Exhaust Flame!', 'Pyro Blaster!'],
    },
    speech: {
      pitch: CORE_DIGIMON_VOICES.growlmon.pitch,
      rate: CORE_DIGIMON_VOICES.growlmon.rate,
      timbrePreference: 'deep',
      voiceGender: 'male',
    },
    audioFx: { preset: 'deep-rumble', lowGainDb: 6.0, cueBaseHz: 190, cueWaveform: 'sawtooth' },
  },
  kyubimon: {
    voiceLabel: 'Azure Fox Flame',
    persona: {
      tone: 'serene, mystically poised, sharp-witted guardian fox',
      energy: 'calm',
      dubDirection: 'English TV show Kyubimon: poised, cool, composed mystical female voice.',
      catchphrases: ['Fox Tail Inferno!', 'Dragon Wheel!'],
    },
    speech: { pitch: 0.96, rate: 0.93, timbrePreference: 'neutral', voiceGender: 'female' },
    audioFx: { preset: 'celestial-reverb', cueBaseHz: 355 },
  },
  gargomon: {
    voiceLabel: 'Twin-Gatling Swagger',
    persona: {
      tone: 'cocky, cool, upbeat trigger-happy protector',
      energy: 'spirited',
      dubDirection: 'English TV show Gargomon: confident, cheeky, fast-action hero voice.',
      catchphrases: ['Gargo Laser!', 'Bunny Pummel!'],
    },
    speech: { pitch: 0.91, rate: 1.00, timbrePreference: 'warm', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', cueBaseHz: 310 },
  },
  flamedramon: {
    voiceLabel: 'Blazing Armor Drive',
    persona: {
      tone: 'heroic, explosive courage, rapid-fire energy',
      energy: 'explosive',
      dubDirection: 'English TV show Flamedramon: fiery, heroic teen dragon warrior shouting with Armor Evolution passion.',
      catchphrases: ['Fire Rocket!', 'Flame Fist!'],
    },
    speech: { pitch: 0.95, rate: 1.03, timbrePreference: 'warm', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', cueBaseHz: 315, cueWaveform: 'sawtooth' },
  },
  magnamon: {
    voiceLabel: 'Golden Miracle Resonance',
    persona: {
      tone: 'radiant Royal Knight confidence, shining hope',
      energy: 'spirited',
      dubDirection: 'English TV show Magnamon: calm, heroic, resonant golden knight authority.',
      catchphrases: ['Magna Blaster!', 'Plasma Shoot!'],
    },
    speech: { pitch: 0.89, rate: 0.96, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.24, cueBaseHz: 350 },
  },
  devimon: {
    voiceLabel: 'Hollow Abyss Baritone',
    persona: {
      tone: 'brooding, dramatic, dark power bound by its Tamer',
      energy: 'calm',
      dubDirection: 'English TV show Devimon: deep, sinister, echoing theatrical villain baritone.',
      catchphrases: ['Touch of Evil!', 'Darkness obeys me.'],
    },
    speech: { pitch: 0.74, rate: 0.89, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'shadow-echo', echoDelaySec: 0.12, echoWetMix: 0.28, cueBaseHz: 165, cueWaveform: 'sawtooth' },
  },
  numemon: {
    voiceLabel: 'Squelchy Cheerful Slug',
    persona: {
      tone: 'goofy, resilient underdog full of weird pride',
      energy: 'spirited',
      dubDirection: 'Comedic, goofy, scrappy cartoon underdog.',
    },
    speech: { pitch: 1.15, rate: 1.07, timbrePreference: 'warm', voiceGender: 'male' },
    audioFx: { preset: 'bubbly-warm', cueBaseHz: 410 },
  },

  // === ULTIMATES (ENGLISH ANIME TV SHOW CAST) ===
  metalgreymon: {
    voiceLabel: 'Chrome Cyborg Comm',
    persona: {
      tone: 'commanding, heavy armored power, tactical fire',
      energy: 'spirited',
      dubDirection: 'English TV show MetalGreymon: deep, heavy, gravelly cyborg warrior voice.',
      catchphrases: ['Giga Blaster!', 'Terra Destroyer!'],
    },
    speech: { pitch: 0.75, rate: 0.92, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: {
      preset: 'digital-radio',
      lowGainDb: 5.0,
      bandpassHz: 1400,
      bandpassQ: 1.8,
      cueBaseHz: 185,
      cueWaveform: 'sawtooth',
    },
  },
  wargrowlmon: {
    voiceLabel: 'Atomic Chrome Dragon',
    persona: {
      tone: 'titanic, gravelly, fiercely devoted protector',
      energy: 'spirited',
      dubDirection: 'English TV show WarGrowlmon: towering, gravelly heavy-dragon warrior voice.',
      catchphrases: ['Atomic Blaster!', 'Double Edge!'],
    },
    speech: { pitch: 0.75, rate: 0.92, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', lowGainDb: 5.5, cueBaseHz: 175, cueWaveform: 'sawtooth' },
  },
  weregarurumon: {
    voiceLabel: 'Street-Sharp Martial Howl',
    persona: {
      tone: 'agile, cool-headed martial artist, fiercely protective',
      energy: 'spirited',
      dubDirection: 'English TV show WereGarurumon: cool, gravelly, street-smart martial artist male.',
      catchphrases: ['Wolf Claw!', 'Let me handle this!'],
    },
    speech: { pitch: 0.87, rate: 1.00, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'deep-rumble', cueBaseHz: 235 },
  },
  rapidmon: {
    voiceLabel: 'Supersonic Cyber Hound',
    persona: {
      tone: 'crisp, cool, rapid-fire tactical hero',
      energy: 'spirited',
      dubDirection: 'English TV show Rapidmon: slick, confident tactical fighter voice.',
      catchphrases: ['Rapid Fire!', 'Golden Triangle!'],
    },
    speech: { pitch: 0.88, rate: 0.99, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', cueBaseHz: 265 },
  },
  magnaangemon: {
    voiceLabel: 'Archangel Gate Choir',
    persona: {
      tone: 'dignified, radiant justice, deep tranquil strength',
      energy: 'calm',
      dubDirection: 'English TV show MagnaAngemon: deep, majestic, resolute male archangel baritone.',
      catchphrases: ['Gate of Destiny!', 'Excalibur!'],
    },
    speech: { pitch: 0.78, rate: 0.90, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.28, cueBaseHz: 240 },
  },
  angewomon: {
    voiceLabel: 'Seraphic Light Cadence',
    persona: {
      tone: 'graceful, compassionate, poised radiant protector',
      energy: 'warm',
      dubDirection: 'English TV show Angewomon: poised, warm, commanding adult angelic woman voice.',
      catchphrases: ['Celestial Arrow!', "Heaven's Charm!"],
    },
    speech: { pitch: 1.05, rate: 0.94, timbrePreference: 'bright', voiceGender: 'female' },
    audioFx: {
      preset: 'celestial-reverb',
      lowGainDb: 1.5,
      bandpassHz: 1600,
      echoDelaySec: 0.1,
      echoWetMix: 0.26,
      cueBaseHz: 440,
      cueWaveform: 'sine',
    },
  },
  ladydevimon: {
    voiceLabel: 'Velvet Shadow Rival',
    persona: {
      tone: 'haughty, theatrical, razor-sharp dark angel',
      energy: 'spirited',
      dubDirection: 'English TV show LadyDevimon: dramatic, sassy, menacing adult female rival.',
      catchphrases: ['Darkness Wave!', 'Is that all?'],
    },
    speech: { pitch: 1.03, rate: 0.98, timbrePreference: 'neutral', voiceGender: 'female' },
    audioFx: { preset: 'shadow-echo', cueBaseHz: 390 },
  },
  garudamon: {
    voiceLabel: 'Stratosphere Wing Guardian',
    persona: {
      tone: 'noble, fearless, booming sky-protector woman',
      energy: 'spirited',
      dubDirection: 'English TV show Garudamon: heroic, powerful, resonant adult female guardian.',
      catchphrases: ['Wing Blade!', 'Shadow Wing!'],
    },
    speech: { pitch: 0.96, rate: 0.95, timbrePreference: 'neutral', voiceGender: 'female' },
    audioFx: { preset: 'celestial-reverb', cueBaseHz: 325 },
  },
  megakabuterimon: {
    voiceLabel: 'Gigawatt Horn Titan',
    persona: {
      tone: 'booming, analytical, unstoppable crimson powerhouse',
      energy: 'spirited',
      dubDirection: 'English TV show MegaKabuterimon: deep, resonant, intellectual powerhouse male.',
      catchphrases: ['Horn Buster!', 'Full power!'],
    },
    speech: { pitch: 0.79, rate: 0.94, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', bandpassHz: 1550, cueBaseHz: 210, cueWaveform: 'sawtooth' },
  },
  paildramon: {
    voiceLabel: 'DNA Dragon Vanguard',
    persona: {
      tone: 'resolute, heroic, balanced tactical dragon warrior',
      energy: 'spirited',
      dubDirection: 'English TV show Paildramon: dual-spirit heroic warrior voice with cool focus.',
      catchphrases: ['Desperado Blaster!', 'Esgrima!'],
    },
    speech: { pitch: 0.84, rate: 0.95, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', cueBaseHz: 235 },
  },
  shakkoumon: {
    voiceLabel: 'Ancient Clay Resonance',
    persona: {
      tone: 'calm, mystical, ringing resonant protector',
      energy: 'calm',
      dubDirection: 'English TV show Shakkoumon: calm, deep, hollow-echoing serene voice.',
      catchphrases: ['Aramitama!', 'Justice Eye!'],
    },
    speech: { pitch: 0.85, rate: 0.92, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.25, cueBaseHz: 245 },
  },
  lillymon: {
    voiceLabel: 'Petal Sprite Melody',
    persona: {
      tone: 'cheerful, sparkling, kind fairy spirit',
      energy: 'spirited',
      dubDirection: 'English TV show Lillymon: bubbly, bright, cheerful fairy girl voice.',
      catchphrases: ['Flower Cannon!', 'So pretty!'],
    },
    speech: { pitch: 1.30, rate: 1.04, timbrePreference: 'bright', voiceGender: 'female' },
    audioFx: { preset: 'bright-spark', echoWetMix: 0.15, cueBaseHz: 540, cueWaveform: 'sine' },
  },
  taomon: {
    voiceLabel: 'Mystic Shrine Chant',
    persona: {
      tone: 'meditative, poised Onmyoji wisdom',
      energy: 'calm',
      dubDirection: 'English TV show Taomon: serene, poised, mystical female sage.',
    },
    speech: { pitch: 0.96, rate: 0.91, timbrePreference: 'neutral', voiceGender: 'female' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.25, cueBaseHz: 350, cueWaveform: 'sine' },
  },
  zudomon: {
    voiceLabel: 'Thunder Hammer Boom',
    persona: {
      tone: 'hearty, boisterous viking protector',
      energy: 'spirited',
      dubDirection: 'English TV show Zudomon: huge, jovial, booming thunder-viking male.',
      catchphrases: ['Vulcan Hammer!', 'Thor Hammer!'],
    },
    speech: { pitch: 0.76, rate: 0.95, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'deep-rumble', lowGainDb: 6.0, cueBaseHz: 185 },
  },
  andromon: {
    voiceLabel: 'Logic-Core Cyborg',
    persona: {
      tone: 'measured, analytical, noble cybernetic defender',
      energy: 'calm',
      dubDirection: 'English TV show Andromon: calm, measured, authoritative male cyborg soldier.',
      catchphrases: ['Spiral Sword!', 'Lightning Blade!'],
    },
    speech: { pitch: 0.83, rate: 0.93, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', bandpassHz: 1680, cueBaseHz: 215 },
  },
  myotismon: {
    voiceLabel: 'Crimson Velvet Echo',
    persona: {
      tone: 'aristocratic, theatrical, sharp nocturnal poise',
      energy: 'calm',
      dubDirection: 'English TV show Myotismon: aristocratic, silky, theatrical vampire-lord baritone.',
      catchphrases: ['Grisly Wing!', 'Crimson Lightning!'],
    },
    speech: { pitch: 0.78, rate: 0.89, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'shadow-echo', echoDelaySec: 0.13, echoWetMix: 0.28, cueBaseHz: 175 },
  },
  etemon: {
    voiceLabel: 'King of Digimon Mic',
    persona: {
      tone: 'flashy Elvis-style rock-star showman, outrageous bravado',
      energy: 'explosive',
      speechStyle: 'Swaggering showbiz banter calling folks "baby!" and hyping his concerts.',
      dubDirection: 'English TV show Etemon: flamboyant Elvis Presley impersonation rock-star swagger calling everyone "baby!" and "thank you very much!"',
      catchphrases: ['Dark Network, baby!', 'Love Serenade!', 'Thank you very much!'],
    },
    speech: { pitch: 0.96, rate: 1.04, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', bandpassHz: 1950, cueBaseHz: 310, cueWaveform: 'sawtooth' },
  },

  // === MEGAS (ENGLISH ANIME TV SHOW CAST) ===
  wargreymon: {
    voiceLabel: 'Dragon Hero Resonance',
    persona: {
      tone: 'noble, fearless, calm authority forged from lifelong friendship',
      energy: 'warm',
      speechStyle: 'Heroic, grounded, deeply appreciative of every battle shared together.',
      dubDirection: 'English TV show WarGreymon: deep, steady, heroic dragon-warrior voice carrying hard-won courage.',
      catchphrases: ['Terra Force!', 'Great Tornado!', 'Our bond shines brightest!'],
    },
    speech: { pitch: 0.77, rate: 0.92, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: {
      preset: 'celestial-reverb',
      lowGainDb: 6.0,
      bandpassHz: 1100,
      echoDelaySec: 0.09,
      echoFeedback: 0.22,
      echoWetMix: 0.22,
      cueBaseHz: 178,
      cueWaveform: 'triangle',
    },
  },
  blackwargreymon: {
    voiceLabel: 'Obsidian Warrior Echo',
    persona: {
      tone: 'philosophical, solitary, brooding, fierce honor',
      energy: 'calm',
      dubDirection: 'English TV show BlackWarGreymon: low, brooding, gravelly lone-warrior baritone questioning his purpose.',
      catchphrases: ['Terra Destroyer!', 'Prove your resolve.'],
    },
    speech: { pitch: 0.70, rate: 0.88, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'shadow-echo', lowGainDb: 6.5, echoWetMix: 0.26, cueBaseHz: 152, cueWaveform: 'sawtooth' },
  },
  metalgarurumon: {
    voiceLabel: 'Sub-Zero Cyber Wolf',
    persona: {
      tone: 'precision-focused, cool, fiercely protective sonic artillery',
      energy: 'calm',
      dubDirection: 'English TV show MetalGarurumon: cool, gravelly, composed metallic wolf guardian.',
      catchphrases: ['Cocytus Breath!', 'Metal Wolf Claw!'],
    },
    speech: { pitch: 0.80, rate: 0.94, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: {
      preset: 'digital-radio',
      lowGainDb: 3.5,
      bandpassHz: 1750,
      bandpassQ: 1.85,
      echoDelaySec: 0.08,
      echoWetMix: 0.2,
      cueBaseHz: 215,
      cueWaveform: 'sawtooth',
    },
  },
  seraphimon: {
    voiceLabel: 'Ten-Winged Celestial Choir',
    persona: {
      tone: 'serene, majestic, deep baritone sovereign of hope',
      energy: 'calm',
      dubDirection: 'English TV show Seraphimon: deep, majestic, solemn male seraph baritone radiating calm grace.',
      catchphrases: ['Seven Heavens!', 'Peace upon this world.'],
    },
    speech: { pitch: 0.76, rate: 0.89, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: {
      preset: 'celestial-reverb',
      echoDelaySec: 0.13,
      echoFeedback: 0.28,
      echoWetMix: 0.32,
      cueBaseHz: 220,
      cueWaveform: 'sine',
    },
  },
  minervamon: {
    voiceLabel: 'Olympian Sovereign Grace',
    persona: {
      tone: 'bold, noble, sharp-witted warrior goddess',
      energy: 'spirited',
      dubDirection: 'Bold, charismatic young warrior goddess voice.',
      catchphrases: ['Strike Roll!', 'Witness Olympia!'],
    },
    speech: { pitch: 1.07, rate: 0.96, timbrePreference: 'bright', voiceGender: 'female' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.25, cueBaseHz: 420, cueWaveform: 'triangle' },
  },
  magnadramon: {
    voiceLabel: 'Celestial Dragon Chorus',
    persona: {
      tone: 'benevolent, soaring mystic majesty',
      energy: 'warm',
      dubDirection: 'English TV show Magnadramon: radiant, benevolent, majestic female celestial dragon.',
    },
    speech: { pitch: 1.02, rate: 0.93, timbrePreference: 'bright', voiceGender: 'female' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.28, cueBaseHz: 330 },
  },
  rosemon: {
    voiceLabel: 'Sovereign Rose Elegance',
    persona: {
      tone: 'regal, confident, enchanting flower queen',
      energy: 'warm',
      dubDirection: 'Regal, poised, glamorous queen of flowers.',
    },
    speech: { pitch: 1.08, rate: 0.96, timbrePreference: 'bright', voiceGender: 'female' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.2, cueBaseHz: 430 },
  },
  sakuyamon: {
    voiceLabel: 'Sacred Shrine Oracle',
    persona: {
      tone: 'tranquil, mystical, poetic female guardian clarity',
      energy: 'calm',
      dubDirection: 'English TV show Sakuyamon: serene, poised, resonant mystical shrine-maiden woman.',
      catchphrases: ['Amethyst Mandala!', 'Harmony guides us.'],
    },
    speech: { pitch: 0.98, rate: 0.91, timbrePreference: 'neutral', voiceGender: 'female' },
    audioFx: {
      preset: 'celestial-reverb',
      echoDelaySec: 0.12,
      echoFeedback: 0.26,
      echoWetMix: 0.3,
      cueBaseHz: 375,
      cueWaveform: 'sine',
    },
  },
  herculeskabuterimon: {
    voiceLabel: 'Golden Thunder Titan',
    persona: {
      tone: 'booming, tactical, unstoppable electric titan',
      energy: 'spirited',
      dubDirection: 'Booming, heroic golden titan voice.',
    },
    speech: { pitch: 0.76, rate: 0.92, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', bandpassHz: 1550, cueBaseHz: 190, cueWaveform: 'sawtooth' },
  },
  vikemon: {
    voiceLabel: 'Glacial Jarl Boom',
    persona: {
      tone: 'thunderous, warm-hearted arctic conqueror',
      energy: 'spirited',
      dubDirection: 'Huge, booming Viking warrior baritone.',
    },
    speech: { pitch: 0.74, rate: 0.92, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'deep-rumble', lowGainDb: 6.5, cueBaseHz: 165 },
  },
  phoenixmon: {
    voiceLabel: 'Solar Feather Hymn',
    persona: {
      tone: 'radiant, noble, soaring golden light',
      energy: 'warm',
      dubDirection: 'English TV show Phoenixmon: noble, powerful, radiant female celestial guardian.',
    },
    speech: { pitch: 1.03, rate: 0.93, timbrePreference: 'bright', voiceGender: 'female' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.28, cueBaseHz: 380 },
  },
  gallantmon: {
    voiceLabel: 'Royal Knight Chivalry',
    persona: {
      tone: 'chivalrous, passionate, noble crimson defender',
      energy: 'spirited',
      dubDirection: 'English TV show Gallantmon: noble, chivalrous, commanding crimson knight hero.',
      catchphrases: ['Royal Saber!', 'Lightning Joust!', 'On my honor as a knight!'],
    },
    speech: { pitch: 0.82, rate: 0.94, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.22, cueBaseHz: 240, cueWaveform: 'triangle' },
  },
  megagargomon: {
    voiceLabel: 'Colossal Mech Barrage',
    persona: {
      tone: 'cool, booming tactical powerhouse',
      energy: 'spirited',
      dubDirection: 'English TV show MegaGargomon: deep, booming, cool-headed heavy-mech guardian.',
      catchphrases: ['Burst Shot!', 'Giant Missile!'],
    },
    speech: { pitch: 0.79, rate: 0.94, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', cueBaseHz: 195 },
  },
  malomyotismon: {
    voiceLabel: 'Abyssal Demon Lord',
    persona: {
      tone: 'commanding, theatrical, menacing lord of darkness',
      energy: 'calm',
      dubDirection: 'English TV show MaloMyotismon: dark, theatrical, echoing demon-lord baritone.',
      catchphrases: ['Pandemonium Flame!', 'Bow before the abyss!'],
    },
    speech: { pitch: 0.73, rate: 0.89, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'shadow-echo', echoDelaySec: 0.12, echoWetMix: 0.26, cueBaseHz: 160, cueWaveform: 'sawtooth' },
  },
  piedmon: {
    voiceLabel: 'Jester Dark Master',
    persona: {
      tone: 'playfully sinister, theatrical Dark Master jester',
      energy: 'spirited',
      dubDirection: 'English TV show Piedmon: sly, theatrical, mocking Dark Master ringmaster.',
      catchphrases: ['Trump Sword!', 'Let the show begin!'],
    },
    speech: { pitch: 0.86, rate: 0.95, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'shadow-echo', cueBaseHz: 225 },
  },
  puppetmon: {
    voiceLabel: 'Wicked Toybox Brat',
    persona: {
      tone: 'squeaky, bratty, sinister Dark Master puppet',
      energy: 'explosive',
      dubDirection: 'English TV show Puppetmon: shrill, bratty, gleefully mischievous wooden puppet boy.',
      catchphrases: ['Puppet Pummel!', 'Want to play a game?'],
    },
    speech: { pitch: 1.24, rate: 1.07, timbrePreference: 'warm', voiceGender: 'young' },
    audioFx: { preset: 'shadow-echo', cueBaseHz: 480 },
  },
  machinedramon: {
    voiceLabel: 'Giga Cannon Colossus',
    persona: {
      tone: 'cold, metallic, overwhelming 100% machine tyrant',
      energy: 'calm',
      dubDirection: 'English TV show Machinedramon: deep, cold, booming robotic Dark Master monolith.',
      catchphrases: ['Giga Cannon!', 'Target eliminated.'],
    },
    speech: { pitch: 0.72, rate: 0.88, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', lowGainDb: 6.0, bandpassHz: 1350, cueBaseHz: 155 },
  },
  metalseadramon: {
    voiceLabel: 'Chrome Sea Serpent',
    persona: {
      tone: 'arrogant, slick, shrill-snarling Dark Master sea dragon',
      energy: 'spirited',
      dubDirection: 'English TV show MetalSeadramon: raspy, arrogant, sneering metallic serpent voice.',
      catchphrases: ['River of Power!', 'The ocean is mine!'],
    },
    speech: { pitch: 0.86, rate: 0.97, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', cueBaseHz: 245 },
  },
  apollomon: {
    voiceLabel: 'Solar Lion Sovereign',
    persona: {
      tone: 'blazing, noble, radiant Olympus XII champion',
      energy: 'spirited',
      dubDirection: 'Heroic, noble solar lion warrior baritone.',
    },
    speech: { pitch: 0.80, rate: 0.94, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'deep-rumble', echoWetMix: 0.2, cueBaseHz: 195 },
  },
  dianamon: {
    voiceLabel: 'Lunar Goddess Whisper',
    persona: {
      tone: 'serene, cool, mystic crescent elegance',
      energy: 'calm',
      dubDirection: 'Cool, poised, tranquil moon goddess female.',
    },
    speech: { pitch: 1.07, rate: 0.92, timbrePreference: 'bright', voiceGender: 'female' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.26, cueBaseHz: 425, cueWaveform: 'sine' },
  },
  apocalymon: {
    voiceLabel: 'Void Resonance',
    persona: {
      tone: 'eerie, vast, echoing cyber abyss',
      energy: 'calm',
      dubDirection: 'English TV show Apocalymon: eerie, dramatic, echoing voice of forgotten sorrow.',
    },
    speech: { pitch: 0.70, rate: 0.88, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'shadow-echo', echoDelaySec: 0.14, echoWetMix: 0.3, cueBaseHz: 145, cueWaveform: 'sawtooth' },
  },
  imperialdramondragonmode: {
    voiceLabel: 'Ancient Sky Sovereign',
    persona: {
      tone: 'vast, awe-inspiring ancient dragon resolve',
      energy: 'warm',
      dubDirection: 'English TV show Imperialdramon: deep, mighty ancient dragon guardian.',
    },
    speech: { pitch: 0.75, rate: 0.91, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'deep-rumble', echoWetMix: 0.24, cueBaseHz: 168 },
  },
  imperialdramonfightermode: {
    voiceLabel: 'Positron Knight Core',
    persona: {
      tone: 'heroic, resolute ancient dragon warrior',
      energy: 'spirited',
      dubDirection: 'English TV show Imperialdramon Fighter Mode: heroic, commanding dragon knight voice.',
    },
    speech: { pitch: 0.81, rate: 0.94, timbrePreference: 'deep', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', echoWetMix: 0.22, cueBaseHz: 210 },
  },
  diablomon: {
    voiceLabel: 'Glitch Static Mimic',
    persona: {
      tone: 'eerie, playful cyber anomaly laughing across networks',
      energy: 'spirited',
      dubDirection: 'English Digimon Movie Diaboromon: creepy, glitchy, giggling cyber virus.',
    },
    speech: { pitch: 1.04, rate: 1.08, timbrePreference: 'neutral', voiceGender: 'male' },
    audioFx: { preset: 'digital-radio', bandpassHz: 2150, bandpassQ: 2.3, cueBaseHz: 310, cueWaveform: 'square' },
  },
};

export const DIGIMON_PRESET_MAP: Record<string, VoicePresetTag> = {
  // fem-bright: light, energetic, upbeat
  nyaromon: 'fem-bright',
  yokomon: 'fem-bright',
  tanemon: 'fem-bright',
  poromon: 'fem-bright',
  viximon: 'fem-bright',
  poyomon: 'fem-bright',
  yukimibotamon: 'fem-bright',
  pururumon: 'fem-bright',
  relemon: 'fem-bright',
  cupimon: 'fem-bright',
  budmon: 'fem-bright',
  biyomon: 'fem-bright',
  palmon: 'fem-bright',
  salamon: 'fem-bright',
  lalamon: 'fem-bright',
  lillymon: 'fem-bright',
  lilamon: 'fem-bright',
  hudiemon: 'fem-bright',
  sistermonciel: 'fem-bright',
  piximon: 'fem-bright',

  // fem-warm: smooth, calm, graceful
  angewomon: 'fem-warm',
  magnadramon: 'fem-warm',
  taomon: 'fem-warm',
  ophanimon: 'fem-warm',
  kuzuhamon: 'fem-warm',
  phoenixmon: 'fem-warm',
  dianamon: 'fem-warm',
  skadimon: 'fem-warm',

  // fem-fierce: confident, sharp, commanding
  gatomon: 'fem-fierce',
  blacktailmon: 'fem-fierce',
  mikemon: 'fem-fierce',
  sistermonnoir: 'fem-fierce',
  nefertimon: 'fem-fierce',
  renamon: 'fem-fierce',
  kyubimon: 'fem-fierce',
  sakuyamon: 'fem-fierce',
  doumon: 'fem-fierce',
  birdramon: 'fem-fierce',
  garudamon: 'fem-fierce',
  togemon: 'fem-fierce',
  sunflowmon: 'fem-fierce',
  rosemon: 'fem-fierce',
  ladydevimon: 'fem-fierce',
  minervamon: 'fem-fierce',
  valkyrimon: 'fem-fierce',
  silphymon: 'fem-fierce',

  // masc-energetic: punchy, high-energy, spirited
  botamon: 'masc-energetic',
  koromon: 'masc-energetic',
  tsunomon: 'masc-energetic',
  punimon: 'masc-energetic',
  motimon: 'masc-energetic',
  bukamon: 'masc-energetic',
  tokomon: 'masc-energetic',
  demiveemon: 'masc-energetic',
  gigimon: 'masc-energetic',
  gummymon: 'masc-energetic',
  chibomon: 'masc-energetic',
  jyarimon: 'masc-energetic',
  zerimon: 'masc-energetic',
  agumon: 'masc-energetic',
  gabumon: 'masc-energetic',
  patamon: 'masc-energetic',
  tentomon: 'masc-energetic',
  gomamon: 'masc-energetic',
  veemon: 'masc-energetic',
  guilmon: 'masc-energetic',
  terriermon: 'masc-energetic',
  wormmon: 'masc-energetic',
  hawkmon: 'masc-energetic',
  armadillomon: 'masc-energetic',
  shoutmon: 'masc-energetic',
  gaomon: 'masc-energetic',
  impmon: 'masc-energetic',
  demidevilmon: 'masc-energetic',
  demidevimon: 'masc-energetic',
  tsukaimon: 'masc-energetic',
  flamedramon: 'masc-energetic',
  exveemon: 'masc-energetic',
  gotsumon: 'masc-energetic',
  gekomon: 'masc-energetic',
  monzaemon: 'masc-energetic',
  pumpkinmon: 'masc-energetic',
  etemon: 'masc-energetic',
  numemon: 'masc-energetic',
  puppetmon: 'masc-energetic',
  petermon: 'masc-energetic',

  // masc-deep: deeper, heavier, steady/booming
  angemon: 'masc-deep',
  magnaangemon: 'masc-deep',
  seraphimon: 'masc-deep',
  slashangemon: 'masc-deep',
  leomon: 'masc-deep',
  wargreymon: 'masc-deep',
  blackwargreymon: 'masc-deep',
  gallantmon: 'masc-deep',
  chaosdukemon: 'masc-deep',
  beelzemon: 'masc-deep',
  magnamon: 'masc-deep',
  stingmon: 'masc-deep',
  ankiromon: 'masc-deep',
  ankylomon: 'masc-deep',
  shakkoumon: 'masc-deep',
  vikemon: 'masc-deep',
  herculeskabuterimon: 'masc-deep',
  apollomon: 'masc-deep',
  devimon: 'masc-deep',
  myotismon: 'masc-deep',
  malomyotismon: 'masc-deep',
  piedmon: 'masc-deep',
  apocalymon: 'masc-deep',
  knightmon: 'masc-deep',
  phantomon: 'masc-deep',
  skullknightmon: 'masc-deep',
  oboromon: 'masc-deep',
  murasamemon: 'masc-deep',
  aegiochusmon: 'masc-deep',

  // beast-raw: wild, dynamic, untamed
  greymon: 'beast-raw',
  blackagumon: 'beast-raw',
  tyrannomon: 'beast-raw',
  darktyrannomon: 'beast-raw',
  monochromon: 'beast-raw',
  triceramon: 'beast-raw',
  tuskmon: 'beast-raw',
  garurumon: 'beast-raw',
  weregarurumon: 'beast-raw',
  growlmon: 'beast-raw',
  growlmonorange: 'beast-raw',
  blackguilmon: 'beast-raw',
  ogremon: 'beast-raw',
  ikkakumon: 'beast-raw',
  zudomon: 'beast-raw',
  aquilamon: 'beast-raw',
  kabuterimon: 'beast-raw',
  megakabuterimon: 'beast-raw',
  meramon: 'beast-raw',
  bluemeramon: 'beast-raw',
  seadramon: 'beast-raw',
  megaseadramon: 'beast-raw',
  mammothmon: 'beast-raw',
  kimeramon: 'beast-raw',
  shogungekomon: 'beast-raw',
  warumonzaemon: 'beast-raw',
  imperialdramondragonmode: 'beast-raw',
  gazimon: 'beast-raw',
  psychemon: 'beast-raw',
  gargomon: 'beast-raw',

  // mech-digital: crisp, structured, lightly processed
  hagurumon: 'mech-digital',
  guardromon: 'mech-digital',
  andromon: 'mech-digital',
  hiandromon: 'mech-digital',
  metalgreymon: 'mech-digital',
  metalgarurumon: 'mech-digital',
  wargrowlmon: 'mech-digital',
  blackmegalogrowmon: 'mech-digital',
  rapidmon: 'mech-digital',
  megagargomon: 'mech-digital',
  machinedramon: 'mech-digital',
  metalseadramon: 'mech-digital',
  megadramon: 'mech-digital',
  gigadramon: 'mech-digital',
  paildramon: 'mech-digital',
  imperialdramonfightermode: 'mech-digital',
  keramon: 'mech-digital',
  infermon: 'mech-digital',
  diablomon: 'mech-digital',
  heavyleomon: 'mech-digital',
  loaderliomon: 'mech-digital',
};

export function inferVoicePresetTag(
  speciesId?: string,
  stage?: DigimonStage,
  species?: DigimonSpecies
): VoicePresetTag {
  const effectiveStage: DigimonStage = stage || species?.stage || 'rookie';
  const key = normalizeVoiceSpeciesKey(speciesId || species?.id);
  const nameLower = (species?.name || '').toLowerCase();
  const typeLower = (species?.type || '').toLowerCase();
  const attrLower = (species?.attribute || '').toLowerCase();
  const crestLower = (species?.crest || '').toLowerCase();
  const combined = `${key} ${nameLower}`;

  // 1. Cyber / Machine / Android / Weapon cues
  if (
    /cyborg|machine|android|mech|weapon|robot|mutant|mineral/.test(typeLower) ||
    /metal|mecha|cyber|android|hiandro|giga|blitz|loader|haguru|guardro/.test(combined)
  ) {
    return 'mech-digital';
  }

  // 2. Feminine archetype / lore cues across stages
  const hasFemaleCue =
    /fairy|flower|plant/.test(typeLower) ||
    /woman|girl|maiden|queen|princess|lily|rose|lala|sakuya|taomon|kyubi|rena|minerva|diana|sister|angewo|gatomon|tailmon|neferti|garuda|phoenix|birdra|toge|palmon|biyomon|salamon|nyaro|yoko|tane|poro|vixi|budmon|mikemon|skadi|ophanim|hudiemon|silphymon|valkyri/.test(
      combined
    );
  if (hasFemaleCue) {
    if (
      effectiveStage === 'egg' ||
      effectiveStage === 'fresh' ||
      effectiveStage === 'in-training' ||
      effectiveStage === 'rookie'
    ) {
      return /rena|gatomon|tailmon|mikemon|sistermonnoir|dark|evil/.test(combined) || attrLower === 'virus'
        ? 'fem-fierce'
        : 'fem-bright';
    }
    if (
      attrLower === 'virus' ||
      /demon|devil|warrior|knight|dark|beast|bird|rose|thorn|valkyr|minerva/.test(`${typeLower} ${combined}`)
    ) {
      return 'fem-fierce';
    }
    return 'fem-warm';
  }

  // 3. Angel / Holy / Noble Knight cues
  if (/angel|archangel|seraph|holy|knight|royal|paladin/.test(typeLower) || crestLower === 'hope') {
    if (
      effectiveStage === 'champion' ||
      effectiveStage === 'ultimate' ||
      effectiveStage === 'mega'
    ) {
      return 'masc-deep';
    }
    return 'masc-energetic';
  }

  // 4. Wild / Beast / Dragon / Dinosaur / Undead / Virus cues
  if (
    /beast|dinosaur|dragon|monster|demon|undead|evil|ghost|reptile|sea|aquatic|insect|crustacean/.test(
      typeLower
    ) ||
    attrLower === 'virus'
  ) {
    if (
      effectiveStage === 'egg' ||
      effectiveStage === 'fresh' ||
      effectiveStage === 'in-training'
    ) {
      return 'masc-energetic';
    }
    if (effectiveStage === 'rookie') {
      return /demon|undead|evil|ghost|virus/.test(`${typeLower} ${attrLower}`) &&
        !/impmon|demidevi|guilmon|veemon|agumon|gabumon|wormmon/.test(key)
        ? 'beast-raw'
        : 'masc-energetic';
    }
    if (effectiveStage === 'mega' && /lord|king|knight|emperor|sovereign|myotis|pied|apocal/.test(combined)) {
      return 'masc-deep';
    }
    return 'beast-raw';
  }

  // 5. Pure evolution-stage fallback
  switch (effectiveStage) {
    case 'egg':
    case 'fresh':
    case 'in-training':
      return crestLower === 'love' || crestLower === 'light' || crestLower === 'sincerity'
        ? 'fem-bright'
        : 'masc-energetic';
    case 'rookie':
      return crestLower === 'love' || crestLower === 'light' || crestLower === 'sincerity'
        ? 'fem-bright'
        : 'masc-energetic';
    case 'champion':
      return attrLower === 'vaccine' ? 'masc-deep' : 'beast-raw';
    case 'ultimate':
    case 'mega':
    default:
      return 'masc-deep';
  }
}

export function resolveDigimonVoiceProfile(
  speciesId?: string,
  stage?: DigimonStage,
  species?: DigimonSpecies,
  manualOverride?: DigimonVoiceUserOverride | null
): DigimonVoiceProfile {
  const effectiveStage: DigimonStage = stage || species?.stage || 'rookie';
  const stageDefault = STAGE_VOICE_DEFAULTS[effectiveStage] || STAGE_VOICE_DEFAULTS.rookie;
  const rawId = speciesId || species?.id || 'digimon';
  const normalizedKey = normalizeVoiceSpeciesKey(rawId);

  // Resolution Order:
  // 1) Manual per-Digimon override (passed explicitly or saved in localStorage)
  // 2) Explicit Digimon-to-tag mapping (DIGIMON_PRESET_MAP)
  // 3) Fallback rule based on design/archetype cues & evolution stage
  const storedOverride = getDigimonVoiceOverride(normalizedKey);
  const activeUserOverride: DigimonVoiceUserOverride | null = manualOverride
    ? { ...storedOverride, ...manualOverride }
    : storedOverride;

  const hasCustomPreset = Boolean(
    activeUserOverride?.presetTag && isValidVoicePresetTag(activeUserOverride.presetTag)
  );
  const resolvedPresetTag: VoicePresetTag = hasCustomPreset
    ? (activeUserOverride!.presetTag as VoicePresetTag)
    : DIGIMON_PRESET_MAP[normalizedKey] || inferVoicePresetTag(normalizedKey, effectiveStage, species);

  const presetConfig = VOICE_PRESETS[resolvedPresetTag];
  const pitchOffset = clampPitchOffset(activeUserOverride?.pitchOffset ?? 0);
  const rateOffset = clampRateOffset(activeUserOverride?.rateOffset ?? 0);

  const speciesOverride = DIGIMON_VOICE_PROFILES[normalizedKey];

  let inferredLabel = stageDefault.voiceLabel;
  let inferredAudioFx: Partial<DigimonAudioFilterConfig> = {};
  let inferredSpeech: Partial<DigimonVoiceSynthesisConfig> = {};
  let inferredTone = stageDefault.persona.tone;
  let inferredDubDirection = stageDefault.persona.dubDirection;

  if (!speciesOverride && species) {
    const typeLower = (species.type || '').toLowerCase();
    const attrLower = (species.attribute || '').toLowerCase();
    if (/cyborg|machine|android|mech|weapon/.test(typeLower)) {
      inferredLabel = 'Cyber-Optic Filter';
      inferredTone = `tactical, crisp ${species.stage} precision`;
      inferredDubDirection = `Crisp, tactical cyborg ${species.stage} delivery.`;
      inferredAudioFx = {
        preset: 'digital-radio',
        bandpassHz: 1780,
        bandpassQ: 1.85,
        cueWaveform: 'square',
      };
      inferredSpeech = { voiceGender: 'male', timbrePreference: 'deep' };
    } else if (
      /fairy|flower|plant/.test(typeLower) ||
      /queen|maiden|sister/.test((species.name || '').toLowerCase())
    ) {
      inferredLabel = 'Radiant Sprite Cadence';
      inferredTone = `warm, spirited ${species.stage} spirit`;
      inferredDubDirection = `Expressive, warm ${species.stage} sprite cadence.`;
      inferredAudioFx = {
        preset: 'bright-spark',
        cueWaveform: 'sine',
      };
      inferredSpeech = { timbrePreference: 'bright', voiceGender: 'female' };
    } else if (
      /angel|archangel|seraph|holy/.test(typeLower) ||
      species.crest === 'light' ||
      species.crest === 'hope'
    ) {
      const femaleHoly =
        /woman|girl|maiden|ophanim|angewomon|magnadramon|salamon|gatomon|nefertimon|sistermon|nyaromon|mikemon/.test(
          `${normalizedKey} ${(species.name || '').toLowerCase()}`
        );
      inferredLabel = 'Luminous Choir Echo';
      inferredTone = `radiant, noble, resolute ${species.stage} spirit`;
      inferredDubDirection = femaleHoly
        ? 'Poised, graceful, warm angelic cadence.'
        : 'Deep, calm, resonant noble baritone.';
      inferredAudioFx = {
        preset: 'celestial-reverb',
        echoDelaySec: 0.1,
        echoWetMix: 0.25,
        cueWaveform: 'sine',
      };
      inferredSpeech = femaleHoly
        ? { timbrePreference: 'bright', voiceGender: 'female' }
        : { timbrePreference: 'deep', voiceGender: 'male', pitch: 0.84 };
    } else if (/undead|demon|evil|ghost|dark|unidentified/.test(typeLower) || attrLower === 'virus') {
      inferredLabel = 'Shadow Echo Timbre';
      inferredTone = `fierce, mischievous, fiercely loyal dark ${species.stage}`;
      inferredDubDirection = `Gritty, theatrical dark-attribute ${species.stage} tone.`;
      inferredAudioFx = {
        preset: 'shadow-echo',
        lowGainDb: 4.5,
        echoDelaySec: 0.09,
        echoWetMix: 0.22,
        cueWaveform: 'sawtooth',
      };
      inferredSpeech = { voiceGender: 'male', timbrePreference: 'deep' };
    } else if (/dragon|dinosaur|beast|ancient|mineral/.test(typeLower)) {
      inferredLabel = 'Resonant Beast Register';
      inferredTone = `bold, spirited ${species.type} powerhouse`;
      inferredDubDirection = `Bold, untamed ${species.type} guardian voice.`;
      inferredAudioFx = {
        preset: 'deep-rumble',
        lowGainDb: 5.0,
        cueWaveform: 'triangle',
      };
      inferredSpeech = { voiceGender: 'male', timbrePreference: 'deep' };
    }
  }

  const moveCatchphrase = species?.signatureMove?.name
    ? [`${species.signatureMove.name}!`]
    : [];

  const mergedCatchphrases =
    speciesOverride?.persona?.catchphrases ||
    (moveCatchphrase.length > 0
      ? [...moveCatchphrase, ...stageDefault.persona.catchphrases]
      : stageDefault.persona.catchphrases);

  const coreVoice = CORE_DIGIMON_VOICES[normalizedKey];

  // When a user selects a manual preset override, honor the preset's vocal synthesis,
  // audio FX, and tone note cleanly rather than letting species-level overrides overwrite it.
  const baseSpeech: DigimonVoiceSynthesisConfig = hasCustomPreset
    ? { ...presetConfig.speech }
    : {
        ...stageDefault.speech,
        ...presetConfig.speech,
        ...inferredSpeech,
        ...speciesOverride?.speech,
        ...(coreVoice ? { pitch: coreVoice.pitch, rate: coreVoice.rate } : {}),
      };

  const finalSpeech: DigimonVoiceSynthesisConfig = {
    ...baseSpeech,
    pitch: Math.round(Math.max(0.62, Math.min(1.58, baseSpeech.pitch + pitchOffset)) * 100) / 100,
    rate: Math.round(Math.max(0.74, Math.min(1.36, baseSpeech.rate + rateOffset)) * 100) / 100,
  };

  const finalAudioFx: DigimonAudioFilterConfig = hasCustomPreset
    ? { ...presetConfig.audioFx }
    : {
        ...stageDefault.audioFx,
        ...presetConfig.audioFx,
        ...inferredAudioFx,
        ...speciesOverride?.audioFx,
      };

  return {
    speciesId: rawId,
    stage: effectiveStage,
    voiceLabel: hasCustomPreset
      ? `${presetConfig.label} (Custom)`
      : speciesOverride?.voiceLabel || inferredLabel,
    voiceId: !hasCustomPreset && coreVoice ? coreVoice.voiceId : undefined,
    presetTag: resolvedPresetTag,
    presetLabel: presetConfig.label,
    isCustomPreset: hasCustomPreset,
    pitchOffset,
    rateOffset,
    persona: {
      tone: hasCustomPreset
        ? presetConfig.shortDesc.toLowerCase()
        : speciesOverride?.persona?.tone || inferredTone,
      energy: hasCustomPreset
        ? resolvedPresetTag === 'fem-warm' || resolvedPresetTag === 'masc-deep'
          ? 'calm'
          : 'spirited'
        : speciesOverride?.persona?.energy || stageDefault.persona.energy,
      speechStyle: hasCustomPreset
        ? presetConfig.spokenStyleNote
        : speciesOverride?.persona?.speechStyle || stageDefault.persona.speechStyle,
      dubDirection: hasCustomPreset
        ? presetConfig.spokenStyleNote
        : coreVoice?.stylePrompt || speciesOverride?.persona?.dubDirection || inferredDubDirection,
      growlCue: !hasCustomPreset
        ? coreVoice?.growlCue || speciesOverride?.persona?.growlCue
        : undefined,
      presetTag: resolvedPresetTag,
      presetToneNote: presetConfig.spokenStyleNote,
      catchphrases: mergedCatchphrases,
    },
    speech: finalSpeech,
    audioFx: finalAudioFx,
  };
}

export type BattleCryKind = 'lunge' | 'cast' | 'critical';

export interface BattleCrySet {
  lunge: string[];
  cast: string[];
  critical: string[];
}

export const BATTLE_VOICE_CRIES_STORAGE_KEY = 'digipet_battle_voice_cries_enabled';
export const BATTLE_VOICE_CRIES_CHANGED_EVENT = 'digipet-battle-voice-cries-changed';

export function isBattleVoiceCriesEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(BATTLE_VOICE_CRIES_STORAGE_KEY);
    if (saved === 'false' || saved === '0') return false;
    if (saved === 'true' || saved === '1') return true;
  } catch {}
  return true;
}

export function setBattleVoiceCriesEnabled(enabled: boolean): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BATTLE_VOICE_CRIES_STORAGE_KEY, enabled ? 'true' : 'false');
    } catch {}
    try {
      window.dispatchEvent(
        new CustomEvent(BATTLE_VOICE_CRIES_CHANGED_EVENT, { detail: { enabled } })
      );
    } catch {}
  }
  if (!enabled) {
    digimonVoice.stopSpeaking();
  }
}

export function toggleBattleVoiceCriesEnabled(): boolean {
  const next = !isBattleVoiceCriesEnabled();
  setBattleVoiceCriesEnabled(next);
  return next;
}

export const STAGE_BATTLE_CRIES: Record<DigimonStage, BattleCrySet> = {
  egg: {
    lunge: ['Tap!'],
    cast: ['Shell spark!'],
    critical: ['Hold on!'],
  },
  fresh: {
    lunge: ['Bubu!', 'Boop!', 'Pop!'],
    cast: ['Bubble!', 'Puff!', 'Bubu pop!'],
    critical: ['Owie!', 'Hang on!', 'Bubu!'],
  },
  'in-training': {
    lunge: ['Hop strike!', 'Yah!', 'Take that!'],
    cast: ['Bubble pop!', 'Spark!', 'Here it comes!'],
    critical: ['Not done yet!', 'Stay tough!', 'Help, partner!'],
  },
  rookie: {
    lunge: ['Take this!', 'Full speed!', 'Here I go!', 'Yah!'],
    cast: ['Fire away!', 'Eat this!', 'Full power!'],
    critical: ["I won't quit!", 'Still standing!', 'Hold on, partner!'],
  },
  champion: {
    lunge: ['Break through!', 'Strike fast!', 'Out of my way!'],
    cast: ['Unleash!', 'Feel this blast!', 'Full force!'],
    critical: ['Not backing down!', 'Stand firm!', 'I can still fight!'],
  },
  ultimate: {
    lunge: ['Target engaged!', 'Shatter!', 'Vanguard strike!'],
    cast: ['Overdrive!', 'Lock on, fire!', 'Break the line!'],
    critical: ['Hold the line!', 'Damage critical!', "Limits can't stop us!"],
  },
  mega: {
    lunge: ['Cut through!', 'Fall!', 'Sovereign strike!'],
    cast: ['Judgment falls!', 'Witness this power!', 'Heaven and earth!'],
    critical: ['Our bond endures!', "This isn't over!", 'Stand tall!'],
  },
};

export const DIGIMON_BATTLE_CRIES: Record<string, Partial<BattleCrySet>> = {
  botamon: {
    lunge: ['Bubu!', 'Boop!'],
    cast: ['Bubble Blow!'],
    critical: ['Bubu, hang on!'],
  },
  koromon: {
    lunge: ['Hop strike!', 'Bonk!'],
    cast: ['Bubble Blow!', 'Puff!'],
    critical: ['Not losing yet!'],
  },
  tsunomon: {
    lunge: ['Horn jab!', 'Yah!'],
    cast: ['Bubble pop!'],
    critical: ['Still brave!'],
  },
  tokomon: {
    lunge: ['Chomp!', 'Dash!'],
    cast: ['Bubble pop!'],
    critical: ['Not scared!'],
  },
  nyaromon: {
    lunge: ['Scratch!', 'Pounce!'],
    cast: ['Tail Whip!'],
    critical: ['Still feisty!'],
  },
  agumon: {
    lunge: ['Claw dash!', 'Here I go!', 'Take this!'],
    cast: ['Pepper Breath!', 'Burn bright!', 'Hot shot!'],
    critical: ['Not giving up!', 'Still hungry to win!', 'We got this!'],
  },
  blackagumon: {
    lunge: ['Tear through!', 'Move it!'],
    cast: ['Black Flame!', 'Burn to ash!'],
    critical: ["Don't count me out!", 'Still standing!'],
  },
  gabumon: {
    lunge: ['Horn dash!', 'Stay back!'],
    cast: ['Blue Blaster!', 'Freeze!'],
    critical: ["I'll protect you!", 'Not falling yet!'],
  },
  patamon: {
    lunge: ['Tackle!', 'Coming through!'],
    cast: ['Boom Bubble!', 'Puff!'],
    critical: ["I won't give up!", 'Believe in us!'],
  },
  biyomon: {
    lunge: ['Wing rush!', 'Swoop!'],
    cast: ['Spiral Twister!', 'Soar!'],
    critical: ['My wings still fly!'],
  },
  palmon: {
    lunge: ['Vine whip!', 'Gotcha!'],
    cast: ['Poison Ivy!', 'Bloom!'],
    critical: ['Wait till I bloom!'],
  },
  tentomon: {
    lunge: ['Quick strike!', 'Prodigious!'],
    cast: ['Super Shocker!', 'Prodigious power!'],
    critical: ['Recalculating odds!', 'Circuit holding!'],
  },
  gomamon: {
    lunge: ['Splash rush!', 'Heads up!'],
    cast: ['Marching Fishes!', "Tide's in!"],
    critical: ['Still kicking!', 'No sweat!'],
  },
  salamon: {
    lunge: ['Dash!', 'Back off!'],
    cast: ['Puppy Howl!'],
    critical: ['Stay strong!'],
  },
  veemon: {
    lunge: ['Vee-Headbutt!', 'Full throttle!'],
    cast: ['Vee-Laser!', 'Boom!'],
    critical: ["No way I'm losing!", 'Round two starts now!'],
  },
  hawkmon: {
    lunge: ['Talon strike!', 'At once!'],
    cast: ['Feather Slash!', 'Tally-ho!'],
    critical: ['Honor holds firm!'],
  },
  armadillomon: {
    lunge: ['Shell roll!', 'Comin through!'],
    cast: ['Diamond Shell!', 'Watch out now!'],
    critical: ['Tough as granite!'],
  },
  guilmon: {
    lunge: ['Rock Breaker!', 'Guilmon smash!'],
    cast: ['Pyro Sphere!', 'Fireball!'],
    critical: ["Guilmon won't quit!", 'Hold on, Tamer!'],
  },
  renamon: {
    lunge: ['Swift cut!', 'Too slow.'],
    cast: ['Diamond Storm!', 'Shatter.'],
    critical: ['Stay sharp.', 'Focus!'],
  },
  terriermon: {
    lunge: ['Bam!', 'Hop smash!'],
    cast: ['Blazing Fire!', 'Moumantai!'],
    critical: ['Take it easy!', 'No worries yet!'],
  },
  wormmon: {
    lunge: ['Silk dash!', 'Right now!'],
    cast: ['Sticky Net!'],
    critical: ["I'll do my best!"],
  },
  demidevilmon: {
    lunge: ['Wing swipe!', 'Gotcha!'],
    cast: ['Demi Darts!', 'Ha ha!'],
    critical: ['Hey, watch the wings!'],
  },
  demidevimon: {
    lunge: ['Wing swipe!', 'Gotcha!'],
    cast: ['Demi Darts!', 'Ha ha!'],
    critical: ['Hey, watch the wings!'],
  },
  impmon: {
    lunge: ['Cheap shot!', 'Watch this!'],
    cast: ['Bada-boom!', 'Eat flame!'],
    critical: ["Ain't done yet!"],
  },
  lalamon: {
    lunge: ['Petal pop!', 'Here goes!'],
    cast: ['Nuts Shoot!', 'Sing along!'],
    critical: ['Keep the beat going!'],
  },
  gaomon: {
    lunge: ['Rolling Upper!', 'Yes, sir!'],
    cast: ['Double Backhand!', 'Swift strike!'],
    critical: ['Discipline holds!'],
  },
  gotsumon: {
    lunge: ['Rock slam!', 'Catch this!'],
    cast: ['Angry Rock!', 'Boulder drop!'],
    critical: ['Hard as granite!'],
  },
  shoutmon: {
    lunge: ['Rock smash!', 'Encore!'],
    cast: ['Rock Soul!', 'Turn it up!'],
    critical: ["The song's not over!"],
  },
  gatomon: {
    lunge: ['Lightning Paw!', 'Gotcha!'],
    cast: ["Cat's Eye!", 'Eyes on me!'],
    critical: ['Just a scratch!', "Don't underestimate me!"],
  },
  blacktailmon: {
    lunge: ['Shadow claw!', 'Too slow!'],
    cast: ['Dark Paw!', 'Catch this!'],
    critical: ['Still got nine lives!'],
  },
  greymon: {
    lunge: ['Great Antler!', 'Crush!'],
    cast: ['Nova Flame!', 'Mega Flame!'],
    critical: ['Stand behind me!', 'A warrior endures!'],
  },
  garurumon: {
    lunge: ['Fang blitz!', 'Rush!'],
    cast: ['Howling Blaster!', 'Frozen roar!'],
    critical: ['Guard the pack!', 'Still sharp!'],
  },
  angemon: {
    lunge: ['Staff strike!', 'Away!'],
    cast: ['Hand of Fate!', 'Light shines!'],
    critical: ['Hope never dies!', 'Hold fast!'],
  },
  birdramon: {
    lunge: ['Talon dive!', 'Swoop!'],
    cast: ['Meteor Wing!', 'Flame sky!'],
    critical: ['Soaring through!'],
  },
  aquilamon: {
    lunge: ['Mach dive!', 'Strike true!'],
    cast: ['Blast Laser!', 'Grand Horn!'],
    critical: ['My wings never falter!'],
  },
  togemon: {
    lunge: ['Needle punch!', 'One two!'],
    cast: ['Needle Spray!', 'Prickly!'],
    critical: ['Still swinging!'],
  },
  kabuterimon: {
    lunge: ['Horn charge!', 'Impact!'],
    cast: ['Electro Shocker!', 'Discharge!'],
    critical: ['Shell intact!'],
  },
  ikkakumon: {
    lunge: ['Tusk ram!', 'Brace!'],
    cast: ['Harpoon Torpedo!', 'Fire!'],
    critical: ['Not sinking yet!'],
  },
  leomon: {
    lunge: ['Beast slash!', 'Justice!'],
    cast: ['Fist of the Beast King!', 'Roar!'],
    critical: ['Stand firm!', 'A lion never yields!'],
  },
  ogremon: {
    lunge: ['Bone club!', 'Smash!'],
    cast: ['Pummel Whack!', 'Feel that!'],
    critical: ["Ain't going down easy!"],
  },
  exveemon: {
    lunge: ['Vee-Punch!', 'Break through!'],
    cast: ['X-Laser!', 'Vee-Laser!'],
    critical: ["We're not beaten yet!"],
  },
  stingmon: {
    lunge: ['Moon Shooter!', 'Strike!'],
    cast: ['Spiking Finish!', 'Direct hit!'],
    critical: ['Steady and sharp!'],
  },
  ankiromon: {
    lunge: ['Armor ram!', 'Brace yourself!'],
    cast: ['Tail Hammer!', 'Megaton Press!'],
    critical: ['Solid as a rock!'],
  },
  ankylomon: {
    lunge: ['Armor ram!', 'Brace yourself!'],
    cast: ['Tail Hammer!', 'Megaton Press!'],
    critical: ['Solid as a rock!'],
  },
  growlmon: {
    lunge: ['Dragon Slash!', 'Roar!'],
    cast: ['Exhaust Flame!', 'Pyro Blaster!'],
    critical: ['Growlmon protects Tamer!'],
  },
  kyubimon: {
    lunge: ['Blue flame dash!', 'Vanish!'],
    cast: ['Fox Tail Inferno!', 'Dragon Wheel!'],
    critical: ['Poise remains unbroken!'],
  },
  gargomon: {
    lunge: ['Bunny Pummel!', 'Lights out!'],
    cast: ['Gargo Laser!', 'Say hello to these!'],
    critical: ['Still loaded for action!'],
  },
  flamedramon: {
    lunge: ['Flame Fist!', 'Full charge!'],
    cast: ['Fire Rocket!', 'Blaze on!'],
    critical: ['Courage burns brighter!'],
  },
  magnamon: {
    lunge: ['Magna rush!', 'Miracle strike!'],
    cast: ['Plasma Shoot!', 'Extreme Jihad!'],
    critical: ['Miracles happen now!'],
  },
  devimon: {
    lunge: ['Death Claw!', 'Mine!'],
    cast: ['Touch of Evil!', 'Darkness falls!'],
    critical: ['This shadow endures!'],
  },
  numemon: {
    lunge: ['Sludge dash!', 'Bonk!'],
    cast: ['Poop Toss!', 'Surprise!'],
    critical: ['Underdog power!'],
  },
  metalgreymon: {
    lunge: ['Trident Arm!', 'Break!'],
    cast: ['Giga Blaster!', 'Fire missiles!'],
    critical: ['Armor holding!', 'Systems overriding!'],
  },
  wargrowlmon: {
    lunge: ['Double Edge!', 'Cleaver!'],
    cast: ['Atomic Blaster!', 'Full discharge!'],
    critical: ['Chrome Digizoid holding!'],
  },
  weregarurumon: {
    lunge: ['Wolf Claw!', 'Blitz!'],
    cast: ['Kaiser Nail!', 'Full moon!'],
    critical: ['Still in this fight!'],
  },
  rapidmon: {
    lunge: ['Mirage rush!', 'Lock on!'],
    cast: ['Rapid Fire!', 'Golden Triangle!'],
    critical: ['Speed never drops!'],
  },
  magnaangemon: {
    lunge: ['Excalibur!', 'Purge!'],
    cast: ['Gate of Destiny!', 'Judgment!'],
    critical: ['Light holds true!'],
  },
  angewomon: {
    lunge: ['Grace strike!', 'Vanish!'],
    cast: ['Celestial Arrow!', 'Heavens shine!'],
    critical: ['Light never fades!', 'Stay strong!'],
  },
  ladydevimon: {
    lunge: ['Poison wing!', 'How pathetic!'],
    cast: ['Darkness Wave!', 'Darkness Spear!'],
    critical: ['Dare strike me?!'],
  },
  garudamon: {
    lunge: ['Crimson dive!', 'Break the sky!'],
    cast: ['Wing Blade!', 'Shadow Wing!'],
    critical: ['Soar above the storm!'],
  },
  megakabuterimon: {
    lunge: ['Rhino charge!', 'Smash!'],
    cast: ['Horn Buster!', 'Maximum voltage!'],
    critical: ['Armor unbreakable!'],
  },
  paildramon: {
    lunge: ['Esgrima!', 'Blade slash!'],
    cast: ['Desperado Blaster!', 'Fire everything!'],
    critical: ['Our hearts beat as one!'],
  },
  shakkoumon: {
    lunge: ['Clay impact!', 'Halt!'],
    cast: ['Aramitama!', 'Justice Beam!'],
    critical: ['Ancient seal endures!'],
  },
  lillymon: {
    lunge: ['Petal dash!', 'Whee!'],
    cast: ['Flower Cannon!', 'Bloom bright!'],
    critical: ['Not wilting yet!'],
  },
  taomon: {
    lunge: ['Brush strike!', 'Stillness!'],
    cast: ['Talisman Star!', 'Seal!'],
    critical: ['Balance remains!'],
  },
  zudomon: {
    lunge: ['Vulcan Hammer!', 'Smash!'],
    cast: ['Thor Hammer!', 'Thunder rolls!'],
    critical: ['Barely felt it!'],
  },
  andromon: {
    lunge: ['Gatling punch!', 'Engage!'],
    cast: ['Spiral Sword!', 'Lightning Blade!'],
    critical: ['Systems compensating!'],
  },
  myotismon: {
    lunge: ['Crimson swipe!', 'Fool!'],
    cast: ['Grisly Wing!', 'Night falls!'],
    critical: ['Impossible!'],
  },
  etemon: {
    lunge: ['Rock star kick!', 'Oh yeah, baby!'],
    cast: ['Dark Network!', 'Love Serenade, baby!'],
    critical: ["Can't stop the king, baby!"],
  },
  wargreymon: {
    lunge: ['Dramon Killer!', 'Break through!'],
    cast: ['Terra Force!', 'Great Tornado!'],
    critical: ['Stand firm, partner!', 'Our bond breaks limits!'],
  },
  blackwargreymon: {
    lunge: ['Dramon slash!', 'Weak!'],
    cast: ['Terra Destroyer!', 'Obliterate!'],
    critical: ['Prove your resolve!', 'Still standing!'],
  },
  metalgarurumon: {
    lunge: ['Steel fang!', 'Intercept!'],
    cast: ['Cocytus Breath!', 'Targets locked!'],
    critical: ['Reactor stable!', 'Zero retreat!'],
  },
  megagargomon: {
    lunge: ['Mega punch!', 'Heavy impact!'],
    cast: ['Burst Shot!', 'Giant Missile!'],
    critical: ['Full arsenal online!'],
  },
  seraphimon: {
    lunge: ['Sacred lance!', 'Step back!'],
    cast: ['Seven Heavens!', 'Radiant judgment!'],
    critical: ['Hope stands eternal!'],
  },
  minervamon: {
    lunge: ['Olympia slash!', 'Yield!'],
    cast: ['Strike Roll!', 'Sovereign blade!'],
    critical: ['Still standing!'],
  },
  magnadramon: {
    lunge: ['Dragon rush!', 'Soar!'],
    cast: ['Fire Tornado!', 'Dragon roar!'],
    critical: ['Heavens guard us!'],
  },
  rosemon: {
    lunge: ['Thorn Whip!', 'Charming!'],
    cast: ['Forbidden Temptation!', 'Bloom!'],
    critical: ['A rose keeps its thorns!'],
  },
  sakuyamon: {
    lunge: ['Fox strike!', 'Clear mind!'],
    cast: ['Amethyst Mandala!', 'Spirits awake!'],
    critical: ['Harmony endures!'],
  },
  herculeskabuterimon: {
    lunge: ['Titan horn!', 'Crush!'],
    cast: ['Giga Scissor Claw!', 'Thunderbolt!'],
    critical: ['Golden armor holds!'],
  },
  vikemon: {
    lunge: ['Mjolnir swing!', 'Break ice!'],
    cast: ['Arctic Blizzard!', 'Storm rises!'],
    critical: ['A warrior laughs at pain!'],
  },
  phoenixmon: {
    lunge: ['Golden swoop!', 'Blaze!'],
    cast: ['Starlight Explosion!', 'Rise again!'],
    critical: ['The phoenix never falls!'],
  },
  gallantmon: {
    lunge: ['Royal Saber!', 'Charge!'],
    cast: ['Lightning Joust!', 'On my honor!'],
    critical: ['A knight never yields!'],
  },
  malomyotismon: {
    lunge: ['Crimson swipe!', 'Kneel!'],
    cast: ['Pandemonium Flame!', 'Darkness consumes!'],
    critical: ['You cannot extinguish the night!'],
  },
  piedmon: {
    lunge: ['Clown Trick!', 'Curtain call!'],
    cast: ['Trump Sword!', 'Encore!'],
    critical: ['What a rude audience!'],
  },
  puppetmon: {
    lunge: ['Puppet Pummel!', 'Gotcha!'],
    cast: ['Bullet Hammer!', 'Want to play a game?'],
    critical: ['Hey! No fair!'],
  },
  machinedramon: {
    lunge: ['Dragon Fire!', 'Crush!'],
    cast: ['Giga Cannon!', 'Eliminate!'],
    critical: ['Armor integrity intact.'],
  },
  metalseadramon: {
    lunge: ['Hell Squeeze!', 'Mine!'],
    cast: ['River of Power!', 'Sink beneath!'],
    critical: ['How dare you!'],
  },
  apollomon: {
    lunge: ['Solar charge!', 'Blaze!'],
    cast: ['Solblaster!', 'Feel the sun!'],
    critical: ['The sun still burns!'],
  },
  dianamon: {
    lunge: ['Lunar cut!', 'Silent night.'],
    cast: ['Crescent Haken!', 'Freeze!'],
    critical: ['Moonlight endures!'],
  },
  apocalymon: {
    lunge: ['Shadow grasp!', 'Despair!'],
    cast: ['Darkness Zone!', 'Nothing remains!'],
    critical: ['Abyssal core holding!'],
  },
  imperialdramondragonmode: {
    lunge: ['Dragon surge!', 'Roar!'],
    cast: ['Mega Death!', 'Ancient fire!'],
    critical: ['Ancient pride holds!'],
  },
  imperialdramonfightermode: {
    lunge: ['Giga Crusher!', 'Break!'],
    cast: ['Positron Laser!', 'Full blast!'],
    critical: ['Fight to the end!'],
  },
  diablomon: {
    lunge: ['Catch me!', 'Haha!'],
    cast: ['Catastrophe Cannon!', 'Delete!'],
    critical: ['Glitch, rebooting!'],
  },
};

const lastCryByActor = new Map<string, string>();
let activeBattleCryPriority = -1;
let activeBattleCryStartedAt = 0;

export interface ResolveBattleCryOptions {
  speciesId?: string;
  stage?: DigimonStage;
  species?: DigimonSpecies;
  kind: BattleCryKind;
  moveName?: string;
  isSignatureOrSpecial?: boolean;
  actorKey?: string;
}

export function resolveBattleCryLine(opts: ResolveBattleCryOptions): string {
  const effectiveStage: DigimonStage = opts.stage || opts.species?.stage || 'rookie';
  const rawId = opts.speciesId || opts.species?.id || 'digimon';
  const normalizedKey = rawId.toLowerCase().replace(/[^a-z0-9]/g, '');
  const speciesBank = DIGIMON_BATTLE_CRIES[normalizedKey];
  const stageBank = STAGE_BATTLE_CRIES[effectiveStage] || STAGE_BATTLE_CRIES.rookie;

  const candidates: string[] = [];
  const cleanMove = sanitizeTextForSpeech(opts.moveName || '');

  // Whenever an attack specifies a move name, always speak that exact attack name
  if (cleanMove && (opts.kind === 'cast' || opts.kind === 'lunge')) {
    const attackLine = `${cleanMove}!`;
    const actorCacheKey = `${opts.actorKey || normalizedKey}:${opts.kind}`;
    lastCryByActor.set(actorCacheKey, attackLine);
    return attackLine;
  }

  if (opts.kind === 'cast') {
    if (speciesBank?.cast?.length) {
      candidates.push(...speciesBank.cast);
    }
    if (candidates.length === 0) {
      candidates.push(...stageBank.cast);
    }
  } else if (opts.kind === 'lunge') {
    if (speciesBank?.lunge?.length) {
      candidates.push(...speciesBank.lunge);
    }
    if (candidates.length === 0) {
      candidates.push(...stageBank.lunge);
    }
  } else {
    if (speciesBank?.critical?.length) {
      candidates.push(...speciesBank.critical);
    } else {
      candidates.push(...stageBank.critical);
    }
  }

  const deduped = Array.from(new Set(candidates.map((c) => c.trim()).filter(Boolean)));
  if (deduped.length === 0) return 'Yah!';

  const actorCacheKey = `${opts.actorKey || normalizedKey}:${opts.kind}`;
  const last = lastCryByActor.get(actorCacheKey);
  const filtered = deduped.length > 1 && last ? deduped.filter((line) => line !== last) : deduped;
  const pool = filtered.length > 0 ? filtered : deduped;

  const chosen = pool[Math.floor(Math.random() * pool.length)];

  lastCryByActor.set(actorCacheKey, chosen);
  return chosen;
}

export interface PlayBattleCryOptions {
  speciesId?: string;
  stage?: DigimonStage;
  species?: DigimonSpecies;
  kind: BattleCryKind;
  moveName?: string;
  isSignatureOrSpecial?: boolean;
  actor?: 'player' | 'opponent';
}

export function playDigimonBattleCry(opts: PlayBattleCryOptions): void {
  if (sound.getMuted() || !isBattleVoiceCriesEnabled()) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

  const actor = opts.actor || 'player';
  const priority =
    opts.kind === 'critical'
      ? actor === 'player'
        ? 4
        : 3
      : opts.isSignatureOrSpecial
      ? actor === 'player'
        ? 2
        : 1
      : actor === 'player'
      ? 1
      : 0;

  const now = Date.now();
  // Never drop an attack callout; only avoid letting low-HP critical flavor cries cut off an active attack name
  if (
    opts.kind === 'critical' &&
    digimonVoice.isSpeaking() &&
    now - activeBattleCryStartedAt < 1400
  ) {
    return;
  }

  const baseProfile = resolveDigimonVoiceProfile(opts.speciesId, opts.stage, opts.species);
  const rateBoost = opts.kind === 'critical' ? 0.04 : 0.09;
  const pitchShift = opts.kind === 'lunge' ? 0.04 : opts.kind === 'critical' ? -0.03 : 0.02;

  const battleProfile: DigimonVoiceProfile = {
    ...baseProfile,
    speech: {
      ...baseProfile.speech,
      rate: Math.max(0.85, Math.min(1.32, baseProfile.speech.rate + rateBoost)),
      pitch: Math.max(0.6, Math.min(1.62, baseProfile.speech.pitch + pitchShift)),
      volume: 1.0,
    },
  };

  const line = resolveBattleCryLine({
    ...opts,
    actorKey: `${actor}:${opts.speciesId || opts.species?.id || 'digimon'}`,
  });

  activeBattleCryPriority = priority;
  activeBattleCryStartedAt = now;

  digimonVoice.speak(line, battleProfile, {
    battleMode: true,
    onEnd: () => {
      if (activeBattleCryStartedAt === now) {
        activeBattleCryPriority = -1;
      }
    },
  });
}

export function prewarmDigimonBattleCries(opts: {
  speciesId?: string;
  stage?: DigimonStage;
  species?: DigimonSpecies;
  moveName?: string;
  equippedMoveNames?: string[];
  basicAttackName?: string;
  opponent?: {
    speciesId?: string;
    stage?: DigimonStage;
    species?: DigimonSpecies;
    moveName?: string;
  };
}): void {
  if (sound.getMuted() || !isBattleVoiceCriesEnabled()) return;
  const profile = resolveDigimonVoiceProfile(opts.speciesId, opts.stage, opts.species);
  const sigName = sanitizeTextForSpeech(opts.moveName || opts.species?.signatureMove?.name || '');
  const basicName = sanitizeTextForSpeech(opts.basicAttackName || 'Strike');
  const playerLines = [
    basicName ? `${basicName}!` : '',
    sigName ? `${sigName}!` : '',
    ...(opts.equippedMoveNames || [])
      .map((m) => sanitizeTextForSpeech(m))
      .filter(Boolean)
      .map((m) => `${m}!`),
  ].filter(Boolean);

  Array.from(new Set(playerLines)).forEach((line) => {
    void digimonVoice.prewarmPhrase(line, profile, false);
  });

  if (opts.opponent) {
    const oppProfile = resolveDigimonVoiceProfile(
      opts.opponent.speciesId,
      opts.opponent.stage,
      opts.opponent.species
    );
    const oppSig = sanitizeTextForSpeech(
      opts.opponent.moveName || opts.opponent.species?.signatureMove?.name || ''
    );
    const oppLines = [
      'Strike!',
      oppSig ? `${oppSig}!` : '',
      'Energy Shot!',
    ].filter(Boolean);
    Array.from(new Set(oppLines)).forEach((line) => {
      void digimonVoice.prewarmPhrase(line, oppProfile, false);
    });
  }

  const critLine = resolveBattleCryLine({
    speciesId: opts.speciesId,
    stage: opts.stage,
    species: opts.species,
    kind: 'critical',
    actorKey: `player:${opts.speciesId || 'digimon'}`,
  });
  if (critLine) {
    void digimonVoice.prewarmPhrase(critLine, profile, false);
  }
}

/**
 * Strips emoji glyphs and formatting markers so TTS voices speak clean natural text.
 */
export function sanitizeTextForSpeech(raw: string): string {
  return String(raw || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, ' ')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/[`_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitSpeechChunks(text: string): string[] {
  const clean = sanitizeTextForSpeech(text);
  if (!clean) return [];
  if (clean.length <= 150) return [clean];

  const sentences = clean.match(/[^.!?]+[.!?]*/g) || [clean];
  const chunks: string[] = [];
  let buffer = '';
  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    if ((buffer + ' ' + trimmed).trim().length <= 150) {
      buffer = (buffer + ' ' + trimmed).trim();
    } else {
      if (buffer) chunks.push(buffer);
      buffer = trimmed;
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks.length > 0 ? chunks : [clean];
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  if (Capacitor.isNativePlatform()) return true;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

// Neural voice selection leans on VOICE_PRESETS plus iconic species casting when not overridden

const CAST_ZEPHYR_SPECIES = new Set([
  'nyaromon',
  'tokomon',
  'yokomon',
  'tanemon',
  'poromon',
  'viximon',
  'poyomon',
  'yukimibotamon',
  'pururumon',
  'relemon',
  'cupimon',
  'budmon',
  'patamon',
  'biyomon',
  'palmon',
  'lalamon',
  'salamon',
  'sistermonciel',
  'lillymon',
  'lilamon',
  'hudiemon',
  'piximon',
  'petermon',
]);

const CAST_KORE_SPECIES = new Set([
  'gatomon',
  'blacktailmon',
  'mikemon',
  'sistermonnoir',
  'nefertimon',
  'angewomon',
  'magnadramon',
  'renamon',
  'kyubimon',
  'taomon',
  'sakuyamon',
  'doumon',
  'kuzuhamon',
  'birdramon',
  'garudamon',
  'phoenixmon',
  'togemon',
  'sunflowmon',
  'rosemon',
  'ladydevimon',
  'minervamon',
  'dianamon',
  'skadimon',
  'valkyrimon',
  'silphymon',
]);

const CAST_FENRIR_SPECIES = new Set([
  'greymon',
  'metalgreymon',
  'wargreymon',
  'garurumon',
  'weregarurumon',
  'metalgarurumon',
  'kabuterimon',
  'megakabuterimon',
  'herculeskabuterimon',
  'ikkakumon',
  'zudomon',
  'exveemon',
  'flamedramon',
  'paildramon',
  'imperialdramonfightermode',
  'growlmon',
  'growlmonorange',
  'wargrowlmon',
  'gargomon',
  'rapidmon',
  'megagargomon',
  'ankiromon',
  'ankylomon',
  'shakkoumon',
  'aquilamon',
  'etemon',
  'metalseadramon',
  'tyrannomon',
  'darktyrannomon',
  'monochromon',
  'triceramon',
  'tuskmon',
  'ogremon',
  'meramon',
  'bluemeramon',
  'guardromon',
  'megadramon',
  'gigadramon',
  'apollomon',
  'heavyleomon',
  'loaderliomon',
  'mammothmon',
  'shogungekomon',
  'warumonzaemon',
  'kimeramon',
  'seadramon',
  'megaseadramon',
]);

const CAST_CHARON_SPECIES = new Set([
  'angemon',
  'magnaangemon',
  'seraphimon',
  'slashangemon',
  'devimon',
  'myotismon',
  'malomyotismon',
  'blackwargreymon',
  'blackagumon',
  'blackguilmon',
  'blackmegalogrowmon',
  'gallantmon',
  'chaosdukemon',
  'stingmon',
  'leomon',
  'andromon',
  'hiandromon',
  'machinedramon',
  'piedmon',
  'apocalymon',
  'vikemon',
  'imperialdramondragonmode',
  'beelzemon',
  'magnamon',
  'aegiochusmon',
  'knightmon',
  'phantomon',
  'skullknightmon',
  'oboromon',
  'murasamemon',
]);

const CAST_PUCK_SPECIES = new Set([
  'botamon',
  'koromon',
  'tsunomon',
  'punimon',
  'motimon',
  'bukamon',
  'demiveemon',
  'gigimon',
  'gummymon',
  'chibomon',
  'jyarimon',
  'zerimon',
  'agumon',
  'gabumon',
  'tentomon',
  'gomamon',
  'veemon',
  'guilmon',
  'terriermon',
  'wormmon',
  'hawkmon',
  'armadillomon',
  'shoutmon',
  'gaomon',
  'impmon',
  'demidevilmon',
  'demidevimon',
  'tsukaimon',
  'gazimon',
  'psychemon',
  'puppetmon',
  'numemon',
  'keramon',
  'diablomon',
  'infermon',
  'gotsumon',
  'hagurumon',
  'gekomon',
  'monzaemon',
  'pumpkinmon',
]);

export function resolveNeuralTtsParams(
  profile: DigimonVoiceProfile,
  battleMode = false
): { voiceName: GeminiPrebuiltVoiceName; voiceId?: string; style: string } {
  const key = normalizeVoiceSpeciesKey(profile.speciesId);
  const presetConfig = VOICE_PRESETS[profile.presetTag];
  const coreVoice = !profile.isCustomPreset ? CORE_DIGIMON_VOICES[key] : undefined;

  let voiceName: GeminiPrebuiltVoiceName = presetConfig.neuralVoiceName;
  if (!profile.isCustomPreset) {
    if (
      coreVoice?.voiceId &&
      (['Puck', 'Zephyr', 'Kore', 'Fenrir', 'Charon'] as string[]).includes(coreVoice.voiceId)
    ) {
      voiceName = coreVoice.voiceId as GeminiPrebuiltVoiceName;
    } else if (CAST_CHARON_SPECIES.has(key)) {
      voiceName = 'Charon';
    } else if (CAST_FENRIR_SPECIES.has(key)) {
      voiceName = 'Fenrir';
    } else if (CAST_KORE_SPECIES.has(key)) {
      voiceName = 'Kore';
    } else if (CAST_ZEPHYR_SPECIES.has(key)) {
      voiceName = 'Zephyr';
    } else if (CAST_PUCK_SPECIES.has(key)) {
      voiceName = 'Puck';
    }
  }

  const stageLabel =
    profile.stage === 'egg' || profile.stage === 'fresh' || profile.stage === 'in-training'
      ? 'cute baby companion creature'
      : profile.stage === 'rookie'
      ? 'spirited adventure partner'
      : profile.stage === 'champion'
      ? 'bold guardian warrior'
      : profile.stage === 'ultimate'
      ? 'seasoned powerhouse fighter'
      : 'noble legendary sovereign';

  const cleanDirection = (profile.persona.dubDirection || '')
    .replace(/English\s+(?:TV\s+show|Digimon\s+Movie)\s+[^:]+:\s*/gi, '')
    .replace(/English\s+anime(?:\s+dub)?/gi, 'expressive')
    .trim();

  const growlHint = coreVoice?.growlCue
    ? battleMode
      ? `Apply vocal growl cue: ${coreVoice.growlCue}.`
      : `Growl cue when fitting context: ${coreVoice.growlCue}.`
    : '';

  const deliveryHint = battleMode
    ? 'Deliver as a crisp, punchy, high-energy attack callout!'
    : 'Speak conversationally with natural contractions and lively character pacing.';

  const toneNote = profile.isCustomPreset
    ? presetConfig.spokenStyleNote
    : coreVoice?.stylePrompt || cleanDirection || presetConfig.spokenStyleNote;

  const style = `${stageLabel} [${profile.presetTag}] (${profile.persona.tone}; energy: ${profile.persona.energy}). ${toneNote} ${growlHint} ${deliveryHint}`
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 410);
  return { voiceName, voiceId: coreVoice?.voiceId || profile.voiceId, style };
}

function base64ToUint8Array(b64: string): Uint8Array {
  const binary = window.atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return window.btoa(binary);
}

function encodeAudioBufferToWavBytes(buffer: AudioBuffer): Uint8Array {
  const numChannels = Math.min(2, Math.max(1, buffer.numberOfChannels));
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bitsPerSample = 16;
  const bytesPerSample = bitsPerSample / 8;
  const blockAlign = numChannels * bytesPerSample;
  const dataByteLength = length * blockAlign;
  const totalByteLength = 44 + dataByteLength;

  const arrayBuffer = new ArrayBuffer(totalByteLength);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataByteLength, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i] || 0));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  return new Uint8Array(arrayBuffer);
}

export function computeVocalPlaybackTuning(
  profile: DigimonVoiceProfile,
  battleMode: boolean
): { rateTuning: number; detuneCents: number; pitchFactor: number } {
  const key = normalizeVoiceSpeciesKey(profile.speciesId);
  const isCoreVoice = !profile.isCustomPreset && Boolean(CORE_DIGIMON_VOICES[key]);
  const speciesDetuneCents = isCoreVoice
    ? Math.max(-140, Math.min(120, Math.round((profile.speech.pitch - 1) * 320)))
    : 0;
  const rateTuning = Math.max(
    0.82,
    Math.min(
      1.22,
      1 + (profile.speech.rate - 1) * (isCoreVoice ? 0.85 : 0.4) + profile.rateOffset * 0.65 + (battleMode ? 0.03 : 0)
    )
  );
  const detuneCents = Math.max(
    -260,
    Math.min(260, Math.round(speciesDetuneCents + profile.pitchOffset * 680))
  );
  const pitchFactor = Math.max(0.75, Math.min(1.32, Math.pow(2, detuneCents / 1200)));
  return { rateTuning, detuneCents, pitchFactor };
}

function connectVocalFilterChain(
  ctx: BaseAudioContext,
  source: AudioBufferSourceNode,
  destination: AudioNode,
  profile: DigimonVoiceProfile,
  rateTuning: number,
  detuneCents: number
): { nodes: AudioNode[]; masterGain: GainNode } {
  const now = ctx.currentTime;
  source.playbackRate.setValueAtTime(rateTuning, now);
  if ('detune' in source && source.detune) {
    try {
      source.detune.setValueAtTime(detuneCents, now);
    } catch {}
  }

  // Clean, intelligible vocal shaping derived from active preset & audioFx hints
  const lowShelf = ctx.createBiquadFilter();
  lowShelf.type = 'lowshelf';
  lowShelf.frequency.setValueAtTime(220, now);
  lowShelf.gain.setValueAtTime(
    profile.presetTag === 'masc-deep' ||
      profile.presetTag === 'beast-raw' ||
      profile.speech.timbrePreference === 'deep'
      ? Math.min(3.5, Math.max(1.5, profile.audioFx.lowGainDb * 0.5))
      : profile.presetTag === 'fem-warm'
      ? 1.4
      : 0.4,
    now
  );

  const presence = ctx.createBiquadFilter();
  presence.type = 'peaking';
  const isDigital =
    profile.presetTag === 'mech-digital' || profile.audioFx.preset === 'digital-radio';
  presence.frequency.setValueAtTime(
    isDigital
      ? Math.max(1550, Math.min(2400, profile.audioFx.bandpassHz || 1900))
      : profile.presetTag === 'fem-fierce'
      ? 2400
      : 2750,
    now
  );
  presence.Q.setValueAtTime(
    isDigital ? Math.max(1.1, Math.min(2.0, profile.audioFx.bandpassQ || 1.4)) : 0.9,
    now
  );
  presence.gain.setValueAtTime(
    isDigital
      ? 3.2
      : profile.presetTag === 'fem-fierce' || profile.presetTag === 'fem-bright'
      ? 2.1
      : 1.4,
    now
  );

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(
    isDigital
      ? Math.max(5400, Math.min(7800, profile.audioFx.lowpassHz || 6400))
      : Math.max(6800, Math.min(12500, (profile.audioFx.lowpassHz || 6400) + 4200)),
    now
  );

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(Math.max(0.45, Math.min(1.05, profile.speech.volume)), now);

  source.connect(lowShelf);
  lowShelf.connect(presence);
  presence.connect(lowpass);
  lowpass.connect(masterGain);

  const nodes: AudioNode[] = [lowShelf, presence, lowpass, masterGain];
  if (
    (isDigital ||
      profile.audioFx.preset === 'celestial-reverb' ||
      profile.audioFx.preset === 'shadow-echo') &&
    profile.audioFx.echoWetMix > 0.06
  ) {
    const delay = ctx.createDelay(0.4);
    delay.delayTime.setValueAtTime(
      isDigital ? 0.022 : Math.min(0.085, profile.audioFx.echoDelaySec),
      now
    );
    const wet = ctx.createGain();
    wet.gain.setValueAtTime(isDigital ? 0.075 : 0.09, now);
    lowpass.connect(delay);
    delay.connect(wet);
    wet.connect(masterGain);
    nodes.push(delay, wet);
  }

  masterGain.connect(destination);
  return { nodes, masterGain };
}

async function renderPresetDspWavBase64(
  bytes: Uint8Array,
  profile: DigimonVoiceProfile,
  battleMode: boolean
): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    OfflineAudioContext?: typeof OfflineAudioContext;
    webkitOfflineAudioContext?: typeof OfflineAudioContext;
  };
  const OfflineCtxCtor = w.OfflineAudioContext || w.webkitOfflineAudioContext;
  if (!OfflineCtxCtor) return null;

  try {
    const { rateTuning, detuneCents } = computeVocalPlaybackTuning(profile, battleMode);
    // Use a temporary minimal OfflineAudioContext to decode the incoming WAV bytes (with WebView-safe sample rate fallbacks)
    let decodeCtx: OfflineAudioContext;
    try {
      decodeCtx = new OfflineCtxCtor(1, 24000, 24000);
    } catch {
      try {
        decodeCtx = new OfflineCtxCtor(1, 44100, 44100);
      } catch {
        decodeCtx = new OfflineCtxCtor(1, 48000, 48000);
      }
    }
    const decoded = await decodeCtx.decodeAudioData(new Uint8Array(bytes).buffer);

    const channels = Math.min(2, Math.max(1, decoded.numberOfChannels));
    const sampleRate = decoded.sampleRate || 24000;
    const effectiveSpeed = rateTuning * Math.pow(2, detuneCents / 1200);
    const hasTail =
      profile.presetTag === 'mech-digital' ||
      profile.audioFx.preset === 'celestial-reverb' ||
      profile.audioFx.preset === 'shadow-echo' ||
      profile.audioFx.preset === 'digital-radio';
    const tailSec = hasTail ? 0.14 : 0.03;
    const targetDurationSec = Math.max(0.1, decoded.duration / Math.max(0.5, effectiveSpeed) + tailSec);
    const frameCount = Math.ceil(targetDurationSec * sampleRate);

    const offlineCtx = new OfflineCtxCtor(channels, frameCount, sampleRate);
    const source = offlineCtx.createBufferSource();
    source.buffer = decoded;
    connectVocalFilterChain(
      offlineCtx,
      source,
      offlineCtx.destination,
      profile,
      rateTuning,
      detuneCents
    );
    source.start(0);

    const rendered = await offlineCtx.startRendering();
    const wavBytes = encodeAudioBufferToWavBytes(rendered);
    return uint8ArrayToBase64(wavBytes);
  } catch {
    return null;
  }
}

const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function resumeAudioContextWithTimeout(ctx: AudioContext, timeoutMs = 350): Promise<void> {
  if (ctx.state === 'running') return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    try {
      ctx
        .resume()
        .then(() => {
          window.clearTimeout(timer);
          finish();
        })
        .catch(() => {
          window.clearTimeout(timer);
          finish();
        });
    } catch {
      window.clearTimeout(timer);
      finish();
    }
  });
}

export function unlockVoiceAudio(): void {
  if (sound.getMuted()) return;
  const ctx = sound.getAudioContext();
  if (ctx) {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const silentBuf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silentBuf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {}
  }
  digimonVoice.primeHtmlAudio();
}

function pickBestBrowserVoice(
  voices: SpeechSynthesisVoice[],
  profile: DigimonVoiceProfile
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;
  const enVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
  const pool = enVoices.length > 0 ? enVoices : voices;

  const pref = profile.speech.timbrePreference;
  const gender: VoiceGender =
    profile.speech.voiceGender || (pref === 'bright' ? 'female' : 'male');
  const femaleHints =
    /samantha|victoria|karen|zira|aria|jenny|ava|emma|michelle|fiona|sara|female|girl|sfg|tpf|iob|iof/i;
  const maleHints =
    /daniel|alex|david|guy|ryan|mark|andrew|christopher|eric|roger|steffan|male|fred|iom|iol|iog|tpd/i;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -999;

  for (const v of pool) {
    let score = 0;
    if (v.localService) score += 2;
    if (v.lang.toLowerCase() === 'en-us') score += 3;
    const isMaleVoice = maleHints.test(v.name) && !/female/i.test(v.name);
    const isFemaleVoice = femaleHints.test(v.name);
    if (gender === 'male') {
      if (isMaleVoice) score += 6;
      else if (isFemaleVoice) score -= 5;
    } else if (gender === 'female') {
      if (isFemaleVoice) score += 6;
      else if (isMaleVoice) score -= 4;
    } else if (pref === 'bright' && isFemaleVoice) {
      score += 4;
    }
    if (pref === 'warm' && !/compact|novelty/i.test(v.name)) score += 2;
    if (v.default) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }
  return best;
}

interface CachedTtsAudio {
  audioBase64: string;
  mimeType: string;
  decodedBuffer?: AudioBuffer;
  dspNativeCache?: Map<string, string>;
}

const TTS_IDB_NAME = 'digipet_neural_tts_cache_v1';
const TTS_IDB_STORE = 'clips';
const TTS_IDB_MAX_ENTRIES = 90;
let ttsIdbPromise: Promise<IDBDatabase | null> | null = null;

function openTtsCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (ttsIdbPromise) return ttsIdbPromise;
  ttsIdbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(TTS_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(TTS_IDB_STORE)) {
          const store = db.createObjectStore(TTS_IDB_STORE, { keyPath: 'key' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return ttsIdbPromise;
}

async function readPersistedTtsClip(key: string): Promise<CachedTtsAudio | null> {
  const db = await openTtsCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(TTS_IDB_STORE, 'readonly');
      const store = tx.objectStore(TTS_IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        const val = req.result;
        if (val && typeof val.audioBase64 === 'string' && val.audioBase64) {
          resolve({ audioBase64: val.audioBase64, mimeType: val.mimeType || 'audio/wav' });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writePersistedTtsClip(key: string, entry: CachedTtsAudio): Promise<void> {
  const db = await openTtsCacheDb();
  if (!db) return;
  try {
    const tx = db.transaction(TTS_IDB_STORE, 'readwrite');
    const store = tx.objectStore(TTS_IDB_STORE);
    store.put({
      key,
      audioBase64: entry.audioBase64,
      mimeType: entry.mimeType || 'audio/wav',
      updatedAt: Date.now(),
    });
    const countReq = store.count();
    countReq.onsuccess = () => {
      if (countReq.result > TTS_IDB_MAX_ENTRIES) {
        const excess = countReq.result - TTS_IDB_MAX_ENTRIES;
        const idx = store.index('updatedAt');
        let deleted = 0;
        const curReq = idx.openCursor();
        curReq.onsuccess = () => {
          const cursor = curReq.result;
          if (cursor && deleted < excess) {
            cursor.delete();
            deleted += 1;
            cursor.continue();
          }
        };
      }
    };
  } catch {}
}

class DigimonVoicePlaybackController {
  private epoch = 0;
  private speaking = false;
  private activeOscillators = new Set<AudioScheduledSourceNode>();
  private activeAudioNodes = new Set<AudioNode>();
  private activeTimers = new Set<number>();
  private activeAbortController: AbortController | null = null;
  private activeHtmlAudio: { audio: HTMLAudioElement; objectUrl?: string } | null = null;
  private primedHtmlAudio: HTMLAudioElement | null = null;
  private htmlAudioPrimed = false;
  private stateListeners = new Set<(speaking: boolean) => void>();
  private statusListeners = new Set<(status: NeuralVoiceStatus) => void>();
  private ttsCache = new Map<string, CachedTtsAudio>();
  private inflightPrewarm = new Map<string, Promise<CachedTtsAudio | null>>();
  private prewarmQueue: Array<() => Promise<void>> = [];
  private activePrewarmCount = 0;
  private preferredSpeakUrl: string | null = getPreferredSpeakUrl() || null;
  private failedSpeakHostUntil = new Map<string, number>();
  private neuralQuotaCooldownUntil = 0;
  private neuralStatus: NeuralVoiceStatus = 'unknown';

  public getNeuralVoiceStatus(): NeuralVoiceStatus {
    return this.neuralStatus;
  }

  public subscribeNeuralStatus(listener: (status: NeuralVoiceStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private setNeuralStatus(next: NeuralVoiceStatus) {
    if (this.neuralStatus === next) return;
    this.neuralStatus = next;
    this.statusListeners.forEach((cb) => {
      try {
        cb(next);
      } catch {}
    });
  }

  public resetSpeakHostCooldowns(): void {
    this.failedSpeakHostUntil.clear();
    this.neuralQuotaCooldownUntil = 0;
    this.preferredSpeakUrl = getPreferredSpeakUrl() || null;
    this.setNeuralStatus('unknown');
  }

  public primeHtmlAudio(): void {
    if (typeof Audio === 'undefined' || sound.getMuted()) return;
    try {
      if (!this.primedHtmlAudio) {
        this.primedHtmlAudio = new Audio();
        this.primedHtmlAudio.preload = 'auto';
      }
      if (!this.htmlAudioPrimed && !this.activeHtmlAudio) {
        const el = this.primedHtmlAudio;
        el.volume = 0.01;
        el.src = SILENT_WAV_DATA_URI;
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this.htmlAudioPrimed = true;
            if (!this.activeHtmlAudio) {
              try {
                el.pause();
                el.currentTime = 0;
              } catch {}
            }
          }).catch(() => {});
        }
      }
    } catch {}
  }

  public subscribe(listener: (speaking: boolean) => void): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  private setSpeaking(next: boolean) {
    if (this.speaking === next) return;
    this.speaking = next;
    this.stateListeners.forEach((cb) => {
      try {
        cb(next);
      } catch {}
    });
  }

  private clearAllWebAudioNodes() {
    this.activeOscillators.forEach((node) => {
      try {
        node.stop();
      } catch {}
      try {
        node.disconnect();
      } catch {}
    });
    this.activeOscillators.clear();

    this.activeAudioNodes.forEach((node) => {
      try {
        node.disconnect();
      } catch {}
    });
    this.activeAudioNodes.clear();

    if (this.activeHtmlAudio) {
      const { audio, objectUrl } = this.activeHtmlAudio;
      this.activeHtmlAudio = null;
      try {
        audio.onended = null;
        audio.onerror = null;
        audio.pause();
        if (audio !== this.primedHtmlAudio) {
          audio.src = '';
        }
      } catch {}
      if (objectUrl) {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {}
      }
    }
  }

  public stopSpeaking() {
    this.epoch += 1;
    if (this.activeAbortController) {
      try {
        this.activeAbortController.abort();
      } catch {}
      this.activeAbortController = null;
    }
    this.activeTimers.forEach((t) => window.clearTimeout(t));
    this.activeTimers.clear();
    this.clearAllWebAudioNodes();

    if (Capacitor.isNativePlatform()) {
      AppUpdatePlugin.stopNativeAudio().catch(() => {});
    }

    if (isSpeechSynthesisSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    this.setSpeaking(false);
  }

  private cachePut(key: string, entry: CachedTtsAudio) {
    if (this.ttsCache.size >= 85) {
      const oldest = this.ttsCache.keys().next().value;
      if (oldest) this.ttsCache.delete(oldest);
    }
    this.ttsCache.set(key, entry);
  }

  private async fetchNeuralTtsAudio(
    text: string,
    profile: DigimonVoiceProfile,
    battleMode: boolean,
    externalSignal?: AbortSignal,
    timeoutOverrideMs?: number
  ): Promise<CachedTtsAudio | null> {
    const { voiceName, voiceId, style } = resolveNeuralTtsParams(profile, battleMode);
    const cacheKey = `${voiceName}|${voiceId || ''}|${style}|${text}`;
    const existing = this.ttsCache.get(cacheKey);
    if (existing) {
      this.ttsCache.delete(cacheKey);
      this.ttsCache.set(cacheKey, existing);
      this.setNeuralStatus('active');
      return existing;
    }

    const persisted = await readPersistedTtsClip(cacheKey);
    if (persisted) {
      this.cachePut(cacheKey, persisted);
      this.setNeuralStatus('active');
      return persisted;
    }
    if (externalSignal?.aborted) return null;

    const nowMs = Date.now();
    if (this.neuralQuotaCooldownUntil > nowMs && timeoutOverrideMs === undefined) {
      this.setNeuralStatus('quota-limited');
      return null;
    }

    // Coalesce with an active background prewarm request for the exact same phrase
    const inflight = timeoutOverrideMs === undefined ? this.inflightPrewarm.get(cacheKey) : undefined;
    if (inflight) {
      const waitBudgetMs = battleMode ? 2200 : 12000;
      const joined = await new Promise<CachedTtsAudio | null>((resolve) => {
        if (externalSignal?.aborted) {
          resolve(null);
          return;
        }
        let settled = false;
        const finish = (val: CachedTtsAudio | null) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(waitTimer);
          externalSignal?.removeEventListener('abort', onAbort);
          resolve(val);
        };
        const onAbort = () => finish(null);
        externalSignal?.addEventListener('abort', onAbort, { once: true });
        const waitTimer = window.setTimeout(() => finish(null), waitBudgetMs);
        inflight.then(finish).catch(() => finish(null));
      });
      if (joined) return joined;
      if (externalSignal?.aborted) return null;
      if (battleMode) return null;
    }

    const bodyJson = JSON.stringify({ text, voiceName, voiceId, style });
    const rawCandidates = resolveSpeakEndpointCandidates();
    const nonCooled = rawCandidates.filter((u) => (this.failedSpeakHostUntil.get(u) ?? 0) <= nowMs);
    const activePool = nonCooled.length > 0 ? nonCooled : rawCandidates;
    const candidates =
      this.preferredSpeakUrl && activePool.includes(this.preferredSpeakUrl)
        ? [
            this.preferredSpeakUrl,
            ...activePool.filter((u) => u !== this.preferredSpeakUrl),
          ]
        : activePool;

    let sawAuthOrMissingRoute = false;
    let sawServerReachable = false;
    let sawQuotaExceeded = false;
    let nativePluginHandled = false;

    const recordSuccess = (url: string, audioBase64: string, mimeType?: string): CachedTtsAudio => {
      this.preferredSpeakUrl = url;
      setPreferredSpeakUrl(url);
      this.failedSpeakHostUntil.delete(url);
      this.neuralQuotaCooldownUntil = 0;
      this.setNeuralStatus('active');
      const entry: CachedTtsAudio = {
        audioBase64,
        mimeType: mimeType || 'audio/wav',
      };
      this.cachePut(cacheKey, entry);
      if (text.length <= 220) {
        void writePersistedTtsClip(cacheKey, entry);
      }
      return entry;
    };

    if (Capacitor.isNativePlatform()) {
      const nativeTimeoutMs = timeoutOverrideMs ?? (battleMode ? 3400 : 18000);
      for (const url of candidates) {
        if (externalSignal?.aborted) return null;
        try {
          const nativeRes = await AppUpdatePlugin.httpPost({
            url,
            body: bodyJson,
            timeoutMs: nativeTimeoutMs,
          });
          nativePluginHandled = true;
          if (externalSignal?.aborted) return null;
          let parsed: any = null;
          if (nativeRes?.data) {
            try {
              parsed = JSON.parse(nativeRes.data);
            } catch {}
          }
          if (nativeRes?.ok && parsed?.success && typeof parsed.audioBase64 === 'string' && parsed.audioBase64) {
            return recordSuccess(url, parsed.audioBase64, parsed.mimeType);
          }
          const st = Number(nativeRes?.status || 0);
          if (st === 429 || parsed?.quotaExceeded === true) {
            sawQuotaExceeded = true;
            sawServerReachable = true;
            break;
          }
          if (st === 401 || st === 403 || st === 404) {
            sawAuthOrMissingRoute = true;
            this.failedSpeakHostUntil.set(url, Date.now() + 60_000);
            if (this.preferredSpeakUrl === url) {
              this.preferredSpeakUrl = null;
              setPreferredSpeakUrl('');
            }
          } else if (st >= 400) {
            sawServerReachable = true;
          }
        } catch (nativeErr: any) {
          const nativeMsg = String(nativeErr?.message || '');
          const isUnimplemented =
            nativeErr?.code === 'UNIMPLEMENTED' ||
            nativeMsg.toLowerCase().includes('not implemented');
          if (!isUnimplemented) {
            nativePluginHandled = true;
          }
        }
      }
      if (nativePluginHandled) {
        if (sawQuotaExceeded) {
          this.neuralQuotaCooldownUntil = Date.now() + 45_000;
          this.setNeuralStatus('quota-limited');
        } else if (sawServerReachable) {
          this.setNeuralStatus('offline');
        } else {
          this.setNeuralStatus(sawAuthOrMissingRoute ? 'server-missing-route' : 'offline');
        }
        return null;
      }
    }

    const maxAttempts = battleMode ? 1 : 2;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      for (const url of candidates) {
        if (externalSignal?.aborted) return null;
        const controller = new AbortController();
        const timeoutMs = timeoutOverrideMs ?? (battleMode ? 3400 : 20000);
        const timer = window.setTimeout(() => {
          try {
            controller.abort();
          } catch {}
        }, timeoutMs);

        const abortRelay = () => {
          try {
            controller.abort();
          } catch {}
        };
        externalSignal?.addEventListener('abort', abortRelay, { once: true });

        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: bodyJson,
            signal: controller.signal,
          });
          window.clearTimeout(timer);
          externalSignal?.removeEventListener('abort', abortRelay);
          if (externalSignal?.aborted) return null;

          if (!res.ok) {
            let errBody: any = null;
            try {
              errBody = await res.json();
            } catch {}
            if (res.status === 429 || errBody?.quotaExceeded === true) {
              sawQuotaExceeded = true;
              sawServerReachable = true;
              break;
            }
            if (res.status === 401 || res.status === 403 || res.status === 404) {
              sawAuthOrMissingRoute = true;
              this.failedSpeakHostUntil.set(url, Date.now() + 60_000);
              if (this.preferredSpeakUrl === url) {
                this.preferredSpeakUrl = null;
                setPreferredSpeakUrl('');
              }
            } else if (res.status >= 400) {
              sawServerReachable = true;
            }
            continue;
          }
          const data = await res.json();
          if (data?.success && typeof data.audioBase64 === 'string' && data.audioBase64) {
            return recordSuccess(url, data.audioBase64, data.mimeType);
          }
          continue;
        } catch {
          window.clearTimeout(timer);
          externalSignal?.removeEventListener('abort', abortRelay);
          if (externalSignal?.aborted) return null;
        }
      }
      if (sawQuotaExceeded) break;
      if (attempt < maxAttempts - 1 && !externalSignal?.aborted) {
        await new Promise((r) => setTimeout(r, 300));
      }
    }
    if (sawQuotaExceeded) {
      this.neuralQuotaCooldownUntil = Date.now() + 45_000;
      this.setNeuralStatus('quota-limited');
    } else if (sawServerReachable) {
      this.setNeuralStatus('offline');
    } else {
      this.setNeuralStatus(sawAuthOrMissingRoute ? 'server-missing-route' : 'offline');
    }
    return null;
  }

  private pumpPrewarmQueue(): void {
    const MAX_CONCURRENT_PREWARMS = 2;
    while (this.activePrewarmCount < MAX_CONCURRENT_PREWARMS && this.prewarmQueue.length > 0) {
      const task = this.prewarmQueue.shift();
      if (!task) break;
      this.activePrewarmCount += 1;
      void task().finally(() => {
        this.activePrewarmCount = Math.max(0, this.activePrewarmCount - 1);
        this.pumpPrewarmQueue();
      });
    }
  }

  public async prewarmPhrase(
    text: string,
    profile: DigimonVoiceProfile,
    allowNetwork = false
  ): Promise<void> {
    const cleanSpeech = sanitizeTextForSpeech(text);
    if (!cleanSpeech) return;
    const { voiceName, voiceId, style } = resolveNeuralTtsParams(profile, true);
    const cacheKey = `${voiceName}|${voiceId || ''}|${style}|${cleanSpeech}`;
    if (this.ttsCache.has(cacheKey) || this.inflightPrewarm.has(cacheKey)) return;

    const p = new Promise<CachedTtsAudio | null>((resolve) => {
      this.prewarmQueue.push(async () => {
        try {
          let entry = await readPersistedTtsClip(cacheKey);
          if (entry) {
            this.cachePut(cacheKey, entry);
          } else if (allowNetwork) {
            entry = await this.fetchNeuralTtsAudio(cleanSpeech, profile, true, undefined, 12000);
          }
          if (entry) {
            const ctx = sound.getAudioContext();
            if (ctx && !entry.decodedBuffer) {
              try {
                const rawBytes = base64ToUint8Array(entry.audioBase64);
                entry.decodedBuffer = await ctx.decodeAudioData(new Uint8Array(rawBytes).buffer);
              } catch {}
            }
          }
          resolve(entry);
        } catch {
          resolve(null);
        }
      });
      this.pumpPrewarmQueue();
    }).finally(() => {
      this.inflightPrewarm.delete(cacheKey);
    });
    this.inflightPrewarm.set(cacheKey, p);
    await p;
  }

  private playGentleVoiceChime(profile: DigimonVoiceProfile): boolean {
    if (sound.getMuted()) return false;
    const ctx = sound.getAudioContext();
    if (!ctx || ctx.state !== 'running') {
      sound.playAlert();
      return true;
    }
    try {
      const now = ctx.currentTime;
      const baseHz = Math.max(220, Math.min(760, profile.audioFx.cueBaseHz || 440));
      const notes = [baseHz, baseHz * 1.25];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = profile.audioFx.cueWaveform || 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.085);
        gain.gain.setValueAtTime(0.08, now + idx * 0.085);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        sound.trackExternalNode(osc, gain);
        osc.start(now + idx * 0.085);
        osc.stop(now + idx * 0.085 + 0.15);
      });
      return true;
    } catch {
      sound.playAlert();
      return true;
    }
  }

  private async playDecodedWavClip(
    entry: CachedTtsAudio,
    profile: DigimonVoiceProfile,
    currentEpoch: number,
    battleMode: boolean,
    onDone: () => void
  ): Promise<boolean> {
    if (this.epoch !== currentEpoch || sound.getMuted()) return false;
    const ctx = sound.getAudioContext();
    const { rateTuning, detuneCents } = computeVocalPlaybackTuning(profile, battleMode);

    if (ctx) {
      try {
        if (ctx.state === 'suspended') {
          await resumeAudioContextWithTimeout(ctx, 450);
        }
        if (this.epoch !== currentEpoch || sound.getMuted()) return false;

        // Only play via Web Audio when the context is genuinely running;
        // otherwise fall through to HTMLAudioElement / browser TTS instead of playing silently.
        if (ctx.state === 'running') {
          let audioBuffer = entry.decodedBuffer;
          if (!audioBuffer) {
            const bytes = base64ToUint8Array(entry.audioBase64);
            const wavCopy = new Uint8Array(bytes).buffer;
            audioBuffer = await ctx.decodeAudioData(wavCopy);
            entry.decodedBuffer = audioBuffer;
          }
          if (this.epoch !== currentEpoch || sound.getMuted()) return false;

          const now = ctx.currentTime;
          const source = ctx.createBufferSource();
          source.buffer = audioBuffer;
          const { nodes, masterGain } = connectVocalFilterChain(
            ctx,
            source,
            ctx.destination,
            profile,
            rateTuning,
            detuneCents
          );
          nodes.forEach((n) => this.activeAudioNodes.add(n));
          this.activeOscillators.add(source);
          sound.trackExternalNode(source, masterGain);

          let settled = false;
          const cleanupAndFinish = () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(safetyTimer);
            this.activeTimers.delete(safetyTimer);
            this.activeOscillators.delete(source);
            nodes.forEach((n) => {
              this.activeAudioNodes.delete(n);
              try {
                n.disconnect();
              } catch {}
            });
            onDone();
          };

          const expectedMs = Math.max(800, Math.ceil((audioBuffer.duration * 1000) / rateTuning) + 1200);
          const safetyTimer = window.setTimeout(cleanupAndFinish, expectedMs);
          this.activeTimers.add(safetyTimer);

          source.addEventListener('ended', cleanupAndFinish, { once: true });
          source.start(now);
          return true;
        }
      } catch {
        // Fall through to HTMLAudioElement playback
      }
    }

    const bytes = base64ToUint8Array(entry.audioBase64);

    // HTMLAudioElement fallback (prefers pre-unlocked element so mobile/WebView autoplay succeeds)
    try {
      const blob = new Blob([new Uint8Array(bytes)], {
        type: entry.mimeType || 'audio/wav',
      });
      const objectUrl = URL.createObjectURL(blob);
      const audio = this.primedHtmlAudio || new Audio();
      audio.src = objectUrl;
      audio.playbackRate = rateTuning;
      audio.volume = Math.max(0.25, Math.min(1, profile.speech.volume));
      this.activeHtmlAudio = { audio, objectUrl };

      let settled = false;
      const cleanupAudio = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(safetyTimer);
        this.activeTimers.delete(safetyTimer);
        audio.onended = null;
        audio.onerror = null;
        if (this.activeHtmlAudio?.audio === audio) {
          this.activeHtmlAudio = null;
        }
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {}
      };

      const safetyTimer = window.setTimeout(() => {
        cleanupAudio();
        onDone();
      }, 28000);
      this.activeTimers.add(safetyTimer);

      audio.onended = () => {
        cleanupAudio();
        onDone();
      };
      audio.onerror = () => {
        cleanupAudio();
        onDone();
      };

      await audio.play();
      return true;
    } catch {
      if (this.activeHtmlAudio) {
        const leftoverUrl = this.activeHtmlAudio.objectUrl;
        this.activeHtmlAudio = null;
        if (leftoverUrl) {
          try {
            URL.revokeObjectURL(leftoverUrl);
          } catch {}
        }
      }
      return false;
    }
  }

  private speakViaBrowserTts(
    cleanSpeech: string,
    profile: DigimonVoiceProfile,
    currentEpoch: number,
    battleMode: boolean,
    onDone: () => void
  ): void {
    if (!isSpeechSynthesisSupported()) {
      if (!battleMode) {
        this.playGentleVoiceChime(profile);
      }
      onDone();
      return;
    }

    const chunks = splitSpeechChunks(cleanSpeech);
    if (chunks.length === 0) {
      onDone();
      return;
    }

    let anyChunkStarted = false;

    const runWithVoices = () => {
      if (this.epoch !== currentEpoch || sound.getMuted()) {
        onDone();
        return;
      }
      const voices = window.speechSynthesis.getVoices();
      const chosenVoice = pickBestBrowserVoice(voices, profile);

      let chunkIdx = 0;
      const speakNextChunk = () => {
        if (this.epoch !== currentEpoch || sound.getMuted()) {
          onDone();
          return;
        }
        if (chunkIdx >= chunks.length) {
          if (!anyChunkStarted && !battleMode) {
            this.playGentleVoiceChime(profile);
          }
          onDone();
          return;
        }

        const chunkText = chunks[chunkIdx];
        chunkIdx += 1;

        try {
          const utterance = new SpeechSynthesisUtterance(chunkText);
          if (chosenVoice) {
            utterance.voice = chosenVoice;
            utterance.lang = chosenVoice.lang || 'en-US';
          } else {
            utterance.lang = 'en-US';
          }
          utterance.pitch = Math.max(0.55, Math.min(1.65, profile.speech.pitch));
          utterance.rate = Math.max(0.75, Math.min(1.35, profile.speech.rate));
          utterance.volume = Math.max(0.2, Math.min(1, profile.speech.volume));

          const estWords = Math.max(2, chunkText.split(/\s+/).length);
          const safetyMs = battleMode
            ? 2400
            : Math.min(16000, Math.max(3600, Math.round((estWords / 1.8) * 1000) + 2000));
          let settled = false;

          const safetyTimer = window.setTimeout(() => {
            this.activeTimers.delete(safetyTimer);
            if (!settled) {
              settled = true;
              speakNextChunk();
            }
          }, safetyMs);
          this.activeTimers.add(safetyTimer);

          utterance.onstart = () => {
            anyChunkStarted = true;
          };

          utterance.onend = () => {
            anyChunkStarted = true;
            window.clearTimeout(safetyTimer);
            this.activeTimers.delete(safetyTimer);
            if (settled || this.epoch !== currentEpoch) return;
            settled = true;
            speakNextChunk();
          };

          utterance.onerror = () => {
            window.clearTimeout(safetyTimer);
            this.activeTimers.delete(safetyTimer);
            if (settled || this.epoch !== currentEpoch) return;
            settled = true;
            speakNextChunk();
          };

          try {
            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          } catch {}
          window.speechSynthesis.speak(utterance);
        } catch {
          if (!anyChunkStarted && !battleMode) {
            this.playGentleVoiceChime(profile);
          }
          onDone();
        }
      };

      speakNextChunk();
    };

    if (window.speechSynthesis.getVoices().length > 0) {
      runWithVoices();
      return;
    }

    let started = false;
    const waitTimer = window.setTimeout(() => {
      this.activeTimers.delete(waitTimer);
      if (!started) {
        started = true;
        runWithVoices();
      }
    }, 150);
    this.activeTimers.add(waitTimer);

    if (typeof window.speechSynthesis.addEventListener === 'function') {
      const onVoices = () => {
        window.speechSynthesis.removeEventListener('voiceschanged', onVoices);
        window.clearTimeout(waitTimer);
        this.activeTimers.delete(waitTimer);
        if (!started) {
          started = true;
          runWithVoices();
        }
      };
      window.speechSynthesis.addEventListener('voiceschanged', onVoices, { once: true });
    }
  }

  private async playNativeWavClip(
    entry: CachedTtsAudio,
    profile: DigimonVoiceProfile,
    currentEpoch: number,
    battleMode: boolean,
    onDone: () => void
  ): Promise<boolean> {
    if (!Capacitor.isNativePlatform() || this.epoch !== currentEpoch || sound.getMuted()) {
      return false;
    }
    const { rateTuning, detuneCents, pitchFactor } = computeVocalPlaybackTuning(profile, battleMode);
    const dspKey = `${profile.presetTag}|${rateTuning.toFixed(2)}|${detuneCents}|${Math.round(profile.speech.volume * 20)}`;
    let processedBase64: string | null = entry.dspNativeCache?.get(dspKey) ?? null;
    if (!processedBase64) {
      // Apply exact same Web Audio DSP chain (EQ, presence, lowpass, delay/reverb, detune, rate)
      // via OfflineAudioContext so Android native MediaPlayer matches Web App audio identically.
      const rawBytes = base64ToUint8Array(entry.audioBase64);
      processedBase64 = await Promise.race([
        renderPresetDspWavBase64(rawBytes, profile, battleMode),
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1400)),
      ]);
      if (processedBase64) {
        if (!entry.dspNativeCache) {
          entry.dspNativeCache = new Map();
        }
        entry.dspNativeCache.set(dspKey, processedBase64);
      }
    }
    if (this.epoch !== currentEpoch || sound.getMuted()) {
      return false;
    }

    try {
      const res = await AppUpdatePlugin.playAudioBase64({
        audioBase64: processedBase64 || entry.audioBase64,
        mimeType: 'audio/wav',
        rate: processedBase64 ? 1.0 : rateTuning,
        pitch: processedBase64 ? 1.0 : pitchFactor,
        volume: processedBase64 ? 1.0 : Math.max(0.45, Math.min(1, profile.speech.volume)),
      });
      if (res?.stopped || this.epoch !== currentEpoch) {
        return true;
      }
      if (res?.played) {
        onDone();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  private async speakViaNativeAndroidTts(
    cleanSpeech: string,
    profile: DigimonVoiceProfile,
    currentEpoch: number,
    battleMode: boolean,
    onDone: () => void
  ): Promise<boolean> {
    if (!Capacitor.isNativePlatform() || this.epoch !== currentEpoch || sound.getMuted()) {
      return false;
    }
    try {
      const pitch = Math.max(0.55, Math.min(1.65, profile.speech.pitch));
      const rate = Math.max(
        0.75,
        Math.min(1.35, profile.speech.rate + (battleMode ? 0.06 : 0))
      );
      const volume = Math.max(0.35, Math.min(1, profile.speech.volume));
      const voiceGender =
        profile.speech.voiceGender ||
        (profile.speech.timbrePreference === 'bright' ? 'female' : 'male');
      const res = await AppUpdatePlugin.speakNativeTts({
        text: cleanSpeech,
        pitch,
        rate,
        volume,
        voiceGender,
        presetTag: profile.presetTag,
        speciesId: profile.speciesId,
      });
      if (res?.stopped || this.epoch !== currentEpoch) {
        return true;
      }
      if (res?.played) {
        onDone();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Speaks a Digimon reply cleanly using Gemini neural speech synthesis,
   * falling back to native Android TTS or browser SpeechSynthesis if neural TTS is unreachable.
   */
  public speak(
    text: string,
    profile: DigimonVoiceProfile,
    options?: {
      onStart?: () => void;
      onEnd?: () => void;
      battleMode?: boolean;
    }
  ): void {
    this.stopSpeaking();

    if (sound.getMuted()) {
      options?.onEnd?.();
      return;
    }
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      options?.onEnd?.();
      return;
    }

    const cleanSpeech = sanitizeTextForSpeech(text);
    if (!cleanSpeech) {
      options?.onEnd?.();
      return;
    }

    unlockVoiceAudio();

    const currentEpoch = this.epoch;
    const abortController = new AbortController();
    this.activeAbortController = abortController;
    const battleMode = Boolean(options?.battleMode);

    this.setSpeaking(true);
    options?.onStart?.();

    let finished = false;
    const finishIfCurrent = () => {
      if (finished) return;
      finished = true;
      if (this.activeAbortController === abortController) {
        this.activeAbortController = null;
      }
      if (this.epoch !== currentEpoch) return;
      this.setSpeaking(false);
      options?.onEnd?.();
    };

    void (async () => {
      const ttsEntry = await this.fetchNeuralTtsAudio(
        cleanSpeech,
        profile,
        battleMode,
        abortController.signal
      );
      if (this.epoch !== currentEpoch || sound.getMuted()) {
        finishIfCurrent();
        return;
      }

      if (ttsEntry) {
        // Play through WebView Web Audio DSP chain FIRST so Native Android matches Web App voices identically
        const played = await this.playDecodedWavClip(
          ttsEntry,
          profile,
          currentEpoch,
          battleMode,
          finishIfCurrent
        );
        if (played) return;
        if (this.epoch !== currentEpoch || sound.getMuted()) {
          finishIfCurrent();
          return;
        }
        if (Capacitor.isNativePlatform()) {
          const playedNative = await this.playNativeWavClip(
            ttsEntry,
            profile,
            currentEpoch,
            battleMode,
            finishIfCurrent
          );
          if (playedNative) return;
          if (this.epoch !== currentEpoch || sound.getMuted()) {
            finishIfCurrent();
            return;
          }
        }
      }

      if (this.epoch !== currentEpoch || sound.getMuted()) {
        finishIfCurrent();
        return;
      }

      if (Capacitor.isNativePlatform()) {
        const spokeNative = await this.speakViaNativeAndroidTts(
          cleanSpeech,
          profile,
          currentEpoch,
          battleMode,
          finishIfCurrent
        );
        if (spokeNative) return;
        if (this.epoch !== currentEpoch || sound.getMuted()) {
          finishIfCurrent();
          return;
        }
      }

      // Fallback only if server neural TTS & native Android TTS were unavailable
      this.speakViaBrowserTts(cleanSpeech, profile, currentEpoch, battleMode, finishIfCurrent);
    })();
  }
}

export const digimonVoice = new DigimonVoicePlaybackController();

if (typeof window !== 'undefined') {
  try {
    window.addEventListener('digipet-master-sound-changed', (ev: Event) => {
      const detail = (ev as CustomEvent<{ muted?: boolean }>)?.detail;
      if (detail?.muted) {
        digimonVoice.stopSpeaking();
      }
    });
  } catch {}
}

// Warm browser speech voice list lazily when supported
if (isSpeechSynthesisSupported() && typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
  try {
    window.speechSynthesis.getVoices();
  } catch {}
}

export interface SpeechRecognizeCallbacks {
  onInterim?: (transcript: string) => void;
  onFinal: (transcript: string) => void;
  onError?: (friendlyReason: string, isPermissionOrUnsupported: boolean) => void;
  onEnd?: () => void;
}

export interface SpeechRecognitionHandle {
  stop: () => void;
  abort: () => void;
}

function startNativeAndroidSpeechRecognition(
  callbacks: SpeechRecognizeCallbacks
): SpeechRecognitionHandle {
  let abortedByCaller = false;
  let stopRequested = false;
  let submitOnStop = true;
  let deliveredFinal = false;
  let hadError = false;
  let ended = false;
  let lastInterim = '';
  const handles: PluginListenerHandle[] = [];

  const cleanup = () => {
    while (handles.length > 0) {
      const h = handles.pop();
      if (h) {
        void h.remove().catch(() => {});
      }
    }
  };

  const finishEnd = () => {
    if (ended) return;
    ended = true;
    cleanup();
    if (!deliveredFinal && !abortedByCaller && !hadError && lastInterim.trim()) {
      deliveredFinal = true;
      callbacks.onFinal(lastInterim.trim());
    }
    callbacks.onEnd?.();
  };

  void (async () => {
    try {
      const registered = await Promise.all([
        AppUpdatePlugin.addListener('speechInterim', (data) => {
          if (abortedByCaller || ended) return;
          const text = String(data?.transcript || '').trim();
          if (text) {
            lastInterim = text;
            callbacks.onInterim?.(text);
          }
        }),
        AppUpdatePlugin.addListener('speechFinal', (data) => {
          if (abortedByCaller || ended || deliveredFinal) return;
          const text = String(data?.transcript || '').trim();
          if (text) {
            deliveredFinal = true;
            callbacks.onFinal(text);
          }
        }),
        AppUpdatePlugin.addListener('speechError', (data) => {
          if (abortedByCaller || ended) return;
          const code = String(data?.code || 'error');
          if (code === 'aborted') {
            finishEnd();
            return;
          }
          hadError = true;
          const isPermission = Boolean(data?.isPermission);
          const msg =
            String(data?.message || '').trim() ||
            'Voice input hit a snag. Tap the mic to try again or type below.';
          callbacks.onError?.(msg, isPermission);
          finishEnd();
        }),
        AppUpdatePlugin.addListener('speechEnd', () => {
          finishEnd();
        }),
      ]);

      if (abortedByCaller || ended) {
        for (const h of registered) {
          void h.remove().catch(() => {});
        }
        return;
      }
      handles.push(...registered);

      await AppUpdatePlugin.startSpeechRecognition({ lang: 'en-US' });

      if (abortedByCaller) {
        void AppUpdatePlugin.stopSpeechRecognition({ submitPartial: false }).catch(() => {});
        finishEnd();
      } else if (stopRequested) {
        void AppUpdatePlugin.stopSpeechRecognition({ submitPartial: submitOnStop }).catch(() => {});
      }
    } catch (err) {
      if (abortedByCaller || ended) return;
      const errMsg = err instanceof Error ? err.message : String(err || '');
      const lower = errMsg.toLowerCase();
      if (lower.includes('not implemented') || lower.includes('unimplemented')) {
        cleanup();
        const webHandle = startWebSpeechRecognition(callbacks);
        if (!webHandle) {
          callbacks.onError?.(
            'Update the app APK to enable native Android microphone voice chat, or type below.',
            false
          );
          callbacks.onEnd?.();
        }
        return;
      }
      hadError = true;
      const isPerm = lower.includes('permission') || lower.includes('denied');
      callbacks.onError?.(
        isPerm
          ? 'Microphone permission was denied. Enable Microphone in App Permissions or use text chat below.'
          : 'Could not start Android voice recognition right now. Tap the mic to try again or type below.',
        isPerm
      );
      finishEnd();
    }
  })();

  return {
    stop: () => {
      if (abortedByCaller || ended) return;
      stopRequested = true;
      submitOnStop = true;
      void AppUpdatePlugin.stopSpeechRecognition({ submitPartial: true }).catch(() => {});
    },
    abort: () => {
      if (abortedByCaller) return;
      abortedByCaller = true;
      stopRequested = true;
      submitOnStop = false;
      void AppUpdatePlugin.stopSpeechRecognition({ submitPartial: false }).catch(() => {});
      finishEnd();
    },
  };
}

function startWebSpeechRecognition(
  callbacks: SpeechRecognizeCallbacks
): SpeechRecognitionHandle | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => any;
    webkitSpeechRecognition?: new () => any;
  };
  const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!RecognitionCtor) {
    return null;
  }

  const recognition = new RecognitionCtor();
  recognition.lang = 'en-US';
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finalTranscript = '';
  let lastInterim = '';
  let deliveredFinal = false;
  let ended = false;
  let abortedByCaller = false;

  const finalizeOnce = () => {
    if (deliveredFinal || abortedByCaller) return;
    const candidate = (finalTranscript || lastInterim).trim();
    if (candidate) {
      deliveredFinal = true;
      callbacks.onFinal(candidate);
    }
  };

  recognition.onresult = (event: any) => {
    let interim = '';
    let finals = '';
    for (let i = 0; i < event.results.length; i += 1) {
      const res = event.results[i];
      const text = res?.[0]?.transcript || '';
      if (res.isFinal) {
        finals += text + ' ';
      } else {
        interim += text + ' ';
      }
    }
    if (finals.trim()) {
      finalTranscript = finals.trim();
    }
    if (interim.trim()) {
      lastInterim = interim.trim();
      callbacks.onInterim?.(lastInterim);
    } else if (finalTranscript) {
      callbacks.onInterim?.(finalTranscript);
    }
  };

  recognition.onerror = (event: any) => {
    const code = String(event?.error || '');
    if (abortedByCaller || code === 'aborted') return;

    let msg = 'Voice input hit a snag. Try again or type your message below.';
    let hardBlock = false;
    if (code === 'not-allowed') {
      msg = 'Microphone permission was denied. Enable mic access or use text chat below.';
      hardBlock = true;
    } else if (code === 'service-not-allowed') {
      msg = 'Speech recognition service is unavailable in this browser. Try tapping again or type below.';
      hardBlock = true;
    } else if (code === 'audio-capture') {
      msg = 'No microphone detected on this device. You can use text chat below.';
      hardBlock = true;
    } else if (code === 'no-speech') {
      msg = "Didn't catch any speech — tap the mic and speak closer, or type below.";
    } else if (code === 'network') {
      msg = 'Speech recognition network error. Text chat is still available below.';
    }
    callbacks.onError?.(msg, hardBlock);
  };

  recognition.onend = () => {
    if (ended) return;
    ended = true;
    finalizeOnce();
    callbacks.onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    callbacks.onError?.(
      'Could not start microphone listening right now. Try again or use text chat.',
      false
    );
    callbacks.onEnd?.();
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {}
    },
    abort: () => {
      abortedByCaller = true;
      try {
        recognition.abort();
      } catch {}
    },
  };
}

export function startVoiceRecognition(
  callbacks: SpeechRecognizeCallbacks
): SpeechRecognitionHandle | null {
  if (typeof window === 'undefined') {
    callbacks.onError?.('Speech recognition unavailable.', true);
    callbacks.onEnd?.();
    return null;
  }

  if (Capacitor.isNativePlatform()) {
    return startNativeAndroidSpeechRecognition(callbacks);
  }

  if (!isSpeechRecognitionSupported()) {
    callbacks.onError?.(
      'Voice recognition is not supported on this browser. You can still type below or listen to replies!',
      true
    );
    callbacks.onEnd?.();
    return null;
  }

  const webHandle = startWebSpeechRecognition(callbacks);
  if (!webHandle) {
    callbacks.onError?.('Speech recognition unavailable.', true);
    callbacks.onEnd?.();
    return null;
  }
  return webHandle;
}
