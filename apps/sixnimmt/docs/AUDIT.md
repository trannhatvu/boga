# Sixnimmt audit

**Audit date:** 2026-12-01
**Scope:** `apps/sixnimmt/`, plus the shared Boga server, client, theme/UI, and
deployment commands used by the app.
**Reference commit:** `4d8fa3e`

## Method

- Read the rules engine, redaction, server room definition, persistence
  validator, client, replay logic, tests, and README.
- Ran the existing 34-test focused suite before implementation.
- Ran fixed-seed 2-player and 10-player simulations.
- Ran the three game-specific baseline builds used by the cross-game audit.
- Compared the implementation with the [rules specification](./TAKE6_RULES_VI.md)
  and the card/replacement/reveal flow in the app.

## Baseline results

| Check | Result |
| --- | --- |
| Sixnimmt focused tests | 34 tests passed before implementation |
| Sixnimmt focused tests after implementation | 41 tests passed |
| Sixnimmt production build | Passed |
| Seed 1, 2 players | Finished after 7 deals |
| Seed 2, 10 players | Finished after 3 deals |
| Card conservation test | No missing or duplicated card in the focused random-game test |
| Multiplayer/privacy test | Own hand and hidden picks covered |
| Persistence test | Restores state and reconnect; invalid JSON/rows/cards reject |

## Summary

The core engine is strong for normal play: it is pure and seeded, the server
owns actions, card rows and bull-head piles, and redaction exposes only the
viewer's own hand and chosen card. The existing simulator and tests also cover
the six-card row and lower-than-every-row rules.

The cross-game audit found one clear P1/P2 liveness gap and several P1/P2
hardening gaps:

1. deal continuation was available primarily inside a dismissible results
   sheet;
2. saves had no explicit state version or migration hook;
3. the save validator did not check exact card conservation or seat invariants;
4. there was no exhaustive `legalMoves`/`applyAction` symmetry test;
5. server rule errors were not all represented in the Vietnamese map;
6. dialog and keyboard behavior needs a complete shared audit;
7. unknown older/future state shapes need an explicit migration policy.

The work is tracked in [IMPROVEMENT_PLAN.md](./IMPROVEMENT_PLAN.md).

## Findings

### SN-01: Deal continuation can depend on a dismissible sheet

**Severity:** P1
**Status:** Fixed 2026-12-01

At `dealOver`, `Start next deal` existed inside `ScoresSheet`. Closing the sheet
left the top bar and table without a visible continuation control.

**Fix:** render `Start next deal` as a persistent main-screen action whenever
`view.legal.nextDeal` is true.

**Verified:** production build and static rules/client coverage pass.

### SN-02: Saved states have no state version

**Severity:** P1
**Status:** Fixed 2026-12-01

The state shape had no version field and the room definition did not install a
migration hook.

**Fix:** add `STATE_VERSION = 1`, add `version` to `GameState`, and install
`migrateRoomData` in the game definition.

### SN-03: Save validation does not prove exact card conservation

**Severity:** P1
**Status:** Fixed 2026-12-01

The existing validator checked hands, rows and basic fields, but not a complete
card equation or seat-index invariants.

**Fix:** validate exact dealt-card count, uniqueness, valid cards, unique seats,
contiguous seat indexes, and winner consistency.

### SN-04: No exhaustive legal-move symmetry test

**Severity:** P1
**Status:** Fixed 2026-12-01

The baseline suite tested individual rules but did not enumerate every candidate
action for every reachable actor and phase.

**Fix:** add seeded 2-, 3-, and 10-player candidate enumeration comparing
`applyAction(...).ok` with `legalMoves(...)`.

**Verified:** Sixnimmt now has 36 focused tests.

### SN-05: Server rule errors are incomplete in Vietnamese

**Severity:** P1
**Status:** Fixed 2026-12-01

Known rule errors were not all translated in `translateServerMessage`.

**Fix:** add translations for phase, hand, row-choice, deal, match, and shared
game-start errors.

### SN-06: A disconnected player waits forever

**Severity:** P2
**Status:** Fixed 2026-12-01

The README explicitly notes that the game waits for disconnected players and has
no turn timer.

This is now handled without a timer: disconnecting a required player pauses the
room. Reconnecting the player clears the pause. Only the host can resume or
end a paused room. Sixnimmt required-player hooks cover simultaneous hidden
picks and mandatory row choices.

### SN-07: The full modal/dialog accessibility contract is incomplete

**Severity:** P2
**Status:** Fixed 2026-12-01

The app uses custom overlays and Escape handling. Focus movement, Tab
containment, Escape behavior, H1 structure, and live axe scans now pass. Full
screen-reader and real-touch-device keyboard audits remain.

### SN-08: Layout must be measured in every required viewport

**Severity:** P2
**Status:** Partial

The implementation has desktop and compact phone-landscape layouts. It uses
forced layout queries and a portrait rotate gate, but the audit requires
documented 1440x900, 1024x768, 844x390, and 390x844 evidence.

### SN-09: Third-party socket privacy should be stronger

**Severity:** P1
**Status:** Fixed 2026-12-01

`viewFor` hides other hands and picks. The existing socket test shows each player
their own hand and makes sure a picked card is not sent before reveal. It does
not test every secret field and every third-player payload in a single matrix.

### SN-10: Save validation should cover all broken invariants separately

**Severity:** P2
**Status:** Fixed 2026-12-01

The save test now includes migration and future/version/card/winner cases, but
the validator still needs one test per broken phase, queue, event, history,
seat, winner, and card invariant.

## What already works well

- Pure, deterministic rules in `shared/rules.ts`.
- Server-provided `legalMoves` in every view.
- A test of card conservation through random games.
- Private picks are hidden until resolution.
- Strict save behavior stops startup on corrupt or invalid data.
- Atomic save writes preserve the last valid file.
- Reconnect retains the seat and bootstraps the replaced socket.
- English and Vietnamese labels use the global language preference.
- The replay system does not replay old turns on initial load/reconnect.
- `prefers-reduced-motion` is respected by replay timing.

## Deferred items

- SN-06 requires shared timer policy approval.
- SN-07 requires a shared dialog/focus primitive only after confirming
  repeated defects in Catan, Rails, or another app.
- SN-08 requires unified-deployment browser evidence.
- SN-09 and SN-10 require focused test additions, not UI redesign.
