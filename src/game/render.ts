import { BASE_UI_WIDTH, HUD_HEIGHT, INSET, PLAY_HEIGHT, ROOM, UI_PLAY_HEIGHT, UI_WIDTH, WIDTH } from '../config';
import { drawCheer } from './cheer';
import { ART, drawBoss, drawBubble, stamp, useGraphics, type Graphics } from './art';
import { drawBackground, THEMES } from './background';
import { BOSSES } from './bosses';
import { drawBubbleShield, drawHalo, drawPowerIcon, drawToken, drawTurboTrail } from './effects';
import { BUTTERFLIES, type Butterfly } from './cast';
import {
  BONUS_STEPS, DYLAN_BONUS, DYLAN_ENTERS, DYLAN_HP, DYLAN_INTRO, DYLAN_LINE,
} from './dylan';
import { HEROES, powerLabel, type Hero } from './heroes';
import { BURGERS, isAvailable, METER } from './powerups';
import type { Boss, Enemy } from './types';
import { bossRestX, BOSS_CHANNEL, BOSS_PLATE_X, bossHealth, CHEER_STEPS, FIGHTS_PER_LEVEL, FLASH_STEPS, isBossTalking, popProgress, SHIELD_JOLT_STEPS, UPGRADE_STEPS, type World } from './world';

type Ctx = CanvasRenderingContext2D;

const BURGER_CELL = 84;
const PARTY = ['#ffe81f', '#ff9fe0', '#6ff2d6', '#ffffff'];
/** Shown as each level starts. */
const UPGRADES = ['', 'GRAPHICS UPGRADE: SHADING!', 'GRAPHICS UPGRADE: NOW IN 3D!'];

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

export function drawHero(ctx: Ctx, hero: Hero, x: number, y: number, tick: number, scale = 1): void {
  const { up, down } = ART.heroes[hero];
  stamp(ctx, tick % 24 < 12 ? up : down, x, y, scale);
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
  const piglets = world.piglets();
  piglets.forEach((p, i) => drawHero(ctx, world.hero, p.x, p.y, tick + i * 7, 0.55));
  if (world.invulnerable > 0 && tick % 12 < 5) ctx.globalAlpha = 0.45;
  drawHero(ctx, world.hero, player.x, player.y, tick);
  ctx.globalAlpha = 1;
  if (loadout.shield === 0) return;
  const jolt = world.shieldJolt / SHIELD_JOLT_STEPS;
  const weak = loadout.shield <= 2;
  piglets.forEach((p, i) => drawBubbleShield(ctx, p.x, p.y, 12.5, tick + i * 40, weak, jolt));
  drawBubbleShield(ctx, player.x, player.y, 23, tick, weak, jolt);
}

