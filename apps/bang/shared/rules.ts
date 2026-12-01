import { makeRng, nextInt, shuffle, type ApplyResult } from '@boga/game-core';
import { CHARACTERS, makeDeck } from './deck';
import {
  DECK_SIZE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  STATE_VERSION,
  type Action,
  type Card,
  type CharacterName,
  type GameState,
  type LegalMoves,
  type Player,
  type PlayerId,
  type Role,
} from './types';

export type { ApplyResult };

function clone(state: GameState): GameState {
  return structuredClone(state);
}

function playerOf(state: GameState, playerId: PlayerId): Player | undefined {
  return state.players.find((player) => player.id === playerId);
}

function roleTable(count: number): Role[] {
  if (count === 4) return ['Sheriff', 'Outlaw', 'Outlaw', 'Renegade'];
  if (count === 5) return ['Sheriff', 'Outlaw', 'Outlaw', 'Renegade', 'Deputy'];
  if (count === 6) return ['Sheriff', 'Outlaw', 'Outlaw', 'Outlaw', 'Renegade', 'Deputy'];
  if (count === 7) return ['Sheriff', 'Outlaw', 'Outlaw', 'Outlaw', 'Renegade', 'Deputy', 'Deputy'];
  throw new Error(`A game needs ${MIN_PLAYERS}-${MAX_PLAYERS} players.`);
}

function characterHp(character: CharacterName): number {
  if (character === 'Paul Regret' || character === 'El Gringo') return -1;
  return 0;
}

function cardById(player: Player, cardId: string): Card | undefined {
  return player.hand.find((card) => card.id === cardId);
}

function nextLivingIndex(state: GameState, fromIndex: number): number {
  for (let offset = 1; offset <= state.players.length; offset++) {
    const index = (fromIndex + offset) % state.players.length;
    if (!state.players[index].isDead) return index;
  }
  return fromIndex;
}

function countHops(state: GameState, sourceId: PlayerId, targetId: PlayerId): number {
  const source = state.players.findIndex((player) => player.id === sourceId);
  const target = state.players.findIndex((player) => player.id === targetId);
  if (source < 0 || target < 0) return 999;
  const count = state.players.length;
  let clockwise = 0;
  for (let index = (source + 1) % count; index !== target; index = (index + 1) % count) {
    if (!state.players[index].isDead) clockwise++;
  }
  let counter = 0;
  for (let index = (source - 1 + count) % count; index !== target; index = (index - 1 + count) % count) {
    if (!state.players[index].isDead) counter++;
  }
  return Math.min(clockwise + 1, counter + 1);
}

export function weaponRange(player: Player): number {
  const weapons = player.table.filter((card) => card.effect === 'weapon');
  return Math.max(1, ...weapons.map((card) => card.range ?? 1));
}

export function distance(state: GameState, sourceId: PlayerId, targetId: PlayerId): number {
  const source = playerOf(state, sourceId);
  const target = playerOf(state, targetId);
  if (!source || !target) return 999;
  let sourceMod = source.character === 'Rose Doolan' ? 1 : 0;
  let targetMod = target.character === 'Paul Regret' ? 1 : 0;
  sourceMod += source.table.filter((card) => card.effect === 'scope').length;
  targetMod += target.table.filter((card) => card.effect === 'mustang').length;
  targetMod += target.table.filter((card) => card.effect === 'hideout').length;
  return Math.max(1, countHops(state, sourceId, targetId) + targetMod - sourceMod);
}

function shuffleDiscard(state: GameState): void {
  if (state.deck.length === 0 && state.discard.length > 0) {
    const rng = makeRng(state.rngState);
    state.deck = shuffle(rng, state.discard);
    state.rngState = rng.seed;
    state.discard = [];
  }
}

function drawCards(state: GameState, _player: Player, count: number): Card[] {
  const drawn: Card[] = [];
  for (let index = 0; index < count; index++) {
    shuffleDiscard(state);
    const card = state.deck.shift();
    if (card) drawn.push(card);
  }
  return drawn;
}

function discardCard(state: GameState, player: Player, cardId: string): boolean {
  const index = player.hand.findIndex((card) => card.id === cardId);
  if (index < 0) return false;
  state.discard.push(player.hand[index]);
  player.hand.splice(index, 1);
  return true;
}

function activePlayers(state: GameState): Player[] {
  return state.players.filter((player) => !player.isDead);
}

function endCheck(state: GameState): void {
  const sheriffAlive = state.players.some((player) => player.role === 'Sheriff' && !player.isDead);
  const renegades = state.players.filter((player) => player.role === 'Renegade' && !player.isDead);
  const outlawsAlive = state.players.some((player) => player.role === 'Outlaw' && !player.isDead);

  if (!sheriffAlive) {
    if (activePlayers(state).length === 1 && renegades.length === 1) {
      state.winners = [renegades[0].id];
      state.phase = 'finished';
      state.eventLog.push({ kind: 'winner', turn: state.turn, winners: ['Renegade'] });
    } else {
      state.winners = state.players.filter((player) => player.role === 'Outlaw' && !player.isDead).map((player) => player.id);
      state.phase = 'finished';
      state.eventLog.push({ kind: 'winner', turn: state.turn, winners: ['Outlaw'] });
    }
  } else if (!outlawsAlive && renegades.length === 0) {
    state.winners = state.players.filter((player) => player.role === 'Sheriff' || player.role === 'Deputy').map((player) => player.id);
    state.phase = 'finished';
    state.eventLog.push({ kind: 'winner', turn: state.turn, winners: ['Sheriff', 'Deputy'] });
  }
  if (state.phase === 'finished') {
    state.pendingAction = null;
    state.responseQueue = [];
  }
}

