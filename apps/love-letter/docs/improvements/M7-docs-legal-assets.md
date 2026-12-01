# M7: Docs, legal and assets

Goal: licensing and provenance are complete, the docs match the code, and the
assets are efficient. Status is tracked in
[IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

---

## LL-33: Add a Love Letter trademark notice

**P1 · Size S · Depends on: none**

**Problem.** "Love Letter" is a commercial board game name (designed by Seiji
Kanai, published by AEG). The root `LICENSE` has a not-affiliated notice for
CATAN only.

**Evidence.** [LICENSE](../../../../LICENSE#L31).

**Fix.**
1. Extend the notice: "This project is not affiliated with or endorsed by AEG
   or Seiji Kanai. LOVE LETTER is a trademark of its owner."
2. Note in the app README that it is a fan implementation for private play.
3. Optionally rename the game to a neutral name before publishing beyond the
   household. Keep the id stable or plan a redirect.

**Done when**
- [x] `LICENSE` and the README carry the notice.

**Result.** The `LICENSE` notice now covers Love Letter, and the game README says it is a fan implementation for private play. A rename was not done.

---

## LL-34: Record the card art and logo origin

**P1 · Size S · Depends on: none**

**Problem.** `LICENSE` says the card art and logo were "supplied by the project
owner". It does not say who made them, how, or under what license.

**Evidence.** [LICENSE](../../../../LICENSE#L59).

**Fix.**
1. Record for each file in `src/assets/cards/` and
   `public/assets/games/love-letter.svg`:
   - who made it, or which tool generated it;
   - the date;
   - the license or terms of use;
   - any source images.
2. If the terms are unknown or forbid redistribution, flag it in `LICENSE` the
   way the Rails map is flagged.

**Done when**
- [ ] Every Love Letter image has a recorded origin and license.

**Blocked.** The owner has to say who made the art and under what terms. The files are inventoried in `src/assets/README.md` and the missing provenance is flagged in the root `LICENSE`, the way the Rails map is.

---

## LL-35: List deviations from the published game in the rules spec

**P2 · Size S · Depends on: LL-05, LL-19**

**Problem.** The spec lists differences from the reference repository but not
from the published game. It also describes the Prince empty-deck elimination
as intended.

**Evidence.**
[LOVE_LETTER_RULES_SPEC.md](../LOVE_LETTER_RULES_SPEC.md#L52).

**Fix.** Add a "Compared with the published game" section listing:
- the face-down card (fixed by LL-05);
- the 2-player face-up cards (LL-19);
- the tie-break: discard totals, then a shared win;
- the 2–4 player limit.

Remove the claim that the Prince elimination is intended.

**Done when**
- [x] Every rule difference from the published game is listed with its
      status.

**Result.** The rules spec now has a "Compared with the published game" table, a rule-to-test map and the deviations from the reference.

---

## LL-36: Move the button and panel classes into the shared theme

**P2 · Size M · Depends on: LL-01**

**Problem.** The board UI guide says `.panel`, `.btn-brass`, `.btn-wood` and
`.ticket-paper` are shared, but they are defined only in Rails. This caused
LL-01, and it will catch the next new game too.

**Evidence.**
- [boardgame-ui.instructions.md](../../../../.github/instructions/boardgame-ui.instructions.md#L71)
- [rails/src/styles.css](../../../rails/src/styles.css#L68)

**Fix.**
1. Move the four classes into `packages/game-theme/theme.css`, in its
   `components` layer.
2. Delete the copies from Rails and from Love Letter's LL-01 stopgap.
3. This changes a shared package, so run the full `npm test` and
   `npm run build`, and check every game visually.

**Done when**
- [x] One definition exists, in the theme, and Rails and Love Letter look the
      same as before.

**Result.** The four classes moved into `packages/game-theme/theme.css` and out of Rails. The full `npm test` and `npm run build` pass, and a Rails screenshot looks unchanged.

---

## LL-37: Serve card art as AVIF or WebP

**P3 · Size S · Depends on: none**

**Problem.** The nine card PNGs total 1.7 MB.

**Fix.**
1. Convert to AVIF and WebP at the displayed size (about 2× of 10rem). Serve
   them with `<picture>` or `image-set()`, and keep the PNG as a fallback, as
   the homepage art does.
2. Check the new files match a Git LFS pattern in `.gitattributes`.

**Done when**
- [x] The card images total under 400 KB, with no visible loss of quality.

**Result.** Card art is 198 KB of WebP (from 1,523 KB of PNG), served with `<picture>` and a PNG fallback. The PNGs stay in the repo as the fallback.

---

## LL-38: Turn timer or skip for disconnected players (all games)

**P3 · Size L · Depends on: none**

**Problem.** If the current player disconnects, the game waits forever. This
affects every Boga game; Sixnimmt's README lists it as known.

**Fix.** Design this in the shared server first. Options: an optional turn
timer in `GameDefinition`, or a vote to skip a disconnected player's turn. For
Love Letter, a sensible auto-move is to draw and then play the lowest legal
card with a random legal target, using the RNG stored in the state.

**Done when**
- [ ] There is an agreed design for all games, and Love Letter implements its
      auto-move hook.

**Not started.** It needs a design for every game in the shared server. Love Letter has no auto-move hook yet.
