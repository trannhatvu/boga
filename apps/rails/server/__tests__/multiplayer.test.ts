import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { EnterAck } from '@boga/game-core';
import { start, stop } from '../index';
import type { PlayerView } from '../../shared/redact';
import type { Action, PlayerId } from '../../shared/types';
import { getRoom, resetRooms } from '../rooms';

type Sync = {
  room: { code: string; hostId: PlayerId; started: boolean; players: { id: PlayerId; name: string; connected: boolean }[] };
  view: PlayerView | null;
  you: { id: PlayerId; name: string };
};

/** A test client that mirrors what the browser does over the wire. */
class Client {
  socket: Socket;
  sync: Sync | null = null;
  errors: string[] = [];
  seatReplaced = false;
  code = '';
  token = '';
  id: PlayerId = '';
  seatTokens: Record<string, string> = {};

  constructor(url: string) {
    this.socket = connect(url, { transports: ['websocket'], forceNew: true });
    this.socket.on('sync', (payload: Sync) => (this.sync = payload));
    this.socket.on('error:message', (message: string) => this.errors.push(message));
    this.socket.on('seat:replaced', () => (this.seatReplaced = true));
  }

  ready(): Promise<void> {
    return new Promise((resolve) => {
      if (this.socket.connected) return resolve();
      this.socket.once('connect', () => resolve());
    });
  }

  private enter(event: string, payload: object): Promise<{ ok: boolean; error?: string }> {
    return new Promise((resolve) => {
      this.socket.emit(event, payload, (res: EnterAck) => {
        if (res.ok) {
          this.code = res.code;
          this.token = res.token;
          this.id = res.playerId;
          this.seatTokens[res.code] = res.token;
        }
        resolve(res.ok ? { ok: true } : { ok: false, error: res.error });
      });
    });
  }

  create(name: string) {
    return this.enter('room:create', { name, seats: this.seatTokens });
  }
  join(code: string, name: string) {
    return this.enter('room:join', { code, name, seats: this.seatTokens });
  }
  rejoin(code: string, token: string) {
    return this.enter('room:rejoin', { code, token });
  }
  startGame() {
    this.socket.emit('game:start');
  }
  send(action: Action) {
    this.socket.emit('game:action', action);
  }

  get view(): PlayerView {
    return this.sync!.view!;
  }