function eliminate(state: GameState, targetIndex: number, _attackerId: PlayerId | null): void {
  const target = state.players[targetIndex];
  if (target.hp > 0) return;
  const lostCards = [...target.hand, ...target.table];
  target.isDead = true;
  target.hand = [];
  target.table = [];
  state.eventLog.push({ kind: 'death', turn: state.turn, playerId: target.id, revealedRole: target.role });

  const vulture = state.players.find((player) => !player.isDead && player.character === 'Vulture Sam');
  if (vulture) {
    vulture.hand.push(...lostCards);
  } else {
    state.discard.push(...lostCards);
  }
  endCheck(state);
}

function damage(state: GameState, targetId: PlayerId, amount: number, attackerId: PlayerId | null): void {
  const targetIndex = state.players.findIndex((player) => player.id === targetId);
  if (targetIndex < 0) return;
  const target = state.players[targetIndex];
  target.hp = Math.max(0, target.hp - amount);
  state.eventLog.push({ kind: 'damage', turn: state.turn, playerId: target.id, amount, hp: target.hp });

  if (target.character === 'Bart Cassidy' && target.hp > 0) {
    target.hand.push(...drawCards(state, target, amount));
  }
  if (attackerId && target.character === 'El Gringo') {
    const attacker = playerOf(state, attackerId);
    if (attacker?.hand.length) {
      const rng = makeRng(state.rngState);
      const index = nextInt(rng, attacker.hand.length);
      state.rngState = rng.seed;
      const stolen = attacker.hand.splice(index, 1)[0];
      if (stolen) target.hand.push(stolen);
    }
  }
  if (target.hp <= 0) eliminate(state, targetIndex, attackerId);
}

export function cardCount(state: GameState): number {
  const deck = state.deck.length;
  const hands = state.players.reduce((sum, player) => sum + player.hand.length, 0);
  const table = state.players.reduce((sum, player) => sum + player.table.length, 0);
  const store = state.generalStoreCards.length;
  const kit = state.kitCarlsonCards.length;
  return deck + hands + table + state.discard.length + store + kit;
}

function cardConservation(state: GameState): boolean {
  return cardCount(state) === DECK_SIZE;
}

export function createGame(players: { id: PlayerId; name: string }[], seed?: number): GameState {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new Error(`A game needs ${MIN_PLAYERS}-${MAX_PLAYERS} players.`);
  }
  const rng = makeRng(seed);
  const roles = shuffle(rng, roleTable(players.length));
  const characters = shuffle(rng, [...CHARACTERS]);
  const deck = shuffle(rng, makeDeck());

  const state: GameState = {
    version: STATE_VERSION,
    phase: 'characterDraft',
    players: players.map((player, seat) => ({
      ...player,
      seat,
      connected: true,
      role: roles[seat],
      character: null,
      hp: 4,
      maxHp: 4,
      hand: [],
      table: [],
      isDead: false,
    })),
    turn: 1,
    turnIndex: stateIndexForRole(players.length, roles),
    rngState: rng.seed,
    deck,
    discard: [],
    characterOptions: Object.fromEntries(
      players.map((player, index) => [player.id, characters.slice(index * 2, index * 2 + 2)]),
    ),
    pendingAction: null,
    responseQueue: [],
    generalStoreCards: [],
    generalStoreIndex: 0,
    kitCarlsonCards: [],
    sidDiscardCount: 0,
    drawChoiceCards: [],
    drawChoiceReason: null,
    hasPlayedBang: false,
    turnPlayedCards: [],
    eventLog: [],
    winners: [],
  };
  return state;
}

function stateIndexForRole(count: number, roles: Role[]): number {
  void count;
  return roles.findIndex((role) => role === 'Sheriff');
}

