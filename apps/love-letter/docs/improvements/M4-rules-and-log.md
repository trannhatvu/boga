# M4: Rules and log

Goal: the public log is complete, and 2-player setup matches the published
game. Status is tracked in [IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

Every item that changes the `GameState` shape needs LL-06 first: bump the
version and add a migration step.

---

## LL-18: Log forced discards, eliminated cards and round starts

**P1 · Size M · Depends on: LL-06**

**Problem.** These are public at the table, but the log does not record them:
- the card a Prince forced the target to discard;
- the card an eliminated player revealed;
- the start of each round, and who starts it.

**Evidence.** In [types.ts](../../shared/types.ts#L31), a play event has
`card`, `targetId`, `guess`, `protected` and `eliminated`, but no field for a
forced discard or a revealed card.

**Fix.**
1. Add `forcedDiscard?: Card` to play events.
2. Add `revealed?: Record<PlayerId, Card>` for eliminated players' cards.
3. Add a `{ kind: 'roundStart', round, starterId }` event.
4. Bump the state version and migrate saved events. Old events simply lack the
   new fields.
5. Update the log text in both languages, for example "Bao discarded Countess."
   and "Ann is eliminated holding Princess."
6. Extend the save check (`isEvent`) for the new fields.

**Done when**
- [x] The log can rebuild every public discard without the table.
- [x] Socket tests show no private card ever appears in these fields. Prince
      and elimination cards are public; Baron cards remain private unless
      someone is eliminated.

**Result.** New fields: `forcedDiscard`, `revealed`, `roundStart` events and `finals` on round ends. Only public information is stored; a socket test checks Priest and Baron notes stay private.

---

## LL-19: 2-player games: remove three cards face up

**P2 · Size M · Depends on: LL-05, LL-06**

**Problem.** In the published 2-player game, after one card is set aside face
down, three more are removed face up so both players can see them. This
implementation skips that step, which removes public information.

**Fix.**
1. Add `faceUpRemoved: Card[]`, which is public and empty for 3–4 players.
2. For 2 players, the deck after dealing becomes 10 cards.
3. Show the three cards on the table and in the rules dialog.
4. The card-count check includes `faceUpRemoved`.
5. Bump the version and migrate existing saves with an empty `faceUpRemoved`.

**Done when**
- [x] 2-player rounds show three face-up removed cards, and all 16 cards are
      still accounted for.
- [x] The rules spec, README and Vietnamese guide describe the 2-player setup.

**Result.** `faceUpRemoved` (public) with three cards in 2-player games, shown on the table and in the help text. Saves are migrated with an empty pile.

---

## LL-20: Results: real win reason and tie-break totals

**P2 · Size S · Depends on: LL-18**

**Problem.**
- The results dialog decides "last player standing" by counting survivors
  instead of reading the `reason` on the `roundEnd` event.
- It does not show the discard totals used to break ties.

**Evidence.** [Dialogs.tsx](../../src/ui/Dialogs.tsx#L159).

**Fix.**
1. Read the reason from the latest `roundEnd` event.
2. For a round decided by cards, list each survivor's final card and their
   discard total, and mark which comparison decided the winner.

**Done when**
- [x] A tie broken by discard totals shows both totals.

**Result.** The reason comes from the round-end event, and the results list each survivor's final card and discard total.

---

## LL-21: Remove unreachable protection branches

**P3 · Size S · Depends on: LL-04**

**Problem.** Protected players are never valid targets, so the
`targetWasProtected` branches can never run, and play events always have
`protected: false`.

**Evidence.** [rules.ts](../../shared/rules.ts#L295) and the matching branches
below it.

**Fix.** Remove the branches and the event field, or keep `protected` only if
LL-09 needs "no valid target, no effect" text. Make the matching log and test
changes.

**Done when**
- [x] There is no unreachable code in `applyPlay`, and the log still explains a
      play with no effect.

**Result.** The unreachable branches and the `protected` event field were replaced by `noEffect`, set when a card needed a target but none was legal.

---

## LL-22: Don't reveal the survivor's hand after an elimination win

**P3 · Size S · Depends on: none**

**Problem.** `revealedHands` includes the last surviving player's card after a
win by elimination. The tabletop game only reveals hands when the deck runs
out.

**Evidence.** [redact.ts](../../shared/redact.ts#L64).

**Fix.** Only fill `revealedHands` when the round ended because the cards ran
out.

**Done when**
- [x] A redaction test covers both kinds of round end.

**Result.** `revealedHands` is built from the round-end event, so an elimination win reveals nothing.
