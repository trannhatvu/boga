import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  readGlobalLanguagePreference,
  saveGlobalLanguagePreference,
  subscribeGlobalPreferences,
} from '@boga/game-client';
import type { CharacterName, Role } from '../shared/types';

export type Language = 'en' | 'vi';

const en = {
  entranceLede: 'Roles, guns, and secrets at a Wild West table for 4–7 players.',
  startGame: 'Deal the cards',
  helpText: 'Draw cards, play actions and equipment, then discard down to your current HP. Roles decide who wins. Keep opponents’ identities and hidden hands private.',
  yourTurn: 'Your turn',
  playerTurn: "{name}'s turn",
  reconnecting: 'Reconnecting…',
  deck: 'Draw pile',
  discard: 'Discard',
  hand: 'Your hand',
  cardsCount: 'cards',
  weaponRange: 'Weapon range',
  distance: 'Distance',
  distanceModifier: 'Distance modifier',
  pendingAttack: 'Pending attack',
  incomingAttackFrom: 'Incoming attack from {name}',
  attackBetween: '{source} is targeting {target}',
  attackTargetContext: 'Choose a target for {card}',
  sheriffPublicBadge: 'Public Sheriff',
  statusDynamite: 'Dynamite',
  statusJail: 'Jail',
  statusBarrel: 'Barrel',
  defenseMissed: 'Missed! defense',
  defenseBarrel: 'Barrel defense',
  table: 'Game table',
  players: 'Players',
  room: 'Room',
  turn: 'Turn',
  hp: 'HP',
  character: 'Character',
  role: 'Role',
  sheriff: 'Sheriff',
  deputy: 'Deputy',
  outlaw: 'Outlaw',
  renegade: 'Renegade',
  eliminated: 'Eliminated',
  dead: 'Dead',
  you: 'you',
  offline: 'Offline',
  actions: 'Actions',
  startTurn: 'Start turn',
  endTurn: 'End turn',
  playCard: 'Play card',
  chooseCharacter: 'Choose a character',
  confirmCharacter: 'Confirm character',
  waitingFor: 'Waiting for {name}',
  draw: 'Draw',
  chooseTarget: 'Choose a target',
  cancel: 'Cancel',
  respond: 'Respond',
  missed: 'Missed!',
  barrel: 'Barrel',
  bang: 'Bang!',
  takeHit: 'Take hit',
  takeDamage: 'Take 1 damage',
  noDefenseCard: 'No defense card',
  chooseCard: 'Choose a card',
  generalStore: 'General Store',
  kitCarlson: 'Kit Carlson',
  eventLog: 'Event log',
  help: 'How to play',
  close: 'Close',
  leaveMenu: 'Leave to menu',
  scores: 'Scores',
  gameOver: 'Game over',
  winner: 'Winner',
  winners: 'Winners',
  noEvents: 'No moves yet.',
  playerFallback: 'Player',
  soundOn: 'Turn sound on',
  soundOff: 'Turn sound off',
  musicOn: 'Play music',
  musicOff: 'Pause music',
  switchToVi: 'Switch to Vietnamese',
  switchToEn: 'Switch to English',
  language: 'Language',
  noLegalMove: 'Choose a highlighted action.',
  drawPrompt: 'Draw to begin your turn.',
  playPrompt: 'Choose a card to play or discard.',
  respondPrompt: 'Respond to the pending attack.',
  discardPrompt: 'Discard cards until your hand is within its limit.',
  choicePrompt: 'Choose one of the cards offered.',
  useAbility: 'Use ability',
  resumePaused: 'Resume',
  endPaused: 'End game',
  result: 'Result',
  winningSide: 'Winning side',
  cardBang: 'Bang!',
  cardMissed: 'Missed!',
  cardBeer: 'Beer',
  cardPanic: 'Panic!',
  cardLightning: 'Lightning',
  cardStagecoach: 'Stagecoach',
  cardWellsFargo: 'Wells Fargo',
  cardGeneralStore: 'General Store',
  cardDuel: 'Duel',
  cardIndians: 'Indians!',
  cardGatling: 'Gatling',
  cardSaloon: 'Saloon',
  cardVolcanic: 'Volcanic',
  cardSchofield: 'Schofield',
  cardRemington: 'Remington',
  cardRevCarabine: 'Rev. Carabine',
  cardWinchester: 'Winchester',
  cardMustang: 'Mustang',
  cardScope: 'Scope',
  cardAppaloosa: 'Appaloosa',
  cardBarrel: 'Barrel',
  cardAlijo: 'Alijo',
  cardJail: 'Jail',
  cardDynamite: 'Dynamite',
} as const;

