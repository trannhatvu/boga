# Bang! Rules Specification

## Scope

Xem [hướng dẫn tiếng Việt](./BANG_RULES_VI.md) để đọc luật bằng ngôn ngữ
dành cho người chơi.

This specification describes the 4–7 player Boga implementation in
`shared/rules.ts`.

**Audited baseline:** the first release has complete type names for 16
characters but does not yet implement every listed ability or every required
human decision flow. Use [AUDIT.md](./AUDIT.md) and
[IMPROVEMENT_PLAN.md](./IMPROVEMENT_PLAN.md) as the release-readiness source
until the M1-M3 rule work is complete.

The match uses an 84-card deck, seeded state, role composition, character
draft, turn phases, targeting, responses and deterministic bot/simulation
behavior.

## Standard role table

| Seats | Sheriff | Deputy | Outlaw | Renegade |
| --- | --- | --- | --- | --- |
| 4 | 1 | 0 | 2 | 1 |
| 5 | 1 | 1 | 2 | 1 |
| 6 | 1 | 1 | 3 | 1 |
| 7 | 1 | 2 | 3 | 1 |

## Setup and turns

- Each player chooses one of two assigned characters.
- Sheriff receives one extra maximum HP.
- Paul Regret and El Gringo modify base HP as in the reference.
- Each player draws cards equal to their starting HP.
- Sheriff starts first.
- A turn starts in `draw`, may move to a character-specific draw phase, and
  enters `play`.
- At end of turn, a player holding more cards than HP enters `discard`.
- The only live inter-player action authority is `applyAction`; client code
  must use `legalMoves`.

## Cards

The 84-card deck tracks Bang!, Missed!, Beer, Panic!, Lightning/Cat Balou,
Stagecoach, Wells Fargo, General Store, Duel, Indians!, Gatling, Saloon,
Volcanic, Schofield, Remington, Rev. Carabine, Winchester, Mustang, Scope,
Appaloosa, Barrel, Alijo, Jail and Dynamite.

Bang!, equipment and status effects follow the reference card behavior where
implemented. Panic! and Lightning/Card Balou target the named player and card
selection. Jail targets non-Sheriff opponents. Dynamite checks a draw on the
owner's next turn. Barrel and Jourdonnais permit a draw check for Missed!
responses.

## Characters

All 16 reference character names and choices are represented. Their abilities
are not all complete in the audited baseline; the exact gaps and required
tests are tracked by BG-06 in the improvement plan.

## End conditions

The game ends in exactly these cases:

1. If the Sheriff dies, Outlaws win.
   - The Renegade wins instead if the Renegade is the final surviving player.
2. If all Outlaws and the Renegade are dead, the Sheriff and Deputies win.

If Outlaws are eliminated but the Renegade remains, the Renegade must continue
against the surviving Sheriff and Deputies.
