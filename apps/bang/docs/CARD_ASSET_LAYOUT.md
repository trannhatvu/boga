# Bang! card asset and presentation guide

**Verified against:** `/home/renault/boga/bang-online`
and the 44 WebP files in `apps/bang/public/cards/`.

## Finding

The WebP files are **illustration assets, not complete card faces**. They do
not reliably contain title, suit, rank, range, HP, category or rule text as
separate readable UI content.

The reference implementation uses each WebP as a full-bleed illustration and
adds semantic information as HTML overlays:

- localized title at the top;
- suit and rank at the bottom-left;
- brown/bark treatment for action cards;
- blue treatment for equipment and status cards;
- reduced metadata for `mini` and `equipped` variants;
- rule descriptions in tooltips or inspection/choice dialogs.

Weapon range and effect icons were deliberately removed from the normal card
face in the reference implementation. Range remains available in state and
tooltips.

## Verified component model

| Information | In the WebP? | Render source |
| --- | --- | --- |
| Illustration | Yes | `CardArt` image |
| Decorative card border | Partly | Image plus Boga frame/style |
| Localized title | No reliable source | i18n text overlay |
| Suit glyph and color | No reliable source | Card state |
| Rank (`J`, `Q`, `K`, `A`) | No reliable source | Card state, formatted in UI |
| Card type/category | No | Card state |
| Weapon range | No | Card state, shown in details/table badge |
| Rule description | No | i18n `descKey` in tooltip/modal |
| Character name | No reliable source | Character state |
| Character HP | No | Character state |
| Character ability | No | Character i18n/data |
| Role/objective | No | Role state and i18n |

## Display variants

| Variant | Required content |
| --- | --- |
| Hand | Full portrait, title, suit/rank, selection/focus state |
| Choice | Full portrait plus action/confirm affordance |
| Pile/discard | Readable title, suit/rank and top card; count outside card |
| Table equipment | Compact face; show weapon range/status through a badge or tooltip |
| Inspect | Full-size face plus full localized rule description |
| Character draft | Full-height portrait, localized name, HP and ability |
| Role reveal | Full-height role art, localized role and objective |

## Playable card inventory

Rank mapping: `11 = J`, `12 = Q`, `13 = K`, `14 = A`.

| Asset | UI title | State metadata | Rule/detail text |
| --- | --- | --- | --- |
| `bang.webp` | Bang! | ♥A/Q/K, ♦2–A, ♣2–9/A; weapon range applies | Attack one player in range |
| `missed.webp` | Trượt! | ♠2×6, ♣6×6 | Cancel Bang! |
| `beer.webp` | Bia | ♥6–J | Restore 1 life |
| `panic.webp` | Hoảng loạn | ♥J, ♦Q, ♥A, ♦8; range 1 | Take one card from distance 1 |
| `lightning.webp` | Sét | ♥K, ♦9/10/J | Force one player to discard a card |
| `stagecoach.webp` | Xe chuyển khách | ♠9×2 | Draw 2 cards |
| `wells_fargo.webp` | Wells Fargo | ♥3 | Draw 3 cards |
| `general_store.webp` | Cửa hàng tổng hợp | ♣9, ♠Q | Each living player drafts one card |
| `duel.webp` | Quyết đấu | ♦Q, ♠J, ♣8 | Exchange Bang! responses; loser takes damage |
| `indians.webp` | Người da đỏ! | ♦K, ♦A | Others respond with Bang! or take damage |
| `gatling.webp` | Gatling | ♥10 | Others respond with Trượt! or take damage |
| `saloon.webp` | Quán rượu | ♥5 | Every living player restores 1 life |
| `volcanic.webp` | Volcanic | ♠10, ♣10; range 1 | Range 1; permits repeated Bang! cards |
| `schofield.webp` | Schofield | ♣J, ♠Q, ♣K; range 2 | Weapon range 2 |
| `remington.webp` | Remington | ♣A; range 3 | Weapon range 3 |
| `rev_carabine.webp` | Súng Carabine | ♣A; range 4 | Weapon range 4 |
| `winchester.webp` | Winchester | ♠8; range 5 | Weapon range 5 |
| `mustang.webp` | Mustang | ♥8, ♥9 | Others see the owner at distance +1 |
| `scope.webp` | Ống nhòm | ♠A×2 | Owner sees others at distance −1 |
| `appaloosa.webp` | Appaloosa | ♠8 | Same distance modifier as Scope |
| `barrel.webp` | Thùng | ♠Q, ♠K | Draw check may cancel Bang! |
| `alijo.webp` | Kho hàng | ♣K, ♠9 | Distance +1 custom equipment |
| `jail.webp` | Nhà tù | ♠10, ♥J, ♥4 | Draw a heart or lose the turn |
| `dynamite.webp` | Thuốc nổ | ♥2 | Spades 2–9 causes 3 damage; otherwise pass it |

