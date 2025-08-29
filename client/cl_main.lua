local inZone = false
local currentElevator = nil

local ESX = nil
local QBCore = nil
if Config.Framework == "esx" then
    ESX = exports["es_extended"]:getSharedObject()
elseif Config.Framework == "qbcore" then
    QBCore = exports["qb-core"]:GetCoreObject()
end

for _, elevator in ipairs(Config.Elevators) do
    for _, floor in ipairs(elevator.floors) do
        lib.zones.box({
            coords = floor.coords,
            size = vector3(2.0, 2.0, 4.0),
            rotation = floor.heading,
            debug = false,
            onEnter = function()
                inZone = true
                currentElevator = elevator
                lib.showTextUI("[E] - Access Elevator: " .. elevator.name)
            end,
            onExit = function()
                inZone = false
                currentElevator = nil
                lib.hideTextUI()
            end
        })
    end
end

CreateThread(function()
    while true do
        Wait(0)
        if inZone and IsControlJustPressed(0, 38) then
            if currentElevator then
                OpenElevatorMenu(currentElevator)
            end
        end
    end
end)

function OpenElevatorMenu(elevator)
    if elevator.jobRequired then
        if PlayerHasJob(elevator.jobRequired.name, elevator.jobRequired.minGrade) then
            ShowElevatorFloors(elevator)
        else
            lib.notify({
                description = "You are not authorized to use this.",
                type = 'error',
                duration = 5000
            })
        end
    else
        ShowElevatorFloors(elevator)
    end
end

function PlayerHasJob(jobName, minGrade)
    if Config.Framework == "esx" then
        local playerData = ESX.GetPlayerData()
        return playerData.job and playerData.job.name == jobName and playerData.job.grade >= minGrade
    elseif Config.Framework == "qbcore" then
        local player = QBCore.Functions.GetPlayerData()
        return player.job and player.job.name == jobName and player.job.grade.level >= minGrade
    elseif Config.Framework == "qbox" then
        return exports.qbx_core:HasPrimaryGroup({ [jobName] = minGrade })
    else
        return false
    end
end

function ShowElevatorFloors(elevator)
    local menu = {
        id = "elevator_menu_" .. elevator.name,
        title = elevator.name .. " Elevator",
        options = {}
    }

    for _, floor in ipairs(elevator.floors) do
        table.insert(menu.options, {
            title = floor.label,
            description = "Go to " .. floor.label,
            onSelect = function()
                TeleportToFloor(floor)
            end
        })
    end

    lib.registerMenu(menu)
    lib.showMenu("elevator_menu_" .. elevator.name)
end

function TeleportToFloor(floor)
    local playerPed = PlayerPedId()
    DoScreenFadeOut(800)
    while not IsScreenFadedOut() do Wait(10) end
    SetEntityCoords(playerPed, floor.coords.x, floor.coords.y, floor.coords.z, false, false, false, true)
    SetEntityHeading(playerPed, floor.heading)
    DoScreenFadeIn(800)
end

AddEventHandler("onResourceStop", function(resourceName)
    if GetCurrentResourceName() == resourceName then
        lib.hideTextUI()
    end
end)
