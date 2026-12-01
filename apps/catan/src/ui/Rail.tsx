import type { PlayerView } from '../../shared/redact';
import { RESOURCES, type PlayerId } from '../../shared/types';
import { RESOURCE_COLOR, ResourceGlyph } from '../board/icons';
import { resourceName, translateGameLog, useI18n, type Translator } from '../i18n';
import type { PlayerChipData } from '@boga/game-ui';
import { getBogaEntranceLobbyText, type BogaLanguage } from '@boga/game-core';

/** Each player as a chip for the top bar: victory points, hand, development cards and knights. */
export function playerChips(view: PlayerView, me: PlayerId | null, t: Translator, language: BogaLanguage): PlayerChipData[] {
  const common = getBogaEntranceLobbyText(language);
  return view.players.map((p) => {
    const owed = view.pendingDiscards[p.id];
    return {
      id: p.id,
      name: p.name,
      color: p.color,
      score: p.victoryPoints,
      active: p.id === view.currentPlayerId,
      offline: !p.connected,
      offlineLabel: common.offline,
      youLabel: p.id === me ? common.you : undefined,
      badges: [
        ...(view.longestRoad.owner === p.id ? [t('awardRoad')] : []),
        ...(view.largestArmy.owner === p.id ? [t('awardArmy')] : []),
      ],
      stats: [
        { value: p.handSize, label: t('cards') },
        { value: p.devCardCount, label: t('devShort') },
        { value: p.knightsPlayed, label: t('knights') },
      ],
      extra: owed ? <span className="text-(--grain)">{t('discarding', { count: owed })}</span> : undefined,
    };
  });
}

/** The shared supply: what is left in the bank and the development deck. */
export function Bank({ view }: { view: PlayerView }) {
  const { language, t } = useI18n();
  return (
    <div className="flex flex-nowrap items-center justify-between gap-x-[2px] border-b border-(--panel-line) px-2.5 py-2 text-[12px] whitespace-nowrap compact:justify-between compact:px-2 compact:py-1 compact:text-[11px]" aria-label={t('bank')}>
      <span className="text-[11px] text-(--text-dim) compact:hidden">{t('bank')}</span>
      {RESOURCES.map((r) => (
        <span key={r} className="flex items-center gap-px data-[empty=true]:opacity-40" title={resourceName(language, r)} data-empty={view.bank[r] === 0}>
          <span className="block size-3" style={{ color: RESOURCE_COLOR[r] }}>
            <ResourceGlyph resource={r} />
          </span>
          <b className="text-[11px] tabular-nums">{view.bank[r]}</b>
        </span>
      ))}
      <span className="flex items-center gap-px" title={t('developmentCards')}>
        <span className="block size-3 rounded-[2px] bg-(--panel-line) text-center font-display text-[9px] font-extrabold leading-3 text-(--text)">?</span>
        <b className="text-[11px] tabular-nums">{view.devDeckSize}</b>
      </span>
    </div>
  );
}

/** The event log, newest first. It opens in a dialog instead of taking room beside the board. */
export function EventLog({ view }: { view: PlayerView }) {
  const { language, t } = useI18n();
  return (
    <div className="log flex max-h-[55vh] min-h-0 flex-col-reverse gap-[7px] overflow-y-auto pt-1 pb-3 text-[13px] leading-[1.45]">
      {view.log.length === 0 && <p className="log-empty">{t('nothingHappened')}</p>}
      {[...view.log].reverse().map((entry) => {
        const who = view.players.find((p) => p.id === entry.player);
        return (
          <p key={entry.id} className="log-entry rounded-sm text-(--text-dim)">
            {who && <b className="font-semibold" style={{ color: who.color }}>{who.name}</b>} {translateGameLog(entry.text, language)}
          </p>
        );
      })}
    </div>
  );
}
