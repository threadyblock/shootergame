import photoUrl from '../assets/dad.jpg';
import { BASE_UI_WIDTH, UI_PLAY_HEIGHT, UI_WIDTH } from '../config';
import { drawBubble } from './art';
import { drawText } from './render';

const photo = new Image();
photo.src = photoUrl;

/** What Dad says when a boss is beaten: how it's written, and how it's spoken. */
const WORDS = ['You smell', 'GRRRREAT!'];
export const CHEER_SPOKEN = 'You smell grrreat!';

const [X, RADIUS] = [236, 33];
const REST_Y = UI_PLAY_HEIGHT - RADIUS - 6;

/** Dad pops up from the bottom of the screen, cheers, and drops back down. */
export function drawCheer(ctx: CanvasRenderingContext2D, age: number, left: number): void {
  if (!photo.complete || !photo.naturalWidth) return;
  // Spring up past the resting place and settle.
  const t = Math.min(1, age / 18) - 1;
  const up = Math.min(1 + 2.7 * t ** 3 + 1.7 * t ** 2, left / 12);
  const y = REST_Y + (1 - up) * (RADIUS * 2 + 20);

  const across = (UI_WIDTH - BASE_UI_WIDTH) / 2;
  ctx.save();
  ctx.translate(X + across, y);
  ctx.rotate(Math.sin(age * 0.12) * 0.07);
  ctx.beginPath();
  ctx.arc(0, 0, RADIUS + 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe81f';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#3b1233';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, RADIUS, 0, Math.PI * 2);
  ctx.clip();
  // The part of the photo around the face.
  ctx.drawImage(photo, 34, 4, 188, 188, -RADIUS, -RADIUS, RADIUS * 2, RADIUS * 2);
  ctx.restore();

  if (age < 16 || left < 12) return;
  const [x, top, width] = [88 + across, REST_Y - 26, 96];
  drawBubble(ctx, x, top, width, 42);
  drawText(ctx, WORDS[0], x + width / 2, top + 14, '#3b1233', 11, 'center', false);
  drawText(ctx, WORDS[1], x + width / 2, top + 30, '#d6246e', 14, 'center', false);
}
