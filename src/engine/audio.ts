import type { SoundName } from '../game/types';

interface Tone { type: OscillatorType; from: number; to: number; length: number; gain: number }

/** Placeholder synth effects, so the project needs no audio assets yet. */
const TONES: Record<SoundName, Tone> = {
  shot: { type: 'square', from: 880, to: 440, length: 0.06, gain: 0.03 },
  laser: { type: 'sawtooth', from: 1400, to: 500, length: 0.12, gain: 0.03 },
  hit: { type: 'square', from: 220, to: 180, length: 0.04, gain: 0.04 },
  explode: { type: 'sawtooth', from: 200, to: 40, length: 0.2, gain: 0.07 },
  capsule: { type: 'square', from: 520, to: 1040, length: 0.12, gain: 0.05 },
  power: { type: 'triangle', from: 440, to: 1760, length: 0.25, gain: 0.12 },
  death: { type: 'sawtooth', from: 440, to: 30, length: 0.7, gain: 0.1 },
  clear: { type: 'triangle', from: 330, to: 1320, length: 0.8, gain: 0.12 },
};

export class Audio {
  muted = false;
  private context?: AudioContext;

  /** Browsers only allow audio after a user gesture, so call this from one. */
  unlock(): void {
    this.context ??= new AudioContext();
    void this.context.resume();
  }

  play(name: SoundName): void {
    const ctx = this.context;
    if (!ctx || this.muted || ctx.state !== 'running') return;
    const { type, from, to, length, gain } = TONES[name];
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + length);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + length);
    osc.connect(amp).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + length);
  }
}
