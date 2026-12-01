import type { PlayerView } from '../../shared/redact';
import type { PlayerId } from '../../shared/types';
import { CARD_TYPES, CARD_VALUES, DECK, valueOf, type Card as CardType } from '../../shared/cards';
import { describeEvent } from '../events';
import { cardName, useI18n, type TranslationKey } from '../i18n';
import { Card } from './Card';
import { Dialog } from './Dialog';

export function HelpDialog({ onClose }: { onClose: () => void }) {
  const { t, language } = useI18n();
  return (
    <Dialog title={t('help')} onClose={onClose}>
      <ol className="help-list">
        {(['help1', 'help2', 'help3', 'help4', 'help5', 'help6'] as const).map((key) => (
          <li key={key}>{t(key)}</li>
        ))}
      </ol>
      <p className="dialog-note">{t('helpTap')}</p>
      <h3 className="dialog-label">{t('cardReference')}</h3>
      <ul className="card-reference">
        {CARD_TYPES.slice()
          .reverse()
          .map((card: CardType) => (
            <li key={card}>
              <b>{CARD_VALUES[card]}</b>
              <span>
                <strong>{cardName(card, language)}</strong>{' '}
                <small>{t('copies', { count: DECK.filter((entry) => entry === card).length })}</small>
                <br />
                {t(`effect${card}` as TranslationKey)}
              </span>
            </li>
          ))}
      </ul>
    </Dialog>
  );
}

export function LogDialog({
  view,
  me,
  onClose,
}: {
  view: PlayerView;
  me: PlayerId | null;
  onClose: () => void;
}) {
  const { t, language } = useI18n();
  const events = view.events.map((event, index) => ({ event, index })).reverse();
  return (
    <Dialog title={t('eventLog')} onClose={onClose} className="log-dialog">
      {events.length === 0 ? (
        <p className="dialog-note">{t('noEvents')}</p>
      ) : (
        <ol className="event-list">
          {events.map(({ event, index }) => (
            <li key={index}>
              <span>{describeEvent(event, view, me, language, t).text}</span>
              <small>
                {t('round')} {event.round} · {t('turn')} {event.turn}
              </small>
            </li>
          ))}
        </ol>
      )}
    </Dialog>
  );
}

export function ResultsDialog({
  view,
  onClose,
  onNextRound,
  onLeave,
}: {
  view: PlayerView;
  onClose: () => void;
  onNextRound: () => void;
  onLeave: () => void;
}) {
  const { t, language } = useI18n();
  const finished = view.phase === 'finished';
  const playing = view.phase === 'playing';
  const winners = finished ? view.winners : view.roundWinners;
  const nameOf = (id: PlayerId) => view.players.find((player) => player.id === id)?.name ?? t('playerFallback');
  const lastEnd = [...view.events].reverse().find((event) => event.kind === 'roundEnd');
  const finals = lastEnd?.kind === 'roundEnd' ? (lastEnd.finals ?? []) : [];

  let reason: string | null = null;
  if (!playing && lastEnd?.kind === 'roundEnd') {
    if (lastEnd.reason === 'elimination') reason = t('decidedByElimination');
    else {
      const best = Math.max(...finals.map((entry) => valueOf(entry.card)));
      const contenders = finals.filter((entry) => valueOf(entry.card) === best);
      reason =
        contenders.length === 1
          ? t('decidedByCard')
          : lastEnd.winners.length === 1
            ? t('decidedByDiscards')
            : t('decidedByShare');
    }
  }

  const title = finished
    ? t('matchOver')
    : playing
      ? t('scores')
      : `${t('round')} ${view.round} · ${t('roundOver')}`;
  return (
    <Dialog title={title} onClose={onClose} className="results-dialog">
      {!playing && (
        <p className="result-winner">
          <span>{winners.length > 1 ? t('winners') : t('winner')}</span>
          <strong>{winners.map(nameOf).join(', ')}</strong>
        </p>
      )}
      {reason && <p className="dialog-note">{reason}</p>}
      {playing && <p className="dialog-note">{t('tokenTarget', { count: view.tokenTarget })}</p>}

      <div className="score-list">
        {view.players.map((player) => (
          <div key={player.id} className={!playing && winners.includes(player.id) ? 'is-winner' : ''}>
            <span>{player.name}</span>
            <b>
              {player.tokens} / {view.tokenTarget}
            </b>
          </div>
        ))}
      </div>

      {finals.length > 0 && (
        <>
          <h3 className="dialog-label">{t('finalHands')}</h3>
          <div className="revealed-hands">
            {finals.map((entry) => (
              <div key={entry.playerId}>
                <span>
                  <strong>{nameOf(entry.playerId)}</strong>
                  <small>
                    {' '}
                    {t('holds')} {cardName(entry.card, language)} · {t('discardTotal', { total: entry.discardTotal })}
                  </small>
                </span>
                <Card card={entry.card} size="compact" />
              </div>
            ))}
          </div>
        </>
      )}

      <div className="dialog-actions">
        {view.phase === 'roundOver' && view.legal.nextRound && (
          <button type="button" className="btn-brass" onClick={onNextRound}>
            {t('startNextRound')}
          </button>
        )}
        {view.phase === 'roundOver' && !view.legal.nextRound && view.nextRoundBy && (
          <p className="dialog-note">{t('waitingForStarter', { name: nameOf(view.nextRoundBy) })}</p>
        )}
        {finished && (
          <button type="button" className="btn-brass" onClick={onLeave}>
            {t('leaveMenu')}
          </button>
        )}
        <button type="button" className="btn-wood" onClick={onClose}>
          {t('close')}
        </button>
      </div>
    </Dialog>
  );
}
