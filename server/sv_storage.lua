-- ═══════════════════════════════════════════════════════════
-- ELEVATOR PERSISTENT STORAGE
-- Backend chosen via Config.Storage ('json' or 'sql')
-- Public API (used by sv_main.lua):
--   LoadElevators, SaveElevators, GetElevators, GetElevator,
--   CreateElevator, UpdateElevator, DeleteElevator
-- ═══════════════════════════════════════════════════════════

local JSON_PATH = 'data/elevators.json'
local SQL_TABLE = 'nexdev_elevators'

local elevators = {}
local backend   -- assigned below based on Config.Storage

-- ── Helpers ──────────────────────────────────────────────────

--- Build the canonical in-memory row shape from arbitrary input.
local function normalize(data)
    local floors = {}
    if data.floors then
        for _, fl in ipairs(data.floors) do
            floors[#floors + 1] = {
                label = fl.label,
                coords = { x = fl.coords.x, y = fl.coords.y, z = fl.coords.z },
                heading = fl.heading,
                jobRequired = fl.jobRequired or nil,
            }
        end
    end
    return {
        name = data.name,
        jobRequired = data.jobRequired or nil,
        floors = floors,
    }
end

--- Seed in-memory `elevators` from Config.Elevators (first-run defaults).
local function seedFromConfig()
    if not (Config.Elevators and #Config.Elevators > 0) then return false end
    for _, elev in ipairs(Config.Elevators) do
        elevators[#elevators + 1] = normalize(elev)
    end
    return true
end

-- ═══════════════════════════════════════════════════════════
-- JSON BACKEND
-- ═══════════════════════════════════════════════════════════

local JsonBackend = {}

function JsonBackend.load()
    local file = LoadResourceFile(GetCurrentResourceName(), JSON_PATH)
    if file and file ~= '' then
        local decoded = json.decode(file)
        if decoded and type(decoded) == 'table' then
            elevators = decoded
            print(('[nexdev_elevators] Loaded %d elevator(s) from JSON.'):format(#elevators))
            return
        end
    end

    if seedFromConfig() then
        JsonBackend.saveAll()
        print(('[nexdev_elevators] Imported %d elevator(s) from config as defaults (JSON).'):format(#elevators))
    else
        print('[nexdev_elevators] No saved elevators and no config defaults. Starting fresh.')
    end
end

function JsonBackend.saveAll()
    local data = json.encode(elevators, { indent = true })
    SaveResourceFile(GetCurrentResourceName(), JSON_PATH, data, -1)
end

function JsonBackend.insert(_index)
    JsonBackend.saveAll()
end

function JsonBackend.update(_index)
    JsonBackend.saveAll()
end

function JsonBackend.delete(_index, _removedRow)
    JsonBackend.saveAll()
end

-- ═══════════════════════════════════════════════════════════
-- SQL BACKEND (oxmysql)
-- Each in-memory row carries a hidden `_dbId` for UPDATE/DELETE.
-- ═══════════════════════════════════════════════════════════

local SqlBackend = {}

local function ensureMySQL()
    if MySQL and MySQL.query then return true end
    print('^1[nexdev_elevators] Config.Storage = "sql" but oxmysql is not started. Falling back to no-op writes.^0')
    return false
end

-- Text-family column types large enough to safely hold our JSON blobs.
-- Anything outside this set (e.g. an accidental VARCHAR/INT) would truncate or
-- break JSON, so it gets widened back to LONGTEXT during the self-heal pass.
local function isJsonSafeType(t)
    return t == 'text' or t == 'mediumtext' or t == 'longtext'
end

-- ── SCHEMA BOOTSTRAP + SELF-HEAL ─────────────────────────────
-- Runs on every SQL startup:
--   1. Auto-creates the table on first run — no manual schema import needed.
--   2. Introspects the live columns and repairs them if any were dropped,
--      never added, or set to an incompatible type. A screwed-up table
--      heals itself instead of throwing on the next read/write.
-- The pass is idempotent: once everything matches, it makes zero changes.
local function ensureSchema()
    if not ensureMySQL() then return false end

    -- 1) First-run auto-inject.
    MySQL.query.await(([[
        CREATE TABLE IF NOT EXISTS `%s` (
            `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `name`         VARCHAR(100) NOT NULL,
            `job_required` LONGTEXT     DEFAULT NULL,
            `floors`       LONGTEXT     NOT NULL,
            `created_at`   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]]):format(SQL_TABLE))

    -- 2) Read the actual column layout from the information schema.
    local cols = MySQL.query.await([[
        SELECT COLUMN_NAME, DATA_TYPE
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?
    ]], { SQL_TABLE }) or {}

    local have = {}
    for _, c in ipairs(cols) do
        have[string.lower(c.COLUMN_NAME)] = string.lower(c.DATA_TYPE or '')
    end

    local fixes = 0
    local function alter(stmt)
        MySQL.query.await(stmt)
        fixes = fixes + 1
    end

    -- name — short string
    if not have['name'] then
        alter(("ALTER TABLE `%s` ADD COLUMN `name` VARCHAR(100) NOT NULL DEFAULT '' AFTER `id`"):format(SQL_TABLE))
    elseif have['name'] == 'int' or have['name'] == 'bigint' or have['name'] == 'tinyint'
        or have['name'] == 'decimal' or have['name'] == 'float' or have['name'] == 'double' then
        alter(("ALTER TABLE `%s` MODIFY COLUMN `name` VARCHAR(100) NOT NULL"):format(SQL_TABLE))
    end

    -- job_required — JSON blob (nullable)
    if not have['job_required'] then
        alter(("ALTER TABLE `%s` ADD COLUMN `job_required` LONGTEXT DEFAULT NULL AFTER `name`"):format(SQL_TABLE))
    elseif not isJsonSafeType(have['job_required']) then
        alter(("ALTER TABLE `%s` MODIFY COLUMN `job_required` LONGTEXT DEFAULT NULL"):format(SQL_TABLE))
    end

    -- floors — JSON blob (required)
    if not have['floors'] then
        alter(("ALTER TABLE `%s` ADD COLUMN `floors` LONGTEXT NOT NULL AFTER `job_required`"):format(SQL_TABLE))
    elseif not isJsonSafeType(have['floors']) then
        alter(("ALTER TABLE `%s` MODIFY COLUMN `floors` LONGTEXT NOT NULL"):format(SQL_TABLE))
    end

    -- created_at — timestamp
    if not have['created_at'] then
        alter(("ALTER TABLE `%s` ADD COLUMN `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER `floors`"):format(SQL_TABLE))
    end

    if fixes > 0 then
        print(('^3[nexdev_elevators] Schema self-heal: applied %d column fix(es) to `%s`.^0'):format(fixes, SQL_TABLE))
    else
        print(('[nexdev_elevators] SQL schema verified OK (`%s`).'):format(SQL_TABLE))
    end
    return true
end

function SqlBackend.load()
    if not ensureMySQL() then return end

    -- Create/repair the table before touching it.
    ensureSchema()

    local rows = MySQL.query.await(
        ('SELECT id, name, job_required, floors FROM %s ORDER BY id ASC'):format(SQL_TABLE)
    )

    if rows and #rows > 0 then
        for _, row in ipairs(rows) do
            local jobRequired = nil
            if row.job_required and row.job_required ~= '' then
                jobRequired = json.decode(row.job_required) or nil
            end
            local floors = {}
            if row.floors and row.floors ~= '' then
                floors = json.decode(row.floors) or {}
            end
            elevators[#elevators + 1] = {
                _dbId       = row.id,
                name        = row.name,
                jobRequired = jobRequired,
                floors      = floors,
            }
        end
        print(('[nexdev_elevators] Loaded %d elevator(s) from MySQL.'):format(#elevators))
        return
    end

    -- DB empty — seed from config defaults (matches JSON backend behavior).
    if seedFromConfig() then
        for i, elev in ipairs(elevators) do
            local newId = MySQL.insert.await(
                ('INSERT INTO %s (name, job_required, floors) VALUES (?, ?, ?)'):format(SQL_TABLE),
                {
                    elev.name,
                    elev.jobRequired and json.encode(elev.jobRequired) or nil,
                    json.encode(elev.floors or {}),
                }
            )
            elevators[i]._dbId = newId
        end
        print(('[nexdev_elevators] Imported %d elevator(s) from config as defaults (SQL).'):format(#elevators))
    else
        print('[nexdev_elevators] No saved elevators and no config defaults. Starting fresh.')
    end
end

function SqlBackend.saveAll()
    -- Not normally needed (per-op writes), but provided for symmetry/external callers.
    if not ensureMySQL() then return end
    for _, elev in ipairs(elevators) do
        if elev._dbId then
            MySQL.update.await(
                ('UPDATE %s SET name = ?, job_required = ?, floors = ? WHERE id = ?'):format(SQL_TABLE),
                {
                    elev.name,
                    elev.jobRequired and json.encode(elev.jobRequired) or nil,
                    json.encode(elev.floors or {}),
                    elev._dbId,
                }
            )
        end
    end
end

function SqlBackend.insert(index)
    if not ensureMySQL() then return end
    local elev = elevators[index]
    if not elev then return end
    local newId = MySQL.insert.await(
        ('INSERT INTO %s (name, job_required, floors) VALUES (?, ?, ?)'):format(SQL_TABLE),
        {
            elev.name,
            elev.jobRequired and json.encode(elev.jobRequired) or nil,
            json.encode(elev.floors or {}),
        }
    )
    elev._dbId = newId
end

function SqlBackend.update(index)
    if not ensureMySQL() then return end
    local elev = elevators[index]
    if not elev or not elev._dbId then return end
    MySQL.update.await(
        ('UPDATE %s SET name = ?, job_required = ?, floors = ? WHERE id = ?'):format(SQL_TABLE),
        {
            elev.name,
            elev.jobRequired and json.encode(elev.jobRequired) or nil,
            json.encode(elev.floors or {}),
            elev._dbId,
        }
    )
end

function SqlBackend.delete(_index, removedRow)
    if not ensureMySQL() then return end
    if not removedRow or not removedRow._dbId then return end
    MySQL.update.await(
        ('DELETE FROM %s WHERE id = ?'):format(SQL_TABLE),
        { removedRow._dbId }
    )
end

-- ═══════════════════════════════════════════════════════════
-- BACKEND SELECTION
-- ═══════════════════════════════════════════════════════════

if Config.Storage == 'sql' then
    backend = SqlBackend
else
    backend = JsonBackend
end

-- ═══════════════════════════════════════════════════════════
-- PUBLIC API
-- ═══════════════════════════════════════════════════════════

function LoadElevators()
    elevators = {}
    backend.load()
end

function SaveElevators()
    backend.saveAll()
end

function GetElevators()
    return elevators
end

function GetElevator(id)
    return elevators[id]
end

function CreateElevator(data)
    elevators[#elevators + 1] = normalize(data)
    local newIndex = #elevators
    backend.insert(newIndex)
    return newIndex
end

function UpdateElevator(id, data)
    local existing = elevators[id]
    if not existing then return false end
    elevators[id] = {
        _dbId       = existing._dbId,
        name        = data.name or existing.name,
        jobRequired = data.jobRequired,
        floors      = data.floors or existing.floors,
    }
    backend.update(id)
    return true
end

function DeleteElevator(id)
    local removed = elevators[id]
    if not removed then return false end
    table.remove(elevators, id)
    backend.delete(id, removed)
    return true
end

-- Load on startup
CreateThread(function()
    LoadElevators()
    TriggerClientEvent('nexdev_elevators:client:syncElevators', -1, elevators)
end)
