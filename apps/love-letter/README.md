# Love Letter

A bilingual 2–4 player hidden-hand card game for Boga. Deduce what opponents
hold, use the court's card powers, and win affection tokens over several rounds.

Built with TypeScript, React, Vite, Express and Socket.IO. 
Card illustrations and the logo were supplied for this game.

This is a fan implementation for private play. LOVE LETTER is a trademark of its
owner and this project is not affiliated with or endorsed by it; see the
[third-party notices](../../LICENSE).

## Quick start

```sh
just local-up
```

Open <http://localhost:8080/love-letter/> and share the four-letter room code.

## Screenshots

| Entrance | Lobby |
| --- | --- |
| ![Love Letter entrance](./docs/screenshots/entrance.webp) | ![Love Letter lobby](./docs/screenshots/lobby.webp) |

| Game |
| --- |
| ![Love Letter game](./docs/screenshots/game-desktop.webp) |

Alternate viewport captures (exact Chrome CSS viewports):

- [1024×768 entrance](./docs/screenshots/entrance-1024x768.webp), [lobby](./docs/screenshots/lobby-1024x768.webp), [game](./docs/screenshots/game-desktop-1024x768.webp)
- [844×390 entrance](./docs/screenshots/entrance-844x390.webp), [lobby](./docs/screenshots/lobby-844x390.webp), [game](./docs/screenshots/game-desktop-844x390.webp)
- [390×844 entrance](./docs/screenshots/entrance-390x844.webp), [lobby](./docs/screenshots/lobby-390x844.webp), [game](./docs/screenshots/game-desktop-390x844.webp)

## Commands

- `npm run dev -w @boga/love-letter` / `just dev-love-letter` — ports 3004/5176.
- `npm test -w @boga/love-letter` / `just test-love-letter`.
- `BASE_PATH=/love-letter/ npm run build -w @boga/love-letter` / `just build-love-letter`.
- `npm run simulate -w @boga/love-letter -- <seed> <players>`.
- `npm start -w @boga/love-letter` / `just start-love-letter`.

## Rules

A Vietnamese guide is in [docs/LOVE_LETTER_RULES_VI.md](./docs/LOVE_LETTER_RULES_VI.md).

- The 16-card deck has 5 Guards, 2 each of Priest, Baron, Handmaid and Prince,
  and 1 King, Countess and Princess.
- Each player starts with one card.
- One card is always set aside face down. With 2 players, three more are removed face up.
- On your turn the server draws a card for you, then you play one of your two.
- Protected players cannot be targeted until their next turn. Prince may target
  self; if no replacement is available, the target is eliminated.
- A Countess must be played when held with a King or Prince.
- A round ends with one survivor or when the draw pile empties. The highest
  remaining card wins, then the highest discarded-card total; exact ties share
  the round win.
- Token targets are 7, 5 and 4 for 2, 3 and 4 players.

## Hosting

Standalone rooms use `data/rooms.json`, or `LOVE_LETTER_DATA` when set. The
unified deployment stores them at `$BOGA_DATA/love-letter/rooms.json`. Saves are
validated before load; corrupt files stop the server rather than being repaired.

## Layout

- `shared/`: pure seeded rules, per-player redaction, bot and rule tests.
- `server/`: room definition, persistence validation and multiplayer tests.
- `src/`: shared entrance/lobby, 2D table, bilingual client and global
  language/music preferences.
- `docs/`: [rules spec](./docs/LOVE_LETTER_RULES_SPEC.md), [Vietnamese rules guide](./docs/LOVE_LETTER_RULES_VI.md) (Hướng dẫn chơi), the [audit](./docs/AUDIT.md), and the
  [improvement plan](./docs/IMPROVEMENT_PLAN.md) with per-milestone details in
  [docs/improvements/](./docs/improvements/).
