Config = {}

Config.Framework = "qbox" -- "qbox", "esx", or "qbcore"

Config.Elevators = {
    {
        name = "Los Santos Tower",
        jobRequired = nil,
        floors = {
            { label = "Floor", coords = vector3(-1091.595, -808.896, 19.268), heading = 220},
            { label = "Rooftop", coords = vector3(-1085.711, -816.883, 34.333), heading = 219.162 }
        }
    },
    {
        name = "Maze Bank",
        coords = vector3(-75.22, -818.12, 31.54),
        heading = 0.0,
        jobRequired = { name = "police", minGrade = 0 },
        floors = {
            { label = "Lobby", coords = vector3(-75.22, -818.12, 31.54), heading = 0.0 },
            { label = "Offices", coords = vector3(-75.22, -818.12, 41.54), heading = 0.0 },
            { label = "Executive Suite", coords = vector3(-75.22, -818.12, 51.54), heading = 0.0 }
        }
    }
}
