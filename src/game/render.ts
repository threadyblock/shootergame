import { HUD_HEIGHT, PLAY_HEIGHT, ROOM, UI_PLAY_HEIGHT, UI_WIDTH, WIDTH } from '../config';
import { ART, drawBoss, drawBubble, stamp } from './art';
import { drawBackground, THEMES } from './background';
import { BOSSES } from './bosses';
import { BUTTERFLIES, type Butterfly } from './cast';
import { BURGERS, isAvailable, METER } from './powerups';
import type { Boss, Enemy } from './types';
import { BOSS_CHANNEL, BOSS_PLATE_X, bossHealth, FIGHTS_PER_LEVEL, isBossTalking, type World } from './world';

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
  const { ground: groundColor, edge: edgeColors } = THEMES[world.stage.theme];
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
    ctx.fillStyle = groundColor;
    ctx.fill(ground);
    ctx.lineWidth = 5;
    ctx.strokeStyle = edgeColors[0];
    ctx.stroke(outline);
    ctx.lineWidth = 2;
    ctx.strokeStyle = edgeColors[1];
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
  drawText(ctx, `HI ${String(highScore).padStart(6, '0')}`, UI_WIDTH / 2, 8, '#ffe45c', 8, 'center');
  drawText(ctx, `PIGS ${world.lives}  ${world.stageTitle}`, UI_WIDTH - 6, 8, '#ffffff', 8, 'right');

  ctx.fillStyle = '#240a3f';
  ctx.fillRect(0, UI_PLAY_HEIGHT, UI_WIDTH, HUD_HEIGHT);
  const middle = UI_PLAY_HEIGHT + HUD_HEIGHT / 2;
  stamp(ctx, ART.burgers[loadout.burger], 12, middle, 0.8);
  drawText(ctx, BURGERS[loadout.burger].name, 23, middle + 0.5, '#ffe45c', 8, 'left', false);

  const slot = (UI_WIDTH - BURGER_CELL) / METER.length;
  METER.forEach((power, i) => {
    const selected = loadout.cursor === i;
    const x = BURGER_CELL + i * slot;
    ctx.fillStyle = selected ? '#ffb02e' : '#4b2275';
    ctx.fillRect(x + 2, UI_PLAY_HEIGHT + 2, slot - 4, HUD_HEIGHT - 4);
    // Blank label means maxed out or already in use.
    if (isAvailable(loadout, power)) {
      drawText(ctx, power.toUpperCase(), x + slot / 2, middle + 0.5, selected ? '#240a3f' : '#e3c8ff', 8, 'center', false);
    }
  });
}

const isButterfly = (look: Enemy['look']): look is Butterfly => (BUTTERFLIES as readonly string[]).includes(look);

function drawEnemy(ctx: Ctx, { kind, look, x, y, age }: Enemy): void {
  if (!isButterfly(look)) {
    const wobble = kind === 'turret' ? 0 : Math.sin(age * 0.12) * (kind === 'fan' ? 0.3 : 0.1);
    stamp(ctx, ART.food[look], x, y, 1, wobble);
    return;
  }
  const resting = kind === 'turret';
  let height = y;
  if (resting) {
    // Sit on a daisy, growing up from the floor or down from the ceiling.
    const up = look === 'perched' ? 1 : -1;
    stamp(ctx, ART.daisy, x, y + up * 3, 1, up === 1 ? 0 : Math.PI);
    height -= up * 6;
  }
  const flap = 0.74 + 0.26 * Math.sin(age * (resting ? 0.08 : 0.35));
  const tilt = resting ? 0 : Math.sin(age * 0.06) * 0.2;
  stamp(ctx, ART.wings[look], x, height, 1.15, tilt, flap);
  stamp(ctx, ART.butterflyBody, x, height, 1, tilt);
}

export function drawWorld(ctx: Ctx, world: World, highScore: number): void {
  const { boss, tick } = world;
  drawBackground(ctx, tick, world.stage.theme);

  ctx.save();
  ctx.scale(1 / ROOM, 1 / ROOM);
  drawTerrain(ctx, world);
  for (const t of world.tokens) stamp(ctx, ART.token, t.x, t.y, 1 + Math.sin(tick * 0.1) * 0.08);
  for (const e of world.enemies) drawEnemy(ctx, e);
  if (boss) {
    ctx.save();
    ctx.translate(boss.x, boss.y);
    drawBoss(ctx, boss.name, {
      mouth: BOSS_CHANNEL,
      teeth: boss.plates.map((hp, i) => ({ x: BOSS_PLATE_X[i], alive: hp > 0 })),
      hurt: 1 - boss.hp / boss.maxHp,
      age: boss.age,
      talking: isBossTalking(boss),
    });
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
  ctx.restore();

  if (boss) drawBossHealth(ctx, boss, world.stage.finale);
  if (boss && isBossTalking(boss)) drawBossLine(ctx, boss, world.stage.finale);
  if (world.announcing > 0 && !boss) {
    ctx.globalAlpha = Math.min(1, world.announcing / 30);
    drawText(ctx, world.stageTitle, UI_WIDTH / 2, UI_PLAY_HEIGHT * 0.36, '#ffe81f', 30, 'center');
    ctx.globalAlpha = 1;
  }
  drawHud(ctx, world, highScore);
}

function drawBossHealth(ctx: Ctx, boss: Boss, finale = false): void {
  const [width, height, y] = [140, 6, 25];
  const x = (UI_WIDTH - width) / 2;
  const health = bossHealth(boss);
  drawText(ctx, `${BOSSES[boss.name].title}  ${finale ? 'FINAL BOSS' : `FIGHT ${boss.fight}/${FIGHTS_PER_LEVEL}`}`, UI_WIDTH / 2, 19, '#ffffff', 7, 'center');
  ctx.fillStyle = '#240a3f';
  ctx.beginPath();
  ctx.roundRect(x - 1.5, y - 1.5, width + 3, height + 3, 4);
  ctx.fill();
  ctx.fillStyle = health > 0.5 ? '#5fe07a' : health > 0.25 ? '#ffc93c' : '#ff4d5e';
  ctx.beginPath();
  ctx.roundRect(x, y, width * health, height, 3);
  ctx.fill();
}

/** The boss's introduction, wrapped to short lines, and which fight this is. */
function drawBossLine(ctx: Ctx, { name, fight, final }: Boss, finale = false): void {
  const lines: string[] = BOSSES[name].line.match(/.{1,19}(\s|$)/g) ?? [];
  lines.push(finale ? 'FINAL BOSS!' : `${final ? 'FINAL FIGHT' : 'FIGHT'} ${fight}/${FIGHTS_PER_LEVEL}!`);
  const [x, y, width] = [118, 36, 152];
  drawBubble(ctx, x, y, width, lines.length * 14 + 10);
  lines.forEach((text, i) => {
    drawText(ctx, text.trim(), x + width / 2, y + 12.5 + i * 14, i === lines.length - 1 ? '#d6246e' : '#3b1233', 11, 'center', false);
  });
}
