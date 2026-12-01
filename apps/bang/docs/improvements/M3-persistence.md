# M3: Persistence and reconnect

Goal: every produced state can be saved, reloaded and resumed, and a
disconnected required player cannot silently strand the table. Status is
tracked in [IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

## BG-11: Validate the complete saved state

**P1 · Size L · Depends on: BG-10**

Replace shallow shape checks with exact state invariants:

- compare cards with canonical deck records, not just known IDs;
- validate role table, unique characters and character-option ownership;
- validate HP/death/max-HP relations;
- validate turn and General Store indexes;
- validate every pending action and queue entry;
- validate phase-specific temporary card locations;
- validate event player IDs and winner/phase consistency.

**Done when**

- [ ] One named corrupt-save fixture exists for every invariant.
- [ ] No invalid save is partially loaded.
- [ ] The validator rejects runtime states with negative or impossible HP.
- [ ] A naturally produced state from every phase can round-trip through
      persistence.

## BG-12: Version and migrate the real state shape

**P1 · Size M · Depends on: BG-10**

Remove dead fields or migrate them in an explicit versioned step. The first
release currently has version 1 but not a documented shape boundary.

**Done when**

- [ ] A durable `STATE_VERSION` policy is documented.
- [ ] Each supported old shape has a fixture and explicit migration.
- [ ] Unknown future versions are rejected.
- [ ] Migration never guesses missing game choices or repairs corrupt cards.
- [ ] `BANG_RULES_SPEC.md` links state fields to phase and save behavior.

## BG-13: Pause for every required player

**P1 · Size M · Depends on: BG-03**

Implement `requiredPlayerIds` for:

- all unchosen characters;
- the active draw/play/discard/ability player;
- Jesse Jones, Kit Carlson and Lucky Duke choices;
- the General Store picker;
- the current target response;
- no player in `finished`.

**Done when**

- [ ] Disconnecting any required player pauses the room.
- [ ] Reconnecting clears only that player's pause marker.
- [ ] Only the host can resume or end a paused game.
- [ ] The Bang client shows the paused player names and recovery controls.
- [ ] Waiting phases outside the required player's turn do not spuriously
      pause.

## BG-14: Cover reconnect and stale sockets

**P1 · Size M · Depends on: BG-13**

**Done when**

- [ ] A refresh restores the seat, own hand and exact phase.
- [ ] Rejoining an active seat replaces and disables the old socket.
- [ ] A stale socket cannot act, start, resume, end or leave the replacement.
- [ ] Reconnect works from character draft, drawing, response, General Store,
      Kit, Jesse, discard and finished views.
- [ ] The save retains reconnect tokens without placing them in a view or log.
