import { Check, Trophy, X } from 'lucide-react';
import { TICKET_BY_ID } from '../../shared/graph';
import type { PlayerView } from '../../shared/redact';
import type { PlayerId } from '../../shared/types';
import { Modal } from './Modal';
import { useI18n } from '../lib/i18n';
import { getBogaEntranceLobbyText } from '@boga/game-core';

/** The final scores, with where every player's points came from and which tickets they completed. */
export function Results({ view, me, colorOf, onClose, onLeave }: { view: PlayerView; me: PlayerId | null; colorOf: (id: PlayerId) => string; onClose: () => void; onLeave: () => void }) {
  const { language, t } = useI18n();
  const common = getBogaEntranceLobbyText(language);
  const nameOf = (id: PlayerId) => view.players.find((p) => p.id === id)?.name ?? id;
  return (
    <Modal title={t('finalScores')} onClose={onClose} wide>
      <p className="mb-4 flex items-center gap-2 text-lg font-semibold text-amber-300">
        <Trophy size={20} aria-hidden />
        {view.winners.length === 1
          ? language === 'vi'
            ? `${view.winners[0] === me ? 'Bạn thắng' : `${nameOf(view.winners[0])} thắng`}!`
            : `${view.winners[0] === me ? 'You win' : `${nameOf(view.winners[0])} wins`}!`
          : language === 'vi'
            ? `${view.winners.map(nameOf).join(' và ')} thắng!`
            : `${view.winners.map(nameOf).join(' and ')} win!`}
      </p>
      {view.standings.length > 1 && view.standings[0].total === view.standings[1].total && (
        <p className="mb-3 rounded-lg bg-slate-800 px-3 py-2 text-sm text-slate-300">
          {language === 'vi'
            ? `Hoà ${view.standings[0].total} điểm: thắng theo số thẻ nhiệm vụ hoàn thành, rồi số ga chưa dùng.`
            : `Tied on ${view.standings[0].total} points: the win goes to the most completed tickets, then the most unused stations.`}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] border-collapse text-sm">
          <thead>
            <tr className="text-xs uppercase text-slate-400">
              <th className="px-2 py-1.5 text-left">{t('player')}</th>
              <th className="px-2 py-1.5 text-right">{t('routes')}</th>
              <th className="px-2 py-1.5 text-right">{t('tickets')}</th>
              <th className="px-2 py-1.5 text-right">{t('stations')}</th>
              <th className="px-2 py-1.5 text-right" title={t('longestContinuous')}>{t('longest')}</th>
              <th className="px-2 py-1.5 text-right">{t('total')}</th>
            </tr>
          </thead>
          <tbody>
            {view.standings.map((s) => (
              <tr key={s.playerId} className={`border-t border-slate-800 ${view.winners.includes(s.playerId) ? 'bg-amber-400/10 font-semibold text-amber-200' : ''}`}>
                <td className="px-2 py-2">
                  <span className="mr-2 inline-block h-3 w-3 rounded-full align-middle" style={{ background: colorOf(s.playerId) }} aria-hidden />
                  {nameOf(s.playerId)}
                  {s.playerId === me && <span className="ml-1 text-xs font-normal text-slate-400">({common.you})</span>}
                </td>
                <td className="px-2 py-2 text-right tabular-nums">{s.routePoints}</td>
                <td className="px-2 py-2 text-right tabular-nums">
                  {s.ticketPoints >= 0 ? '+' : ''}
                  {s.ticketPoints} <span className="text-xs text-slate-400">({s.completedTickets}/{s.totalTickets})</span>
                </td>
                <td className="px-2 py-2 text-right tabular-nums">+{s.stationBonus}</td>
                <td className="px-2 py-2 text-right tabular-nums">
                  {s.longestPath}
                  {s.expressBonus > 0 && <span className="ml-1 text-emerald-300">+{s.expressBonus}</span>}
                </td>
                <td className="px-2 py-2 text-right text-base font-bold tabular-nums">{s.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {view.standings.map((s) => (
          <div key={s.playerId} className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
            <h3 className="mb-1.5 text-sm font-semibold">
              {language === 'vi' ? `${nameOf(s.playerId)}${t('yourTicketsPossessive')}` : `${nameOf(s.playerId)}’s tickets`}
            </h3>
            <ul className="space-y-0.5 text-[13px]">
              {s.tickets.map(({ id, completed }) => (
                <li key={id} className="flex items-center gap-1.5">
                  {completed ? <Check size={13} className="text-emerald-400" aria-label={t('completed')} /> : <X size={13} className="text-red-400" aria-label={t('notCompleted')} />}
                  <span className="min-w-0 flex-1 truncate">
                    {TICKET_BY_ID[id].from} → {TICKET_BY_ID[id].to}
                  </span>
                  <span className={completed ? 'text-emerald-300' : 'text-red-300'}>
                    {completed ? '+' : '−'}
                    {TICKET_BY_ID[id].points}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-xl bg-slate-700 px-4 py-2 font-semibold hover:bg-slate-600">
          {t('lookAtMap')}
        </button>
        <button type="button" onClick={onLeave} className="btn-brass px-4 py-2">
          {t('backToMenu')}
        </button>
      </div>
    </Modal>
  );
}
