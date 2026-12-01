import { appUrl } from '@boga/game-client';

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

export function CardArt({
  name,
  className = 'bang-card-art',
}: {
  name: string;
  className?: string;
}) {
  return (
    <img
      className={className}
      src={appUrl(`/cards/${cardAssetName(name)}.webp`)}
      alt=""
      draggable={false}
    />
  );
}

export function CharacterArt({
  name,
  className = 'bang-character-art',
}: {
  name: string;
  className?: string;
}) {
  return (
    <img
      className={className}
      src={appUrl(`/cards/${cardAssetName(name)}.webp`)}
      alt=""
      draggable={false}
    />
  );
}

export function CardBack({
  className = 'bang-card-back',
  alt = 'Card back',
}: {
  className?: string;
  alt?: string;
}) {
  return (
    <img
      className={className}
      src={appUrl('/icons/cards.svg')}
      alt={alt}
      draggable={false}
    />
  );
}

export type BangIconName =
  | 'attack'
  | 'cards'
  | 'dynamite'
  | 'gun'
  | 'jail'
  | 'scope'
  | 'sheriff_star'
  | 'shield'
  | 'vision';

export function BangIcon({
  name,
  label,
  className = 'bang-icon',
}: {
  name: BangIconName;
  label: string;
  className?: string;
}) {
  return (
    <img
      className={className}
      src={appUrl(`/icons/${name}.svg`)}
      alt={label}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      draggable={false}
    />
  );
}
