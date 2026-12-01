import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  readGlobalLanguagePreference,
  saveGlobalLanguagePreference,
  subscribeGlobalPreferences,
} from '@boga/game-client';
import { formatBogaRoomLimit } from '@boga/game-core';

export type Language = 'en' | 'vi';
type Parameters = Record<string, string | number>;
export type Translator = (key: TranslationKey, parameters?: Parameters) => string;

const en = {
  language: 'Language',
  switchToVi: 'Switch to Vietnamese',
  switchToEn: 'Switch to English',
  players: 'Players',
  room: 'Room',
  deal: 'Deal',
  turn: 'Turn',
  scores: 'Scores',
  howToPlay: 'How to play',
  menu: 'Menu',
  leaveMenu: 'Leave to menu',
  close: 'Close',
  choosing: 'Choosing',
  picked: 'Picked',
  row: 'row',
  cardsPlayed: 'Cards played this turn',
  cardsPlayedEmpty: 'Cards played this turn appear here.',
  cardsRevealed: 'Cards revealed…',
  youWin: 'You win!',
  wins: 'wins',
  win: 'win',
  dealOver: 'Deal over',
  chooseRow: 'Choose a row to take',
  isChoosingRow: 'is choosing a row',
  pickCard: 'Pick a card',
  waitingFor: 'Waiting for',
  and: 'and',
  someone: 'Someone',
  revealing: 'Revealing…',
  wait: 'Wait',
  played: 'Played',
  playCard: 'Play',
  changeCard: 'Change to',
  matchOver: 'Match over',
  scoresTitle: 'Scores',
  winner: 'Winner',
  winners: 'Winners',
  fewestBullHeads: 'The fewest bull heads wins.',
  matchEndsAt: 'The match ends after the deal in which someone reaches {score}.',
  player: 'Player',
  now: 'Now',
  total: 'Total',
  startNextDeal: 'Start next deal',
  backToMenu: 'Back to menu',
  helpTitle: 'How to play',
  helpRule1: 'Each deal, everyone gets 10 cards. Four cards start the four rows.',
  helpRule2: 'Every turn, all players secretly pick a card. When everyone has picked, the cards are revealed.',
  helpRule3: 'Cards are placed from lowest to highest. A card joins the row whose last card is the highest one below it.',
  helpRule4: 'The 6th card in a row takes the other five: you collect them, and the 6th card starts a new row.',
  helpRule5: 'A card lower than every row end forces its player to take a whole row of their choice.',
  helpRule6: 'Collected cards cost their bull heads. After 10 turns the deal is scored, and a new deal starts.',
  helpRule7: 'When someone reaches {score} bull heads, the match ends and the lowest score wins.',
  helpTap: 'Tap a card to select it, then press Play. You can change your pick until everyone has played.',
  rowChoiceTitle: 'Choose a row to take',
  rowChoiceLead: 'Your card {card} is lower than every row. Choose a row to take:',
  rowNumber: 'Row',
  yourHand: 'Your hand',
  card: 'Card',
  playedThisTurn: 'played this turn',
  selected: 'selected',
  tableRows: 'Table rows',
  rotateTitle: 'Rotate your device',
  rotateBody: 'Sixnimmt needs a wide screen. Turn your phone sideways to see the table and your hand at once.',
  entranceLede: 'Pick a card, dodge the bulls. 2–10 players, fewest bull heads wins.',
  dealCards: 'Deal cards',
  noGameCode: 'No game with that code.',
  alreadyStarted: 'That game has already started.',
  gameFull: 'That game is full.',
  onlyHost: 'Only the host can start the game.',
  needPlayers: 'You need at least {count} players.',
  notInGame: 'You are not in a game.',
  seatMissing: 'That seat is not in this game.',
  seatReplaced: 'This seat is now active in another connection.',
  gameUnavailable: 'That game is no longer available.',
  persistenceError: 'Room changes could not be saved and may be lost if the server stops.',
  onlyHostResume: 'Only the host can resume the game.',
  onlyHostEnd: 'Only the host can end the game.',
  gameNotPaused: 'The game is not paused.',
  reconnectToResume: 'A disconnected player must reconnect before the game can resume.',
  resumePaused: 'Resume',
  endPaused: 'End game',
  waitForTurnResolution: 'Wait for the current turn to finish.',
  cardNotInHand: 'That card is not in your hand.',
  noRowChoice: 'No row needs to be taken.',
  anotherRowChoice: 'Another player is choosing a row.',
  rowMissing: 'That row does not exist.',
  dealNotOver: 'The deal is not over yet.',
  unknownAction: 'Unknown action.',
  gameNotStarted: 'The game has not started.',
} as const;

