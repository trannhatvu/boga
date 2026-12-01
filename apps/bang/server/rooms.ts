import {
  createRoomStore,
  type GameDefinition,
  type Room as GenericRoom,
  type Seat,
} from '@boga/game-server';
import type { RoomSummaryBase, RoomViewBase } from '@boga/game-core';
import { MAX_UNFINISHED_ROOMS_PER_USER } from '@boga/game-core';
import { applyAction, createGame } from '../shared/rules';
import { viewFor, type PlayerView } from '../shared/redact';
import { CHARACTERS, makeDeck } from '../shared/deck';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  STATE_VERSION,
  type Card,
  type GameState,
  type Action,
  type Phase,
  type Player,
  type Role,
  type CharacterName,
} from '../shared/types';

export const MAX_SEATS = MAX_PLAYERS;
export const MIN_SEATS = MIN_PLAYERS;

export type { Seat };
export type Room = GenericRoom<GameState>;
export type RoomView = RoomViewBase;
export type RoomSummary = RoomSummaryBase;

type DataRecord = Record<string, unknown>;

const PHASES: readonly Phase[] = [
  'characterDraft',
  'draw',
  'play',
  'discard',
  'responding',
  'duel',
  'generalStore',
  'kitCarlson',
  'jesseJones',
  'sidDiscard',
  'finished',
];
const ROLES: readonly Role[] = ['Sheriff', 'Deputy', 'Outlaw', 'Renegade'];

function isRecord(value: unknown): value is DataRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isCard(value: unknown): value is Card {
  if (!isRecord(value)) return false;
  const canonical = makeDeck().find((card) => card.id === value.id);
  return canonical !== undefined &&
    value.name === canonical.name &&
    value.type === canonical.type &&
    value.effect === canonical.effect &&
    value.suit === canonical.suit &&
    value.value === canonical.value &&
    value.range === canonical.range;
}

function isCardList(value: unknown): value is Card[] {
  return Array.isArray(value) && value.every(isCard);
}

function isCharacter(value: unknown): value is CharacterName {
  return typeof value === 'string' && (CHARACTERS as readonly string[]).includes(value);
}

function isPlayer(value: unknown): value is Player {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    isNonNegativeInteger(value.seat) &&
    typeof value.connected === 'boolean' &&
    ROLES.includes(value.role as Role) &&
    (value.character === null || isCharacter(value.character)) &&
    isNonNegativeInteger(value.hp) &&
    isNonNegativeInteger(value.maxHp) &&
    value.hp <= value.maxHp &&
    isCardList(value.hand) &&
    isCardList(value.table) &&
    typeof value.isDead === 'boolean'
  );
}

export function migrateRoomData(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  for (const candidate of value) {
    if (!isRecord(candidate) || !isRecord(candidate.state)) continue;
    if (!('version' in candidate.state)) continue;
    if (candidate.state.version !== STATE_VERSION) continue;
  }
  return value;
}

