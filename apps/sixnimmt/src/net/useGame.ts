import { createSeatStorage, useGameConnection, type GameApi as ConnectionApi } from '@boga/game-client';
import type { PlayerView } from '../../shared/redact';
import type { Action } from '../../shared/types';

/** Seats are namespaced per game, so games on one domain never read each other's. */
const storage = createSeatStorage('sixnimmt');

export const savedSeats = storage.savedSeats;

export type GameApi = ConnectionApi<PlayerView, Action>;

export function useGame(): GameApi {
  return useGameConnection<PlayerView, Action>(storage);
}
