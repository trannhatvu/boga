import type { Card } from './cards';

export type PlayerId = string;

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
/** Bump this and add a migration step in server/migrate.ts for every change to the saved state's shape. */
export const STATE_VERSION = 2;

export type Phase = 'playing' | 'roundOver' | 'finished';
export type RoundEndReason = 'elimination' | 'cards';

export type Sighting = {
  targetId: PlayerId;
  card: Card;
  turn: number;
  /** True once the target no longer holds the card the viewer saw. */
  stale: boolean;
};

export type Player = {
  id: PlayerId;
  name: string;
  seat: number;
  connected: boolean;
  hand: Card[];
  tokens: number;
  eliminated: boolean;
  protected: boolean;
  discards: Card[];
};

export type RoundFinal = { playerId: PlayerId; card: Card; discardTotal: number };

export type GameEvent =
  | { kind: 'roundStart'; round: number; turn: number; starterId: PlayerId }
  | {
      kind: 'play';
      round: number;
      turn: number;
      playerId: PlayerId;
      card: Card;
      targetId?: PlayerId;
      guess?: Card;
      /** The card needed a target but every opponent was protected. */
      noEffect?: boolean;
      /** The card a Prince made its target discard. */
      forcedDiscard?: Card;
      /** The hand card an eliminated player showed. */
      revealed?: Card;
      eliminated: PlayerId[];
    }
  | {
      kind: 'roundEnd';
      round: number;
      turn: number;
      winners: PlayerId[];
      reason: RoundEndReason;
      /** Survivors' hands and discard totals; only when the deck ran out. */
      finals?: RoundFinal[];
    }
  | { kind: 'matchEnd'; round: number; turn: number; winners: PlayerId[] };

export type GameState = {
  version: number;
  phase: Phase;
  players: Player[];
  round: number;
  turn: number;
  currentPlayerId: PlayerId;
  deck: Card[];
  /** One card is always set aside face down. */
  setAside: Card | null;
  /** Two-player games also remove three cards face up. */
  faceUpRemoved: Card[];
  discard: Card[];
  rngState: number;
  sightings: Record<PlayerId, Sighting[]>;
  events: GameEvent[];
  roundWinners: PlayerId[];
  winners: PlayerId[];
};

export type Action =
  | { type: 'play'; card: Card; targetId?: PlayerId; guess?: Card }
  | { type: 'nextRound' };

export type TargetOption = {
  card: Card;
  playerIds: PlayerId[];
};

export type LegalMoves = {
  cards: Card[];
  targets: TargetOption[];
  guesses: Card[];
  nextRound: boolean;
};
