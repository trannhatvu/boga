---
applyTo: "apps/love-letter/**"
---

# Love Letter

Game-specific notes; the shared rules are in `AGENTS.md`.

A 2–4 player hidden-hand card game. TypeScript, React, Vite, Express and
Socket.IO. Development uses server port 3004 and Vite port 5176. The standalone
save override is `LOVE_LETTER_DATA`.

- `shared/cards.ts` and `shared/types.ts` define the 16-card deck and state. The state
  has a `version` (`STATE_VERSION`): **bump it and add a step in `server/migrate.ts`
  for every change to the saved state's shape**, or the unified server will refuse
  the old save and stop.
- `shared/rules.ts` owns play, targeting, effects, round scoring, co-winners and the
  seeded RNG state. `legalMoves` is the client contract and must list exactly what
  `applyAction` accepts (`shared/__tests__/legal.test.ts` enforces it).
- The server draws for the current player when a turn starts, so there is no draw
  action. One card is always set aside face down; two-player games also remove three
  face up.
- `shared/redact.ts` exposes one player's hand and private notes only. Opponent hands,
  deck order, the face-down card and the RNG state never leave the server during play.
  Hands are public only in `revealedHands`, after a round that ended by deck-out.
- `server/rooms.ts` validates every saved field and that all 16 cards are in exactly
  one place; `server/migrate.ts` upgrades older saves first.
- `src/ui/Game.tsx` renders the server's legal moves; do not reimplement card legality
  in components. `src/ui/Dialog.tsx` is the one modal (focus trap, Escape, inert page);
  `src/events.ts` writes the public text for the log and the last-play banner.
- Buttons and panels (`.panel`, `.btn-brass`, `.btn-wood`) come from
  `@boga/game-theme`. Face-down cards use `src/assets/cards/card_back.*`, darkened and sealed in CSS.
  The top bar's player strip moves to its own row below a width that depends on the
  player count (`.love-strip` in `styles.css`); keep those breakpoints when changing
  the bar.
- Card art has English names baked in; Vietnamese captions sit under cards.
- `desk-table.webp` is the game-table background. Convert replacement raster
  artwork to WebP and remove the original PNG/JPG before committing.
- Global language and music use `boga.language` and `boga.music`. The separate
  `love-letter.muted` key is only for the short game sound effects, which stay silent
  until the player's first interaction.
- Improvements are tracked in `apps/love-letter/docs/IMPROVEMENT_PLAN.md`.

Verification:

```sh
npm test -w @boga/love-letter
npm run simulate -w @boga/love-letter -- 1 2
npm run simulate -w @boga/love-letter -- 2 4
BASE_PATH=/love-letter/ npm run build -w @boga/love-letter
```
