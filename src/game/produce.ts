import type { EnemyKind } from './types';

/** Juice colour for each enemy's splat. */
export const JUICE = {
  strawberry: '#ff3b5c',
  orange: '#ffa62b',
  watermelon: '#ff5f7e',
  carrot: '#ff8a1f',
  eggplant: '#8e4fd0',
  pineapple: '#ffd93b',
  broccoli: '#4fc24a',
  grapes: '#a259e6',
};
export type Produce = keyof typeof JUICE;

const VARIETIES: Record<EnemyKind, Produce[]> = {
  fan: ['strawberry', 'orange', 'watermelon'],
  rusher: ['carrot', 'eggplant'],
  carrier: ['pineapple'],
  turret: ['broccoli'],
};

/** Each wave is one variety, chosen in rotation. Ceiling turrets are hanging grapes. */
export function produceFor(kind: EnemyKind, wave: number, onCeiling: boolean): Produce {
  if (onCeiling) return 'grapes';
  const options = VARIETIES[kind];
  return options[wave % options.length];
}
