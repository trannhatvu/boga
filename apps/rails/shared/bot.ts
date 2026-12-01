import { legalMoves } from './rules';
import type { Action, GameState, PlayerId, TrainColor } from './types';

const pick = <T>(items: readonly T[], rand: () => number): T => items[Math.floor(rand() * items.length)];

/**
 * A random legal move for a player, or null when they have nothing to do. Used by the
 * simulator and the tests to play whole games; it is not a strategy.
 */
export function randomAction(state: GameState, playerId: PlayerId, rand: () => number): Action | null {
  const legal = legalMoves(state, playerId);

  if (legal.keepTickets) {
    const { ids, minKeep } = legal.keepTickets;
    const count = minKeep + Math.floor(rand() * (ids.length - minKeep + 1));
    const shuffled = [...ids].sort(() => rand() - 0.5);
    return { type: 'keepTickets', ids: shuffled.slice(0, count) };
  }

  if (legal.tunnel) {
    if (legal.tunnel.canPay && rand() < 0.7) return { type: 'tunnel', pay: true };
    return { type: 'tunnel', pay: false };
  }

  const choices: Action[] = [];
  const claims = Object.entries(legal.claims);
  if (claims.length > 0) {
    const [routeId, options] = pick(claims, rand);
    const colors = Object.keys(options) as TrainColor[];
    const color = pick(colors, rand);
    const { minLocomotives, maxLocomotives } = options[color]!;
    const locomotives = minLocomotives + Math.floor(rand() * (maxLocomotives - minLocomotives + 1));
    // Claims are weighted up so games finish in a sensible number of turns.
    for (let i = 0; i < 4; i++) choices.push({ type: 'claim', routeId, color, locomotives });
  }
  if (legal.draw.deck) choices.push({ type: 'drawCard', from: 'deck' });
  for (const index of legal.draw.market) choices.push({ type: 'drawCard', from: index });
  if (legal.drawTickets && rand() < 0.3) choices.push({ type: 'drawTickets' });
  if (legal.stations.cities.length > 0 && rand() < 0.15) {
    const color = pick(Object.keys(legal.stations.pay) as TrainColor[], rand);
    const { minLocomotives } = legal.stations.pay[color]!;
    choices.push({ type: 'station', city: pick(legal.stations.cities, rand), color, locomotives: minLocomotives });
  }
  if (choices.length > 0) return pick(choices, rand);
  return legal.pass ? { type: 'pass' } : null;
}
