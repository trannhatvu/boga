# Shared Entrance and Lobby Migration

Status: Catan/Rails Entrance complete; Six Nimmt remains

This document tracks the shared entrance/lobby implementation across Catan,
Rails and Six Nimmt. Update the status and checklists in this file after every
implementation step.

## Implementation log

### 2026-11-29

- Migrated Catan, Rails and Six Nimmt Entrance/Lobby markup to the shared
  `@boga/game-ui` shell primitives.
- Moved Catan, Rails and Six Nimmt room filtering and room-code validation to
  `@boga/game-client`.
- Removed Rails Lobby language controls.
- Confirmed Catan and Rails no longer expose entrance/lobby settings.
- Unified Catan and Rails Entrance/Lobby backgrounds and walnut cards through
  shared `ENTRANCE_SCREEN_CLASS` and `ENTRANCE_CARD_CLASS` exports.
- Unified Catan and Rails Entrance/Lobby primary and secondary buttons through
  shared `ENTRANCE_PRIMARY_BUTTON_CLASS` and
  `ENTRANCE_SECONDARY_BUTTON_CLASS` exports.
- Unified Catan and Rails Entrance/Lobby resume actions through
  `ENTRANCE_COMPACT_BUTTON_CLASS`.
- Matched Rails Entrance wordmark and introduction sizing/spacing to Catan,
  with a 64px left-side Rails logo.
- Matched Rails Lobby hierarchy and player rows to Catan:
  30px wordmark, 44px room code, 13px share text, empty-seat rows, and
  Catan-style notices and actions.
- Extracted Catan and Rails Lobby markup into the shared `LobbyScreen`
  component in `@boga/game-ui`; Catan's map selector remains game-specific.
- Shared lobby behavior now includes player rows, empty seats, room code,
  waiting text, start/leave actions and optional game-specific extras.
- Migrated Catan and Rails Entrance screens to the shared
  `useEntranceState` hook and `SharedEntranceScreen` presentation.
- Shared Entrance now owns name/code fields, create/join forms, room-limit,
  connection and error notices, divider markup and resume rows.
- Catan and Rails share room-code/status resume-row structure; Catan map names
  remain lobby-specific and are not shown in Entrance resume rows.
- Added Rails server-message translation for unfinished-room limits.
- Standardized common Catan/Rails i18n keys for room codes, room limits,
  lobbies, connection, share text, start/wait actions and resume details.
- Standardized unfinished-room limits in `@boga/game-core`:
  `MAX_UNFINISHED_ROOMS_PER_USER = 3` for Catan, Rails and Six Nimmt.
- Set Rails' favicon to `public/assets/rails/entrance.webp`; subpath builds rewrite it
  under `/rails/assets/rails/entrance.webp`.
- Replaced Catan's 10-room limit and app-local limit constants with the shared
  3-room constant in Catan, Rails and Six Nimmt servers and Entrance screens.
- Added shared `GameEntrance` orchestration and `EntranceHeader` rendering to
  `@boga/game-ui`. Catan/Rails Entrance files are now configuration adapters
  using the same component, state hook, form, notices and resume rows.
- Added `GameEntrance` and `EntranceHeader` to `@boga/game-ui`.
  Catan/Rails Entrance files are now thin configuration adapters:
  i18n, app API, room constants, artwork and resume status only.
- Standardized the Rails i18n React context to `language`, `setLanguage`,
  and `toggleLanguage`, matching Catan. Rails keeps its namespaced
  `rails.language` preference and migrates the legacy `rails.locale` value.
- Standardized Catan/Rails Entrance `lede` props: both use
  `lede={t('entranceLede')}`.
- Removed Catan map-name detail from the shared Entrance resume-row contract;
  the room code and status are the only shared resume-row fields.
- Both Catan and Rails now pass `lede` to `SharedEntranceScreen`; Rails no
  longer uses `lede={null}` or an app-specific introduction inside `header`.
- Standardized both Entrances to the exact prop shape
  `lede={t('entranceLede')}`. Rails' `entranceLede` includes its 2–5 player
  range, and the separate `entrancePlayerCount` key was removed.
