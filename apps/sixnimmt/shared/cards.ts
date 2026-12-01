/** Card values run 1..104; each card carries 1-7 bull heads. */
export type Card = number;

export const DECK_SIZE = 104;
export const HAND_SIZE = 10;

/** Bull heads on a card: 55 has 7, multiples of 11 have 5, of 10 have 3, of 5 have 2, others 1. */
export function bullsOf(card: Card): number {
  if (card === 55) return 7;
  if (card % 11 === 0) return 5;
  if (card % 10 === 0) return 3;
  if (card % 5 === 0) return 2;
  return 1;
}

export function sumBulls(cards: readonly Card[]): number {
  return cards.reduce((total, card) => total + bullsOf(card), 0);
}

export function makeDeck(): Card[] {
  return Array.from({ length: DECK_SIZE }, (_, i) => i + 1);
}
