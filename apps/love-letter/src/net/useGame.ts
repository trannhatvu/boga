import { createSeatStorage, useGameConnection, type GameApi as ConnectionApi } from '@boga/game-client';
import type { PlayerView } from '../../shared/redact';
import type { Action } from '../../shared/types';

const storage = createSeatStorage('love-letter');

export const savedSeats = storage.savedSeats;
export type GameApi = ConnectionApi<PlayerView, Action>;

export function useGame(): GameApi {
  return useGameConnection<PlayerView, Action>(storage);
}
