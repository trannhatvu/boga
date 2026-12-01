---
applyTo: "apps/catan/**"
---

# Catan

Game-specific notes; the shared rules are in the root `AGENTS.md`.

Catan Online: TypeScript, React, Vite, Express and Socket.IO. Dev: server on 3001, Vite
on 5173. Save path override: `CATAN_DATA`. See `apps/catan/README.md` for gameplay.

- For the full site, run `just local-up` from the repository root. Catan is served at
  `/catan/` on port 8080 and its unified save is `$BOGA_DATA/catan/rooms.json`.
  Use `just deploy-all` for the Docker image.

- `shared/types.ts` defines game state and actions; `shared/rules.ts` owns
  `applyAction`, `legalMoves`, scoring and rule validation.
- `shared/layout.ts` derives the board graph; `scenario.ts`, `setup.ts` and
  `rng.ts` define maps and deterministic generation. Preserve the canonical board graph.
- `shared/redact.ts` builds each player's private view and legal moves.
- `server/rooms.ts` defines Catan for the shared server: rules hooks, the lobby map
  setting, and `server/validate.ts` checks saved games. `server/index.ts` adds the
  `room:map` event.
- `src/net/useGame.ts` wraps the shared connection hook; `src/ui/` and `src/App.tsx`
  implement the interface. `src/board/` renders the SVG board; `src/board3d/` renders the
  lazy-loaded 3D board and falls back to 2D; `src/fx/` derives effects from view changes.
- Keep the 2D and 3D boards consistent with the same view and legal moves, including the
  2D fallback and reduced-motion behavior. For visual or interaction changes, check both
  modes.
- The game screen follows `.github/instructions/boardgame-ui.instructions.md`. In Catan:
  the top bar holds the players (`Players` in `src/ui/Rail.tsx`), the turn banner, an
  Event log button and the "more" menu; a narrow left rail (`.rail`) holds the `Bank` and
  the `HandBar` (cards, dice, prompt, actions); the event log opens in `LogModal`. Phones
  (900px wide or 500px high) put the rail under the board, or on the right in landscape.
  After a layout change, check 1440×900, 390×844 and 844×390.
- Tests live in `shared/__tests__/`, `server/__tests__/` and `src/__tests__/`.
