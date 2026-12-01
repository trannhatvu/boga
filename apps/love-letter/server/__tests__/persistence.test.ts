import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { GameState } from '../../shared/types';
import { STATE_VERSION } from '../../shared/types';
import { act, createRoom, enablePersistence, getRoom, joinRoom, resetRooms, saveRooms, startGame } from '../rooms';

let dir = '';
let file = '';

beforeEach(() => {
  resetRooms();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'love-letter-'));
  file = path.join(dir, 'rooms.json');
});

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
  resetRooms();
});

function startedRoom() {
  enablePersistence(file);
  const { room, seat } = createRoom('Ann', 's1');
  const joined = joinRoom(room.code, 'Bob', 's2');
  if (typeof joined === 'string') throw new Error(joined);
  expect(startGame(room, seat.playerId)).toBeNull();
  return { room, host: seat, guest: joined.seat };
}

type Saved = { state: GameState & Record<string, unknown> }[];

/** Saves a started game, lets `edit` change the JSON on disk, then loads it again. */
function reload(edit: (saved: Saved) => void): string {
  const { room } = startedRoom();
  saveRooms();
  const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as Saved;
  edit(saved);
  fs.writeFileSync(file, JSON.stringify(saved));
  resetRooms();
  enablePersistence(file);
  return room.code;
}

describe('persistence', () => {
  it('restores authoritative state and reconnect metadata without connected sockets', () => {
    const { room, host, guest } = startedRoom();
    const [first] = room.state!.players[0].hand;
    expect(act(room, host.playerId, { type: 'play', card: first, targetId: first === 'Handmaid' || first === 'Countess' || first === 'Princess' ? undefined : 'p2', guess: first === 'Guard' ? 'Priest' : undefined })).toBeNull();
    saveRooms();
    const original = room.state!.players[0].hand;

    resetRooms();
    enablePersistence(file);
    const restored = getRoom(room.code)!;
    expect(restored.seats.every((seat) => seat.socketId === null)).toBe(true);
    expect(restored.state?.players.every((player) => !player.connected)).toBe(true);
    expect(restored.state?.players[0].hand).toEqual(original);
    expect(restored.state?.version).toBe(STATE_VERSION);
    expect(restored.seats.find((seat) => seat.playerId === guest.playerId)?.token).toBe(guest.token);
  });

  it('rejects corrupt JSON', () => {
    startedRoom();
    saveRooms();
    fs.writeFileSync(file, '{broken');
    resetRooms();
    expect(() => enablePersistence(file)).toThrow(/not valid JSON/);
  });
});

describe('saved-state validation', () => {
  const broken: [string, (state: Saved[number]['state']) => void][] = [
    ['a card beyond its supply', (state) => state.deck.push('Guard')],
    ['a missing card', (state) => void state.deck.pop()],
    ['an eliminated player who still holds a card', (state) => void (state.players[1].eliminated = true)],
    ['the current player protected', (state) => void (state.players[0].protected = true)],
    ['a finished match with no player at the token target', (state) => {
      state.phase = 'finished';
      state.winners = ['p1'];
    }],
    ['a note about an unknown player', (state) => state.sightings.p1.push({ targetId: 'zz', card: 'Guard', turn: 1, stale: false })],
    ['discards that differ from the discard pile', (state) => state.players[0].discards.push('Guard')],
    ['an unknown future version', (state) => void (state.version = STATE_VERSION + 1)],
    ['a face-up pile of the wrong size', (state) => void (state.faceUpRemoved = ['Guard', 'Guard'])],
    ['an event naming an unknown player', (state) => state.events.push({ kind: 'roundStart', round: 1, turn: 1, starterId: 'zz' })],
    ['the current player holding one card', (state) => state.deck.push(state.players[0].hand.pop()!)],
  ];

  it.each(broken)('rejects %s', (_name, edit) => {
    expect(() => reload((saved) => edit(saved[0].state))).toThrow(/invalid structure/);
  });
});

describe('migration', () => {
  it('upgrades a version 0 save: adds the face-up pile, stale flags and the current player’s draw', () => {
    const code = reload((saved) => {
      const state = saved[0].state;
      // Rebuild what the first release wrote: no version, no face-up pile, hand not yet drawn.
      state.deck.push(...state.faceUpRemoved);
      state.faceUpRemoved = [];
      delete (state as Record<string, unknown>).version;
      const current = state.players.find((player) => player.id === state.currentPlayerId)!;
      state.deck.unshift(current.hand.pop()!);
      for (const notes of Object.values(state.sightings)) for (const note of notes) delete (note as Record<string, unknown>).stale;
      state.events = [];
    });
    const state = getRoom(code)!.state!;
    expect(state.version).toBe(STATE_VERSION);
    expect(state.faceUpRemoved).toEqual([]);
    expect(state.players.find((player) => player.id === state.currentPlayerId)!.hand).toHaveLength(2);
  });
});
