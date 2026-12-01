import { GameEntrance } from '@boga/game-ui';
import {
  getBogaEntranceLobbyText,
  MAX_UNFINISHED_ROOMS_PER_USER,
} from '@boga/game-core';
import type { RoomSummary } from '../../server/rooms';
import { MAX_PLAYERS } from '../../shared/types';
import { savedSeats, type GameApi } from '../net/useGame';
import { translateServerMessage, useI18n } from '../i18n';
import { SIXNIMMT_ENTRANCE_CLASSES } from './entrancePresentation';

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
      wordmark="Sixnimmt"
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
      classNames={SIXNIMMT_ENTRANCE_CLASSES}
    />
  );
}