export function legalMoves(state: GameState, playerId: PlayerId): LegalMoves {
  const player = playerOf(state, playerId);
  const empty: LegalMoves = {
    chooseCharacter: [],
    startTurn: false,
    chooseDraw: [],
    chooseDrawPlayerIds: [],
    chooseKit: [],
    chooseDrawCheck: [],
    playCards: [],
    targets: [],
    respond: [],
    discardCards: [],
    draftCards: [],
    useAbility: false,
    endTurn: false,
  };
  if (!player) return empty;

  if (state.phase === 'characterDraft') {
    return { ...empty, chooseCharacter: player.character ? [] : (state.characterOptions[playerId] ?? []) };
  }
  if (state.phase === 'generalStore') {
    return {
      ...empty,
      draftCards: state.players[state.generalStoreIndex]?.id === playerId
        ? state.generalStoreCards.map((card) => card.id)
        : [],
    };
  }
  if (state.phase === 'kitCarlson') {
    return { ...empty, chooseKit: state.turnIndex === state.players.findIndex((entry) => entry.id === playerId) ? state.kitCarlsonCards.map((card) => card.id) : [] };
  }
  if (state.phase === 'drawCheck') {
    return {
      ...empty,
      chooseDrawCheck: state.turnIndex === state.players.findIndex((entry) => entry.id === playerId)
        ? state.drawChoiceCards.map((card) => card.id)
        : [],
    };
  }
  if (state.phase === 'jesseJones') {
    if (state.turnIndex !== state.players.findIndex((entry) => entry.id === playerId)) return empty;
    const playerIds = state.players
      .filter((entry) => entry.id !== playerId && !entry.isDead && entry.hand.length > 0)
      .map((entry) => entry.id);
    return {
      ...empty,
      chooseDraw: ['deck', ...(playerIds.length ? ['player' as const] : []), ...(state.discard.length ? ['discard' as const] : [])],
      chooseDrawPlayerIds: playerIds,
    };
  }
  if (state.phase === 'draw') {
    return { ...empty, startTurn: state.turnIndex === state.players.findIndex((entry) => entry.id === playerId) };
  }
  if (state.phase === 'discard') {
    return { ...empty, discardCards: state.turnIndex === state.players.findIndex((entry) => entry.id === playerId) ? player.hand.map((card) => card.id) : [] };
  }
  if (state.phase === 'sidDiscard') {
    return { ...empty, discardCards: state.turnIndex === state.players.findIndex((entry) => entry.id === playerId) ? player.hand.map((card) => card.id) : [] };
  }
  if (state.phase === 'responding') {
    const pending = state.pendingAction;
    if (!pending || pending.targetId !== playerId) return empty;
    const canMiss = pending.type === 'bang' || pending.type === 'gatling';
    const canBang = pending.type === 'duel' || pending.type === 'indians';
    const options: LegalMoves['respond'] = ['takeHit'];
    if (canMiss) options.push('missed');
    if (canBang) options.push('bang');
    if (pending.type === 'bang' && (player.character === 'Jourdonnais' || player.table.some((card) => card.effect === 'barrel'))) options.push('barrel');
    if (player.character === 'Calamity Janet') {
      if (canMiss) options.push('bang');
      if (canBang) options.push('missed');
    }
    return { ...empty, respond: options };
  }
  if (state.phase === 'play') {
    if (state.turnIndex !== state.players.findIndex((entry) => entry.id === playerId)) return empty;
    const result: LegalMoves = {
      ...empty,
      playCards: [],
      targets: [],
      useAbility:
        player.character === 'Sid Ketchum'
        && player.hp < player.maxHp
        && player.hand.length >= 2,
      endTurn: true,
    };
    for (const card of player.hand) {
      if (card.effect === 'missed') continue;
      if (card.effect === 'bang' && state.hasPlayedBang && player.character !== 'Willy the Kid' && !player.table.some((entry) => entry.effect === 'weapon' && entry.name === 'Volcanic')) continue;
      if (card.effect === 'beer' && player.hp >= player.maxHp) continue;
      if (card.effect !== 'weapon' && ['mustang', 'scope', 'barrel', 'hideout'].includes(card.effect)) {
        const equipped = player.table.filter((entry) => entry.type === 'Equipment');
        if (equipped.length >= 2 || equipped.some((entry) => entry.effect === card.effect)) continue;
      }
      if (card.effect === 'dynamite' || card.effect === 'weapon' || card.effect === 'mustang' || card.effect === 'scope' || card.effect === 'barrel' || card.effect === 'hideout') {
        result.playCards.push(card.id);
      } else if (['jail', 'panic', 'catBalou', 'duel', 'bang'].includes(card.effect)) {
        result.playCards.push(card.id);
        const targets = state.players
          .filter((target) => !target.isDead && target.id !== playerId)
          .filter((target) => card.effect !== 'bang' || distance(state, playerId, target.id) <= weaponRange(player))
          .filter((target) => card.effect !== 'panic' || distance(state, playerId, target.id) <= 1)
          .filter((target) => card.effect !== 'jail' || target.role !== 'Sheriff')
          .filter((target) => card.effect !== 'jail' || !target.table.some((entry) => entry.effect === 'jail'))
          .filter((target) => card.effect !== 'catBalou' || (target.hand.length + target.table.length) > 0)
          .filter((target) => card.effect !== 'panic' || (target.hand.length + target.table.length) > 0)
          .map((target) => target.id);
        if (targets.length) {
          const hiddenCardCounts = card.effect === 'catBalou' || card.effect === 'panic'
            ? Object.fromEntries(
                state.players
                  .filter((target) => targets.includes(target.id))
                  .map((target) => [target.id, target.hand.length]),
              )
            : undefined;
          result.targets.push({
            cardId: card.id,
            playerIds: targets,
            hiddenCardCounts,
          });
        } else {
          result.playCards = result.playCards.filter((cardId) => cardId !== card.id);
        }
      } else {
        result.playCards.push(card.id);
      }
    }
    return result;
  }
  return empty;
}

