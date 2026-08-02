import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Box, Button, Collapse, Paper, Stack, Typography } from '@mui/material';

import { SURFACE } from '@/theme';

const ACCENT = '#6c82ff';

const MOCK_ELEVATOR = {
  id: '1',
  name: 'Los Santos Tower',
  currentFloor: 1,
  accent: ACCENT,
  floors: [
    { id: 1, label: 'Ground Floor', locked: false, current: true },
    { id: 2, label: 'Parking Garage', locked: false, current: false },
    { id: 3, label: 'Offices', locked: false, current: false },
    { id: 4, label: 'Executive Suite', locked: true, current: false },
    { id: 5, label: 'Rooftop', locked: false, current: false },
  ],
};

const MOCK_ADMIN_DATA = {
  accent: ACCENT,
  elevators: [
    {
      name: 'Los Santos Tower',
      jobRequired: null,
      floors: [
        { label: 'Ground Floor', coords: { x: -1091.6, y: -808.9, z: 19.27 }, heading: 220.0, jobRequired: null },
        { label: 'Rooftop', coords: { x: -1085.7, y: -816.9, z: 34.33 }, heading: 219.16, jobRequired: null },
      ],
    },
    {
      name: 'Maze Bank',
      jobRequired: { name: 'police', minGrade: 0 },
      floors: [
        { label: 'Lobby', coords: { x: -75.22, y: -818.12, z: 31.54 }, heading: 0.0, jobRequired: null },
        { label: 'Offices', coords: { x: -75.22, y: -818.12, z: 41.54 }, heading: 0.0, jobRequired: null },
        { label: 'Executive Suite', coords: { x: -75.22, y: -818.12, z: 51.54 }, heading: 0.0, jobRequired: { name: 'police', minGrade: 3 } },
      ],
    },
  ],
};

// Mirrors the anchors accepted by Config.TextUI.position — click through them
// to preview where a prompt lands before committing the value to config.lua.
const TEXTUI_POSITIONS = [
  'bottom-center', 'bottom-left', 'bottom-right',
  'center', 'center-left', 'center-right',
  'top-center', 'top-left', 'top-right',
];

export default function DevPanel() {
  const [open, setOpen] = useState(true);
  const [posIndex, setPosIndex] = useState(0);

  const fire = (action: string, data: unknown) =>
    window.dispatchEvent(new MessageEvent('message', { data: { action, data } }));

  // In-game the accent arrives from the `init` callback on load; the browser
  // preview has no NUI, so seed it here or everything previews stock white.
  // Deferred a tick: child effects run before the parent's, so firing during
  // mount would land before App has registered its `config` listener.
  useEffect(() => {
    const id = setTimeout(() => fire('config', { accent: ACCENT }), 0);
    return () => clearTimeout(id);
  }, []);

  return (
    <Paper
      elevation={12}
      sx={{
        position: 'absolute', bottom: 16, right: 16, zIndex: 999, width: 216,
        p: 1.25, borderRadius: '8px', border: `1px solid ${SURFACE.border}`, bgcolor: SURFACE.chrome,
      }}
    >
      <Box
        onClick={() => setOpen(!open)}
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', px: 0.5, py: 0.25 }}
      >
        <Typography variant="overline" color="text.secondary">Dev Tools</Typography>
        {open ? <ChevronDown size={17} strokeWidth={1.75} /> : <ChevronUp size={17} strokeWidth={1.75} />}
      </Box>

      <Collapse in={open}>
        <Stack spacing={0.75} sx={{ pt: 1 }}>
          <Button size="small" variant="contained" onClick={() => fire('openElevator', MOCK_ELEVATOR)}>
            Open Elevator
          </Button>
          <Button size="small" variant="contained" onClick={() => fire('openAdmin', MOCK_ADMIN_DATA)}>
            Open Admin Panel
          </Button>
          <Button
            size="small" variant="outlined"
            onClick={() => fire('adminCoordsResult', {
              x: -1091.0 + Math.random() * 20,
              y: -808.0 + Math.random() * 20,
              z: 19.0 + Math.random() * 30,
              heading: Math.random() * 360,
            })}
          >
            Simulate Grab Coords
          </Button>
          <Button
            size="small" variant="outlined"
            onClick={() => {
              fire('showTextUI', {
                text: '[E] - Confirm Floor Position  |  [Backspace] - Cancel',
                icon: 'location-crosshairs',
                position: TEXTUI_POSITIONS[posIndex],
              });
              setPosIndex((i) => (i + 1) % TEXTUI_POSITIONS.length);
            }}
          >
            TextUI · {TEXTUI_POSITIONS[posIndex]}
          </Button>
          <Button size="small" onClick={() => fire('hideTextUI', {})}>Hide TextUI</Button>
        </Stack>
      </Collapse>
    </Paper>
  );
}
