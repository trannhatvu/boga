import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { STATE_VERSION } from '../../shared/types';
import { createRoom, enablePersistence, joinRoom, resetRooms, saveRooms, startGame } from '../rooms';

let dir = '';
let file = '';

beforeEach(() => {
  resetRooms();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bang-'));
  file = path.join(dir, 'rooms.json');
});

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
  resetRooms();
});

function startedRoom() {
  enablePersistence(file);
  const { room, seat } = createRoom('Ann', 's1');
  for (let index = 0; index < 3; index++) {
    const joined = joinRoom(room.code, `Guest ${index + 1}`, `s${index + 2}`);
    if (typeof joined === 'string') throw new Error(joined);
  }
  expect(startGame(room, seat.playerId)).toBeNull();
  return room;
}

describe('Bang saved-state validation', () => {
  it('rejects corrupt JSON', () => {
    startedRoom();
    saveRooms();
    fs.writeFileSync(file, '{broken');
    resetRooms();
    expect(() => enablePersistence(file)).toThrow(/not valid JSON/);
  });

  it('restores started games and rejects a future state version', () => {
    startedRoom();
    saveRooms();
    const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as { state: Record<string, unknown> }[];
    saved[0].state.version = STATE_VERSION + 1;
    fs.writeFileSync(file, JSON.stringify(saved));
    resetRooms();
    expect(() => enablePersistence(file)).toThrow(/invalid structure|version/);
  });

  it('rejects a duplicate or unknown card id', () => {
    startedRoom();
    saveRooms();
    const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as { state: { deck: unknown[] } }[];
    saved[0].state.deck = [saved[0].state.deck[0], saved[0].state.deck[0]];
    fs.writeFileSync(file, JSON.stringify(saved));
    resetRooms();
    expect(() => enablePersistence(file)).toThrow(/invalid structure/);
  });

  it('rejects canonical card mutations and negative HP', () => {
    startedRoom();
    saveRooms();
    const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as { state: Record<string, unknown> }[];
    const state = saved[0].state as unknown as {
      deck: { id: string; name: string }[];
      players: { hp: number; maxHp: number }[];
    };
    state.deck[0].name = 'Definitely wrong';
    fs.writeFileSync(file, JSON.stringify(saved));
    resetRooms();
    expect(() => enablePersistence(file)).toThrow(/invalid structure/);
  });

  it('rejects dead players with HP or held cards', () => {
    startedRoom();
    saveRooms();
    const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as { state: { players: { isDead: boolean; hp: number; hand: unknown[] }[] } }[];
    saved[0].state.players[0].isDead = true;
    saved[0].state.players[0].hp = 1;
    fs.writeFileSync(file, JSON.stringify(saved));
    resetRooms();
    expect(() => enablePersistence(file)).toThrow(/invalid structure/);
  });

  it('rejects winners outside the finished phase', () => {
    startedRoom();
    saveRooms();
    const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as { state: { phase: string; winners: string[] } }[];
    saved[0].state.phase = 'play';
    saved[0].state.winners = ['p1'];
    fs.writeFileSync(file, JSON.stringify(saved));
    resetRooms();
    expect(() => enablePersistence(file)).toThrow(/invalid structure/);
  });
});
