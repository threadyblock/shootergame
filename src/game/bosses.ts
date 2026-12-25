import type { BulletLook } from './types';

export interface BossCharacter {
  /** Shown in a speech bubble and spoken aloud when the boss arrives. */
  line: string;
  /** Pitch of the spoken voice, where 1 is normal. */
  pitch: number;
  /** What gets thrown straight ahead. Every boss also lobs cheese at the pig. */
  throws: BulletLook;
  splat: string;
}

export const BOSSES = {
  sarah: {
    line: 'I am Auntie Sarah, I smell like beef and cheese!!!', pitch: 1.4, throws: 'poop', splat: '#8a5230',
  },
  richard: {
    line: 'I am Uncle Richard, you have too much farts!!!', pitch: 0.6, throws: 'mold', splat: '#ffd02e',
  },
} satisfies Record<string, BossCharacter>;
export type BossName = keyof typeof BOSSES;
