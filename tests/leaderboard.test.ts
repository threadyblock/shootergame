import { expect, test } from 'vitest';
import { type BoardStore, handleScores, type SavedEntry } from '../netlify/board';
import { addEntry, cleanName, isRude, qualifies } from '../src/game/leaderboard';

const full = Array.from({ length: 10 }, (_, i) => ({ name: `P${i}`, score: 1000 - i * 100 }));

test('names are tidied and cut to 10 characters', () => {
  expect(cleanName('  jackie ')).toBe('JACKIE');
  expect(cleanName('Penelope-Evelyn')).toBe('PENELOPE-E');
  expect(cleanName('<b>zoë</b> 🐷')).toBe('BZOËB');
  expect(cleanName('!!!')).toBe('');
});

test('swear words are turned away, but real and silly names are fine', () => {
  for (const name of ['SHIT', 'SH1T', 'F U C K', 'ASS', 'BIG ASS', 'A55']) expect(isRude(name), name).toBe(true);
  for (const name of ['CASSIE', 'JACKIE', 'PENELOPE', 'EVELYN', 'JASON', 'DICKENS', 'FART KING', 'POOP', 'BUTT']) expect(isRude(name), name).toBe(false);
});

test('only the top 10 qualify, and ties rank below whoever was first', () => {
  expect(qualifies([], 0)).toBe(false);
  expect(qualifies([], 10)).toBe(true);
  expect(qualifies(full, 100)).toBe(false);
  expect(qualifies(full, 101)).toBe(true);
  const board = addEntry(full, { name: 'NEW', score: 900 });
  expect(board).toHaveLength(10);
  expect(board[2].name).toBe('NEW');
});

function memoryStore() {
  let entries: SavedEntry[] = [];
  let version: number | undefined;
  const store: BoardStore = {
    read: async () => ({ entries, version: version === undefined ? undefined : String(version) }),
    async write(next, from) {
      if (from !== (version === undefined ? undefined : String(version))) return false;
      entries = next;
      version = (version ?? 0) + 1;
      return true;
    },
  };
  return store;
}
const run = (n: number) => n.toString(16).padStart(32, '0');
const post = (store: BoardStore, body: unknown, type = 'application/json') =>
  handleScores(new Request('http://x/api/scores', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': type } }), store);

test('scores are saved in order, without giving away their runs', async () => {
  const store = memoryStore();
  await post(store, { name: 'Jackie', score: 500, run: run(1) });
  const reply = await post(store, { name: 'Evelyn', score: 900, run: run(2) });
  expect(await reply.json()).toEqual({ rank: 0, entries: [{ name: 'EVELYN', score: 900 }, { name: 'JACKIE', score: 500 }] });
  const list = await handleScores(new Request('http://x/api/scores'), store);
  expect((await list.json()).entries).toHaveLength(2);
});

test('playing on updates an entry and never lowers it', async () => {
  const store = memoryStore();
  await post(store, { name: 'Penelope', score: 500, run: run(1) });
  await post(store, { name: 'Penelope', score: 800, run: run(1) });
  await post(store, { name: 'Penelope', score: 100, run: run(1) });
  expect((await store.read()).entries).toEqual([{ name: 'PENELOPE', score: 800, run: run(1) }]);
});

test('scores sent at the same moment are all kept', async () => {
  const store = memoryStore();
  const replies = await Promise.all([1, 2, 3].map((n) => post(store, { name: `Kid ${n}`, score: n * 100, run: run(n) })));
  expect(replies.map(({ status }) => status)).toEqual([200, 200, 200]);
  expect((await store.read()).entries.map(({ score }) => score)).toEqual([300, 200, 100]);
});

test('bad entries are refused', async () => {
  const store = memoryStore();
  const good = { name: 'Jackie', score: 500, run: run(1) };
  for (const bad of [null, {}, { ...good, name: '' }, { ...good, name: 'sh1t' }, { ...good, score: -5 }, { ...good, score: 1.5 }, { ...good, score: 1e9 }, { ...good, score: '500' }, { ...good, run: 'x' }]) {
    expect((await post(store, bad)).status, JSON.stringify(bad)).toBe(400);
  }
  expect((await post(store, good, 'text/plain')).status).toBe(415);
  expect((await store.read()).entries).toEqual([]);
});
