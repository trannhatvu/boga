import {
  createRoomStore,
  type GameDefinition,
  type Room as GenericRoom,
  type Seat,
} from '@boga/game-server';
import type { RoomSummaryBase, RoomViewBase } from '@boga/game-core';
import { MAX_UNFINISHED_ROOMS_PER_USER } from '@boga/game-core';
import { ROUTE_BY_ID, TICKET_BY_ID } from '../shared/graph';
import { CITIES } from '../shared/maps/europe';
import { viewFor, type PlayerView } from '../shared/redact';
import { applyAction, buildTrainDeck, createGame } from '../shared/rules';
import {
  MARKET_SIZE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  STARTING_STATIONS,
  STARTING_WAGONS,
  STATE_VERSION,
  TRAIN_COLORS,
  type Action,
  type CardColor,
  type GameState,
  type LogEntry,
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
// A save that fails these checks stops the server from starting rather than being loaded.

const PHASES: readonly Phase[] = ['setup', 'turn', 'tickets', 'drawSecond', 'tunnel', 'finished'];
const CARD_COLORS: readonly string[] = [...TRAIN_COLORS, 'locomotive'];
const LOG_KINDS = [
  'start', 'drawDeck', 'drawMarket', 'marketReset', 'drawTickets', 'keepTickets', 'claim',
  'tunnel', 'tunnelGiveUp', 'station', 'pass', 'lastRound', 'finished',
];

type DataRecord = Record<string, unknown>;

export function migrateRoomData(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  for (const candidate of value) {
    if (!isRecord(candidate) || !isRecord(candidate.state)) continue;
    if (!('version' in candidate.state)) candidate.state.version = STATE_VERSION;
  }
  return value;
}

const isRecord = (value: unknown): value is DataRecord => typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max;
const isCard = (value: unknown): value is CardColor => typeof value === 'string' && CARD_COLORS.includes(value);
const isCardList = (value: unknown): value is CardColor[] => Array.isArray(value) && value.every(isCard);
const isTicketId = (value: unknown): value is string => typeof value === 'string' && value in TICKET_BY_ID;
const isTicketList = (value: unknown): value is string[] => Array.isArray(value) && value.every(isTicketId);

function isPlayer(value: unknown): value is Player {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    isCount(value.seat) &&
    typeof value.connected === 'boolean' &&
    isCardList(value.hand) &&
    isTicketList(value.tickets) &&
    isCount(value.wagons, STARTING_WAGONS) &&
    isCount(value.stations, STARTING_STATIONS) &&
    isCount(value.points)
  );
}

function isOffer(value: unknown): boolean {
  return isRecord(value) && isTicketList(value.ids) && value.ids.length > 0 && isCount(value.minKeep, 4) && (value.minKeep as number) <= value.ids.length;
}

function isLogEntry(value: unknown): value is LogEntry {
  return isRecord(value) && typeof value.kind === 'string' && LOG_KINDS.includes(value.kind);
}