- Standardized the Rails i18n provider and context to the Catan naming:
  `LanguageProvider`, `language`, `setLanguage`, and `toggleLanguage`.
- `MAX_PLAYERS` remains game-local in Catan/Rails UI:
  Catan `src/ui/constants.ts` uses 4 and Rails `src/ui/constants.ts` uses 5.
- Rails Entrance/Lobby now import `MAX_PLAYERS` and `MIN_PLAYERS` only from
  `src/ui/constants.ts`, not from `shared/types.ts`.
- UI constants must mirror each app's server/rules limits, but they must not
  be imported from or exported through shared monorepo packages.
- Replaced Rails legacy `enterCode`, `atRoomLimit`, `atRoomLimitTail`,
  `yourGames`, `here`, `shareCode + upToPlayers`, `waitingHost`,
  `waitingForOne`, `waitingForOneMore`, `dealCards`, `playersShort`, and
  `entranceDescription` call sites with canonical shared keys.
- Verified Catan/Rails shared Entrance with sub-path production builds.
- Verified the full monorepo test suite after the shared Entrance migration.
- Ran Catan, Rails and Six Nimmt test suites and production builds.
- Ran the full monorepo test suite, including shared packages.

## Goal

Use one reusable entrance/lobby system for Catan, Rails and Six Nimmt:

- one blue sea/gradient page background
- one walnut foreground card
- shared create, join and resume behavior
- shared player-name and room-code fields
- shared unfinished-room limit
- shared busy, connection and error states
- shared room resume rows
- shared Entrance form, field and divider Tailwind classes
- shared amber room-limit, connection and error notices
- shared i18n callback contract for server/API message translation

Game-specific artwork, wordmarks, ledes, localization, lobby fields and
settings remain local to each game.

## Guardrails

- No game settings or language controls on Entrance or Lobby screens.
- Music and sound controls exist only on active game screens.
- Catan's lobby still has its board-map selector.
- Six Nimmt keeps its presentational identity until a separate restyle step.
- Shared code must not depend on Catan, Rails or Six Nimmt-specific state.

## Shared behavior

The shared room contract already provides:

- `code`
- `hostId`
- `started`
- `finished`
- `players`
- `connected`

Shared entrance/lobby logic should provide:

- saved-seat filtering
- unfinished-room limits
- room-code validation
- create, join and resume actions
- busy state
- connection state
- API error handling
- room polling and reconnect behavior
- one shared unfinished-room limit of 3 across Catan, Rails and Six Nimmt

`MAX_UNFINISHED_ROOMS_PER_USER` is exported by `@boga/game-core`; game apps
must not define or import their own copy.

## Shared Entrance acceptance criteria

### Form markup

- Catan and Rails use shared Tailwind classes for the name form, room-code form,
  name field, room-code field, form spacing and action placement.
- Game-specific text remains supplied by i18n.
- Game-specific artwork and header layout remain outside the shared form.

### Fields and dividers

- Name and room-code fields use one shared field wrapper and input style.
- The create/join divider uses one shared divider component and spacing.
- Catan's inline Catan field constants and Rails' equivalent inline Tailwind
  strings are removed after migration.

### Room resume data

- The room code is the canonical row key and resume identifier.
- The saved seat remains the identity/reconnect credential; it is read from
  namespaced game-local storage before `resume(roomCode)` is called.
- Catan and Rails may add localized started/finished/connected status.
- Catan map names are lobby-specific and are not shown in Entrance resume rows.
- The shared row owns code emphasis, status placement and Resume behavior.

### Room-limit notice

- Catan and Rails use the same amber Tailwind room-limit notice style.
- Catan, Rails and Six Nimmt use `@boga/game-core`
  `MAX_UNFINISHED_ROOMS_PER_USER`, which is 3.
- Notice copy, player limit and finish-game guidance come from i18n.
- The notice is disabled while an unfinished room limit is reached.

### Connection notice

- Catan and Rails render an explicit localized connection notice while
  `api.connected` is false.
- Form actions are disabled while disconnected.
- The shared component owns the notice markup and the disabled-state behavior.

### Server/API errors

