import type { BossName } from './bosses';
import type { Look } from './cast';

export type SoundName =
  | 'shot' | 'spit' | 'hit' | 'explode' | 'token' | 'power' | 'death' | 'clear' | 'toot' | 'blast';

/** Axis-aligned box: centre position plus half extents. */
export interface Box { x: number; y: number; hw: number; hh: number }

export interface Shot extends Box {
  kind: 'burger' | 'fry' | 'ring';
  /** Burger level that fired it, which decides the toppings drawn. */
  level: number;
  vx: number;
  vy: number;
  damage: number;
  dead: boolean;
}

export type BulletLook = 'seed' | 'poop' | 'mold' | 'stink' | 'boba' | 'cheese' | 'cookie' | 'nut';
export interface Bullet extends Box { vx: number; vy: number; look: BulletLook; dead: boolean }

export type EnemyKind = 'fan' | 'rusher' | 'carrier' | 'turret';

export interface Enemy extends Box {
  kind: EnemyKind;
  look: Look;
  hp: number;
  age: number;
  baseY: number;
  vx: number;
  vy: number;
  dead: boolean;
  onCeiling: boolean;
  squad?: Squad;
}

/** A formation: destroying every member drops a token. */
export interface Squad { size: number; killed: number }

export interface Token extends Box { dead: boolean }

export interface Boss extends Box {
  name: BossName;
  hp: number;
  maxHp: number;
  /** Starting hp of the body and teeth together. */
  maxHealth: number;
  plates: number[];
  age: number;
  /** Which of the level's fights this is, counting from 1. */
  fight: number;
  /** True for the fight that ends the level. */
  final: boolean;
  /** Steps since it was beaten; it swells up and pops. */
  defeated?: number;
}

/** A drifting cloud of fart. */
export interface Puff { x: number; y: number; vx: number; vy: number; size: number; age: number; life: number }

export interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string }

export function overlaps(a: Box, b: Box): boolean {
  return Math.abs(a.x - b.x) < a.hw + b.hw && Math.abs(a.y - b.y) < a.hh + b.hh;
}
