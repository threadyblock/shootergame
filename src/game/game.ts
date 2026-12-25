import { HEIGHT, WIDTH } from '../config';
import type { Audio } from '../engine/audio';
import type { Input } from '../engine/input';
import { drawBackground } from './background';
import { drawPig, drawText, drawWorld } from './render';
import { STAGE_1 } from './stage';
import { World } from './world';

/** Steps before game over can be dismissed, so a frantic tap doesn't skip it. */
const GAME_OVER_HOLD = 45;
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
  private gameOverAt = 0;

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
        if (input.pressed('start') && this.tick - this.gameOverAt > GAME_OVER_HOLD) this.screen = 'title';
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
          this.gameOverAt = this.tick;
          this.screen = 'gameover';
        }
        break;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const line = (text: string, y: number, color?: string, size?: number) =>
      drawText(ctx, text, WIDTH / 2, y, color, size, 'center');

    const { touch } = this.input;
    if (this.screen === 'title') {
      drawBackground(ctx, this.tick);
      line('SHOOTERGAME', 82, '#ffe45c', 30);
      drawPig(ctx, WIDTH / 2, 40 + Math.sin(this.tick * 0.05) * 4, this.tick, 1.7);
      if (this.tick % 60 < 40) line(touch ? 'TAP TO START' : 'PRESS ENTER', 114, '#ffffff', 10);
      const help = touch
        ? ['DRAG ANYWHERE TO MOVE', 'YOUR PIG THROWS BURGERS BY ITSELF', 'TAP THE ROUND BUTTON TO POWER UP']
        : ['MOVE  ARROWS / WASD', 'THROW  SPACE / Z     POWER UP  X / SHIFT', 'PAUSE  P / ENTER    MUTE  M'];
      help.forEach((text, i) => line(text, 140 + i * 12, '#ffffff'));
      line(`HI ${String(this.highScore).padStart(6, '0')}`, 190);
      return;
    }
    drawWorld(ctx, this.world, this.highScore);
    if (this.screen === 'playing') return;
    ctx.fillStyle = 'rgba(36, 10, 63, 0.6)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    if (this.screen === 'paused') {
      line('PAUSED', HEIGHT / 2, '#ffe07a', 16);
      if (touch) line('TAP TO RESUME', HEIGHT / 2 + 18, '#ffe07a', 10);
    } else {
      line('GAME OVER', HEIGHT / 2 - 10, '#ff4d5e', 20);
      line(touch ? 'TAP TO CONTINUE' : 'PRESS ENTER', HEIGHT / 2 + 14, '#ffe07a', 10);
    }
  }
}
