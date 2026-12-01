import { makeRng, next } from '@boga/game-core';
import { describe, expect, it } from 'vitest';
import { randomAction } from '../bot';
import { evaluateTickets, longestPath, ROUTE_BY_ID } from '../graph';
import { CITIES, ROUTES, TICKETS } from '../maps/europe';
import { applyAction, buildTrainDeck, createGame, legalMoves, routePoints, stationCost } from '../rules';
import type { Action, CardColor, GameState, PlayerId } from '../types';

const ids = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }));
const cards = (color: CardColor, count: number): CardColor[] => Array.from({ length: count }, () => color);

function play(state: GameState, playerId: PlayerId, action: Action): GameState {
  const result = applyAction(state, playerId, action);
  if (!result.ok) throw new Error(`${playerId} ${JSON.stringify(action)}: ${result.error}`);
  return result.state;
}

function failure(state: GameState, playerId: PlayerId, action: Action): string {
  const result = applyAction(state, playerId, action);
  if (result.ok) throw new Error(`Expected ${JSON.stringify(action)} to fail.`);
  return result.error;
}

/** A game past the setup, where p1 is to move. Everyone kept all their starting tickets. */
function begin(players = 3, seed = 1): GameState {
  let state = createGame(ids(players), seed);
  for (const p of state.players) state = play(state, p.id, { type: 'keepTickets', ids: state.offers[p.id].ids });
  state.active = 0;
  return state;
}

function cardsInGame(state: GameState): number {
  return (
    state.trainDeck.length +
    state.discard.length +
    state.market.filter((card) => card !== null).length +
    state.players.reduce((total, p) => total + p.hand.length, 0) +
    (state.tunnel ? state.tunnel.held.length + state.tunnel.revealed.length : 0)
  );
}

describe('setup', () => {
  it('deals 4 cards, 5 face-up cards and 4 offered tickets to each player', () => {
    for (let n = 2; n <= 5; n++) {
      const state = createGame(ids(n), n);
      expect(state.phase).toBe('setup');
      expect(state.players.every((p) => p.hand.length === 4 && p.wagons === 45 && p.stations === 3)).toBe(true);
      expect(state.market.every((card) => card !== null)).toBe(true);
      expect(cardsInGame(state)).toBe(110);
      for (const p of state.players) {
        const offered = state.offers[p.id].ids.map((id) => TICKETS.find((t) => t.id === id)!);
        expect(offered.filter((t) => t.long)).toHaveLength(1);
        expect(offered).toHaveLength(4);
        expect(state.offers[p.id].minKeep).toBe(2);
      }
      const dealt = Object.values(state.offers).flatMap((offer) => offer.ids);
      expect(new Set([...dealt, ...state.ticketDeck]).size).toBe(dealt.length + state.ticketDeck.length);
    }
  });

  it('is deterministic for a seed', () => {
    expect(createGame(ids(4), 99)).toEqual(createGame(ids(4), 99));
    expect(createGame(ids(4), 99)).not.toEqual(createGame(ids(4), 100));
  });

  it('rejects unsupported player counts', () => {
    expect(() => createGame(ids(1))).toThrow();
    expect(() => createGame(ids(6))).toThrow();
  });

  it('starts the game once everyone has kept at least two tickets', () => {
    let state = createGame(ids(2), 3);
    expect(failure(state, 'p1', { type: 'drawCard', from: 'deck' })).toMatch(/starting tickets/);
    const offer = state.offers.p1.ids;
    expect(failure(state, 'p1', { type: 'keepTickets', ids: [offer[0]] })).toMatch(/at least 2/);
    expect(failure(state, 'p1', { type: 'keepTickets', ids: ['nope', offer[0]] })).toMatch(/not offered/);
    state = play(state, 'p1', { type: 'keepTickets', ids: offer.slice(1) });
    expect(state.phase).toBe('setup');
    expect(state.players[0].tickets).toEqual(offer.slice(1));
    expect(failure(state, 'p1', { type: 'keepTickets', ids: offer })).toMatch(/no tickets/);
    state = play(state, 'p2', { type: 'keepTickets', ids: state.offers.p2.ids.slice(0, 2) });
    expect(state.phase).toBe('turn');
    // Rejected starting tickets leave the game rather than going back under the deck.
    expect(state.ticketDeck).not.toContain(offer[0]);
  });
});