function chooseCharacter(next: GameState, playerId: PlayerId, action: Action & { type: 'chooseCharacter' }): ApplyResult<GameState> {
  const player = playerOf(next, playerId);
  if (!player || player.character) return { ok: false, error: 'Character already chosen.' };
  const options = next.characterOptions[playerId] ?? [];
  if (!options.includes(action.character)) return { ok: false, error: 'That character is not available.' };
  player.character = action.character;
  const hpMod = characterHp(action.character);
  player.maxHp = 4 + hpMod + (player.role === 'Sheriff' ? 1 : 0);
  player.hp = player.maxHp;
  delete next.characterOptions[playerId];
  next.eventLog.push({ kind: 'character', turn: next.turn, playerId, character: action.character });
  if (next.players.every((entry) => entry.character)) {
    for (const entry of next.players) entry.hand = drawCards(next, entry, entry.hp);
    const sheriff = next.players.findIndex((entry) => entry.role === 'Sheriff');
    next.turnIndex = sheriff >= 0 ? sheriff : 0;
    next.phase = 'draw';
    next.eventLog.push({ kind: 'turnStart', turn: next.turn, playerId: next.players[next.turnIndex].id });
  }
  return { ok: true, state: next };
}

function startTurn(next: GameState, playerId: PlayerId): ApplyResult<GameState> {
  const index = next.turnIndex;
  if (next.phase !== 'draw' || next.players[index]?.id !== playerId) return { ok: false, error: 'Not your turn.' };
  const player = next.players[index];
  const dynamite = player.table.findIndex((card) => card.effect === 'dynamite');
  if (dynamite >= 0) {
    const drawn = player.character === 'Lucky Duke'
      ? drawCards(next, player, 2)
      : drawCards(next, player, 1);
    if (drawn.length === 2) {
      next.drawChoiceCards = drawn;
      next.drawChoiceReason = 'dynamite';
      next.phase = 'drawCheck';
      return { ok: true, state: next };
    }
    const chosen = drawn[0];
    if (chosen) {
      const exploded = chosen.suit === 'spades' && chosen.value >= 2 && chosen.value <= 9;
      next.eventLog.push({ kind: 'drawCheck', turn: next.turn, playerId, reason: 'dynamite', cardId: chosen.id, success: !exploded });
      next.discard.push(chosen);
      if (exploded) {
        next.discard.push(player.table[dynamite]);
        player.table.splice(dynamite, 1);
        damage(next, playerId, 3, null);
      } else {
        const card = player.table[dynamite];
        player.table.splice(dynamite, 1);
        next.players[nextLivingIndex(next, index)].table.push(card);
      }
      if (player.isDead) {
        next.turnIndex = nextLivingIndex(next, index);
        next.phase = 'draw';
        return { ok: true, state: next };
      }
    }
  }
  const jailIndex = player.table.findIndex((card) => card.effect === 'jail');
  if (jailIndex >= 0) {
    const drawn = player.character === 'Lucky Duke'
      ? drawCards(next, player, 2)
      : drawCards(next, player, 1);
    if (drawn.length === 2) {
      next.drawChoiceCards = drawn;
      next.drawChoiceReason = 'jail';
      next.phase = 'drawCheck';
      return { ok: true, state: next };
    }
    const chosen = drawn[0];
    if (chosen) {
      const escaped = chosen.suit === 'hearts';
      next.discard.push(chosen, player.table[jailIndex]);
      player.table.splice(jailIndex, 1);
      next.eventLog.push({ kind: 'drawCheck', turn: next.turn, playerId, reason: 'jail', cardId: chosen.id, success: escaped });
      if (!escaped) {
        next.turnIndex = nextLivingIndex(next, index);
        next.phase = 'draw';
        next.turn++;
        next.hasPlayedBang = false;
        return { ok: true, state: next };
      }
    }
  }

  if (player.character === 'Pedro Ramirez' && next.discard.length > 0) {
    const card = next.discard.pop();
    if (card) player.hand.push(card);
    player.hand.push(...drawCards(next, player, 1));
  } else if (player.character === 'Jesse Jones') {
    next.phase = 'jesseJones';
  } else if (player.character === 'Kit Carlson') {
    next.kitCarlsonCards = drawCards(next, player, 3);
    next.phase = 'kitCarlson';
  } else {
    let count = 2;
    const drawn = drawCards(next, player, count);
    if (player.character === 'Black Jack' && drawn[1] && ['hearts', 'diamonds'].includes(drawn[1].suit)) {
      player.hand.push(...drawn, ...drawCards(next, player, 1));
    } else {
      player.hand.push(...drawn);
    }
  }
  if (next.phase === 'draw') next.phase = 'play';
  next.eventLog.push({ kind: 'turnStart', turn: next.turn, playerId });
  return { ok: true, state: next };
}

