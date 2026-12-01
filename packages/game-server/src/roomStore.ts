import fs from 'node:fs';
import path from 'node:path';
import type { ApplyResult, PlayerId, RoomSummaryBase, RoomViewBase } from '@boga/game-core';

export type Seat = {
  /** Public identity, safe to broadcast. */
  playerId: PlayerId;
  /** Private reconnect secret — never leaves the seat's own socket. */
  token: string;
  name: string;
  socketId: string | null;
};

/** A room is the seats plus the game state, plus whatever settings a game keeps per room (`Extra`). */
export type Room<State, Extra extends object = object> = {
  code: string;
  hostId: PlayerId;
  paused: boolean;
  pausedPlayerIds: PlayerId[];
  seats: Seat[];
  state: State | null;
  updatedAt: number;
} & Extra;

/** What a game provides so the generic store and server can host it. */
export type GameDefinition<State, Action, View, Extra extends object = object> = {
  minSeats: number;
  maxSeats: number;
  /** Rooms with this many unfinished games per browser refuse new ones. */
  maxUnfinishedRooms: number;
  /** Number duplicate names ("Ann", "Ann 2"), for games where players must be told apart. */
  uniqueNames?: boolean;
  /** Per-room settings the host can change in the lobby, such as a map. */
  initialExtra?: () => Extra;
  isExtra?: (value: Record<string, unknown>) => boolean;
  createGame: (players: { id: PlayerId; name: string }[], room: Room<State, Extra>) => State;
  applyAction: (state: State, playerId: PlayerId, action: Action) => ApplyResult<State>;
  viewFor: (state: State, playerId: PlayerId) => View;
  /** Players of a state; the store flips their `connected` flag. */
  players: (state: State) => { id: PlayerId; connected: boolean }[];
  isFinished: (state: State) => boolean;
  /** Validates a saved state. Invalid saves stop the server rather than being loaded. */
  isState: (value: unknown) => value is State;
  /** Extra cross-checks of a saved room against its state, such as settings that must agree. */
  isConsistent?: (room: Room<State, Extra>) => boolean;
  /** Player IDs whose action is required at the current phase. A disconnect pauses the room. */
  requiredPlayerIds?: (state: State) => PlayerId[];
  /** Upgrades saved data written by an older version before it is validated. */
  migrate?: (saved: unknown) => unknown;
};

type DataRecord = Record<string, unknown>;

function isRecord(value: unknown): value is DataRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function hasErrorCode(error: unknown, code: string): boolean {
  return isRecord(error) && error.code === code;
}

// Unambiguous alphabet: no O/0, no I/1.
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{4}$/;
const TOKEN_ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const MAX_NAME_LENGTH = 16;

