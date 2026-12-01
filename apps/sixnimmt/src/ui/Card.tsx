import type { CSSProperties } from 'react';
import { bullsOf, type Card } from '../../shared/cards';
import { BULL_EARS, BULL_HEAD, BULL_HORN_L, BULL_HORN_R, BULL_VIEWBOX } from '../bullPaths';

/** Bull-head silhouette; scales from an 8px pip to the full card face. `size` is any CSS length. */
export function BullIcon({ size, color = '#1e3a8a' }: { size?: number | string; color?: string }) {
  return (
    <svg
      viewBox={BULL_VIEWBOX}
      fill={color}
      aria-hidden
      style={{ width: size ?? '100%', height: size ?? '100%', flex: 'none' }}
    >
      <path d={BULL_HORN_L} />
      <path d={BULL_HORN_R} />
      {BULL_EARS.map((ear, i) => (
        <ellipse key={i} cx={ear.cx} cy={ear.cy} rx={ear.rx} ry={ear.ry} transform={`rotate(${ear.rotate} ${ear.cx} ${ear.cy})`} />
      ))}
      <path d={BULL_HEAD} />
    </svg>
  );
}

/** Inline bull count: the number plus a small bull icon, in the surrounding text color. */
export function Bulls({ n }: { n: number }) {
  return (
    <span className="bulls">
      {n}
      <BullIcon size={11} color="currentColor" />
    </span>
  );
}

type Theme = { face: string; burstA: string; burstB: string; frame: string; bull: string; num: string; numStroke: string; pip: string; corner: string };

/** Face colors follow the printed deck: silver 1 bull, blue 2, amber 3, red 5, purple for the 7-bull 55. */
export function themeForCard(n: number): Theme {
  if (n === 55) {
    return {
      face: 'linear-gradient(180deg,#8b5cf6,#6d28d9)',
      burstA: 'rgba(255,255,255,.28)',
      burstB: 'rgba(76,29,149,.35)',
      frame: 'rgba(255,255,255,.35)',
      bull: '#2e1065',
      num: '#ffffff',
      numStroke: '#2e1065',
      pip: '#fbbf24',
      corner: '#ede9fe',
    };
  }
  if (n % 11 === 0) {
    return {
      face: 'linear-gradient(180deg,#ef4444,#b91c1c)',
      burstA: 'rgba(255,255,255,.28)',
      burstB: 'rgba(127,29,29,.35)',
      frame: 'rgba(255,255,255,.3)',
      bull: '#450a0a',
      num: '#ffffff',
      numStroke: '#450a0a',
      pip: '#4ade80',
      corner: '#fecaca',
    };
  }
  if (n % 10 === 0) {
    return {
      face: 'linear-gradient(180deg,#fcd34d,#f59e0b)',
      burstA: 'rgba(255,255,255,.45)',
      burstB: 'rgba(180,83,9,.25)',
      frame: 'rgba(120,53,15,.35)',
      bull: '#1e40af',
      num: '#ffffff',
      numStroke: '#92400e',
      pip: '#92400e',
      corner: '#78350f',
    };
  }
  if (n % 5 === 0) {
    return {
      face: 'linear-gradient(180deg,#3b82f6,#1d4ed8)',
      burstA: 'rgba(255,255,255,.25)',
      burstB: 'rgba(30,58,138,.3)',
      frame: 'rgba(255,255,255,.35)',
      bull: '#172554',
      num: '#fde047',
      numStroke: '#172554',
      pip: '#fde047',
      corner: '#dbeafe',
    };
  }
  return {
    face: 'linear-gradient(180deg,#f8fafc,#dbe3ea)',
    burstA: 'rgba(255,255,255,.9)',
    burstB: 'rgba(148,163,184,.25)',
    frame: 'rgba(30,64,175,.25)',
    bull: '#1e40af',
    num: '#ffffff',
    numStroke: '#1e3a8a',
    pip: '#1e40af',
    corner: '#334155',
  };
}

/** `w` is any CSS length for the card width; every inner metric derives from it in styles.css. */
export function CardView({ card, w = 'var(--cw-board)' }: { card: Card; w?: string }) {
  const t = themeForCard(card);
  const style = {
    '--cw': w,
    '--face': t.face,
    '--burst-a': t.burstA,
    '--burst-b': t.burstB,
    '--frame': t.frame,
    '--num': t.num,
    '--num-stroke': t.numStroke,
    '--corner': t.corner,
  } as CSSProperties;
  return (
    <div className="card" style={style} data-card={card}>
      <div className="card-burst" />
      <div className="card-frame" />
      <div className="card-pips">
        {Array.from({ length: bullsOf(card) }, (_, i) => (
          <BullIcon key={i} size="var(--pip)" color={t.pip} />
        ))}
      </div>
      <div className="card-corner card-corner-top">{card}</div>
      <div className="card-corner card-corner-bottom">{card}</div>
      <div className="card-bull">
        <BullIcon color={t.bull} />
      </div>
      <div className="card-num">{card}</div>
    </div>
  );
}

/** A face-down card, used for picks that are locked in but not revealed yet. */
export function CardBack({ w = '28px' }: { w?: string }) {
  return (
    <div className="card card-back" style={{ '--cw': w } as CSSProperties} aria-hidden>
      <div className="card-frame" />
      <div className="card-bull">
        <BullIcon color="#93c5fd" />
      </div>
    </div>
  );
}
