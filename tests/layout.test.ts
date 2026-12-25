import { expect, test } from 'vitest';
import { placeGame } from '../src/engine/layout';

const ASPECT = 16 / 9;
const screen = (right: number, bottom: number) => ({ left: 0, top: 0, right, bottom });
/** The Netlify badge's measured size, in the bottom-right corner. */
const badge = (right: number, bottom: number) => ({ left: right - 202, top: bottom - 64, right, bottom });

test('fills and centres when nothing is in the way', () => {
  expect(placeGame(screen(1000, 450), ASPECT)).toEqual({ x: 100, y: 0, width: 800, height: 450 });
});

test('stays put when the badge is outside the game', () => {
  expect(placeGame(screen(390, 780), ASPECT, badge(390, 780))).toEqual(placeGame(screen(390, 780), ASPECT));
});

test.each([[740, 360], [844, 390], [932, 430], [667, 375], [1024, 768], [1280, 720], [1920, 1080]])(
  'clears the badge at %ix%i without shrinking much',
  (w, h) => {
    const b = badge(w, h);
    const p = placeGame(screen(w, h), ASPECT, b);
    expect(p.x + p.width <= b.left + 0.01 || p.y + p.height <= b.top + 0.01).toBe(true);
    expect(p.x).toBeGreaterThan(-0.01);
    expect(p.y).toBeGreaterThan(-0.01);
    expect(p.width / placeGame(screen(w, h), ASPECT).width).toBeGreaterThan(0.8);
  },
);
