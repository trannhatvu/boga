import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGames } from './games.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const games = loadGames(root);

const catalog = {
  games: games.map(({ id, name, description, path: gamePath }) => ({ id, name, description, path: gamePath })),
};
const out = path.join(root, 'apps', 'home', 'src', 'games.generated.json');
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`Wrote ${games.length} game(s) to apps/home/src/games.generated.json`);
