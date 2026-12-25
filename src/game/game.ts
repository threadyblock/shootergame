import { UI_HEIGHT, UI_WIDTH } from '../config';
import type { Audio } from '../engine/audio';
import type { Input } from '../engine/input';
import { ART, prepareArt, stamp, useGraphics } from './art';
import { BOSSES } from './bosses';
import { drawBackground } from './background';
import { drawBoard, drawBoardButton, drawEntry, onBoardButton } from './board';
import { CHEER_SPOKEN } from './cheer';
import { DYLAN_SPOKEN } from './dylan';
import { NameEntry } from './entry';
import { type Hero, isBoss, isHero, nextHero } from './heroes';
import { drawLogo, TITLE } from './logo';
import { BURGERS } from './powerups';
import { drawHero, drawText, drawWorld } from './render';
import { newRun, Scores } from './scores';
import { drawSelectScreen, heroAt } from './select';
import { STAGES } from './stage';
import { drawWinScreen } from './win';
import { FIGHTS_PER_LEVEL, World } from './world';

/** Steps before each screen can be dismissed, so a frantic tap doesn't skip it. */
const GAME_OVER_HOLD = 45;
const WIN_HOLD = 120;
/** Steps before a hero can be picked, so a double tap on the title doesn't pick one. */
const SELECT_HOLD = 20;
/** Steps the chosen hero celebrates before play starts. */
const CHOSEN_HOLD = 45;
/** Steps before the leaderboard can be dismissed. */
const BOARD_HOLD = 45;
/** The same when it was opened from the title, so a double tap doesn't close it. */
const BROWSE_HOLD = 15;
/** The title takes turns with the leaderboard: steps for each round, and the step the leaderboard appears. */
const TITLE_ROUND = 1080;
const TITLE_BOARD_FROM = 660;
const HIGH_SCORE_KEY = 'shootergame.highScore';
const HERO_KEY = 'shootergame.hero';
const BOSSES_KEY = 'shootergame.bossesUnlocked';

function loadHighScore(): number {
  try {
    return Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0;
  } catch {
    return 0; // Storage can be blocked, e.g. in private windows.
  }
}

/** Beating the game unlocks the bosses as heroes on this device. */
function loadBossesUnlocked(): boolean {
  try {
    return localStorage.getItem(BOSSES_KEY) === 'yes';
  } catch {
    return false;
  }
}

function loadHero(): Hero {
  try {
    const saved = localStorage.getItem(HERO_KEY);
    return isHero(saved) && (!isBoss(saved) || loadBossesUnlocked()) ? saved : 'pig';
  } catch {
    return 'pig';
  }
}

function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Playing without anything saved is fine.
  }
}

/**
 * Title -> hero select -> playing <-> paused -> game over -> title. Beating the last boss shows the win screen, then goes
 * back to hero select, with the bosses unlocked, and play carries on with whoever is chosen.
 * After either ending, a top 10 score leads to typing a name and then the leaderboard.
 */
export class Game {
  screen: 'title' | 'select' | 'playing' | 'paused' | 'gameover' | 'won' | 'entry' | 'board' = 'title';
  world = new World(STAGES);
  /** Whether the title music has been set off. */
  private pumped = false;
  private hero = loadHero();
  private bossesUnlocked = loadBossesUnlocked();
  /** Whether the hero being chosen will carry on after a win, rather than start afresh. */
  private replaying = false;
  /** When the select screen appeared, and when a hero was picked on it. */
  private selectingAt = 0;
  private chosenAt?: number;
  private highScore = loadHighScore();
  private tick = 0;
  /** When the game was last over or won. */
  private endedAt = 0;
  readonly scores = new Scores();
  private nameEntry = new NameEntry();
  private run = newRun();
  /** Where to go after the leaderboard. */
  private next: 'title' | 'select' = 'title';
  private titleAt = 0;
  private boardAt = 0;
  /** Whether the leaderboard was opened from the title, rather than after a game. */
  private browsing = false;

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
    const menu = this.screen === 'title' || this.screen === 'select' || (this.screen === 'board' && this.browsing);
    this.audio.updateMusic(menu ? 'techno' : facingBoss && !this.world.stage.finale ? 'spooky' : this.world.stage.music, !paused);

