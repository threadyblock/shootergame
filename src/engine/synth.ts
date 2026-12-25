import type { Note } from './song';

/** Synthesised instruments. They work in any audio context, so they can be rendered offline too. */

/**
 * Volume over time. With no `sustain` a sound dies away at once, like a blip; otherwise it
 * settles to that share of its peak and holds until the release at the end.
 */
function envelope(
  ctx: BaseAudioContext, out: AudioNode, at: number, length: number, gain: number, sustain = 0,
): GainNode {
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(gain, at + 0.012);
  if (sustain) amp.gain.linearRampToValueAtTime(gain * sustain, at + length * 0.75);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
  amp.connect(out);
  return amp;
}

/** A single pitch, optionally sliding to another. */
export function tone(
  ctx: BaseAudioContext, out: AudioNode, at: number, type: OscillatorType, from: number, to: number, length: number, gain: number,
  sustain = 0,
): void {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + length);
  osc.connect(envelope(ctx, out, at, length, gain, sustain));
  osc.start(at);
  osc.stop(at + length);
}

/** A flapping low buzz with a wandering pitch, so no two are the same. */
export function fart(ctx: BaseAudioContext, out: AudioNode, at: number, length: number, gain: number): void {
  const pitch = 85 + Math.random() * 60;
  const buzz = ctx.createOscillator();
  buzz.type = 'sawtooth';
  buzz.frequency.setValueAtTime(pitch * 1.25, at);
  const bends = Math.max(2, Math.round(length * 9));
  for (let i = 1; i <= bends; i++) {
    const sag = 1.15 - 0.4 * (i / bends);
    buzz.frequency.linearRampToValueAtTime(pitch * sag * (0.85 + Math.random() * 0.3), at + (length * i) / bends);
  }

  // The flapping: quickly open and close the volume, slowing towards the end.
  const flap = ctx.createOscillator();
  flap.type = 'square';
  flap.frequency.setValueAtTime(32 + Math.random() * 12, at);
  flap.frequency.linearRampToValueAtTime(16, at + length);
  const depth = ctx.createGain();
  depth.gain.value = 0.42;
  const flutter = ctx.createGain();
  flutter.gain.value = 0.58;
  flap.connect(depth).connect(flutter.gain);

  // Keeps enough upper buzz to be heard on small phone speakers.
  const mouth = ctx.createBiquadFilter();
  mouth.type = 'lowpass';
  mouth.Q.value = 5;
  mouth.frequency.setValueAtTime(1300, at);
  mouth.frequency.linearRampToValueAtTime(600, at + length);

  buzz.connect(flutter).connect(mouth).connect(envelope(ctx, out, at, length, gain, 0.7));
  for (const osc of [buzz, flap]) {
    osc.start(at);
    osc.stop(at + length);
  }
}

/** A wavering, theremin-like wail that swells in and slides up to its note. */
function ghost(ctx: BaseAudioContext, out: AudioNode, at: number, pitch: number, length: number, gain: number): void {
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0, at);
  amp.gain.linearRampToValueAtTime(gain, at + Math.min(0.12, length * 0.3));
  amp.gain.setValueAtTime(gain, at + length * 0.75);
  amp.gain.linearRampToValueAtTime(0, at + length);
  amp.connect(out);
  const vibrato = ctx.createOscillator();
  vibrato.frequency.value = 5.5;
  const depth = ctx.createGain();
  depth.gain.value = pitch * 0.014;
  vibrato.connect(depth);
  const voice = ctx.createOscillator();
  voice.type = 'triangle';
  voice.frequency.setValueAtTime(pitch * 0.94, at);
  voice.frequency.exponentialRampToValueAtTime(pitch, at + 0.12);
  depth.connect(voice.frequency);
  voice.connect(amp);
  for (const osc of [vibrato, voice]) {
    osc.start(at);
    osc.stop(at + length);
  }
}

export function playNote(ctx: BaseAudioContext, out: AudioNode, at: number, note: Note, stepSeconds: number): void {
  const { frequency: f } = note;
  const length = note.steps * stepSeconds;
  switch (note.voice) {
    case 'lead': tone(ctx, out, at, 'square', f, f, length * 0.9, 0.07, 0.6); break;
    case 'tuba':
      tone(ctx, out, at, 'triangle', f, f, length, 0.32, 0.5);
      tone(ctx, out, at, 'sawtooth', f, f, length, 0.05, 0.4);
      break;
    case 'chord': tone(ctx, out, at, 'triangle', f, f, length, 0.1, 0.5); break;
    case 'tick': tone(ctx, out, at, 'square', 6000, 4000, 0.03, 0.012); break;
    case 'fart': fart(ctx, out, at, 0.34, 0.3); break;
    case 'ghost': ghost(ctx, out, at, f, length * 1.05, 0.12); break;
    case 'organ': tone(ctx, out, at, 'sawtooth', f, f * 0.995, length, 0.022, 0.8); break;
    case 'thud': tone(ctx, out, at, 'triangle', f * 1.8, f * 0.6, 0.2, 0.4); break;
  }
}
