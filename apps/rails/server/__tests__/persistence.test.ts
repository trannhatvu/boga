import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  act,
  createRoom,
  enablePersistence,
  getRoom,
  joinRoom,
  rejoinRoom,
  resetRooms,
  saveRooms,
  startGame,
} from '../rooms';
import { STATE_VERSION } from '../../shared/types';
import { isGameState, migrateRoomData } from '../rooms';

let dir = '';
let file = '';

beforeEach(() => {
  resetRooms();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rails-'));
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
  const state = room.state!;
  for (const p of state.players) expect(act(room, p.id, { type: 'keepTickets', ids: state.offers[p.id]?.ids ?? [] })).toBeNull();
  return { room, host: seat, guest: joined.seat };
}

describe('persistence', () => {
  it('loads an old unversioned save through migration', () => {
    const { room } = startedRoom();
    saveRooms();
    const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as Array<{ state: Record<string, unknown> }>;
    delete saved[0].state.version;
    fs.writeFileSync(file, JSON.stringify(saved));

    resetRooms();
    enablePersistence(file);
    expect(getRoom(room.code)?.state?.version).toBe(STATE_VERSION);
  });

  it('rejects a future-version save', () => {
    startedRoom();
    saveRooms();
    const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as Array<{ state: Record<string, unknown> }>;
    saved[0].state.version = STATE_VERSION + 1;
    fs.writeFileSync(file, JSON.stringify(saved));

    resetRooms();
    expect(() => enablePersistence(file)).toThrow(/invalid structure/);
  });

  it('migrates unversioned saves and rejects future versions', () => {
    const state = {
      phase: 'setup',
      players: [],
    };
    const old = [{ code: 'ABCD', hostId: 'p1', seats: [], state, updatedAt: 1 }];
    const migrated = migrateRoomData(old);
    expect((migrated as Array<{ state: { version: number } }>)[0].state.version).toBe(STATE_VERSION);

    expect(isGameState({ ...state, version: STATE_VERSION + 1 })).toBe(false);
  });

  it('restores rooms, hands, tickets and the turn after a restart, with nobody connected', () => {
    const { room, guest } = startedRoom();
    const moverId = room.state!.players[room.state!.active].id;
    expect(act(room, moverId, { type: 'drawCard', from: 'deck' })).toBeNull();
    // Actions replace the state with a copy, so read the hand from the new one.
    const hand = room.state!.players[room.state!.active].hand.slice();
    saveRooms();

    resetRooms();
    enablePersistence(file);
    const restored = getRoom(room.code)!;
    expect(restored.seats.every((s) => s.socketId === null)).toBe(true);
    expect(restored.state?.players.every((p) => !p.connected)).toBe(true);
    expect(restored.state?.players[restored.state.active].hand).toEqual(hand);
    expect(restored.state?.phase).toBe('drawSecond');

    expect(typeof rejoinRoom(room.code, guest.token, 's9')).toBe('object');
    expect(restored.state?.players.find((p) => p.id === guest.playerId)?.connected).toBe(true);
  });

  it('starts empty when there is no save file', () => {
    enablePersistence(file);
    expect(getRoom('ABCD')).toBeUndefined();
  });

  it('refuses to start on corrupt saves', () => {
    fs.writeFileSync(file, '{not json');
    expect(() => enablePersistence(file)).toThrow(/not valid JSON/);
  });

  it('refuses saves with a changed card, a lost wagon, an unknown route or a duplicated ticket', () => {
    const { room } = startedRoom();
    saveRooms();
    const valid = fs.readFileSync(file, 'utf8');

    const damages: [string, (state: any) => void][] = [
      ['a card went missing', (state) => state.trainDeck.pop()],
      ['a card appeared twice', (state) => state.players[0].hand.push(state.players[1].hand[0])],
      ['wagons do not match the routes', (state) => (state.players[0].wagons = 40)],
      ['an unknown route is owned', (state) => (state.routeOwners['nowhere-1'] = state.players[0].id)],
      ['a ticket is held twice', (state) => state.players[1].tickets.push(state.players[0].tickets[0])],
      ['the market has the wrong size', (state) => state.market.pop()],
      ['the phase is not known', (state) => (state.phase = 'sleeping')],
      ['a tunnel phase has no tunnel', (state) => (state.phase = 'tunnel')],
    ];
    for (const [name, change] of damages) {
      const saved = JSON.parse(valid);
      change(saved[0].state);
      fs.writeFileSync(file, JSON.stringify(saved));
      resetRooms();
      expect(() => enablePersistence(file), name).toThrow(/invalid structure/);
    }

    // The untouched save still loads.
    fs.writeFileSync(file, valid);
    resetRooms();
    enablePersistence(file);
    expect(getRoom(room.code)).toBeDefined();
  });
});
