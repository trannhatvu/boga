# M1: Blockers

Goal: no game can stall, the main buttons look like buttons, and the rules
match the published game. Status is tracked in
[IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

---

## LL-01: Style the Play button, dialog buttons and panels

**P0 · Size S · Depends on: none**

**Problem.** Love Letter uses `.panel`, `.btn-brass` and `.btn-wood`, but no
stylesheet it loads defines them. The **Play card** button renders as plain
text, and the dialog buttons and rail panels have no borders or background.

**Evidence.**
- The classes are used in:
  - [Game.tsx](../../src/ui/Game.tsx#L139) (rail panels)
  - [Game.tsx](../../src/ui/Game.tsx#L163) (Play button)
  - [Table.tsx](../../src/ui/Table.tsx#L15)
  - [TargetDialog.tsx](../../src/ui/TargetDialog.tsx)
  - [Dialogs.tsx](../../src/ui/Dialogs.tsx)
- They are defined only in
  [rails/src/styles.css](../../../rails/src/styles.css#L68).
- The shared theme `packages/game-theme/theme.css` does not have them.

**Fix.**
1. Define `.panel`, `.btn-brass` and `.btn-wood` (with hover, active and
   disabled states) in the `@layer components` block of
   `apps/love-letter/src/styles.css`, copying the Rails definitions.
2. Give a disabled `.btn-brass` a clearly muted look that still reads as a
   button.
3. LL-36 later moves these into the shared theme and deletes the local copy.

**Done when**
- [x] The Play button, the dialog buttons (Cancel, Play, Start next round,
      Close) and the rail panels have the walnut-and-brass look at
      1440×900 and 390×844.
- [x] A disabled Play button is visibly disabled but still recognizable as a
      button.
- [x] The README screenshots are recaptured with `just screenshots love-letter`.

**Result.** Defined once in the shared theme (done together with LL-36) rather than as a local copy. Disabled brass buttons are greyed.

---

## LL-02: Keep a way to reach "Start next round" after closing results

**P0 · Size S · Depends on: none**

**Problem.** The results dialog opens only when the phase or round changes. If
the host closes it, nothing on screen can reopen it, and **Start next round**
exists only inside it. The match cannot continue without a page refresh.

**Evidence.** [Game.tsx](../../src/ui/Game.tsx#L49): the effect depends on
`[view.phase, view.round]`. The top bar has no results or scores button.

**Fix.**
1. When `view.legal.nextRound` is true, show **Start next round** in the
   Actions panel as well as in the dialog.
2. Add a Scores/Results button to the top bar (a trophy icon through
   `IconButton`) that reopens the results dialog. Make it available in every
   phase, since the scores are useful mid-round too.
3. During `roundOver` and `finished`, change the Actions panel text from
   "Waiting for …" to the round result.

**Done when**
- [x] Closing the results dialog still leaves the host a visible **Start next
      round** control.
- [x] Any player can reopen the results or scores at any time.
- [x] A test (component or browser) covers closing the dialog and then
      starting the next round.

**Result.** The Scores button in the top bar reopens the results at any time, and **Start next round** is also in the Actions panel, so it no longer lives only in the dialog. Covered by `src/__tests__/screen.test.tsx`. There is no jsdom in the repo, so the click path was verified in the browser instead: a scripted 3-player match closed every results dialog first and started all 10 following rounds from the Actions panel.

---

## LL-03: Let a connected player start the next round when seat 0 is offline

**P1 · Size S · Depends on: none**

**Problem.** Only seat 0 can start the next round. If seat 0 disconnects
between rounds, nobody can continue. Seat 0 can also differ from the lobby
`hostId` if the host changed before the game started, so the "Waiting for the
host" text can point at the wrong person.

**Evidence.**
- [rules.ts](../../shared/rules.ts#L372) and
  [rules.ts](../../shared/rules.ts#L142) check `player.seat !== 0`.
- A probe with seat 0 offline: seats 1 and 2 were both refused.

**Fix.**
1. In `shared/rules.ts`, add `nextRoundStarter(state)`. It returns the
   lowest-seat player with `connected === true`, falling back to seat 0 if
   nobody is connected. The shared store already keeps `players[].connected`
   up to date in the state.
2. Use it in both `legalMoves` (`nextRound`) and `applyAction`
   (`'nextRound'`).
3. Rename the error to `Only {name} can start the next round.` (or keep a
   fixed message and map it in LL-23). Update the results text to name the
   player who can start.

**Done when**
- [x] With seat 0 offline, the lowest connected seat sees and can use **Start
      next round**.
- [x] Two players can never both start the next round. The second request is
      rejected and changes nothing.
- [x] A rules test covers seat 0 offline, and a socket test covers the
      handover after a disconnect.

**Result.** `nextRoundStarter()` in `shared/rules.ts` (lowest connected seat, else seat 0). The error is now "You cannot start the next round." and the interface names who is expected to start. Tests: `rules.test.ts` and the handover test in `multiplayer.test.ts`.

---

## LL-04: Reject moves `legalMoves` does not offer (self-targets)

**P1 · Size S · Depends on: none**

**Problem.** When no opponent can be targeted, `applyAction` still accepts
`targetId === playerId` for any card, and accepts a `guess` too. A client that
skips the interface can play a Guard on itself naming its own card and be
eliminated. The log also shows nonsense such as "Ann played Handmaid on Ann".
This breaks the invariant that `applyAction` accepts exactly what
`legalMoves` offers.

**Evidence.**
- [rules.ts](../../shared/rules.ts#L275):
  `if (!needsTarget && action.targetId && action.targetId !== playerId)`.
- A probe: a self-targeted Guard naming Princess was accepted and eliminated
  the player.

**Fix.**
1. If a card has no eligible targets, reject any `targetId` or `guess`.
2. If a card is not a Guard, reject any `guess`.
3. Only record `targetId` and `guess` in the event when the effect used them.

**Done when**
- [x] `applyAction` rejects every action that `legalMoves` does not list,
      including self-targets for Guard, Priest, Baron and King, and stray
      guesses.
- [x] LL-28's property test passes.

**Result.** Stray targets and guesses are rejected, and the event only records a target the effect used. A new error, "Only a Guard can name a card.", is translated.

---

## LL-05: Put one card aside face down at every player count

**P1 · Size S · Depends on: none**

**Problem.** The published game removes one card face down at every player
count. A Prince played on the last turn therefore always has a replacement to
draw. This implementation (copied from the reference) removes a card only in
2-player games. In 3–4 player games, a Prince played on an empty deck
eliminates its target, which hands that player an unearned win.

**Evidence.**
- [rules.ts](../../shared/rules.ts#L42) sets the face-down card only for 2
  players.
- [rules.ts](../../shared/rules.ts#L185) eliminates when there is nothing to
  draw.
- A probe over 400 seeds per count:

  | Players | Rounds with this elimination |
  | --- | --- |
  | 3 | 55 of 3,584 (1.5%) |
  | 4 | 220 of 3,109 (7.1%) |

**Fix.**
1. In `startRound`, always set aside the top card face down. The deck after
   dealing becomes 13 cards for 2 players, 12 for 3 and 11 for 4.
2. Keep the "nothing to draw, so eliminate" branch as a fallback that should
   never run, and add a comment saying so.
3. Saved games stay compatible. `setAside` already exists in the state, and the
   save check counts it, so 3–4 player saves with `setAside: null` still load.
4. Update the rules spec, the README rule list, and the Vietnamese guide setup
   line ("Trong ván 2 người…") to say the card is set aside at every player
   count.

**Done when**
- [x] `createGame` sets aside one face-down card for 2, 3 and 4 players.
- [x] The probe reports 0 empty-deck Prince eliminations at every count.
- [x] The face-down card shows on the table for every player count.
- [x] The spec, README and Vietnamese guide are updated.

**Result.** One card is always set aside. After the set-aside, the deal and the first player's draw, the deck holds 9, 11 or 10 cards for 2, 3 or 4 players (the 2-player count includes the three face-up cards removed by LL-19). A fresh 400-seed probe per player count found a Prince played on an empty deck 42, 109 and 327 times and **0** eliminations from it (before the fix: 55 and 220 eliminations at 3 and 4 players). A saved round from before this change keeps `setAside: null` for that round only.
