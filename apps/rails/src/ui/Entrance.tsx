import { appUrl } from '@boga/game-client';
import { GameEntrance } from '@boga/game-ui';
import {
  getBogaEntranceLobbyText,
  MAX_UNFINISHED_ROOMS_PER_USER,
} from '@boga/game-core';
import type { RoomSummary } from '../../server/rooms';
import { savedSeats, type GameApi } from '../net/useGame';
import { translateServerMessage, useI18n } from '../lib/i18n';
import { MAX_PLAYERS } from '../../shared/types';

export function Entrance({ api }: { api: GameApi }) {
  const { language, t } = useI18n();
  const common = getBogaEntranceLobbyText(language);

  return (
    <GameEntrance<RoomSummary>
      api={api}
      savedSeats={savedSeats}
      maxUnfinishedRooms={MAX_UNFINISHED_ROOMS_PER_USER}
      roomCodeErrorText={common.enterFourLetterCode}
      translateError={(message) => translateServerMessage(message, language)}
      wordmark="Rails"
      artworkUrl={appUrl('/assets/rails/entrance.webp')}
      artworkAlt="Rails"
      lede={t('entranceLede')}
      nameLabel={common.yourName}
      namePlaceholder={common.namePlaceholder}
      startLabel={common.startNewGame}
      joinDividerLabel={common.orJoinOne}
      codeLabel={common.gameCode}
      joinLabel={common.joinGame}
      resumeLabel={common.resume}
      resumeSectionLabel={common.lobbies}
      text={common}
      maxPlayers={MAX_PLAYERS}
      connectingText={common.connecting}
    />
  );
}
