import type { PowerUp } from './powerups';

/** Who you can play as. They only look different; they all fly and throw the same. */
export const HEROES = {
  pig: { name: 'PIG', plural: 'PIGS', baby: 'PIGLET', splat: '#ff9ecb' },
  cow: { name: 'COW', plural: 'COWS', baby: 'CALF', splat: '#ffffff' },
  chicken: { name: 'CHICKEN', plural: 'CHICKENS', baby: 'CHICK', splat: '#ffd34f' },
} as const;
export type Hero = keyof typeof HEROES;
export const HERO_NAMES = Object.keys(HEROES) as Hero[];

export const isHero = (name: unknown): name is Hero => HERO_NAMES.includes(name as Hero);

/** What a power-up is called on screen: each hero has its own kind of little helper. */
export function powerLabel(power: PowerUp, hero: Hero): string {
  return power === 'piglet' ? HEROES[hero].baby : power.toUpperCase();
}