export type TranslationKey = keyof typeof en;

const vi: Record<TranslationKey, string> = {
  language: 'Ngôn ngữ',
  switchToVi: 'Chuyển sang tiếng Việt',
  switchToEn: 'Chuyển sang tiếng Anh',
  players: 'Người chơi',
  room: 'Phòng',
  deal: 'Lượt chia',
  turn: 'Lượt',
  scores: 'Điểm',
  howToPlay: 'Cách chơi',
  menu: 'Menu',
  leaveMenu: 'Rời về menu',
  close: 'Đóng',
  choosing: 'Đang chọn',
  picked: 'Đã chọn',
  row: 'hàng',
  cardsPlayed: 'Các lá đã đánh trong lượt này',
  cardsPlayedEmpty: 'Các lá đã đánh trong lượt này sẽ xuất hiện ở đây.',
  cardsRevealed: 'Đang lật bài…',
  youWin: 'Bạn thắng!',
  wins: 'thắng',
  win: 'thắng',
  dealOver: 'Hết lượt chia bài',
  chooseRow: 'Chọn một hàng để lấy',
  isChoosingRow: 'đang chọn hàng để lấy',
  pickCard: 'Chọn lá bài',
  waitingFor: 'Đang chờ',
  and: 'và',
  someone: 'Một người chơi',
  revealing: 'Đang lật bài…',
  wait: 'Chờ',
  played: 'Đã đánh',
  playCard: 'Đánh',
  changeCard: 'Đổi thành',
  matchOver: 'Kết thúc ván',
  scoresTitle: 'Điểm',
  winner: 'Người thắng',
  winners: 'Những người thắng',
  fewestBullHeads: 'Người có ít đầu trâu nhất sẽ thắng.',
  matchEndsAt: 'Ván kết thúc sau lượt chia bài mà có người đạt {score} điểm.',
  player: 'Người chơi',
  now: 'Hiện tại',
  total: 'Tổng',
  startNextDeal: 'Bắt đầu lượt chia tiếp',
  backToMenu: 'Về menu',
  helpTitle: 'Cách chơi',
  helpRule1: 'Mỗi lượt chia bài, mỗi người nhận 10 lá. Bốn lá đầu tạo thành bốn hàng.',
  helpRule2: 'Mỗi lượt, tất cả người chơi bí mật chọn một lá. Khi mọi người đã chọn, các lá được lật lên.',
  helpRule3: 'Các lá được đặt từ thấp đến cao. Lá bài thuộc hàng có lá cuối cao nhất nhưng vẫn thấp hơn lá đang chơi.',
  helpRule4: 'Lá thứ sáu trong một hàng lấy năm lá còn lại: bạn nhận chúng và lá thứ sáu bắt đầu hàng mới.',
  helpRule5: 'Nếu lá bài thấp hơn tất cả lá cuối hàng, người chơi phải lấy một hàng do mình chọn.',
  helpRule6: 'Các lá lấy được cộng điểm đầu trâu. Sau 10 lượt chơi, lượt chia bài được ghi điểm và bắt đầu lượt mới.',
  helpRule7: 'Khi có người đạt {score} đầu trâu, ván kết thúc và người có điểm thấp nhất thắng.',
  helpTap: 'Chạm vào lá bài để chọn, rồi nhấn Đánh. Bạn có thể đổi lá cho đến khi mọi người đã chơi.',
  rowChoiceTitle: 'Chọn hàng để lấy',
  rowChoiceLead: 'Lá {card} của bạn thấp hơn tất cả lá cuối hàng. Hãy chọn một hàng để lấy:',
  rowNumber: 'Hàng',
  yourHand: 'Bài trên tay',
  card: 'Lá',
  playedThisTurn: 'đã đánh trong lượt này',
  selected: 'đã chọn',
  tableRows: 'Các hàng trên bàn',
  rotateTitle: 'Xoay thiết bị',
  rotateBody: 'Sixnimmt cần màn hình rộng. Hãy xoay điện thoại sang ngang để xem bàn chơi và bài trên tay cùng lúc.',
  entranceLede: 'Chọn lá bài, né đầu trâu. 2–10 người chơi, ai ít đầu trâu nhất sẽ thắng.',
  dealCards: 'Chia bài',
  noGameCode: 'Không có ván nào với mã này.',
  alreadyStarted: 'Ván này đã bắt đầu.',
  gameFull: 'Ván này đã đầy.',
  onlyHost: 'Chỉ chủ phòng mới có thể bắt đầu ván.',
  needPlayers: 'Bạn cần ít nhất {count} người chơi.',
  notInGame: 'Bạn không ở trong ván chơi.',
  seatMissing: 'Ghế của bạn không thuộc ván này.',
  seatReplaced: 'Ghế này hiện đang hoạt động ở một kết nối khác.',
  gameUnavailable: 'Ván chơi này không còn tồn tại.',
  persistenceError: 'Không thể lưu thay đổi phòng. Dữ liệu có thể bị mất khi máy chủ dừng.',
  onlyHostResume: 'Chỉ chủ phòng mới có thể tiếp tục ván.',
  onlyHostEnd: 'Chỉ chủ phòng mới có thể kết thúc ván.',
  gameNotPaused: 'Ván chơi đang không tạm dừng.',
  reconnectToResume: 'Người chơi bị ngắt kết nối phải kết nối lại trước khi ván tiếp tục.',
  resumePaused: 'Tiếp tục',
  endPaused: 'Kết thúc ván',
  waitForTurnResolution: 'Hãy đợi lượt chơi hiện tại kết thúc.',
  cardNotInHand: 'Lá bài đó không có trong tay bạn.',
  noRowChoice: 'Không có hàng nào cần được lấy.',
  anotherRowChoice: 'Người chơi khác đang chọn một hàng.',
  rowMissing: 'Hàng đó không tồn tại.',
  dealNotOver: 'Lượt chia bài chưa kết thúc.',
  unknownAction: 'Hành động không xác định.',
  gameNotStarted: 'Ván chơi chưa bắt đầu.',
};

