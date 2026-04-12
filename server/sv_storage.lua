-- ═══════════════════════════════════════════════════════════
-- ELEVATOR PERSISTENT STORAGE
-- Saves/loads elevator data to/from data/elevators.json
-- ═══════════════════════════════════════════════════════════

local STORAGE_PATH = ('data/elevators.json')
local elevators = {}

--- Load elevators from JSON file on startup
function LoadElevators()
    local file = LoadResourceFile(GetCurrentResourceName(), STORAGE_PATH)
    if file and file ~= '' then
        local decoded = json.decode(file)
        if decoded and type(decoded) == 'table' then
            elevators = decoded
            print(('[nex_elevators] Loaded %d elevator(s) from storage.'):format(#elevators))
            return
        end
    end

    -- No saved data found - use Config.Elevators as defaults if any exist
    if Config.Elevators and #Config.Elevators > 0 then
        for _, elev in ipairs(Config.Elevators) do
            local floors = {}
            for _, fl in ipairs(elev.floors) do
                floors[#floors + 1] = {
                    label = fl.label,
                    coords = { x = fl.coords.x, y = fl.coords.y, z = fl.coords.z },
                    heading = fl.heading,
                    jobRequired = fl.jobRequired or nil,
                }
            end
            elevators[#elevators + 1] = {
                name = elev.name,
                jobRequired = elev.jobRequired or nil,
                floors = floors,
            }
        end
        SaveElevators()
        print(('[nex_elevators] Imported %d elevator(s) from config as defaults.'):format(#elevators))
    else
        print('[nex_elevators] No saved elevators and no config defaults. Starting fresh.')
    end
end

--- Save elevators to JSON file
function SaveElevators()
    local data = json.encode(elevators, { indent = true })
    SaveResourceFile(GetCurrentResourceName(), STORAGE_PATH, data, -1)
end

--- Get all elevators
---@return table
function GetElevators()
    return elevators
end

--- Get a specific elevator by ID (1-based index)
---@param id number
---@return table|nil
function GetElevator(id)
    return elevators[id]
end

--- Create a new elevator
---@param data table { name, jobRequired?, floors }
---@return number newId
function CreateElevator(data)
    elevators[#elevators + 1] = {
        name = data.name,
        jobRequired = data.jobRequired or nil,
        floors = data.floors or {},
    }
    SaveElevators()
    return #elevators
end

--- Update an existing elevator
---@param id number
---@param data table
---@return boolean
function UpdateElevator(id, data)
    if not elevators[id] then return false end
    elevators[id] = {
        name = data.name or elevators[id].name,
        jobRequired = data.jobRequired, -- can be nil to remove restriction
        floors = data.floors or elevators[id].floors,
    }
    SaveElevators()
    return true
end

--- Delete an elevator
---@param id number
---@return boolean
function DeleteElevator(id)
    if not elevators[id] then return false end
    table.remove(elevators, id)
    SaveElevators()
    return true
end

-- Load on startup
CreateThread(function()
    LoadElevators()
    -- Sync all connected players
    TriggerClientEvent('nex_elevators:client:syncElevators', -1, elevators)
end)
