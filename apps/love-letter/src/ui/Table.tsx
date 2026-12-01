import { BOGA_PLAYER_COLORS } from '@boga/game-core';
import { useRef } from 'react';
import type { PlayerView } from '../../shared/redact';
import type { PlayerId } from '../../shared/types';
import { describeEvent } from '../events';
import { cardName, useI18n } from '../i18n';
import { Card } from './Card';
import { Seat } from './Seat';

export function Table({ view, me }: { view: PlayerView; me: PlayerId | null }) {
  const { t, language } = useI18n();
  const lastDiscard = view.discard.at(-1);
  const colorOf = (seat: number) => BOGA_PLAYER_COLORS[seat % BOGA_PLAYER_COLORS.length];
  const opponents = view.players.filter((player) => player.id !== me);
  const mine = view.players.find((player) => player.id === me);
  const initialDiscards = useRef(view.discard.length);
  const lastPlay = [...view.events].reverse().find((event) => event.kind === 'play');
  const banner = lastPlay ? describeEvent(lastPlay, view, me, language, t) : null;

  return (
    <section className="love-table panel" aria-label={t('table')}>
      <div className="table-opponents" data-count={opponents.length}>
        {opponents.map((player) => (
          <Seat
            key={player.id}
            player={player}
            color={colorOf(player.seat)}
            tokenTarget={view.tokenTarget}
            isMe={false}
            active={view.phase === 'playing' && player.id === view.currentPlayerId}
          />
        ))}
      </div>

      <div className="table-center">
        <p
          className="last-play"
          data-targeted={banner?.targetsMe ?? false}
          role="status"
          aria-live="polite"
          aria-label={t('lastPlay')}
        >
          {banner?.text ?? ''}
        </p>
        <div className="table-piles" role="group" aria-label={t('piles')}>
          <div className="pile">
            <span className="pile-count">
              {view.deckCount} {t(view.deckCount === 1 ? 'card' : 'cards')}
            </span>
            <Card faceDown size="pile" />
            <span className="pile-label">{t('deck')}</span>
          </div>
          <div className="pile">
            <span className="pile-count">
              {view.discard.length} {t(view.discard.length === 1 ? 'card' : 'cards')}
            </span>
            {lastDiscard ? (
              <>
                <Card
                  key={view.discard.length}
                  card={lastDiscard}
                  size="pile"
                  isNew={view.discard.length > initialDiscards.current}
                />
                {language === 'vi' && <span className="card-caption">{cardName(lastDiscard, language)}</span>}
              </>
            ) : (
              <div className="empty-pile" />
            )}
            <span className="pile-label">{t('discard')}</span>
          </div>
          {view.hasSetAside && (
            <div className="pile">
              <span className="pile-count">{t('secretCard')}</span>
              <Card faceDown size="compact" />
              <span className="pile-label">{t('setAside')}</span>
            </div>
          )}
          {view.faceUpRemoved.length > 0 && (
            <div className="pile">
              <span className="pile-count">{view.faceUpRemoved.length} {t(view.faceUpRemoved.length === 1 ? 'card' : 'cards')}</span>
              <div className="removed-fan">
                {view.faceUpRemoved.map((card, index) => (
                  <Card key={`${card}-${index}`} card={card} size="compact" />
                ))}
              </div>
              <span className="pile-label">{t('faceUpRemoved')}</span>
            </div>
          )}
        </div>
      </div>

      {mine && (
        <div className="table-mine">
          <Seat
            player={mine}
            color={colorOf(mine.seat)}
            tokenTarget={view.tokenTarget}
            isMe
            active={view.phase === 'playing' && mine.id === view.currentPlayerId}
          />
        </div>
      )}
    </section>
  );
}
