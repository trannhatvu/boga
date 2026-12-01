import { STATE_VERSION } from '../shared/types';

type DataRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is DataRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** One step per version: each function upgrades a state from version N to N + 1. */
const steps: Record<number, (state: DataRecord) => void> = {
  // 0 -> 1: the version field was introduced; nothing else changed.
  0: () => undefined,
  // 1 -> 2: a face-up removed pile, auto-draw, richer events and stale notes.
  1: (state) => {
    state.faceUpRemoved = [];
    if (Array.isArray(state.events)) {
      for (const event of state.events) {
        if (isRecord(event)) delete event.protected;
      }
    }
    if (isRecord(state.sightings)) {
      for (const notes of Object.values(state.sightings)) {
        if (Array.isArray(notes)) for (const note of notes) if (isRecord(note)) note.stale = false;
      }
    }
    // The current player now holds their drawn card from the start of the turn.
    const players = state.players;
    const deck = state.deck;
    if (state.phase === 'playing' && Array.isArray(players) && Array.isArray(deck)) {
      const current = players.find((player) => isRecord(player) && player.id === state.currentPlayerId);
      if (isRecord(current) && Array.isArray(current.hand) && current.hand.length === 1 && deck.length > 0) {
        current.hand.push(deck.shift());
      }
    }
  },
};

/** Upgrades every saved room's game state to the current version. Unknown future versions are left for the validator to reject. */
export function migrateRoomData(saved: unknown): unknown {
  if (!Array.isArray(saved)) return saved;
  for (const room of saved) {
    if (!isRecord(room) || !isRecord(room.state)) continue;
    const state = room.state;
    let version = typeof state.version === 'number' ? state.version : 0;
    while (version < STATE_VERSION && steps[version]) {
      steps[version](state);
      version += 1;
      state.version = version;
    }
  }
  return saved;
}