- Catan and Rails pass a localization callback into the shared error notice.
- Catan translates known server messages through `translateServerMessage`.
- Rails translates server/API errors through its i18n module.
- Unknown server messages remain unchanged instead of showing a fallback
  success state.

### Localization contract

- Shared UI components receive localized strings and a
  `translateServerMessage(message): string` callback.
- Shared UI code contains no Catan or Rails locale constants or direct
  `locale === 'vi'` branches.
- Catan and Rails expose the same i18n context API:
  `language`, `setLanguage`, and `toggleLanguage`.
- Catan and Rails use `LanguageProvider`; Rails migrates `rails.locale` to
  the namespaced `rails.language` preference.
- Rails keeps language preferences namespaced under `rails.language` and
  migrates the legacy `rails.locale` preference once.
- Catan/Rails `MAX_PLAYERS` values remain game-local: Catan 4, Rails 5.
- Catan/Rails UI player limits live in `src/ui/constants.ts` and are imported
  only by app UI files. Server/rules constants remain in each app's
  `shared/` or `server/` code and are authoritative.
- Catan and Rails keep game-specific keys, wordmarks, artwork, player limits
  and map/status details in their own i18n modules.

### Standardized Catan/Rails i18n keys

Both dictionaries use these same keys for the same Lobby/Entrance concepts:

| Concept | Canonical key | Catan | Rails |
| --- | --- | --- | --- |
| Entrance introduction | `entranceLede` | Catan island copy | Rails route-building copy with 2–5 player range |
| Player name label | `yourName` | Localized name label | Localized name label |
| Name placeholder | `namePlaceholder` | Ann/An | Ann/An |
| Room-code label | `roomCode` | Localized room-code label | Localized room-code label |
| Room-code validation | `enterFourLetterCode` | Shared English/Vietnamese copy | Shared English/Vietnamese copy |
| Start a new game | `startNewGame` | Localized action | Localized action |
| Join divider | `orJoinOne` | Localized divider | Localized divider |
| Game-code field | `gameCode` | Localized field | Localized field |
| Join action | `joinGame` | Localized action | Localized action |
| Room limit | `roomLimitReached` | `{max}` room text | `{max}` room text |
| Resume section | `lobbies` | Localized section label | Localized section label |
| Resume action | `resume` | Localized action | Localized action |
| Connection state | `connecting` | Localized server text | Localized connection text |
| Share text | `shareCode` | `{max}` player text | `{max}` player text |
| Waiting for host | `waitingForHost` | Localized waiting text | Localized waiting text |
| Waiting for more | `waitingForMorePlayers` | `{count}` waiting text | `{count}` waiting text |
| Start enough players | `dealGame` | Game-specific board text | Game-specific card text |
| Connected status | `connectedPlayers` | `{connected}/{max}` | `{connected}/{max}` |
| Finished/playing | `finished`, `playing` | Localized status | Localized status |
| Empty seat | `waitingForPlayer` | Localized empty-seat text | Localized empty-seat text |
| Host/you/offline | `host`, `you`, `offline` | Localized tags | Localized tags |
| Leave lobby | `leaveLobby` | Localized action | Localized action |

Game-specific keys may remain outside this table:

- Catan: `entranceLede`, map names and map blurbs.
- Rails: `entranceLede` and PNG artwork.
- Six Nimmt: English text until it receives a localization module.

## Differences by game

### Catan

Status: Implemented and verified

- Player limit: 2–4
- Catan wordmark
- Catan entrance lede
- English/Vietnamese localization
- Map selector and map blurb in the lobby
- Empty-seat rows
- Sound and music controls in the active game top bar
- No settings controls in Entrance or Lobby

Relevant code:

- `apps/catan/src/ui/Entrance.tsx`
- `apps/catan/src/ui/Lobby.tsx`
- `apps/catan/src/ui/styles.ts`
- `apps/catan/src/i18n.tsx`
- `apps/catan/server/rooms.ts`

### Rails

Status: Implemented and verified

- Player limit: 2–5
- Rails PNG artwork and Rails wordmark
- English/Vietnamese localization
- Language switch in the active game top bar
- No map selector
- No settings controls in Entrance or Lobby
- Blue page background with a walnut foreground card

