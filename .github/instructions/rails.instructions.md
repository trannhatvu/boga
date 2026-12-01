---
applyTo: "apps/rails/**"
---

# Rails

Game-specific notes; the shared rules are in the root `AGENTS.md`.

A multiplayer train route-building game for 2–5 players on a map of Europe: TypeScript,
React, Vite, Tailwind CSS 4, Express and Socket.IO. Dev: server on 3003, Vite on 5175.
Save path override: `RAILS_DATA`. See `apps/rails/README.md` for play and setup and
`apps/rails/docs/RAILS_RULES_SPEC.md` for the rules and how each is covered.

- For the full site, run `just local-up` from the repository root. Rails is served at
  `/rails/` on port 8080 and its unified save is `$BOGA_DATA/rails/rooms.json`.
  Use `just deploy-all` for the Docker image.

- `shared/types.ts` defines state, actions and legal moves; `shared/rules.ts` owns
  `applyAction`, `legalMoves`, payments, the turn flow and the final scoring.
- `shared/graph.ts` has ticket completion (with stations) and the longest path.
  `shared/redact.ts` builds each player's view; `shared/bot.ts` picks random legal
  moves for tests and the simulator.
- `shared/maps/europe.ts` is the board: cities with positions, routes, tickets. Its totals
  are pinned by `shared/__tests__/map.test.ts`. A slip that keeps the totals intact (two
  colors swapped) is not caught, so check route changes against the board. Route ids
  follow the order they are written in the file (`from-to-n`, lowercase).
- Every card is always in exactly one place: deck, discard, market, a hand, or a tunnel in
  progress. The total is 110. Tests and the simulator check it, and so does loading a
  saved game. A random-game test checks both ends of every payment range.
- Never send hands, tickets, deck order, the discard contents or `rngState`.
- `server/rooms.ts` defines the game for the shared server and validates saved states.
- `src/board/` is the SVG board and its geometry; `src/ui/` the screens and dialogs;
  `src/lib/text.ts` the event-log and status text; `src/net/useGame.ts` the connection.
- The game screen follows `.github/instructions/boardgame-ui.instructions.md`. In Rails:
  `.game-grid` holds `.game-board` and `.game-rail`; the players bar is `Players`; the event
  log opens from a header button. `src/board/geometry.ts` owns the sideways stretch
  (`MIN_ASPECT` 1.2, `MAX_ASPECT` 1.9, `EDGE_PAD`) and `src/lib/sound.ts` the sound cues.
- The map is `public/assets/rails/maps/europe.svg`: a restyled Inkscape source with simplified
  low-poly outlines, flat country colours and per-country shadows (no mesh over it).
  Recover the original with `git show 638d5b0^:apps/rails/public/assets/maps/europe.svg`.
- `src/board3d/` is the optional 3D board (react-three-fiber, lazy-loaded, 2D by default;
  the choice is kept in `localStorage` as `rails.board`). It takes the same props as the 2D
  board and reuses `src/board/geometry.ts` for routes. Its land comes from
  `src/board3d/europe-land.json`, generated from the map SVG by
  `node scripts/extract-land.mjs`; run it again after changing the map.
- Tests live in `shared/__tests__/`, `server/__tests__/` and `src/__tests__/`.
