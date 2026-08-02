-- ═══════════════════════════════════════════════════════════
-- FRAMEWORK RESOLUTION
-- Runs once on both client and server, right after config.lua.
--
-- With Config.Framework = 'auto' (the default) the active framework is picked
-- from whichever core resource is actually running, so the resource drops into
-- any server without editing the config. An explicit value always wins and
-- skips detection entirely.
--
-- The resolved value is written back to Config.Framework, so everything
-- downstream (bridge/framework.lua, bridge/sv_framework.lua) keeps reading a
-- single concrete string.
-- ═══════════════════════════════════════════════════════════

-- Order matters: QBox servers commonly run qb-core alongside qbx_core as a
-- backwards-compatibility shim, so qbx_core has to be matched first or every
-- QBox server would be misdetected as QBCore.
local DETECTION_ORDER = {
    { resource = 'qbx_core',    framework = 'qbox' },
    { resource = 'ox_core',     framework = 'ox' },
    { resource = 'es_extended', framework = 'esx' },
    { resource = 'qb-core',     framework = 'qbcore' },
}

--- Find the first supported framework resource that is up.
--- A resource folder that merely exists (state 'stopped'/'uninitialized') does
--- not count — only one that is actually running.
---@return string|nil framework 'qbox'|'ox'|'esx'|'qbcore'
---@return string|nil resource The resource name that matched
function DetectFramework()
    for _, entry in ipairs(DETECTION_ORDER) do
        local state = GetResourceState(entry.resource)
        if state == 'started' or state == 'starting' then
            return entry.framework, entry.resource
        end
    end
    return nil
end

do
    local configured = Config.Framework and string.lower(tostring(Config.Framework)) or 'auto'

    if configured ~= 'auto' then
        -- Normalised so 'QBCore' / 'ESX' in the config still match.
        Config.Framework = configured
    else
        local detected, resource = DetectFramework()
        -- No framework found: 'standalone' matches no branch in either bridge,
        -- which degrades cleanly — job locks never pass and admin access falls
        -- back to the ACE checks in BridgeServer.IsAdmin.
        Config.Framework = detected or 'standalone'

        -- Server prints once for the owner; clients only when debugging.
        if IsDuplicityVersion() or Config.Debug then
            if detected then
                print(('^2[nexdev_elevators]^7 Framework auto-detected: ^5%s^7 (%s)'):format(detected, resource))
            else
                print('^3[nexdev_elevators]^7 No supported framework running (qbx_core / ox_core / es_extended / qb-core) — falling back to standalone: job restrictions are disabled and admin access requires the `nexdev_elevators.admin` ACE. Set Config.Framework explicitly if your core starts after this resource.')
            end
        end
    end
end
