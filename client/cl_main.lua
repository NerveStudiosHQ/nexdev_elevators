local inZone = false
local currentElevator = nil
local currentFloorIndex = nil
local isTransitioning = false
local elevatorOpen = false
local adminOpen = false

-- Set once the player has used the prompt to open the menu. It keeps the
-- prompt down for the rest of the visit -- closing the menu while still stood
-- on the spot must not bring it back. Cleared on zone exit, so walking away
-- and returning offers it again.
local promptConsumed = false

-- True while an admin is out walking to a spot for "Add Position". That flow
-- owns the screen's prompt for its whole duration, so the zone handlers below
-- must not show or hide anything while it runs -- you place floors by standing
-- on top of other floors, so their enter/exit fire constantly during it.
local isGrabbing = false

-- Dynamic elevator data (synced from server)
local Elevators = {}
-- Active zone references for cleanup
local activeZones = {}

-- ═══════════════════════════════════════════════════════════
-- ZONE MANAGEMENT (dynamic create/destroy)
-- ═══════════════════════════════════════════════════════════

function DestroyAllZones()
    for _, zone in ipairs(activeZones) do
        if zone and zone.remove then
            zone:remove()
        end
    end
    activeZones = {}
    inZone = false
    currentElevator = nil
    currentFloorIndex = nil
    -- A sync rebuilds every zone, and an admin saving a floor triggers one
    -- mid-placement -- don't let that wipe the placement prompt.
    if not isGrabbing then Bridge.HideTextUI() end
end

--- Raise the interact prompt for the floor the player is stood on, unless
--- something else already owns the screen. A server sync rebuilds every zone,
--- which re-fires onEnter for whichever one the player is in -- this is what
--- stops that from painting a prompt over an open menu, a teleport fade, or an
--- admin's "Add Position" prompt.
local function ShowPrompt()
    if promptConsumed or elevatorOpen or adminOpen or isGrabbing or isTransitioning then return end
    if not inZone or not currentElevator then return end

    local elevator = Elevators[currentElevator]
    if not elevator then return end

    Bridge.ShowTextUI(L('prompt.open_elevator', elevator.name), {
        icon = Config.Icons.elevator,
    })
end

