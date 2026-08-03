import { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, ArrowUpDown, Crosshair, Lock, LockOpen, Navigation, Plus, X } from 'lucide-react';
import {
  Alert, AppBar, Avatar, Box, Button, Chip, Dialog, DialogActions, DialogContent,
  DialogContentText, DialogTitle, Divider, Fade, IconButton, List, ListItemAvatar,
  ListItemButton, ListItemText, Paper, Snackbar, Stack, TextField, Toolbar, Tooltip, Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

import { useNuiEvent } from '@/utils/useNuiEvent';
import { fetchNui } from '@/utils/fetchNui';
import { t } from '@/utils/locale';
import { SURFACE } from '@/theme';

interface Coords { x: number; y: number; z: number }
interface JobReq { name: string; minGrade: number }
interface FloorData { label: string; coords: Coords; heading: number; jobRequired?: JobReq | null }
interface ElevatorData { name: string; jobRequired?: JobReq | null; floors: FloorData[] }
type AdminPayload = ElevatorData[] | { elevators: ElevatorData[]; accent?: string; locale?: unknown };
type Mode = 'view' | 'edit' | 'create';

const parsePayload = (d: AdminPayload): ElevatorData[] =>
  Array.isArray(d) ? d : d?.elevators ?? [];

const fmt = (c: Coords, h: number) =>
  `${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)} · ${h.toFixed(0)}°`;

export default function AdminPanel() {
  const theme = useTheme();
  const accent = theme.palette.primary.main;

  const [visible, setVisible] = useState(false);
  const [elevators, setElevators] = useState<ElevatorData[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>('view');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const pendingSelect = useRef<'last' | null>(null);

  // form state (edit / create)
  const [formName, setFormName] = useState('');
  const [formJob, setFormJob] = useState('');
  const [formGrade, setFormGrade] = useState('0');
  const [formFloors, setFormFloors] = useState<FloorData[]>([]);

  useNuiEvent<AdminPayload>('openAdmin', (d) => {
    const list = parsePayload(d);
    setElevators(list);
    if (!grabbing) { setMode('view'); setSelected(list.length ? 0 : null); reset(); }
    setGrabbing(false); setVisible(true);
  });
  useNuiEvent('closeAdmin', () => { setVisible(false); setGrabbing(false); });
  useNuiEvent<{ success: boolean; message: string }>('adminResponse', (d) => {
    setToast({ msg: d.message, ok: d.success });
    setTimeout(() => setToast(null), 3000);
  });
  useNuiEvent<AdminPayload>('adminSyncElevators', (d) => {
    const list = parsePayload(d);
    setElevators(list);
    if (pendingSelect.current === 'last') {
      pendingSelect.current = null;
      setSelected(list.length ? list.length - 1 : null);
      setMode('view');
      return;
    }
    setSelected((prev) => (!list.length ? null : prev == null ? 0 : Math.min(prev, list.length - 1)));
  });
  useNuiEvent<Coords & { heading: number }>('adminCoordsResult', (d) => {
    setFormFloors((p) => [...p, {
      label: t('admin.new_floor_name', p.length + 1),
      coords: { x: d.x, y: d.y, z: d.z }, heading: d.heading, jobRequired: null,
    }]);
  });

  const close = useCallback(() => {
    setVisible(false); setConfirmDel(false); setGrabbing(false); fetchNui('closeAdmin');
  }, []);

  useEffect(() => {
    if (!visible) return;
    const fn = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (confirmDel) { setConfirmDel(false); return; }
      if (mode !== 'view') { setMode('view'); reset(); } else close();
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [visible, mode, confirmDel, close]);

  function reset() { setFormName(''); setFormJob(''); setFormGrade('0'); setFormFloors([]); setConfirmDel(false); }
  function startCreate() { reset(); setMode('create'); }
  function startEdit() {
    if (selected == null) return;
    const e = elevators[selected];
    if (!e) return;
    setFormName(e.name);
    setFormJob(e.jobRequired?.name || '');
    setFormGrade(String(e.jobRequired?.minGrade ?? 0));
    setFormFloors(e.floors.map((f) => ({ ...f, coords: { ...f.coords } })));
    setConfirmDel(false);
    setMode('edit');
  }
  function save() {
    if (!formName.trim() || formFloors.length < 1) return;
    const p = {
      name: formName.trim(),
      jobRequired: formJob.trim() ? { name: formJob.trim(), minGrade: parseInt(formGrade) || 0 } : null,
      floors: formFloors,
    };
    if (mode === 'create') { pendingSelect.current = 'last'; fetchNui('adminCreateElevator', p); }
    else if (selected != null) fetchNui('adminUpdateElevator', { id: selected + 1, data: p });
    setMode('view'); reset();
  }
  function del() {
    if (selected == null) return;
    fetchNui('adminDeleteElevator', { id: selected + 1 });
    setSelected(null); setConfirmDel(false); setMode('view');
  }
  function grab() { setGrabbing(true); setVisible(false); fetchNui('adminStartGrab'); }
  function updFloor(i: number, u: Partial<FloorData>) {
    setFormFloors((p) => p.map((f, j) => (j === i ? { ...f, ...u } : f)));
  }
  function tp(c: Coords, h: number) { fetchNui('adminTeleport', { x: c.x, y: c.y, z: c.z, heading: h }); }

  const el = selected != null ? elevators[selected] : null;
  const canSave = !!formName.trim() && formFloors.length >= 1;
  const contentKey = mode !== 'view' ? `form-${mode}` : el ? `view-${selected}` : 'empty';

  return (
    <Fade in={visible} timeout={{ enter: 160, exit: 140 }} unmountOnExit>
      <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Box sx={{ position: 'absolute', inset: 0, bgcolor: alpha('#000', 0.62) }} />

        <Paper
          elevation={24}
          sx={{
            position: 'relative', width: 940, height: 606, maxWidth: '100%',
            display: 'flex', flexDirection: 'column', overflow: 'hidden',
            borderRadius: '10px', border: `1px solid ${SURFACE.line}`,
            boxShadow: `0 34px 96px rgba(0,0,0,.75), 0 0 0 1px ${alpha(accent, 0.06)}`,
          }}
        >
          {/* ═══ HEADER ═══ */}
          <AppBar position="static">
            <Toolbar sx={{ gap: 1.75, minHeight: 68, '@media (min-width:600px)': { minHeight: 68 } }}>
              <Avatar
                variant="rounded"
                sx={{
                  width: 36, height: 36, border: 'none', color: theme.palette.primary.contrastText,
                  background: `linear-gradient(140deg, ${theme.palette.primary.light}, ${accent})`,
                  boxShadow: `0 4px 16px ${alpha(accent, 0.35)}`,
                }}
              >
                <ArrowUpDown size={20} strokeWidth={1.75} />
              </Avatar>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="h6" noWrap sx={{ lineHeight: 1.25 }}>{t('admin.title')}</Typography>
                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mt: 0.25 }}>
                  {t('admin.subtitle')}
                </Typography>
              </Box>
              <Tooltip title={t('admin.close')}>
                <IconButton size="small" onClick={close} aria-label={t('admin.close')}><X size={19} strokeWidth={1.75} /></IconButton>
              </Tooltip>
            </Toolbar>
          </AppBar>

          <Box sx={{ display: 'flex', flex: 1, minHeight: 0 }}>
            {/* ═══ SIDEBAR ═══ */}
            <Box
              sx={{
                width: 274, flexShrink: 0, display: 'flex', flexDirection: 'column',
                bgcolor: SURFACE.chrome, borderRight: `1px solid ${SURFACE.line}`,
              }}
            >
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', px: 2, pt: 2.5, pb: 1.25 }}>
                <Typography variant="overline" color="text.secondary">{t('admin.elevators')}</Typography>
                <Chip label={elevators.length} size="small" variant="outlined" />
              </Stack>

              <List sx={{ flex: 1, overflowY: 'auto', px: 1.25, pb: 1, minHeight: 0 }} dense>
                {elevators.length === 0 && (
                  <Stack spacing={0.5} sx={{ alignItems: 'center', py: 5, px: 2, textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">{t('admin.empty_list')}</Typography>
                    <Typography variant="caption" color="text.disabled">{t('admin.empty_list_hint')}</Typography>
                  </Stack>
                )}

                {elevators.map((e, i) => {
                  const active = i === selected && mode !== 'create';
                  return (
                    <ListItemButton
                      key={i}
                      selected={active}
                      onClick={() => { setSelected(i); setMode('view'); setConfirmDel(false); }}
                      sx={{ mb: 0.75, py: 0.9, px: 1.15, ...(active ? {} : { bgcolor: SURFACE.paper, borderColor: SURFACE.line }) }}
                    >
                      <ListItemAvatar sx={{ minWidth: 44 }}>
                        <Avatar
                          variant="rounded"
                          sx={{
                            width: 34, height: 34,
                            ...(active
                              ? {
                                  border: 'none', color: theme.palette.primary.contrastText,
                                  background: `linear-gradient(140deg, ${theme.palette.primary.light}, ${accent})`,
                                }
                              : { bgcolor: SURFACE.card }),
                          }}
                        >
                          {String(i + 1).padStart(2, '0')}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={e.name}
                        secondary={`${e.floors.length} ${e.floors.length === 1 ? t('admin.floor_singular') : t('admin.floor_plural')}${e.jobRequired ? ` · ${e.jobRequired.name}` : ''}`}
                        slotProps={{
                          primary: { noWrap: true, sx: active ? { color: accent } : undefined },
                          secondary: { noWrap: true },
                        }}
                      />
                    </ListItemButton>
                  );
                })}
              </List>

              <Box sx={{ height: 68, flexShrink: 0, display: 'flex', alignItems: 'center', px: 1.5, borderTop: `1px solid ${SURFACE.line}` }}>
                <Button fullWidth variant="contained" startIcon={<Plus size={15} strokeWidth={1.75} />} onClick={startCreate}>
                  {t('admin.new_elevator')}
                </Button>
              </Box>
            </Box>

            {/* ═══ CONTENT ═══ */}
            <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              <Fade in key={contentKey} timeout={220}>
                <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
                  {mode !== 'view' ? (
                    /* ───── FORM ───── */
                    <>
                      <Box sx={{ flex: 1, overflowY: 'auto', px: 3, py: 2.5, minHeight: 0 }}>
                        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2.5 }}>
                          <Tooltip title={t('admin.back')}>
                            <IconButton
                              size="small"
                              onClick={() => { setMode('view'); reset(); }}
                              aria-label={t('admin.back')}
                              sx={{ bgcolor: SURFACE.card, border: `1px solid ${SURFACE.border}` }}
                            >
                              <ArrowLeft size={17} strokeWidth={1.75} />
                            </IconButton>
                          </Tooltip>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="h5" noWrap>
                              {mode === 'create' ? t('admin.create_title') : t('admin.edit_title')}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                              {mode === 'create' ? t('admin.create_subtitle') : t('admin.editing', formName || '…')}
                            </Typography>
                          </Box>
                        </Stack>

                        <Stack spacing={2}>
                          <TextField
                            fullWidth size="small" label={t('admin.name_label')} placeholder={t('admin.name_placeholder')}
                            value={formName} onChange={(e) => setFormName(e.target.value)}
                            error={formFloors.length > 0 && !formName.trim()}
                            helperText={formFloors.length > 0 && !formName.trim() ? t('admin.name_required') : ' '}
                          />

                          <Stack direction="row" spacing={2}>
                            <TextField
                              fullWidth size="small" label={t('admin.job_label')} placeholder={t('admin.job_placeholder')}
                              helperText={t('admin.job_optional')}
                              value={formJob} onChange={(e) => setFormJob(e.target.value)}
                            />
                            <TextField
                              size="small" type="number" label={t('admin.min_grade')} sx={{ width: 130 }}
                              helperText=" " value={formGrade} onChange={(e) => setFormGrade(e.target.value)}
                              slotProps={{ htmlInput: { min: 0 } }}
                            />
                          </Stack>

                          <Divider />

                          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                            <Typography variant="overline" color="text.secondary">
                              {t('admin.floors_label')} · {formFloors.length}
                            </Typography>
                            <Button size="small" variant="outlined" startIcon={<Crosshair size={15} strokeWidth={1.75} />} onClick={grab}>
                              {t('admin.add_position')}
                            </Button>
                          </Stack>

                          {formFloors.length === 0 ? (
                            <Paper
                              variant="outlined"
                              sx={{ py: 5, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, bgcolor: SURFACE.raised, borderStyle: 'dashed' }}
                            >
                              <Avatar variant="rounded" sx={{ width: 42, height: 42, bgcolor: SURFACE.card }}>
                                <Crosshair size={20} strokeWidth={1.75} />
                              </Avatar>
                              <Typography variant="subtitle2">{t('admin.no_floors')}</Typography>
                              <Typography variant="caption" color="text.secondary">{t('admin.no_floors_hint')}</Typography>
                            </Paper>
                          ) : (
                            <Stack spacing={1.25}>
                              {formFloors.map((fl, i) => (
                                <Paper key={i} variant="outlined" sx={{ p: 1.75, bgcolor: SURFACE.raised, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)' }}>
                                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                                    <Avatar variant="rounded" sx={{ width: 40, height: 40, bgcolor: SURFACE.card }}>{i + 1}</Avatar>
                                    <TextField
                                      fullWidth size="small" placeholder={t('admin.floor_name_placeholder')}
                                      value={fl.label} onChange={(e) => updFloor(i, { label: e.target.value })}
                                    />
                                    <Tooltip title={t('admin.teleport_here')}>
                                      <IconButton onClick={() => tp(fl.coords, fl.heading)} aria-label={t('admin.teleport_here')} sx={{ width: 40, height: 40, flexShrink: 0, border: `1px solid ${SURFACE.border}` }}>
                                        <Navigation size={16} strokeWidth={1.75} />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title={t('admin.remove_floor')}>
                                      <IconButton
                                        aria-label={t('admin.remove_floor')} sx={{ width: 40, height: 40, flexShrink: 0, border: `1px solid ${SURFACE.border}`, '&:hover': { color: 'error.main' } }}
                                        onClick={() => setFormFloors((p) => p.filter((_, j) => j !== i))}
                                      >
                                        <X size={16} strokeWidth={1.75} />
                                      </IconButton>
                                    </Tooltip>
                                  </Stack>

                                  <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mt: 1.25, ml: 0.5 }}>
                                    <Box sx={{ width: 14, height: 17, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'text.disabled' }}>
                                      <Navigation size={12} strokeWidth={1.75} />
                                    </Box>
                                    <Typography variant="caption" color="text.secondary">{fmt(fl.coords, fl.heading)}</Typography>
                                  </Stack>

                                  <Stack direction="row" spacing={1.25} sx={{ mt: 1.25 }}>
                                    <TextField
                                      fullWidth size="small" placeholder={t('admin.floor_job_placeholder')}
                                      value={fl.jobRequired?.name || ''}
                                      onChange={(e) => {
                                        const v = e.target.value.trim();
                                        updFloor(i, { jobRequired: v ? { name: v, minGrade: fl.jobRequired?.minGrade ?? 0 } : null });
                                      }}
                                    />
                                    <TextField
                                      size="small" type="number" placeholder={t('admin.grade_placeholder')} sx={{ width: 96 }}
                                      value={fl.jobRequired?.minGrade ?? ''}
                                      onChange={(e) => {
                                        if (!fl.jobRequired?.name) return;
                                        updFloor(i, { jobRequired: { name: fl.jobRequired.name, minGrade: parseInt(e.target.value) || 0 } });
                                      }}
                                    />
                                  </Stack>
                                </Paper>
                              ))}
                            </Stack>
                          )}
                        </Stack>
                      </Box>

                      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between', height: 68, px: 3, bgcolor: SURFACE.chrome, borderTop: `1px solid ${SURFACE.line}`, flexShrink: 0 }}>
                        <Button onClick={() => { setMode('view'); reset(); }}>{t('admin.cancel')}</Button>
                        <Button variant="contained" disabled={!canSave} onClick={save}>
                          {mode === 'create' ? t('admin.create_title') : t('admin.save_changes')}
                        </Button>
                      </Stack>
                    </>
                  ) : el ? (
                    /* ───── VIEW ───── */
                    <>
                      <Box sx={{ flex: 1, overflowY: 'auto', px: 3, py: 2.5, minHeight: 0 }}>
                        <Typography variant="h5" noWrap>{el.name}</Typography>
                        <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                          <Chip
                            size="small" variant="outlined"
                            label={`${el.floors.length} ${el.floors.length === 1 ? t('admin.floor_singular') : t('admin.floor_plural')}`}
                          />
                          {el.jobRequired ? (
                            <Chip size="small" variant="outlined" icon={<Lock size={15} strokeWidth={1.75} />}
                              label={`${el.jobRequired.name} · ${t('admin.grade_plus', el.jobRequired.minGrade)}`} />
                          ) : (
                            <Chip size="small" variant="outlined" icon={<LockOpen size={15} strokeWidth={1.75} />} label={t('admin.public_access')} />
                          )}
                        </Stack>

                        <Stack direction="row" spacing={1.5} sx={{ mt: 2.5 }}>
                          <Stat label={t('admin.stat_floors')} value={el.floors.length} />
                          <Stat label={t('admin.stat_restricted')} value={el.floors.filter((f) => !!f.jobRequired).length} />
                          <Stat label={t('admin.stat_access')} value={el.jobRequired ? el.jobRequired.name : t('admin.public')} />
                        </Stack>

                        <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mt: 3, mb: 1 }}>
                          {t('admin.floors_destinations')}
                        </Typography>

                        <Stack spacing={1}>
                          {el.floors.map((f, i) => (
                            <Paper key={i} variant="outlined" sx={{ px: 2, py: 1.5, bgcolor: SURFACE.raised, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)' }}>
                              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                                <Avatar variant="rounded" sx={{ width: 40, height: 40, bgcolor: SURFACE.card }}>{i + 1}</Avatar>
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                    <Typography variant="subtitle2" noWrap>{f.label}</Typography>
                                    {f.jobRequired && (
                                      <Chip size="small" variant="outlined" icon={<Lock size={15} strokeWidth={1.75} />} label={f.jobRequired.name} />
                                    )}
                                  </Stack>
                                  <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mt: 0.25 }}>
                                    <Box sx={{ width: 14, height: 17, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'text.disabled' }}>
                                      <Navigation size={12} strokeWidth={1.75} />
                                    </Box>
                                    <Typography variant="caption" color="text.secondary">{fmt(f.coords, f.heading)}</Typography>
                                  </Stack>
                                </Box>
                                <Tooltip title={t('admin.teleport_to_floor')}>
                                  <Button size="small" variant="outlined" startIcon={<Navigation size={15} strokeWidth={1.75} />} onClick={() => tp(f.coords, f.heading)} aria-label={t('admin.teleport_to_floor')}>
                                    {t('admin.teleport')}
                                  </Button>
                                </Tooltip>
                              </Stack>
                            </Paper>
                          ))}
                        </Stack>
                      </Box>

                      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between', height: 68, px: 3, bgcolor: SURFACE.chrome, borderTop: `1px solid ${SURFACE.line}`, flexShrink: 0 }}>
                        <Button color="error" onClick={() => setConfirmDel(true)}>
                          {t('admin.delete')}
                        </Button>
                        <Stack direction="row" spacing={1.25}>
                          <Tooltip title={t('admin.teleport_to_elevator')}>
                            <Button variant="outlined" startIcon={<Navigation size={15} strokeWidth={1.75} />} aria-label={t('admin.teleport_to_elevator')}
                              onClick={() => el.floors[0] && tp(el.floors[0].coords, el.floors[0].heading)}>
                              {t('admin.teleport')}
                            </Button>
                          </Tooltip>
                          <Button variant="contained" onClick={startEdit}>
                            {t('admin.edit')}
                          </Button>
                        </Stack>
                      </Stack>
                    </>
                  ) : (
                    /* ───── EMPTY ───── */
                    <Stack spacing={1} sx={{ alignItems: 'center', justifyContent: 'center', flex: 1, px: 4, textAlign: 'center' }}>
                      <Avatar variant="rounded" sx={{ width: 56, height: 56, bgcolor: SURFACE.card, mb: 1 }}>
                        <ArrowUpDown size={26} strokeWidth={1.75} />
                      </Avatar>
                      <Typography variant="h5">{t('admin.select_title')}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 320 }}>
                        {t('admin.select_hint_1')} {t('admin.select_hint_2')}
                      </Typography>
                    </Stack>
                  )}
                </Box>
              </Fade>
            </Box>
          </Box>
        </Paper>

        {/* delete confirmation */}
        <Dialog open={confirmDel} onClose={() => setConfirmDel(false)} maxWidth="xs" fullWidth>
          <DialogTitle>{t('admin.delete')}</DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ fontSize: '0.82rem' }}>
              {t('admin.delete_confirm', el?.name ?? '')}
            </DialogContentText>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setConfirmDel(false)}>{t('admin.cancel')}</Button>
            <Button variant="contained" color="error" onClick={del}>
              {t('admin.confirm')}
            </Button>
          </DialogActions>
        </Dialog>

        <Snackbar open={!!toast} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} sx={{ position: 'absolute' }}>
          <Alert severity={toast?.ok ? 'success' : 'error'} variant="standard" sx={{ boxShadow: '0 12px 34px rgba(0,0,0,.55)' }}>
            {toast?.msg}
          </Alert>
        </Snackbar>
      </Box>
    </Fade>
  );
}

/** Typographic stat tile — label over value, no icon. */
function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Paper variant="outlined" sx={{ flex: 1, minWidth: 0, px: 2, py: 1.5, bgcolor: SURFACE.raised, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)' }}>
      <Typography variant="overline" color="text.secondary" sx={{ display: 'block' }}>{label}</Typography>
      <Typography variant="h5" noWrap sx={{ textTransform: 'capitalize', mt: 0.25 }}>{value}</Typography>
    </Paper>
  );
}
