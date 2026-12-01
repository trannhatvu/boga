import { useEffect, useState } from 'react';
import type { RoomSummaryBase } from '@boga/game-core';
import { appUrl } from './appUrl';

/** The rooms this browser holds a seat in. Polls every few seconds; push over the socket if lobby churn ever matters. */
export function useLobbies<Summary extends RoomSummaryBase = RoomSummaryBase>(
  savedSeats: () => Record<string, string>,
): Summary[] {
  const [rooms, setRooms] = useState<Summary[]>([]);
  useEffect(() => {
    let live = true;
    const load = () =>
      fetch(appUrl('/api/rooms'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seats: savedSeats() }),
      })
        .then((r) => r.json())
        .then((body: { rooms: Summary[] }) => live && setRooms(body.rooms))
        .catch(() => {});
    void load();
    const timer = setInterval(load, 3000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [savedSeats]);
  return rooms;
}
