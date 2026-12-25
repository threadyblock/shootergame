/** Building blocks for sound effects. They work in any audio context, so they can be recorded offline too. */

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

/** Squashes a sound towards full volume, which makes it both louder and juicier. */
const SQUASH = new Float32Array(257).map((_, i) => Math.tanh((i / 128 - 1) * 3));

const splutters = new WeakMap<BaseAudioContext, AudioBuffer>();
/** Half a second of noise to splutter with, made once for each context. */
function splutter(ctx: BaseAudioContext): AudioBuffer {
  let buffer = splutters.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    splutters.set(ctx, buffer);
  }
  return buffer;
}

/**
 * A flapping low buzz with a wandering pitch, spluttering and bubbling as it goes, so no
 * two are the same. `gain` is about as loud as it gets.
 */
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
  flap.frequency.linearRampToValueAtTime(14, at + length);
  const depth = ctx.createGain();
  depth.gain.value = 0.42;
  const flutter = ctx.createGain();
  flutter.gain.value = 0.58;
  flap.connect(depth).connect(flutter.gain);

  // Lips that squelch open and shut. Keeps enough upper buzz to be heard on small phone speakers.
  const mouth = ctx.createBiquadFilter();
  mouth.type = 'lowpass';
  mouth.Q.value = 9;
  mouth.frequency.setValueAtTime(1500, at);
  for (let i = 1; i <= bends; i++) {
    mouth.frequency.linearRampToValueAtTime(i % 2 ? 450 + Math.random() * 250 : 1100 + Math.random() * 700, at + (length * i) / bends);
  }

  const squash = ctx.createWaveShaper();
  squash.curve = SQUASH;
  squash.connect(envelope(ctx, out, at, length, gain, 0.8));
  buzz.connect(flutter).connect(mouth).connect(squash);

  // Spit flying out with every flap.
  const spit = ctx.createBufferSource();
  spit.buffer = splutter(ctx);
  spit.loop = true;
  const spray = ctx.createBiquadFilter();
  spray.type = 'bandpass';
  spray.frequency.value = 1700;
  spray.Q.value = 1.2;
  const wet = ctx.createGain();
  wet.gain.value = 0.55;
  spit.connect(spray).connect(wet).connect(flutter);

  for (const source of [buzz, flap, spit]) {
    source.start(at);
    source.stop(at + length);
  }

  // Bubbles: little blips that jump up in pitch, crowding in towards the end.
  const bubbles = Math.round(3 + length * 16);
  for (let i = 0; i < bubbles; i++) {
    const start = Math.sqrt((i + Math.random()) / bubbles) * (length - 0.06);
    const note = 260 + Math.random() * 420;
    tone(ctx, squash, at + Math.max(0, start), 'sine', note, note * 2.6, 0.035 + Math.random() * 0.025, 0.55);
  }
}
