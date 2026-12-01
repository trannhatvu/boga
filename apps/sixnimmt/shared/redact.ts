import type { Card } from './cards';
import { legalMoves, pickingPlayer, scoreOf } from './rules';
import type { GameState, LegalMoves, PlayedCard, PlayerId, Phase, ResolveEvent } from './types';

export type PublicPlayer = {
  id: PlayerId;
  name: string;
  seat: number;
  connected: boolean;
  handCount: number;
  /** Whether a card is picked for this turn; never which one. */
  hasChosen: boolean;
  pile: Card[];
  total: number;
  score: number;
};

/** Everything one player may know. Other hands, picks before the reveal, and the RNG state never leave the server. */
export type PlayerView = {
  phase: Phase;
  deal: number;
  turn: number;
  resolution: number;
  rows: Card[][];
  players: PublicPlayer[];
  you: { id: PlayerId; hand: Card[]; chosen: Card | null } | null;
  /** The latest resolution, public once every card was revealed. */
  revealed: PlayedCard[];
  rowsBefore: Card[][];
  events: ResolveEvent[];
  picking: PlayerId | null;
  /** The card waiting for a row to be taken, if any. */
  pending: PlayedCard | null;
  dealHistory: Record<PlayerId, number>[];
  winners: PlayerId[];
  legal: LegalMoves;
};

export function viewFor(state: GameState, viewerId: PlayerId | null): PlayerView {
  const me = viewerId ? state.players.find((p) => p.id === viewerId) : undefined;
  return {
    phase: state.phase,
    deal: state.deal,
    turn: state.turn,
    resolution: state.resolution,
    rows: state.rows,
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      seat: p.seat,
      connected: p.connected,
      handCount: p.hand.length,
      hasChosen: p.chosen !== null,
      pile: p.pile,
      total: p.total,
      score: scoreOf(p),
    })),
    you: me ? { id: me.id, hand: me.hand, chosen: me.chosen } : null,
    revealed: state.revealed,
    rowsBefore: state.rowsBefore,
    events: state.events,
    picking: pickingPlayer(state),
    pending: state.phase === 'pickRow' ? (state.queue[0] ?? null) : null,
    dealHistory: state.dealHistory,
    winners: state.winners,
    legal: me ? legalMoves(state, me.id) : { cards: [], rows: [], nextDeal: false },
  };
}
