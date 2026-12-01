export type GlobalLanguage = 'en' | 'vi';
export type GlobalMusicPreferences = { enabled: boolean; volume: number };

export const GLOBAL_LANGUAGE_KEY = 'boga.language';
export const GLOBAL_MUSIC_KEY = 'boga.music';
export const GLOBAL_PREFERENCES_EVENT = 'boga:preferences';

export function readGlobalLanguagePreference(
  storage: Pick<Storage, 'getItem'>,
): GlobalLanguage {
  try {
    const global = storage.getItem(GLOBAL_LANGUAGE_KEY);
    if (global === 'en' || global === 'vi') return global;
  } catch {
    // Fall through to English.
  }
  return 'en';
}

export function saveGlobalLanguagePreference(
  storage: Pick<Storage, 'setItem'>,
  language: GlobalLanguage,
): void {
  try {
    storage.setItem(GLOBAL_LANGUAGE_KEY, language);
  } catch {
    // The in-memory state remains usable.
  }
  notifyGlobalPreferencesChanged();
}

function parseMusicValue(raw: string | null): GlobalMusicPreferences | null {
  if (raw === null) return null;
  if (raw === 'on') return { enabled: true, volume: 0.12 };
  if (raw === 'off') return { enabled: false, volume: 0.12 };
  try {
    const value = JSON.parse(raw) as { enabled?: unknown; volume?: unknown };
    if (!value || typeof value !== 'object') return null;
    const enabled = value.enabled === true;
    const volume =
      typeof value.volume === 'number' && Number.isFinite(value.volume)
        ? Math.max(0, Math.min(1, value.volume))
        : 0.12;
    return { enabled, volume };
  } catch {
    return null;
  }
}

export function readGlobalMusicPreference(
  storage: Pick<Storage, 'getItem'>,
  options: {
    defaultEnabled?: boolean;
    defaultVolume?: number;
  } = {},
): GlobalMusicPreferences {
  const defaultEnabled = options.defaultEnabled ?? true;
  const defaultVolume =
    typeof options.defaultVolume === 'number' && Number.isFinite(options.defaultVolume)
      ? Math.max(0, Math.min(1, options.defaultVolume))
      : 0.12;
  let global: GlobalMusicPreferences | null = null;
  try {
    global = parseMusicValue(storage.getItem(GLOBAL_MUSIC_KEY));
  } catch {
    global = null;
  }
  if (global) return global;
  return { enabled: defaultEnabled, volume: defaultVolume };
}

export function saveGlobalMusicPreference(
  storage: Pick<Storage, 'setItem'>,
  preferences: GlobalMusicPreferences,
): void {
  const bounded: GlobalMusicPreferences = {
    enabled: preferences.enabled,
    volume:
      Number.isFinite(preferences.volume)
        ? Math.max(0, Math.min(1, preferences.volume))
        : 0.12,
  };
  try {
    storage.setItem(GLOBAL_MUSIC_KEY, JSON.stringify(bounded));
  } catch {
    // The in-memory state remains usable.
  }
  notifyGlobalPreferencesChanged();
}

function notifyGlobalPreferencesChanged(): void {
  if (typeof window === 'undefined') return;
  if (typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(GLOBAL_PREFERENCES_EVENT));
  }
}

export function subscribeGlobalPreferences(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (event.key === GLOBAL_LANGUAGE_KEY || event.key === GLOBAL_MUSIC_KEY) callback();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(GLOBAL_PREFERENCES_EVENT, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(GLOBAL_PREFERENCES_EVENT, callback);
  };
}
