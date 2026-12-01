import { useEffect, useRef, useState } from 'react';
import {
  appUrl,
  readGlobalMusicPreference,
  saveGlobalMusicPreference,
  subscribeGlobalPreferences,
} from '@boga/game-client';
import type { LogEntry } from '../../shared/types';

export type Cue = 'card' | 'claim' | 'ticket' | 'station' | 'turn' | 'whistle' | 'victory';

/** Kenney (CC0) sounds from the shared public/audio/kenney folder, one or two takes per cue. */
const FILES: Record<Cue, readonly string[]> = {
  card: [appUrl('/audio/kenney/casino/card-place-1.ogg')],
  claim: [appUrl('/audio/kenney/impact/impactWood_light_000.ogg')],
  ticket: [appUrl('/audio/rails/ticket.mp3')],
  station: [appUrl('/audio/rails/token.mp3')],
  turn: [appUrl('/audio/kenney/interface/confirmation_001.ogg')],
  whistle: [appUrl('/audio/rails/train-whistle.mp3')],
  victory: [appUrl('/audio/rails/victory.mp3')],
};
/** Quieter cues sit under the louder impacts. */
const GAIN: Record<Cue, number> = { card: 0.7, claim: 0.9, ticket: 0.8, station: 0.7, turn: 0.5, whistle: 0.6, victory: 0.8 };

let context: AudioContext | null = null;
const buffers = new Map<string, Promise<AudioBuffer | null>>();

/** Fetches and decodes a file once; a missing or broken file just means that cue stays silent. */
function load(url: string): Promise<AudioBuffer | null> {
  let buffer = buffers.get(url);
  if (!buffer) {
    buffer = fetch(url)
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status)))))
      .then((data) => context!.decodeAudioData(data))
      .catch(() => null);
    buffers.set(url, buffer);
  }
  return buffer;
}

const STEAM = appUrl('/audio/rails/steam-train.mp3');
const TRACKS = ['music-playful.mp3', 'music-swing.mp3', 'music-country.mp3'].map((file) => appUrl(`/audio/rails/${file}`));
const AMBIENCE = appUrl('/audio/rails/station-ambience.mp3');
const MUSIC_VOLUME = 0.12;
const AMBIENCE_VOLUME = 0.05;
/** A claim worth this many points is long enough to earn a whistle. */
const WHISTLE_POINTS = 7;

/** A short chuff of the steam engine under a claim; the clip is long, so it is cut and faded. */
function steam(seconds = 1.6) {
  if (!context) return;
  const audio = context;
  void load(STEAM).then((buffer) => {
    if (!buffer) return;
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    const now = audio.currentTime;
    source.buffer = buffer;
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.linearRampToValueAtTime(0, now + seconds);
    source.connect(gain).connect(audio.destination);
    source.start(now);
    source.stop(now + seconds);
  });
}

function play(cue: Cue, delay = 0) {
  if (!context) return;
  const audio = context;
  const files = FILES[cue];
  void load(files[Math.floor(Math.random() * files.length)]).then((buffer) => {
    if (!buffer) return;
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    gain.gain.value = GAIN[cue];
    source.connect(gain).connect(audio.destination);
    source.start(audio.currentTime + delay);
  });
}

const CUES: Record<Cue, () => void> = {
  card: () => play('card'),
  claim: () => {
    play('claim');
    steam();
  },
  ticket: () => play('ticket'),
  station: () => play('station'),
  turn: () => play('turn'),
  whistle: () => play('whistle'),
  victory: () => play('victory'),
};

export function useMuted(): [boolean, () => void] {
  const [muted, setMuted] = useState(() => {
    const preferences = readGlobalMusicPreference(localStorage, {
      defaultEnabled: true,
      defaultVolume: MUSIC_VOLUME,
    });
    return !preferences.enabled;
  });

  useEffect(() => subscribeGlobalPreferences(() => {
    const preferences = readGlobalMusicPreference(localStorage, {
      defaultEnabled: true,
      defaultVolume: MUSIC_VOLUME,
    });
    setMuted(!preferences.enabled);
  }), []);

  return [
    muted,
    () =>
      setMuted(() => {
        const preferences = readGlobalMusicPreference(localStorage, {
          defaultEnabled: true,
          defaultVolume: MUSIC_VOLUME,
        });
        const nextEnabled = !preferences.enabled;
        saveGlobalMusicPreference(
          localStorage,
          { enabled: nextEnabled, volume: preferences.volume },
        );
        return !nextEnabled;
      }),
  ];
}

const cueOf = (entry: LogEntry): Cue | null => {
  switch (entry.kind) {
    case 'drawDeck':
    case 'drawMarket':
      return 'card';
    case 'claim':
      return entry.points >= WHISTLE_POINTS ? 'whistle' : 'claim';
    case 'finished':
      return 'victory';
    case 'drawTickets':
    case 'keepTickets':
      return 'ticket';
    case 'station':
      return 'station';
    default:
      return null;
  }
};

/** Plays a cue for each new log entry, and a chime when it becomes the viewer's turn. */
export function useGameSounds(log: LogEntry[], myTurn: boolean, muted: boolean) {
  const seen = useRef(log.length);
  const wasMine = useRef(myTurn);

  useEffect(() => {
    const fresh = log.slice(seen.current);
    seen.current = log.length;
    if (muted || fresh.length === 0) return;
    context ??= new AudioContext();
    void context.resume();
    for (const files of Object.values(FILES)) files.forEach((file) => void load(file));
    void load(STEAM);
    const cue = fresh.map(cueOf).filter((c): c is Cue => c !== null).pop();
    if (cue === 'whistle') {
      CUES.claim();
      setTimeout(CUES.whistle, 300);
    } else if (cue) CUES[cue]();
  }, [log, muted]);

  useEffect(() => {
    if (myTurn && !wasMine.current && !muted && context) setTimeout(CUES.turn, 350);
    wasMine.current = myTurn;
  }, [myTurn, muted]);
}

/** False for the first render, true afterwards: lets cards animate only when they arrive later. */
export function useAfterMount(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}

let music: HTMLAudioElement | null = null;
let ambience: HTMLAudioElement | null = null;
let track = Math.floor(Math.random() * TRACKS.length);

/** Plays the tracks one after another with a quiet station ambience under them while sound is on.
 * Browsers need a click first, so playback also retries on the first pointerdown. */
export function useMusic(muted: boolean) {
  useEffect(() => {
    if (muted) return;
    if (!music) {
      music = Object.assign(new Audio(TRACKS[track]), { volume: MUSIC_VOLUME, preload: 'none' });
      music.onended = () => {
        track = (track + 1) % TRACKS.length;
        music!.src = TRACKS[track];
        void music!.play().catch(() => {});
      };
      ambience = Object.assign(new Audio(AMBIENCE), { loop: true, volume: AMBIENCE_VOLUME, preload: 'none' });
    }
    const start = () => {
      void music?.play().catch(() => {});
      void ambience?.play().catch(() => {});
    };
    start();
    window.addEventListener('pointerdown', start, { once: true });
    return () => {
      window.removeEventListener('pointerdown', start);
      music?.pause();
      ambience?.pause();
    };
  }, [muted]);
}