describe('drawing cards', () => {
  it('takes two cards: deck then deck, or deck then face-up', () => {
    let state = begin();
    state = play(state, 'p1', { type: 'drawCard', from: 'deck' });
    expect(state.phase).toBe('drawSecond');
    expect(state.players[0].hand).toHaveLength(5);
    state = play(state, 'p1', { type: 'drawCard', from: 0 });
    expect(state.phase).toBe('turn');
    expect(state.active).toBe(1);
    expect(state.players[0].hand).toHaveLength(6);
    expect(cardsInGame(state)).toBe(110);
  });

  it('refills the market after a face-up card is taken', () => {
    let state = begin();
    state.market = ['red', 'blue', 'green', 'yellow', 'black'];
    state.trainDeck = [...cards('white', 5), 'orange'];
    state = play(state, 'p1', { type: 'drawCard', from: 2 });
    expect(state.players[0].hand).toContain('green');
    expect(state.market).toEqual(['red', 'blue', 'orange', 'yellow', 'black']);
  });

  it('counts a face-up locomotive as the whole draw, but not as a second card', () => {
    let state = begin();
    state.market = ['locomotive', 'red', 'blue', 'green', 'yellow'];
    state.trainDeck = [...cards('white', 10)];
    const afterLoco = play(state, 'p1', { type: 'drawCard', from: 0 });
    expect(afterLoco.active).toBe(1);

    let second = play(state, 'p1', { type: 'drawCard', from: 1 });
    expect(second.phase).toBe('drawSecond');
    second.market[0] = 'locomotive';
    expect(failure(second, 'p1', { type: 'drawCard', from: 0 })).toMatch(/second card/);
    expect(legalMoves(second, 'p1').draw.market).not.toContain(0);
    // A locomotive from the deck is an ordinary card.
    second.trainDeck = ['locomotive'];
    second = play(second, 'p1', { type: 'drawCard', from: 'deck' });
    expect(second.active).toBe(1);
  });

  it('clears the market when three face-up cards are locomotives', () => {
    let state = begin();
    state.market = ['locomotive', 'locomotive', 'red', 'blue', 'green'];
    // The refill brings a third locomotive: red is taken and the deck gives a locomotive.
    state.trainDeck = [...cards('white', 5), 'black', 'pink', 'orange', 'yellow', 'locomotive'];
    const total = cardsInGame(state);
    state = play(state, 'p1', { type: 'drawCard', from: 2 });
    expect(state.log).toContainEqual({ kind: 'marketReset' });
    expect(state.market.filter((card) => card === 'locomotive').length).toBeLessThan(3);
    expect(cardsInGame(state)).toBe(total);
  });

  it('reshuffles the discard pile when the deck runs out, and stops when nothing is left', () => {
    let state = begin();
    state.trainDeck = [];
    state.discard = ['red', 'red', 'blue'];
    state = play(state, 'p1', { type: 'drawCard', from: 'deck' });
    expect(state.trainDeck).toHaveLength(2);
    expect(state.discard).toHaveLength(0);

    const empty = begin();
    empty.trainDeck = [];
    empty.discard = [];
    expect(legalMoves(empty, 'p1').draw.deck).toBe(false);
    expect(failure(empty, 'p1', { type: 'drawCard', from: 'deck' })).toMatch(/empty/);
  });

  it('ends the turn after one card when no second card can be taken', () => {
    const state = begin();
    state.market = ['locomotive', null, null, null, null];
    state.trainDeck = ['red'];
    const after = play(state, 'p1', { type: 'drawCard', from: 'deck' });
    expect(after.active).toBe(1);
  });

  it('only lets the active player act', () => {
    const state = begin();
    expect(failure(state, 'p2', { type: 'drawCard', from: 'deck' })).toMatch(/not your turn/);
  });
});

