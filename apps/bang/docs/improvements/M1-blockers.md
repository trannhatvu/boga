# M1: Blockers

Goal: preserve terminal states, keep private cards private and make the
server-provided action contract complete and symmetric. Status is tracked in
[IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

## BG-01: Preserve the winning phase

**P0 · Size S · Depends on: none**

`respond` currently records a winner and then sets the phase back to `play`.
Start by making terminal transition a single function that cannot be
overwritten by response-queue cleanup.

**Done when**

- [ ] A terminal damage, Dynamite, Jail or global response leaves
      `phase = 'finished'`.
- [ ] `pendingAction` and `responseQueue` are empty in every finished state.
- [ ] `applyAction` rejects a second action after the state becomes terminal.
- [ ] Direct tests cover Sheriff death, sole Renegade and Sheriff-team wins.
- [ ] The winner-with-nonterminal-phase count is zero in the multi-seed probe.
- [x] A direct state test keeps `finished` after lethal response damage.
- [x] Legal move metadata no longer exposes target hand IDs.
- [x] Jesse Jones has an explicit `chooseDrawPlayerIds` list.
- [x] Normal Missed cards are excluded from manual play and symmetry tests.
- [ ] The complete 4-, 5-, 6- and 7-seat probes show zero
      winner/phase mismatch.

## BG-02: Redact hidden card choices

**P0 · Size M · Depends on: BG-03**

Panic! and Lightning currently export the target's exact hand-card IDs in
`legal.targets`. Treat a hidden hand as anonymous from every non-owner view.

**Done when**

- [ ] The public target shape names a player and an allowed public location,
      not a secret card ID.
- [ ] A random hidden-hand card is selected on the server with the saved
      seeded RNG.
- [ ] Public equipment cards may be named by their public ID.
- [ ] A three-client socket test fails if any target hand ID appears outside
      the target's own payload.
- [x] A local redacted-view probe confirms no target hand ID appears in
      legal target metadata and a public hand count is used instead.
- [ ] The actor can still apply the legal action without learning its hidden
      choice in advance.

## BG-03: Complete the legal move schema

**P0 · Size M · Depends on: none**

The current arrays cannot represent Jesse Jones player targets, Kit Carlson
choices, Lucky Duke choices, response-card identity or equipment replacement
without inference.

**Done when**

- [ ] Character, draw, Kit, draw-check, play, target, response, discard,
      General Store, ability and end-turn choices have explicit public types.
- [ ] Every choice contains only the target, public card and anonymous choice
      metadata needed by a client.
- [ ] No client needs to repeat distance, target, response or phase rules.
- [ ] `duel`, `drawCheck`, `sidDiscardCount` and related state are either
      implemented or removed from the contract.
- [ ] The rules spec maps every phase to its legal-move field.

## BG-04: Make legal moves and state application symmetric

**P1 · Size M · Depends on: BG-03**

The bot currently generates actions that `legalMoves` advertises but
`applyAction` rejects. Add one deterministic candidate enumerator before
adding more UI.

**Done when**

- [ ] For every candidate actor and phase, acceptance is exactly equal to
      membership in the redacted legal move contract.
- [ ] The test covers no actor, wrong actor, stale/duplicate action, extra
      target, invalid replacement and every response type.
- [ ] A duplicated Jail target and unusable Sid ability never appear as legal.
- [ ] Seeded 4-, 5-, 6- and 7-player simulations contain no rejected legal
      bot action.

## BG-05: Publish the Sheriff without publishing hidden roles

**P1 · Size S · Depends on: none**

The Sheriff must be public; the remaining roles stay hidden until reveal.
The client currently displays every `null` role as Renegade.

**Done when**

- [ ] Every player view contains the Sheriff's role and no other unrevealed
      opponent role.
- [ ] The client shows a neutral "role hidden" badge or no role badge instead
      of inventing Renegade.
- [ ] Jail targeting and the table use the same public Sheriff identity.
- [ ] A three-client test checks the complete role matrix before and after
      elimination.
- [x] A redacted-view test/public probe returns the Sheriff and hides all
      other unrevealed roles.
