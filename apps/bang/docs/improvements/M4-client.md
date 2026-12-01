# M4: Complete client

Goal: a human can play a complete four-tab or seven-tab game without direct
state access or first-target shortcuts. Status is tracked in
[IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

## BG-15: Render every required phase

**P0 · Size L · Depends on: BG-03, BG-06**

Add blocking or persistent controls for Jesse Jones, Kit Carlson, Lucky
Duke, General Store, responses, Sid Ketchum and end-of-turn discard. Use the
server-provided legal choices only.

**Done when**

- [ ] Each phase has a visible, named action in the board or rail.
- [ ] A required phase cannot be dismissed or navigated away from without a
      legal recovery path.
- [ ] A scripted human game exercises every phase reached by its seeded
      characters.
- [ ] The screen never reconstructs range, response or phase legality.

## BG-16: Make target and replacement choices explicit

**P1 · Size M · Depends on: BG-03**

Replace the first-target behavior with accessible target dialogs and
anonymous hidden-hand choices.

**Done when**

- [ ] The player chooses among exactly the legal opponent IDs.
- [ ] Public equipment choices use public card IDs.
- [ ] Hidden hand cards are never listed or inferred client-side.
- [ ] Calamity Janet and Slab responses expose only the legal response cards.
- [ ] No click can submit a partially specified Panic!/Lightning action.

## BG-17: Add result and recovery controls

**P1 · Size M · Depends on: BG-01, BG-13**

**Done when**

- [ ] A result panel names the winning side, winning players and terminal
      reason.
- [ ] The result can be reopened after it is closed.
- [ ] The top bar includes the shared Exit control with the correct warning.
- [ ] Paused rooms expose host resume/end and non-host waiting state.
- [ ] Active-game `api.error` values become translated, dismissible alerts.

## BG-18: Make public information visible

**P2 · Size M · Depends on: BG-05**

**Done when**

- [ ] The Sheriff is visible on the table and in player chips.
- [ ] Hidden roles show no invented role badge.
- [ ] The discard top and public pile actions are visible.
- [ ] Event text names actors, targets, cards, damage, deaths, checks and
      winners.
- [ ] Player chips show range/distance or HP stats without duplicating secret
      data.
- [ ] A last-event banner highlights an action aimed at the viewer.
