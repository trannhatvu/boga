import type { PlayerChipData } from '@boga/game-ui';
import { Home, Layers, Ticket, Train } from 'lucide-react';
import type { PlayerView } from '../../shared/redact';
import type { PlayerId } from '../../shared/types';
import { STARTING_STATIONS } from '../../shared/types';
import type { Language } from '../lib/i18n';

const STAT_ICON = { size: 12, 'aria-hidden': true } as const;

/** Each player as a chip: points, plus wagons, cards, tickets and stations left. */
export function playerChips(view: PlayerView, me: PlayerId | null, colorOf: (id: PlayerId) => string, language: Language = 'en'): PlayerChipData[] {
  return view.players.map((p) => ({
    id: p.id,
    name: p.name,
    color: colorOf(p.id),
    score: p.points,
    active: view.active === p.id && view.phase !== 'finished',
    offline: !p.connected,
    offlineLabel: language === 'vi' ? 'ngoại tuyến' : 'offline',
    youLabel: p.id === me ? (language === 'vi' ? 'bạn' : 'you') : undefined,
    stats: [
      { icon: <Train {...STAT_ICON} />, value: p.wagons, title: language === 'vi' ? 'Toa xe còn lại' : 'Wagons left' },
      { icon: <Layers {...STAT_ICON} />, value: p.handCount, title: language === 'vi' ? 'Thẻ trên tay' : 'Cards in hand' },
      { icon: <Ticket {...STAT_ICON} />, value: p.ticketCount, title: language === 'vi' ? 'Thẻ nhiệm vụ giữ lại' : 'Tickets kept' },
      { icon: <Home {...STAT_ICON} />, value: p.stations, title: language === 'vi' ? `Ga còn lại (trên ${STARTING_STATIONS})` : `Stations left (of ${STARTING_STATIONS})` },
    ],
  }));
}
