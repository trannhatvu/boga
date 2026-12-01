import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { routeName } from '../lib/text';
import { cardLabel } from '../lib/colors';
import type { PlayerView } from '../../shared/redact';
import { TrainCard } from './Cards';
import { Modal } from './Modal';
import { useI18n } from '../lib/i18n';

type Tunnel = NonNullable<PlayerView['tunnel']>;

/** The three cards turned over for a tunnel, shown to everyone. */
export function TunnelReveal({ tunnel }: { tunnel: Tunnel }) {
  return (
    <div className="flex items-center gap-2">
      {tunnel.revealed.map((card, index) => (
        <TrainCard key={index} color={card} size="sm" />
      ))}
    </div>
  );
}

/** The player who claimed a tunnel pays the extra cards or gives up. */
export function TunnelDialog({
  tunnel,
  legal,
  onPay,
  onGiveUp,
}: {
  tunnel: Tunnel;
  legal: NonNullable<PlayerView['legal']['tunnel']>;
  onPay: (locomotives?: number) => void;
  onGiveUp: () => void;
}) {
  const { language, t } = useI18n();
  const min = legal.payColor === null ? legal.extra : 0;
  const [locomotives, setLocomotives] = useState<number | undefined>(undefined);
  const colorName = legal.payColor ? cardLabel(legal.payColor, language).toLowerCase() : null;
  const choosable = legal.payColor !== null && legal.maxLocomotives > 0;

  return (
    <Modal title={`${t('tunnel')}: ${routeName(tunnel.routeId)}`}>
      <p className="mb-3 text-sm text-slate-300">{t('tunnelCards')}</p>
      <div className="mb-4 flex justify-center">
        <TunnelReveal tunnel={tunnel} />
      </div>
      {tunnel.extra === 0 ? null : (
        <p className="mb-4 rounded-lg bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
          {colorName
            ? language === 'vi'
              ? `Mỗi thẻ ${colorName} và mỗi đầu máy có thể cần một thẻ bổ sung cùng màu hoặc một đầu máy.`
              : `Each ${colorName} card and each locomotive costs one extra card of that color or a locomotive.`
            : language === 'vi'
              ? 'Bạn trả bằng đầu máy, nên chỉ đầu máy được tính.'
              : 'You paid with locomotives, so only the locomotives count.'}{' '}
          {t('tunnelExtra')} <strong>{tunnel.extra}</strong> {tunnel.extra === 1 ? t('extraCard') : t('extraCards')}.
        </p>
      )}
      {choosable && legal.canPay && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm">
          <span>{t('locomotivesToUse')}</span>
          <span className="flex items-center gap-2">
            <button type="button" aria-label={t('fewerLocomotives')} disabled={(locomotives ?? min) <= min} onClick={() => setLocomotives((locomotives ?? min) - 1)} className="rounded-lg bg-slate-700 p-1.5 disabled:opacity-30">
              <Minus size={14} aria-hidden />
            </button>
            <span className="w-5 text-center font-bold tabular-nums">{locomotives ?? 'auto'}</span>
            <button type="button" aria-label={t('moreLocomotives')} disabled={(locomotives ?? min) >= legal.maxLocomotives} onClick={() => setLocomotives((locomotives ?? min) + 1)} className="rounded-lg bg-slate-700 p-1.5 disabled:opacity-30">
              <Plus size={14} aria-hidden />
            </button>
          </span>
        </div>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={onGiveUp} className="flex-1 rounded-xl bg-slate-700 px-4 py-2.5 font-semibold hover:bg-slate-600">
          {t('giveUp')}
        </button>
        <button
          type="button"
          disabled={!legal.canPay}
          onClick={() => onPay(locomotives)}
          className="flex-1 btn-brass px-4 py-2.5 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {legal.canPay ? `${t('pay')} ${tunnel.extra}` : t('cannotAfford')}
        </button>
      </div>
    </Modal>
  );
}
