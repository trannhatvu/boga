import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import express from 'express';
import type { GameHost } from '@boga/game-server';
import { loadGames, type Game } from '../../../scripts/games.mjs';

/** What every game's `server/index.ts` exports as `game`. */
type MountableGame = {
  name: string;
  mount: (host: GameHost, prefix: string) => void;
  enablePersistence: (file?: string) => string;
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

export type BogaServerOptions = {
  /** Repository root, where `apps/<game>/boga.game.json` manifests are found. */
  root?: string;
  /** Saves each game to `<dataDir>/<id>/rooms.json`; unset keeps each game's own default location. */
  dataDir?: string;
  /** Skip loading saved rooms (tests). */
  persist?: boolean;
  /** Folder with the built homepage. */
  homeDist?: string;
};

/**
 * One process for the whole site: the homepage at `/` and every game under `/<id>/`, each
 * with its own rooms and its own Socket.IO endpoint at `/<id>/socket.io`.
 */
export async function createBogaServer(options: BogaServerOptions = {}) {
  const repo = options.root ?? root;
  const games = loadGames(repo);
  const app = express();
  const http = createServer(app);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, games: games.map((game) => game.id) });
  });

  const mounted: Game[] = [];
  for (const game of games) {
    const entry = pathToFileURL(path.join(repo, game.dir, 'server', 'index.ts')).href;
    const { game: server } = (await import(entry)) as { game?: MountableGame };
    if (!server) throw new Error(`${game.dir}/server/index.ts must export "game" (the createGameServer result).`);
    if (options.persist !== false) {
      const file = options.dataDir ? path.join(options.dataDir, game.id, 'rooms.json') : undefined;
      console.log(`${game.name}: rooms saved in ${server.enablePersistence(file)}`);
    }
    // Express matches `/id` and `/id/` alike, so only redirect the one without the slash.
    app.get(`/${game.id}`, (req, res, next) => (req.originalUrl.split('?')[0].endsWith('/') ? next() : res.redirect(301, `/${game.id}/`)));
    server.mount({ app, http }, `/${game.id}`);
    mounted.push(game);
  }

  app.use(express.static(options.homeDist ?? path.join(repo, 'apps', 'home', 'dist')));

  function start(port: number): Promise<number> {
    return new Promise((resolve) => {
      http.listen(port, () => {
        const address = http.address();
        resolve(typeof address === 'object' && address ? address.port : port);
      });
    });
  }

  function stop(): Promise<void> {
    return new Promise((resolve) => http.close(() => resolve()));
  }

  return { games: mounted, http, start, stop };
}

const entryFile = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entryFile === fileURLToPath(import.meta.url)) {
  const site = await createBogaServer({ dataDir: process.env.BOGA_DATA });
  const port = await site.start(Number(process.env.PORT ?? 3000));
  console.log(`Boga listening on http://localhost:${port} with ${site.games.map((game) => game.id).join(', ')}`);
}
