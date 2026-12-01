import {
  formatBogaShareCode,
  formatBogaWaitingForPlayers,
  getBogaEntranceLobbyText,
  BOGA_PLAYER_COLORS,
} from '@boga/game-core';
import { MAPS, isMapId } from '../../shared/scenario';
import type { GameApi } from '../net/useGame';
import { LobbyScreen } from '@boga/game-ui';
import { FIELD, FIELD_LABEL, INPUT } from './styles';
import { localizedMapBlurb, localizedMapName, useI18n } from '../i18n';
import { MAX_PLAYERS, MIN_PLAYERS } from '../../shared/types';

export function Lobby({ api }: { api: GameApi }) {
  const { language, t } = useI18n();
  const common = getBogaEntranceLobbyText(language);
  const room = api.room!;
  const isHost = room.hostId === api.me;
  const online = room.players.filter((p) => p.connected).length;
  const enough = online >= MIN_PLAYERS;

  return (
    <LobbyScreen
      wordmark={
        <>
          Cat<span>a</span>n
        </>
      }
      roomCode={room.code}
      roomCodeLabel={common.roomCode}
      shareText={formatBogaShareCode(language, MAX_PLAYERS)}
      players={room.players}
      playerColors={BOGA_PLAYER_COLORS}
      hostId={room.hostId}
      myId={api.me}
      maxPlayers={MAX_PLAYERS}
      hostLabel={common.host}
      youLabel={common.you}
      offlineLabel={common.offline}
      emptyLabel={common.waitingForPlayer}
      isHost={isHost}
      enough={enough}
      startLabel={enough ? t('dealGame') : formatBogaWaitingForPlayers(language, MIN_PLAYERS - online)}
      waitingLabel={common.waitingForHost}
      leaveLabel={common.leaveLobby}
      onStart={api.startGame}
      onLeave={api.leave}
      error={api.error}
      extra={
        <label className={FIELD}>
          <span className={FIELD_LABEL}>{t('map')}</span>
          <select
            className={INPUT}
            value={room.map}
            disabled={!isHost}
            onChange={(e) => isMapId(e.target.value) && api.setMap(e.target.value)}
          >
            {Object.values(MAPS).map((m) => (
              <option key={m.id} value={m.id}>
                {localizedMapName(language, m.id)}
              </option>
            ))}
          </select>
          <span className="mt-1.5 block text-left text-[13px] text-(--text-dim)">{localizedMapBlurb(language, room.map)}</span>
        </label>
      }
    />
  );
}
