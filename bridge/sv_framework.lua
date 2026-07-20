BridgeServer = {}

if Config.Framework == "esx" then
    BridgeServer.fw = exports["es_extended"]:getSharedObject()
elseif Config.Framework == "qbcore" then
    BridgeServer.fw = exports["qb-core"]:GetCoreObject()
end

--- Check if a player is an admin (server-side, all frameworks)
--- Uses ace permissions as primary check, framework admin groups as fallback
---@param source number Player server ID
---@return boolean
function BridgeServer.IsAdmin(source)
    local src = tostring(source)

    -- Ace permission checks (most common admin aces across all frameworks)
    if IsPlayerAceAllowed(src, 'nexdev_elevators.admin') then return true end
    if IsPlayerAceAllowed(src, 'command') then return true end
    if IsPlayerAceAllowed(src, 'command.elevatoradmin') then return true end

    -- Framework-specific admin checks
    if Config.Framework == "qbox" then
        -- QBX uses qbx_core exports
        local success, player = pcall(exports.qbx_core.GetPlayer, exports.qbx_core, source)
        if success and player then
            -- Check PlayerData.group (some QBX versions)
            local group = player.PlayerData and player.PlayerData.group
            if group == 'admin' or group == 'god' then return true end
            -- Check job name
            local job = player.PlayerData and player.PlayerData.job
            if job and (job.name == 'admin' or job.name == 'god') then return true end
        end
        -- Also try QBCore compat layer (QBX is backwards compatible)
        local qb = exports['qb-core']
        if qb then
            local ok, hasAdmin = pcall(qb.HasPermission, qb, source, 'admin')
            if ok and hasAdmin then return true end
            local ok2, hasGod = pcall(qb.HasPermission, qb, source, 'god')
            if ok2 and hasGod then return true end
        end
    elseif Config.Framework == "esx" then
        local xPlayer = BridgeServer.fw.GetPlayerFromId(source)
        if xPlayer then
            local group = xPlayer.getGroup()
            if group == 'admin' or group == 'superadmin' or group == 'god' then return true end
        end
    elseif Config.Framework == "qbcore" then
        if BridgeServer.fw and BridgeServer.fw.Functions then
            local hasAdmin = BridgeServer.fw.Functions.HasPermission(source, 'admin')
            if hasAdmin then return true end
            local hasGod = BridgeServer.fw.Functions.HasPermission(source, 'god')
            if hasGod then return true end
        end
    elseif Config.Framework == "ox" then
        local success, player = pcall(exports.ox_core.GetPlayer, exports.ox_core, source)
        if success and player and player.getGroup then
            local adminGrade = player.getGroup('admin')
            if adminGrade and adminGrade > 0 then return true end
        end
    end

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
