# nexdev_elevators

A fully-featured elevator system for FiveM with a modern NUI interface, in-game admin panel, and multi-framework support.

## Features

- **Interactive Elevator UI** - Animated elevator panel with visual shaft, floor indicators, and smooth transitions
- **In-Game Admin Panel** - Create, edit, and delete elevators without restarting the server (`/elevatoradmin`)
- **Grab Position** - Walk to a spot and press E to capture coordinates and heading when adding floors
- **Job Restrictions** - Lock elevators or individual floors behind job requirements with minimum grade support
- **Multi-Framework Support** - Works with QBox, QBCore, ESX, and OX out of the box
- **Persistent Storage** - Elevator data saved to JSON or MySQL and synced to all players in real time
- **Server-Side Validation** - All permission checks and teleportation handled server-side with rate limiting

## Dependencies

- [ox_lib](https://github.com/overextended/ox_lib)
- One of the supported frameworks: `qbx_core`, `qb-core`, `es_extended`, or `ox_core`
- [oxmysql](https://github.com/overextended/oxmysql) — only if `Config.Storage = 'sql'`

## Installation

1. Download and place `nexdev_elevators` into your server's resources folder
2. Add `ensure nexdev_elevators` to your `server.cfg` (after your framework and `ox_lib`)
3. Nothing to configure — `Config.Framework` defaults to `"auto"` and detects your core (`qbx_core`, `ox_core`, `es_extended` or `qb-core`) on start, printing what it found to the server console. Override it only if you run multiple cores or your framework starts *after* this resource:
   ```lua
   Config.Framework = "auto" -- "auto", "qbox", "qbcore", "esx", or "ox"
   ```
4. If you want SQL storage, set `Config.Storage = 'sql'` and run `install/schema.sql` once
5. Start your server, then build your elevators in-game with `/elevatoradmin`

## Configuration

All settings are in `config.lua`:

| Option | Default | Description |
|---|---|---|
| `Config.Framework` | `"auto"` | Active framework — auto-detected from the running core |
| `Config.Theme.AccentColor` | `'#6c82ff'` | Accent color for the entire interface |
| `Config.Storage` | `'sql'` | `'json'` or `'sql'` |
| `Config.Debug` | `false` | Draw debug zones |
| `Config.InteractKey` | `38` (E) | Key to open the elevator panel |
| `Config.ZoneSize` | `vec3(2.0, 2.0, 4.0)` | Interaction zone dimensions |
| `Config.FadeDuration` | `800` | Screen fade duration in ms |
| `Config.FreezeOnTransit` | `true` | Freeze player during teleport |
| `Config.Locale` | `'en'` | Language file from `locales/` |
| `Config.Notify` | `'auto'` | `'auto'` uses your framework's notifications, `'ox'` forces ox_lib |
| `Config.TextUI.provider` | `'nui'` | `'nui'` for the built-in prompt, `'ox'` for ox_lib's |
| `Config.TextUI.position` | `'center-right'` | Where the keypress prompt renders |

### Notifications & Prompts

Both can follow whatever the rest of your server already uses.

`Config.Notify` is `'auto'` by default, which sends notifications through your framework's own system on ESX and QBCore, and through ox_lib on QBox, ox_core and standalone. Set it to `'ox'` to use ox_lib everywhere regardless of framework.

`Config.TextUI.provider` picks which keypress prompt appears:

- `'nui'` — the built-in prompt. Nothing else on your server can hide it, and it supports all nine screen anchors plus pixel offsets.
- `'ox'` — ox_lib's prompt, so it matches your other resources. It is a single prompt shared server-wide, so another resource calling `lib.hideTextUI` will also close this one. ox_lib has four anchors, so `position` maps to the nearest (top and bottom rows keep their row, the middle row keeps its side) and `offsetX`/`offsetY` are ignored.

### Theme

The whole interface is driven by one color:

```lua
Config.Theme = {
    AccentColor = '#6c82ff',
}
```

Accepts a hex string (`'#E11D48'`, `'#0EA5E9'`) or an `"R,G,B"` triplet (`'225,29,72'`). Every accented element — buttons, the elevator car, selected rows, progress bars, highlights — recolors to match, and text sitting on top of an accent fill automatically switches between black and white so any color stays readable.

### Framework Detection

With `Config.Framework = "auto"` the core is resolved on start from whichever resource is running, in this order:

| Resource | Framework |
|---|---|
| `qbx_core` | `qbox` |
| `ox_core` | `ox` |
| `es_extended` | `esx` |
| `qb-core` | `qbcore` |

`qbx_core` is matched before `qb-core` so QBox servers running the qb-core compatibility shim are not misdetected. If no supported core is running, the resource falls back to standalone — job restrictions are skipped and admin access requires the `nexdev_elevators.admin` ACE. Detection only sees resources that have already started, so set the framework explicitly if your core starts after `nexdev_elevators`.

### TextUI Position

The keypress prompt (`[E] - Open Elevator`) can sit anywhere on screen:

```lua
Config.TextUI = {
    position = 'bottom-center', -- anchor
    offsetX  = 0,               -- px right (negative = left)
    offsetY  = 0,               -- px down  (negative = up)
}
```

Valid anchors:

| | | |
|---|---|---|
| `top-left` | `top-center` | `top-right` |
| `center-left` | `center` | `center-right` |
| `bottom-left` | `bottom-center` | `bottom-right` |

Offsets are measured on a 1080p canvas and scale with the player's resolution, so one value looks the same at 720p, 1440p and 4K. The position is read from `config.lua` at runtime.

### Sounds

Elevator sounds can be customized in `Config.Sound`:

```lua
Config.Sound = {
    enter  = { name = "Elevator_Open",  ref = "DLC_DMOD_Prop_Editor_Sounds" },
    move   = { name = "FLIGHT_DETAILS_TICKER", ref = "DLC_HEIST_PLANNING_BOARD_SOUNDS" },
    arrive = { name = "Elevator_Close", ref = "DLC_DMOD_Prop_Editor_Sounds" },
}
```

Set `Config.Sound` to `nil` to disable them.

### Localization

All user-facing text lives in `locales/<code>.json`. To add a language, copy `locales/en.json` to `locales/<code>.json`, translate the values (keep the keys and the `%s` placeholders), and set `Config.Locale` to that code. Missing keys fall back to English automatically.

## Admin Panel

Use the `/elevatoradmin` command to open the admin panel. Permission is granted via:

- ACE permission: `nexdev_elevators.admin`
- ACE permission: `command.elevatoradmin`

Admin access is granted **only** through ACE permissions. Add one of these to
your `server.cfg`:

```cfg
add_ace group.admin nexdev_elevators.admin allow
```

From the admin panel you can:

- **Create** elevators with a name, optional job lock, and multiple floors
- **Edit** existing elevators — rename, change restrictions, add/remove floors
- **Delete** elevators with a confirmation prompt
- **Grab Position** — walk to a location and press E to capture coords + heading for a floor
- **Teleport** to any elevator or floor to check placement

All changes take effect immediately for all connected players without a server restart.

## Support

For issues or questions, contact NEX.dev.

## License

All rights reserved.
