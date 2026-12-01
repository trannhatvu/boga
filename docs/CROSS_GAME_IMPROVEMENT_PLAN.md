# Boga Cross-Game Audit and Common Improvement Plan

**Status:** Proposed
**Prepared:** 2026-12-01
**Reference:** [Love Letter audit](../apps/love-letter/docs/AUDIT.md) and
[Love Letter improvement plan](../apps/love-letter/docs/IMPROVEMENT_PLAN.md)
**Initial rollout scope:** Catan, Sixnimmt, and Rails

**Mobile top-bar rollout:** [Cross-Game Mobile Top Bar Improvement Plan](./MOBILE_TOPBAR_IMPROVEMENT_PLAN.md).
The rollout applies to Bang, Catan, Love Letter, Rails, and Sixnimmt.

**Mobile top-bar implementation status:** Complete for the shared header,
player strip, overflow menu, and all five game migrations. The shared
`game-ui` component test, every affected game test suite, the root test suite,
the full workspace build, all five sub-path builds, and unified 390x844,
844x390, 1024x768, and 1440x900 captures pass. Sixnimmt uses the shared top-bar
contract while retaining its separate game-specific player strip.

## Decision summary

Yes. The audit categories and the improvement-plan workflow can be applied to
the other Boga games, but the individual findings must not be copied blindly.

The work should be split into three kinds:

1. **Implement once in shared code** when the same contract, component, style, or
   infrastructure is used by every game.
2. **Audit and fix separately in each game** when the defect is about that game's
   rules, state shape, redaction, board, bot, or presentation.
3. **Specify once, then implement per game** when the behavior is shared but the
   legal outcome depends on each rules engine, especially disconnected-player
   timeouts.

This document is a plan to audit and improve the other games. It does **not**
claim that every Love Letter finding exists in Catan, Sixnimmt, or Rails. A
finding is only copied into a game plan after code, deterministic probes, and
current browser evidence confirm it.

## Goals

- Apply one repeatable, evidence-based audit method to every playable game.
- Find and fix P0/P1 defects before spending time on polish.
- Keep game rules authoritative, private, deterministic, saveable, and
  testable.
- Move genuinely common behavior into `packages/` once rather than growing
  divergent app-local copies.
- Keep current per-game differences intentional and documented.
- Preserve existing Catan and Rails plans; extend them instead of resetting
  their completed work.
- Give Sixnimmt an audit and improvement tracker equivalent to Love Letter's.
- Leave every app with durable regression coverage, current rules documentation,
  and browser evidence.

## Non-goals

- Do not import Love Letter-specific rules, actions, cards, event fields, or UI
  into the other games.
- Do not use a similar-looking screen as proof that a game is correct.
- Do not change game rules merely to make two games share code.
- Do not move game-specific behavior into a shared package as a special case.
- Do not implement a turn timer until the shared behavior and each game's legal
  timeout transition have an agreed design.
- Do not replace Catan's or Rails's existing improvement plans; reconcile and
  update them.
- Do not add CI or a large end-to-end framework unless the audit demonstrates
  that the existing focused tests and browser checks are insufficient.

## Status of the current game set

This is an inventory baseline, not a defect assessment.

| Game | Current planning state | Important existing baseline |
| --- | --- | --- |
| Love Letter | Detailed audit and milestone plan; 35 of 38 tracked items complete | Reference audit method and closest example of the intended deliverable |
| Catan | Rules specification and an existing improvement plan | Strong rules coverage; shared room store; saved-state validation and migration hook; 2D/3D client |
| Rails | Rules specification and an existing improvement plan | Strong board/rules coverage; strict card/ticket conservation; shared room store; 2D/3D client |
| Sixnimmt | README and Vietnamese rules, but no full audit/plan yet | Shared room store, redaction, simulation, persistence tests, multiplayer tests, and replay UI |

Every game has a game-owned pure rules layer, redaction layer, saved-state
validator, and client connection. The shared `GameDefinition` already exposes
the hooks needed for creation, action application, per-player views, state
validation, consistency checks, and migration. A proposed shared change must
fit that boundary or expand it deliberately; it must not add `if` branches for
particular game IDs.

## How the Love Letter findings map to common work