export type TranslationKey = keyof typeof en;
type Parameters = Record<string, string | number>;
export type Translator = (key: TranslationKey, parameters?: Parameters) => string;

const vi: Record<TranslationKey, string> = {
  entranceLede: 'Vai trò, súng và bí mật tại bàn miền Tây dành cho 4–7 người.',
  startGame: 'Chia bài',
  helpText: 'Rút bài, đánh lá hành động hoặc trang bị, rồi bỏ bài đến khi số lá trên tay không vượt quá máu hiện tại. Vai trò quyết định phe thắng. Không để lộ vai trò và bài ẩn của đối thủ.',
  yourTurn: 'Lượt của bạn',
  playerTurn: 'Lượt của {name}',
  reconnecting: 'Đang kết nối lại…',
  deck: 'Chồng rút',
  discard: 'Bài đã bỏ',
  hand: 'Bài trên tay',
  cardsCount: 'lá',
  weaponRange: 'Tầm súng',
  distance: 'Khoảng cách',
  distanceModifier: 'Điều chỉnh khoảng cách',
  pendingAttack: 'Đòn tấn công đang chờ',
  incomingAttackFrom: 'Đòn tấn công từ {name} đang hướng tới bạn',
  attackBetween: '{source} đang nhắm tới {target}',
  attackTargetContext: 'Chọn mục tiêu cho {card}',
  sheriffPublicBadge: 'Cảnh sát trưởng công khai',
  statusDynamite: 'Thuốc nổ',
  statusJail: 'Nhà tù',
  statusBarrel: 'Thùng',
  defenseMissed: 'Phòng thủ bằng Trượt!',
  defenseBarrel: 'Phòng thủ bằng Thùng',
  table: 'Bàn chơi',
  players: 'Người chơi',
  room: 'Phòng',
  turn: 'Lượt',
  hp: 'Máu',
  character: 'Nhân vật',
  role: 'Vai',
  sheriff: 'Cảnh sát trưởng',
  deputy: 'Phó cảnh sát',
  outlaw: 'Kẻ ngoài vòng pháp luật',
  renegade: 'Kẻ phản bội',
  eliminated: 'Đã loại',
  dead: 'Chết',
  you: 'bạn',
  offline: 'Ngoại tuyến',
  actions: 'Hành động',
  startTurn: 'Bắt đầu lượt',
  endTurn: 'Kết thúc lượt',
  playCard: 'Đánh bài',
  chooseCharacter: 'Chọn nhân vật',
  confirmCharacter: 'Xác nhận nhân vật',
  waitingFor: 'Đang chờ {name}',
  draw: 'Rút',
  chooseTarget: 'Chọn mục tiêu',
  cancel: 'Hủy',
  respond: 'Phản ứng',
  missed: 'Trượt!',
  barrel: 'Thùng',
  bang: 'Bang!',
  takeHit: 'Nhận sát thương',
  takeDamage: 'Nhận 1 sát thương',
  noDefenseCard: 'Không có lá phòng thủ',
  chooseCard: 'Chọn một lá',
  generalStore: 'Cửa hàng tổng hợp',
  kitCarlson: 'Kit Carlson',
  eventLog: 'Nhật ký',
  help: 'Cách chơi',
  close: 'Đóng',
  leaveMenu: 'Thoát về menu',
  scores: 'Điểm',
  gameOver: 'Kết thúc',
  winner: 'Người thắng',
  winners: 'Những người thắng',
  noEvents: 'Chưa có nước đi.',
  playerFallback: 'Người chơi',
  soundOn: 'Bật âm thanh',
  soundOff: 'Tắt âm thanh',
  musicOn: 'Phát nhạc',
  musicOff: 'Dừng nhạc',
  switchToVi: 'Chuyển sang tiếng Việt',
  switchToEn: 'Chuyển sang tiếng Anh',
  language: 'Ngôn ngữ',
  noLegalMove: 'Chọn một hành động được đánh dấu.',
  drawPrompt: 'Rút bài để bắt đầu lượt.',
  playPrompt: 'Chọn lá bài để đánh hoặc bỏ.',
  respondPrompt: 'Phản ứng với đòn tấn công đang chờ.',
  discardPrompt: 'Bỏ bài cho đến khi số lá trên tay nằm trong giới hạn.',
  choicePrompt: 'Chọn một lá trong các lá được đưa ra.',
  useAbility: 'Dùng kỹ năng',
  resumePaused: 'Tiếp tục',
  endPaused: 'Kết thúc',
  result: 'Kết quả',
  winningSide: 'Phe thắng',
  cardBang: 'Bang!',
  cardMissed: 'Trượt!',
  cardBeer: 'Bia',
  cardPanic: 'Hoảng loạn',
  cardLightning: 'Sét',
  cardStagecoach: 'Xe chuyển khách',
  cardWellsFargo: 'Wells Fargo',
  cardGeneralStore: 'Cửa hàng tổng hợp',
  cardDuel: 'Quyết đấu',
  cardIndians: 'Người da đỏ!',
  cardGatling: 'Gatling',
  cardSaloon: 'Quán rượu',
  cardVolcanic: 'Núi lửa',
  cardSchofield: 'Schofield',
  cardRemington: 'Remington',
  cardRevCarabine: 'Súng Carabine',
  cardWinchester: 'Winchester',
  cardMustang: 'Mustang',
  cardScope: 'Ống nhòm',
  cardAppaloosa: 'Appaloosa',
  cardBarrel: 'Thùng',
  cardAlijo: 'Kho hàng',
  cardJail: 'Nhà tù',
  cardDynamite: 'Thuốc nổ',
};

