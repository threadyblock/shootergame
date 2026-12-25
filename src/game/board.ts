import { INSET, UI_HEIGHT, UI_WIDTH } from '../config';
import { useGraphics } from './art';
import { drawBackground } from './background';
import type { Hero } from './heroes';
import { BOARD_TITLE, drawLogo, ENTRY_TITLE } from './logo';
import { BOARD_SIZE } from './leaderboard';
import { drawHero, drawText } from './render';
import type { Scores } from './scores';

const MEDALS = ['#ffe81f', '#e4ecff', '#ffb070'];

/** The top 10. `celebrate` picks out the score that was just entered. */
export function drawBoard(ctx: CanvasRenderingContext2D, tick: number, scores: Scores, hero: Hero, celebrate: boolean, prompt?: string): void {
  const [left, right] = [UI_WIDTH / 2 - 92, UI_WIDTH / 2 + 92];
  useGraphics(1);
  drawBackground(ctx, tick, 'sunset');
  drawLogo(ctx, BOARD_TITLE, UI_WIDTH / 2, 8, 1.9, true);
  ctx.fillStyle = 'rgba(36, 10, 63, 0.62)';
  ctx.beginPath();
  ctx.roundRect(left - 10, 37, right - left + 20, 147, 6);
  ctx.fill();
  for (let i = 0; i < BOARD_SIZE; i++) {
    const entry = scores.entries[i];
    const y = 47 + i * 14;
    const mine = celebrate && i === scores.rank;
    if (mine) {
      ctx.fillStyle = `rgba(255, 95, 196, ${0.55 + Math.sin(tick * 0.15) * 0.25})`;
      ctx.fillRect(left - 6, y - 7, right - left + 12, 14);
    }
    const color = mine ? '#ffffff' : entry ? MEDALS[i] ?? '#ffd6f2' : 'rgba(255, 255, 255, 0.35)';
    drawText(ctx, String(i + 1), left + 14, y, color, 10, 'right');
    drawText(ctx, entry?.name ?? '---', left + 28, y, color, 10);
    drawText(ctx, entry ? String(entry.score).padStart(6, '0') : '------', right, y, color, 10, 'right');
  }
  const bob = Math.sin(tick * 0.06) * 6;
  drawHero(ctx, hero, 46 + INSET.left, 108 + bob, tick, 1.3);
  drawHero(ctx, hero, UI_WIDTH - 46 - INSET.right, 108 - bob, tick + 12, 1.3);
  if (celebrate && scores.state === 'saving') drawText(ctx, 'SAVING...', UI_WIDTH / 2, UI_HEIGHT - 13, '#ffffff', 9, 'center');
  else {
    if (celebrate && scores.state === 'unsent') drawText(ctx, 'NO INTERNET! WE’LL ADD YOUR SCORE NEXT TIME', UI_WIDTH / 2, UI_HEIGHT - 23, '#ffe07a', 7, 'center');
    if (prompt && tick % 60 < 40) drawText(ctx, prompt, UI_WIDTH / 2, UI_HEIGHT - 11, '#ffffff', 10, 'center');
  }
}

/** Behind the box for typing a name. */
export function drawEntry(ctx: CanvasRenderingContext2D, tick: number, score: number, hero: Hero): void {
  useGraphics(1);
  drawBackground(ctx, tick, 'sunset');
  drawLogo(ctx, ENTRY_TITLE, UI_WIDTH / 2, 8, 1.9, true);
  drawText(ctx, String(score).padStart(6, '0'), UI_WIDTH / 2, 44, '#ffffff', 13, 'center');
  drawHero(ctx, hero, UI_WIDTH / 2, 178 + Math.sin(tick * 0.08) * 5, tick, 1.5);
}
