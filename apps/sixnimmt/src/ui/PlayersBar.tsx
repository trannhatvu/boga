import { Check } from 'lucide-react';
import type { PlayerView } from '../../shared/redact';
import type { PlayerId } from '../../shared/types';
import { getBogaEntranceLobbyText } from '@boga/game-core';
import { useI18n } from '../i18n';
import { Bulls, CardBack, CardView } from './Card';

/** Who is at the table: score, and whether they have picked this turn. Never which card. */
export function PlayersBar({ view, me, busy }: { view: PlayerView; me: PlayerId | null; busy: boolean }) {
  const { language, t } = useI18n();
  const common = getBogaEntranceLobbyText(language);

  return (
    <ul className="players" aria-label={t('players')}>
      {view.players.map((p) => {
        const choosing = view.phase === 'choosing' && !busy;
        const picking = view.picking === p.id && !busy;
        return (
          <li key={p.id} className={`player${p.id === me ? ' me' : ''}${picking ? ' picking' : ''}${p.connected ? '' : ' offline'}`}>
            <span className="player-name">{p.name}</span>
            <Bulls n={p.score} />
            {choosing && (p.hasChosen ? <CardBack w="18px" /> : <span className="dots" />)}
            {choosing && p.hasChosen && <Check size={12} aria-label={t('picked')} />}
            {picking && <span className="player-tag">{t('row')}</span>}
            {!p.connected && <span className="player-tag">{common.offline}</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** The cards of the turn being replayed, lowest first, with how far the table has got. */
export function PlayedStrip({ view, shown, me, active }: { view: PlayerView; shown: number; me: PlayerId | null; active: boolean }) {
  const { language, t } = useI18n();
  const common = getBogaEntranceLobbyText(language);

  return (
    <div className="played" aria-label={t('cardsPlayed')}>
      {!active && <span className="played-empty">{t('cardsPlayedEmpty')}</span>}
      {active && view.revealed.map((entry, i) => (
        <div key={entry.card} className={`played-card${i < shown ? ' placed' : i === shown ? ' next' : ''}`}>
          <CardView card={entry.card} w="var(--cw-played)" />
          <span className="played-name">{entry.playerId === me ? common.youName : (view.players.find((p) => p.id === entry.playerId)?.name ?? '')}</span>
        </div>
      ))}
    </div>
  );
}
