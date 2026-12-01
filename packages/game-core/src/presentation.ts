import type { RoomSummaryBase } from './protocol';

/** The shared player palette. All seat orderings use this same sequence. */
export const BOGA_PLAYER_COLORS = [
  '#d9534f',
  '#3b7dd8',
  '#e8a33d',
  '#4aa96c',
  '#8a5bb5',
  '#2aa7a1',
  '#d975b5',
  '#7f8c42',
  '#e27632',
  '#6d7ed1',
] as const;

export type BogaLanguage = 'en' | 'vi';

export type BogaEntranceLobbyText = {
  roomCode: string;
  enterFourLetterCode: string;
  roomLimit: string;
  yourName: string;
  namePlaceholder: string;
  startNewGame: string;
  orJoinOne: string;
  gameCode: string;
  joinGame: string;
  resume: string;
  lobbies: string;
  finished: string;
  playing: string;
  connecting: string;
  connectedStatus: string;
  shareCode: string;
  host: string;
  you: string;
  youName: string;
  offline: string;
  waitingForPlayer: string;
  waitingForHost: string;
  leaveLobby: string;
  backToHomepage: string;
};

export const BOGA_ENTRANCE_LOBBY_TEXT: Record<BogaLanguage, BogaEntranceLobbyText> = {
  en: {
    roomCode: 'Room code',
    enterFourLetterCode: 'Enter the four-letter code from your host.',
    roomLimit: 'You can have at most {max} unfinished rooms. Finish one before creating or joining another.',
    yourName: 'Your name',
    namePlaceholder: 'Ann',
    startNewGame: 'Start a new game',
    orJoinOne: 'or join one',
    gameCode: 'Game code',
    joinGame: 'Join game',
    resume: 'Resume',
    lobbies: 'your games',
    finished: 'finished',
    playing: 'playing',
    connecting: 'Connecting…',
    connectedStatus: '{connected}/{max}',
    shareCode: 'Share this code.',
    host: 'host',
    you: 'you',
    youName: 'You',
    offline: 'offline',
    waitingForPlayer: 'Waiting for a player',
    waitingForHost: 'Waiting for the host to start…',
    leaveLobby: 'Leave lobby',
    backToHomepage: 'Back to homepage',
  },
  vi: {
    roomCode: 'Mã phòng',
    enterFourLetterCode: 'Nhập mã gồm bốn chữ cái do chủ phòng cung cấp.',
    roomLimit: 'Bạn chỉ được có tối đa {max} phòng chưa kết thúc. Hãy kết thúc một phòng trước khi tạo hoặc tham gia phòng khác.',
    yourName: 'Tên của bạn',
    namePlaceholder: 'An',
    startNewGame: 'Tạo ván mới',
    orJoinOne: 'hoặc tham gia',
    gameCode: 'Mã phòng',
    joinGame: 'Tham gia',
    resume: 'Tiếp tục',
    lobbies: 'các ván của bạn',
    finished: 'đã kết thúc',
    playing: 'đang chơi',
    connecting: 'Đang kết nối…',
    connectedStatus: '{connected}/{max}',
    shareCode: 'Chia sẻ mã này.',
    host: 'chủ phòng',
    you: 'bạn',
    youName: 'Bạn',
    offline: 'mất kết nối',
    waitingForPlayer: 'Đang chờ người chơi',
    waitingForHost: 'Đang chờ chủ phòng bắt đầu…',
    leaveLobby: 'Rời phòng chờ',
    backToHomepage: 'Về trang chủ',
  },
};

export const BOGA_GAME_TEXT = BOGA_ENTRANCE_LOBBY_TEXT.en;
export type BogaGameText = BogaEntranceLobbyText;

export function getBogaEntranceLobbyText(language: BogaLanguage): BogaEntranceLobbyText {
  return BOGA_ENTRANCE_LOBBY_TEXT[language];
}

export function formatBogaShareCode(language: BogaLanguage, maxPlayers: number): string {
  return language === 'vi'
    ? `Chia sẻ mã này. Tối đa ${maxPlayers} người chơi.`
    : `Share this code. Up to ${maxPlayers} players.`;
}

export function formatBogaRoomLimit(
  language: BogaLanguage,
  maxRooms: number,
): string {
  return getBogaEntranceLobbyText(language).roomLimit.replaceAll('{max}', String(maxRooms));
}

export function formatBogaWaitingForPlayers(language: BogaLanguage, count: number): string {
  return language === 'vi'
    ? `Đang chờ thêm ${count} người`
    : `Waiting for ${count} more`;
}

export type RoomStatusText = {
  finished: string;
  playing: string;
  connected: (connected: number, max: number) => string;
};

export function formatRoomStatus(
  room: Pick<RoomSummaryBase, 'started' | 'finished' | 'connected'>,
  maxPlayers: number,
  text: RoomStatusText = {
    finished: BOGA_GAME_TEXT.finished,
    playing: BOGA_GAME_TEXT.playing,
    connected: (connected, max) => `${connected}/${max}`,
  },
): string {
  if (room.finished) return text.finished;
  if (room.started) return text.playing;
  return text.connected(room.connected, maxPlayers);
}

export function formatBogaRoomStatus(
  room: Pick<RoomSummaryBase, 'started' | 'finished' | 'connected'>,
  maxPlayers: number,
  text: BogaEntranceLobbyText,
): string {
  return formatRoomStatus(room, maxPlayers, {
    finished: text.finished,
    playing: text.playing,
    connected: (connected, max) =>
      text.connectedStatus
        .replaceAll('{connected}', String(connected))
        .replaceAll('{max}', String(max)),
  });
}