const viCharacters: Record<CharacterName, string> = {
  'Vulture Sam': 'Vulture Sam',
  'Paul Regret': 'Paul Regret',
  'Kit Carlson': 'Kit Carlson',
  'Jesse Jones': 'Jesse Jones',
  'Willy the Kid': 'Willy the Kid',
  'Rose Doolan': 'Rose Doolan',
  'Bart Cassidy': 'Bart Cassidy',
  'El Gringo': 'El Gringo',
  'Slab the Killer': 'Slab the Killer',
  'Suzy Lafayette': 'Suzy Lafayette',
  'Sid Ketchum': 'Sid Ketchum',
  'Pedro Ramirez': 'Pedro Ramirez',
  'Lucky Duke': 'Lucky Duke',
  'Jourdonnais': 'Jourdonnais',
  'Black Jack': 'Black Jack',
  'Calamity Janet': 'Calamity Janet',
};

const cardDescriptionsEn: Record<string, string> = {
  'Bang!': 'Attack one player in range.',
  'Missed!': 'Cancel a Bang! attack.',
  'Beer': 'Restore 1 life.',
  'Panic!': 'Take one card from a player at distance 1.',
  'Lightning': 'Force a player to discard one hand or table card.',
  'Stagecoach': 'Draw 2 cards.',
  'Wells Fargo': 'Draw 3 cards.',
  'General Store': 'Reveal cards for living players to draft.',
  'Duel': 'Take turns playing Bang! until one player loses.',
  'Indians!': 'Other players play Bang! or take 1 damage.',
  'Gatling': 'Every other player receives a Bang! attack.',
  'Saloon': 'Restore 1 life to every living player.',
  'Volcanic': 'Range 1 and unlimited Bang! cards.',
  'Schofield': 'Weapon range 2.',
  'Remington': 'Weapon range 3.',
  'Rev. Carabine': 'Weapon range 4.',
  'Winchester': 'Weapon range 5.',
  'Mustang': 'Others see you at distance +1.',
  'Scope': 'See others at distance −1.',
  'Appaloosa': 'See others at distance −1.',
  'Barrel': 'Draw a heart to cancel an attack.',
  'Alijo': 'Hideout: all other players see you farther away.',
  'Jail': 'Draw a heart or lose the turn.',
  'Dynamite': 'Draw! Spades 2–9 causes 3 damage.',
};

