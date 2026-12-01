import { createServer, type Server as HttpServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server, type Socket } from 'socket.io';
import { unfinishedRoomLimitMessage, type EnterAck, type PlayerId } from '@boga/game-core';
import type { Room, RoomStore, Seat } from './roomStore';

export type GameServerOptions<State, Action, View, Extra extends object> = {
  /** Shown in the startup log, e.g. "Catan". */
  name: string;
  store: RoomStore<State, Action, View, Extra>;
  /** The game's app folder: the built client is served from `<appDir>/dist`, saves go to `<appDir>/data` by default. */
  appDir: string;
  defaultPort: number;
  /** Environment variable that overrides the save file path, e.g. CATAN_DATA. */
  dataEnv: string;
  /** Lets a game add its own socket events, such as choosing a map in the lobby. */
  extendSocket?: (socket: Socket, helpers: SocketHelpers<State, Extra>) => void;
};

export type SocketHelpers<State, Extra extends object> = {
  currentSeat: (socket: Socket) => { room: Room<State, Extra>; seat: Seat } | undefined;
  broadcast: (room: Room<State, Extra>) => boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSeatTokenMap(value: unknown): value is Record<string, string> {
  return isRecord(value) && Object.values(value).every((token) => typeof token === 'string' && token.length > 0);
}

/** The shared HTTP server a game is mounted on when several games run in one process. */
export type GameHost = { app: express.Express; http: HttpServer };

/**
 * Express + Socket.IO for one game. Owns the transport and the seat protocol
 * (`room:create|join|rejoin|leave`, `game:start`, `game:action`, `sync`); the game
 * supplies its rules through the room store.
 */
export function createGameServer<State, Action extends { type: string }, View, Extra extends object>(
  options: GameServerOptions<State, Action, View, Extra>,
) {
  const { store } = options;
  type R = Room<State, Extra>;

  const port = Number(process.env.PORT ?? options.defaultPort);
  // Routes live on a router so the game can run alone (at `/`) or be mounted under a prefix.
  const router = express.Router();
  let io: Server | undefined;

  function roomLimitError(seatTokens: Record<string, string>): string | null {
    if (store.unfinishedRoomCountForSeatTokens(seatTokens) < store.maxUnfinishedRooms) return null;
    return unfinishedRoomLimitMessage(store.maxUnfinishedRooms);
  }

  /** Which seat each live socket is sitting in. */
  const sockets = new Map<string, { room: R; seat: Seat }>();

  function currentSeat(socket: Socket): { room: R; seat: Seat } | undefined {
    const seated = sockets.get(socket.id);
    if (!seated) return undefined;
    if (seated.seat.socketId !== socket.id || !seated.room.seats.includes(seated.seat)) {
      sockets.delete(socket.id);
      return undefined;
    }
    return seated;
  }

  function releaseSocket(socket: Socket): void {
    const seated = currentSeat(socket);
    if (!seated) return;
    sockets.delete(socket.id);
    store.leaveRoom(seated.room, seated.seat);
    broadcast(seated.room);
  }

  /** Save room data and surface persistence failures without exposing game state. */
  function persistRooms(room?: R): boolean {
    try {
      store.saveRooms();
      return true;
    } catch (error) {
      console.error('Failed to persist room data.', error);
      const message = 'Room changes could not be saved and may be lost if the server stops.';
      if (room) {
        for (const seat of room.seats) {
          if (seat.socketId) io?.to(seat.socketId).emit('error:message', message);
        }
      } else {
        io?.emit('error:message', message);
      }
      return false;
    }
  }

  /** Push everyone in a room their own view — each player sees only what they may know. */
  function broadcast(room: R): boolean {
    const persisted = persistRooms(room);
    for (const seat of room.seats) {
      if (!seat.socketId) continue;
      io?.to(seat.socketId).emit('sync', {
        room: store.roomView(room),
        view: store.viewForSeat(room, seat),
        you: { id: seat.playerId, name: seat.name },
      });
    }
    return persisted;
  }

  type Ack = (response: EnterAck) => void;

  function seatSocket(socket: Socket, room: R, seat: Seat, ack?: Ack): void {
    const previous = currentSeat(socket);
    if (previous && (previous.room !== room || previous.seat !== seat)) releaseSocket(socket);
    sockets.set(socket.id, { room, seat });
    const persisted = broadcast(room);
    ack?.({ ok: true, code: room.code, token: seat.token, playerId: seat.playerId, persisted });
  }

  function onConnection(socket: Socket): void {
    socket.on('room:create', (payload: unknown = {}, ack?: Ack) => {
      if (!isRecord(payload) || !isSeatTokenMap(payload.seats)) {
        return ack?.({ ok: false, error: 'A saved seat-token map is required.' });
      }
      const limitError = roomLimitError(payload.seats);
      if (limitError) return ack?.({ ok: false, error: limitError });
      const { room, seat } = store.createRoom(payload.name, socket.id);
      seatSocket(socket, room, seat, ack);
    });

    socket.on('room:join', (payload: unknown = {}, ack?: Ack) => {
      if (!isRecord(payload) || !isSeatTokenMap(payload.seats)) {
        return ack?.({ ok: false, error: 'A saved seat-token map is required.' });
      }
      const limitError = roomLimitError(payload.seats);
      if (limitError) return ack?.({ ok: false, error: limitError });
      const result = store.joinRoom(payload.code, payload.name, socket.id);
      if (typeof result === 'string') return ack?.({ ok: false, error: result });
      seatSocket(socket, result.room, result.seat, ack);
    });

    socket.on('room:rejoin', ({ code, token }: { code?: string; token?: string } = {}, ack?: Ack) => {
      const result = store.rejoinRoom(code, token, socket.id);
      if (typeof result === 'string') return ack?.({ ok: false, error: result });
      if (result.previousSocketId && result.previousSocketId !== socket.id) {
        sockets.delete(result.previousSocketId);
        const previous = io?.sockets.sockets.get(result.previousSocketId);
        previous?.emit('seat:replaced');
        previous?.disconnect(true);
      }
      seatSocket(socket, result.room, result.seat, ack);
    });

    socket.on('room:leave', () => {
      releaseSocket(socket);
    });

    socket.on('game:start', () => {
      const seated = currentSeat(socket);
      if (!seated) return;
      const error = store.startGame(seated.room, seated.seat.playerId);
      if (error) return socket.emit('error:message', error);
      broadcast(seated.room);
    });

    socket.on('game:resume', () => {
      const seated = currentSeat(socket);
      if (!seated) return socket.emit('error:message', 'You are not in a game.');
      const error = store.resumePausedRoom(seated.room, seated.seat.playerId);
      if (error) return socket.emit('error:message', error);
      broadcast(seated.room);
    });

    socket.on('game:end', () => {
      const seated = currentSeat(socket);
      if (!seated) return socket.emit('error:message', 'You are not in a game.');
      const error = store.endPausedRoom(seated.room, seated.seat.playerId);
      if (error) return socket.emit('error:message', error);
      persistRooms(seated.room);
      for (const seat of seated.room.seats) {
        if (seat.socketId) {
          sockets.delete(seat.socketId);
        }
      }
      for (const seat of seated.room.seats) {
        if (seat.socketId) io?.to(seat.socketId).emit('game:ended');
      }
    });

    socket.on('game:action', (action: Action) => {
      const seated = currentSeat(socket);
      if (!seated) return socket.emit('error:message', 'You are not in a game.');
      if (!action || typeof action !== 'object' || typeof action.type !== 'string') return;

      // The rules engine is the only authority: the client's opinion of legality is
      // irrelevant, and a rejected action changes nothing.
      const error = store.act(seated.room, seated.seat.playerId as PlayerId, action);
      if (error) return socket.emit('error:message', error);
      broadcast(seated.room);
    });

    options.extendSocket?.(socket, { currentSeat, broadcast });

    socket.on('disconnect', () => {
      const seated = currentSeat(socket);
      sockets.delete(socket.id);
      if (!seated) return;
      for (const room of store.markDisconnected(socket.id)) broadcast(room);
    });
  }

  router.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  router.get('/api/rooms', (_req, res) => {
    res.status(405).set('Allow', 'POST').json({ error: 'Seat tokens are required.' });
  });

  router.post('/api/rooms', express.json(), (req, res) => {
    const body: unknown = req.body;
    const seats = isRecord(body) ? body.seats : undefined;
    if (!isSeatTokenMap(seats)) {
      return res.status(400).json({ error: 'A saved seat-token map is required.' });
    }
    const rooms = store.roomsSnapshotForSeatTokens(seats);
    res.json({ count: rooms.length, rooms });
  });

  router.get('/api/room/:code', (_req, res) => {
    res.status(405).set('Allow', 'POST').json({ error: 'A seat token is required.' });
  });

  router.post('/api/room/:code', express.json(), (req, res) => {
    const body: unknown = req.body;
    if (!isRecord(body) || typeof body.token !== 'string' || body.token.length === 0) {
      return res.status(400).json({ error: 'A seat token is required.' });
    }
    const room = store.getRoomForSeatToken(req.params.code, body.token);
    if (!room) return res.status(404).json({ error: 'not found' });
    res.json(store.roomView(room));
  });

  // In production the built client is served from the same process, so there is
  // one thing to run and one port to open.
  if (process.env.NODE_ENV === 'production') {
    const dist = path.resolve(options.appDir, 'dist');
    router.use(express.static(dist));
    router.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  setInterval(
    () => {
      store.sweepStaleRooms();
      persistRooms();
    },
    15 * 60 * 1000,
  ).unref();

  function attach(http: HttpServer, socketPath: string): void {
    io = new Server(http, { cors: { origin: true }, path: socketPath });
    io.on('connection', onConnection);
  }

  /** Exported so tests can run the real server on an ephemeral port. */
  function start(listenPort: number = port): Promise<number> {
    const app = express();
    app.use(router);
    const http = createServer(app);
    attach(http, '/socket.io');
    return new Promise((resolve) => {
      http.listen(listenPort, () => {
        const address = http.address();
        resolve(typeof address === 'object' && address ? address.port : listenPort);
      });
    });
  }

  function stop(): Promise<void> {
    return new Promise((resolve) => {
      if (!io) return resolve();
      io.close(() => resolve());
    });
  }

  /**
   * Serves this game from a shared server under `prefix` (for example `/catan`): its routes and
   * built client at `<prefix>/`, and its socket at `<prefix>/socket.io`.
   */
  function mount(host: GameHost, prefix: string): void {
    host.app.use(prefix, router);
    attach(host.http, `${prefix}/socket.io`);
  }

  /** Loads saved rooms and keeps saving to `file`, or to the game's `dataEnv` / `<appDir>/data` default. */
  function enablePersistence(file?: string): string {
    const target = file ?? process.env[options.dataEnv] ?? path.resolve(options.appDir, 'data', 'rooms.json');
    store.enablePersistence(target);
    return target;
  }

  /**
   * Call with the game's `import.meta.url`: the server only listens when that file is
   * the entry point, so importing it in a test does not grab the production port.
   */
  function runIfMain(importMetaUrl: string): void {
    const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
    if (entry !== fileURLToPath(importMetaUrl)) return;
    enablePersistence();
    void start().then((actual) => console.log(`${options.name} server listening on http://localhost:${actual}`));
  }

  return { name: options.name, start, stop, mount, enablePersistence, runIfMain };
}
