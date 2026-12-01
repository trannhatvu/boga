import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import type { CardColor, PayOptions, Payment, TrainColor } from '../../shared/types';
import { CARD_STYLE, TRAIN_COLOR_LIST, cardLabel } from '../lib/colors';
import { TrainCard } from './Cards';
import { Modal } from './Modal';
import { useI18n } from '../lib/i18n';

type Choice = { key: string; color: TrainColor | null; min: number; max: number };

/**
 * The ways to pay: one choice for each color that has cards in the hand, plus one for
 * locomotives alone when there are enough of them.
 */
export function paymentChoices(options: PayOptions, length: number, hand: readonly CardColor[]): Choice[] {
  const choices: Choice[] = [];
  for (const color of TRAIN_COLOR_LIST) {
    const range = options[color];
    // A range that spends only locomotives is the "locomotives only" choice, listed once below.
    if (!range || range.minLocomotives >= length || !hand.includes(color)) continue;
    choices.push({ key: color, color, min: range.minLocomotives, max: Math.min(range.maxLocomotives, length - 1) });
  }
  const loco = Object.values(options).find((range) => range && range.maxLocomotives >= length);
  if (loco) choices.push({ key: 'locomotive', color: null, min: length, max: length });
  return choices;
}

/** Choosing the cards that pay for a route or a station. */
export function PaymentDialog({
  title,
  detail,
  length,
  options,
  hand,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  detail: string;
  length: number;
  options: PayOptions;
  hand: readonly CardColor[];
  confirmLabel: string;
  onConfirm: (payment: Payment) => void;
  onCancel: () => void;
}) {
  const { language, t } = useI18n();
  const choices = paymentChoices(options, length, hand);
  const [key, setKey] = useState(choices[0]?.key ?? '');
  const choice = choices.find((c) => c.key === key) ?? choices[0];
  const [locomotives, setLocomotives] = useState(choice?.min ?? 0);

  if (!choice) {
    return (
      <Modal title={title} onClose={onCancel}>
        <p className="text-sm text-slate-300">{t('cannotPay')}</p>
      </Modal>
    );
  }

  const pick = (next: Choice) => {
    setKey(next.key);
    setLocomotives(next.min);
  };
  const spent = Math.min(Math.max(locomotives, choice.min), choice.max);
  const colored = length - spent;
  const summary =
    choice.color === null
      ? language === 'vi'
        ? `${length} đầu máy`
        : `${length} locomotive${length === 1 ? '' : 's'}`
      : language === 'vi'
        ? `${colored} thẻ ${cardLabel(choice.color, 'vi').toLowerCase()}${spent > 0 ? ` + ${spent} đầu máy` : ''}`
        : `${colored} ${cardLabel(choice.color).toLowerCase()}${spent > 0 ? ` + ${spent} locomotive${spent === 1 ? '' : 's'}` : ''}`;

  return (
    <Modal title={title} onClose={onCancel}>
      <p className="mb-3 text-sm text-slate-300">{detail}</p>
      {choices.length > 1 && (
        <div className="mb-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{t('payWith')}</p>
          <div className="flex flex-wrap gap-2">
            {choices.map((c) => (
              <TrainCard key={c.key} color={c.color ?? 'locomotive'} size="sm" selected={c.key === choice.key} onClick={() => pick(c)} title={c.color ? (language === 'vi' ? CARD_STYLE[c.color].labelVi : CARD_STYLE[c.color].label) : t('locomotivesOnly')} />
            ))}
          </div>
        </div>
      )}
      {choice.max > choice.min && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm">
          <span>{t('locomotivesToUse')}</span>
          <span className="flex items-center gap-2">
            <button type="button" aria-label={t('fewerLocomotives')} disabled={spent <= choice.min} onClick={() => setLocomotives(spent - 1)} className="rounded-lg bg-slate-700 p-1.5 disabled:opacity-30">
              <Minus size={14} aria-hidden />
            </button>
            <span className="w-5 text-center font-bold tabular-nums" aria-live="polite">
              {spent}
            </span>
            <button type="button" aria-label={t('moreLocomotives')} disabled={spent >= choice.max} onClick={() => setLocomotives(spent + 1)} className="rounded-lg bg-slate-700 p-1.5 disabled:opacity-30">
              <Plus size={14} aria-hidden />
            </button>
          </span>
        </div>
      )}
      <p className="mb-4 rounded-lg bg-slate-800 px-3 py-2 text-center text-sm">
        {t('youPay')} <strong>{summary}</strong>
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="flex-1 rounded-xl bg-slate-700 px-4 py-2.5 font-semibold hover:bg-slate-600">
          {t('cancel')}
        </button>
        <button type="button" onClick={() => onConfirm({ color: choice.color, locomotives: spent })} className="flex-1 btn-brass px-4 py-2.5">
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