| Love Letter area | Applies to other games as | Ownership |
| --- | --- | --- |
| LL-01, LL-17, LL-36: shared buttons, panels, and narrow top bar | Audit theme/component use and responsive header behavior; fix missing shared primitives once | `game-theme` or `game-ui` |
| LL-02: no route to a required result action after dismissing a dialog | Audit every phase transition and every required action; keep a non-modal route available | Per-game UI, with a shared dialog/control pattern if repeated |
| LL-03: disconnected player can strand progression | Audit seat ownership, host handover, current-player progress, and simultaneous phases | Shared room lifecycle plus game-owned progression policy |
| LL-04, LL-28: `legalMoves` and `applyAction` disagree | Required invariant for all games, with a per-game action generator/property test | Per-game rules and tests |
| LL-05, LL-19, LL-29, LL-35: setup/rule/source deviations | Apply the audit method, not the concrete rule fix | Per-game rules specification, rules, tests, and docs |
| LL-06, LL-07, LL-31: migration and saved-state invariants | Required persistence work for all games that can change state shape | Shared migration contract plus per-game versions/migrations/validators |
| LL-08, LL-09, LL-12, LL-18, LL-20: public information, feedback, and results | Audit what public information the game needs, while preserving each game's presentation | Per-game view/UI/log, with shared UI primitives where useful |
| LL-10: essential controls below the fold | Required responsive check for every game and viewport | Per-game layout; shared layout guidance |
| LL-11, LL-34, LL-37: card backs, provenance, and optimized assets | Audit every raster, icon, map, logo, and fallback; optimize and document provenance per asset family | Per-game assets plus repository-wide license/asset rules |
| LL-13, LL-15: unsafe defaults and unnecessary clicks | Apply usability principles to every mandatory action and decision dialog | Per-game UI |
| LL-14: stale private knowledge | Audit only games that send memory/sightings/projections derived from past private state | Per-game redaction/state |
| LL-16: new-change animation and sound activation | Apply motion, reduced-motion, and first-user-interaction sound rules consistently | Shared policy/helpers plus per-game effects |
| LL-21, LL-22: unreachable branches and end-state information | Required cleanup and redaction check, using game-specific states and rules | Per-game rules/redaction |
| LL-23, LL-26: translated errors and player-facing wording | Required localization contract, including shared-store messages and new future errors | Per-game dictionaries; common shared-string contract |
| LL-24, LL-25: focus, dialogs, landmarks, and names | Required accessibility baseline on every screen; extract a shared dialog if at least two apps need the same behavior | `game-ui` plus per-game semantics |
| LL-27: translated text baked into art | Audit when artwork contains language-specific labels | Per-game assets/UI |
| LL-30: third-player privacy over real sockets | Required for any hidden or partially hidden game | Per-game multiplayer tests |
| LL-32: interface offers only server-legal moves | Required client contract for every game | Per-game UI tests |
| LL-33: trademark/fan-project notices | Audit each commercial game name and asset family | Repository license plus app README |
| LL-38: disconnected-player timer or skip | Shared lifecycle design, with a legal timeout policy implemented by each game | `game-server` protocol plus each rules engine |

## Ownership boundaries

### Work that belongs in shared packages

Candidate shared work must meet at least one of these tests:

- it is already duplicated in at least two games;
- every `GameDefinition` needs the behavior;
- it is a documented cross-game UI or UX contract;
- fixing it in one package prevents every consumer from repeating a bug.

Likely locations:

| Area | Shared location | Per-game responsibility |
| --- | --- | --- |
| Room lifecycle, reconnect, persistence, timers, stale-socket ownership | `packages/game-server/` | Define legal progress and state transitions |
| Shared protocol and constraints | `packages/game-core/` | Supply game state/action/view shapes |
| Connection, resume, room filtering, global preferences | `packages/game-client/` | Configure URLs, storage namespace, and message translation |
| Entrance, lobby, top bar, player strip, dialog and focus primitives | `packages/game-ui/` | Supply localized labels and game-specific content |
| Theme tokens and shared surfaces | `packages/game-theme/` | Supply artwork, layout, and scoped board styling |

### Work that remains per game

- Published-rule interpretation and documented deviations.
- State, action, phase, setup, scoring, tie-break, and final-state rules.
- The inventory or card conservation equation.
- The complete redaction matrix and player-visible events.
- Saved-state invariants and step-by-step migrations.
- Board/map/card data validation.
- Bots and simulations.
- The legal automatic action to take on a timeout.
- Game-specific copy, terms, icons, art, board geometry, and motion.

## Standard audit method

Each audit must use the same order. Do not start by editing UI or style.

### 0. Freeze and record the baseline

For each game:

1. Record the audit date and commit SHA.
2. Record the app package name and route.
3. Read every file under:
   - `shared/`
   - `server/`
   - `src/`
   - `scripts/`
   - `docs/`
   - the app README and package manifest
4. Read the shared package and UI contracts the app imports.
5. Record the authoritative rule source and every intentional deviation.
6. Run the existing test, simulation, build, and browser baselines before changing
   code.
7. Preserve command output in the audit report, with an execution date. Do not
   leave undated "all tests pass" claims in a long-lived document.

Required audit outputs per game:

- `apps/<id>/docs/AUDIT.md`
- `apps/<id>/docs/IMPROVEMENT_PLAN.md`
- `apps/<id>/docs/improvements/M*.md` for nontrivial groups
- an updated or newly added rules specification
- current screenshots for entrance, lobby, and representative play states

For Catan and Rails, merge the new findings into the existing improvement
plans. For Sixnimmt, create the full tracker. Never silently erase prior
completed or deferred work.

### 1. Build an inventory and rule traceability map

Map each public rule to:

- the authoritative source paragraph or checklist row;
- the state field(s) that represent it;
- `applyAction` branches;
- `legalMoves` or server-supplied move-generation branches;
- redaction fields;
- tests;
- UI controls;
- event-log wording;
- saved-state checks.

Minimum rule-audit checks:

