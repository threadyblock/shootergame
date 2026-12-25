/** Slots bought with the power-up button. Burger upgrades are separate and automatic. */
export const METER = ['turbo', 'rings', 'piglet', 'shield'] as const;
export type PowerUp = (typeof METER)[number];

export const MAX_TURBO = 4;
export const MAX_PIGLETS = 4;
export const SHIELD_HITS = 5;

export interface BurgerLevel { name: string; damage: number; cooldown: number; hw: number; hh: number; fries: boolean }

/** Every token moves one step down this list. */
export const BURGERS: BurgerLevel[] = [
  { name: 'BURGER', damage: 1, cooldown: 11, hw: 7, hh: 5, fries: false },
  { name: 'BACON', damage: 1.5, cooldown: 10, hw: 7, hh: 5.5, fries: false },
  { name: 'CHEESE', damage: 2, cooldown: 10, hw: 7, hh: 6, fries: false },
  { name: 'LOADED', damage: 2.5, cooldown: 9, hw: 7.5, hh: 7.5, fries: false },
  { name: 'FRIES!', damage: 3, cooldown: 9, hw: 7.5, hh: 7.5, fries: true },
];

/** How often burgers are thrown and how fast they fly, relative to no turbo. */
export function turboBoost(turbo: number): { rate: number; flight: number } {
  return { rate: 1 + turbo * 0.12, flight: 1 + turbo * 0.12 };
}

export interface Loadout {
  /** Highlighted meter slot, or -1 when nothing is highlighted. */
  cursor: number;
  /** Index into BURGERS. */
  burger: number;
  /** Times burgers have been sped up. */
  turbo: number;
  /** Onion rings that drop and roll along the ground. */
  rings: boolean;
  /** Helpers that follow the pig and copy its weapons. */
  piglets: number;
  shield: number;
}

export function newLoadout(): Loadout {
  return { cursor: -1, burger: 0, turbo: 0, rings: false, piglets: 0, shield: 0 };
}

/** Losing a pig costs one topping, one piglet and any shield; turbo and onion rings are kept. */
export function loseUpgrades(loadout: Loadout): void {
  loadout.burger = Math.max(0, loadout.burger - 1);
  loadout.piglets = Math.max(0, loadout.piglets - 1);
  loadout.shield = 0;
}

/** Each token adds toppings and moves the meter highlight one slot along, wrapping at the end. */
export function collectToken(loadout: Loadout): void {
  loadout.burger = Math.min(loadout.burger + 1, BURGERS.length - 1);
  loadout.cursor = (loadout.cursor + 1) % METER.length;
}

export function isAvailable(loadout: Loadout, power: PowerUp): boolean {
  switch (power) {
    case 'turbo': return loadout.turbo < MAX_TURBO;
    case 'rings': return !loadout.rings;
    case 'piglet': return loadout.piglets < MAX_PIGLETS;
    case 'shield': return loadout.shield === 0;
  }
}

/** Spend the highlighted slot. Returns false, keeping the highlight, if it can't be bought. */
export function activatePowerUp(loadout: Loadout): boolean {
  const power = METER[loadout.cursor];
  if (!power || !isAvailable(loadout, power)) return false;
  switch (power) {
    case 'turbo': loadout.turbo++; break;
    case 'rings': loadout.rings = true; break;
    case 'piglet': loadout.piglets++; break;
    case 'shield': loadout.shield = SHIELD_HITS; break;
  }
  loadout.cursor = -1;
  return true;
}
