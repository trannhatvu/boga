# Bang! improvement plan

**Status:** First release audited; blocking work remains open

**Audit:** [AUDIT.md](./AUDIT.md)

**Audit baseline:** `87298ba`, 2026-12-01

The stable finding IDs below match the audit. Status is updated only in this
file. Every milestone has a detailed checklist under
[improvements/](./improvements/).

## Working rules

- Do not mark the adaptation complete until a human can finish all required
  phases without a developer action.
- `applyAction` is the only rules authority, and `legalMoves` must describe
  exactly what it accepts without exposing hidden values.
- Every produced state must pass `isGameState` and keep all 84 canonical cards
  in exactly one place.
- Do not add state fields without a versioned migration.
- A disconnected required player must pause the room; the engine must not
  fabricate a rules choice.
- Resolve rule ambiguities from the authoritative source and record them in
  the rules specification before implementation.
- Copying the reference assets remains blocked on provenance or replacement.

## Milestones

| Milestone | Goal | File |
| --- | --- | --- |
| M1 | Safe terminal state, legal-move contract and privacy | [M1-blockers.md](./improvements/M1-blockers.md) |
| M2 | Complete card, character, damage, death and win rules | [M2-rules.md](./improvements/M2-rules.md) |
| M3 | Saveable states, reconnect and shared pause behavior | [M3-persistence.md](./improvements/M3-persistence.md) |
| M4 | Complete human play through every legal phase and result | [M4-client.md](./improvements/M4-client.md) |
| M5 | I18n, media, accessibility and responsive evidence | [M5-ux.md](./improvements/M5-ux.md) |
| M6 | Rule, privacy, persistence and client regression matrix | [M6-tests.md](./improvements/M6-tests.md) |
| M7 | Rules/docs alignment and asset provenance | [M7-docs-assets.md](./improvements/M7-docs-assets.md) |

## Severity and size

- **P0:** breaks normal play or exposes protected information.
- **P1:** wrong rules, a liveness risk or a major missing invariant.
- **P2:** quality, usability, localization or evidence gap.
- **P3:** cleanup or polish.
- **S:** under an hour. **M:** up to half a day. **L:** longer.

## Tracker