- every setup variant and supported player count;
- turn ownership and phase transitions;
- simultaneous decisions and required responses;
- mandatory actions versus optional actions;
- no-target and no-legal-choice cases;
- scoring, tie-breaks, end conditions, and result reasons;
- reconnect/disconnect behavior at every waiting phase;
- duplicate names and player-ID independence;
- exact consequences of malformed or stale actions.

The result is a rule-to-code/test table in the game's rules spec. Ambiguities in
the source rules are recorded explicitly; they are not resolved silently by the
implementation.

### 2. Verify reducer correctness and legal-move symmetry

Required invariants:

- `applyAction` is the only authority for a state transition.
- Rejected actions do not mutate or return a partially changed state.
- `legalMoves` is a description of exactly what `applyAction` accepts.
- The client does not recreate legality rules.
- The same state and input always produce the same transition and same RNG state.
- Every random choice uses the seeded RNG stored in the state.
- No DOM, Node, time, or unseeded randomness appears in `shared/`.

For each game, build a deterministic action enumerator. It must cover:

- every possible action kind;
- every legal and obviously illegal actor;
- every selectable public entity;
- target/no-target combinations;
- guess/amount/payment/response choices where applicable;
- out-of-phase and duplicate submissions;
- boundary values and malformed network payloads.

For a representative set of seeded reachable states:

1. Generate the candidate actions.
2. Apply each candidate without mutating the original state.
3. Compare acceptance with the server-provided legal move set.
4. Save or print the seed, player, phase, and action on mismatch.
5. Fail immediately on asymmetric behavior.

The generic pattern is shared; candidate generation and matching are
game-specific.

### 3. Add conservation and transition checks

Each game must define one or more exact conservation equations.

Examples of things to inventory, without assuming the equation itself:

- cards in decks, hands, rows, markets, discard piles, unresolved picks, offers,
  and removed-card areas;
- development cards and resources in the bank, hands, and effects in progress;
- pieces, stations, wagons, tokens, and board claims;
- tickets in decks, offers, and players' hands;
- player-visible and private scores that can be independently recomputed.

Checks must run in:

- rules tests;
- the simulator after every transition;
- the saved-state validator;
- representative browser games or integration fixtures.

Every simulator should stop on the first loss, duplication, impossible negative
count, invalid owner, or non-matching terminal inventory. Fixed seeds make every
failure reproducible.

### 4. Audit hidden information and redaction

Create a field-by-field matrix for every state field:

| State field or derived value | Owner sees | Opponent sees | Spectator sees | Conditions |
| --- | --- | --- | --- | --- |
| Complete during the audit |  |  |  |  |

Explicitly include:

- hands, picks, tickets, decks, discards, and offers;
- RNG seed/state and deterministic future information;
- Priest/Baron-style private reveals or equivalent projections;
- unresolved payments and tunnel/choice details;
- reconnect tokens and room-only secrets;
- log payloads, errors, tooltips, titles, ARIA labels, and animation data;
- development/build history that leaks hidden cards;
- state sent for a non-seat or spectator if that mode is introduced.

Socket tests must involve at least three connected clients for hidden
information. Test the exact JSON payload received by:

- the player involved;
- the other involved player, if there is one;
- an uninvolved third player;
- a stale or replaced socket.

Do not assert only that a named top-level field is absent. Also assert that a
secret value cannot appear in event text, notes, legal-choice metadata, counts,
or nested objects.

### 5. Audit saved state, migrations, and failure behavior

All games need:

- an explicit state schema/versioning strategy;
- a monotonic, stepwise migration path;
- strict validation after migration;
- rejection of unknown future versions;
- no silent field repair outside an explicit migration;
- full room-to-state consistency checks;
- no partial load if one saved room is invalid;
- atomic writes that preserve the last valid save;
- visible save failure behavior for connected users;
- no reconnect token or full private state in logs.

Recommended per-game rules:

1. Put the current version on the game state, not just in application memory.
2. Add a migration step for every saved shape change.
3. Keep old versions as explicit fixtures until their migration paths are no
   longer supported.
4. Let `GameDefinition.migrate` transform the saved room array, then let
   `isState` validate the current version strictly.
5. Reject a future version rather than guessing.
6. Add an `isConsistent` room check when lobby settings or seat metadata must
   agree with the game state.
7. Run the saved-state validator inside simulations so naturally produced
   states prove they are reloadable.

Required negative persistence tests:

- invalid JSON;
- unreadable/missing file behavior;
- unknown top-level/room structure;
- invalid player IDs or duplicate IDs;
- unknown or future state version;
- broken inventory/conservation equation;
- invalid phase/current-player combination;
- impossible winner/end condition;
- hidden/private field of an invalid type or shape;
- one migration for every supported old shape.

Catan's existing migration path is retained. Rails and Sixnimmt are verified
for the need to add explicit versions rather than copied changes being assumed.

### 6. Audit server and room liveness

Exercise every phase with:

- the acting player disconnecting;
- a different player reconnecting with a stale token or stale socket;
- the original player reclaiming a seat;
- the host leaving or disconnecting before start;
- the current player remaining offline;
- an action arriving twice;
- an action arriving after the phase changed;
- a room loading from disk with all players offline;
- only one eligible player remaining connected.

