# Cross-Game Mobile Top Bar Improvement Plan

**Status:** Implemented; verification complete
**Prepared:** 2026-12-01
**Scope:** Bang, Catan, Love Letter, Rails, and Sixnimmt
**Evidence:** 390x844 and 844x390 phone captures from the unified deployment

This plan replaces the inconsistent phone behavior of game headers with one
shared top-bar contract. It also covers Sixnimmt's app-local header, which is
the only game header that does not currently use `@boga/game-ui`'s `TopBar`.

This is a UI and shared-component change. It does not change game rules, room
state, redaction, actions, or saved-state formats.

## Problem statement

The current phone headers use several independent layouts:

- shared `TopBar` renders title, room, player strip, status, and all actions in
  one wrapping flex row;
- `PlayerStrip` moves below 700px, but its compact variant still includes
  optional score and statistics content;
- utility controls wrap into extra rows on narrow portrait and short landscape
  viewports;
- Rails, Catan, and Love Letter pass additional score, board, pause, and result
  controls that increase header width;
- Sixnimmt uses its own `.topbar`, `.topbar-meta`, `.topbar-status`, and
  `.topbar-spacer` CSS with separate responsive behavior.

Observed evidence:

- 390x844 portrait loses usable board height to multiple header rows;
- 844x390 landscape wraps utility controls into a second row;
- the fourth player can be partly hidden in a horizontal player strip;
- the action row is difficult to scan because labels and icons are mixed;
- the shared and Sixnimmt implementations have no one responsive contract.

## Target behavior

### Wide and desktop

- Preserve the existing title, room, player, status, and action order;
- keep the current controls visible;
- do not reduce board size merely to fit the desktop header.

### Phone portrait

- use at most two visual header rows;
- row one: title or room identity, turn/status, and overflow menu;
- row two: compact horizontally scrollable player strip;
- keep sound, the most important status, and the overflow menu visible;
- hide secondary player statistics unless the game must use them;
- never wrap utility buttons outside the two header rows.

### Phone landscape

- use one header row when 844x390 is available;
- keep title, room, turn/status, compact player strip, sound, and overflow menu
  together;
- allow only the player strip to scroll;
- keep header height below a fixed compact target of approximately 64px.

### Menu and controls

- use a shared overflow/menu primitive for the remaining utilities;
- keep sound and turn status outside the menu;
- put scores/help/log/language/music/board-view/exit in the menu unless a game
  has a required always-visible control;
- label every icon button through text, `aria-label`, or an associated visible
  label;
- support Escape, outside click, focus return, and an inert page only when the
  menu is a modal; do not make the menu modal if it is non-blocking.
- pause/resume/end controls remain conditionally visible and must not be
  silently hidden when the host needs them.

## Stable finding IDs

| ID | Item | Severity | Size | Status |
| --- | --- | --- | --- | --- |
| MTB-01 | Record a DOM/CSS baseline for every game header | P1 | S | Done |
| MTB-02 | Define a shared compact top-bar layout contract | P1 | M | Done |
| MTB-03 | Add a shared overflow/menu primitive | P1 | M | Done |
| MTB-04 | Add compact player-chip and active-player behavior | P1 | M | Done |
| MTB-05 | Migrate Bang to the final shared contract | P1 | S | Done |
| MTB-06 | Migrate Catan to the final shared contract | P1 | S | Done |
| MTB-07 | Migrate Love Letter to the final shared contract | P1 | S | Done |
| MTB-08 | Migrate Rails to the final shared contract | P1 | S | Done |
| MTB-09 | Replace Sixnimmt's custom header or wrap it with shared primitives | P1 | L | Done |
| MTB-10 | Add 390x844, 844x390, 1024x768 and 1440x900 evidence | P2 | M | Done |
| MTB-11 | Run full shared-package and all-workspace verification | P1 | M | Done |

## M1 - Baseline and contract

### MTB-01

**Goal:** prove exactly which header elements cause wrapping and height growth.

**Relevant files**

- `packages/game-ui/src/TopBar.tsx`
- `packages/game-ui/src/Players.tsx`
- `packages/game-ui/src/Buttons.tsx`
- `packages/game-ui/src/index.test.tsx`
- `apps/sixnimmt/src/ui/TopBar.tsx`
- `apps/sixnimmt/src/styles.css`

