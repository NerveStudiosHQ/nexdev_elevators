fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'nexdev_elevators'
author 'NEX.dev (donk)'
version '1.1.1'
description 'Premium Elevator System with Custom UI | Multi-Framework'

shared_scripts {
    '@ox_lib/init.lua',
    'config.lua',
    'shared/framework.lua',
    'shared/locale.lua',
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
    'web/build/assets/*.ttf',
    'locales/*.json',
}

escrow_ignore {
    'config.lua',
    'bridge/framework.lua',
    'shared/framework.lua',
    'bridge/sv_framework.lua',
}