import { expect, test } from 'vitest';
import { HERO_NAMES, isHero, powerLabel } from '../src/game/heroes';

test('there are three heroes, and only they are accepted from storage', () => {
  expect(HERO_NAMES).toEqual(['pig', 'cow', 'chicken']);
  expect(isHero('cow')).toBe(true);
  expect(isHero('goat')).toBe(false);
  expect(isHero(null)).toBe(false);
});

test('helpers are named after the hero', () => {
  expect(HERO_NAMES.map((hero) => powerLabel('piglet', hero))).toEqual(['PIGLET', 'CALF', 'CHICK']);
  expect(powerLabel('shield', 'cow')).toBe('SHIELD');
});
