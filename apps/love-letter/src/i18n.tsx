import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  readGlobalLanguagePreference,
  saveGlobalLanguagePreference,
  subscribeGlobalPreferences,
} from '@boga/game-client';
import { formatBogaRoomLimit } from '@boga/game-core';
import type { Card } from '../shared/cards';

export type Language = 'en' | 'vi';
type Parameters = Record<string, string | number>;
export type Translator = (key: TranslationKey, parameters?: Parameters) => string;

const en = {
  language: 'Language',
  switchToVi: 'Switch to Vietnamese',
  switchToEn: 'Switch to English',
  room: 'Room',
  round: 'Round',
  turn: 'Turn',
  players: 'Players',
  cards: 'cards',
  card: 'card',
  you: 'you',
  offline: 'Offline',
  protected: 'Protected',
  eliminated: 'Eliminated',
  playerFallback: 'Player',
  entranceLede: 'A hidden-hand duel of deduction and royal intrigue for 2–4 players.',
  startGame: 'Deal the letters',
  startWithPlayers: 'Start ({online}/{max})',
  yourTurn: 'Your turn',
  yourTurnHint: 'You drew a card. Choose one to play; tap it again to play it.',
  playerTurn: "{name}'s turn",
  reconnecting: 'Reconnecting…',
  deck: 'Draw pile',
  discard: 'Discard',
  setAside: 'Face-down reserve',
  secretCard: 'One secret card',
  faceUpRemoved: 'Removed face up',
  yourHand: 'Your hand',
  handOf: "{name}'s hand",
  yourDiscards: 'Your discards',
  noDiscards: 'No discards',
  selectCard: 'Choose a card from your hand.',
  playCard: 'Play card',
  chooseTarget: 'Choose a target',
  chooseGuess: 'Name a card',
  confirmPlay: 'Play',
  cancel: 'Cancel',
  targetSelf: 'yourself',
  actions: 'Actions',
  waitingFor: 'Waiting for {name}',
  privateKnowledge: 'Private knowledge',
  noPrivateKnowledge: 'No cards have been revealed to you yet.',
  noteCurrent: '{name} holds {card}.',
  noteStale: '{name} held {card} — out of date.',
  help: 'How to play',
  eventLog: 'Event log',
  close: 'Close',
  noEvents: 'No moves yet.',
  lastPlay: 'Last play',
  table: 'Game table',
  piles: 'Piles',
  scores: 'Scores',
  roundOver: 'Round over',
  roundWonBy: 'Round won by {names}',
  matchOver: 'Match over',
  winner: 'Winner',
  winners: 'Winners',
  tokenTarget: 'First to {count}',
  startNextRound: 'Start next round',
  waitingForStarter: 'Waiting for {name} to start the next round.',
  finalHands: 'Final hands',
  holds: 'holds',
  discardTotal: 'discards total {total}',
  decidedByElimination: 'Last player standing.',
  decidedByCard: 'The deck ran out: the highest card wins.',
  decidedByDiscards: 'Tied on cards: the highest discard total wins.',
  decidedByShare: 'Tied on cards and discards: the round is shared.',
  leaveMenu: 'Leave to menu',
  score: 'Score',
  soundOn: 'Turn sound on',
  soundOff: 'Turn sound off',
  musicOn: 'Play music',
  musicOff: 'Pause music',
  help1: 'Each turn you draw a card, then play one of your two. You cannot skip.',
  help2: 'Guard: name a non-Guard card. Priest: privately see a hand. Baron: compare cards; the lower card is eliminated.',
  help3: 'Handmaid protects you until your next turn. Prince makes a player discard and draw. King swaps hands.',
  help4: 'Countess must be played with King or Prince. Discarding Princess eliminates you.',
  help5: 'Win a round by being the last player standing or holding the highest card when the deck ends. First to the token target wins the match.',
  help6: 'One card is always set aside face down. With two players, three more are removed face up.',
  helpTap: 'Select a card, choose a target or guess when asked, then confirm. Tap a selected card again to play it.',
  played: '{name} played {card}.',
  playedOn: '{name} played {card} on {target}.',
  playedOnYou: '{name} played {card} on you.',
  guessed: '{name} guessed {card}.',
  guessWrong: 'The guess was wrong.',
  noTarget: 'No one could be targeted, so it had no effect.',
  forcedDiscard: '{name} discarded {card}.',
  playerEliminated: '{name} was eliminated.',
  eliminatedShowing: '{name} was eliminated, showing {card}.',
  roundStarted: 'Round {round} begins. {name} goes first.',
  roundWinner: '{name} won round {round}.',
  matchWinner: '{name} won the match.',
  noGame: 'No game with that code.',
  started: 'That game has already started.',
  full: 'That game is full.',
  onlyHost: 'Only the host can start the game.',
  notInGame: 'You are not in a game.',
  notInThisGame: 'You are not in this game.',
  gameNotStarted: 'The game has not started.',
  gameAlreadyStarted: 'The game has already started.',
  noSeat: 'That seat is not in this game.',
  replaced: 'This seat is now active in another connection.',
  unavailable: 'That game is no longer available.',
  persistenceError: 'Room changes could not be saved and may be lost if the server stops.',
  onlyHostResume: 'Only the host can resume the game.',
  onlyHostEnd: 'Only the host can end the game.',
  gameNotPaused: 'The game is not paused.',
  reconnectToResume: 'A disconnected player must reconnect before the game can resume.',
  resumePaused: 'Resume',
  endPaused: 'End game',
  needPlayers: 'You need at least {count} players.',
  notYourTurn: 'It is not your turn.',
  illegalCard: 'That card cannot be played now.',
  illegalTarget: 'Choose a legal target.',
  noLegalTarget: 'That card has no legal target.',
  illegalGuess: 'Guess a card other than Guard.',
  onlyGuardNames: 'Only a Guard can name a card.',
  roundNotOver: 'The round is not over.',
  cannotStartRound: 'You cannot start the next round.',
  matchEnded: 'The match is over.',
  unknownAction: 'Unknown action.',
  cardGuard: 'Guard',
  cardReference: 'Cards',
  copies: '×{count}',
  effectGuard: 'Name a card other than Guard; if the target holds it, they are eliminated.',
  effectPriest: 'Secretly look at another player’s hand.',
  effectBaron: 'Secretly compare hands with another player; the lower card is eliminated.',
  effectHandmaid: 'You cannot be targeted until your next turn.',
  effectPrince: 'Choose a player (you may choose yourself) to discard their card and draw a new one.',
  effectKing: 'Swap hands with another player.',
  effectCountess: 'No effect, but you must play it if you hold the King or Prince.',
  effectPrincess: 'If you discard this card for any reason, you are eliminated.',
  cardPriest: 'Priest',
  cardBaron: 'Baron',
  cardHandmaid: 'Handmaid',
  cardPrince: 'Prince',
  cardKing: 'King',
  cardCountess: 'Countess',
  cardPrincess: 'Princess',
} as const;

