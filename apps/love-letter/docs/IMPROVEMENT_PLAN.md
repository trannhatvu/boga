# Love Letter improvement plan

This tracks the fixes for the findings in [AUDIT.md](./AUDIT.md). Each item has
a stable ID (`LL-xx`). The details for each milestone are in its own file under
[improvements/](./improvements/).

## How to track

- **This table is the only place for status.** Change the Status cell to
  `Todo`, `Doing`, `Done`, `Blocked` (waiting on something only the owner can provide) or `Dropped`. The milestone files hold the details
  and the "Done when" checklists, not the status.
- Work through the milestones in order. M1 fixes the problems that stall or
  break a game. M2 has to land before anything that changes the saved state.
- Mark an item `Done` only when every box in its "Done when" list is ticked.
- If a finding turns out to be wrong, mark it `Dropped` and add one line of
  explanation in its milestone file.
- Before marking a milestone done, run:

  ```sh
  npm test -w @boga/love-letter
  npm run simulate -w @boga/love-letter -- 1 2
  npm run simulate -w @boga/love-letter -- 2 4
  BASE_PATH=/love-letter/ npm run build -w @boga/love-letter
  node .github/skills/adapt-reference-game/scripts/check-integration.mjs love-letter
  ```

  If a change touches `packages/`, run the full `npm test` and `npm run build`
  too.

**Size**: S is under an hour, M is up to half a day, L is longer.

**Severity**:

- **P0**: breaks a normal game or the core interface.
- **P1**: wrong rules, a stall risk, or a major gap.
- **P2**: quality issue.
- **P3**: polish.

## Milestones

| Milestone | Goal | File |
| --- | --- | --- |
| M1 | No stalls; main buttons styled; rules match the published game | [M1-blockers.md](./improvements/M1-blockers.md) |
| M2 | Saved games can be upgraded safely | [M2-persistence.md](./improvements/M2-persistence.md) |
| M3 | The table shows what players need to deduce | [M3-table-and-feedback.md](./improvements/M3-table-and-feedback.md) |
| M4 | Complete public log and 2-player setup | [M4-rules-and-log.md](./improvements/M4-rules-and-log.md) |
| M5 | Full Vietnamese and keyboard/screen-reader use | [M5-i18n-accessibility.md](./improvements/M5-i18n-accessibility.md) |
| M6 | Tests that catch rule and privacy regressions | [M6-tests.md](./improvements/M6-tests.md) |
| M7 | Licensing, docs, shared theme and assets | [M7-docs-legal-assets.md](./improvements/M7-docs-legal-assets.md) |

## Tracker

| ID | Item | Sev | Size | Milestone | Depends on | Status |
| --- | --- | --- | --- | --- | --- | --- |
| LL-01 | Style the Play button, dialog buttons and panels | P0 | S | M1 | | Done |
| LL-02 | Keep a way to reach "Start next round" after closing results | P0 | S | M1 | | Done |
| LL-03 | Let a connected player start the next round when seat 0 is offline | P1 | S | M1 | | Done |
| LL-04 | Reject moves `legalMoves` does not offer (self-targets) | P1 | S | M1 | | Done |
| LL-05 | Put one card aside face down at every player count | P1 | S | M1 | | Done |
| LL-06 | Add a state version and migration hook | P1 | M | M2 | | Done |
| LL-07 | Close gaps in the saved-state check | P2 | S | M2 | LL-06 | Done |
| LL-08 | Seat opponents around the table with their discards and status | P1 | L | M3 | LL-01 | Done |
| LL-09 | Banner for the last play, highlighted when you are the target | P1 | M | M3 | LL-18 | Done |
| LL-10 | Keep the hand and Play button visible on phones in portrait | P1 | M | M3 | LL-08 | Done |
| LL-11 | Use a real card-back design | P1 | S | M3 | | Done |
| LL-12 | Show the token target in player chips | P2 | S | M3 | | Done |
| LL-13 | No preselected guess in the Guard dialog | P2 | S | M3 | | Done |
| LL-14 | Mark private notes as out of date | P2 | M | M3 | | Done |
| LL-15 | Fewer clicks per turn (auto-draw, tap to play) | P2 | M | M3 | | Done |
| LL-16 | Card animations; sound only after the first action | P2 | M | M3 | LL-08 | Done |
| LL-17 | Keep the top bar tidy at narrow widths (no stray button row) | P3 | S | M3 | | Done |
| LL-18 | Log forced discards, eliminated cards and round starts | P1 | M | M4 | LL-06 | Done |
| LL-19 | 2-player games: remove three cards face up | P2 | M | M4 | LL-05, LL-06 | Done |
| LL-20 | Results: real win reason and tie-break totals | P2 | S | M4 | LL-18 | Done |
| LL-21 | Remove unreachable protection branches | P3 | S | M4 | LL-04 | Done |
| LL-22 | Don't reveal the survivor's hand after an elimination win | P3 | S | M4 | | Done |
| LL-23 | Translate every server error | P1 | S | M5 | | Done |
| LL-24 | Dialog focus handling and Escape | P2 | M | M5 | | Done |
| LL-25 | Fix screen-reader labels, toast role and stray span | P2 | S | M5 | | Done |
| LL-26 | Wording clean-up (lobby label, help text, tooltips) | P3 | S | M5 | | Done |
| LL-27 | Translated card names on the art | P3 | M | M5 | | Blocked |
| LL-28 | Property test: `legalMoves` matches `applyAction` | P1 | M | M6 | LL-04 | Done |
| LL-29 | Test the missing rule cases | P1 | M | M6 | LL-05 | Done |
| LL-30 | Socket test: a third player never sees private reveals | P1 | S | M6 | | Done |
| LL-31 | Test that the save check rejects each broken invariant | P2 | M | M6 | LL-07 | Done |
| LL-32 | Interface tests for legal-move rendering | P2 | M | M6 | LL-08 | Done |
| LL-33 | Add a Love Letter trademark notice | P1 | S | M7 | | Done |
| LL-34 | Record the card art and logo origin | P1 | S | M7 | | Blocked |
| LL-35 | List deviations from the published game in the rules spec | P2 | S | M7 | LL-05, LL-19 | Done |
| LL-36 | Move the button and panel classes into the shared theme | P2 | M | M7 | LL-01 | Done |
| LL-37 | Serve card art as AVIF or WebP | P3 | S | M7 | | Done |
| LL-38 | Turn timer or skip for disconnected players (all games) | P3 | L | M7 | | Todo |
## Progress

| Milestone | Items | Done |
| --- | --- | --- |
| M1 | 5 | 5 |
| M2 | 2 | 2 |
| M3 | 10 | 10 |
| M4 | 5 | 5 |
| M5 | 5 | 4 |
| M6 | 5 | 5 |
| M7 | 6 | 4 |
| **Total** | **38** | **35** |

## Open items

- **LL-27** Blocked: needs name-free or Vietnamese card art.
- **LL-34** Blocked: needs the author and license terms of the card art and logo.
- **LL-38** Todo: a shared turn timer or skip needs a design for every game.

## Already done (first release)

- Deterministic 2–4 player rules; all 16 cards tracked on every move.
- The server decides every move; reconnect works; each player sees only what
  they may know.
- Strict saved-state check; corrupt saves are rejected.
- English and Vietnamese interface using the shared entrance, lobby and top bar.
- Supplied card art and logo; Vietnamese rules guide.
- Bot simulations at 2 and 4 players; multiplayer and persistence tests.
