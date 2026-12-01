import { makeRng } from '@boga/game-core';
import { DECK_SIZE } from '../shared/cards';
import { botAction } from '../shared/bot';
import { applyAction, createGame, nextRoundStarter } from '../shared/rules';
import type { Action, GameState } from '../shared/types';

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

function step(action: Action, playerId = state.currentPlayerId): void {
  const result = applyAction(state, playerId, action);
  if (!result.ok) throw new Error(`${playerId} ${JSON.stringify(action)}: ${result.error}`);
  state = result.state;
  assertConservation(state);
}

function assertConservation(value: GameState): void {
  const count =
    value.deck.length +
    value.discard.length +
    value.faceUpRemoved.length +
    (value.setAside ? 1 : 0) +
    value.players.reduce((total, player) => total + player.hand.length, 0);
  if (count !== DECK_SIZE) {
    throw new Error(`Round ${value.round}: card count is ${count}, expected ${DECK_SIZE}.`);
  }
}

let turns = 0;
while (state.phase !== 'finished' && turns++ < 20_000) {
  if (state.phase === 'roundOver') {
    step({ type: 'nextRound' }, nextRoundStarter(state)!);
  } else {
    step(botAction(state, state.currentPlayerId, botRng));
  }
}
if (state.phase !== 'finished') throw new Error(`Simulation did not finish after ${turns} turns.`);

console.log(`Seed ${seed}, ${playerCount} players: finished after ${state.round} rounds and ${turns} actions.`);
for (const player of state.players) {
  console.log(`${player.name}: ${player.tokens}${state.winners.includes(player.id) ? ' (winner)' : ''}`);
}
