import { expect, test } from 'vitest';
import { ASPECTS } from '../src/config';
import { placeGame } from '../src/engine/layout';

const screen = (right: number, bottom: number) => ({ left: 0, top: 0, right, bottom });
/** The Netlify badge's measured size, in the bottom-right corner. */
const badge = (right: number, bottom: number) => ({ left: right - 202, top: bottom - 64, right, bottom });

test.each([[844, 390], [932, 409], [915, 412], [740, 300], [667, 375], [1280, 720]])('fills a %ix%i screen', (w, h) => {
  const p = placeGame(screen(w, h), ASPECTS);
  expect(p.width).toBeCloseTo(w);
  expect(p.height).toBeCloseTo(h);
});

test('stays 16:9 and centred on tall screens, and stops widening on extremely wide ones', () => {
  expect(placeGame(screen(320, 780), ASPECTS)).toEqual({ x: 0, y: 300, width: 320, height: 180 });
  expect(placeGame(screen(1000, 200), ASPECTS).width).toBeCloseTo(540);
});

test('stays put when the badge is outside the game', () => {
  expect(placeGame(screen(390, 780), ASPECTS, badge(390, 780))).toEqual(placeGame(screen(390, 780), ASPECTS));
});

test.each([[740, 360], [844, 390], [932, 430], [667, 375], [1024, 768], [1280, 720], [1920, 1080]])(
  'clears the badge at %ix%i without shrinking much',
  (w, h) => {
    const b = badge(w, h);
    const p = placeGame(screen(w, h), ASPECTS, b);
    expect(p.x + p.width <= b.left + 0.01 || p.y + p.height <= b.top + 0.01).toBe(true);
    expect(p.x).toBeGreaterThan(-0.01);
    expect(p.y).toBeGreaterThan(-0.01);
    expect(p.width / placeGame(screen(w, h), ASPECTS).width).toBeGreaterThan(0.8);
  },
);
