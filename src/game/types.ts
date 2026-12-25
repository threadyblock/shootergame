export type SoundName =
  | 'shot' | 'laser' | 'hit' | 'explode' | 'capsule' | 'power' | 'death' | 'clear';

/** Axis-aligned box: centre position plus half extents. */
export interface Box { x: number; y: number; hw: number; hh: number }

export interface Shot extends Box {
  kind: 'normal' | 'double' | 'laser' | 'missile';
  vx: number;
  vy: number;
  damage: number;
  dead: boolean;
  /** Enemies already struck, so a piercing laser damages each one only once. */
  struck: Set<Enemy>;
}

export interface Bullet extends Box { vx: number; vy: number; dead: boolean }

export type EnemyKind = 'fan' | 'rusher' | 'carrier' | 'turret';

export interface Enemy extends Box {
  kind: EnemyKind;
  hp: number;
  age: number;
  baseY: number;
  vx: number;
  vy: number;
  dead: boolean;
  onCeiling: boolean;
  squad?: Squad;
}

/** A formation: destroying every member drops a capsule. */
export interface Squad { size: number; killed: number }

export interface Capsule extends Box { dead: boolean }

export interface Boss extends Box { hp: number; plates: number[]; age: number }

export interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string }

export function overlaps(a: Box, b: Box): boolean {
  return Math.abs(a.x - b.x) < a.hw + b.hw && Math.abs(a.y - b.y) < a.hh + b.hh;
}
