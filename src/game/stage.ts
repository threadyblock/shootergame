import type { EnemyKind } from './types';

export interface Spawn {
  /** Scroll distance at which this appears at the right edge of the screen. */
  at: number;
  kind: EnemyKind;
  /** Height for flying enemies; ignored by turrets. */
  y?: number;
  /** Formation size. Groups of two or more drop a capsule when wiped out. */
  count?: number;
  onCeiling?: boolean;
}

export interface Stage {
  /** Scrolling stops here and the boss arrives. */
  length: number;
  /** Respawn points, ascending, starting at 0. */
  checkpoints: number[];
  /** Terrain outline: [distance, floor height, ceiling height], joined by straight lines. */
  terrain: [number, number, number][];
  /** Must be sorted by `at`. */
  spawns: Spawn[];
}

export const STAGE_1: Stage = {
  length: 4120, // Far enough past the last terrain for the boss arena to be clear.
  checkpoints: [0, 1300, 2500, 3650],
  terrain: [
    [0, 0, 0], [1500, 0, 0], [1620, 24, 0], [1800, 24, 16], [1900, 48, 16], [2050, 48, 30],
    [2150, 20, 30], [2350, 20, 14], [2480, 14, 14], [2750, 14, 40], [2850, 40, 40],
    [3050, 40, 40], [3150, 60, 16], [3300, 60, 16], [3400, 16, 50], [3560, 16, 50],
    [3700, 0, 0],
  ],
  spawns: [
    { at: 60, kind: 'fan', y: 50, count: 5 },
    { at: 200, kind: 'fan', y: 150, count: 5 },
    { at: 340, kind: 'carrier', y: 100 },
    { at: 420, kind: 'rusher', y: 40, count: 3 },
    { at: 520, kind: 'fan', y: 70, count: 5 },
    { at: 600, kind: 'fan', y: 130, count: 5 },
    { at: 740, kind: 'carrier', y: 60 },
    { at: 780, kind: 'carrier', y: 140 },
    { at: 860, kind: 'rusher', y: 160, count: 4 },
    { at: 980, kind: 'fan', y: 100, count: 6 },
    { at: 1120, kind: 'rusher', y: 30, count: 3 },
    { at: 1160, kind: 'rusher', y: 170, count: 3 },
    { at: 1300, kind: 'carrier', y: 100 },
    { at: 1420, kind: 'fan', y: 80, count: 5 },
    { at: 1660, kind: 'turret' },
    { at: 1740, kind: 'turret' },
    { at: 1840, kind: 'turret', onCeiling: true },
    { at: 1900, kind: 'fan', y: 90, count: 5 },
    { at: 1980, kind: 'turret' },
    { at: 2080, kind: 'turret', onCeiling: true },
    { at: 2140, kind: 'carrier', y: 100 },
    { at: 2240, kind: 'turret' },
    { at: 2300, kind: 'rusher', y: 100, count: 4 },
    { at: 2520, kind: 'carrier', y: 90 },
    { at: 2600, kind: 'fan', y: 100, count: 6 },
    { at: 2700, kind: 'turret' },
    { at: 2880, kind: 'turret', onCeiling: true },
    { at: 2900, kind: 'turret' },
    { at: 2990, kind: 'turret', onCeiling: true },
    { at: 3010, kind: 'turret' },
    { at: 3080, kind: 'carrier', y: 90 },
    { at: 3200, kind: 'rusher', y: 70, count: 4 },
    { at: 3260, kind: 'turret' },
    { at: 3420, kind: 'turret', onCeiling: true },
    { at: 3480, kind: 'fan', y: 120, count: 6 },
    { at: 3530, kind: 'turret' },
    { at: 3680, kind: 'carrier', y: 80 },
    { at: 3720, kind: 'carrier', y: 130 },
  ],
};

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
