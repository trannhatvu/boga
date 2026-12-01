import type { PlayerView } from '../../shared/redact';
import { ROUTE_BY_ID } from '../../shared/graph';
import type { LogEntry, PlayerId } from '../../shared/types';
import { cardLabel } from './colors';
import type { Language } from './i18n';

export function nameFor(view: PlayerView, id: PlayerId, me: PlayerId | null, language: Language = 'en'): string {
  if (id === me) return language === 'vi' ? 'Bạn' : 'You';
  return view.players.find((p) => p.id === id)?.name ?? id;
}

export function routeName(routeId: string): string {
  const route = ROUTE_BY_ID[routeId];
  return route ? `${route.from} – ${route.to}` : routeId;
}

const plural = (count: number, word: string, language: Language = 'en') =>
  language === 'vi' ? `${count} ${word}` : `${count} ${word}${count === 1 ? '' : 's'}`;

/** One line of the event log. */
export function logText(entry: LogEntry, view: PlayerView, me: PlayerId | null, language: Language = 'en'): string {
  const who = (id: PlayerId) => nameFor(view, id, me, language);
  const vi = language === 'vi';
  switch (entry.kind) {
    case 'start':
      return vi ? 'Trò chơi bắt đầu' : 'The game started';
    case 'drawDeck':
      return vi ? `${who(entry.playerId)} đã rút một thẻ từ chồng bài` : `${who(entry.playerId)} drew a card from the deck`;
    case 'drawMarket':
      return vi
        ? `${who(entry.playerId)} đã lấy thẻ ${cardLabel(entry.card, 'vi').toLowerCase()}`
        : `${who(entry.playerId)} took a ${cardLabel(entry.card).toLowerCase()} card`;
    case 'marketReset':
      return vi ? 'Ba đầu máy xuất hiện: năm thẻ đang mở đã được thay' : 'Three locomotives showed: the face-up cards were replaced';
    case 'drawTickets':
      return vi ? `${who(entry.playerId)} đã rút thẻ nhiệm vụ` : `${who(entry.playerId)} drew new tickets`;
    case 'keepTickets':
      return vi
        ? `${who(entry.playerId)} đã giữ ${entry.kept} trong ${entry.offered} thẻ được rút`
        : `${who(entry.playerId)} kept ${plural(entry.kept, 'ticket')} of ${entry.offered}`;
    case 'claim':
      return vi
        ? `${who(entry.playerId)} đã chiếm ${routeName(entry.routeId)} (+${entry.points})`
        : `${who(entry.playerId)} claimed ${routeName(entry.routeId)} (+${entry.points})`;
    case 'tunnel':
      return entry.extra === 0
        ? vi
          ? `${who(entry.playerId)} đã thử đường hầm ${routeName(entry.routeId)}: không cần thẻ bổ sung`
          : `${who(entry.playerId)} tried a tunnel on ${routeName(entry.routeId)}: no extra cards needed`
        : vi
          ? `${who(entry.playerId)} đã thử đường hầm ${routeName(entry.routeId)}: cần ${entry.extra} thẻ bổ sung`
          : `${who(entry.playerId)} tried a tunnel on ${routeName(entry.routeId)}: ${plural(entry.extra, 'extra card')} needed`;
    case 'tunnelGiveUp':
      return vi
        ? `${who(entry.playerId)} đã bỏ qua đường hầm ${routeName(entry.routeId)}`
        : `${who(entry.playerId)} gave up the tunnel ${routeName(entry.routeId)}`;
    case 'station':
      return vi
        ? `${who(entry.playerId)} đã xây ga tại ${entry.city}`
        : `${who(entry.playerId)} built a station in ${entry.city}`;
    case 'pass':
      return vi ? `${who(entry.playerId)} không còn nước đi và đã qua lượt` : `${who(entry.playerId)} had no move and passed`;
    case 'lastRound':
      return vi ? `${who(entry.playerId)} sắp hết toa xe: vòng cuối!` : `${who(entry.playerId)} is nearly out of wagons: last round!`;
    case 'finished':
      return vi ? 'Trò chơi kết thúc' : 'The game is over';
  }
}

/** One line telling a player what the table is waiting for. */
export function statusText(view: PlayerView, me: PlayerId | null, language: Language = 'en'): string {
  const mover = nameFor(view, view.active, me, language);
  const mine = view.active === me;
  const vi = language === 'vi';
  switch (view.phase) {
    case 'setup':
      if (view.you?.offer) return vi ? 'Chọn thẻ nhiệm vụ ban đầu' : 'Choose your starting tickets';
      return view.choosing.length > 0
        ? vi
          ? `Đang chờ ${view.choosing.map((id) => nameFor(view, id, me, language)).join(', ')}`
          : `Waiting for ${view.choosing.map((id) => nameFor(view, id, me, language)).join(', ')}`
        : vi ? 'Đang bắt đầu…' : 'Starting…';
    case 'turn':
      return mine ? (vi ? 'Lượt của bạn' : 'Your turn') : (vi ? `Lượt của ${mover}` : `${mover}'s turn`);
    case 'drawSecond':
      return mine ? (vi ? 'Rút thẻ thứ hai' : 'Take a second card') : (vi ? `${mover} đang rút thẻ thứ hai` : `${mover} is taking a second card`);
    case 'tickets':
      return mine ? (vi ? 'Chọn thẻ nhiệm vụ giữ lại' : 'Choose the tickets to keep') : (vi ? `${mover} đang chọn thẻ nhiệm vụ` : `${mover} is choosing tickets`);
    case 'tunnel':
      return mine ? (vi ? 'Trả thẻ đường hầm hoặc từ bỏ' : 'Pay for the tunnel or give up') : (vi ? `${mover} đang đối mặt với đường hầm` : `${mover} is facing a tunnel`);
    case 'finished': {
      const winners = view.winners.map((id) => nameFor(view, id, me, language));
      if (winners.length === 1 && view.winners[0] === me) return vi ? 'Bạn thắng!' : 'You win!';
      return vi
        ? `${winners.join(' và ')} ${winners.length === 1 ? 'thắng' : 'thắng'}`
        : `${winners.join(' and ')} ${winners.length === 1 ? 'wins' : 'win'}`;
    }
  }
}
