import { makeRng } from '@boga/game-core';
import { DECK_SIZE } from '../shared/types';
import { botAction } from '../shared/bot';
import { applyAction, createGame } from '../shared/rules';
import type { Action, GameState, PlayerId } from '../shared/types';

const seed = Number(process.argv[2] ?? 1);
const playerCount = Number(process.argv[3] ?? 4);
const botRng = makeRng(seed ^ 0x9e3779b9);
let state = createGame(
  Array.from({ length: playerCount }, (_, index) => ({
    id: `p${index + 1}`,
    name: `Player ${index + 1}`,
  })),
  seed,
);

function step(action: Action, playerId: PlayerId): void {
  const beforeIds = [
    ...state.deck,
    ...state.discard,
    ...state.generalStoreCards,
    ...state.kitCarlsonCards,
    ...state.drawChoiceCards,
    ...state.players.flatMap((player) => [...player.hand, ...player.table]),
  ].map((card) => card.id);
  const beforeCount =
    state.deck.length +
    state.discard.length +
    state.generalStoreCards.length +
    state.kitCarlsonCards.length +
    state.players.reduce((total, player) => total + player.hand.length + player.table.length, 0);
  const result = applyAction(state, playerId, action);
  if (!result.ok) throw new Error(`${playerId} ${JSON.stringify(action)}: ${result.error} (before=${beforeCount})`);
  state = result.state;
  const afterIds = [
    ...state.deck,
    ...state.discard,
    ...state.generalStoreCards,
    ...state.kitCarlsonCards,
    ...state.drawChoiceCards,
    ...state.players.flatMap((player) => [...player.hand, ...player.table]),
  ].map((card) => card.id);
  if (afterIds.length !== beforeIds.length) {
    throw new Error(`Card count changed by action ${playerId} ${JSON.stringify(action)}: before=${beforeIds.length}, after=${afterIds.length}, missing=${beforeIds.filter((id) => !afterIds.includes(id)).join(',')}, added=${afterIds.filter((id) => !beforeIds.includes(id)).join(',')}.`);
  }
  if (state.phase === 'responding' && state.pendingAction === null) {
    throw new Error(`Responding phase has no pending action after ${playerId} ${JSON.stringify(action)}.`);
  }
  assertConservation(state);
}

function assertConservation(value: GameState): void {
  const count =
    value.deck.length +
    value.discard.length +
    value.generalStoreCards.length +
    value.kitCarlsonCards.length +
    value.drawChoiceCards.length +
    value.players.reduce((total, player) => total + player.hand.length + player.table.length, 0);
  if (count !== DECK_SIZE) {
    throw new Error(`Turn ${value.turn}: card count is ${count}, expected ${DECK_SIZE}.`);
  }
  const ids = [
    ...value.deck,
    ...value.discard,
    ...value.generalStoreCards,
    ...value.kitCarlsonCards,
    ...value.players.flatMap((player) => [...player.hand, ...player.table]),
  ].map((card) => card.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error(`Turn ${value.turn}: duplicate cards in state.`);
  }
}

let actions = 0;
const seen = new Map<string, number>();
while (state.phase !== 'finished' && actions++ < 3000) {
  let playerId: PlayerId | undefined;
  if (state.phase === 'characterDraft') {
    playerId = state.players.find((player) => player.character === null)?.id;
  } else if (state.phase === 'responding') {
    playerId = state.pendingAction?.targetId;
  } else if (state.phase === 'generalStore') {
    playerId = state.players[state.generalStoreIndex]?.id;
  } else {
    playerId = state.players[state.turnIndex]?.id;
  }
  if (!playerId) {
    throw new Error(`Simulation could not find an active player: phase=${state.phase}, turnIndex=${state.turnIndex}, generalStoreIndex=${state.generalStoreIndex}, players=${state.players.map((player) => `${player.id}:${player.isDead}`).join(',')}`);
  }
  const action = botAction(state, playerId, botRng);
  if (actions >= 480 && actions <= 520) {
    console.log(JSON.stringify({ actions, playerId, phase: state.phase, turn: state.turn, turnIndex: state.turnIndex, action }));
  }
  step(action, playerId);
  if (actions % 500 === 0) {
    const digest = JSON.stringify({
      phase: state.phase,
      turn: state.turn,
      rngState: state.rngState,
      turnIndex: state.turnIndex,
      generalStoreIndex: state.generalStoreIndex,
      players: state.players.map((player) => [player.hp, player.isDead, player.hand.map((card) => card.id), player.table.map((card) => card.id)]),
      pending: state.pendingAction,
    });
    const prior = seen.get(digest);
    if (prior !== undefined) {
      throw new Error(`Repeated state at action ${actions}, previous at ${prior}: phase=${state.phase}, turn=${state.turn}, turnIndex=${state.turnIndex}, pending=${JSON.stringify(state.pendingAction)}.`);
    }
    seen.set(digest, actions);
  }
}

if (state.phase !== 'finished') {
  throw new Error(`Simulation did not finish after ${actions} actions: phase=${state.phase}, turn=${state.turn}, hp=${state.players.map((player) => `${player.id}:${player.hp}:${player.isDead}`).join(',')}, deck=${state.deck.length}, hands=${state.players.reduce((sum, player) => sum + player.hand.length, 0)}, discard=${state.discard.length}, pending=${JSON.stringify(state.pendingAction)}.`);
}
console.log(`Seed ${seed}, ${playerCount} players: finished after ${state.turn} turns and ${actions} actions.`);
for (const player of state.players) {
  console.log(`${player.name}: ${player.role}${state.winners.includes(player.id) ? ' (winner)' : ''}`);
}
