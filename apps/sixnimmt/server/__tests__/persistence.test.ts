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
  isGameState,
  migrateRoomData,
  rejoinRoom,
  resetRooms,
  saveRooms,
  startGame,
} from '../rooms';
import { createGame } from '../../shared/rules';
import { STATE_VERSION } from '../../shared/types';

let dir = '';
let file = '';

beforeEach(() => {
  resetRooms();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sixnimmt-'));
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

describe('persistence', () => {
  it('loads an old unversioned save through migration', () => {
    enablePersistence(file);
    const { room } = startedRoom();
    saveRooms();

    const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as Array<{ state: Record<string, unknown> }>;
    delete saved[0].state.version;
    fs.writeFileSync(file, JSON.stringify(saved));

    resetRooms();
    enablePersistence(file);
    expect(getRoom(room.code)?.state?.version).toBe(STATE_VERSION);
  });

  it('rejects a save whose state version is from the future', () => {
    enablePersistence(file);
    startedRoom();
    saveRooms();

    const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as Array<{ state: Record<string, unknown> }>;
    saved[0].state.version = STATE_VERSION + 1;
    fs.writeFileSync(file, JSON.stringify(saved));

    resetRooms();
    expect(() => enablePersistence(file)).toThrow(/invalid structure/);
  });

  it('migrates an old state and rejects unknown or broken states', () => {
    const state = createGame([{ id: 'p1', name: 'Ann' }, { id: 'p2', name: 'Bob' }], 7);
    const old = structuredClone(state) as Record<string, unknown>;
    delete old.version;
    const migrated = migrateRoomData([{ code: 'ABCD', hostId: 'p1', seats: [], state: old, updatedAt: 1 }]);
    expect(Array.isArray(migrated)).toBe(true);
    const migratedRoom = (migrated as unknown[])[0];
    expect((migratedRoom as { state: { version: number } }).state.version).toBe(STATE_VERSION);

    const unknown = structuredClone(state) as Record<string, unknown>;
    unknown.version = STATE_VERSION + 1;
    expect(isGameState(unknown)).toBe(false);

    const duplicate = structuredClone(state);
    duplicate.rows[0].push(duplicate.rows[1][0]);
    expect(isGameState(duplicate)).toBe(false);

    const missingWinner = structuredClone(state);
    missingWinner.phase = 'finished';
    missingWinner.winners = ['p1'];
    expect(isGameState(missingWinner)).toBe(false);

    const badSeat = structuredClone(state);
    badSeat.players[1].seat = 0;
    expect(isGameState(badSeat)).toBe(false);

    const badPhase = structuredClone(state) as unknown as Record<string, unknown>;
    badPhase.phase = 'sleeping';
    expect(isGameState(badPhase)).toBe(false);

    const badCard = structuredClone(state);
    badCard.players[0].hand[0] = 105;
    expect(isGameState(badCard)).toBe(false);

    const badQueue = structuredClone(state);
    badQueue.queue = [{ playerId: 'missing', card: 1 }];
    expect(isGameState(badQueue)).toBe(false);

    const badEvent = structuredClone(state);
    badEvent.events = [{ kind: 'take', playerId: 'missing', card: 1, row: 0, taken: [1], bulls: 1, reason: 'low' }];
    expect(isGameState(badEvent)).toBe(false);

    const badHistory = structuredClone(state);
    badHistory.dealHistory = [{ missing: 1 }];
    expect(isGameState(badHistory)).toBe(false);

    const badHand = structuredClone(state);
    badHand.players[0].hand.push(105);
    expect(isGameState(badHand)).toBe(false);

    const badPile = structuredClone(state);
    badPile.players[0].pile.push(105);
    expect(isGameState(badPile)).toBe(false);

    const badChosen = structuredClone(state);
    badChosen.players[0].chosen = 105;
    expect(isGameState(badChosen)).toBe(false);

    const badRow = structuredClone(state);
    badRow.rows[0].push(105);
    expect(isGameState(badRow)).toBe(false);

    const badRevealed = structuredClone(state);
    badRevealed.revealed = [{ playerId: 'missing', card: 1 }];
    expect(isGameState(badRevealed)).toBe(false);

    const badTurn = structuredClone(state);
    badTurn.turn = 0;
    expect(isGameState(badTurn)).toBe(false);
  });

  it('restores rooms, hands and picks after a restart, with nobody connected', () => {
    const { room, host, guest } = startedRoom();
    const hand = room.state!.players[0].hand;
    expect(act(room, host.playerId, { type: 'choose', card: hand[0] })).toBeNull();
    saveRooms();

    resetRooms();
    enablePersistence(file);
    const restored = getRoom(room.code)!;
    expect(restored.seats.every((s) => s.socketId === null)).toBe(true);
    expect(restored.state?.players.every((p) => !p.connected)).toBe(true);
    expect(restored.state?.players[0].chosen).toBe(hand[0]);

    const back = rejoinRoom(room.code, guest.token, 's9');
    expect(typeof back).toBe('object');
    expect(restored.state?.players[1].connected).toBe(true);
  });

  it('starts empty when there is no save file', () => {
    enablePersistence(file);
    expect(getRoom('ABCD')).toBeUndefined();
  });

  it('refuses to start on corrupt or invalid saves', () => {
    const { room } = startedRoom();
    saveRooms();
    const original = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, '{not json');
    resetRooms();
    expect(() => enablePersistence(file)).toThrow(/not valid JSON/);

    const saved = JSON.parse(original);
    saved[0].state.rows = [[1], [2], [3]];
    fs.writeFileSync(file, JSON.stringify(saved));
    resetRooms();
    expect(() => enablePersistence(file)).toThrow(/invalid structure/);

    saved[0].state.rows = room.state!.rows;
    saved[0].state.players[0].hand = [999];
    fs.writeFileSync(file, JSON.stringify(saved));
    expect(() => enablePersistence(file)).toThrow(/invalid structure/);
  });
});
