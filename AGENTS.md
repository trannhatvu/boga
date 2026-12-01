# Agent guide

## Project

Boga is an npm-workspaces monorepo of browser games and their homepage. See
`README.md` for the layout, deploy commands and the game contract. Node.js 20+.

## Commands

- `npm install` — install every workspace (one lockfile at the root).
- `npm test` — deploy-script tests, then every workspace's tests.
- `npm test -w @boga/sixnimmt` — one workspace; add `-- <file>` for one test file.
- `npm run build` — build every app. Build a single one with
  `npm run build -w @boga/<name>`; set `BASE_PATH=/<id>/` to check the sub-path build.
  Tests do not type-check, so run the build for any TypeScript or client change.
- `npm run dev -w @boga/<game>` — game server and Vite together (ports in the game's guide).
- `npm run simulate -w @boga/<game> -- <seed> <players>` — reproducible bot game with a
  card-conservation check.
- `just local-up` / `just local-down` — run the whole site on one port without Docker.
  It builds in parallel and skips apps whose inputs (app, `packages/`, lockfile) are
  unchanged; `--force` rebuilds all. If a build starts reading something else, add it to
  `inputHash` in `scripts/deploy-build.mjs`, or the skip will hide the change.
- There is one root `justfile`; do not add per-game justfiles. Put game-specific
  recipes in the root justfile with explicit `-<game>` suffixes.
- Use `uv run --with selenium --with pillow python ...` for ad-hoc browser and screenshot
  automation. Use an ephemeral Selenium environment; do not add it to package
  manifests unless browser automation becomes a repository test dependency.
- Refresh documentation screenshots through the unified deployment at
  `http://localhost:8080/<id>/`, not standalone game ports. Capture the entrance
  and lobby for every game, plus representative board/game views, at 1440x900.
  Capture phone viewports too when the README documents responsive layouts.
  Keep demo room codes and player names out of live screenshots.
- Language and music preferences are global: use `boga.language` and
  `boga.music` through `@boga/game-client`. Do not add per-game language or
  music preference keys. Subscribe to the shared preference event for live sync
  between the homepage and open game tabs.
- Binary media assets are tracked with Git LFS: images, audio, fonts, 3D models,
  Blender files and archives listed in `.gitattributes`. SVG files remain text
  because they are source assets and are not listed for LFS.
- When adding or replacing a raster image, convert new PNG/JPG sources to
  WebP first, keep the WebP as the source used by the app, and delete the
  original PNG/JPG from the repository. Never leave an unneeded source bitmap
  beside an equivalent WebP.

There is no lint script. Use focused tests for changed behavior. For a new game or a
structural change, propose a plan and confirm the decisions before implementing.

## Where things live

- `apps/<game>/` — `shared/` (rules, no DOM or Node APIs), `server/` (the game's definition
  for the shared server; `server/index.ts` exports `game`), `src/` (client), `boga.game.json`.
- `apps/home/` — the homepage and the boga server (`server/index.ts`), which mounts every
  game under `/<id>/` in one process.
- `.github/instructions/homepage.instructions.md` — path-scoped visual direction
  for `apps/home/**`. Keep the pastel illustrated shell distinct from the
  walnut-and-brass game surfaces.
- `packages/` — `game-server` (room store, seats, reconnect, persistence, Socket.IO),
  `game-client` (`useGameConnection`, seat storage, `appUrl`, `useLobbies`), `game-core`
  (seeded RNG, protocol types), `game-theme` (the walnut-and-brass Tailwind theme), `game-ui` (top bar, turn pill, round
  buttons and player chips) and
  `config` (tsconfig, Vite base-path helpers, the `sharedPublic` plugin for the root
  `public/` folder).
- `scripts/` — manifests (`games.mjs`), `deploy-build.mjs`, `local-deploy.mjs`.
- `public/assets/` — shared homepage/game assets. Keep app-specific assets in
  `<game>/` only for implementation files that are not useful to the whole site;
  artwork and icons referenced by multiple surfaces belong in this root folder.

## Invariants for every game

- The server is authoritative. Validate actions in the game's `shared/rules.ts`, keep
  `legalMoves` consistent with `applyAction`, and have the client use the server-provided
  moves instead of repeating rules.
- A view never contains another player's hidden information, deck order, RNG state or
  reconnect tokens. Update the game's `shared/redact.ts` and its multiplayer tests when
  adding state or changing socket payloads.
- Keep `shared/` free of DOM and Node APIs, and keep transitions pure and seeded so
  games are reproducible. Test rule changes with deterministic states.
- Any change to the shared server or store affects every game: run every workspace's
  tests, not just one app's.
- A game-specific need goes in the game's `GameDefinition` or `extendSocket`, not as a
  special case in the shared packages. Extract code into a package only when two games
  need it.
- Packages are consumed as TypeScript source and must stay free of build steps.
  `packages/config/vite.js` is plain JS on purpose, because Vite loads its config
  with Node, which cannot import TypeScript from a linked package.
- Storage keys are namespaced per game (`<game>.session` in `sessionStorage`,
  `<game>.seats` in `localStorage`); keep them stable or players lose their seats.
- Saved rooms are validated on load: invalid data stops the server rather than being
  loaded, and write failures warn connected players. Only a seat's current socket may
  act. Update the validator in the game's `server/rooms.ts` and its test when adding
  state. Treat save files as sensitive.
- Each game's routes live on a router and its Socket.IO path is `<prefix>/socket.io`, so a
  game must not assume it is served at `/`. Client URLs go through `appUrl`.
- The root `Dockerfile` builds one image for the whole site with `npm ci`; commit
  `package-lock.json` after changing dependencies.
- Never commit `.reference/` (local git backups and reference clones), save files
  under `data/`, or `apps/home/src/games.generated.json`.

## Per-game guides

Loaded automatically when you work in a game's folder (path-scoped instructions):
`.github/instructions/catan.instructions.md`, `love-letter.instructions.md`,
`sixnimmt.instructions.md`, `rails.instructions.md` and `bang.instructions.md`. Game rules and gameplay
are in each app's `README.md`.

`.github/instructions/homepage.instructions.md` holds the pastel 2D illustrated
style for `apps/home/**`, based on
`public/assets/home/boga-homepage-illustration.webp`.

`.github/instructions/boardgame-ui.instructions.md` holds the shared UX and UI rules for
any game's screen (board-first layout, board stretch limits, the cozy tabletop look,
motion and sound). Follow it when building or restyling a game client.

A new game also needs `apps/<id>/docs/` (a rules spec, an improvement plan, screenshots),
a README, and its own `.github/instructions/<id>.instructions.md` with `applyTo: "apps/<id>/**"`.
