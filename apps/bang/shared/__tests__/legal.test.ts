import { describe, expect, it } from 'vitest';
import { makeRng } from '@boga/game-core';
import { botAction } from '../bot';
import { applyAction, createGame, legalMoves, cardCount } from '../rules';
import type { Action, GameState } from '../types';

const players = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: `p${index + 1}`, name: `P${index + 1}` }));

function activePlayer(state: GameState): string | undefined {
  if (state.phase === 'characterDraft') return state.players.find((player) => !player.character)?.id;
  if (state.phase === 'responding') return state.pendingAction?.targetId;
  if (state.phase === 'generalStore') return state.players[state.generalStoreIndex]?.id;
  return state.players[state.turnIndex]?.id;
}

function candidates(state: GameState, playerId: string): Action[] {
  const legal = legalMoves(state, playerId);
  const out: Action[] = [];
  if (legal.chooseCharacter.length) {
    for (const character of legal.chooseCharacter) out.push({ type: 'chooseCharacter', character });
  }
  if (legal.startTurn) out.push({ type: 'startTurn' });
  for (const source of legal.chooseDraw) {
    if (source === 'player') {
      for (const targetId of legal.chooseDrawPlayerIds) out.push({ type: 'chooseDraw', source, targetId });
    } else {
      out.push({ type: 'chooseDraw', source });
    }
  }
  for (const cardId of legal.chooseKit) out.push({ type: 'chooseKit', cardId });
  for (const cardId of legal.chooseDrawCheck) out.push({ type: 'chooseDrawCheck', cardId });
  for (const cardId of legal.draftCards) out.push({ type: 'draftCard', cardId });
  for (const cardId of legal.discardCards) out.push({ type: 'discardCard', cardId });
  for (const cardId of legal.playCards) {
    const option = legal.targets.find((candidate) => candidate.cardId === cardId);
    if (option) {
      for (const targetId of option.playerIds) out.push({ type: 'playCard', cardId, targetId });
    } else {
      out.push({ type: 'playCard', cardId });
    }
  }
  for (const response of legal.respond) {
    if (response === 'takeHit' || response === 'barrel') {
      out.push({ type: 'respond', response });
    } else {
      const player = state.players.find((candidate) => candidate.id === playerId);
      for (const card of player?.hand ?? []) {
        if (
          (response === 'missed' && card.effect === 'missed')
          || (response === 'bang' && card.effect === 'bang')
        ) {
          out.push({ type: 'respond', response, cardId: card.id });
        }
      }
    }
  }
  if (legal.useAbility) out.push({ type: 'useAbility' });
  if (legal.endTurn) out.push({ type: 'endTurn' });
  return out;
}

describe('legal-move symmetry', () => {
  it.each([4, 5, 6, 7])('accepts only server-listed moves at %i seats', (count) => {
    const seed = count;
    let state = createGame(players(count), seed);
    const rng = makeRng(seed ^ 0x9e3779b9);

    for (let step = 0; step < 4000 && state.phase !== 'finished'; step++) {
      const playerId = activePlayer(state);
      if (!playerId) throw new Error(`No actor in phase ${state.phase}.`);
      const legal = legalMoves(state, playerId);
      const action = botAction(state, playerId, rng);
      const listed = candidates(state, playerId).some((candidate) =>
        JSON.stringify(candidate) === JSON.stringify(action),
      );
      expect(listed, `${JSON.stringify({ phase: state.phase, playerId, action, legal })}`).toBe(true);
      const result = applyAction(state, playerId, action);
      expect(result.ok, `${JSON.stringify({ phase: state.phase, playerId, action, beforeCount: cardCount(state), drawChoiceCards: state.drawChoiceCards, turnIndex: state.turnIndex, result })}`).toBe(true);
      expect(result.ok).toBe(true);
      if (!result.ok) throw new Error(result.error);
      state = result.state;
    }
    expect(state.phase).toBe('finished');
  });
});
