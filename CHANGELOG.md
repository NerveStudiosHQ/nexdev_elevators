# Changelog

All notable changes to **nexdev_elevators** are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/) and this project
adheres to [Semantic Versioning](https://semver.org/).

> How releases work: bump `version` in `fxmanifest.lua`, add a matching
> `## vX.Y.Z` section at the top of this file, then push to `main`. The release
> workflow tags the version, pulls these notes straight from this file, and posts
> them to Discord.
>
> Use `### Added`, `### Changed`, `### Fixed`, `### Removed` and `### Notes`
> subheadings — those map to the sections of the Discord announcement. Anything
> written outside them still gets posted, it just lands under Notes.

## v1.1.1 — 2026-08-03

### Added
- `Config.Notify` — choose where notifications come from. `'auto'` (the default) uses your framework's own system on ESX and QBCore and ox_lib everywhere else; `'ox'` forces ox_lib regardless of framework.
- `Config.TextUI.provider` — the keypress prompt can now be drawn by ox_lib (`'ox'`) instead of the built-in prompt (`'nui'`, the default), so it matches the rest of your server. ox_lib's prompt is shared server-wide and supports four anchors, so the nine positions map to the nearest and the pixel offsets do not apply.

### Changed
- Admin access is granted **only** through ACE permissions. The old fallbacks — QBox/QBCore admin groups, `PlayerData.group`, admin/god job names and ESX groups — are no longer consulted.
- The keypress prompt now clears once you open the elevator menu and returns when you approach the floor again.
- Admin panel layout: "Add Position" moved up to the form header, the sidebar and floor-list headings were dropped, and footers, form controls, chip icons and field labels were aligned to a single set of heights.

### Fixed
- Arriving at a floor by elevator left that pad unusable — no prompt, and the interact key ignored — until you walked out of the zone and back in.
- Placing a floor with "Add Position" lost its prompt whenever you walked near an existing floor, because the zone prompts were overwriting it.
- Opening the admin panel while stood on a floor left the interact prompt sitting behind the panel.
- Text rendering on the transparent interface, which gave glyphs a coloured fringe.

### Removed
- `Config.Elevators`. Elevators are built entirely in-game.

### Notes
- **Action required if you relied on group-based admin.** Grant access with an ACE, e.g. `add_ace group.admin nexdev_elevators.admin allow` in your `server.cfg`. `command.elevatoradmin` also works.
- Existing elevator data is untouched — nothing to migrate. Removing `Config.Elevators` only drops the first-run seeding; anything already saved to JSON or MySQL loads exactly as before.

## v1.1.0 — 2026-08-02

### Added
- `Config.Framework = "auto"` (now the default) — the active framework is detected on start from whichever core is running, and the result is printed to the server console. `qbx_core` is matched ahead of `qb-core` so QBox servers running the compatibility shim are not misdetected. Set the value explicitly if you run more than one core, or if your framework starts after this resource.
- `Config.TextUI` — the keypress prompt can be placed at any of nine screen anchors (`top-left` through `bottom-right`) with pixel offsets to fine-tune it. Offsets are measured on a 1080p canvas and scale with the player's resolution, so one value looks the same at 720p, 1440p and 4K.

### Changed
- Rebuilt the elevator and admin interfaces — refreshed typography, tighter corners, lighter iconography and higher-contrast text throughout.
- Deleting an elevator now asks for confirmation in a dialog, and admin actions report back with a toast instead of an inline strip.
- Every interface element is driven by `Config.Theme.AccentColor`, including hover states, progress indicators and the elevator car.
- Updated the default accent color.

### Notes
- If no supported core is running, the resource falls back to standalone: job restrictions are skipped and admin access requires the `nexdev_elevators.admin` ACE.
- No migration needed — existing `Config.Framework` values keep working.
- The prompt now ships anchored at `center-right`. Set `Config.TextUI.position = 'bottom-center'` if you prefer where it sat in 1.0.0.

## v1.0.0 — 2026-07-26

### Notes
- Baseline entry. Changes from this version onward are tracked here.
