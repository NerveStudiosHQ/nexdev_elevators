import { useState, useEffect, useCallback } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, Crosshair, Lock, X } from 'lucide-react';
import {
  Avatar, Box, Chip, Divider, Fade, IconButton, LinearProgress, List, ListItemAvatar,
  ListItemButton, ListItemText, Paper, Stack, Tooltip, Typography, Zoom,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

import { useNuiEvent } from '@/utils/useNuiEvent';
import { fetchNui } from '@/utils/fetchNui';
import { t } from '@/utils/locale';
import { FONT, SURFACE } from '@/theme';

interface ElevatorFloor { id: number; label: string; locked: boolean; current: boolean }
interface ElevatorData { id: string; name: string; currentFloor: number; floors: ElevatorFloor[]; accent?: string; locale?: unknown }

export default function ElevatorPanel() {
  const theme = useTheme();
  const accent = theme.palette.primary.main;

  const [visible, setVisible] = useState(false);
  const [data, setData] = useState<ElevatorData | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [moving, setMoving] = useState(false);

  useNuiEvent<ElevatorData>('openElevator', (d) => {
    setData(d); setSelected(null); setMoving(false); setVisible(true);
  });
  useNuiEvent('closeElevator', () => setVisible(false));

  const close = useCallback(() => { if (moving) return; setVisible(false); fetchNui('closeElevator'); }, [moving]);
  const pick = useCallback((f: ElevatorFloor) => {
    if (moving || f.locked || f.current || !data) return;
    setSelected(f.id); setMoving(true);
    setTimeout(() => fetchNui('selectFloor', { elevatorId: data.id, floorId: f.id }), 900);
    setTimeout(() => { setMoving(false); setVisible(false); }, 1800);
  }, [moving, data]);

  useEffect(() => {
    if (!visible) return;
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); close(); } };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [visible, close]);

  if (!data) return null;
  const floors = data.floors;
  const total = floors.length;
  const curIdx = floors.findIndex((f) => f.current);
  const tgtIdx = selected !== null ? floors.findIndex((f) => f.id === selected) : curIdx;
  const carTopPct = total > 1 ? (1 - tgtIdx / (total - 1)) * 100 : 50;
  const goingUp = tgtIdx > curIdx;

  return (
    <Fade in={visible} timeout={{ enter: 160, exit: 140 }} unmountOnExit>
      <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Box sx={{ position: 'absolute', inset: 0, bgcolor: alpha('#000', 0.62) }} />

        {/* ═══ PANEL ═══ */}
        <Zoom in={visible && !moving} timeout={{ enter: 200, exit: 220 }}>
          <Paper
            elevation={24}
            sx={{
              position: 'relative', display: 'flex', width: 512, maxWidth: '100%',
              overflow: 'hidden', borderRadius: '10px', border: `1px solid ${SURFACE.line}`,
              boxShadow: `0 32px 90px rgba(0,0,0,.75), 0 0 0 1px ${alpha(accent, 0.06)}`,
            }}
          >
            {/* ── Shaft ── */}
            <Box
              sx={{
                width: 78, flexShrink: 0, bgcolor: SURFACE.chrome, borderRight: `1px solid ${SURFACE.line}`,
                display: 'flex', flexDirection: 'column', alignItems: 'center', py: 2.5,
              }}
            >
              <Box
                sx={{
                  position: 'relative', flex: 1, width: 26, borderRadius: 99,
                  bgcolor: SURFACE.well, border: `1px solid ${SURFACE.line}`,
                  boxShadow: 'inset 0 2px 10px rgba(0,0,0,.6)',
                }}
              >
                {floors.map((_, i) => {
                  const active = i === tgtIdx;
                  const size = active ? 8 : 5;
                  return (
                    <Box
                      key={i}
                      sx={{
                        position: 'absolute', left: '50%', borderRadius: '50%',
                        transition: 'all .45s cubic-bezier(.22,1,.36,1)',
                        top: `${total > 1 ? (1 - i / (total - 1)) * 100 : 50}%`,
                        width: size, height: size, mt: `${-size / 2}px`, ml: `${-size / 2}px`,
                        bgcolor: active ? accent : i === curIdx ? alpha(accent, 0.45) : SURFACE.border,
                        boxShadow: active ? `0 0 10px ${alpha(accent, 0.7)}` : 'none',
                      }}
                    />
                  );
                })}

                {/* car */}
                <Box
                  sx={{
                    position: 'absolute', left: '50%', ml: '-9px', mt: '-13px',
                    top: `${carTopPct}%`, transition: 'top .8s cubic-bezier(.22,1,.36,1)',
                  }}
                >
                  <Box
                    sx={{
                      width: 18, height: 26, borderRadius: '4px', display: 'flex',
                      alignItems: 'center', justifyContent: 'center', gap: '3px',
                      background: `linear-gradient(150deg, ${theme.palette.primary.light} 0%, ${accent} 55%, ${theme.palette.primary.dark} 100%)`,
                      boxShadow: `inset 0 1px 0 ${alpha('#fff', 0.4)}, 0 4px 16px ${alpha(accent, 0.45)}`,
                    }}
                  >
                    <Box sx={{ width: '1px', height: 11, borderRadius: 1, bgcolor: alpha('#000', 0.35) }} />
                    <Box sx={{ width: '1px', height: 11, borderRadius: 1, bgcolor: alpha('#000', 0.35) }} />
                  </Box>
                </Box>
              </Box>

              <Box sx={{ height: 20, mt: 1.5, display: 'flex', alignItems: 'center' }}>
                <Fade in={moving && selected !== null}>
                  <Box sx={{ color: accent, display: 'flex' }}>
                    {goingUp ? <ArrowUp size={15} strokeWidth={1.75} /> : <ArrowDown size={15} strokeWidth={1.75} />}
                  </Box>
                </Fade>
              </Box>
            </Box>

            {/* ── Right column ── */}
            <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              {/* header */}
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', height: 68, px: 2, bgcolor: SURFACE.chrome, borderBottom: `1px solid ${SURFACE.line}`, flexShrink: 0 }}>
                <Avatar
                  variant="rounded"
                  sx={{
                    width: 38, height: 38, border: 'none', color: theme.palette.primary.contrastText,
                    background: `linear-gradient(140deg, ${theme.palette.primary.light}, ${accent})`,
                    boxShadow: `0 4px 16px ${alpha(accent, 0.35)}`,
                  }}
                >
                  <ArrowUpDown size={21} strokeWidth={1.75} />
                </Avatar>

                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="h6" noWrap sx={{ lineHeight: 1.25 }}>{data.name}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                    {total} {total === 1 ? t('elevator.floor_singular') : t('elevator.floor_plural')}
                  </Typography>
                </Box>

                <Tooltip title={t('elevator.close')}>
                  <IconButton size="small" onClick={close} aria-label={t('elevator.close')}><X size={19} strokeWidth={1.75} /></IconButton>
                </Tooltip>
              </Stack>

              {/* status */}
              <Box sx={{ px: 2, pt: 1.75, pb: 0.5, flexShrink: 0 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', px: 1.5, py: 1, borderRadius: '5px', bgcolor: SURFACE.well, border: `1px solid ${SURFACE.line}` }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
                    <Box component={Crosshair} size={13} strokeWidth={1.75} sx={{ color: moving ? accent : 'text.secondary' }} />
                    <Typography variant="overline" color="text.secondary" noWrap>
                      {moving ? t('elevator.in_transit') : t('elevator.current_floor')}
                    </Typography>
                  </Stack>
                  <Typography variant="subtitle2" noWrap sx={{ color: accent }}>
                    {floors[curIdx]?.label ?? '—'}
                  </Typography>
                </Stack>
                <Fade in={moving}>
                  <LinearProgress sx={{ mt: 1, opacity: moving ? 1 : 0 }} />
                </Fade>
              </Box>

              {/* floors */}
              <List sx={{ flex: 1, overflowY: 'auto', maxHeight: 404, px: 1.5, pt: 1, pb: 2 }} dense>
                {floors.map((floor, i) => {
                  const cur = floor.current;
                  const sel = selected === floor.id;
                  const off = floor.locked || cur || moving;

                  return (
                    <ListItemButton
                      key={floor.id}
                      disabled={off}
                      selected={cur || sel}
                      onClick={() => pick(floor)}
                      sx={{
                        mb: 0.75, py: 1, px: 1.25, bgcolor: SURFACE.card, borderColor: SURFACE.border,
                        // The current floor is disabled so it can't be picked, but it is the
                        // highlighted row — only a locked floor should read as dimmed.
                        '&.Mui-disabled': { opacity: floor.locked ? 0.42 : 1 },
                      }}
                    >
                      <ListItemAvatar sx={{ minWidth: 46 }}>
                        <Avatar
                          variant="rounded"
                          sx={{
                            width: 36, height: 36,
                            ...(cur || sel
                              ? {
                                  border: 'none', color: theme.palette.primary.contrastText,
                                  background: `linear-gradient(140deg, ${theme.palette.primary.light}, ${accent})`,
                                  boxShadow: `0 3px 12px ${alpha(accent, 0.3)}`,
                                }
                              : { bgcolor: SURFACE.well }),
                          }}
                        >
                          {i + 1}
                        </Avatar>
                      </ListItemAvatar>

                      <ListItemText
                        primary={floor.label}
                        secondary={cur ? t('elevator.you_are_here') : floor.locked ? t('elevator.restricted') : t('elevator.available')}
                        slotProps={{ primary: { noWrap: true, sx: cur || sel ? { color: accent } : undefined } }}
                      />

                      <Box sx={{ display: 'flex', alignItems: 'center', pl: 1 }}>
                        {floor.locked ? (
                          <Box component={Lock} size={14} strokeWidth={1.75} sx={{ color: 'text.disabled' }} />
                        ) : cur ? (
                          <Chip label={t('elevator.here')} size="small" color="primary" />
                        ) : sel ? (
                          <Box component={ArrowUpDown} size={15} strokeWidth={1.75} sx={{ color: accent }} />
                        ) : (
                          <Box component={ChevronRight} size={16} strokeWidth={1.75} sx={{ color: 'text.disabled' }} />
                        )}
                      </Box>
                    </ListItemButton>
                  );
                })}
              </List>
            </Box>
          </Paper>
        </Zoom>

        {/* ═══ TRANSIT ═══ */}
        <Fade in={moving} style={{ transitionDelay: moving ? '260ms' : '0ms' }}>
          <Box
            sx={{
              position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', pointerEvents: 'none',
              background: 'radial-gradient(ellipse 62% 52% at 50% 50%, rgba(0,0,0,.2) 0%, rgba(0,0,0,.55) 55%, rgba(0,0,0,.82) 100%)',
            }}
          >
            <Box
              sx={{
                width: 58, height: 58, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: theme.palette.primary.contrastText,
                background: `linear-gradient(140deg, ${theme.palette.primary.light}, ${accent})`,
                boxShadow: `0 10px 34px ${alpha(accent, 0.5)}`,
              }}
            >
              <ArrowUpDown size={28} strokeWidth={1.75} />
            </Box>

            <Typography variant="h5" sx={{ mt: 2.5, textShadow: '0 2px 14px rgba(0,0,0,.85)' }}>
              {t('elevator.moving_to', floors.find((f) => f.id === selected)?.label ?? '')}
            </Typography>

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 1.25 }}>
              {goingUp ? <Box component={ArrowUp} size={13} strokeWidth={1.75} sx={{ color: accent }} /> : <Box component={ArrowDown} size={13} strokeWidth={1.75} sx={{ color: accent }} />}
              <Typography variant="overline" color="text.secondary" sx={{ fontFamily: FONT }}>
                {floors[curIdx]?.label ?? ''}
              </Typography>
            </Stack>

            <Box sx={{ width: 190, mt: 2.5 }}><LinearProgress /></Box>
            <Divider flexItem sx={{ visibility: 'hidden' }} />
          </Box>
        </Fade>
      </Box>
    </Fade>
  );
}
