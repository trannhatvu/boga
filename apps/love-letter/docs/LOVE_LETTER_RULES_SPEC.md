# Love Letter rules specification

## Scope and provenance

This checklist describes the 2–4 player game implemented in `shared/rules.ts`.
The tests named below are in `shared/__tests__/rules.test.ts` unless a file is given.

## Setup

| ID | Requirement | Test |
| --- | --- | --- |
| SET-1 | 2–4 players. | `setup > requires 2-4 players` |
| SET-2 | The 16-card deck: 5 Guard, 2 each of Priest, Baron, Handmaid and Prince, 1 each of King, Countess and Princess. | `setup > accounts for all sixteen cards` |
| SET-3 | One shuffled card is always set aside face down, at every player count. | same |
| SET-4 | With two players, three more cards are removed face up. They are public. | same |
| SET-5 | Each player is dealt one card; the first player draws immediately. | same |
| SET-6 | Tokens needed to win: 7, 5 and 4 for 2, 3 and 4 players. | `setup > uses 7, 5 and 4 tokens` |

## Turns

| ID | Requirement | Test |
| --- | --- | --- |
| TURN-1 | At the start of a turn the server draws one card for the player, so they hold two and choose one to play. | `setup`, `legal moves` |
| TURN-2 | A Countess held with a King or a Prince must be played. | `legal moves > limits a Countess pair` |
| TURN-3 | `applyAction` accepts exactly the plays `legalMoves` lists, for every player. | `legal.test.ts` |
| TURN-4 | Eliminated players are skipped. | `turns > skips eliminated players` |
| TURN-5 | Protection ends when the protected player's next turn begins. | `Handmaid protects until…` |

## Cards

| ID | Card | Rule | Test |
| --- | --- | --- | --- |
| CARD-1 | Guard | Name a non-Guard card; a correct guess eliminates the target. | `Guard eliminates…`, `Guard with a wrong guess…` |
| CARD-2 | Priest | The player privately sees the target's hand. | `Priest records a note…` |
| CARD-3 | Baron | Both privately compare; the lower card is eliminated; equal cards do nothing. | `Baron …` (three tests) |
| CARD-4 | Handmaid | Protected until your next turn. | TURN-5 |
| CARD-5 | Prince | The target (possibly yourself) discards and draws. A Princess discarded this way eliminates its owner. With the deck empty the target draws the face-down card. | `Prince …` (four tests) |
| CARD-6 | King | Swap hands; each side learns the card it gave. | `King swaps hands…` |
| CARD-7 | Countess | No effect. | TURN-2 |
| CARD-8 | Princess | Discarding it, for any reason, eliminates its owner, who shows the card left in hand. | `Princess eliminates…` |
| CARD-9 | All | If every opponent is protected, a Guard, Priest, Baron or King is played with no effect; a Prince must target yourself. A target or guess that `legalMoves` does not offer is rejected. | `plays a targeting card with no effect…`, `rejects a target or guess…` |

## Rounds and matches

| ID | Requirement | Test |
| --- | --- | --- |
| END-1 | A round ends at once when one player remains. | `ends the round when one player remains` |
| END-2 | A round ends when a turn ends with the deck empty. The highest card wins; a tie is broken by the highest total of discarded values; an exact tie shares the win. | `compares cards…`, `breaks a card tie…` |
| END-3 | The round winner goes first next round (the lowest seat among co-winners). | `lets the lowest connected seat start…` |
| END-4 | The lowest connected seat (seat 0 if nobody is connected) starts the next round, so one offline player cannot stall the match. | same; `multiplayer.test.ts` handover test |
| END-5 | The match ends when a player reaches the token target. | `ends the match at the token target` |
| END-6 | Hands are shown after a round only when it ended because the deck ran out. | `compares cards and reveals only then` |

## Privacy and saving

| ID | Requirement | Test |
| --- | --- | --- |
| SEC-1 | A view never contains another hand, the deck order, the face-down card or the RNG state. | `privacy`, `multiplayer.test.ts` |
| SEC-2 | Priest, Baron and King notes reach only the players who learned them, and are marked out of date once they stop being true. | `private notes`, `multiplayer.test.ts > private reveals` |
| SAVE-1 | All 16 cards are in exactly one place. | simulator, `persistence.test.ts` |
| SAVE-2 | An invalid save stops the server; an older version is upgraded by `server/migrate.ts` first. | `saved-state validation`, `migration` |

## Compared with the published game

| Topic | Published game | Boga | Status |
| --- | --- | --- | --- |
| Face-down card | One removed face down at every player count. | Same. | Matches |
| Two-player face-up cards | Three removed face up. | Same. | Matches |
| Draw | The player draws, then plays. | The server draws automatically when the turn starts. | Interface difference only |
| Tie at the end of a round | Highest discard total, then shared. | Same. | Matches |
| Who starts the next round | The previous winner. | Same. | Matches |
| Starting the next round | Anyone at the table. | The lowest connected seat clicks Start. | Boga addition |
| Player count | 2–4. | 2–4. | Matches |
| Expansion cards and 5–8 players | Optional. | Not implemented. | Out of scope |
