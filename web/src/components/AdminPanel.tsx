import { useState, useEffect, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNuiEvent } from '../utils/useNuiEvent';
import { fetchNui } from '../utils/fetchNui';
import { applyAccent } from '../utils/theme';
import { setLocale, t } from '../utils/locale';
import { spring, staggerContainer, fadeUp, scaleIn } from '../utils/motion';
import {
  FaGear, FaXmark, FaPlus, FaTrash, FaPenToSquare, FaFloppyDisk,
  FaLocationCrosshairs, FaLocationArrow, FaChevronLeft, FaChevronRight,
  FaElevator, FaBuilding, FaLock, FaTriangleExclamation, FaCircleCheck,
  FaLayerGroup, FaUnlock,
} from 'react-icons/fa6';

interface Coords { x: number; y: number; z: number }
interface JobReq { name: string; minGrade: number }
interface FloorData { label: string; coords: Coords; heading: number; jobRequired?: JobReq | null }
interface ElevatorData { name: string; jobRequired?: JobReq | null; floors: FloorData[] }
type AdminPayload = ElevatorData[] | { elevators: ElevatorData[]; accent?: string; locale?: unknown };
type Mode = 'view' | 'edit' | 'create';

const parsePayload = (d: AdminPayload): { elevators: ElevatorData[]; accent?: string; locale?: unknown } =>
  Array.isArray(d) ? { elevators: d } : { elevators: d?.elevators ?? [], accent: d?.accent, locale: d?.locale };

const fmt = (c: Coords, h: number) => `${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)} · ${h.toFixed(0)}°`;

