import { JukeboxTrackId, PetState } from '../types/digimon';
import { sound } from './audio';

export interface JukeboxTrackSpec {
  id: JukeboxTrackId;
  name: string;
  subtitle: string;
  buffLabel: string;
  tempoBpm: number;
  trainingMult: number;
  restRegenMult: number;
  minigameBitsMult: number;
  battleExpMult: number;
  accentClass: string;
}

export const JUKEBOX_TRACKS: JukeboxTrackSpec[] = [
  {
    id: 'dojo_beat',
    name: 'File Island Dojo Beat',
    subtitle: 'Upbeat retro square groove for focused drills',
    buffLabel: '+10% Training Gains',
    tempoBpm: 116,
    trainingMult: 1.1,
    restRegenMult: 1.0,
    minigameBitsMult: 1.0,
    battleExpMult: 1.0,
    accentClass: 'text-amber-300',
  },
  {
    id: 'starlight_lullaby',
    name: 'Starlight Lullaby',
    subtitle: 'Warm celesta chimes over digital moonbeams',
    buffLabel: '+35% Passive HP & Energy Regen',
    tempoBpm: 76,
    trainingMult: 1.0,
    restRegenMult: 1.35,
    minigameBitsMult: 1.0,
    battleExpMult: 1.0,
    accentClass: 'text-indigo-300',
  },
  {
    id: 'arcade_rush',
    name: 'Arcade Rush',
    subtitle: 'Crisp chiptune lead for mini-game high scores',
    buffLabel: '+10% Mini-Game Bits',
    tempoBpm: 132,
    trainingMult: 1.0,
    restRegenMult: 1.0,
    minigameBitsMult: 1.1,
    battleExpMult: 1.0,
    accentClass: 'text-cyan-300',
  },
  {
    id: 'boss_synth',
    name: 'Overclock Synthwave',
    subtitle: 'Driving minor bassline forged for Colosseum runs',
    buffLabel: '+8% Battle EXP',
    tempoBpm: 124,
    trainingMult: 1.0,
    restRegenMult: 1.0,
    minigameBitsMult: 1.0,
    battleExpMult: 1.08,
    accentClass: 'text-rose-300',
  },
];

export const JUKEBOX_TRACK_MAP: Record<JukeboxTrackId, JukeboxTrackSpec> = Object.fromEntries(
  JUKEBOX_TRACKS.map((t) => [t.id, t])
) as Record<JukeboxTrackId, JukeboxTrackSpec>;

export interface ActiveJukeboxBuffs {
  trackId: JukeboxTrackId | null;
  track: JukeboxTrackSpec | null;
  trainingMult: number;
  restRegenMult: number;
  minigameBitsMult: number;
  battleExpMult: number;
}

export function getActiveJukeboxBuffs(pet?: Pick<PetState, 'companionSystems'> | null): ActiveJukeboxBuffs {
  const trackId = pet?.companionSystems?.jukeboxTrackId || null;
  const track = trackId ? JUKEBOX_TRACK_MAP[trackId] || null : null;
  if (!track) {
    return {
      trackId: null,
      track: null,
      trainingMult: 1.0,
      restRegenMult: 1.0,
      minigameBitsMult: 1.0,
      battleExpMult: 1.0,
    };
  }
  return {
    trackId: track.id,
    track,
    trainingMult: track.trainingMult,
    restRegenMult: track.restRegenMult,
    minigameBitsMult: track.minigameBitsMult,
    battleExpMult: track.battleExpMult,
  };
}

interface PatternStep {
  lead: number | null;
  bass: number | null;
}

