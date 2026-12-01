import type { Card } from './cards';
import { legalMoves, nextRoundStarter, tokensToWin } from './rules';
import type { GameEvent, GameState, LegalMoves, Phase, PlayerId, Sighting } from './types';

export type PublicPlayer = {
  id: PlayerId;
  name: string;
  seat: number;
  connected: boolean;
  handCount: number;
  tokens: number;
  eliminated: boolean;
  protected: boolean;
  discards: Card[];
};

export type PlayerView = {
  phase: Phase;
  round: number;
  turn: number;
  currentPlayerId: PlayerId;
  deckCount: number;
  hasSetAside: boolean;
  faceUpRemoved: Card[];
  discard: Card[];
  tokenTarget: number;
  players: PublicPlayer[];
  you: { id: PlayerId; hand: Card[] } | null;
  /** Survivors' cards, shown only when a round ended because the deck ran out. */
  revealedHands: Record<PlayerId, Card[]>;
  sightings: Sighting[];
  events: GameEvent[];
  roundWinners: PlayerId[];
  winners: PlayerId[];
  nextRoundBy: PlayerId | null;
  legal: LegalMoves;
};

function revealedHands(state: GameState): Record<PlayerId, Card[]> {
  if (state.phase === 'playing') return {};
  for (let i = state.events.length - 1; i >= 0; i--) {
    const event = state.events[i];
    if (event.kind === 'roundEnd') {
      return event.reason === 'cards' && event.finals
        ? Object.fromEntries(event.finals.map((entry) => [entry.playerId, [entry.card]]))
        : {};
    }
  }
  return {};
}

export function viewFor(state: GameState, viewerId: PlayerId | null): PlayerView {
  const player = viewerId ? state.players.find((candidate) => candidate.id === viewerId) : undefined;
  return {
    phase: state.phase,
    round: state.round,
    turn: state.turn,
    currentPlayerId: state.currentPlayerId,
    deckCount: state.deck.length,
    hasSetAside: state.setAside !== null,
    faceUpRemoved: state.faceUpRemoved,
    discard: state.discard,
    tokenTarget: tokensToWin(state.players.length),
    players: state.players.map((candidate) => ({
      id: candidate.id,
      name: candidate.name,
      seat: candidate.seat,
      connected: candidate.connected,
      handCount: candidate.hand.length,
      tokens: candidate.tokens,
      eliminated: candidate.eliminated,
      protected: candidate.protected,
      discards: candidate.discards,
    })),
    you: player ? { id: player.id, hand: player.hand } : null,
    revealedHands: revealedHands(state),
    sightings: viewerId ? (state.sightings[viewerId] ?? []) : [],
    events: state.events,
    roundWinners: state.roundWinners,
    winners: state.winners,
    nextRoundBy: nextRoundStarter(state),
    legal: viewerId ? legalMoves(state, viewerId) : { cards: [], targets: [], guesses: [], nextRound: false },
  };
}
