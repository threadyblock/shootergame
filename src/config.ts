/** Internal resolution. The canvas is scaled up to fit the window. */
export const WIDTH = 384;
export const HEIGHT = 216;
/** Bottom strip reserved for the power meter. */
export const HUD_HEIGHT = 16;
export const PLAY_HEIGHT = HEIGHT - HUD_HEIGHT;

/** The simulation runs at a fixed 60 steps/s; all speeds are in px per step. */
export const STEP_MS = 1000 / 60;
export const SCROLL_SPEED = 0.75;

export const START_LIVES = 5;
export const RESPAWN_STEPS = 90;
export const INVULNERABLE_STEPS = 180;
