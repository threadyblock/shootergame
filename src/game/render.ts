import { HUD_HEIGHT, PLAY_HEIGHT, WIDTH } from '../config';
import { ART, drawAuntieSarah, drawBubble, stamp } from './art';
import { drawBackground } from './background';
import { BURGERS, isAvailable, METER } from './powerups';
import { BOSS_CHANNEL, BOSS_CORE_HP, BOSS_LINE, BOSS_PLATE_X, isBossTalking, type World } from './world';

type Ctx = CanvasRenderingContext2D;

const BURGER_CELL = 84;

/** Text with a dark outline, so it reads against the bright sky. */
export function drawText(
  ctx: Ctx, text: string, x: number, y: number, color = '#ffffff', size = 8, align: CanvasTextAlign = 'left', outline = true,
): void {
  ctx.font = `bold ${size}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.strokeStyle = '#3b1233';
    ctx.lineWidth = Math.max(2, size * 0.24);
    ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawPig(ctx: Ctx, x: number, y: number, tick: number, scale = 1): void {
  stamp(ctx, tick % 24 < 12 ? ART.pig.up : ART.pig.down, x, y, scale);
}

function drawTerrain(ctx: Ctx, world: World): void {
  const edge = (side: 'top' | 'bottom', wall: number) => {
    const outline = new Path2D();
    let visible = false;
    for (let x = -4; x <= WIDTH + 4; x += 4) {
      const y = world.gapAt(x)[side];
      if (y !== wall) visible = true;
      outline.lineTo(x, y);
    }
    if (!visible) return;
    const ground = new Path2D(outline);
    ground.lineTo(WIDTH + 4, wall);
    ground.lineTo(-4, wall);
    ctx.fillStyle = '#35125c';
    ctx.fill(ground);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ff5fc4';
    ctx.stroke(outline);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#6ff2d6';
    ctx.stroke(outline);
  };
  edge('top', 0);
  edge('bottom', PLAY_HEIGHT);
}

function drawPuffs(ctx: Ctx, world: World): void {
  for (const p of world.puffs) {
    const t = p.age / p.life;
    ctx.globalAlpha = 0.75 * (1 - t);
    stamp(ctx, ART.puff, p.x, p.y, (p.size / 10) * (0.5 + t), t);
  }
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx: Ctx, world: World): void {
  const { player, loadout, tick } = world;
  world.piglets().forEach((p, i) => drawPig(ctx, p.x, p.y, tick + i * 7, 0.55));
  if (world.invulnerable > 0 && tick % 12 < 5) ctx.globalAlpha = 0.45;
  drawPig(ctx, player.x, player.y, tick);
  ctx.globalAlpha = 1;
  if (loadout.shield > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.strokeStyle = loadout.shield > 2 ? '#d8fbff' : '#ff4d5e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y, 23, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawHud(ctx: Ctx, world: World, highScore: number): void {
  const { loadout } = world;
  drawText(ctx, `SCORE ${String(world.score).padStart(6, '0')}`, 6, 8);
  drawText(ctx, `HI ${String(highScore).padStart(6, '0')}`, WIDTH / 2, 8, '#ffe45c', 8, 'center');
  drawText(ctx, `PIGS ${world.lives}  LOOP ${world.loop + 1}`, WIDTH - 6, 8, '#ffffff', 8, 'right');

  ctx.fillStyle = '#240a3f';
  ctx.fillRect(0, PLAY_HEIGHT, WIDTH, HUD_HEIGHT);
  const middle = PLAY_HEIGHT + HUD_HEIGHT / 2;
  stamp(ctx, ART.burgers[loadout.burger], 12, middle, 0.8);
  drawText(ctx, BURGERS[loadout.burger].name, 23, middle + 0.5, '#ffe45c', 8, 'left', false);

  const slot = (WIDTH - BURGER_CELL) / METER.length;
  METER.forEach((power, i) => {
    const selected = loadout.cursor === i;
    const x = BURGER_CELL + i * slot;
    ctx.fillStyle = selected ? '#ffb02e' : '#4b2275';
    ctx.fillRect(x + 2, PLAY_HEIGHT + 2, slot - 4, HUD_HEIGHT - 4);
    // Blank label means maxed out or already in use.
    if (isAvailable(loadout, power)) {
      drawText(ctx, power.toUpperCase(), x + slot / 2, middle + 0.5, selected ? '#240a3f' : '#e3c8ff', 8, 'center', false);
    }
  });
}

export function drawWorld(ctx: Ctx, world: World, highScore: number): void {
  const { boss, tick } = world;
  drawBackground(ctx, tick);
  drawTerrain(ctx, world);
  for (const t of world.tokens) stamp(ctx, ART.token, t.x, t.y, 1 + Math.sin(tick * 0.1) * 0.08);
  for (const e of world.enemies) {
    const wobble = e.kind === 'turret' ? 0 : Math.sin(e.age * 0.12) * (e.kind === 'fan' ? 0.3 : 0.1);
    stamp(ctx, ART.produce[e.produce], e.x, e.y, 1, wobble);
  }
  if (boss) {
    ctx.save();
    ctx.translate(boss.x, boss.y);
    drawAuntieSarah(
      ctx, BOSS_CHANNEL, boss.plates.map((hp, i) => ({ x: BOSS_PLATE_X[i], alive: hp > 0 })),
      1 - boss.hp / BOSS_CORE_HP, boss.age, isBossTalking(boss),
    );
    ctx.restore();
  }
  for (const s of world.shots) {
    if (s.kind === 'burger') stamp(ctx, ART.burgers[s.level], s.x, s.y);
    else if (s.kind === 'fry') stamp(ctx, ART.fry, s.x, s.y, 1, Math.atan2(s.vy, s.vx));
    else stamp(ctx, ART.ring, s.x, s.y, 1, s.x * 0.2);
  }
  drawPuffs(ctx, world);
  if (world.respawning === 0 && !world.gameOver) drawPlayer(ctx, world);
  for (const b of world.bullets) stamp(ctx, ART.bullets[b.look], b.x, b.y);
  for (const p of world.particles) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.min(2.2, p.life * 0.15), 0, Math.PI * 2);
    ctx.fill();
  }
  if (boss && isBossTalking(boss)) drawBossLine(ctx);
  drawHud(ctx, world, highScore);
}

/** The boss's introduction, wrapped to three short lines. */
function drawBossLine(ctx: Ctx): void {
  const lines = BOSS_LINE.match(/.{1,19}(\s|$)/g) ?? [];
  const [x, y, width] = [104, 26, 152];
  drawBubble(ctx, x, y, width, lines.length * 14 + 10);
  lines.forEach((text, i) => {
    drawText(ctx, text.trim(), x + width / 2, y + 12.5 + i * 14, '#3b1233', 11, 'center', false);
  });
}