export type TranslationKey = keyof typeof en;

const vi: Record<TranslationKey, string> = {
  language: 'Ngôn ngữ',
  switchToVi: 'Chuyển sang tiếng Việt',
  switchToEn: 'Chuyển sang tiếng Anh',
  room: 'Phòng',
  round: 'Vòng',
  turn: 'Lượt',
  players: 'Người chơi',
  cards: 'lá',
  card: 'lá',
  you: 'bạn',
  offline: 'Ngoại tuyến',
  protected: 'Được bảo vệ',
  eliminated: 'Đã bị loại',
  playerFallback: 'Người chơi',
  entranceLede: 'Trò chơi bài úp mặt về suy luận và mưu kế trong triều đình cho 2–4 người.',
  startGame: 'Chia thư',
  startWithPlayers: 'Bắt đầu ({online}/{max})',
  yourTurn: 'Lượt của bạn',
  yourTurnHint: 'Bạn đã rút một lá. Chọn một lá để đánh; chạm lần nữa để đánh.',
  playerTurn: 'Lượt của {name}',
  reconnecting: 'Đang kết nối lại…',
  deck: 'Chồng bài',
  discard: 'Bài đã bỏ',
  setAside: 'Lá để riêng úp',
  secretCard: 'Một lá bí mật',
  faceUpRemoved: 'Lá bỏ ra ngửa',
  yourHand: 'Bài trên tay',
  handOf: 'Bài của {name}',
  yourDiscards: 'Bài bạn đã bỏ',
  noDiscards: 'Chưa bỏ lá nào',
  selectCard: 'Chọn một lá trên tay.',
  playCard: 'Đánh bài',
  chooseTarget: 'Chọn mục tiêu',
  chooseGuess: 'Đoán lá bài',
  confirmPlay: 'Đánh',
  cancel: 'Hủy',
  targetSelf: 'chính bạn',
  actions: 'Hành động',
  waitingFor: 'Đang chờ {name}',
  privateKnowledge: 'Thông tin riêng',
  noPrivateKnowledge: 'Bạn chưa được xem lá nào.',
  noteCurrent: '{name} đang cầm {card}.',
  noteStale: '{name} từng cầm {card} — đã cũ.',
  help: 'Cách chơi',
  eventLog: 'Nhật ký',
  close: 'Đóng',
  noEvents: 'Chưa có nước đi.',
  lastPlay: 'Nước đi gần nhất',
  table: 'Bàn chơi',
  piles: 'Các chồng bài',
  scores: 'Điểm',
  roundOver: 'Hết vòng',
  roundWonBy: 'Người thắng vòng: {names}',
  matchOver: 'Kết thúc ván',
  winner: 'Người thắng',
  winners: 'Những người thắng',
  tokenTarget: 'Cần {count} điểm',
  startNextRound: 'Bắt đầu vòng tiếp theo',
  waitingForStarter: 'Đang chờ {name} bắt đầu vòng tiếp theo.',
  finalHands: 'Bài cuối vòng',
  holds: 'cầm',
  discardTotal: 'tổng bài bỏ {total}',
  decidedByElimination: 'Người cuối cùng còn lại.',
  decidedByCard: 'Hết bài: lá cao nhất thắng.',
  decidedByDiscards: 'Bằng lá bài: tổng bài bỏ cao nhất thắng.',
  decidedByShare: 'Bằng cả lá bài và bài bỏ: cùng thắng vòng.',
  leaveMenu: 'Rời về menu',
  score: 'Điểm',
  soundOn: 'Bật âm thanh',
  soundOff: 'Tắt âm thanh',
  musicOn: 'Phát nhạc',
  musicOff: 'Tạm dừng nhạc',
  help1: 'Mỗi lượt, rút một lá rồi đánh một trong hai lá trên tay. Không được bỏ lượt.',
  help2: 'Lính gác: đoán một lá không phải Lính gác. Linh mục: xem riêng một tay bài. Nam tước: so bài; lá thấp hơn bị loại.',
  help3: 'Hầu gái bảo vệ bạn đến lượt kế tiếp. Hoàng tử buộc một người bỏ và rút bài. Vua đổi bài.',
  help4: 'Nữ bá tước phải được đánh nếu cùng tay với Vua hoặc Hoàng tử. Bỏ Công chúa vì bất kỳ lý do gì đều bị loại.',
  help5: 'Thắng vòng khi loại hết đối thủ, hoặc khi hết bài mà bạn cầm lá số cao nhất. Thắng 7 vòng (2 người), 5 vòng (3 người) hoặc 4 vòng (4 người) để thắng ván.',
  help6: 'Luôn có một lá được bỏ riêng úp. Ván 2 người bỏ thêm ba lá ngửa.',
  helpTap: 'Chọn lá, chọn mục tiêu hoặc đoán bài khi được hỏi, rồi xác nhận. Chạm lại vào lá đang chọn để đánh.',
  played: '{name} đã đánh {card}.',
  playedOn: '{name} đã đánh {card} lên {target}.',
  playedOnYou: '{name} đã đánh {card} lên bạn.',
  guessed: '{name} đã đoán {card}.',
  guessWrong: 'Đoán sai.',
  noTarget: 'Không có mục tiêu hợp lệ nên lá bài không có tác dụng.',
  forcedDiscard: '{name} đã bỏ {card}.',
  playerEliminated: '{name} đã bị loại.',
  eliminatedShowing: '{name} đã bị loại, lật {card}.',
  roundStarted: 'Vòng {round} bắt đầu. {name} đi trước.',
  roundWinner: '{name} đã thắng vòng {round}.',
  matchWinner: '{name} đã thắng ván.',
  noGame: 'Không có ván nào với mã này.',
  started: 'Ván này đã bắt đầu.',
  full: 'Ván này đã đầy.',
  onlyHost: 'Chỉ chủ phòng mới có thể bắt đầu ván.',
  notInGame: 'Bạn không ở trong ván chơi.',
  notInThisGame: 'Bạn không ở trong ván chơi này.',
  gameNotStarted: 'Ván chơi chưa bắt đầu.',
  gameAlreadyStarted: 'Ván chơi đã bắt đầu.',
  noSeat: 'Ghế này không thuộc ván chơi.',
  replaced: 'Ghế này hiện đang hoạt động ở kết nối khác.',
  unavailable: 'Ván chơi này không còn tồn tại.',
  persistenceError: 'Không thể lưu thay đổi phòng. Dữ liệu có thể mất khi máy chủ dừng.',
  onlyHostResume: 'Chỉ chủ phòng mới có thể tiếp tục ván.',
  onlyHostEnd: 'Chỉ chủ phòng mới có thể kết thúc ván.',
  gameNotPaused: 'Ván chơi đang không tạm dừng.',
  reconnectToResume: 'Người chơi bị ngắt kết nối phải kết nối lại trước khi ván tiếp tục.',
  resumePaused: 'Tiếp tục',
  endPaused: 'Kết thúc ván',
  needPlayers: 'Bạn cần ít nhất {count} người chơi.',
  notYourTurn: 'Chưa đến lượt bạn.',
  illegalCard: 'Không thể đánh lá này lúc này.',
  illegalTarget: 'Hãy chọn mục tiêu hợp lệ.',
  noLegalTarget: 'Lá này không có mục tiêu hợp lệ.',
  illegalGuess: 'Hãy đoán lá khác Lính gác.',
  onlyGuardNames: 'Chỉ Lính gác mới được đoán tên lá bài.',
  roundNotOver: 'Vòng chơi chưa kết thúc.',
  cannotStartRound: 'Bạn không thể bắt đầu vòng tiếp theo.',
  matchEnded: 'Ván chơi đã kết thúc.',
  unknownAction: 'Hành động không hợp lệ.',
  cardGuard: 'Lính gác',
  cardReference: 'Các lá bài',
  copies: '×{count}',
  effectGuard: 'Đoán tên lá bài (trừ Lính gác) trên tay một người chơi khác; đoán trúng thì người đó bị loại.',
  effectPriest: 'Bí mật xem lá bài trên tay một người chơi khác.',
  effectBaron: 'Bí mật so bài với một người chơi khác; ai có lá nhỏ hơn bị loại.',
  effectHandmaid: 'Bạn không thể bị tác động bởi bất kỳ lá bài nào cho đến lượt kế tiếp của mình.',
  effectPrince: 'Chọn một người chơi (có thể là chính bạn) bỏ lá đang cầm và rút lá mới từ chồng bài.',
  effectKing: 'Bí mật đổi bài với một người chơi khác.',
  effectCountess: 'Không có tác dụng, nhưng phải đánh lá này nếu cầm cùng Vua hoặc Hoàng tử.',
  effectPrincess: 'Nếu bạn bỏ lá này vì bất kỳ lý do gì (bỏ hoặc đánh), bạn bị loại.',
  cardPriest: 'Linh mục',
  cardBaron: 'Nam tước',
  cardHandmaid: 'Hầu gái',
  cardPrince: 'Hoàng tử',
  cardKing: 'Vua',
  cardCountess: 'Nữ bá tước',
  cardPrincess: 'Công chúa',
};

