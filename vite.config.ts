import { defineConfig, type Plugin } from 'vite';
import { type BoardStore, handleScores, type SavedEntry } from './netlify/board';

/** Stands in for the Netlify function while developing. Its scores last until the server stops. */
function practiceLeaderboard(): Plugin {
  let entries: SavedEntry[] = [];
  let version = 0;
  const store: BoardStore = {
    read: async () => ({ entries, version: String(version) }),
    async write(next, from) {
      if (from !== String(version)) return false;
      entries = next;
      version++;
      return true;
    },
  };
  return {
    name: 'practice-leaderboard',
    configureServer(server) {
      server.middlewares.use('/api/scores', async (req, res) => {
        const chunks: Uint8Array[] = [];
        for await (const chunk of req) chunks.push(chunk);
        const { method = 'GET' } = req;
        const body = method === 'POST' ? new TextDecoder().decode(await new Blob(chunks as BlobPart[]).arrayBuffer()) : undefined;
        const response = await handleScores(new Request('http://localhost/api/scores', {
          method, body, headers: { 'Content-Type': req.headers['content-type'] ?? '' },
        }), store);
        res.statusCode = response.status;
        res.setHeader('Content-Type', 'application/json');
        res.end(await response.text());
      });
    },
  };
}

// Relative base so the build also works from a sub-path (e.g. GitHub Pages).
export default defineConfig({ base: './', plugins: [practiceLeaderboard()] });
