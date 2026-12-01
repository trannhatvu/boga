import type { PlayerView } from '../../shared/redact';
import { useAfterMount } from '../lib/sound';
import { CardBack, TrainCard } from './Cards';
import { useI18n } from '../lib/i18n';
import { cardLabel } from '../lib/colors';

/** The deck and the five face-up cards in one grid. Cards that cannot be taken right now are dimmed. */
export function Market({ view, onDraw }: { view: PlayerView; onDraw: (from: 'deck' | number) => void }) {
  const { language, t } = useI18n();
  const { draw } = view.legal;
  const ready = useAfterMount();
  return (
    <section aria-label={t('trainCards')} className="panel p-2">
      <div className="grid grid-cols-6 place-items-center gap-1.5 lg:grid-cols-3">
        <CardBack
          size="lg"
          count={view.trainDeckCount}
          label={`${t('drawDeck')} (${view.trainDeckCount} ${t('left')})`}
          onClick={() => onDraw('deck')}
          disabled={!draw.deck}
        />
        {view.market.map((card, index) =>
          card === null ? (
            <div key={index} className="h-[46px] w-[66px] rounded-lg border-2 border-dashed border-slate-700 compact:h-[36px] compact:w-[50px]" aria-label={t('emptySlot')} />
          ) : (
            <TrainCard
              key={`${index}-${card}`}
              color={card}
              size="lg"
              pop={ready}
              onClick={() => onDraw(index)}
              disabled={!draw.market.includes(index)}
              title={language === 'vi'
                ? `${t('takeCard')} ${cardLabel(card, 'vi').toLowerCase()}`
                : `Take the ${cardLabel(card).toLowerCase()} card`}
            />
          ),
        )}
      </div>
      {view.discardCount > 0 && (
        <p className="mt-2 text-center text-[10px] text-slate-500"         title={language === 'vi' ? 'Thẻ đã dùng, sẽ được xáo lại khi chồng bài hết' : 'Used cards, reshuffled when the deck runs out'}>
          +{view.discardCount} {t('discarded')}
        </p>
      )}
    </section>
  );
}
