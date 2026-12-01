# Sixnimmt

A multiplayer browser version of the card game 6 nimmt! / Take 5, for 2-10
players. Everyone secretly picks a card, the cards are revealed and placed in
four rows, and whoever collects the most bull heads loses. The match ends after
the deal in which someone reaches 66, and the lowest score wins.

Built with TypeScript, React, Vite, Express and Socket.IO. Node.js 20+ is
required.

## Quick start

```sh
just install
just local-up
```

Open <http://localhost:8080/sixnimmt/>, start a game, and share the four-letter
code. `just local-up --force` rebuilds every app even if the incremental build
cache is unchanged.

## Screenshots

Captured from the unified `8080` deployment.

| Entrance | Lobby |
| --- | --- |
| ![Sixnimmt entrance](./docs/screenshots/entrance.webp) | ![Sixnimmt lobby](./docs/screenshots/lobby.webp) |

| Game |
| --- |
| ![Sixnimmt game screen](./docs/screenshots/game-desktop.webp) |

Alternate exact-viewport captures captured with Chrome/Chromium:

- [1024×768 entrance](./docs/screenshots/entrance-1024x768.webp), [lobby](./docs/screenshots/lobby-1024x768.webp), [game](./docs/screenshots/game-desktop-1024x768.webp)
- [844×390 entrance](./docs/screenshots/entrance-844x390.webp), [lobby](./docs/screenshots/lobby-844x390.webp), [game](./docs/screenshots/game-desktop-844x390.webp)
- [390×844 entrance](./docs/screenshots/entrance-390x844.webp), [lobby](./docs/screenshots/lobby-390x844.webp), [game](./docs/screenshots/game-desktop-390x844.webp)

## Commands

- `npm run dev -w @boga/sixnimmt` / `just dev-sixnimmt` — server and Vite on ports 3002/5174.
- `npm test -w @boga/sixnimmt` / `just test-sixnimmt` — run the Vitest suite once.
- `npm run build -w @boga/sixnimmt` / `just build-sixnimmt` — type-check and build Sixnimmt.
- `npm start -w @boga/sixnimmt` / `just start-sixnimmt` — serve Sixnimmt alone at the site root.
- `npm run simulate -w @boga/sixnimmt -- <seed> <players>` / `just simulate-sixnimmt …` —
  play a reproducible random game and check that no card is lost.
- `just local-up` — build and serve the complete Boga site on port 8080.
- `just local-down` — stop the complete local server.

## Rules

- 104 cards, 1-7 bull heads each: 55 has 7, other multiples of 11 have 5,
  multiples of 10 have 3, multiples of 5 have 2, the rest 1.
- Each deal: 10 cards per player and one card for each of four rows.
- Each turn, all players pick a card. Cards are then placed from lowest to
  highest. A card extends the row whose last card is the highest one below it.
- The sixth card in a row takes the other five. A card lower than every row end
  makes its player take a whole row of their choice.
- You can change your pick until everyone has played.

## Hosting

The server keeps standalone rooms in `data/rooms.json` (or `SIXNIMMT_DATA`) and
unified Docker-free rooms in `$BOGA_DATA/sixnimmt/rooms.json`. Docker uses
`/data/sixnimmt/rooms.json`. Reloaded rooms survive a restart. Players reconnect
with a per-tab session token. Saved state has an explicit format version and
old saves without a version are migrated to the current format. Corrupt or
future-version saves stop startup rather than being partially loaded. A game
waits for disconnected players; there is no turn timer yet.

### Unified site and standalone development

Normally Sixnimmt runs inside the [boga](../..) server:

```bash
just local-up
```

The unified server serves Sixnimmt at `http://localhost:8080/sixnimmt/` and
mounts it beside every other game on one process. Set `BOGA_LOCAL_PORT` to
change the Docker-free port or `BOGA_DATA` to change the save directory.
Unified room data is `$BOGA_DATA/sixnimmt/rooms.json`.

Docker deploy uses one image and one `boga-data` volume:

```bash
just deploy-all
just down
```

For Sixnimmt-only development, `npm run dev -w @boga/sixnimmt` starts the server
on 3002 and Vite on 5174. A standalone production build can still use
`npm run build -w @boga/sixnimmt && npm start -w @boga/sixnimmt`; `PORT` and
`SIXNIMMT_DATA` configure that server.

## Layout

- `shared/` — rules engine (`rules.ts`), card helpers, and per-player views
  (`redact.ts`). No DOM or Node APIs.
- `server/` — the game's definition and saved-state validation (`rooms.ts`) for
  the shared server in `packages/game-server`, plus its entry point (`index.ts`).
- `src/` — client: `net/useGame.ts` (connection), `replay.ts` (turn
  animation), `ui/` (screens and components), `layout.ts` (phone layout).
