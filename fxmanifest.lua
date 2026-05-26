fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'nex_elevators'
author 'NEX Development | Donk'
version '1.0.1'
description 'Premium Elevator System with Custom UI | Multi-Framework'

shared_scripts {
    '@ox_lib/init.lua',
    'config.lua',
}

client_scripts {
    'bridge/framework.lua',
    'client/*.lua',
}

server_scripts {
    '@oxmysql/lib/MySQL.lua',
    'bridge/sv_framework.lua',
    'server/*.lua',
}

ui_page 'web/build/index.html'

files {
    'web/build/index.html',
    'web/build/assets/*.js',
    'web/build/assets/*.css',
}

escrow_ignore {
    'config.lua',
    'bridge/framework.lua',
    'bridge/sv_framework.lua',
}