import { describe, expect, it } from 'vitest';
import { DECK_SIZE, makeDeck, type Card } from '../cards';
import { viewFor } from '../redact';
import { applyAction, createGame, legalMoves, nextRoundStarter, tokensToWin } from '../rules';
import type { Action, GameState, PlayerId } from '../types';

const players = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: `p${index + 1}`, name: `Player ${index + 1}` }));

function act(state: GameState, playerId: PlayerId, action: Action): GameState {
  const result = applyAction(state, playerId, action);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

/** A started round with hand-picked hands: p1 holds two cards (their turn), the others one. */
function prepare(hands: Card[][], deck: Card[] = ['Guard', 'Guard', 'Guard']): GameState {
  const state = createGame(players(hands.length), 7);
  state.players.forEach((player, index) => {
    player.hand = hands[index].slice();
  });
  state.deck = deck.slice();
  state.setAside = 'Guard';
  state.faceUpRemoved = [];
  state.discard = [];
  state.events = [];
  state.currentPlayerId = 'p1';
  state.phase = 'playing';
  state.turn = 1;
  return state;
}

const lastPlay = (state: GameState) => {
  const event = state.events.filter((entry) => entry.kind === 'play').at(-1);
  if (event?.kind !== 'play') throw new Error('no play event');
  return event;
};

describe('setup', () => {
  it.each([2, 3, 4])('accounts for all sixteen cards at %i players', (count) => {
    const state = createGame(players(count), 12);
    const cards = [
      ...state.deck,
      ...state.players.flatMap((player) => player.hand),
      state.setAside!,
      ...state.faceUpRemoved,
    ];
    expect(cards).toHaveLength(DECK_SIZE);
    expect([...cards].sort()).toEqual([...makeDeck()].sort());
    expect(state.setAside).not.toBeNull();
    expect(state.faceUpRemoved).toHaveLength(count === 2 ? 3 : 0);
    // The starter has already drawn.
    expect(state.players[0].hand).toHaveLength(2);
    expect(state.players.slice(1).every((player) => player.hand.length === 1)).toBe(true);
    expect(state.events[0]).toMatchObject({ kind: 'roundStart', starterId: 'p1' });
    expect(state).toEqual(createGame(players(count), 12));
  });

  it('requires 2-4 players', () => {
    expect(() => createGame(players(1), 1)).toThrow();
    expect(() => createGame(players(5), 1)).toThrow();
  });

  it('uses 7, 5 and 4 tokens to win', () => {
    expect([2, 3, 4].map(tokensToWin)).toEqual([7, 5, 4]);
  });
});

describe('legal moves', () => {
  it('limits a Countess pair with King or Prince to the Countess', () => {
    expect(legalMoves(prepare([['Countess', 'King'], ['Guard']]), 'p1').cards).toEqual(['Countess']);
    expect(legalMoves(prepare([['Prince', 'Countess'], ['Guard']]), 'p1').cards).toEqual(['Countess']);
    expect(legalMoves(prepare([['Countess', 'Guard'], ['Guard']]), 'p1').cards).toEqual(['Countess', 'Guard']);
  });

  it('offers nothing to players whose turn it is not', () => {
    const legal = legalMoves(prepare([['Guard', 'Priest'], ['Guard']]), 'p2');
    expect(legal.cards).toEqual([]);
    expect(legal.targets).toEqual([]);
  });

  it('rejects a target or guess the moves do not offer', () => {
    const state = prepare([['Guard', 'Handmaid'], ['Princess']]);
    state.players[1].protected = true;
    expect(legalMoves(state, 'p1').targets.map((option) => option.card)).toEqual([]);
    const self = { type: 'play', card: 'Guard', targetId: 'p1', guess: 'Princess' } as const;
    expect(applyAction(state, 'p1', self).ok).toBe(false);
    expect(applyAction(state, 'p1', { type: 'play', card: 'Guard', targetId: 'p2', guess: 'Princess' }).ok).toBe(false);
    expect(applyAction(state, 'p1', { type: 'play', card: 'Handmaid', targetId: 'p1' }).ok).toBe(false);
    expect(applyAction(state, 'p1', { type: 'play', card: 'Handmaid', guess: 'Priest' }).ok).toBe(false);
    const open = prepare([['Handmaid', 'Guard'], ['Princess']]);
    expect(applyAction(open, 'p1', { type: 'play', card: 'Handmaid', guess: 'Priest' }).ok).toBe(false);
    expect(applyAction(open, 'p1', { type: 'play', card: 'Guard', targetId: 'p2' }).ok).toBe(false);
    expect(applyAction(open, 'p1', { type: 'play', card: 'Guard', targetId: 'p2', guess: 'Guard' }).ok).toBe(false);
  });

  it('plays a targeting card with no effect when every opponent is protected', () => {
    for (const card of ['Guard', 'Priest', 'Baron', 'King'] as const) {
      const state = prepare([[card, 'Handmaid'], ['Princess']]);
      state.players[1].protected = true;
      const result = act(state, 'p1', { type: 'play', card });
      expect(lastPlay(result)).toMatchObject({ card, noEffect: true });
      expect(lastPlay(result).targetId).toBeUndefined();
      expect(result.players[1].eliminated).toBe(false);
      expect(result.players[1].hand).toContain('Princess');
    }
    const prince = prepare([['Prince', 'Handmaid'], ['Princess']]);
    prince.players[1].protected = true;
    expect(legalMoves(prince, 'p1').targets).toEqual([{ card: 'Prince', playerIds: ['p1'] }]);
  });
});

describe('card effects', () => {
  it('Guard eliminates on a correct guess and shows the loser’s card', () => {
    const result = act(prepare([['Guard', 'Prince'], ['Princess']]), 'p1', {
      type: 'play',
      card: 'Guard',
      targetId: 'p2',
      guess: 'Princess',
    });
    expect(result.players[1].eliminated).toBe(true);
    expect(lastPlay(result)).toMatchObject({ eliminated: ['p2'], revealed: 'Princess', guess: 'Princess' });
  });

  it('Guard with a wrong guess changes nothing', () => {
    const result = act(prepare([['Guard', 'Prince'], ['Princess']]), 'p1', {
      type: 'play',
      card: 'Guard',
      targetId: 'p2',
      guess: 'Priest',
    });
    expect(result.players[1].eliminated).toBe(false);
  });

  it('Priest records a note for the viewer only', () => {
    const result = act(prepare([['Priest', 'Guard'], ['Princess']]), 'p1', {
      type: 'play',
      card: 'Priest',
      targetId: 'p2',
    });
    expect(viewFor(result, 'p1').sightings).toEqual([{ targetId: 'p2', card: 'Princess', turn: 1, stale: false }]);
    expect(viewFor(result, 'p2').sightings).toEqual([]);
  });

  it('Baron eliminates the lower card and shares the comparison only with the two players', () => {
    const result = act(prepare([['Baron', 'Prince'], ['Handmaid'], ['Guard']]), 'p1', {
      type: 'play',
      card: 'Baron',
      targetId: 'p2',
    });
    expect(result.players[1].eliminated).toBe(true);
    expect(viewFor(result, 'p1').sightings[0]).toMatchObject({ targetId: 'p2', card: 'Handmaid' });
    expect(viewFor(result, 'p2').sightings[0]).toMatchObject({ targetId: 'p1', card: 'Prince' });
    expect(viewFor(result, 'p3').sightings).toEqual([]);
  });

  it('Baron eliminates the player who played it when their card is lower', () => {
    const result = act(prepare([['Baron', 'Guard'], ['Priest'], ['Guard']]), 'p1', {
      type: 'play',
      card: 'Baron',
      targetId: 'p2',
    });
    expect(result.players[0].eliminated).toBe(true);
    expect(lastPlay(result)).toMatchObject({ eliminated: ['p1'], revealed: 'Guard' });
    expect(result.currentPlayerId).toBe('p2');
  });

  it('Baron with equal cards eliminates nobody', () => {
    const result = act(prepare([['Baron', 'Priest'], ['Priest'], ['Guard']]), 'p1', {
      type: 'play',
      card: 'Baron',
      targetId: 'p2',
    });
    expect(result.players.some((player) => player.eliminated)).toBe(false);
  });

  it('Handmaid protects until the player’s next turn', () => {
    let state = prepare([['Handmaid', 'Guard'], ['Handmaid'], ['Priest']], ['Baron', 'Guard', 'Guard']);
    state = act(state, 'p1', { type: 'play', card: 'Handmaid' });
    expect(state.players[0].protected).toBe(true);
    expect(legalMoves(state, 'p2').targets.every((option) => !option.playerIds.includes('p1'))).toBe(true);
    state = act(state, 'p2', { type: 'play', card: 'Handmaid' });
    state = act(state, 'p3', { type: 'play', card: 'Priest' });
    expect(state.currentPlayerId).toBe('p1');
    expect(state.players[0].protected).toBe(false);
  });

  it('Prince makes the target discard and draw, and logs the forced discard', () => {
    const result = act(prepare([['Prince', 'Guard'], ['Countess']], ['Priest', 'Guard']), 'p1', {
      type: 'play',
      card: 'Prince',
      targetId: 'p2',
    });
    // The target drew a Priest, then, as the next player, drew a Guard for their own turn.
    expect(result.players[1].hand).toEqual(['Priest', 'Guard']);
    expect(lastPlay(result)).toMatchObject({ forcedDiscard: 'Countess', eliminated: [] });
  });

  it('Prince on yourself discards your other card', () => {
    const result = act(prepare([['Prince', 'Guard'], ['Countess']], ['Priest', 'Guard']), 'p1', {
      type: 'play',
      card: 'Prince',
      targetId: 'p1',
    });
    expect(result.players[0].hand).toEqual(['Priest']);
    expect(result.discard).toEqual(['Prince', 'Guard']);
  });

  it('Prince eliminates a player forced to discard the Princess, including yourself', () => {
    const other = act(prepare([['Prince', 'Guard'], ['Princess']]), 'p1', { type: 'play', card: 'Prince', targetId: 'p2' });
    expect(other.players[1].eliminated).toBe(true);
    expect(lastPlay(other)).toMatchObject({ forcedDiscard: 'Princess', eliminated: ['p2'] });
    const self = act(prepare([['Prince', 'Princess'], ['Guard']]), 'p1', { type: 'play', card: 'Prince', targetId: 'p1' });
    expect(self.players[0].eliminated).toBe(true);
  });

  it.each([2, 3, 4])('Prince on the last turn draws the face-down card at %i players', (count) => {
    const hands: Card[][] = [['Prince', 'Guard'], ...Array.from({ length: count - 1 }, () => ['Priest'] as Card[])];
    const state = prepare(hands, []);
    state.setAside = 'King';
    const result = act(state, 'p1', { type: 'play', card: 'Prince', targetId: 'p2' });
    expect(result.players[1].hand).toEqual(['King']);
    expect(result.players[1].eliminated).toBe(false);
    expect(result.setAside).toBeNull();
  });

  it('King swaps hands and each side learns what it gave', () => {
    const result = act(prepare([['King', 'Guard'], ['Princess'], ['Priest']]), 'p1', {
      type: 'play',
      card: 'King',
      targetId: 'p2',
    });
    expect(result.players[0].hand).toEqual(['Princess']);
    expect(result.players[1].hand).toEqual(['Guard', 'Guard']);
    expect(viewFor(result, 'p1').sightings).toEqual([{ targetId: 'p2', card: 'Guard', turn: 1, stale: false }]);
    expect(viewFor(result, 'p2').sightings).toEqual([{ targetId: 'p1', card: 'Princess', turn: 1, stale: false }]);
    expect(viewFor(result, 'p3').sightings).toEqual([]);
  });

  it('Princess eliminates its player and shows the remaining card', () => {
    const result = act(prepare([['Princess', 'Guard'], ['Priest']]), 'p1', { type: 'play', card: 'Princess' });
    expect(result.players[0].eliminated).toBe(true);
    expect(result.players[0].hand).toEqual([]);
    expect(lastPlay(result)).toMatchObject({ eliminated: ['p1'], revealed: 'Guard' });
  });
});

describe('private notes', () => {
  it('go out of date when the seen card leaves the hand', () => {
    let state = prepare([['Priest', 'Guard'], ['Princess'], ['Baron']], ['Prince', 'Guard', 'Guard']);
    state = act(state, 'p1', { type: 'play', card: 'Priest', targetId: 'p3' });
    expect(viewFor(state, 'p1').sightings[0].stale).toBe(false);
    state = act(state, 'p2', { type: 'play', card: 'Prince', targetId: 'p3' });
    expect(viewFor(state, 'p1').sightings[0].stale).toBe(true);
  });

  it('go out of date after a King swap', () => {
    let state = prepare([['Priest', 'Guard'], ['King', 'Handmaid'], ['Baron']], ['Guard', 'Guard', 'Guard']);
    state = act(state, 'p1', { type: 'play', card: 'Priest', targetId: 'p2' });
    state.players[1].hand = ['King', 'Handmaid'];
    state = act(state, 'p2', { type: 'play', card: 'King', targetId: 'p3' });
    expect(viewFor(state, 'p1').sightings.every((note) => note.stale || note.targetId !== 'p2')).toBe(true);
  });
});

describe('turns, rounds and matches', () => {
  it('skips eliminated players', () => {
    const state = prepare([['Guard', 'Priest'], ['Princess'], ['Baron']]);
    state.players[1].eliminated = true;
    state.players[1].hand = [];
    const result = act(state, 'p1', { type: 'play', card: 'Priest', targetId: 'p3' });
    expect(result.currentPlayerId).toBe('p3');
    expect(result.players[2].hand).toHaveLength(2);
  });

  it('ends the round when one player remains', () => {
    const result = act(prepare([['Guard', 'Prince'], ['Princess']]), 'p1', {
      type: 'play',
      card: 'Guard',
      targetId: 'p2',
      guess: 'Princess',
    });
    expect(result.phase).toBe('roundOver');
    expect(result.roundWinners).toEqual(['p1']);
    expect(result.events.at(-1)).toMatchObject({ kind: 'roundEnd', reason: 'elimination' });
    expect(viewFor(result, 'p2').revealedHands).toEqual({});
  });

  it('compares cards when the deck runs out and reveals only then', () => {
    const state = prepare([['Handmaid', 'Prince'], ['Baron']], []);
    const result = act(state, 'p1', { type: 'play', card: 'Handmaid' });
    expect(result.roundWinners).toEqual(['p1']);
    expect(viewFor(result, 'p2').revealedHands).toEqual({ p1: ['Prince'], p2: ['Baron'] });
    expect(result.events.at(-1)).toMatchObject({ reason: 'cards', finals: [{ playerId: 'p1', card: 'Prince', discardTotal: 4 }, { playerId: 'p2', card: 'Baron', discardTotal: 0 }] });
  });

  it('breaks a card tie with discard totals and shares an exact tie', () => {
    const state = prepare([['Handmaid', 'Prince'], ['Prince']], []);
    state.players[0].discards = ['Guard'];
    state.players[1].discards = ['Baron', 'Priest'];
    expect(act(state, 'p1', { type: 'play', card: 'Handmaid' }).roundWinners).toEqual(['p1', 'p2']);
    state.players[1].discards = ['Baron'];
    expect(act(state, 'p1', { type: 'play', card: 'Handmaid' }).roundWinners).toEqual(['p1']);
  });

  it.each([2, 3, 4])('ends the match at the token target with %i players', (count) => {
    const hands: Card[][] = [['Guard', 'Prince'], ...Array.from({ length: count - 1 }, () => ['Princess'] as Card[])];
    const state = prepare(hands);
    state.players.slice(1).forEach((player) => {
      if (player.id !== 'p2') player.eliminated = true;
      if (player.eliminated) player.hand = [];
    });
    state.players[0].tokens = tokensToWin(count) - 1;
    const result = act(state, 'p1', { type: 'play', card: 'Guard', targetId: 'p2', guess: 'Princess' });
    expect(result.phase).toBe('finished');
    expect(result.winners).toEqual(['p1']);
    expect(applyAction(result, 'p1', { type: 'nextRound' }).ok).toBe(false);
  });

  it('lets the lowest connected seat start the next round, and the winner goes first', () => {
    const state = prepare([['Guard'], ['Princess'], ['Priest']]);
    state.phase = 'roundOver';
    state.roundWinners = ['p3', 'p2'];
    expect(nextRoundStarter(state)).toBe('p1');
    expect(applyAction(state, 'p2', { type: 'nextRound' }).ok).toBe(false);

    state.players[0].connected = false;
    expect(nextRoundStarter(state)).toBe('p2');
    expect(applyAction(state, 'p1', { type: 'nextRound' }).ok).toBe(false);
    expect(applyAction(state, 'p3', { type: 'nextRound' }).ok).toBe(false);
    const result = act(state, 'p2', { type: 'nextRound' });
    expect(result.round).toBe(2);
    expect(result.currentPlayerId).toBe('p2');
    expect(result.players[1].hand).toHaveLength(2);
    expect(result.players.filter((player) => player.hand.length === 1)).toHaveLength(2);
    expect(result.events.at(-1)).toMatchObject({ kind: 'roundStart', round: 2, starterId: 'p2' });

    state.players.forEach((player) => (player.connected = false));
    expect(nextRoundStarter(state)).toBe('p1');
  });
});

describe('privacy', () => {
  it('never includes opponent hands, deck order, set-aside card or PRNG state in a view', () => {
    const state = createGame(players(4), 42);
    const view = viewFor(state, 'p2');
    const json = JSON.stringify(view);
    expect(view.players.every((player) => !('hand' in player))).toBe(true);
    expect(view.you?.hand).toEqual(state.players[1].hand);
    expect(view.deckCount).toBe(state.deck.length);
    expect(view).not.toHaveProperty('deck');
    expect(view).not.toHaveProperty('setAside');
    expect(json).not.toContain('rngState');
  });
});
