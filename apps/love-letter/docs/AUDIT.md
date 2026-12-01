# Love Letter audit

Audit date: 2026-12-01. Scope: everything under `apps/love-letter/`, plus the
Boga surfaces it depends on (shared theme, root `LICENSE`, screenshot tooling).

The fixes are tracked in [IMPROVEMENT_PLAN.md](./IMPROVEMENT_PLAN.md). Finding
IDs (`LL-xx`) are the same in both files.

> **Status (2026-12-01):** this report describes the app as it was when it was
> audited. 35 of the 38 findings have since been fixed; LL-27 and LL-34 are
> blocked on the art owner and LL-38 needs a design for every game. The
> tracker has the current status of each item.

## Method

- Read every source, test and doc file in the app.
- Compared the rules with the published 2012 game, the Vietnamese guide
  ([LOVE_LETTER_RULES_VI.md](./LOVE_LETTER_RULES_VI.md)) and the reference
  implementation.
- Ran probes against the rules engine:
  - 1,200 bot games: 400 seeds at each of 2, 3 and 4 players.
  - Hand-built states for the edge cases.
- Checked the live build in a browser at 1440×900, 1024×768, 844×390 and
  390×844, in English and Vietnamese.
- Ran the existing checks:
  - `npm test -w @boga/love-letter`: 24 tests pass.
  - Simulations at 2 and 4 players finish with every card accounted for.
  - The integration check reports 73 OK, 0 warnings.

## Summary

The core is sound. The server decides every move, the rules engine is pure and
seeded, and opponents' hands, the deck order and the RNG state never reach a
client. All 16 cards are tracked on every move. Saved games are validated
strictly and survive a restart.

The serious problems are elsewhere:

- The interface leaves out key game information.
- Two interface bugs can stall a game.
- One rule deviates from the published game.
- One rule-engine shortcut accepts a move the interface never offers.

| Area | Rating | Main issue |
| --- | --- | --- |
| Rules correctness | Good, with gaps | LL-04 self-target loophole; LL-05 Prince eliminates on an empty deck |
| Hidden information | Strong | No leaks found; the third-party socket test is still missing (LL-30) |
| Persistence | Good | No state version, so changing the state shape will stop the server (LL-06) |
| Liveness | Weak | LL-02 and LL-03 can stall a match |
| Gameplay interface | Weak | Unstyled main button (LL-01); no opponent discard rows (LL-08) |
| Localization | Fair | 8 server errors appear in English in Vietnamese mode (LL-23) |
| Accessibility | Fair | No dialog focus handling; wrong section labels |
| Tests | Fair | Only basic socket and client coverage; no legal-move symmetry test |
| Docs and legal | Fair | No trademark notice; card art origin not recorded |

Severity scale:

- **P0**: breaks a normal game or the core interface.
- **P1**: wrong rules, a stall risk, or a major gap.
- **P2**: quality issue.
- **P3**: polish.

## What works well

- `applyAction` copies the state first and applies a move in one pure step, so
  a rejected action changes nothing.
- The RNG seed is stored in the game state, so the same seed always produces
  the same game.
- `viewFor` sends only the viewer's own hand. Priest and Baron reveals go only
  to the players involved.
- The saved-state check confirms all 16 cards are present, plus phase, hand
  sizes, token counts and player IDs.
- The app uses the shared server, client, entrance, lobby and top bar, and
  global language and music settings, with no special cases in shared packages.

## Findings

### P0: breaks play or the core interface

