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

-- ── TEXTUI ───────────────────────────────────────────────────
-- Two backends, chosen with Config.TextUI.provider:
--   'nui' this resource's own prompt (web/src/components/TextUI.tsx). Private,
--         so nothing else can wipe it, and it honors all nine anchors plus the
--         pixel offsets. Text like "[E] - Label  |  [Backspace] - Label"
--         renders the bracketed keys as key-caps.
--   'ox'  ox_lib's shared prompt, for servers that want one consistent look.

--- ox_lib offers four anchors, so the nine config anchors collapse onto the
--- nearest: the top and bottom rows keep their row, and the middle row keeps
--- its side (ox has no true centre, and right-center is its own default).
local OX_ANCHOR = {
    ['top-left']      = 'top-center',
    ['top-center']    = 'top-center',
    ['top-right']     = 'top-center',
    ['center-left']   = 'left-center',
    ['center']        = 'right-center',
    ['center-right']  = 'right-center',
    ['bottom-left']   = 'bottom-center',
    ['bottom-center'] = 'bottom-center',
    ['bottom-right']  = 'bottom-center',
}

--- Whether the prompt currently on screen is one WE raised. ox_lib's TextUI is
--- a single global prompt shared by every resource, so hiding one we did not
--- show would wipe another script's prompt — and we call HideTextUI on every
--- zone exit, which would make that constant.
local oxPromptUp = false

local function usingOxTextUI()
    return (Config.TextUI and Config.TextUI.provider) == 'ox'
end

--- Show a keypress hint to the player.
---@param text string
---@param opts? table { icon = string, position = string, offsetX = number, offsetY = number }
function Bridge.ShowTextUI(text, opts)
    opts = opts or {}
    local placement = Config.TextUI or {}

    if usingOxTextUI() then
        lib.showTextUI(text, {
            position = OX_ANCHOR[opts.position or placement.position] or 'right-center',
            icon = opts.icon,
        })
        oxPromptUp = true
        return
    end

    -- Placement travels with every message so the NUI caches no state of its own.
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
    if usingOxTextUI() then
        if oxPromptUp then
            lib.hideTextUI()
            oxPromptUp = false
        end
        return
    end

    SendNUIMessage({ action = 'hideTextUI' })
end

-- ── NOTIFICATIONS ────────────────────────────────────────────

--- Show a notification to the player (client-side).
--- Config.Notify = 'ox' forces ox_lib everywhere; 'auto' prefers the core's own
--- notification where it has one. QBox and ox_core have none of their own —
--- ox_lib IS their notification system — so they land on the same call either way.
---@param msg string
---@param type string 'success'|'error'|'info'|'warning'
function Bridge.Notify(msg, type)
    local function oxNotify()
        lib.notify({ description = msg, type = type, duration = 4000 })
    end

    if Config.Notify == 'ox' then return oxNotify() end

    if Config.Framework == "esx" then
        if Bridge.fw and Bridge.fw.ShowNotification then
            return Bridge.fw.ShowNotification(msg)
        end
    elseif Config.Framework == "qbcore" then
        if Bridge.fw and Bridge.fw.Functions and Bridge.fw.Functions.Notify then
            return Bridge.fw.Functions.Notify(msg, type, 4000)
        end
    end

    oxNotify()
end
