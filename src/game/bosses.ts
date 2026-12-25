import type { Speaker } from '../engine/voices';
import type { BulletLook } from './types';

export interface BossCharacter {
  /** Shown on the health meter. */
  title: string;
  /** Shown in a speech bubble and spoken aloud when the boss arrives. */
  line: string;
  speaker: Speaker;
  /** Pitch of the spoken voice, where 1 is normal. Far from 1, words get hard to make out. */
  pitch: number;
  /** What gets thrown straight ahead, or sprayed from the straw. */
  throws: BulletLook;
  /** What gets aimed at the pig. */
  lobs: BulletLook;
  splat: string;
}

export const BOSSES = {
  sarah: {
    title: 'AUNTIE SARAH',
    line: 'I am Auntie Sarah, I smell like beef and cheese!!!', speaker: 'woman', pitch: 1.2, throws: 'poop', lobs: 'cheese', splat: '#8a5230',
  },
  richard: {
    title: 'UNCLE RICHARD',
    line: 'I am Uncle Richard, you have too much farts!!!', speaker: 'man', pitch: 0.9, throws: 'mold', lobs: 'cheese', splat: '#ffd02e',
  },
  kelly: {
    title: 'AUNTIE KELLY',
    line: 'I am Auntie Kelly, I am no fun and refuse to play this game!!!', speaker: 'woman', pitch: 0.95, throws: 'stink', lobs: 'cookie', splat: '#ffb59e',
  },
  boba: {
    title: 'BUBBLE TEA',
    line: 'Jackie, Penelope and Evelyn have the best aunts and uncles and they are ungrateful!',
    speaker: 'man', pitch: 1.15, throws: 'stink', lobs: 'boba', splat: '#d9a876',
  },
} satisfies Record<string, BossCharacter>;
export type BossName = keyof typeof BOSSES;
