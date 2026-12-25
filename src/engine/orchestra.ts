import type { Note, Tune, Voice } from './song';
import { fart } from './synth';

/**
 * A synthesised orchestra. It's too much work to play live on a phone, so each tune is
 * recorded once into a looping buffer, which then costs next to nothing to play.
 */

const SAMPLE_RATE = 32000;
/** Seconds of echo after the last note, folded back over the start so the loop has no gap. */
const TAIL = 3;
/** Average level of the finished recordings. */
const LOUDNESS = 0.11;
/** Steps recorded at a time. Short stretches are far quicker than one long one with every note waiting in it. */
const STRETCH = 16;

/** Where each voice sits: left to right, how much hall echo it gets, and how loud it is. */
const SEATS: Record<Voice, { pan: number; echo: number; level: number }> = {
  flute: { pan: -0.2, echo: 0.4, level: 0.14 },
  violins: { pan: -0.45, echo: 0.35, level: 0.115 },
  trumpet: { pan: 0.35, echo: 0.35, level: 0.24 },
  horn: { pan: 0.25, echo: 0.5, level: 0.12 },
  strings: { pan: 0.1, echo: 0.4, level: 0.04 },
  tremolo: { pan: -0.15, echo: 0.45, level: 0.05 },
  choir: { pan: 0, echo: 0.6, level: 0.2 },
  cellos: { pan: 0.12, echo: 0.2, level: 0.105 },
  pizzicato: { pan: 0.2, echo: 0.3, level: 0.14 },
  harp: { pan: -0.5, echo: 0.45, level: 0.13 },
  bells: { pan: -0.3, echo: 0.5, level: 0.11 },
  timpani: { pan: 0.15, echo: 0.35, level: 0.36 },
  snare: { pan: 0.1, echo: 0.25, level: 0.16 },
  cymbal: { pan: -0.1, echo: 0.3, level: 0.2 },
  gong: { pan: 0, echo: 0.6, level: 0.2 },
  clock: { pan: 0.5, echo: 0.4, level: 0.2 },
  fart: { pan: 0, echo: 0.15, level: 0.3 },
};

interface Hall { ctx: OfflineAudioContext; noise: AudioBuffer }

/** A volume that swells to 1, holds, then fades out just after the note ends. */
function bowed({ ctx }: Hall, out: AudioNode, at: number, length: number, attack: number, release: number): GainNode {
  const amp = ctx.createGain();
  const rise = Math.min(attack, length * 0.5);
  amp.gain.setValueAtTime(0, at);
  amp.gain.linearRampToValueAtTime(1, at + rise);
  amp.gain.linearRampToValueAtTime(0.8, at + length);
  amp.gain.linearRampToValueAtTime(0, at + length + release);
  amp.connect(out);
  return amp;
}

/** A volume that starts at once and dies away, like something struck or plucked. */
function struck({ ctx }: Hall, out: AudioNode, at: number, ring: number, level = 1): GainNode {
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(level, at + 0.005);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + ring);
  amp.connect(out);
  return amp;
}

function filter({ ctx }: Hall, out: AudioNode, type: BiquadFilterType, frequency: number, q = 0.7): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  node.connect(out);
  return node;
}

function oscillator({ ctx }: Hall, out: AudioNode, type: OscillatorType, frequency: number, at: number, end: number, cents = 0): OscillatorNode {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = frequency;
  osc.detune.value = cents;
  // Vibrato is slow, so it needn't be worked out for every single sample.
  osc.detune.automationRate = 'k-rate';
  osc.connect(out);
  osc.start(at);
  osc.stop(end);
  return osc;
}

/** Several players on the same note: slightly out of tune with each other, with vibrato. */
function section(hall: Hall, out: AudioNode, pitch: number, at: number, end: number, players: number[], vibrato = 9): void {
  const depth = hall.ctx.createGain();
  depth.gain.setValueAtTime(0, at);
  depth.gain.linearRampToValueAtTime(vibrato, at + 0.3);
  oscillator(hall, depth, 'sine', 5.3, at, end);
  for (const cents of players) depth.connect(oscillator(hall, out, 'sawtooth', pitch, at, end, cents).detune);
}

function hiss({ ctx, noise }: Hall, out: AudioNode, at: number, length: number): void {
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  source.connect(out);
  source.start(at, Math.random());
  source.stop(at + length);
}