## Character inventory

These WebP files contain the portrait/illustration only. Render name, HP and
ability separately.

| Asset | Name | Base HP | Ability summary |
| --- | --- | ---: | --- |
| `vulture_sam.webp` | Vulture Sam | 4 | Takes cards from eliminated players |
| `paul_regret.webp` | Paul Regret | 3 | Others see him at distance +1 |
| `kit_carlson.webp` | Kit Carlson | 4 | Draw 3, keep 2 |
| `jesse_jones.webp` | Jesse Jones | 4 | First draw may come from another hand |
| `willy_the_kid.webp` | Willy the Kid | 4 | May play multiple Bang! cards |
| `rose_doolan.webp` | Rose Doolan | 4 | Sees others at distance −1 |
| `bart_cassidy.webp` | Bart Cassidy | 4 | Draws after taking damage |
| `el_gringo.webp` | El Gringo | 3 | Takes a card from the attacker |
| `slab_the_killer.webp` | Slab the Killer | 4 | Bang! requires two Trượt! responses |
| `suzy_lafayette.webp` | Suzy Lafayette | 4 | Draws when her hand becomes empty |
| `sid_ketchum.webp` | Sid Ketchum | 4 | Discards 2 cards to restore 1 life |
| `pedro_ramirez.webp` | Pedro Ramirez | 4 | May draw from discard |
| `lucky_duke.webp` | Lucky Duke | 4 | Draws two check cards and chooses one |
| `jourdonnais.webp` | Jourdonnais | 4 | Has a built-in Barrel effect |
| `black_jack.webp` | Black Jack | 4 | Draws extra when the second draw is red |
| `calamity_janet.webp` | Calamity Janet | 4 | Bang! and Trượt! are interchangeable |

Sheriff adds 1 maximum HP to the selected character.

## Role inventory

| Asset | Localized title | Objective to render |
| --- | --- | --- |
| `role_sheriff.webp` | Cảnh sát trưởng | Eliminate Outlaws and the Renegade |
| `role_deputy.webp` | Phó cảnh sát | Protect the Sheriff |
| `role_outlaw.webp` | Tội phạm | Eliminate the Sheriff |
| `role_renegade.webp` | Kẻ phản bội | Be the last survivor |

## Boga implementation rules

1. Keep `CardArt` as the image-only layer.
2. Add a semantic `PlayingCard` component around it.
3. Always render title and suit/rank on playable cards.
4. Put complete rule text in tooltip/inspection UI, not on small hand faces.
5. Show range/status only when it helps the current decision:
   - weapon range in table/equipped view;
   - Jail/Dynamite status badges;
   - response state on the relevant player.
6. Use one shared suit/rank formatter for all card variants.
7. Never distort the 2:3 card proportion.
8. Keep color as secondary information; always render glyph and text.
9. Use `appUrl` for every asset.
10. Drive interactive state only from server-provided legal moves.

## Small-card behavior

For hand cards, show:

- localized title;
- artwork;
- rank and suit;
- selected, disabled and focus states.

For compact/equipped cards, show:

- artwork;
- short title or type;
- range/status badge when applicable;
- full details in hover/focus/tap inspection.

This preserves the recognizable card shape while keeping the actual game
information readable at each size.
