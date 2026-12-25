import { getStore } from '@netlify/blobs';
import { type BoardStore, handleScores, type SavedEntry } from '../board';

const KEY = 'top-10';

export default (request: Request): Promise<Response> => {
  const blobs = getStore({ name: 'leaderboard', consistency: 'strong' });
  const store: BoardStore = {
    async read() {
      const saved = await blobs.getWithMetadata(KEY, { type: 'json' });
      return { entries: (saved?.data as SavedEntry[] | undefined) ?? [], version: saved?.etag };
    },
    async write(entries, version) {
      const { modified } = await blobs.setJSON(KEY, entries, version ? { onlyIfMatch: version } : { onlyIfNew: true });
      return modified;
    },
  };
  return handleScores(request, store);
};

export const config = {
  path: '/api/scores',
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
