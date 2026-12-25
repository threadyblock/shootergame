import { UI_HEIGHT, UI_WIDTH } from '../config';
import { ART, stamp, useGraphics } from './art';
import { drawBackground } from './background';
import { drawHalo } from './effects';
import { HERO_NAMES, HEROES, type Hero } from './heroes';
import { drawHero, drawText } from './render';

const CARD = { width: 108, height: 116, top: 54, gap: 12 };
const cardX = (i: number) => UI_WIDTH / 2 + (i - (HERO_NAMES.length - 1) / 2) * (CARD.width + CARD.gap);

/** The hero whose card is at a point, given as fractions of the screen. */
export function heroAt({ x, y }: { x: number; y: number }): Hero | undefined {
  const [px, py] = [x * UI_WIDTH, y * UI_HEIGHT];
  if (py < CARD.top || py > CARD.top + CARD.height) return undefined;
  return HERO_NAMES.find((_, i) => Math.abs(px - cardX(i)) <= CARD.width / 2);
}

/** `beat` goes from 1 to 0 on each beat of the music. `chosenFor` counts steps since the choice was made, while the hero celebrates. */
export function drawSelectScreen(
  ctx: CanvasRenderingContext2D, tick: number, selected: Hero, touch: boolean, beat: number, chosenFor?: number,
): void {
  useGraphics(1);
  drawBackground(ctx, tick, 'sunset');
  drawText(ctx, 'CHOOSE YOUR HERO!', UI_WIDTH / 2, 30, '#ffe81f', 22, 'center');

  HERO_NAMES.forEach((hero, i) => {
    const on = hero === selected;
    const x = cardX(i);
    const middle = CARD.top + 52;
    ctx.globalAlpha = chosenFor !== undefined && !on ? 0.35 : 1;
    ctx.fillStyle = on ? 'rgba(75, 34, 117, 0.9)' : 'rgba(36, 10, 63, 0.6)';
    ctx.strokeStyle = on ? '#ffe81f' : '#b98ae6';
    ctx.lineWidth = on ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(x - CARD.width / 2, CARD.top, CARD.width, CARD.height, 10);
    ctx.fill();
    ctx.stroke();

    let y = middle;
    if (on) {
      drawHalo(ctx, 'gold', x, middle, 50 + Math.sin(tick * 0.08) * 3);
      y += Math.sin(tick * 0.1) * 3;
      if (chosenFor !== undefined) y -= Math.abs(Math.sin(chosenFor * 0.16)) * 14;
      for (let p = 0; p < 3; p++) {
        const t = ((tick + p * 16) % 48) / 48;
        ctx.globalAlpha = 0.7 * (1 - t);
        stamp(ctx, ART.puff, x - 34 - t * 12, y + 8 + Math.sin(p * 2) * 3, 0.3 + t * 0.6, t);
      }
      ctx.globalAlpha = 1;
    }
    // Only the highlighted one flaps.
    drawHero(ctx, hero, x, y, on ? tick : 0, (on ? 2.1 : 1.8) + beat ** 3 * 0.18);
    drawText(ctx, HEROES[hero].name, x, CARD.top + CARD.height - 14, on ? '#ffe81f' : '#ffffff', 13, 'center');
    ctx.globalAlpha = 1;
  });

  if (chosenFor === undefined && tick % 60 < 45) {
    drawText(ctx, touch ? 'TAP ONE TO PLAY' : 'ARROWS TO CHOOSE   ENTER TO PLAY', UI_WIDTH / 2, 190, '#ffffff', 10, 'center');
  }
}
