import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGameServer } from '@boga/game-server';
import { setMap, store } from './rooms';

const server = createGameServer({
  name: 'Catan',
  store,
  appDir: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  defaultPort: 3001,
  dataEnv: 'CATAN_DATA',
  // The host picks the board in the lobby.
  extendSocket(socket, { currentSeat, broadcast }) {
    socket.on('room:map', (map: unknown) => {
      const seated = currentSeat(socket);
      if (!seated) return;
      const error = setMap(seated.room, seated.seat.playerId, map);
      if (error) return socket.emit('error:message', error);
      broadcast(seated.room);
    });
  },
});

/** Exported so tests can run the real server on an ephemeral port. */
export const { start, stop } = server;

/** Lets the boga server mount this game next to the others. */
export { server as game };

server.runIfMain(import.meta.url);
