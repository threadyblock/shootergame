import { UI_HEIGHT, UI_WIDTH } from '../config';
import type { Audio } from '../engine/audio';
import type { Input } from '../engine/input';
import { ART, prepareArt, stamp, useGraphics } from './art';
import { BOSSES } from './bosses';
import { drawBackground } from './background';
import { CHEER_SPOKEN } from './cheer';
import { drawLogo, TITLE } from './logo';
import { BURGERS } from './powerups';
import { drawPig, drawText, drawWorld } from './render';
import { STAGES } from './stage';
import { drawWinScreen } from './win';
import { FIGHTS_PER_LEVEL, World } from './world';

/** Steps before each screen can be dismissed, so a frantic tap doesn't skip it. */
const GAME_OVER_HOLD = 45;
const WIN_HOLD = 120;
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

/** Title -> playing <-> paused -> game over -> title. Beating the last boss shows the win screen, then play goes on. */
export class Game {
  screen: 'title' | 'playing' | 'paused' | 'gameover' | 'won' = 'title';
  world = new World(STAGES);
  private highScore = loadHighScore();
  private tick = 0;
  /** When the game was last over or won. */
  private endedAt = 0;

  constructor(private input: Input, private audio: Audio) {
    // Draw the fancier art while the title screen is up, a moment apart to keep it smooth.
    setTimeout(() => prepareArt(2), 600);
    setTimeout(() => prepareArt(3), 1200);
  }

  pause(): void {
    if (this.screen === 'playing') this.screen = 'paused';
  }

  step(): void {
    const { input } = this;
    input.poll();
    this.tick++;
    if (input.pressed('mute')) this.audio.toggleMute();
    const paused = this.screen === 'paused';
    const { boss } = this.world;
    const facingBoss = boss && boss.defeated === undefined && (paused || this.screen === 'playing');
    this.audio.updateMusic(facingBoss ? 'spooky' : 'march', !paused);

    switch (this.screen) {
      case 'title':
        if (input.pressed('start') || input.pressed('fire')) {
          this.world = new World(STAGES);
          this.screen = 'playing';
        }
        break;
      case 'paused':
        if (input.pressed('start')) this.screen = 'playing';
        break;
      case 'gameover':
        if (input.pressed('start') && this.tick - this.endedAt > GAME_OVER_HOLD) this.screen = 'title';
        break;
      case 'won': {
        const age = this.tick - this.endedAt;
        if (input.pressed('start') && age > WIN_HOLD) this.screen = 'playing';
        else if (age % 90 === 60) this.audio.play(age % 360 === 330 ? 'blast' : 'toot');
        break;
      }
      case 'playing': {
        if (input.pressed('start')) {
          this.screen = 'paused';
          break;
        }
        const { loop } = this.world;
        this.world.step(input);
        for (const sound of this.world.sounds.splice(0)) {
          if (sound === 'cheer') this.audio.speak(CHEER_SPOKEN, 1);
          else if (sound !== 'taunt') this.audio.play(sound);
          else if (this.world.boss) {
            const { name, fight } = this.world.boss;
            const { line, pitch } = BOSSES[name];
            const count = this.world.stage.finale ? '' : ` Fight ${fight} of ${FIGHTS_PER_LEVEL}!`;
            this.audio.speak(line + count, pitch);
          }
        }
        this.highScore = Math.max(this.highScore, this.world.score);
        const won = this.world.loop > loop;
        if (won || this.world.gameOver) {
          saveHighScore(this.highScore);
          this.endedAt = this.tick;
          this.screen = won ? 'won' : 'gameover';
        }
        break;
      }
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const line = (text: string, y: number, color?: string, size?: number) =>
      drawText(ctx, text, UI_WIDTH / 2, y, color, size, 'center');

    const { touch } = this.input;
    if (this.screen === 'title') {
      useGraphics(1);
      drawBackground(ctx, this.tick, 'sunset');
      const [names, event, year] = TITLE;
      const bob = Math.sin(this.tick * 0.05) * 4;
      drawLogo(ctx, names, UI_WIDTH / 2, 9, 1.5, false);
      drawLogo(ctx, event, UI_WIDTH / 2, 38, 2.7, true);
      drawLogo(ctx, year, UI_WIDTH / 2, 78, 2.3, true);
      drawPig(ctx, 76, 90 + bob, this.tick, 1.5);
      stamp(ctx, ART.burgers[BURGERS.length - 1], UI_WIDTH - 76, 90 - bob, 1.9, Math.sin(this.tick * 0.03) * 0.2);
      if (this.tick % 60 < 40) line(touch ? 'TAP TO START' : 'PRESS ENTER', 122, '#ffffff', 10);
      const help = touch
        ? ['DRAG ANYWHERE TO MOVE', 'YOUR PIG THROWS BURGERS BY ITSELF', 'TAP THE ROUND BUTTON TO POWER UP']
        : ['MOVE  ARROWS / WASD', 'THROW  SPACE / Z     POWER UP  X / SHIFT', 'PAUSE  P / ENTER    MUTE  M'];
      help.forEach((text, i) => line(text, 142 + i * 12, '#ffffff'));
      line(`HI ${String(this.highScore).padStart(6, '0')}`, 190);
      return;
    }
    if (this.screen === 'won') {
      const age = this.tick - this.endedAt;
      const prompt = `${touch ? 'TAP' : 'PRESS ENTER'} FOR LEVEL ${this.world.level}`;
      drawWinScreen(ctx, age, this.world.score, age > WIN_HOLD ? prompt : undefined);
      return;
    }
    drawWorld(ctx, this.world, this.highScore);
    if (this.screen === 'playing') return;
    ctx.fillStyle = 'rgba(36, 10, 63, 0.6)';
    ctx.fillRect(0, 0, UI_WIDTH, UI_HEIGHT);
    if (this.screen === 'paused') {
      line('PAUSED', UI_HEIGHT / 2, '#ffe07a', 16);
      if (touch) line('TAP TO RESUME', UI_HEIGHT / 2 + 18, '#ffe07a', 10);
    } else {
      line('GAME OVER', UI_HEIGHT / 2 - 10, '#ff4d5e', 20);
      line(touch ? 'TAP TO CONTINUE' : 'PRESS ENTER', UI_HEIGHT / 2 + 14, '#ffe07a', 10);
    }
  }
}
