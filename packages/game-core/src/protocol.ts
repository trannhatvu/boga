export type PlayerId = string;

/** Maximum unfinished rooms a browser seat account may keep across every game. */
export const MAX_UNFINISHED_ROOMS_PER_USER = 3;

/** The result of applying one player action to a game state. */
export type ApplyResult<State> = { ok: true; state: State } | { ok: false; error: string };

/** What every lobby and in-game screen needs to know about a room. Games may add fields. */
export type RoomViewBase = {
  code: string;
  hostId: PlayerId;
  started: boolean;
  paused: boolean;
  pausedPlayerIds: PlayerId[];
  players: { id: PlayerId; name: string; connected: boolean }[];
};

/** A read-only summary of one room, without player names or seat tokens. Games may add fields. */
export type RoomSummaryBase = {
  code: string;
  players: number;
  connected: number;
  started: boolean;
  paused: boolean;
  pausedPlayerIds: PlayerId[];
  finished: boolean;
  ageMs: number;
};

/** The reply to `room:create`, `room:join` and `room:rejoin`. */
export type EnterAck =
  | { ok: true; code: string; token: string; playerId: PlayerId; persisted: boolean }
  | { ok: false; error: string };

/** What the server pushes to a seat after every change. */
export type SyncPayload<View, Room extends RoomViewBase = RoomViewBase> = {
  room: Room;
  view: View | null;
  you: { id: PlayerId; name: string };
};

export function unfinishedRoomLimitMessage(max: number): string {
  return `You can have at most ${max} unfinished rooms. Finish one before creating or joining another.`;
}
