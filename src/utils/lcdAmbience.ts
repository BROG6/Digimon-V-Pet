export type LcdAmbienceKind =
  | 'none'
  | 'meadow'
  | 'forest'
  | 'water'
  | 'wind'
  | 'desert'
  | 'cyber'
  | 'volcano'
  | 'campfire';

export type DigiviceBezelVariant =
  | 'brick'
  | 'color-brick-white'
  | 'pendulum-clip'
  | 'adventure-ring';

export const BEZEL_VARIANT_SPECS: Array<{
  id: DigiviceBezelVariant;
  name: string;
  description: string;
}> = [
  {
    id: 'brick',
    name: 'Classic Metal Cage',
    description: '1997 brushed steel rail cage & keyhole latch.',
  },
  {
    id: 'color-brick-white',
    name: '25th Color Brick',
    description: 'Crisp white molded frame inspired by the newer brick.',
  },
  {
    id: 'pendulum-clip',
    name: 'Pendulum Ridge',
    description: 'Chamfered alloy bezel with notched side grip tabs.',
  },
  {
    id: 'adventure-ring',
    name: 'Adventure 25th Ring',
    description: 'Glowing crest-rune bezel frame that pulses when ready.',
  },
];

const KEY_AMBIENCE = 'digipet_lcd_ambience_v1';
const KEY_BEZEL = 'digipet_digivice_bezel_v1';
const KEY_SEEN_UNLOCKS = 'digipet_seen_lcd_unlocks_v1';

export function loadLcdAmbienceEnabled(): boolean {
  try {
    return localStorage.getItem(KEY_AMBIENCE) === '1';
  } catch {
    return false;
  }
}

export function saveLcdAmbienceEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(KEY_AMBIENCE, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function loadDigiviceBezelVariant(): DigiviceBezelVariant {
  try {
    const raw = localStorage.getItem(KEY_BEZEL);
    if (
      raw === 'brick' ||
      raw === 'color-brick-white' ||
      raw === 'pendulum-clip' ||
      raw === 'adventure-ring'
    ) {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'brick';
}

export function saveDigiviceBezelVariant(variant: DigiviceBezelVariant): void {
  try {
    localStorage.setItem(KEY_BEZEL, variant);
  } catch {
    // ignore storage errors
  }
}

export function loadSeenUnlockedLcdIds(): string[] | null {
  try {
    const raw = localStorage.getItem(KEY_SEEN_UNLOCKS);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : null;
  } catch {
    return null;
  }
}

export function saveSeenUnlockedLcdIds(ids: string[]): void {
  try {
    localStorage.setItem(KEY_SEEN_UNLOCKS, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

class LcdAmbienceEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeFilter: BiquadFilterNode | null = null;
  private activeOsc: OscillatorNode | null = null;
  private lfo: OscillatorNode | null = null;
  private currentKind: LcdAmbienceKind = 'none';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  public stop(): void {
    try {
      if (this.activeSource) {
        this.activeSource.stop();
        this.activeSource.disconnect();
        this.activeSource = null;
      }
      if (this.activeOsc) {
        this.activeOsc.stop();
        this.activeOsc.disconnect();
        this.activeOsc = null;
      }
      if (this.lfo) {
        this.lfo.stop();
        this.lfo.disconnect();
        this.lfo = null;
      }
      if (this.activeFilter) {
        this.activeFilter.disconnect();
        this.activeFilter = null;
      }
    } catch {
      // safe cleanup
    }
    this.currentKind = 'none';
  }

  public setAmbience(kind: LcdAmbienceKind, enabled: boolean, muted: boolean): void {
    if (!enabled || muted || kind === 'none') {
      this.stop();
      return;
    }
    if (this.currentKind === kind && this.activeSource) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    this.stop();
    this.currentKind = kind;

    // Build 2.5s looped filtered noise bed
    const len = Math.floor(ctx.sampleRate * 2.5);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // soft brown/pinkish blend for cozy ambience
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = kind === 'campfire' && Math.random() < 0.002 ? white * 0.9 : lastOut * 2.4;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    let volume = 0.055;
    if (kind === 'water') {
      filter.type = 'bandpass';
      filter.frequency.value = 520;
      filter.Q.value = 0.9;
      lfo.frequency.value = 0.22;
      lfoGain.gain.value = 180;
      volume = 0.06;
    } else if (kind === 'forest' || kind === 'meadow') {
      filter.type = 'bandpass';
      filter.frequency.value = 680;
      filter.Q.value = 0.7;
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 210;
      volume = 0.042;
    } else if (kind === 'wind') {
      filter.type = 'bandpass';
      filter.frequency.value = 410;
      filter.Q.value = 2.2;
      lfo.frequency.value = 0.18;
      lfoGain.gain.value = 220;
      volume = 0.05;
    } else if (kind === 'desert') {
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 1.2;
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 110;
      volume = 0.052;
    } else if (kind === 'volcano') {
      filter.type = 'lowpass';
      filter.frequency.value = 185;
      filter.Q.value = 1.8;
      lfo.frequency.value = 0.09;
      lfoGain.gain.value = 65;
      volume = 0.075;
    } else if (kind === 'campfire') {
      filter.type = 'bandpass';
      filter.frequency.value = 820;
      filter.Q.value = 0.85;
      lfo.frequency.value = 0.55;
      lfoGain.gain.value = 260;
      volume = 0.05;
    } else {
      // cyber gentle hum
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      lfo.frequency.value = 0.1;
      lfoGain.gain.value = 50;
      volume = 0.035;
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 110;
      oscGain.gain.value = 0.016;
      osc.connect(oscGain);
      oscGain.connect(this.masterGain);
      osc.start();
      this.activeOsc = osc;
    }

    source.connect(filter);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    filter.connect(this.masterGain);

    this.masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.25);
    lfo.start();
    source.start();

    this.activeSource = source;
    this.activeFilter = filter;
    this.lfo = lfo;
  }
}

export const lcdAmbience = new LcdAmbienceEngine();
