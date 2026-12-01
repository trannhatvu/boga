import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { EnterAck, PlayerId, RoomViewBase, SyncPayload } from '@boga/game-core';
import { appUrl } from './appUrl';
import type { SeatStorage } from './seatStorage';

export type GameApi<View, Action, Room extends RoomViewBase = RoomViewBase> = {
  connected: boolean;
  room: Room | null;
  view: View | null;
  me: PlayerId | null;
  error: string | null;
  dismissError: () => void;
  createRoom: (name: string) => Promise<string | null>;
  joinRoom: (code: string, name: string) => Promise<string | null>;
  resume: (code: string) => Promise<string | null>;
  startGame: () => void;
  send: (action: Action) => void;
  /** Sends a game-specific socket event, such as picking a map in the lobby. */
  emit: (event: string, ...args: unknown[]) => void;
  leave: () => void;
};

/**
 * The browser end of the seat protocol: connect, enter or resume a room, keep the latest
 * `sync`, and reclaim the seat after a refresh or a dropped connection.
 */
export function useGameConnection<View, Action, Room extends RoomViewBase = RoomViewBase>(
  storage: SeatStorage,
): GameApi<View, Action, Room> {
  const { loadSession, saveSession, savedSeats, saveSeat } = storage;
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<Room | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [me, setMe] = useState<PlayerId | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const socket = io({ path: appUrl('/socket.io') });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      // Reclaim the seat after a refresh or a dropped connection.
      const session = loadSession();
      if (!session) return;
      socket.emit('room:rejoin', session, (res: EnterAck) => {
        if (res.ok) {
          setMe(res.playerId);
          return;
        }
        // The seat is gone — the game was swept or the seat given up. Drop back to the
        // entrance rather than leaving a screen up that no longer exists anywhere.
        saveSession(null);
        saveSeat(session.code, null);
        setRoom(null);
        setView(null);
        setMe(null);
        setError(res.error ?? 'That game is no longer available.');
      });
    });

    socket.on('seat:replaced', () => {
      saveSession(null);
      setRoom(null);
      setView(null);
      setMe(null);
      setError('This seat is now active in another connection.');
      socket.disconnect();
    });
    socket.on('game:ended', () => {
      saveSession(null);
      setRoom(null);
      setView(null);
      setMe(null);
      setError(null);
    });

    socket.on('disconnect', () => setConnected(false));
    socket.on('sync', (payload: SyncPayload<View, Room>) => {
      setRoom(payload.room);
      setView(payload.view);
      setMe(payload.you.id);
    });
    socket.on('error:message', (message: string) => setError(message));

    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, [loadSession, saveSession, saveSeat]);

  const enter = useCallback(
    (event: 'room:create' | 'room:join' | 'room:rejoin', payload: object): Promise<string | null> => {
      return new Promise((resolve) => {
        const socket = socketRef.current;
        if (!socket) return resolve('Not connected yet.');
        socket.emit(event, payload, (res: EnterAck) => {
          if (!res.ok) return resolve(res.error);
          saveSession({ code: res.code, token: res.token });
          saveSeat(res.code, res.token);
          setMe(res.playerId);
          resolve(null);
        });
      });
    },
    [saveSession, saveSeat],
  );

  return {
    connected,
    room,
    view,
    me,
    error,
    dismissError: useCallback(() => setError(null), []),
    createRoom: useCallback((name: string) => enter('room:create', { name, seats: savedSeats() }), [enter, savedSeats]),
    joinRoom: useCallback(
      (code: string, name: string) => enter('room:join', { code, name, seats: savedSeats() }),
      [enter, savedSeats],
    ),
    resume: useCallback(
      async (code: string) => {
        const error = await enter('room:rejoin', { code, token: savedSeats()[code] });
        if (error) saveSeat(code, null);
        return error;
      },
      [enter, saveSeat, savedSeats],
    ),
    startGame: useCallback(() => socketRef.current?.emit('game:start'), []),
    send: useCallback((action: Action) => socketRef.current?.emit('game:action', action), []),
    emit: useCallback((event: string, ...args: unknown[]) => socketRef.current?.emit(event, ...args), []),
    // A lobby seat is given up; a game seat is kept on the server and in the saved seats,
    // so the menu can offer to resume it.
    leave: useCallback(() => {
      socketRef.current?.emit('room:leave');
      const session = loadSession();
      if (session && !room?.started) saveSeat(session.code, null);
      saveSession(null);
      setRoom(null);
      setView(null);
      setMe(null);
    }, [room?.started, loadSession, saveSession, saveSeat]),
  };
}
