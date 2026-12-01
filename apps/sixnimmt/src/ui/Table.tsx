import { AnimatePresence, motion } from 'framer-motion';
import { sumBulls, type Card } from '../../shared/cards';
import { ROW_LIMIT, type PlayerId } from '../../shared/types';
import { useI18n } from '../i18n';
import { BullIcon, Bulls, CardView } from './Card';

export type TakeFx = { key: string; row: number; bulls: number; playerId: PlayerId };

export function Table({ rows, take, nameOf }: { rows: Card[][]; take: TakeFx | null; nameOf: (id: PlayerId) => string }) {
  const { t } = useI18n();

  return (
    <div className="table" aria-label={t('tableRows')}>
      {rows.map((cards, i) => (
        <div key={i} className={`row-panel${cards.length >= ROW_LIMIT ? ' row-full' : ''}`}>
          {take?.row === i && <div key={take.key} className="take-flash" />}
          {take?.row === i && (
            <motion.div
              key={`badge-${take.key}`}
              className="take-badge"
              initial={{ opacity: 0, y: 8, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              {nameOf(take.playerId)} +{take.bulls}
              <BullIcon size={11} color="#fff" />
            </motion.div>
          )}
          <div className="row-label">
            <span className="row-name">{t('rowNumber')} {i + 1}</span>
            <Bulls n={sumBulls(cards)} />
          </div>
          <div className="row-cards">
            <AnimatePresence initial={false}>
              {cards.map((card) => (
                <motion.div
                  key={card}
                  layout
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  <CardView card={card} />
                </motion.div>
              ))}
            </AnimatePresence>
            {Array.from({ length: Math.max(0, ROW_LIMIT - cards.length) }, (_, slot) => (
              <div key={`slot-${slot}`} className="slot" aria-hidden />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
