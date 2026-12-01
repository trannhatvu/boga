import { nextInt, type Rng } from '@boga/game-core';

export { makeRng, next, nextInt, shuffle, type Rng } from '@boga/game-core';

/** One die. */
export function rollDie(rng: Rng): number {
  return nextInt(rng, 6) + 1;
}