function interpolate(template: string, parameters?: Parameters): string {
  if (!parameters) return template;
  return Object.entries(parameters).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

export function translate(
  language: Language,
  key: TranslationKey,
  parameters?: Parameters,
): string {
  return interpolate(language === 'vi' ? vi[key] : en[key], parameters);
}

export function cardName(card: Card, language: Language): string {
  return translate(language, `card${card}` as TranslationKey);
}

export function translateServerMessage(message: string, language: Language): string {
  const roomLimit = message.match(
    /^You can have at most (\d+) unfinished (rooms|games)\. Finish one before (?:creating or joining another|starting another)\.$/,
  );
  if (roomLimit) return formatBogaRoomLimit(language, Number(roomLimit[1]));
  const needPlayers = message.match(/^You need at least (\d+) players\.$/);
  if (needPlayers) return translate(language, 'needPlayers', { count: Number(needPlayers[1]) });

  const map: Record<string, TranslationKey> = {
    'No game with that code.': 'noGame',
    'That game has already started.': 'started',
    'That game is full.': 'full',
    'Only the host can start the game.': 'onlyHost',
    'You are not in a game.': 'notInGame',
    'You are not in this game.': 'notInThisGame',
    'The game has not started.': 'gameNotStarted',
    'The game has already started.': 'gameAlreadyStarted',
    'That seat is not in this game.': 'noSeat',
    'This seat is now active in another connection.': 'replaced',
    'That game is no longer available.': 'unavailable',
    'Room changes could not be saved and may be lost if the server stops.': 'persistenceError',
    'Only the host can resume the game.': 'onlyHostResume',
    'Only the host can end the game.': 'onlyHostEnd',
    'The game is not paused.': 'gameNotPaused',
    'A disconnected player must reconnect before the game can resume.': 'reconnectToResume',
    'It is not your turn.': 'notYourTurn',
    'That card cannot be played now.': 'illegalCard',
    'Choose a legal target.': 'illegalTarget',
    'That card has no legal target.': 'noLegalTarget',
    'Guess a card other than Guard.': 'illegalGuess',
    'Only a Guard can name a card.': 'onlyGuardNames',
    'The round is not over.': 'roundNotOver',
    'You cannot start the next round.': 'cannotStartRound',
    'The match is over.': 'matchEnded',
    'Unknown action.': 'unknownAction',
  };
  return map[message] ? translate(language, map[message]) : message;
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

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() =>
    typeof window === 'undefined' ? 'en' : readGlobalLanguagePreference(window.localStorage),
  );

  useEffect(() => {
    document.documentElement.lang = language;
    saveGlobalLanguagePreference(window.localStorage, language);
  }, [language]);

  useEffect(
    () =>
      subscribeGlobalPreferences(() => {
        setLanguage(readGlobalLanguagePreference(window.localStorage));
      }),
    [],
  );

  const value: I18nValue = {
    language,
    setLanguage,
    toggleLanguage: () => setLanguage((current) => (current === 'en' ? 'vi' : 'en')),
    t: (key, parameters) => translate(language, key, parameters),
  };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
