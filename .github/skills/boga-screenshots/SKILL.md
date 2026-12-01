---
name: boga-screenshots
description: Capture reusable Boga documentation screenshots through the unified deployment. Use when updating README or docs screenshots for Boga games.
---

# Boga documentation screenshots

## Before capturing

1. Run `just local-up` and leave it running on port 8080.
2. Confirm `http://localhost:8080/api/health` reports the games.
3. Use the root justfile recipe, not standalone game ports.

## Commands

Capture every game:

```sh
just screenshots
```

Capture one game:

```sh
just screenshots catan
just screenshots love-letter
just screenshots bang
just screenshots rails
just screenshots sixnimmt
```

The script uses demo names and room codes, saves WebP files (quality 92) below each app's
`docs/screenshots/` folder, and accepts `--base`, `--viewport`, and `--root`
for alternate or test deployments.

Chrome/Chromium is preferred because it can emulate the exact CSS viewport with the
Chrome DevTools Protocol. The script verifies `visualViewport.width` and
`visualViewport.height`, then verifies the final PNG dimensions after every
capture. Firefox remains a fallback for
wide/desktop viewports, but its headless window is not suitable for exact phone
widths: Firefox enforces a 500px minimum and Selenium calls such as
`set_window_size(390, 844)` produce a 500x758 inner viewport.

Use `--browser chrome` to force the exact-viewport implementation. Use
`--browser firefox` only for a diagnostic fallback. `CHROME_BIN` can point to a
Chromium executable; the script also detects system Chrome/Chromium and cached
Playwright Chromium binaries.