function perform(hall: Hall, out: AudioNode, at: number, { voice, frequency: f, steps }: Note, stepSeconds: number): void {
  const { ctx } = hall;
  const length = steps * stepSeconds;
  switch (voice) {
    case 'flute': {
      const amp = bowed(hall, out, at, length * 0.88, 0.035, 0.08);
      const depth = ctx.createGain();
      depth.gain.value = 10;
      oscillator(hall, depth, 'sine', 5, at, at + length + 0.1);
      for (const [type, times, level] of [['sine', 1, 0.8], ['triangle', 1, 0.3], ['sine', 2, 0.16]] as const) {
        const part = ctx.createGain();
        part.gain.value = level;
        part.connect(amp);
        depth.connect(oscillator(hall, part, type, f * times, at, at + length + 0.1).detune);
      }
      const breath = ctx.createGain();
      breath.gain.value = 0.05;
      breath.connect(amp);
      hiss(hall, filter(hall, breath, 'bandpass', f * 2, 2), at, length);
      break;
    }
    case 'violins':
      section(hall, filter(hall, bowed(hall, out, at, length * 0.94, 0.05, 0.14), 'lowpass', 3600), f, at, at + length + 0.2, [-11, -4, 5, 12]);
      break;
    case 'strings':
      section(hall, filter(hall, bowed(hall, out, at, length, 0.09, 0.2), 'lowpass', 2100), f, at, at + length + 0.3, [-9, 0, 10]);
      break;
    case 'tremolo': {
      const shake = ctx.createGain();
      shake.gain.value = 0.6;
      shake.connect(bowed(hall, out, at, length, 0.25, 0.2));
      const depth = ctx.createGain();
      depth.gain.value = 0.4;
      depth.connect(shake.gain);
      oscillator(hall, depth, 'triangle', 11, at, at + length + 0.3);
      section(hall, filter(hall, shake, 'lowpass', 2400), f, at, at + length + 0.3, [-10, 1, 11], 5);
      break;
    }
    case 'cellos':
      section(hall, filter(hall, bowed(hall, out, at, length * 0.85, 0.025, 0.12), 'lowpass', 900), f, at, at + length + 0.2, [-7, 6], 4);
      break;
    case 'trumpet':
    case 'horn': {
      // Brass gets brighter as it's blown harder at the start of each note.
      const [dull, bright, settled] = voice === 'trumpet' ? [f * 1.5, f * 7, f * 4.5] : [f, f * 4, f * 2.6];
      const tone = filter(hall, bowed(hall, out, at, length * 0.85, 0.03, 0.09), 'lowpass', dull, 1);
      tone.frequency.setValueAtTime(dull, at);
      tone.frequency.linearRampToValueAtTime(bright, at + 0.06);
      tone.frequency.linearRampToValueAtTime(settled, at + 0.2);
      section(hall, tone, f, at, at + length + 0.15, [-5, 5], 6);
      break;
    }
    case 'choir': {
      // Voices singing "ah": a buzz through the resonances of a mouth.
      const amp = bowed(hall, out, at, length, 0.14, 0.3);
      for (const [formant, level] of [[700, 1], [1150, 0.6], [2700, 0.2]]) {
        const part = ctx.createGain();
        part.gain.value = level;
        part.connect(amp);
        section(hall, filter(hall, part, 'bandpass', formant, 5), f, at, at + length + 0.4, [-14, -3, 8, 15], 16);
      }
      break;
    }
    case 'pizzicato': {
      const tone = filter(hall, struck(hall, out, at, 0.32), 'lowpass', f * 6);
      tone.frequency.setValueAtTime(f * 6, at);
      tone.frequency.exponentialRampToValueAtTime(f * 1.5, at + 0.15);
      for (const cents of [-6, 6]) oscillator(hall, tone, 'sawtooth', f, at, at + 0.33, cents);
      break;
    }
    case 'harp':
      oscillator(hall, struck(hall, out, at, 1.3), 'triangle', f, at, at + 1.3);
      oscillator(hall, struck(hall, out, at, 0.4, 0.3), 'sine', f * 2, at, at + 0.4);
      break;
    case 'bells':
      for (const [times, level, ring] of [[1, 1, 1.1], [2.76, 0.4, 0.5], [5.4, 0.15, 0.2]]) {
        oscillator(hall, struck(hall, out, at, ring, level), 'sine', f * times, at, at + ring);
      }
      break;
    case 'timpani':
      for (const [times, level, ring] of [[1, 1, 0.9], [1.5, 0.45, 0.5], [2, 0.3, 0.35]]) {
        const osc = oscillator(hall, struck(hall, out, at, ring, level), 'sine', f * times * 1.06, at, at + ring);
        osc.frequency.setValueAtTime(f * times * 1.06, at);
        osc.frequency.exponentialRampToValueAtTime(f * times, at + 0.08);
      }
      hiss(hall, filter(hall, struck(hall, out, at, 0.06, 0.5), 'lowpass', 900), at, 0.06);
      break;
    case 'snare':
      hiss(hall, filter(hall, struck(hall, out, at, 0.11), 'highpass', 1800), at, 0.11);
      break;
    case 'cymbal':
      hiss(hall, filter(hall, struck(hall, out, at, 1.8), 'highpass', 5000), at, 1.8);
      break;
    case 'gong':
      for (const [times, level] of [[1, 1], [1.48, 0.6], [2.09, 0.5], [2.9, 0.35], [4.3, 0.2]]) {
        oscillator(hall, struck(hall, out, at, 3 / times ** 0.4, level), 'sine', f * times, at, at + 3);
      }
      break;
    case 'clock':
      oscillator(hall, struck(hall, out, at, 0.05), 'sine', f, at, at + 0.05);
      break;
    case 'fart':
      fart(ctx, out, at, 0.34, 1);
      break;
  }
}