describe('claiming routes', () => {
  it('pays with cards of the route color, scores and uses wagons', () => {
    let state = begin();
    state.players[0].hand = [...cards('black', 3), 'red'];
    state = play(state, 'p1', { type: 'claim', routeId: 'brest-paris-1', color: 'black', locomotives: 0 });
    expect(state.routeOwners['brest-paris-1']).toBe('p1');
    expect(state.players[0].wagons).toBe(42);
    expect(state.players[0].points).toBe(routePoints(3));
    expect(state.players[0].hand).toEqual(['red']);
    expect(state.discard).toEqual(cards('black', 3));
    expect(state.active).toBe(1);
    expect(failure(state, 'p2', { type: 'claim', routeId: 'brest-paris-1', color: 'black', locomotives: 0 })).toMatch(/already taken/);
  });

  it('scores each route length as in the rules', () => {
    expect([1, 2, 3, 4, 6, 8].map(routePoints)).toEqual([1, 2, 4, 7, 15, 21]);
  });

  it('lets a gray route be paid in any one color, and locomotives replace cards', () => {
    let state = begin();
    state.players[0].hand = [...cards('green', 2), 'locomotive', 'red'];
    expect(failure(state, 'p1', { type: 'claim', routeId: 'marseille-paris-1', color: 'green', locomotives: 1 })).toMatch(/enough cards/);
    state.players[0].hand = [...cards('green', 3), 'locomotive'];
    state = play(state, 'p1', { type: 'claim', routeId: 'marseille-paris-1', color: 'green', locomotives: 1 });
    expect(state.players[0].hand).toEqual([]);
  });

  it('rejects wrong colors, missing cards and too few wagons', () => {
    const state = begin();
    state.players[0].hand = [...cards('red', 4), ...cards('black', 2)];
    expect(failure(state, 'p1', { type: 'claim', routeId: 'brest-paris-1', color: 'red', locomotives: 0 })).toMatch(/black/);
    expect(failure(state, 'p1', { type: 'claim', routeId: 'brest-paris-1', color: 'black', locomotives: 0 })).toMatch(/enough cards/);
    expect(failure(state, 'p1', { type: 'claim', routeId: 'brest-paris-1', color: null, locomotives: 0 })).toMatch(/color/);
    expect(failure(state, 'p1', { type: 'claim', routeId: 'brest-paris-1', color: 'black', locomotives: 1 })).toMatch(/locomotives/);
    expect(failure(state, 'p1', { type: 'claim', routeId: 'nowhere', color: 'black', locomotives: 0 })).toMatch(/does not exist/);
    state.players[0].hand = cards('black', 3);
    state.players[0].wagons = 2;
    expect(failure(state, 'p1', { type: 'claim', routeId: 'brest-paris-1', color: 'black', locomotives: 0 })).toMatch(/wagons/);
  });

  it('pays a route with locomotives only', () => {
    let state = begin();
    state.players[0].hand = cards('locomotive', 3);
    state = play(state, 'p1', { type: 'claim', routeId: 'brest-paris-1', color: null, locomotives: 3 });
    expect(state.routeOwners['brest-paris-1']).toBe('p1');
  });

  it('needs the ferry locomotives, and counts them in the length', () => {
    const state = begin();
    state.players[0].hand = [...cards('red', 4), 'locomotive', 'locomotive'];
    expect(failure(state, 'p1', { type: 'claim', routeId: 'palermo-smyrna-1', color: 'red', locomotives: 1 })).toMatch(/at least 2/);
    const done = play(state, 'p1', { type: 'claim', routeId: 'palermo-smyrna-1', color: 'red', locomotives: 2 });
    expect(done.routeOwners['palermo-smyrna-1']).toBe('p1');
    expect(done.players[0].wagons).toBe(39);
    expect(legalMoves(state, 'p1').claims['palermo-smyrna-1']?.red).toEqual({ minLocomotives: 2, maxLocomotives: 2 });
  });
});