**Steps**

1. Start `just local-up --force`.
2. Capture the lobby and game screen for every game with:

   ```sh
   uv run --with selenium --with pillow python \
     .github/skills/boga-screenshots/scripts/capture_screenshots.py \
     --viewport 390x844 --game <id>
   uv run --with selenium --with pillow python \
     .github/skills/boga-screenshots/scripts/capture_screenshots.py \
     --viewport 844x390 --game <id>
   ```

3. Record, for every game and viewport:
   - header height;
   - number of header rows;
   - player-strip width and scroll range;
   - number and labels of visible utility controls;
   - board or table height below the header;
   - any clipping or horizontal page overflow.
4. Inspect the rendered DOM rather than judging only the screenshot.
5. Preserve baseline screenshots outside the committed source tree.

**Done when**

- [x] The header height and row count are recorded for all five games;
- [x] The first overflowing element is identified for each layout;
- [x] Phone portrait and phone landscape baseline screenshots exist;
- [x] The Sixnimmt custom-header and shared-header differences are listed.

### MTB-02

**Goal:** define one shared layout contract before changing components.

**Relevant files**

- `packages/game-ui/src/TopBar.tsx`
- `packages/game-ui/src/Players.tsx`
- `packages/game-theme/theme.css`
- `.github/instructions/boardgame-ui.instructions.md`

**Steps**

1. Decide the slot model:
   - identity: title and room;
   - players: horizontal strip;
   - status: turn and reconnect state;
   - primary actions: sound and other required controls;
   - overflow actions: every remaining utility.
2. Keep `children` compatibility during migration, or add explicit props only if
   the compatibility cost is lower.
3. Encode the portrait and landscape breakpoints in shared components rather
   than app-local CSS.
4. Keep desktop markup and slot order stable.
5. Prevent page-level horizontal overflow.

**Done when**

- [x] The new slots and fallback behavior are specified;
- [x] Desktop visual behavior has no intended change;
- [x] Portrait and landscape row rules are unambiguous;
- [x] The Sixnimmt migration strategy is selected.

## M2 - Shared components

### MTB-03

**Goal:** add a shared, accessible overflow menu.

**Relevant files**

- `packages/game-ui/src/Buttons.tsx`
- `packages/game-ui/src/TopBar.tsx`
- `packages/game-ui/src/index.ts`
- `packages/game-ui/src/index.test.tsx`

**Steps**

1. Extract an icon menu trigger and action-list primitive.
2. Accept localized labels and callbacks from the calling game.
3. Close on action, Escape, and outside pointer interaction.
4. Return keyboard focus to the trigger after dismissal.
5. Prevent duplicate menu IDs and expose `aria-expanded`, `aria-haspopup`, and
   `aria-controls`.
6. Keep pause controls outside or pinned by required-game policy.

**Done when**

- [x] The component renders ordered actions;
- [x] Keyboard open, close, Escape, and focus return are verified;
- [x] The menu has an accessible name and menu-item semantics;
- [x] Existing icon and text buttons remain compatible.

### MTB-04

**Goal:** make compact player chips readable and scrollable.

**Relevant files**

- `packages/game-ui/src/Players.tsx`
- `packages/game-ui/src/index.test.tsx`
- the game-specific `showStatsOnCompact` call sites

**Steps**

1. Define a compact chip containing avatar, truncated name, score or HP, and
   active/offline state.
2. Hide secondary badges and labels only when they are not decision-critical.
3. Keep `showStatsOnCompact` for games that still need the extra row.
4. Add fixed-width or scroll-snap behavior at compact widths.
5. Add an edge indicator or fading boundary to show that more players exist.
6. Bring the active or local player into view without moving page scroll.

**Done when**

- [x] A four-player strip has no clipped or unlabeled chips;
- [x] Horizontal keyboard and pointer scrolling work;
- [x] The active/local player remains reachable;
- [x] Existing desktop player badges and scores are unchanged.

## M3 - Game migration

### MTB-05 to MTB-09

**Goal:** migrate every game to the same contract without changing game rules.

**Bang**

- keep card and turn decisions below the board;
- keep the top-bar turn pill and sound control immediately visible;
- move log, help, music, language, pause, and exit into overflow where
  appropriate.

**Catan**

