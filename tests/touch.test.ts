import { expect, test } from 'vitest';
import { stickVector } from '../src/engine/touch';

test('tiny jitters are ignored', () => {
  expect(stickVector(1, -2)).toEqual({ x: 0, y: 0 });
});

test('short drags move slowly and longer ones reach full speed', () => {
  expect(stickVector(9, 0).x).toBeCloseTo(0.5);
  expect(stickVector(18, 0).x).toBeCloseTo(1);
  expect(stickVector(60, 0).x).toBeCloseTo(1);
});

test('the stick steers at any angle without exceeding full speed', () => {
  const { x, y } = stickVector(-40, 20);
  expect(Math.hypot(x, y)).toBeCloseTo(1);
  expect(y / x).toBeCloseTo(-0.5);
});
