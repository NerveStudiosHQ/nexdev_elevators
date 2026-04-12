fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'nex_elevators'
author 'NEX Development | Donk'
version '1.0.0'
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
    'bridge/sv_framework.lua',
    'server/*.lua',
}

ui_page 'web/elevator/build/index.html'

files {
    'web/elevator/build/index.html',
    'web/elevator/build/assets/*.js',
    'web/elevator/build/assets/*.css',
    'web/elevator/build/fonts/*.ttf',
}