export default function AdminPanel() {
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
    const { elevators: list, accent, locale } = parsePayload(d);
    applyAccent(accent);
    setLocale(locale);
    setElevators(list);
    if (!grabbing) { setMode('view'); setSelected(list.length ? 0 : null); reset(); }
    setGrabbing(false); setVisible(true);
  });
  useNuiEvent('closeAdmin', () => { setVisible(false); setGrabbing(false); });
  useNuiEvent<{ success: boolean; message: string }>('adminResponse', (d) => { setToast({ msg: d.message, ok: d.success }); setTimeout(() => setToast(null), 3000); });
  useNuiEvent<AdminPayload>('adminSyncElevators', (d) => {
    const list = parsePayload(d).elevators;
    setElevators(list);
    if (pendingSelect.current === 'last') { pendingSelect.current = null; setSelected(list.length ? list.length - 1 : null); setMode('view'); return; }
    setSelected(prev => !list.length ? null : prev == null ? 0 : Math.min(prev, list.length - 1));
  });
  useNuiEvent<Coords & { heading: number }>('adminCoordsResult', (d) => {
    setFormFloors(p => [...p, { label: t('admin.new_floor_name', p.length + 1), coords: { x: d.x, y: d.y, z: d.z }, heading: d.heading, jobRequired: null }]);
  });

  const close = useCallback(() => { setVisible(false); setConfirmDel(false); setGrabbing(false); fetchNui('closeAdmin'); }, []);

  useEffect(() => {
    if (!visible) return;
    const fn = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return; e.preventDefault();
      if (mode !== 'view') { setMode('view'); reset(); } else close();
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [visible, mode, close]);

  function reset() { setFormName(''); setFormJob(''); setFormGrade('0'); setFormFloors([]); setConfirmDel(false); }
  function startCreate() { reset(); setMode('create'); }
  function startEdit() {
    if (selected == null) return;
    const e = elevators[selected]; if (!e) return;
    setFormName(e.name); setFormJob(e.jobRequired?.name || ''); setFormGrade(String(e.jobRequired?.minGrade ?? 0));
    setFormFloors(e.floors.map(f => ({ ...f, coords: { ...f.coords } }))); setConfirmDel(false); setMode('edit');
  }
  function save() {
    if (!formName.trim() || formFloors.length < 1) return;
    const p = { name: formName.trim(), jobRequired: formJob.trim() ? { name: formJob.trim(), minGrade: parseInt(formGrade) || 0 } : null, floors: formFloors };
    if (mode === 'create') { pendingSelect.current = 'last'; fetchNui('adminCreateElevator', p); }
    else if (selected != null) fetchNui('adminUpdateElevator', { id: selected + 1, data: p });
    setMode('view'); reset();
  }
  function del() { if (selected == null) return; fetchNui('adminDeleteElevator', { id: selected + 1 }); setSelected(null); setConfirmDel(false); setMode('view'); }
  function grab() { setGrabbing(true); setVisible(false); fetchNui('adminStartGrab'); }
  function updFloor(i: number, u: Partial<FloorData>) { setFormFloors(p => p.map((f, j) => j === i ? { ...f, ...u } : f)); }
  function tp(c: Coords, h: number) { fetchNui('adminTeleport', { x: c.x, y: c.y, z: c.z, heading: h }); }

  const el = selected != null ? elevators[selected] : null;
  const canSave = !!formName.trim() && formFloors.length >= 1;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="admin-menu"
          className="absolute inset-0 flex items-center justify-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          <div className="absolute inset-0 bg-black/55" onMouseDown={(e) => e.target === e.currentTarget && close()} />

          <motion.div
            className="nex-glass nex-edge-light relative flex w-[min(1080px,93vw)] h-[min(660px,90vh)] rounded-[22px] overflow-hidden"
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8, transition: { duration: 0.18, ease: 'easeIn' } }}
            transition={{ type: 'spring', stiffness: 320, damping: 30, mass: 0.9 }}
          >
            {/* ═══ SIDEBAR ═══ */}
            <aside className="relative z-10 w-[300px] flex flex-col bg-black/35 border-r border-nex-border">
              <header className="px-5 pt-5 pb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={spring}
                    className="w-10 h-10 rounded-[12px] bg-gradient-accent flex items-center justify-center shadow-glow-accent">
                    <FaGear className="text-accent-fg text-[17px]" />
                  </motion.div>
                  <div>
                    <h1 className="text-[14px] font-bold text-nex-bright tracking-tight leading-none">{t('admin.title')}</h1>
                    <p className="text-[11px] text-nex-muted mt-1.5">{t('admin.subtitle')}</p>
                  </div>
                </div>
                <motion.button whileHover={{ rotate: 90 }} whileTap={{ scale: 0.9 }} transition={spring} onClick={close} className="nex-btn-ghost p-2" title={t('admin.close')}>
                  <FaXmark className="text-[15px]" />
                </motion.button>
              </header>

              <div className="px-5 pb-2.5 flex items-center justify-between">
                <h2 className="nex-section-header uppercase tracking-[0.08em]">{t('admin.elevators')}</h2>
                <span className="text-[10px] text-nex-subtle font-semibold tabular-nums bg-white/[0.06] border border-nex-border rounded-full px-2 py-0.5">{elevators.length}</span>
              </div>

              <motion.nav variants={staggerContainer(0.05, 0.05)} initial="hidden" animate="show" className="flex-1 overflow-y-auto px-3 pb-3 space-y-2">
                {elevators.length === 0 && (
                  <div className="text-center py-14 px-6">
                    <div className="text-[12px] text-nex-muted leading-relaxed">{t('admin.empty_list')}
                      <div className="text-nex-dim mt-1 text-[11px]">{t('admin.empty_list_hint')}</div>
                    </div>
                  </div>
                )}
                {elevators.map((e, i) => {
                  const active = i === selected && mode !== 'create';
                  return (
                    <motion.button key={i} variants={fadeUp} onClick={() => { setSelected(i); setMode('view'); setConfirmDel(false); }}
                      whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} transition={spring}
                      className={`group relative w-full text-left rounded-nex p-2.5 flex items-center gap-3 overflow-hidden border transition-colors duration-200 ${
                        active ? 'border-transparent' : 'border-nex-border hover:border-nex-border-light bg-white/[0.015] hover:bg-white/[0.04]'
                      }`}>
                      {active && (
                        <motion.span layoutId="admin-active" transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                          className="absolute inset-0 rounded-nex border border-white/25"
                          style={{ background: 'linear-gradient(120deg, rgb(var(--nex-accent-rgb) / 0.16), rgb(var(--nex-accent-rgb) / 0.04))', boxShadow: '0 0 0 1px rgb(var(--nex-accent-rgb) / 0.25), 0 10px 28px -14px rgb(var(--nex-accent-rgb) / 0.6)' }} />
                      )}
                      <span className="relative z-10 flex-shrink-0 w-11 h-11 rounded-[10px] border border-nex-border bg-white/[0.04] flex items-center justify-center">
                        <FaBuilding className={`text-[15px] ${active ? 'text-nex-bright' : 'text-nex-muted'}`} />
                      </span>
                      <div className="relative z-10 flex-1 min-w-0">
                        <div className={`text-[13px] font-semibold truncate ${active ? 'text-nex-bright' : 'text-nex-text'}`}>{e.name}</div>
                        <div className="text-[11px] text-nex-muted mt-0.5 flex items-center gap-2">
                          <span>{e.floors.length} {e.floors.length === 1 ? t('admin.floor_singular') : t('admin.floor_plural')}</span>
                          {e.jobRequired && (<><span className="w-0.5 h-0.5 rounded-full bg-nex-dim" /><span className="uppercase tracking-[0.06em] font-semibold text-nex-subtle">{e.jobRequired.name}</span></>)}
                        </div>
                      </div>
                      <FaChevronRight className={`relative z-10 text-[13px] transition-all ${active ? 'text-nex-bright translate-x-0.5' : 'text-nex-dim opacity-0 group-hover:opacity-100'}`} />
                    </motion.button>
                  );
                })}
              </motion.nav>

              <footer className="p-3 border-t border-nex-border">
                <motion.button whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} transition={spring} onClick={startCreate} className="nex-btn-primary w-full py-2.5">
                  <FaPlus className="text-[14px]" /> {t('admin.new_elevator')}
                </motion.button>
              </footer>
            </aside>

            {/* ═══ DETAIL ═══ */}
            <div className="relative z-10 flex-1 overflow-hidden bg-nex-surface/30">
              <AnimatePresence mode="wait">
                {(mode === 'edit' || mode === 'create') ? (
                  <motion.div key="form" variants={scaleIn} initial="hidden" animate="show" exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }} className="h-full flex flex-col">
                    <header className="px-7 py-5 border-b border-nex-border flex items-center gap-3">
                      <motion.button whileHover={{ x: -2 }} whileTap={{ scale: 0.92 }} transition={spring} onClick={() => { setMode('view'); reset(); }} className="nex-btn-ghost p-2" title={t('admin.back')}>
                        <FaChevronLeft className="text-[14px]" />
                      </motion.button>
                      <div>
                        <h2 className="text-[16px] font-bold text-nex-bright tracking-tight leading-none">{mode === 'create' ? t('admin.create_title') : t('admin.edit_title')}</h2>
                        <p className="text-[11px] text-nex-muted mt-1.5">{mode === 'create' ? t('admin.create_subtitle') : t('admin.editing', formName || '…')}</p>
                      </div>
                    </header>

                    <div className="flex-1 overflow-y-auto px-7 py-5 space-y-5">
                      <div className="grid grid-cols-[1fr_auto] gap-3">
                        <div>
                          <label className="nex-label">{t('admin.name_label')}</label>
                          <input value={formName} onChange={e => setFormName(e.target.value)} placeholder={t('admin.name_placeholder')} className="nex-input" />
                        </div>
                        <div className="w-[120px]">
                          <label className="nex-label">{t('admin.min_grade')}</label>
                          <input type="number" value={formGrade} onChange={e => setFormGrade(e.target.value)} placeholder="0" className="nex-input text-center" />
                        </div>
                      </div>
                      <div>
                        <label className="nex-label">{t('admin.job_label')} <span className="text-nex-dim font-normal normal-case">{t('admin.job_optional')}</span></label>
                        <input value={formJob} onChange={e => setFormJob(e.target.value)} placeholder={t('admin.job_placeholder')} className="nex-input" />
                      </div>

                      <div className="h-px bg-nex-border" />

                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <label className="nex-label !mb-0 flex items-center gap-2"><FaLayerGroup className="text-[12px] text-nex-muted" /> {t('admin.floors_label')} ({formFloors.length})</label>
                          <motion.button whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }} transition={spring} onClick={grab} className="nex-btn !px-3.5 !py-2 !text-[12px]">
                            <FaLocationCrosshairs className="text-[12px]" /> {t('admin.add_position')}
                          </motion.button>
                        </div>

                        {formFloors.length === 0 ? (
                          <div className="flex flex-col items-center gap-2 py-10 rounded-nex bg-white/[0.012] border border-dashed border-nex-border-light">
                            <div className="w-11 h-11 rounded-2xl bg-gradient-accent flex items-center justify-center shadow-glow-accent animate-glow-pulse mb-1">
                              <FaLocationCrosshairs className="text-accent-fg text-[16px]" />
                            </div>
                            <span className="text-[12px] text-nex-subtle font-medium">{t('admin.no_floors')}</span>
                            <span className="text-[11px] text-nex-dim">{t('admin.no_floors_hint')}</span>
                          </div>
                        ) : (
                          <motion.div variants={staggerContainer(0.04, 0.02)} initial="hidden" animate="show" className="space-y-2">
                            {formFloors.map((fl, i) => (
                              <motion.div key={i} variants={fadeUp} className="nex-card p-3">
                                <div className="flex items-start gap-3">
                                  <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/[0.06] border border-nex-border flex-shrink-0 mt-0.5">
                                    <span className="text-[11px] font-bold tabular-nums text-nex-subtle">{i + 1}</span>
                                  </div>
                                  <div className="flex-1 min-w-0 space-y-2">
                                    <input type="text" value={fl.label} onChange={e => updFloor(i, { label: e.target.value })} className="nex-input !py-2 !text-[12px]" placeholder={t('admin.floor_name_placeholder')} />
                                    <div className="text-[10px] tabular-nums text-nex-dim flex items-center gap-1.5 px-0.5">
                                      <FaLocationArrow className="text-[8px]" /> {fmt(fl.coords, fl.heading)}
                                    </div>
                                    <div className="flex gap-2">
                                      <input type="text" value={fl.jobRequired?.name || ''} onChange={e => { const v = e.target.value.trim(); updFloor(i, { jobRequired: v ? { name: v, minGrade: fl.jobRequired?.minGrade ?? 0 } : null }); }} className="nex-input !py-2 !text-[11px] flex-1" placeholder={t('admin.floor_job_placeholder')} />
                                      <input type="number" value={fl.jobRequired?.minGrade ?? ''} onChange={e => { if (!fl.jobRequired?.name) return; updFloor(i, { jobRequired: { name: fl.jobRequired.name, minGrade: parseInt(e.target.value) || 0 } }); }} className="nex-input !py-2 !text-[11px] w-[58px] text-center" placeholder={t('admin.grade_placeholder')} />
                                    </div>
                                  </div>
                                  <div className="flex flex-col gap-1.5 flex-shrink-0">
                                    <button onClick={() => tp(fl.coords, fl.heading)} title={t('admin.teleport_here')}
                                      className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/[0.05] border border-nex-border text-nex-muted hover:text-nex-bright hover:border-nex-border-bright hover:bg-white/[0.10] transition-colors cursor-pointer">
                                      <FaLocationArrow className="text-[10px]" />
                                    </button>
                                    <button onClick={() => setFormFloors(p => p.filter((_, j) => j !== i))} title={t('admin.remove_floor')}
                                      className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/[0.05] border border-nex-border text-nex-muted hover:text-nex-bright hover:border-nex-border-bright hover:bg-white/[0.10] transition-colors cursor-pointer">
                                      <FaXmark className="text-[11px]" />
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            ))}
                          </motion.div>
                        )}
                      </div>

                      <AnimatePresence>
                        {formFloors.length > 0 && !formName.trim() && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                            className="flex items-center gap-2 px-3 py-2.5 rounded-nex bg-white/[0.04] border border-nex-border-light">
                            <FaTriangleExclamation className="text-nex-bright text-[12px] flex-shrink-0" />
                            <span className="text-[12px] text-nex-subtle">{t('admin.name_required')}</span>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <footer className="px-7 py-4 border-t border-nex-border flex items-center gap-2">
                      <button onClick={() => { setMode('view'); reset(); }} className="nex-btn flex-1">{t('admin.cancel')}</button>
                      <motion.button whileHover={canSave ? { y: -1 } : undefined} whileTap={canSave ? { scale: 0.98 } : undefined} transition={spring} onClick={save} disabled={!canSave} className="nex-btn-primary flex-[2] py-2.5">
                        <FaFloppyDisk className="text-[13px]" /> {mode === 'create' ? t('admin.create_title') : t('admin.save_changes')}
                      </motion.button>
                    </footer>
                  </motion.div>
                ) : el ? (
                  <motion.div key={`view-${selected}`} variants={scaleIn} initial="hidden" animate="show" exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }} className="h-full flex flex-col">
                    <header className="px-7 py-5 border-b border-nex-border flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h2 className="text-[20px] font-bold text-nex-bright tracking-tight leading-tight truncate">{el.name}</h2>
                        <div className="flex items-center gap-2.5 mt-2 text-[12px] text-nex-muted">
                          <span className="inline-flex items-center gap-1.5"><FaLayerGroup className="text-[11px]" /> {el.floors.length} {el.floors.length === 1 ? t('admin.floor_singular') : t('admin.floor_plural')}</span>
                          <span className="w-1 h-1 rounded-full bg-nex-dim" />
                          {el.jobRequired
                            ? <span className="inline-flex items-center gap-1.5 text-nex-subtle"><FaLock className="text-[10px]" /> {el.jobRequired.name} · {t('admin.grade_plus', el.jobRequired.minGrade)}</span>
                            : <span className="inline-flex items-center gap-1.5"><FaUnlock className="text-[10px]" /> {t('admin.public_access')}</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {!confirmDel ? (
                          <>
                            <motion.button whileHover={{ y: -1 }} whileTap={{ scale: 0.96 }} transition={spring} onClick={() => el.floors[0] && tp(el.floors[0].coords, el.floors[0].heading)} className="nex-btn-primary !px-3.5 !py-2 !text-[12px]" title={t('admin.teleport_to_elevator')}>
                              <FaLocationArrow className="text-[12px]" /> {t('admin.teleport')}
                            </motion.button>
                            <motion.button whileHover={{ y: -1 }} whileTap={{ scale: 0.96 }} transition={spring} onClick={startEdit} className="nex-btn !px-3 !py-2 !text-[12px]" title={t('admin.edit')}>
                              <FaPenToSquare className="text-[12px]" /> {t('admin.edit')}
                            </motion.button>
                            <motion.button whileHover={{ y: -1 }} whileTap={{ scale: 0.96 }} transition={spring} onClick={() => setConfirmDel(true)} className="nex-btn-ghost p-2.5 border border-nex-border hover:border-nex-border-bright" title={t('admin.delete')}>
                              <FaTrash className="text-[13px]" />
                            </motion.button>
                          </>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="text-[12px] text-nex-subtle">{t('admin.delete_confirm', el.name)}</span>
                            <button onClick={del} className="nex-btn-primary !px-3 !py-2 !text-[12px]">{t('admin.confirm')}</button>
                            <button onClick={() => setConfirmDel(false)} className="nex-btn !px-3 !py-2 !text-[12px]">{t('admin.cancel')}</button>
                          </div>
                        )}
                      </div>
                    </header>

                    {/* stat strip */}
                    <div className="px-7 pt-5 grid grid-cols-3 gap-3">
                      <Stat icon={<FaLayerGroup />} label={t('admin.stat_floors')} value={el.floors.length} />
                      <Stat icon={<FaLock />} label={t('admin.stat_restricted')} value={el.floors.filter(f => !!f.jobRequired).length} />
                      <Stat icon={el.jobRequired ? <FaLock /> : <FaUnlock />} label={t('admin.stat_access')} value={el.jobRequired ? el.jobRequired.name : t('admin.public')} />
                    </div>

                    <div className="px-7 pt-5 pb-2">
                      <h3 className="nex-section-header uppercase tracking-[0.08em]">{t('admin.floors_destinations')}</h3>
                    </div>
                    <motion.div variants={staggerContainer(0.04, 0.02)} initial="hidden" animate="show" className="flex-1 overflow-y-auto px-7 pb-6 space-y-2">
                      {el.floors.map((f, i) => (
                        <motion.div key={i} variants={fadeUp} className="nex-card-interactive group flex items-center gap-3 px-3.5 py-3">
                          <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-white/[0.06] border border-nex-border flex-shrink-0">
                            <span className="text-[13px] font-bold tabular-nums text-nex-subtle">{i + 1}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[13px] font-semibold text-nex-text truncate flex items-center gap-2">
                              {f.label}
                              {f.jobRequired && <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-white/[0.07] border border-nex-border text-nex-subtle"><FaLock className="text-[7px]" />{f.jobRequired.name}</span>}
                            </div>
                            <div className="text-[10px] tabular-nums text-nex-dim mt-1 flex items-center gap-1.5"><FaLocationArrow className="text-[8px]" /> {fmt(f.coords, f.heading)}</div>
                          </div>
                          <motion.button whileHover={{ y: -1 }} whileTap={{ scale: 0.95 }} transition={spring} onClick={() => tp(f.coords, f.heading)}
                            className="nex-btn !px-3 !py-2 !text-[11px] flex-shrink-0" title={t('admin.teleport_to_floor')}>
                            <FaLocationArrow className="text-[11px]" /> {t('admin.teleport')}
                          </motion.button>
                        </motion.div>
                      ))}
                    </motion.div>
                  </motion.div>
                ) : (
                  <motion.div key="empty" variants={scaleIn} initial="hidden" animate="show" className="h-full flex items-center justify-center">
                    <div className="text-center max-w-xs">
                      <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-accent flex items-center justify-center shadow-glow-accent mb-5 animate-glow-pulse">
                        <FaElevator className="text-accent-fg text-[26px]" />
                      </div>
                      <h3 className="text-base font-semibold text-nex-bright">{t('admin.select_title')}</h3>
                      <p className="text-xs text-nex-muted mt-1.5 leading-relaxed">{t('admin.select_hint_1')}<br />{t('admin.select_hint_2')}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* toast */}
          <AnimatePresence>
            {toast && (
              <motion.div
                className="absolute left-1/2 -translate-x-1/2 bottom-10 flex items-center gap-2 px-4 py-2.5 rounded-nex bg-nex-card border border-nex-border-light shadow-modal"
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={spring}
              >
                {toast.ok ? <FaCircleCheck className="text-nex-bright text-[14px]" /> : <FaTriangleExclamation className="text-nex-bright text-[14px]" />}
                <span className="text-[12px] font-medium text-nex-text">{toast.msg}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="nex-card px-3.5 py-3 flex items-center gap-3">
      <div className="w-9 h-9 rounded-[10px] bg-white/[0.05] border border-nex-border flex items-center justify-center text-nex-muted text-[13px]">{icon}</div>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-[0.08em] font-semibold text-nex-dim">{label}</div>
        <div className="text-[15px] font-bold text-nex-bright tabular-nums truncate capitalize leading-tight mt-0.5">{value}</div>
      </div>
    </div>
  );
}
