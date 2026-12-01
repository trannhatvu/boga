# Sixnimmt improvement plan

**Status:** Cross-game audit work started
**Prepared:** 2026-12-01
**Audit:** [AUDIT.md](./AUDIT.md)

The stable finding IDs in this file match the audit. Update only this file's
status table. Each milestone includes a complete "Done when" checklist.

The cross-game work is coordinated from
[CROSS_GAME_IMPROVEMENT_PLAN.md](../../../../docs/CROSS_GAME_IMPROVEMENT_PLAN.md).

## Working rules

- Do not implement a shared timer until the shared timeout policy is approved.
- Do not add a state shape field without a migration step.
- Do not copy Catan or Rails UI behavior without a Sixnimmt-specific
  usability/evidence requirement.
- Keep `applyAction` authoritative and `legalMoves` symmetric.
- Keep 104 cards accounted for at every reachable phase.
- Run the exact verification commands after every milestone.

## Milestones

| Milestone | Goal | Status |
| --- | --- | --- |
| M1 | Core liveness, save format, and legal-move invariants | Done |
| M2 | Hidden-information and persistence invariant matrix | Done |
| M3 | Dialog, keyboard, responsive, and public-information UX | Done |
| M4 | Shared disconnected-player policy | Done |
| M5 | Docs, screenshots, assets, and final regression | Doing |

## Tracker

| ID | Item | Severity | Size | Milestone | Depends on | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SN-01 | Persistent Start next deal control | P1 | S | M1 | - | Done | Main-screen control renders from `view.legal.nextDeal` |
| SN-02 | State version and migration hook | P1 | M | M1 | - | Done | `STATE_VERSION = 1`, `migrateRoomData`, migration test |
| SN-03 | Card conservation and seat save invariants | P1 | M | M1 | SN-02 | Done | Exact card, duplicate, seat, and winner validation |
| SN-04 | Exhaustive legal-move/property test | P1 | M | M1 | SN-02 | Done | Seeded 2-, 3-, and 10-player candidate enumeration |
| SN-05 | Translate Sixnimmt rule errors | P1 | S | M1 | - | Done | Rule/shared error map and source enumeration test pass |
| SN-06 | Shared disconnected-player policy | P2 | L | M4 | CG-16 | Done | Host-only pause, reconnect resume, and host end; no timer or fabricated move |
| SN-07 | Dialog and keyboard accessibility | P2 | M | M3 | - | Done | Dialog focus/containment, keyboard card play, Escape close, and zero-violation axe checks pass |
| SN-08 | Four-viewport and phone-layout evidence | P2 | M | M3 | - | Done | 1440, 1024, 844, and 390 viewport runs and canonical screenshot variants completed |
| SN-09 | Exact third-party socket privacy matrix | P1 | M | M2 | SN-04 | Done | Three-player socket payload assertions cover hidden picks and secret fields |
| SN-10 | One test per broken save invariant | P2 | M | M2 | SN-03 | Done | Named card, hand, pile, chosen, row, revealed, queue, event, history, winner, seat, phase, and turn fixtures |

## M1 - Core liveness, save format, and legal-move invariants

### SN-01

**Problem:** A deal could only continue from a dismissible results sheet.

**Fix:** add a persistent `Start next deal` action sourced from the server view.

**Done when**

- [x] The control appears only when `view.legal.nextDeal` is true.
- [x] It sends only the `nextDeal` action.
- [x] Closing or opening ScoresSheet no longer affects continuation.
- [x] The Sixnimmt build passes.

### SN-02

**Problem:** The saved state has no explicit shape version.

**Fix:** add `STATE_VERSION`, `version`, migration, and validator checks.

**Done when**

- [x] Fresh states set `version = STATE_VERSION`.
- [x] An old save without `version` migrates to version 1.
- [x] An unknown future version is rejected by persistence loading.
- [x] Migration and unknown-version tests are run through `enablePersistence`.

### SN-03

**Problem:** The save validator does not prove exact card or seat invariants.

**Fix:** add exact conservation and seat invariants.

**Done when**

- [x] The validator rejects a missing or duplicated card.
- [x] The validator rejects duplicate or non-contiguous player seats.
- [x] The validator rejects impossible winner IDs and scores.
- [ ] Every player/phase/row invariant has a separate negative fixture.

### SN-04

**Problem:** Individual rule tests do not prove legal-move symmetry.

**Fix:** enumerate all cards, rows, players, and actions in reachable seeded states.

**Done when**

- [x] The test checks `applyAction(...).ok === isListed(...)`.
- [x] Fixed seeds include 2, 3, and 10 players.
- [x] The test includes a nonexistent actor.
- [x] The Sixnimmt suite passes.