const cardDescriptionsVi: Record<string, string> = {
  'Bang!': 'Tấn công một người chơi trong tầm.',
  'Missed!': 'Né một đòn Bang!.',
  'Beer': 'Hồi 1 máu.',
  'Panic!': 'Lấy một lá từ tay hoặc bàn của người ở khoảng cách 1.',
  'Lightning': 'Buộc người chơi bỏ một lá trên tay hoặc trên bàn.',
  'Stagecoach': 'Rút 2 lá.',
  'Wells Fargo': 'Rút 3 lá.',
  'General Store': 'Lật bài để mọi người còn sống lần lượt chọn.',
  'Duel': 'Hai người lần lượt đánh Bang! cho tới khi một bên thua.',
  'Indians!': 'Người khác đánh Bang! hoặc nhận 1 sát thương.',
  'Gatling': 'Tấn công Bang! lên mọi người chơi khác.',
  'Saloon': 'Hồi 1 máu cho mọi người còn sống.',
  'Volcanic': 'Tầm 1; được đánh nhiều lá Bang! trong lượt.',
  'Schofield': 'Tầm súng 2.',
  'Remington': 'Tầm súng 3.',
  'Rev. Carabine': 'Tầm súng 4.',
  'Winchester': 'Tầm súng 5.',
  'Mustang': 'Người khác thấy bạn ở khoảng cách +1.',
  'Scope': 'Nhìn người khác ở khoảng cách −1.',
  'Appaloosa': 'Nhìn người khác ở khoảng cách −1.',
  'Barrel': 'Rút lá cơ để né đòn tấn công.',
  'Alijo': 'Người khác thấy bạn ở khoảng cách xa hơn.',
  'Jail': 'Rút lá cơ để thoát; nếu không mất lượt.',
  'Dynamite': 'Rút lá: bích 2–9 gây 3 sát thương.',
};

const characterDescriptionsEn: Record<CharacterName, string> = {
  'Vulture Sam': 'Take a card when a player is eliminated.',
  'Paul Regret': 'Others see you at distance +1.',
  'Kit Carlson': 'Draw 3 cards, keep 2.',
  'Jesse Jones': 'Draw the first card from another hand.',
  'Willy the Kid': 'Play unlimited Bang! cards.',
  'Rose Doolan': 'See others at distance −1.',
  'Bart Cassidy': 'Draw a card when hit.',
  'El Gringo': 'Take a card from the player who hits you.',
  'Slab the Killer': 'Needs two Missed! cards to cancel a Bang!.',
  'Suzy Lafayette': 'Draw when her hand becomes empty.',
  'Sid Ketchum': 'Discard 2 cards to restore 1 life.',
  'Pedro Ramirez': 'Draw first from the discard pile.',
  'Lucky Duke': 'Draw two cards for a check and choose one.',
  'Jourdonnais': 'Built-in Barrel effect.',
  'Black Jack': 'Draw extra after a red second draw.',
  'Calamity Janet': 'Bang! and Missed! cards are interchangeable.',
};

const characterDescriptionsVi: Record<CharacterName, string> = {
  'Vulture Sam': 'Nhận bài khi có người chơi bị loại.',
  'Paul Regret': 'Người khác nhìn thấy bạn ở khoảng cách +1.',
  'Kit Carlson': 'Rút 3 lá và giữ 2 lá.',
  'Jesse Jones': 'Rút lá đầu tiên từ bài của người khác.',
  'Willy the Kid': 'Có thể đánh không giới hạn lá Bang!.',
  'Rose Doolan': 'Nhìn người khác ở khoảng cách −1.',
  'Bart Cassidy': 'Rút một lá khi bị trúng đòn.',
  'El Gringo': 'Lấy một lá từ người vừa đánh trúng bạn.',
  'Slab the Killer': 'Cần hai lá Trượt! để né đòn Bang!.',
  'Suzy Lafayette': 'Rút một lá khi tay bài trống.',
  'Sid Ketchum': 'Bỏ 2 lá để hồi 1 máu.',
  'Pedro Ramirez': 'Lấy lá đầu tiên từ chồng bỏ.',
  'Lucky Duke': 'Rút hai lá kiểm tra và chọn một lá.',
  'Jourdonnais': 'Có hiệu ứng Thùng nội tại.',
  'Black Jack': 'Rút thêm khi lá rút thứ hai là đỏ.',
  'Calamity Janet': 'Có thể dùng lá Bang! thay Trượt! và lá Trượt! thay Bang!.',
};

