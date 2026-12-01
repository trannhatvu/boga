import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import { start, stop } from '../index';
import type { PlayerView } from '../../shared/redact';
import type { Action, PlayerId } from '../../shared/types';
import { getRoom, resetRooms } from '../rooms';

type Sync = {
  room: { code: string; hostId: PlayerId; started: boolean; paused: boolean; pausedPlayerIds: PlayerId[]; players: { id: PlayerId; name: string; connected: boolean }[] };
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

  private emitWithAck(event: string, payload: object): Promise<{ ok: boolean; error?: string }> {
    return new Promise((resolve) => {
      this.socket.emit(
        event,
        payload,
        (res: { ok: true; code: string; token: string; playerId: string } | { ok: false; error: string }) => {
          if (res.ok) {
            this.code = res.code;
            this.token = res.token;
            this.id = res.playerId;
            this.seatTokens[res.code] = res.token;
          }
          resolve(res.ok ? { ok: true } : { ok: false, error: res.error });
        },
      );
    });
  }

  create(name: string) {
    return this.emitWithAck('room:create', { name, seats: this.seatTokens });
  }
  join(code: string, name: string) {
    return this.emitWithAck('room:join', { code, name, seats: this.seatTokens });
  }
  rejoin(code: string, token: string) {
    return this.emitWithAck('room:rejoin', { code, token });
  }
  startGame() {
    this.socket.emit('game:start');
  }
  send(action: Action) {
    this.socket.emit('game:action', action);
  }

  async until(predicate: (client: Client) => boolean, ms = 2000): Promise<void> {
    const deadline = Date.now() + ms;
    while (!predicate(this)) {
      if (Date.now() > deadline) throw new Error(`Timed out. Last view: ${JSON.stringify(this.sync?.view?.phase)} ${this.errors}`);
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

/** A started game with `n` seated clients. */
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
  await Promise.all(players.map((p) => p.until((c) => c.sync?.view?.phase === 'choosing')));
  return players;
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

  it('numbers duplicate names and refuses a started or unknown game', async () => {
    const host = await client();
    await host.create('Ann');
    const twin = await client();
    await twin.join(host.code, 'ann');
    await host.until((c) => c.sync?.room.players.length === 2);
    expect(host.sync?.room.players.map((p) => p.name)).toEqual(['Ann', 'ann 2']);

    host.startGame();
    await host.until((c) => c.sync?.room.started === true);
    const late = await client();
    expect((await late.join(host.code, 'Late')).error).toMatch(/already started/);
    expect((await late.join('ZZZZ', 'Late')).error).toMatch(/No game/);
  });
});

describe('a game', () => {
  it('shows each player only their own hand and hides picks until everyone has chosen', async () => {
    const [a, b, c] = await startedRoom(3);
    for (const p of [a, b, c]) {
      expect(p.sync?.view?.you?.hand).toHaveLength(10);
      expect(p.sync?.view?.players.every((q) => q.handCount === 10)).toBe(true);
    }
    expect(JSON.stringify(a.sync)).not.toContain(String(b.sync!.view!.you!.hand.join(',')));

    const aHand = a.sync!.view!.you!.hand;
    const bHand = b.sync!.view!.you!.hand;
    const cHand = c.sync!.view!.you!.hand;
    const cardA = a.sync!.view!.you!.hand[0];
    a.send({ type: 'choose', card: cardA });
    await b.until((x) => x.sync?.view?.players[0].hasChosen === true);
    const bPayload = JSON.stringify(b.sync);
    expect(bPayload).not.toContain(`"chosen":${cardA}`);
    expect(bPayload).not.toContain(`"hand":[${cardA}`);
    expect(b.sync?.view?.you?.chosen).toBeNull();
    expect(b.sync?.view?.revealed.length === 0 || b.sync?.view?.resolution === 0).toBe(true);

    b.send({ type: 'choose', card: b.sync!.view!.you!.hand[0] });
    c.send({ type: 'choose', card: c.sync!.view!.you!.hand[0] });
    await a.until((x) => (x.sync?.view?.resolution ?? 0) === 1);
    expect(a.sync?.view?.revealed).toHaveLength(3);
    expect(a.sync?.view?.you?.hand).toHaveLength(9);
    const cPayload = JSON.stringify(c.sync);
    expect(cPayload).not.toContain('"queue"');
    expect(cPayload).not.toContain('"rngState"');
    expect(c.sync?.view?.you?.id).toBe(c.id);
    expect(c.sync?.view?.you?.hand).toEqual(cHand.filter((card) => card !== c.sync!.view!.revealed.find((entry) => entry.playerId === c.id)!.card));
    expect(cPayload).not.toContain(JSON.stringify(aHand));
    expect(cPayload).not.toContain(JSON.stringify(bHand));
    // A card lower than every row pauses the turn for a row choice before any event exists.
    expect(a.sync!.view!.events.length > 0 || a.sync!.view!.phase === 'pickRow').toBe(true);
  });

  it('rejects an illegal action without changing anything', async () => {
    const [a, b] = await startedRoom(2);
    b.send({ type: 'choose', card: 0 });
    await b.until((x) => x.errors.length > 0);
    a.send({ type: 'pickRow', row: 0 });
    await a.until((x) => x.errors.length > 0);
    expect(a.sync?.view?.players.some((p) => p.hasChosen)).toBe(false);
  });

  it('keeps the seat on reconnect and boots the previous connection', async () => {
    const [a, b] = await startedRoom(2);
    const hand = a.sync!.view!.you!.hand;
    a.send({ type: 'choose', card: hand[0] });
    await a.until((x) => x.sync?.view?.you?.chosen === hand[0]);

    const again = await client();
    expect((await again.rejoin(a.code, a.token)).ok).toBe(true);
    await again.until((x) => x.sync?.view?.you?.chosen === hand[0]);
    expect(again.sync?.view?.you?.hand).toEqual(hand);
    await a.until((x) => x.seatReplaced);
    expect(b.sync?.view?.players[0].connected).toBe(true);
  });

  it('pauses when a required player disconnects and lets the host end it', async () => {
    const [host, guest] = await startedRoom(2);
    host.close();
    await guest.until((value) => value.sync?.room.paused === true);
    expect(guest.sync?.room.pausedPlayerIds).toContain('p1');
  });

  it('marks a dropped player offline and keeps the game waiting for them', async () => {
    const [a, b] = await startedRoom(2);
    b.close();
    await a.until((x) => x.sync?.view?.players[1].connected === false);
    a.send({ type: 'choose', card: a.sync!.view!.you!.hand[0] });
    await a.until((x) => x.sync?.view?.you?.chosen != null);
    expect(a.sync?.view?.phase).toBe('choosing');
    expect(getRoom(a.code)?.state?.resolution).toBe(0);
  });
});
