import { describe, expect, it } from 'vitest';
import { makeRng } from '@boga/game-core';
import { CARD_TYPES } from '../cards';
import { botAction } from '../bot';
import { applyAction, createGame, legalMoves } from '../rules';
import type { Action, GameState } from '../types';

/** Every action shape a client could send for this state, listed or not. */
function candidates(state: GameState): Action[] {
  const targets = [undefined, ...state.players.map((player) => player.id)];
  // None, the illegal Guard guess and a legal one cover every branch of the guess rule.
  const guesses = [undefined, 'Guard', 'Princess'] as const;
  const actions: Action[] = [{ type: 'nextRound' }];
  for (const card of CARD_TYPES) {
    for (const targetId of targets) {
      for (const guess of guesses) actions.push({ type: 'play', card, targetId, guess });
    }
  }
  return actions;
}

function isListed(state: GameState, playerId: string, action: Action): boolean {
  const legal = legalMoves(state, playerId);
  if (action.type === 'nextRound') return legal.nextRound;
  if (!legal.cards.includes(action.card)) return false;
  const option = legal.targets.find((entry) => entry.card === action.card);
  if (option) {
    if (!action.targetId || !option.playerIds.includes(action.targetId)) return false;
    return action.card === 'Guard' ? action.guess !== undefined && legal.guesses.includes(action.guess) : action.guess === undefined;
  }
  return action.targetId === undefined && action.guess === undefined;
}

describe('legalMoves and applyAction agree', () => {
  it.each([2, 3, 4])('on every step of seeded bot games with %i players', (count) => {
    let checked = 0;
    for (let seed = 1; seed <= 2; seed++) {
      let state = createGame(Array.from({ length: count }, (_, i) => ({ id: `p${i + 1}`, name: `P${i + 1}` })), seed);
      const rng = makeRng(seed * 31);
      for (let step = 0; step < 70 && state.phase !== 'finished'; step++) {
        for (const player of state.players) {
          for (const action of candidates(state)) {
            expect(applyAction(state, player.id, action).ok, `${player.id} ${JSON.stringify(action)}`).toBe(
              isListed(state, player.id, action),
            );
            checked++;
          }
        }
        const actor = state.phase === 'roundOver'
          ? state.players.find((player) => legalMoves(state, player.id).nextRound)!.id
          : state.currentPlayerId;
        const result = applyAction(state, actor, botAction(state, actor, rng));
        if (!result.ok) throw new Error(result.error);
        state = result.state;
      }
    }
    expect(checked).toBeGreaterThan(300);
  });
});
