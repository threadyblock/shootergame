import { expect, test } from 'vitest';
import { frequency, SONG, STEP_SECONDS, STEPS_PER_BAR } from '../src/engine/song';

test('notes convert to the right pitch', () => {
  expect(frequency('A4')).toBe(440);
  expect(frequency('C5')).toBeCloseTo(523.25, 1);
  expect(frequency('F#4')).toBeCloseTo(369.99, 1);
  expect(() => frequency('H2')).toThrow();
});

test('the tune is a whole number of bars and loops in about half a minute', () => {
  expect(SONG).toHaveLength(16 * STEPS_PER_BAR);
  expect(SONG.length * STEP_SECONDS).toBeCloseTo(29.1, 1);
});

test('the melody plays one note at a time', () => {
  let freeAt = 0;
  SONG.forEach((notes, step) => {
    for (const n of notes.filter((note) => note.voice === 'lead')) {
      expect(step).toBeGreaterThanOrEqual(freeAt);
      freeAt = step + n.steps;
    }
  });
});
