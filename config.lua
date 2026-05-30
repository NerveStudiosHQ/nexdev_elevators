Config = {}

---@type 'qbox'|'esx'|'qbcore'|'ox'
Config.Framework = "qbox"

-- ═══════════════════════════════════════════════════════════
-- UI THEME
-- The elevator panel + admin menu are a black + single-accent design. By
-- default that accent is white; set it to ANY color and every accented element
-- (the elevator car & track, headings, number badges, buttons, glows, borders,
-- selection highlights, the moving-floor overlay) recolors to match. Text that
-- sits on top of the accent fill auto-switches between black/white for
-- readability, so any color stays legible.
--
-- Accepts a hex string ('#E11D48', '#0EA5E9', '#FFFFFF') or an "R,G,B" triplet
-- ('225,29,72'). Tip: pick a bright/vivid color — the design is tuned for the
-- accent to read as a light highlight against the near-black background.
Config.Theme = {
    AccentColor = '#FFFFFF',
}

-- ═══════════════════════════════════════════════════════════
-- STORAGE BACKEND
-- 'json' - saves to data/elevators.json (no dependencies)
-- 'sql'  - saves to MySQL via oxmysql (run install/schema.sql once)
-- ═══════════════════════════════════════════════════════════
---@type 'json'|'sql'
Config.Storage = 'sql'

-- Debug mode: enables zone debug drawing
Config.Debug = false

-- Interaction key (default: E = 38)
Config.InteractKey = 38

-- Zone size for each elevator floor trigger
Config.ZoneSize = vector3(2.0, 2.0, 4.0)

-- Screen fade duration (ms) for teleport transition
Config.FadeDuration = 800

-- Whether to freeze the player during teleportation
Config.FreezeOnTransit = true

-- Elevator sound effects (set to nil to disable)
-- Uses native PlaySoundFrontend
Config.Sound = {
    enter  = { name = "Elevator_Open",          ref = "DLC_DMOD_Prop_Editor_Sounds" },
    move   = { name = "FLIGHT_DETAILS_TICKER",  ref = "DLC_HEIST_PLANNING_BOARD_SOUNDS" },
    arrive = { name = "Elevator_Close",         ref = "DLC_DMOD_Prop_Editor_Sounds" },
}

-- ═══════════════════════════════════════════════════════════
-- LOCALE / TEXT STRINGS
-- All user-facing text. Edit freely to localize or rebrand.
-- ═══════════════════════════════════════════════════════════
Config.Locale = {
    -- TextUI prompts (%s = elevator name)
    prompt_open_elevator = '[E] - Elevator: %s',
    prompt_confirm_floor = '[E] - Confirm Floor Position  |  [Backspace] - Cancel',

    -- TextUI icons (FontAwesome names by default — match your UI backend)
    icon_elevator = 'elevator',
    icon_grab     = 'location-crosshairs',

    -- Player-facing notifications
    elevator_not_authorized = 'You are not authorized to use this elevator.',
    floor_not_authorized    = 'You do not have access to this floor.',
    access_denied           = 'Access denied.',
    elevator_cooldown       = 'Please wait before using the elevator again.',
    invalid_elevator        = 'Invalid elevator.',
    invalid_floor           = 'Invalid floor.',
    admin_required          = 'Admin access required.',

    -- Admin panel responses
    admin_invalid_data = 'Invalid elevator data. Need a name and at least 1 floor.',
    admin_invalid_id   = 'Invalid ID.',
    admin_not_found    = 'Elevator not found.',
    admin_created      = 'Elevator created successfully!',
    admin_updated      = 'Elevator updated!',
    admin_deleted      = 'Elevator deleted!',
}

--[[
    DEFAULT ELEVATORS
    These are only used on FIRST RUN if data/elevators.json doesn't exist yet.
    After that, all elevator data is managed in-game via /elevatoradmin.
    You can safely clear this table after the first import.
]]

Config.Elevators = {
    {
        name = "Los Santos Tower",
        jobRequired = nil,
        floors = {
            {
                label = "Ground Floor",
                coords = vector3(-1091.595, -808.896, 19.268),
                heading = 220.0,
            },
            {
                label = "Rooftop",
                coords = vector3(-1085.711, -816.883, 34.333),
                heading = 219.162,
            },
        },
    },
    {
        name = "Maze Bank",
        jobRequired = { name = "police", minGrade = 0 },
        floors = {
            {
                label = "Lobby",
                coords = vector3(-75.22, -818.12, 31.54),
                heading = 0.0,
            },
            {
                label = "Offices",
                coords = vector3(-75.22, -818.12, 41.54),
                heading = 0.0,
            },
            {
                label = "Executive Suite",
                coords = vector3(-75.22, -818.12, 51.54),
                heading = 0.0,
                jobRequired = { name = "police", minGrade = 3 },
            },
        },
    },
}
