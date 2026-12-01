import { appUrl } from '@boga/game-client';
import type { Card, CharacterName, Role } from '../../shared/types';
import {
  cardDescription,
  cardName,
  characterDescription,
  characterName,
  roleObjective,
  roleName,
  type Language,
} from '../i18n';

export type CardSize = 'hand' | 'choice' | 'table' | 'inspect';

export function cardAssetName(name: string): string {
  const aliases: Record<string, string> = {
    'Bang!': 'bang',
    'Missed!': 'missed',
    'Lightning': 'lightning',
    'General Store': 'general_store',
    'Wells Fargo': 'wells_fargo',
    'Rev. Carabine': 'rev_carabine',
  };
  if (aliases[name]) return aliases[name];
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function rankLabel(value: number): string {
  if (value === 11) return 'J';
  if (value === 12) return 'Q';
  if (value === 13) return 'K';
  if (value === 14) return 'A';
  return String(value);
}

function suitGlyph(suit: Card['suit']): string {
  if (suit === 'hearts') return '♥';
  if (suit === 'diamonds') return '♦';
  if (suit === 'clubs') return '♣';
  return '♠';
}

export function PlayingCard({
  card,
  language,
  size = 'hand',
  selected = false,
  highlighted = false,
  disabled = false,
  onClick,
}: {
  card: Card;
  language: Language;
  size?: CardSize;
  selected?: boolean;
  highlighted?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const title = cardName(card.name, language);
  const description = cardDescription(card.name, language);
  const suit = suitGlyph(card.suit);
  const rank = rankLabel(card.value);
  const red = card.suit === 'hearts' || card.suit === 'diamonds';
  const className = `bang-playing-card size-${size} ${selected ? 'is-selected' : ''} ${highlighted ? 'is-highlighted' : ''} ${card.type.toLowerCase()}`;
  const content = (
    <>
      <span className="bang-playing-title">{title}</span>
      <img
        className="bang-playing-art"
        src={appUrl(`/cards/${cardAssetName(card.name)}.webp`)}
        alt=""
        draggable={false}
      />
      {(size === 'choice' || size === 'inspect') && (
        <span className="bang-playing-description">{description}</span>
      )}
      <span
        className={`bang-playing-rank ${red ? 'is-red' : ''}`}
        aria-label={`${rank} of ${card.suit}`}
      >
        {rank}{suit}
      </span>
      {card.range && (
        <span className="bang-playing-range" aria-label={`${title} range ${card.range}`}>
          {card.range}
        </span>
      )}
      <span className="bang-playing-type">{card.type}</span>
    </>
  );

  if (!onClick) {
    return (
      <div
        className={className}
        aria-label={`${title}, ${rank} of ${card.suit}${card.range ? `, range ${card.range}` : ''}`}
      >
        {content}
      </div>
    );
  }
  return (
    <button
      type="button"
      className={className}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`${title}, ${rank} of ${card.suit}${card.range ? `, range ${card.range}` : ''}`}
      onClick={onClick}
    >
      {content}
    </button>
  );
}

export function CharacterCard({
  name,
  hpMod,
  sheriffBonus = 0,
  language,
  size = 'draft',
  selected = false,
  disabled = false,
  onClick,
}: {
  name: CharacterName;
  hpMod: number;
  sheriffBonus?: number;
  language: Language;
  size?: 'draft' | 'seat' | 'inspect';
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const hp = 4 + hpMod + sheriffBonus;
  const content = (
    <>
      <span className="bang-character-card-title">{characterName(name, language)}</span>
      <img
        className="bang-character-card-art"
        src={appUrl(`/cards/${cardAssetName(name)}.webp`)}
        alt=""
        draggable={false}
      />
      <span className="bang-character-card-hp" aria-label={`${hp} HP`}>
        {Array.from({ length: hp }, (_, index) => (
          <span key={index}>♥</span>
        ))}
      </span>
      <span className="bang-character-card-description">
        {characterDescription(name, language)}
      </span>
    </>
  );

  if (!onClick) {
    return <article className={`bang-character-card size-${size} ${selected ? 'is-selected' : ''}`}>{content}</article>;
  }
  return (
    <button
      type="button"
      className={`bang-character-card size-${size} ${selected ? 'is-selected' : ''}`}
      disabled={disabled}
      aria-pressed={selected}
      onClick={onClick}
    >
      {content}
    </button>
  );
}

export function RoleCard({
  role,
  language,
  className = '',
}: {
  role: Role;
  language: Language;
  className?: string;
}) {
  return (
    <article className={`bang-role-card ${className}`}>
      <span className="bang-role-card-title">{roleName(role, language)}</span>
      <img
        className="bang-role-card-art"
        src={appUrl(`/cards/role_${role.toLowerCase()}.webp`)}
        alt={roleName(role, language)}
        draggable={false}
      />
      <span className="bang-role-card-objective">
        {roleObjective(role, language)}
      </span>
    </article>
  );
}