- keep room, turn, and reconnection state visible;
- keep board-view and pause controls in the overflow unless already required;
- preserve the player's Catan-specific rail/board layout.

**Love Letter**

- keep the compact two-player and 4-player strips readable;
- preserve the score/results control if it is needed for immediate play;
- verify the existing dialog sheet opens from the menu.

**Rails**

- keep route/ticket status controls from the shared header or migrate them only
  when they remain decision-critical;
- preserve board 2D/3D switching and last-round state;
- preserve the 844x390 board-first split.

**Sixnimmt**

- choose one of two implementations:
  1. replace app-local `TopBar` with the shared `TopBar` and shared player-strip
     primitives; or
  2. wrap the custom header and style it with shared tokens, but extract shared
     overflow behavior because this is duplicated with the other apps.
- preserve deal, turn, bull score, scores, help, language, pause, and exit
  behavior.
- keep Sixnimmt's separate player bar unless the shared strip is a measurable
  improvement.

**Done when**

- [x] Each game uses the shared menu behavior;
- [x] No game-specific header CSS remains solely to reproduce a generic wrap;
- [x] Every existing header callback remains reachable;
- [x] The Sixnimmt custom implementation no longer has two independent header
  contracts unless plan approval confirms the exception.

## M4 - Responsive and accessibility evidence

### MTB-10

**Steps**

1. Use the unified deployment, never standalone game ports.
2. At 390x844:
   - capture entrance, lobby, and a representative game view;
   - confirm at most two header rows;
   - confirm no utility or player-strip overflow.
3. At 844x390:
   - capture lobby and representative game view;
   - confirm one compact header row;
   - confirm the board remains usable.
4. At 1024x768:
   - compare against desktop behavior;
   - confirm no header wrapping or clipped players.
5. At 1440x900:
   - confirm the desktop header remains balanced;
   - keep live room codes and demo names out of committed screenshots.
6. Run keyboard and screen-reader checks on:
   - menu open/close;
   - language switch;
   - log/help/scores;
   - exit;
   - pause/resume/end;
   - active-player scrolling.

**Done when**

- [x] Four viewport types pass for all five games;
- [x] Each game has no page-level horizontal overflow;
- [x] Each game keeps essential status and controls visible;
- [x] Updated verification screenshots are preserved outside the source tree;
- [x] No live room codes or demo names appear in the verification captures.

## M5 - Regression and delivery

### MTB-11

**Steps**

1. Add shared `game-ui` tests for:
   - desktop slot order;
   - portrait and landscape classes;
   - overflow menu behavior;
   - compact player chip data;
   - active/offline/score/badge output.
2. Run package and app tests:

   ```sh
   npm test -w @boga/game-ui
   npm test -w @boga/bang
   npm test -w @boga/catan
   npm test -w @boga/love-letter
   npm test -w @boga/rails
   npm test -w @boga/sixnimmt
   ```

3. Run builds:

   ```sh
   npm run build
   BASE_PATH=/bang/ npm run build -w @boga/bang
   BASE_PATH=/catan/ npm run build -w @boga/catan
   BASE_PATH=/love-letter/ npm run build -w @boga/love-letter
   BASE_PATH=/rails/ npm run build -w @boga/rails
   BASE_PATH=/sixnimmt/ npm run build -w @boga/sixnimmt
   ```

4. Run `npm test` because `packages/game-ui` affects every game.
5. Run the integration check for each game.
6. Refresh documentation screenshots only after all UI changes are stable.
7. Stop the unified deployment after verification.

**Done when**

- [x] Shared component tests pass;
- [x] All five game test suites pass;
- [x] The full workspace test and build pass;
- [x] Sub-path builds pass;
- [x] Unified deployment health and game routes pass;
- [x] The plan statuses are updated from Todo to Done;
- [x] Final screenshot evidence is preserved in the session state.

## Implementation order

1. Baseline and measurements: MTB-01.
2. Shared contract and component API: MTB-02.
3. Shared menu and compact player strip: MTB-03, MTB-04.
4. Migrate one low-risk game first, preferably Bang or Love Letter.
5. Migrate Catan and Rails.
6. Migrate Sixnimmt only after the shared primitive and tests are stable.
7. Recheck every viewport and update screenshots.
8. Run the full workspace suite and build.
