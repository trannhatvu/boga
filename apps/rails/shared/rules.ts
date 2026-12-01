import { makeRng, next, shuffle } from '@boga/game-core';
import { evaluateTickets, longestPath, ROUTE_BY_ID, twinOf } from './graph';
import { CITIES, ROUTES, TICKETS } from './maps/europe';
import {
  DOUBLE_ROUTE_LIMIT,
  EXPRESS_BONUS,
  LAST_ROUND_WAGONS,
  MARKET_SIZE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  ROUTE_POINTS,
  STARTING_HAND,
  STARTING_STATIONS,
  STARTING_WAGONS,
  STATE_VERSION,
  STATION_BONUS,
  TRAIN_COLORS,
  TUNNEL_REVEAL,
  type Action,
  type ApplyResult,
  type CardColor,
  type GameState,
  type LegalMoves,
  type PayOptions,
  type Payment,
  type Player,
  type PlayerId,
  type RouteColor,
  type RouteDef,
  type Standing,
  type TrainColor,
} from './types';

const CARDS_PER_COLOR = 12;
const LOCOMOTIVES = 14;
/** Starting tickets: one long and three regular, keep at least two. */
const START_REGULAR = 3;
const START_MIN_KEEP = 2;
const DRAW_TICKETS = 3;
const MARKET_RESETS = 10;

export function buildTrainDeck(): CardColor[] {
  return [
    ...TRAIN_COLORS.flatMap((color) => Array.from({ length: CARDS_PER_COLOR }, () => color)),
    ...Array.from({ length: LOCOMOTIVES }, () => 'locomotive' as const),
  ];
}

/** The points a route of this length is worth. */
export function routePoints(length: number): number {
  return ROUTE_POINTS[length] ?? 0;
}

/** The cost of the next station: one card for the first, two for the second, three for the third. */
export function stationCost(stationsLeft: number): number {
  return STARTING_STATIONS - stationsLeft + 1;
}

// -- setup -------------------------------------------------------------------

export function createGame(players: { id: PlayerId; name: string }[], seed?: number): GameState {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new Error(`A game needs ${MIN_PLAYERS}-${MAX_PLAYERS} players.`);
  }
  const rng = makeRng(seed);
  const state: GameState = {
    version: STATE_VERSION,
    phase: 'setup',
    players: players.map((p, seat) => ({
      id: p.id,
      name: p.name,
      seat,
      connected: true,
      hand: [],
      tickets: [],
      wagons: STARTING_WAGONS,
      stations: STARTING_STATIONS,
      points: 0,
    })),
    active: 0,
    turn: 0,
    routeOwners: {},
    stationOwners: {},
    market: Array.from({ length: MARKET_SIZE }, () => null),
    trainDeck: shuffle(rng, buildTrainDeck()),
    discard: [],
    ticketDeck: [],
    offers: {},
    tunnel: null,
    lastRoundTurns: null,
    rngState: rng.seed,
    log: [{ kind: 'start' }],
    standings: [],
    winners: [],
  };

  const longTickets = shuffle(rng, TICKETS.filter((ticket) => ticket.long).map((ticket) => ticket.id));
  const regularTickets = shuffle(rng, TICKETS.filter((ticket) => !ticket.long).map((ticket) => ticket.id));
  state.rngState = rng.seed;

  for (const player of state.players) {
    for (let i = 0; i < STARTING_HAND; i++) player.hand.push(drawFromDeck(state) as CardColor);
    state.offers[player.id] = {
      ids: [longTickets.pop() as string, ...regularTickets.splice(0, START_REGULAR)],
      minKeep: START_MIN_KEEP,
    };
  }
  state.ticketDeck = regularTickets;
  refillMarket(state);

  const first = makeRng(state.rngState);
  state.active = Math.floor(next(first) * players.length);
  state.rngState = first.seed;
  return state;
}

// -- cards -------------------------------------------------------------------

/** Takes the top card of the deck, shuffling the discard pile into a new deck when the deck is empty. */
function drawFromDeck(state: GameState): CardColor | null {
  if (state.trainDeck.length === 0 && state.discard.length > 0) {
    const rng = makeRng(state.rngState);
    state.trainDeck = shuffle(rng, state.discard);
    state.discard = [];
    state.rngState = rng.seed;
  }
  return state.trainDeck.pop() ?? null;
}

const locomotivesIn = (cards: readonly (CardColor | null)[]) => cards.filter((card) => card === 'locomotive').length;