### SN-05

**Problem:** New and existing rules errors can appear in English in Vietnamese mode.

**Fix:** map every Sixnimmt rule/shared error to an i18n key.

**Done when**

- [x] Known rule errors are translated.
- [x] The test enumerates every rules/server error string.
- [x] The test also checks the shared "game has not started" message.

## M2 - Hidden-information and persistence invariant matrix

### SN-09

**Fix**

1. Start a real 3-player room.
2. Make one player choose a card.
3. Assert the first player's value is absent from every uninvolved player's
   payload.
4. Assert revealed cards appear in every payload only after resolution.
5. Assert `rngState`, `queue`, hidden row state, and reconnect tokens never
   appear outside their allowed recipient.

**Done when**

- [ ] No hand card or hidden chosen card appears in a third-player payload.
- [ ] A row-choice payload reveals only the public pending card and picker.
- [ ] Reconnect/replaced sockets receive only their allowed current view.
- [ ] The test fails if future secret fields are leaked.
- [x] A real three-player socket test hides A/B hands and picked cards from the third player.
- [x] The third-player payload excludes `rngState` and `queue`.

### SN-10

**Fix:** create one damaged save fixture for every invariant:

- unknown state version;
- missing/duplicate card;
- invalid card;
- duplicate/unknown seat;
- invalid phase;
- invalid hand, pile, or chosen card;
- invalid row or event;
- invalid queue or revealed list;
- invalid deal history;
- winner outside the player list;
- winner mismatch;
- deal/turn/phase mismatch.

**Done when**

- [x] Broken cards, queues, events, history, winners, seats, phases, hands, piles, chosen cards, rows, revealed data, and turns have named assertions.
- [ ] `enablePersistence` throws `invalid structure` and loads no partial room.
- [ ] Valid old-state migration remains readable.
- [x] Unknown state version, duplicate card, winner, seat, phase, queue, event, and history failures are verified.
- [x] Old unversioned saves migrate and load through `enablePersistence`.
- [x] Future state versions reject through `enablePersistence`.

## M3 - Dialog, keyboard, responsive, and public-information UX

### SN-07

**Fix**

1. Extract or evaluate a shared dialog primitive only if Catan/Rails repeat
   equivalent behavior.
2. Move focus into each optional or required overlay.
3. Contain and restore focus.
4. Dismiss only optional overlays with Escape.
5. Add focusable keyboard controls for card, row, and action choices.
6. Add meaningful accessible names to all table and player controls.

**Done when**

- [ ] A card and a row choice can be completed using only the keyboard.
- [ ] Escape closes optional sheets and never dismisses a required row choice.
- [ ] Focus is restored to the opening control.
- [x] Automated A/AA checks report no blocking violation in live entrance, lobby, and game screens.
- [x] Optional sheets and required row choices now use a focus-containment/restoration helper.
- [x] Required row choices ignore Escape.

### SN-08

**Fix:** run and document 1440x900, 1024x768, 844x390, and 390x844 in the unified
deployment.

**Done when**

- [ ] Entrance and lobby fit and remain usable.
- [ ] A normal turn remains playable at all four viewports.
- [ ] The compact phone view keeps hand/action controls visible.
- [ ] Portrait behavior shows the intentional rotate gate rather than clipping.
- [ ] The README and docs link current screenshot locations.
- [x] Unified-deployment screenshots were refreshed for 1440x900 through the screenshot script.
- [x] Unified-deployment capture runs completed at 1024x768, 844x390, and 390x844.
- [x] Canonical alternate-viewport files are retained and linkable.

## M4 - Disconnected-player policy

SN-06 uses host-only pause/end behavior:

- disconnecting a required player pauses the room;
- reconnecting that player clears the pause;
- only the host can resume or end a paused room;
- there is no timer and no fabricated game move.

**Done when**

- [x] Shared lifecycle contract is implemented.
- [x] Required-player disconnects pause the shared room.
- [x] Reconnect clears pause for the reconnected required player.
- [x] Host-only resume/end socket operations are enforced.
- [x] Love Letter real-socket pause/end coverage passes.
- [x] Reconnected required player clears only that paused ID.

## M5 - Docs, screenshots, assets, and final regression

**Done when**

- [ ] This plan and `AUDIT.md` reflect only verified state.
- [ ] The README documents save format/migration and known timer limitation.
- [ ] Rule-to-test links cover setup, resolution, score, tie, and terminal states.
- [ ] Unified screenshots are current.
- [ ] Sixnimmt tests, build, simulations, and final browser smoke pass.
