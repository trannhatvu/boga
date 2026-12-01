export const CARD_TYPES = [
  'Guard',
  'Priest',
  'Baron',
  'Handmaid',
  'Prince',
  'King',
  'Countess',
  'Princess',
] as const;

export type Card = (typeof CARD_TYPES)[number];

export const CARD_VALUES: Readonly<Record<Card, number>> = {
  Guard: 1,
  Priest: 2,
  Baron: 3,
  Handmaid: 4,
  Prince: 5,
  King: 6,
  Countess: 7,
  Princess: 8,
};

export const DECK: readonly Card[] = [
  'Guard',
  'Guard',
  'Guard',
  'Guard',
  'Guard',
  'Priest',
  'Priest',
  'Baron',
  'Baron',
  'Handmaid',
  'Handmaid',
  'Prince',
  'Prince',
  'King',
  'Countess',
  'Princess',
];

export const DECK_SIZE = DECK.length;

export function valueOf(card: Card): number {
  return CARD_VALUES[card];
}

export function makeDeck(): Card[] {
  return DECK.slice();
}