describe('double routes', () => {
  it('closes the second line for everyone with 2 or 3 players', () => {
    for (const n of [2, 3]) {
      let state = begin(n);
      state.players[0].hand = cards('yellow', 2);
      state.players[1].hand = cards('red', 2);
      state = play(state, 'p1', { type: 'claim', routeId: 'paris-bruxelles-1', color: 'yellow', locomotives: 0 });
      expect(failure(state, 'p2', { type: 'claim', routeId: 'paris-bruxelles-2', color: 'red', locomotives: 0 })).toMatch(/only one line/);
      expect(legalMoves(state, 'p2').claims['paris-bruxelles-2']).toBeUndefined();
    }
  });

  it('lets two different players take both lines with 4 or 5 players', () => {
    for (const n of [4, 5]) {
      let state = begin(n);
      state.players[0].hand = cards('yellow', 2);
      state.players[1].hand = cards('red', 2);
      state = play(state, 'p1', { type: 'claim', routeId: 'paris-bruxelles-1', color: 'yellow', locomotives: 0 });
      state = play(state, 'p2', { type: 'claim', routeId: 'paris-bruxelles-2', color: 'red', locomotives: 0 });
      expect(state.routeOwners['paris-bruxelles-2']).toBe('p2');
    }
  });

  it('never lets one player take both lines', () => {
    let state = begin(4);
    state.players[0].hand = [...cards('yellow', 2), ...cards('red', 2)];
    state = play(state, 'p1', { type: 'claim', routeId: 'paris-bruxelles-1', color: 'yellow', locomotives: 0 });
    state.active = 0;
    expect(failure(state, 'p1', { type: 'claim', routeId: 'paris-bruxelles-2', color: 'red', locomotives: 0 })).toMatch(/both lines/);
  });
});

describe('tunnels', () => {
  const tunnel = 'zurich-venezia-1'; // green, length 2

  /** Card total after rigging; tunnels must never change it. */
  let total = 0;

  function rigged(revealed: CardColor[], hand: CardColor[]): GameState {
    const state = begin();
    state.players[0].hand = hand;
    // The deck is drawn from the end.
    state.trainDeck = [...cards('white', 10), ...[...revealed].reverse()];
    total = cardsInGame(state);
    return state;
  }

  it('is claimed outright when no revealed card matches', () => {
    const state = play(rigged(['red', 'blue', 'white'], cards('green', 2)), 'p1', { type: 'claim', routeId: tunnel, color: 'green', locomotives: 0 });
    expect(state.routeOwners[tunnel]).toBe('p1');
    expect(state.phase).toBe('turn');
    expect(state.active).toBe(1);
    expect(state.discard).toEqual(expect.arrayContaining(['red', 'blue', 'white', 'green', 'green']));
    expect(cardsInGame(state)).toBe(total);
  });

  it('asks for one extra card for each revealed card of the color and each locomotive', () => {
    let state = play(rigged(['locomotive', 'green', 'red'], [...cards('green', 4), 'locomotive']), 'p1', { type: 'claim', routeId: tunnel, color: 'green', locomotives: 0 });
    expect(state.phase).toBe('tunnel');
    expect(state.tunnel?.extra).toBe(2);
    expect(state.tunnel?.revealed).toEqual(['locomotive', 'green', 'red']);
    expect(legalMoves(state, 'p1').tunnel).toEqual({ canPay: true, extra: 2, payColor: 'green', maxLocomotives: 1 });
    expect(failure(state, 'p1', { type: 'drawCard', from: 'deck' })).toMatch(/cannot draw/);
    expect(cardsInGame(state)).toBe(total);

    state = play(state, 'p1', { type: 'tunnel', pay: true });
    expect(state.routeOwners[tunnel]).toBe('p1');
    expect(state.players[0].hand).toEqual(['locomotive']);
    expect(state.active).toBe(1);
    expect(cardsInGame(state)).toBe(total);
  });

  it('lets the player choose to pay the extra with locomotives', () => {
    let state = play(rigged(['green', 'green', 'red'], [...cards('green', 4), 'locomotive']), 'p1', { type: 'claim', routeId: tunnel, color: 'green', locomotives: 0 });
    expect(failure(state, 'p1', { type: 'tunnel', pay: true, locomotives: 2 })).toMatch(/Invalid/);
    state = play(state, 'p1', { type: 'tunnel', pay: true, locomotives: 1 });
    expect(state.players[0].hand).toEqual(['green']);
  });

  it('returns the paid cards when the player gives up', () => {
    let state = play(rigged(['green', 'green', 'green'], [...cards('green', 2), 'red']), 'p1', { type: 'claim', routeId: tunnel, color: 'green', locomotives: 0 });
    expect(legalMoves(state, 'p1').tunnel?.canPay).toBe(false);
    expect(failure(state, 'p1', { type: 'tunnel', pay: true })).toMatch(/cannot afford/);
    state = play(state, 'p1', { type: 'tunnel', pay: false });
    expect(state.routeOwners[tunnel]).toBeUndefined();
    expect(state.players[0].hand.slice().sort()).toEqual(['green', 'green', 'red']);
    expect(state.players[0].wagons).toBe(45);
    expect(state.active).toBe(1);
    expect(cardsInGame(state)).toBe(total);
  });

  it('is matched only by locomotives when it was paid with locomotives only', () => {
    let state = play(rigged(['green', 'locomotive', 'locomotive'], [...cards('locomotive', 4)]), 'p1', { type: 'claim', routeId: tunnel, color: null, locomotives: 2 });
    expect(state.tunnel?.extra).toBe(2);
    expect(state.tunnel?.color).toBeNull();
    expect(legalMoves(state, 'p1').tunnel).toMatchObject({ payColor: null, maxLocomotives: 2 });
    state = play(state, 'p1', { type: 'tunnel', pay: true });
    expect(state.players[0].hand).toEqual([]);
  });

  it('reveals fewer cards when the decks are nearly empty', () => {
    const state = begin();
    state.players[0].hand = cards('green', 2);
    state.trainDeck = ['red'];
    state.discard = [];
    const after = play(state, 'p1', { type: 'claim', routeId: tunnel, color: 'green', locomotives: 0 });
    expect(after.routeOwners[tunnel]).toBe('p1');
    expect(after.discard).toContain('red');
  });
});

