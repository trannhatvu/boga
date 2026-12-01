import type { CardColor } from '../../shared/types';
import { TRAIN_COLOR_LIST } from '../lib/colors';
import { useAfterMount } from '../lib/sound';
import { TrainCard } from './Cards';
import { useI18n } from '../lib/i18n';

const ORDER: CardColor[] = [...TRAIN_COLOR_LIST, 'locomotive'];

/** The viewer's cards, one stack for each color. */
export function Hand({ cards }: { cards: CardColor[] }) {
  const { t } = useI18n();
  const ready = useAfterMount();
  const stacks = ORDER.map((color) => ({ color, count: cards.filter((card) => card === color).length })).filter((stack) => stack.count > 0);
  return (
    <section aria-label={t('yourCards')} className="panel p-3">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{t('yourCards')} ({cards.length})</h2>
      {stacks.length === 0 ? (
        <p className="text-sm text-slate-500">{t('noCards')}</p>
      ) : (
        <div className="flex flex-wrap gap-2.5 pt-1.5">
          {stacks.map(({ color, count }) => (
            <div key={color} data-card-destination={color}>
              <TrainCard color={color} count={count} size="md" pop={ready} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
