import { expect, test } from 'vitest';
import { layoutLogo, TITLE } from '../src/game/logo';

test('every character in the title has lettering', () => {
  expect(TITLE.join(' ')).toBe('Jackie, Penelope, Evelyn Fart Fest 2000!!!');
  for (const line of TITLE) expect(layoutLogo(line).width).toBeGreaterThan(0);
});

test('missing lettering is reported', () => {
  expect(() => layoutLogo('Q')).toThrow('"Q"');
});
