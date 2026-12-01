# M5: Localization and accessibility

Goal: everything is in Vietnamese as well as English, and the game is usable
with a keyboard and a screen reader. Status is tracked in
[IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

Use the Vietnamese terms from
[LOVE_LETTER_RULES_VI.md](../LOVE_LETTER_RULES_VI.md): Lính gác, Linh mục, Nam
tước, Hầu gái, Hoàng tử, Vua, Nữ bá tước, Công chúa.

---

## LL-23: Translate every server error

**P1 · Size S · Depends on: none**

**Problem.** These errors appear in English when the interface is in
Vietnamese:

| Message | Source |
| --- | --- |
| You cannot draw now. | rules |
| There are no cards left to draw. | rules |
| That card has no legal target. | rules |
| The round is not over. | rules |
| Only the host can start the next round. | rules (changes with LL-03) |
| The match is over. | rules |
| You are not in this game. | rules |
| The game has not started. | shared store |

**Evidence.** The map in
[i18n.tsx](../../src/i18n.tsx#L246) (`translateServerMessage`) covers only 4 of
the 11 rule errors.

**Fix.**
1. Add a key for each message in `en` and `vi`, and map it.
2. Add a test that collects every `error: '...'` string in
   `shared/rules.ts` and checks `translateServerMessage(msg, 'vi') !== msg`.
   This stops new errors from slipping through.

**Done when**
- [x] The test passes, and every rule error has a Vietnamese translation.

**Result.** Every rules error and every shared-store message is translated. `i18n.test.tsx` reads them from the source, so a new untranslated error fails the test. It found one this audit had missed: "The game has already started."

---

## LL-24: Dialog focus handling and Escape

**P2 · Size M · Depends on: none**

**Problem.**
- Dialogs do not move focus inside when they open.
- Focus can leave a dialog with Tab.
- Focus does not return to the triggering button when a dialog closes.
- The target dialog ignores Escape.

**Fix.**
1. Write one shared `Dialog` with:
   - focus on the first control (or the title) when it opens;
   - Tab kept inside it;
   - focus returned to the triggering control when it closes;
   - Escape to close, unless the dialog is a required decision.
2. Use it for the help, log, results and target dialogs.
3. Use the browser's `inert` attribute on the page behind an open dialog.

**Done when**
- [x] A full turn (select, Play, target, guess, confirm) works with the
      keyboard alone.
- [x] Escape closes the help, log and target dialogs.

**Result.** One shared `Dialog` in `src/ui/Dialog.tsx`. Checked in the browser: focus moves in, the page behind is inert, Tab stays inside after 40 presses, Escape closes, and focus returns to the opening button.

---

## LL-25: Fix screen-reader labels, toast role and stray span

**P2 · Size S · Depends on: none**

**Problem.**
- The board section is labeled "Players"
  ([Game.tsx](../../src/ui/Game.tsx#L190)).
- The table section is labeled "Discard"
  ([Table.tsx](../../src/ui/Table.tsx#L15)).
- The error toast is a `<button role="alert">`
  ([Game.tsx](../../src/ui/Game.tsx#L229)). The role overrides the button.
- `<span className="sr-only">{language}</span>` reads out "en" or "vi" in the
  results dialog ([Dialogs.tsx](../../src/ui/Dialogs.tsx#L196)).

**Fix.**
1. Add `table` and `board` text keys and use them as labels.
2. Make the toast a `role="alert"` container with a separate close button
   inside it.
3. Delete the stray span.

**Done when**
- [x] An accessibility check (for example axe in the browser) reports no
      labeling or role errors on the game screen.

**Result.** Ran axe-core (WCAG 2 A/AA, 2.1 A/AA and best-practice rules) against the live app, installed in a temporary folder so no dependency was added. The first run found: no `main` landmark, no `h1` and uncontained content on the entrance and lobby; no `h1` on the game screen; and the language button's accessible name did not contain its visible text ("VI"/"EN"). Fixed with an `h1` wordmark and a label that starts with the visible text in the game, and with `main` and `h1` in the shared `@boga/game-ui` entrance and lobby (visually identical, so every game benefits). The second run reports 0 violations on the entrance, lobby, game screen and help dialog in English and Vietnamese. The full `npm test` and `npm run build` pass after the shared change.

---

## LL-26: Wording clean-up (lobby label, help text, tooltips)

**P3 · Size S · Depends on: none**

**Problem.**
- The lobby Start label is an inline `vi ? 'Bắt đầu' : 'Start'` ternary
  ([Lobby.tsx](../../src/ui/Lobby.tsx#L37)), not an i18n key.
- The English `help1` text mentions "server-supplied choices", which is
  developer language ([i18n.tsx](../../src/i18n.tsx#L72)).
- Every opponent chip's card-count tooltip says "Your hand"
  ([Game.tsx](../../src/ui/Game.tsx#L84)).
- The fallback player name reuses the "Waiting for" text
  ([Game.tsx](../../src/ui/Game.tsx#L59)).
- The `tokens` key is unused.

**Fix.**
1. Add `startWithPlayers` and `cardsInHand` keys.
2. Rewrite `help1` to match the Vietnamese ("Draw one card, then play one of
   your two. You cannot skip.").
3. Fall back to "Player" for a missing name.
4. Remove unused keys.

**Done when**
- [x] No user-visible string comes from outside `i18n.tsx`, apart from player
      names and the room code.

**Result.** All visible text comes from `i18n.tsx`; the unused `tokens` key was removed.

---

## LL-27: Translated card names on the art

**P3 · Size M · Depends on: none**

**Problem.** The supplied card art has the English names drawn into the image.
Vietnamese players see "Guard" on the card and "Lính gác" in the caption.

**Fix.** Pick one:
1. Ask for name-free art, and draw the value and the translated name in a
   banner over the image.
2. Ask for a Vietnamese set of the art, and choose the image by language.

**Done when**
- [ ] In Vietnamese mode, the card shows its Vietnamese name, and the caption
      workaround is removed.

**Blocked.** Needs name-free art, or a Vietnamese set, from the art owner. The Vietnamese captions under cards stay until then.