const TRACK_PATTERNS: Record<JukeboxTrackId, PatternStep[]> = {
  dojo_beat: [
    { lead: 523.25, bass: 130.81 },
    { lead: 659.25, bass: null },
    { lead: 587.33, bass: 130.81 },
    { lead: 659.25, bass: null },
    { lead: 783.99, bass: 164.81 },
    { lead: null, bass: null },
    { lead: 659.25, bass: 196.0 },
    { lead: 587.33, bass: 146.83 },
    { lead: 523.25, bass: 130.81 },
    { lead: 659.25, bass: null },
    { lead: 783.99, bass: 164.81 },
    { lead: 880.0, bass: null },
    { lead: 783.99, bass: 196.0 },
    { lead: 659.25, bass: 146.83 },
    { lead: 587.33, bass: 130.81 },
    { lead: null, bass: null },
  ],
  starlight_lullaby: [
    { lead: 392.0, bass: 130.81 },
    { lead: 523.25, bass: null },
    { lead: 659.25, bass: null },
    { lead: 783.99, bass: null },
    { lead: 659.25, bass: 164.81 },
    { lead: null, bass: null },
    { lead: 587.33, bass: 146.83 },
    { lead: null, bass: null },
    { lead: 440.0, bass: 110.0 },
    { lead: 523.25, bass: null },
    { lead: 659.25, bass: null },
    { lead: 587.33, bass: null },
    { lead: 523.25, bass: 130.81 },
    { lead: null, bass: null },
    { lead: 392.0, bass: null },
    { lead: null, bass: null },
  ],
  arcade_rush: [
    { lead: 587.33, bass: 146.83 },
    { lead: 739.99, bass: null },
    { lead: 880.0, bass: 146.83 },
    { lead: 739.99, bass: null },
    { lead: 987.77, bass: 196.0 },
    { lead: 880.0, bass: null },
    { lead: 739.99, bass: 164.81 },
    { lead: 659.25, bass: null },
    { lead: 587.33, bass: 146.83 },
    { lead: 880.0, bass: null },
    { lead: 1174.66, bass: 196.0 },
    { lead: 987.77, bass: null },
    { lead: 880.0, bass: 164.81 },
    { lead: 739.99, bass: null },
    { lead: 659.25, bass: 130.81 },
    { lead: 587.33, bass: null },
  ],
  boss_synth: [
    { lead: 440.0, bass: 110.0 },
    { lead: null, bass: 110.0 },
    { lead: 523.25, bass: 110.0 },
    { lead: 587.33, bass: null },
    { lead: 659.25, bass: 130.81 },
    { lead: null, bass: 130.81 },
    { lead: 587.33, bass: 146.83 },
    { lead: 523.25, bass: null },
    { lead: 440.0, bass: 110.0 },
    { lead: 493.88, bass: 110.0 },
    { lead: 523.25, bass: 130.81 },
    { lead: 659.25, bass: null },
    { lead: 783.99, bass: 146.83 },
    { lead: 659.25, bass: 146.83 },
    { lead: 587.33, bass: 130.81 },
    { lead: 523.25, bass: null },
  ],
};

class JukeboxSynthPlayer {
  private activeTrackId: JukeboxTrackId | null = null;
  private timerId: number | null = null;
  private stepIdx: number = 0;
  private boundListeners = false;

  private ensureListeners() {
    if (this.boundListeners || typeof window === 'undefined') return;
    this.boundListeners = true;
    window.addEventListener('digipet-master-sound-changed', (evt) => {
      const detail = (evt as CustomEvent<{ muted?: boolean }>).detail;
      if (detail?.muted) {
        this.clearTimer();
      } else if (this.activeTrackId) {
        this.restartLoop();
      }
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          this.clearTimer();
        } else if (this.activeTrackId && !sound.getMuted()) {
          this.restartLoop();
        }
      });
    }
  }

  private clearTimer() {
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private playNote(freq: number, wave: OscillatorType, peakGain: number, durationSec: number) {
    const ctx = sound.getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      sound.trackExternalNode(osc, gain);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Audio context unavailable or blocked by autoplay policy
    }
  }

  private tickStep() {
    const trackId = this.activeTrackId;
    if (!trackId || sound.getMuted()) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    const pattern = TRACK_PATTERNS[trackId];
    const step = pattern[this.stepIdx % pattern.length];
    this.stepIdx = (this.stepIdx + 1) % pattern.length;

    const leadWave: OscillatorType =
      trackId === 'starlight_lullaby'
        ? 'sine'
        : trackId === 'boss_synth'
        ? 'sawtooth'
        : 'square';
    const leadGain = trackId === 'starlight_lullaby' ? 0.028 : 0.02;
    const leadDur = trackId === 'starlight_lullaby' ? 0.42 : 0.19;

    if (step.lead) {
      this.playNote(step.lead, leadWave, leadGain, leadDur);
    }
    if (step.bass) {
      this.playNote(step.bass, 'triangle', 0.026, 0.24);
    }
  }

  private restartLoop() {
    this.clearTimer();
    const trackId = this.activeTrackId;
    if (!trackId || sound.getMuted() || typeof window === 'undefined') return;
    const spec = JUKEBOX_TRACK_MAP[trackId];
    const stepMs = Math.max(140, Math.round((60_000 / spec.tempoBpm) / 2));
    this.stepIdx = 0;
    this.tickStep();
    this.timerId = window.setInterval(() => {
      this.tickStep();
    }, stepMs);
  }

  public sync(trackId: JukeboxTrackId | null | undefined, mutedOverride?: boolean) {
    this.ensureListeners();
    const normalized: JukeboxTrackId | null =
      trackId && JUKEBOX_TRACK_MAP[trackId] ? trackId : null;
    const isMuted = Boolean(mutedOverride) || sound.getMuted();

    if (!normalized || isMuted) {
      this.activeTrackId = normalized;
      this.clearTimer();
      return;
    }

    if (this.activeTrackId === normalized && this.timerId !== null) {
      return;
    }

    this.activeTrackId = normalized;
    this.restartLoop();
  }

  public stop() {
    this.activeTrackId = null;
    this.clearTimer();
  }
}

export const jukeboxSynth = new JukeboxSynthPlayer();
