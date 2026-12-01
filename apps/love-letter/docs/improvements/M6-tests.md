# M6: Tests

Goal: tests that catch rule and privacy regressions before players do. Status
is tracked in [IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

Keep every test deterministic: fixed seeds and hand-built states, no
`Math.random`.

---

## LL-28: Property test: `legalMoves` matches `applyAction`

**P1 · Size M · Depends on: LL-04**

**Problem.** No test checks the rule that `applyAction` accepts exactly the
actions `legalMoves` lists. This is how LL-04 went unnoticed.

**Fix.** In `shared/__tests__/legal.test.ts`:
1. For many seeded bot games, build every possible action at each step: draw,
   nextRound, and every combination of card × (no target, each player) ×
   (no guess, each card).
2. Check that `applyAction(...).ok === isListed(action, legalMoves(...))` for
   each acting player.
3. Use a fixed seed list so failures can be reproduced.

**Done when**
- [x] The test fails if LL-04 is undone, and passes on `main`.

**Result.** `shared/__tests__/legal.test.ts` tries every card × target × guess combination (70–120 candidates per player per state) for every player on seeded games at 2, 3 and 4 players, over 300 checks in all.

---

## LL-29: Test the missing rule cases

**P1 · Size M · Depends on: LL-05**

**Problem.** These rules have no direct test:
- Baron tie: nobody is eliminated, and both players learn each other's card.
- Baron where the player who played it loses.
- Prince on a player holding the Princess eliminates them.
- Prince played on yourself while holding the Princess eliminates you.
- Countess with Prince: only the Countess may be played.
- Every opponent protected: Guard, Priest, Baron and King have no effect;
  Prince must target yourself.
- Prince on the last turn draws the face-down card, at 2, 3 and 4 players
  (after LL-05).
- An eliminated player's turn is skipped.
- A match ends when tokens reach the target, at 2, 3 and 4 players.
- The round winner starts the next round; co-winners use the lowest seat.

**Fix.** One test per case in `shared/__tests__/rules.test.ts`, each built from
the existing `prepare()` helper.

**Done when**
- [x] Each item above has a test.
- [x] [LOVE_LETTER_RULES_SPEC.md](../LOVE_LETTER_RULES_SPEC.md) links each rule
      to its test.

**Result.** Every listed case has a test; `LOVE_LETTER_RULES_SPEC.md` links each rule to its test.

---

## LL-30: Socket test: a third player never sees private reveals

**P1 · Size S · Depends on: none**

**Problem.** The multiplayer test checks one payload for deck and RNG fields.
It does not check that, in a 3-player game, a Priest or Baron reveal between
two players never reaches the third player's socket.

**Evidence.** [multiplayer.test.ts](../../server/__tests__/multiplayer.test.ts#L157).

**Fix.**
1. Start a 3-player room.
2. Build a state where seat 1 plays Priest on seat 2.
3. Check that seat 3's every `sync` payload has no `sightings` entry, and no
   copy of seat 2's card outside the public piles.
4. Do the same for a Baron tie.

**Done when**
- [x] Both checks pass, and fail if `viewFor` leaks sightings.

**Result.** Priest and Baron privacy are tested with three real sockets in `multiplayer.test.ts`. The check looks for a card in a value position, because `legal.guesses` legitimately names every card.

---

## LL-31: Test that the save check rejects each broken invariant

**P2 · Size M · Depends on: LL-07**

**Problem.** The persistence test checks only bad JSON and a missing card.

**Fix.** Starting from a valid saved room, break exactly one thing per case and
check `enablePersistence` throws `invalid structure`:
- a duplicate card, or a card beyond its count;
- an eliminated player with a card in hand;
- the current player eliminated;
- a winner below the token target;
- a sighting of an unknown player;
- a discard mismatch (after LL-07);
- an unknown version (after LL-06).

**Done when**
- [x] One test per case, all in `server/__tests__/persistence.test.ts`.

**Result.** Eleven broken-save cases plus a version 0 migration test in `persistence.test.ts`.

---

## LL-32: Interface tests for legal-move rendering

**P2 · Size M · Depends on: LL-08**

**Problem.** The only interface test is for translations. Nothing checks that
the interface enables only legal moves.

**Fix.** Render `Game` with fixed views (`renderToStaticMarkup`, or Testing
Library with jsdom, matching the other games), and check that:
- only cards in `legal.cards` are enabled, and the Countess pair enables only
  the Countess;
- the deck is clickable only when `legal.draw` is true;
- **Start next round** appears only when `legal.nextRound` is true, including
  after the dialog closes (LL-02);
- the target dialog lists exactly `legal.targets` for the selected card.

**Done when**
- [x] These tests are in `src/__tests__/`, and the vitest config includes
      them.

**Result.** Uses `renderToStaticMarkup`, the repo's convention (no jsdom). The target dialog's content is a separate `TargetForm` so it can be rendered without a portal.
