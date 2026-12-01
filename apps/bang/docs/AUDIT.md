# Bang! audit

**Audit date:** 2026-12-01

**Scope:** `apps/bang/`, its homepage and deployment surfaces, and the shared
server, client, UI and theme contracts it uses.

**Reference commit:** `87298ba`

The fixes are tracked in [IMPROVEMENT_PLAN.md](./IMPROVEMENT_PLAN.md).
Finding IDs (`BG-xx`) are shared between this report and the plan.

## Method

- Read every TypeScript, test, documentation and integration file added by the
  Bang! commit.
- Compared the implementation with the repository's gameplay, redaction,
  persistence, UI and screenshot conventions.
- Ran the committed baseline:
  - `npm test -w @boga/bang`: 16 tests passed.
  - Fixed-seed 4- and 7-player simulations completed.
  - `BASE_PATH=/bang/ npm run build -w @boga/bang` passed.
  - The integration checker reported 74 OK and 0 warnings.
  - The root `npm test` and `npm run build` commands passed.
- Ran deterministic, hand-built probes for privacy, character abilities,
  terminal states and persistence.
- Ran ten seeds at each of 4, 5, 6 and 7 players with the simulator's bot.
  Of 40 games, 39 failed a state, legal-action or liveness invariant before
  2,000 actions.
- Started the unified deployment, checked both health endpoints and verified
  the entrance and lobby in a browser.
- Captured the committed 1440x814 entrance, lobby and character-draft
  screenshots. No alternate viewport or completed-game capture was produced.

## Summary

The integration shell is present: Bang! has a manifest, shared room server,
per-player views, seeded state, a React client, tests, a simulator, homepage
entry, recipes, screenshots and game documentation. The copied assets are
tracked with LFS where required.

The first release is not yet a complete or reliably playable adaptation. The
current fixed-seed simulations can reach a result only by accepting a
follow-up action after the winning state has already been overwritten. The
human client cannot complete several required phases, the private-card choice
metadata leaks opponent hand identifiers, and multiple advertised character
abilities are missing or incorrect.

| Area | Rating | Main issue |
| --- | --- | --- |
| Rules correctness | Unsafe | Winner state is overwritten; character and card behavior is incomplete |
| Hidden information | Unsafe | Panic!/Lightning metadata contains opponents' hidden hand IDs |
| Persistence | Weak | Produced states can fail their own validator; phase and card metadata checks are shallow |
| Liveness | Weak | 39 of 40 multi-seed games failed before a clean result |
| Gameplay interface | Weak | Required phases and target choices are not rendered |
| Localization | Weak | Only two server errors translate; help and log text are still raw English |
| Accessibility | Weak | Custom modal has no focus or keyboard lifecycle |
| Tests | Weak | The 16 tests cover a small setup/redaction slice, not normal play |
| Docs and legal | Blocked | The plan claims completion-level behavior; asset provenance is unresolved |

## What already works

- The app is mounted and listed by the manifest, homepage and deployment
  commands.
- The game uses the shared room store, Socket.IO server, seat storage,
  entrance, lobby, top bar and connection hook.
- The state keeps its PRNG seed, so explicit seeds reproduce the same setup.
- A basic 84-card count and ID uniqueness check runs in the simulator.
- Opponent hand arrays, deck order and the top-level RNG state are absent from
  the committed view shape.
- The lobby enforces 4-7 players, and current socket ownership comes from the
  shared server.
- Bang-specific integration, test, build and simulation commands exist.

## Findings

### P0: breaks a normal game or leaks protected information

#### BG-01: A terminal response is reset to `play`

