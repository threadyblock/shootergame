import type { EnemyKind } from './types';

export const BUTTERFLIES = ['monarch', 'rose', 'lemon', 'violet', 'golden', 'perched', 'hanging'] as const;
export type Butterfly = (typeof BUTTERFLIES)[number];

/** Splat colour for each enemy. */
export const JUICE = {
  strawberry: '#ff3b5c',
  orange: '#ffa62b',
  watermelon: '#ff5f7e',
  carrot: '#ff8a1f',
  eggplant: '#8e4fd0',
  pineapple: '#ffd93b',
  broccoli: '#4fc24a',
  grapes: '#a259e6',
  dumpling: '#fff0d0',
  eggroll: '#d98a35',
  cookie: '#f0b35a',
  shrimp: '#ff8f6b',
  takeout: '#ffffff',
  noodles: '#ffd76a',
  bao: '#fff6ea',
  monarch: '#ff8a1f',
  rose: '#ff6fb5',
  lemon: '#fff05a',
  violet: '#b06bff',
  golden: '#ffd93b',
  perched: '#ff5a5a',
  hanging: '#ff5a5a',
};
export type Look = keyof typeof JUICE;

/** Which enemies a level uses. */
export type Cast = 'produce' | 'butterflies' | 'takeout';

const LOOKS: Record<Cast, Record<EnemyKind, Look[]> & { ceiling: Look }> = {
  produce: {
    fan: ['strawberry', 'orange', 'watermelon'],
    rusher: ['carrot', 'eggplant'],
    carrier: ['pineapple'],
    turret: ['broccoli'],
    ceiling: 'grapes',
  },
  butterflies: {
    fan: ['monarch', 'rose', 'lemon'],
    rusher: ['violet'],
    carrier: ['golden'],
    turret: ['perched'],
    ceiling: 'hanging',
  },
  takeout: {
    fan: ['dumpling', 'eggroll', 'cookie'],
    rusher: ['shrimp', 'eggroll'],
    carrier: ['takeout'],
    turret: ['noodles'],
    ceiling: 'bao',
  },
};

/** Each wave is one variety, chosen in rotation. */
export function lookFor(cast: Cast, kind: EnemyKind, wave: number, onCeiling: boolean): Look {
  if (onCeiling) return LOOKS[cast].ceiling;
  const options = LOOKS[cast][kind];
  return options[wave % options.length];
}
