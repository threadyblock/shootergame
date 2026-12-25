import { UI_HEIGHT, UI_PLAY_HEIGHT, UI_WIDTH } from '../config';

type Ctx = CanvasRenderingContext2D;

const SUN = { x: 0, y: UI_PLAY_HEIGHT * 0.66, r: 40 };
const RAYS = 14;

interface Theme {
  /** Sky from top to horizon: [position, hue, saturation, lightness]. */
  sky: [number, number, number, number][];
  sun: [string, string, string];
  rays: string;
  /** Hue of a ripple, given how far it has spread from the sun. */
  ripple: (spread: number, tick: number) => number;
  /** Furthest wave's hue, and the change for each nearer one. */
  waves: [hue: number, step: number];
  ground: string;
  /** Outer and inner lines along the edge of the ground. */
  edge: [string, string];
}

export const THEMES = {
  sunset: {
    sky: [[0, 258, 70, 24], [0.3, 292, 68, 36], [0.55, 332, 78, 50], [0.78, 376, 92, 58], [1, 402, 96, 62]],
    sun: ['#fff2a0', '#ffb347', '#ff4f8b'],
    rays: 'rgba(255, 225, 130, 0.11)',
    ripple: (spread, tick) => 280 + spread * 1.2 + tick * 0.1,
    waves: [318, -18],
    ground: '#35125c',
    edge: ['#ff5fc4', '#6ff2d6'],
  },
  lagoon: {
    sky: [[0, 232, 72, 20], [0.3, 212, 78, 32], [0.55, 190, 78, 38], [0.78, 162, 66, 45], [1, 128, 60, 58]],
    sun: ['#f4ffd0', '#8ff5b0', '#22b8c4'],
    rays: 'rgba(200, 255, 210, 0.12)',
    ripple: (spread, tick) => 175 + Math.sin(spread * 0.035 + tick * 0.008) * 55,
    waves: [168, 16],
    ground: '#0a2a4d',
    edge: ['#2fd6a0', '#dcffd2'],
  },
  twilight: {
    sky: [[0, 256, 75, 15], [0.3, 266, 70, 28], [0.55, 276, 66, 42], [0.78, 284, 68, 58], [1, 292, 78, 74]],
    sun: ['#ffffff', '#e3b8ff', '#9a4dff'],
    rays: 'rgba(235, 205, 255, 0.12)',
    ripple: (spread, tick) => 278 + Math.sin(spread * 0.035 + tick * 0.008) * 26,
    waves: [276, -6],
    ground: '#240b45',
    edge: ['#a85cff', '#f3d9ff'],
  },
  rainbow: {
    sky: [[0, 232, 70, 15], [0.3, 252, 66, 27], [0.55, 288, 60, 40], [0.78, 322, 74, 55], [1, 342, 88, 72]],
    sun: ['#ffffff', '#ffd0ec', '#ff7ac0'],
    rays: 'rgba(255, 255, 255, 0.12)',
    ripple: (spread, tick) => spread * 3 + tick,
    waves: [318, -20],
    ground: '#35125c',
    edge: ['#ff5fc4', '#6ff2d6'],
  },
} satisfies Record<string, Theme>;
export type ThemeName = keyof typeof THEMES;

/**
 * Psychedelic sky. Everything drifts slowly and nothing flashes, both to keep the
 * action readable and to be comfortable for photosensitive players.
 */
export function drawBackground(ctx: Ctx, tick: number, themeName: ThemeName): void {
  const theme: Theme = THEMES[themeName];
  SUN.x = UI_WIDTH * 0.62;
  const drift = Math.sin(tick * 0.004) * 14;
  const sky = ctx.createLinearGradient(0, 0, 0, UI_PLAY_HEIGHT);
  for (const [at, hue, saturation, light] of theme.sky) {
    sky.addColorStop(at, `hsl(${hue + drift * (1 - at * 0.6)}, ${saturation}%, ${light}%)`);
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, UI_WIDTH, UI_HEIGHT);

  // Turning sun rays.
  ctx.fillStyle = theme.rays;
  for (let i = 0; i < RAYS; i++) {
    const angle = tick * 0.0015 + (i / RAYS) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(SUN.x, SUN.y);
    ctx.arc(SUN.x, SUN.y, 480, angle, angle + Math.PI / RAYS);
    ctx.fill();
  }

  // Rainbow ripples spreading out from the sun, fading as they go.
  ctx.lineWidth = 9;
  for (let i = 0; i < 8; i++) {
    const spread = (i * 30 + tick * 0.12) % 240;
    ctx.strokeStyle = `hsla(${theme.ripple(spread, tick)}, 90%, 65%, ${0.26 * (1 - spread / 240)})`;
    ctx.beginPath();
    for (let a = 0; a <= 64; a++) {
      const angle = (a / 64) * Math.PI * 2;
      const r = SUN.r + spread + Math.sin(angle * 6 + tick * 0.01 + i) * (2 + spread * 0.03);
      ctx.lineTo(SUN.x + Math.cos(angle) * r, SUN.y + Math.sin(angle) * r);
    }
    ctx.stroke();
  }

  // Striped retro sun.
  const sun = ctx.createLinearGradient(0, SUN.y - SUN.r, 0, SUN.y + SUN.r);
  theme.sun.forEach((color, i) => sun.addColorStop(i / 2, color));
  ctx.save();
  ctx.beginPath();
  // Clip away the stripes: they widen towards the horizon.
  ctx.rect(0, 0, UI_WIDTH, SUN.y);
  for (let i = 0; i < 6; i++) ctx.rect(0, SUN.y + i * 7 + 1 + i * 0.5, UI_WIDTH, 6 - i * 0.8);
  ctx.clip();
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, SUN.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rolling waves of colour along the horizon, nearest fastest.
  for (let layer = 0; layer < 4; layer++) {
    const base = UI_PLAY_HEIGHT - 44 + layer * 13;
    ctx.fillStyle = `hsla(${theme.waves[0] + layer * theme.waves[1] + drift}, 72%, ${44 - layer * 7}%, 0.8)`;
    ctx.beginPath();
    ctx.moveTo(0, UI_HEIGHT);
    for (let x = 0; x < UI_WIDTH + 6; x += 6) {
      const phase = x + tick * (0.12 + layer * 0.14);
      ctx.lineTo(x, base + Math.sin(phase * 0.022 + layer * 2) * 7 + Math.sin(phase * 0.051 + layer) * 3);
    }
    ctx.lineTo(UI_WIDTH + 6, UI_HEIGHT);
    ctx.fill();
  }
}
