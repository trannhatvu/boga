# M6: Tests and simulation

Goal: make the focused suite catch the rule, redaction and save failures
described by the audit. Status is tracked in
[IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

## BG-24: Rule and multi-seed simulation matrix

**P1 · Size L · Depends on: BG-10**

**Done when**

- [ ] A legal-action candidate enumerator runs at 4, 5, 6 and 7 seats.
- [ ] Every character, card, response, death and win path has a named
      deterministic case.
- [ ] Every state checks card count, unique IDs, canonical card metadata and
      `isGameState`.
- [ ] At least 10 fixed seeds per seat count finish without rejection,
      timeout, invalid save state or winner/phase mismatch.
- [x] Fixed-seed 4-, 5-, 6-, and 7-seat simulations finish.
- [x] Seeded legal-move candidate tests pass at 4, 5, 6, and 7 seats.
- [ ] The committed `simulate` command checks the same invariants as tests.

## BG-25: Privacy and persistence matrices

**P1 · Size L · Depends on: BG-02, BG-11**

**Done when**

- [ ] Three real sockets cover an involved actor, involved target and
      uninvolved third player.
- [ ] Payload scans cover raw JSON, nested legal metadata, events, errors and
      role values.
- [ ] No reconnect token, deck order, RNG state or opponent hand ID appears.
- [ ] Save fixtures independently break every card, player, HP, phase,
      pending, queue, event and winner invariant.
- [ ] A valid game in every major phase saves and reloads with reconnect
      metadata intact.

## BG-26: Client phase and recovery tests

**P1 · Size M · Depends on: BG-15, BG-17**

**Done when**

- [ ] Static/client render tests verify only server-legal controls are shown.
- [ ] Jesse, Kit, Lucky Duke, General Store, Sid, response, target and
      discard flows each have a component/browser test.
- [ ] The client never auto-selects an opponent.
- [ ] Error, pause, result and exit recovery paths have tests.
- [ ] The four required viewports have scripted smoke evidence.
