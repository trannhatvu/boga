# Bang!

A bilingual 4–7 player Wild West role and card game for Boga.

The first release has been audited. See [AUDIT.md](./docs/AUDIT.md) and the
[improvement plan](./docs/IMPROVEMENT_PLAN.md) before treating the character
and card rules as complete.

Built with TypeScript, React, Vite, Express and Socket.IO. The reference code
and assets were copied with the user's approval for adaptation. The source
origin/license remains unverified; see the [third-party notices](../../LICENSE).

## Quick start

```sh
just local-up
```

Open <http://localhost:8080/bang/> and share the four-letter room code.

## Documentation

- [Rules specification](./docs/BANG_RULES_SPEC.md)
- [Audit and baseline evidence](./docs/AUDIT.md)
- [Tracked improvement plan](./docs/IMPROVEMENT_PLAN.md)
- [Luật chơi bằng tiếng Việt](./docs/BANG_RULES_VI.md)

The illustrated table background in `public/table-background.webp` was supplied
as `Designer.png` by the project owner. Its origin and reuse terms remain
unverified.

## Screenshots

| Entrance | Lobby |
| --- | --- |
| ![Bang! entrance](./docs/screenshots/entrance.webp) | ![Bang! lobby](./docs/screenshots/lobby.webp) |

| Character draft | Play state at 1024×768 |
| --- | --- |
| ![Bang! character draft](./docs/screenshots/game-desktop.webp) | ![Bang! compact tabletop](./docs/screenshots/game-play-1024x768.webp) |

| Pending attack response at 390×844 |
| --- |
| ![Bang! response controls](./docs/screenshots/response-390x844.webp) |

Alternate viewport captures (exact Chrome CSS viewports):

- [1024×768 entrance](./docs/screenshots/entrance-1024x768.webp), [lobby](./docs/screenshots/lobby-1024x768.webp), [game](./docs/screenshots/game-desktop-1024x768.webp)
- [844×390 entrance](./docs/screenshots/entrance-844x390.webp), [lobby](./docs/screenshots/lobby-844x390.webp), [game](./docs/screenshots/game-desktop-844x390.webp)
- [390×844 entrance](./docs/screenshots/entrance-390x844.webp), [lobby](./docs/screenshots/lobby-390x844.webp), [game](./docs/screenshots/game-desktop-390x844.webp)

## Commands

- `npm run dev -w @boga/bang` / `just dev-bang` — ports 3005/5177.
- `npm test -w @boga/bang` / `just test-bang`.
- `BASE_PATH=/bang/ npm run build -w @boga/bang` / `just build-bang`.
- `npm run simulate -w @boga/bang -- <seed> <players>`.
- `npm start -w @boga/bang` / `just start-bang`.

## Hosting

Standalone rooms use `data/rooms.json`, or `BANG_DATA` when set. The unified
deployment stores them at `$BOGA_DATA/bang/rooms.json`. Corrupt saves stop the
server rather than being repaired.
