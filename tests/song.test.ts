import { expect, test } from 'vitest';
import { frequency, STEPS_PER_BAR, TUNES } from '../src/engine/song';

test('notes convert to the right pitch', () => {
  expect(frequency('A4')).toBe(440);
  expect(frequency('C5')).toBeCloseTo(523.25, 1);
  expect(frequency('F#4')).toBeCloseTo(369.99, 1);
  expect(() => frequency('H2')).toThrow();
});

test.each([['march', 16, 29.1], ['spooky', 8, 18.5]] as const)('the %s tune is %i whole bars', (name, bars, seconds) => {
  const { steps, stepSeconds } = TUNES[name];
  expect(steps).toHaveLength(bars * STEPS_PER_BAR);
  expect(steps.length * stepSeconds).toBeCloseTo(seconds, 1);
});

test.each([['march', 'lead'], ['spooky', 'ghost']] as const)('the %s melody plays one note at a time', (name, voice) => {
  let freeAt = 0;
  TUNES[name].steps.forEach((notes, step) => {
    for (const n of notes.filter((note) => note.voice === voice)) {
      expect(step).toBeGreaterThanOrEqual(freeAt);
      freeAt = step + n.steps;
    }
  });
  expect(freeAt).toBeGreaterThan(0);
});
