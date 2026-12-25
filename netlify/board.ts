import { addEntry, cleanName, type Entry, isRude, MAX_SCORE } from '../src/game/leaderboard';

/** `run` identifies one play-through, so playing on after the win screen updates an entry instead of adding another. */
export interface SavedEntry extends Entry {
  run: string;
}

export interface BoardStore {
  /** `version` is undefined until the first score is saved. */
  read(): Promise<{ entries: SavedEntry[]; version?: string }>;
  /** Saves only if nobody else has since `version` was read. Returns whether it did. */
  write(entries: SavedEntry[], version: string | undefined): Promise<boolean>;
}

const ATTEMPTS = 6;

const reply = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
/** Runs stay private: knowing one would let somebody change that entry. */
const shown = (entries: SavedEntry[]): Entry[] => entries.map(({ name, score }) => ({ name, score }));

function parse(body: unknown): SavedEntry | undefined {
  const { name, score, run } = (body ?? {}) as Record<string, unknown>;
  if (typeof name !== 'string' || name.length > 100 || typeof run !== 'string' || !/^[0-9a-f]{32}$/.test(run)) return undefined;
  if (typeof score !== 'number' || !Number.isInteger(score) || score <= 0 || score > MAX_SCORE) return undefined;
  const tidy = cleanName(name);
  return tidy && !isRude(tidy) ? { name: tidy, score, run } : undefined;
}

/** GET lists the top scores. POST adds one, and also says where it came (-1 if it didn't make it). */
export async function handleScores(request: Request, store: BoardStore): Promise<Response> {
  if (request.method === 'GET') return reply({ entries: shown((await store.read()).entries) });
  if (request.method !== 'POST') return reply({ error: 'Not allowed' }, 405);
  // Browsers won't let other websites send this type without permission, which we never give.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply({ error: 'Send JSON' }, 415);

  const entry = parse(await request.json().catch(() => undefined));
  if (!entry) return reply({ error: 'Bad entry' }, 400);

  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const { entries, version } = await store.read();
    const before = entries.find(({ run }) => run === entry.run);
    const best = before && before.score > entry.score ? { ...entry, score: before.score } : entry;
    const next = addEntry(entries.filter(({ run }) => run !== entry.run), best);
    const rank = next.indexOf(best);
    if (rank === -1 || await store.write(next, version)) return reply({ entries: shown(next), rank });
    // Someone else's score landed at the same moment, so try again on top of theirs.
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 100 * (attempt + 1)));
  }
  return reply({ error: 'Busy' }, 503);
}
