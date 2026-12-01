import { useState } from 'react';
import { CARD_VALUES, type Card } from '../../shared/cards';
import type { PlayerView } from '../../shared/redact';
import type { PlayerId } from '../../shared/types';
import { cardName, useI18n } from '../i18n';
import { Dialog } from './Dialog';

/** The choices inside the dialog; separate so it can be rendered and tested without a portal. */
export function TargetForm({
  view,
  card,
  me,
  onCancel,
  onConfirm,
}: {
  view: PlayerView;
  card: Card;
  me: PlayerId | null;
  onCancel: () => void;
  onConfirm: (targetId: PlayerId, guess?: Card) => void;
}) {
  const { language, t } = useI18n();
  const playerIds = view.legal.targets.find((option) => option.card === card)?.playerIds ?? [];
  // Only a single possible target is chosen for the player; a guess never is.
  const [target, setTarget] = useState<PlayerId | null>(playerIds.length === 1 ? playerIds[0] : null);
  const [guess, setGuess] = useState<Card | null>(null);
  if (playerIds.length === 0) return null;

  const targetName = (id: PlayerId) =>
    id === me ? t('targetSelf') : (view.players.find((player) => player.id === id)?.name ?? t('playerFallback'));
  const ready = target !== null && (card !== 'Guard' || guess !== null);

  return (
    <>
      <p className="dialog-lede">
        {t('playCard')} · {cardName(card, language)}
      </p>
      <div className="choice-grid" role="group" aria-label={t('chooseTarget')}>
        {playerIds.map((id) => (
          <button
            type="button"
            key={id}
            className={`choice-button ${target === id ? 'is-selected' : ''}`}
            aria-pressed={target === id}
            onClick={() => setTarget(id)}
          >
            {targetName(id)}
          </button>
        ))}
      </div>
      {card === 'Guard' && (
        <>
          <h3 className="dialog-label">{t('chooseGuess')}</h3>
          <div className="choice-grid" role="group" aria-label={t('chooseGuess')}>
            {view.legal.guesses.map((option) => (
              <button
                type="button"
                key={option}
                className={`choice-button ${guess === option ? 'is-selected' : ''}`}
                aria-pressed={guess === option}
                onClick={() => setGuess(option)}
              >
                {CARD_VALUES[option]} · {cardName(option, language)}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="dialog-actions">
        <button type="button" className="btn-wood" onClick={onCancel}>
          {t('cancel')}
        </button>
        <button
          type="button"
          className="btn-brass"
          disabled={!ready}
          onClick={() => ready && onConfirm(target, guess ?? undefined)}
        >
          {t('confirmPlay')}
        </button>
      </div>
    </>
  );
}

export function TargetDialog(props: Parameters<typeof TargetForm>[0]) {
  const { t } = useI18n();
  return (
    <Dialog title={t('chooseTarget')} onClose={props.onCancel}>
      <TargetForm {...props} />
    </Dialog>
  );
}
