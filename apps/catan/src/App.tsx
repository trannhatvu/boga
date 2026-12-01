import { useEffect, useRef, useState } from 'react';
import { BoardView, useBoardMode } from './board3d/BoardView';
import { useGame } from './net/useGame';
import { Entrance } from './ui/Entrance';
import { HandBar, type Pending } from './ui/HandBar';
import { Lobby } from './ui/Lobby';
import { Bank, playerChips } from './ui/Rail';
import { CardFlights } from './ui/CardFlights';
import { detectRoll, detectSoundCues, type RollFx } from './fx/events';
import type { PlayerView } from '../shared/redact';
import { musicSceneFor } from './audio/music';
import { useBackgroundMusic } from './audio/useMusic';
import { useSound } from './audio/useSound';
import { ExitButton, LogButton, MusicButton, PlayerStrip, RoomCode, SoundButton, TextButton, TopBar, TurnPill } from '@boga/game-ui';
import { useI18n, translateServerMessage } from './i18n';
import {
  DevCardModal,
  LogModal,
  DiscardModal,
  StealModal,
  TradeModal,
  TradeOfferModal,
  AbandonedModal,
  QuitGameModal,
  WinnerModal,
  useEscape,
} from './ui/Modals';

export default function App() {
  const api = useGame();
  const music = useBackgroundMusic(musicSceneFor(api.room?.started ?? false, api.view));

  if (!api.room) return <Entrance api={api} />;
  if (!api.room.started || !api.view) return <Lobby api={api} />;
  return <Game api={api} music={music} />;
}