function CreateAllZones()
    DestroyAllZones()

    for elevatorIndex, elevator in ipairs(Elevators) do
        for floorIndex, floor in ipairs(elevator.floors) do
            local coords = vector3(floor.coords.x, floor.coords.y, floor.coords.z)
            local zone = lib.zones.box({
                coords = coords,
                size = Config.ZoneSize,
                rotation = floor.heading,
                debug = Config.Debug,
                onEnter = function()
                    if isTransitioning then return end
                    inZone = true
                    currentElevator = elevatorIndex
                    currentFloorIndex = floorIndex
                    ShowPrompt()
                end,
                onExit = function()
                    -- Only the floor we are actually stood on may clear the
                    -- state. Riding the elevator fires this for the floor we
                    -- left, and that can land after we have already adopted
                    -- the one we arrived at -- without this it would wipe it.
                    if currentElevator ~= elevatorIndex or currentFloorIndex ~= floorIndex then return end
                    inZone = false
                    currentElevator = nil
                    currentFloorIndex = nil
                    promptConsumed = false
                    -- Walking out of a floor must not take down the placement
                    -- prompt an admin is currently working with.
                    if not isGrabbing then Bridge.HideTextUI() end
                end,
            })
            activeZones[#activeZones + 1] = zone
        end
    end
end

-- ═══════════════════════════════════════════════════════════
-- SYNC FROM SERVER
-- ═══════════════════════════════════════════════════════════

RegisterNetEvent('nexdev_elevators:client:syncElevators', function(data)
    Elevators = data or {}
    CreateAllZones()

    -- If admin panel is open, update it too
    if adminOpen then
        SendNUIMessage({ action = 'adminSyncElevators', data = Elevators })
    end
end)

-- Request sync on resource start / player spawn
CreateThread(function()
    -- Wait a moment for the server to be ready
    Wait(1000)
    TriggerServerEvent('nexdev_elevators:server:requestSync')
end)

-- ═══════════════════════════════════════════════════════════
-- INTERACTION THREAD
-- ═══════════════════════════════════════════════════════════

CreateThread(function()
    while true do
        if inZone and not elevatorOpen and not adminOpen and not isTransitioning then
            if IsControlJustPressed(0, Config.InteractKey) then
                OpenElevator()
            end
            Wait(0)
        else
            Wait(200)
        end
    end
end)

-- ═══════════════════════════════════════════════════════════
-- OPEN ELEVATOR UI
-- ═══════════════════════════════════════════════════════════

function OpenElevator()
    if not currentElevator or isTransitioning or elevatorOpen or adminOpen then return end

    local elevator = Elevators[currentElevator]
    if not elevator then return end

    -- Check elevator-level job requirement
    if elevator.jobRequired then
        if not Bridge.HasJob(elevator.jobRequired.name, elevator.jobRequired.minGrade) then
            Bridge.Notify(L('notify.elevator_not_authorized'), 'error')
            return
        end
    end

    -- Build floor data for the NUI
    local floors = {}
    for i, floor in ipairs(elevator.floors) do
        local locked = false
        if floor.jobRequired then
            locked = not Bridge.HasJob(floor.jobRequired.name, floor.jobRequired.minGrade)
        end

        floors[#floors + 1] = {
            id = i,
            label = floor.label,
            locked = locked,
            current = (i == currentFloorIndex),
        }
    end

    local data = {
        id = tostring(currentElevator),
        name = elevator.name,
        currentFloor = currentFloorIndex,
        floors = floors,
        accent = (Config.Theme and Config.Theme.AccentColor) or '#FFFFFF',
        locale = L('ui'),
    }

    PlaySound('enter')
    elevatorOpen = true
    -- The prompt has done its job; drop it behind the menu and keep it down
    -- until the player leaves the zone. Placed after the job checks above so a
    -- refused open leaves the prompt up to try again.
    promptConsumed = true
    Bridge.HideTextUI()
    SetNuiFocus(true, true)
    SendNUIMessage({ action = 'openElevator', data = data })
end

-- ═══════════════════════════════════════════════════════════
-- ADMIN (triggered from server-side command)
-- ═══════════════════════════════════════════════════════════

-- Server sends admin data after validating permission
RegisterNetEvent('nexdev_elevators:client:adminData', function(data)
    if elevatorOpen then return end
    adminOpen = true
    -- Opening this while stood on a floor would otherwise leave the interact
    -- prompt sitting behind the panel. CloseAdmin puts it back.
    Bridge.HideTextUI()
    SetNuiFocus(true, true)
    SendNUIMessage({ action = 'openAdmin', data = {
        elevators = data,
        accent = (Config.Theme and Config.Theme.AccentColor) or '#FFFFFF',
        locale = L('ui'),
    } })
end)

RegisterNetEvent('nexdev_elevators:client:adminResponse', function(success, message)
    SendNUIMessage({
        action = 'adminResponse',
        data = { success = success, message = message },
    })
end)

-- ═══════════════════════════════════════════════════════════
-- NUI CALLBACKS
-- ═══════════════════════════════════════════════════════════

RegisterNUICallback('closeElevator', function(_, cb)
    CloseElevator()
    cb('ok')
end)

RegisterNUICallback('selectFloor', function(data, cb)
    cb('ok')

    local elevatorId = tonumber(data.elevatorId)
    local floorId = tonumber(data.floorId)
    if not elevatorId or not floorId then return end

    local elevator = Elevators[elevatorId]
    if not elevator then return end

    local targetFloor = elevator.floors[floorId]
    if not targetFloor then return end

    -- Validate permissions client-side
    if elevator.jobRequired then
        if not Bridge.HasJob(elevator.jobRequired.name, elevator.jobRequired.minGrade) then
            Bridge.Notify(L('notify.access_denied'), 'error')
            CloseElevator()
            return
        end
    end

    if targetFloor.jobRequired then
        if not Bridge.HasJob(targetFloor.jobRequired.name, targetFloor.jobRequired.minGrade) then
            Bridge.Notify(L('notify.floor_not_authorized'), 'error')
            CloseElevator()
            return
        end
    end

    if floorId == currentFloorIndex then
        CloseElevator()
        return
    end

    TriggerServerEvent('nexdev_elevators:server:requestFloor', elevatorId, floorId)
end)

-- ── Admin NUI Callbacks ──

RegisterNUICallback('closeAdmin', function(_, cb)
    CloseAdmin()
    cb('ok')
end)

RegisterNUICallback('adminCreateElevator', function(data, cb)
    cb('ok')
    TriggerServerEvent('nexdev_elevators:server:createElevator', data)
end)

RegisterNUICallback('adminUpdateElevator', function(data, cb)
    cb('ok')
    TriggerServerEvent('nexdev_elevators:server:updateElevator', data.id, data.data)
end)

RegisterNUICallback('adminDeleteElevator', function(data, cb)
    cb('ok')
    TriggerServerEvent('nexdev_elevators:server:deleteElevator', data.id)
end)

RegisterNUICallback('adminStartGrab', function(_, cb)
    cb('ok')
    -- Release NUI focus so the player can walk around
    adminOpen = false
    SetNuiFocus(false, false)
    isGrabbing = true

    Bridge.ShowTextUI(L('prompt.confirm_floor'), {
        icon = Config.Icons.grab,
    })

    -- Wait for keypress in a thread
    CreateThread(function()
        while isGrabbing do
            Wait(0)
            if IsControlJustPressed(0, 38) then -- E key
                isGrabbing = false
                Bridge.HideTextUI()

                local ped = PlayerPedId()
                local coords = GetEntityCoords(ped)
                local heading = GetEntityHeading(ped)

                -- Send coords to NUI (it's still mounted, just hidden)
                SendNUIMessage({
                    action = 'adminCoordsResult',
                    data = {
                        x = coords.x,
                        y = coords.y,
                        z = coords.z,
                        heading = heading,
                    },
                })

                -- Reopen admin panel with form state preserved
                Wait(100)
                adminOpen = true
                SetNuiFocus(true, true)
                SendNUIMessage({ action = 'openAdmin', data = {
                    elevators = Elevators,
                    accent = (Config.Theme and Config.Theme.AccentColor) or '#FFFFFF',
                    locale = L('ui'),
                } })

            elseif IsControlJustPressed(0, 177) then -- Backspace
                isGrabbing = false
                Bridge.HideTextUI()

                -- Reopen admin panel without adding a floor
                Wait(100)
                adminOpen = true
                SetNuiFocus(true, true)
                SendNUIMessage({ action = 'openAdmin', data = {
                    elevators = Elevators,
                    accent = (Config.Theme and Config.Theme.AccentColor) or '#FFFFFF',
                    locale = L('ui'),
                } })
            end
        end
    end)
end)

-- Admin preview teleport: move the admin to a floor's coordinates. Only honored
-- while the admin panel is open (which the server already gated on permission).
RegisterNUICallback('adminTeleport', function(data, cb)
    cb('ok')
    if not adminOpen then return end
    if not data or data.x == nil or data.y == nil or data.z == nil then return end

    local ped = PlayerPedId()
    local x, y, z = data.x + 0.0, data.y + 0.0, data.z + 0.0
    local h = (data.heading or 0.0) + 0.0

    CreateThread(function()
        DoScreenFadeOut(250)
        local started = GetGameTimer()
        while not IsScreenFadedOut() and (GetGameTimer() - started) < 1000 do Wait(0) end

        SetEntityCoords(ped, x, y, z, false, false, false, true)
        SetEntityHeading(ped, h)

        Wait(250)
        DoScreenFadeIn(250)
    end)
end)

RegisterNUICallback('init', function(_, cb)
    -- Hand the UI its accent color so every "white" element themes to match,
    -- plus the active UI locale strings.
    cb({
        accent = (Config.Theme and Config.Theme.AccentColor) or '#FFFFFF',
        locale = L('ui'),
    })
end)

-- ═══════════════════════════════════════════════════════════
-- SERVER RESPONSE: TELEPORT
-- ═══════════════════════════════════════════════════════════

RegisterNetEvent('nexdev_elevators:client:teleport', function(elevatorId, floorId)
    local elevator = Elevators[elevatorId]
    if not elevator then return end

    local floor = elevator.floors[floorId]
    if not floor then return end

    isTransitioning = true
    local playerPed = PlayerPedId()

    PlaySound('move')

    if Config.FreezeOnTransit then
        FreezeEntityPosition(playerPed, true)
    end

    DoScreenFadeOut(Config.FadeDuration)
    while not IsScreenFadedOut() do Wait(10) end

    CloseElevator()

    local coords = floor.coords
    SetEntityCoords(playerPed, coords.x, coords.y, coords.z, false, false, false, true)
    SetEntityHeading(playerPed, floor.heading)

    Wait(500)

    PlaySound('arrive')

    if Config.FreezeOnTransit then
        FreezeEntityPosition(playerPed, false)
    end

    DoScreenFadeIn(Config.FadeDuration)
    while not IsScreenFadedIn() do Wait(10) end

    isTransitioning = false

    -- Arriving counts as walking up to the new floor. The destination zone's
    -- onEnter already fired mid-teleport and bailed because a transition was
    -- running, and ox_lib will not fire it again while we are stood inside it
    -- -- so adopt the floor here. Without this the pad we land on has no
    -- prompt and ignores the interact key until we step out and back in.
    inZone = true
    currentElevator = elevatorId
    currentFloorIndex = floorId
    promptConsumed = false
    ShowPrompt()
end)

RegisterNetEvent('nexdev_elevators:client:denied', function(reason)
    CloseElevator()
    CloseAdmin()
    Bridge.Notify(reason or L('notify.access_denied'), 'error')
end)

-- ═══════════════════════════════════════════════════════════
-- HELPERS
-- ═══════════════════════════════════════════════════════════

function CloseElevator()
    if not elevatorOpen then return end
    elevatorOpen = false
    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'closeElevator', data = {} })
end

function CloseAdmin()
    if not adminOpen then return end
    adminOpen = false
    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'closeAdmin', data = {} })
    -- Hand the screen back to the floor the admin is stood on, if any.
    ShowPrompt()
end

function PlaySound(soundType)
    if not Config.Sound or not Config.Sound[soundType] then return end
    local sound = Config.Sound[soundType]
    PlaySoundFrontend(-1, sound.name, sound.ref, true)
end

-- ═══════════════════════════════════════════════════════════
-- CLEANUP
-- ═══════════════════════════════════════════════════════════

AddEventHandler('onResourceStop', function(resourceName)
    if GetCurrentResourceName() ~= resourceName then return end
    DestroyAllZones()
    Bridge.HideTextUI()
    if elevatorOpen then CloseElevator() end
    if adminOpen then CloseAdmin() end
    if isTransitioning then
        FreezeEntityPosition(PlayerPedId(), false)
        DoScreenFadeIn(0)
    end
end)
