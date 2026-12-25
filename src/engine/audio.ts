import type { SoundName } from '../game/types';
import { TUNES, type TuneName } from './song';
import { fart, playNote, tone } from './synth';

type Effect = (ctx: BaseAudioContext, out: AudioNode, at: number) => void;

const sweep = (type: OscillatorType, from: number, to: number, length: number, gain: number): Effect =>
  (ctx, out, at) => tone(ctx, out, at, type, from, to, length, gain);

const EFFECTS: Record<SoundName, Effect> = {
  shot: sweep('square', 880, 440, 0.06, 0.02),
  spit: sweep('sawtooth', 1400, 500, 0.12, 0.03),
  hit: sweep('square', 220, 180, 0.04, 0.04),
  explode: sweep('sawtooth', 200, 40, 0.2, 0.07),
  token: sweep('square', 520, 1040, 0.12, 0.05),
  power: sweep('triangle', 440, 1760, 0.25, 0.12),
  death: sweep('sawtooth', 440, 30, 0.7, 0.1),
  clear: sweep('triangle', 330, 1320, 0.8, 0.12),
  toot: (ctx, out, at) => fart(ctx, out, at, 0.18 + Math.random() * 0.2, 0.16),
  blast: (ctx, out, at) => fart(ctx, out, at, 0.7 + Math.random() * 0.4, 0.34),
};

const MUSIC_VOLUME = 0.5;
/** How far ahead notes are queued, so a busy frame can't make the music stutter. */
const LOOKAHEAD = 0.25;
const MUTE_KEY = 'shootergame.muted';

function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'yes';
  } catch {
    return false; // Storage can be blocked, e.g. in private windows.
  }
}

export class Audio {
  muted = loadMuted();
  private output?: { ctx: AudioContext; master: GainNode; music: GainNode };
  private musicOn = false;
  private tune: TuneName = 'march';
  /** Where each tune has got to. */
  private position: Record<TuneName, number> = { march: 0, spooky: 0 };
  /** Carries the current tune's notes, so they can be cut off when it changes. */
  private tuneOutput?: GainNode;
  private nextStepAt = 0;
  private speech?: SpeechSynthesisUtterance;

  /** Browsers only allow audio after a user gesture, so call this from one. */
  unlock(): void {
    if (!this.output) {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 1;
      master.connect(ctx.destination);
      const music = ctx.createGain();
      music.gain.value = MUSIC_VOLUME;
      music.connect(master);
      this.output = { ctx, master, music };
      // iOS only allows speech later on if something was first spoken from a gesture.
      window.speechSynthesis?.speak(new SpeechSynthesisUtterance(''));
    }
    if (!document.hidden) void this.output.ctx.resume();
  }

  /** Silence everything while the page is in the background. */
  setHidden(hidden: boolean): void {
    if (hidden) {
      this.stopSpeaking();
      void this.output?.ctx.suspend();
    } else void this.output?.ctx.resume();
  }

  toggleMute(): void {
    this.muted = !this.muted;
    if (this.muted) this.stopSpeaking();
    if (this.output) this.output.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.output.ctx.currentTime, 0.02);
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? 'yes' : 'no');
    } catch {
      // The setting just won't be remembered.
    }
  }

  play(name: SoundName): void {
    if (!this.output || this.output.ctx.state !== 'running') return;
    EFFECTS[name](this.output.ctx, this.output.master, this.output.ctx.currentTime);
  }

  /** Say a line aloud with the device's own voice, where it has one, over quieter music. */
  speak(text: string, pitch: number): void {
    const synth = window.speechSynthesis;
    if (!synth || this.muted) return;
    this.stopSpeaking();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = 'en-US';
    speech.pitch = pitch;
    speech.onend = speech.onerror = () => {
      if (this.speech !== speech) return;
      this.speech = undefined;
      this.fadeMusic();
    };
    this.speech = speech;
    this.fadeMusic();
    synth.speak(speech);
  }

  private stopSpeaking(): void {
    if (!this.speech) return;
    this.speech = undefined;
    window.speechSynthesis.cancel();
    this.fadeMusic();
  }

  private fadeMusic(): void {
    if (!this.output) return;
    const volume = !this.musicOn ? 0 : this.speech ? MUSIC_VOLUME * 0.25 : MUSIC_VOLUME;
    this.output.music.gain.setTargetAtTime(volume, this.output.ctx.currentTime, 0.03);
  }

  /** Fade out the old tune, including notes already queued, and start the new one straight away. */
  private changeTune(name: TuneName): void {
    const { ctx } = this.output!;
    const old = this.tuneOutput;
    if (old) {
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
      setTimeout(() => old.disconnect(), 1000);
    }
    this.tuneOutput = undefined;
    this.tune = name;
    this.nextStepAt = 0;
    // The march picks up where it left off, but a boss always gets the full entrance.
    if (name === 'spooky') this.position.spooky = 0;
  }

  /** Call every step with the tune to play, and whether to play it or hold it paused. */
  updateMusic(tune: TuneName, on: boolean): void {
    if (!this.output || this.output.ctx.state !== 'running') return;
    const { ctx, music } = this.output;
    const now = ctx.currentTime;
    if (on !== this.musicOn) {
      this.musicOn = on;
      if (!on) this.stopSpeaking();
      this.fadeMusic();
    }
    if (!on) return;
    if (tune !== this.tune) this.changeTune(tune);
    if (!this.tuneOutput) {
      this.tuneOutput = ctx.createGain();
      this.tuneOutput.connect(music);
    }
    const { steps, stepSeconds } = TUNES[tune];
    // Also skips forward after a long stall instead of playing the backlog at once.
    if (this.nextStepAt < now) this.nextStepAt = now + 0.05;
    while (this.nextStepAt < now + LOOKAHEAD) {
      for (const note of steps[this.position[tune]]) playNote(ctx, this.tuneOutput, this.nextStepAt, note, stepSeconds);
      this.position[tune] = (this.position[tune] + 1) % steps.length;
      this.nextStepAt += stepSeconds;
    }
  }
}
