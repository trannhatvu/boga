import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGameServer } from '@boga/game-server';
import { store } from './rooms';

const server = createGameServer({
  name: 'Bang!',
  store,
  appDir: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  defaultPort: 3005,
  dataEnv: 'BANG_DATA',
});

export const { start, stop } = server;
export { server as game };

server.runIfMain(import.meta.url);
