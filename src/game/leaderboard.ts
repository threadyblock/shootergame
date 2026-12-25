/** The rules of the top 10, shared by the game and the server. */
export const BOARD_SIZE = 10;
export const NAME_LENGTH = 10;
export const MAX_SCORE = 9_999_999;

export interface Entry {
  name: string;
  score: number;
}

/** Tidy a typed name: capitals, letters and digits only (plus spaces, hyphens and apostrophes), and at most 10 characters. */
export function cleanName(text: string): string {
  const tidy = text.normalize('NFC').toUpperCase().replace(/[^\p{L}\p{M}\p{N} '’-]/gu, '').replace(/\s+/g, ' ').trim();
  return [...tidy].slice(0, NAME_LENGTH).join('').trim();
}

// Names children shouldn't have to read. The first list counts anywhere; the second only as a whole
// word, since those hide inside real names such as Cassie.
const RUDE_ANYWHERE = ['FUCK', 'FUK', 'SHIT', 'CUNT', 'BITCH', 'NIGG', 'FAGG', 'WHORE', 'PENIS', 'VAGINA', 'PORN', 'ASSHOLE', 'BASTARD'];
const RUDE_WORDS = ['ASS', 'DICK', 'COCK', 'PUSSY', 'SEX', 'SEXY', 'SLUT', 'TITS', 'FAG', 'RAPE', 'NAZI', 'HITLER', 'CUM', 'WANK', 'WANKER', 'TWAT'];
const LOOKALIKES: Record<string, string> = { 0: 'O', 1: 'I', 3: 'E', 4: 'A', 5: 'S', 7: 'T' };

export function isRude(name: string): boolean {
  const plain = name.toUpperCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[013457]/g, (digit) => LOOKALIKES[digit]);
  const letters = plain.replace(/[^\p{L}]/gu, '');
  return RUDE_ANYWHERE.some((word) => letters.includes(word))
    || [letters, ...plain.split(/[^\p{L}]+/u)].some((word) => RUDE_WORDS.includes(word));
}

/** Whether a score earns a place. */
export function qualifies(board: readonly Entry[], score: number): boolean {
  return score > 0 && (board.length < BOARD_SIZE || score > board[board.length - 1].score);
}

/** The board with an entry in its place. When scores tie, whoever got there first stays ahead. */
export function addEntry<T extends Entry>(board: readonly T[], entry: T): T[] {
  const place = board.findIndex(({ score }) => score < entry.score);
  const next = [...board];
  next.splice(place === -1 ? board.length : place, 0, entry);
  return next.slice(0, BOARD_SIZE);
}
