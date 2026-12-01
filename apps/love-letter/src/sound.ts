import { useEffect, useRef, useState } from 'react';
import {
  appUrl,
  readGlobalMusicPreference,
  saveGlobalMusicPreference,
  subscribeGlobalPreferences,
} from '@boga/game-client';
import type { GameEvent } from '../shared/types';

const SOUND_KEY = 'love-letter.muted';
const CARD_SOUND = appUrl('/audio/kenney/casino/card-place-1.ogg');
const TURN_SOUND = appUrl('/audio/kenney/interface/confirmation_001.ogg');
const MUSIC = appUrl('/audio/music/kings-feast.mp3');

let audioContext: AudioContext | null = null;
const buffers = new Map<string, Promise<AudioBuffer | null>>();

function load(url: string): Promise<AudioBuffer | null> {
  let buffer = buffers.get(url);
  if (!buffer) {
    buffer = fetch(url)
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status)))))
      .then((data) => audioContext!.decodeAudioData(data))
      .catch(() => null);
    buffers.set(url, buffer);
  }
  return buffer;
}

function cue(url: string, gain = 0.65): void {
  if (!audioContext) return;
  const source = audioContext.createBufferSource();
  const volume = audioContext.createGain();
  volume.gain.value = gain;
  void load(url).then((buffer) => {
    if (!buffer) return;
    source.buffer = buffer;
    source.connect(volume).connect(audioContext!.destination);
    source.start();
  });
}

export function useSoundEnabled(): [boolean, () => void] {
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem(SOUND_KEY) !== 'true';
    } catch {
      return true;
    }
  });
  return [
    enabled,
    () =>
      setEnabled((current) => {
        try {
          localStorage.setItem(SOUND_KEY, String(current));
        } catch {
          // Keep the in-memory preference usable.
        }
        return !current;
      }),
  ];
}

/** Cues stay silent until the player has done something on the page. */
let interacted = false;

export function useGameSounds(
  events: GameEvent[],
  me: string | null,
  myTurn: boolean,
  enabled: boolean,
): void {
  const seen = useRef(events.length);
  const wasMine = useRef(myTurn);
  useEffect(() => {
    const mark = () => {
      interacted = true;
    };
    window.addEventListener('pointerdown', mark, { once: true });
    window.addEventListener('keydown', mark, { once: true });
    return () => {
      window.removeEventListener('pointerdown', mark);
      window.removeEventListener('keydown', mark);
    };
  }, []);
  useEffect(() => {
    const fresh = events.slice(seen.current);
    seen.current = events.length;
    if (!enabled || !interacted || fresh.length === 0) return;
    audioContext ??= new AudioContext();
    void audioContext.resume();
    cue(CARD_SOUND);
    // A play aimed at you gets its own chime.
    if (fresh.some((event) => event.kind === 'play' && event.targetId === me && event.playerId !== me)) {
      setTimeout(() => cue(TURN_SOUND, 0.5), 250);
    }
  }, [events, enabled, me]);
  useEffect(() => {
    if (enabled && interacted && myTurn && !wasMine.current) {
      audioContext ??= new AudioContext();
      void audioContext.resume();
      cue(TURN_SOUND, 0.45);
    }
    wasMine.current = myTurn;
  }, [myTurn, enabled]);
}

export function useMusic(): [boolean, () => void] {
  const read = () => readGlobalMusicPreference(localStorage, { defaultEnabled: true, defaultVolume: 0.1 });
  const [enabled, setEnabled] = useState(() => read().enabled);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!audio.current) {
      audio.current = new Audio(MUSIC);
      audio.current.loop = true;
      audio.current.volume = read().volume;
    }
    const start = () => {
      audio.current!.volume = read().volume;
      void audio.current!.play().catch(() => undefined);
    };
    if (enabled) {
      start();
      window.addEventListener('pointerdown', start, { once: true });
    } else {
      audio.current.pause();
    }
    return () => {
      window.removeEventListener('pointerdown', start);
      audio.current?.pause();
    };
  }, [enabled]);

  useEffect(
    () =>
      subscribeGlobalPreferences(() => {
        const preference = read();
        setEnabled(preference.enabled);
        if (audio.current) audio.current.volume = preference.volume;
      }),
    [],
  );

  return [
    enabled,
    () => {
      const preference = read();
      saveGlobalMusicPreference(localStorage, {
        enabled: !preference.enabled,
        volume: preference.volume,
      });
      setEnabled(!preference.enabled);
    },
  ];
}
