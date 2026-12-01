import { WifiOff } from 'lucide-react';
import { useRef } from 'react';
import type { PublicPlayer } from '../../shared/redact';
import { useI18n } from '../i18n';
import { Card } from './Card';

/** The first index of a list that appeared after the screen opened; earlier items do not animate. */
function useFirstNewIndex(length: number): number {
  const initial = useRef(length);
  return initial.current;
}

export function Seat({
  player,
  color,
  tokenTarget,
  isMe,
  active,
}: {
  player: PublicPlayer;
  color: string;
  tokenTarget: number;
  isMe: boolean;
  active: boolean;
}) {
  const { t } = useI18n();
  const firstNew = useFirstNewIndex(player.discards.length);
  return (
    <article
      className="seat"
      data-active={active}
      data-eliminated={player.eliminated}
      data-me={isMe}
      aria-label={player.name}
      style={{ ['--player-color' as string]: color }}
    >
      <header className="seat-head">
        <span className="seat-avatar" aria-hidden="true">
          {player.name.slice(0, 1).toUpperCase()}
        </span>
        <strong className="seat-name">{player.name}</strong>
        {isMe && <span className="seat-badge">{t('you')}</span>}
        {player.protected && <span className="seat-badge is-protected">{t('protected')}</span>}
        {player.eliminated && <span className="seat-badge is-out">{t('eliminated')}</span>}
        {!player.connected && <WifiOff size={13} aria-label={t('offline')} />}
        <span className="seat-score" title={t('tokenTarget', { count: tokenTarget })}>
          {player.tokens}/{tokenTarget}
        </span>
      </header>
      <div className="seat-body">
        {!isMe && player.handCount > 0 && (
          <div className="seat-hand" role="img" aria-label={`${player.handCount} ${t(player.handCount === 1 ? 'card' : 'cards')}`}>
            {Array.from({ length: player.handCount }, (_, index) => (
              <Card key={index} faceDown size="mini" />
            ))}
          </div>
        )}
        <ol className="seat-discards" aria-label={isMe ? t('yourDiscards') : t('discard')}>
          {player.discards.length === 0 && <li className="seat-none">{t('noDiscards')}</li>}
          {player.discards.map((card, index) => (
            <li key={`${card}-${index}`}>
              <Card card={card} size="mini" isNew={index >= firstNew} />
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}