After lethal damage, `endCheck` records winners and sets `phase = 'finished'`.
The response continuation then clears `pendingAction` and unconditionally
sets `phase = 'play'` again in
[rules.ts](../shared/rules.ts#L675).

A deterministic probe killed the Sheriff, received the winning Outlaw in
`winners`, and received `phase: 'play'` in the same result. The fixed-seed
simulator appears to finish only because `applyAction` runs `endCheck` again
on its next action.

The multi-seed run recorded 12 winner-with-nonterminal-phase failures.

#### BG-02: Opponent hidden hand IDs escape in legal-move metadata

For Panic! and Lightning/Cat Balou, `legalMoves` puts every selected target's
hand and table IDs into `replacedCardIds`
([rules.ts](../shared/rules.ts#L340)). `viewFor` forwards that object unchanged
as part of `legal`.

A probe selected the actor's view and recovered all of the target's hand IDs
from `view.legal.targets[].replacedCardIds`. A stable ID can correlate a
private card as it moves, and it is not an acceptable anonymous choice token.

#### BG-03: The human client cannot complete required phases

The client reads `chooseCharacter`, `playCards`, `discardCards`, `startTurn`,
`endTurn` and `respond`
([Game.tsx](../src/ui/Game.tsx#L26)), but it never renders controls for:

- Jesse Jones' draw source and player target;
- Kit Carlson's three-card choice;
- Lucky Duke's draw-check choice;
- General Store drafting;
- Sid Ketchum's discard ability;
- choosing a Panic!/Lightning target card;
- choosing replacement equipment.

Kit, Jesse or General Store states can therefore be reached by the server but
cannot be advanced by a human player. This is a normal-play stall, not an
edge-only UI gap.

#### BG-04: `legalMoves` and `applyAction` disagree

The two seed simulations currently in the package do not prove symmetry.
The broader 40-game run found legal actions rejected for:

- Jail: the target already had Jail, although legal targeting included that
  player;
- Sid Ketchum: the ability was advertised at full health or with too few
  cards;
- other bot-visible combinations that reached incomplete phases.

The first aggregate probe produced:

| Failure | Count |
| --- | ---: |
| Winners with a nonterminal phase | 12 |
| "Your health is full" for a legal ability | 8 |
| Jail target already jailed | 4 |
| Sid Ketchum with too few cards | 2 |
| Runtime state rejected by `isGameState` | 4 |
| 2,000-action timeout | 9 |

Only one of 40 games completed without one of these failures.

### P1: wrong rules, privacy or liveness gaps

#### BG-05: The Sheriff is hidden and every unknown role is shown as Renegade

`viewFor` reveals a role only to its owner or after death
([redact.ts](../shared/redact.ts#L49)). The Sheriff's public role is therefore
hidden from the table. The client then maps every `null` role to `Renegade`
([Game.tsx](../src/ui/Game.tsx#L52)), so it displays false role information
for the other players.

#### BG-06: Several advertised character abilities are missing or wrong

The spec says all 16 characters are represented, but the implementation does
not apply their full behavior:

- Calamity Janet accepts a Missed! as a play but leaves it in hand.
- Slab the Killer's Bang! is cancelled after one Missed!.
- Sid Ketchum heals after only one discard when holding two cards.
- Suzy Lafayette never draws after emptying her hand.
- Lucky Duke has no draw-check choice.
- Vulture Sam receives cards only from players he directly damages.
- Bart Cassidy draws one card per damage event rather than per lost life
  where required by the selected rules.
- El Gringo deterministically steals the first hand card instead of resolving
  the hidden choice.
- Jesse Jones and Kit Carlson have engine branches but no legal human flow in
  the client.

These are separate rule surfaces and need one deterministic test each.

#### BG-07: Damage and death resolution is incomplete

Players are eliminated immediately at zero or negative HP. There is no
unresolved hit phase in which Beer can save the target. Dynamite can drive HP
below zero, and a character dying from a status effect is handled differently
from a player killed by a card.

The current winner check does not implement or document the selected
outlaw/deputy death rewards and penalties. The plan must settle that policy
from the authoritative rules before the engine is treated as complete.

#### BG-08: The exact deck and card semantics are not pinned

The deck test proves only 84 unique generated IDs. It does not pin suit/rank
frequency, exact draw-check outcomes, per-name copy counts or the selected
replacement for the custom Lightning/Alijo cards.

The generated deck also compresses repeated suit/rank data into identical
cards for several card families
([deck.ts](../shared/deck.ts#L31)). Draw checks can depend on that metadata.
The intended 84-card source composition must be documented and tested.

#### BG-09: Winning-team membership is incomplete

When the Outlaws win, `endCheck` includes only Outlaws who are still alive.
Team victory should have an explicit winner membership rule that is applied
consistently and shown on the result screen. The current view cannot explain
why the match ended or which side won.

#### BG-10: Runtime states can fail the app's own save validator

`damage` subtracts the full amount without clamping HP, while `isPlayer`
requires HP to be a nonnegative integer. The multi-seed probe produced a
dead player at `hp = -1`; `isGameState` rejected that naturally produced state.

The transition contract currently permits states that cannot be saved and
reloaded.

#### BG-11: Saved-state validation is structural, not semantic

The validator accepts:

- a known card ID with a different name, effect, suit or value;
- impossible HP and max-HP values;
- dead players with positive HP or live players with zero HP;
- unreferenced or malformed pending actions and response queues;
- invalid phase/index relationships;
- arbitrary event records;
- inconsistent winner and terminal-state combinations.

It checks the card count and unique IDs, but not the canonical card record
([rooms.ts](../server/rooms.ts#L105)).

#### BG-12: The saved-state shape and version policy are not explicit

The state includes `sidDiscardCount`, `drawChoiceCards`,
`drawChoiceReason`, `turnPlayedCards`, a `duel` phase and a `drawCheck` phase.
Several are unused, while the phase list in the validator omits the
`drawCheck` phase. Any future implementation would change save shape without a
documented migration path.

#### BG-13: Disconnecting the required player does not pause the room

The `GameDefinition` does not provide `requiredPlayerIds`
([rooms.ts](../server/rooms.ts#L154)). The shared store therefore has no
player whose disconnection should pause a character choice, attack response,
draw phase or General Store choice.

The client also has no paused-room resume/end controls.

#### BG-14: Seat and reconnect coverage is missing

The multiplayer suite has three tests. It does not cover:

- reconnect preserving a hand and phase;
- a replaced socket losing authority;
- out-of-turn or stale action rejection;
- third-player payload privacy after cards have been dealt;
- pause, resume and host-only end;
- reconnect in every mandatory-response phase.

#### BG-15: Phase actions cannot render from the current legal shape

The Jesse Jones source list contains one `"player"` string per eligible
target but no public player ID mapping. General Store and Kit expose card IDs,
which are public/private for the correct owner. The response list exposes the
response type but not the IDs of cards that can satisfy it.

The legal view should carry exactly the data required to render a choice
without repeating rules or exposing hidden hands.

#### BG-16: The client chooses opponents and hidden cards for the player

For every targeted card, the client sends the first legal player ID
([Game.tsx](../src/ui/Game.tsx#L59)). The UI never lets the player choose a
target, a public equipment card, or a random-hidden-hand action. This changes
the effect and makes the shared `legalMoves` contract incomplete at the
interaction layer.

#### BG-17: Results, exit, pause and action errors are not surfaced

The game screen has no exit control, result panel, winner explanation,
paused-room controls or error toast. If the room rejects an action, `api.error`
is not displayed in the active game. A player can reach a terminal or paused
state with no visible recovery path.

#### BG-24: The rule and simulation suite is too narrow

Only 10 rules tests cover setup, basic redaction and distance. There is no
direct test for most cards, 10 of the 16 character ability edges, damage/death
resolution, role rewards, terminal state, General Store, Jesse Jones, Kit
Carlson or Lucky Duke.

The committed simulator runs one seed at the minimum and one seed at the
maximum. Its extra `endCheck` call can hide a terminal-state bug on the
following action. The 40-game matrix found 39 failures.

#### BG-25: Privacy and save tests do not cover the risky shapes

The real-socket redaction test runs before hands have been dealt and checks
only top-level deck/RNG strings. It does not reach Panic!/Lightning legal
metadata, private responses, character choices or a third uninvolved player.

The persistence suite has three cases and does not reload a valid room, assert
seat-token restoration or mutate one fixture per invariant. It also
reproduces the card count without checking canonical card metadata.

#### BG-26: There are no client contract tests

`apps/bang/src/` has no test file. Nothing verifies that every legal phase has
a control, only legal cards are enabled, targets are not preselected, errors
and results render, or Exit/Pause actions use the shared connection API.

### P2: quality and usability

#### BG-18: Public table information and event text are incomplete

The table shows only deck/discard counts, not the top discard or status of
pending public choices. The event log prints raw event kinds such as
`play · turn 1`. It does not name the player, card, target, damage source,
draw check, winner or role-reveal consequence.

#### BG-19: The copied art is unused

The commit contains 44 WebP cards, 9 SVG icons and an ICO, but the Bang!
client contains no reference to `public/cards` or `public/icons`. The cards
render as text rectangles, and the role/character art does not appear.

#### BG-20: Sound and music controls are placeholders

The sound button only toggles React state. The music button is always off and
its click handler is empty
([Game.tsx](../src/ui/Game.tsx#L80)). None of the copied MP3 files is used,
and the app does not subscribe to the global music preference. Reduced-motion
and first-interaction sound behavior are therefore not implemented.

#### BG-21: Bilingual copy stops at the simple screen labels

The Help dialog and player count use English literals. Event descriptions,
characters, roles and the rule errors are not translated. The Vietnamese
server-error map has only two entries
([i18n.tsx](../src/i18n.tsx#L244)), and active-game errors are not shown at
all.

#### BG-22: Dialog and keyboard behavior is incomplete

The custom overlay has `aria-modal` but no focus entry, focus trap, focus
restore or Escape handling. Required phases are not represented as blocking
dialogs, and keyboard activation has not been tested for every legal target
or card choice.

#### BG-23: Required responsive evidence is missing

The screenshots are 1440x814 only. The screen stylesheet has desktop and one
700px switch, but there is no 1024x768, 844x390 or 390x844 browser evidence.
The portrait flow puts a minimum-height board before the hand/rail, so hand
and action visibility need to be measured.

#### BG-27: Screenshot captures include live demo identity data

Unlike Love Letter's capture, `capture_bang` does not call
`redact_demo_players` before the lobby or game screenshot
([capture_screenshots.py](../../../.github/skills/boga-screenshots/scripts/capture_screenshots.py#L251)).
The current captures can expose the live room code and demo player names.

#### BG-29: The rules spec and README overstate completion

The rules spec says all 16 characters are represented and effects follow the
reference "where implemented", but it does not state which abilities and card
effects are missing or intentionally different. The README has no gameplay
rules, screenshots or known limitations.

#### BG-30: Dead state and unused dependencies obscure the real model

Unused state includes `sidDiscardCount`, `drawChoiceCards`,
`drawChoiceReason`, `turnPlayedCards`, `chooseDrawCheck` and unreachable phase
values. `lucide-react` and the bundled font packages are not used by Bang!
source yet. Remove these only after the complete state design is fixed and
migrated.

### External risk resolved by user authorization

#### BG-28: Copied asset and source rights remain unverified

The committed [LICENSE](../../../LICENSE) notice records that the reference
origin, per-asset ownership and license could not be established. The user
explicitly authorized keeping the copied assets and accepted the
unverified-rights risk. The missing provenance remains documented in
`LICENSE`, but it is no longer a blocking implementation decision.

## Probe results

| Probe | Result |
| --- | --- |
| Lethal Sheriff attack | `winners` was set, then `phase` returned to `play` |
| Panic!/Lightning target metadata | The opponent's complete hand ID list was present |
| Sheriff in a guest view | Role was `null` |
| Calamity Janet plays Missed! | Accepted and the card remained in hand |
| Slab the Killer receives one Missed! | Attack ended with no second response |
| Sid Ketchum starts with two cards | One discard healed one HP and ended the phase |
| Mutated card plus `hp = 99` | `isGameState` returned `true` |
| 40 seeded games at 4-7 seats | 39 failed a terminal, legal-action, validator or liveness check |

## Recommended order

1. Fix terminal state, hidden-card redaction and legal-move symmetry.
2. Complete and freeze the rule/state model with exact card and character
   semantics.
3. Make every produced state saveable and every required phase pausable.
4. Build the complete human decision flow and result/recovery controls.
5. Finish i18n, art, audio, accessibility and responsive evidence.
6. Add adversarial rule, privacy, persistence and client tests.
7. Resolve attribution or replace copied assets, then update docs.