function interpolate(template: string, parameters?: Parameters): string {
  if (!parameters) return template;
  return Object.entries(parameters).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

export function translate(language: Language, key: TranslationKey, parameters?: Parameters): string {
  return interpolate(language === 'vi' ? vi[key] : en[key], parameters);
}

export function translateServerMessage(message: string, language: Language): string {
  const roomLimit = message.match(
    /^You can have at most (\d+) unfinished (rooms|games)\. Finish one before (?:creating or joining another|starting another)\.$/,
  );
  if (roomLimit) {
    return formatBogaRoomLimit(language, Number(roomLimit[1]));
  }
  const map: Record<string, TranslationKey> = {
    'No game with that code.': 'noGameCode',
    'That game has already started.': 'alreadyStarted',
    'That game is full.': 'gameFull',
    'Only the host can start the game.': 'onlyHost',
    'You are not in a game.': 'notInGame',
    'That seat is not in this game.': 'seatMissing',
    'This seat is now active in another connection.': 'seatReplaced',
    'That game is no longer available.': 'gameUnavailable',
    'Room changes could not be saved and may be lost if the server stops.': 'persistenceError',
    'Only the host can resume the game.': 'onlyHostResume',
    'Only the host can end the game.': 'onlyHostEnd',
    'The game is not paused.': 'gameNotPaused',
    'A disconnected player must reconnect before the game can resume.': 'reconnectToResume',
    'Wait for the current turn to finish.': 'waitForTurnResolution',
    'That card is not in your hand.': 'cardNotInHand',
    'No row needs to be taken.': 'noRowChoice',
    'Another player is choosing a row.': 'anotherRowChoice',
    'That row does not exist.': 'rowMissing',
    'The deal is not over yet.': 'dealNotOver',
    'Unknown action.': 'unknownAction',
    'The match is over.': 'matchOver',
    'You are not in this game.': 'notInGame',
    'The game has not started.': 'gameNotStarted',
  };
  const key = map[message];
  if (key) return translate(language, key);

  const needPlayers = message.match(/^You need at least (\d+) players\.$/);
  if (needPlayers) {
    return translate(language, 'needPlayers', { count: Number(needPlayers[1]) });
  }
  return message;
}

type I18nValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
  t: Translator;
};

const defaultI18n: I18nValue = {
  language: 'en',
  setLanguage: () => undefined,
  toggleLanguage: () => undefined,
  t: (key, parameters) => translate('en', key, parameters),
};

const I18nContext = createContext(defaultI18n);

function readLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  return readGlobalLanguagePreference(window.localStorage);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(readLanguage);
  const t: Translator = (key, parameters) => translate(language, key, parameters);

  useEffect(() => {
    document.documentElement.lang = language;
    saveGlobalLanguagePreference(window.localStorage, language);
  }, [language]);

  useEffect(() => subscribeGlobalPreferences(() => {
    setLanguage(readGlobalLanguagePreference(window.localStorage));
  }), []);

  const toggleLanguage = () => setLanguage((current) => current === 'en' ? 'vi' : 'en');

  return (
    <I18nContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
