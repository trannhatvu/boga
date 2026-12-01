---
applyTo: "apps/sixnimmt/**"
---

# Sixnimmt

Game-specific notes; the shared rules are in the root `AGENTS.md`.

A multiplayer card game (6 nimmt!): TypeScript, React, Vite, Express and Socket.IO. Dev:
server on 3002, Vite on 5174. Save path override: `SIXNIMMT_DATA`. See
`apps/sixnimmt/README.md` for gameplay.

- For the full site, run `just local-up` from the repository root. Sixnimmt is served at
  `/sixnimmt/` on port 8080 and its unified save is `$BOGA_DATA/sixnimmt/rooms.json`.
  Use `just deploy-all` for the Docker image.

- `shared/types.ts` defines state and actions; `shared/rules.ts` owns `applyAction`,
  `legalMoves`, scoring and the turn resolution. `shared/cards.ts` has bull heads and the
  deck. The seeded PRNG comes from `@boga/game-core`.
- `shared/redact.ts` builds each player's view; never send a player's pick before all
  picks are in, nor the resolution queue.
- `server/rooms.ts` defines the game for the shared server and validates saved states.
- `src/net/useGame.ts` wraps the shared connection hook; `src/replay.ts` replays a
  resolved turn event by event for animation. `src/ui/` holds the screens;
  `src/styles.css` holds all styles, including card geometry and the compact phone layout.
- Each card of a resolution produces exactly one event, in the same order as
  `revealed`. The client replay relies on that, and `rowsAt` must end at `rows`.
- Card sizes come from one `--cw` width and the compact layout uses constants derived from
  paddings and gaps (see the comment in `styles.css`). If you change a gap or padding
  there, update those constants and check `?layout=compact` at 844x390.
- Tests live in `shared/__tests__/`, `server/__tests__/` and `src/__tests__/`.
