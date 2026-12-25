import { expect, test } from 'vitest';
import { BOARD_TITLE, ENTRY_TITLE, layoutLogo, TITLE, WIN_TITLE } from '../src/game/logo';

test('every character in the big titles has lettering', () => {
  expect(TITLE.join(' ')).toBe('Jackie, Penelope, Evelyn Fart Fest 2000!!!');
  for (const line of [...TITLE, WIN_TITLE, BOARD_TITLE, ENTRY_TITLE]) expect(layoutLogo(line).width).toBeGreaterThan(0);
});

test('missing lettering is reported', () => {
  expect(() => layoutLogo('Q')).toThrow('"Q"');
});
