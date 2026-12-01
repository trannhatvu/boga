import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { viewFor, type PlayerView } from '../../shared/redact';
import { applyAction, createGame } from '../../shared/rules';
import type { Action, GameState } from '../../shared/types';
import { rowsAt } from '../replay';
import { nameFor, statusText } from '../status';
import { CardView } from '../ui/Card';
import { Lobby } from '../ui/Lobby';
import { NextDealButton } from '../ui/Game';
import { TopBar } from '../ui/TopBar';
import type { GameApi } from '../net/useGame';
import { BOGA_PLAYER_COLORS } from '@boga/game-core';
import { SIXNIMMT_ENTRANCE_CLASSES, SIXNIMMT_LOBBY_CLASSES } from '../ui/entrancePresentation';
import { ENTRANCE_SCREEN_CLASS } from '@boga/game-ui';

function play(state: GameState, playerId: string, action: Action): GameState {
  const result = applyAction(state, playerId, action);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

/** Three players with rows 10/20/30/40; p1 plays 11, p2 plays 21, p3 plays 31. */
function resolvedTurn(): GameState {
  let state = createGame(
    [1, 2, 3].map((n) => ({ id: `p${n}`, name: `Player ${n}` })),
    1,
  );
  state.rows = [[10], [20], [30], [40]];
  state.players[0].hand = [11, 99];
  state.players[1].hand = [21, 98];
  state.players[2].hand = [31, 97];
  state = play(state, 'p1', { type: 'choose', card: 11 });
  state = play(state, 'p2', { type: 'choose', card: 21 });
  return play(state, 'p3', { type: 'choose', card: 31 });
}

describe('rowsAt', () => {
  it('shows the rows before the turn, then each placement, then the final rows', () => {
    const view = viewFor(resolvedTurn(), 'p1');
    expect(rowsAt(view, 0)).toEqual([[10], [20], [30], [40]]);
    expect(rowsAt(view, 1)).toEqual([[10, 11], [20], [30], [40]]);
    expect(rowsAt(view, 2)).toEqual([[10, 11], [20, 21], [30], [40]]);
    expect(rowsAt(view, 3)).toBe(view.rows);
    expect(rowsAt(view, 99)).toBe(view.rows);
  });
});

describe('statusText', () => {
  const base = (): { state: GameState; view: PlayerView } => {
    const state = createGame([{ id: 'p1', name: 'Ann' }, { id: 'p2', name: 'Bob' }], 4);
    return { state, view: viewFor(state, 'p1') };
  };

  it('asks for a card, then names who is still thinking', () => {
    const { state, view } = base();
    expect(statusText(view, 'p1', false)).toBe('Pick a card');
    const picked = play(state, 'p1', { type: 'choose', card: state.players[0].hand[0] });
    expect(statusText(viewFor(picked, 'p1'), 'p1', false)).toBe('Waiting for Bob');
    picked.players[1].connected = false;
    expect(statusText(viewFor(picked, 'p1'), 'p1', false)).toBe('Waiting for Bob (offline)');
  });

  it('reports a replay in progress and whose row choice is pending', () => {
    const { view } = base();
    expect(statusText(view, 'p1', true)).toBe('Cards revealed…');
    const low: PlayerView = { ...view, phase: 'pickRow', picking: 'p2' };
    expect(statusText(low, 'p1', false)).toBe('Bob is choosing a row');
    expect(statusText({ ...low, picking: 'p1' }, 'p1', false)).toBe('Choose a row to take');
  });

  it('announces winners from the viewer’s side', () => {
    const { view } = base();
    const done: PlayerView = { ...view, phase: 'finished', winners: ['p1'] };
    expect(statusText(done, 'p1', false)).toBe('You win!');
    expect(statusText(done, 'p2', false)).toBe('Ann wins');
    expect(statusText({ ...done, winners: ['p1', 'p2'] }, 'p1', false)).toBe('You and Bob win');
    expect(nameFor(view, 'p2', 'p1')).toBe('Bob');
  });

  it('formats status text in Vietnamese', () => {
    const { state, view } = base();
    expect(statusText(view, 'p1', false, 'vi')).toBe('Chọn lá bài');
    const picked = play(state, 'p1', { type: 'choose', card: state.players[0].hand[0] });
    expect(statusText(viewFor(picked, 'p1'), 'p1', false, 'vi')).toBe('Đang chờ Bob');

    const done: PlayerView = { ...view, phase: 'finished', winners: ['p1'] };
    expect(statusText(done, 'p1', false, 'vi')).toBe('Bạn thắng!');
    expect(nameFor(done, 'p1', 'p1', 'vi')).toBe('Bạn');
  });
});

describe('CardView', () => {
  it('renders the number, a pip for each bull head and the theme of its bull count', () => {
    const html = renderToString(<CardView card={55} w="80px" />);
    expect(html).toContain('data-card="55"');
    expect(html).toContain('--cw:80px');
    expect(html.match(/class="card-pips"/g)).toHaveLength(1);
    // 7 pips plus the big bull: eight icons inside the card.
    expect(html.match(/<svg/g)).toHaveLength(8);
    expect(html).toContain('#8b5cf6');
  });
});

describe('deal continuation', () => {
  it('renders the persistent next-deal action as a primary button', () => {
    const html = renderToString(<NextDealButton label="Start next deal" onNextDeal={() => undefined} />);
    expect(html).toContain('deal-next-btn');
    expect(html).toContain('btn-primary');
    expect(html).toContain('Start next deal');
  });
});

describe('game semantic structure', () => {
  it('renders a level-one brand heading', () => {
    const view = viewFor(createGame([{ id: 'p1', name: 'Ann' }, { id: 'p2', name: 'Bob' }], 1), 'p1');
    const html = renderToString(
      <TopBar
        view={view}
        code="ABCD"
        status="Pick a card"
        myScore={0}
        onScores={() => undefined}
        onHelp={() => undefined}
        onLeave={() => undefined}
        language="en"
        onToggleLanguage={() => undefined}
      />,
    );
    expect(html).toContain('<h1');
    expect(html).toContain('Sixnimmt');
  });
});

describe('shared entrance and lobby presentation', () => {
  it('keeps Sixnimmt on its blue-and-green presentation and shared palette', () => {
    expect(SIXNIMMT_ENTRANCE_CLASSES.screen).toBe(ENTRANCE_SCREEN_CLASS);
    expect(SIXNIMMT_ENTRANCE_CLASSES.screen).not.toContain('wood');
    expect(SIXNIMMT_ENTRANCE_CLASSES.screen).not.toContain('brass');
    expect(SIXNIMMT_ENTRANCE_CLASSES.screen).toContain('radial-gradient');
    expect(SIXNIMMT_ENTRANCE_CLASSES.screen).toContain('linear-gradient');
    expect(SIXNIMMT_ENTRANCE_CLASSES.screen).toContain('--sea-deep');
    expect(SIXNIMMT_ENTRANCE_CLASSES.screen).toContain('--sea-abyss');
    expect(SIXNIMMT_LOBBY_CLASSES.playerRow).toContain('--seat-color');
    expect(BOGA_PLAYER_COLORS).toHaveLength(10);
  });

  it('renders joined lobby players without filling empty seats', () => {
    const api = {
      room: {
        code: 'ABCD',
        hostId: 'p1',
        started: false,
        paused: false,
        pausedPlayerIds: [],
        players: [
          { id: 'p1', name: 'Ann', connected: true },
          { id: 'p2', name: 'Bob', connected: false },
        ],
      },
      me: 'p1',
      startGame: () => {},
      leave: () => {},
      error: null,
    } as unknown as GameApi;
    const html = renderToString(<Lobby api={api} />);

    expect(html).toContain('Sixnimmt');
    expect(html).toContain('ABCD');
    expect(html).toContain('Ann');
    expect(html).toContain('Bob');
    expect(html).toContain('host');
    expect(html).toContain('you');
    expect(html).toContain('offline');
    expect(html).not.toContain('Waiting for a player');
  });
});
