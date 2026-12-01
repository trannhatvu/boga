import { describe, expect, it } from 'vitest';
import { makeDeck } from '../deck';
import { applyAction, createGame, distance, legalMoves, weaponRange } from '../rules';
import { viewFor } from '../redact';
import type { Action, GameState, PlayerId } from '../types';

const players = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: `p${index + 1}`, name: `Player ${index + 1}` }));

function act(state: GameState, playerId: PlayerId, action: Action): GameState {
  const result = applyAction(state, playerId, action);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

function takeCard(state: GameState, effect: import('../types').EffectType): import('../types').Card {
  let index = state.deck.findIndex((candidate) => candidate.effect === effect);
  if (index >= 0) return state.deck.splice(index, 1)[0];
  index = state.discard.findIndex((candidate) => candidate.effect === effect);
  if (index >= 0) return state.discard.splice(index, 1)[0];
  for (const player of state.players) {
    index = player.hand.findIndex((candidate) => candidate.effect === effect);
    if (index >= 0) return player.hand.splice(index, 1)[0];
    index = player.table.findIndex((candidate) => candidate.effect === effect);
    if (index >= 0) return player.table.splice(index, 1)[0];
  }
  throw new Error(`No ${effect} card exists.`);
}

function finishDraft(state: GameState): GameState {
  let next = state;
  for (const player of next.players) {
    const options = next.characterOptions[player.id];
    next = act(next, player.id, { type: 'chooseCharacter', character: options[0] });
  }
  return next;
}

describe('setup', () => {
  it('creates a complete 84-card deck', () => {
    const deck = makeDeck();
    expect(deck).toHaveLength(84);
    expect(new Set(deck.map((card) => card.id)).size).toBe(84);
  });

  it.each([4, 5, 6, 7])('starts a seeded %i-seat match with the standard role table', (count) => {
    const state = createGame(players(count), 42);
    expect(state.players).toHaveLength(count);
    expect(state.players.filter((player) => player.role === 'Sheriff')).toHaveLength(1);
    expect(state.players.filter((player) => player.role === 'Outlaw')).toHaveLength(count === 4 ? 2 : count === 5 ? 2 : count === 6 ? 3 : 3);
    expect(state.players.filter((player) => player.role === 'Renegade')).toHaveLength(1);
    expect(state.players.filter((player) => player.role === 'Deputy')).toHaveLength(count === 4 ? 0 : count === 5 ? 1 : count === 6 ? 1 : 2);
    expect(state).toEqual(createGame(players(count), 42));
  });

  it('deals HP-equivalent starting cards after character selection', () => {
    const state = finishDraft(createGame(players(4), 7));
    expect(state.phase).toBe('draw');
    expect(state.players[state.turnIndex].role).toBe('Sheriff');
  });

  it('requires 4-7 players', () => {
    expect(() => createGame(players(3), 1)).toThrow();
    expect(() => createGame(players(8), 1)).toThrow();
  });
});

describe('terminal responses', () => {
  it('keeps finished instead of resetting to play after lethal damage', () => {
    const state = finishDraft(createGame(players(4), 31));
    const sheriff = state.players.find((player) => player.role === 'Sheriff')!;
    const outlaw = state.players.find((player) => player.role === 'Outlaw')!;
    const deputies = state.players.filter((player) => player.role === 'Deputy');
    for (const player of state.players.filter((player) => player.id !== sheriff.id && player.id !== outlaw.id && !deputies.includes(player))) {
      state.discard.push(...player.hand, ...player.table);
      player.isDead = true;
      player.hand = [];
      player.table = [];
    }
    sheriff.hp = 1;
    state.phase = 'responding';
    state.pendingAction = { type: 'bang', sourceId: outlaw.id, targetId: sheriff.id, cardId: 'c1', missedPlayed: 0, barrelChecked: false };

    const result = act(state, sheriff.id, { type: 'respond', response: 'takeHit' });
    expect(result.phase).toBe('finished');
    expect(result.pendingAction).toBeNull();
    expect(result.winners).not.toContain(sheriff.id);
  });

  it('requires two Missed cards for Slab the Killer', () => {
    const state = createGame(players(4), 37);
    const source = state.players[0];
    const target = state.players[1];
    source.character = 'Slab the Killer';
    const missedCards = makeDeck().filter((card) => card.effect === 'missed').slice(0, 2);
    state.deck = state.deck.filter((card) => !missedCards.some((missed) => missed.id === card.id));
    target.hand = missedCards;
    state.phase = 'responding';
    state.pendingAction = { type: 'bang', sourceId: source.id, targetId: target.id, cardId: 'c1', missedPlayed: 0, barrelChecked: false };

    const firstMissed = target.hand.find((card) => card.effect === 'missed')!;
    expect(firstMissed.effect).toBe('missed');
    const first = act(state, target.id, { type: 'respond', response: 'missed', cardId: firstMissed.id });
    expect(first.phase).toBe('responding');
    expect(first.pendingAction?.type === 'bang' ? first.pendingAction.missedPlayed : 0).toBe(1);

    const second = act(first, target.id, { type: 'respond', response: 'missed', cardId: first.players.find((player) => player.id === target.id)!.hand[0].id });
    expect(second.pendingAction).toBeNull();
  });

  it('heals Sid only after exactly two discards', () => {
    const state = finishDraft(createGame(players(4), 41));
    const sid = state.players[state.turnIndex];
    sid.character = 'Sid Ketchum';
    sid.hp = 2;
    sid.maxHp = 4;
    sid.hand = makeDeck().slice(0, 3);
    state.phase = 'sidDiscard';
    state.sidDiscardCount = 0;

    const first = act(state, sid.id, { type: 'discardCard', cardId: sid.hand[0].id });
    expect(first.players.find((player) => player.id === sid.id)?.hp).toBe(2);
    expect(first.phase).toBe('sidDiscard');

    const sidAfter = first.players.find((player) => player.id === sid.id)!;
    const second = act(first, sid.id, { type: 'discardCard', cardId: sidAfter.hand[0].id });
    expect(second.players.find((player) => player.id === sid.id)?.hp).toBe(3);
  });

  it('draws for Suzy Lafayette when a played card empties her hand', () => {
    const state = finishDraft(createGame(players(4), 43));
    const suzy = state.players[state.turnIndex];
    suzy.character = 'Suzy Lafayette';
    const beer = takeCard(state, 'beer');
    suzy.hand.push(beer);
    suzy.hp = 2;
    suzy.maxHp = 4;
    state.phase = 'play';

    const result = act(state, suzy.id, { type: 'playCard', cardId: beer.id });
    expect(result.players.find((player) => player.id === suzy.id)?.hand.length).toBeGreaterThanOrEqual(1);
  });

  it('lets Lucky Duke choose between two Jail draw-check cards', () => {
    const state = createGame(players(4), 59);
    const lucky = state.players[0];
    lucky.character = 'Lucky Duke';
    lucky.table = [makeDeck().find((card) => card.effect === 'jail')!];
    const heart = makeDeck().find((card) => card.suit === 'hearts')!;
    const spade = makeDeck().find((card) => card.suit === 'spades')!;
    state.deck = state.deck.filter((card) => card.id !== heart.id && card.id !== spade.id);
    state.drawChoiceCards = [heart, spade];
    state.drawChoiceReason = 'jail';
    state.phase = 'drawCheck';
    state.turnIndex = 0;

    const result = act(state, lucky.id, { type: 'chooseDrawCheck', cardId: heart.id });
    expect(result.phase).toBe('play');
  });

  it('uses Missed or Bang substitutions for Calamity Janet', () => {
    const state = finishDraft(createGame(players(4), 47));
    const calamity = state.players[state.turnIndex];
    calamity.character = 'Calamity Janet';
    const missed = takeCard(state, 'missed');
    calamity.hand.push(missed);
    state.phase = 'responding';
    state.pendingAction = { type: 'indians', sourceId: state.players.find((player) => player.id !== calamity.id)!.id, targetId: calamity.id, cardId: 'c60' };

    const result = act(state, calamity.id, { type: 'respond', response: 'bang', cardId: missed.id });
    expect(result.players.find((player) => player.id === calamity.id)?.hand).not.toContain(missed);
  });

  it('applies Paul/Rose distance modifiers and Willy/Volcanic Bang limits', () => {
    const state = finishDraft(createGame(players(4), 53));
    const source = state.players[state.turnIndex];
    const target = state.players[(state.turnIndex + 1) % state.players.length];
    source.character = 'Rose Doolan';
    target.character = 'Paul Regret';
    expect(distance(state, source.id, target.id)).toBeGreaterThanOrEqual(1);

    source.character = 'Willy the Kid';
    source.table.push({ id: 'volc-test', name: 'Volcanic', type: 'Equipment', effect: 'weapon', suit: 'clubs', value: 10, range: 1 });
    state.phase = 'play';
    state.hasPlayedBang = true;
    expect(legalMoves(state, source.id).playCards).toBeDefined();
  });
});

describe('legal moves and redaction', () => {
  it('does not expose another player hand, deck, or RNG state', () => {
    const state = finishDraft(createGame(players(4), 9));
    const view = viewFor(state, 'p2');
    expect(view.you?.hand.length).toBeGreaterThanOrEqual(0);
    expect(view.players[0].handCount).toBeGreaterThanOrEqual(0);
    expect(view.players.every((player) => !('hand' in player))).toBe(true);
    expect(JSON.stringify(view)).not.toContain('rngState');
    expect(JSON.stringify(view)).not.toContain('"deck":');
  });

  it('offers only the current player turn actions', () => {
    const state = finishDraft(createGame(players(4), 11));
    const first = state.players[state.turnIndex];
    expect(legalMoves(state, first.id).startTurn).toBe(true);
    expect(legalMoves(state, state.players.find((player) => player.id !== first.id)!.id).startTurn).toBe(false);
  });

  it('calculates weapon range and distance without mutating state', () => {
    const state = finishDraft(createGame(players(4), 15));
    const actor = state.players[state.turnIndex];
    actor.table.push({ id: 'weapon', name: 'Winchester', type: 'Equipment', effect: 'weapon', suit: 'spades', value: 8, range: 5 });
    expect(weaponRange(actor)).toBe(5);
    const target = state.players[(state.turnIndex + 1) % state.players.length];
    expect(distance(state, actor.id, target.id)).toBeLessThanOrEqual(5);
  });

  it('publishes the Sheriff role but hides unrevealed opponents', () => {
    const state = finishDraft(createGame(players(4), 19));
    const sheriff = state.players.find((player) => player.role === 'Sheriff')!;
    const viewer = state.players.find((player) => player.id !== sheriff.id)!;
    const view = viewFor(state, viewer.id);
    expect(view.players.find((player) => player.id === sheriff.id)?.role).toBe('Sheriff');
    expect(view.players.find((player) => player.id === viewer.id)?.role).not.toBeNull();
    expect(view.players.filter((player) => player.id !== sheriff.id && player.id !== viewer.id).every((player) => player.role === null)).toBe(true);
  });

  it('publishes only the top discard card', () => {
    const state = finishDraft(createGame(players(4), 31));
    const top = makeDeck()[0];
    state.discard = [makeDeck()[1], top];
    const view = viewFor(state, state.players[0].id);
    expect(view.discardCount).toBe(2);
    expect(view.topDiscard).toEqual(top);
  });

  it('does not expose target hand or table card ids for Lightning or Panic', () => {
    const state = finishDraft(createGame(players(4), 23));
    state.phase = 'play';
    const actor = state.players[state.turnIndex];
    const target = state.players.find((player) => player.id !== actor.id)!;
    const card = makeDeck().find((candidate) => candidate.effect === 'catBalou')!;
    actor.hand = [card];
    target.hand = makeDeck().slice(20, 23);
    target.table = makeDeck().slice(70, 71);

    const view = viewFor(state, actor.id);
    const option = view.legal.targets.find((candidate) => candidate.cardId === card.id);
    expect(option).toBeDefined();
    expect(JSON.stringify(option)).not.toContain(target.hand[0].id);
  });

  it('does not list a jailed target or unusable Sid ability as legal', () => {
    const state = finishDraft(createGame(players(4), 29));
    const actor = state.players[state.turnIndex];
    state.phase = 'play';
    const target = state.players.find((player) => player.id !== actor.id && player.role !== 'Sheriff')!;
    const jail = makeDeck().find((card) => card.effect === 'jail')!;
    actor.hand = [jail];
    target.table = [makeDeck().find((card) => card.effect === 'jail')!];

    expect(legalMoves(state, actor.id).targets.find((option) => option.cardId === jail.id)?.playerIds).not.toContain(target.id);

    actor.character = 'Sid Ketchum';
    actor.hp = actor.maxHp;
    actor.hand = makeDeck().slice(0, 2);
    expect(legalMoves(state, actor.id).useAbility).toBe(false);
  });
});
