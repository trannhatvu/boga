import { cpSync, createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Plain JS on purpose: Vite loads vite.config.ts with Node, which cannot import TypeScript
// from a linked workspace package. Types live in vite.d.ts.

/**
 * BASE_PATH mounts a game's client under a prefix (e.g. /catan/) when it is served behind a
 * path-routing reverse proxy. Defaults to the site root.
 * @param {string | undefined} [env]
 */
export function gameBase(env = process.env.BASE_PATH) {
  const trimmed = (env ?? '/').replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}/` : '/';
}

/**
 * Dev server for a game: Vite on `clientPort`, with the socket and API proxied to the game
 * server on `serverPort`. Proxy rules match the URL the browser requests, which includes the
 * base; the rewrite strips it so the server still sees /socket.io and /api.
 * @param {number} clientPort
 * @param {number} serverPort
 * @param {string} [base]
 */
export function gameServer(clientPort, serverPort, base = gameBase()) {
  const stripBase = (/** @type {string} */ path) => path.slice(base.length - 1);
  const target = `http://localhost:${serverPort}`;
  return {
    port: clientPort,
    proxy: {
      [`${base}socket.io`]: { target, ws: true, rewrite: stripBase },
      [`${base}api`]: { target, rewrite: stripBase },
    },
  };
}

/** The repository's shared `public/` folder (audio and other files every game may use). */
export const SHARED_PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');

const TYPES = /** @type {Record<string, string>} */ ({
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
});

/**
 * Serves the repository's shared `public/` folder next to a game's own one: from the dev server
 * under the game's base, and copied into the build output. Vite takes only one `publicDir`, so a
 * game keeps its own `public/` and adds this plugin to also use the shared files.
 * @param {string} [base]
 * @returns {import('vite').Plugin}
 */
export function sharedPublic(base = gameBase()) {
  let outDir = 'dist';
  let copy = false;
  return {
    name: 'boga:shared-public',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
      copy = config.command === 'build' && config.mode !== 'test';
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url ?? '/').split('?')[0]);
        const relative = (url.startsWith(base) ? url.slice(base.length) : url).replace(/^\/+/, '');
        const file = path.resolve(SHARED_PUBLIC, relative);
        if (!relative || !file.startsWith(SHARED_PUBLIC + path.sep) || !existsSync(file) || !statSync(file).isFile()) return next();
        res.setHeader('Content-Type', TYPES[path.extname(file)] ?? 'application/octet-stream');
        createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      if (copy && existsSync(SHARED_PUBLIC)) cpSync(SHARED_PUBLIC, outDir, { recursive: true });
    },
  };
}