export function isGameState(value: unknown): value is GameState {
  if (!isRecord(value)) return false;
  if (value.version !== STATE_VERSION) return false;
  if (!PHASES.includes(value.phase as Phase)) return false;
  if (!isNonNegativeInteger(value.turn) || value.turn < 1) return false;
  if (!isNonNegativeInteger(value.turnIndex)) return false;
  if (!isNonNegativeInteger(value.rngState)) return false;
  if (!isCardList(value.deck) || !isCardList(value.discard)) return false;
  if (!Array.isArray(value.players) || value.players.length < MIN_SEATS || value.players.length > MAX_SEATS) return false;
  if (!value.players.every(isPlayer)) return false;

  const players = value.players as Player[];
  if (players.length !== new Set(players.map((player) => player.id)).size) return false;
  if (!players.every((player, seat) => player.seat === seat)) return false;
  if (value.turnIndex >= players.length) return false;
  if (value.turnIndex < 0) return false;
  const living = players.filter((player) => !player.isDead);
  if (living.length === 0) return false;
  if (players.some((player) => player.isDead && (player.hp !== 0 || player.hand.length !== 0 || player.table.length !== 0))) return false;
  if (players.some((player) => !player.isDead && player.hp === 0)) return false;

  const roleCounts = Object.fromEntries(ROLES.map((role) => [role, players.filter((player) => player.role === role).length]));
  const expectedRoleCounts =
    players.length === 4 ? { Sheriff: 1, Deputy: 0, Outlaw: 2, Renegade: 1 } :
    players.length === 5 ? { Sheriff: 1, Deputy: 1, Outlaw: 2, Renegade: 1 } :
    players.length === 6 ? { Sheriff: 1, Deputy: 1, Outlaw: 3, Renegade: 1 } :
    { Sheriff: 1, Deputy: 2, Outlaw: 3, Renegade: 1 };
  if (ROLES.some((role) => roleCounts[role] !== expectedRoleCounts[role])) return false;

  if (!isRecord(value.characterOptions)) return false;
  for (const [playerId, options] of Object.entries(value.characterOptions)) {
    if (!players.some((player) => player.id === playerId)) return false;
    if (!Array.isArray(options) || options.length > 2 || !options.every(isCharacter)) return false;
  }

  const pendingValid = value.pendingAction === null || isRecord(value.pendingAction);
  if (!pendingValid) return false;
  if (!Array.isArray(value.responseQueue) || !value.responseQueue.every(isRecord)) return false;
  if (!isCardList(value.generalStoreCards) || !isCardList(value.kitCarlsonCards)) return false;
  if (!isNonNegativeInteger(value.generalStoreIndex) || typeof value.hasPlayedBang !== 'boolean') return false;
  if (!Array.isArray(value.turnPlayedCards) || !value.turnPlayedCards.every((id) => typeof id === 'string')) return false;
  if (!Array.isArray(value.eventLog) || !value.eventLog.every(isRecord)) return false;
  if (!Array.isArray(value.winners) || !value.winners.every((id) => typeof id === 'string' && players.some((player) => player.id === id))) return false;

  const master = makeDeck();
  const masterIds = new Set(master.map((card) => card.id));
  const cards = [
    ...(value.deck as Card[]),
    ...(value.discard as Card[]),
    ...(value.generalStoreCards as Card[]),
    ...(value.kitCarlsonCards as Card[]),
    ...players.flatMap((player) => [...player.hand, ...player.table]),
  ];
  if (cards.length !== 84) return false;
  if (cards.some((card) => !masterIds.has(card.id))) return false;
  if (new Set(cards.map((card) => card.id)).size !== cards.length) return false;

  if (value.phase === 'characterDraft' && Object.keys(value.characterOptions).length === 0) return false;
  if (value.phase === 'responding' && !isRecord(value.pendingAction)) return false;
  if (value.phase === 'finished') {
    if (!Array.isArray(value.winners) || value.winners.length === 0) return false;
  } else if (Array.isArray(value.winners) && value.winners.length !== 0) {
    return false;
  }
  if (value.phase === 'generalStore' && (!isRecord(value) || value.generalStoreCards.length === 0)) return false;
  if (value.phase === 'kitCarlson' && (!isRecord(value) || value.kitCarlsonCards.length !== 2)) return false;
  if (value.phase === 'responding' && !isRecord(value.pendingAction)) return false;
  if (value.phase !== 'responding' && value.pendingAction !== null) return false;
  if (value.phase !== 'responding' && Array.isArray(value.responseQueue) && value.responseQueue.length !== 0) return false;
  return true;
}

const definition: GameDefinition<GameState, Action, PlayerView> = {
  minSeats: MIN_SEATS,
  maxSeats: MAX_SEATS,
  maxUnfinishedRooms: MAX_UNFINISHED_ROOMS_PER_USER,
  createGame: (players) => createGame(players),
  applyAction,
  viewFor,
  players: (state) => state.players,
  isFinished: (state) => state.phase === 'finished',
  isState: isGameState,
  migrate: migrateRoomData,
  requiredPlayerIds: (state) => {
    if (state.phase === 'characterDraft') {
      return state.players.filter((player) => !player.character).map((player) => player.id);
    }
    if (state.phase === 'responding') {
      return state.pendingAction ? [state.pendingAction.targetId] : [];
    }
    if (state.phase === 'generalStore') {
      return state.players[state.generalStoreIndex] ? [state.players[state.generalStoreIndex].id] : [];
    }
    if (state.phase === 'kitCarlson' || state.phase === 'jesseJones') {
      return state.players[state.turnIndex] ? [state.players[state.turnIndex].id] : [];
    }
    if (state.phase === 'draw' || state.phase === 'discard' || state.phase === 'sidDiscard' || state.phase === 'play') {
      return state.players[state.turnIndex] ? [state.players[state.turnIndex].id] : [];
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
