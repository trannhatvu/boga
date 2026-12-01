import type { ReactNode } from 'react';
import {
  formatBogaRoomStatus,
  type BogaEntranceLobbyText,
  type RoomSummaryBase,
} from '@boga/game-core';
import { homepageUrl, useEntranceState, type EntranceApi } from '@boga/game-client';
import { SharedEntranceScreen, type EntranceClassNames } from './Entrance';

export function EntranceHeader({
  wordmark,
  accent,
  artworkUrl,
  artworkAlt,
}: {
  wordmark: string;
  accent?: string;
  artworkUrl?: string;
  artworkAlt?: string;
}) {
  const title = accent && wordmark.includes(accent)
    ? <>
        {wordmark.slice(0, wordmark.indexOf(accent))}
        <span className="text-(--grain)">{accent}</span>
        {wordmark.slice(wordmark.indexOf(accent) + accent.length)}
      </>
    : wordmark;

  if (!artworkUrl) {
    return <h1 className="wordmark">{title}</h1>;
  }

  return (
    <div className="mb-7 flex items-start gap-4">
      <img
        src={artworkUrl}
        alt={artworkAlt ?? wordmark}
        className="h-16 w-16 shrink-0 object-contain"
      />
      <div className="min-w-0">
        <h1 className="wordmark">{title}</h1>
      </div>
    </div>
  );
}

export function GameEntrance<Summary extends RoomSummaryBase>({
  api,
  savedSeats,
  maxUnfinishedRooms,
  roomCodeErrorText,
  translateError,
  wordmark,
  wordmarkAccent,
  artworkUrl,
  artworkAlt,
  lede,
  nameLabel,
  namePlaceholder,
  startLabel,
  joinDividerLabel,
  codeLabel,
  joinLabel,
  resumeLabel,
  resumeSectionLabel,
  text,
  maxPlayers,
  connectingText,
  classNames,
}: {
  api: EntranceApi;
  savedSeats: () => Record<string, string>;
  maxUnfinishedRooms: number;
  roomCodeErrorText: string;
  translateError?: (message: string) => string;
  wordmark: string;
  wordmarkAccent?: string;
  artworkUrl?: string;
  artworkAlt?: string;
  lede: ReactNode;
  nameLabel: ReactNode;
  namePlaceholder: string;
  startLabel: ReactNode;
  joinDividerLabel: ReactNode;
  codeLabel: ReactNode;
  joinLabel: ReactNode;
  resumeLabel: ReactNode;
  resumeSectionLabel: ReactNode;
  text: BogaEntranceLobbyText;
  maxPlayers: number;
  connectingText: ReactNode;
  classNames?: Partial<EntranceClassNames>;
}) {
  const entrance = useEntranceState<Summary>({
    api,
    savedSeats,
    maxUnfinishedRooms,
    roomCodeErrorText,
    translateError,
  });

  return (
    <SharedEntranceScreen
      header={
        <EntranceHeader
          wordmark={wordmark}
          accent={wordmarkAccent}
          artworkUrl={artworkUrl}
          artworkAlt={artworkAlt}
        />
      }
      homeLabel={text.backToHomepage}
      homeUrl={homepageUrl()}
      lede={lede}
      atRoomLimit={entrance.atRoomLimit}
      roomLimitText={text.roomLimit.replaceAll('{max}', String(maxUnfinishedRooms))}
      nameLabel={nameLabel}
      namePlaceholder={namePlaceholder}
      name={entrance.name}
      onNameChange={entrance.setName}
      startLabel={startLabel}
      onCreate={entrance.createRoom}
      joinDividerLabel={joinDividerLabel}
      codeLabel={codeLabel}
      code={entrance.code}
      onCodeChange={entrance.setCode}
      joinLabel={joinLabel}
      onJoin={entrance.joinRoom}
      resumeLabel={resumeLabel}
      resumeSectionLabel={resumeSectionLabel}
      resumeRooms={entrance.lobbies.map((room) => ({
        code: room.code,
        status: formatBogaRoomStatus(room, maxPlayers, text),
      }))}
      onResume={entrance.resume}
      busy={entrance.busy}
      connected={api.connected}
      connectingText={connectingText}
      errorText={entrance.errorText}
      classNames={classNames}
    />
  );
}
