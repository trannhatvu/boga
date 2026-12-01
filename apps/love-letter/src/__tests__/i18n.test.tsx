import fs from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getBogaEntranceLobbyText } from '@boga/game-core';
import { readGlobalLanguagePreference, saveGlobalLanguagePreference } from '@boga/game-client';
import { cardName, translate, translateServerMessage } from '../i18n';
import { Card } from '../ui/Card';

describe('Love Letter localization', () => {
  it('translates entrance, actions, cards and common shared copy', () => {
    expect(translate('vi', 'entranceLede')).toContain('2–4');
    expect(cardName('Princess', 'vi')).toBe('Công chúa');
    expect(getBogaEntranceLobbyText('vi').waitingForHost).toContain('chủ phòng');
  });

  it('maps server errors rather than showing English for shared failures', () => {
    expect(translateServerMessage('No game with that code.', 'vi')).toBe('Không có ván nào với mã này.');
    expect(translateServerMessage('You need at least 2 players.', 'vi')).toContain('2');
    expect(translateServerMessage('Guess a card other than Guard.', 'vi')).toContain('Lính gác');
  });

  it('names every card and effect in Vietnamese using the guide terms', () => {
    const names = ['Guard', 'Priest', 'Baron', 'Handmaid', 'Prince', 'King', 'Countess', 'Princess'] as const;
    expect(names.map((card) => cardName(card, 'vi'))).toEqual([
      'Lính gác', 'Linh mục', 'Nam tước', 'Hầu gái', 'Hoàng tử', 'Vua', 'Nữ bá tước', 'Công chúa',
    ]);
    for (const card of names) expect(translate('vi', `effect${card}` as never)).not.toBe(translate('en', `effect${card}` as never));
  });

  it('translates every error the rules or the shared store can send', () => {
    const rules = fs.readFileSync(new URL('../../shared/rules.ts', import.meta.url), 'utf8');
    const store = fs.readFileSync(new URL('../../../../packages/game-server/src/roomStore.ts', import.meta.url), 'utf8');
    const messages = new Set([
      ...[...rules.matchAll(/error: '([^']+)'/g)].map((match) => match[1]),
      'The game has not started.',
      ...[...store.matchAll(/return '([A-Z][^']*\.)';/g)].map((match) => match[1]),
    ]);
    expect(messages.size).toBeGreaterThan(10);
    for (const message of messages) {
      expect(translateServerMessage(message, 'vi'), message).not.toBe(message);
    }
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

  it('renders an accessible card with the translated title', () => {
    const markup = renderToStaticMarkup(<Card card="Guard" label="Chọn Cận vệ" onClick={() => undefined} />);
    expect(markup).toContain('aria-label="Chọn Cận vệ"');
    expect(markup).toContain('<img');
  });
});
