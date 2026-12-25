import { HEIGHT, WIDTH } from '../config';
import type { Audio } from '../engine/audio';
import type { Input } from '../engine/input';
import { drawBackground, drawText, drawWorld } from './render';
import { STAGE_1 } from './stage';
import { World } from './world';

const HIGH_SCORE_KEY = 'shootergame.highScore';

function loadHighScore(): number {
  try {
    return Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0;
  } catch {
    return 0; // Storage can be blocked, e.g. in private windows.
  }
}

function saveHighScore(score: number): void {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    // Playing without a saved high score is fine.
  }
}

/** Title -> playing <-> paused -> game over -> title. */
export class Game {
  screen: 'title' | 'playing' | 'paused' | 'gameover' = 'title';
  world = new World(STAGE_1);
  private highScore = loadHighScore();
  private tick = 0;

  constructor(private input: Input, private audio: Audio) {}

  pause(): void {
    if (this.screen === 'playing') this.screen = 'paused';
  }

  step(): void {
    const { input } = this;
    input.poll();
    this.tick++;
    if (input.pressed('mute')) this.audio.muted = !this.audio.muted;

    switch (this.screen) {
      case 'title':
        if (input.pressed('start') || input.pressed('fire')) {
          this.world = new World(STAGE_1);
          this.screen = 'playing';
        }
        break;
      case 'paused':
        if (input.pressed('start')) this.screen = 'playing';
        break;
      case 'gameover':
        if (input.pressed('start')) this.screen = 'title';
        break;
      case 'playing':
        if (input.pressed('start')) {
          this.screen = 'paused';
          break;
        }
        this.world.step(input);
        for (const sound of this.world.sounds.splice(0)) this.audio.play(sound);
        this.highScore = Math.max(this.highScore, this.world.score);
        if (this.world.gameOver) {
          saveHighScore(this.highScore);
          this.screen = 'gameover';
        }
        break;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const line = (text: string, y: number, color?: string, size?: number) =>
      drawText(ctx, text, WIDTH / 2, y, color, size, 'center');

    if (this.screen === 'title') {
      drawBackground(ctx, this.tick);
      line('SHOOTERGAME', 66, '#7ad7ff', 30);
      if (this.tick % 60 < 40) line('PRESS ENTER', 108, '#ffe07a', 10);
      line('MOVE  ARROWS / WASD', 138, '#a9b8e8');
      line('FIRE  SPACE / Z     POWER UP  X / SHIFT', 150, '#a9b8e8');
      line('PAUSE  P / ENTER    MUTE  M', 162, '#a9b8e8');
      line(`HI ${String(this.highScore).padStart(6, '0')}`, 190);
      return;
    }
    drawWorld(ctx, this.world, this.highScore);
    if (this.screen === 'playing') return;
    ctx.fillStyle = 'rgba(5, 6, 15, 0.6)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    if (this.screen === 'paused') line('PAUSED', HEIGHT / 2, '#ffe07a', 16);
    else {
      line('GAME OVER', HEIGHT / 2 - 10, '#ff4d5e', 20);
      line('PRESS ENTER', HEIGHT / 2 + 14, '#ffe07a', 10);
    }
  }
}
