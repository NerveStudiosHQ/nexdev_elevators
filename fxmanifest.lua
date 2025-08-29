fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'rd-elevators'
author 'RD Development'
version '1.0.0'
description 'Elevator System by RD Development'

shared_scripts {
    '@ox_lib/init.lua',
    -- '@lation_ui/init.lua', -- UNCOMMENT IF USING LATION UI
    'config.lua'
}

client_scripts {
    'client/*.lua'
}
