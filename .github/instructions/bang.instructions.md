---
applyTo: "apps/bang/**"
---

# Bang!

Game-specific notes; the shared rules are in `AGENTS.md`.

A 4–7 player Wild West role and card game. TypeScript, React, Vite, Express
and Socket.IO. Development uses server port 3005 and Vite port 5177. The
standalone save override is `BANG_DATA`.

- `shared/types.ts` defines the 84-card state, roles, phases and actions.
- `shared/deck.ts` owns the complete deck and 16-character list.
- `shared/rules.ts` owns setup, seeded transitions, targeting, abilities,
  turn flow, responses and win conditions.
- `shared/redact.ts` exposes no deck order, opponent hands, RNG state or
  reconnect secrets.
- `server/rooms.ts` validates saved state and card conservation.
- `src/` uses the shared entrance, lobby, top bar, theme and preferences.
- Run `npm test -w @boga/bang`, fixed-seat simulations and
  `BASE_PATH=/bang/ npm run build -w @boga/bang`.
