import type { PlayerView } from '../shared/redact';
import type { GameEvent, PlayerId } from '../shared/types';
import { cardName, type Language, type Translator } from './i18n';

export type EventText = { text: string; targetsMe: boolean };

/** Describes a public event for the log and the last-play banner. Only public fields are used. */
export function describeEvent(
  event: GameEvent,
  view: PlayerView,
  me: PlayerId | null,
  language: Language,
  t: Translator,
): EventText {
  const nameOf = (id: PlayerId) => view.players.find((player) => player.id === id)?.name ?? t('playerFallback');
  const card = (value: Parameters<typeof cardName>[0]) => cardName(value, language);

  if (event.kind === 'roundStart') {
    return { text: t('roundStarted', { round: event.round, name: nameOf(event.starterId) }), targetsMe: false };
  }
  if (event.kind === 'roundEnd') {
    return { text: t('roundWinner', { name: event.winners.map(nameOf).join(', '), round: event.round }), targetsMe: false };
  }
  if (event.kind === 'matchEnd') {
    return { text: t('matchWinner', { name: event.winners.map(nameOf).join(', ') }), targetsMe: false };
  }

  const actor = nameOf(event.playerId);
  const targetsMe = event.targetId !== undefined && event.targetId === me && event.playerId !== me;
  const parts: string[] = [];
  if (event.targetId === undefined) parts.push(t('played', { name: actor, card: card(event.card) }));
  else if (targetsMe) parts.push(t('playedOnYou', { name: actor, card: card(event.card) }));
  else parts.push(t('playedOn', { name: actor, card: card(event.card), target: nameOf(event.targetId) }));

  if (event.noEffect) parts.push(t('noTarget'));
  if (event.guess) {
    parts.push(t('guessed', { name: actor, card: card(event.guess) }));
    if (event.eliminated.length === 0) parts.push(t('guessWrong'));
  }
  if (event.forcedDiscard && event.targetId) {
    parts.push(t('forcedDiscard', { name: nameOf(event.targetId), card: card(event.forcedDiscard) }));
  }
  for (const id of event.eliminated) {
    parts.push(
      event.revealed
        ? t('eliminatedShowing', { name: nameOf(id), card: card(event.revealed) })
        : t('playerEliminated', { name: nameOf(id) }),
    );
  }
  return { text: parts.join(' '), targetsMe };
}
