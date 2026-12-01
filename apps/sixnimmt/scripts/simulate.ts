// Plays a reproducible random game and checks that no card is lost or duplicated.
//   npm run simulate -- <seed> <players>
import { HAND_SIZE } from '../shared/cards';
import { applyAction, createGame, scoreOf } from '../shared/rules';
import type { Action, GameState } from '../shared/types';

const seed = Number(process.argv[2] ?? 1);
const count = Number(process.argv[3] ?? 4);
const rng = (() => {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
})();

let state: GameState = createGame(
  Array.from({ length: count }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` })),
  seed,
);

function step(playerId: string, action: Action): void {
  const result = applyAction(state, playerId, action);
  if (!result.ok) throw new Error(`${playerId} ${JSON.stringify(action)}: ${result.error}`);
  state = result.state;
}

function cardCount(s: GameState): number {
  return (
    s.rows.flat().length +
    s.players.reduce((n, p) => n + p.hand.length + p.pile.length, 0) +
    s.queue.length
  );
}

while (state.phase !== 'finished') {
  if (cardCount(state) !== count * HAND_SIZE + 4 && state.phase !== 'dealOver') throw new Error(`Card count drifted: ${cardCount(state)} cards in ${state.phase}.`);
  if (state.phase === 'dealOver') step('p1', { type: 'nextDeal' });
  else if (state.phase === 'pickRow') step(state.queue[0].playerId, { type: 'pickRow', row: Math.floor(rng() * 4) });
  else {
    const player = state.players.find((p) => p.chosen === null)!;
    step(player.id, { type: 'choose', card: player.hand[Math.floor(rng() * player.hand.length)] });
  }
}

console.log(`Seed ${seed}, ${count} players: finished after ${state.deal} deals.`);
for (const p of state.players) console.log(`${p.name}: ${scoreOf(p)}${state.winners.includes(p.id) ? ' (winner)' : ''}`);