/** Fills empty market slots. Three face-up locomotives clear the whole market and deal a new one. */
function refillMarket(state: GameState): void {
  const fill = () => {
    for (let i = 0; i < MARKET_SIZE; i++) if (state.market[i] === null) state.market[i] = drawFromDeck(state);
  };
  fill();
  // A limit keeps a deck that is almost all locomotives from looping forever.
  for (let attempt = 0; attempt < MARKET_RESETS && locomotivesIn(state.market) >= 3; attempt++) {
    state.discard.push(...(state.market.filter((card) => card !== null) as CardColor[]));
    state.market = Array.from({ length: MARKET_SIZE }, () => null);
    state.log.push({ kind: 'marketReset' });
    fill();
  }
}

const countOf = (hand: readonly CardColor[], color: CardColor) => hand.filter((card) => card === color).length;

function removeCards(hand: CardColor[], color: CardColor, count: number): void {
  for (let i = 0; i < count; i++) hand.splice(hand.indexOf(color), 1);
}

// -- payment -----------------------------------------------------------------

/** The colors a thing of `length` cards can be paid in, and how many locomotives each may use. */
export function payOptions(hand: readonly CardColor[], length: number, color: RouteColor, minLocomotives = 0): PayOptions {
  const locomotives = countOf(hand, 'locomotive');
  const options: PayOptions = {};
  for (const candidate of color === 'gray' ? TRAIN_COLORS : [color]) {
    const minLoco = Math.max(minLocomotives, length - countOf(hand, candidate));
    const maxLoco = Math.min(locomotives, length);
    if (minLoco <= maxLoco) options[candidate] = { minLocomotives: minLoco, maxLocomotives: maxLoco };
  }
  return options;
}

/** Checks a payment against the hand and returns the cards it uses, or an error. */
function validatePayment(
  hand: readonly CardColor[],
  length: number,
  color: RouteColor,
  payment: Payment,
  minLocomotives: number,
): { cards: CardColor[] } | { error: string } {
  const { locomotives } = payment;
  if (!Number.isInteger(locomotives) || locomotives < 0 || locomotives > length) return { error: 'Invalid number of locomotives.' };
  if (locomotives < minLocomotives) {
    return { error: `This route needs at least ${minLocomotives} locomotive${minLocomotives === 1 ? '' : 's'}.` };
  }
  const colored = length - locomotives;
  let used: TrainColor | null = null;
  if (colored > 0) {
    if (payment.color === null || !TRAIN_COLORS.includes(payment.color)) return { error: 'Choose a card color.' };
    if (color !== 'gray' && payment.color !== color) return { error: `This route needs ${color} cards.` };
    used = payment.color;
  }
  if (locomotives > countOf(hand, 'locomotive')) return { error: 'You do not have enough locomotives.' };
  if (used && colored > countOf(hand, used)) return { error: 'You do not have enough cards.' };
  return { cards: [...Array.from({ length: colored }, () => used as TrainColor), ...Array.from({ length: locomotives }, () => 'locomotive' as const)] };
}

// -- queries -----------------------------------------------------------------

const playerOf = (state: GameState, id: PlayerId): Player | undefined => state.players.find((p) => p.id === id);
const isActive = (state: GameState, id: PlayerId) => state.players[state.active]?.id === id;

function canDrawDeck(state: GameState): boolean {
  return state.trainDeck.length > 0 || state.discard.length > 0;
}

/** After one card has been taken, whether a second one can be. */
function canDrawSecond(state: GameState): boolean {
  return canDrawDeck(state) || state.market.some((card) => card !== null && card !== 'locomotive');
}

/** Why a route cannot be claimed right now, or null when it can. */
function claimBlock(state: GameState, player: Player, route: RouteDef): string | null {
  if (state.routeOwners[route.id]) return 'That route is already taken.';
  const twin = twinOf(route);
  if (twin && state.routeOwners[twin.id]) {
    if (state.routeOwners[twin.id] === player.id) return 'You cannot take both lines of a double route.';
    if (state.players.length <= DOUBLE_ROUTE_LIMIT) return 'With 2 or 3 players only one line of a double route can be used.';
  }
  if (player.wagons < route.length) return 'You do not have enough wagons.';
  return null;
}

function claimableRoutes(state: GameState, player: Player): Record<string, PayOptions> {
  const claims: Record<string, PayOptions> = {};
  for (const route of ROUTES) {
    if (claimBlock(state, player, route)) continue;
    const options = payOptions(player.hand, route.length, route.color, route.ferry ?? 0);
    if (Object.keys(options).length > 0) claims[route.id] = options;
  }
  return claims;
}

