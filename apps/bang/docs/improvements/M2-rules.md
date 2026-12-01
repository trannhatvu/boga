# M2: Rules

Goal: finish and freeze the complete selected Bang! rule set before further
save-shape or UI work. Status is tracked in
[IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

## BG-06: Complete all 16 character abilities

**P1 · Size L · Depends on: BG-03**

Record the selected rule source in `BANG_RULES_SPEC.md`, then implement a
single tested path for every character:

| Character | Required focus |
| --- | --- |
| Vulture Sam | Take all cards on any elimination |
| Paul Regret | Distance and maximum HP |
| Kit Carlson | Draw 3, keep 2, return the third |
| Jesse Jones | First draw may be a selected opponent's random card |
| Willy the Kid | Unlimited Bang! |
| Rose Doolan | Distance modifier |
| Bart Cassidy | Draw for each lost life point |
| El Gringo | Random card from each damaging attacker |
| Slab the Killer | Two Missed! responses |
| Suzy Lafayette | Draw on an empty hand |
| Sid Ketchum | Discard exactly 2 for 1 HP |
| Pedro Ramirez | Discard then deck draw |
| Lucky Duke | Resolve two draw-check cards and choose one |
| Jourdonnais | Built-in Barrel draw |
| Black Jack | Reveal the second draw and apply the red-suit extra draw |
| Calamity Janet | Bang!/Missed! substitution in play and response |

**Done when**

- [ ] Every row above has at least one deterministic state test.
- [ ] Vulture Sam, Lucky Duke and Suzy Lafayette have cross-phase tests.
- [ ] Calamity Janet discards the substituted card and Slab requires the
      selected number of responses.
- [ ] Sid's discard count is explicit state, not inferred from hand size.
- [x] Calamity Janet's Missed/Bang substitution is tested and the substituted
      card is removed from hand.
- [x] Slab the Killer requires two Missed! responses in a deterministic test.
- [x] Sid's explicit discard count requires exactly two discards.
- [x] Suzy Lafayette draws after an action leaves her hand empty.

## BG-07: Complete damage, death and win consequences

**P1 · Size L · Depends on: BG-01**

Choose and document the authoritative Beer-at-zero, Outlaw reward and Deputy
penalty behavior. Do not silently copy behavior from the client prototype.

**Done when**

- [ ] Damage above zero is represented until mandatory Beer responses finish.
- [ ] A player may save themselves only in the documented situation.
- [ ] Dynamite damage, player damage and global damage use one death pipeline.
- [ ] Outlaw/Deputy/renegade consequences are implemented and logged.
- [ ] Every elimination runs Vulture Sam exactly once.
- [ ] Negative HP never enters a saved state.
- [x] Damage clamps HP to zero before the elimination pipeline marks a
      player dead.

## BG-08: Pin the exact deck and card behavior

**P1 · Size M · Depends on: none**

The 84-ID test is not enough because suit and rank drive draw checks.

**Done when**

- [ ] A table pins every card name, copy count, suit, rank and card ID.
- [ ] Lightning/Cat Balou and custom Alijo semantics are explicitly accepted
      or renamed.
- [ ] Every action/equipment/status card has direct effect, target, range and
      repeated-card tests.
- [ ] The deck test rejects a suit/rank change that preserves the 84-card
      total.
- [ ] The simulator checks exact canonical records, not IDs alone.

## BG-09: Define winner membership and result reasons

**P1 · Size M · Depends on: BG-07**

Winning roles and the list of player IDs must agree after each elimination.

**Done when**

- [ ] The rules spec states whether every member of a winning role is listed
      or only living members.
- [ ] Sheriff/deputy, Outlaw and Renegade wins are deterministic at every
      supported seat count.
- [ ] The terminal event records the reason and side that won.
- [ ] No `winners` array is nonempty outside `finished`.
- [x] Terminal role rules are documented in the rules spec.

## BG-10: Keep every produced state valid

**P1 · Size M · Depends on: BG-06, BG-07**

State invariants are part of the rules result, not only the persistence
validator.

**Done when**

- [ ] All 84 canonical cards occur in exactly one location after every action.
- [ ] HP, hand, table, role, character and death invariants hold together.
- [ ] Pending responses name living, known players and valid cards.
- [ ] General Store, Kit, Jesse and draw-check temporary cards are counted in
      the conservation equation.
- [ ] `isGameState` accepts every naturally produced transition in the
      multi-seed matrix.
