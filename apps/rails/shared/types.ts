import type { PlayerId } from '@boga/game-core';

export type { PlayerId };

export const TRAIN_COLORS = ['red', 'blue', 'yellow', 'green', 'orange', 'pink', 'black', 'white'] as const;
export type TrainColor = (typeof TRAIN_COLORS)[number];
export type CardColor = TrainColor | 'locomotive';
export type RouteColor = TrainColor | 'gray';
export type RouteKind = 'normal' | 'tunnel' | 'ferry';

export type RouteDef = {
  id: string;
  from: string;
  to: string;
  color: RouteColor;
  /** Number of wagon spaces, and of cards needed to claim it. */
  length: number;
  kind: RouteKind;
  /** Ferries: how many of the cards must be locomotives. */
  ferry?: number;
};

export type TicketDef = { id: string; from: string; to: string; points: number; long: boolean };

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 5;

export const STARTING_WAGONS = 45;
export const STARTING_STATIONS = 3;
export const STARTING_HAND = 4;
export const MARKET_SIZE = 5;
export const STATE_VERSION = 1;
/** A player who ends an action with this many wagons or fewer starts the last round. */
export const LAST_ROUND_WAGONS = 2;
export const STATION_BONUS = 4;
export const EXPRESS_BONUS = 10;
export const TUNNEL_REVEAL = 3;
/** With this many players or fewer, only one line of a double route can be taken. */
export const DOUBLE_ROUTE_LIMIT = 3;
export const ROUTE_POINTS: Record<number, number> = { 1: 1, 2: 2, 3: 4, 4: 7, 6: 15, 8: 21 };

export type Phase =
  /** Every player is choosing their starting tickets at the same time. */
  | 'setup'
  /** The active player may take any one action. */
  | 'turn'
  /** The active player drew new tickets and has to keep some. */
  | 'tickets'
  /** The active player has taken one card and must take a second. */
  | 'drawSecond'
  /** The active player claimed a tunnel and has to pay extra cards or give up. */
  | 'tunnel'
  | 'finished';

export type Player = {
  id: PlayerId;
  name: string;
  seat: number;
  connected: boolean;
  /** Private. */
  hand: CardColor[];
  /** Kept ticket ids. Private until the game ends. */
  tickets: string[];
  wagons: number;
  stations: number;
  /** Points from claimed routes only; ticket and bonus points are added at the end. */
  points: number;
};

/** Tickets a player has been offered and must keep at least `minKeep` of. */
export type TicketOffer = { ids: string[]; minKeep: number };

/** A tunnel being claimed: base cards are held aside until the player pays the extra cards or gives up. */
export type TunnelState = {
  routeId: string;
  playerId: PlayerId;
  /** The color the extra cards must match, or null when the base payment was all locomotives. */
  color: TrainColor | null;
  held: CardColor[];
  /** The three cards turned over from the deck (fewer if the deck ran short). */
  revealed: CardColor[];
  /** Extra cards that must be paid: revealed cards of the color, and revealed locomotives. */
  extra: number;
};

export type LogEntry =
  | { kind: 'start' }
  | { kind: 'drawDeck'; playerId: PlayerId }
  | { kind: 'drawMarket'; playerId: PlayerId; card: CardColor }
  | { kind: 'marketReset' }
  | { kind: 'drawTickets'; playerId: PlayerId }
  | { kind: 'keepTickets'; playerId: PlayerId; kept: number; offered: number }
  | { kind: 'claim'; playerId: PlayerId; routeId: string; points: number }
  | { kind: 'tunnel'; playerId: PlayerId; routeId: string; extra: number; revealed: CardColor[] }
  | { kind: 'tunnelGiveUp'; playerId: PlayerId; routeId: string }
  | { kind: 'station'; playerId: PlayerId; city: string }
  | { kind: 'pass'; playerId: PlayerId }
  | { kind: 'lastRound'; playerId: PlayerId }
  | { kind: 'finished' };

export type Standing = {
  playerId: PlayerId;
  routePoints: number;
  ticketPoints: number;
  completedTickets: number;
  totalTickets: number;
  stationBonus: number;
  expressBonus: number;
  longestPath: number;
  total: number;
  /** Per kept ticket: whether it was completed. */
  tickets: { id: string; completed: boolean }[];
};

export type GameState = {
  /** Increment when the saved state shape changes. */
  version: number;
  phase: Phase;
  players: Player[];
  /** Index into `players` of the player whose turn it is. */
  active: number;
  /** Increments after every completed turn. */
  turn: number;
  /** Owner of each claimed route, by route id. */
  routeOwners: Record<string, PlayerId>;
  /** Owner of each built station, by city. */
  stationOwners: Record<string, PlayerId>;
  /** Face-up cards. A slot is null only when the decks have run dry. */
  market: (CardColor | null)[];
  /** Private. */
  trainDeck: CardColor[];
  /** Private. */
  discard: CardColor[];
  /** Private: regular tickets still to be drawn; the first one is next. */
  ticketDeck: string[];
  /** Private: pending ticket choices, by player. */
  offers: Record<PlayerId, TicketOffer>;
  tunnel: TunnelState | null;
  /** After a player ends an action with 2 wagons or fewer: turns left, counting everyone once. */
  lastRoundTurns: number | null;
  /** Private. */
  rngState: number;
  log: LogEntry[];
  standings: Standing[];
  winners: PlayerId[];
};

/** How a claim or a station is paid: `locomotives` wild cards plus the rest in one color. */
export type Payment = { color: TrainColor | null; locomotives: number };

export type Action =
  | { type: 'drawCard'; from: 'deck' | number }
  | { type: 'drawTickets' }
  | { type: 'keepTickets'; ids: string[] }
  | ({ type: 'claim'; routeId: string } & Payment)
  | { type: 'tunnel'; pay: boolean; locomotives?: number }
  | ({ type: 'station'; city: string } & Payment)
  | { type: 'pass' };

/** For one payable thing, the colors it can be paid in and how many locomotives each may use. */
export type PayOptions = Partial<Record<TrainColor, { minLocomotives: number; maxLocomotives: number }>>;

export type LegalMoves = {
  /** Positions of the market cards that may be taken, and whether the deck may be drawn. */
  draw: { deck: boolean; market: number[] };
  drawTickets: boolean;
  keepTickets: { ids: string[]; minKeep: number } | null;
  claims: Record<string, PayOptions>;
  stations: { cities: string[]; cost: number; pay: PayOptions };
  tunnel: { canPay: boolean; extra: number; payColor: TrainColor | null; maxLocomotives: number } | null;
  pass: boolean;
};

export type ApplyResult = { ok: true; state: GameState } | { ok: false; error: string };
