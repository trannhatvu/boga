import type { ApplyResult } from '@boga/game-core';
import { makeRng, shuffle } from '@boga/game-core';
import { CARD_TYPES, type Card, makeDeck, valueOf } from './cards';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  type Action,
  type GameState,
  type LegalMoves,
  type Player,
  type PlayerId,
  type GameEvent,
  type RoundEndReason,
  type RoundFinal,
  STATE_VERSION,
} from './types';

function clone(state: GameState): GameState {
  return structuredClone(state);
}

export function tokensToWin(playerCount: number): number {
  if (playerCount === 2) return 7;
  if (playerCount === 3) return 5;
  return 4;
}

function playerOf(state: GameState, playerId: PlayerId): Player | undefined {
  return state.players.find((player) => player.id === playerId);
}

function activePlayers(state: GameState): Player[] {
  return state.players.filter((player) => !player.eliminated);
}

function remember(state: GameState, viewerId: PlayerId, targetId: PlayerId, card: Card): void {
  state.sightings[viewerId] ??= [];
  state.sightings[viewerId].push({ targetId, card, turn: state.turn, stale: false });
}

function discardTotal(player: Player): number {
  return player.discards.reduce((total, card) => total + valueOf(card), 0);
}

function startRound(state: GameState, starterId: PlayerId): void {
  const rng = makeRng(state.rngState);
  state.deck = shuffle(rng, makeDeck());
  state.rngState = rng.seed;
  state.setAside = state.deck.shift()!;
  state.faceUpRemoved = state.players.length === 2 ? state.deck.splice(0, 3) : [];
  state.discard = [];
  state.sightings = Object.fromEntries(state.players.map((player) => [player.id, []]));
  state.roundWinners = [];

  for (const player of state.players) {
    player.hand = [state.deck.shift()!];
    player.eliminated = false;
    player.protected = false;
    player.discards = [];
  }

  state.currentPlayerId = starterId;
  state.turn = 1;
  state.phase = 'playing';
  playerOf(state, starterId)!.hand.push(state.deck.shift()!);
  state.events.push({ kind: 'roundStart', round: state.round, turn: 1, starterId });
}

export function createGame(
  players: { id: PlayerId; name: string }[],
  seed?: number,
): GameState {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new Error(`A game needs ${MIN_PLAYERS}-${MAX_PLAYERS} players.`);
  }

  const state: GameState = {
    version: STATE_VERSION,
    phase: 'playing',
    players: players.map((player, seat) => ({
      ...player,
      seat,
      connected: true,
      hand: [],
      tokens: 0,
      eliminated: false,
      protected: false,
      discards: [],
    })),
    round: 1,
    turn: 1,
    currentPlayerId: players[0].id,
    deck: [],
    setAside: null,
    faceUpRemoved: [],
    discard: [],
    rngState: makeRng(seed).seed,
    sightings: {},
    events: [],
    roundWinners: [],
    winners: [],
  };
  startRound(state, players[0].id);
  return state;
}

export function targetsFor(state: GameState, playerId: PlayerId, card: Card): PlayerId[] {
  const actor = playerOf(state, playerId);
  if (!actor || actor.eliminated || state.phase !== 'playing' || state.currentPlayerId !== playerId) {
    return [];
  }
  if (card === 'Prince') {
    return activePlayers(state)
      .filter((player) => player.id === playerId || !player.protected)
      .map((player) => player.id);
  }
  if (card === 'Guard' || card === 'Priest' || card === 'Baron' || card === 'King') {
    return activePlayers(state)
      .filter((player) => player.id !== playerId && !player.protected)
      .map((player) => player.id);
  }
  return [];
}

function legalCards(state: GameState, player: Player): Card[] {
  if (
    state.phase !== 'playing' ||
    state.currentPlayerId !== player.id ||
    player.eliminated ||
    player.hand.length !== 2
  ) {
    return [];
  }
  if (
    player.hand.includes('Countess') &&
    (player.hand.includes('King') || player.hand.includes('Prince'))
  ) {
    return ['Countess'];
  }
  return player.hand.slice();
}

/** The player who may start the next round: the lowest connected seat, or seat 0 when nobody is online. */
export function nextRoundStarter(state: GameState): PlayerId | null {
  if (state.phase !== 'roundOver') return null;
  const ordered = [...state.players].sort((a, b) => a.seat - b.seat);
  return (ordered.find((player) => player.connected) ?? ordered[0]).id;
}