| ID | Item | Sev | Size | Milestone | Depends on | Cross-game | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| BG-01 | Preserve `finished` after the winning transition | P0 | S | M1 | - | CG-08 | Done |
| BG-02 | Remove opponent hidden-card IDs from legal metadata | P0 | M | M1 | BG-03 | CG-05 | Done |
| BG-03 | Redesign legal metadata for every required phase | P0 | M | M1 | - | CG-02 | Done |
| BG-04 | Make `legalMoves` and `applyAction` symmetric | P1 | M | M1 | BG-03 | CG-02 | Done |
| BG-05 | Publish the Sheriff and stop false Renegade labels | P1 | S | M1 | - | - | Done |
| BG-06 | Complete and pin all 16 character abilities | P1 | L | M2 | BG-03 | - | Doing |
| BG-07 | Complete damage, Beer, death, bounty and penalty rules | P1 | L | M2 | BG-01 | - | Doing |
| BG-08 | Pin exact deck composition and card effects | P1 | M | M2 | - | CG-03 | Doing |
| BG-09 | Define team winners and role-reveal results | P1 | M | M2 | BG-07 | CG-08 | Done |
| BG-10 | Make every reachable state valid and reloadable | P1 | M | M2 | BG-06, BG-07 | CG-03 | Doing |
| BG-11 | Validate canonical cards, phases, references and winners | P1 | L | M3 | BG-10 | CG-06 | Doing |
| BG-12 | Version and migrate the complete state shape | P1 | M | M3 | BG-10 | CG-06 | Doing |
| BG-13 | Pause for required disconnected players and expose host controls | P1 | M | M3 | BG-03 | CG-07, CG-16 | Done |
| BG-14 | Cover reconnect, stale sockets and phase handoff | P1 | M | M3 | BG-13 | CG-07 | Done |
| BG-15 | Render every required decision phase | P0 | L | M4 | BG-03, BG-06 | - | Done |
| BG-16 | Add real target, replacement and response-card choices | P1 | M | M4 | BG-03 | - | Done |
| BG-17 | Add results, exit, pause and action-error UI | P1 | M | M4 | BG-01, BG-13 | CG-08 | Done |
| BG-18 | Show public discard, identities and useful event text | P2 | M | M4 | BG-05 | - | Doing |
| BG-19 | Integrate card, role and character art through `appUrl` | P2 | M | M5 | BG-28 | - | Done |
| BG-20 | Wire global music and persistent sound cues | P2 | M | M5 | BG-28 | - | Done |
| BG-21 | Complete English/Vietnamese copy and server errors | P1 | M | M5 | BG-07 | - | Todo |
| BG-22 | Fix modal focus, keyboard, Escape and ARIA behavior | P2 | M | M5 | - | CG-12 | Todo |
| BG-23 | Verify 1440, 1024, 844 and 390 viewports | P2 | M | M5 | BG-15 | - | Done |
| BG-24 | Add rule, character, symmetry and multi-seed simulation tests | P1 | L | M6 | BG-10 | CG-02, CG-03 | Done |
| BG-25 | Add third-player privacy and broken-save matrices | P1 | L | M6 | BG-02, BG-11 | CG-05, CG-06 | Todo |
| BG-26 | Add client tests for every legal phase and recovery path | P1 | M | M6 | BG-15, BG-17 | - | Todo |
| BG-27 | Redact and capture current screenshots in all viewports | P2 | M | M7 | BG-23 | - | Done |
| BG-28 | Resolve copied asset/source provenance or replace assets | P1 | M | M7 | - | - | Done |
| BG-29 | Align the rules spec, README, help and deviations | P2 | M | M7 | BG-06, BG-07 | - | Todo |
| BG-30 | Remove dead phases, state fields and unused dependencies | P3 | M | M7 | BG-12 | - | Todo |
| BG-31 | Make character draft and 1024px tabletop board-first | P2 | M | M5 | BG-15 | - | Done |
| BG-32 | Contain and wrap every phone response/action control | P1 | S | M5 | BG-17 | - | Done |
| BG-33 | Collapse sparse portrait board areas while a decision is active | P2 | S | M5 | BG-15 | - | Done |
| BG-34 | Put pending response context before the hand | P1 | S | M5 | BG-16 | - | Done |
| BG-35 | Scroll the portrait hand as small 2:3 cards | P2 | S | M5 | BG-19 | - | Done |
| BG-36 | Highlight only cards that legally answer the pending action | P1 | M | M5 | BG-16 | - | Done |
| BG-37 | Capture normal, response, discard and result phases on phones | P2 | M | M5 | BG-23, BG-31 | - | Doing |
| BG-38 | Pin Your hand and Actions inside the tablet rail bounds | P1 | S | M5 | BG-15, BG-32 | - | Done |
| BG-39 | Keep rank and suit on one readable compact corner line | P2 | S | M5 | BG-19 | - | Done |
| BG-40 | Size character and role text panels to their actual text | P2 | S | M5 | BG-31 | - | Done |

## Progress

| Milestone | Items | Done |
| --- | ---: | ---: |
| M1 | 5 | 5 |
| M2 | 5 | 2 |
| M3 | 4 | 2 |
| M4 | 4 | 3 |
| M5 | 14 | 10 |
| M6 | 3 | 1 |
| M7 | 4 | 2 |
| **Total** | **39** | **23** |

## Open blockers


## Verification for every milestone

Run the focused checks after each milestone:

```sh
npm test -w @boga/bang
npm run simulate -w @boga/bang -- 1 4
npm run simulate -w @boga/bang -- 2 5
npm run simulate -w @boga/bang -- 3 6
npm run simulate -w @boga/bang -- 4 7
BASE_PATH=/bang/ npm run build -w @boga/bang
node .github/skills/adapt-reference-game/scripts/check-integration.mjs bang
```

If a change touches `packages/`, also run the root `npm test` and
`npm run build`.
