import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGameServer } from '@boga/game-server';
import { store } from './rooms';

const server = createGameServer({
  name: 'Sixnimmt',
  store,
  appDir: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  defaultPort: 3002,
  dataEnv: 'SIXNIMMT_DATA',
});

/** Exported so tests can run the real server on an ephemeral port. */
export const { start, stop } = server;

/** Lets the boga server mount this game next to the others. */
export { server as game };

server.runIfMain(import.meta.url);
