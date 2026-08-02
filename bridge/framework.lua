Bridge = {}

if Config.Framework == "esx" then
    Bridge.fw = exports["es_extended"]:getSharedObject()
elseif Config.Framework == "qbcore" then
    Bridge.fw = exports["qb-core"]:GetCoreObject()
end

--- Get the player's current job name and grade level (client-side)
---@return string jobName
---@return number gradeLevel
function Bridge.GetPlayerJob()
    if Config.Framework == "qbox" then
        local playerData = exports.qbx_core:GetPlayerData()
        if playerData and playerData.job then
            return playerData.job.name, playerData.job.grade.level
        end
        return "", 0
    elseif Config.Framework == "esx" then
        local playerData = Bridge.fw.GetPlayerData()
        if playerData and playerData.job then
            return playerData.job.name, playerData.job.grade
        end
        return "", 0
    elseif Config.Framework == "qbcore" then
        local playerData = Bridge.fw.Functions.GetPlayerData()
        if playerData and playerData.job then
            return playerData.job.name, playerData.job.grade.level
        end
        return "", 0
    elseif Config.Framework == "ox" then
        -- Cox/Ox uses player state for groups
        local player = exports.ox_core:GetPlayer()
        if player then
            local groups = player.getGroups and player.getGroups() or {}
            -- Return the first job-type group found
            for name, grade in pairs(groups) do
                return name, grade
            end
        end
        return "", 0
    end

    return "", 0
end

--- Check if the player has a specific job at or above a minimum grade (client-side)
---@param jobName string
---@param minGrade number
---@return boolean
function Bridge.HasJob(jobName, minGrade)
    if Config.Framework == "qbox" then
        -- Qbox HasPrimaryGroup accepts { [jobName] = minGrade }
        return exports.qbx_core:HasPrimaryGroup({ [jobName] = minGrade })
    elseif Config.Framework == "ox" then
        local player = exports.ox_core:GetPlayer()
        if player and player.getGroup then
            local grade = player.getGroup(jobName)
            return grade ~= nil and grade >= minGrade
        end
        return false
    else
        local name, grade = Bridge.GetPlayerJob()
        return name == jobName and grade >= minGrade
    end
end

--- Show a keypress hint to the player.
--- Backend: this resource's own NUI TextUI (web/src/components/TextUI.tsx).
--- ox_lib's lib.showTextUI is deliberately NOT used — its prompt is global,
--- so any other resource calling lib.hideTextUI (or showing its own prompt)
--- would randomly wipe ours. The NUI prompt is private to this resource.
--- Prompt text like "[E] - Label  |  [Backspace] - Label" renders the
--- bracketed keys as key-caps.
--- Placement travels with every message (from Config.TextUI), so the prompt
--- always renders where the config says without the NUI caching any state.
---@param text string
---@param opts? table { icon = string, position = string, offsetX = number, offsetY = number }
function Bridge.ShowTextUI(text, opts)
    opts = opts or {}
    local placement = Config.TextUI or {}

    SendNUIMessage({
        action = 'showTextUI',
        data = {
            text     = text,
            icon     = opts.icon,
            position = opts.position or placement.position,
            offsetX  = opts.offsetX or placement.offsetX,
            offsetY  = opts.offsetY or placement.offsetY,
        },
    })
end

--- Hide whatever Bridge.ShowTextUI is currently rendering.
function Bridge.HideTextUI()
    SendNUIMessage({ action = 'hideTextUI' })
end

--- Show a notification to the player (client-side)
---@param msg string
---@param type string 'success'|'error'|'info'|'warning'
function Bridge.Notify(msg, type)
    if Config.Framework == "qbox" or Config.Framework == "ox" then
        lib.notify({ description = msg, type = type, duration = 4000 })
    elseif Config.Framework == "esx" then
        if Bridge.fw.ShowNotification then
            Bridge.fw.ShowNotification(msg)
        else
            lib.notify({ description = msg, type = type, duration = 4000 })
        end
    elseif Config.Framework == "qbcore" then
        Bridge.fw.Functions.Notify(msg, type, 4000)
    else
        lib.notify({ description = msg, type = type, duration = 4000 })
    end
end
