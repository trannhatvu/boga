import { describe, expect, it } from 'vitest';
import {
  readGlobalLanguagePreference,
  saveGlobalLanguagePreference,
} from '@boga/game-client';
import {
  translateServerMessage,
  translate as translateSixnimmt,
} from '../i18n';
import { getBogaEntranceLobbyText } from '@boga/game-core';
import fs from 'node:fs';
import path from 'node:path';

describe('Sixnimmt Vietnamese language', () => {
  it('translates entrance, lobby and game labels', () => {
    expect(translateSixnimmt('vi', 'entranceLede')).toContain('Chọn lá bài');
    expect(getBogaEntranceLobbyText('vi').waitingForHost).toContain('chủ phòng');
    expect(translateSixnimmt('vi', 'helpRule7', { score: 66 })).toContain('66');
  });

  it('translates common server errors', () => {
    expect(translateServerMessage('No game with that code.', 'vi')).toBe('Không có ván nào với mã này.');
    expect(translateServerMessage('You need at least 2 players.', 'vi')).toBe('Bạn cần ít nhất 2 người chơi.');
  });

  it('uses the global Boga language preference', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };

    saveGlobalLanguagePreference(storage, 'vi');
    expect(readGlobalLanguagePreference(storage)).toBe('vi');
  });

  it('has a Vietnamese translation for every rules-server error and shared game-start error', () => {
    const rulesPath = path.resolve(process.cwd(), 'shared/rules.ts');
    const source = fs.readFileSync(rulesPath, 'utf8');
    const messages = Array.from(source.matchAll(/error:\s*['"`]([^'"`]+)['"`]/g), (match) => match[1]);
    expect(messages.length).toBeGreaterThan(0);
    for (const message of messages) {
      expect(translateServerMessage(message, 'vi'), message).not.toBe(message);
    }
    expect(translateServerMessage('The game has not started.', 'vi')).not.toBe('The game has not started.');
  });
});
