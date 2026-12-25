import { type BossName, BOSSES } from './bosses';
import type { PowerUp } from './powerups';

/** Who you can play as. They only look different; they all fly and throw the same. */
export const HEROES = {
  pig: { name: 'PIG', plural: 'PIGS', baby: 'PIGLET', splat: '#ff9ecb' },
  cow: { name: 'COW', plural: 'COWS', baby: 'CALF', splat: '#ffffff' },
  chicken: { name: 'CHICKEN', plural: 'CHICKENS', baby: 'CHICK', splat: '#ffd34f' },
  sarah: { name: 'SARAH', plural: 'SARAHS', baby: 'NUGGET', splat: BOSSES.sarah.splat },
  richard: { name: 'RICHARD', plural: 'RICHARDS', baby: 'CRUMB', splat: BOSSES.richard.splat },
  kelly: { name: 'KELLY', plural: 'KELLYS', baby: 'BUN', splat: BOSSES.kelly.splat },
  boba: { name: 'BUBBLE TEA', plural: 'BUBBLE TEAS', baby: 'PEARL', splat: BOSSES.boba.splat },
} as const;
export type Hero = keyof typeof HEROES;
export const HERO_NAMES = Object.keys(HEROES) as Hero[];

export const isHero = (name: unknown): name is Hero => HERO_NAMES.includes(name as Hero);
/** The bosses can only be played once the game has been beaten. */
export const isBoss = (hero: Hero): hero is BossName => hero in BOSSES;

/** How the select screen lays them out. */
export const HERO_ROWS: Hero[][] = [HERO_NAMES.filter((hero) => !isBoss(hero)), HERO_NAMES.filter(isBoss)];

/** The hero one step along (wrapping round) or in the other row, skipping the bosses while they're locked. */
export function nextHero(from: Hero, across: number, down: number, bossesUnlocked: boolean): Hero {
  const choices = bossesUnlocked ? HERO_NAMES : HERO_ROWS[0];
  if (across) return choices[(choices.indexOf(from) + across + choices.length) % choices.length];
  const row = HERO_ROWS.findIndex((heroes) => heroes.includes(from));
  const other = HERO_ROWS[row + down];
  if (!other || !bossesUnlocked) return from;
  return other[Math.round((HERO_ROWS[row].indexOf(from) / (HERO_ROWS[row].length - 1)) * (other.length - 1))];
}

/** What a power-up is called on screen: each hero has its own kind of little helper. */
export function powerLabel(power: PowerUp, hero: Hero): string {
  return power === 'piglet' ? HEROES[hero].baby : power.toUpperCase();
}
