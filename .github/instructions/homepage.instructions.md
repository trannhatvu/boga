---
applyTo: "apps/home/**"
---

# Boga homepage style

Use [boga-homepage-illustration.webp](../../public/assets/home/boga-homepage-illustration.png)
as the reference artwork for the homepage. The guide applies to `apps/home/**`
only; game screens continue to follow the shared board-game UI rules and their
own game-specific guides.

Serve the artwork through `image-set()` in this order: lossless AVIF,
lossless WebP, then PNG. Keep the PNG as the final compatibility fallback.

## Direction

- Minimalist 2D cartoon with a casual board-game aesthetic.
- Soft, rounded, friendly silhouettes and simple facial features.
- Keep characters in the center/right and leave generous negative space,
  especially open sky on the left.
- Use rolling fields, simple clouds, tiny flowers, grass marks, and a butter
  yellow sun.
- Keep the homepage screen calm and clear: game discovery comes before
  decoration.
- Support English and Vietnamese. Use `boga.language` in local storage,
  persist the selected language, set `document.documentElement.lang`, and
  provide a compact `VI/EN` language toggle. English remains the fallback.
- Language and background-music settings are shared across the homepage and
  every game through `boga.language` and `boga.music`. Do not add per-game
  preference fallback keys; migrate or reset old values explicitly if needed.
- Homepage background music starts automatically when allowed; otherwise it
  starts after the first user gesture. Default it to on, persist an explicit
  off choice under `boga.home.music`, loop the shared
  track at low volume, and provide an accessible music toggle beside language.

## Palette

Use pastel surfaces sampled from the artwork:

- Sky: `#9DD5FC`
- Soft sky: `#DDF2FE`
- Sage: `#B8D487`
- Sage-light: `#DDE8BF`
- Mint: `#ABD0A9`
- Cream: `#FDF2E6`
- Paper: `#FAF1E6`
- Peach: `#FCC1A0`
- Butter: `#E7E2B2`
- Clay: `#E6AC8A`
- Warm brown: `#995F3D`
- Muted ink: `#6F5B4D`

Never use pure black for outlines or body text. Use cream or paper surfaces
for reading, warm brown or muted ink for text, and keep most regions dominated
by one pastel. Avoid neon and highly saturated colors.

## Shape and surface

- Cards: 16–24px radius, thin 1–2px warm-brown outlines, soft short shadows.
- Controls: 12–18px radius; compact pills may use `999px`.
- Buttons and cards use cream/paper surfaces with peach or butter primary
  accents.
- Use only subtle depth: short soft shadows, flat fills, and at most one light
  highlight plus one warm low-contrast shadow.
- Preserve keyboard focus with a clear 3px peach or warm-brown ring.

## Composition

- Desktop: keep the heading and copy in open sky on the left. Let the
  illustrated group occupy the center/right.
- The reference uses a 3:2 ratio (`1536x1024`). Preserve faces and the main
  character cluster when cropping on smaller viewports.
- Never let the hero, game shelf, or game cards overlap each other on resize.
  Use normal document flow below desktop widths; do not solve small layouts
  with extra absolute positioning.
- Text panels use 5% cream/paper surface opacity so the artwork remains
  visible, without applying opacity to the text itself or using heavy blur.
- Short tablet/landscape screens may place the hero and shelf in separate
  grid columns if both fit; otherwise stack them.
- Tablet: use two game-card columns before shrinking text or touch targets.
  At 844px landscape or narrower, use compact cards and preserve a margin
  between panels.
- Phone: stack copy, actions, and game cards in one column. Use 44px minimum
  touch targets. Artwork and decorative detail must not delay or cover games.
- Recheck 1440x900, 1024x768, 844x390, and 390x844 after layout changes.

## Typography

- Friendly rounded or softly serifed display type for the title and major
  headings.
- Clean sans-serif type for descriptions and controls.
- Sentence case, short copy, and generous line height.
- Avoid novelty, distressed, or all-caps body text.

## Cards and controls

- Put the game name first and keep descriptions to one or two lines.
- Add at most one small status/category detail.
- Use each game’s favicon or brand icon in the card mark. Do not use initials
  when a favicon is available; retain a text fallback for unknown games.
- Hover or focus: lift 1–2px, strengthen the warm outline slightly, and add
  only a modest shadow increase.
- Primary actions may use butter or peach. Secondary actions use cream with
  a warm-brown border.
- Avoid glossy fills, heavy borders, sharp corners, aggressive gradients,
  intense glow, and pure-black shadows.

## Motion

- Control transitions: 120–180ms.
- Scene entrances: 250–400ms.
- Use gentle ease-out movement only for needed focus, entrance, and hover
  feedback. Do not add continuous decorative animation.
- Honor `prefers-reduced-motion` by removing entrance movement and parallax.

## Avoid

- Photorealism or 3D rendering.
- Heavy outlines, pure black, and charcoal surfaces.
- Complex textures, grain, bevels, and distressed effects.
- Neon colors, saturated gradients, and electric glow.
- Sharp geometry, harsh clipping, and visual clutter.
- Heavy cast shadows or deep elevation.
- The walnut-and-brass game-table palette on the homepage.
