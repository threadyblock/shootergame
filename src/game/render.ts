import { HEIGHT, HUD_HEIGHT, PLAY_HEIGHT, WIDTH } from '../config';
import { isAvailable, METER } from './powerups';
import { SPRITES, type SpriteName } from './sprites';
import type { Boss } from './types';
import { BOSS_CHANNEL, BOSS_CORE_HP, BOSS_PLATE_X, type World } from './world';

type Ctx = CanvasRenderingContext2D;

const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 137.5) % WIDTH,
  y: (i * 71.3) % PLAY_HEIGHT,
  speed: 0.2 + (i % 3) * 0.25,
}));

export function drawText(
  ctx: Ctx, text: string, x: number, y: number, color = '#f4f7ff', size = 8, align: CanvasTextAlign = 'left',
): void {
  ctx.font = `bold ${size}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawBackground(ctx: Ctx, tick: number): void {
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (const s of STARS) {
    ctx.fillStyle = s.speed > 0.6 ? '#c9d6ff' : s.speed > 0.4 ? '#6f7da6' : '#3a4468';
    const x = (((s.x - tick * s.speed) % WIDTH) + WIDTH) % WIDTH;
    ctx.fillRect(Math.floor(x), Math.floor(s.y), 1, 1);
  }
}

function drawSprite(ctx: Ctx, name: SpriteName, x: number, y: number, flipY = false): void {
  const image = SPRITES[name];
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (flipY) ctx.scale(1, -1);
  ctx.drawImage(image, -image.width / 2, -image.height / 2);
  ctx.restore();
}

function drawTerrain(ctx: Ctx, world: World): void {
  for (let x = 0; x < WIDTH; x += 2) {
    const { top, bottom } = world.gapAt(x);
    // Subtle bands that move with the ground.
    const band = Math.floor((world.distance + x) / 12) % 2 === 0;
    ctx.fillStyle = band ? '#3b2a4a' : '#352544';
    if (top > 0) ctx.fillRect(x, 0, 2, top);
    if (bottom < PLAY_HEIGHT) ctx.fillRect(x, bottom, 2, PLAY_HEIGHT - bottom);
    ctx.fillStyle = '#a06bc4';
    if (top > 0) ctx.fillRect(x, top - 2, 2, 2);
    if (bottom < PLAY_HEIGHT) ctx.fillRect(x, bottom, 2, 2);
  }
}

function drawBoss(ctx: Ctx, b: Boss): void {
  ctx.save();
  ctx.translate(Math.round(b.x), Math.round(b.y));
  ctx.fillStyle = '#4d5a73';
  ctx.fillRect(-20, -28, 54, 56);
  ctx.fillStyle = '#9aa7bd';
  ctx.fillRect(-34, -28, 60, 8);
  ctx.fillRect(-34, 20, 60, 8);
  ctx.fillRect(-28, -16, 50, 8);
  ctx.fillRect(-28, 8, 50, 8);
  ctx.fillStyle = '#05060f';
  ctx.fillRect(-34, -BOSS_CHANNEL, 42, BOSS_CHANNEL * 2);
  b.plates.forEach((hp, i) => {
    if (hp <= 0) return;
    ctx.fillStyle = '#7ad7ff';
    ctx.fillRect(BOSS_PLATE_X[i], -BOSS_CHANNEL, 3, BOSS_CHANNEL * 2);
  });
  // The core flashes faster as it weakens.
  const rate = b.hp > BOSS_CORE_HP / 2 ? 16 : 6;
  ctx.fillStyle = b.age % rate < rate / 2 ? '#ff4d5e' : '#ff9b54';
  ctx.beginPath();
  ctx.arc(4, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx: Ctx, world: World): void {
  const { player, loadout, tick } = world;
  for (const o of world.options()) {
    ctx.fillStyle = '#ff9b54';
    ctx.beginPath();
    ctx.ellipse(o.x, o.y, 6, tick % 12 < 6 ? 4 : 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe07a';
    ctx.fillRect(Math.round(o.x) - 2, Math.round(o.y) - 1, 4, 2);
  }
  if (world.invulnerable > 0 && tick % 6 < 3) return;
  drawSprite(ctx, 'ship', player.x, player.y);
  ctx.fillStyle = tick % 4 < 2 ? '#ff9b54' : '#ffe07a';
  const flame = 3 + (tick % 4);
  ctx.fillRect(Math.round(player.x) - 10 - flame, Math.round(player.y), flame, 2);
  if (loadout.shield > 0) {
    ctx.strokeStyle = loadout.shield > 2 ? '#7ad7ff' : '#ff4d5e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y, 15, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawHud(ctx: Ctx, world: World, highScore: number): void {
  drawText(ctx, `SCORE ${String(world.score).padStart(6, '0')}`, 6, 8);
  drawText(ctx, `HI ${String(highScore).padStart(6, '0')}`, WIDTH / 2, 8, '#ffe07a', 8, 'center');
  drawText(ctx, `SHIPS ${world.lives}  LOOP ${world.loop + 1}`, WIDTH - 6, 8, '#f4f7ff', 8, 'right');

  ctx.fillStyle = '#0b0e1d';
  ctx.fillRect(0, PLAY_HEIGHT, WIDTH, HUD_HEIGHT);
  const slot = WIDTH / METER.length;
  METER.forEach((power, i) => {
    const selected = world.loadout.cursor === i;
    const available = isAvailable(world.loadout, power);
    ctx.fillStyle = selected ? '#ffb02e' : '#1d2747';
    ctx.fillRect(i * slot + 2, PLAY_HEIGHT + 2, slot - 4, HUD_HEIGHT - 4);
    // Blank label means maxed out or already equipped.
    if (available) {
      drawText(ctx, power.toUpperCase(), (i + 0.5) * slot, PLAY_HEIGHT + HUD_HEIGHT / 2 + 0.5,
        selected ? '#05060f' : '#a9b8e8', 8, 'center');
    }
  });
}

export function drawWorld(ctx: Ctx, world: World, highScore: number): void {
  drawBackground(ctx, world.tick);
  drawTerrain(ctx, world);
  for (const c of world.capsules) drawSprite(ctx, 'capsule', c.x, c.y);
  for (const e of world.enemies) drawSprite(ctx, e.kind, e.x, e.y, e.onCeiling);
  if (world.boss) drawBoss(ctx, world.boss);
  for (const s of world.shots) {
    ctx.fillStyle = s.kind === 'laser' ? '#7ad7ff' : s.kind === 'missile' ? '#ff9b54' : '#ffe07a';
    if (s.kind === 'double') {
      for (let i = -2; i <= 2; i++) ctx.fillRect(Math.round(s.x) + i, Math.round(s.y) - i, 2, 1);
    } else {
      ctx.fillRect(Math.round(s.x - s.hw), Math.round(s.y - 1), s.hw * 2, 2);
    }
  }
  if (world.respawning === 0 && !world.gameOver) drawPlayer(ctx, world);
  for (const b of world.bullets) {
    ctx.fillStyle = world.tick % 8 < 4 ? '#ff4d5e' : '#f4f7ff';
    ctx.fillRect(Math.round(b.x - b.hw), Math.round(b.y - b.hh), b.hw * 2, b.hh * 2);
  }
  for (const p of world.particles) {
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
  }
  drawHud(ctx, world, highScore);
}
