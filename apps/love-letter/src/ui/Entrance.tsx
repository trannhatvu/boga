import { GameEntrance } from '@boga/game-ui';
import { getBogaEntranceLobbyText, MAX_UNFINISHED_ROOMS_PER_USER } from '@boga/game-core';
import type { RoomSummary } from '../../server/rooms';
import { MAX_PLAYERS } from '../../shared/types';
import logo from '../assets/logo.svg';
import { savedSeats, type GameApi } from '../net/useGame';
import { translateServerMessage, useI18n } from '../i18n';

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
      wordmark="Love Letter"
      artworkUrl={logo}
      artworkAlt=""
      lede={t('entranceLede')}
      nameLabel={common.yourName}
      namePlaceholder={common.namePlaceholder}
      startLabel={t('startGame')}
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