Relevant code:

- `apps/rails/src/ui/Entrance.tsx`
- `apps/rails/src/ui/Lobby.tsx`
- `apps/rails/src/styles.css`
- `apps/rails/src/lib/i18n.tsx`
- `public/assets/rails/entrance.webp`
- `apps/rails/server/rooms.ts`

### Six Nimmt

Status: Implemented and verified

- Player limit: 2–10
- Text-only Six Nimmt wordmark
- English-only unless localization is added separately
- No map selector
- No lobby settings controls
- Plain-CSS presentation remains available during migration

Relevant code:

- `apps/sixnimmt/src/ui/Entrance.tsx`
- `apps/sixnimmt/src/ui/Lobby.tsx`
- `apps/sixnimmt/src/styles.css`
- `apps/sixnimmt/server/rooms.ts`

## Implementation steps

### 1. Shared entrance logic

Status: Implemented

- [x] Add shared room filtering in `@boga/game-client`
- [x] Add unfinished-room-limit helpers
- [x] Add room-code validation helpers
- [x] Add create/join/resume action state to `useEntranceState`
- [x] Add shared connection and error state formatting
- [x] Add shared resume dispatch keyed by room code plus the game-specific saved seat
- [x] Add shared and app-level tests

### 2. Shared entrance presentation

Status: Implemented for Catan/Rails

- [x] Add `EntranceScreen`
- [x] Add `EntranceCard`
- [x] Add `EntranceWordmark` slot
- [x] Add `EntranceArtwork` slot
- [x] Add shared form markup for create and join forms
- [x] Add `EntranceField`
- [x] Add shared room-code field markup
- [x] Add shared name-field markup
- [x] Add `EntranceDivider`
- [x] Add `EntranceAction`
- [x] Replace Catan/Rails inline form and field classes with shared Tailwind classes
- [x] Add an amber `RoomLimitNotice`
- [x] Add an explicit localized `ConnectionNotice`
- [x] Add shared localized API/server-error notice formatting

#### Shared Entrance data contract

The shared Entrance component/hook should receive:

- localized name label and placeholder
- localized create/join labels
- localized room-limit text
- localized connection text
- localized resume-section label and status renderer
- localized server-message translation callback
- room list and max player count
- game-specific artwork/wordmark/lede
- game-specific saved rooms

The shared component must not import Catan or Rails i18n modules or room types.

#### Room resume rows

- Room code is the canonical resume key shown in the row.
- Saved-seat identity and the actual resume API call remain game-specific or
  backed by the shared saved-seat store.
- Catan and Rails may add localized started/finished/connected status beside
  the room code.
- Shared row structure owns row spacing, code emphasis, status placement,
  Resume action and Resume disable state.

#### Notices and localization

- Room-limit notice: shared amber Tailwind notice.
- Connection notice: shared component with localized text.
- API/server errors: shared error notice receives a game-i18n translation
  callback; Catan and Rails provide only localization.
- Catan: add `translateServerMessage(message, language)` to the shared i18n
  callback contract.
- Rails uses the same `language` i18n API and completed localized strings as
  Catan.
- Unknown server messages must remain unchanged, matching Catan behavior.

### 3. Shared lobby presentation

Status: Implemented for current migration

- [x] Add `LobbyPlayerList`
- [ ] Add `LobbyPlayerTag`
- [ ] Add `LobbyRoomCode`
- [x] Add `LobbyWaitingNotice`
- [ ] Add `LobbyHostAction`
- [ ] Add `LobbyLeaveAction`
- [ ] Add game-specific `LobbyExtra` slots

### 4. Shared visual shell

Status: Implemented for Catan/Rails

- [x] Blue sea/gradient background
- [x] Walnut foreground card
- [x] Brass primary action
- [x] Wood secondary action
- [x] Shared form layout
- [x] Shared field markup and dark inset fields
- [x] Shared divider
- [x] Shared room rows
- [x] Matching card width and spacing
- [x] Shared amber room-limit notice
- [x] Shared connection notice
- [x] Shared API/server-error notice
- [ ] 1440x900 check
- [ ] 1024x768 check
- [ ] 844x390 check
- [ ] 390x844 check