Required common invariants:

- Only the seat's current socket may act.
- A stale socket cannot affect a replacement socket.
- The host identity and the rules' acting/continuation identity are not assumed
  to be the same.
- A required action remains reachable after a modal is closed.
- More than one phase transition cannot be accepted for the same stale intent.
- Errors explain the current state without exposing internal details.
- A game cannot become permanently unadvanceable solely because a client went
  offline.

The timer itself is a separate design track; other liveness holes must be fixed
without waiting for it.

### 7. Audit the public event model and result explanation

For every action, confirm that the public view can explain:

- what happened;
- who acted;
- which public target or choice was affected;
- what public resources/cards/pieces changed;
- why a rule had no effect;
- why the round or game ended;
- which score or tie-break decided the result.

Do not put private data in logs. If the acting player needs a private note,
model it separately from the public event stream.

The screen must not infer a win reason by reconstructing the state if the rules
engine or terminal event can record the authoritative reason.

### 8. Audit client use of server-supplied moves

For every interactive screen:

- all actionable controls derive from the current server view;
- controls for illegal actions are hidden or disabled;
- disabled controls remain understandable and focus behavior is intentional;
- the request sent on interaction matches the selected legal-move entry;
- stale clicks cannot construct a second valid transition;
- game geometry only maps a legal entity to an action; it never decides rules;
- a pending request prevents duplicate submission;
- an error keeps the client on the latest authoritative view.

Required component test cases:

- no legal moves;
- one legal move;
- multiple legal targets;
- a mandatory secondary choice;
- a required confirmation;
- the current player changing;
- a round/game ending;
- reconnect with a newer view;
- an action rejected by the server.

Use static React rendering tests for markup invariants and real browser tests for
focus, click, drag, touch, keyboard, animation, and timing behavior.

### 9. Audit layout, feedback, motion, and sound

Check every target game at:

| Viewport | Typical device | Orientation |
| --- | --- | --- |
| 1440 x 900 | Desktop | Wide |
| 1024 x 768 | Small desktop/tablet | Wide |
| 844 x 390 | Phone | Landscape short |
| 390 x 844 | Phone | Portrait |

At each viewport:

- the board/card area remains primary;
- essential actions are reachable without irrelevant scrolling;
- top-bar wrapping is deliberate, not a single stray button row;
- dialogs fit and scroll safely;
- player names and public stats remain readable;
- drag/pan/zoom do not reinterpret as clicks;
- pieces/cards are not distorted past documented limits;
- controls have adequate touch targets;
- public player states do not depend on color alone.

Motion:

- Animate only new state after the screen has opened.
- Do not replay old animation on load or reconnect.
- Honor `prefers-reduced-motion`.
- Keep state visualization correct when animation is disabled or interrupted.

Sound:

- No cue plays before the user's first interaction unless the app explicitly
  implements browser-gesture-safe behavior.
- Cues correspond to the current move and not every unrelated sync event.
- Reconnect and initial state load do not replay old cues.
- Sound and music use stable global/local preference contracts.

### 10. Audit accessibility

Run keyboard and automated accessibility checks on:

- entrance;
- lobby;
- active game;
- end/results state;
- every type of dialog;
- 2D and 3D modes where applicable;
- English and Vietnamese.

Minimum acceptance criteria:

- one correct `main` landmark and page heading on every screen;
- every icon button has a meaningful accessible name;
- visible text is part of the control's accessible name where relevant;
- all board/card choices have a keyboard path and descriptive name;
- focus order follows the visual task order;
- dialogs move focus inside, contain it, close with Escape when optional, and
  restore it to the trigger;
- required-decision dialogs cannot be accidentally dismissed;
- status, turn, target, and error changes use appropriately scoped live
  regions;
- roles and landmarks are not applied to incompatible elements;
- focus is always visible;
- no information is conveyed only by color, motion, or hover;
- 3D canvases have a DOM-equivalent accessible selection path;
- reduced motion and high zoom do not remove required controls.

Run axe or an equivalent current check against the live app. Browser console and
automated checks supplement, but do not replace, a keyboard walkthrough.

### 11. Audit localization and preference contracts

Language:

- Use global `boga.language` through `@boga/game-client`.
- Subscribe to the shared preference event for cross-tab/homepage sync.
- Keep every user-visible game string in the game's dictionary.
- Translate all known shared-store and game-rule messages.
- Add a test that enumerates the game's emitted server error strings and proves
  they have localized output.
- Check pluralization and interpolation for player counts, scores, rounds, and
  card/resource counts.
- Keep names, room codes, official terms, and unavoidable proper nouns explicit.

Music:

- Use global `boga.music`.
- Keep only genuinely game-local preferences, such as board mode, under
  `<game>.*` keys.
- Keep seat storage under the stable existing namespace.

If art contains text, treat translated art as an asset requirement or replace the
baked-in label with localized DOM text.

### 12. Audit assets, legal notices, and documentation

For every app-specific asset:

