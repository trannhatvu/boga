import catalog from './games.generated.json';
import { useEffect, useRef, useState } from 'react';
import {
  copy,
  gameDescriptions,
  readLanguage,
  saveLanguage,
  subscribeGlobalPreferences,
  type HomeLanguage,
} from './i18n';
import {
  readGlobalMusicPreference,
  saveGlobalMusicPreference,
} from '@boga/game-client';

const MUSIC_VOLUME = 0.12;

const gameIcons: Record<string, string> = {
  bang: '/assets/games/bang.svg',
  catan: '/assets/games/catan.svg',
  'love-letter': '/assets/games/love-letter.svg',
  rails: '/assets/rails/entrance.webp',
  sixnimmt: '/assets/games/sixnimmt.svg',
};

export function App() {
  const [language, setLanguage] = useState<HomeLanguage>(() => {
    if (typeof window === 'undefined') return 'en';
    return readLanguage(window.localStorage, window.navigator.language);
  });
  const [musicEnabled, setMusicEnabled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return readGlobalMusicPreference(window.localStorage, {
      defaultEnabled: true,
      defaultVolume: MUSIC_VOLUME,
    }).enabled;
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const text = copy[language];

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      saveLanguage(window.localStorage, language);
    } catch {
      // The preference remains usable until this page is closed.
    }
  }, [language]);

  useEffect(() => subscribeGlobalPreferences(() => {
    setLanguage(readLanguage(window.localStorage, window.navigator.language));
    setMusicEnabled(readGlobalMusicPreference(window.localStorage, {
      defaultEnabled: true,
      defaultVolume: MUSIC_VOLUME,
    }).enabled);
  }), []);

  useEffect(() => {
    if (!musicEnabled) {
      audioRef.current?.pause();
      return;
    }

    const player = audioRef.current ?? new Audio('/audio/home/morning-in-the-garden-loop.mp3');
    player.loop = true;
    player.volume = MUSIC_VOLUME;
    player.preload = 'auto';
    audioRef.current = player;
    void player.play().catch(() => {
      // Autoplay is blocked until a later user gesture.
    });
  }, [musicEnabled]);

  useEffect(() => () => audioRef.current?.pause(), []);

  function toggleMusic() {
    const next = !musicEnabled;
    saveGlobalMusicPreference(
      window.localStorage,
      { enabled: next, volume: MUSIC_VOLUME },
    );
    setMusicEnabled(next);
    if (next) {
      const player = audioRef.current ?? new Audio('/audio/home/morning-in-the-garden-loop.mp3');
      player.loop = true;
      player.volume = MUSIC_VOLUME;
      audioRef.current = player;
      void player.play().catch(() => {});
    } else {
      audioRef.current?.pause();
    }
  }

  return (
    <main className="home" aria-labelledby="boga-title">
      <header className="hero">
        <div className="hero-top">
          <p className="eyebrow">{text.eyebrow}</p>
          <div className="hero-controls">
            <button
              type="button"
              className="hero-icon-button music-button"
              aria-label={text[musicEnabled ? 'musicOn' : 'musicOff']}
              title={text[musicEnabled ? 'musicOn' : 'musicOff']}
              aria-pressed={musicEnabled}
              onClick={toggleMusic}
            >
              <span aria-hidden="true">{musicEnabled ? '♪' : '♩'}</span>
            </button>
            <button
              type="button"
              className="hero-icon-button language-button"
              aria-label={text.switchLabel}
              title={text.switchLabel}
              onClick={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
            >
              {text.switchCode}
            </button>
          </div>
        </div>
        <h1 id="boga-title">Bògà</h1>
        <p className="intro">{text.intro}</p>
      </header>
      {catalog.games.length === 0 ? (
        <p className="empty">{text.empty}</p>
      ) : (
        <section className="game-shelf" aria-label={text.choose}>
          <div className="shelf-heading">
            <span>{text.choose}</span>
            <span className="game-count" aria-label={text.games(catalog.games.length)}>
              {catalog.games.length}
            </span>
          </div>
          <div className="grid">
          {catalog.games.map((game) => (
            <a key={game.id} className={`card card-${game.id}`} href={game.path}>
              <span className="card-mark" aria-hidden="true">
                {gameIcons[game.id] ? (
                  <img
                    className={`card-mark-icon card-mark-icon-${game.id}`}
                    src={gameIcons[game.id]}
                    alt=""
                  />
                ) : (
                  game.name.charAt(0)
                )}
              </span>
              <span className="card-copy">
                <h2>{game.name}</h2>
                <p>{gameDescriptions[language][game.id] ?? game.description}</p>
              </span>
              <span className="card-arrow" aria-hidden="true">→</span>
            </a>
          ))}
          </div>
        </section>
      )}
    </main>
  );
}
