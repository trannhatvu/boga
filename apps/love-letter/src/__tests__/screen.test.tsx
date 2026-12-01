import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Card } from '../../shared/cards';
import { viewFor } from '../../shared/redact';
import { createGame } from '../../shared/rules';
import type { GameState } from '../../shared/types';
import type { GameApi } from '../net/useGame';
import { Game } from '../ui/Game';
import { TargetForm } from '../ui/TargetDialog';

beforeAll(() => {
  const storage = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
  Object.assign(globalThis, { localStorage: storage, sessionStorage: storage });
});

const names = ['Ann', 'Bao', 'Cam'];

function started(hands: Card[][]): GameState {
  const state = createGame(hands.map((_, i) => ({ id: `p${i + 1}`, name: names[i] })), 5);
  state.players.forEach((player, i) => (player.hand = hands[i].slice()));
  return state;
}

function api(state: GameState, me: string): GameApi {
  return {
    connected: true,
    room: {
      code: 'ABCD',
      hostId: 'p1',
      started: true,
      paused: false,
      pausedPlayerIds: [],
      players: state.players.map((p) => ({ id: p.id, name: p.name, connected: p.connected })),
    },
    view: viewFor(state, me),
    me,
    error: null,
    dismissError: () => undefined,
    createRoom: async () => null,
    joinRoom: async () => null,
    resume: async () => null,
    startGame: () => undefined,
    send: () => undefined,
    emit: () => undefined,
    leave: () => undefined,
  };
}

/** The opening tag of the button with this accessible name. */
const button = (markup: string, label: string) =>
  markup.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))?.[0] ?? '';
const isDisabled = (tag: string) => /\sdisabled(=|\s|>)/.test(tag);

describe('the game screen shows only legal moves', () => {
  it('enables just the Countess when she is held with a King', () => {
    const html = renderToStaticMarkup(<Game api={api(started([['Countess', 'King'], ['Guard'], ['Guard']]), 'p1')} />);
    expect(isDisabled(button(html, 'Countess'))).toBe(false);
    expect(isDisabled(button(html, 'King'))).toBe(true);
  });

  it('enables both cards on your turn and none when it is not your turn', () => {
    const state = started([['Guard', 'Priest'], ['Baron'], ['Guard']]);
    const mine = renderToStaticMarkup(<Game api={api(state, 'p1')} />);
    expect([button(mine, 'Guard'), button(mine, 'Priest')].map(isDisabled)).toEqual([false, false]);

    const theirs = renderToStaticMarkup(<Game api={api(state, 'p2')} />);
    expect(isDisabled(button(theirs, 'Baron'))).toBe(true);
    expect(theirs).toContain('Waiting for Ann');
  });

  it('has no draw control, because the server draws for you', () => {
    const html = renderToStaticMarkup(<Game api={api(started([['Guard', 'Priest'], ['Baron']]), 'p1')} />);
    expect(html).not.toMatch(/aria-label="Draw a card"/);
    expect(html).toContain('Your turn');
  });

  it('offers Start next round only to the player allowed to start it, and says who else', () => {
    const state = started([['Guard'], ['Baron'], ['Priest']]);
    state.phase = 'roundOver';
    state.roundWinners = ['p2'];
    state.players[0].connected = false;
    const starter = renderToStaticMarkup(<Game api={api(state, 'p2')} />);
    expect(starter).toContain('Start next round');
    const other = renderToStaticMarkup(<Game api={api(state, 'p3')} />);
    expect(other).not.toContain('Start next round');
    expect(other).toContain('Waiting for Bao to start the next round.');
  });

  it('shows every player’s discards and the token target on the table', () => {
    const state = started([['Guard', 'Priest'], ['Baron'], ['Priest']]);
    state.players[1].discards = ['Handmaid', 'King'];
    state.players[2].eliminated = true;
    const html = renderToStaticMarkup(<Game api={api(state, 'p1')} />);
    expect(html).toContain('title="Handmaid"');
    expect(html).toContain('title="King"');
    expect(html).toContain('0/7'.replace('7', '5'));
    expect(html).toContain('Eliminated');
  });
});

describe('the target form', () => {
  const noop = () => undefined;

  it('lists exactly the legal targets and keeps Play disabled until a guess is made', () => {
    const state = started([['Guard', 'Priest'], ['Baron'], ['Princess']]);
    state.players[2].protected = true;
    const view = viewFor(state, 'p1');
    const html = renderToStaticMarkup(<TargetForm view={view} card="Guard" me="p1" onCancel={noop} onConfirm={noop} />);
    expect(html).toContain('Bao');
    expect(html).not.toContain('Cam');
    // One legal target is chosen for the player; no guess is.
    expect(html).toContain('aria-pressed="true"');
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(isDisabled(html.match(/<button[^>]*class="btn-brass"[^>]*>/)?.[0] ?? '')).toBe(true);
  });

  it('lets a Prince target yourself, and preselects nothing when there is a choice', () => {
    const state = started([['Prince', 'Guard'], ['Baron'], ['Princess']]);
    const view = viewFor(state, 'p1');
    const html = renderToStaticMarkup(<TargetForm view={view} card="Prince" me="p1" onCancel={noop} onConfirm={noop} />);
    expect(html).toContain('yourself');
    expect(html).toContain('Bao');
    expect(html).toContain('Cam');
    expect(html).not.toContain('aria-pressed="true"');
  });
});