### 5. Catan migration

Status: Implemented and verified

- [x] Replace local entrance logic with `useEntranceState`
- [x] Replace local Entrance form markup with `SharedEntranceScreen`
- [x] Preserve Catan wordmark and lede
- [x] Preserve localized fields
- [x] Use standardized common Catan/Rails i18n keys
- [x] Keep map selector in Catan Lobby
- [x] Use shared amber room-limit notice
- [x] Use shared localized connection notice
- [x] Pass `translateServerMessage` to shared error notice
- [x] Remove Entrance settings
- [x] Remove Lobby music/language settings
- [x] Verify game-screen music/language controls
- [x] Run Catan tests
- [x] Run Catan build

### 6. Rails migration

Status: Implemented and verified

- [x] Replace local entrance room helpers with `useEntranceState`
- [x] Replace local Entrance form markup with `SharedEntranceScreen`
- [x] Use the shared blue/walnut shell
- [x] Preserve Rails PNG artwork
- [x] Preserve Rails wordmark
- [x] Preserve Rails localization
- [x] Use standardized common Catan/Rails i18n keys
- [x] Replace locale branches with i18n strings or keys
- [x] Use shared amber room-limit notice
- [x] Use shared localized connection notice
- [x] Pass Rails server-message translation callback to shared error notice
- [x] Keep Rails connected/started/finished status as resume-row detail
- [x] Remove language control from Entrance
- [x] Remove settings controls from Lobby
- [x] Keep language control in the active game top bar
- [x] Run Rails tests
- [x] Run Rails build

### 7. Six Nimmt migration

Status: Implemented and verified

- [x] Replace local entrance logic with shared logic
- [x] Preserve Six Nimmt wordmark and lede
- [x] Adapt the plain-CSS presentation
- [x] Keep lobby controls game-specific
- [x] Remove lobby-level settings
- [x] Run Six Nimmt tests
- [x] Run Six Nimmt build

### 8. Cleanup

Status: Catan/Rails complete; Six Nimmt pending

- [x] Remove duplicated Catan/Rails Entrance state and action handlers
- [x] Remove Catan/Rails duplicate form markup
- [x] Remove Catan/Rails duplicate field and divider markup
- [x] Remove Catan/Rails duplicate room-resume row markup
- [x] Remove Catan/Rails duplicate room-limit notices
- [x] Remove Catan/Rails duplicate connection notices
- [x] Remove Catan/Rails duplicate error notice markup
- [x] Remove duplicated room-code validation
- [x] Remove duplicated saved-seat filtering
- [x] Remove duplicated lobby row markup
- [x] Remove old game-only settings from Entrance/Lobby
- [ ] Remove obsolete CSS after migration
- [ ] Update app READMEs

## Music, sound and language rules

### Allowed locations

The active game screen only may expose:

- Music toggle
- Music volume
- Sound toggle
- Language switch

### Forbidden locations

No entrance or lobby may render:

- Music toggle
- Music volume
- Sound toggle
- Language switch

This rule applies to Catan, Rails and Six Nimmt.

## Verification matrix

| Screen | Catan | Rails | Six Nimmt |
| --- | --- | --- | --- |
| Entrance | Shared shell/helpers; Catan wordmark/lede; remaining form/error extraction | Shared shell/helpers; PNG/Rails wordmark; remaining form/error extraction | Shared logic, existing style |
| Lobby | Map selector, settings removed | Room/status rows, no settings | Existing plain-CSS lobby |
| Game screen | Music/sound/language allowed | Language/sound allowed | Existing game controls |
| Blue background | Shared | Shared | Existing/plain adapter |
| Walnut foreground | Shared | Shared | Optional later |

## Validation commands

```sh
npm test -w @boga/catan
npm test -w @boga/rails
npm test -w @boga/sixnimmt
npm test

BASE_PATH=/catan/ npm run build -w @boga/catan
BASE_PATH=/rails/ npm run build -w @boga/rails
BASE_PATH=/sixnimmt/ npm run build -w @boga/sixnimmt
npm run build
```