function stationOptions(state: GameState, player: Player): LegalMoves['stations'] {
  if (player.stations <= 0) return { cities: [], cost: 0, pay: {} };
  const cost = stationCost(player.stations);
  const pay = payOptions(player.hand, cost, 'gray');
  const cities = Object.keys(pay).length > 0 ? CITIES.filter((city) => !state.stationOwners[city]) : [];
  return { cities, cost, pay };
}

export function legalMoves(state: GameState, playerId: PlayerId): LegalMoves {
  const none: LegalMoves = {
    draw: { deck: false, market: [] },
    drawTickets: false,
    keepTickets: null,
    claims: {},
    stations: { cities: [], cost: 0, pay: {} },
    tunnel: null,
    pass: false,
  };
  const player = playerOf(state, playerId);
  if (!player || state.phase === 'finished') return none;

  const offer = state.offers[playerId];
  if (state.phase === 'setup') return { ...none, keepTickets: offer ? { ids: offer.ids, minKeep: offer.minKeep } : null };
  if (!isActive(state, playerId)) return none;

  if (state.phase === 'tickets') return { ...none, keepTickets: offer ? { ids: offer.ids, minKeep: offer.minKeep } : null };

  if (state.phase === 'tunnel' && state.tunnel) {
    const { color, extra } = state.tunnel;
    const locomotives = countOf(player.hand, 'locomotive');
    const colored = color ? countOf(player.hand, color) : 0;
    return {
      ...none,
      tunnel: {
        canPay: colored + locomotives >= extra,
        extra,
        payColor: color,
        maxLocomotives: Math.min(locomotives, extra),
      },
    };
  }

  const second = state.phase === 'drawSecond';
  const draw = {
    deck: canDrawDeck(state),
    market: state.market.flatMap((card, index) => (card === null || (second && card === 'locomotive') ? [] : [index])),
  };
  if (second) return { ...none, draw };

  const moves: LegalMoves = {
    ...none,
    draw,
    drawTickets: state.ticketDeck.length > 0,
    claims: claimableRoutes(state, player),
    stations: stationOptions(state, player),
  };
  const anything =
    moves.draw.deck ||
    moves.draw.market.length > 0 ||
    moves.drawTickets ||
    Object.keys(moves.claims).length > 0 ||
    moves.stations.cities.length > 0;
  // A player with no possible action must still be able to end their turn.
  return { ...moves, pass: !anything };
}

// -- turn flow ---------------------------------------------------------------

/** Ends the active player's turn: starts the last round when due, then passes the turn or finishes. */
function endTurn(state: GameState): void {
  const player = state.players[state.active];
  let started = false;
  if (state.lastRoundTurns === null && player.wagons <= LAST_ROUND_WAGONS) {
    state.lastRoundTurns = state.players.length;
    state.log.push({ kind: 'lastRound', playerId: player.id });
    started = true;
  }
  state.tunnel = null;
  state.turn += 1;
  if (state.lastRoundTurns !== null && !started) state.lastRoundTurns -= 1;
  if (state.lastRoundTurns === 0) {
    finishGame(state);
    return;
  }
  state.active = (state.active + 1) % state.players.length;
  state.phase = 'turn';
}

function finishGame(state: GameState): void {
  const standings: Standing[] = state.players.map((player) => {
    const stationsBuilt = Object.keys(state.stationOwners).filter((city) => state.stationOwners[city] === player.id);
    const outcome = evaluateTickets(player.id, player.tickets, state.routeOwners, stationsBuilt);
    const owned = Object.keys(state.routeOwners).filter((id) => state.routeOwners[id] === player.id);
    return {
      playerId: player.id,
      routePoints: player.points,
      ticketPoints: outcome.points,
      completedTickets: outcome.completed.length,
      totalTickets: player.tickets.length,
      stationBonus: player.stations * STATION_BONUS,
      expressBonus: 0,
      longestPath: longestPath(owned),
      total: 0,
      tickets: player.tickets.map((id) => ({ id, completed: outcome.completed.includes(id) })),
    };
  });

  const longest = Math.max(0, ...standings.map((s) => s.longestPath));
  for (const standing of standings) {
    if (longest > 0 && standing.longestPath === longest) standing.expressBonus = EXPRESS_BONUS;
    standing.total = standing.routePoints + standing.ticketPoints + standing.stationBonus + standing.expressBonus;
  }

  // Ties: most completed tickets, then the most unused stations, then the longest-path bonus.
  const rank = (s: Standing) => [s.total, s.completedTickets, s.stationBonus, s.expressBonus];
  const better = (a: Standing, b: Standing) => {
    const [x, y] = [rank(a), rank(b)];
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
  };
  standings.sort((a, b) => better(b, a));
  state.standings = standings;
  state.winners = standings.filter((s) => better(s, standings[0]) === 0).map((s) => s.playerId);
  state.phase = 'finished';
  state.log.push({ kind: 'finished' });
}

