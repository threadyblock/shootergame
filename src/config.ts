/** The view's narrowest width, giving a 16:9 screen. */
export const BASE_UI_WIDTH = 384;
/**
 * Size of the screen for text, menus and scenery. The canvas is scaled up to fit the window.
 * The width grows to fill wide screens such as landscape phones, so read it when needed instead of keeping a copy.
 */
export let UI_WIDTH = BASE_UI_WIDTH;
export const UI_HEIGHT = 216;
/** Bottom strip reserved for the power meter. */
export const HUD_HEIGHT = 16;
export const UI_PLAY_HEIGHT = UI_HEIGHT - HUD_HEIGHT;

/** How much more room the action gets. Raising it makes everything in the world look smaller. */
export const ROOM = 1.2;
/** Size of the world the pig flies around in. The width follows the screen's. */
export let WIDTH = UI_WIDTH * ROOM;
export const PLAY_HEIGHT = UI_PLAY_HEIGHT * ROOM;

/** The narrowest and widest shapes the view can take. Phones are up to about 2.2, or more with the browser's toolbar showing. */
export const ASPECTS = { min: BASE_UI_WIDTH / UI_HEIGHT, max: 2.7 };
/** Room at each side that a notch or rounded corner may hide, in UI units. The scenery runs under it. */
export const INSET = { left: 0, right: 0 };

/** Fit the view to the screen. */
export function setView(uiWidth: number, left = 0, right = 0): void {
  UI_WIDTH = uiWidth;
  WIDTH = uiWidth * ROOM;
  INSET.left = left;
  INSET.right = right;
}

/** The simulation runs at a fixed 60 steps/s; all speeds are in px per step. */
export const STEP_MS = 1000 / 60;
export const SCROLL_SPEED = 0.75;

export const START_LIVES = 5;
export const RESPAWN_STEPS = 90;
export const INVULNERABLE_STEPS = 180;
