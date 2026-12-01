import {
  ExitButton,
  HelpButton,
  IconButton,
  LogButton,
  MusicButton,
  PlayerStrip,
  RoomCode,
  SoundButton,
  TextButton,
  TopBar,
  TurnPill,
  type PlayerChipData,
} from '@boga/game-ui';
import { BOGA_PLAYER_COLORS } from '@boga/game-core';
import { Trophy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CARD_VALUES, type Card as CardType } from '../../shared/cards';
import type { PlayerId } from '../../shared/types';
import type { GameApi } from '../net/useGame';
import { cardName, translateServerMessage, useI18n } from '../i18n';
import { useGameSounds, useMusic, useSoundEnabled } from '../sound';
import { Card } from './Card';
import { HelpDialog, LogDialog, ResultsDialog } from './Dialogs';
import { Table } from './Table';
import { TargetDialog } from './TargetDialog';

type DialogName = 'help' | 'log' | 'results' | null;

export function Game({ api }: { api: GameApi }) {
  const { language, toggleLanguage, t } = useI18n();
  const view = api.view!;
  const room = api.room!;
  const me = api.me;
  const [selected, setSelected] = useState<CardType | null>(null);
  const [chooseTarget, setChooseTarget] = useState(false);
  const [dialog, setDialog] = useState<DialogName>(null);
  const [soundEnabled, toggleSound] = useSoundEnabled();
  const [musicEnabled, toggleMusic] = useMusic();
  const myTurn = view.phase === 'playing' && view.currentPlayerId === me;
  useGameSounds(view.events, me, myTurn, soundEnabled);

  useEffect(() => {
    if (selected && !view.legal.cards.includes(selected)) {
      setSelected(null);
      setChooseTarget(false);
    }
  }, [selected, view.legal.cards]);

  // The result opens by itself once; it can always be reopened from the Scores button.
  useEffect(() => {
    if (view.phase !== 'playing') setDialog('results');
  }, [view.phase, view.round]);

  useEffect(() => {
    if (!api.error) return;
    const timer = setTimeout(api.dismissError, 4000);
    return () => clearTimeout(timer);
  }, [api.error, api.dismissError]);

  const nameOf = (id: PlayerId) => view.players.find((player) => player.id === id)?.name ?? t('playerFallback');
  const current = view.players.find((player) => player.id === view.currentPlayerId);
  const colorOf = (seat: number) => BOGA_PLAYER_COLORS[seat % BOGA_PLAYER_COLORS.length];
  const status =
    view.phase === 'finished'
      ? t('matchOver')
      : view.phase === 'roundOver'
        ? t('roundOver')
        : myTurn
          ? t('yourTurn')
          : t('playerTurn', { name: current?.name ?? t('playerFallback') });

  const chips: PlayerChipData[] = view.players.map((player) => ({
    id: player.id,
    name: player.name,
    color: colorOf(player.seat),
    score: `${player.tokens}/${view.tokenTarget}`,
    active: view.phase === 'playing' && player.id === view.currentPlayerId,
    offline: !player.connected,
    youLabel: player.id === me ? t('you') : undefined,
    // Protection is shown on the seat; the chip keeps to short badges so the bar stays on one row.
    badges: player.eliminated ? [t('eliminated')] : [],
    stats: [{ value: player.handCount, label: t(player.handCount === 1 ? 'card' : 'cards'), title: t('handOf', { name: player.name }) }],
    offlineLabel: t('offline'),
  }));

  function play(card: CardType): void {
    const option = view.legal.targets.find((candidate) => candidate.card === card);
    if (option?.playerIds.length) {
      setChooseTarget(true);
      return;
    }
    api.send({ type: 'play', card });
    setSelected(null);
  }

  function pick(card: CardType): void {
    if (selected === card) play(card);
    else setSelected(card);
  }

  const roundOver = view.phase === 'roundOver';
  let hint = t('selectCard');
  if (view.phase === 'finished') hint = t('matchOver');
  else if (roundOver) hint = t('roundWonBy', { names: view.roundWinners.map(nameOf).join(', ') });
  else if (myTurn) hint = t('yourTurnHint');
  else hint = t('waitingFor', { name: current?.name ?? t('playerFallback') });

  return (
    <div className="love-shell" data-players={view.players.length}>
      <TopBar
        title={<h1 className="wordmark love-wordmark">Love Letter</h1>}
        room={
          <>
            <RoomCode>{room.code}</RoomCode>
            {!api.connected && <RoomCode>{t('reconnecting')}</RoomCode>}
          </>
        }
        players={
          <div className="love-strip">
            <PlayerStrip label={t('players')} players={chips} />
          </div>
        }
        status={
          <TurnPill mine={myTurn} color={current ? colorOf(current.seat) : undefined}>
            {status}
          </TurnPill>
        }
        compactMenuLabel={t('actions')}
        compactMenuItems={[
          ...(room.paused && room.hostId === me
            ? [
                { label: t('resumePaused'), onClick: () => api.emit('game:resume') },
                { label: t('endPaused'), onClick: () => api.emit('game:end') },
              ]
            : []),
          { label: soundEnabled ? t('soundOff') : t('soundOn'), onClick: toggleSound },
          { label: musicEnabled ? t('musicOff') : t('musicOn'), onClick: toggleMusic },
          { label: t('scores'), onClick: () => setDialog('results') },
          { label: t('eventLog'), onClick: () => setDialog('log') },
          { label: t('help'), onClick: () => setDialog('help') },
          { label: language === 'en' ? 'VI' : 'EN', onClick: toggleLanguage },
          { label: t('leaveMenu'), onClick: api.leave },
        ]}
      >
        {room.paused && room.hostId === me && (
          <>
            <TextButton label={t('resumePaused')} onClick={() => api.emit('game:resume')}>{t('resumePaused')}</TextButton>
            <TextButton label={t('endPaused')} onClick={() => api.emit('game:end')}>{t('endPaused')}</TextButton>
          </>
        )}
        <SoundButton on={soundEnabled} label={soundEnabled ? t('soundOff') : t('soundOn')} onClick={toggleSound} />
        <MusicButton on={musicEnabled} label={musicEnabled ? t('musicOff') : t('musicOn')} onClick={toggleMusic} />
        <IconButton label={t('scores')} onClick={() => setDialog('results')}>
          <Trophy size={18} strokeWidth={1.8} aria-hidden />
        </IconButton>
        <LogButton label={t('eventLog')} onClick={() => setDialog('log')} />
        <HelpButton label={t('help')} onClick={() => setDialog('help')} />
        {/* The name starts with the visible text, as WCAG 2.5.3 asks. */}
        <TextButton
          label={`${language === 'en' ? 'VI' : 'EN'} · ${language === 'en' ? t('switchToVi') : t('switchToEn')}`}
          onClick={toggleLanguage}
        >
          {language === 'en' ? 'VI' : 'EN'}
        </TextButton>
        <ExitButton label={t('leaveMenu')} onClick={api.leave} />
      </TopBar>

      <main className="love-grid">
        <aside className="game-rail">
          <section className="panel rail-panel hand-panel" aria-label={t('yourHand')}>
            <h2>{t('yourHand')}</h2>
            <div className="hand-cards">
              {view.you?.hand.map((card, index) => (
                <div key={`${card}-${index}`} className="hand-slot">
                  <Card
                    card={card}
                    selected={selected === card}
                    disabled={!view.legal.cards.includes(card)}
                    onClick={() => pick(card)}
                  />
                  {language === 'vi' && (
                    <span className="card-caption">
                      {CARD_VALUES[card]} · {cardName(card, language)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="panel rail-panel action-panel" aria-label={t('actions')}>
            <h2>{t('actions')}</h2>
            <p>{hint}</p>
            {roundOver && view.legal.nextRound && (
              <button type="button" className="btn-brass w-full" onClick={() => api.send({ type: 'nextRound' })}>
                {t('startNextRound')}
              </button>
            )}
            {roundOver && !view.legal.nextRound && view.nextRoundBy && (
              <p>{t('waitingForStarter', { name: nameOf(view.nextRoundBy) })}</p>
            )}
            {view.phase === 'playing' && (
              <button
                type="button"
                className="btn-brass w-full"
                disabled={!selected || !view.legal.cards.includes(selected)}
                onClick={() => selected && play(selected)}
              >
                {selected ? `${t('playCard')}: ${cardName(selected, language)}` : t('playCard')}
              </button>
            )}
          </section>

          <section className="panel rail-panel knowledge-panel" aria-label={t('privateKnowledge')}>
            <h2>{t('privateKnowledge')}</h2>
            {view.sightings.length === 0 ? (
              <p className="rail-empty">{t('noPrivateKnowledge')}</p>
            ) : (
              <ul>
                {view.sightings
                  .map((note, index) => ({ note, index }))
                  .reverse()
                  .map(({ note, index }) => (
                    <li key={index} data-stale={note.stale}>
                      {t(note.stale ? 'noteStale' : 'noteCurrent', {
                        name: nameOf(note.targetId),
                        card: cardName(note.card, language),
                      })}
                    </li>
                  ))}
              </ul>
            )}
          </section>
        </aside>

        <section className="game-board">
          <div className="board-status">
            <span>
              {t('round')} {view.round}
            </span>
            <span>
              {t('turn')} {view.turn}
            </span>
            <span>{t('tokenTarget', { count: view.tokenTarget })}</span>
          </div>
          <Table view={view} me={me} />
        </section>
      </main>

      {chooseTarget && selected && (
        <TargetDialog
          view={view}
          card={selected}
          me={me}
          onCancel={() => setChooseTarget(false)}
          onConfirm={(targetId, guess) => {
            api.send({ type: 'play', card: selected, targetId, guess });
            setChooseTarget(false);
            setSelected(null);
          }}
        />
      )}
      {dialog === 'help' && <HelpDialog onClose={() => setDialog(null)} />}
      {dialog === 'log' && <LogDialog view={view} me={me} onClose={() => setDialog(null)} />}
      {dialog === 'results' && (
        <ResultsDialog
          view={view}
          onClose={() => setDialog(null)}
          onNextRound={() => {
            api.send({ type: 'nextRound' });
            setDialog(null);
          }}
          onLeave={api.leave}
        />
      )}
      {api.error && (
        <div className="game-toast" role="alert">
          <span>{translateServerMessage(api.error, language)}</span>
          <button type="button" className="icon-button" onClick={api.dismissError} aria-label={t('close')}>
            <X size={16} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
