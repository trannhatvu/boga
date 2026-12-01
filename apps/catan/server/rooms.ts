import {
  createRoomStore,
  type GameDefinition,
  type Room as GenericRoom,
  type Seat,
} from '@boga/game-server';
import type { RoomSummaryBase, RoomViewBase } from '@boga/game-core';
import { MAX_UNFINISHED_ROOMS_PER_USER } from '@boga/game-core';
import { viewFor, type PlayerView } from '../shared/redact';
import { applyAction, createGame } from '../shared/rules';
import { MAPS, isMapId, type MapId } from '../shared/scenario';
import type { Action, GameState, PlayerId } from '../shared/types';
import { MAX_SEATS, MIN_SEATS } from './limits';
import { isGameState, migrateRoomData } from './validate';

export { MAX_SEATS, MIN_SEATS };
export type { Seat };

/** Catan keeps the board map the host picked in the lobby on the room. */
type CatanExtra = { map: MapId };

export type Room = GenericRoom<GameState, CatanExtra>;
export type RoomView = RoomViewBase & CatanExtra;
export type RoomSummary = RoomSummaryBase & CatanExtra;

const definition: GameDefinition<GameState, Action, PlayerView, CatanExtra> = {
  minSeats: MIN_SEATS,
  maxSeats: MAX_SEATS,
  maxUnfinishedRooms: MAX_UNFINISHED_ROOMS_PER_USER,
  initialExtra: () => ({ map: 'classic' }),
  isExtra: (value) => isMapId(value.map),
  createGame: (players, room) => createGame(players, undefined, MAPS[room.map]),
  applyAction,
  viewFor,
  players: (state) => state.players,
  isFinished: (state) => state.phase === 'finished',
  isState: isGameState,
  // The saved board must be the map the room says it is.
  isConsistent: (room) => room.state?.board.map === room.map,
  migrate: migrateRoomData,
  requiredPlayerIds: (state) => {
    if (state.phase === 'initiative') return state.initiative?.eligible.slice() ?? [];
    if (state.phase === 'setup') {
      const id = state.players[state.current]?.id;
      return id ? [id] : [];
    }
    if (state.phase === 'discarding') return Object.keys(state.pendingDiscards).filter((id) => state.pendingDiscards[id as PlayerId] > 0);
    if (['rolling', 'movingRobber', 'stealing', 'main'].includes(state.phase)) {
      const id = state.players[state.current]?.id;
      return id ? [id] : [];
    }
    return [];
  },
};

export const store = createRoomStore(definition);

export const {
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
  viewForSeat,
  sweepStaleRooms,
  roomCount,
  roomsSnapshot,
  roomsSnapshotForSeatTokens,
  unfinishedRoomCountForSeatTokens,
  resetRooms,
} = store;

export function setMap(room: Room, playerId: PlayerId, map: unknown): string | null {
  if (room.hostId !== playerId) return 'Only the host can pick the map.';
  if (room.state) return 'The game has already started.';
  if (!isMapId(map)) return 'No such map.';
  room.map = map;
  room.updatedAt = Date.now();
  return null;
}
