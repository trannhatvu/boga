---
applyTo: "apps/*/src/**"
---

# Board game screen: UX and UI rules

Shared rules for the game screen of any Boga game client (not the homepage). Rails is the
reference implementation; follow these when building or restyling another game, and put
anything specific to one game in its own `.github/instructions/<id>.instructions.md`.

## Layout: the board comes first

- The board gets most of the screen: at least about 75% of the width on desktop and
  about 90% on a phone. Everything else is a thin strip around it. Never put it in a box
  between two wide side columns.
- One screen layout, three modes, driven by a single grid on the game root (Tailwind utilities, with the `compact` and
  `landscape-short` variants for phones):
  - **Wide (≥1024px):** a narrow rail (14rem, growing to 20rem on wide screens so ticket names fit) on the left and the board filling the
    rest. Both fit the window, so the page itself does not scroll; the rail scrolls on its own.
  - **Phone landscape:** the board is sticky on the left (about 60%) while the rail scrolls
    on the right. Its height is the window minus the two header rows and padding.
  - **Phone portrait and small tablet:** one scrolling column. The order is what is used
    most: board, face-up cards, your hand, actions, tickets.
- The rail holds, top to bottom: shared cards (deck and face-up cards), your hand, the
  actions, your private lists. It never holds a log or anything read only occasionally.
- The top bar is shared code: build it from `@boga/game-ui`, never by hand. `TopBar` takes
  the title (each game keeps its own wordmark), the room code, the players, the turn pill and
  the buttons, in this order: sound, music, 2D/3D, event log, help, language, exit. Pass only
  the buttons the game has; labels come in as props, so the package has no translations.
- The players are `PlayerStrip` chips: coloured avatar token, name, "you" and award badges,
  score, and a second line of small stats (icons or words) that each game supplies. The
  active chip's avatar glows. Under 900px (`compact`) the chips scroll sideways and hide the
  stats line unless `showStatsOnCompact` is set; under 700px they wrap onto their own row.
- The turn banner is `TurnPill`: it glows brass on your turn and can carry a colour dot.
- Sound and music are plain icon toggle buttons in the bar, with no volume popover. All bar
  buttons are flat round `pill-btn`s with a tooltip. One exit button leaves the game, asking
  first when leaving ends it for everyone.
- The event log, help, scores and any long text open in a dialog from a header button.
  They are hidden by default.
- Dialogs that need a decision (paying, choosing tickets) block the board and cannot be
  dismissed when the rules require a choice. Prompts about the board go over the board.
- After a layout change, check 1440×900, 1024×768, 844×390 and 390×844, and measure the
  board's share of the window. Screenshots from the browser tool can lag a viewport
  change; wait and retake.

## The board

- The board's own size comes from the game data. The screen may stretch it sideways to fit
  the container, but only between fixed width to height limits (Rails: 1.2 to 1.9, which is
  about ±25% around its native 1.53). Past the limits the board letterboxes into
  background; it is never distorted further.
- Stretch positions, not pieces. Project the points where things sit (cities, spots, cells)
  and compute shapes from them, so pieces, labels and markers keep their shape.
- Crop the zoom-1 view to the cities and their labels (Rails: `CONTENT` in `geometry.ts`) so the art fills the frame and no empty margin is shown.
- Zoom, pan and pinch stay inside the board and keep the same part in view on a resize.
- Only the player's legal moves are interactive and visibly highlighted; everything else is
  inert. Give interactive pieces a keyboard path (`tabIndex`, Enter and Space) and an
  `aria-label`. A drag must not count as a click.
- When geometry depends on screen size, add a test that at both limits pieces stay readable
  and apart (see `src/__tests__/client.test.ts` in Rails), so the limits can be moved safely.

## Look: cozy tabletop

- Theme: walnut panels with a brass inlay, paper for anything read closely (tickets,
  dialogs), brass for the one main action. The shared tokens and the Tailwind `slate` and
  `amber` scales (remapped to walnut and brass) live in `packages/game-theme/theme.css`;
  import it after Tailwind. Use it for every game. `--wood` is a full `background` value, so
  apply it as `[background:var(--wood)]`, never as a background image.
- Style with Tailwind utilities. Keep plain CSS (in the `components` layer) only for
  animations, textures, SVG board art and scoped overrides such as the parchment dialog.
- Shared surface classes: `.panel`, `.btn-brass` (main action), `.btn-wood` (everyday
  action) and `.ticket-paper`. Use them; do not hand-write new borders and gradients.
- Fonts are bundled with `@fontsource` (Fraunces for headings and numbers on paper,
  Archivo for text) so the game looks the same offline. Do not load fonts from a CDN.
- Board colours are deep and saturated, like Catan's, so pieces and labels stand out: a
  mid-dark sea (Rails `#246a8a`), earthy land tints, light enough for routes to stand out (gold, olive, terracotta, forest, sand,
  slate) with dark walnut outlines, and the frame sea colour matching the art's sea.
  Pale pastel boards read as washed out next to the walnut panels.
  Keep the board art flat and calm: no texture or polygon mesh over it, which makes routes
  and labels hard to read. Low-poly shapes come from simplified outlines only.
- Pieces look like toys: a lit top facet, a darker lower facet, a soft drop shadow, one
  light direction (top-left) everywhere. Cards have a cream border, an inset frame and art
  in the centre; a corner glyph keeps colours distinguishable without hue.
- Keep colours colour-blind safe: every colour also has a glyph, pattern or label.
- Backgrounds and art are generated or drawn in SVG and CSS where possible. A restyled
  third-party map keeps its source recoverable from git, and the transform is documented
  in the commit message.
- Raster replacements use WebP. Remove the original PNG/JPG after conversion so the
  repository never keeps an unneeded bitmap beside its WebP copy.

## 3D boards

- 3D is optional, lazy-loaded, and falls back to the 2D board without WebGL or on an error.
  It takes the same props and offers the same moves as the 2D board.
- Three's lights are physical: a top face shows (hemisphere + sun × cos) / π of its colour,
  so aim for a sum near π to keep the palette true. Flat tiles should receive shadows but
  not cast them, or they shadow themselves and the whole board turns muddy.
- Fit the camera by projecting the table's corners, re-fit on resize until the player moves
  the camera, and give a reset button that returns to that fitted view.

## Motion and sound

- Animate arrival and change, not idle state: pieces drop in with an overshoot and a
  squash, cards fly in, counters pop, the active player glows, a stamp lands on a finished
  item. Animate only what is new after the screen opened, not what was already there.
- Ambient motion is slow and optional. Honour `prefers-reduced-motion` by turning all of it off.
- Sounds are short Kenney (CC0) clips from the shared root `public/audio/kenney/`, loaded
  with `appUrl`, one per move type plus a chime for your turn. Add `sharedPublic(base)`
  from `@boga/config/vite` to the game's Vite plugins so the folder is served and built.
  Cues are off until the player's first action, with a header mute toggle stored in
  `localStorage` under `<game>.muted`.

## Do not

- Do not shrink the board to make room for panels; move the panels instead.
- Do not add a fixed `aspect-ratio` to the board in the wide layouts; let the cell size it.
- Do not show or log another player's hidden information in any panel, tooltip or log.
- Do not leave the dev server's `dist/` built without the sub-path: build with
  `BASE_PATH=/<id>/` when checking the game behind Caddy or `just local-up`.