- record creator/source, transformation, date, and license/terms;
- record any uncertainty instead of silently claiming ownership;
- record trademark and fan-project notices for commercial games;
- keep SVG source text under version control;
- convert new or replacement raster assets to WebP before use;
- remove the source PNG/JPG when no longer needed by the app;
- ensure the asset is covered by `.gitattributes` if it is binary/LFS content;
- compare a WebP replacement at actual display size;
- avoid a fallback source copy unless it is intentionally required.

Documentation must:

- match implemented rules and supported player counts;
- distinguish published rules, deliberate deviations, and known defects;
- describe save sensitivity and recovery;
- use current unified-deployment and sub-path instructions;
- not claim a fixed test count without a dated result;
- link each rule to implementation and test evidence;
- list phone, language, 2D/3D, and screenshot coverage.

## Common implementation milestones

### M0 - Establish the common audit baseline

**Goal:** Agree on scope, sources, evidence, severity, and rollout without
changing behavior.

Tasks:

1. Assign one stable audit date and base commit per app.
2. Inventory files, rules, package imports, tests, screenshots, and docs.
3. Normalize the severity definitions:
   - **P0:** normal play or a core interface is blocked.
   - **P1:** rule error, privacy failure, persistence loss, stall risk, or
     major required interaction gap.
   - **P2:** meaningful quality, accessibility, resilience, or maintenance
     issue.
   - **P3:** polish.
4. Reuse completed Love Letter findings as hypotheses, not automatically as
   defects.
5. Reconcile the existing Catan and Rails trackers.
6. Create the Sixnimmt audit and tracker.
7. Record blocked items separately from unsupported or incorrect findings.

**Done when**

- [ ] All three apps have an evidence-backed audit skeleton.
- [ ] All source-rule questions and intentional deviations are listed.
- [ ] Existing plan items are deduplicated, with links between prior and new IDs.
- [ ] A P0/P1 issue has a reproducible test or probe.
- [ ] No implementation starts from an unverified copied Love Letter finding.

### M1 - Fix shared infrastructure blockers

**Goal:** Remove shared causes of inconsistent UI, room behavior, or
persistence handling.

Tasks:

1. Compare each app's imports and local copies against `game-ui` and
   `game-theme`.
2. Move a primitive only if at least two consumers need the same behavior.
3. Close shared stale-socket and seat-ownership gaps with shared store tests.
4. Make save, migration, and validation failures observable and non-secret.
5. Define and, if needed, add shared dialog/focus/live-region primitives.
6. Add any shared test helper only after two apps demonstrate the same test
   setup.

**Verification**

- Focused package tests.
- Every workspace's tests because shared packages affect all apps.
- Full `npm run build`.
- Browser smoke checks for every game that imports a changed shared package.

**Done when**

- [ ] Shared code contains no game-ID special cases.
- [ ] Shared behavior is covered by package tests and at least one real app.
- [ ] Every affected app passes its focused suite and build.
- [ ] Visual shared changes are compared in the unified deployment.

### M2 - Make each rules engine authoritative and reloadable

**Goal:** Every per-game state transition is legal, deterministic, private, and
saveable.

Order within each app:

1. Correct P0/P1 rules and liveness defects.
2. Add version/migration coverage before any state-shape change.
3. Strengthen `isState` and `isConsistent`.
4. Add legal-move symmetry.
5. Add exact conservation checks.
6. Add complete redaction and three-socket privacy tests.
7. Update the rules spec and migration fixtures.

**Done when**

- [ ] The app's entire reachable action surface is symmetric.
- [ ] Seeded simulation conserves the complete inventory.
- [ ] Invalid saves are rejected and supported older saves migrate.
- [ ] Third-player and stale-socket privacy checks pass.
- [ ] Rules docs identify every intentional deviation and test.

### M3 - Make every required action understandable and reachable

**Goal:** No game can be stalled by a hidden control, and no legal move depends
on undocumented client logic.

Tasks:

1. Inventory the controls for every phase and end state.
2. Put each required continuation on a persistent, discoverable path.
3. Render the server's legal moves exactly and reject duplicate/stale actions.
4. Show all public information needed to make decisions.
5. Add authoritative last-event and result explanations.
6. Apply responsive board-first layout without putting essential controls below
   the usable screen.
7. Fix accidental preselection, unsafe confirmations, and unnecessary clicks.

**Done when**

- [ ] Every round/game transition can continue after every dismissible dialog is
      closed.
- [ ] A normal turn and a terminal transition pass with mouse, touch, and
      keyboard.
- [ ] The client does not create an illegal action.
- [ ] Essential controls are visible or directly reachable at all four viewports.

### M4 - Accessibility, localization, motion, and sound

**Goal:** Complete interaction parity across input methods and both supported
languages.

Tasks:

1. Apply the common dialog and focus contract.
2. Fix labels, landmarks, live regions, and non-color state cues.
3. Translate shared and game-specific errors.
4. Verify global language/music synchronization.
5. Gate sound behind user interaction and motion behind state changes and
   reduced-motion preferences.
6. Add DOM alternatives for any canvas-only interactions.

**Done when**

- [ ] Keyboard-only play is possible through a representative turn.
- [ ] Automated WCAG A/AA and best-practice checks report no blocking app
      issues.
