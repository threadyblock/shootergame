import { HEIGHT, PLAY_HEIGHT, WIDTH } from '../config';

type Ctx = CanvasRenderingContext2D;

const SUN = { x: WIDTH * 0.62, y: PLAY_HEIGHT * 0.66, r: 40 };
const RAYS = 14;

/**
 * Psychedelic sunset. Everything drifts slowly and nothing flashes, both to keep the
 * action readable and to be comfortable for photosensitive players.
 */
export function drawBackground(ctx: Ctx, tick: number): void {
  const drift = Math.sin(tick * 0.004) * 14;
  const sky = ctx.createLinearGradient(0, 0, 0, PLAY_HEIGHT);
  sky.addColorStop(0, `hsl(${258 + drift}, 70%, 24%)`);
  sky.addColorStop(0.3, `hsl(${292 + drift}, 68%, 36%)`);
  sky.addColorStop(0.55, `hsl(${332 + drift}, 78%, 50%)`);
  sky.addColorStop(0.78, `hsl(${16 + drift * 0.6}, 92%, 58%)`);
  sky.addColorStop(1, `hsl(${42 + drift * 0.4}, 96%, 62%)`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Turning sun rays.
  ctx.fillStyle = 'rgba(255, 225, 130, 0.11)';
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
    ctx.strokeStyle = `hsla(${280 + spread * 1.2 + tick * 0.1}, 90%, 65%, ${0.26 * (1 - spread / 240)})`;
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
  sun.addColorStop(0, '#fff2a0');
  sun.addColorStop(0.5, '#ffb347');
  sun.addColorStop(1, '#ff4f8b');
  ctx.save();
  ctx.beginPath();
  // Clip away the stripes: they widen towards the horizon.
  ctx.rect(0, 0, WIDTH, SUN.y);
  for (let i = 0; i < 6; i++) ctx.rect(0, SUN.y + i * 7 + 1 + i * 0.5, WIDTH, 6 - i * 0.8);
  ctx.clip();
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, SUN.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rolling waves of colour along the horizon, nearest fastest.
  for (let layer = 0; layer < 4; layer++) {
    const base = PLAY_HEIGHT - 44 + layer * 13;
    ctx.fillStyle = `hsla(${318 - layer * 18 + drift}, 72%, ${44 - layer * 7}%, 0.8)`;
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT);
    for (let x = 0; x <= WIDTH; x += 6) {
      const phase = x + tick * (0.12 + layer * 0.14);
      ctx.lineTo(x, base + Math.sin(phase * 0.022 + layer * 2) * 7 + Math.sin(phase * 0.051 + layer) * 3);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.fill();
  }
}