/** Completes a claim: the player pays, owns the route, scores, and the turn ends. */
function completeClaim(state: GameState, player: Player, route: RouteDef, paid: CardColor[]): void {
  state.discard.push(...paid);
  state.routeOwners[route.id] = player.id;
  player.wagons -= route.length;
  const points = routePoints(route.length);
  player.points += points;
  state.log.push({ kind: 'claim', playerId: player.id, routeId: route.id, points });
  endTurn(state);
}

// -- actions -----------------------------------------------------------------

const fail = (error: string): ApplyResult => ({ ok: false, error });

export function applyAction(state: GameState, playerId: PlayerId, action: Action): ApplyResult {
  if (state.phase === 'finished') return fail('The game is over.');
  const player = playerOf(state, playerId);
  if (!player) return fail('You are not in this game.');

  const s = structuredClone(state);
  const me = playerOf(s, playerId) as Player;

  if (action.type === 'keepTickets') return keepTickets(s, me, action.ids);
  if (s.phase === 'setup') return fail('Choose your starting tickets first.');
  if (!isActive(s, playerId)) return fail('It is not your turn.');

  switch (action.type) {
    case 'drawCard':
      return drawCard(s, me, action.from);
    case 'drawTickets':
      return drawTickets(s, me);
    case 'claim':
      return claim(s, me, action);
    case 'tunnel':
      return resolveTunnel(s, me, action.pay, action.locomotives);
    case 'station':
      return buildStation(s, me, action);
    case 'pass': {
      if (!legalMoves(s, playerId).pass) return fail('You still have a possible action.');
      s.log.push({ kind: 'pass', playerId });
      endTurn(s);
      return { ok: true, state: s };
    }
    default:
      return fail('Unknown action.');
  }
}

function keepTickets(s: GameState, me: Player, ids: string[]): ApplyResult {
  const offer = s.offers[me.id];
  if (!offer || (s.phase !== 'setup' && s.phase !== 'tickets')) return fail('You have no tickets to choose.');
  if (!Array.isArray(ids) || new Set(ids).size !== ids.length || ids.some((id) => !offer.ids.includes(id))) {
    return fail('Those tickets were not offered to you.');
  }
  if (ids.length < offer.minKeep) return fail(`Keep at least ${offer.minKeep} ticket${offer.minKeep === 1 ? '' : 's'}.`);

  me.tickets.push(...ids);
  const rejected = offer.ids.filter((id) => !ids.includes(id));
  // Rejected starting tickets leave the game; later ones go under the deck.
  if (s.phase === 'tickets') s.ticketDeck.push(...rejected);
  delete s.offers[me.id];
  s.log.push({ kind: 'keepTickets', playerId: me.id, kept: ids.length, offered: offer.ids.length });

  if (s.phase === 'setup') {
    if (Object.keys(s.offers).length === 0) s.phase = 'turn';
  } else {
    endTurn(s);
  }
  return { ok: true, state: s };
}

function drawTickets(s: GameState, me: Player): ApplyResult {
  if (s.phase !== 'turn') return fail('You cannot draw tickets now.');
  if (s.ticketDeck.length === 0) return fail('There are no tickets left.');
  s.offers[me.id] = { ids: s.ticketDeck.splice(0, DRAW_TICKETS), minKeep: 1 };
  s.phase = 'tickets';
  s.log.push({ kind: 'drawTickets', playerId: me.id });
  return { ok: true, state: s };
}

function drawCard(s: GameState, me: Player, from: 'deck' | number): ApplyResult {
  if (s.phase !== 'turn' && s.phase !== 'drawSecond') return fail('You cannot draw cards now.');
  const second = s.phase === 'drawSecond';

  let card: CardColor | null;
  if (from === 'deck') {
    card = drawFromDeck(s);
    if (card === null) return fail('The deck is empty.');
    s.log.push({ kind: 'drawDeck', playerId: me.id });
  } else {
    if (!Number.isInteger(from) || from < 0 || from >= s.market.length) return fail('That card is not available.');
    card = s.market[from];
    if (card === null) return fail('That card is not available.');
    if (second && card === 'locomotive') return fail('You cannot take a face-up locomotive as your second card.');
    s.market[from] = null;
    s.log.push({ kind: 'drawMarket', playerId: me.id, card });
    refillMarket(s);
  }
  me.hand.push(card);

  // A face-up locomotive is a whole draw; otherwise a second card follows if one can be taken.
  const wholeDraw = from !== 'deck' && card === 'locomotive';
  if (second || wholeDraw || !canDrawSecond(s)) endTurn(s);
  else s.phase = 'drawSecond';
  return { ok: true, state: s };
}

