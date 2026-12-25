import type { TuneName } from '../engine/song';
import type { ThemeName } from './background';
import type { BossName } from './bosses';
import type { Cast } from './cast';
import type { EnemyKind } from './types';

export interface Spawn {
  /** Scroll distance at which this appears at the right edge of the screen. */
  at: number;
  kind: EnemyKind;
  /** Height for flying enemies; ignored by turrets. */
  y?: number;
  /** Formation size. Groups of two or more drop a token when wiped out. */
  count?: number;
  onCeiling?: boolean;
}

export interface Stage {
  theme: ThemeName;
  music: TuneName;
  cast: Cast;
  boss: BossName;
  /** The end of the game: a single, bigger boss fight instead of a numbered level. */
  finale?: true;
  /** Scrolling stops here and the boss arrives. */
  length: number;
  /** Respawn points, ascending, starting at 0. */
  checkpoints: number[];
  /** Terrain outline: [distance, floor height, ceiling height], joined by straight lines. */
  terrain: [number, number, number][];
  /** Must be sorted by `at`. */
  spawns: Spawn[];
}

const STAGE_1: Stage = {
  theme: 'sunset',
  music: 'march',
  cast: 'produce',
  boss: 'sarah',
  length: 4200, // Far enough past the last terrain for the boss arena to be clear.
  checkpoints: [0, 1300, 2500, 3650],
  terrain: [
    [0, 0, 0], [1500, 0, 0], [1620, 24, 0], [1800, 24, 16], [1900, 48, 16], [2050, 48, 30],
    [2150, 20, 30], [2350, 20, 14], [2480, 14, 14], [2750, 14, 40], [2850, 40, 40],
    [3050, 40, 40], [3150, 60, 16], [3300, 60, 16], [3400, 16, 50], [3560, 16, 50],
    [3700, 0, 0],
  ],
  spawns: [
    { at: 60, kind: 'fan', y: 60, count: 5 },
    { at: 200, kind: 'fan', y: 180, count: 5 },
    { at: 340, kind: 'carrier', y: 120 },
    { at: 420, kind: 'rusher', y: 48, count: 3 },
    { at: 520, kind: 'fan', y: 84, count: 5 },
    { at: 600, kind: 'fan', y: 156, count: 5 },
    { at: 740, kind: 'carrier', y: 72 },
    { at: 780, kind: 'carrier', y: 168 },
    { at: 860, kind: 'rusher', y: 192, count: 4 },
    { at: 980, kind: 'fan', y: 120, count: 6 },
    { at: 1120, kind: 'rusher', y: 36, count: 3 },
    { at: 1160, kind: 'rusher', y: 204, count: 3 },
    { at: 1300, kind: 'carrier', y: 120 },
    { at: 1420, kind: 'fan', y: 96, count: 5 },
    { at: 1660, kind: 'turret' },
    { at: 1740, kind: 'turret' },
    { at: 1840, kind: 'turret', onCeiling: true },
    { at: 1900, kind: 'fan', y: 108, count: 5 },
    { at: 1980, kind: 'turret' },
    { at: 2080, kind: 'turret', onCeiling: true },
    { at: 2140, kind: 'carrier', y: 120 },
    { at: 2240, kind: 'turret' },
    { at: 2300, kind: 'rusher', y: 120, count: 4 },
    { at: 2520, kind: 'carrier', y: 108 },
    { at: 2600, kind: 'fan', y: 120, count: 6 },
    { at: 2700, kind: 'turret' },
    { at: 2880, kind: 'turret', onCeiling: true },
    { at: 2900, kind: 'turret' },
    { at: 2990, kind: 'turret', onCeiling: true },
    { at: 3010, kind: 'turret' },
    { at: 3080, kind: 'carrier', y: 108 },
    { at: 3200, kind: 'rusher', y: 84, count: 4 },
    { at: 3260, kind: 'turret' },
    { at: 3420, kind: 'turret', onCeiling: true },
    { at: 3480, kind: 'fan', y: 144, count: 6 },
    { at: 3530, kind: 'turret' },
    { at: 3680, kind: 'carrier', y: 96 },
    { at: 3720, kind: 'carrier', y: 156 },
  ],
};

