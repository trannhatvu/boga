import { HAND_SIZE, makeDeck, sumBulls, type Card } from './cards';
import { makeRng, shuffle } from '@boga/game-core';
import {
  LOSE_SCORE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  ROW_COUNT,
  ROW_LIMIT,
  STATE_VERSION,
  type Action,
  type GameState,
  type LegalMoves,
  type Player,
  type PlayerId,
  type ResolveEvent,
} from './types';

export type ApplyResult = { ok: true; state: GameState } | { ok: false; error: string };

/** Total bull heads a player holds: finished deals plus the current pile. */
export function scoreOf(player: Pick<Player, 'total' | 'pile'>): number {
  return player.total + sumBulls(player.pile);
}

/** Index of the row a card extends: the one whose last card is the highest below it, or -1. */
export function targetRow(rows: readonly (readonly Card[])[], card: Card): number {
  let target = -1;
  let best = 0;
  rows.forEach((row, i) => {
    const last = row[row.length - 1];
    if (last < card && last > best) {
      best = last;
      target = i;
    }
  });
  return target;
}

/** Applies one resolution event to the rows. Used by the engine and by clients replaying it. */
export function applyEvent(rows: readonly (readonly Card[])[], event: ResolveEvent): Card[][] {
  const next = rows.map((row) => row.slice());
  next[event.row] = event.kind === 'place' ? [...next[event.row], event.card] : [event.card];
  return next;
}

function clone(state: GameState): GameState {
  return structuredClone(state);
}

function dealCards(state: GameState): void {
  const rng = makeRng(state.rngState);
  const deck = shuffle(rng, makeDeck());
  state.rngState = rng.seed;
  const count = state.players.length;
  state.players.forEach((player, index) => {
    player.hand = deck.slice(index * HAND_SIZE, (index + 1) * HAND_SIZE).sort((a, b) => a - b);
    player.chosen = null;
    player.pile = [];
  });
  const start = count * HAND_SIZE;
  state.rows = deck.slice(start, start + ROW_COUNT).map((card) => [card]);
  state.turn = 1;
  state.phase = 'choosing';
  state.queue = [];
  state.revealed = [];
  state.rowsBefore = [];
  state.events = [];
}

export function createGame(players: { id: PlayerId; name: string }[], seed?: number): GameState {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new Error(`A game needs ${MIN_PLAYERS}-${MAX_PLAYERS} players.`);
  }
  const state: GameState = {
    version: STATE_VERSION,
    phase: 'choosing',
    players: players.map((p, seat) => ({
      id: p.id,
      name: p.name,
      seat,
      connected: true,
      hand: [],
      chosen: null,
      pile: [],
      total: 0,
    })),
    rows: [],
    deal: 1,
    turn: 1,
    resolution: 0,
    rngState: makeRng(seed).seed,
    queue: [],
    revealed: [],
    rowsBefore: [],
    events: [],
    dealHistory: [],
    winners: [],
  };
  dealCards(state);
  return state;
}

function playerOf(state: GameState, id: PlayerId): Player | undefined {
  return state.players.find((p) => p.id === id);
}

/** The player who must take a row, when the game is waiting for that. */
export function pickingPlayer(state: GameState): PlayerId | null {
  return state.phase === 'pickRow' ? (state.queue[0]?.playerId ?? null) : null;
}

export function legalMoves(state: GameState, playerId: PlayerId): LegalMoves {
  const player = playerOf(state, playerId);
  if (!player) return { cards: [], rows: [], nextDeal: false };
  return {
    cards: state.phase === 'choosing' ? player.hand.slice() : [],
    rows: pickingPlayer(state) === playerId ? state.rows.map((_, i) => i) : [],
    nextDeal: state.phase === 'dealOver',
  };
}

function startResolution(state: GameState): void {
  const played = state.players.map((p) => ({ playerId: p.id, card: p.chosen as Card })).sort((a, b) => a.card - b.card);
  for (const player of state.players) {
    player.hand = player.hand.filter((card) => card !== player.chosen);
    player.chosen = null;
  }
  state.resolution += 1;
  state.rowsBefore = state.rows.map((row) => row.slice());
  state.events = [];
  state.revealed = played;
  state.queue = played.slice();
}

function takeRow(state: GameState, playerId: PlayerId, card: Card, row: number, reason: 'sixth' | 'low'): void {
  const taken = state.rows[row];
  const player = playerOf(state, playerId) as Player;
  player.pile.push(...taken);
  state.rows[row] = [card];
  state.events.push({ kind: 'take', playerId, card, row, taken, bulls: sumBulls(taken), reason });
}

function endDeal(state: GameState): void {
  state.dealHistory.push(Object.fromEntries(state.players.map((p) => [p.id, sumBulls(p.pile)])));
  if (state.players.some((p) => scoreOf(p) >= LOSE_SCORE)) {
    const best = Math.min(...state.players.map(scoreOf));
    state.winners = state.players.filter((p) => scoreOf(p) === best).map((p) => p.id);
    state.phase = 'finished';
  } else {
    state.phase = 'dealOver';
  }
}

/** Places queued cards in ascending order until the queue empties or a row choice is needed. */
function resolveQueue(state: GameState): void {
  while (state.queue.length > 0) {
    const { playerId, card } = state.queue[0];
    const row = targetRow(state.rows, card);
    if (row === -1) {
      state.phase = 'pickRow';
      return;
    }
    if (state.rows[row].length >= ROW_LIMIT) {
      takeRow(state, playerId, card, row, 'sixth');
    } else {
      state.rows[row].push(card);
      state.events.push({ kind: 'place', playerId, card, row });
    }
    state.queue.shift();
  }

  if (state.turn >= HAND_SIZE) {
    endDeal(state);
  } else {
    state.turn += 1;
    state.phase = 'choosing';
  }
}

function nextDeal(state: GameState): void {
  for (const player of state.players) player.total += sumBulls(player.pile);
  state.deal += 1;
  dealCards(state);
}

export function applyAction(state: GameState, playerId: PlayerId, action: Action): ApplyResult {
  if (state.phase === 'finished') return { ok: false, error: 'The match is over.' };
  const player = playerOf(state, playerId);
  if (!player) return { ok: false, error: 'You are not in this game.' };

  const next = clone(state);
  const me = playerOf(next, playerId) as Player;

  switch (action.type) {
    case 'choose': {
      if (next.phase !== 'choosing') return { ok: false, error: 'Wait for the current turn to finish.' };
      if (!Number.isInteger(action.card) || !me.hand.includes(action.card)) {
        return { ok: false, error: 'That card is not in your hand.' };
      }
      me.chosen = action.card;
      if (next.players.every((p) => p.chosen !== null)) {
        startResolution(next);
        resolveQueue(next);
      }
      return { ok: true, state: next };
    }
    case 'pickRow': {
      if (next.phase !== 'pickRow') return { ok: false, error: 'No row needs to be taken.' };
      if (pickingPlayer(next) !== playerId) return { ok: false, error: 'Another player is choosing a row.' };
      if (!Number.isInteger(action.row) || action.row < 0 || action.row >= next.rows.length) {
        return { ok: false, error: 'That row does not exist.' };
      }
      const { card } = next.queue[0];
      takeRow(next, playerId, card, action.row, 'low');
      next.queue.shift();
      next.phase = 'choosing';
      resolveQueue(next);
      return { ok: true, state: next };
    }
    case 'nextDeal': {
      if (next.phase !== 'dealOver') return { ok: false, error: 'The deal is not over yet.' };
      nextDeal(next);
      return { ok: true, state: next };
    }
    default:
      return { ok: false, error: 'Unknown action.' };
  }
}
