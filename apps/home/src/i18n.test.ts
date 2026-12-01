import { describe, expect, it } from 'vitest';
import {
  LANGUAGE_KEY,
  copy,
  gameDescriptions,
  readLanguage,
  saveLanguage,
  type HomeLanguage,
} from './i18n';

function memoryStorage(initial: string | null = null) {
  let value = initial;
  return {
    getItem: (_key: string) => value,
    setItem: (_key: string, next: string) => {
      value = next;
    },
  };
}

describe('homepage language', () => {
  it('prefers the saved language', () => {
    expect(readLanguage(memoryStorage('vi'), 'en-US')).toBe('vi');
  });

  it('falls back to Vietnamese for a Vietnamese browser locale', () => {
    expect(readLanguage(memoryStorage(), 'vi-VN')).toBe('vi');
  });

  it('falls back to English for unknown and English locales', () => {
    expect(readLanguage(memoryStorage(), 'fr-FR')).toBe('en');
    expect(readLanguage(memoryStorage(), 'en-US')).toBe('en');
  });

  it('saves the selected language', () => {
    const storage = memoryStorage();
    saveLanguage(storage, 'vi');
    expect(storage.getItem(LANGUAGE_KEY)).toBe('vi');
  });

  it('provides fixed and game copy in both languages', () => {
    for (const language of ['en', 'vi'] as HomeLanguage[]) {
      expect(copy[language].choose.length).toBeGreaterThan(0);
      expect(copy[language].musicOn.length).toBeGreaterThan(0);
      expect(copy[language].musicOff.length).toBeGreaterThan(0);
      expect(gameDescriptions[language].bang.length).toBeGreaterThan(0);
      expect(gameDescriptions[language].catan.length).toBeGreaterThan(0);
      // Homepage coverage includes the dashed `.love-letter` manifest key.
      expect(gameDescriptions[language]['love-letter'].length).toBeGreaterThan(0);
      expect(gameDescriptions[language].rails.length).toBeGreaterThan(0);
      expect(gameDescriptions[language].sixnimmt.length).toBeGreaterThan(0);
    }
  });
});
