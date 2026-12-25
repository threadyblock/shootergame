import { expect, test } from 'vitest';
import { HERO_NAMES, isBoss, isHero, nextHero, powerLabel } from '../src/game/heroes';

test('there are three heroes and four bosses to play as, and only they are accepted from storage', () => {
  expect(HERO_NAMES).toEqual(['pig', 'cow', 'chicken', 'sarah', 'richard', 'kelly', 'boba']);
  expect(isHero('cow')).toBe(true);
  expect(isHero('goat')).toBe(false);
  expect(isHero(null)).toBe(false);
});

test('helpers are named after the hero', () => {
  expect(HERO_NAMES.map((hero) => powerLabel('piglet', hero))).toEqual(['PIGLET', 'CALF', 'CHICK', 'NUGGET', 'CRUMB', 'BUN', 'PEARL']);
  expect(powerLabel('shield', 'cow')).toBe('SHIELD');
});

test('locked bosses are skipped when choosing', () => {
  expect(nextHero('chicken', 1, 0, false)).toBe('pig');
  expect(nextHero('pig', -1, 0, false)).toBe('chicken');
  expect(nextHero('cow', 0, 1, false)).toBe('cow');
});

test('once unlocked, every boss can be reached', () => {
  expect(nextHero('chicken', 1, 0, true)).toBe('sarah');
  expect(nextHero('boba', 1, 0, true)).toBe('pig');
  expect(nextHero('chicken', 0, 1, true)).toBe('boba');
  expect(nextHero('sarah', 0, -1, true)).toBe('pig');
  expect(isBoss(nextHero('boba', 0, 1, true))).toBe(true);
});
