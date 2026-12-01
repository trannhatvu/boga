import { useEffect, useRef } from 'react';
import type { PlayerView } from '../../shared/redact';
import type { PlayerId } from '../../shared/types';
import { logText } from '../lib/text';
import { useI18n } from '../lib/i18n';

/** The newest event is at the bottom, and the list follows it. */
export function EventLog({ view, me }: { view: PlayerView; me: PlayerId | null }) {
  const { language, t } = useI18n();
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const element = list.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [view.log.length]);

  return (
    <ol ref={list} aria-label={t('events')} className="max-h-[60vh] min-h-24 space-y-1 overflow-y-auto pr-1 text-[13px] text-slate-300">
      {view.log.map((entry, index) => (
        <li key={index} className={index === view.log.length - 1 ? 'text-slate-100' : ''}>
          {logText(entry, view, me, language)}
        </li>
      ))}
    </ol>
  );
}