const STAGE_2: Stage = {
  theme: 'lagoon',
  music: 'jig',
  cast: 'butterflies',
  boss: 'richard',
  length: 4200,
  checkpoints: [0, 1200, 2450, 3650],
  terrain: [
    [0, 0, 0], [700, 0, 0], [820, 30, 0], [940, 12, 0], [1060, 34, 0], [1200, 0, 0],
    [1500, 0, 0], [1640, 18, 24], [1800, 40, 12], [1960, 14, 38], [2120, 42, 14], [2280, 14, 38],
    [2420, 18, 18], [2700, 18, 18], [2820, 46, 30], [3060, 46, 30], [3180, 20, 46], [3380, 20, 46],
    [3520, 34, 10], [3700, 0, 0],
  ],
  spawns: [
    { at: 60, kind: 'fan', y: 72, count: 6 },
    { at: 170, kind: 'fan', y: 168, count: 6 },
    { at: 300, kind: 'carrier', y: 84 },
    { at: 330, kind: 'carrier', y: 156 },
    { at: 440, kind: 'rusher', y: 72, count: 3 },
    { at: 520, kind: 'rusher', y: 180, count: 3 },
    { at: 640, kind: 'fan', y: 120, count: 7 },
    { at: 820, kind: 'turret' },
    { at: 900, kind: 'fan', y: 84, count: 5 },
    { at: 1060, kind: 'turret' },
    { at: 1140, kind: 'carrier', y: 108 },
    { at: 1240, kind: 'fan', y: 60, count: 6 },
    { at: 1300, kind: 'fan', y: 180, count: 6 },
    { at: 1420, kind: 'rusher', y: 120, count: 5 },
    { at: 1560, kind: 'carrier', y: 120 },
    { at: 1650, kind: 'turret', onCeiling: true },
    { at: 1800, kind: 'turret' },
    { at: 1860, kind: 'fan', y: 114, count: 5 },
    { at: 1960, kind: 'turret', onCeiling: true },
    { at: 2060, kind: 'carrier', y: 114 },
    { at: 2120, kind: 'turret' },
    { at: 2200, kind: 'rusher', y: 108, count: 4 },
    { at: 2280, kind: 'turret', onCeiling: true },
    { at: 2460, kind: 'carrier', y: 120 },
    { at: 2540, kind: 'fan', y: 96, count: 6 },
    { at: 2620, kind: 'fan', y: 150, count: 6 },
    { at: 2840, kind: 'turret' },
    { at: 2900, kind: 'turret', onCeiling: true },
    { at: 2960, kind: 'carrier', y: 108 },
    { at: 3040, kind: 'turret' },
    { at: 3120, kind: 'fan', y: 120, count: 5 },
    { at: 3240, kind: 'turret', onCeiling: true },
    { at: 3300, kind: 'rusher', y: 132, count: 4 },
    { at: 3360, kind: 'turret' },
    { at: 3480, kind: 'fan', y: 108, count: 6 },
    { at: 3680, kind: 'carrier', y: 84 },
    { at: 3720, kind: 'carrier', y: 156 },
  ],
};