function drawHud(ctx: Ctx, world: World, highScore: number): void {
  const { loadout } = world;
  drawText(ctx, `SCORE ${String(world.score).padStart(6, '0')}`, 6 + INSET.left, 8);
  drawText(ctx, `HI ${String(highScore).padStart(6, '0')}`, UI_WIDTH / 2, 8, '#ffe45c', 8, 'center');
  drawText(ctx, `${HEROES[world.hero].plural} ${world.lives}  ${world.stageTitle}`, UI_WIDTH - 6 - INSET.right, 8, '#ffffff', 8, 'right');

  ctx.fillStyle = '#240a3f';
  ctx.fillRect(0, UI_PLAY_HEIGHT, UI_WIDTH, HUD_HEIGHT);
  const middle = UI_PLAY_HEIGHT + HUD_HEIGHT / 2;
  stamp(ctx, ART.burgers[loadout.burger], 12 + INSET.left, middle, 0.8);
  drawText(ctx, BURGERS[loadout.burger].name, 23 + INSET.left, middle + 0.5, '#ffe45c', 8, 'left', false);

  const slot = (UI_WIDTH - INSET.left - INSET.right - BURGER_CELL) / METER.length;
  METER.forEach((power, i) => {
    const selected = loadout.cursor === i;
    const x = INSET.left + BURGER_CELL + i * slot;
    ctx.fillStyle = selected ? '#ffb02e' : '#4b2275';
    ctx.beginPath();
    ctx.roundRect(x + 2, UI_PLAY_HEIGHT + 2, slot - 4, HUD_HEIGHT - 4, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(x + 4, UI_PLAY_HEIGHT + 3, slot - 8, (HUD_HEIGHT - 4) * 0.35);
    // Blank label means maxed out or already in use.
    if (isAvailable(loadout, power)) {
      drawPowerIcon(ctx, power, world.hero, x + 13, middle, world.tick);
      drawText(ctx, powerLabel(power, world.hero), x + slot / 2 + 7, middle + 0.5, selected ? '#240a3f' : '#e3c8ff', 8, 'center', false);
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

/** Everything in the world, in one art style. */
function drawScene(ctx: Ctx, world: World, graphics: Graphics): void {
  const { boss, tick } = world;
  useGraphics(graphics);
  ctx.save();
  ctx.scale(1 / ROOM, 1 / ROOM);
  drawTerrain(ctx, world);
  for (const t of world.tokens) drawToken(ctx, t.x, t.y, tick);
  for (const e of world.enemies) drawEnemy(ctx, e);
  if (boss) {
    ctx.save();
    ctx.translate(boss.x, boss.y);
    if (boss.defeated !== undefined) {
      // Swell up like a balloon, shaking harder and harder.
      const pop = popProgress(boss);
      drawShockwaves(ctx, boss.defeated);
      ctx.translate(Math.sin(tick * 2.3) * 5 * pop, Math.cos(tick * 1.9) * 4 * pop);
      ctx.rotate(Math.sin(tick * 0.9) * 0.16 * pop);
      const swell = 1 + pop * pop * 0.55;
      ctx.scale(swell + Math.sin(tick * 0.7) * 0.05, swell - Math.sin(tick * 0.7) * 0.05);
    }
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
    if (s.kind === 'ring') drawHalo(ctx, 'orange', s.x, s.y, 13);
    else if (world.loadout.turbo > 0) drawTurboTrail(ctx, s.x, s.y, s.vx, s.vy, s.kind === 'fry' ? 0 : world.loadout.turbo, tick);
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
}

function drawShockwaves(ctx: Ctx, age: number): void {
  for (let i = 0; i < 3; i++) {
    const t = ((age + i * 15) % 45) / 45;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.6 * (1 - t)})`;
    ctx.lineWidth = 5 * (1 - t);
    ctx.beginPath();
    ctx.arc(0, 0, 30 + t * 90, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Sweep a line of light across the screen, with the old art style ahead of it and the new one behind. */
function drawUpgrade(ctx: Ctx, world: World): void {
  const x = Math.min(1, Math.max(0, (1 - world.upgrading / UPGRADE_STEPS - 0.1) / 0.75)) * (UI_WIDTH + 20) - 10;
  for (const [from, to, graphics] of [[x, UI_WIDTH, world.graphics - 1], [0, x, world.graphics]] as const) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(from, 0, Math.max(0, to - from), UI_PLAY_HEIGHT);
    ctx.clip();
    drawScene(ctx, world, graphics as Graphics);
    ctx.restore();
  }
  const glow = ctx.createLinearGradient(x - 22, 0, x + 6, 0);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0)');
  glow.addColorStop(0.8, 'rgba(255, 240, 160, 0.9)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 22, 0, 28, UI_PLAY_HEIGHT);
}

const BURST = ['#ff3d9a', '#ff8a1f', '#ffe81f', '#4fe36a', '#2fd3ff', '#9a5bff'];

/** Rainbow rays and flying stars bursting out from behind a beaten boss, filling the sky by the time it pops. */
function drawStarburst(ctx: Ctx, boss: Boss, age: number): void {
  const pop = Math.min(1, popProgress(boss));
  const reach = 40 + UI_WIDTH * 1.2 * Math.min(1, pop * 1.8) ** 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, UI_WIDTH, UI_PLAY_HEIGHT);
  ctx.clip();
  ctx.translate(boss.x / ROOM, boss.y / ROOM);

  // Two layers of spikes turning opposite ways. They turn slowly, so the colours swirl instead of strobing.
  for (const [rays, turn, size, alpha] of [[18, 0.012, 1, 0.75], [12, -0.018, 0.6, 0.6]]) {
    ctx.globalAlpha = alpha * Math.min(1, age / 12);
    const step = (Math.PI * 2) / rays;
    for (let i = 0; i < rays; i++) {
      const angle = i * step + age * turn;
      const length = reach * size * (i % 2 ? 0.75 : 1);
      ctx.fillStyle = BURST[i % BURST.length];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle - step * 0.42) * length, Math.sin(angle - step * 0.42) * length);
      ctx.lineTo(Math.cos(angle) * length * 1.25, Math.sin(angle) * length * 1.25);
      ctx.lineTo(Math.cos(angle + step * 0.42) * length, Math.sin(angle + step * 0.42) * length);
      ctx.fill();
    }
  }

  ctx.globalAlpha = 1;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 60 + pop * 70);
  glow.addColorStop(0, 'rgba(255, 255, 235, 0.95)');
  glow.addColorStop(1, 'rgba(255, 255, 235, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-140, -140, 280, 280);

  for (let i = 0; i < 26; i++) {
    const flight = age * (2 + (i % 5) * 0.5) - (i % 7) * 14;
    if (flight < 0) continue;
    const distance = flight % 380;
    const angle = i * 2.4;
    drawStar(ctx, Math.cos(angle) * distance, Math.sin(angle) * distance, 3 + distance * 0.022, age * 0.06 + i, i % 2 ? '#ffffff' : '#ffe81f');
  }
  ctx.restore();
}

function drawStar(ctx: Ctx, x: number, y: number, size: number, turn: number, color: string): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? size * 0.45 : size;
    const angle = (i * Math.PI) / 5 + turn;
    ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawVictory(ctx: Ctx, boss: Boss, hero: Hero, finale = false): void {
  const { defeated = 0, final, fight } = boss;
  const size = 26 * Math.min(1, defeated / 10) * (1 + Math.sin(defeated * 0.25) * 0.05);
  const left = FIGHTS_PER_LEVEL - fight;
  const [title, reward] = final
    ? [finale ? 'YOU DID IT!!!' : 'BOSS DEFEATED!', finale ? '+20000 POINTS' : '+10000 POINTS']
    : [`${fight} DOWN, ${left} TO GO!`, `+2000 POINTS AND A BONUS ${HEROES[hero].name}`];
  const color = PARTY[Math.floor(defeated / 8) % PARTY.length];
  drawText(ctx, title, UI_WIDTH * 0.4, 82, color, Math.max(1, size), 'center');
  if (defeated > 15) drawText(ctx, reward, UI_WIDTH * 0.4, 106, '#ffffff', 10, 'center');
}

export function drawWorld(ctx: Ctx, world: World, highScore: number): void {
  const { boss } = world;
  drawBackground(ctx, world.tick, world.stage.theme);
  if (boss?.defeated !== undefined) drawStarburst(ctx, boss, boss.defeated);
  if (world.upgrading > 0) drawUpgrade(ctx, world);
  else drawScene(ctx, world, world.graphics);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${(world.flash / FLASH_STEPS) * 0.85})`;
    ctx.fillRect(0, 0, UI_WIDTH, UI_PLAY_HEIGHT);
  }

  drawDylan(ctx, world);
  if (world.cheering > 0) drawCheer(ctx, CHEER_STEPS - world.cheering, world.cheering);
  if (boss?.defeated !== undefined) drawVictory(ctx, boss, world.hero, world.stage.finale);
  if (boss) drawBossHealth(ctx, boss, world.stage.finale);
  if (boss && isBossTalking(boss)) drawBossLine(ctx, boss, world.stage.finale);
  if (world.announcing > 0 && !boss) {
    ctx.globalAlpha = Math.min(1, world.announcing / 30);
    drawText(ctx, world.stageTitle, UI_WIDTH / 2, UI_PLAY_HEIGHT * 0.36, '#ffe81f', 30, 'center');
    if (world.loop === 0 && UPGRADES[world.stageIndex]) {
      drawText(ctx, UPGRADES[world.stageIndex], UI_WIDTH / 2, UI_PLAY_HEIGHT * 0.36 + 26, '#6ff2d6', 12, 'center');
    }
    ctx.globalAlpha = 1;
  }
  drawHud(ctx, world, highScore);
}

/** Dylan, in the spotlight while the game is stopped for him, and then his fight or his bonus. */
function drawDylan(ctx: Ctx, { dylan, bonus, tick }: World): void {
  if (bonus) {
    const pop = Math.min(1, bonus.age / 10);
    ctx.globalAlpha = Math.min(1, (BONUS_STEPS - bonus.age) / 20);
    drawText(ctx, `BONUS +${DYLAN_BONUS}!`, bonus.x / ROOM - 12, bonus.y / ROOM - bonus.age * 0.25, '#ffe81f', 1 + 17 * pop, 'center');
    ctx.globalAlpha = 1;
  }
  if (!dylan) return;
  const { age, hurt } = dylan;
  const [x, y] = [dylan.x / ROOM, dylan.y / ROOM];
  const frozen = age < DYLAN_INTRO;
  if (frozen) {
    ctx.fillStyle = `rgba(26, 7, 48, ${0.6 * Math.min(1, age / 15, (DYLAN_INTRO - age) / 15)})`;
    ctx.fillRect(0, 0, UI_WIDTH, UI_PLAY_HEIGHT);
    drawHalo(ctx, 'gold', x, y, 62);
  }
  // Extra large for his big moment.
  const spotlight = frozen ? Math.min(1, (DYLAN_INTRO - age) / 20) : 0;
  const talking = frozen && age >= DYLAN_ENTERS;
  const strut = talking ? Math.sin(age * 0.4) * 0.05 : Math.sin(age * 0.09) * 0.06;
  stamp(ctx, ART.dylan, x + (hurt ? Math.sin(tick * 2.5) * 2 : 0), y, (1 / ROOM) * (1 + spotlight * 0.5) * (1 + (talking ? Math.abs(strut) : 0)), strut);
  if (talking) {
    const [width, height] = [124, 46];
    const left = x - 68 - width;
    drawBubble(ctx, left, y - 52, width, height);
    drawText(ctx, DYLAN_LINE[0], left + width / 2, y - 39, '#3b1233', 12, 'center', false);
    drawText(ctx, DYLAN_LINE[1], left + width / 2, y - 20, '#d6246e', 16, 'center', false);
  }
  if (!frozen) drawMeter(ctx, 'DYLAN  BONUS FIGHT!', dylan.hp / DYLAN_HP);
}

function drawBossHealth(ctx: Ctx, boss: Boss, finale = false): void {
  drawMeter(ctx, `${BOSSES[boss.name].title}  ${finale ? 'FINAL BOSS' : `FIGHT ${boss.fight}/${FIGHTS_PER_LEVEL}`}`, bossHealth(boss));
}

/** How much fight somebody has left, from 1 down to 0. */
function drawMeter(ctx: Ctx, title: string, health: number): void {
  const [width, height, y] = [140, 6, 25];
  const x = (UI_WIDTH - width) / 2;
  drawText(ctx, title, UI_WIDTH / 2, 19, '#ffffff', 7, 'center');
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
  // Beside wherever the boss comes to rest.
  const [x, y, width] = [bossRestX() / ROOM - BASE_UI_WIDTH + 56 / ROOM + 118, 36, 152];
  drawBubble(ctx, x, y, width, lines.length * 14 + 10);
  lines.forEach((text, i) => {
    drawText(ctx, text.trim(), x + width / 2, y + 12.5 + i * 14, i === lines.length - 1 ? '#d6246e' : '#3b1233', 11, 'center', false);
  });
}
