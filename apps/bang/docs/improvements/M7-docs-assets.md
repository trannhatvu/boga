# M7: Docs and assets

Goal: make the implementation, documentation and distribution evidence agree.
Status is tracked in [IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

## BG-27: Capture safe, representative screenshots

**P2 · Size M · Depends on: BG-23**

**Done when**

- [x] `capture_bang` redacts the room code and every demo player name.
- [ ] Entrance, lobby, setup, turn, response and result captures exist.
- [ ] Required desktop and phone variants are current.
- [ ] README links point to the canonical files.
- [ ] The capture script and docs do not retain room identity text.

## BG-28: Resolve source and asset rights

**P1 · Size M · Depends on: none**

Resolve in one of two ways:

1. establish the reference code/art/audio origin and license for every copied
   family and record the exact terms;
2. replace copied code/art/audio with original Boga assets and remove the
   unverified copies.

**Done when**

- [ ] Every used asset family has an owner, source and license.
- [ ] `LICENSE` contains exact terms or a verifiable source path.
- [ ] The README and app docs match the final provenance.
- [ ] No asset remains in the app merely because it was copied during the
      adaptation.
- [x] The user accepted the unverified-rights risk and authorized retaining
      the copied assets.
- [x] `LICENSE` records the missing source/provenance and unverified terms.

## BG-29: Align all rules and behavior documentation

**P2 · Size M · Depends on: BG-06, BG-07**

**Done when**

- [ ] `BANG_RULES_SPEC.md` maps every rule to state, `legalMoves`,
      `applyAction`, a test and the relevant UI control.
- [ ] The spec records Lightning/Alijo, equipment limits, damage, Beer,
      bounty, penalty and disconnect deviations.
- [ ] The README has how-to-play, screenshots, ports, save behavior and known
      limitations.
- [ ] The app Help text and Vietnamese rules guide match the implementation.
- [ ] Documentation no longer says "all 16 abilities" before they are tested.

## BG-30: Remove dead design residue

**P3 · Size M · Depends on: BG-12**

**Done when**

- [ ] Each phase, state field and action is reachable or deleted.
- [ ] Dead `drawCheck`, Sid and turn-history fields are migrated or removed.
- [ ] Unused dependencies are removed from `package.json`.
- [ ] `package-lock.json` matches the final dependency set.
- [ ] A final integration and production build passes without warnings
      introduced by Bang!.
