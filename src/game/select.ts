import { UI_HEIGHT, UI_WIDTH } from '../config';
import { ART, silhouette, stamp, useGraphics } from './art';
import { drawBackground } from './background';
import { drawHalo } from './effects';
import { HERO_NAMES, HERO_ROWS, HEROES, type Hero, isBoss } from './heroes';
import { drawHero, drawText } from './render';

const CARD = { height: 68, top: 38, gap: 8 };
const ROW_WIDTH = 340;

/** Where a hero's card is, by its centre and size. */
function cardOf(hero: Hero): { x: number; y: number; width: number } {
  const row = HERO_ROWS.findIndex((heroes) => heroes.includes(hero));
  const heroes = HERO_ROWS[row];
  const width = (ROW_WIDTH - CARD.gap * (heroes.length - 1)) / heroes.length;
  return {
    x: UI_WIDTH / 2 + (heroes.indexOf(hero) - (heroes.length - 1) / 2) * (width + CARD.gap),
    y: CARD.top + CARD.height / 2 + row * (CARD.height + CARD.gap),
    width,
  };
}

/** The hero whose card is at a point, given as fractions of the screen. */
export function heroAt(point: { x: number; y: number }): Hero | undefined {
  const [px, py] = [point.x * UI_WIDTH, point.y * UI_HEIGHT];
  return HERO_NAMES.find((hero) => {
    const { x, y, width } = cardOf(hero);
    return Math.abs(px - x) <= width / 2 && Math.abs(py - y) <= CARD.height / 2;
  });
}

export interface SelectView {
  selected: Hero;
  bossesUnlocked: boolean;
  /** Whether the player has just won, and is choosing who carries on. */
  replaying: boolean;
  touch: boolean;
  /** From 1 to 0 on each beat of the music. */
  beat: number;
  /** Steps since the choice was made, while the hero celebrates. */
  chosenFor?: number;
}

export function drawSelectScreen(ctx: CanvasRenderingContext2D, tick: number, view: SelectView): void {
  const { selected, bossesUnlocked, replaying, touch, beat, chosenFor } = view;
  useGraphics(1);
  drawBackground(ctx, tick, 'sunset');
  drawText(ctx, replaying ? 'NOW PLAY AS A BOSS!' : 'CHOOSE YOUR HERO!', UI_WIDTH / 2, 20, '#ffe81f', 20, 'center');

  for (const hero of HERO_NAMES) {
    const on = hero === selected;
    const locked = isBoss(hero) && !bossesUnlocked;
    const { x, y: middle, width } = cardOf(hero);
    ctx.globalAlpha = chosenFor !== undefined && !on ? 0.35 : 1;
    ctx.fillStyle = on ? 'rgba(75, 34, 117, 0.9)' : 'rgba(36, 10, 63, 0.6)';
    ctx.strokeStyle = on ? '#ffe81f' : locked ? '#6d4c94' : '#b98ae6';
    ctx.lineWidth = on ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(x - width / 2, middle - CARD.height / 2, width, CARD.height, 9);
    ctx.fill();
    ctx.stroke();

    let y = middle - 7;
    if (locked) {
      stamp(ctx, silhouette(ART.heroes[hero].up), x, y, 1.15);
      drawText(ctx, '?', x, y, '#ffe07a', 18, 'center');
      drawText(ctx, 'LOCKED', x, middle + 26, '#b98ae6', 9, 'center');
      ctx.globalAlpha = 1;
      continue;
    }
    if (on) {
      drawHalo(ctx, 'gold', x, y, 32 + Math.sin(tick * 0.08) * 2);
      y += Math.sin(tick * 0.1) * 2;
      if (chosenFor !== undefined) y -= Math.abs(Math.sin(chosenFor * 0.16)) * 10;
      for (let p = 0; p < 3; p++) {
        const t = ((tick + p * 16) % 48) / 48;
        ctx.globalAlpha = 0.7 * (1 - t);
        stamp(ctx, ART.puff, x - 24 - t * 9, y + 5 + Math.sin(p * 2) * 2, 0.2 + t * 0.4, t);
      }
      ctx.globalAlpha = 1;
    }
    // Only the highlighted one flaps.
    drawHero(ctx, hero, x, y, on ? tick : 0, (on ? 1.3 : 1.15) + beat ** 3 * 0.12);
    drawText(ctx, HEROES[hero].name, x, middle + 26, on ? '#ffe81f' : '#ffffff', 10, 'center');
    ctx.globalAlpha = 1;
  }

  if (chosenFor !== undefined) return;
  if (!bossesUnlocked) drawText(ctx, 'BEAT THE GAME TO UNLOCK THE BOSSES!', UI_WIDTH / 2, 190, '#ffe07a', 8, 'center');
  if (tick % 60 < 45) {
    drawText(ctx, touch ? 'TAP ONE TO PLAY' : 'ARROWS TO CHOOSE   ENTER TO PLAY', UI_WIDTH / 2, bossesUnlocked ? 198 : 204, '#ffffff', 10, 'center');
  }
}
