Config = {}

-- ═══════════════════════════════════════════════════════════
-- FRAMEWORK
-- 'auto' detects the running core automatically — qbx_core → qbox,
-- ox_core → ox, es_extended → esx, qb-core → qbcore (qbx_core wins over the
-- qb-core compatibility shim). The detected name is printed to the server
-- console on start.
--
-- Set it explicitly if you run more than one core, or if your framework starts
-- AFTER this resource (detection only sees resources that are already up).
-- ═══════════════════════════════════════════════════════════
---@type 'auto'|'qbox'|'esx'|'qbcore'|'ox'
Config.Framework = "auto"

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
    AccentColor = '#6c82ff',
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
-- LOCALE
-- All user-facing text lives in locales/<code>.json (see locales/en.json).
-- To add a language: copy locales/en.json to locales/<code>.json (e.g.
-- locales/de.json), translate the values (keep the keys and the %s
-- placeholders), and set Config.Locale to that code. Missing keys fall
-- back to English automatically.
-- ═══════════════════════════════════════════════════════════
Config.Locale = 'en'

-- TextUI icons (FontAwesome names by default — match your UI backend).
-- These are identifiers, not translatable text, so they live here.
Config.Icons = {
    elevator = 'elevator',            -- elevator interaction prompt
    grab     = 'location-crosshairs', -- admin "confirm floor position" prompt
}

-- ═══════════════════════════════════════════════════════════
-- TEXTUI POSITION
-- Where the keypress prompt ("[E] - Open Elevator") sits on screen.
--
-- position — one of the nine screen anchors:
--     'top-left'      'top-center'      'top-right'
--     'center-left'   'center'          'center-right'
--     'bottom-left'   'bottom-center'   'bottom-right'
--
-- offsetX / offsetY nudge the prompt away from that anchor, in pixels:
--   offsetX > 0 moves it right, offsetY > 0 moves it down (negatives work too).
--   Pixels are measured on a 1080p canvas and scale with the player's
--   resolution, so one value looks identical at 720p, 1440p and 4K.
-- ═══════════════════════════════════════════════════════════
Config.TextUI = {
    position = 'center-right',
    offsetX  = 0,
    offsetY  = 0,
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
