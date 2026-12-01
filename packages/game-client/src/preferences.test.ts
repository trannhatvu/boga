import { describe, expect, it } from 'vitest';
import {
  GLOBAL_LANGUAGE_KEY,
  GLOBAL_MUSIC_KEY,
  readGlobalLanguagePreference,
  readGlobalMusicPreference,
  saveGlobalLanguagePreference,
  saveGlobalMusicPreference,
} from './preferences';

function storage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

describe('global preferences', () => {
  it('reads and saves a global language', () => {
    const values = storage({ 'boga.language': 'vi' });
    expect(readGlobalLanguagePreference(values)).toBe('vi');
    saveGlobalLanguagePreference(values, 'en');
    expect(values.getItem(GLOBAL_LANGUAGE_KEY)).toBe('en');
  });

  it('defaults global music to enabled', () => {
    expect(readGlobalMusicPreference(storage())).toEqual({ enabled: true, volume: 0.12 });
  });

  it('saves global music and bounded volume', () => {
    const values = storage();
    saveGlobalMusicPreference(values, { enabled: true, volume: 2 });
    expect(JSON.parse(values.getItem(GLOBAL_MUSIC_KEY)!)).toEqual({ enabled: true, volume: 1 });
  });
});
