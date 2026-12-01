import { nextInt, type Rng } from '@boga/game-core';
import { legalMoves } from './rules';
import type { Action, GameState, PlayerId } from './types';

export function botAction(state: GameState, playerId: PlayerId, rng: Rng): Action {
  const legal = legalMoves(state, playerId);
  if (legal.nextRound) return { type: 'nextRound' };
  if (legal.cards.length === 0) throw new Error('No legal bot action.');

  const card = legal.cards[nextInt(rng, legal.cards.length)];
  const option = legal.targets.find((candidate) => candidate.card === card);
  const targetId = option?.playerIds[nextInt(rng, option.playerIds.length)];
  return {
    type: 'play',
    card,
    targetId,
    guess: card === 'Guard' && option ? legal.guesses[nextInt(rng, legal.guesses.length)] : undefined,
  };
}
