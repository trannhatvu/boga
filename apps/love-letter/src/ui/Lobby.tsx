import { LobbyScreen } from '@boga/game-ui';
import {
  BOGA_PLAYER_COLORS,
  formatBogaShareCode,
  formatBogaWaitingForPlayers,
  getBogaEntranceLobbyText,
} from '@boga/game-core';
import { MAX_PLAYERS, MIN_PLAYERS } from '../../shared/types';
import type { GameApi } from '../net/useGame';
import { translateServerMessage, useI18n } from '../i18n';

export function Lobby({ api }: { api: GameApi }) {
  const { language, t } = useI18n();
  const common = getBogaEntranceLobbyText(language);
  const room = api.room!;
  const online = room.players.filter((player) => player.connected).length;
  const enough = online >= MIN_PLAYERS;
  return (
    <LobbyScreen
      wordmark="Love Letter"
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
      isHost={room.hostId === api.me}
      enough={enough}
      startLabel={
        enough
          ? t('startWithPlayers', { online, max: MAX_PLAYERS })
          : formatBogaWaitingForPlayers(language, MIN_PLAYERS - online)
      }
      waitingLabel={common.waitingForHost}
      leaveLabel={common.leaveLobby}
      onStart={api.startGame}
      onLeave={api.leave}
      showEmptySeats
      error={api.error ? translateServerMessage(api.error, language) : null}
    />
  );
}
