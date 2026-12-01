# Boga

Boga is a monorepo of browser games with a homepage. One Node process serves the
homepage and each game under its own path, for example `/catan/`, and one command
deploys them all.

## Layout

```
apps/
  home/        the homepage (React + Vite)
  bang/        Bang!, a 4–7 player Wild West role card game
  catan/       Catan Online
  love-letter/ Love Letter, a hidden-hand deduction card game
  sixnimmt/    Sixnimmt (6 nimmt!)
  rails/       Rails, a train route-building game
packages/
  game-core/   browser-safe shared code: seeded RNG, room protocol types
  game-server/ rooms, seats, reconnect tokens, persistence and the Socket.IO server
  game-client/ connection hook, seat storage, base-path URLs, lobby polling
  config/      shared tsconfig and Vite helpers
scripts/       manifest loading, parallel deploy builds and the local no-Docker deploy
```

It is a single npm workspace with one lockfile. Packages are consumed as
TypeScript source, so there is no build step between them.

| Game | Folder | URL |
| --- | --- | --- |
| Bang! | [apps/bang](./apps/bang) | `/bang/` |
| Catan Online | [apps/catan](./apps/catan) | `/catan/` |
| Love Letter | [apps/love-letter](./apps/love-letter) | `/love-letter/` |
| Sixnimmt | [apps/sixnimmt](./apps/sixnimmt) | `/sixnimmt/` |
| Rails | [apps/rails](./apps/rails) | `/rails/` |

## Setup

```sh
git clone <boga-repo>
cd boga
just install      # npm install for every workspace
just test         # deploy scripts, then every app and package
just build        # build every app
```

Run one game while developing: `npm run dev -w @boga/catan` (server on :3001,
client on :5173), `npm run dev -w @boga/sixnimmt` (:3002, :5174),
`npm run dev -w @boga/rails` (:3003, :5175), or
`npm run dev -w @boga/love-letter` (:3004, :5176), or
`npm run dev -w @boga/bang` (:3005, :5177). The root justfile also has
short game recipes: `just dev-catan`, `just dev-sixnimmt`, `just dev-rails`,
`just dev-love-letter`, `just dev-bang`, plus matching `build-*`, `test-*`, `simulate-*` and
`start-*` recipes.

## Running at home

Boga is meant for a home network: nothing needs the internet once it is installed
(fonts and assets are bundled), and any device on the network can open it.

```sh
just local-up          # builds what changed, then serves everything on port 8080
just local-up --force  # rebuild everything, even if nothing changed
just local-down        # stops it
```

`local-up` prints the addresses to open, for example `http://localhost:8080/` on
this machine and `http://<this machine's address>:8080/` from a phone or another PC.
Set `BOGA_LOCAL_PORT` to change the port. The site is plain HTTP; allow the port in the
machine's firewall if other devices cannot connect.

One process (`apps/home/server`) serves the homepage at `/` and mounts every game
under `/<id>/`, each with its own rooms, saves and Socket.IO endpoint at
`/<id>/socket.io`. There is no reverse proxy. Builds run in parallel, and an app is
skipped when its sources, `packages/` and the lockfile are unchanged. Server logs are in
`.local/boga.log`.

### With Docker

Requirements: Docker with Compose and [just](https://just.systems).

```sh
just deploy-all    # one image with the homepage and every game, on port 80
just down          # stop the container, keep game data
```

`deploy-all` runs `docker compose up -d --build`. The single image is built from the
repository root (`Dockerfile`), builds every app for its own `/<id>/` prefix, and keeps all
rooms in the `boga-data` volume (`/data/<id>/rooms.json`), so they survive redeploys.
Set `BOGA_PORT` to publish a port other than 80. Put your own reverse proxy in front
if you want HTTPS.

## Adding a game

1. Create `apps/<name>` with its own `package.json` (workspace name `@boga/<name>`).
2. Define the game for the shared server: a `GameDefinition` (create, apply an
   action, per-player view, validate a saved state) passed to `createRoomStore`,
   then `createGameServer` in `server/index.ts`. See `apps/sixnimmt/server`.
3. Use `useGameConnection` from `@boga/game-client` for the browser side, and
   `@boga/config` for the tsconfig and Vite base-path setup.
4. Add `boga.game.json`, and export the server from `server/index.ts` as `game`
   (`export { server as game }`) so the boga server can mount it.
5. Run `just install` and `just local-up`. The homepage and routes pick the game up
   from its manifest.

### Game contract

An app in `apps/` is a game when it contains:

- `boga.game.json`:

  ```json
  {
    "id": "catan",
    "name": "Catan Online",
    "description": "Multiplayer browser version of the Catan board game."
  }
  ```

  `id` is the URL prefix and the socket path: lowercase letters, digits and dashes,
  starting with a letter.
- A `build` script that honours the `BASE_PATH` environment variable (the client must
  serve its assets and API under `/<id>/`). The deploy build sets it.
- `server/index.ts` exporting `game`, the result of `createGameServer`. The boga server
  calls `game.mount(...)` and `game.enablePersistence(...)`; the server does not need to
  know its prefix, because it is mounted under it. Under boga, a game's health check is
  `/<id>/api/health`.

## Notes

- `apps/home/src/games.generated.json` is generated from the manifests and ignored by git.
- [LICENSE](./LICENSE) is the only license file at the root: the project's MIT license, followed by
  the notices for third-party code and assets.
