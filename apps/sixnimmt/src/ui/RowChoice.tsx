import { motion } from 'framer-motion';
import { useRef } from 'react';
import { sumBulls, type Card } from '../../shared/cards';
import { useI18n } from '../i18n';
import { Bulls, CardView } from './Card';
import { useDialogFocus } from '../layout';

/** Shown to the player whose card is lower than every row. There is no dismiss: the rules require a choice. */
export function RowChoice({ rows, card, onPick }: { rows: Card[][]; card: Card; onPick: (row: number) => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, undefined, false);

  return (
    <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="dialog" aria-modal="true" aria-label={t('rowChoiceTitle')}>
      <motion.div ref={ref} tabIndex={-1} className="dialog" initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <div className="dialog-lede">
          {t('rowChoiceLead', { card })}
        </div>
        <div className="row-choices">
          {rows.map((cards, i) => (
            <button key={i} type="button" className="row-choice" onClick={() => onPick(i)}>
              <div className="row-choice-head">
                <span>{t('rowNumber')} {i + 1}</span>
                <Bulls n={sumBulls(cards)} />
              </div>
              <div className="row-choice-cards">
                {cards.map((c) => (
                  <CardView key={c} card={c} w="var(--cw-choice)" />
                ))}
              </div>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
