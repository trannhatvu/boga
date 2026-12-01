import { MAX_PLAYERS, MIN_PLAYERS } from '../../shared/types';
import { LobbyScreen } from '@boga/game-ui';
import {
  formatBogaShareCode,
  formatBogaWaitingForPlayers,
  getBogaEntranceLobbyText,
  BOGA_PLAYER_COLORS,
} from '@boga/game-core';
import type { GameApi } from '../net/useGame';
import { translateServerMessage, useI18n } from '../i18n';
import { SIXNIMMT_LOBBY_CLASSES } from './entrancePresentation';

export function Lobby({ api }: { api: GameApi }) {
  const { language, t } = useI18n();
  const common = getBogaEntranceLobbyText(language);
  const room = api.room!;
  const isHost = room.hostId === api.me;
  const online = room.players.filter((p) => p.connected).length;
  const enough = online >= MIN_PLAYERS;

  return (
    <LobbyScreen
      wordmark="Sixnimmt"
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
      startLabel={enough
        ? `${t('dealCards')} (${online} ${t('players')})`
        : formatBogaWaitingForPlayers(language, MIN_PLAYERS - online)}
      waitingLabel={common.waitingForHost}
      leaveLabel={common.leaveLobby}
      onStart={api.startGame}
      onLeave={api.leave}
      showEmptySeats={false}
      classNames={SIXNIMMT_LOBBY_CLASSES}
      error={api.error ? translateServerMessage(api.error, language) : null}
    />
  );
}
