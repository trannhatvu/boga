import {
  createRoomStore,
  type GameDefinition,
  type Room as GenericRoom,
  type Seat,
} from '@boga/game-server';
import type { RoomSummaryBase, RoomViewBase } from '@boga/game-core';
import { DECK_SIZE, HAND_SIZE, sumBulls, type Card } from '../shared/cards';
import { applyAction, createGame } from '../shared/rules';
import { viewFor, type PlayerView } from '../shared/redact';
import { MAX_UNFINISHED_ROOMS_PER_USER } from '@boga/game-core';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  ROW_COUNT,
  STATE_VERSION,
  LOSE_SCORE,
  type Action,
  type GameState,
  type Phase,
  type Player,
} from '../shared/types';

export const MAX_SEATS = MAX_PLAYERS;
export const MIN_SEATS = MIN_PLAYERS;

export type { Seat };
export type Room = GenericRoom<GameState>;
export type RoomView = RoomViewBase;
export type RoomSummary = RoomSummaryBase;

// -- validation of saved games ------------------------------------------------

const PHASES: readonly Phase[] = ['choosing', 'pickRow', 'dealOver', 'finished'];

type DataRecord = Record<string, unknown>;

function isRecord(value: unknown): value is DataRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function migrateRoomData(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  for (const candidate of value) {
    if (!isRecord(candidate) || !isRecord(candidate.state)) continue;
    if (!('version' in candidate.state)) candidate.state.version = STATE_VERSION;
  }
  return value;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isCard(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= DECK_SIZE;
}

function isCardList(value: unknown): value is number[] {
  return Array.isArray(value) && value.every(isCard);
}

function isRows(value: unknown): boolean {
  return Array.isArray(value) && value.length === ROW_COUNT && value.every((row) => isCardList(row) && row.length > 0);
}

function isPlayer(value: unknown): value is Player {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    isNonNegativeInteger(value.seat) &&
    typeof value.connected === 'boolean' &&
    isCardList(value.hand) &&
    value.hand.length <= HAND_SIZE &&
    (value.chosen === null || isCard(value.chosen)) &&
    isCardList(value.pile) &&
    isNonNegativeInteger(value.total)
  );
}

export function isGameState(value: unknown): value is GameState {
  if (!isRecord(value)) return false;
  if (value.version !== STATE_VERSION) return false;
  if (!PHASES.includes(value.phase as Phase)) return false;
  if (!isRows(value.rows)) return false;
  const players = value.players;
  if (!Array.isArray(players) || players.length < MIN_SEATS || players.length > MAX_SEATS || !players.every(isPlayer)) {
    return false;
  }
  const ids = new Set((players as Player[]).map((p) => p.id));
  if (ids.size !== players.length) return false;
  if (new Set((players as Player[]).map((p) => p.seat)).size !== players.length) return false;
  if (!(players as Player[]).every((player, index) => player.seat === index)) return false;
  const isPlayed = (entry: unknown) => isRecord(entry) && typeof entry.playerId === 'string' && ids.has(entry.playerId) && isCard(entry.card);
  const isEvent = (entry: unknown) => {
    if (!isPlayed(entry)) return false;
    const event = entry as DataRecord;
    if (!isNonNegativeInteger(event.row) || event.row >= ROW_COUNT) return false;
    if (event.kind === 'place') return true;
    return event.kind === 'take' && isCardList(event.taken) && isNonNegativeInteger(event.bulls) && (event.reason === 'sixth' || event.reason === 'low');
  };
  const cards = [
    ...(value.rows as Card[][]).flat(),
    ...(players as Player[]).flatMap((player) => [
      ...player.hand.filter((card) => player.chosen !== card),
      ...player.pile,
      ...(player.chosen === null ? [] : [player.chosen]),
    ]),
    ...(value.queue as { card: Card }[]).map((entry) => entry.card),
  ];
  const dealtCardCount = (players as Player[]).length * HAND_SIZE + ROW_COUNT;
  const cardsValid =
    cards.length === dealtCardCount &&
    new Set(cards).size === cards.length &&
    cards.every((card) => isCard(card));

  const scores = (players as Player[]).map((player) => player.total + sumBulls(player.pile));
  const best = scores.length > 0 ? Math.min(...scores) : 0;
  const winners = value.winners as unknown[];
  const winnersValid =
    value.phase === 'finished'
      ? Array.isArray(value.winners) &&
        value.winners.length > 0 &&
        value.winners.every((id) => typeof id === 'string' && ids.has(id)) &&
        scores.some((score) => score >= LOSE_SCORE) &&
        (players as Player[])
          .filter((player) => winners.includes(player.id))
          .every((player) => player.total + sumBulls(player.pile) === best) &&
        (players as Player[])
          .filter((player) => !winners.includes(player.id))
          .every((player) => player.total + sumBulls(player.pile) > best)
      : Array.isArray(value.winners) && value.winners.length === 0;

  return (
    PHASES.includes(value.phase as Phase) &&
    isRows(value.rows) &&
    isNonNegativeInteger(value.deal) &&
    isNonNegativeInteger(value.turn) &&
    value.turn >= 1 &&
    value.turn <= HAND_SIZE &&
    isNonNegativeInteger(value.resolution) &&
    isNonNegativeInteger(value.rngState) &&
    Array.isArray(value.queue) &&
    value.queue.every(isPlayed) &&
    (value.phase !== 'pickRow' || value.queue.length > 0) &&
    Array.isArray(value.revealed) &&
    value.revealed.every(isPlayed) &&
    Array.isArray(value.rowsBefore) &&
    value.rowsBefore.every(isCardList) &&
    Array.isArray(value.events) &&
    value.events.every(isEvent) &&
    Array.isArray(value.dealHistory) &&
    value.dealHistory.every((deal) => isRecord(deal) && Object.entries(deal).every(([id, n]) => ids.has(id) && isNonNegativeInteger(n))) &&
    cardsValid &&
    winnersValid
  );
}

// -- the game, as the shared server sees it -----------------------------------

const definition: GameDefinition<GameState, Action, PlayerView> = {
  minSeats: MIN_SEATS,
  maxSeats: MAX_SEATS,
  maxUnfinishedRooms: MAX_UNFINISHED_ROOMS_PER_USER,
  // A card table needs to tell players apart.
  uniqueNames: true,
  createGame: (players) => createGame(players),
  applyAction,
  viewFor,
  players: (state) => state.players,
  isFinished: (state) => state.phase === 'finished',
  isState: isGameState,
  migrate: migrateRoomData,
  requiredPlayerIds: (state) =>
    state.phase === 'choosing'
      ? state.players.filter((player) => player.chosen === null).map((player) => player.id)
      : state.phase === 'pickRow'
        ? state.queue[0]
          ? [state.queue[0].playerId]
          : []
        : [],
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
