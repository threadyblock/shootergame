import { bowed, filter, hiss, oscillator, struck, type Hall } from './parts';
import type { Note } from './song';

/** Drum machines and synths for the techno track. Returns false for a voice it doesn't have. */
export function performRave(hall: Hall, out: AudioNode, at: number, { voice, frequency: f }: Note, length: number): boolean {
  const { ctx } = hall;
  switch (voice) {
    case 'kick': {
      const thump = oscillator(hall, struck(hall, out, at, 0.34), 'sine', 170, at, at + 0.34);
      thump.frequency.setValueAtTime(170, at);
      thump.frequency.exponentialRampToValueAtTime(50, at + 0.09);
      // A click, so small speakers catch it too.
      const click = oscillator(hall, struck(hall, out, at, 0.03, 0.4), 'square', 900, at, at + 0.03);
      click.frequency.setValueAtTime(900, at);
      click.frequency.exponentialRampToValueAtTime(120, at + 0.03);
      break;
    }
    case 'clap': {
      const tone = filter(hall, out, 'bandpass', 1600, 0.9);
      for (const [delay, ring] of [[0, 0.03], [0.012, 0.03], [0.024, 0.2]]) {
        hiss(hall, struck(hall, tone, at + delay, ring), at + delay, ring);
      }
      break;
    }
    case 'hat':
    case 'openHat': {
      const ring = voice === 'hat' ? 0.045 : 0.17;
      hiss(hall, filter(hall, struck(hall, out, at, ring), 'highpass', 7500), at, ring);
      break;
    }
    case 'acid': {
      // The squelch: a very resonant filter snapping shut on every note.
      const tone = filter(hall, bowed(hall, out, at, length * 0.75, 0.004, 0.02), 'lowpass', 300, 15);
      tone.frequency.setValueAtTime(2600, at);
      tone.frequency.exponentialRampToValueAtTime(320, at + 0.11);
      oscillator(hall, tone, 'sawtooth', f, at, at + length + 0.05);
      break;
    }
    case 'sub': {
      const amp = bowed(hall, out, at, length * 0.8, 0.008, 0.03);
      oscillator(hall, amp, 'triangle', f, at, at + length + 0.05);
      const buzz = ctx.createGain();
      buzz.gain.value = 0.25;
      buzz.connect(filter(hall, amp, 'lowpass', 500));
      oscillator(hall, buzz, 'sawtooth', f, at, at + length + 0.05);
      break;
    }
    case 'stab': {
      const tone = filter(hall, struck(hall, out, at, 0.26), 'lowpass', 4200, 2);
      tone.frequency.setValueAtTime(4200, at);
      tone.frequency.exponentialRampToValueAtTime(700, at + 0.22);
      for (const cents of [-18, 0, 17]) oscillator(hall, tone, 'sawtooth', f, at, at + 0.27, cents);
      break;
    }
    case 'hoover': {
      // Swoops up to each note, with a fat octave below.
      const end = at + length + 0.12;
      const tone = filter(hall, bowed(hall, out, at, length * 0.85, 0.01, 0.08), 'lowpass', 4500);
      for (const [times, cents] of [[1, -24], [1, 0], [1, 23], [0.5, -10], [0.5, 12]]) {
        const osc = oscillator(hall, tone, 'sawtooth', f * times, at, end, cents);
        osc.frequency.setValueAtTime(f * times * 0.75, at);
        osc.frequency.exponentialRampToValueAtTime(f * times, at + 0.05);
      }
      break;
    }
    case 'piano': {
      const tone = filter(hall, struck(hall, out, at, 0.7), 'lowpass', 5000);
      tone.frequency.setValueAtTime(5000, at);
      tone.frequency.exponentialRampToValueAtTime(900, at + 0.4);
      for (const [type, times, cents] of [['triangle', 1, -3], ['sawtooth', 1, 4], ['triangle', 2, 0]] as const) {
        oscillator(hall, tone, type, f * times, at, at + 0.7, cents);
      }
      break;
    }
    case 'lead': {
      const tone = filter(hall, bowed(hall, out, at, length * 0.9, 0.008, 0.1), 'lowpass', 3800, 2);
      for (const cents of [-8, 8]) oscillator(hall, tone, 'square', f, at, at + length + 0.15, cents);
      oscillator(hall, tone, 'sawtooth', f / 2, at, at + length + 0.15);
      break;
    }
    case 'riser': {
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.02, at);
      amp.gain.exponentialRampToValueAtTime(1, at + length);
      amp.connect(out);
      const tone = filter(hall, amp, 'bandpass', 500, 2);
      tone.frequency.setValueAtTime(500, at);
      tone.frequency.exponentialRampToValueAtTime(9000, at + length);
      hiss(hall, tone, at, length);
      break;
    }
    default:
      return false;
  }
  return true;
}
