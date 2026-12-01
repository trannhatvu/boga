import { nextInt, type Rng } from '@boga/game-core';
import { legalMoves } from './rules';
import type { Action, GameState, PlayerId } from './types';

export function botAction(state: GameState, playerId: PlayerId, rng: Rng): Action {
  const legal = legalMoves(state, playerId);
  if (legal.chooseCharacter.length) {
    return { type: 'chooseCharacter', character: legal.chooseCharacter[nextInt(rng, legal.chooseCharacter.length)] };
  }
  if (legal.startTurn) return { type: 'startTurn' };
  if (legal.chooseDraw.length) {
    const source = legal.chooseDraw[nextInt(rng, legal.chooseDraw.length)];
    if (source === 'player') {
      const targets = legal.chooseDrawPlayerIds.map((id) => state.players.find((player) => player.id === id)).filter((player) => player !== undefined);
      if (targets.length) return { type: 'chooseDraw', source, targetId: targets[nextInt(rng, targets.length)].id };
    }
    return { type: 'chooseDraw', source };
  }
  if (legal.chooseDrawCheck.length) {
    const reason = state.drawChoiceReason;
    const cards = state.drawChoiceCards.filter((card) => legal.chooseDrawCheck.includes(card.id));
    const preferred = reason === 'jail'
      ? cards.find((card) => card.suit === 'hearts')
      : cards.find((card) => !(card.suit === 'spades' && card.value >= 2 && card.value <= 9));
    return { type: 'chooseDrawCheck', cardId: (preferred ?? cards[nextInt(rng, cards.length)])?.id ?? legal.chooseDrawCheck[0] };
  }
  if (legal.chooseKit.length) {
    return { type: 'chooseKit', cardId: legal.chooseKit[nextInt(rng, legal.chooseKit.length)] };
  }
  if (legal.draftCards.length) {
    return { type: 'draftCard', cardId: legal.draftCards[nextInt(rng, legal.draftCards.length)] };
  }
  if (legal.respond.length) {
    if (state.pendingAction?.targetId === playerId) {
      const missedCards = state.players.find((player) => player.id === playerId)?.hand
        .filter((card) => card.effect === 'missed') ?? [];
      const bangCards = state.players.find((player) => player.id === playerId)?.hand
        .filter((card) => card.effect === 'bang') ?? [];
      const response = legal.respond.includes('missed') && missedCards.length
        ? 'missed'
        : legal.respond.includes('bang') && bangCards.length
          ? 'bang'
          : 'takeHit';
      const cardId = response === 'missed' ? missedCards[0]?.id : response === 'bang' ? bangCards[0]?.id : undefined;
      if (response !== 'takeHit') return { type: 'respond', response, cardId };
      if (legal.respond.includes('barrel')) return { type: 'respond', response: 'barrel' };
    }
    return { type: 'respond', response: 'takeHit' };
  }
  if (legal.discardCards.length) {
    return { type: 'discardCard', cardId: legal.discardCards[nextInt(rng, legal.discardCards.length)] };
  }
  if (legal.useAbility) return { type: 'useAbility' };
  if (legal.playCards.length) {
    const playable = legal.playCards.filter((cardId) => {
      const card = state.players.find((player) => player.id === playerId)?.hand.find((entry) => entry.id === cardId);
      if (!card) return false;
      if (card.effect === 'missed') {
        const player = state.players.find((entry) => entry.id === playerId);
        return player?.character === 'Calamity Janet';
      }
      return true;
    });
    if (playable.length === 0) {
      if (legal.endTurn) return { type: 'endTurn' };
      throw new Error(`No playable card for ${playerId}.`);
    }
    const cardId = playable[nextInt(rng, playable.length)];
    const card = state.players.find((player) => player.id === playerId)?.hand.find((entry) => entry.id === cardId);
    const target = legal.targets.find((option) => option.cardId === cardId);
    const targetId = target?.playerIds[nextInt(rng, target.playerIds.length)];
    const gearReplacement = card && card.type === 'Equipment' && card.effect !== 'weapon'
      ? state.players.find((player) => player.id === playerId)?.table
          .filter((entry) => entry.type === 'Equipment' && entry.effect !== 'weapon')
      : undefined;
    const equipmentReplacement = gearReplacement && gearReplacement.length >= 2
      ? gearReplacement[nextInt(rng, gearReplacement.length)].id
      : undefined;
    return {
      type: 'playCard',
      cardId,
      targetId,
      replacedCardId: equipmentReplacement,
    };
  }
  if (legal.endTurn) return { type: 'endTurn' };
  throw new Error(`No legal Bang! bot action for ${playerId}: phase=${state.phase}, turnIndex=${state.turnIndex}, legal=${JSON.stringify(legal)}.`);
}
