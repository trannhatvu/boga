import type { PlayerView } from '../shared/redact';
import type { PlayerId } from '../shared/types';
import { getBogaEntranceLobbyText } from '@boga/game-core';
import { translate, type Language } from './i18n';

export function nameFor(view: PlayerView, id: PlayerId, me: PlayerId | null, language: Language = 'en'): string {
  if (id === me) return getBogaEntranceLobbyText(language).youName;
  return view.players.find((p) => p.id === id)?.name ?? id;
}

function list(names: string[], language: Language): string {
  if (names.length <= 1) return names.join('');
  const separator = language === 'vi' ? ' và ' : ' and ';
  return `${names.slice(0, -1).join(', ')}${separator}${names[names.length - 1]}`;
}

/** One line telling a player what the table is waiting for. */
export function statusText(view: PlayerView, me: PlayerId | null, busy: boolean, language: Language = 'en'): string {
  if (busy) return translate(language, 'cardsRevealed');
  switch (view.phase) {
    case 'finished': {
      const winners = view.winners.map((id) => nameFor(view, id, me, language));
      if (winners.length === 1 && view.winners[0] === me) return translate(language, 'youWin');
      return `${list(winners, language)} ${translate(language, winners.length === 1 ? 'wins' : 'win')}`;
    }
    case 'dealOver':
      return translate(language, 'dealOver');
    case 'pickRow':
      if (view.picking === me) return translate(language, 'chooseRow');
      return `${view.picking ? nameFor(view, view.picking, me, language) : translate(language, 'someone')} ${translate(language, 'isChoosingRow')}`;
    case 'choosing': {
      if (view.you?.chosen == null) return translate(language, 'pickCard');
      const common = getBogaEntranceLobbyText(language);
      const waiting = view.players.filter((p) => !p.hasChosen).map((p) =>
        p.connected ? p.name : `${p.name} (${common.offline})`,
      );
      return waiting.length ? `${translate(language, 'waitingFor')} ${list(waiting, language)}` : '';
    }
  }
}