function playCard(next: GameState, playerId: PlayerId, action: Action & { type: 'playCard' }): ApplyResult<GameState> {
  if (next.phase !== 'play') return { ok: false, error: 'You cannot play cards now.' };
  if (next.players[next.turnIndex]?.id !== playerId) return { ok: false, error: 'It is not your turn.' };
  const player = playerOf(next, playerId)!;
  const cardIndex = player.hand.findIndex((card) => card.id === action.cardId);
  if (cardIndex < 0) return { ok: false, error: 'That card is not in your hand.' };
  const card = player.hand[cardIndex];

  if (card.effect === 'bang' && next.hasPlayedBang && player.character !== 'Willy the Kid' && !player.table.some((entry) => entry.effect === 'weapon' && entry.name === 'Volcanic')) {
    return { ok: false, error: 'You can only play one Bang! card this turn.' };
  }
  if (card.effect === 'missed') return { ok: false, error: 'Missed! can only be used as a response.' };

  if (card.effect === 'weapon' || card.effect === 'mustang' || card.effect === 'scope' || card.effect === 'barrel' || card.effect === 'hideout') {
    player.hand.splice(cardIndex, 1);
    if (card.effect === 'weapon') {
      const old = player.table.findIndex((entry) => entry.effect === 'weapon');
      if (old >= 0) next.discard.push(player.table.splice(old, 1)[0]);
    } else if (action.replacedCardId) {
      const old = player.table.findIndex((entry) => entry.id === action.replacedCardId);
      if (old >= 0) next.discard.push(player.table.splice(old, 1)[0]);
    } else if (player.table.filter((entry) => entry.type === 'Equipment').length >= 2) {
      return { ok: false, error: 'Choose equipment to replace.' };
    }
    player.table.push(card);
  } else if (card.effect === 'jail') {
    if (!action.targetId) return { ok: false, error: 'Choose a player to jail.' };
    const target = playerOf(next, action.targetId);
    if (!target || target.isDead || target.role === 'Sheriff' || target.id === playerId) return { ok: false, error: 'That player cannot be jailed.' };
    if (target.table.some((entry) => entry.effect === 'jail')) return { ok: false, error: 'That player is already jailed.' };
    player.hand.splice(cardIndex, 1);
    target.table.push(card);
  } else if (card.effect === 'dynamite') {
    if (player.table.some((entry) => entry.effect === 'dynamite')) return { ok: false, error: 'You already have Dynamite.' };
    player.hand.splice(cardIndex, 1);
    player.table.push(card);
  } else if (card.effect === 'beer') {
    if (player.hp >= player.maxHp) return { ok: false, error: 'Your health is full.' };
    player.hand.splice(cardIndex, 1);
    next.discard.push(card);
    player.hp = Math.min(player.maxHp, player.hp + 1);
  } else if (card.effect === 'stagecoach' || card.effect === 'wellsFargo') {
    player.hand.splice(cardIndex, 1);
    next.discard.push(card);
    player.hand.push(...drawCards(next, player, card.effect === 'stagecoach' ? 2 : 3));
  } else if (card.effect === 'saloon') {
    player.hand.splice(cardIndex, 1);
    next.discard.push(card);
    for (const living of activePlayers(next)) living.hp = Math.min(living.maxHp, living.hp + 1);
  } else if (card.effect === 'generalStore') {
    player.hand.splice(cardIndex, 1);
    next.discard.push(card);
    next.generalStoreCards = drawCards(next, player, activePlayers(next).length);
    next.generalStoreIndex = next.turnIndex;
    while (next.players[next.generalStoreIndex].isDead) {
      next.generalStoreIndex = nextLivingIndex(next, next.generalStoreIndex);
    }
    next.phase = 'generalStore';
  } else if (card.effect === 'bang') {
    if (!action.targetId) return { ok: false, error: 'Choose a target.' };
    const target = playerOf(next, action.targetId);
    if (!target || target.isDead || target.id === playerId) return { ok: false, error: 'Choose a living opponent.' };
    if (distance(next, playerId, target.id) > weaponRange(player)) return { ok: false, error: `Out of range: distance ${distance(next, playerId, target.id)}, range ${weaponRange(player)}.` };
    player.hand.splice(cardIndex, 1);
    next.discard.push(card);
    next.hasPlayedBang = true;
    next.pendingAction = {
      type: 'bang',
      sourceId: playerId,
      targetId: target.id,
      cardId: card.id,
      missedPlayed: 0,
      barrelChecked: false,
    };
    next.phase = 'responding';
  } else if (card.effect === 'gatling') {
    player.hand.splice(cardIndex, 1);
    next.discard.push(card);
    const targets = activePlayers(next).filter((entry) => entry.id !== playerId);
    if (targets.length === 0) {
      next.pendingAction = null;
      next.responseQueue = [];
      next.phase = 'play';
    } else {
      next.responseQueue = targets.map((target) => ({
        type: 'gatling',
        sourceId: playerId,
        targetId: target.id,
        cardId: card.id,
      }));
      next.pendingAction = next.responseQueue.shift() ?? null;
      next.phase = 'responding';
    }
  } else if (card.effect === 'indians') {
    player.hand.splice(cardIndex, 1);
    next.discard.push(card);
    const targets = activePlayers(next).filter((entry) => entry.id !== playerId);
    if (targets.length === 0) {
      next.pendingAction = null;
      next.responseQueue = [];
      next.phase = 'play';
    } else {
    next.responseQueue = targets.map((target) => ({
      type: 'indians',
      sourceId: playerId,
      targetId: target.id,
      cardId: card.id,
    }));
    next.pendingAction = next.responseQueue.shift() ?? null;
      next.phase = 'responding';
    }
  } else if (card.effect === 'duel') {
    if (!action.targetId) return { ok: false, error: 'Choose a duel opponent.' };
    const target = playerOf(next, action.targetId);
    if (!target || target.isDead || target.id === playerId) return { ok: false, error: 'Choose a living opponent.' };
    player.hand.splice(cardIndex, 1);
    next.discard.push(card);
    next.pendingAction = { type: 'duel', sourceId: playerId, targetId: target.id, cardId: card.id };
    next.phase = 'responding';
  } else if (card.effect === 'catBalou' || card.effect === 'panic') {
    if (!action.targetId) return { ok: false, error: 'Choose a target.' };
    const target = playerOf(next, action.targetId);
    if (!target || target.isDead || target.id === playerId) return { ok: false, error: 'Choose a living opponent.' };
    if (card.effect === 'panic' && distance(next, playerId, target.id) > 1) return { ok: false, error: 'Panic! is limited to distance 1.' };
    if (card.effect === 'catBalou') {
      if (!action.replacedCardId && target.hand.length === 0 && target.table.length === 0) {
        return { ok: false, error: 'The target has no card to discard.' };
      }
      const cardLocation = action.replacedCardId
        ? target.hand.findIndex((entry) => entry.id === action.replacedCardId)
        : -1;
      if (cardLocation >= 0) {
        next.discard.push(target.hand.splice(cardLocation, 1)[0]);
      } else {
        const tableLocation = action.replacedCardId
          ? target.table.findIndex((entry) => entry.id === action.replacedCardId)
          : -1;
        if (tableLocation >= 0) {
          next.discard.push(target.table.splice(tableLocation, 1)[0]);
        } else if (target.hand.length > 0) {
          const rng = makeRng(next.rngState);
          const index = nextInt(rng, target.hand.length);
          next.rngState = rng.seed;
          next.discard.push(target.hand.splice(index, 1)[0]);
        } else if (target.table.length > 0) {
          const rng = makeRng(next.rngState);
          const index = nextInt(rng, target.table.length);
          next.rngState = rng.seed;
          next.discard.push(target.table.splice(index, 1)[0]);
        } else {
          return { ok: false, error: 'The target has no card to discard.' };
        }
      }
    } else {
      if (!action.replacedCardId) {
        const source = target.hand[0] ?? target.table[0];
        if (!source) return { ok: false, error: 'The target has no card to take.' };
        if (target.hand[0]) player.hand.push(target.hand.shift()!);
        else player.hand.push(target.table.shift()!);
      } else {
        const cardLocation = target.hand.findIndex((entry) => entry.id === action.replacedCardId);
        if (cardLocation >= 0) player.hand.push(target.hand.splice(cardLocation, 1)[0]);
        else {
          const tableLocation = target.table.findIndex((entry) => entry.id === action.replacedCardId);
          if (tableLocation < 0) return { ok: false, error: 'That card is not held by the target.' };
          player.hand.push(target.table.splice(tableLocation, 1)[0]);
        }
      }
    }
    player.hand.splice(cardIndex, 1);
    next.discard.push(card);
  }
  next.eventLog.push({ kind: 'play', turn: next.turn, playerId, card: card.name, targetId: action.targetId });
  if (player.character === 'Suzy Lafayette' && player.hand.length === 0) {
    player.hand.push(...drawCards(next, player, 1));
  }
  if (!cardConservation(next)) return { ok: false, error: `Card conservation failed (count ${cardCount(next)}).` };
  return { ok: true, state: next };
}