export function isGameState(value: unknown): value is GameState {
  if (!isRecord(value)) return false;
  if (value.version !== STATE_VERSION) return false;
  const players = value.players;
  if (!Array.isArray(players) || players.length < MIN_SEATS || players.length > MAX_SEATS || !players.every(isPlayer)) return false;
  const playerIds = new Set((players as Player[]).map((p) => p.id));
  if (playerIds.size !== players.length) return false;
  const isPlayerId = (id: unknown): id is string => typeof id === 'string' && playerIds.has(id);

  if (!PHASES.includes(value.phase as Phase)) return false;
  if (!isCount(value.active, players.length - 1) || !isCount(value.turn)) return false;
  if (!isRecord(value.routeOwners) || !Object.entries(value.routeOwners).every(([id, owner]) => id in ROUTE_BY_ID && isPlayerId(owner))) return false;
  if (!isRecord(value.stationOwners) || !Object.entries(value.stationOwners).every(([city, owner]) => CITIES.includes(city) && isPlayerId(owner))) return false;
  if (!Array.isArray(value.market) || value.market.length !== MARKET_SIZE || !value.market.every((card) => card === null || isCard(card))) return false;
  if (!isCardList(value.trainDeck) || !isCardList(value.discard) || !Array.isArray(value.ticketDeck) || !isTicketList(value.ticketDeck)) return false;
  if (!isRecord(value.offers) || !Object.entries(value.offers).every(([id, offer]) => isPlayerId(id) && isOffer(offer))) return false;
  if (!(value.lastRoundTurns === null || isCount(value.lastRoundTurns, players.length))) return false;
  if (!isCount(value.rngState, 0xffffffff)) return false;
  if (!Array.isArray(value.log) || !value.log.every(isLogEntry)) return false;
  if (!Array.isArray(value.standings) || !Array.isArray(value.winners) || !value.winners.every(isPlayerId)) return false;

  const tunnel = value.tunnel;
  if (tunnel !== null) {
    if (
      !isRecord(tunnel) ||
      typeof tunnel.routeId !== 'string' ||
      !(tunnel.routeId in ROUTE_BY_ID) ||
      !isPlayerId(tunnel.playerId) ||
      !(tunnel.color === null || (typeof tunnel.color === 'string' && (TRAIN_COLORS as readonly string[]).includes(tunnel.color))) ||
      !isCardList(tunnel.held) ||
      !isCardList(tunnel.revealed) ||
      !isCount(tunnel.extra, 3)
    ) {
      return false;
    }
  }
  if ((value.phase === 'tunnel') !== (tunnel !== null)) return false;

  const state = value as unknown as GameState;
  const offering = Object.keys(state.offers);
  if (state.phase === 'tickets' && !(offering.length === 1 && offering[0] === state.players[state.active].id)) return false;
  if (state.phase === 'turn' && offering.length > 0) return false;

  // Every card of the deck is somewhere exactly once.
  const all: CardColor[] = [
    ...state.trainDeck,
    ...state.discard,
    ...(state.market.filter((card) => card !== null) as CardColor[]),
    ...state.players.flatMap((p) => p.hand),
    ...(state.tunnel ? [...state.tunnel.held, ...state.tunnel.revealed] : []),
  ];
  const expected = buildTrainDeck();
  if (all.length !== expected.length) return false;
  for (const color of CARD_COLORS) {
    if (all.filter((card) => card === color).length !== expected.filter((card) => card === color).length) return false;
  }

  // Every ticket is in the deck, in an offer, or with a player at most once.
  const tickets = [...state.ticketDeck, ...state.players.flatMap((p) => p.tickets), ...Object.values(state.offers).flatMap((o) => o.ids)];
  if (new Set(tickets).size !== tickets.length) return false;

  // Wagons and stations match what was built.
  for (const p of state.players) {
    const used = Object.keys(state.routeOwners)
      .filter((id) => state.routeOwners[id] === p.id)
      .reduce((total, id) => total + ROUTE_BY_ID[id].length, 0);
    const built = Object.values(state.stationOwners).filter((owner) => owner === p.id).length;
    if (p.wagons + used !== STARTING_WAGONS || p.stations + built !== STARTING_STATIONS) return false;
  }
  return true;
}

// -- the game, as the shared server sees it -----------------------------------

const definition: GameDefinition<GameState, Action, PlayerView> = {
  minSeats: MIN_SEATS,
  maxSeats: MAX_SEATS,
  maxUnfinishedRooms: MAX_UNFINISHED_ROOMS_PER_USER,
  // Players are told apart by name on the board.
  uniqueNames: true,
  createGame: (players) => createGame(players),
  applyAction,
  viewFor,
  players: (state) => state.players,
  isFinished: (state) => state.phase === 'finished',
  isState: isGameState,
  migrate: migrateRoomData,
  requiredPlayerIds: (state) => {
    if (state.phase === 'setup' || state.phase === 'tickets') return Object.keys(state.offers);
    if (state.phase === 'turn' || state.phase === 'drawSecond' || state.phase === 'tunnel') {
      const id = state.players[state.active]?.id;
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
