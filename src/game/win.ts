import { UI_HEIGHT, UI_WIDTH } from '../config';
import { ART, drawBoss, stamp, useGraphics } from './art';
import { drawBackground } from './background';
import type { Hero } from './heroes';
import { drawLogo, WIN_TITLE } from './logo';
import { BURGERS } from './powerups';
import { drawHero, drawText } from './render';
import { STAGES } from './stage';
import { BOSS_CHANNEL, BOSS_PLATE_X } from './world';

const CONFETTI = 90;
const COLORS = ['#ff5fc4', '#ffe81f', '#6ff2d6', '#ff8a1f', '#b06bff', '#7cf06a', '#ffffff'];

function drawConfetti(ctx: CanvasRenderingContext2D, age: number): void {
  for (let i = 0; i < CONFETTI; i++) {
    // Starts above the screen and keeps raining, each piece at its own pace.
    const y = ((i * 53) % 260) - 260 + age * (0.7 + (i % 5) * 0.18);
    if (y < -5) continue;
    ctx.save();
    ctx.translate(((i * 97) % UI_WIDTH) + Math.sin(age * 0.04 + i) * 8, y % (UI_HEIGHT + 10));
    ctx.rotate(age * 0.06 + i);
    ctx.scale(1, Math.cos(age * 0.1 + i));
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.fillRect(-2.5, -1.5, 5, 3);
    ctx.restore();
  }
}

/** The party for beating the last boss. `age` counts steps since it began. */
export function drawWinScreen(
  ctx: CanvasRenderingContext2D, age: number, score: number, hero: Hero, prompt: string | undefined,
): void {
  useGraphics(3);
  drawBackground(ctx, age, 'sunset');
  const line = (text: string, y: number, color: string, size: number) =>
    drawText(ctx, text, UI_WIDTH / 2, y, color, size, 'center');
  const pop = Math.min(1, age / 20);
  drawLogo(ctx, WIN_TITLE, UI_WIDTH / 2, 12, 2.8 * pop + 0.01, true);
  line('FART FEST CHAMPION!', 55, '#ff9fe0', 12);
  line(`SCORE ${String(score).padStart(6, '0')}`, 70, '#ffffff', 9);

  // The hero bounces in a ring of burgers, trailing farts, with little ones either side.
  const [x, y] = [UI_WIDTH / 2, 104 - Math.abs(Math.sin(age * 0.08)) * 8];
  for (let i = 0; i < 6; i++) {
    const t = ((age + i * 10) % 60) / 60;
    ctx.globalAlpha = 0.7 * (1 - t);
    stamp(ctx, ART.puff, x - 34 - t * 40, y + 6 + Math.sin(i * 2) * 6, 0.4 + t, t);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 8; i++) {
    const angle = age * 0.02 + (i / 8) * Math.PI * 2;
    stamp(ctx, ART.burgers[i % BURGERS.length], x + Math.cos(angle) * 122, 104 + Math.sin(angle) * 20, 0.9, Math.sin(age * 0.05 + i) * 0.3);
  }
  drawHero(ctx, hero, x, y, age, 1.5);
  drawHero(ctx, hero, x - 62, 108 - Math.abs(Math.sin(age * 0.1)) * 7, age + 6, 0.8);
  drawHero(ctx, hero, x + 62, 108 - Math.abs(Math.cos(age * 0.1)) * 7, age + 12, 0.8);

  // The bosses, now toothless, have cheered up and are singing along.
  STAGES.forEach(({ boss }, i) => {
    ctx.save();
    ctx.translate(UI_WIDTH / 2 + (i - (STAGES.length - 1) / 2) * 100, 162);
    ctx.rotate(Math.sin(age * 0.07 + i) * 0.12);
    ctx.scale(0.62, 0.62);
    drawBoss(ctx, boss, {
      mouth: BOSS_CHANNEL,
      teeth: BOSS_PLATE_X.map((toothX) => ({ x: toothX, alive: false })),
      hurt: 0,
      age: age + i * 5,
      talking: true,
    });
    ctx.restore();
  });
  drawConfetti(ctx, age);
  if (prompt && age % 60 < 40) line(prompt, 203, '#ffffff', 10);
}