    switch (this.screen) {
      case 'title':
        if (input.pressed('scores') || (input.point && !this.titleShowsBoard && onBoardButton(input.point))) {
          this.pumped = true;
          this.browsing = true;
          this.next = 'title';
          this.screen = 'board';
          this.boardAt = this.tick;
          this.audio.play('token');
          this.scores.refresh();
        } else if (input.pressed('start') || input.pressed('fire')) {
          // Browsers keep a page silent until it's touched, so the first press just drops the beat.
          if (!this.pumped && !this.audio.muted) {
            this.pumped = true;
            break;
          }
          this.openSelect(false);
        } else if (input.point) this.pumped = true; // A mouse click sets the music off too.
        break;
      case 'select':
        this.stepSelect();
        break;
      case 'paused':
        if (input.pressed('start')) this.screen = 'playing';
        break;
      case 'gameover':
        if (input.pressed('start') && this.tick - this.endedAt > GAME_OVER_HOLD) this.finish('title');
        break;
      case 'won': {
        const age = this.tick - this.endedAt;
        if (input.pressed('start') && age > WIN_HOLD) this.finish('select');
        else if (age % 90 === 60) this.audio.play(age % 360 === 330 ? 'blast' : 'toot');
        break;
      }
      case 'entry': {
        // For gamepads, and for Enter when the box isn't selected. Stray taps don't count.
        if (input.pressed('start') && !input.point) this.nameEntry.submit();
        const name = this.nameEntry.take();
        if (name) {
          this.scores.submit(name, this.world.score, this.run);
          this.audio.play('power');
          this.audio.play('blast');
          this.browsing = false;
          this.screen = 'board';
          this.boardAt = this.tick;
        } else if (name === '') this.leave();
        break;
      }
      case 'board':
        if (this.browsing) {
          const close = input.pressed('start') || input.pressed('fire') || input.pressed('scores') || input.point;
          if (close && this.tick - this.boardAt > BROWSE_HOLD) this.leave();
          break;
        }
        if (input.pressed('start') && this.tick - this.boardAt > BOARD_HOLD && this.scores.state !== 'saving') this.leave();
        break;
      case 'playing': {
        if (input.pressed('start')) {
          this.screen = 'paused';
          break;
        }
        const { loop } = this.world;
        this.world.step(input);
        for (const sound of this.world.sounds.splice(0)) {
          if (sound === 'cheer') this.audio.speak(CHEER_SPOKEN, 'man', 1, 0.6);
          else if (sound === 'dylan') this.audio.speak(DYLAN_SPOKEN, 'man', 0.85, 0.12);
          else if (sound !== 'taunt') this.audio.play(sound);
          else if (this.world.boss) {
            const { name, fight } = this.world.boss;
            const { line, speaker, pitch } = BOSSES[name];
            const count = this.world.stage.finale ? '' : ` Fight ${fight} of ${FIGHTS_PER_LEVEL}!`;
            this.audio.speak(line.replace(/!+/g, '!') + count, speaker, pitch, 0.12);
          }
        }
        this.highScore = Math.max(this.highScore, this.world.score);
        const won = this.world.loop > loop;
        if (won || this.world.gameOver) {
          save(HIGH_SCORE_KEY, String(this.highScore));
          this.endedAt = this.tick;
          this.screen = won ? 'won' : 'gameover';
          if (won) {
            this.bossesUnlocked = true;
            save(BOSSES_KEY, 'yes');
          }
        }
        break;
      }
    }
  }

  /** Move on from an ending, by way of the leaderboard if the score has earned a place. */
  private finish(next: 'title' | 'select'): void {
    this.next = next;
    if (!this.scores.earned(this.world.score, this.run)) {
      this.leave();
      return;
    }
    this.screen = 'entry';
    this.nameEntry.open(this.scores.lastName);
  }

  /** The title takes turns with the leaderboard. */
  private get titleShowsBoard(): boolean {
    return this.scores.entries.length > 0 && (this.tick - this.titleAt) % TITLE_ROUND >= TITLE_BOARD_FROM;
  }

  private leave(): void {
    if (this.next === 'select') {
      this.openSelect(true);
      return;
    }
    this.screen = 'title';
    this.titleAt = this.tick;
    this.scores.refresh();
  }

  private openSelect(replaying: boolean): void {
    this.screen = 'select';
    this.selectingAt = this.tick;
    this.chosenAt = undefined;
    this.replaying = replaying;
    // Point winners straight at their prize.
    if (replaying && !isBoss(this.hero)) this.hero = 'sarah';
  }

  /** Arrows and Enter, or a tap or click on a card. */
  private stepSelect(): void {
    const { input } = this;
    if (this.chosenAt !== undefined) {
      if (this.tick - this.chosenAt < CHOSEN_HOLD) return;
      this.screen = 'playing';
      if (this.replaying) {
        this.world.hero = this.hero;
        return;
      }
      this.world = new World(STAGES);
      this.world.hero = this.hero;
      this.run = newRun();
      if (import.meta.env.DEV) {
        // While developing, ?level=2 in the address starts there (4 is the final boss), and ?dylan brings him on early.
        const options = new URLSearchParams(location.search);
        this.world.stageIndex = (Number(options.get('level')) || 1) - 1;
        if (options.has('dylan')) this.world.dylanIn = 120;
      }
      return;
    }
    if (this.tick - this.selectingAt < SELECT_HOLD) return;
    const across = Number(input.pressed('right')) - Number(input.pressed('left'));
    const down = Number(input.pressed('down')) - Number(input.pressed('up'));
    const next = nextHero(this.hero, across, down, this.bossesUnlocked);
    if (next !== this.hero) {
      this.hero = next;
      this.audio.play('token');
    }
    const tapped = input.point && heroAt(input.point);
    if (tapped && (!isBoss(tapped) || this.bossesUnlocked)) this.hero = tapped;
    // A tap also counts as Start, but it should only choose if it lands on a card.
    else if (input.point || !(input.pressed('start') || input.pressed('fire'))) return;
    this.chosenAt = this.tick;
    this.audio.play('power');
    this.audio.play('toot');
    save(HERO_KEY, this.hero);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const line = (text: string, y: number, color?: string, size?: number) =>
      drawText(ctx, text, UI_WIDTH / 2, y, color, size, 'center');

    const { touch } = this.input;
    const { scores } = this;
    if (this.screen === 'title') {
      const start = this.pumped || this.audio.muted ? (touch ? 'TAP TO START' : 'PRESS ENTER') : `${touch ? 'TAP' : 'PRESS ENTER'} TO DROP THE BEAT!`;
      if (this.titleShowsBoard) {
        drawBoard(ctx, this.tick, scores, this.hero, false, start);
        return;
      }
      useGraphics(1);
      drawBackground(ctx, this.tick, 'sunset');
      const [names, event, year] = TITLE;
      const bob = Math.sin(this.tick * 0.05) * 4;
      // The logo jumps on every beat.
      const kick = this.audio.beat ** 3;
      ctx.save();
      ctx.translate(UI_WIDTH / 2, 56);
      ctx.scale(1 + kick * 0.07, 1 + kick * 0.07);
      ctx.translate(-UI_WIDTH / 2, -56);
      drawLogo(ctx, names, UI_WIDTH / 2, 9, 1.5, false);
      drawLogo(ctx, event, UI_WIDTH / 2, 38, 2.7, true);
      drawLogo(ctx, year, UI_WIDTH / 2, 78, 2.3, true);
      ctx.restore();
      drawHero(ctx, this.hero, 76, 90 + bob, this.tick, 1.5);
      stamp(ctx, ART.burgers[BURGERS.length - 1], UI_WIDTH - 76, 90 - bob, 1.9, Math.sin(this.tick * 0.03) * 0.2);
      if (this.tick % 60 < 40) line(start, 122, '#ffffff', 10);
      const help = touch
        ? ['DRAG ANYWHERE TO MOVE', 'BURGERS THROW THEMSELVES', 'TAP THE ROUND BUTTON TO POWER UP']
        : ['MOVE  ARROWS / WASD', 'THROW  SPACE / Z     POWER UP  X / SHIFT', 'PAUSE  P / ENTER    MUTE  M'];
      help.forEach((text, i) => line(text, 142 + i * 12, '#ffffff'));
      line(`HI ${String(this.highScore).padStart(6, '0')}`, 180);
      drawBoardButton(ctx, touch);
      return;
    }
    if (this.screen === 'select') {
      drawSelectScreen(ctx, this.tick, {
        selected: this.hero,
        bossesUnlocked: this.bossesUnlocked,
        replaying: this.replaying,
        touch,
        beat: this.audio.beat,
        chosenFor: this.chosenAt === undefined ? undefined : this.tick - this.chosenAt,
      });
      return;
    }
    if (this.screen === 'entry') {
      drawEntry(ctx, this.tick, this.world.score, this.world.hero);
      return;
    }
    if (this.screen === 'board') {
      if (this.browsing) {
        drawBoard(ctx, this.tick, scores, this.hero, false, `${touch ? 'TAP' : 'PRESS ENTER'} TO GO BACK`);
        return;
      }
      const onward = this.next === 'title' ? 'TO CONTINUE' : 'TO PLAY AS A BOSS!';
      drawBoard(ctx, this.tick, scores, this.world.hero, true, `${touch ? 'TAP' : 'PRESS ENTER'} ${onward}`);
      return;
    }
    const earned = (this.screen === 'won' || this.screen === 'gameover') && scores.earned(this.world.score, this.run);
    if (this.screen === 'won') {
      const age = this.tick - this.endedAt;
      const prompt = `${touch ? 'TAP' : 'PRESS ENTER'} ${earned ? 'TO ADD YOUR NAME' : 'TO PLAY AS A BOSS!'}`;
      drawWinScreen(ctx, age, this.world.score, this.world.hero, age > WIN_HOLD ? prompt : undefined);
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
      if (earned) line('NEW HIGH SCORE!', UI_HEIGHT / 2 + 12, '#6ff2d6', 12);
      line(earned ? `${touch ? 'TAP' : 'PRESS ENTER'} TO ADD YOUR NAME` : touch ? 'TAP TO CONTINUE' : 'PRESS ENTER', UI_HEIGHT / 2 + (earned ? 30 : 14), '#ffe07a', 10);
    }
  }
}
