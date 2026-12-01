import { useState } from 'react';
import type { RoomSummaryBase } from '@boga/game-core';
import { useLobbies } from './useLobbies';

export type EntranceApi = {
  connected: boolean;
  error: string | null;
  createRoom: (name: string) => Promise<string | null>;
  joinRoom: (code: string, name: string) => Promise<string | null>;
  resume: (code: string) => Promise<string | null>;
};

export type EntranceStateOptions = {
  api: EntranceApi;
  savedSeats: () => Record<string, string>;
  maxUnfinishedRooms: number;
  roomCodeErrorText: string;
  translateError?: (message: string) => string;
};

export function useEntranceState<Summary extends RoomSummaryBase>({
  api,
  savedSeats,
  maxUnfinishedRooms,
  roomCodeErrorText,
  translateError = (message) => message,
}: EntranceStateOptions) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const mine = savedSeats();
  const lobbies = roomsForSavedSeats(useLobbies<Summary>(savedSeats), mine);
  const atRoomLimit = hasReachedUnfinishedRoomLimit(lobbies, maxUnfinishedRooms);

  async function run(action: () => Promise<string | null>) {
    setBusy(true);
    setProblem(await action());
    setBusy(false);
  }

  function createRoom() {
    if (!atRoomLimit) void run(() => api.createRoom(name));
  }

  function joinRoom() {
    if (atRoomLimit) return;
    const error = roomCodeError(code);
    if (error) {
      setProblem(roomCodeErrorText);
      return;
    }
    void run(() => api.joinRoom(code, name));
  }

  function resume(roomCode: string) {
    void run(() => api.resume(roomCode));
  }

  const rawError = problem ?? api.error;

  return {
    name,
    setName,
    code,
    setCode,
    busy,
    lobbies,
    atRoomLimit,
    errorText: rawError ? translateError(rawError) : null,
    createRoom,
    joinRoom,
    resume,
  };
}

export function roomsForSavedSeats<Summary extends RoomSummaryBase>(
  rooms: readonly Summary[],
  seats: Readonly<Record<string, string>>,
): Summary[] {
  return rooms.filter((room) => Object.prototype.hasOwnProperty.call(seats, room.code));
}

export function hasReachedUnfinishedRoomLimit(
  rooms: readonly RoomSummaryBase[],
  maximum: number,
): boolean {
  return rooms.filter((room) => !room.finished).length >= maximum;
}

export function roomCodeError(code: string): string | null {
  return code.trim().length < 4
    ? 'Enter the four-letter code from your host.'
    : null;
}
