import type { Card } from './cards';

export type PlayerId = string;

export const STATE_VERSION = 1;

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const ROW_COUNT = 4;
/** A row holds five cards; the sixth takes the row. */
export const ROW_LIMIT = 5;
/** The match ends after the deal in which someone reaches this many bull heads. */
export const LOSE_SCORE = 66;

export type Phase =
  /** Everyone secretly picks a card. */
  | 'choosing'
  /** A played card is lower than every row end; one player must take a row. */
  | 'pickRow'
  /** A deal finished; waiting for someone to start the next one. */
  | 'dealOver'
  | 'finished';

export type Player = {
  id: PlayerId;
  name: string;
  seat: number;
  connected: boolean;
  /** Sorted ascending. */
  hand: Card[];
  /** The card picked this turn, hidden from the others until everyone has picked. */
  chosen: Card | null;
  /** Cards taken during the current deal. */
  pile: Card[];
  /** Bull heads from finished deals. */
  total: number;
};

export type PlayedCard = { playerId: PlayerId; card: Card };

/** What happened while resolving a turn; replayed by the client for animation. */
export type ResolveEvent =
  | { kind: 'place'; playerId: PlayerId; card: Card; row: number }
  | {
      kind: 'take';
      playerId: PlayerId;
      card: Card;
      row: number;
      taken: Card[];
      bulls: number;
      /** `sixth`: the row was full. `low`: the card was lower than every row end. */
      reason: 'sixth' | 'low';
    };

export type GameState = {
  /** Increment when the saved state shape changes. */
  version: number;
  phase: Phase;
  players: Player[];
  rows: Card[][];
  /** 1-based deal number. */
  deal: number;
  /** 1..HAND_SIZE within the deal. */
  turn: number;
  /** Increments each time a turn starts resolving; lets clients tell resolutions apart. */
  resolution: number;
  rngState: number;
  /** Cards of the current resolution still to be placed, ascending. */
  queue: PlayedCard[];
  /** Every card of the latest resolution, ascending. */
  revealed: PlayedCard[];
  rowsBefore: Card[][];
  events: ResolveEvent[];
  /** Bull heads taken by each player in each finished deal. */
  dealHistory: Record<PlayerId, number>[];
  winners: PlayerId[];
};

export type Action =
  | { type: 'choose'; card: Card }
  | { type: 'pickRow'; row: number }
  | { type: 'nextDeal' };

export type LegalMoves = {
  cards: Card[];
  rows: number[];
  nextDeal: boolean;
};
