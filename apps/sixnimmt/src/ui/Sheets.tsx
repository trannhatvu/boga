import { X } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { sumBulls } from '../../shared/cards';
import type { PlayerView } from '../../shared/redact';
import { LOSE_SCORE, type PlayerId } from '../../shared/types';
import { getBogaEntranceLobbyText } from '@boga/game-core';
import { useDialogFocus } from '../layout';
import { useI18n } from '../i18n';
import { Bulls } from './Card';

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, onClose);
  return (
    <div className="overlay sheet-overlay" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div ref={ref} className="sheet" tabIndex={-1} onClick={(event) => event.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={16} aria-hidden />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function ScoresSheet({
  view,
  me,
  onClose,
  onNextDeal,
  onLeave,
}: {
  view: PlayerView;
  me: PlayerId | null;
  onClose: () => void;
  onNextDeal: () => void;
  onLeave: () => void;
}) {
  const { language, t } = useI18n();
  const common = getBogaEntranceLobbyText(language);
  const ranked = [...view.players].sort((a, b) => a.score - b.score || a.seat - b.seat);
  const finished = view.phase === 'finished';
  const title = finished
    ? t('matchOver')
    : view.phase === 'dealOver'
      ? `${t('deal')} ${view.deal} ${t('dealOver')}`
      : t('scoresTitle');
  return (
    <Sheet title={title} onClose={onClose}>
      {finished && (
        <p className="sheet-note">
          {view.winners.length > 1 ? t('winners') : t('winner')}:{' '}
          <strong>{view.players.filter((p) => view.winners.includes(p.id)).map((p) => p.name).join(', ')}</strong>
        </p>
      )}
      <p className="sheet-note">
        {t('fewestBullHeads')} {t('matchEndsAt', { score: LOSE_SCORE })}
      </p>
      <div className="score-scroll">
        <table className="scores">
          <thead>
            <tr>
              <th>{t('player')}</th>
              {view.dealHistory.map((_, i) => (
                <th key={i}>D{i + 1}</th>
              ))}
              {!finished && view.phase !== 'dealOver' && <th>{t('now')}</th>}
              <th>{t('total')}</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((p) => (
              <tr key={p.id} className={view.winners.includes(p.id) ? 'winner' : undefined}>
                <td>
                  {p.name}
                  {p.id === me && <span className="tag">{common.you}</span>}
                </td>
                {view.dealHistory.map((deal, i) => (
                  <td key={i}>{deal[p.id] ?? 0}</td>
                ))}
                {!finished && view.phase !== 'dealOver' && <td>{sumBulls(p.pile)}</td>}
                <td>
                  <Bulls n={p.score} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sheet-actions">
        {view.legal.nextDeal && (
          <button type="button" className="btn btn-primary" onClick={onNextDeal}>
            {t('startNextDeal')}
          </button>
        )}
        {finished && (
          <button type="button" className="btn btn-primary" onClick={onLeave}>
            {t('backToMenu')}
          </button>
        )}
        <button type="button" className="btn" onClick={onClose}>
          {t('close')}
        </button>
      </div>
    </Sheet>
  );
}

export function HelpSheet({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();

  return (
    <Sheet title={t('helpTitle')} onClose={onClose}>
      <ol className="help">
        <li>{t('helpRule1')}</li>
        <li>{t('helpRule2')}</li>
        <li>{t('helpRule3')}</li>
        <li>{t('helpRule4')}</li>
        <li>{t('helpRule5')}</li>
        <li>{t('helpRule6')}</li>
        <li>{t('helpRule7', { score: LOSE_SCORE })}</li>
      </ol>
      <p className="sheet-note">{t('helpTap')}</p>
    </Sheet>
  );
}
