import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { PlayerView } from '../../shared/redact';
import type { Action, PlayerId } from '../../shared/types';
import { start, stop } from '../index';
import { getRoom, resetRooms } from '../rooms';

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
  syncs: Sync[] = [];
  errors: string[] = [];
  seatReplaced = false;
  code = '';
  token = '';
  id = '';

  constructor(url: string) {
    this.socket = connect(url, { transports: ['websocket'], forceNew: true });
    this.socket.on('sync', (payload: Sync) => {
      this.sync = payload;
      this.syncs.push(payload);
    });
    this.socket.on('error:message', (message: string) => this.errors.push(message));
    this.socket.on('seat:replaced', () => (this.seatReplaced = true));
    this.socket.on('game:ended', () => {
      this.sync = null;
    });
  }

  ready(): Promise<void> {
    return new Promise((resolve) => {
      if (this.socket.connected) return resolve();
      this.socket.once('connect', () => resolve());
    });
  }

  private enter(event: string, payload: object): Promise<{ ok: boolean; error?: string }> {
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

  resume() {
    this.socket.emit('game:resume');
  }

  end() {
    this.socket.emit('game:end');
  }

  send(action: Action) {
    this.socket.emit('game:action', action);
  }

  async until(predicate: (client: Client) => boolean, timeout = 2000): Promise<void> {
    const deadline = Date.now() + timeout;
    while (!predicate(this)) {
      if (Date.now() > deadline) {
        throw new Error(`Timed out: ${JSON.stringify(this.sync)} ${this.errors.join('; ')}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  close() {
    this.socket.close();
  }
}

let url = '';
const clients: Client[] = [];

async function client(): Promise<Client> {
  const result = new Client(url);
  clients.push(result);
  await result.ready();
  return result;
}

async function startedRoom(count = 2): Promise<Client[]> {
  const host = await client();
  expect((await host.create('Host')).ok).toBe(true);
  const all = [host];
  for (let i = 1; i < count; i++) {
    const guest = await client();
    expect((await guest.join(host.code, `Guest ${i}`)).ok).toBe(true);
    all.push(guest);
  }
  host.start();
  await Promise.all(all.map((entry) => entry.until((value) => value.sync?.view?.phase === 'playing')));
  return all;
}

/** The first legal move for whoever's turn it is, as the interface would send it. */
function firstMove(entry: Client): Action {
  const legal = entry.sync!.view!.legal;
  const card = legal.cards[0];
  const option = legal.targets.find((candidate) => candidate.card === card);
  return {
    type: 'play',
    card,
    targetId: option?.playerIds[0],
    guess: card === 'Guard' && option ? 'Princess' : undefined,
  };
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

describe('lobby and seats', () => {
  it('requires the host and two connected players to start', async () => {
    const host = await client();
    await host.create('Ann');
    host.start();
    await host.until((value) => value.errors.length > 0);
    expect(host.errors[0]).toMatch(/at least 2/);

    const guest = await client();
    await guest.join(host.code, 'Bob');
    guest.start();
    await guest.until((value) => value.errors.length > 0);
    expect(guest.errors[0]).toMatch(/Only the host/);
  });
});

describe('authoritative game', () => {
  it('sends each socket only its own hand and never sends deck order or PRNG state', async () => {
    const [host, guest] = (await startedRoom()) as [Client, Client];
    // The starting player has already drawn their card for the turn.
    expect(host.sync?.view?.you?.hand).toHaveLength(2);
    expect(guest.sync?.view?.you?.hand).toHaveLength(1);
    expect(host.sync?.view?.players.every((player) => !('hand' in player))).toBe(true);
    const payload = JSON.stringify(host.sync);
    expect(payload).not.toContain('rngState');
    expect(payload).not.toContain('"deck":');
    expect(payload).not.toContain('"setAside":');
  });

  it('enforces the current socket and rejects out-of-turn actions', async () => {
    const [host, guest] = (await startedRoom()) as [Client, Client];
    guest.send({ type: 'play', card: 'Guard', targetId: 'p1', guess: 'Priest' });
    await guest.until((value) => value.errors.length > 0);
    expect(guest.errors.at(-1)).toMatch(/not your turn/);
    expect(guest.sync?.view?.you?.hand).toHaveLength(1);

    host.send(firstMove(host));
    await guest.until((value) =>
      value.sync?.view?.phase === 'roundOver' || value.sync?.view?.currentPlayerId === 'p2',
    );
    expect(guest.sync?.view?.phase).not.toBe('finished');
  });

  it('pauses a required disconnected player and lets only the host end or wait', async () => {
    const [host, guest] = (await startedRoom()) as [Client, Client];
    host.close();
    await guest.until((value) => value.sync?.room.paused === true);
    expect(guest.sync?.room.pausedPlayerIds).toContain('p1');

    const again = await client();
    expect((await again.rejoin(guest.code, host.token)).ok).toBe(true);

    again.end();
    await again.until((value) => value.sync === null);
  });

  it('keeps the seat and hand after reconnect and boots its old socket', async () => {
    const [host, guest] = (await startedRoom()) as [Client, Client];
    const hand = host.sync!.view!.you!.hand;
    const again = await client();
    expect((await again.rejoin(host.code, host.token)).ok).toBe(true);
    await again.until((value) => value.sync?.view?.you?.hand.length === 2);
    expect(again.sync?.view?.you?.hand).toEqual(hand);
    await host.until((value) => value.seatReplaced);
    expect(guest.sync?.view?.players[0].connected).toBe(true);
  });
});

describe('private reveals', () => {
  async function threePlayers() {
    const room = await startedRoom(3);
    const state = getRoom(room[0].code)!.state!;
    return { room, state };
  }

  it('shows a Priest reveal only to the player who played it', async () => {
    const { room: [a, b, c], state } = await threePlayers();
    state.players[0].hand = ['Priest', 'Guard'];
    state.players[1].hand = ['Princess'];
    state.players[2].hand = ['Baron'];
    a.send({ type: 'play', card: 'Priest', targetId: 'p2' });
    await Promise.all([a, b, c].map((entry) => entry.until((value) => value.sync?.view?.currentPlayerId === 'p2')));

    expect(a.sync?.view?.sightings).toMatchObject([{ targetId: 'p2', card: 'Princess' }]);
    for (const outsider of [b, c]) {
      expect(outsider.sync?.view?.sightings).toEqual([]);
      // `legal.guesses` names every card, so look for a card in a value position instead.
      expect(JSON.stringify(outsider.syncs.at(-1))).not.toContain('"card":"Princess"');
    }
  });

  it('shares a Baron comparison with the two players only', async () => {
    const { room: [a, b, c], state } = await threePlayers();
    state.players[0].hand = ['Baron', 'Priest'];
    state.players[1].hand = ['Priest'];
    state.players[2].hand = ['Countess'];
    a.send({ type: 'play', card: 'Baron', targetId: 'p2' });
    await Promise.all([a, b, c].map((entry) => entry.until((value) => value.sync?.view?.currentPlayerId === 'p2')));

    expect(a.sync?.view?.sightings).toHaveLength(1);
    expect(b.sync?.view?.sightings).toHaveLength(1);
    expect(c.sync?.view?.sightings).toEqual([]);
    expect(JSON.stringify(c.syncs.at(-1))).not.toContain('"card":"Priest"');
    expect(c.syncs.filter((entry) => entry.view).every((entry) => entry.view!.sightings.length === 0)).toBe(true);
  });

  it('hands the next round to a connected player when seat 0 is offline', async () => {
    const { room: [a, b, c], state } = await threePlayers();
    state.players[0].hand = ['Guard', 'Priest'];
    state.players[1].hand = ['Princess'];
    state.players[2].hand = ['Countess'];
    state.players[2].eliminated = true;
    state.discard.push(state.players[2].hand.pop()!);
    state.players[2].discards.push('Countess');
    a.send({ type: 'play', card: 'Guard', targetId: 'p2', guess: 'Princess' });
    await b.until((value) => value.sync?.view?.phase === 'roundOver');
    a.close();
    await b.until((value) => value.sync?.view?.players[0].connected === false);
    expect(b.sync?.view?.legal.nextRound).toBe(true);
    b.send({ type: 'nextRound' });
    await b.until((value) => value.sync?.view?.round === 2);
    expect(c.sync?.view?.round).toBe(2);
  });
});
