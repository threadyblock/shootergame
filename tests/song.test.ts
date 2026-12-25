import { expect, test } from 'vitest';
import { frequency, JIG_STEPS_PER_BAR, STEPS_PER_BAR, TECHNO_STEPS_PER_BAR, TUNES } from '../src/engine/song';

const BAR = { march: STEPS_PER_BAR, spooky: STEPS_PER_BAR, finale: STEPS_PER_BAR, jig: JIG_STEPS_PER_BAR, disco: TECHNO_STEPS_PER_BAR };

test('notes convert to the right pitch', () => {
  expect(frequency('A4')).toBe(440);
  expect(frequency('C5')).toBeCloseTo(523.25, 1);
  expect(frequency('F#4')).toBeCloseTo(369.99, 1);
  expect(() => frequency('H2')).toThrow();
});

test.each([['march', 16, 27.0], ['spooky', 8, 17.1], ['finale', 8, 14.1], ['jig', 32, 31.5], ['disco', 16, 31.0]] as const)('the %s tune is %i whole bars', (name, bars, seconds) => {
  const { steps, stepSeconds } = TUNES[name];
  expect(steps).toHaveLength(bars * BAR[name]);
  expect(steps.length * stepSeconds).toBeCloseTo(seconds, 1);
});

test.each([['march', 'flute'], ['spooky', 'choir'], ['jig', 'violins'], ['disco', 'lead']] as const)('the %s melody plays one note at a time', (name, voice) => {
  let freeAt = 0;
  TUNES[name].steps.forEach((notes, step) => {
    for (const n of notes.filter((note) => note.voice === voice)) {
      expect(step).toBeGreaterThanOrEqual(freeAt);
      freeAt = step + n.steps;
    }
  });
  expect(freeAt).toBeGreaterThan(0);
});

test('the march builds up to the whole orchestra', () => {
  const quarter = TUNES.march.steps.length / 4;
  const players = [0, 1, 2, 3].map((i) => TUNES.march.steps.slice(i * quarter, (i + 1) * quarter).flat());
  expect(players[3].length).toBeGreaterThan(players[0].length * 1.5);
  expect(players[3].some((n) => n.voice === 'trumpet')).toBe(true);
  expect(players[0].some((n) => n.voice === 'trumpet')).toBe(false);
});

test('the techno track is 16 whole bars with a kick on every beat outside the breakdown', () => {
  const { steps, stepSeconds } = TUNES.techno;
  expect(steps).toHaveLength(16 * TECHNO_STEPS_PER_BAR);
  expect(steps.length * stepSeconds).toBeCloseTo(27.8, 1);
  const beats = steps.filter((_, step) => step % 4 === 0).map((notes) => notes.some((n) => n.voice === 'kick'));
  expect(beats.slice(0, 16).every(Boolean)).toBe(true);
  expect(beats.slice(32, 48).some(Boolean)).toBe(false);
});
