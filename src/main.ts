import { ASPECTS, setView, UI_HEIGHT, UI_WIDTH } from './config';
import { Audio } from './engine/audio';
import { Input } from './engine/input';
import { placeGame, type Rect } from './engine/layout';
import { startLoop } from './engine/loop';
import { TouchControls } from './engine/touch';
import { Game } from './game/game';
import { powerLabel } from './game/heroes';
import { isAvailable, METER } from './game/powerups';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d')!;

/** The host may add a badge as an iframe in the bottom-right corner (Netlify's free plan does). */
const findBadge = () => document.querySelector<HTMLElement>('body > iframe');

/** The window minus any notch or rounded corners, which the page sets as body padding. */
function safeArea(): Rect {
  const { paddingLeft, paddingTop, paddingRight, paddingBottom } = getComputedStyle(document.body);
  return {
    left: parseFloat(paddingLeft),
    top: parseFloat(paddingTop),
    right: innerWidth - parseFloat(paddingRight),
    bottom: innerHeight - parseFloat(paddingBottom),
  };
}

/** Fill the screen, showing more of the level on wide ones. Draws at the display's real resolution so text is sharp. */
function resize(): void {
  const badge = findBadge()?.getBoundingClientRect();
  const safe = safeArea();
  // The scenery runs right to the sides, even under a notch. Only the things that matter keep clear of it.
  const place = placeGame({ ...safe, left: 0, right: innerWidth }, ASPECTS, badge?.width && badge.height ? badge : undefined);
  if (!place.width) return; // The page is hidden.
  const unit = place.height / UI_HEIGHT;
  setView(
    Math.round(place.width / unit),
    Math.max(0, safe.left - place.x) / unit,
    Math.max(0, place.x + place.width - safe.right) / unit,
  );
  const scale = Math.max(1, (place.width / UI_WIDTH) * devicePixelRatio);
  canvas.style.left = `${place.x}px`;
  canvas.style.top = `${place.y}px`;
  canvas.style.width = `${place.width}px`;
  canvas.style.height = `${place.height}px`;
  // The box for typing a name sits over the game.
  document.body.style.setProperty('--entry-top', `${place.y + place.height * 0.27}px`);
  document.body.style.setProperty('--entry-left', `${place.x + place.width / 2}px`);
  canvas.width = Math.round(UI_WIDTH * scale);
  canvas.height = Math.round(UI_HEIGHT * scale);
  ctx.setTransform(canvas.width / UI_WIDTH, 0, 0, canvas.height / UI_HEIGHT, 0, 0);
  ctx.imageSmoothingQuality = 'high';
}
addEventListener('resize', resize);

// The badge loads after the game and can change size, so refit whenever it does.
const badgeSize = new ResizeObserver(resize);
function watchBadge(): void {
  badgeSize.disconnect();
  const badge = findBadge();
  if (badge) badgeSize.observe(badge);
  resize();
}
new MutationObserver(watchBadge).observe(document.body, { childList: true });
watchBadge();

const audio = new Audio();
addEventListener('keydown', () => audio.unlock());
// Touch browsers only count the end of a tap as the gesture that allows audio.
addEventListener('pointerup', () => audio.unlock());

const input = new Input(window);
const touch = new TouchControls(input);
const game = new Game(input, audio);
addEventListener('blur', () => game.pause());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) game.pause();
  audio.setHidden(document.hidden);
});

function step(): void {
  const { loadout, hero } = game.world;
  const power = loadout.cursor < 0 ? undefined : METER[loadout.cursor];
  touch.sync({
    playing: game.screen === 'playing',
    power: power && powerLabel(power, hero),
    muted: audio.muted,
    ready: power !== undefined && isAvailable(loadout, power),
  });
  game.step();
}
startLoop(step, () => game.render(ctx));

// Handy from the dev console; stripped from production builds.
if (import.meta.env.DEV) Object.assign(window, { game });
