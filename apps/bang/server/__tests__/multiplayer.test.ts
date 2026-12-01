import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { PlayerView } from '../../shared/redact';
import type { Action, PlayerId } from '../../shared/types';
import { start, stop } from '../index';
import { resetRooms } from '../rooms';

type Sync = {
  room: {
    code: string;
    hostId: PlayerId;
    started: boolean;
    paused: boolean;
    pausedPlayerIds: PlayerId[];
    players: { id: PlayerId; name: string; connected: boolean }[];
  };
  view: PlayerView | null;
  you: { id: PlayerId; name: string };
};

class Client {
  socket: Socket;
  sync: Sync | null = null;
  errors: string[] = [];
  code = '';
  token = '';
  id = '';
  seatReplaced = false;

  constructor(url: string) {
    this.socket = connect(url, { transports: ['websocket'], forceNew: true });
    this.socket.on('sync', (payload: Sync) => {
      this.sync = payload;
    });
    this.socket.on('error:message', (message: string) => this.errors.push(message));
    this.socket.on('seat:replaced', () => {
      this.seatReplaced = true;
    });
  }

  ready(): Promise<void> {
    return new Promise((resolve) => {
      if (this.socket.connected) return resolve();
      this.socket.once('connect', () => resolve());
    });
  }

  enter(event: string, payload: object): Promise<{ ok: boolean; error?: string }> {
    return new Promise((resolve) => {
      this.socket.emit(event, payload, (result: {
        ok: boolean;
        code?: string;
        token?: string;
        playerId?: string;
        error?: string;
      }) => {
        if (result.ok) {
          this.code = result.code!;
          this.token = result.token!;
          this.id = result.playerId!;
        }
        resolve(result);
      });
    });
  }

  create(name: string) {
    return this.enter('room:create', { name, seats: {} });
  }

  join(code: string, name: string) {
    return this.enter('room:join', { code, name, seats: {} });
  }

  rejoin(code: string, token: string) {
    return this.enter('room:rejoin', { code, token });
  }

  start() {
    this.socket.emit('game:start');
  }

  send(action: Action) {
    this.socket.emit('game:action', action);
  }

  resume() {
    this.socket.emit('game:resume');
  }

  end() {
    this.socket.emit('game:end');
  }

  until(predicate: (client: Client) => boolean, timeout = 2000): Promise<void> {
    return new Promise((resolve, reject) => {
      const deadline = Date.now() + timeout;
      const timer = setInterval(() => {
        if (predicate(this)) {
          clearInterval(timer);
          resolve();
        } else if (Date.now() > deadline) {
          clearInterval(timer);
          reject(new Error(JSON.stringify(this.sync)));
        }
      }, 10);
    });
  }

  close() {
    this.socket.close();
  }
}

let url = '';
const clients: Client[] = [];

async function client(): Promise<Client> {
  const value = new Client(url);
  clients.push(value);
  await value.ready();
  return value;
}

async function startedRoom(count = 4): Promise<Client[]> {
  const host = await client();
  expect((await host.create('Host')).ok).toBe(true);
  const all = [host];
  for (let index = 1; index < count; index++) {
    const guest = await client();
    expect((await guest.join(host.code, `Guest ${index}`)).ok).toBe(true);
    all.push(guest);
  }
  host.start();
  await Promise.all(all.map((entry) => entry.until((value) => value.sync?.room.started === true)));
  return all;
}

beforeAll(async () => {
  url = `http://localhost:${await start(0)}`;
});

afterAll(async () => {
  await stop();
});

beforeEach(() => {
  for (const value of clients.splice(0)) value.close();
  resetRooms();
});

describe('lobby and authority', () => {
  it('requires the host and four connected players', async () => {
    const host = await client();
    expect((await host.create('Ann')).ok).toBe(true);
    host.start();
    await host.until((value) => value.errors.length > 0);
    expect(host.errors.at(-1)).toMatch(/at least 4/);
  });

  it('redacts opponent hands, deck order and RNG state', async () => {
    const all = await startedRoom();
    const host = all[0];
    expect(host.sync?.view?.you).not.toBeNull();
    expect(host.sync?.view?.players.every((player) => !('hand' in player))).toBe(true);
    const payload = JSON.stringify(host.sync);
    expect(payload).not.toContain('rngState');
    expect(payload).not.toContain('"deck":');
  });

  it('rejects a character after the seat has already chosen', async () => {
    const all = await startedRoom();
    const first = all[1].sync?.view?.legal.chooseCharacter[0];
    if (!first) throw new Error('The guest has no offered character.');
    all[1].send({ type: 'chooseCharacter', character: first });
    await all[1].until((value) => value.sync?.view?.players.find((player) => player.id === all[1].id)?.character !== null);
    const chosen = all[1].sync?.view?.players.find((player) => player.id === all[1].id)?.character;
    if (!chosen) throw new Error('The guest did not receive a character choice.');
    all[1].send({ type: 'chooseCharacter', character: chosen });
    await all[1].until((value) => value.errors.length > 0);
    expect(all[1].errors.at(-1)).toBeTruthy();
  });

  it('pauses a required disconnected player and clears pause on reconnect', async () => {
    const all = await startedRoom();
    all[0].close();
    await all[1].until((value) => value.sync?.room.paused === true);
    expect(all[1].sync?.room.pausedPlayerIds).toContain('p1');

    const again = await client();
    expect((await again.rejoin(all[0].code, all[0].token)).ok).toBe(true);
    await again.until((value) => value.sync?.room.paused === false);
  });

  it('keeps the seat and view after rejoin and replaces the old socket', async () => {
    const all = await startedRoom();
    const hand = all[1].sync?.view?.you?.hand;
    const again = await client();
    expect((await again.rejoin(all[1].code, all[1].token)).ok).toBe(true);
    await again.until((value) => value.sync?.you?.id === 'p2');
    await all[1].until((value) => value.seatReplaced);
    expect(again.sync?.view?.you?.hand).toEqual(hand);
  });
});