**LL-01: the main buttons and panels have no styling.**
- `.panel`, `.btn-brass` and `.btn-wood` are defined only in
  [rails/src/styles.css](../../rails/src/styles.css#L68), not in the shared
  theme. The board UI guide calls them shared classes
  ([boardgame-ui.instructions.md](../../../.github/instructions/boardgame-ui.instructions.md#L71)).
- As a result, the **Play card** button renders as plain text
  ([Game.tsx](../src/ui/Game.tsx#L163)). The same applies to the dialog buttons
  and the rail panels.
- The desktop screenshot shows it.

**LL-02: closing the results dialog strands the host.**
- The results dialog opens only when the phase or round changes
  ([Game.tsx](../src/ui/Game.tsx#L49)).
- If the host closes it, nothing on screen can reopen it, and **Start next
  round** lives only inside it. The match cannot continue until a page refresh.

### P1: wrong rules, stall risk, major gaps

**LL-03: only seat 0 can start the next round.**
- The check is in [rules.ts](../shared/rules.ts#L372) and
  [rules.ts](../shared/rules.ts#L142).
- A probe with seat 0 offline confirmed nobody else can start the next round,
  so the match stalls.
- Seat 0 can also differ from the lobby's `hostId` after the host changed
  before the game started.

**LL-04: `applyAction` accepts a self-target the interface never offers.**
- When every opponent is protected, a Guard, Priest, Baron or King played on
  yourself is accepted ([rules.ts](../shared/rules.ts#L275)).
- A probe confirmed a self-targeted Guard naming your own card eliminates you.
- This breaks the rule that `legalMoves` and `applyAction` must agree.

**LL-05: Prince eliminates its target when the deck is empty, in 3–4 player games.**
- The published game puts one card aside face down at every player count, so a
  Prince always has a replacement card to draw.
- Here a card is put aside only in 2-player games
  ([rules.ts](../shared/rules.ts#L42)), so `drawInto` eliminates the target
  instead ([rules.ts](../shared/rules.ts#L185)).
- In 400-seed bot games this happened in 55 of 3,584 three-player rounds (1.5%)
  and 220 of 3,109 four-player rounds (7.1%).

**LL-06: saved games have no version.**
- The state has no version number and no `migrate` hook. The unified server
  stops when it finds an invalid save.
- LL-18 and LL-19 change the state shape and need a migration first.

**LL-08: opponents' discards are not shown.**
- In Love Letter, each player's discards are the main information for working
  out what they hold.
- The view already sends `players[].discards`
  ([redact.ts](../shared/redact.ts#L61)), but the interface never shows them.
- The felt shows only the deck, the top discard and the face-down card;
  opponents appear only as top-bar chips.

**LL-09: you are not told what happened to you.**
- When an opponent plays Guard, Baron, King or Prince on you, only the event
  log says so.
- There is no banner for the last play and no highlight when you are the
  target.

**LL-10: on phones in portrait, your hand is below the fold.**
- The board takes at least 55% of the screen height
  ([styles.css](../src/styles.css#L491)), so on your turn you must scroll to
  see your card and the Play button.

**LL-11: the card back is a portrait.**
- `back.png` shows a woman in a ball gown, so the deck and the face-down card
  look like a face-up character card
  ([Table.tsx](../src/ui/Table.tsx#L25)).

**LL-18: the event log leaves out public information.**
- Play events ([types.ts](../shared/types.ts#L31)) do not record which card a
  Prince forced the target to discard, which card an eliminated player
  revealed, or when a round starts.

**LL-23: eight server errors are not translated.**
- They appear in English when the interface is in Vietnamese: `You cannot draw
  now.`, `There are no cards left to draw.`, `That card has no legal target.`,
  `The round is not over.`, `Only the host can start the next round.`, `The
  match is over.`, `You are not in this game.`, and the shared `The game has
  not started.`

**LL-28 to LL-30: important tests are missing.**
- No property test checks that `legalMoves` and `applyAction` agree. LL-04
  would have been caught by one.
- Several rule cases have no tests (listed under LL-29).
- No socket test checks that a third player never receives Priest or Baron
  reveals.

**LL-33: there is no trademark notice.**
- The game uses the commercial name "Love Letter" (AEG, designed by Seiji
  Kanai). `LICENSE` has a notice for CATAN only
  ([LICENSE](../../../LICENSE#L31)).

**LL-34: the origin of the card art and logo is not recorded.**
- `LICENSE` says the art was supplied by the project owner
  ([LICENSE](../../../LICENSE#L59)), but not who made it or under what
  license.

### P2: quality

- **LL-07 Save check gaps.**
  - Each player's discards are not checked against the shared discard pile.
  - A face-down card in 3–4 player games is not rejected.
  - Match winners are checked with `some` instead of `every`
    ([rooms.ts](../server/rooms.ts#L209)).
- **LL-12 Token target hidden.** The target (for example "3 / 7") appears only
  in the results dialog.
- **LL-13 Guard choices preselected.** The Guard dialog preselects the first
  target and the first guess (Priest), so a quick click confirms a guess the
  player never chose ([TargetDialog.tsx](../src/ui/TargetDialog.tsx#L26)).
- **LL-14 Stale private notes.** A Priest or Baron note is never marked out of
  date after the seen player swaps, discards or plays.
- **LL-15 Too many clicks.** A turn takes four clicks: draw, select card, Play,
  confirm.
- **LL-16 Animation and sound.**
  - There is no card movement.
  - The card sound plays for every new event, including opponents' plays and
    plays before you have done anything. The board UI guide says sound cues
    should stay off until the player's first action
    ([sound.ts](../src/sound.ts#L80)).
- **LL-19 Missing 2-player setup.** The published 2-player game also removes
  three cards face up. That step is missing.
- **LL-20 Results detail.**
  - The results dialog works out the win reason from the survivors instead of
    reading it from the round-end event
    ([Dialogs.tsx](../src/ui/Dialogs.tsx#L159)).
  - It does not show the discard totals used to break ties.
- **LL-24 Dialog keyboard handling.** Dialogs do not move focus in, keep it
  inside, or return it when they close. The target dialog ignores Escape.
- **LL-25 Wrong labels for screen readers.**
  - The board section is labeled "Players" ([Game.tsx](../src/ui/Game.tsx#L190))
    and the table "Discard" ([Table.tsx](../src/ui/Table.tsx#L15)).
  - The error toast is a button with `role="alert"`
    ([Game.tsx](../src/ui/Game.tsx#L229)).
  - A leftover span reads out "en" or "vi" ([Dialogs.tsx](../src/ui/Dialogs.tsx#L196)).
- **LL-31 No save-check tests.** Nothing tests that the save check rejects each
  broken invariant.
- **LL-32 No interface tests.** No tests check that the interface shows only
  legal moves.
- **LL-35 Spec gap.** The rules spec does not list deviations from the
  published game. It describes the Prince empty-deck elimination as intended
  ([LOVE_LETTER_RULES_SPEC.md](./LOVE_LETTER_RULES_SPEC.md#L52)).
- **LL-36 Root cause of LL-01.** The shared button and panel classes are
  documented as shared but live only in Rails.

### P3: polish

- **LL-17 Top bar wraps.** At 1024px the top bar wraps onto two rows.
- **LL-21 Dead code.** The `targetWasProtected` branches can never run, because
  protected players are never valid targets
  ([rules.ts](../shared/rules.ts#L295)).
- **LL-22 Extra reveal.** After a win by elimination, the survivor's hand is
  still revealed. The tabletop game does not do this.
- **LL-26 Wording.**
  - The lobby Start label is a hard-coded `vi ? … : …` ternary
    ([Lobby.tsx](../src/ui/Lobby.tsx#L37)).
  - The English help text says "server-supplied choices"
    ([i18n.tsx](../src/i18n.tsx#L72)).
  - Every opponent chip's tooltip says "Your hand"
    ([Game.tsx](../src/ui/Game.tsx#L84)).
  - The fallback name is built from the "Waiting for" text
    ([Game.tsx](../src/ui/Game.tsx#L59)).
- **LL-27 English card names.** The card art has English names drawn into the
  image. Vietnamese captions cover this for now.
- **LL-37 Large images.** The card images total 1.7 MB of PNG. The homepage
  already serves AVIF and WebP.
- **LL-38 No turn timer.** A disconnected player stalls their turn. This
  affects every Boga game.

## Probe results

| Probe | Result |
| --- | --- |
| Prince eliminates on an empty deck (400 seeds per count) | 2p 0/4,033 rounds; 3p 55/3,584; 4p 220/3,109 |
| Self-targeted Guard when every opponent is protected | Accepted; the player eliminated themself |
| Next round with seat 0 offline, tried by seats 1 and 2 | Both refused |
| Love Letter server errors with no translation | 7 of 11, plus the shared `The game has not started.` |
| `.btn-brass`, `.btn-wood` and `.panel` defined for Love Letter | No; only in `apps/rails/src/styles.css` |
