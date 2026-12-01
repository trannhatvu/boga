import { useCallback } from 'react';
import { createSeatStorage, useGameConnection, type GameApi as ConnectionApi } from '@boga/game-client';
import type { RoomViewBase } from '@boga/game-core';
import type { PlayerView } from '../../shared/redact';
import type { MapId } from '../../shared/scenario';
import type { Action } from '../../shared/types';

export type RoomView = RoomViewBase & { map: MapId };

/** Seats are namespaced per game, so games on one domain never read each other's. */
const storage = createSeatStorage('catan');

export const savedSeats = storage.savedSeats;

export type GameApi = ConnectionApi<PlayerView, Action, RoomView> & {
  setMap: (map: MapId) => void;
};

export function useGame(): GameApi {
  const api = useGameConnection<PlayerView, Action, RoomView>(storage);
  const { emit } = api;
  return { ...api, setMap: useCallback((map: MapId) => emit('room:map', map), [emit]) };
}
