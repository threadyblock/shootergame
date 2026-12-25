import { expect, test } from 'vitest';
import {
  activatePowerUp, BURGERS, collectToken, MAX_SPEED, METER, newLoadout, SHIELD_HITS,
} from '../src/game/powerups';

test('tokens advance the meter and wrap around', () => {
  const l = newLoadout();
  for (const i of METER.keys()) {
    collectToken(l);
    expect(l.cursor).toBe(i);
  }
  collectToken(l);
  expect(l.cursor).toBe(0);
});

test('tokens add toppings up to the final burger', () => {
  const l = newLoadout();
  expect(BURGERS[l.burger].name).toBe('BURGER');
  const names = Array.from({ length: 6 }, () => {
    collectToken(l);
    return BURGERS[l.burger].name;
  });
  expect(names).toEqual(['BACON', 'CHEESE', 'LOADED', 'FRIES!', 'FRIES!', 'FRIES!']);
});

test('activating with nothing highlighted does nothing', () => {
  const l = newLoadout();
  expect(activatePowerUp(l)).toBe(false);
  expect(l).toEqual(newLoadout());
});

test('activating spends the highlighted slot but keeps the burger', () => {
  const l = { ...newLoadout(), burger: 2, cursor: METER.indexOf('shield') };
  expect(activatePowerUp(l)).toBe(true);
  expect(l).toMatchObject({ shield: SHIELD_HITS, cursor: -1, burger: 2 });
});

test('a maxed-out slot keeps the highlight', () => {
  const l = { ...newLoadout(), cursor: 0, speed: MAX_SPEED };
  expect(activatePowerUp(l)).toBe(false);
  expect(l.cursor).toBe(0);
});