function respond(next: GameState, playerId: PlayerId, action: Action & { type: 'respond' }): ApplyResult<GameState> {
  if (next.phase !== 'responding' || !next.pendingAction) return { ok: false, error: 'Nothing is waiting for a response.' };
  const pending = next.pendingAction;
  if (pending.targetId !== playerId) return { ok: false, error: 'It is not your response.' };
  const target = playerOf(next, playerId)!;

  if (action.response === 'barrel' && pending.type === 'bang') {
    const rng = makeRng(next.rngState);
    shuffleDiscard(next);
    const drawn = next.deck.shift();
    if (!drawn) return { ok: false, error: 'No card can be drawn for a Barrel check.' };
    next.rngState = rng.seed;
    const success = drawn.suit === 'hearts';
    next.discard.push(drawn);
    pending.barrelChecked = true;
    next.eventLog.push({ kind: 'drawCheck', turn: next.turn, playerId, reason: 'dynamite', cardId: drawn.id, success });
    if (success) {
      next.pendingAction = null;
      next.phase = 'play';
      return { ok: true, state: next };
    }
  }

  if (action.response === 'missed' || action.response === 'bang') {
    if (action.response !== 'missed' && action.response !== 'bang') return { ok: false, error: 'Unknown response.' };
    if (action.response === 'bang' && pending.type !== 'duel' && pending.type !== 'indians' && target.character !== 'Calamity Janet') {
      return { ok: false, error: 'A Bang! cannot cancel this attack.' };
    }
    if (action.response === 'missed' && pending.type !== 'bang' && pending.type !== 'gatling' && target.character !== 'Calamity Janet') {
      return { ok: false, error: 'Missed! cannot cancel this attack.' };
    }
    if (action.cardId) {
      const card = cardById(target, action.cardId);
      if (!card) return { ok: false, error: 'That response card is not in your hand.' };
      if (action.response === 'missed' && card.effect !== 'missed' && !(target.character === 'Calamity Janet' && card.effect === 'bang')) {
        return { ok: false, error: 'You must respond with Missed!.' };
      }
      if (action.response === 'bang' && card.effect !== 'bang' && !(target.character === 'Calamity Janet' && card.effect === 'missed')) {
        return { ok: false, error: 'You must respond with Bang!.' };
      }
      target.hand = target.hand.filter((entry) => entry.id !== action.cardId);
      next.discard.push(card);
    } else {
      return { ok: false, error: 'Choose a response card.' };
    }

    if (pending.type === 'duel') {
      const other = pending.sourceId;
      next.pendingAction = { type: 'duel', sourceId: pending.targetId, targetId: other, cardId: pending.cardId };
      return { ok: true, state: next };
    }
    const attacker = playerOf(next, pending.sourceId);
    if (pending.type === 'bang' && attacker?.character === 'Slab the Killer') {
      pending.missedPlayed++;
      if (pending.missedPlayed < 2) {
        return { ok: true, state: next };
      }
    }
    next.pendingAction = null;
  } else {
    damage(next, playerId, pending.type === 'bang' || pending.type === 'duel' || pending.type === 'gatling' || pending.type === 'indians' ? 1 : 0, pending.sourceId);
  }

  if (next.winners.length > 0) {
    next.pendingAction = null;
    next.responseQueue = [];
  } else {
  if (next.pendingAction && pending.type === 'bang') {
    next.pendingAction = null;
  }
  if (next.responseQueue.length > 0) {
    next.pendingAction = next.responseQueue.shift() ?? null;
  } else {
    next.phase = 'play';
  }
  if (!next.pendingAction) next.phase = 'play';
  }
  if (!cardConservation(next)) return { ok: false, error: `Card conservation failed (count ${cardCount(next)}).` };
  return { ok: true, state: next };
}

