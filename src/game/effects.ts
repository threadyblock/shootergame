import { ART, stamp } from './art';
import type { Hero } from './heroes';
import type { PowerUp } from './powerups';

type Ctx = CanvasRenderingContext2D;

/** Radius of the bubble images, in pixels. They are drawn much smaller, so they stay smooth. */
const R = 120;
const ROOM_FOR_GLOW = 1.45;

function layer(draw: (c: Ctx) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = R * ROOM_FOR_GLOW * 2;
  const c = canvas.getContext('2d')!;
  c.translate(canvas.width / 2, canvas.height / 2);
  draw(c);
  return canvas;
}

function disc(c: Ctx, radius: number, fill: string | CanvasGradient): void {
  c.beginPath();
  c.arc(0, 0, radius, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

/** Soft light spilling out around the bubble. `color` is "r, g, b". */
const glow = (color: string) => layer((c) => {
  const light = c.createRadialGradient(0, 0, R * 0.7, 0, 0, R * ROOM_FOR_GLOW);
  light.addColorStop(0, `rgba(${color}, 0)`);
  light.addColorStop(0.36, `rgba(${color}, 0.75)`);
  light.addColorStop(1, `rgba(${color}, 0)`);
  disc(c, R * ROOM_FOR_GLOW, light);
});

/** The bubble's skin: clear in the middle, denser towards the rim, with shade low on the right. */
const skin = (color: string) => layer((c) => {
  const body = c.createRadialGradient(-R * 0.2, -R * 0.25, R * 0.2, 0, 0, R);
  body.addColorStop(0, `rgba(${color}, 0.04)`);
  body.addColorStop(0.65, `rgba(${color}, 0.16)`);
  body.addColorStop(0.9, `rgba(${color}, 0.5)`);
  body.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
  disc(c, R, body);
});

/** Oily rainbow colours just inside the rim. This layer turns. */
const sheen = layer((c) => {
  c.lineCap = 'round';
  c.filter = 'blur(5px)'; // Browsers without filters just get crisper bands.
  const colors = ['255, 95, 196', '255, 225, 90', '110, 255, 190', '90, 200, 255', '180, 120, 255'];
  colors.forEach((color, i) => {
    const start = (i / colors.length) * Math.PI * 2;
    for (const [radius, width, alpha] of [[0.86, 20, 0.5], [0.7, 14, 0.25]]) {
      c.strokeStyle = `rgba(${color}, ${alpha})`;
      c.lineWidth = width;
      c.beginPath();
      c.arc(0, 0, R * radius, start + radius * 4, start + radius * 4 + 1.15);
      c.stroke();
    }
  });
});

/** Reflections of a light up on the left. These stay put, which is what makes it look like a ball. */
const shine = layer((c) => {
  c.save();
  c.rotate(-0.72);
  c.translate(0, -R * 0.66);
  c.scale(1, 0.42);
  const window = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.4);
  window.addColorStop(0, 'rgba(255, 255, 255, 1)');
  window.addColorStop(0.55, 'rgba(255, 255, 255, 0.75)');
  window.addColorStop(1, 'rgba(255, 255, 255, 0)');
  disc(c, R * 0.4, window);
  c.restore();
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  c.lineWidth = 8;
  c.beginPath();
  c.arc(0, 0, R * 0.84, 0.45, 1.15);
  c.stroke();
  c.translate(R * 0.2, -R * 0.74);
  disc(c, 7, 'rgba(255, 255, 255, 0.95)');
});

const COLORS = { strong: '110, 235, 255', weak: '255, 85, 120' };
const BUBBLES = {
  strong: { glow: glow(COLORS.strong), skin: skin(COLORS.strong) },
  weak: { glow: glow(COLORS.weak), skin: skin(COLORS.weak) },
};

/** A glowing bubble. `weak` turns it red; `jolt` goes from 1 to 0 after a knock and makes it wobble. */
export function drawBubbleShield(ctx: Ctx, x: number, y: number, radius: number, tick: number, weak: boolean, jolt: number): void {
  const look = weak ? BUBBLES.weak : BUBBLES.strong;
  const size = radius * ROOM_FOR_GLOW;
  const put = (image: HTMLCanvasElement) => ctx.drawImage(image, -size, -size, size * 2, size * 2);
  const wobble = Math.sin(tick * 0.09) * 0.025 + Math.sin(tick * 0.8) * 0.13 * jolt;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1 + wobble, 1 - wobble);
  ctx.globalAlpha = Math.min(1, 0.7 + Math.sin(tick * 0.07) * 0.2 + jolt * 0.3);
  put(look.glow);
  ctx.globalAlpha = 1;
  put(look.skin);
  ctx.save();
  ctx.rotate(tick * 0.02);
  put(sheen);
  ctx.restore();
  put(shine);
  ctx.restore();
}

/** A round patch of light, for putting behind things. */
function halo(color: string): HTMLCanvasElement {
  return layer((c) => {
    const light = c.createRadialGradient(0, 0, 0, 0, 0, R * ROOM_FOR_GLOW);
    light.addColorStop(0, `rgba(${color}, 0.9)`);
    light.addColorStop(0.4, `rgba(${color}, 0.4)`);
    light.addColorStop(1, `rgba(${color}, 0)`);
    disc(c, R * ROOM_FOR_GLOW, light);
  });
}

const HALOS = { gold: halo('255, 226, 90'), orange: halo('255, 140, 30') };

export function drawHalo(ctx: Ctx, color: keyof typeof HALOS, x: number, y: number, radius: number): void {
  ctx.drawImage(HALOS[color], x - radius, y - radius, radius * 2, radius * 2);
}

/** A coin turning on the spot, in a pool of light. */
export function drawToken(ctx: Ctx, x: number, y: number, tick: number): void {
  drawHalo(ctx, 'gold', x, y, 17 + Math.sin(tick * 0.1) * 2);
  const turn = Math.cos(tick * 0.07);
  // Never quite edge-on, so it's always easy to spot.
  stamp(ctx, ART.token, x, y, 1.1, 0, 0.3 + 0.7 * Math.abs(turn));
}

/** Fiery streak behind a sped-up burger; it gets longer with every turbo. */
export function drawTurboTrail(ctx: Ctx, x: number, y: number, vx: number, vy: number, turbo: number, tick: number): void {
  const length = 9 + turbo * 5 + Math.sin(tick * 0.9 + x) * 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(vy, vx));
  for (const [reach, half, color] of [[1, 5, 'rgba(255, 95, 40, 0.55)'], [0.65, 3, 'rgba(255, 230, 90, 0.8)']] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-2, -half);
    ctx.quadraticCurveTo(-length * 0.6 * reach, -half, -4 - length * reach, 0);
    ctx.quadraticCurveTo(-length * 0.6 * reach, half, -2, half);
    ctx.fill();
  }
  ctx.restore();
}

/** Small picture of a power-up for the bar along the bottom. */
export function drawPowerIcon(ctx: Ctx, power: PowerUp, hero: Hero, x: number, y: number, tick: number): void {
  if (power === 'piglet') stamp(ctx, ART.heroes[hero].up, x, y, 0.36);
  else if (power === 'rings') stamp(ctx, ART.ring, x, y, 0.95);
  else if (power === 'shield') drawBubbleShield(ctx, x, y, 5, tick, false, 0);
  else {
    ctx.save();
    ctx.translate(x + 3, y);
    ctx.scale(0.6, 0.6);
    drawTurboTrail(ctx, 0, 0, 1, 0, 0, tick);
    stamp(ctx, ART.burgers[0], 2, 0, 0.9);
    ctx.restore();
  }
}