function randomString(length: number, alphabet: string): string {
  let out = '';
  for (let i = 0; i < length; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

function isSeat(value: unknown): value is Seat {
  return (
    isRecord(value) &&
    typeof value.playerId === 'string' &&
    value.playerId.length > 0 &&
    typeof value.token === 'string' &&
    value.token.length > 0 &&
    typeof value.name === 'string' &&
    value.name.length > 0 &&
    value.name.length <= MAX_NAME_LENGTH &&
    (value.socketId === null || (typeof value.socketId === 'string' && value.socketId.length > 0))
  );
}

/**
 * The store for one game: an in-memory map of rooms keyed by code, with optional
 * persistence to a JSON file. Every game gets its own instance.
 */
export function createRoomStore<State, Action, View, Extra extends object = object>(
  def: GameDefinition<State, Action, View, Extra>,
) {
  type R = Room<State, Extra>;
  type RoomView = RoomViewBase & Extra;
  type RoomSummary = RoomSummaryBase & Extra;

  const rooms = new Map<string, R>();
  let dataFile: string | null = null;
  const extraKeys = (): string[] => Object.keys(def.initialExtra?.() ?? {});
  const pickExtra = (room: R): Extra => Object.fromEntries(extraKeys().map((key) => [key, (room as DataRecord)[key]])) as Extra;

  // -- persistence -----------------------------------------------------------

  function isRoom(value: unknown): value is R {
    if (
      !isRecord(value) ||
      typeof value.code !== 'string' ||
      !CODE_PATTERN.test(value.code) ||
      !Array.isArray(value.seats) ||
      !value.seats.every(isSeat) ||
      value.seats.length === 0 ||
      value.seats.length > def.maxSeats ||
      typeof value.hostId !== 'string' ||
      !isNonNegativeInteger(value.updatedAt) ||
      (value.paused !== undefined && typeof value.paused !== 'boolean') ||
      (value.pausedPlayerIds !== undefined &&
        (!Array.isArray(value.pausedPlayerIds) ||
          value.pausedPlayerIds.some((id) => typeof id !== 'string'))) ||
      !(def.isExtra?.(value) ?? true)
    ) {
      return false;
    }

    const seats = value.seats as Seat[];
    const seatIds = new Set(seats.map((seat) => seat.playerId));
    const tokens = new Set(seats.map((seat) => seat.token));
    if (seatIds.size !== seats.length || tokens.size !== seats.length || !seatIds.has(value.hostId)) return false;
    if (value.state === null) return true;
    if (!def.isState(value.state)) return false;

    const statePlayerIds = new Set(def.players(value.state).map((player) => player.id));
    return (
      statePlayerIds.size === seats.length &&
      seats.every((seat) => statePlayerIds.has(seat.playerId)) &&
      (def.isConsistent?.(value as R) ?? true)
    );
  }

  function isRoomArray(value: unknown): value is R[] {
    if (!Array.isArray(value)) return false;
    const roomCodes = new Set<string>();
    const tokens = new Set<string>();
    for (const candidate of value) {
      if (!isRoom(candidate) || roomCodes.has(candidate.code)) return false;
      roomCodes.add(candidate.code);
      for (const seat of candidate.seats) {
        if (tokens.has(seat.token)) return false;
        tokens.add(seat.token);
      }
    }
    return true;
  }

  /**
   * Load rooms from disk and write them back after every change, so a server
   * restart does not end games. Only the real server turns this on; tests keep
   * the store in memory.
   */
  function enablePersistence(file: string): void {
    let contents: string;
    try {
      contents = fs.readFileSync(file, 'utf8');
    } catch (error) {
      if (hasErrorCode(error, 'ENOENT')) {
        rooms.clear();
        dataFile = file;
        return;
      }
      throw new Error(`Failed to read room data from ${file}`, { cause: error });
    }

    let saved: unknown;
    try {
      saved = JSON.parse(contents);
    } catch (error) {
      throw new Error(`Room data at ${file} is not valid JSON`, { cause: error });
    }
    saved = def.migrate ? def.migrate(saved) : saved;
    if (!isRoomArray(saved)) throw new Error(`Room data at ${file} has an invalid structure`);

    rooms.clear();
    for (const room of saved) {
      // Nobody is connected to a server that has just started.
      for (const seat of room.seats) seat.socketId = null;
      if (typeof room.paused !== 'boolean') room.paused = false;
      if (!Array.isArray(room.pausedPlayerIds)) room.pausedPlayerIds = [];
      if (room.state) for (const player of def.players(room.state)) player.connected = false;
      rooms.set(room.code, room);
    }
    dataFile = file;
  }

  /** Rewrites the whole store on every change; fine for a few dozen rooms, per-room files if it grows. */
  function saveRooms(): void {
    if (!dataFile) return;
    try {
      fs.mkdirSync(path.dirname(dataFile), { recursive: true });
      const tmp = `${dataFile}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify([...rooms.values()]));
      fs.renameSync(tmp, dataFile);
    } catch (error) {
      throw new Error(`Failed to save room data to ${dataFile}`, { cause: error });
    }
  }

  // -- rooms and seats -------------------------------------------------------

  function newCode(): string {
    let code = randomString(4, CODE_ALPHABET);
    while (rooms.has(code)) code = randomString(4, CODE_ALPHABET);
    return code;
  }

  function cleanName(raw: unknown, taken: readonly string[] = []): string {
    const base = (typeof raw === 'string' ? raw.trim().slice(0, MAX_NAME_LENGTH) : '') || 'Player';
    if (!def.uniqueNames) return base;
    const used = new Set(taken.map((name) => name.toLowerCase()));
    let name = base;
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base.slice(0, MAX_NAME_LENGTH - String(n).length - 1)} ${n}`;
    return name;
  }

  function roomView(room: R): RoomView {
    return {
      code: room.code,
      hostId: room.hostId,
      started: room.state !== null,
      paused: room.paused,
      pausedPlayerIds: room.pausedPlayerIds.slice(),
      players: room.seats.map((s) => ({ id: s.playerId, name: s.name, connected: s.socketId !== null })),
      ...pickExtra(room),
    };
  }

  function getRoom(code: unknown): R | undefined {
    return typeof code === 'string' ? rooms.get(code.trim().toUpperCase()) : undefined;
  }

  function getRoomForSeatToken(code: unknown, token: unknown): R | undefined {
    const room = getRoom(code);
    return room?.seats.some((seat) => seat.token === token) ? room : undefined;
  }

  function createRoom(name: unknown, socketId: string): { room: R; seat: Seat } {
    const seat: Seat = { playerId: 'p1', token: randomString(24, TOKEN_ALPHABET), name: cleanName(name), socketId };
    const room = {
      code: newCode(),
      hostId: seat.playerId,
      paused: false,
      pausedPlayerIds: [],
      seats: [seat],
      state: null,
      updatedAt: Date.now(),
      ...(def.initialExtra?.() ?? {}),
    } as R;
    rooms.set(room.code, room);
    return { room, seat };
  }

  /** Lobby seats of people who went away; a newcomer or the deal may clear them. */
  function dropOfflineSeats(room: R): void {
    room.seats = room.seats.filter((s) => s.socketId !== null);
  }

  /** Lowest free id, so a seat freed mid-lobby never leaves two players sharing one. */
  function freePlayerId(room: R): PlayerId {
    let i = 1;
    while (room.seats.some((s) => s.playerId === `p${i}`)) i++;
    return `p${i}`;
  }

  function joinRoom(code: unknown, name: unknown, socketId: string): { room: R; seat: Seat } | string {
    const room = getRoom(code);
    if (!room) return 'No game with that code.';
    if (room.state) return 'That game has already started.';
    if (room.seats.length >= def.maxSeats) dropOfflineSeats(room);
    if (room.seats.length >= def.maxSeats) return 'That game is full.';

    const seat: Seat = {
      playerId: freePlayerId(room),
      token: randomString(24, TOKEN_ALPHABET),
      name: cleanName(name, room.seats.map((s) => s.name)),
      socketId,
    };
    room.seats.push(seat);
    room.updatedAt = Date.now();
    return { room, seat };
  }

  /**
   * Reconnect by secret token. This is what makes a browser refresh survivable:
   * the seat, the hand and the turn order are all still on the server.
   */
  function rejoinRoom(
    code: unknown,
    token: unknown,
    socketId: string,
  ): { room: R; seat: Seat; previousSocketId: string | null } | string {
    const room = getRoom(code);
    if (!room) return 'No game with that code.';
    const seat = room.seats.find((s) => s.token === token);
    if (!seat) return 'That seat is not in this game.';

    const previousSocketId = seat.socketId;
    seat.socketId = socketId;
    if (room.state) {
      const player = def.players(room.state).find((p) => p.id === seat.playerId);
      if (player) player.connected = true;
    }
    if (room.pausedPlayerIds.includes(seat.playerId)) {
      room.pausedPlayerIds = room.pausedPlayerIds.filter((id) => id !== seat.playerId);
      room.paused = room.pausedPlayerIds.length > 0;
    }
    room.updatedAt = Date.now();
    return { room, seat, previousSocketId };
  }

  function startGame(room: R, playerId: PlayerId): string | null {
    if (room.hostId !== playerId) return 'Only the host can start the game.';
    if (room.state) return 'The game has already started.';
    if (room.seats.filter((s) => s.socketId !== null).length < def.minSeats) {
      return `You need at least ${def.minSeats} players.`;
    }
    dropOfflineSeats(room);

    room.state = def.createGame(room.seats.map((s) => ({ id: s.playerId, name: s.name })), room);
    room.updatedAt = Date.now();
    return null;
  }

  function act(room: R, playerId: PlayerId, action: Action): string | null {
    if (!room.state) return 'The game has not started.';
    const result = def.applyAction(room.state, playerId, action);
    if (!result.ok) return result.error;
    room.state = result.state;
    room.updatedAt = Date.now();
    return null;
  }

  function disconnectSeat(room: R, seat: Seat): void {
    if (seat.socketId === null) return;
    seat.socketId = null;

    if (room.state) {
      const player = def.players(room.state).find((p) => p.id === seat.playerId);
      if (player) player.connected = false;
      const required = def.requiredPlayerIds ? def.requiredPlayerIds(room.state) : [];
      if (required.includes(seat.playerId)) {
        if (!room.pausedPlayerIds.includes(seat.playerId)) room.pausedPlayerIds.push(seat.playerId);
        room.paused = true;
      }
    } else if (room.hostId === seat.playerId) {
      const online = room.seats.find((s) => s.socketId !== null);
      if (online) room.hostId = online.playerId;
    }
  }

  /**
   * A dropped connection keeps the seat, in the lobby as well as in a game, so a
   * refresh or a server restart puts everyone back where they were.
   */
  function markDisconnected(socketId: string): R[] {
    const touched: R[] = [];
    for (const room of rooms.values()) {
      const seat = room.seats.find((s) => s.socketId === socketId);
      if (!seat) continue;
      disconnectSeat(room, seat);
      touched.push(room);
    }
    return touched;
  }

  /**
   * Going back to the menu on purpose. A lobby seat is given up; a seat in a game
   * is kept, so the player can resume it later.
   */
  function leaveRoom(room: R, seat: Seat): void {
    disconnectSeat(room, seat);
    if (room.state) return;
    room.seats = room.seats.filter((s) => s !== seat);
    if (room.seats.length === 0) rooms.delete(room.code);
    else if (room.hostId === seat.playerId) room.hostId = (room.seats.find((s) => s.socketId !== null) ?? room.seats[0]).playerId;
  }

  function resumePausedRoom(room: R, playerId: PlayerId): string | null {
    if (room.hostId !== playerId) return 'Only the host can resume the game.';
    if (!room.state) return 'The game has not started.';
    if (!room.paused) return 'The game is not paused.';
    if (room.pausedPlayerIds.length === 0) {
      room.paused = false;
      return null;
    }
    return 'A disconnected player must reconnect before the game can resume.';
  }

  function endPausedRoom(room: R, playerId: PlayerId): string | null {
    if (room.hostId !== playerId) return 'Only the host can end the game.';
    if (!room.state) return 'The game has not started.';
    rooms.delete(room.code);
    return null;
  }

  function viewForSeat(room: R, seat: Seat): View | null {
    return room.state ? def.viewFor(room.state, seat.playerId) : null;
  }

  /** Drop rooms nobody has touched in a week. */
  function sweepStaleRooms(maxAgeMs = 7 * 24 * 60 * 60 * 1000): void {
    const cutoff = Date.now() - maxAgeMs;
    for (const [code, room] of rooms) {
      const anyoneHere = room.seats.some((s) => s.socketId !== null);
      if (!anyoneHere && room.updatedAt < cutoff) rooms.delete(code);
    }
  }

  function roomCount(): number {
    return rooms.size;
  }

  function summarizeRoom(room: R): RoomSummary {
    return {
      code: room.code,
      players: room.seats.length,
      connected: room.seats.filter((s) => s.socketId !== null).length,
      started: room.state !== null,
      paused: room.paused,
      pausedPlayerIds: room.pausedPlayerIds.slice(),
      finished: room.state !== null && def.isFinished(room.state),
      ageMs: Date.now() - room.updatedAt,
      ...pickExtra(room),
    };
  }

  function roomsSnapshot(): RoomSummary[] {
    return [...rooms.values()].map(summarizeRoom);
  }

  function roomsSnapshotForSeatTokens(seatTokens: Readonly<Record<string, string>>): RoomSummary[] {
    return [...rooms.values()]
      .filter((room) => {
        if (!Object.prototype.hasOwnProperty.call(seatTokens, room.code)) return false;
        const token = seatTokens[room.code];
        return room.seats.some((seat) => seat.token === token);
      })
      .map(summarizeRoom);
  }

  function unfinishedRoomCountForSeatTokens(seatTokens: Readonly<Record<string, string>>): number {
    return roomsSnapshotForSeatTokens(seatTokens).filter((room) => !room.finished).length;
  }

  /** Test seam: drop every room so one test file cannot leak into the next. */
  function resetRooms(): void {
    rooms.clear();
    dataFile = null;
  }

  return {
    maxSeats: def.maxSeats,
    minSeats: def.minSeats,
    maxUnfinishedRooms: def.maxUnfinishedRooms,
    enablePersistence,
    saveRooms,
    roomView,
    getRoom,
    getRoomForSeatToken,
    createRoom,
    joinRoom,
    rejoinRoom,
    startGame,
    act,
    markDisconnected,
    leaveRoom,
    resumePausedRoom,
    endPausedRoom,
    viewForSeat,
    sweepStaleRooms,
    roomCount,
    roomsSnapshot,
    roomsSnapshotForSeatTokens,
    unfinishedRoomCountForSeatTokens,
    resetRooms,
  };
}

export type RoomStore<State, Action, View, Extra extends object = object> = ReturnType<
  typeof createRoomStore<State, Action, View, Extra>
>;