describe('stations', () => {
  it('costs one, two then three cards of one color, and one station per city', () => {
    let state = begin();
    expect([3, 2, 1].map(stationCost)).toEqual([1, 2, 3]);
    state.players[0].hand = [...cards('red', 6), 'locomotive'];
    state = play(state, 'p1', { type: 'station', city: 'Paris', color: 'red', locomotives: 0 });
    expect(state.stationOwners.Paris).toBe('p1');
    expect(state.players[0].stations).toBe(2);
    expect(state.players[0].hand).toHaveLength(6);

    state.active = 0;
    expect(failure(state, 'p1', { type: 'station', city: 'Paris', color: 'red', locomotives: 0 })).toMatch(/already has a station/);
    expect(failure(state, 'p1', { type: 'station', city: 'Atlantis', color: 'red', locomotives: 0 })).toMatch(/does not exist/);
    expect(failure(state, 'p1', { type: 'station', city: 'Roma', color: 'blue', locomotives: 0 })).toMatch(/enough cards/);
    state = play(state, 'p1', { type: 'station', city: 'Roma', color: 'red', locomotives: 1 });
    expect(state.players[0].stations).toBe(1);
    expect(state.players[0].hand).toEqual(cards('red', 4));

    state.active = 0;
    expect(legalMoves(state, 'p1').stations.cost).toBe(3);
    state = play(state, 'p1', { type: 'station', city: 'Berlin', color: 'red', locomotives: 0 });
    expect(state.players[0].stations).toBe(0);
    state.active = 0;
    expect(failure(state, 'p1', { type: 'station', city: 'London', color: 'red', locomotives: 0 })).toMatch(/no stations/);
    expect(legalMoves(state, 'p1').stations.cities).toEqual([]);
  });
});

