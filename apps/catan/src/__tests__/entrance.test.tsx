import { describe, expect, it } from 'vitest';
import { MAX_UNFINISHED_ROOMS_PER_USER } from '@boga/game-core';
import type { RoomSummary } from '../../server/rooms';
import { hasReachedUnfinishedRoomLimit, roomCodeError, roomsForSavedSeats } from '@boga/game-client';

function room(code: string, finished = false): RoomSummary {
  return {
    code,
    map: 'classic',
    players: 2,
    connected: 1,
    started: finished,
    paused: false,
    pausedPlayerIds: [],
    finished,
    ageMs: 0,
  };
}

describe('entrance room visibility', () => {
  it('uses the shared three-room unfinished limit', () => {
    expect(MAX_UNFINISHED_ROOMS_PER_USER).toBe(3);
  });

  it('shows only rooms with a saved seat, including finished games', () => {
    const rooms = [room('ABCD'), room('EFGH'), room('IJKL', true)];
    const seats = { ABCD: 'seat-token', IJKL: 'another-token' };

    expect(roomsForSavedSeats(rooms, seats).map(({ code }) => code)).toEqual(['ABCD', 'IJKL']);
  });

  it('counts unfinished rooms toward the limit but ignores finished ones', () => {
    const active = Array.from({ length: MAX_UNFINISHED_ROOMS_PER_USER }, (_, i) => room(`A${i}`));

    expect(hasReachedUnfinishedRoomLimit([...active, room('DONE', true)], MAX_UNFINISHED_ROOMS_PER_USER)).toBe(true);
    expect(hasReachedUnfinishedRoomLimit(active.slice(1), MAX_UNFINISHED_ROOMS_PER_USER)).toBe(false);
  });

  it('requires a four-letter room code', () => {
    expect(roomCodeError('ABC')).toBe('Enter the four-letter code from your host.');
    expect(roomCodeError('ABCD')).toBeNull();
  });
});
