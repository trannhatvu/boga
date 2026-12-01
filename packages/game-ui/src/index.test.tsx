import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  BOGA_GAME_TEXT,
  BOGA_PLAYER_COLORS,
  formatBogaRoomLimit,
  formatBogaRoomStatus,
  formatBogaShareCode,
  formatBogaWaitingForPlayers,
  getBogaEntranceLobbyText,
  formatRoomStatus,
} from '@boga/game-core';
import {
  ENTRANCE_CARD_CLASS,
  ENTRANCE_COMPACT_BUTTON_CLASS,
  ENTRANCE_PRIMARY_BUTTON_CLASS,
  ENTRANCE_SCREEN_CLASS,
  ENTRANCE_SECONDARY_BUTTON_CLASS,
  ExitButton,
  LobbyScreen,
  GameEntrance,
  PlayerStrip,
  SharedEntranceScreen,
  SoundButton,
  TextButton,
  TopBar,
  TurnPill,
} from './index';

const player = { id: 'p1', name: 'Ann', color: '#c0392b', score: 3, active: true, offline: false };

describe('entrance shell', () => {
  it('shares player colors and room status wording', () => {
    expect(BOGA_PLAYER_COLORS).toHaveLength(10);
    expect(new Set(BOGA_PLAYER_COLORS).size).toBe(10);
    expect(formatRoomStatus({ finished: false, started: false, connected: 3 }, 10)).toBe('3/10');
    expect(formatRoomStatus({ finished: false, started: true, connected: 3 }, 10)).toBe(BOGA_GAME_TEXT.playing);
    expect(formatRoomStatus({ finished: true, started: true, connected: 10 }, 10)).toBe(BOGA_GAME_TEXT.finished);
  });

  it('shares localized entrance and lobby text across games', () => {
    expect(getBogaEntranceLobbyText('en').joinGame).toBe('Join game');
    expect(getBogaEntranceLobbyText('vi').joinGame).toBe('Tham gia');
    expect(formatBogaShareCode('en', 4)).toBe('Share this code. Up to 4 players.');
    expect(formatBogaShareCode('vi', 10)).toBe('Chia sẻ mã này. Tối đa 10 người chơi.');
    expect(formatBogaWaitingForPlayers('vi', 2)).toBe('Đang chờ thêm 2 người');
    expect(formatBogaRoomLimit('en', 3)).toContain('unfinished rooms');
    expect(formatBogaRoomLimit('vi', 3)).toContain('3 phòng');
    expect(formatBogaRoomStatus(
      { finished: false, started: false, connected: 3 },
      10,
      getBogaEntranceLobbyText('vi'),
    )).toBe('3/10');
  });

  it('exports the shared blue sea and walnut card classes', () => {
    expect(ENTRANCE_SCREEN_CLASS).toContain('radial-gradient');
    expect(ENTRANCE_SCREEN_CLASS).toContain('--sea-deep');
    expect(ENTRANCE_CARD_CLASS).toContain('var(--wood)');
  });

  it('exports matching primary and secondary button classes', () => {
    expect(ENTRANCE_PRIMARY_BUTTON_CLASS).toContain('boga-btn-primary');
    expect(ENTRANCE_PRIMARY_BUTTON_CLASS).toContain('w-full');
    expect(ENTRANCE_SECONDARY_BUTTON_CLASS).toContain('boga-btn-secondary');
    expect(ENTRANCE_SECONDARY_BUTTON_CLASS).toContain('w-full');
    expect(ENTRANCE_COMPACT_BUTTON_CLASS).toContain('px-3');
  });

  it('renders a shared lobby with players, empty seats and a game extra', () => {
    const html = renderToStaticMarkup(
      <LobbyScreen
        wordmark={<b>Rails</b>}
        roomCode="ABCD"
        roomCodeLabel="Room code"
        shareText="Share this code."
        players={[{ id: 'p1', name: 'Ann', connected: true }]}
        playerColors={['#c0392b']}
        hostId="p1"
        myId="p1"
        maxPlayers={2}
        hostLabel="host"
        youLabel="you"
        offlineLabel="offline"
        emptyLabel="Waiting for a player"
        isHost
        enough
        startLabel="Start game"
        waitingLabel="Waiting"
        leaveLabel="Leave lobby"
        onStart={() => {}}
        onLeave={() => {}}
        extra={<div>Game extra</div>}
      />,
    );

    expect(html).toContain('Rails');
    expect(html).toContain('ABCD');
    expect(html).toContain('Ann');
    expect(html).toContain('Waiting for a player');
    expect(html).toContain('Game extra');
  });

  it('can preserve joined players only and accept custom lobby classes', () => {
    const html = renderToStaticMarkup(
      <LobbyScreen
        wordmark="Siximmt"
        roomCode="ABCD"
        shareText="Share this code."
        players={[{ id: 'p1', name: 'Ann', connected: true }]}
        playerColors={BOGA_PLAYER_COLORS}
        hostId="p1"
        myId="p1"
        maxPlayers={10}
        hostLabel="host"
        youLabel="you"
        offlineLabel="offline"
        emptyLabel="Waiting"
        isHost
        enough
        startLabel="Start"
        waitingLabel="Waiting"
        leaveLabel="Leave"
        onStart={() => {}}
        onLeave={() => {}}
        showEmptySeats={false}
        classNames={{
          screen: 'six-screen',
          card: 'six-card',
          playerRow: 'six-row',
          playerName: 'six-name',
        }}
      />,
    );

    expect(html).toContain('six-screen');
    expect(html).toContain('six-card');
    expect(html).toContain('six-row');
    expect(html).toContain('six-name');
    expect(html).not.toContain('Waiting');
  });

  it('renders the shared Entrance form, notices and resume rows', () => {
    const html = renderToStaticMarkup(
      <SharedEntranceScreen
        header={<div className="wordmark">Rails</div>}
        lede="Build train routes across Europe."
        homeLabel="Back to homepage"
        homeUrl="/"
        atRoomLimit
        roomLimitText="You can have at most 3 unfinished games."
        nameLabel="Your name"
        namePlaceholder="Ann"
        name=""
        onNameChange={() => {}}
        startLabel="Start a new game"
        onCreate={() => {}}
        joinDividerLabel="or join one"
        codeLabel="Game code"
        code=""
        onCodeChange={() => {}}
        joinLabel="Join game"
        onJoin={() => {}}
        resumeLabel="Resume"
        resumeSectionLabel="your games"
        resumeRooms={[{ code: 'ABCD', status: 'playing' }]}
        onResume={() => {}}
        busy={false}
        connected={false}
        connectingText="Connecting…"
        errorText="That game is no longer available."
      />,
    );

    expect(html).toContain('Build train routes across Europe.');
    expect(html).toContain('You can have at most 3 unfinished games.');
    expect(html).toContain('Your name');
    expect(html).toContain('Game code');
    expect(html).toContain('ABCD');
    expect(html).toContain('Connecting…');
    expect(html).toContain('That game is no longer available.');
    expect(html).toContain('href="/"');
    expect(html).toContain('aria-label="Back to homepage"');
    expect(html).not.toContain('>Back to homepage<');
  });

  it('renders Catan and Rails through the shared GameEntrance orchestrator', () => {
    const api = {
      connected: true,
      error: null,
      createRoom: async () => null,
      joinRoom: async () => null,
      resume: async () => null,
    };
    const catan = renderToStaticMarkup(
      <GameEntrance
        api={api}
        savedSeats={() => ({})}
        maxUnfinishedRooms={10}
        roomCodeErrorText="Enter the four-letter code."
        translateError={(message) => message}
        wordmark="Catan"
        wordmarkAccent="a"
        lede="Settle the island."
        nameLabel="Your name"
        namePlaceholder="Ann"
        startLabel="Start a new game"
        joinDividerLabel="or join one"
        codeLabel="Game code"
        joinLabel="Join game"
        resumeLabel="Resume"
        resumeSectionLabel="lobbies"
        text={getBogaEntranceLobbyText('en')}
        maxPlayers={4}
        connectingText="Connecting…"
      />,
    );
    const rails = renderToStaticMarkup(
      <GameEntrance
        api={api}
        savedSeats={() => ({})}
        maxUnfinishedRooms={3}
        roomCodeErrorText="Enter the four-letter code."
        translateError={(message) => message}
        wordmark="Rails"
        artworkUrl="/rails.png"
        artworkAlt="Rails"
        lede="Build train routes."
        nameLabel="Your name"
        namePlaceholder="Ann"
        startLabel="Start a new game"
        joinDividerLabel="or join one"
        codeLabel="Game code"
        joinLabel="Join game"
        resumeLabel="Resume"
        resumeSectionLabel="lobbies"
        text={getBogaEntranceLobbyText('en')}
        maxPlayers={5}
        connectingText="Connecting…"
      />,
    );

    expect(catan).toContain('C');
    expect(catan).toContain('text-(--grain)');
    expect(catan).toContain('tan');
    expect(catan).toContain('Settle the island.');
    expect(rails).toContain('/rails.png');
    expect(rails).toContain('Rails');
  });
});

