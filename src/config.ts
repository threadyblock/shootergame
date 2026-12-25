/** Size of the screen for text, menus and scenery. The canvas is scaled up to fit the window. */
export const UI_WIDTH = 384;
export const UI_HEIGHT = 216;
/** Bottom strip reserved for the power meter. */
export const HUD_HEIGHT = 16;
export const UI_PLAY_HEIGHT = UI_HEIGHT - HUD_HEIGHT;

/** How much more room the action gets. Raising it makes everything in the world look smaller. */
export const ROOM = 1.2;
/** Size of the world the pig flies around in. */
export const WIDTH = UI_WIDTH * ROOM;
export const PLAY_HEIGHT = UI_PLAY_HEIGHT * ROOM;

/** The simulation runs at a fixed 60 steps/s; all speeds are in px per step. */
export const STEP_MS = 1000 / 60;
export const SCROLL_SPEED = 0.75;

export const START_LIVES = 5;
export const RESPAWN_STEPS = 90;
export const INVULNERABLE_STEPS = 180;
