import { DECK_SIZE, type Card, type Suit, type EffectType, type CharacterName } from './types';

export const CHARACTERS: readonly CharacterName[] = [
  'Vulture Sam',
  'Paul Regret',
  'Kit Carlson',
  'Jesse Jones',
  'Willy the Kid',
  'Rose Doolan',
  'Bart Cassidy',
  'El Gringo',
  'Slab the Killer',
  'Suzy Lafayette',
  'Sid Ketchum',
  'Pedro Ramirez',
  'Lucky Duke',
  'Jourdonnais',
  'Black Jack',
  'Calamity Janet',
];

export function makeDeck(): Card[] {
  const out: Card[] = [];
  let counter = 0;

  function add(name: string, type: Card['type'], effect: EffectType, suit: Suit, value: number, count = 1, range?: number): void {
    for (let index = 0; index < count; index++) {
      out.push({
        id: `c${++counter}`,
        name,
        type,
        effect,
        suit,
        value,
        range,
      });
    }
  }

  add('Bang!', 'Action', 'bang', 'hearts', 14);
  add('Bang!', 'Action', 'bang', 'hearts', 12);
  add('Bang!', 'Action', 'bang', 'hearts', 13);
  for (let value = 2; value <= 14; value++) add('Bang!', 'Action', 'bang', 'diamonds', value);
  for (const value of [2, 3, 4, 5, 6, 7, 8, 9, 14]) add('Bang!', 'Action', 'bang', 'clubs', value);

  add('Missed!', 'Action', 'missed', 'spades', 2, 6);
  add('Missed!', 'Action', 'missed', 'clubs', 6, 6);
  add('Beer', 'Action', 'beer', 'hearts', 6, 6);
  add('Panic!', 'Action', 'panic', 'hearts', 11);
  add('Panic!', 'Action', 'panic', 'diamonds', 12);
  add('Panic!', 'Action', 'panic', 'hearts', 14);
  add('Panic!', 'Action', 'panic', 'diamonds', 8);
  add('Lightning', 'Action', 'catBalou', 'hearts', 13);
  add('Lightning', 'Action', 'catBalou', 'diamonds', 9);
  add('Lightning', 'Action', 'catBalou', 'diamonds', 10);
  add('Lightning', 'Action', 'catBalou', 'diamonds', 11);
  add('Stagecoach', 'Action', 'stagecoach', 'spades', 9, 2);
  add('Wells Fargo', 'Action', 'wellsFargo', 'hearts', 3);
  add('General Store', 'Action', 'generalStore', 'clubs', 9);
  add('General Store', 'Action', 'generalStore', 'spades', 12);
  add('Duel', 'Action', 'duel', 'diamonds', 12);
  add('Duel', 'Action', 'duel', 'spades', 11);
  add('Duel', 'Action', 'duel', 'clubs', 8);
  add('Indians!', 'Action', 'indians', 'diamonds', 13);
  add('Indians!', 'Action', 'indians', 'diamonds', 14);
  add('Gatling', 'Action', 'gatling', 'hearts', 10);
  add('Saloon', 'Action', 'saloon', 'hearts', 5);

  add('Volcanic', 'Equipment', 'weapon', 'spades', 10, 1, 1);
  add('Volcanic', 'Equipment', 'weapon', 'clubs', 10, 1, 1);
  add('Schofield', 'Equipment', 'weapon', 'clubs', 11, 1, 2);
  add('Schofield', 'Equipment', 'weapon', 'spades', 12, 1, 2);
  add('Schofield', 'Equipment', 'weapon', 'clubs', 13, 1, 2);
  add('Remington', 'Equipment', 'weapon', 'clubs', 14, 1, 3);
  add('Rev. Carabine', 'Equipment', 'weapon', 'clubs', 14, 1, 4);
  add('Winchester', 'Equipment', 'weapon', 'spades', 8, 1, 5);
  add('Mustang', 'Equipment', 'mustang', 'hearts', 8);
  add('Mustang', 'Equipment', 'mustang', 'hearts', 9);
  add('Scope', 'Equipment', 'scope', 'spades', 14, 2);
  add('Appaloosa', 'Equipment', 'scope', 'spades', 8);
  add('Barrel', 'Equipment', 'barrel', 'spades', 12);
  add('Barrel', 'Equipment', 'barrel', 'spades', 13);
  add('Alijo', 'Equipment', 'hideout', 'clubs', 13);
  add('Alijo', 'Equipment', 'hideout', 'spades', 9);
  add('Jail', 'Status', 'jail', 'spades', 10);
  add('Jail', 'Status', 'jail', 'hearts', 11);
  add('Jail', 'Status', 'jail', 'hearts', 4);
  add('Dynamite', 'Status', 'dynamite', 'hearts', 2);

  if (out.length !== DECK_SIZE) {
    throw new Error(`Bang deck is ${out.length}, expected ${DECK_SIZE}.`);
  }
  return out;
}
