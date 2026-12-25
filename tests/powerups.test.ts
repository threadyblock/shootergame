import { expect, test } from 'vitest';
import {
  activatePowerUp, collectCapsule, MAX_SPEED, METER, newLoadout, SHIELD_HITS,
} from '../src/game/powerups';

test('capsules advance the meter and wrap around', () => {
  const l = newLoadout();
  for (const i of METER.keys()) {
    collectCapsule(l);
    expect(l.cursor).toBe(i);
  }
  collectCapsule(l);
  expect(l.cursor).toBe(0);
});

test('activating with nothing highlighted does nothing', () => {
  const l = newLoadout();
  expect(activatePowerUp(l)).toBe(false);
  expect(l).toEqual(newLoadout());
});

test('activating spends the highlighted slot', () => {
  const l = { ...newLoadout(), cursor: METER.indexOf('shield') };
  expect(activatePowerUp(l)).toBe(true);
  expect(l.shield).toBe(SHIELD_HITS);
  expect(l.cursor).toBe(-1);
});

test('double and laser replace each other', () => {
  const l = { ...newLoadout(), cursor: METER.indexOf('double') };
  activatePowerUp(l);
  l.cursor = METER.indexOf('laser');
  activatePowerUp(l);
  expect(l.weapon).toBe('laser');
});

test('a maxed-out slot keeps the highlight', () => {
  const l = { ...newLoadout(), cursor: 0, speed: MAX_SPEED };
  expect(activatePowerUp(l)).toBe(false);
  expect(l.cursor).toBe(0);
});