export function cardDescription(name: string, language: Language): string {
  const descriptions = language === 'vi' ? cardDescriptionsVi : cardDescriptionsEn;
  return descriptions[name] ?? '';
}

export function characterDescription(name: CharacterName, language: Language): string {
  return language === 'vi'
    ? characterDescriptionsVi[name]
    : characterDescriptionsEn[name];
}

export function roleObjective(role: Role, language: Language): string {
  const objectivesEn: Record<Role, string> = {
    Sheriff: 'Eliminate every Outlaw and the Renegade.',
    Deputy: 'Protect the Sheriff.',
    Outlaw: 'Eliminate the Sheriff.',
    Renegade: 'Be the last player alive.',
  };
  const objectivesVi: Record<Role, string> = {
    Sheriff: 'Loại hết Tội phạm và Kẻ phản bội.',
    Deputy: 'Bảo vệ Cảnh sát trưởng.',
    Outlaw: 'Loại Cảnh sát trưởng.',
    Renegade: 'Trở thành người sống sót cuối cùng.',
  };
  return language === 'vi' ? objectivesVi[role] : objectivesEn[role];
}

const I18nContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
  t: Translator;
} | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window === 'undefined') return 'en';
    return readGlobalLanguagePreference(window.localStorage);
  });
  useEffect(() => subscribeGlobalPreferences(() => {
    setLanguageState(readGlobalLanguagePreference(window.localStorage));
  }), []);
  const setLanguage = (next: Language) => {
    saveGlobalLanguagePreference(window.localStorage, next);
    setLanguageState(next);
  };
  const t: Translator = (key, parameters) => {
    let value = (language === 'en' ? en[key] : vi[key]) ?? String(key);
    for (const [name, replacement] of Object.entries(parameters ?? {})) {
      value = value.replaceAll(`{${name}}`, String(replacement));
    }
    return value;
  };
  return (
    <I18nContext.Provider value={{
      language,
      setLanguage,
      toggleLanguage: () => setLanguage(language === 'en' ? 'vi' : 'en'),
      t,
    }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error('Use LanguageProvider.');
  return value;
}

export function cardName(name: string, language: Language): string {
  const key = `card${name.replace(/[^A-Za-z]/g, '')}` as TranslationKey;
  if (key in en) return language === 'en' ? en[key] : vi[key];
  return name;
}

export function roleName(role: Role, language: Language): string {
  const key = role.toLowerCase() as TranslationKey;
  return language === 'en' ? en[key] : vi[key];
}

export function characterName(name: CharacterName, language: Language): string {
  return language === 'vi' ? viCharacters[name] : name;
}

export function translateServerMessage(message: string, language: Language): string {
  if (language === 'en') return message;
  const map: Record<string, string> = {
    'Only the host can start the game.': 'Chỉ chủ phòng mới có thể bắt đầu.',
    'You need at least 4 players.': 'Bạn cần ít nhất 4 người chơi.',
    'Character already chosen.': 'Nhân vật đã được chọn.',
    'That character is not available.': 'Nhân vật đó không khả dụng.',
    'Character drafting is over.': 'Đã kết thúc chọn nhân vật.',
    'Not your turn.': 'Chưa đến lượt của bạn.',
    'You cannot choose a draw source now.': 'Không thể chọn nguồn rút lúc này.',
    'There is no discard to draw.': 'Không có lá bài để rút từ chồng bỏ.',
    'Choose a player with cards.': 'Hãy chọn người chơi đang có bài.',
    'You cannot choose a Kit Carlson card now.': 'Không thể chọn lá Kit Carlson lúc này.',
    'That card is not among the three drawn cards.': 'Lá bài không nằm trong ba lá đã rút.',
    'You do not need to discard.': 'Bạn không cần bỏ bài.',
    'That card is not in your hand.': 'Lá bài đó không có trong tay.',
    'The General Store is closed.': 'Cửa hàng tổng hợp đã đóng.',
    'Choose a General Store card.': 'Hãy chọn một lá cửa hàng tổng hợp.',
    'It is not your turn to choose.': 'Chưa đến lượt bạn chọn.',
    'That General Store card is not available.': 'Lá cửa hàng tổng hợp đó không khả dụng.',
    'You cannot play cards now.': 'Không thể đánh bài lúc này.',
    'It is not your turn.': 'Chưa đến lượt của bạn.',
    'You can only play one Bang! card this turn.': 'Mỗi lượt chỉ được đánh một lá Bang!.',
    'Missed! can only be used as a response.': 'Trượt! chỉ dùng để phản ứng.',
    'Choose equipment to replace.': 'Hãy chọn trang bị cần thay.',
    'Choose a player to jail.': 'Hãy chọn người muốn bỏ tù.',
    'That player cannot be jailed.': 'Người chơi đó không thể bị bỏ tù.',
    'That player is already jailed.': 'Người chơi đó đã bị bỏ tù.',
    'You already have Dynamite.': 'Bạn đã có thuốc nổ.',
    'Your health is full.': 'Máu của bạn đã đầy.',
    'Choose a target.': 'Hãy chọn mục tiêu.',
    'Choose a living opponent.': 'Hãy chọn một đối thủ còn sống.',
    'Panic! is limited to distance 1.': 'Hoảng loạn! chỉ tác động trong khoảng cách 1.',
    'Choose a card to discard.': 'Hãy chọn lá bài để bỏ.',
    'That card is not held by the target.': 'Mục tiêu không đang giữ lá bài đó.',
    'The target has no card to take.': 'Mục tiêu không có lá bài để lấy.',
    'Choose a duel opponent.': 'Hãy chọn đối thủ quyết đấu.',
    'The match is over.': 'Ván đấu đã kết thúc.',
    'You are not in this game.': 'Bạn không có trong ván này.',
    'The game has not started.': 'Ván đấu chưa bắt đầu.',
    'Nothing is waiting for a response.': 'Không có đòn tấn công đang chờ phản ứng.',
    'It is not your response.': 'Chưa đến lượt bạn phản ứng.',
    'No card can be drawn for a Barrel check.': 'Không thể rút lá để kiểm tra thùng.',
    'A Bang! cannot cancel this attack.': 'Bang! không thể hủy đòn tấn công này.',
    'Missed! cannot cancel this attack.': 'Trượt! không thể hủy đòn tấn công này.',
    'You must respond with Missed!.': 'Bạn phải phản ứng bằng Trượt!.',
    'You must respond with Bang!.': 'Bạn phải phản ứng bằng Bang!.',
    'Choose a response card.': 'Hãy chọn lá phản ứng.',
    'No draw check is waiting.': 'Không có lượt kiểm tra lá nào đang chờ.',
    'It is not in the draw check.': 'Lá đó không nằm trong lượt kiểm tra.',
    'The target has no card to discard.': 'Mục tiêu không có lá nào để bỏ.',
    'Your character has no active ability.': 'Nhân vật của bạn không có kỹ năng chủ động.',
    'You need two cards.': 'Bạn cần hai lá bài.',
    'You cannot end this turn yet.': 'Bạn chưa thể kết thúc lượt này.',
    'Unknown action.': 'Hành động không xác định.',
  };
  if (/^Out of range: distance \d+, range \d+\.$/.test(message)) {
    const match = message.match(/distance (\d+), range (\d+)/);
    return match
      ? `Ngoài tầm bắn: khoảng cách ${match[1]}, tầm súng ${match[2]}.`
      : 'Ngoài tầm bắn.';
  }
  if (/^Card conservation failed/.test(message)) {
    return 'Dữ liệu lá bài không bảo toàn. Ván chơi không thể tiếp tục.';
  }
  return map[message] ?? message;
}