describe('tickets during the game', () => {
  it('offers up to three tickets, keeps at least one, and puts the rest under the deck', () => {
    let state = begin();
    const top = state.ticketDeck.slice(0, 3);
    const rest = state.ticketDeck.slice(3);
    state = play(state, 'p1', { type: 'drawTickets' });
    expect(state.phase).toBe('tickets');
    expect(state.offers.p1).toEqual({ ids: top, minKeep: 1 });
    expect(failure(state, 'p1', { type: 'keepTickets', ids: [] })).toMatch(/at least 1/);
    const kept = state.players[0].tickets.length;
    state = play(state, 'p1', { type: 'keepTickets', ids: [top[1]] });
    expect(state.players[0].tickets).toHaveLength(kept + 1);
    expect(state.ticketDeck).toEqual([...rest, top[0], top[2]]);
    expect(state.active).toBe(1);
  });

  it('offers fewer tickets near the end of the deck and none when it is empty', () => {
    const state = begin();
    state.ticketDeck = ['ticket-amsterdam-pamplona'];
    const drawn = play(state, 'p1', { type: 'drawTickets' });
    expect(drawn.offers.p1.ids).toEqual(['ticket-amsterdam-pamplona']);
    state.ticketDeck = [];
    expect(legalMoves(state, 'p1').drawTickets).toBe(false);
    expect(failure(state, 'p1', { type: 'drawTickets' })).toMatch(/no tickets/);
  });
});

describe('passing', () => {
  it('is only possible when nothing else is', () => {
    const state = begin();
    expect(legalMoves(state, 'p1').pass).toBe(false);
    expect(failure(state, 'p1', { type: 'pass' })).toMatch(/possible action/);
    state.trainDeck = [];
    state.discard = [];
    state.market = [null, null, null, null, null];
    state.ticketDeck = [];
    state.players[0].hand = [];
    state.players[0].stations = 0;
    expect(legalMoves(state, 'p1').pass).toBe(true);
    expect(play(state, 'p1', { type: 'pass' }).active).toBe(1);
  });
});