- [ ] English and Vietnamese have the same required controls and status.
- [ ] No sound or stale animation occurs on initial load/reconnect.

### M5 - Turn-timer/liveness policy

**Goal:** A disconnected or inactive actor cannot hold every other player
forever, without letting the shared server invent illegal game moves.

This milestone has a design gate before implementation. See
[Turn timer and skip design](#turn-timer-and-skip-design).

**Done when**

- [ ] One shared lifecycle contract has been approved.
- [ ] Every game explicitly opts in, opts out with an accepted reason, or uses a
      different approved non-timer liveness policy.
- [ ] A game-specific timeout transition is deterministic, server-legal, and
      represented in the public event model.
- [ ] Timers cancel, survive/recover from restart, and avoid duplicate actions.
- [ ] Tests cover disconnect, reconnect, restart, race, and simultaneous-choice
      behavior.

### M6 - Documentation, assets, screenshots, and final regression

**Goal:** The code, rulebook, audit, plan, legal notices, and visual evidence
agree.

Tasks:

1. Close each improvement-plan item with its exact verification evidence.
2. Mark owner-blocked assets/legal items as `Blocked`, not `Done`.
3. Update `AUDIT.md` to describe the audited state and link to its tracker.
4. Update rules specs and app READMEs.
5. Record asset origin and legal notices.
6. Refresh screenshots through the unified deployment.
7. Run every relevant focused, full, simulation, build, and browser check.

**Done when**

- [ ] No P0/P1 item is open without an explicit accepted risk or owner action.
- [ ] Every `Done` item has a complete "Done when" checklist.
- [ ] Rules, README, and code agree.
- [ ] Screenshots match the current unified build at documented viewports.
- [ ] The full monorepo verification passes after all shared changes.

## Cross-game execution tracker

Use the same common IDs during the initial cross-game audit. When an item is
found in a specific game, add the game's own stable ID and link it back to the
common item. This keeps shared root causes visible without forcing game plans to
use identical code or fixes.

| ID | Work | Applies to | Size | Depends on | Status | Evidence / result |
| --- | --- | --- | ---: | --- | --- | --- |
| CG-01 | Baseline inventory, rule-source map, and current command results | Every game | M | - | Done | 2026-12-01: Catan 120, Sixnimmt 34, Rails 81, Love Letter 72 focused tests passed before implementation; fixed-seed simulations and baseline builds completed |
| CG-02 | Legal-move/apply symmetry and deterministic action enumerator | Every game | M | CG-01 | Doing | Sixnimmt covered with seeded 2-/10-player candidate enumeration; Catan/Rails remain outstanding |
| CG-03 | Exact conservation equation and simulator checks | Every game | M | CG-02 | Doing | Fixed-seed Sixnimmt, Catan, and Rails simulations completed; Sixnimmt save conservation added |
| CG-04 | Edge-case rule coverage and rule-to-test map | Every game | L | CG-01 | Todo | Sixnimmt audit tracker exists; Catan/Rails/Love Letter reconciliation remains |
| CG-05 | State privacy matrix and three-socket redaction tests | Hidden/simultaneous-choice games | M | CG-01 | Doing | Catan 3-player, Rails private-hand, Sixnimmt 3-player, and Love Letter reveal tests pass; tunnel/offer/trade matrices remain |
| CG-06 | Saved-state version, migration, validator, and negative fixtures | Every game | M-L | CG-01 | Doing | Catan, Rails, Sixnimmt, and Love Letter state versions/migrations pass |
| CG-07 | Room/seat ownership, reconnect, duplicate action, and stale-socket liveness | Shared server + every game | M | CG-01 | Doing | Existing Catan/Sixnimmt/Rails room and reconnect tests pass; shared timer remains separate |
| CG-08 | Public event completeness and authoritative result reasons | Every game | M | CG-04 | Todo | Reconcile against existing app log/result implementations |
| CG-09 | Shared UI/theme duplication and responsive primitive audit | Every game | M | CG-01 | Todo | Existing Love Letter shared-theme fix provides the reference pattern |
| CG-10 | Client legal-control and phase-transition component tests | Every game | M | CG-02, CG-08 | Todo | Sixnimmt persistent next-deal control added; app matrices remain |
| CG-11 | Responsive action reachability and deliberate layout at four viewports | Every game | M-L | CG-09 | Todo | Unified four-viewport screenshots not yet refreshed |
| CG-12 | Dialog focus, keyboard controls, landmarks, names, and live regions | Every game | M-L | CG-09 | Doing | Sixnimmt, Catan, Rails, and Love Letter entrance/lobby/game axe pass; modal keyboard/focus matrices remain |
| CG-13 | Global localization/preference and server-message translation | Every game | M | CG-01 | Doing | Sixnimmt rule/shared errors and source enumeration pass; Catan/Rails/Love Letter remain reconciled |
| CG-14 | Motion and sound lifecycle, gesture gate, and reduced-motion | Every game | M | CG-08 | Todo | Sixnimmt replay already respects reduced-motion |
| CG-15 | Asset format, optimization, provenance, and legal notices | Every game | M | CG-01 | Todo | Existing Love Letter blocked provenance items remain out of game-rule scope |
| CG-16 | Shared disconnected-player pause/end policy | Shared server + every game | L | CG-07, CG-08 | Done | Host-only pause/end, reconnect resume, Love Letter 73-test/Sixnimmt 41-test socket coverage pass |
| CG-17 | Rules/docs/README/screenshot reconciliation | Every game | M | App milestones | Doing | Sixnimmt audit/plan added; Catan/Rails reconciled; screenshot refresh pending |
| CG-18 | Full cross-game regression and deployment verification | All workspaces | M | All shared changes | Doing | Full suite, four app builds, fixed-seed simulations, screenshots, and Catan/Rails/Love Letter entrance/lobby/game axe pass; remaining modal/viewport matrices remain |

`S` is under an hour, `M` is up to half a day, and `L` is longer. Update the size
when a verified task is materially broader; do not hide scope inside a nominal
small item.

## Turn timer and skip design

The timer cannot be a generic `setTimeout` that submits a fabricated action.
Games differ in what counts as a legal continuation:

- Sixnimmt has simultaneous hidden picks and can have an unresolved row choice.
- Catan has dice, setup placement, robber, discarding, stealing, development
  cards, and trade/response flows.
- Rails has setup tickets, card draws, ticket choices, route payments, tunnel
  choices, stations, and a final round.
- Love Letter normally has one active player but can require target/guess
  decisions.

### Decisions required before implementation

These must be approved and recorded in the plan:

1. **Policy scope**
   - all turns or only an offline actor;
   - optional room setting or fixed site-wide behavior;
   - grace period and any pause while connected players are deciding.
2. **Failure behavior**
   - choose a legal automatic move;
   - pass/skip if the published rules allow it;
   - randomly or deterministically resolve among legal choices;
   - pause and allow a connected-player vote to skip.
3. **Connected slow players**
   - whether the same deadline applies to connected and disconnected players;
   - how much notice and countdown is shown.
4. **Restart behavior**
   - persist the absolute deadline and resume it;
   - restart a grace period after server recovery;
   - mark the room paused until a player reconnects.
5. **Simultaneous phases**
   - per-player deadline or phase-wide deadline;
   - one auto-resolution at a time or a batch transition.
6. **Opt-out/abandonment**
   - whether a room can intentionally pause;
   - what happens if a game is abandoned instead of auto-advanced.

### Recommended architecture

Use an optional generic lifecycle hook in `GameDefinition` rather than a timer
action known to the shared store:

1. The game supplies a stable "pending decision" description:
   - a phase/turn revision key;
   - the player or players whose input is required;
   - whether the policy is active.
2. The shared room store owns clock scheduling and race safety:
   - starts/restarts a deadline only when the pending key changes;
   - cancels obsolete timers;
   - checks that the room and key still match immediately before resolution;
   - serializes resolution with normal actions.
3. The game supplies a pure timeout transition:
   - input: current authoritative state, timed-out player/decision, and
     timeout reason;
   - output: a normal `ApplyResult<State>` plus no side effects;
   - implementation: selects only a move the game engine would legally accept.
4. The same game migration and validator handle any persisted deadline fields.
5. The shared server broadcasts the resulting normal view and public event.
6. The view includes a public deadline and pending-player identity only; it
   never exposes how a future random choice will be made.

Do not put a hard-coded action payload in shared code. Do not let the client or
a stale timer submit a normal-looking action as another player.

### Required timer tests

- Timer starts when a pending actor first becomes eligible.
- Timer does not start for phases with no legal timeout policy.
- A valid action cancels the timer for that pending key.
- A stale timer cannot run after a phase or turn revision change.
- Reconnect behavior follows the approved policy.
- A server restart follows the approved persisted-deadline policy.
- Two client actions racing one timer produce exactly one transition.
- Timeout events are public, versioned, localized, and included in the log.
- A simulated timeout never breaks conservation or `legalMoves`.
- A simultaneous phase handles every pending player exactly once.
- A player sees a countdown/notice only if the policy says the transition is
  public.

## Rollout by game

### Sixnimmt first

Suggested reason: its state and board are simpler than Catan or Rails, making it
the fastest place to prove the common audit workflow.

Do first:

- create `AUDIT.md`, `IMPROVEMENT_PLAN.md`, and rule traceability;
- legal-move symmetry and all-player pick/row-choice tests;
- explicit persistence version and migration assessment;
- three-socket privacy tests for unrevealed picks;
- accessible and responsive replay/row-choice interactions;
- timer policy for simultaneous picks and row choice.

Important caution: do not treat simultaneous-choice timeout as a single-current-
player problem. It is useful coverage for the shared design.

### Rails second

Do first:

- integrate the findings with the existing improvement plan;
- preserve and verify card/ticket/wagon/station conservation;
- map every event and legal-choice payment to the server action;
- assess explicit state versioning and historical migrations;
- cover timeout behavior for setup tickets, normal turns, and tunnels;
- verify 2D/3D legal-action parity and accessible map alternatives;
- finish board provenance verification and asset provenance gaps.

### Catan last

Suggested reason: it is the widest action and phase surface and should benefit
from the shared patterns proven in the other audits.

Do first:

- integrate the findings with the existing improvement plan;
- retain the existing reconnect and persistence work as completed evidence;
- assess whether its field-by-field migration should become explicit versioned
  migration;
- enumerate every multi-step phase and required response for legal symmetry;
- retain 2D/3D parity and deterministic board/map checks;
- add the timer design only after each timeout phase has an approved legal
  automatic transition;
- audit hosting/payload boundaries already listed in its current plan.

Catan's board, maps, and 3D mode are implementation-specific. Shared work should
not simplify or distort its board geometry, setup, or trading flows merely to
make the code uniform.

## Verification matrix

Run commands from the repository root.

### Per-game commands

| Game | Focused tests | Simulation minimum | Sub-path build |
| --- | --- | --- | --- |
| Catan | `npm test -w @boga/catan` | Min/max players and representative map variants with fixed seeds | `BASE_PATH=/catan/ npm run build -w @boga/catan` |
| Sixnimmt | `npm test -w @boga/sixnimmt` | 2-player and 10-player fixed-seed games | `BASE_PATH=/sixnimmt/ npm run build -w @boga/sixnimmt` |
| Rails | `npm test -w @boga/rails` | 2-player and 5-player fixed-seed games | `BASE_PATH=/rails/ npm run build -w @boga/rails` |
| Love Letter, for shared regressions | `npm test -w @boga/love-letter` | 2-player and 4-player fixed seeds | `BASE_PATH=/love-letter/ npm run build -w @boga/love-letter` |

Add `-- <file>` to the npm test command for a single file while iterating.
Always finish a shared-package change with:

```sh
npm test
npm run build
```

If a browser-related issue is fixed, verify the live unified deployment rather
than treating a standalone Vite screenshot as final:

```sh
just local-up --force
```

At each audit checkpoint, verify:

- entrance and lobby;
- a representative early-game state;
- a required multi-step choice;
- reconnect with state intact;
- round/game results;
- English and Vietnamese;
- 2D and 3D where available;
- 1440 x 900, 1024 x 768, 844 x 390, and 390 x 844.

### Evidence required for each fixed P0/P1 item

- a deterministic unit, socket, or component test that fails before the fix;
- a short reproduction description and seed/state fixture;
- the relevant rule/public-information rationale;
- focused validation output;
- browser evidence when the defect is visible or interactive;
- related docs updated in the same change;
- a full-suite result when shared packages changed.

## Status and tracking rules

Use only these statuses:

| Status | Meaning |
| --- | --- |
| `Todo` | Verified and ready, with dependencies met only when execution starts |
| `Doing` | Active implementation |
| `Blocked` | Correctly specified but waiting on an external owner/input/art/legal decision |
| `Done` | Every documented acceptance check passed |
| `Dropped` | Rejected as incorrect, obsolete, or superseded, with one-line rationale |

Rules:

- The tracker is the only status source.
- Milestone files hold problem, evidence, implementation plan, dependencies,
  tests, and "Done when" checks.
- Do not mark shared work `Done` until every affected consumer is verified.
- Keep app-specific blocked work visible; do not hide it in a shared blocked
  item.
- If verification exposes a broader issue, split it into a new stable item
  rather than expanding an unrelated item's meaning.

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Copied Love Letter assumptions create false findings | Require code/probe/browser evidence before accepting a per-game item |
| Shared change breaks every game | Change behind explicit package contracts, add package tests, and run all workspaces |
| State migration destroys or strands live rooms | Stepwise migration, sanitized old fixtures, strict post-migration validation, and atomic writes |
| Timer chooses an illegal or unfair action | Timeout transition stays in the game rules engine and must be a normal legal move |
| UI extraction erases game-specific UX | Extract only repeated primitives; keep layout, board geometry, terms, and art local |
| Privacy test checks only field names | Assert values, nested payloads, logs, legal metadata, and real socket recipients |
| Accessibility automation misses interaction defects | Pair axe with keyboard, focus, touch, zoom, and real-browser walkthroughs |
| Existing plans drift or conflict | Reconcile IDs/status in M0 and never maintain two status trackers for one finding |
| Documentation becomes stale after implementation | Include rule/README/audit updates in every feature's definition of done |
| Large scope delays blockers | Fix P0/P1 shared and app-local issues before P2/P3 polish |

## Recommended first execution batch

After this plan is accepted:

1. Audit the current reducer, redaction, validator, and multiplayer tests for
   Sixnimmt, Catan, and Rails without editing behavior.
2. Produce a compact finding matrix with `verified`, `not present`, `blocked`, and
   `not audited` states.
3. Promote only verified P0/P1 findings into the respective existing/new plans.
4. Group shared root causes into package changes.
5. Resolve the migration/versioning and timer-policy decisions before any state
   shape or lifecycle work.
6. Implement one P0/P1 shared fix and verify all games to confirm the workflow.
7. Then run each game's M1-M6 sequence independently, sharing package work but
   retaining game-owned rules and evidence.

The first batch should produce audit documents and reproducible failures, not a
large combined code change.
