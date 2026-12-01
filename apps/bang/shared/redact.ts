import { distance, legalMoves } from './rules';
import type { Card, GameState, LegalMoves, PlayerId, Role, CharacterName } from './types';

export type PublicPlayer = {
  id: PlayerId;
  name: string;
  seat: number;
  connected: boolean;
  role: Role | null;
  character: CharacterName | null;
  hp: number;
  maxHp: number;
  handCount: number;
  table: GameState['players'][number]['table'];
  isDead: boolean;
};

export type PlayerView = {
  phase: GameState['phase'];
  turn: number;
  turnIndex: number;
  deckCount: number;
  discardCount: number;
  topDiscard: Card | null;
  players: PublicPlayer[];
  you: { id: PlayerId; hand: GameState['players'][number]['hand'] } | null;
  pendingAction: GameState['pendingAction'];
  generalStoreCards: Card[];
  kitCarlsonCards: Card[];
  drawChoiceCards: Card[];
  eventLog: GameState['eventLog'];
  winners: PlayerId[];
  legal: LegalMoves;
  distances: Record<PlayerId, number>;
};


export function viewFor(state: GameState, viewerId: PlayerId | null): PlayerView {
  const me = viewerId ? state.players.find((player) => player.id === viewerId) : undefined;
  return {
    phase: state.phase,
    turn: state.turn,
    turnIndex: state.turnIndex,
    deckCount: state.deck.length,
    discardCount: state.discard.length,
    topDiscard: state.discard.at(-1) ?? null,
    players: state.players.map((player) => ({
      id: player.id,
      name: player.name,
      seat: player.seat,
      connected: player.connected,
      role: viewerId === player.id || player.isDead || player.role === 'Sheriff' ? player.role : null,
      character: player.character,
      hp: player.hp,
      maxHp: player.maxHp,
      handCount: player.hand.length,
      table: player.table,
      isDead: player.isDead,
    })),
    you: me ? { id: me.id, hand: me.hand } : null,
    pendingAction: state.pendingAction ? {
      ...state.pendingAction,
      sourceId: state.pendingAction.sourceId,
      targetId: state.pendingAction.targetId,
    } : null,
    generalStoreCards: state.phase === 'generalStore' ? state.generalStoreCards : [],
    kitCarlsonCards: me && state.turnIndex === state.players.findIndex((player) => player.id === me.id) && state.phase === 'kitCarlson'
      ? state.kitCarlsonCards
      : [],
    drawChoiceCards: me && state.turnIndex === state.players.findIndex((player) => player.id === me.id) && state.phase === 'drawCheck'
      ? state.drawChoiceCards
      : [],
    eventLog: state.eventLog,
    winners: state.winners,
    legal: viewerId ? legalMoves(state, viewerId) : {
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
    },
    distances: Object.fromEntries(
      state.players
        .filter((player) => !player.isDead)
        .map((player) => [player.id, me ? distance(state, me.id, player.id) : 999]),
    ),
  };
}
