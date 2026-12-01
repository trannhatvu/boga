// Plays a reproducible random game and checks that no card is lost or duplicated.
//   npm run simulate -- <seed> <players>
import { makeRng, next } from '@boga/game-core';
import { randomAction } from '../shared/bot';
import { applyAction, createGame } from '../shared/rules';
import type { GameState } from '../shared/types';

const seed = Number(process.argv[2] ?? 1);
const count = Number(process.argv[3] ?? 3);
const rng = makeRng(seed * 7919);
const rand = () => next(rng);

let state: GameState = createGame(
  Array.from({ length: count }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` })),
  seed,
);

const cardCount = (s: GameState) =>
  s.trainDeck.length +
  s.discard.length +
  s.market.filter((card) => card !== null).length +
  s.players.reduce((n, p) => n + p.hand.length, 0) +
  (s.tunnel ? s.tunnel.held.length + s.tunnel.revealed.length : 0);

let steps = 0;
while (state.phase !== 'finished') {
  if (cardCount(state) !== 110) throw new Error(`Card count drifted: ${cardCount(state)} cards in ${state.phase}.`);
  if (steps++ > 10000) throw new Error('The game did not finish.');
  const actor = state.phase === 'setup' ? state.players.find((p) => state.offers[p.id]) : state.players[state.active];
  const action = actor && randomAction(state, actor.id, rand);
  if (!actor || !action) throw new Error(`No move for the active player in ${state.phase}.`);
  const result = applyAction(state, actor.id, action);
  if (!result.ok) throw new Error(`${actor.id} ${JSON.stringify(action)}: ${result.error}`);
  state = result.state;
}

console.log(`Seed ${seed}, ${count} players: finished after ${state.turn} turns (${steps} actions).`);
for (const standing of state.standings) {
  const name = state.players.find((p) => p.id === standing.playerId)?.name;
  console.log(
    `${name}: ${standing.total} (routes ${standing.routePoints}, tickets ${standing.ticketPoints}, ` +
      `${standing.completedTickets}/${standing.totalTickets} done, stations ${standing.stationBonus}, express ${standing.expressBonus})` +
      `${state.winners.includes(standing.playerId) ? ' winner' : ''}`,
  );
}
