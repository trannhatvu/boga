# Project Improvement Plan

**Status:** First release delivered — items 1–4 complete, 5–9 open
**Prepared:** 2026-11-29

**Cross-game reconciliation:** 2026-12-01
This plan remains the Rails-specific tracker. Cross-game findings and ownership
boundaries are coordinated in
[CROSS_GAME_IMPROVEMENT_PLAN.md](../../../../docs/CROSS_GAME_IMPROVEMENT_PLAN.md).
The baseline audit used commit `4d8fa3e`: 81 Rails focused tests passed, fixed-seed
2- and 5-player simulations completed, and the Rails sub-path build passed.

Code paths are relative to `apps/rails`.

## Recommended order

1. Port the game onto the boga stack with a pure, saveable engine (complete).
2. Correct the rules and the board data (complete).
3. Rebuild the interface on the shared connection layer, with phone layouts (complete).
4. Document the rules and verify the game in a browser (complete).
5. Verify the board against a physical copy.
6. Make the end of a game easier to follow.
7. Add a turn timer and spectators.
8. Add sound, animation and languages.
9. Add computer players.

Complete and validate each delivery before moving to the next.

## 1. Port the game onto the boga stack (complete)

**Goal:** One game, same stack as the others, saveable, and testable without a browser.

**What changed**

| Area | Earlier implementation | Rails |
| --- | --- | --- |
| Engine | A class holding the decks outside the state | Pure `applyAction` over a seeded state in `shared/rules.ts`. Decks and RNG live in the state, so games survive a server restart. |
| Server | Its own Express/Socket.IO code and room service | The shared `@boga/game-server` room store; the game supplies a definition and a saved-state validator in `server/rooms.ts`. |
| Client state | zustand store and its own socket wiring | `useGameConnection` from `@boga/game-client`. |
| Board | Konva canvas, 527 lines | SVG with pan and zoom (wheel, drag, pinch) in `src/board/`. Claimable routes and cities can be reached and activated with the keyboard. |
| Styling | Tailwind plus a 1,453-line stylesheet | Tailwind 4 utilities and a short stylesheet for the page layout. |
| React | 19 | 18, like the other games. Nothing needed 19. |
| Languages | RU, UK, EN, DE | English only. |
| Map data | Duplicated in the shared package, the client and a calibration tool | One file, `shared/maps/europe.ts`, with a test of its totals. |
| Logo | A "Ticket to Ride" logo image | A new logo drawn in SVG and CSS (`src/ui/Logo.tsx`). |

**Left out on purpose:** the turn timer, spectators, language picker and the map calibration tool.

## 2. Correct the rules and the board data (complete)

See [RAILS_RULES_SPEC.md](./RAILS_RULES_SPEC.md#differences-from-the-earlier-implementation) for the
table of eight differences that were corrected, including the 46 tickets, 101 routes, real tunnels and
the last-round rule.

## 3. Rebuild the interface (complete)

- Desktop: players, actions and tickets on the left; the map with the market under it; your cards and
  the event log on the right.
- Phone in landscape: the map stays in view on the left while the panels scroll on the right.
- Phone in portrait: one column ordered by use: map, market, your cards, players, actions, tickets, events.
- Choosing cards for a route or station, the tunnel decision, ticket choice, results with the tiebreak,
  and a how-to-play sheet.
- Hovering a ticket marks its two cities on the map.
- The game now uses the shared Boga connection, entrance, lobby, top bar,
  player-strip and theme components. Desktop and phone layouts follow the
  board-first rules in `.github/instructions/boardgame-ui.instructions.md`.
- `just local-up` serves the rebuilt interface at `/rails/` beside the other
  games; `just deploy-all` builds the same `/rails/` prefix into the Docker image.

## 4. Document and verify (complete)

- Rules specification, this plan, and screenshots in `docs/`.
- A full game was played through the real interface against a bot; the ticket, station, tunnel,
  results and phone screens were checked; saved games load back into the server.

## 5. Verify the board against a physical copy

**Goal:** Replace "transcribed and cross-checked" with "checked against the board".

**Why:** The board totals are tested, but a slip that keeps them intact (two colors swapped) would
pass. The publisher's board image could not be fetched while this was written.

**Steps**

- Compare every route's color and length with a physical board, or the rulebook's board picture.
- Check the tie-break order in the current rulebook.
- Record any fix in `shared/maps/europe.ts`; the data test keeps the totals honest.

## 6. Make the end of a game easier to follow

**Goal:** Players should see why they scored what they did.

**Relevant files:** `shared/graph.ts`, `src/ui/Results.tsx`, `src/board/Board.tsx`.

- Highlight the route chain that completed each ticket, and the route a station borrowed.
- Show the longest path on the map.
- Show a ticket's progress while playing (for example the shortest missing link).

## 7. Add a turn timer and spectators

**Goal:** Stop a disconnected or slow player from holding up the table, and let others watch.

**Relevant files:** `packages/game-server/`, `shared/rules.ts`.

- An optional timer per turn; at the limit, the engine ends the turn with a draw. This needs a small
  addition to the shared server, which every game would share.
- Spectators need a view without a seat (`viewFor(state, null)` already returns a public view).

## 8. Sound, animation and languages

- Animate drawing a card and claiming a route; honor reduced-motion.
- Sound effects for claim, tunnel and end of game, with the same controls as Catan.
- Translations, using the approach Catan uses for English and Vietnamese.

## 9. Computer players

**Goal:** Let one or two people play against the table.

- Start from `shared/bot.ts`, which only picks random legal moves.
- A useful bot needs route planning towards its tickets, which is a project in itself.

## Cross-game audit follow-up

The cross-game baseline did not find a new Rails rules or room blocker. Existing
ticket, wagon, card, route, station, and tunnel conservation checks remain the
main rule evidence.

| CG ID | Rails work | Status | Evidence |
| --- | --- | --- | --- |
| CG-02 | Add a full legal-move/apply symmetry candidate matrix for setup, ticket, tunnel, and turn phases | Todo | 42 rules and 7 multiplayer tests pass; individual cases exist but no exhaustive matrix |
| CG-03 | Preserve deck, discard, market, hand, tunnel, and ticket totals in every simulator and save fixture | In progress | Rail persistence already checks the train deck and repeated tickets |
| CG-05 | Add exact third-party payload checks for tunnel, offer, and private ticket fields | In progress | 3-player real-socket private hand test exists; tunnel/offer matrix remains |
| CG-06 | Add explicit state version, migration, and future-version rejection | Done | `STATE_VERSION = 1`, migration hook, old-save load, and future-save rejection pass |
| CG-07 | Keep stale-socket and host/reconnect invariants covered after timer work | In progress | Existing multiplayer tests cover disconnect/rejoin behavior |
| CG-08 | Keep end results connected to every terminal log/reason and tie-break path | Todo | Existing plan item 6 remains open for end-of-game explanation |
| CG-12 | Audit the ticket, tunnel, station, and results modals for focus/keyboard behavior | Doing | Entrance/lobby/game axe passes; modal keyboard/focus matrix remains |
| CG-16 | Define legal timeout actions for setup, turn, tickets, draw-second, and tunnel phases | Todo | Disconnected-player limitation remains explicitly open |

## Known limitations

- A disconnected player holds up the game until they return (there is no timer yet).
- The map picture does not fill the whole board area; the unused part is drawn as sea.
- Hovering a ticket needs a mouse or keyboard focus; on a phone it cannot be previewed.
