-- ═══════════════════════════════════════════════════════════
-- SERVER-SIDE ELEVATOR LOGIC
-- Floor validation + Admin CRUD operations
-- ═══════════════════════════════════════════════════════════

local cooldowns = {}
local COOLDOWN_MS = 3000

-- ── Player requests a floor teleport ──
RegisterNetEvent('nex_elevators:server:requestFloor', function(elevatorId, floorId)
    local source = source
    elevatorId = tonumber(elevatorId)
    floorId = tonumber(floorId)
    if not elevatorId or not floorId then return end

    -- Rate limit
    local now = GetGameTimer()
    if cooldowns[source] and (now - cooldowns[source]) < COOLDOWN_MS then
        TriggerClientEvent('nex_elevators:client:denied', source, Config.Locale.elevator_cooldown)
        return
    end

    local elevator = GetElevator(elevatorId)
    if not elevator then
        TriggerClientEvent('nex_elevators:client:denied', source, Config.Locale.invalid_elevator)
        return
    end

    local floor = elevator.floors[floorId]
    if not floor then
        TriggerClientEvent('nex_elevators:client:denied', source, Config.Locale.invalid_floor)
        return
    end

    -- Elevator-level job check
    if elevator.jobRequired then
        if not BridgeServer.HasJob(source, elevator.jobRequired.name, elevator.jobRequired.minGrade) then
            TriggerClientEvent('nex_elevators:client:denied', source, Config.Locale.elevator_not_authorized)
            return
        end
    end

    -- Floor-level job check
    if floor.jobRequired then
        if not BridgeServer.HasJob(source, floor.jobRequired.name, floor.jobRequired.minGrade) then
            TriggerClientEvent('nex_elevators:client:denied', source, Config.Locale.floor_not_authorized)
            return
        end
    end

    cooldowns[source] = now
    TriggerClientEvent('nex_elevators:client:teleport', source, elevatorId, floorId)
end)

-- ── Player requests elevator data on join ──
RegisterNetEvent('nex_elevators:server:requestSync', function()
    local source = source
    TriggerClientEvent('nex_elevators:client:syncElevators', source, GetElevators())
end)

-- ═══════════════════════════════════════════════════════════
-- ADMIN COMMAND (server-side)
-- ═══════════════════════════════════════════════════════════

lib.addCommand('elevatoradmin', {
    help = 'Open the elevator admin management panel',
}, function(source)
    if not BridgeServer.IsAdmin(source) then
        TriggerClientEvent('nex_elevators:client:denied', source, Config.Locale.admin_required)
        return
    end
    TriggerClientEvent('nex_elevators:client:adminData', source, GetElevators())
end)

-- ═══════════════════════════════════════════════════════════
-- ADMIN: CREATE ELEVATOR
-- ═══════════════════════════════════════════════════════════

RegisterNetEvent('nex_elevators:server:createElevator', function(data)
    local source = source
    if not BridgeServer.IsAdmin(source) then
        TriggerClientEvent('nex_elevators:client:denied', source, Config.Locale.admin_required)
        return
    end

    if not data or not data.name or not data.floors or #data.floors < 1 then
        TriggerClientEvent('nex_elevators:client:adminResponse', source, false, Config.Locale.admin_invalid_data)
        return
    end

    local newId = CreateElevator(data)
    print(('[nex_elevators] Admin (ID: %d) created elevator "%s" (ID: %d)'):format(source, data.name, newId))

    -- Notify admin of success
    TriggerClientEvent('nex_elevators:client:adminResponse', source, true, Config.Locale.admin_created)

    -- Sync all players with new data
    TriggerClientEvent('nex_elevators:client:syncElevators', -1, GetElevators())
end)

-- ═══════════════════════════════════════════════════════════
-- ADMIN: UPDATE ELEVATOR
-- ═══════════════════════════════════════════════════════════

RegisterNetEvent('nex_elevators:server:updateElevator', function(id, data)
    local source = source
    if not BridgeServer.IsAdmin(source) then
        TriggerClientEvent('nex_elevators:client:denied', source, Config.Locale.admin_required)
        return
    end

    id = tonumber(id)
    if not id or not data then
        TriggerClientEvent('nex_elevators:client:adminResponse', source, false, Config.Locale.admin_invalid_data)
        return
    end

    local success = UpdateElevator(id, data)
    if success then
        print(('[nex_elevators] Admin (ID: %d) updated elevator ID %d'):format(source, id))
        TriggerClientEvent('nex_elevators:client:adminResponse', source, true, Config.Locale.admin_updated)
        TriggerClientEvent('nex_elevators:client:syncElevators', -1, GetElevators())
    else
        TriggerClientEvent('nex_elevators:client:adminResponse', source, false, Config.Locale.admin_not_found)
    end
end)

-- ═══════════════════════════════════════════════════════════
-- ADMIN: DELETE ELEVATOR
-- ═══════════════════════════════════════════════════════════

RegisterNetEvent('nex_elevators:server:deleteElevator', function(id)
    local source = source
    if not BridgeServer.IsAdmin(source) then
        TriggerClientEvent('nex_elevators:client:denied', source, Config.Locale.admin_required)
        return
    end

    id = tonumber(id)
    if not id then
        TriggerClientEvent('nex_elevators:client:adminResponse', source, false, Config.Locale.admin_invalid_id)
        return
    end

    local elevator = GetElevator(id)
    local elevName = elevator and elevator.name or 'Unknown'
    local success = DeleteElevator(id)
    if success then
        print(('[nex_elevators] Admin (ID: %d) deleted elevator "%s" (ID: %d)'):format(source, elevName, id))
        TriggerClientEvent('nex_elevators:client:adminResponse', source, true, Config.Locale.admin_deleted)
        TriggerClientEvent('nex_elevators:client:syncElevators', -1, GetElevators())
    else
        TriggerClientEvent('nex_elevators:client:adminResponse', source, false, Config.Locale.admin_not_found)
    end
end)

-- ═══════════════════════════════════════════════════════════
-- ADMIN: GET PLAYER COORDS (for adding floors)
-- ═══════════════════════════════════════════════════════════

RegisterNetEvent('nex_elevators:server:adminGetCoords', function()
    local source = source
    if not BridgeServer.IsAdmin(source) then return end
    -- Coords are grabbed client-side, this is just a ping-back
    TriggerClientEvent('nex_elevators:client:adminGrabCoords', source)
end)

-- Clean up cooldowns
AddEventHandler('playerDropped', function()
    cooldowns[source] = nil
end)
