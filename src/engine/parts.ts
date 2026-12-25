/** Building blocks shared by the recorded instruments. */

/** Where a recording is being made. */
export interface Hall { ctx: OfflineAudioContext; noise: AudioBuffer }

/** A volume that swells to 1, holds, then fades out just after the note ends. */
export function bowed({ ctx }: Hall, out: AudioNode, at: number, length: number, attack: number, release: number): GainNode {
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
export function struck({ ctx }: Hall, out: AudioNode, at: number, ring: number, level = 1): GainNode {
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(level, at + 0.005);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + ring);
  amp.connect(out);
  return amp;
}

export function filter({ ctx }: Hall, out: AudioNode, type: BiquadFilterType, frequency: number, q = 0.7): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  node.connect(out);
  return node;
}

export function oscillator({ ctx }: Hall, out: AudioNode, type: OscillatorType, frequency: number, at: number, end: number, cents = 0): OscillatorNode {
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
export function section(hall: Hall, out: AudioNode, pitch: number, at: number, end: number, players: number[], vibrato = 9): void {
  const depth = hall.ctx.createGain();
  depth.gain.setValueAtTime(0, at);
  depth.gain.linearRampToValueAtTime(vibrato, at + 0.3);
  oscillator(hall, depth, 'sine', 5.3, at, end);
  for (const cents of players) depth.connect(oscillator(hall, out, 'sawtooth', pitch, at, end, cents).detune);
}

export function hiss({ ctx, noise }: Hall, out: AudioNode, at: number, length: number): void {
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  source.connect(out);
  source.start(at, Math.random());
  source.stop(at + length);
}
