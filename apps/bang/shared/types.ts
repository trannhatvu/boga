import type { ApplyResult } from '@boga/game-core';

export type PlayerId = string;

export const STATE_VERSION = 1;
export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 7;
export const DECK_SIZE = 84;

export type Role = 'Sheriff' | 'Deputy' | 'Outlaw' | 'Renegade';
export type CharacterName =
  | 'Vulture Sam'
  | 'Paul Regret'
  | 'Kit Carlson'
  | 'Jesse Jones'
  | 'Willy the Kid'
  | 'Rose Doolan'
  | 'Bart Cassidy'
  | 'El Gringo'
  | 'Slab the Killer'
  | 'Suzy Lafayette'
  | 'Sid Ketchum'
  | 'Pedro Ramirez'
  | 'Lucky Duke'
  | 'Jourdonnais'
  | 'Black Jack'
  | 'Calamity Janet';

export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type CardType = 'Action' | 'Equipment' | 'Status';
export type EffectType =
  | 'bang'
  | 'missed'
  | 'beer'
  | 'panic'
  | 'catBalou'
  | 'stagecoach'
  | 'wellsFargo'
  | 'generalStore'
  | 'duel'
  | 'indians'
  | 'gatling'
  | 'saloon'
  | 'weapon'
  | 'mustang'
  | 'scope'
  | 'barrel'
  | 'jail'
  | 'dynamite'
  | 'hideout';

export type Card = {
  id: string;
  name: string;
  type: CardType;
  effect: EffectType;
  suit: Suit;
  value: number;
  range?: number;
};

export type Phase =
  | 'characterDraft'
  | 'draw'
  | 'play'
  | 'discard'
  | 'responding'
  | 'duel'
  | 'generalStore'
  | 'kitCarlson'
  | 'jesseJones'
  | 'drawCheck'
  | 'sidDiscard'
  | 'finished';

export type Player = {
  id: PlayerId;
  name: string;
  seat: number;
  connected: boolean;
  role: Role;
  character: CharacterName | null;
  hp: number;
  maxHp: number;
  hand: Card[];
  table: Card[];
  isDead: boolean;
};

export type PendingAction =
  | { type: 'bang'; sourceId: PlayerId; targetId: PlayerId; cardId: string; missedPlayed: number; barrelChecked: boolean }
  | { type: 'duel'; sourceId: PlayerId; targetId: PlayerId; cardId: string }
  | { type: 'indians'; sourceId: PlayerId; targetId: PlayerId; cardId: string }
  | { type: 'gatling'; sourceId: PlayerId; targetId: PlayerId; cardId: string };

export type GameEvent =
  | { kind: 'turnStart'; turn: number; playerId: PlayerId }
  | { kind: 'draw'; turn: number; playerId: PlayerId; count: number }
  | { kind: 'play'; turn: number; playerId: PlayerId; card: string; targetId?: PlayerId }
  | { kind: 'damage'; turn: number; playerId: PlayerId; amount: number; hp: number }
  | { kind: 'death'; turn: number; playerId: PlayerId; revealedRole: Role }
  | { kind: 'drawCheck'; turn: number; playerId: PlayerId; reason: 'jail' | 'dynamite'; cardId: string; success: boolean }
  | { kind: 'character'; turn: number; playerId: PlayerId; character: CharacterName }
  | { kind: 'winner'; turn: number; winners: Role[] };

export type GameState = {
  version: number;
  phase: Phase;
  players: Player[];
  turn: number;
  turnIndex: number;
  rngState: number;
  deck: Card[];
  discard: Card[];
  characterOptions: Record<PlayerId, CharacterName[]>;
  pendingAction: PendingAction | null;
  responseQueue: PendingAction[];
  generalStoreCards: Card[];
  generalStoreIndex: number;
  kitCarlsonCards: Card[];
  sidDiscardCount: number;
  drawChoiceCards: Card[];
  drawChoiceReason: 'jail' | 'dynamite' | 'barrel' | null;
  hasPlayedBang: boolean;
  turnPlayedCards: string[];
  eventLog: GameEvent[];
  winners: PlayerId[];
};

export type Action =
  | { type: 'chooseCharacter'; character: CharacterName }
  | { type: 'startTurn' }
  | { type: 'chooseDraw'; source: 'deck' | 'player' | 'discard'; targetId?: PlayerId }
  | { type: 'chooseKit'; cardId: string }
  | { type: 'chooseDrawCheck'; cardId: string }
  | { type: 'playCard'; cardId: string; targetId?: PlayerId; replacedCardId?: string }
  | { type: 'respond'; response: 'missed' | 'barrel' | 'bang' | 'takeHit'; cardId?: string }
  | { type: 'discardCard'; cardId: string }
  | { type: 'draftCard'; cardId: string }
  | { type: 'useAbility' }
  | { type: 'endTurn' };

export type TargetOption = {
  cardId: string;
  playerIds: PlayerId[];
  hiddenCardCounts?: Record<PlayerId, number>;
};

export type LegalMoves = {
  chooseCharacter: CharacterName[];
  startTurn: boolean;
  chooseDraw: ('deck' | 'player' | 'discard')[];
  chooseDrawPlayerIds: PlayerId[];
  chooseKit: string[];
  chooseDrawCheck: string[];
  playCards: string[];
  targets: TargetOption[];
  respond: ('missed' | 'barrel' | 'bang' | 'takeHit')[];
  discardCards: string[];
  draftCards: string[];
  useAbility: boolean;
  endTurn: boolean;
};

export type { ApplyResult };
