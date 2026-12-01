# M2: Persistence

Goal: saved games can be upgraded safely before any change to the saved
state shape. Status is tracked in [IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

---

## LL-06: Add a state version and migration hook

**P1 · Size M · Depends on: none**

**Problem.** `GameState` has no version number, and the room definition has no
`migrate` hook. The unified server stops on an invalid save rather than
loading it. LL-18 and LL-19 add fields to the state, so without a migration,
deploying either one would stop the whole site until the save file is deleted.

**Evidence.**
- [types.ts](../../shared/types.ts) has no `version` field.
- [rooms.ts](../../server/rooms.ts) does not set `migrate` in the game
  definition. The shared store already supports it (see the Catan
  `migrateRoomData`).

**Fix.**
1. Add `version: 1` to `GameState`. `createGame` sets the current version.
2. Add a `migrate(saved)` in `server/rooms.ts` that walks the saved rooms and
   upgrades each state step by step. Version 0 (no field) becomes version 1 by
   adding `version: 1`. Upgrades must be explicit; the check must never
   silently repair data.
3. `isGameState` requires `version === CURRENT_VERSION`.
4. Document the rule "bump the version and add a migration step for every
   state shape change" in `.github/instructions/love-letter.instructions.md`.

**Done when**
- [x] A save written before this change loads and plays on.
- [x] A save with an unknown future version is rejected with a clear error.
- [x] A persistence test covers the version 0 to version 1 upgrade.

**Result.** `STATE_VERSION` is now 2. `server/migrate.ts` upgrades 0 → 1 → 2, and the rule "bump the version and add a step for every shape change" is in `.github/instructions/love-letter.instructions.md`.

---

## LL-07: Close gaps in the saved-state check

**P2 · Size S · Depends on: LL-06**

**Problem.** The save check is strict but misses a few cross-checks, so some
impossible states would still load.

**Evidence.** In [rooms.ts](../../server/rooms.ts):
- Each player's `discards` is never compared with the shared `discard` pile.
- Match `winners` are checked with `some` instead of `every`
  ([rooms.ts](../../server/rooms.ts#L209)).
- A face-down `setAside` card is accepted for any player count. After LL-05
  this is correct, but before LL-05 a 3–4 player save should not have one.
- The current player can be saved as protected, which normal play never
  produces.

**Fix.**
1. The combined player discards must contain exactly the same cards as
   `discard`, in any order.
2. Every ID in `winners` must have `tokens >= tokensToWin(n)`.
3. The current player must not be `protected`.
4. After LL-05, `setAside` may be `null` only for saves from before the
   migration, and only if the version says so.

**Done when**
- [x] Each new check has a test that rejects a save breaking it (see LL-31).
- [x] Every state the simulator produces still passes `isGameState`. Assert
      this inside `scripts/simulate.ts`.

**Result.** Items 1–3 are done. Item 4 changed: a 3–4 player save from before LL-05 legitimately has no face-down card, so `setAside: null` is still accepted. The check also confirms the face-up pile is empty or exactly three cards in a 2-player game.