function claim(s: GameState, me: Player, action: Extract<Action, { type: 'claim' }>): ApplyResult {
  if (s.phase !== 'turn') return fail('You cannot claim a route now.');
  const route = ROUTE_BY_ID[action.routeId];
  if (!route) return fail('That route does not exist.');
  const block = claimBlock(s, me, route);
  if (block) return fail(block);

  const payment = validatePayment(me.hand, route.length, route.color, action, route.ferry ?? 0);
  if ('error' in payment) return fail(payment.error);

  for (const card of payment.cards) removeCards(me.hand, card, 1);
  if (route.kind !== 'tunnel') {
    completeClaim(s, me, route, payment.cards);
    return { ok: true, state: s };
  }

  // A tunnel: turn over cards from the deck. Each one matching the paid color, and each
  // locomotive, costs an extra card. A payment of only locomotives is matched by locomotives alone.
  const color = action.locomotives < route.length ? action.color : null;
  const revealed: CardColor[] = [];
  for (let i = 0; i < TUNNEL_REVEAL; i++) {
    const card = drawFromDeck(s);
    if (card !== null) revealed.push(card);
  }
  const extra = revealed.filter((card) => card === 'locomotive' || (color !== null && card === color)).length;
  s.log.push({ kind: 'tunnel', playerId: me.id, routeId: route.id, extra, revealed });
  if (extra === 0) {
    s.discard.push(...revealed);
    completeClaim(s, me, route, payment.cards);
    return { ok: true, state: s };
  }
  s.tunnel = { routeId: route.id, playerId: me.id, color, held: payment.cards, revealed, extra };
  s.phase = 'tunnel';
  return { ok: true, state: s };
}

function resolveTunnel(s: GameState, me: Player, pay: boolean, locomotivesAsked?: number): ApplyResult {
  const tunnel = s.tunnel;
  if (s.phase !== 'tunnel' || !tunnel) return fail('There is no tunnel to settle.');
  const route = ROUTE_BY_ID[tunnel.routeId];

  if (!pay) {
    me.hand.push(...tunnel.held);
    s.discard.push(...tunnel.revealed);
    s.log.push({ kind: 'tunnelGiveUp', playerId: me.id, routeId: route.id });
    endTurn(s);
    return { ok: true, state: s };
  }

  const colorCards = tunnel.color ? countOf(me.hand, tunnel.color) : 0;
  const locoCards = countOf(me.hand, 'locomotive');
  if (colorCards + locoCards < tunnel.extra) return fail('You cannot afford the extra cards. Give up the tunnel instead.');

  // Use as many locomotives as asked, but never fewer than needed and never more than owned.
  const minLoco = Math.max(0, tunnel.extra - colorCards);
  const maxLoco = Math.min(locoCards, tunnel.extra);
  const locomotives = tunnel.color === null ? tunnel.extra : (locomotivesAsked ?? minLoco);
  if (!Number.isInteger(locomotives) || locomotives < minLoco || locomotives > maxLoco) return fail('Invalid number of locomotives.');

  const extraCards: CardColor[] = [
    ...Array.from({ length: tunnel.extra - locomotives }, () => tunnel.color as TrainColor),
    ...Array.from({ length: locomotives }, () => 'locomotive' as const),
  ];
  for (const card of extraCards) removeCards(me.hand, card, 1);
  s.discard.push(...tunnel.revealed);
  completeClaim(s, me, route, [...tunnel.held, ...extraCards]);
  return { ok: true, state: s };
}

function buildStation(s: GameState, me: Player, action: Extract<Action, { type: 'station' }>): ApplyResult {
  if (s.phase !== 'turn') return fail('You cannot build a station now.');
  if (me.stations <= 0) return fail('You have no stations left.');
  if (!CITIES.includes(action.city)) return fail('That city does not exist.');
  if (s.stationOwners[action.city]) return fail('That city already has a station.');

  const cost = stationCost(me.stations);
  const payment = validatePayment(me.hand, cost, 'gray', action, 0);
  if ('error' in payment) return fail(payment.error);

  for (const card of payment.cards) removeCards(me.hand, card, 1);
  s.discard.push(...payment.cards);
  s.stationOwners[action.city] = me.id;
  me.stations -= 1;
  s.log.push({ kind: 'station', playerId: me.id, city: action.city });
  endTurn(s);
  return { ok: true, state: s };
}