const STAGE_3: Stage = {
  theme: 'twilight',
  music: 'disco',
  cast: 'takeout',
  boss: 'kelly',
  length: 4200,
  checkpoints: [0, 1250, 2500, 3650],
  terrain: [
    [0, 0, 0], [600, 0, 0], [720, 20, 20], [900, 20, 20], [1020, 44, 10], [1160, 10, 44], [1280, 0, 0],
    [1580, 0, 0], [1700, 50, 0], [1840, 16, 0], [1980, 50, 0], [2120, 16, 30], [2260, 16, 44], [2440, 16, 16],
    [2700, 16, 16], [2820, 40, 40], [2940, 20, 20], [3060, 44, 44], [3200, 44, 44], [3320, 20, 44],
    [3460, 44, 20], [3600, 20, 0], [3700, 0, 0],
  ],
  spawns: [
    { at: 60, kind: 'fan', y: 80, count: 6 },
    { at: 180, kind: 'fan', y: 165, count: 6 },
    { at: 300, kind: 'carrier', y: 120 },
    { at: 420, kind: 'rusher', y: 80, count: 4 },
    { at: 540, kind: 'fan', y: 120, count: 7 },
    { at: 720, kind: 'turret' },
    { at: 800, kind: 'turret', onCeiling: true },
    { at: 880, kind: 'carrier', y: 110 },
    { at: 1020, kind: 'turret' },
    { at: 1120, kind: 'fan', y: 120, count: 5 },
    { at: 1280, kind: 'fan', y: 60, count: 6 },
    { at: 1340, kind: 'fan', y: 180, count: 6 },
    { at: 1440, kind: 'carrier', y: 90 },
    { at: 1480, kind: 'carrier', y: 150 },
    { at: 1580, kind: 'rusher', y: 120, count: 5 },
    { at: 1700, kind: 'turret' },
    { at: 1800, kind: 'fan', y: 80, count: 6 },
    { at: 1980, kind: 'turret' },
    { at: 2080, kind: 'carrier', y: 110 },
    { at: 2260, kind: 'turret', onCeiling: true },
    { at: 2320, kind: 'rusher', y: 140, count: 4 },
    { at: 2520, kind: 'carrier', y: 120 },
    { at: 2580, kind: 'fan', y: 90, count: 6 },
    { at: 2660, kind: 'fan', y: 150, count: 6 },
    { at: 2820, kind: 'turret' },
    { at: 2880, kind: 'turret', onCeiling: true },
    { at: 2980, kind: 'carrier', y: 120 },
    { at: 3100, kind: 'turret' },
    { at: 3160, kind: 'turret', onCeiling: true },
    { at: 3240, kind: 'fan', y: 120, count: 5 },
    { at: 3320, kind: 'turret', onCeiling: true },
    { at: 3400, kind: 'rusher', y: 130, count: 4 },
    { at: 3520, kind: 'fan', y: 100, count: 6 },
    { at: 3680, kind: 'carrier', y: 80 },
    { at: 3720, kind: 'carrier', y: 160 },
  ],
};

/** A short breather with some tokens, then the last boss. */
const FINALE: Stage = {
  theme: 'rainbow',
  music: 'finale',
  cast: 'takeout',
  boss: 'boba',
  finale: true,
  length: 260,
  checkpoints: [0],
  terrain: [[0, 0, 0]],
  spawns: [
    { at: 30, kind: 'carrier', y: 90 },
    { at: 70, kind: 'carrier', y: 150 },
  ],
};

/** Played in order, then again from the start but harder. */
export const STAGES = [STAGE_1, STAGE_2, STAGE_3, FINALE];

/** Floor and ceiling thickness at a distance along the stage. */
export function terrainAt(stage: Stage, distance: number): { floor: number; ceiling: number } {
  const points = stage.terrain;
  const next = points.findIndex(([d]) => d > distance);
  if (next === -1) {
    const [, floor, ceiling] = points[points.length - 1];
    return { floor, ceiling };
  }
  if (next === 0) return { floor: points[0][1], ceiling: points[0][2] };
  const [d0, f0, c0] = points[next - 1];
  const [d1, f1, c1] = points[next];
  const t = (distance - d0) / (d1 - d0);
  return { floor: f0 + (f1 - f0) * t, ceiling: c0 + (c1 - c0) * t };
}

export function lastCheckpoint(stage: Stage, distance: number): number {
  return stage.checkpoints.filter((c) => c <= distance).at(-1) ?? 0;
}
