import { evaluateTickets } from './graph';
import { legalMoves } from './rules';
import type {
  CardColor,
  GameState,
  LegalMoves,
  LogEntry,
  Phase,
  PlayerId,
  Standing,
  TicketOffer,
  TrainColor,
} from './types';

export type PublicPlayer = {
  id: PlayerId;
  name: string;
  seat: number;
  connected: boolean;
  handCount: number;
  ticketCount: number;
  wagons: number;
  stations: number;
  /** Points from claimed routes; tickets and bonuses are only counted at the end. */
  points: number;
};

/** Everything one player may know. Hands, tickets, deck order and the RNG state of others never leave the server. */
export type PlayerView = {
  phase: Phase;
  turn: number;
  /** Id of the player whose turn it is. */
  active: PlayerId;
  players: PublicPlayer[];
  routeOwners: Record<string, PlayerId>;
  stationOwners: Record<string, PlayerId>;
  market: (CardColor | null)[];
  trainDeckCount: number;
  discardCount: number;
  ticketDeckCount: number;
  /** In the setup, the players who have not chosen their tickets yet. */
  choosing: PlayerId[];
  you: {
    id: PlayerId;
    hand: CardColor[];
    tickets: string[];
    offer: TicketOffer | null;
    /** Whether each kept ticket is connected right now, counting the best use of stations. */
    ticketStatus: Record<string, boolean>;
  } | null;
  tunnel: {
    routeId: string;
    playerId: PlayerId;
    color: TrainColor | null;
    held: CardColor[];
    revealed: CardColor[];
    extra: number;
  } | null;
  lastRoundTurns: number | null;
  log: LogEntry[];
  standings: Standing[];
  winners: PlayerId[];
  legal: LegalMoves;
};

export function viewFor(state: GameState, viewerId: PlayerId | null): PlayerView {
  const me = viewerId ? state.players.find((p) => p.id === viewerId) : undefined;

  let ticketStatus: Record<string, boolean> = {};
  if (me) {
    const stationCities = Object.keys(state.stationOwners).filter((city) => state.stationOwners[city] === me.id);
    const outcome = evaluateTickets(me.id, me.tickets, state.routeOwners, stationCities);
    ticketStatus = Object.fromEntries(me.tickets.map((id) => [id, outcome.completed.includes(id)]));
  }

  return {
    phase: state.phase,
    turn: state.turn,
    active: state.players[state.active].id,
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      seat: p.seat,
      connected: p.connected,
      handCount: p.hand.length,
      ticketCount: p.tickets.length,
      wagons: p.wagons,
      stations: p.stations,
      points: p.points,
    })),
    routeOwners: state.routeOwners,
    stationOwners: state.stationOwners,
    market: state.market,
    trainDeckCount: state.trainDeck.length,
    discardCount: state.discard.length,
    ticketDeckCount: state.ticketDeck.length,
    choosing: Object.keys(state.offers),
    you: me
      ? { id: me.id, hand: me.hand, tickets: me.tickets, offer: state.offers[me.id] ?? null, ticketStatus }
      : null,
    tunnel: state.tunnel
      ? {
          routeId: state.tunnel.routeId,
          playerId: state.tunnel.playerId,
          color: state.tunnel.color,
          held: state.tunnel.held,
          revealed: state.tunnel.revealed,
          extra: state.tunnel.extra,
        }
      : null,
    lastRoundTurns: state.lastRoundTurns,
    log: state.log,
    standings: state.standings,
    winners: state.winners,
    legal: me
      ? legalMoves(state, me.id)
      : { draw: { deck: false, market: [] }, drawTickets: false, keepTickets: null, claims: {}, stations: { cities: [], cost: 0, pay: {} }, tunnel: null, pass: false },
  };
}
