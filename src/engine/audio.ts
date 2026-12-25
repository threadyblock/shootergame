import type { SoundName } from '../game/types';
import { record } from './orchestra';
import { TUNES, type TuneName } from './song';
import { fart, tone } from './synth';
import { pickVoice, type Speaker } from './voices';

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
  toot: (ctx, out, at) => fart(ctx, out, at, 0.18 + Math.random() * 0.2, 0.26),
  blast: (ctx, out, at) => fart(ctx, out, at, 0.7 + Math.random() * 0.4, 0.55),
};

const MUSIC_VOLUME = 0.5;
/** Share of its volume the music keeps while someone talks. */
const MUSIC_UNDER_SPEECH = 0.08;
/** Slightly slower than normal, so every word lands. */
const SPEECH_RATE = 0.92;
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
  private output?: { ctx: AudioContext; master: GainNode; music: GainNode; effects: GainNode };
  private musicOn = false;
  /** Tunes appear here once the orchestra has recorded them. */
  private recordings: Partial<Record<TuneName, AudioBuffer>> = {};
  /** The tune being played, or the last one if the music is paused. */
  private tune: TuneName = 'march';
  /** Seconds into each tune to start from. */
  private position: Partial<Record<TuneName, number>> = {};
  /** The level tune that a boss cut short. */
  private interrupted?: TuneName;
  private playing?: { source: AudioBufferSourceNode; amp: GainNode; startedAt: number };
  private speech?: SpeechSynthesisUtterance;
  /** Share of their volume that sound effects keep during the current speech. */
  private effectsUnderSpeech = 1;

  constructor() {
    // Let the title screen appear first.
    setTimeout(() => void this.recordTunes(), 100);
  }

  private async recordTunes(): Promise<void> {
    try {
      for (const name of ['techno', 'march', 'spooky', 'jig', 'disco', 'finale'] as const) this.recordings[name] = await record(TUNES[name]);
    } catch (error) {
      console.warn('No music:', error); // The game is still fine without it.
    }
  }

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
      const effects = ctx.createGain();
      effects.connect(master);
      this.output = { ctx, master, music, effects };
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
    EFFECTS[name](this.output.ctx, this.output.effects, this.output.ctx.currentTime);
  }

  /**
   * Say a line aloud with the device's own voice, where it has one, over much quieter
   * music. Sound effects drop to `effects` of their volume.
   */
  speak(text: string, speaker: Speaker, pitch: number, effects: number): void {
    const synth = window.speechSynthesis;
    if (!synth || this.muted) return;
    this.stopSpeaking();
    const speech = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(synth.getVoices(), speaker);
    if (voice) speech.voice = voice;
    speech.lang = voice?.lang ?? 'en-US';
    speech.pitch = pitch;
    speech.rate = SPEECH_RATE;
    const finish = () => {
      if (this.speech !== speech) return;
      this.speech = undefined;
      this.setVolumes();
    };
    speech.onend = speech.onerror = finish;
    // Some browsers forget to say when speech ends, which would leave the music hushed.
    setTimeout(finish, 4000 + text.length * 120);
    this.effectsUnderSpeech = effects;
    this.speech = speech;
    this.setVolumes();
    synth.speak(speech);
  }

  private stopSpeaking(): void {
    if (!this.speech) return;
    this.speech = undefined;
    window.speechSynthesis.cancel();
    this.setVolumes();
  }

  /** Balance the music and effects against anyone talking. */
  private setVolumes(): void {
    if (!this.output) return;
    const { ctx, music, effects } = this.output;
    const volume = !this.musicOn ? 0 : this.speech ? MUSIC_VOLUME * MUSIC_UNDER_SPEECH : MUSIC_VOLUME;
    // Hush quickly, but swell back gently.
    const fade = this.speech || !this.musicOn ? 0.04 : 0.25;
    music.gain.setTargetAtTime(volume, ctx.currentTime, fade);
    effects.gain.setTargetAtTime(this.speech ? this.effectsUnderSpeech : 1, ctx.currentTime, fade);
  }

  /** How hard the techno beat is hitting right now, from 1 on the beat down to 0 just before the next. */
  get beat(): number {
    if (!this.playing || this.tune !== 'techno') return 0;
    const beatSeconds = TUNES.techno.stepSeconds * 4;
    const time = (this.position.techno ?? 0) + this.output!.ctx.currentTime - this.playing.startedAt;
    return 1 - (time / beatSeconds) % 1;
  }

  private startTune(buffer: AudioBuffer): void {
    const { ctx, music } = this.output!;
    const amp = ctx.createGain();
    amp.connect(music);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(amp);
    source.start(0, this.position[this.tune] ?? 0);
    this.playing = { source, amp, startedAt: ctx.currentTime };
  }

  /** Fade out quickly, remembering the place. */
  private stopTune(): void {
    if (!this.playing) return;
    const { ctx } = this.output!;
    const { source, amp, startedAt } = this.playing;
    amp.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
    source.stop(ctx.currentTime + 0.5);
    this.position[this.tune] = ((this.position[this.tune] ?? 0) + ctx.currentTime - startedAt) % source.buffer!.duration;
    this.playing = undefined;
  }

  /** Call every step with the tune to play, and whether to play it or hold it paused. */
  updateMusic(tune: TuneName, on: boolean): void {
    if (!this.output || this.output.ctx.state !== 'running') return;
    if (on !== this.musicOn) {
      this.musicOn = on;
      if (!on) {
        this.stopSpeaking();
        this.stopTune();
      }
      this.setVolumes();
    }
    if (!on) return;
    if (!this.recordings[tune]) tune = 'march'; // Still being recorded.
    if (tune !== this.tune) {
      this.stopTune();
      // A level's tune picks up where it left off after a boss. Everything else starts from the top.
      if (tune !== this.interrupted) this.position[tune] = 0;
      this.interrupted = tune === 'spooky' ? this.tune : undefined;
      this.tune = tune;
    }
    const recording = this.recordings[tune];
    if (!this.playing && recording) this.startTune(recording);
  }
}
