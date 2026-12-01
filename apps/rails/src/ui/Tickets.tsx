import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { TICKET_BY_ID } from '../../shared/graph';
import type { TicketOffer } from '../../shared/types';
import { Modal } from './Modal';
import { useI18n } from '../lib/i18n';

function TicketLine({ id, status }: { id: string; status?: boolean }) {
  const { t } = useI18n();
  const ticket = TICKET_BY_ID[id];
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      {status !== undefined &&
        (status ? <Check size={15} className="shrink-0 text-emerald-700" aria-label={t('connected')} /> : <X size={15} className="shrink-0 text-[#9c8664]" aria-label={t('notConnected')} />)}
      <span className="min-w-0 flex-1 font-display font-semibold leading-tight">
        {ticket.from} <span className="text-[#8a6a2c]">→</span> {ticket.to}
      </span>
      {ticket.long && <span className="rounded bg-[#6e4a8e]/20 px-1 text-[10px] font-semibold uppercase text-[#5a3a78]">{t('long')}</span>}
      <span className="font-extrabold tabular-nums text-[#8a3b1c]">{ticket.points}</span>
    </span>
  );
}

/** The viewer's tickets, ticked off when connected. Pointing at one marks its two cities on the board. */
export function Tickets({
  ids,
  status,
  onHover,
}: {
  ids: string[];
  status: Record<string, boolean>;
  onHover: (id: string | null) => void;
}) {
  const { t } = useI18n();
  return (
    <section aria-label={t('yourTickets')} className="panel p-3">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{t('yourTickets')} ({ids.length})</h2>
      {ids.length === 0 ? (
        <p className="text-sm text-slate-500">{t('noTickets')}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-1">
          {ids.map((id) => (
            <li
              key={id}
              className="ticket-paper flex rounded-md py-1.5 pl-4 pr-2 text-sm"
              data-done={Boolean(status[id])}
              data-stamp={Boolean(status[id])}
              onMouseEnter={() => onHover(id)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(id)}
              onBlur={() => onHover(null)}
              tabIndex={0}
            >
              <TicketLine id={id} status={Boolean(status[id])} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Choosing which offered tickets to keep. There is no way to dismiss it: the rules require a choice. */
export function TicketChoice({ offer, starting, onKeep }: { offer: TicketOffer; starting: boolean; onKeep: (ids: string[]) => void }) {
  const { language, t } = useI18n();
  const [chosen, setChosen] = useState<string[]>([]);
  const toggle = (id: string) => setChosen((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  const enough = chosen.length >= offer.minKeep;

  return (
    <Modal title={starting ? t('chooseStarting') : t('chooseTickets')}>
      <p className="mb-3 text-sm text-slate-300">
        {t('keepAtLeast')} {offer.minKeep}. {t('ticketHelp')}
      </p>
      <ul className="mb-4 grid gap-2">
        {offer.ids.map((id) => {
          const on = chosen.includes(id);
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => toggle(id)}
                aria-pressed={on}
                data-done={on}
                className={`ticket-paper flex w-full items-center gap-3 rounded-md py-2.5 pl-5 pr-3 text-left text-sm transition hover:-translate-y-0.5 ${on ? 'ring-2 ring-amber-300' : ''}`}
              >
                <span className={`grid h-5 w-5 shrink-0 place-items-center rounded border ${on ? 'border-emerald-800 bg-emerald-700 text-white' : 'border-[#8a6a2c]'}`}>
                  {on && <Check size={14} aria-hidden />}
                </span>
                <TicketLine id={id} />
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        disabled={!enough}
        onClick={() => onKeep(chosen)}
        className="w-full btn-brass px-4 py-2.5 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {enough
          ? `${t('keepTickets')} ${chosen.length} ${language === 'vi' ? 'thẻ nhiệm vụ' : `ticket${chosen.length === 1 ? '' : 's'}`}`
          : `${t('keepAtLeast')} ${offer.minKeep}`}
      </button>
    </Modal>
  );
}
