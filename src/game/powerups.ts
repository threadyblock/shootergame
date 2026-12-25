export const METER = ['speed', 'missile', 'double', 'laser', 'option', 'shield'] as const;
export type PowerUp = (typeof METER)[number];

export const MAX_SPEED = 5;
export const MAX_OPTIONS = 4;
export const SHIELD_HITS = 5;

export interface Loadout {
  /** Highlighted meter slot, or -1 when nothing is highlighted. */
  cursor: number;
  speed: number;
  missile: boolean;
  weapon: 'normal' | 'double' | 'laser';
  options: number;
  shield: number;
}

export function newLoadout(): Loadout {
  return { cursor: -1, speed: 0, missile: false, weapon: 'normal', options: 0, shield: 0 };
}

/** Each capsule moves the highlight one slot along, wrapping at the end. */
export function collectCapsule(loadout: Loadout): void {
  loadout.cursor = (loadout.cursor + 1) % METER.length;
}

export function isAvailable(loadout: Loadout, power: PowerUp): boolean {
  switch (power) {
    case 'speed': return loadout.speed < MAX_SPEED;
    case 'missile': return !loadout.missile;
    case 'double':
    case 'laser': return loadout.weapon !== power;
    case 'option': return loadout.options < MAX_OPTIONS;
    case 'shield': return loadout.shield === 0;
  }
}

/** Spend the highlighted slot. Returns false, keeping the highlight, if it can't be bought. */
export function activatePowerUp(loadout: Loadout): boolean {
  const power = METER[loadout.cursor];
  if (!power || !isAvailable(loadout, power)) return false;
  switch (power) {
    case 'speed': loadout.speed++; break;
    case 'missile': loadout.missile = true; break;
    case 'double':
    case 'laser': loadout.weapon = power; break;
    case 'option': loadout.options++; break;
    case 'shield': loadout.shield = SHIELD_HITS; break;
  }
  loadout.cursor = -1;
  return true;
}