  async until(predicate: (client: Client) => boolean, ms = 2000): Promise<void> {
    const deadline = Date.now() + ms;
    while (!predicate(this)) {
      if (Date.now() > deadline) throw new Error(`Timed out. Phase: ${this.sync?.view?.phase} Errors: ${this.errors}`);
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
  const c = new Client(url);
  clients.push(c);
  await c.ready();
  return c;
}

/** A started game with `n` seated clients, still in the ticket setup. */
async function startedRoom(n: number): Promise<Client[]> {
  const players: Client[] = [];
  const host = await client();
  expect((await host.create('Host')).ok).toBe(true);
  players.push(host);
  for (let i = 1; i < n; i++) {
    const guest = await client();
    expect((await guest.join(host.code, `Guest ${i}`)).ok).toBe(true);
    players.push(guest);
  }
  host.startGame();
  await Promise.all(players.map((p) => p.until((c) => c.sync?.view?.phase === 'setup')));
  return players;
}

/** Everyone keeps all their starting tickets. */
async function pastSetup(players: Client[]): Promise<void> {
  for (const p of players) p.send({ type: 'keepTickets', ids: p.view.you!.offer!.ids });
  await Promise.all(players.map((p) => p.until((c) => c.view.phase === 'turn')));
}

beforeAll(async () => {
  url = `http://localhost:${await start(0)}`;
});

afterAll(async () => {
  await stop();
});

beforeEach(() => {
  for (const c of clients.splice(0)) c.close();
  resetRooms();
});

describe('lobby', () => {
  it('lets players join by code, and only the host start with enough players', async () => {
    const host = await client();
    await host.create('Ann');
    host.startGame();
    await host.until((c) => c.errors.length > 0);
    expect(host.errors[0]).toMatch(/at least 2/);

    const guest = await client();
    await guest.join(host.code, 'Bob');
    guest.startGame();
    await guest.until((c) => c.errors.length > 0);
    expect(guest.errors[0]).toMatch(/Only the host/);
    await host.until((c) => c.sync?.room.players.length === 2);
    expect(host.sync?.room.started).toBe(false);
  });

  it('holds up to five players and refuses a sixth', async () => {
    const players = await startedRoom(5).catch(() => null);
    expect(players).not.toBeNull();
    const host = players![0];
    const late = await client();
    expect((await late.join(host.code, 'Late')).error).toMatch(/already started/);

    const lobby = await client();
    await lobby.create('A');
    for (let i = 0; i < 4; i++) expect((await (await client()).join(lobby.code, `P${i}`)).ok).toBe(true);
    expect((await (await client()).join(lobby.code, 'Extra')).error).toMatch(/full/);
  });
});

describe('a game', () => {
  it('shows each player only their own hand, tickets and offer', async () => {
    const [a, b, c] = await startedRoom(3);
    for (const p of [a, b, c]) {
      expect(p.view.you!.hand).toHaveLength(4);
      expect(p.view.you!.offer!.ids).toHaveLength(4);
      expect(p.view.players.every((other) => other.handCount === 4)).toBe(true);
      expect(p.view.market).toHaveLength(5);
    }
    const seen = JSON.stringify(a.sync);
    for (const secret of ['trainDeck"', 'rngState', 'ticketDeck"', 'discard"']) expect(seen).not.toContain(secret);
    for (const id of [...b.view.you!.offer!.ids, ...c.view.you!.offer!.ids]) expect(seen).not.toContain(id);
    expect(a.view.players.every((p) => !('hand' in p) && !('tickets' in p))).toBe(true);
    expect(a.view.choosing.sort()).toEqual(['p1', 'p2', 'p3']);
  });

  it('starts the turns once everyone has chosen tickets, and keeps hands private while playing', async () => {
    const players = await startedRoom(2);
    const [a, b] = players;
    a.send({ type: 'keepTickets', ids: a.view.you!.offer!.ids.slice(0, 2) });
    await b.until((c) => c.view.choosing.length === 1);
    expect(b.view.phase).toBe('setup');
    b.send({ type: 'keepTickets', ids: b.view.you!.offer!.ids });
    await Promise.all(players.map((p) => p.until((c) => c.view.phase === 'turn')));
    expect(a.view.you!.tickets).toHaveLength(2);
    expect(b.view.players.find((p) => p.id === a.id)!.ticketCount).toBe(2);

    const [mover, other] = a.view.active === a.id ? [a, b] : [b, a];
    other.send({ type: 'drawCard', from: 'deck' });
    await other.until((c) => c.errors.length > 0);
    expect(other.errors[0]).toMatch(/not your turn/);

    const before = other.view.players.find((p) => p.id === mover.id)!.handCount;
    mover.send({ type: 'drawCard', from: 'deck' });
    await other.until((c) => c.view.players.find((p) => p.id === mover.id)!.handCount === before + 1);
    expect(other.view.phase).toBe('drawSecond');
    // The other player learns that a card was drawn from the deck, but not which one.
    expect(other.view.log.at(-1)).toEqual({ kind: 'drawDeck', playerId: mover.id });
    expect(mover.view.you!.hand).toHaveLength(5);
  });

  it('rejects an illegal action without changing anything', async () => {
    const players = await startedRoom(2);
    await pastSetup(players);
    const mover = players.find((p) => p.view.active === p.id)!;
    mover.send({ type: 'claim', routeId: 'brest-paris-1', color: 'black', locomotives: 0 });
    mover.send({ type: 'claim', routeId: 'nowhere', color: 'black', locomotives: 0 });
    await mover.until((c) => c.errors.length >= 1);
    expect(mover.view.phase).toBe('turn');
    expect(mover.view.log.every((entry) => entry.kind !== 'claim')).toBe(true);
  });

  it('keeps the seat, hand and pick on reconnect and boots the previous connection', async () => {
    const players = await startedRoom(2);
    await pastSetup(players);
    const [a] = players;
    const hand = a.view.you!.hand;
    const again = await client();
    expect((await again.rejoin(a.code, a.token)).ok).toBe(true);
    await again.until((c) => c.sync?.view?.you?.id === a.id);
    expect(again.view.you!.hand).toEqual(hand);
    await a.until((c) => c.seatReplaced);
  });

  it('marks a dropped player offline and keeps the game waiting for them', async () => {
    const players = await startedRoom(2);
    await pastSetup(players);
    const [a, b] = players;
    b.close();
    await a.until((c) => c.view.players.find((p) => p.id === b.id)!.connected === false);
    expect(getRoom(a.code)?.state?.players.find((p) => p.id === b.id)?.connected).toBe(false);
    expect(a.view.phase).toBe('turn');
  });
});
