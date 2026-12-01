import {
  createRoomStore,
  type GameDefinition,
  type Room as GenericRoom,
  type Seat,
} from '@boga/game-server';
import {
  MAX_UNFINISHED_ROOMS_PER_USER,
  type RoomSummaryBase,
  type RoomViewBase,
} from '@boga/game-core';
import { CARD_TYPES, DECK, type Card } from '../shared/cards';
import { viewFor, type PlayerView } from '../shared/redact';
import { applyAction, createGame, nextRoundStarter, tokensToWin } from '../shared/rules';
import { migrateRoomData } from './migrate';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  STATE_VERSION,
  type Action,
  type GameEvent,
  type GameState,
  type Phase,
  type Player,
  type Sighting,
} from '../shared/types';

export const MIN_SEATS = MIN_PLAYERS;
export const MAX_SEATS = MAX_PLAYERS;
export type { Seat };
export type Room = GenericRoom<GameState>;
export type RoomView = RoomViewBase;
export type RoomSummary = RoomSummaryBase;

const PHASES: readonly Phase[] = ['playing', 'roundOver', 'finished'];
type DataRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is DataRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown, maximum = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value >= 0 &&
  value <= maximum;
const isCard = (value: unknown): value is Card =>
  typeof value === 'string' && (CARD_TYPES as readonly string[]).includes(value);
const isCardList = (value: unknown): value is Card[] =>
  Array.isArray(value) && value.every(isCard);

function isPlayer(value: unknown, seat: number): value is Player {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.length > 0 &&
    value.seat === seat &&
    typeof value.connected === 'boolean' &&
    isCardList(value.hand) &&
    value.hand.length <= 2 &&
    isCount(value.tokens) &&
    typeof value.eliminated === 'boolean' &&
    typeof value.protected === 'boolean' &&
    isCardList(value.discards) &&
    (!value.eliminated || value.hand.length === 0)
  );
}

function isSighting(value: unknown, ids: Set<string>): value is Sighting {
  return (
    isRecord(value) &&
    typeof value.targetId === 'string' &&
    ids.has(value.targetId) &&
    isCard(value.card) &&
    isCount(value.turn) &&
    value.turn > 0 &&
    typeof value.stale === 'boolean'
  );
}

function isEvent(value: unknown, ids: Set<string>): value is GameEvent {
  if (
    !isRecord(value) ||
    !isCount(value.round) ||
    value.round < 1 ||
    !isCount(value.turn) ||
    value.turn < 1
  ) {
    return false;
  }
  const isId = (id: unknown) => typeof id === 'string' && ids.has(id);
  if (value.kind === 'roundStart') return isId(value.starterId);
  if (value.kind === 'play') {
    return (
      isId(value.playerId) &&
      isCard(value.card) &&
      (value.targetId === undefined || isId(value.targetId)) &&
      (value.guess === undefined || isCard(value.guess)) &&
      (value.noEffect === undefined || typeof value.noEffect === 'boolean') &&
      (value.forcedDiscard === undefined || isCard(value.forcedDiscard)) &&
      (value.revealed === undefined || isCard(value.revealed)) &&
      Array.isArray(value.eliminated) &&
      value.eliminated.every(isId)
    );
  }
  if (value.kind === 'roundEnd') {
    return (
      (value.reason === 'elimination' || value.reason === 'cards') &&
      Array.isArray(value.winners) &&
      value.winners.length > 0 &&
      value.winners.every(isId) &&
      (value.finals === undefined ||
        (Array.isArray(value.finals) &&
          value.finals.every(
            (entry: unknown) =>
              isRecord(entry) && isId(entry.playerId) && isCard(entry.card) && isCount(entry.discardTotal),
          )))
    );
  }
  if (value.kind === 'matchEnd') {
    return Array.isArray(value.winners) && value.winners.length > 0 && value.winners.every(isId);
  }
  return false;
}

