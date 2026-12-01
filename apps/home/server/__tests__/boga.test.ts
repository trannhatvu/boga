import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { io as connect, type Socket } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createBogaServer } from '../index';

type Ack = { ok: boolean; code?: string; error?: string };

let site: Awaited<ReturnType<typeof createBogaServer>>;
let base: string;
let tmp: string;
const sockets: Socket[] = [];

function open(gameId: string): Promise<Socket> {
  const socket = connect(base, { path: `/${gameId}/socket.io`, transports: ['websocket'], forceNew: true });
  sockets.push(socket);
  return new Promise((resolve, reject) => {
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', reject);
  });
}

function ask(socket: Socket, event: string, payload: object): Promise<Ack> {
  return new Promise((resolve) => socket.emit(event, payload, resolve));
}

beforeAll(async () => {
  tmp = mkdtempSync(path.join(os.tmpdir(), 'boga-'));
  writeFileSync(path.join(tmp, 'index.html'), '<title>Boga</title>');
  site = await createBogaServer({ persist: false, homeDist: tmp });
  base = `http://localhost:${await site.start(0)}`;
});

afterAll(async () => {
  sockets.forEach((socket) => socket.close());
  await site.stop();
  rmSync(tmp, { recursive: true, force: true });
});

describe('the boga server', () => {
  it('serves every game found in the manifests next to the homepage', async () => {
    const health = (await (await fetch(`${base}/api/health`)).json()) as { games: string[] };
    expect(health.games).toEqual(expect.arrayContaining(['catan', 'rails', 'sixnimmt']));
    expect(await (await fetch(`${base}/`)).text()).toContain('Boga');
    for (const game of site.games) {
      const res = await fetch(`${base}/${game.id}/api/health`);
      expect(res.status, game.id).toBe(200);
    }
  });

  it('redirects a game prefix without its trailing slash', async () => {
    const res = await fetch(`${base}/rails`, { redirect: 'manual' });
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('/rails/');
    expect((await fetch(`${base}/rails/`, { redirect: 'manual' })).status).not.toBe(301);
  });

  it('keeps each game\'s rooms and sockets separate', async () => {
    const rails = await open('rails');
    const catan = await open('catan');
    const made = await ask(rails, 'room:create', { name: 'Ann', seats: {} });
    expect(made.ok).toBe(true);

    // The same code is unknown to the other game, because it has its own room store.
    const missing = await ask(catan, 'room:join', { code: made.code, name: 'Bob', seats: {} });
    expect(missing.ok).toBe(false);

    const joined = await ask(await open('rails'), 'room:join', { code: made.code, name: 'Bob', seats: {} });
    expect(joined.ok).toBe(true);
  });
});
