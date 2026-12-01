# Rails

A multiplayer browser train game for 2–5 players, played on a map of Europe.
Take cards, claim routes between cities, connect the cities on your tickets, build
stations, and score the most points. It follows the rules of a well-known
route-building board game; see the [rules specification](./docs/RAILS_RULES_SPEC.md)
for what is implemented and how it was checked.

Built with TypeScript, React, Vite, Tailwind CSS, Express and Socket.IO. Node.js 20+
is required. It runs as one of the games in the [boga](../..) monorepo.

![The board in the middle of a game](./docs/screenshots/game-desktop.webp)

## Screenshots

Captured from the unified local deployment at `/rails/`.

| | |
| --- | --- |
| ![Entrance](./docs/screenshots/entrance.webp) | ![Lobby](./docs/screenshots/lobby.webp) |
| ![Starting tickets](./docs/screenshots/starting-tickets.webp) | ![Claiming a route](./docs/screenshots/claim-route.webp) |
| ![A tunnel](./docs/screenshots/tunnel.webp) | ![Building a station](./docs/screenshots/station-mode.webp) |
| ![Final scores](./docs/screenshots/results.webp) | ![How to play](./docs/screenshots/help.webp) |

| Phone, landscape | Phone, portrait |
| --- | --- |
| ![Landscape](./docs/screenshots/mobile-landscape.webp) | ![Portrait](./docs/screenshots/mobile-portrait.webp) |

Alternate exact-viewport captures:

- [1024×768 entrance](./docs/screenshots/entrance-1024x768.webp), [lobby](./docs/screenshots/lobby-1024x768.webp), [game](./docs/screenshots/game-desktop-1024x768.webp)
- [844×390 entrance](./docs/screenshots/entrance-844x390.webp), [lobby](./docs/screenshots/lobby-844x390.webp), [game](./docs/screenshots/game-desktop-844x390.webp)
- [390×844 entrance](./docs/screenshots/entrance-390x844.webp), [lobby](./docs/screenshots/lobby-390x844.webp), [game](./docs/screenshots/game-desktop-390x844.webp)

## Quick start

From the repository root:

```sh
just install
just local-up
```

Open <http://localhost:8080/rails/>, start a game, and share the four-letter
code. `just local-up --force` rebuilds every app even if the incremental build
cache is unchanged.

## Commands

Run these from the repository root.

- `npm run dev -w @boga/rails` / `just dev-rails` — Rails server and Vite on ports 3003/5175.
- `npm test -w @boga/rails` / `just test-rails` — run the Vitest suite once.
- `npm run build -w @boga/rails` / `just build-rails` — type-check and build Rails.
- `npm start -w @boga/rails` / `just start-rails` — serve Rails alone at the site root.
- `npm run simulate -w @boga/rails -- <seed> <players>` / `just simulate-rails …` — play a
  reproducible random game and check that no card is lost.
- `just local-up` — build and serve the complete Boga site on port 8080.
- `just local-down` — stop the complete local server.

## Playing

- **Take cards:** two, from the deck or face-up. A face-up locomotive counts as both.
- **Claim a route:** click a highlighted route and choose the cards. Gray routes take any one color,
  locomotives are wild. Tunnels may cost extra cards; ferries need locomotives.
- **Take tickets:** draw three, keep at least one. Connect the two cities to score; otherwise lose the points.
- **Build a station:** pick a city. At the end it can borrow one other player's route there to help a ticket.
- **The end:** a player with 2 wagons or fewer starts the last round. Unused stations and the longest path score extra.

The **?** button in the game has the full summary. Point at a ticket to mark its cities on the map. Drag,
scroll or pinch to move around the map.

## Hosting

Rooms are saved to `data/rooms.json` (or `RAILS_DATA`) in standalone mode and to
`$BOGA_DATA/rails/rooms.json` in the unified Docker-free server. Docker uses
`/data/rails/rooms.json`. A saved game is validated on load; an invalid file
stops the server instead of being loaded. Treat save files as private: they
contain every player's hand and tickets.

Players reconnect with a per-tab session token. A game waits for a disconnected player.

### Unified site and standalone development

Normally Rails runs inside the [boga](../..) server:

```bash
just local-up
```

The unified server builds Rails with `BASE_PATH=/rails/`, serves the homepage
and every game on one port, and exposes Rails at `/rails/`. Set
`BOGA_LOCAL_PORT` to change the Docker-free port or `BOGA_DATA` to change the
save directory. Unified room data is `$BOGA_DATA/rails/rooms.json`.

Docker deploy uses one image and one `boga-data` volume:

```bash
just deploy-all
just down
```

For Rails-only development, `npm run dev -w @boga/rails` starts its server on
3003 and Vite on 5175. A standalone production build can still use
`npm run build -w @boga/rails && npm start -w @boga/rails`; `PORT` and
`RAILS_DATA` configure that server.

## Architecture

### The server decides everything

`shared/rules.ts` is a pure function: `applyAction(state, playerId, action)` returns a new state or an
error. The decks and the random-number state are inside the state, so a game is reproducible from its
seed and survives a restart. The client never decides what is legal: every view carries `legal`, the
moves the player may make, with the payments each route accepts.

### Hidden information

`shared/redact.ts` builds each player's view. Other players' hands and tickets are counts only. Deck
order, the discard pile and the RNG state are never sent, and the log never says which card came off the
deck. The multiplayer tests check what a client actually receives.

### Project layout

```
apps/rails/
  shared/
    maps/europe.ts   47 cities with positions, 101 routes, 46 tickets
    types.ts         state, actions, legal moves
    rules.ts         the engine: draws, claims, tunnels, stations, last round, scoring
    graph.ts         ticket completion with stations, longest path
    redact.ts        what each player may see
    bot.ts           random legal moves, for tests and the simulator
  server/            the game's definition and saved-game validation, and the entry point
  src/
    board/           the SVG board: geometry, pan and zoom
    ui/              screens, panels and dialogs
    lib/             colors, and the text for the log and status line
    net/useGame.ts   the connection, from @boga/game-client
  docs/              rules specification, improvement plan, screenshots
```

Seats, rooms, reconnect and persistence live in `packages/game-server`; the connection hook, seat
storage and base-path URLs live in `packages/game-client`.

### Rendering

The board is one SVG. Each route is a row of wagon spaces drawn along the line between its two cities;
double routes sit on either side of it. Pan and zoom change the SVG's view box, so everything stays
sharp. The map picture is `public/assets/rails/maps/europe.svg`, placed behind the routes.

## Disclaimer

This is a private hobby project, not affiliated with the publisher of the board game it is based on.

## Further documentation

- [Rules specification](./docs/RAILS_RULES_SPEC.md)
- [Improvement plan](./docs/IMPROVEMENT_PLAN.md)
