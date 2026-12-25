import { expect, test } from 'vitest';
import { stickActions } from '../src/engine/touch';

test('small movements are ignored', () => {
  expect(stickActions(3, -3)).toEqual([]);
});

test('the stick steers in eight directions', () => {
  expect(stickActions(30, 4)).toEqual(['right']);
  expect(stickActions(-4, -30)).toEqual(['up']);
  expect(stickActions(25, -25)).toEqual(['right', 'up']);
  expect(stickActions(-25, 25)).toEqual(['left', 'down']);
});
