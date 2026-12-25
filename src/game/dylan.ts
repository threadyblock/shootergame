import type { Box } from './types';

/** A tattooed hot dog who drops in at random, stops everything to introduce himself, and is worth a bonus. */
export interface Dylan extends Box {
  hp: number;
  /** Steps since he turned up. */
  age: number;
  /** Steps left of flinching from a hit. */
  hurt: number;
}

export const DYLAN_LINE = ["I'm Dylan,", 'DEEZ NUTS!!'];
export const DYLAN_SPOKEN = "I'm Dylan. Deez nuts!";
export const DYLAN_HP = 16;
export const DYLAN_BONUS = 3000;
/** Steps he takes to slide in, before he speaks. */
export const DYLAN_ENTERS = 40;
/** Steps the game stands still for him in all. */
export const DYLAN_INTRO = 200;
/** The step he gives up and leaves at. */
export const DYLAN_LEAVES = DYLAN_INTRO + 900;
/** Steps between his throws. */
export const DYLAN_THROWS = 110;
/** Steps the bonus stays on screen. */
export const BONUS_STEPS = 90;
