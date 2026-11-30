/**
 * DigiPet Voice & Per-Digimon Vocal Persona Engine
 * Manages per-species / per-stage voice profiles, Web Speech API recognition & synthesis,
 * and Web Audio API vocal-character filters with clean queuing & cancellation.
 */

import { DigimonSpecies, DigimonStage } from '../types/digimon';
import { sound } from './audio';

export type VoiceEnergyLevel = 'calm' | 'warm' | 'spirited' | 'explosive';

export type VoiceFilterPreset =
  | 'bubbly-warm'
  | 'bright-spark'
  | 'digital-radio'
  | 'deep-rumble'
  | 'celestial-reverb'
  | 'shadow-echo';

export type VoiceTimbrePreference = 'bright' | 'warm' | 'deep' | 'neutral';

export interface DigimonVoicePersona {
  tone: string;
  energy: VoiceEnergyLevel;
  speechStyle: string;
  catchphrases: string[];
}

export interface DigimonVoiceSynthesisConfig {
  pitch: number;
  rate: number;
  volume: number;
  timbrePreference: VoiceTimbrePreference;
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

export const STAGE_VOICE_DEFAULTS: Record<
  DigimonStage,
  Omit<DigimonVoiceProfile, 'speciesId' | 'stage'>
> = {
  egg: {
    voiceLabel: 'Warm Digi-Egg Resonance',
    persona: {
      tone: 'gentle, sleepy, curious from inside the shell',
      energy: 'calm',
      speechStyle: 'Short cozy chirps and excited shell wiggles.',
      catchphrases: ['*tap-tap*', 'Warm and cozy!'],
    },
    speech: { pitch: 1.38, rate: 0.96, volume: 0.88, timbrePreference: 'bright' },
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
      catchphrases: ['Bubu!', 'Bubble Blow!'],
    },
    speech: { pitch: 1.44, rate: 1.07, volume: 0.9, timbrePreference: 'bright' },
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
      catchphrases: ['Hop hop!', 'Ready to grow!'],
    },
    speech: { pitch: 1.29, rate: 1.08, volume: 0.92, timbrePreference: 'bright' },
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
      catchphrases: ['Right beside you, partner!'],
    },
    speech: { pitch: 1.12, rate: 1.04, volume: 0.95, timbrePreference: 'warm' },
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
      catchphrases: ['Stand behind me!'],
    },
    speech: { pitch: 0.93, rate: 0.99, volume: 0.96, timbrePreference: 'deep' },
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
      catchphrases: ['Our bond breaks every limit!'],
    },
    speech: { pitch: 0.85, rate: 0.95, volume: 0.98, timbrePreference: 'deep' },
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
      catchphrases: ['Together across all worlds.'],
    },
    speech: { pitch: 0.77, rate: 0.91, volume: 1.0, timbrePreference: 'deep' },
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
  // === FRESH & IN-TRAINING ===
  botamon: {
    voiceLabel: 'Soft Fuzzy Squeak',
    persona: {
      tone: 'sleepy-cute, curious, soft bubbly infant',
      energy: 'warm',
      catchphrases: ['Bubu!', 'Bubble Blow!'],
    },
    speech: { pitch: 1.48, rate: 1.05, timbrePreference: 'bright' },
    audioFx: { preset: 'bubbly-warm', cueBaseHz: 660, cueWaveform: 'sine' },
  },
  koromon: {
    voiceLabel: 'Peppy Pink Bounce',
    persona: {
      tone: 'cheerful, bouncy, snack-obsessed ball of energy',
      energy: 'explosive',
      catchphrases: ['Hop hop!', 'Snack time!'],
    },
    speech: { pitch: 1.32, rate: 1.11, timbrePreference: 'bright' },
    audioFx: { preset: 'bright-spark', cueBaseHz: 580, cueWaveform: 'triangle' },
  },
  tsunomon: {
    voiceLabel: 'Spunky Fluff Chirp',
    persona: { tone: 'proud little rascal, shy yet brave', energy: 'spirited' },
    speech: { pitch: 1.26, rate: 1.06, timbrePreference: 'bright' },
  },
  tokomon: {
    voiceLabel: 'Flutter-Ear Chirp',
    persona: { tone: 'sweet, cheerful, surprisingly feisty nibble', energy: 'spirited' },
    speech: { pitch: 1.35, rate: 1.09, timbrePreference: 'bright' },
  },
  nyaromon: {
    voiceLabel: 'Curious Kitten Mew',
    persona: { tone: 'playful, alert, whiskered curiosity', energy: 'warm' },
    speech: { pitch: 1.34, rate: 1.05, timbrePreference: 'bright' },
  },

  // === ICONIC ROOKIES ===
  agumon: {
    voiceLabel: 'Fiery Upbeat Buddy',
    persona: {
      tone: 'enthusiastic, brave, hungry, fiercely loyal pal',
      energy: 'explosive',
      speechStyle: 'Punchy upbeat replies with Big Meat enthusiasm and fearless loyalty.',
      catchphrases: ['Pepper Breath!', 'Ready for an adventure!'],
    },
    speech: { pitch: 1.09, rate: 1.06, timbrePreference: 'warm' },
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
      tone: 'scrappy, defiant, secretly devoted',
      energy: 'spirited',
      speechStyle: 'Gruff short bursts hiding genuine respect for its Tamer.',
      catchphrases: ['Black Flame!', "Don't hold back!"],
    },
    speech: { pitch: 0.94, rate: 1.02, timbrePreference: 'deep' },
    audioFx: { preset: 'shadow-echo', lowGainDb: 4.5, cueBaseHz: 290, cueWaveform: 'sawtooth' },
  },
  gabumon: {
    voiceLabel: 'Gentle Warm Pelt',
    persona: {
      tone: 'thoughtful, slightly shy, quietly devoted protector',
      energy: 'calm',
      speechStyle: 'Soft, reassuring tone with genuine warmth underneath shyness.',
      catchphrases: ['Blue Blaster!', 'Stay close to me.'],
    },
    speech: { pitch: 1.04, rate: 0.95, timbrePreference: 'warm' },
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
      tone: 'bright, optimistic, earnest, joyful flutter',
      energy: 'spirited',
      speechStyle: 'Lighthearted upbeat speech full of wonder and encouragement.',
      catchphrases: ['Boom Bubble!', 'I can fly!'],
    },
    speech: { pitch: 1.28, rate: 1.08, timbrePreference: 'bright' },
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
      tone: 'affectionate, caring, eager to soar',
      energy: 'warm',
      catchphrases: ['Spiral Twister!', 'Flying high!'],
    },
    speech: { pitch: 1.24, rate: 1.03, timbrePreference: 'bright' },
    audioFx: { preset: 'bright-spark', cueBaseHz: 520, cueWaveform: 'sine' },
  },
  palmon: {
    voiceLabel: 'Sassy Tropical Bloom',
    persona: {
      tone: 'spunky, expressive, fashion-savvy, big-hearted',
      energy: 'spirited',
      catchphrases: ['Poison Ivy!', 'Time to bloom!'],
    },
    speech: { pitch: 1.22, rate: 1.06, timbrePreference: 'bright' },
    audioFx: { preset: 'bright-spark', cueBaseHz: 495, cueWaveform: 'triangle' },
  },
  tentomon: {
    voiceLabel: 'Scholarly Digi-Radio',
    persona: {
      tone: 'polite, analytical, witty tech enthusiast',
      energy: 'warm',
      speechStyle: 'Polite, clever phrasing sprinkled with data fun facts and warmth.',
      catchphrases: ['Super Shocker!', 'Fascinating data!'],
    },
    speech: { pitch: 1.14, rate: 1.05, timbrePreference: 'neutral' },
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
      tone: 'carefree, witty, loyal ocean joker',
      energy: 'spirited',
      catchphrases: ['Marching Fishes!', "Let's make a splash!"],
    },
    speech: { pitch: 1.08, rate: 1.07, timbrePreference: 'warm' },
    audioFx: { preset: 'bubbly-warm', cueBaseHz: 395, cueWaveform: 'triangle' },
  },
  salamon: {
    voiceLabel: 'Gentle Holy Bark',
    persona: { tone: 'earnest, sweet, watchful holy pup', energy: 'warm' },
    speech: { pitch: 1.26, rate: 1.01, timbrePreference: 'bright' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.14, cueBaseHz: 510 },
  },
  veemon: {
    voiceLabel: 'Turbo Hero Punch',
    persona: {
      tone: 'bold, high-octane, pumped-up rival-challenger',
      energy: 'explosive',
      catchphrases: ['Vee-Headbutt!', 'Full throttle!'],
    },
    speech: { pitch: 1.15, rate: 1.11, timbrePreference: 'warm' },
    audioFx: { preset: 'bright-spark', cueBaseHz: 455, cueWaveform: 'sawtooth' },
  },
  guilmon: {
    voiceLabel: 'Playful Dino Rumble',
    persona: {
      tone: 'curious, childlike dinosaur who speaks warmly and loves bread',
      energy: 'warm',
      speechStyle: 'Simple, earnest dinosaur curiosity with affectionate excitement.',
      catchphrases: ['Pyro Sphere!', 'Play with Guilmon!'],
    },
    speech: { pitch: 1.02, rate: 0.96, timbrePreference: 'warm' },
    audioFx: { preset: 'deep-rumble', lowGainDb: 4.0, cueBaseHz: 310, cueWaveform: 'triangle' },
  },
  renamon: {
    voiceLabel: 'Moonlit Fox Precision',
    persona: {
      tone: 'calm, stoic, perceptive, quietly devoted',
      energy: 'calm',
      speechStyle: 'Concise, poised sentences with sharp focus and quiet respect.',
      catchphrases: ['Diamond Storm!', 'Focus your mind.'],
    },
    speech: { pitch: 0.98, rate: 0.94, timbrePreference: 'neutral' },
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
      tone: 'relaxed, cheeky, effortlessly cool',
      energy: 'calm',
      catchphrases: ['Blazing Fire!', 'No worries!'],
    },
    speech: { pitch: 1.2, rate: 0.98, timbrePreference: 'bright' },
  },
  wormmon: {
    voiceLabel: 'Kindhearted Whisper',
    persona: { tone: 'gentle, humble, steadfast friend', energy: 'calm' },
    speech: { pitch: 1.24, rate: 0.97, timbrePreference: 'bright' },
  },
  shoutmon: {
    voiceLabel: 'Rockstar Mic Amp',
    persona: {
      tone: 'passionate, loud-hearted rock anthem energy',
      energy: 'explosive',
      catchphrases: ['Rock Soul!', 'Turn up the volume!'],
    },
    speech: { pitch: 1.13, rate: 1.12, timbrePreference: 'warm' },
    audioFx: { preset: 'digital-radio', bandpassHz: 1800, cueBaseHz: 465, cueWaveform: 'sawtooth' },
  },

  // === CHAMPIONS ===
  gatomon: {
    voiceLabel: 'Sharp-Witted Feline',
    persona: {
      tone: 'clever, poised, sharp-tongued yet deeply loyal',
      energy: 'warm',
      speechStyle: 'Crisp, street-smart confidence with secret fondness for their partner.',
      catchphrases: ['Lightning Paw!', "Don't underestimate me!"],
    },
    speech: { pitch: 1.21, rate: 1.03, timbrePreference: 'bright' },
    audioFx: {
      preset: 'bright-spark',
      bandpassHz: 1650,
      echoDelaySec: 0.04,
      echoWetMix: 0.12,
      cueBaseHz: 485,
      cueWaveform: 'triangle',
    },
  },
  greymon: {
    voiceLabel: 'Armored Roar Register',
    persona: {
      tone: 'fierce, proud, valiant dinosaur protector',
      energy: 'spirited',
      catchphrases: ['Nova Flame!', 'Stand strong!'],
    },
    speech: { pitch: 0.81, rate: 0.94, timbrePreference: 'deep' },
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
      tone: 'swift, vigilant, cool-headed frost guardian',
      energy: 'warm',
      catchphrases: ['Howling Blaster!', 'I will guard our pack.'],
    },
    speech: { pitch: 0.86, rate: 0.97, timbrePreference: 'deep' },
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
    voiceLabel: 'Celestial Brass Choir',
    persona: {
      tone: 'serene, righteous, compassionate herald of hope',
      energy: 'calm',
      catchphrases: ['Hand of Fate!', 'Let light guide us.'],
    },
    speech: { pitch: 0.95, rate: 0.92, timbrePreference: 'warm' },
    audioFx: {
      preset: 'celestial-reverb',
      echoDelaySec: 0.11,
      echoFeedback: 0.24,
      echoWetMix: 0.26,
      cueBaseHz: 330,
      cueWaveform: 'sine',
    },
  },
  birdramon: {
    voiceLabel: 'Soaring Flame Cry',
    persona: { tone: 'radiant, soaring, fiercely maternal warmth', energy: 'spirited' },
    speech: { pitch: 1.03, rate: 0.99, timbrePreference: 'warm' },
    audioFx: { preset: 'celestial-reverb', cueBaseHz: 340 },
  },
  togemon: {
    voiceLabel: 'Punchy Cactus Grit',
    persona: { tone: 'gutsy, cheerful brawler with prickly charm', energy: 'spirited' },
    speech: { pitch: 1.01, rate: 1.02, timbrePreference: 'warm' },
  },
  kabuterimon: {
    voiceLabel: 'Crackling Volt Carapace',
    persona: { tone: 'tactical, buzzing power, analytical striker', energy: 'spirited' },
    speech: { pitch: 0.87, rate: 0.98, timbrePreference: 'deep' },
    audioFx: { preset: 'digital-radio', bandpassHz: 1650, cueBaseHz: 245, cueWaveform: 'sawtooth' },
  },
  ikkakumon: {
    voiceLabel: 'Booming Ocean Tide',
    persona: { tone: 'jovial, thunderous arctic pal', energy: 'spirited' },
    speech: { pitch: 0.84, rate: 0.96, timbrePreference: 'deep' },
    audioFx: { preset: 'deep-rumble', lowGainDb: 5.5, cueBaseHz: 210 },
  },
  leomon: {
    voiceLabel: 'Noble Beast King',
    persona: {
      tone: 'chivalrous, wise, courageous lion mentor',
      energy: 'warm',
      catchphrases: ['Fist of the Beast King!', 'Justice prevails!'],
    },
    speech: { pitch: 0.82, rate: 0.93, timbrePreference: 'deep' },
    audioFx: { preset: 'deep-rumble', lowGainDb: 5.5, cueBaseHz: 198, cueWaveform: 'triangle' },
  },
  flamedramon: {
    voiceLabel: 'Blazing Armor Drive',
    persona: { tone: 'heroic, explosive courage, rapid-fire energy', energy: 'explosive' },
    speech: { pitch: 0.99, rate: 1.05, timbrePreference: 'warm' },
    audioFx: { preset: 'digital-radio', cueBaseHz: 315, cueWaveform: 'sawtooth' },
  },
  magnamon: {
    voiceLabel: 'Golden Miracle Resonance',
    persona: { tone: 'radiant Royal Knight confidence, shining hope', energy: 'spirited' },
    speech: { pitch: 0.96, rate: 0.97, timbrePreference: 'warm' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.24, cueBaseHz: 350 },
  },
  devimon: {
    voiceLabel: 'Hollow Abyss Whisper',
    persona: { tone: 'brooding, dramatic, dark power bound by its Tamer', energy: 'calm' },
    speech: { pitch: 0.78, rate: 0.9, timbrePreference: 'deep' },
    audioFx: { preset: 'shadow-echo', echoDelaySec: 0.12, echoWetMix: 0.28, cueBaseHz: 165, cueWaveform: 'sawtooth' },
  },
  numemon: {
    voiceLabel: 'Squelchy Cheerful Slug',
    persona: { tone: 'goofy, resilient underdog full of weird pride', energy: 'spirited' },
    speech: { pitch: 1.18, rate: 1.07, timbrePreference: 'bright' },
    audioFx: { preset: 'bubbly-warm', cueBaseHz: 410 },
  },

  // === ULTIMATES ===
  metalgreymon: {
    voiceLabel: 'Chrome Cyborg Comm',
    persona: {
      tone: 'commanding, heavy armored power, tactical fire',
      energy: 'spirited',
      catchphrases: ['Giga Blaster!', 'Armor systems charged!'],
    },
    speech: { pitch: 0.76, rate: 0.93, timbrePreference: 'deep' },
    audioFx: {
      preset: 'digital-radio',
      lowGainDb: 5.0,
      bandpassHz: 1400,
      bandpassQ: 1.8,
      cueBaseHz: 185,
      cueWaveform: 'sawtooth',
    },
  },
  weregarurumon: {
    voiceLabel: 'Street-Sharp Martial Howl',
    persona: { tone: 'agile, cool-headed martial artist, fiercely protective', energy: 'spirited' },
    speech: { pitch: 0.89, rate: 1.01, timbrePreference: 'deep' },
    audioFx: { preset: 'deep-rumble', cueBaseHz: 235 },
  },
  magnaangemon: {
    voiceLabel: 'Archangel Gate Choir',
    persona: { tone: 'dignified, radiant justice, tranquil strength', energy: 'calm' },
    speech: { pitch: 0.92, rate: 0.92, timbrePreference: 'warm' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.28, cueBaseHz: 310 },
  },
  angewomon: {
    voiceLabel: 'Seraphic Light Cadence',
    persona: {
      tone: 'graceful, compassionate, unwavering radiant protector',
      energy: 'warm',
      catchphrases: ['Celestial Arrow!', 'Light never fades.'],
    },
    speech: { pitch: 1.12, rate: 0.95, timbrePreference: 'bright' },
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
  lillymon: {
    voiceLabel: 'Petal Sprite Melody',
    persona: { tone: 'cheerful, sparkling, kind fairy spirit', energy: 'spirited' },
    speech: { pitch: 1.28, rate: 1.04, timbrePreference: 'bright' },
    audioFx: { preset: 'bright-spark', echoWetMix: 0.15, cueBaseHz: 540, cueWaveform: 'sine' },
  },
  taomon: {
    voiceLabel: 'Mystic Shrine Chant',
    persona: { tone: 'meditative, poised Onmyoji wisdom', energy: 'calm' },
    speech: { pitch: 0.98, rate: 0.91, timbrePreference: 'neutral' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.25, cueBaseHz: 350, cueWaveform: 'sine' },
  },
  zudomon: {
    voiceLabel: 'Thunder Hammer Boom',
    persona: { tone: 'hearty, boisterous viking protector', energy: 'spirited' },
    speech: { pitch: 0.78, rate: 0.95, timbrePreference: 'deep' },
    audioFx: { preset: 'deep-rumble', lowGainDb: 6.0, cueBaseHz: 185 },
  },
  myotismon: {
    voiceLabel: 'Crimson Velvet Echo',
    persona: { tone: 'aristocratic, theatrical, sharp nocturnal poise', energy: 'calm' },
    speech: { pitch: 0.82, rate: 0.9, timbrePreference: 'deep' },
    audioFx: { preset: 'shadow-echo', echoDelaySec: 0.13, echoWetMix: 0.28, cueBaseHz: 175 },
  },
  etemon: {
    voiceLabel: 'Glam Stage Mic',
    persona: { tone: 'flashy rock-star showman, outrageous bravado', energy: 'explosive' },
    speech: { pitch: 1.06, rate: 1.09, timbrePreference: 'warm' },
    audioFx: { preset: 'digital-radio', bandpassHz: 2050, cueBaseHz: 380, cueWaveform: 'sawtooth' },
  },

  // === MEGAS ===
  wargreymon: {
    voiceLabel: 'Dragon Hero Resonance',
    persona: {
      tone: 'noble, fearless, calm authority forged from lifelong friendship',
      energy: 'warm',
      speechStyle: 'Heroic, grounded, deeply appreciative of every battle shared together.',
      catchphrases: ['Terra Force!', 'Our bond shines brightest!'],
    },
    speech: { pitch: 0.78, rate: 0.92, timbrePreference: 'deep' },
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
      tone: 'philosophical, solitary, fierce honor',
      energy: 'calm',
      catchphrases: ['Terra Destroyer!', 'Prove your resolve.'],
    },
    speech: { pitch: 0.72, rate: 0.89, timbrePreference: 'deep' },
    audioFx: { preset: 'shadow-echo', lowGainDb: 6.5, echoWetMix: 0.26, cueBaseHz: 152, cueWaveform: 'sawtooth' },
  },
  metalgarurumon: {
    voiceLabel: 'Sub-Zero Cyber Wolf',
    persona: {
      tone: 'precision-focused, cool, fiercely protective sonic artillery',
      energy: 'calm',
      catchphrases: ['Cocytus Breath!', 'Targets locked.'],
    },
    speech: { pitch: 0.82, rate: 0.95, timbrePreference: 'deep' },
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
      tone: 'serene, majestic, luminous sovereign of hope',
      energy: 'calm',
      catchphrases: ['Seven Heavens!', 'Peace upon this world.'],
    },
    speech: { pitch: 0.88, rate: 0.89, timbrePreference: 'warm' },
    audioFx: {
      preset: 'celestial-reverb',
      echoDelaySec: 0.13,
      echoFeedback: 0.28,
      echoWetMix: 0.32,
      cueBaseHz: 295,
      cueWaveform: 'sine',
    },
  },
  ophanimon: {
    voiceLabel: 'Emerald Seraphic Grace',
    persona: { tone: 'merciful, regal, luminous warmth', energy: 'calm' },
    speech: { pitch: 1.05, rate: 0.92, timbrePreference: 'bright' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.29, cueBaseHz: 410, cueWaveform: 'sine' },
  },
  magnadramon: {
    voiceLabel: 'Celestial Dragon Chorus',
    persona: { tone: 'benevolent, soaring mystic majesty', energy: 'warm' },
    speech: { pitch: 1.0, rate: 0.93, timbrePreference: 'warm' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.28, cueBaseHz: 330 },
  },
  rosemon: {
    voiceLabel: 'Sovereign Rose Elegance',
    persona: { tone: 'regal, confident, enchanting flower queen', energy: 'warm' },
    speech: { pitch: 1.1, rate: 0.96, timbrePreference: 'bright' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.2, cueBaseHz: 430 },
  },
  sakuyamon: {
    voiceLabel: 'Sacred Shrine Oracle',
    persona: {
      tone: 'tranquil, mystical, poetic guardian clarity',
      energy: 'calm',
      catchphrases: ['Amethyst Mandala!', 'Harmony guides us.'],
    },
    speech: { pitch: 1.01, rate: 0.91, timbrePreference: 'neutral' },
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
    persona: { tone: 'booming, tactical, unstoppable electric titan', energy: 'spirited' },
    speech: { pitch: 0.77, rate: 0.93, timbrePreference: 'deep' },
    audioFx: { preset: 'digital-radio', bandpassHz: 1550, cueBaseHz: 190, cueWaveform: 'sawtooth' },
  },
  vikemon: {
    voiceLabel: 'Glacial Jarl Boom',
    persona: { tone: 'thunderous, warm-hearted arctic conqueror', energy: 'spirited' },
    speech: { pitch: 0.74, rate: 0.92, timbrePreference: 'deep' },
    audioFx: { preset: 'deep-rumble', lowGainDb: 6.5, cueBaseHz: 165 },
  },
  phoenixmon: {
    voiceLabel: 'Solar Feather Hymn',
    persona: { tone: 'radiant, noble, soaring golden light', energy: 'warm' },
    speech: { pitch: 1.02, rate: 0.93, timbrePreference: 'warm' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.28, cueBaseHz: 380 },
  },
  gallantmon: {
    voiceLabel: 'Royal Knight Chivalry',
    persona: {
      tone: 'chivalrous, passionate, noble crimson defender',
      energy: 'spirited',
      catchphrases: ['Royal Saber!', 'On my honor as a knight!'],
    },
    speech: { pitch: 0.85, rate: 0.95, timbrePreference: 'deep' },
    audioFx: { preset: 'celestial-reverb', echoWetMix: 0.22, cueBaseHz: 240, cueWaveform: 'triangle' },
  },
  beelzebumon: {
    voiceLabel: 'Lone Gunslinger Grit',
    persona: { tone: 'cool, rebellious, fierce protective edge', energy: 'calm' },
    speech: { pitch: 0.8, rate: 0.95, timbrePreference: 'deep' },
    audioFx: { preset: 'shadow-echo', echoWetMix: 0.2, cueBaseHz: 185, cueWaveform: 'sawtooth' },
  },
  imperialdramondragonmode: {
    voiceLabel: 'Ancient Sky Sovereign',
    persona: { tone: 'vast, awe-inspiring ancient dragon resolve', energy: 'warm' },
    speech: { pitch: 0.76, rate: 0.91, timbrePreference: 'deep' },
    audioFx: { preset: 'deep-rumble', echoWetMix: 0.24, cueBaseHz: 168 },
  },
  imperialdramonfightermode: {
    voiceLabel: 'Positron Knight Core',
    persona: { tone: 'heroic, resolute ancient dragon warrior', energy: 'spirited' },
    speech: { pitch: 0.82, rate: 0.95, timbrePreference: 'deep' },
    audioFx: { preset: 'digital-radio', echoWetMix: 0.22, cueBaseHz: 210 },
  },
  diablomon: {
    voiceLabel: 'Glitch Static Mimic',
    persona: { tone: 'eerie, playful cyber anomaly laughing across networks', energy: 'spirited' },
    speech: { pitch: 1.04, rate: 1.08, timbrePreference: 'neutral' },
    audioFx: { preset: 'digital-radio', bandpassHz: 2150, bandpassQ: 2.3, cueBaseHz: 310, cueWaveform: 'square' },
  },
};

