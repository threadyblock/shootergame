import { HEIGHT, WIDTH } from './config';
import { Audio } from './engine/audio';
import { Input } from './engine/input';
import { startLoop } from './engine/loop';
import { Game } from './game/game';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d')!;

/** Draw at the display's real resolution so text is sharp, keeping the 16:9 game area. */
function resize(): void {
  const cssScale = Math.min(innerWidth / WIDTH, innerHeight / HEIGHT);
  const scale = Math.max(1, cssScale * devicePixelRatio);
  canvas.style.width = `${WIDTH * cssScale}px`;
  canvas.style.height = `${HEIGHT * cssScale}px`;
  canvas.width = Math.round(WIDTH * scale);
  canvas.height = Math.round(HEIGHT * scale);
  ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize);
resize();

const audio = new Audio();
addEventListener('keydown', () => audio.unlock());
addEventListener('pointerdown', () => audio.unlock());

const game = new Game(new Input(window), audio);
addEventListener('blur', () => game.pause());
startLoop(() => game.step(), () => game.render(ctx));

// Handy from the dev console; stripped from production builds.
if (import.meta.env.DEV) Object.assign(window, { game });