export function applyAction(state: GameState, playerId: PlayerId, action: Action): ApplyResult<GameState> {
  if (state.phase === 'finished') return { ok: false, error: 'The match is over.' };
  if (!playerOf(state, playerId)) return { ok: false, error: 'You are not in this game.' };
  const next = clone(state);
  endCheck(next);
  if (next.phase === 'finished') return { ok: true, state: next };

  switch (action.type) {
    case 'chooseCharacter':
      if (next.phase !== 'characterDraft') return { ok: false, error: 'Character drafting is over.' };
      return chooseCharacter(next, playerId, action);
    case 'startTurn':
      return startTurn(next, playerId);
    case 'chooseDraw': {
      if (next.phase !== 'jesseJones') return { ok: false, error: 'You cannot choose a draw source now.' };
      if (next.players[next.turnIndex]?.id !== playerId) return { ok: false, error: 'It is not your turn.' };
      const player = playerOf(next, playerId)!;
      if (action.source === 'discard') {
        if (!next.discard.length) return { ok: false, error: 'There is no discard to draw.' };
        player.hand.push(next.discard.pop()!);
      } else if (action.source === 'player') {
        const target = action.targetId ? playerOf(next, action.targetId) : undefined;
        if (!target || target.id === playerId || !target.hand.length) return { ok: false, error: 'Choose a player with cards.' };
        const rng = makeRng(next.rngState);
        const index = nextInt(rng, target.hand.length);
        next.rngState = rng.seed;
        player.hand.push(target.hand.splice(index, 1)[0]);
      } else {
        player.hand.push(...drawCards(next, player, 1));
      }
      player.hand.push(...drawCards(next, player, 1));
      next.phase = 'play';
      return { ok: true, state: next };
    }
    case 'chooseKit': {
      if (next.phase !== 'kitCarlson') return { ok: false, error: 'You cannot choose a Kit Carlson card now.' };
      if (next.players[next.turnIndex]?.id !== playerId) return { ok: false, error: 'It is not your turn.' };
      const index = next.kitCarlsonCards.findIndex((card) => card.id === action.cardId);
      if (index < 0) return { ok: false, error: 'That card is not among the three drawn cards.' };
      next.discard.push(next.kitCarlsonCards.splice(index, 1)[0]);
      playerOf(next, playerId)!.hand.push(...next.kitCarlsonCards);
      next.kitCarlsonCards = [];
      next.phase = 'play';
      return { ok: true, state: next };
    }
    case 'chooseDrawCheck': {
      if (next.phase !== 'drawCheck') return { ok: false, error: 'No draw check is waiting.' };
      if (next.players[next.turnIndex]?.id !== playerId) return { ok: false, error: 'It is not your turn.' };
      const index = next.drawChoiceCards.findIndex((card) => card.id === action.cardId);
      if (index < 0) return { ok: false, error: 'That card is not in the draw check.' };
      const chosen = next.drawChoiceCards[index];
      const rejected = next.drawChoiceCards.filter((card) => card.id !== chosen.id);
      next.discard.push(chosen, ...rejected);
      next.drawChoiceCards = [];
      const reason = next.drawChoiceReason;
      next.drawChoiceReason = null;
      if (reason === 'dynamite') {
        const exploded = chosen.suit === 'spades' && chosen.value >= 2 && chosen.value <= 9;
        const player = next.players[next.turnIndex];
        const dynamiteIndex = player.table.findIndex((card) => card.effect === 'dynamite');
        next.eventLog.push({ kind: 'drawCheck', turn: next.turn, playerId, reason: 'dynamite', cardId: chosen.id, success: !exploded });
        if (exploded) {
          if (dynamiteIndex >= 0) {
            next.discard.push(player.table[dynamiteIndex]);
            player.table.splice(dynamiteIndex, 1);
          }
          damage(next, playerId, 3, null);
        } else if (dynamiteIndex >= 0) {
          const card = player.table[dynamiteIndex];
          player.table.splice(dynamiteIndex, 1);
          next.players[nextLivingIndex(next, next.turnIndex)].table.push(card);
        }
      } else if (reason === 'jail') {
        const escaped = chosen.suit === 'hearts';
        const player = next.players[next.turnIndex];
        const jailIndex = player.table.findIndex((card) => card.effect === 'jail');
        if (jailIndex >= 0) {
          next.discard.push(player.table[jailIndex]);
          player.table.splice(jailIndex, 1);
        }
        next.eventLog.push({ kind: 'drawCheck', turn: next.turn, playerId, reason: 'jail', cardId: chosen.id, success: escaped });
        if (!escaped) {
          next.turnIndex = nextLivingIndex(next, next.turnIndex);
          next.turn++;
          next.phase = 'draw';
          next.hasPlayedBang = false;
          return { ok: true, state: next };
        }
      }
      if (playerOf(next, playerId)?.isDead) {
        next.turnIndex = nextLivingIndex(next, next.turnIndex);
        next.phase = 'draw';
        return { ok: true, state: next };
      }
      next.phase = 'play';
      return { ok: true, state: next };
    }
    case 'playCard':
      return playCard(next, playerId, action);
    case 'respond':
      return respond(next, playerId, action);
    case 'discardCard': {
      if (next.phase !== 'discard' && next.phase !== 'sidDiscard') return { ok: false, error: 'You do not need to discard.' };
      if (next.players[next.turnIndex]?.id !== playerId) return { ok: false, error: 'It is not your turn.' };
      const player = playerOf(next, playerId)!;
      if (!discardCard(next, player, action.cardId)) return { ok: false, error: 'That card is not in your hand.' };
      if (player.character === 'Suzy Lafayette' && player.hand.length === 0) {
        player.hand.push(...drawCards(next, player, 1));
        if (next.phase === 'sidDiscard') return { ok: true, state: next };
      }
      if (next.phase === 'sidDiscard') {
        next.sidDiscardCount++;
        if (next.sidDiscardCount >= 2) {
          player.hp = Math.min(player.maxHp, player.hp + 1);
          next.phase = 'play';
          next.sidDiscardCount = 0;
        }
        return { ok: true, state: next };
      }
      if (player.hand.length <= player.hp) next.phase = 'play';
      return { ok: true, state: next };
    }
    case 'draftCard': {
      if (next.phase !== 'generalStore') return { ok: false, error: 'The General Store is closed.' };
      if (next.players[next.generalStoreIndex]?.id !== playerId) return { ok: false, error: 'It is not your turn to choose.' };
      const index = next.generalStoreCards.findIndex((card) => card.id === action.cardId);
      if (index < 0) return { ok: false, error: 'That General Store card is not available.' };
      playerOf(next, playerId)!.hand.push(next.generalStoreCards.splice(index, 1)[0]);
      if (next.generalStoreCards.length === 0) {
        next.generalStoreIndex = 0;
        next.phase = 'play';
      } else {
        do {
          next.generalStoreIndex = nextLivingIndex(next, next.generalStoreIndex);
        } while (next.players[next.generalStoreIndex].isDead);
      }
      return { ok: true, state: next };
    }
    case 'useAbility': {
      const player = playerOf(next, playerId);
      if (!player || next.players[next.turnIndex]?.id !== playerId) return { ok: false, error: 'It is not your turn.' };
      if (player.character !== 'Sid Ketchum') return { ok: false, error: 'Your character has no active ability.' };
      if (player.hp >= player.maxHp) return { ok: false, error: 'Your health is full.' };
      if (player.hand.length < 2) return { ok: false, error: 'You need two cards.' };
      next.sidDiscardCount = 0;
      next.phase = 'sidDiscard';
      return { ok: true, state: next };
    }
    case 'endTurn': {
      if (next.phase !== 'play') return { ok: false, error: 'You cannot end this turn yet.' };
      if (next.players[next.turnIndex]?.id !== playerId) return { ok: false, error: 'It is not your turn.' };
      const player = next.players[next.turnIndex];
      if (player.hand.length > player.hp) {
        next.phase = 'discard';
        return { ok: true, state: next };
      }
      next.turnIndex = nextLivingIndex(next, next.turnIndex);
      next.turn++;
      next.phase = 'draw';
      next.hasPlayedBang = false;
      next.turnPlayedCards = [];
      next.eventLog.push({ kind: 'turnStart', turn: next.turn, playerId: next.players[next.turnIndex].id });
      return { ok: true, state: next };
    }
    default:
      return { ok: false, error: 'Unknown action.' };
  }
}
