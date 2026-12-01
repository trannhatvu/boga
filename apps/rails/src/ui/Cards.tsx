import type { ReactNode } from 'react';
import type { CardColor } from '../../shared/types';
import { appUrl } from '@boga/game-client';
import { CARD_ASSET_FILES, CARD_STYLE } from '../lib/colors';
import { useI18n } from '../lib/i18n';

type CardProps = {
  color: CardColor;
  /** How many cards this stands for, shown as a badge when more than one. */
  count?: number;
  size?: 'sm' | 'md' | 'lg';
  selected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  title?: string;
  /** Animate the card in; off for cards already there when the screen opens. */
  pop?: boolean;
  children?: ReactNode;
};

const SIZES = {
  sm: 'h-8 w-12 text-sm',
  md: 'h-[46px] w-[66px] text-xl compact:h-[36px] compact:w-[50px]',
  lg: 'h-[46px] w-[66px] text-xl compact:h-[36px] compact:w-[50px]',
};

/** A train card: its color, a glyph that tells colors apart without hue, and an optional count. */
export function TrainCard({ color, count, size = 'md', selected, onClick, disabled, title, pop, children }: CardProps) {
  const { language } = useI18n();
  const style = CARD_STYLE[color];
  const assetFile = CARD_ASSET_FILES[color];
  const label = language === 'vi'
    ? `${style.labelVi === 'Đầu máy' ? 'Thẻ đầu máy' : `Thẻ ${style.labelVi.toLowerCase()}`}${count && count > 1 ? `, ${count}` : ''}`
    : `${style.label} card${count && count > 1 ? `, ${count}` : ''}`;
  const classes = `${pop ? 'card-in' : ''} relative grid ${SIZES[size]} shrink-0 place-items-center overflow-hidden rounded-[7px] border-2 shadow-[0_2px_4px_rgba(0,0,0,0.45)] transition ${
    selected ? 'border-amber-300 ring-2 ring-amber-300' : 'border-[#efe3c6]'
  } ${onClick && !disabled ? 'cursor-pointer hover:-translate-y-0.5' : ''} ${disabled ? 'opacity-50' : ''}`;
  const body = (
    <>
      <img
        className="absolute inset-0 h-full w-full object-cover"
        src={appUrl(`/assets/rails/cards/${assetFile}`)}
        alt=""
        aria-hidden
        draggable={false}
      />
      {color !== 'locomotive' && (
        <span aria-hidden className="absolute left-1 top-0.5 z-10 text-[0.55em] leading-none text-white opacity-90 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
          {style.glyph}
        </span>
      )}
      {count !== undefined && count > 1 && (
        <span key={count} className="count-pop absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-slate-950 px-1 text-[11px] font-bold text-white ring-1 ring-slate-600">
          {count}
        </span>
      )}
      {children}
    </>
  );
  if (!onClick) {
    return (
      <div className={classes} role="img" aria-label={label} title={title ?? (language === 'vi' ? style.labelVi : style.label)}>
        {body}
      </div>
    );
  }
  return (
    <button type="button" className={classes} onClick={onClick} disabled={disabled} aria-label={title ?? label} title={title ?? (language === 'vi' ? style.labelVi : style.label)}>
      {body}
    </button>
  );
}

/** The back of a card, for the deck. */
export function CardBack({ count, size = 'md', onClick, disabled, label }: { count?: number; size?: 'sm' | 'md' | 'lg'; onClick?: () => void; disabled?: boolean; label: string }) {
  const classes = `relative grid ${SIZES[size]} shrink-0 place-items-center rounded-lg border-2 border-amber-400/70 bg-[repeating-linear-gradient(45deg,#46311f_0_5px,#3a2819_5px_10px)] shadow-[inset_0_0_0_2px_rgba(0,0,0,0.35),0_2px_4px_rgba(0,0,0,0.45)] ${
    onClick && !disabled ? 'cursor-pointer hover:-translate-y-0.5' : ''
  } ${disabled ? 'opacity-50' : ''}`;
  const body = (
    <>
      <img
        className="absolute inset-0 h-full w-full object-cover"
        src={appUrl('/assets/rails/cards/locomotive.svg')}
        alt=""
        aria-hidden
        draggable={false}
      />
      {count !== undefined && (
        <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-slate-950 px-1.5 text-[11px] font-bold text-slate-200 ring-1 ring-slate-600">{count}</span>
      )}
    </>
  );
  return onClick ? (
    <button type="button" className={classes} onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      {body}
    </button>
  ) : (
    <div className={classes} role="img" aria-label={label} title={label}>
      {body}
    </div>
  );
}
