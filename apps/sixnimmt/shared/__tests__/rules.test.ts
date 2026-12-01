import { describe, expect, it } from 'vitest';
import { DECK_SIZE, HAND_SIZE, bullsOf, makeDeck, sumBulls } from '../cards';
import { viewFor } from '../redact';
import { applyAction, applyEvent, createGame, legalMoves, scoreOf, targetRow } from '../rules';
import { LOSE_SCORE, ROW_COUNT, type Action, type GameState, type PlayerId } from '../types';

const ids = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }));

function play(state: GameState, playerId: PlayerId, action: Action): GameState {
  const result = applyAction(state, playerId, action);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

/** A game with hand-picked rows and hands, so each rule can be tested on its own. */
function rig(rows: number[][], hands: number[][]): GameState {
  const state = createGame(ids(hands.length), 1);
  state.rows = rows;
  state.players.forEach((p, i) => {
    p.hand = hands[i].slice().sort((a, b) => a - b);
  });
  return state;
}

function cardsInPlay(state: GameState): number[] {
  return [...state.rows.flat(), ...state.players.flatMap((p) => [...p.hand, ...p.pile, ...(p.chosen === null ? [] : [p.chosen])]), ...state.queue.map((q) => q.card)];
}

describe('cards', () => {
  it('assigns the official bull heads', () => {
    expect([bullsOf(55), bullsOf(11), bullsOf(77), bullsOf(10), bullsOf(30), bullsOf(5), bullsOf(35), bullsOf(1), bullsOf(104)]).toEqual([
      7, 5, 5, 3, 3, 2, 2, 1, 1,
    ]);
    expect(sumBulls(makeDeck())).toBe(171);
  });
});

describe('createGame', () => {
  it('deals ten distinct cards to each player and one card to each of four rows', () => {
    const state = createGame(ids(10), 7);
    const all = cardsInPlay(state);
    expect(new Set(all).size).toBe(all.length);
    expect(all).toHaveLength(DECK_SIZE);
    expect(state.players.every((p) => p.hand.length === HAND_SIZE)).toBe(true);
    expect(state.rows.map((row) => row.length)).toEqual([1, 1, 1, 1]);
  });

  it('is deterministic for a seed and sorts hands', () => {
    const a = createGame(ids(4), 42);
    expect(a).toEqual(createGame(ids(4), 42));
    expect(a.players[0].hand).toEqual([...a.players[0].hand].sort((x, y) => x - y));
  });

  it('rejects unsupported player counts', () => {
    expect(() => createGame(ids(1))).toThrow();
    expect(() => createGame(ids(11))).toThrow();
  });
});

describe('targetRow', () => {
  it('picks the row whose last card is the highest below the played card', () => {
    expect(targetRow([[10], [20], [30], [40]], 25)).toBe(1);
    expect(targetRow([[10], [20], [30], [40]], 99)).toBe(3);
    expect(targetRow([[10], [20], [30], [40]], 5)).toBe(-1);
  });
});

describe('choosing and resolving', () => {
  const rows = [[10], [20], [30], [40]];

  it('hides picks, lets a pick change, and resolves in ascending order once all have picked', () => {
    let state = rig(rows, [[11, 99], [21, 98], [31, 97]]);
    state = play(state, 'p1', { type: 'choose', card: 99 });
    state = play(state, 'p1', { type: 'choose', card: 11 });
    expect(state.players[0].chosen).toBe(11);
    state = play(state, 'p3', { type: 'choose', card: 31 });
    expect(state.phase).toBe('choosing');
    state = play(state, 'p2', { type: 'choose', card: 21 });

    expect(state.phase).toBe('choosing');
    expect(state.turn).toBe(2);
    expect(state.rows).toEqual([[10, 11], [20, 21], [30, 31], [40]]);
    expect(state.revealed.map((r) => r.card)).toEqual([11, 21, 31]);
    expect(state.players.every((p) => p.chosen === null && p.hand.length === 1)).toBe(true);
  });

  it('rejects cards outside the hand and picks outside the choosing phase', () => {
    const state = rig(rows, [[11, 99], [21, 98]]);
    expect(applyAction(state, 'p1', { type: 'choose', card: 21 }).ok).toBe(false);
    expect(applyAction(state, 'p1', { type: 'choose', card: 1.5 }).ok).toBe(false);
    expect(applyAction(state, 'nobody', { type: 'choose', card: 11 }).ok).toBe(false);
    expect(applyAction(state, 'p1', { type: 'pickRow', row: 0 }).ok).toBe(false);
    expect(applyAction(state, 'p1', { type: 'nextDeal' }).ok).toBe(false);
  });

  it('makes the player who plays the sixth card take the row and start a new one', () => {
    const full = [[10, 11, 12, 13, 14], [20], [30], [40]];
    let state = rig(full, [[15, 99], [50, 98]]);
    state = play(state, 'p1', { type: 'choose', card: 15 });
    state = play(state, 'p2', { type: 'choose', card: 50 });

    expect(state.rows[0]).toEqual([15]);
    expect(state.players[0].pile).toEqual([10, 11, 12, 13, 14]);
    expect(scoreOf(state.players[0])).toBe(sumBulls([10, 11, 12, 13, 14]));
    expect(state.events[0]).toMatchObject({ kind: 'take', playerId: 'p1', reason: 'sixth', row: 0, bulls: 11 });
  });

  it('waits for a row choice when a card is lower than every row, then finishes the turn', () => {
    const high = [[50, 51], [60], [70], [80]];
    let state = rig(high, [[5, 99], [55, 98], [90, 97]]);
    state = play(state, 'p1', { type: 'choose', card: 5 });
    state = play(state, 'p2', { type: 'choose', card: 55 });
    state = play(state, 'p3', { type: 'choose', card: 90 });

    expect(state.phase).toBe('pickRow');
    expect(legalMoves(state, 'p1').rows).toEqual([0, 1, 2, 3]);
    expect(legalMoves(state, 'p2').rows).toEqual([]);
    expect(applyAction(state, 'p2', { type: 'pickRow', row: 1 }).ok).toBe(false);
    expect(applyAction(state, 'p1', { type: 'pickRow', row: 9 }).ok).toBe(false);
    expect(applyAction(state, 'p1', { type: 'choose', card: 99 }).ok).toBe(false);

    state = play(state, 'p1', { type: 'pickRow', row: 1 });
    expect(state.phase).toBe('choosing');
    expect(state.players[0].pile).toEqual([60]);
    expect(state.rows).toEqual([[50, 51, 55], [5], [70], [80, 90]]);
    expect(state.events.map((e) => e.kind)).toEqual(['take', 'place', 'place']);
  });

  it('replays events to the final rows', () => {
    let state = rig([[10, 11, 12, 13, 14], [20], [30], [40]], [[15, 99], [21, 98]]);
    state = play(state, 'p1', { type: 'choose', card: 15 });
    state = play(state, 'p2', { type: 'choose', card: 21 });
    const replayed = state.events.reduce((rows, event) => applyEvent(rows, event), state.rowsBefore);
    expect(replayed).toEqual(state.rows);
  });
});

describe('deals and match end', () => {
  function finishDeal(state: GameState): GameState {
    let current = state;
    while (current.phase === 'choosing' || current.phase === 'pickRow') {
      if (current.phase === 'pickRow') {
        current = play(current, current.queue[0].playerId, { type: 'pickRow', row: 0 });
      } else {
        const player = current.players.find((p) => p.chosen === null)!;
        current = play(current, player.id, { type: 'choose', card: player.hand[0] });
      }
    }
    return current;
  }

  it('moves to dealOver, then banks the pile into the total and deals again', () => {
    let state = finishDeal(createGame(ids(2), 3));
    expect(['dealOver', 'finished']).toContain(state.phase);
    if (state.phase === 'finished') return;

    const pileBulls = state.players.map((p) => sumBulls(p.pile));
    expect(state.dealHistory).toHaveLength(1);
    state = play(state, 'p1', { type: 'nextDeal' });
    expect(state.deal).toBe(2);
    expect(state.turn).toBe(1);
    expect(state.players.map((p) => p.total)).toEqual(pileBulls);
    expect(state.players.every((p) => p.pile.length === 0 && p.hand.length === HAND_SIZE)).toBe(true);
    expect(new Set(cardsInPlay(state)).size).toBe(2 * HAND_SIZE + 4);
  });

  it('ends the match when someone reaches the limit and names the lowest score the winner', () => {
    let state = createGame(ids(3), 5);
    state.players[0].total = LOSE_SCORE;
    state.players[1].total = 10;
    state.players[2].total = 10;
    state = finishDeal(state);

    expect(state.phase).toBe('finished');
    const best = Math.min(...state.players.map(scoreOf));
    expect(state.winners).toEqual(state.players.filter((p) => scoreOf(p) === best).map((p) => p.id));
    expect(state.winners).not.toContain('p1');
    expect(applyAction(state, 'p2', { type: 'nextDeal' }).ok).toBe(false);
  });

  it('keeps every card accounted for through random games', () => {
    for (let seed = 1; seed <= 25; seed++) {
      let state = createGame(ids(2 + (seed % 9)), seed);
      let steps = 0;
      while (state.phase !== 'finished' && steps++ < 5000) {
        if (state.phase === 'dealOver') state = play(state, 'p1', { type: 'nextDeal' });
        else if (state.phase === 'pickRow') {
          const picker = state.queue[0].playerId;
          state = play(state, picker, { type: 'pickRow', row: steps % 4 });
        } else {
          const player = state.players.find((p) => p.chosen === null)!;
          state = play(state, player.id, { type: 'choose', card: player.hand[steps % player.hand.length] });
        }
        if (state.phase !== 'dealOver' && state.phase !== 'finished') {
          expect(new Set(cardsInPlay(state)).size).toBe(state.players.length * HAND_SIZE + 4);
        }
      }
      expect(state.phase).toBe('finished');
    }
  });
});

describe('viewFor', () => {
  it('shows a player only their own hand and pick', () => {
    let state = rig([[10], [20], [30], [40]], [[11, 99], [21, 98], [31, 97]]);
    state = play(state, 'p1', { type: 'choose', card: 11 });
    state = play(state, 'p2', { type: 'choose', card: 21 });

    const view = viewFor(state, 'p2');
    expect(view.you).toEqual({ id: 'p2', hand: [21, 98].sort((a, b) => a - b), chosen: 21 });
    expect(view.players.find((p) => p.id === 'p1')).toMatchObject({ handCount: 2, hasChosen: true });
    const json = JSON.stringify(view);
    for (const secret of ['"hand":[11', 'rngState', 'queue', '"chosen":11']) expect(json).not.toContain(secret);
    expect(JSON.stringify(viewFor(state, null).you)).toBe('null');
  });
});

describe('legal move symmetry', () => {
  it('matches applyAction for every candidate card, row, player and phase on seeded states', () => {
    for (const seed of [1, 42]) {
      for (const playerCount of [2, 10]) {
        let state = createGame(ids(playerCount), seed);
        let steps = 0;
        while (state.phase !== 'finished' && steps++ < 160) {
          for (const actor of [...state.players.map((player) => player.id), 'nobody']) {
            const listed = legalMoves(state, actor);
            const candidates: Action[] = [
              ...Array.from({ length: DECK_SIZE }, (_, i) => ({ type: 'choose' as const, card: i + 1 })),
              ...Array.from({ length: ROW_COUNT + 2 }, (_, row) => ({ type: 'pickRow' as const, row: row - 1 })),
              { type: 'nextDeal' as const },
            ];
            for (const action of candidates) {
              const result = applyAction(state, actor, action);
              const isListed =
                actor !== 'nobody' &&
                (action.type === 'choose'
                  ? listed.cards.includes(action.card)
                  : action.type === 'pickRow'
                    ? listed.rows.includes(action.row)
                    : listed.nextDeal);
              expect(result.ok, `seed=${seed} players=${playerCount} actor=${actor} action=${JSON.stringify(action)}`).toBe(isListed);
            }
          }

          if (state.phase === 'dealOver') {
            state = play(state, 'p1', { type: 'nextDeal' });
          } else if (state.phase === 'pickRow') {
            const picker = state.queue[0].playerId;
            state = play(state, picker, { type: 'pickRow', row: state.rows.length - 1 });
          } else {
            const player = state.players.find((candidate) => candidate.chosen === null)!;
            state = play(state, player.id, { type: 'choose', card: player.hand[0] });
          }
        }
      }
    }
  });
});
