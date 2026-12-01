import { graphFor, isMapId } from '../shared/scenario';
import {
  RESOURCES,
  STATE_VERSION,
  type BoardState,
  type DevCardType,
  type GameState,
  type LogEntry,
  type Phase,
  type Player,
  type PortType,
  type ResourceCounts,
  type Terrain,
  type TradeOffer,
} from '../shared/types';
import { MAX_SEATS, MIN_SEATS } from './limits';

// Validation of saved games. A save that fails these checks stops the server from
// starting rather than being loaded into play.

const TERRAIN_TYPES: readonly Terrain[] = ['hills', 'forest', 'pasture', 'fields', 'mountains', 'desert', 'sea', 'gold'];
const DEV_CARD_TYPES: readonly DevCardType[] = ['knight', 'roadBuilding', 'yearOfPlenty', 'monopoly', 'victoryPoint'];
const PORT_TYPES: readonly PortType[] = [...RESOURCES, 'any'];
const PHASES: readonly Phase[] = [
  'lobby',
  'initiative',
  'setup',
  'rolling',
  'discarding',
  'movingRobber',
  'stealing',
  'main',
  'finished',
];

type DataRecord = Record<string, unknown>;

function isRecord(value: unknown): value is DataRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isOneOf<T extends string | number>(value: unknown, values: readonly T[]): value is T {
  return values.some((candidate) => candidate === value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isResourceCounts(value: unknown): value is ResourceCounts {
  return isRecord(value) && RESOURCES.every((resource) => isNonNegativeInteger(value[resource]));
}

function isPlayerRecord(value: unknown, playerIds: Set<string>, validate: (entry: unknown) => boolean): boolean {
  return isRecord(value) && Object.entries(value).every(([id, entry]) => playerIds.has(id) && validate(entry));
}

function isDevCard(value: unknown): boolean {
  return (
    isRecord(value) &&
    isOneOf(value.type, DEV_CARD_TYPES) &&
    isNonNegativeInteger(value.boughtOnTurn) &&
    typeof value.played === 'boolean'
  );
}

function isPlayer(value: unknown): value is Player {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    typeof value.color === 'string' &&
    isNonNegativeInteger(value.seat) &&
    typeof value.connected === 'boolean' &&
    isResourceCounts(value.resources) &&
    Array.isArray(value.devCards) &&
    value.devCards.every(isDevCard) &&
    isNonNegativeInteger(value.knightsPlayed) &&
    isRecord(value.pieces) &&
    isNonNegativeInteger(value.pieces.road) &&
    isNonNegativeInteger(value.pieces.settlement) &&
    isNonNegativeInteger(value.pieces.city)
  );
}

function isPlayerArray(value: unknown): value is Player[] {
  return Array.isArray(value) && value.every(isPlayer);
}

function isLogEntry(value: unknown, playerIds: Set<string>): value is LogEntry {
  return (
    isRecord(value) &&
    isNonNegativeInteger(value.id) &&
    isNonNegativeInteger(value.turn) &&
    (value.player === null || (typeof value.player === 'string' && playerIds.has(value.player))) &&
    typeof value.text === 'string'
  );
}

function isTradeOffer(value: unknown, playerIds: Set<string>): value is TradeOffer {
  if (!isRecord(value)) return false;
  const counter = value.counter;
  const counterValid =
    counter === null ||
    (isRecord(counter) &&
      typeof counter.from === 'string' &&
      playerIds.has(counter.from) &&
      counter.from !== value.from &&
      isResourceCounts(counter.give) &&
      isResourceCounts(counter.want));
  const responsesValid = isPlayerRecord(value.responses, playerIds, (response) =>
    isOneOf(response, ['pending', 'accept', 'reject', 'counter']),
  );
  const counterResponseValid =
    counter === null ||
    (isRecord(counter) &&
      typeof counter.from === 'string' &&
      isRecord(value.responses) &&
      value.responses[counter.from] === 'counter');
  return (
    typeof value.from === 'string' &&
    playerIds.has(value.from) &&
    isResourceCounts(value.give) &&
    isResourceCounts(value.want) &&
    responsesValid &&
    counterValid &&
    counterResponseValid
  );
}

function isInitiative(value: unknown, playerIds: Set<string>): boolean {
  if (value === null) return true;
  if (!isRecord(value) || !Array.isArray(value.eligible) || !isRecord(value.rolls)) return false;

  const eligible: string[] = [];
  for (const id of value.eligible) {
    if (typeof id !== 'string' || !playerIds.has(id)) return false;
    eligible.push(id);
  }
  if (eligible.length === 0 || new Set(eligible).size !== eligible.length) return false;

  return Object.entries(value.rolls).every(
    ([id, roll]) => eligible.includes(id) && isNonNegativeInteger(roll) && roll >= 2 && roll <= 12,
  );
}

function isHexState(value: unknown): boolean {
  return (
    isRecord(value) &&
    isOneOf(value.terrain, TERRAIN_TYPES) &&
    (value.token === null || (isNonNegativeInteger(value.token) && value.token >= 2 && value.token <= 12))
  );
}

function isBoardState(value: unknown, playerIds: Set<string>): value is BoardState {
  if (!isRecord(value) || !isMapId(value.map)) return false;

  const graph = graphFor(value.map);
  const hexIds = new Set(graph.hexes);
  const vertexIds = new Set(Object.keys(graph.vertices));
  const edgeIds = new Set(Object.keys(graph.edges));
  const hexes = value.hexes;
  const ports = value.ports;
  const buildings = value.buildings;
  const roads = value.roads;

  return (
    isRecord(hexes) &&
    Object.keys(hexes).length === hexIds.size &&
    graph.hexes.every((hex) => isHexState(hexes[hex])) &&
    Array.isArray(ports) &&
    ports.every(
      (port) =>
        isRecord(port) &&
        isOneOf(port.type, PORT_TYPES) &&
        typeof port.edge === 'string' &&
        edgeIds.has(port.edge) &&
        Array.isArray(port.vertices) &&
        port.vertices.length === 2 &&
        port.vertices.every((vertex) => typeof vertex === 'string' && vertexIds.has(vertex)),
    ) &&
    isRecord(buildings) &&
    Object.entries(buildings).every(
      ([vertex, building]) =>
        vertexIds.has(vertex) &&
        isRecord(building) &&
        typeof building.owner === 'string' &&
        playerIds.has(building.owner) &&
        isOneOf(building.type, ['settlement', 'city']),
    ) &&
    isRecord(roads) &&
    Object.entries(roads).every(
      ([edge, road]) =>
        edgeIds.has(edge) &&
        isRecord(road) &&
        typeof road.owner === 'string' &&
        playerIds.has(road.owner),
    ) &&
    typeof value.robber === 'string' &&
    hexIds.has(value.robber)
  );
}

export function isGameState(value: unknown): value is GameState {
  if (!isRecord(value) || !isPlayerArray(value.players)) return false;
  if (value.version !== STATE_VERSION) return false;

  const players = value.players;
  if (players.length < MIN_SEATS || players.length > MAX_SEATS) return false;
  const playerIds = new Set(players.map((player) => player.id));
  if (playerIds.size !== players.length || !isBoardState(value.board, playerIds)) return false;

  const graph = graphFor(value.board.map);
  const vertexIds = new Set(Object.keys(graph.vertices));
  const diceValid =
    value.dice === null ||
    (Array.isArray(value.dice) &&
      value.dice.length === 2 &&
      value.dice.every((die) => isNonNegativeInteger(die) && die >= 1 && die <= 6));
  const setupValid =
    value.setup === null ||
    (isRecord(value.setup) &&
      isOneOf(value.setup.round, [1, 2]) &&
      isOneOf(value.setup.placing, ['settlement', 'road']) &&
      (value.setup.lastVertex === null ||
        (typeof value.setup.lastVertex === 'string' && vertexIds.has(value.setup.lastVertex))) &&
      Array.isArray(value.setup.order) &&
      value.setup.order.length === players.length &&
      value.setup.order.every((id) => typeof id === 'string' && playerIds.has(id)) &&
      new Set(value.setup.order).size === players.length);
  const initiativeValid = isInitiative(value.initiative, playerIds);
  const tradeValid = value.trade === null || isTradeOffer(value.trade, playerIds);
  const phaseValid =
    isOneOf(value.phase, PHASES) &&
    (value.phase === 'initiative'
      ? value.initiative !== null && initiativeValid && value.setup === null
      : value.initiative === null);

  return (
    phaseValid &&
    isNonNegativeInteger(value.current) &&
    value.current < players.length &&
    isNonNegativeInteger(value.turn) &&
    diceValid &&
    typeof value.mustRoll === 'boolean' &&
    setupValid &&
    initiativeValid &&
    isPlayerRecord(value.pendingDiscards, playerIds, isNonNegativeInteger) &&
    Array.isArray(value.stealTargets) &&
    value.stealTargets.every((id) => typeof id === 'string' && playerIds.has(id)) &&
    isResourceCounts(value.bank) &&
    Array.isArray(value.devDeck) &&
    value.devDeck.every((card) => isOneOf(card, DEV_CARD_TYPES)) &&
    isRecord(value.rng) &&
    isNonNegativeInteger(value.rng.seed) &&
    value.rng.seed <= 0xffffffff &&
    isNonNegativeInteger(value.freeRoads) &&
    typeof value.playedDevThisTurn === 'boolean' &&
    tradeValid &&
    isRecord(value.longestRoad) &&
    (value.longestRoad.owner === null ||
      (typeof value.longestRoad.owner === 'string' && playerIds.has(value.longestRoad.owner))) &&
    isNonNegativeInteger(value.longestRoad.length) &&
    isRecord(value.largestArmy) &&
    (value.largestArmy.owner === null ||
      (typeof value.largestArmy.owner === 'string' && playerIds.has(value.largestArmy.owner))) &&
    isNonNegativeInteger(value.largestArmy.size) &&
    (value.winner === null || (typeof value.winner === 'string' && playerIds.has(value.winner))) &&
    (value.abandonedBy === null ||
      (typeof value.abandonedBy === 'string' && playerIds.has(value.abandonedBy))) &&
    Array.isArray(value.log) &&
    value.log.every((entry) => isLogEntry(entry, playerIds)) &&
    isNonNegativeInteger(value.nextLogId)
  );
}

export function migrateRoomData(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  for (const candidate of value) {
    if (!isRecord(candidate) || !isRecord(candidate.state)) continue;
    const state = candidate.state;
    if (!('version' in state)) state.version = STATE_VERSION;
    if (!('initiative' in state)) state.initiative = null;
    if (!('abandonedBy' in state)) state.abandonedBy = null;
    if (
      state.phase === 'setup' &&
      isRecord(state.setup) &&
      !('order' in state.setup) &&
      Array.isArray(state.players)
    ) {
      state.setup.order = state.players.filter(isRecord).map((player) => player.id);
    }
    if (isRecord(state.trade) && !('counter' in state.trade)) state.trade.counter = null;
  }
  return value;
}
