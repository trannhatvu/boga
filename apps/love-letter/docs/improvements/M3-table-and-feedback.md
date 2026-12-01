# M3: Table and feedback

Goal: the table shows what players need to deduce, and every play is easy to
follow. Status is tracked in [IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

Follow [boardgame-ui.instructions.md](../../../../.github/instructions/boardgame-ui.instructions.md)
throughout. After each layout change, check 1440×900, 1024×768, 844×390 and
390×844.

---

## LL-08: Seat opponents around the table with their discards and status

**P1 · Size L · Depends on: LL-01**

**Problem.** Working out what opponents hold depends on what each of them has
discarded. The view already sends `players[].discards`, but the interface only
shows the top card of the shared discard pile. The felt is mostly empty: the
deck, one discard and the face-down card. Opponents appear only as small chips
in the top bar.

**Evidence.**
- [redact.ts](../../shared/redact.ts#L61) sends `discards`.
- Nothing under `src/` reads `.discards`.
- See the desktop screenshot.

**Fix.**
1. Put a seat around the felt for each opponent (top, left, right, depending on
   player count). Each seat shows:
   - name, colour, and tokens out of the target;
   - their face-down card(s), one or two backs;
   - their discards as an overlapping fan in play order, with values readable;
   - Protected (Hầu gái) and Eliminated states. Eliminated seats are greyed,
     with the revealed card face up.
2. Show your own discards the same way, next to your hand.
3. Highlight the active seat, using the same glow as the active player chip.
4. Keep the deck, discard pile and face-down card in the centre.

**Done when**
- [x] Every player's discards are visible on the table without opening the
      log.
- [x] Protected and eliminated states show on the seat with text, not colour
      alone.
- [x] 2, 3 and 4 player layouts fit at all four viewports without overlap.
- [x] Screenshots are recaptured.

**Result.** Opponent seats sit above the piles and your own seat below them. Each shows tokens out of the target, face-down cards, a discard fan in play order, and Protected/Eliminated text. Seats use text as well as colour.

---

## LL-09: Banner for the last play, highlighted when you are the target

**P1 · Size M · Depends on: LL-18**

**Problem.** When an opponent plays a Guard, Baron, King or Prince on you, only
the event log says so. Players miss what just happened, especially "your card
was swapped" or "Guard guessed wrong".

**Fix.**
1. Show a banner above the piles describing the last play event, using the
   same text as the log.
2. If you were the target, make the banner stand out and say it directly, for
   example "Bao's Guard guessed Prince. Wrong."
3. Hide the banner after a few seconds or on the next event, and keep it in an
   `aria-live="polite"` region.

**Done when**
- [x] Every play produces a banner for all players.
- [x] The target sees a stronger, personalised version.
- [x] The banner never shows private information that the log would not show.

**Result.** The banner stays until the next play rather than timing out. It is built only from public events, lives in an `aria-live="polite"` region, and is stronger and addressed to you when you are the target.

---

## LL-10: Keep the hand and Play button visible on phones in portrait

**P1 · Size M · Depends on: LL-08**

**Problem.** At 390×844 the board takes at least 55% of the screen height and
the rail stacks below it. On your turn you must scroll to see your card and the
Play button.

**Evidence.** [styles.css](../../src/styles.css#L491) sets `min-height: 55dvh`.

**Fix.**
1. On phones in portrait, dock the hand and the Play button to the bottom of
   the screen (sticky), as a compact strip.
2. Let the board shrink to the remaining height.
3. Move the private notes into a dialog or a collapsible row.

**Done when**
- [x] At 390×844, your hand and the Play button are visible without
      scrolling.
- [x] The board still has at least about 90% of the width, as the board UI
      guide requires.

**Result.** On narrow screens the hand and actions are docked under the board and visible without scrolling at 390×844. The table scrolls inside its own frame when its content is taller.

---

## LL-11: Use a real card-back design

**P1 · Size S · Depends on: none**

**Problem.** The supplied `back.png` is a portrait of a woman in a ball gown.
The deck and the face-down card look like a face-up character card.

**Evidence.** [Table.tsx](../../src/ui/Table.tsx#L25) and
[Table.tsx](../../src/ui/Table.tsx#L50) render `faceDown`, which uses
`back.png`.

**Fix.** Ask the art owner for a patterned back (for example the logo seal on
burgundy). In the meantime, draw the back with CSS: burgundy, a repeating
pattern, and the logo in the centre.

**Done when**
- [x] Face-down cards are clearly backs at a glance.
- [x] Any new art's origin is recorded in LL-34.

**Result.** Face-down cards use the owner's supplied `card_back.png` (WebP with a PNG fallback), but it is a character portrait, so it is darkened, covered with a pattern and stamped with the logo seal in CSS. A face-down card now reads as a back at a glance and is clearly different from the bright Princess face. Replacing it with a purpose-made back only needs the two `card_back` files swapped, and the CSS treatment can then be removed.

---

## LL-12: Show the token target in player chips

**P2 · Size S · Depends on: none**

**Problem.** Players only see the token target (7, 5 or 4) in the results
dialog.

**Fix.** Show the chip score as `tokens/target`, for example `3/7`, or add a
stat line, and add the target to the board status line.

**Done when**
- [x] The target is visible during play at every viewport.

**Result.** Chips show `tokens/target`, and the board status line shows "First to N".

---

## LL-13: No preselected guess in the Guard dialog

**P2 · Size S · Depends on: none**

**Problem.** The target dialog preselects the first target and the first guess
(Priest). A quick double-click confirms a guess the player never chose.

**Evidence.** [TargetDialog.tsx](../../src/ui/TargetDialog.tsx#L24) and
[TargetDialog.tsx](../../src/ui/TargetDialog.tsx#L26).

**Fix.**
1. Preselect a target only when there is exactly one.
2. Never preselect a guess.
3. Keep **Play** disabled until the required choices are made.
4. Show each guess as the card art with its value.

**Done when**
- [x] A Guard cannot be confirmed without an explicit guess.

**Result.** A target is preselected only when it is the single choice; a guess never is. Guess buttons show the card value and name.

---

## LL-14: Mark private notes as out of date

**P2 · Size M · Depends on: none**

**Problem.** "You saw Bao holding Prince" stays in the notes all round, even
after Bao plays or discards that card or swaps hands with the King.

**Fix.**
1. In the rules, mark a sighting as out of date when the seen player's card
   leaves their hand: they play it, a Prince forces a discard, the King swaps
   it, or they are eliminated.
2. Keep the note, but dim it with "(out of date)" or the follow-up, for example
   "you know Bao now holds your Baron" after a King swap.
3. King swap: both players learn the other's card, so record a sighting for
   each.

**Done when**
- [x] Notes only show as current while they are true.
- [x] Rules tests cover a note going out of date for each cause.

**Result.** Notes carry a `stale` flag computed in the rules. A King swap records what each side gave.

---

## LL-15: Fewer clicks per turn (auto-draw, tap to play)

**P2 · Size M · Depends on: none**

**Problem.** A turn takes four clicks: draw, select card, Play, confirm. The
draw is mandatory in the rules, so the click adds nothing.

**Fix.**
1. Draw automatically when a turn starts. Either the server deals the card as
   the turn advances, or the client sends `draw` once and animates the card
   arriving.
2. Tapping an already selected card plays it, opening the target dialog when
   needed.

**Done when**
- [x] A card with no target needs two taps.
- [x] `legalMoves` and the rules tests are updated if the server takes over
      the draw.

**Result.** The server draws when a turn starts (the `draw` action and the clickable deck are gone). Tapping a selected card plays it.

---

## LL-16: Card animations; sound only after the first action

**P2 · Size M · Depends on: LL-08**

**Problem.**
- Nothing moves on screen.
- The card sound plays for every new event, including opponents' plays and
  plays before you have done anything. The board UI guide says to animate
  arrivals and changes, and to keep sound off until the player's first action.

**Evidence.** [sound.ts](../../src/sound.ts#L80).

**Fix.**
1. Animate a card sliding from the hand or seat to the discard pile, the drawn
   card arriving, an elimination tipping the seat over, and the token pop.
2. Turn sound on only after the first user gesture. Play a chime when you are
   targeted.
3. With `prefers-reduced-motion`, show no animation at all.

**Done when**
- [x] Only new changes are animated, nothing already on screen at load.
- [x] No sound plays before the user's first interaction.

**Result.** Cards drop onto the discard and seat fans, eliminated seats grey and tilt, and the chip score pops. Sound stays silent until the first pointer or key press and has a chime when you are targeted. All motion is off with `prefers-reduced-motion`.

---

## LL-17: Keep the top bar tidy at narrow widths (no stray button row)

**P3 · Size S · Depends on: none**

**Problem.** At 1024×768 the language and exit buttons wrap onto a second row.

**Fix.** Shorten the turn text at this width, or move the language button into
the help dialog, or let the player chips scroll sideways earlier.

**Done when**
- [x] The top bar never wraps one button at a time: it is one row when everything fits, and a deliberate two-row bar (buttons, then players) when it does not.

**Result.** The original target, one row at 1024px with 4 players, cannot be met: four player chips are about 650px wide and the whole bar needs about 1,400px. The layout is now deliberate instead. The player strip shares the bar's row while it fits and otherwise takes its own row (2 players below 1090px, 3 below 1330px, 4 below 1430px), and chip names are capped at 6rem. Measured at the boundaries: the bar is always either 70px (one row) or 116px (two rows), never a stray row of buttons. The status text is shorter, the wordmark shrinks under 1180px, and chips no longer carry a Protected badge (the seat does).