function Game({
  api,
  music,
}: {
  api: ReturnType<typeof useGame>;
  music: ReturnType<typeof useBackgroundMusic>;
}) {
  const view = api.view!;
  const [pending, setPending] = useState<Pending>(null);
  const [showTrade, setShowTrade] = useState(false);
  const [showCards, setShowCards] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const boardMode = useBoardMode();
  const sound = useSound();
  const roll = useRoll(view);
  const previousSoundView = useRef<PlayerView | null>(null);
  const { language, setLanguage, t } = useI18n();

  useEffect(() => {
    const cues = detectSoundCues(previousSoundView.current, view);
    previousSoundView.current = view;
    cues.forEach(sound.play);
  }, [sound.play, view]);

  // Some prompts are not optional: during setup and after a 7 the game is
  // waiting on one specific click, so the board asks for it directly.
  const forced: Pending =
    view.moves.isMyTurn && view.phase === 'setup'
      ? view.setup?.placing === 'road'
        ? 'road'
        : 'settlement'
      : view.moves.isMyTurn && view.phase === 'movingRobber'
        ? 'robber'
        : view.moves.isMyTurn && view.phase === 'main' && view.freeRoads > 0
          ? 'road'
          : null;

  const active = forced ?? pending;

  // Drop a half-finished choice whenever the game moves on without it.
  useEffect(() => {
    if (view.phase !== 'main') setPending(null);
  }, [view.phase, view.turn]);

  useEffect(() => {
    if (view.trade === null) setShowTrade(false);
  }, [view.trade]);

  useEffect(() => {
    if (view.moves.mustAnswerCounter) setShowTrade(true);
  }, [view.moves.mustAnswerCounter]);

  useEffect(() => {
    if (view.phase === 'finished') setShowQuitConfirm(false);
  }, [view.phase]);

  // Rejected actions surface as a short toast rather than a blocking dialog.
  useEffect(() => {
    if (!api.error) return;
    const timer = setTimeout(api.dismissError, 3500);
    return () => clearTimeout(timer);
  }, [api.error, api.dismissError]);

  useEscape(() => {
    setPending(null);
    setShowTrade(false);
    setShowCards(false);
    setShowLog(false);
    setShowQuitConfirm(false);
  });

  const current = view.players.find((p) => p.id === view.currentPlayerId);
  const turnText =
    view.phase === 'finished'
      ? t('gameOver')
      : view.phase === 'initiative'
        ? view.moves.isMyTurn
          ? t('yourRoll')
          : t('playerRolling', { name: current?.name ?? t('playerFallback') })
        : view.moves.isMyTurn
          ? t('yourTurn')
          : t('playerTurn', { name: current?.name ?? t('playerFallback') });

  return (
    <div className="game grid h-full grid-cols-[var(--rail)_1fr] grid-rows-[auto_minmax(0,1fr)] bg-[linear-gradient(180deg,var(--sea-deep),var(--sea-abyss))] [grid-template-areas:'top_top'_'rail_board'] compact:grid-cols-1 compact:grid-rows-[auto_minmax(0,1fr)_auto] compact:[grid-template-areas:'top'_'board'_'rail'] landscape-short:grid-cols-[1fr_290px] landscape-short:grid-rows-[auto_minmax(0,1fr)] landscape-short:[grid-template-areas:'top_top'_'board_rail']">
      <TopBar
        className="[grid-area:top]"
        title={
          <h1 className="wordmark m-0 text-[22px] compact:text-[19px]">
            Cat<span>a</span>n
          </h1>
        }
        room={
          <>
            <RoomCode>{api.room!.code}</RoomCode>
            {!api.connected && <RoomCode>{t('reconnecting')}</RoomCode>}
          </>
        }
        players={<PlayerStrip label={t('players')} players={playerChips(view, api.me, t, language)} />}
        status={
          <TurnPill mine={view.moves.isMyTurn && view.phase !== 'finished'} color={current?.color ?? 'transparent'}>
            {turnText}
          </TurnPill>
        }
        compactMenuLabel={t('menu')}
        compactMenuItems={[
          ...(api.room?.paused && api.room.hostId === api.me
            ? [
                { label: t('resumePaused'), onClick: () => api.emit('game:resume') },
                { label: t('endPaused'), onClick: () => api.emit('game:end') },
              ]
            : []),
          { label: sound.error ?? t(sound.preferences.enabled ? 'muteSounds' : 'enableSounds'), onClick: () => void sound.toggleEnabled() },
          { label: music.error ?? t(music.preferences.enabled ? 'pauseMusic' : 'playMusic'), onClick: () => void music.toggleEnabled() },
          ...(boardMode.canToggle
            ? [{ label: boardMode.is3d ? '2D' : '3D', onClick: boardMode.toggle }]
            : []),
          { label: t('eventLog'), onClick: () => setShowLog(true) },
          { label: language === 'vi' ? 'VI' : 'EN', onClick: () => setLanguage(language === 'vi' ? 'en' : 'vi') },
          {
            label: view.moves.canAbandon ? t('quitGameHint') : t('backToMainMenuHint'),
            onClick: () => (view.moves.canAbandon ? setShowQuitConfirm(true) : api.leave()),
            disabled: view.moves.canAbandon && !api.connected,
          },
        ]}
      >
        {api.room?.paused && api.room.hostId === api.me && (
          <>
            <TextButton label={t('resumePaused')} onClick={() => api.emit('game:resume')}>{t('resumePaused')}</TextButton>
            <TextButton label={t('endPaused')} onClick={() => api.emit('game:end')}>{t('endPaused')}</TextButton>
          </>
        )}
        <SoundButton
          on={sound.preferences.enabled}
          label={sound.error ?? t(sound.preferences.enabled ? 'muteSounds' : 'enableSounds')}
          onClick={() => void sound.toggleEnabled()}
        />
        <MusicButton
          on={music.preferences.enabled}
          label={music.error ?? t(music.preferences.enabled ? 'pauseMusic' : 'playMusic')}
          onClick={() => void music.toggleEnabled()}
        />
        {boardMode.canToggle && (
          <TextButton label={t('switchBoardView')} onClick={boardMode.toggle}>
            {boardMode.is3d ? '2D' : '3D'}
          </TextButton>
        )}
        <LogButton label={t('eventLog')} onClick={() => setShowLog(true)} />
        <TextButton label={t('language')} onClick={() => setLanguage(language === 'vi' ? 'en' : 'vi')}>
          {language === 'vi' ? 'VI' : 'EN'}
        </TextButton>
        <ExitButton
          label={view.moves.canAbandon ? t('quitGameHint') : t('backToMainMenuHint')}
          disabled={view.moves.canAbandon && !api.connected}
          onClick={() => (view.moves.canAbandon ? setShowQuitConfirm(true) : api.leave())}
        />
      </TopBar>

      <main className="relative grid min-h-0 place-items-center overflow-hidden p-3 [grid-area:board] compact:p-0.5">
        <BoardView
          is3d={boardMode.is3d}
          roll={roll}
          view={view}
          pending={active}
          onVertex={(vertex) => {
            if (view.phase === 'setup') api.send({ type: 'placeSetupSettlement', vertex });
            else if (active === 'city') api.send({ type: 'buildCity', vertex });
            else api.send({ type: 'buildSettlement', vertex });
            setPending(null);
          }}
          onEdge={(edge) => {
            if (view.phase === 'setup') api.send({ type: 'placeSetupRoad', edge });
            else api.send({ type: 'buildRoad', edge });
            setPending(null);
          }}
          onHex={(hex) => {
            api.send({ type: 'moveRobber', hex });
            setPending(null);
          }}
        />
      </main>

      <aside className="rail flex min-h-0 flex-col overflow-y-auto border-r-2 border-(--brass-dark) [background:var(--wood)] [grid-area:rail] compact:overflow-y-visible compact:border-t-2 compact:border-r-0 landscape-short:overflow-y-auto landscape-short:border-t-0 landscape-short:border-r-0 landscape-short:border-l-2">
        <Bank view={view} />
        <HandBar
          view={view}
          rollId={roll?.id ?? 0}
          pending={active}
          setPending={setPending}
          onRollForStart={() => api.send({ type: 'rollForStart' })}
          onRoll={() => api.send({ type: 'rollDice' })}
          onEndTurn={() => api.send({ type: 'endTurn' })}
          onBuyDevCard={() => api.send({ type: 'buyDevCard' })}
          openTrade={() => setShowTrade(true)}
          openCards={() => setShowCards(true)}
        />
      </aside>

      <CardFlights roll={roll} me={api.me} />

      <DiscardModal view={view} send={api.send} />
      <StealModal view={view} send={api.send} />
      <TradeOfferModal view={view} send={api.send} />
      {showTrade && <TradeModal view={view} send={api.send} onClose={() => setShowTrade(false)} />}
      {showLog && <LogModal view={view} onClose={() => setShowLog(false)} />}
      {showCards && <DevCardModal view={view} send={api.send} onClose={() => setShowCards(false)} />}
      {showQuitConfirm && view.moves.canAbandon && (
        <QuitGameModal
          onCancel={() => setShowQuitConfirm(false)}
          onConfirm={() => api.send({ type: 'abandonGame' })}
        />
      )}
      <WinnerModal view={view} onLeave={api.leave} />
      <AbandonedModal view={view} onLeave={api.leave} />

      {api.error && (
        <div className="toast" role="status" onClick={api.dismissError}>
          {translateServerMessage(api.error, language)}
        </div>
      )}
    </div>
  );
}

/** The most recent roll seen in this tab, as something the board and overlay can animate. */
function useRoll(view: PlayerView): RollFx | null {
  const prev = useRef<PlayerView | null>(null);
  const [roll, setRoll] = useState<RollFx | null>(null);
  useEffect(() => {
    const ev = detectRoll(prev.current, view);
    prev.current = view;
    if (ev) setRoll((r) => ({ ...ev, id: (r?.id ?? 0) + 1 }));
  }, [view]);
  return roll;
}