describe('last round and scoring', () => {
  function ending(): GameState {
    const state = begin(3);
    state.players[0].wagons = 5;
    state.players[0].hand = cards('black', 3);
    return play(state, 'p1', { type: 'claim', routeId: 'brest-paris-1', color: 'black', locomotives: 0 });
  }

  it('starts when a player ends a turn with 2 wagons or fewer, and gives everyone one more turn', () => {
    let state = ending();
    expect(state.players[0].wagons).toBe(2);
    expect(state.lastRoundTurns).toBe(3);
    expect(state.log).toContainEqual({ kind: 'lastRound', playerId: 'p1' });
    for (const id of ['p2', 'p3', 'p1']) {
      expect(state.phase).toBe('turn');
      expect(state.players[state.active].id).toBe(id);
      state = play(state, id, { type: 'drawCard', from: 'deck' });
      state = play(state, id, { type: 'drawCard', from: 'deck' });
    }
    expect(state.phase).toBe('finished');
    expect(state.lastRoundTurns).toBe(0);
    expect(failure(state, 'p1', { type: 'drawCard', from: 'deck' })).toMatch(/over/);
  });

  it('does not start with 3 wagons left', () => {
    const state = begin();
    state.players[0].wagons = 6;
    state.players[0].hand = cards('black', 3);
    expect(play(state, 'p1', { type: 'claim', routeId: 'brest-paris-1', color: 'black', locomotives: 0 }).lastRoundTurns).toBeNull();
  });

  it('adds tickets, unused stations and the longest path, and names the winner', () => {
    const state = begin(2);
    state.lastRoundTurns = 1;
    state.routeOwners = { 'paris-frankfurt-1': 'p1', 'frankfurt-munchen-1': 'p1', 'munchen-wien-1': 'p1', 'brest-paris-1': 'p2' };
    state.players[0].points = 4 + 2 + 4;
    state.players[0].tickets = ['ticket-paris-wien'];
    state.players[0].stations = 3;
    state.players[1].points = 4;
    state.players[1].tickets = ['ticket-amsterdam-pamplona'];
    state.players[1].stations = 1;
    state.stationOwners = { Roma: 'p2', Madrid: 'p2' };
    state.players[0].hand = [];
    state.trainDeck = ['red', 'red'];
    const done = play(play(state, 'p1', { type: 'drawCard', from: 'deck' }), 'p1', { type: 'drawCard', from: 'deck' });

    expect(done.phase).toBe('finished');
    const p1 = done.standings.find((s) => s.playerId === 'p1')!;
    const p2 = done.standings.find((s) => s.playerId === 'p2')!;
    expect(p1).toMatchObject({ routePoints: 10, ticketPoints: 8, completedTickets: 1, stationBonus: 12, longestPath: 8, expressBonus: 10, total: 40 });
    expect(p2).toMatchObject({ routePoints: 4, ticketPoints: -7, completedTickets: 0, stationBonus: 4, longestPath: 3, expressBonus: 0, total: 1 });
    expect(done.winners).toEqual(['p1']);
    expect(done.standings[0].playerId).toBe('p1');
  });

  it('gives the longest-path bonus to the player with the longest path', () => {
    const state = begin(2);
    state.lastRoundTurns = 1;
    state.routeOwners = { 'lisboa-cadiz-1': 'p1', 'edinburgh-london-1': 'p2' };
    state.players.forEach((p) => {
      p.stations = 0;
      p.tickets = [];
    });
    state.trainDeck = ['red', 'red'];
    const done = play(play(state, 'p1', { type: 'drawCard', from: 'deck' }), 'p1', { type: 'drawCard', from: 'deck' });
    expect(done.standings.map((s) => [s.playerId, s.longestPath, s.expressBonus])).toEqual(
      expect.arrayContaining([['p1', 2, 0], ['p2', 4, 10]]),
    );
    expect(done.winners).toEqual(['p2']);
  });

  it('gives every tied leader the bonus, and shares the win when nothing separates them', () => {
    const state = begin(2);
    state.lastRoundTurns = 1;
    state.routeOwners = { 'dieppe-paris-1': 'p1', 'bruxelles-amsterdam-1': 'p2' };
    state.players.forEach((p) => {
      p.stations = 0;
      p.tickets = [];
    });
    state.trainDeck = ['red', 'red'];
    const done = play(play(state, 'p1', { type: 'drawCard', from: 'deck' }), 'p1', { type: 'drawCard', from: 'deck' });
    expect(done.standings.every((s) => s.expressBonus === 10)).toBe(true);
    expect(done.winners.slice().sort()).toEqual(['p1', 'p2']);
  });

  it('breaks a tie on points by the most completed tickets', () => {
    const state = begin(2);
    state.lastRoundTurns = 1;
    // p1 completes Paris-Vienna (+8) and gets the longest-path bonus (+10); p2 has 18 route points.
    state.routeOwners = { 'paris-frankfurt-1': 'p1', 'frankfurt-munchen-1': 'p1', 'munchen-wien-1': 'p1' };
    state.players[0].tickets = ['ticket-paris-wien'];
    state.players[0].points = 0;
    state.players[1].tickets = [];
    state.players[1].points = 18;
    state.players.forEach((p) => (p.stations = 0));
    state.trainDeck = ['red', 'red'];
    const done = play(play(state, 'p1', { type: 'drawCard', from: 'deck' }), 'p1', { type: 'drawCard', from: 'deck' });
    const [p1, p2] = ['p1', 'p2'].map((id) => done.standings.find((s) => s.playerId === id)!);
    expect(p1.total).toBe(18);
    expect(p2.total).toBe(18);
    expect(done.winners).toEqual(['p1']);
  });
});

