import type { Card } from '../../shared/cards';
import { useI18n } from '../i18n';
import { CardView } from './Card';

type Props = {
  cards: Card[];
  /** The card picked locally but not necessarily sent yet. */
  selected: Card | null;
  /** The card the server has recorded for this turn. */
  locked: Card | null;
  onSelect: (card: Card) => void;
  disabled?: boolean;
};

export function Hand({ cards, selected, locked, onSelect, disabled }: Props) {
  const { t } = useI18n();

  return (
    <div className="hand" aria-label={t('yourHand')}>
      <div className="hand-title">{t('yourHand')} ({cards.length})</div>
      <div className="hand-cards">
        {cards.map((card) => {
          const isSelected = selected === card;
          const isLocked = locked === card;
          return (
            <button
              key={card}
              type="button"
              className={`hand-card${isSelected ? ' selected' : ''}${isLocked ? ' locked' : ''}`}
              onClick={() => onSelect(card)}
              disabled={disabled}
              aria-pressed={isSelected}
              aria-label={`${t('card')} ${card}${isLocked ? `, ${t('playedThisTurn')}` : isSelected ? `, ${t('selected')}` : ''}`}
            >
              <CardView card={card} w="var(--cw-hand)" />
              {isLocked && <span className="hand-badge">{t('played')}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