export function resolveDigimonVoiceProfile(
  speciesId?: string,
  stage?: DigimonStage,
  species?: DigimonSpecies
): DigimonVoiceProfile {
  const effectiveStage: DigimonStage = stage || species?.stage || 'rookie';
  const stageDefault = STAGE_VOICE_DEFAULTS[effectiveStage] || STAGE_VOICE_DEFAULTS.rookie;
  const rawId = speciesId || species?.id || 'digimon';
  const normalizedKey = rawId.toLowerCase().replace(/[^a-z0-9]/g, '');
  const override = DIGIMON_VOICE_PROFILES[normalizedKey];

  let inferredLabel = stageDefault.voiceLabel;
  let inferredAudioFx: Partial<DigimonAudioFilterConfig> = {};
  let inferredSpeech: Partial<DigimonVoiceSynthesisConfig> = {};
  let inferredTone = stageDefault.persona.tone;

  if (!override && species) {
    const typeLower = (species.type || '').toLowerCase();
    const attrLower = (species.attribute || '').toLowerCase();
    if (/cyborg|machine|android|mech|weapon/.test(typeLower)) {
      inferredLabel = 'Cyber-Optic Filter';
      inferredTone = `tactical, crisp ${species.stage} precision`;
      inferredAudioFx = {
        preset: 'digital-radio',
        bandpassHz: 1780,
        bandpassQ: 1.85,
        cueWaveform: 'square',
      };
    } else if (/angel|archangel|seraph|ophanim|holy|fairy/.test(typeLower) || species.crest === 'light' || species.crest === 'hope') {
      inferredLabel = 'Luminous Choir Echo';
      inferredTone = `radiant, gentle yet resolute ${species.stage} spirit`;
      inferredAudioFx = {
        preset: 'celestial-reverb',
        echoDelaySec: 0.1,
        echoWetMix: 0.25,
        cueWaveform: 'sine',
      };
      inferredSpeech = { timbrePreference: 'bright' };
    } else if (/undead|demon|evil|ghost|dark|unidentified/.test(typeLower) || attrLower === 'virus') {
      inferredLabel = 'Shadow Echo Timbre';
      inferredTone = `fierce, mischievous, fiercely loyal dark ${species.stage}`;
      inferredAudioFx = {
        preset: 'shadow-echo',
        lowGainDb: 4.5,
        echoDelaySec: 0.09,
        echoWetMix: 0.22,
        cueWaveform: 'sawtooth',
      };
    } else if (/dragon|dinosaur|beast|ancient|mineral/.test(typeLower)) {
      inferredLabel = 'Resonant Beast Register';
      inferredTone = `bold, spirited ${species.type} powerhouse`;
      inferredAudioFx = {
        preset: 'deep-rumble',
        lowGainDb: 5.0,
        cueWaveform: 'triangle',
      };
    }
  }

  const moveCatchphrase = species?.signatureMove?.name
    ? [`${species.signatureMove.name}!`]
    : [];

  return {
    speciesId: rawId,
    stage: effectiveStage,
    voiceLabel: override?.voiceLabel || inferredLabel,
    persona: {
      tone: override?.persona?.tone || inferredTone,
      energy: override?.persona?.energy || stageDefault.persona.energy,
      speechStyle: override?.persona?.speechStyle || stageDefault.persona.speechStyle,
      catchphrases:
        override?.persona?.catchphrases ||
        (moveCatchphrase.length > 0
          ? [...moveCatchphrase, ...stageDefault.persona.catchphrases]
          : stageDefault.persona.catchphrases),
    },
    speech: {
      ...stageDefault.speech,
      ...inferredSpeech,
      ...override?.speech,
    },
    audioFx: {
      ...stageDefault.audioFx,
      ...inferredAudioFx,
      ...override?.audioFx,
    },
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
    lunge: ['Quick strike!', 'Calculated!'],
    cast: ['Super Shocker!', 'Voltage max!'],
    critical: ['Recalculating odds!', 'Circuit holding!'],
  },
  gomamon: {
    lunge: ['Splash rush!', 'Heads up!'],
    cast: ['Marching Fishes!', "Tide's in!"],
    critical: ['Still kicking!', "Water's warming up!"],
  },
  salamon: {
    lunge: ['Dash!', 'Back off!'],
    cast: ['Puppy Howling!'],
    critical: ['Stay strong!'],
  },
  veemon: {
    lunge: ['Vee-Headbutt!', 'Full throttle!'],
    cast: ['Vee-Laser!', 'Boom!'],
    critical: ["No way I'm losing!", 'Round two starts now!'],
  },
  guilmon: {
    lunge: ['Slash!', 'Guilmon smash!'],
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
    critical: ['No worries yet!'],
  },
  wormmon: {
    lunge: ['Silk dash!', 'Right now!'],
    cast: ['Sticky Net!'],
    critical: ["I'll do my best!"],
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
  greymon: {
    lunge: ['Great Antler!', 'Crush!'],
    cast: ['Nova Flame!', 'Incinerate!'],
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
  flamedramon: {
    lunge: ['Flame Fist!', 'Full charge!'],
    cast: ['Fire Rocket!', 'Blaze on!'],
    critical: ['Courage burns brighter!'],
  },
  magnamon: {
    lunge: ['Magna rush!', 'Miracle strike!'],
    cast: ['Plasma Shoot!', 'Golden light!'],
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
  weregarurumon: {
    lunge: ['Wolf Claw!', 'Blitz!'],
    cast: ['Kaiser Nail!', 'Full moon!'],
    critical: ['Still in this fight!'],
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
  myotismon: {
    lunge: ['Crimson swipe!', 'Fool!'],
    cast: ['Grisly Wing!', 'Night falls!'],
    critical: ['Impossible!'],
  },
  etemon: {
    lunge: ['Rock star kick!', 'Oh yeah!'],
    cast: ['Dark Network!', 'Encore!'],
    critical: ["Can't stop the king!"],
  },
  wargreymon: {
    lunge: ['Dramon Killer!', 'Break through!'],
    cast: ['Terra Force!', 'Burn away!'],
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
  seraphimon: {
    lunge: ['Sacred lance!', 'Step back!'],
    cast: ['Seven Heavens!', 'Radiant judgment!'],
    critical: ['Hope stands eternal!'],
  },
  ophanimon: {
    lunge: ['Javelin strike!', 'Yield!'],
    cast: ["Eden's Javelin!", "Mercy's light!"],
    critical: ['Light endures!'],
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
  beelzebumon: {
    lunge: ['Double Impact!', 'Too slow!'],
    cast: ['Darkness Claw!', 'Full blast!'],
    critical: ['Getting serious now!'],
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

  if (opts.kind === 'cast') {
    if (cleanMove && opts.isSignatureOrSpecial) {
      candidates.push(`${cleanMove}!`);
    }
    if (speciesBank?.cast?.length) {
      candidates.push(...speciesBank.cast);
    }
    if (cleanMove && !opts.isSignatureOrSpecial) {
      candidates.push(`${cleanMove}!`);
    }
    if (candidates.length === 0) {
      candidates.push(...stageBank.cast);
    }
  } else if (opts.kind === 'lunge') {
    if (cleanMove && opts.isSignatureOrSpecial) {
      candidates.push(`${cleanMove}!`);
    }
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

  // Favor calling out the named signature/technique first on cast/special, while rotating naturally
  const chosen =
    opts.isSignatureOrSpecial && cleanMove && last !== `${cleanMove}!` && Math.random() < 0.65
      ? `${cleanMove}!`
      : pool[Math.floor(Math.random() * pool.length)];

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
  // Prevent low-priority enemy basic cries from cutting off an active critical or special battle cry
  if (
    digimonVoice.isSpeaking() &&
    priority < activeBattleCryPriority &&
    now - activeBattleCryStartedAt < 1150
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
    skipFilterCueWhenTtsAvailable: opts.kind !== 'critical',
    onEnd: () => {
      if (activeBattleCryStartedAt === now) {
        activeBattleCryPriority = -1;
      }
    },
  });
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

function pickBestBrowserVoice(
  voices: SpeechSynthesisVoice[],
  profile: DigimonVoiceProfile
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;
  const enVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
  const pool = enVoices.length > 0 ? enVoices : voices;

  const pref = profile.speech.timbrePreference;
  const brightHints = /samantha|victoria|karen|zira|aria|jenny|fiona|female|girl|google us english/i;
  const deepHints = /daniel|alex|david|guy|ryan|mark|male|fred|google uk english male/i;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -999;

  for (const v of pool) {
    let score = 0;
    if (v.localService) score += 2;
    if (v.lang.toLowerCase() === 'en-us') score += 2;
    if (pref === 'bright' && brightHints.test(v.name)) score += 4;
    if (pref === 'deep' && deepHints.test(v.name)) score += 4;
    if (pref === 'warm' && !/compact|novelty/i.test(v.name)) score += 2;
    if (v.default) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }
  return best;
}

class DigimonVoicePlaybackController {
  private epoch = 0;
  private speaking = false;
  private activeOscillators = new Set<AudioScheduledSourceNode>();
  private activeAudioNodes = new Set<AudioNode>();
  private activeTimers = new Set<number>();
  private stateListeners = new Set<(speaking: boolean) => void>();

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
  }

  public stopSpeaking() {
    this.epoch += 1;
    this.activeTimers.forEach((t) => window.clearTimeout(t));
    this.activeTimers.clear();
    this.clearAllWebAudioNodes();

    if (isSpeechSynthesisSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    this.setSpeaking(false);
  }

  /**
   * Plays a shaped Web Audio vocal-character signature cue through per-Digimon BiquadFilters & Delay.
   * When speechSynthesis is unavailable, plays a slightly longer 4-syllable melodic Digi-Vox cadence.
   */
  public playVocalFilterCue(
    profile: DigimonVoiceProfile,
    fallbackMode = false
  ): number {
    if (sound.getMuted()) return 0;
    const ctx = sound.getAudioContext();
    if (!ctx) return 0;

    const fx = profile.audioFx;
    const now = ctx.currentTime;

    const masterGain = ctx.createGain();
    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.setValueAtTime(280, now);
    lowShelf.gain.setValueAtTime(fx.lowGainDb, now);

    const formant = ctx.createBiquadFilter();
    formant.type = fx.preset === 'digital-radio' ? 'bandpass' : 'peaking';
    formant.frequency.setValueAtTime(fx.bandpassHz, now);
    formant.Q.setValueAtTime(fx.bandpassQ, now);
    if (formant.type === 'peaking') {
      formant.gain.setValueAtTime(4.5, now);
    }

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(fx.lowpassHz, now);

    const dryGain = ctx.createGain();
    dryGain.gain.setValueAtTime(1.0, now);

    lowShelf.connect(formant);
    formant.connect(lowpass);
    lowpass.connect(dryGain);
    dryGain.connect(masterGain);

    const nodesToTrack: AudioNode[] = [masterGain, lowShelf, formant, lowpass, dryGain];

    if (fx.echoWetMix > 0.02 && fx.echoDelaySec > 0.01) {
      const delay = ctx.createDelay(0.5);
      delay.delayTime.setValueAtTime(fx.echoDelaySec, now);
      const fb = ctx.createGain();
      fb.gain.setValueAtTime(Math.min(0.42, fx.echoFeedback), now);
      const wet = ctx.createGain();
      wet.gain.setValueAtTime(fx.echoWetMix, now);

      lowpass.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(masterGain);

      nodesToTrack.push(delay, fb, wet);
    }

    masterGain.connect(ctx.destination);
    nodesToTrack.forEach((n) => this.activeAudioNodes.add(n));

    const syllables = fallbackMode
      ? [1, 1.18, 0.94, 1.12]
      : profile.stage === 'fresh' || profile.stage === 'in-training'
      ? [1, 1.24]
      : [1, 1.12];

    const stepSec = fallbackMode ? 0.14 : 0.075;
    const noteGain = fallbackMode ? 0.11 : 0.055;
    const totalDurMs = Math.round((syllables.length * stepSec + fx.echoDelaySec + 0.18) * 1000);

    syllables.forEach((ratio, idx) => {
      const t0 = now + idx * stepSec;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = fx.cueWaveform;
      osc.frequency.setValueAtTime(Math.max(95, fx.cueBaseHz * ratio), t0);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(85, fx.cueBaseHz * ratio * (idx % 2 === 0 ? 1.07 : 0.94)),
        t0 + stepSec * 0.9
      );

      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(noteGain, t0 + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + stepSec + 0.03);

      osc.connect(env);
      env.connect(lowShelf);

      this.activeOscillators.add(osc);
      this.activeAudioNodes.add(env);
      sound.trackExternalNode(osc, env);

      osc.onended = () => {
        this.activeOscillators.delete(osc);
        try {
          osc.disconnect();
          env.disconnect();
        } catch {}
      };

      osc.start(t0);
      osc.stop(t0 + stepSec + 0.04);
    });

    const cleanupTimer = window.setTimeout(() => {
      this.activeTimers.delete(cleanupTimer);
      nodesToTrack.forEach((n) => {
        this.activeAudioNodes.delete(n);
        try {
          n.disconnect();
        } catch {}
      });
    }, totalDurMs + 120);
    this.activeTimers.add(cleanupTimer);

    return totalDurMs;
  }

  /**
   * Speaks a Digimon reply cleanly, cancelling any previous audio/utterance first.
   */
  public speak(
    text: string,
    profile: DigimonVoiceProfile,
    options?: {
      onStart?: () => void;
      onEnd?: () => void;
      skipFilterCueWhenTtsAvailable?: boolean;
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

    const currentEpoch = this.epoch;
    this.setSpeaking(true);
    options?.onStart?.();

    const finishIfCurrent = () => {
      if (this.epoch !== currentEpoch) return;
      this.setSpeaking(false);
      options?.onEnd?.();
    };

    if (!isSpeechSynthesisSupported()) {
      const cueMs = this.playVocalFilterCue(profile, true);
      const t = window.setTimeout(finishIfCurrent, Math.max(options?.battleMode ? 280 : 420, cueMs));
      this.activeTimers.add(t);
      return;
    }

    if (!options?.skipFilterCueWhenTtsAvailable) {
      // Play a short subtle Web Audio character timbre cue right at utterance onset
      this.playVocalFilterCue(profile, false);
    }

    const chunks = splitSpeechChunks(cleanSpeech);
    if (chunks.length === 0) {
      finishIfCurrent();
      return;
    }

    const voices = window.speechSynthesis.getVoices();
    const chosenVoice = pickBestBrowserVoice(voices, profile);

    let chunkIdx = 0;
    const speakNextChunk = () => {
      if (this.epoch !== currentEpoch || sound.getMuted()) {
        finishIfCurrent();
        return;
      }
      if (chunkIdx >= chunks.length) {
        finishIfCurrent();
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

        // Guard against Android/WebView engines occasionally dropping onend
        const estWords = Math.max(2, chunkText.split(/\s+/).length);
        const safetyMs = options?.battleMode
          ? 2600
          : Math.min(18000, Math.max(4500, Math.round((estWords / 1.8) * 1000) + 2500));
        let settled = false;

        const safetyTimer = window.setTimeout(() => {
          this.activeTimers.delete(safetyTimer);
          if (!settled) {
            settled = true;
            speakNextChunk();
          }
        }, safetyMs);
        this.activeTimers.add(safetyTimer);

        utterance.onend = () => {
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

        window.speechSynthesis.speak(utterance);
      } catch {
        finishIfCurrent();
      }
    };

    // Slight delay lets speechSynthesis.cancel() flush cleanly on Safari/Android Chrome
    const startDelay = window.setTimeout(speakNextChunk, options?.battleMode ? 15 : 45);
    this.activeTimers.add(startDelay);
  }
}

export const digimonVoice = new DigimonVoicePlaybackController();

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

export function startVoiceRecognition(
  callbacks: SpeechRecognizeCallbacks
): SpeechRecognitionHandle | null {
  if (!isSpeechRecognitionSupported()) {
    callbacks.onError?.(
      'Voice recognition is not supported on this browser. You can still type below or listen to replies!',
      true
    );
    callbacks.onEnd?.();
    return null;
  }

  const w = window as unknown as {
    SpeechRecognition?: new () => any;
    webkitSpeechRecognition?: new () => any;
  };
  const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!RecognitionCtor) {
    callbacks.onError?.('Speech recognition unavailable.', true);
    callbacks.onEnd?.();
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
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      msg = 'Microphone permission was denied. Enable mic access or use text chat below.';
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