describe('graph', () => {
  it('finds the longest path, through cycles and with branches', () => {
    expect(longestPath([])).toBe(0);
    // Paris-Bruxelles 2 + Bruxelles-Frankfurt 2 + Frankfurt-Paris 3 form a loop of 7.
    expect(longestPath(['paris-bruxelles-1', 'bruxelles-frankfurt-1', 'paris-frankfurt-1'])).toBe(7);
    // A star with three spokes of 2: the best path uses two of them.
    expect(longestPath(['frankfurt-essen-1', 'frankfurt-munchen-1', 'amsterdam-frankfurt-1'])).toBe(4);
    // Two separate pieces: the longer one counts.
    expect(longestPath(['lisboa-cadiz-1', 'moskva-petrograd-1'])).toBe(4);
  });

  it('stays fast on a large network', () => {
    const own = ROUTES.filter((route) => route.length <= 3 && route.kind !== 'ferry').slice(0, 28).map((route) => route.id);
    const started = Date.now();
    expect(longestPath(own)).toBeGreaterThan(0);
    expect(Date.now() - started).toBeLessThan(3000);
  });

  it('completes tickets through owned routes, and borrows one route per station', () => {
    const owners = { 'paris-frankfurt-1': 'p1', 'munchen-wien-1': 'p1', 'frankfurt-munchen-1': 'p2' };
    expect(evaluateTickets('p1', ['ticket-paris-wien'], owners, []).points).toBe(-8);
    const withStation = evaluateTickets('p1', ['ticket-paris-wien'], owners, ['Frankfurt']);
    expect(withStation).toMatchObject({ points: 8, completed: ['ticket-paris-wien'], borrowed: ['frankfurt-munchen-1'] });
    // A station cannot borrow a route nobody owns, or the player's own route.
    expect(evaluateTickets('p1', ['ticket-paris-wien'], { 'paris-frankfurt-1': 'p1', 'munchen-wien-1': 'p1' }, ['Frankfurt']).points).toBe(-8);
  });

  it('uses the station choice that scores best across all tickets', () => {
    // One station at Frankfurt can borrow Frankfurt-Munchen (helps Paris-Wien) or Frankfurt-Essen (helps nothing).
    const owners = { 'paris-frankfurt-1': 'p1', 'munchen-wien-1': 'p1', 'frankfurt-munchen-1': 'p2', 'frankfurt-essen-1': 'p2' };
    const result = evaluateTickets('p1', ['ticket-paris-wien'], owners, ['Frankfurt']);
    expect(result.borrowed).toEqual(['frankfurt-munchen-1']);
  });
});

describe('random games', () => {
  it('keep every card, agree with legalMoves, and always end', () => {
    for (let seed = 1; seed <= 24; seed++) {
      const players = 2 + (seed % 4);
      const rng = makeRng(seed * 7919);
      const rand = () => next(rng);
      let state = createGame(ids(players), seed);
      let steps = 0;

      while (state.phase !== 'finished') {
        expect(steps++, `seed ${seed} did not finish`).toBeLessThan(6000);
        expect(cardsInGame(state), `seed ${seed} step ${steps}`).toBe(110);

        // Everyone with a pending choice acts in the setup; otherwise the active player.
        const actor =
          state.phase === 'setup' ? state.players.find((p) => state.offers[p.id]) : state.players[state.active];
        expect(actor).toBeDefined();
        const action = randomAction(state, actor!.id, rand);
        expect(action, `seed ${seed}: ${actor!.id} had no move in ${state.phase}`).not.toBeNull();

        // Whatever the legal moves offer must really be allowed, at both ends of the locomotive range.
        const legal = legalMoves(state, actor!.id);
        for (const [routeId, options] of Object.entries(legal.claims).slice(0, 3)) {
          for (const [color, range] of Object.entries(options)) {
            for (const locomotives of [range.minLocomotives, range.maxLocomotives]) {
              const result = applyAction(state, actor!.id, { type: 'claim', routeId, color: color as never, locomotives });
              expect(result.ok, `seed ${seed} ${routeId} ${color} ${locomotives}`).toBe(true);
            }
          }
        }
        state = play(state, actor!.id, action!);
      }

      expect(state.winners.length).toBeGreaterThan(0);
      expect(state.standings).toHaveLength(players);
      expect(cardsInGame(state)).toBe(110);
      const claimed = Object.keys(state.routeOwners);
      expect(new Set(claimed).size).toBe(claimed.length);
      expect(claimed.every((id) => ROUTE_BY_ID[id])).toBe(true);
      expect(Object.keys(state.stationOwners).every((city) => CITIES.includes(city))).toBe(true);
    }
  });

  it('start with a full deck of 110 cards', () => {
    expect(buildTrainDeck()).toHaveLength(110);
  });
});