export function legalMoves(state: GameState, playerId: PlayerId): LegalMoves {
  const player = playerOf(state, playerId);
  if (!player) return { cards: [], targets: [], guesses: [], nextRound: false };
  const cards = legalCards(state, player);
  return {
    cards,
    targets: cards
      .filter((card) => targetsFor(state, playerId, card).length > 0)
      .map((card) => ({ card, playerIds: targetsFor(state, playerId, card) })),
    guesses: CARD_TYPES.filter((card) => card !== 'Guard'),
    nextRound: nextRoundStarter(state) === playerId,
  };
}

function discardCard(state: GameState, player: Player, card: Card): void {
  const index = player.hand.indexOf(card);
  if (index >= 0) player.hand.splice(index, 1);
  player.discards.push(card);
  state.discard.push(card);
}

/** Eliminates a player and returns the hand card they show, if any. */
function eliminate(state: GameState, player: Player): Card | undefined {
  const shown = player.hand[0];
  for (const card of player.hand.splice(0)) {
    player.discards.push(card);
    state.discard.push(card);
  }
  player.eliminated = true;
  player.protected = false;
  return shown;
}

/** Marks notes about a card the target no longer holds. */
function refreshSightings(state: GameState): void {
  for (const notes of Object.values(state.sightings)) {
    for (const note of notes) {
      if (!note.stale && !playerOf(state, note.targetId)?.hand.includes(note.card)) note.stale = true;
    }
  }
}

function drawInto(state: GameState, player: Player): void {
  let card = state.deck.shift();
  if (!card) {
    card = state.setAside ?? undefined;
    state.setAside = null;
  }
  if (!card) {
    // Unreachable while a card is always set aside, kept so the state stays valid.
    eliminate(state, player);
    return;
  }
  player.hand.push(card);
}

function endRound(state: GameState, reason: RoundEndReason): void {
  const active = activePlayers(state);
  let winners: PlayerId[];
  let finals: RoundFinal[] | undefined;
  if (reason === 'elimination') {
    winners = active.map((player) => player.id);
  } else {
    finals = active.map((player) => ({
      playerId: player.id,
      card: player.hand[0],
      discardTotal: discardTotal(player),
    }));
    const bestCard = Math.max(...finals.map((entry) => valueOf(entry.card)));
    const contenders = finals.filter((entry) => valueOf(entry.card) === bestCard);
    const bestDiscard = Math.max(...contenders.map((entry) => entry.discardTotal));
    winners = contenders.filter((entry) => entry.discardTotal === bestDiscard).map((entry) => entry.playerId);
  }

  state.roundWinners = winners;
  for (const winner of winners) playerOf(state, winner)!.tokens += 1;
  state.events.push({ kind: 'roundEnd', round: state.round, turn: state.turn, winners, reason, finals });

  const target = tokensToWin(state.players.length);
  state.winners = state.players.filter((player) => player.tokens >= target).map((player) => player.id);
  if (state.winners.length > 0) {
    state.phase = 'finished';
    state.events.push({ kind: 'matchEnd', round: state.round, turn: state.turn, winners: state.winners });
  } else {
    state.phase = 'roundOver';
  }
}

function finishOrAdvance(state: GameState): void {
  const active = activePlayers(state);
  if (active.length === 1) {
    endRound(state, 'elimination');
    return;
  }
  if (state.deck.length === 0) {
    endRound(state, 'cards');
    return;
  }

  const index = state.players.findIndex((player) => player.id === state.currentPlayerId);
  for (let step = 1; step <= state.players.length; step++) {
    const next = state.players[(index + step) % state.players.length];
    if (!next.eliminated) {
      next.protected = false;
      state.currentPlayerId = next.id;
      state.turn += 1;
      next.hand.push(state.deck.shift()!);
      return;
    }
  }
}

