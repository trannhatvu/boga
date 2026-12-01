import type { Card as CardType } from '../../shared/cards';
import { cardName, useI18n } from '../i18n';
import backImage from '../assets/cards/card_back.webp';
import guard from '../assets/cards/guard.webp';
import priest from '../assets/cards/priest.webp';
import baron from '../assets/cards/baron.webp';
import handmaid from '../assets/cards/handmaid.webp';
import prince from '../assets/cards/prince.webp';
import king from '../assets/cards/king.webp';
import countess from '../assets/cards/countess.webp';
import princess from '../assets/cards/princess.webp';

export const CARD_IMAGES: Record<CardType, string> = {
  Guard: guard,
  Priest: priest,
  Baron: baron,
  Handmaid: handmaid,
  Prince: prince,
  King: king,
  Countess: countess,
  Princess: princess,
};

export type CardSize = 'hand' | 'pile' | 'compact' | 'mini';

export function Card({
  card,
  selected = false,
  disabled = false,
  faceDown = false,
  onClick,
  size = 'hand',
  label,
  isNew = false,
}: {
  card?: CardType;
  selected?: boolean;
  disabled?: boolean;
  faceDown?: boolean;
  onClick?: () => void;
  size?: CardSize;
  label?: string;
  /** Animates the card arriving; only for cards that appeared after the screen opened. */
  isNew?: boolean;
}) {
  const { language } = useI18n();
  const name = card ? cardName(card, language) : '';
  const className = `love-card size-${size} ${selected ? 'is-selected' : ''} ${isNew ? 'is-new' : ''}`;
  const back = faceDown || !card;
  const face = back ? backImage : CARD_IMAGES[card];
  const picture = (
    <picture className="love-picture">
      <img
        className={back ? 'back-art' : className}
        src={face}
        alt={back || onClick ? '' : name}
        title={back ? undefined : name}
        draggable={false}
      />
    </picture>
  );
  // The supplied back is a portrait, so it is darkened and sealed to read as a back, not a face.
  const content = back ? (
    <span className={`${className} is-back`} aria-hidden="true">
      {picture}
    </span>
  ) : (
    picture
  );
  if (!onClick) return content;
  return (
    <button
      type="button"
      className="love-card-button"
      disabled={disabled}
      aria-pressed={selected}
      aria-label={label ?? name}
      onClick={onClick}
    >
      {content}
    </button>
  );
}