function noiseBuffer(ctx: BaseAudioContext, seconds: number, channels: number, level: (t: number) => number): AudioBuffer {
  const buffer = ctx.createBuffer(channels, seconds * ctx.sampleRate, ctx.sampleRate);
  for (let channel = 0; channel < channels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * level(i / data.length);
  }
  return buffer;
}

/** Play a few steps of a tune into a new recording, with room at the end for the echo. */
function recordStretch(steps: Note[][], stepSeconds: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil((steps.length * stepSeconds + TAIL) * SAMPLE_RATE), SAMPLE_RATE);
  const hall: Hall = { ctx, noise: noiseBuffer(ctx, 2, 1, () => 1) };

  // The echo of a concert hall, made from fading noise.
  const reverb = ctx.createConvolver();
  reverb.buffer = hallEcho ??= noiseBuffer(ctx, 2, 2, (t) => (1 - t) ** 3.5);
  reverb.connect(filter(hall, ctx.destination, 'lowpass', 4500));

  const seats = new Map<Voice, AudioNode>();
  const seat = (voice: Voice): AudioNode => {
    let input = seats.get(voice);
    if (!input) {
      const { pan, echo, level } = SEATS[voice];
      const gain = ctx.createGain();
      gain.gain.value = level;
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      const send = ctx.createGain();
      send.gain.value = echo;
      gain.connect(panner).connect(ctx.destination);
      panner.connect(send).connect(reverb);
      seats.set(voice, (input = gain));
    }
    return input;
  };
  steps.forEach((notes, step) => {
    for (const note of notes) {
      let out = seat(note.voice);
      if (note.level !== undefined) {
        const quieter = ctx.createGain();
        quieter.gain.value = note.level;
        quieter.connect(out);
        out = quieter;
      }
      perform(hall, out, step * stepSeconds, note, stepSeconds);
    }
  });
  return ctx.startRendering();
}

/** The same echo for every stretch, so the joins can't be heard. */
let hallEcho: AudioBuffer | undefined;

/** One loop of a tune, as loud as the instruments happen to add up to. */
export async function mix({ steps, stepSeconds }: Tune): Promise<AudioBuffer> {
  const length = Math.round(steps.length * stepSeconds * SAMPLE_RATE);
  let master: AudioBuffer | undefined;
  for (let first = 0; first < steps.length; first += STRETCH) {
    const take = await recordStretch(steps.slice(first, first + STRETCH), stepSeconds);
    master ??= new AudioBuffer({ numberOfChannels: 2, length, sampleRate: SAMPLE_RATE });
    const start = Math.round(first * stepSeconds * SAMPLE_RATE);
    for (const channel of [0, 1]) {
      const from = take.getChannelData(channel);
      const to = master.getChannelData(channel);
      // Lay it over the last stretch's echo; the final echo wraps round to the start of the loop.
      for (let i = 0; i < from.length; i++) to[(start + i) % length] += from[i];
    }
  }
  return master!;
}

/** Record one loop of a tune at the standard loudness. */
export async function record(tune: Tune): Promise<AudioBuffer> {
  const master = await mix(tune);
  const channels = [0, 1].map((channel) => master.getChannelData(channel));
  let power = 0;
  for (const data of channels) for (const v of data) power += v * v;
  const gain = LOUDNESS / Math.sqrt(power / (master.length * 2));
  // Rounds off the loudest peaks instead of letting them crackle.
  for (const data of channels) for (let i = 0; i < data.length; i++) data[i] = Math.tanh(data[i] * gain);
  return master;
}