function applyPlay(
  state: GameState,
  playerId: PlayerId,
  action: Extract<Action, { type: 'play' }>,
): ApplyResult<GameState> {
  const player = playerOf(state, playerId);
  if (!player) return { ok: false, error: 'You are not in this game.' };
  if (!legalCards(state, player).includes(action.card)) {
    return { ok: false, error: 'That card cannot be played now.' };
  }

  const eligible = targetsFor(state, playerId, action.card);
  const needsGuess = action.card === 'Guard' && eligible.length > 0;
  if (eligible.length > 0) {
    if (!action.targetId || !eligible.includes(action.targetId)) {
      return { ok: false, error: 'Choose a legal target.' };
    }
  } else if (action.targetId !== undefined) {
    return { ok: false, error: 'That card has no legal target.' };
  }
  if (needsGuess) {
    if (!action.guess || action.guess === 'Guard' || !CARD_TYPES.includes(action.guess)) {
      return { ok: false, error: 'Guess a card other than Guard.' };
    }
  } else if (action.guess !== undefined) {
    return { ok: false, error: 'Only a Guard can name a card.' };
  }

  const target = action.targetId ? playerOf(state, action.targetId) : undefined;
  const noEffect = eligible.length === 0 && ['Guard', 'Priest', 'Baron', 'King'].includes(action.card);
  discardCard(state, player, action.card);
  const eliminated: PlayerId[] = [];
  let revealed: Card | undefined;
  let forcedDiscard: Card | undefined;
  const knockOut = (victim: Player) => {
    revealed = eliminate(state, victim);
    eliminated.push(victim.id);
  };

  switch (action.card) {
    case 'Guard':
      if (target && target.hand[0] === action.guess) knockOut(target);
      break;
    case 'Priest':
      if (target) remember(state, player.id, target.id, target.hand[0]);
      break;
    case 'Baron':
      if (target) {
        const mine = player.hand[0];
        const theirs = target.hand[0];
        remember(state, player.id, target.id, theirs);
        remember(state, target.id, player.id, mine);
        if (valueOf(mine) < valueOf(theirs)) knockOut(player);
        else if (valueOf(theirs) < valueOf(mine)) knockOut(target);
      }
      break;
    case 'Handmaid':
      player.protected = true;
      break;
    case 'Prince':
      if (target) {
        forcedDiscard = target.hand[0];
        discardCard(state, target, forcedDiscard);
        if (forcedDiscard === 'Princess') {
          eliminate(state, target);
          eliminated.push(target.id);
        } else {
          drawInto(state, target);
          if (target.eliminated) eliminated.push(target.id);
        }
      }
      break;
    case 'King':
      if (target) {
        const given = player.hand[0];
        const received = target.hand[0];
        player.hand[0] = received;
        target.hand[0] = given;
        // Each side knows what it handed over.
        remember(state, player.id, target.id, given);
        remember(state, target.id, player.id, received);
      }
      break;
    case 'Princess':
      knockOut(player);
      break;
    case 'Countess':
      break;
  }

  refreshSightings(state);
  const event: GameEvent = {
    kind: 'play',
    round: state.round,
    turn: state.turn,
    playerId,
    card: action.card,
    eliminated,
  };
  if (target) event.targetId = target.id;
  if (action.guess) event.guess = action.guess;
  if (noEffect) event.noEffect = true;
  if (forcedDiscard) event.forcedDiscard = forcedDiscard;
  if (revealed) event.revealed = revealed;
  state.events.push(event);
  finishOrAdvance(state);
  return { ok: true, state };
}

export function applyAction(
  source: GameState,
  playerId: PlayerId,
  action: Action,
): ApplyResult<GameState> {
  if (source.phase === 'finished') return { ok: false, error: 'The match is over.' };
  const player = playerOf(source, playerId);
  if (!player) return { ok: false, error: 'You are not in this game.' };

  if (action.type === 'nextRound') {
    if (source.phase !== 'roundOver') return { ok: false, error: 'The round is not over.' };
    if (nextRoundStarter(source) !== playerId) return { ok: false, error: 'You cannot start the next round.' };
    const state = clone(source);
    state.round += 1;
    const starter =
      [...state.players]
        .filter((candidate) => state.roundWinners.includes(candidate.id))
        .sort((a, b) => a.seat - b.seat)[0]?.id ?? state.players[0].id;
    startRound(state, starter);
    return { ok: true, state };
  }

  if (action.type !== 'play') return { ok: false, error: 'Unknown action.' };
  if (source.phase !== 'playing' || source.currentPlayerId !== playerId) {
    return { ok: false, error: 'It is not your turn.' };
  }
  return applyPlay(clone(source), playerId, action);
}
