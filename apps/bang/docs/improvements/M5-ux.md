# M5: UX, i18n, media and accessibility

Goal: finish the board-first table and bilingual/global-preference behavior.
Status is tracked in [IMPROVEMENT_PLAN.md](../IMPROVEMENT_PLAN.md).

## BG-19: Integrate the copied art

**P2 · Size M · Depends on: BG-28**

**Done when**

- [x] Card, role and character images are referenced by `CardArt` and
      `CharacterArt` through `appUrl`.
- [ ] Every local URL uses `appUrl`.
- [ ] Cards keep the same visible name and suit/rank in English and
      Vietnamese.
- [ ] The shared card-back and color-blind glyph rules are applied.
- [ ] Unused copied assets are removed.

## BG-20: Implement sound and music

**P2 · Size M · Depends on: BG-28**

**Done when**

- [x] Short game sounds start only after user interaction.
- [x] `bang.muted` controls sound only; `boga.music` controls global music.
- [x] Music updates live between the homepage and open game tabs.
- [ ] Sound and music buttons report the real state and have localized
      labels.
- [ ] Motion and sound honor `prefers-reduced-motion`.

## BG-21: Complete English and Vietnamese

**P1 · Size M · Depends on: BG-07**

**Done when**

- [ ] Every rule error has a Vietnamese mapping tested from the source error
      list.
- [ ] Help, phase prompts, target labels, event text, roles, card names,
      characters and results use the i18n dictionary.
- [ ] No visible English remains in Vietnamese mode, including literal
      `"cards"` and the Help paragraph.
- [ ] Language changes propagate through `boga.language`.

## BG-22: Keyboard and dialog lifecycle

**P2 · Size M · Depends on: none**

**Done when**

- [x] Target and result dialogs move, contain and restore focus.
- [ ] Escape closes only optional dialogs, never required decisions.
- [ ] Every legal card and target has a keyboard path and meaningful name.
- [ ] Error, help, log and result landmarks announce the correct content.
- [ ] Automated accessibility checks report no blocking violation at all
      required screens.

## BG-23: Responsive and visual evidence

**P2 · Size M · Depends on: BG-15**

**Done when**

- [ ] Entrance, lobby, draft, turn, response and result are playable at
      1440x900, 1024x768, 844x390 and 390x844.
- [ ] The board uses most of the available width at desktop and phone sizes.
- [ ] The current hand and action controls stay visible in the phone layout.
- [ ] Opponent/table/card labels remain legible with 7 players.
- [ ] Screenshots prove English and Vietnamese plus representative play.

## BG-40: Content-sized character and role text panels

**P2 · Size S · Depends on: BG-31**

**Problem:** `.bang-character-card-description` and
`.bang-role-card-objective` use `min-height: 30%`. Every card reserves roughly
one third of the portrait even when the text needs only one or two lines. This
makes the artwork smaller than necessary and creates inconsistent-looking cards
for short descriptions.

**Fix**

1. Remove the fixed `min-height: 30%` from character and role text panels.
2. Use `height: auto`, content-driven padding, and only a small maximum height.
   Keep the panel at the bottom and leave the full portrait as the artwork
   area.
3. Use two text baselines for short copy on normal draft cards. Allow three
   lines only for the longest localized description.
4. Reuse the same dynamic panel pattern for `CharacterCard` and `RoleCard`
   variants. Keep compact `seat` cards description-free.
5. Do not shrink or crop the artwork to fit copy: the 2:3 portrait frame stays
   stable and the text box grows only as much as needed.
6. Keep title and HP overlays independent from the bottom text. A new
   description must not overlap the title or rank/Hp region.

**CSS shape**

```css
.bang-character-card-description,
.bang-role-card-objective {
  height: auto;
  min-height: 0;
  max-height: none;
  overflow: hidden;
  padding: 0.38rem 0.5rem;
  line-height: 1.25;
}
```

Use a smaller font and padding for narrow phone cards. Use normal/full-size
copy in the inspection dialog and do not limit that copy with the card-panel
rule.

**Done when**

- [x] No character or role card reserves 30% solely for an optional text box.
- [x] Short text produces a compact box about 1–2 lines high.
- [ ] Long text remains fully readable, or is capped only at the inspection
      dialog; draft cards do not clip rule text.
- [x] Character art occupies the same 2:3 card frame and receives no extra
      crop or stretch.
- [x] English and Vietnamese measurements pass at 390x844 and 1024x768.
- [x] Selection, title, HP and text panels do not overlap.
- [ ] The 1024x768 and 390x844 screenshots show the new compact text layout.