describe('top bar pieces', () => {
  it('renders every slot in order', () => {
    const html = renderToStaticMarkup(
      <TopBar title={<b>Game</b>} room="ABCD" players={<i>players</i>} status={<TurnPill mine>Your turn</TurnPill>}>
        <ExitButton label="Leave" onClick={() => {}} />
      </TopBar>,
    );
    const order = ['Game', 'ABCD', 'players', 'Your turn', 'Leave'].map((text) => html.indexOf(text));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('renders compact primary actions and an accessible overflow menu', () => {
    const html = renderToStaticMarkup(
      <TopBar
        title={<b>Game</b>}
        status={<TurnPill mine>Go</TurnPill>}
        compactPrimaryActions={<SoundButton on label="Mute" onClick={() => {}} />}
        compactMenuLabel="Open game menu"
        compactMenuItems={[
          { label: 'Event log', onClick: () => {} },
          { label: 'Help', onClick: () => {} },
        ]}
      >
        <ExitButton label="Leave" onClick={() => {}} />
      </TopBar>,
    );

    expect(html).toContain('boga-topbar-primary');
    expect(html).toContain('boga-topbar-menu');
    expect(html).toContain('aria-label="Open game menu"');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
  });

  it('uses the label as tooltip and accessible name, and flags a muted sound button', () => {
    const html = renderToStaticMarkup(<SoundButton on={false} label="Turn sound on" onClick={() => {}} />);
    expect(html).toContain('title="Turn sound on"');
    expect(html).toContain('aria-label="Turn sound on"');
    expect(html).toContain('aria-pressed="true"');
  });

  it('marks your turn on the pill', () => {
    expect(renderToStaticMarkup(<TurnPill mine>Go</TurnPill>)).toContain('data-mine="true"');
    expect(renderToStaticMarkup(<TurnPill mine={false}>Wait</TurnPill>)).toContain('data-mine="false"');
  });

  it('can be a short word button', () => {
    expect(renderToStaticMarkup(<TextButton label="Switch view" onClick={() => {}}>3D</TextButton>)).toContain('>3D<');
  });
});

describe('player chips', () => {
  it('flags the active and offline players and shows stats and badges', () => {
    const html = renderToStaticMarkup(
      <PlayerStrip
        label="Players"
        players={[
          { ...player, youLabel: 'you', badges: ['Road'], stats: [{ value: 4, label: 'cards' }] },
          { ...player, id: 'p2', name: 'Bob', active: false, offline: true, offlineLabel: 'offline' },
        ]}
      />,
    );
    expect(html).toContain('data-player="p1" data-active="true" data-offline="false"');
    expect(html).toContain('data-player="p2" data-active="false" data-offline="true"');
    expect(html).toContain('>you<');
    expect(html).toContain('>Road<');
    expect(html).toContain('>cards<');
    expect(html).toContain('title="offline"');
    expect(html).toContain('aria-label="offline"');
  });

  it('hides the stats line on phones unless asked to keep it', () => {
    const hidden = renderToStaticMarkup(<PlayerStrip label="P" players={[player]} />);
    const kept = renderToStaticMarkup(<PlayerStrip label="P" players={[player]} showStatsOnCompact />);
    expect(hidden).toContain('compact:hidden');
    expect(kept).not.toContain('compact:hidden');
  });
});
