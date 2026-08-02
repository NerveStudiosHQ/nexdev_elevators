import { useState } from 'react';
import { ArrowUpDown, Crosshair } from 'lucide-react';
import { Box, Divider, Fade, Paper, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

import { useNuiEvent } from '@/utils/useNuiEvent';
import { FONT, SURFACE } from '@/theme';

// Built-in replacement for ox_lib's textUI: owned by this resource's NUI, so
// no other resource can hide it or race it. Shown/hidden by the Lua client
// via `showTextUI` / `hideTextUI` messages (see Bridge.ShowTextUI).

interface TextUIData {
  text?: string;
  icon?: string;
  // Placement, straight from Config.TextUI — sent with every show message.
  position?: string;
  offsetX?: number;
  offsetY?: number;
}

// Icon names arrive from Config.Icons.
const ICONS: Record<string, React.ReactNode> = {
  'elevator': <ArrowUpDown size={17} strokeWidth={1.75} />,
  'location-crosshairs': <Crosshair size={17} strokeWidth={1.75} />,
};

// Config.TextUI.position → alignment on a full-screen layer. `from` is the edge
// the prompt slides in from, so top-anchored prompts drop down instead of up.
const ANCHORS = {
  'top-left':      { align: 'flex-start', justify: 'flex-start',  from: 'top' },
  'top-center':    { align: 'flex-start', justify: 'center',      from: 'top' },
  'top-right':     { align: 'flex-start', justify: 'flex-end',    from: 'top' },
  'center-left':   { align: 'center',     justify: 'flex-start',  from: 'bottom' },
  'center':        { align: 'center',     justify: 'center',      from: 'bottom' },
  'center-right':  { align: 'center',     justify: 'flex-end',    from: 'bottom' },
  'bottom-left':   { align: 'flex-end',   justify: 'flex-start',  from: 'bottom' },
  'bottom-center': { align: 'flex-end',   justify: 'center',      from: 'bottom' },
  'bottom-right':  { align: 'flex-end',   justify: 'flex-end',    from: 'bottom' },
} as const;

// Forgiving config: 'bottom', 'left_center' and 'right-bottom' all land on a
// real anchor instead of silently snapping back to the default.
const ALIASES: Record<string, keyof typeof ANCHORS> = {
  'top': 'top-center',
  'bottom': 'bottom-center',
  'left': 'center-left',
  'right': 'center-right',
  'middle': 'center',
  'center-center': 'center',
  'center-top': 'top-center',
  'center-bottom': 'bottom-center',
  'left-top': 'top-left',
  'left-center': 'center-left',
  'left-bottom': 'bottom-left',
  'right-top': 'top-right',
  'right-center': 'center-right',
  'right-bottom': 'bottom-right',
};

function resolveAnchor(position?: string) {
  const key = String(position ?? '').trim().toLowerCase().replace(/[\s_]+/g, '-');
  return ANCHORS[ALIASES[key] ?? (key as keyof typeof ANCHORS)] ?? ANCHORS['bottom-center'];
}

type Segment = { key?: string; label: string };

// Locale prompts encode keys inline: "[E] - Confirm  |  [Backspace] - Cancel".
// Split into segments and render each [KEY] as a key-cap chip.
function parse(text: string): Segment[] {
  return text
    .split('|')
    .map((part): Segment => {
      const m = part.trim().match(/^\[(.+?)\]\s*-?\s*(.*)$/);
      return m ? { key: m[1], label: m[2] } : { label: part.trim() };
    })
    .filter((s) => s.key || s.label);
}

export default function TextUI() {
  const theme = useTheme();
  const accent = theme.palette.primary.main;

  const [data, setData] = useState<TextUIData | null>(null);
  const [visible, setVisible] = useState(false);

  // Visibility is tracked separately from the payload, and the payload is
  // deliberately KEPT on hide. Clearing it would reset the anchor to the
  // default on the very frame the exit transition starts, so a prompt
  // configured anywhere but bottom-center would jump there to fade out.
  useNuiEvent<TextUIData>('showTextUI', (d) => {
    if (!d?.text) return setVisible(false);
    setData(d);
    setVisible(true);
  });
  useNuiEvent('hideTextUI', () => setVisible(false));

  const segments = data?.text ? parse(data.text) : [];
  const icon = data?.icon ? ICONS[data.icon] : null;

  const anchor = resolveAnchor(data?.position);
  const offsetX = Number(data?.offsetX) || 0;
  const offsetY = Number(data?.offsetY) || 0;
  const slide = anchor.from === 'top' ? -8 : 8;

  return (
    <Box
      sx={{
        position: 'absolute', inset: 0, zIndex: 40, display: 'flex', pointerEvents: 'none',
        px: 5, py: 8, alignItems: anchor.align, justifyContent: anchor.justify,
      }}
    >
      <Fade in={visible && segments.length > 0} timeout={{ enter: 170, exit: 140 }}>
        <Paper
          elevation={16}
          sx={{
            // Config offsets ride as a static transform the fade animates around.
            transform: `translate(${offsetX}px, ${offsetY + (visible ? 0 : slide)}px)`,
            transition: 'transform .17s ease-out',
            display: 'flex', alignItems: 'center', gap: 1.25,
            height: 46, px: 1.5, borderRadius: '8px',
            bgcolor: alpha(SURFACE.paper, 0.96),
            border: `1px solid ${SURFACE.border}`,
            boxShadow: `0 14px 44px rgba(0,0,0,.6), 0 0 24px ${alpha(accent, 0.16)}`,
          }}
        >
          {icon && <Box sx={{ display: 'flex', color: accent, ml: 0.25 }}>{icon}</Box>}

          {segments.map((s, i) => (
            <Stack key={i} direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              {i > 0 && <Divider orientation="vertical" flexItem sx={{ my: 1.25 }} />}
              {s.key && (
                <Box
                  sx={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    minWidth: 30, height: 28, px: 1, borderRadius: '4px',
                    fontFamily: FONT, fontSize: '0.76rem',
                    color: theme.palette.primary.contrastText,
                    background: `linear-gradient(140deg, ${theme.palette.primary.light}, ${accent})`,
                    boxShadow: `inset 0 1px 0 ${alpha('#fff', 0.35)}, 0 2px 10px ${alpha(accent, 0.4)}`,
                  }}
                >
                  {s.key}
                </Box>
              )}
              {s.label && (
                <Typography variant="body1" noWrap sx={{ pr: 0.5 }}>{s.label}</Typography>
              )}
            </Stack>
          ))}
        </Paper>
      </Fade>
    </Box>
  );
}