export function isGameState(value: unknown): value is GameState {
  if (!isRecord(value) || value.version !== STATE_VERSION || !PHASES.includes(value.phase as Phase)) {
    return false;
  }
  if (
    !Array.isArray(value.players) ||
    value.players.length < MIN_SEATS ||
    value.players.length > MAX_SEATS ||
    !value.players.every((player, seat) => isPlayer(player, seat))
  ) {
    return false;
  }

  const players = value.players as Player[];
  const ids = new Set(players.map((player) => player.id));
  if (ids.size !== players.length) return false;
  if (
    !isCount(value.round) ||
    value.round < 1 ||
    !isCount(value.turn) ||
    value.turn < 1 ||
    typeof value.currentPlayerId !== 'string' ||
    !ids.has(value.currentPlayerId) ||
    !isCardList(value.deck) ||
    !(value.setAside === null || isCard(value.setAside)) ||
    !isCardList(value.faceUpRemoved) ||
    !(value.faceUpRemoved.length === 0 || (players.length === 2 && value.faceUpRemoved.length === 3)) ||
    !isCardList(value.discard) ||
    !isCount(value.rngState, 0xffffffff) ||
    !isRecord(value.sightings) ||
    !Array.isArray(value.events) ||
    !value.events.every((event) => isEvent(event, ids)) ||
    !Array.isArray(value.roundWinners) ||
    !value.roundWinners.every((id) => typeof id === 'string' && ids.has(id)) ||
    !Array.isArray(value.winners) ||
    !value.winners.every((id) => typeof id === 'string' && ids.has(id))
  ) {
    return false;
  }

  const sightings = value.sightings;
  if (
    !players.every((player) =>
      Array.isArray(sightings[player.id]) &&
      (sightings[player.id] as unknown[]).every((sighting) => isSighting(sighting, ids)),
    ) ||
    Object.keys(sightings).some((id) => !ids.has(id))
  ) {
    return false;
  }

  const cards = [
    ...value.deck,
    ...(value.setAside ? [value.setAside] : []),
    ...value.faceUpRemoved,
    ...value.discard,
    ...players.flatMap((player) => player.hand),
  ];
  if (cards.length !== DECK.length) return false;
  for (const card of CARD_TYPES) {
    if (cards.filter((candidate) => candidate === card).length !== DECK.filter((candidate) => candidate === card).length) {
      return false;
    }
  }

  const sorted = (list: Card[]) => [...list].sort().join(',');
  if (sorted(players.flatMap((player) => player.discards)) !== sorted(value.discard)) return false;

  const active = players.filter((player) => !player.eliminated);
  if (
    active.length === 0 ||
    players.some((player) => player.protected && player.eliminated) ||
    players.filter((player) => player.id === value.currentPlayerId && player.eliminated).length > 0
  ) {
    return false;
  }

  if (value.phase === 'playing') {
    const current = players.find((player) => player.id === value.currentPlayerId)!;
    if (
      current.hand.length !== 2 ||
      current.protected ||
      active.some((player) => player.id !== current.id && player.hand.length !== 1) ||
      value.roundWinners.length !== 0 ||
      value.winners.length !== 0
    ) {
      return false;
    }
  } else if (value.roundWinners.length === 0 || players.some((player) => !player.eliminated && player.hand.length !== 1)) {
    return false;
  }

  const target = tokensToWin(players.length);
  const reached = players.filter((player) => player.tokens >= target).map((player) => player.id);
  if (value.phase === 'finished') {
    if (reached.length === 0 || sorted(value.winners as Card[]) !== sorted(reached as unknown as Card[])) return false;
  } else if (reached.length > 0 || value.winners.length > 0) {
    return false;
  }
  return true;
}

const definition: GameDefinition<GameState, Action, PlayerView> = {
  minSeats: MIN_SEATS,
  maxSeats: MAX_SEATS,
  maxUnfinishedRooms: MAX_UNFINISHED_ROOMS_PER_USER,
  uniqueNames: true,
  createGame: (players) => createGame(players),
  applyAction,
  viewFor,
  players: (state) => state.players,
  isFinished: (state) => state.phase === 'finished',
  isState: isGameState,
  migrate: migrateRoomData,
  requiredPlayerIds: (state) =>
    state.phase === 'playing'
      ? [state.currentPlayerId]
      : state.phase === 'roundOver'
        ? (() => {
            const next = nextRoundStarter(state);
            return next ? [next] : [];
          })()
        : [],
  isConsistent: (room) =>
    room.state?.players.every(
      (player, seat) =>
        room.seats[seat]?.playerId === player.id &&
        room.seats[seat]?.name === player.name,
    ) ?? true,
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
