BridgeServer = {}

if Config.Framework == "esx" then
    BridgeServer.fw = exports["es_extended"]:getSharedObject()
elseif Config.Framework == "qbcore" then
    BridgeServer.fw = exports["qb-core"]:GetCoreObject()
end

--- Check if a player is an admin (server-side, all frameworks).
---
--- ACE is the ONLY source of admin. Framework groups and jobs are deliberately
--- not consulted: a player's group/job is application state that any other
--- resource can write, so treating it as an authorisation source lets anything
--- able to set a group escalate a player to admin. An ACE lives in server
--- config and cannot be granted at runtime.
---
--- Grant with, in server.cfg:
---     add_ace group.admin nexdev_elevators.admin allow
---@param source number Player server ID
---@return boolean
function BridgeServer.IsAdmin(source)
    local src = tostring(source)

    if IsPlayerAceAllowed(src, 'nexdev_elevators.admin') then return true end
    if IsPlayerAceAllowed(src, 'command.elevatoradmin') then return true end

    return false
end

--- Get a player's job name and grade level (server-side)
---@param source number Player server ID
---@return string jobName
---@return number gradeLevel
function BridgeServer.GetPlayerJob(source)
    if Config.Framework == "qbox" then
        local player = exports.qbx_core:GetPlayer(source)
        if player and player.PlayerData and player.PlayerData.job then
            return player.PlayerData.job.name, player.PlayerData.job.grade.level
        end
        return "", 0
    elseif Config.Framework == "esx" then
        local xPlayer = BridgeServer.fw.GetPlayerFromId(source)
        if xPlayer and xPlayer.getJob() then
            local job = xPlayer.getJob()
            return job.name, job.grade
        end
        return "", 0
    elseif Config.Framework == "qbcore" then
        local player = BridgeServer.fw.Functions.GetPlayer(source)
        if player and player.PlayerData and player.PlayerData.job then
            return player.PlayerData.job.name, player.PlayerData.job.grade.level
        end
        return "", 0
    elseif Config.Framework == "ox" then
        local player = exports.ox_core:GetPlayer(source)
        if player then
            local groups = player.getGroups and player.getGroups() or {}
            for name, grade in pairs(groups) do
                return name, grade
            end
        end
        return "", 0
    end

    return "", 0
end

--- Check if a player has a specific job at or above a minimum grade (server-side)
---@param source number Player server ID
---@param jobName string
---@param minGrade number
---@return boolean
function BridgeServer.HasJob(source, jobName, minGrade)
    if Config.Framework == "qbox" then
        local player = exports.qbx_core:GetPlayer(source)
        if player then
            local jobData = player.PlayerData and player.PlayerData.job
            if jobData then
                return jobData.name == jobName and jobData.grade.level >= minGrade
            end
        end
        return false
    elseif Config.Framework == "ox" then
        local player = exports.ox_core:GetPlayer(source)
        if player and player.getGroup then
            local grade = player.getGroup(jobName)
            return grade ~= nil and grade >= minGrade
        end
        return false
    else
        local name, grade = BridgeServer.GetPlayerJob(source)
        return name == jobName and grade >= minGrade
    end
end
