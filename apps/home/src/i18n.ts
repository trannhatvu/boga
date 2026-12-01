import {
  readGlobalLanguagePreference,
  saveGlobalLanguagePreference,
  subscribeGlobalPreferences,
  type GlobalLanguage,
} from '@boga/game-client';

export type HomeLanguage = GlobalLanguage;

export const LANGUAGE_KEY = 'boga.language';

export const copy = {
  en: {
    eyebrow: 'Welcome to the table',
    intro: 'Pick a game and gather your friends.',
    choose: 'Choose a game',
    empty: 'No games are available yet.',
    switchLabel: 'Switch to Vietnamese',
    switchCode: 'VI',
    musicOn: 'Turn homepage music off',
    musicOff: 'Turn homepage music on',
    games: (count: number) => `${count} ${count === 1 ? 'game' : 'games'}`,
  },
  vi: {
    eyebrow: 'Chào mừng đến với BòGà',
    intro: 'Chọn một trò chơi cùng bạn bè.',
    choose: 'Chọn trò chơi',
    empty: 'Chưa có trò chơi nào.',
    switchLabel: 'Chuyển sang tiếng Anh',
    switchCode: 'EN',
    musicOn: 'Tắt nhạc nền trang chủ',
    musicOff: 'Bật nhạc nền trang chủ',
    games: (count: number) => `${count} trò chơi`,
  },
} as const;

export const gameDescriptions: Record<HomeLanguage, Record<string, string>> = {
  en: {
    bang: 'A four-to-seven-player Wild West role and card duel.',
    catan: 'Multiplayer browser version of the Catan board game.',
    'love-letter': 'A hidden-hand duel of deduction and royal intrigue.',
    rails: 'Build train routes across Europe and complete your tickets.',
    sixnimmt: 'Multiplayer browser card game: take the fewest bull heads.',
  },
  vi: {
    bang: 'Cuộc đấu vai và bài miền Tây dành cho 4–7 người.',
    catan: 'Phiên bản Catan nhiều người chơi trên trình duyệt.',
    'love-letter': 'Trò chơi bài úp mặt về suy luận và mưu kế trong triều đình.',
    rails: 'Xây tuyến đường sắt khắp châu Âu và hoàn thành vé.',
    sixnimmt: 'Trò chơi bài nhiều người: nhận ít đầu bò nhất.',
  },
};

export function readLanguage(
  storage?: Pick<Storage, 'getItem'>,
  browserLanguage?: string,
): HomeLanguage {
  if (storage) {
    const saved = readGlobalLanguagePreference(storage);
    const raw = (() => {
      try {
        return storage.getItem(LANGUAGE_KEY);
      } catch {
        return null;
      }
    })();
    if (raw === 'vi' || raw === 'en') return saved;
  }
  return browserLanguage?.toLowerCase().startsWith('vi') ? 'vi' : 'en';
}

export function saveLanguage(
  storage: Pick<Storage, 'setItem'>,
  language: HomeLanguage,
): void {
  saveGlobalLanguagePreference(storage, language);
}

export { subscribeGlobalPreferences };
