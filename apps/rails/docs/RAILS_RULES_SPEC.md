# Rails Rules Specification and Implementation Audit

## Reference and scope

Rails is a browser game based on the rules of the Europe edition of a popular
train route-building board game. This is an original, paraphrased checklist of
the rules the game implements, how each one is covered, and where it differs.
The rules were taken from three independent write-ups, because the publisher's
rulebook PDF could not be fetched while this was written (see
[Data sources](#data-sources)). The first of them states that it checks its rules
and board against the publisher's 2019 rulebook.

It covers the 2–5 player base game on the Europe board: 47 cities, 101 routes
(18 tunnels, 13 ferries), 110 train cards and 46 destination tickets. It does not
cover variants, expansions or the 1912 or other editions.

The implementation review covered the shared rules engine, the board data, the
per-player views, the room store and saved-game validation, and the interface.
Validation on 2026-11-29 passed: the Rails test suite (72 tests), the build, and
`npm run simulate` for 2, 3 and 5 players (every game finished with all 110 cards
accounted for at every step).

## Verdict

The game implements the whole base-game turn structure: the two-card draw with
the locomotive rules, the face-up market and its reset, claiming routes with
single-color, gray, locomotive and ferry payments, tunnels with the three-card
reveal, double-route restrictions by player count, destination tickets, stations
that borrow routes, the last round, and final scoring with the longest-path bonus.

Three points are deliberately different from the physical game and are listed under
[Deviations](#deviations): the first player is random, a player with no possible
action can pass, and a market that cannot be fixed is accepted after ten resets.

## Status key

- **Implemented** — inspected behavior matches the requirement and a test covers it.
- **Partial** — the core behavior exists, but a detail differs or is unverified.
- **Variant** — an intentional difference from the physical rules.

## Requirements and compliance

### Components and setup

| Requirement | Status | Notes |
| --- | --- | --- |
| 2–5 players | Implemented | `MIN_PLAYERS`, `MAX_PLAYERS`; the room store refuses a sixth seat. |
| 110 train cards: 12 each of 8 colors and 14 locomotives | Implemented | `buildTrainDeck`; every step of every simulated game checks the total of 110. |
| 45 wagons and 3 stations each | Implemented | |
| 46 tickets: 40 regular and 6 long | Implemented | `shared/maps/europe.ts`; `map.test.ts` pins the counts and point totals (321 and 123). |
| Each player starts with 4 train cards, and 5 cards are turned face up | Implemented | |
| Starting tickets: 1 long and 3 regular, keep at least 2 | Implemented | Everyone chooses at the same time. Rejected starting tickets leave the game. |
| First player | Variant | Chosen at random from the seeded RNG; the physical game decides by travel. |

### The turn

| Requirement | Status | Notes |
| --- | --- | --- |
| One action per turn: take cards, claim a route, take tickets, or build a station | Implemented | `phase` is `turn`, then `drawSecond`, `tickets` or `tunnel` while an action is in progress. |
| Take two cards, from the deck or face-up, in any mix | Implemented | |
| A face-up locomotive counts as both draws | Implemented | It ends the turn. |
| A face-up locomotive cannot be taken as the second card | Implemented | Also absent from `legalMoves`. A locomotive from the deck is an ordinary card. |
| The market is refilled right away | Implemented | |
| Three face-up locomotives: replace all five | Implemented | Repeats until fewer than three. See the guard under Deviations. |
| An empty deck is refilled by shuffling the discard pile | Implemented | If both are empty the deck cannot be drawn from; a turn with one card taken ends if no second card exists. |
| No hand limit | Implemented | |

### Claiming routes

| Requirement | Status | Notes |
| --- | --- | --- |
| Pay one card per space, all of the route's color | Implemented | `validatePayment`. |
| A gray route takes one color of the player's choice | Implemented | |
| Locomotives replace any card | Implemented | Including all-locomotive payments. |
| Take wagons and score by length: 1, 2, 3, 4, 6, 8 give 1, 2, 4, 7, 15, 21 | Implemented | `ROUTE_POINTS`, tested. |
| A route need not connect to earlier routes | Implemented | |
| Partial payment and two routes in one turn are not allowed | Implemented | |
| Double routes: with 2 or 3 players only one line may be used | Implemented | The second line is closed to everyone. |
| Double routes: with 4 or 5, both lines may be used | Implemented | Never by the same player, at any player count. |
| Ferries need at least as many locomotives as ferry symbols | Implemented | The locomotives count towards the length. |
| Tunnels: three cards are turned over from the deck | Implemented | Fewer if the decks are short. |
| Each revealed card of the paid color, and each locomotive, costs one extra card | Implemented | The extra is paid with that color or locomotives. |
| A tunnel paid with locomotives only is matched by revealed locomotives only | Implemented | |
| The player may pay or give up; giving up returns the paid cards and ends the turn | Implemented | The revealed cards are discarded either way. |
| Wagons are needed only for the route's length, not for the extra cards | Implemented | |

### Tickets and stations

| Requirement | Status | Notes |
| --- | --- | --- |
| Take up to three new tickets, keep at least one | Implemented | Fewer when the ticket deck is nearly empty; none when it is empty. |
| Rejected tickets go under the deck | Implemented | Unlike starting tickets, which leave the game. |
| Tickets and hands are hidden; their counts are public | Implemented | `shared/redact.ts`; the multiplayer tests check what a client receives. |
| A station costs 1, then 2, then 3 cards of one color | Implemented | Locomotives replace cards. |
| One station per city | Implemented | |
| A station can be built before any route reaches the city | Implemented | |
| Each station lets the player borrow one route of another player at its city | Implemented | For tickets only; the best combination of borrowed routes is chosen automatically (most points, then most completed tickets). |
| A borrowed route adds no points and does not count for the longest path | Implemented | |

### The end and the score

| Requirement | Status | Notes |
| --- | --- | --- |
| A player who ends a turn with 2 wagons or fewer starts the last round | Implemented | |
| Every player, including that one, then takes one more turn | Implemented | `lastRoundTurns`. |
| A completed ticket adds its value; an incomplete one subtracts it | Implemented | |
| Each unused station is worth 4 points | Implemented | |
| The longest continuous path scores 10, shared when tied | Implemented | A path may revisit cities and loop but never uses a route twice. |
| Tie on points: most completed tickets, then most unused stations, then the longest-path bonus | Partial | Taken from the source write-up of the 2019 rules. Check it against your copy of the rulebook. Players still tied share the win. |

## Deviations

- **First player.** Chosen at random instead of by the physical game's travel rule.
- **Passing.** A player with no possible action (for example, when every deck is
  empty and they cannot claim anything) can pass. The physical game has no such rule.
- **Market reset limit.** If the three-locomotive reset happens ten times in a row
  (only possible with a nearly exhausted deck), the market is accepted as is, so a
  turn can never loop forever.
- **Stations are resolved automatically.** The game picks the best borrowed routes
  at the end, so players never choose them.

## Data sources

The publisher's rulebook lists the board but not every ticket, so the data comes from
transcriptions that were compared with each other.

- **Tickets (46).** The list of regular and long tickets is identical in two
  independent transcriptions:
  [11samype/TicketToRideEurope](https://github.com/11samype/TicketToRideEurope/blob/master/destinations.txt)
  and [brts-u/TicketToRide](https://github.com/brts-u/TicketToRide/blob/main/static/europe/tickets.txt).
  A third, [onetaper-gleb/ticket-to-ride](https://github.com/onetaper-gleb/ticket-to-ride/blob/main/src/data/europe.ts),
  gives the same set.
- **Routes (101).** From the audited list in
  [onetaper-gleb/ticket-to-ride](https://github.com/onetaper-gleb/ticket-to-ride/blob/main/docs/europe-rules.md),
  which checks its board against the 2019 rulebook and lists the errors it corrected in the other
  transcriptions. Compared with
  [jessieblaeser/Ticket-to-Ride-Europe](https://github.com/jessieblaeser/Ticket-to-Ride-Europe/blob/main/bin/routes.csv):
  the 12 routes that differ are all errors the audit lists: eight black routes written as blue, two
  lengths (Barcelona–Marseille and Berlin–Danzig) and two colors (Dieppe–Brest and Vienna–Zagreb).

None of these is the publisher's scan of the board. The totals below are checked by
`shared/__tests__/map.test.ts`, which makes a transcription slip that changes any of them fail:

| Fact | Value |
| --- | --- |
| Cities | 47 |
| Routes | 101: 18 tunnels, 13 ferries, 11 double pairs |
| Wagon spaces | 299 in total |
| Routes per color | 8 for each of the 8 colors; 37 gray routes of 121 spaces |
| Spaces per color | 23 for blue and green, 22 for the other colors |
| Tickets | 46: 40 regular worth 321 in total, 6 long worth 123 in total |

A slip that keeps these totals intact (for example swapping two colors) would not be
caught. If you own the physical game, comparing a few routes with the board is worth
doing.

## Differences from the earlier implementation

Comparing its engine with then rules above found these differences, all corrected in Rails:

| Rule | Earlier implementation | Rails |
| --- | --- | --- |
| Taking a face-up card | Always ended the turn | Two cards; only a locomotive counts as both. |
| Three face-up locomotives | Not handled | The market is replaced. |
| Both decks empty | A new deck appeared | No more cards; the turn goes on. |
| Tunnels | Always needed one locomotive | Three-card reveal and extra cards. |
| Last round | When no route could be built | At 2 wagons or fewer. |
| Tickets | 38, 8 of them real | The 46 from the board game, with 6 long ones. |
| Routes | 99 routes, 9 tunnels, 12 ferries | 101 routes, 18 tunnels, 13 ferries. |
| Game state | Decks kept outside it, lost on restart | All in the state, so games survive a restart. |

## Validation

- `npm test -w @boga/rails` runs the 72 tests: board data (8), rules and graph logic (42),
  views and room store with real sockets and saved games (11), and the client's board
  geometry and text (11).
- `npm run simulate -w @boga/rails -- <seed> <players>` plays a reproducible random game and
  checks the card count at every step.
- A property test plays 24 random games with 2–5 players: every game finishes, every
  card is accounted for at every step, and every payment that `legalMoves` offers
  (at the lowest and highest locomotive count) is accepted by `applyAction`.
- Saved games are validated on load: card totals, tickets held at most once, wagons
  and stations matching what was built, and a tunnel phase with a tunnel. An invalid
  save stops the server instead of being loaded.
- The interface was checked in a real browser: a full game against a bot over sockets,
  the ticket, station, tunnel and results screens, and phone layouts at 844×390 and 390×844.

## Not checked

- Route colors and lengths against a physical board (see Data sources).
- The tie-break order against the current rulebook.
- Human difficulty, game length and fairness of the random first player.
