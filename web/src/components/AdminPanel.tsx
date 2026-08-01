import { useState, useEffect, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNuiEvent } from '../utils/useNuiEvent';
import { fetchNui } from '../utils/fetchNui';
import { applyAccent } from '../utils/theme';
import { setLocale, t } from '../utils/locale';
import { panelIn, tabSwap, fadeIn, toastIn } from '../utils/motion';
import {
  FaXmark, FaPlus, FaTrash, FaPenToSquare, FaFloppyDisk,
  FaLocationCrosshairs, FaLocationArrow, FaChevronLeft,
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

/** Watermark Card: bordered raised surface holding a group of divided rows. */
function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`nexdev-card px-4 ${className}`}>
      <div className="divide-y divide-nexdev-line">{children}</div>
    </div>
  );
}

/** Watermark Row: label + hint on the left, control on the right. */
function Row({ label, hint, children }: { label: React.ReactNode; hint?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="min-h-[54px] flex items-center justify-between gap-4 py-2.5">
      <div className="flex flex-col min-w-0">
        <span className="text-[14px] font-medium text-nexdev-text leading-snug">{label}</span>
        {hint ? <span className="text-[12px] text-nexdev-muted leading-snug mt-0.5">{hint}</span> : null}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">{children}</div>
    </div>
  );
}

/** Square bordered icon button used inside cards/forms (h-9 to line up with inputs). */
function TileBtn({ onClick, title, children }: { onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <div onClick={onClick} title={title}
      className="w-9 h-9 rounded-[8px] flex-shrink-0 flex items-center justify-center bg-nexdev-bg border border-nexdev-border text-nexdev-muted hover:bg-nexdev-line hover:text-white cursor-pointer transition-colors">
      {children}
    </div>
  );
}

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
  const contentKey = mode !== 'view' ? 'form' : el ? `view-${selected}` : 'empty';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="admin-menu"
          className="absolute inset-0 flex items-center justify-center p-6"
          variants={fadeIn} initial="hidden" animate="show" exit="exit"
        >
          {/* Dim backdrop (visual only — closing is X button / Escape) */}
          <div className="absolute inset-0 bg-black/55" />

          {/* Fixed 880×580 on the 1080p logical canvas — the root zoom keeps
              it proportional on every real resolution (vh would double-scale
              under zoom, so the height is a plain px value). */}
          <motion.div
            className="nexdev-panel relative w-[880px] h-[580px] max-w-full flex flex-col overflow-hidden"
            variants={panelIn} initial="hidden" animate="show" exit="exit"
          >
            {/* ═══ HEADER (chrome band) ═══ */}
            <div className="flex items-center justify-between gap-3 h-[56px] px-4 border-b border-nexdev-line bg-nexdev-dark flex-shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-[14px] font-semibold text-white whitespace-nowrap">{t('admin.title')}</span>
                <span className="w-px h-4 bg-nexdev-line flex-shrink-0" />
                <span className="text-[12px] text-nexdev-muted truncate">{t('admin.subtitle')}</span>
              </div>
              <div onClick={close} className="nexdev-icon-btn flex-shrink-0" title={t('admin.close')}>
                <FaXmark className="text-[14px]" />
              </div>
            </div>

            {/* ═══ BODY ═══ */}
            <div className="flex flex-1 min-h-0">
              {/* Sidebar (chrome band) */}
              <div className="w-[248px] flex-shrink-0 flex flex-col border-r border-nexdev-line bg-nexdev-dark">
                <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
                  <span className="text-[12px] font-medium text-nexdev-muted">{t('admin.elevators')}</span>
                  <span className="h-[22px] min-w-[22px] px-1.5 rounded-full bg-nexdev-surface border border-nexdev-border flex items-center justify-center text-[11px] font-medium text-nexdev-text tabular-nums">
                    {elevators.length}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto px-3 pb-3 flex flex-col gap-1.5 min-h-0">
                  {elevators.length === 0 && (
                    <div className="text-center py-10 px-4">
                      <div className="text-[12px] text-nexdev-muted leading-relaxed">{t('admin.empty_list')}
                        <div className="mt-1 text-[12px] text-nexdev-muted/70">{t('admin.empty_list_hint')}</div>
                      </div>
                    </div>
                  )}
                  {elevators.map((e, i) => {
                    const active = i === selected && mode !== 'create';
                    return (
                      <div key={i}
                        onClick={() => { setSelected(i); setMode('view'); setConfirmDel(false); }}
                        className={`flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] border cursor-pointer transition-colors ${
                          active
                            ? 'bg-nexdev-line border-nexdev-border'
                            : 'bg-nexdev-bg border-nexdev-line hover:bg-nexdev-surface hover:border-nexdev-border'
                        }`}
                        style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)' }}
                      >
                        <div className={`w-9 h-9 rounded-[6px] flex-shrink-0 flex items-center justify-center ${
                          active ? 'nexdev-tile' : 'bg-nexdev-surface border border-nexdev-border text-nexdev-muted'
                        }`}>
                          <FaBuilding className="text-[14px]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className={`text-[14px] font-medium truncate leading-tight ${active ? 'text-white' : 'text-nexdev-text'}`}>{e.name}</div>
                          <div className="text-[12px] text-nexdev-muted truncate leading-tight mt-0.5">
                            {e.floors.length} {e.floors.length === 1 ? t('admin.floor_singular') : t('admin.floor_plural')}
                            {e.jobRequired ? ` · ${e.jobRequired.name}` : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-3 border-t border-nexdev-line">
                  <button onClick={startCreate} className="nexdev-btn-primary w-full">
                    <FaPlus className="text-[12px]" /> {t('admin.new_elevator')}
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="relative flex-1 flex flex-col min-w-0">
                <AnimatePresence mode="wait">
                  {mode !== 'view' ? (
                    <motion.div key="form" variants={tabSwap} initial="hidden" animate="show" exit="exit" className="flex-1 flex flex-col min-h-0">
                      <div className="flex-1 overflow-y-auto [scrollbar-gutter:stable] px-5 pt-5 pb-4 flex flex-col gap-3 min-h-0">
                        <div className="flex items-center gap-3 px-1">
                          <div onClick={() => { setMode('view'); reset(); }} className="nexdev-icon-btn bg-nexdev-surface border border-nexdev-border" title={t('admin.back')}>
                            <FaChevronLeft className="text-[12px]" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[15px] font-semibold text-white leading-tight truncate">{mode === 'create' ? t('admin.create_title') : t('admin.edit_title')}</div>
                            <div className="text-[12px] text-nexdev-muted mt-0.5 truncate">{mode === 'create' ? t('admin.create_subtitle') : t('admin.editing', formName || '…')}</div>
                          </div>
                        </div>

                        <Card>
                          <Row label={t('admin.name_label')}>
                            <input value={formName} onChange={e => setFormName(e.target.value)} placeholder={t('admin.name_placeholder')} className="nexdev-input w-[240px]" />
                          </Row>
                          <Row label={t('admin.job_label')} hint={t('admin.job_optional')}>
                            <input value={formJob} onChange={e => setFormJob(e.target.value)} placeholder={t('admin.job_placeholder')} className="nexdev-input w-[240px]" />
                          </Row>
                          <Row label={t('admin.min_grade')}>
                            <input type="number" value={formGrade} onChange={e => setFormGrade(e.target.value)} placeholder="0" className="nexdev-input w-[90px] text-center" />
                          </Row>
                        </Card>

                        <Card>
                          <Row label={`${t('admin.floors_label')} (${formFloors.length})`}>
                            <button onClick={grab} className="nexdev-btn nexdev-btn-sm bg-nexdev-line hover:bg-nexdev-border">
                              <FaLocationCrosshairs className="text-[12px]" /> {t('admin.add_position')}
                            </button>
                          </Row>

                          {formFloors.length === 0 ? (
                            <div className="flex flex-col items-center py-8">
                              <div className="w-10 h-10 rounded-[8px] flex items-center justify-center bg-nexdev-bg border border-nexdev-border text-nexdev-muted">
                                <FaLocationCrosshairs className="text-[15px]" />
                              </div>
                              <span className="mt-3 text-[13px] font-medium text-nexdev-text">{t('admin.no_floors')}</span>
                              <span className="mt-1 text-[12px] text-nexdev-muted">{t('admin.no_floors_hint')}</span>
                            </div>
                          ) : (
                            formFloors.map((fl, i) => (
                              <div key={i} className="nexdev-fade-in py-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-9 h-9 rounded-[6px] flex-shrink-0 flex items-center justify-center bg-nexdev-bg border border-nexdev-border">
                                    <span className="text-[13px] font-semibold tabular-nums text-nexdev-muted">{i + 1}</span>
                                  </div>
                                  <input type="text" value={fl.label} onChange={e => updFloor(i, { label: e.target.value })} className="nexdev-input flex-1 min-w-0" placeholder={t('admin.floor_name_placeholder')} />
                                  <TileBtn onClick={() => tp(fl.coords, fl.heading)} title={t('admin.teleport_here')}>
                                    <FaLocationArrow className="text-[11px]" />
                                  </TileBtn>
                                  <TileBtn onClick={() => setFormFloors(p => p.filter((_, j) => j !== i))} title={t('admin.remove_floor')}>
                                    <FaXmark className="text-[12px]" />
                                  </TileBtn>
                                </div>
                                <div className="pl-[46px] mt-2 text-[12px] text-nexdev-muted tabular-nums flex items-center gap-1.5">
                                  <FaLocationArrow className="text-[8px] flex-shrink-0" /> {fmt(fl.coords, fl.heading)}
                                </div>
                                <div className="pl-[46px] mt-2 flex gap-2">
                                  <input type="text" value={fl.jobRequired?.name || ''} onChange={e => { const v = e.target.value.trim(); updFloor(i, { jobRequired: v ? { name: v, minGrade: fl.jobRequired?.minGrade ?? 0 } : null }); }} className="nexdev-input nexdev-input-sm flex-1 min-w-0" placeholder={t('admin.floor_job_placeholder')} />
                                  <input type="number" value={fl.jobRequired?.minGrade ?? ''} onChange={e => { if (!fl.jobRequired?.name) return; updFloor(i, { jobRequired: { name: fl.jobRequired.name, minGrade: parseInt(e.target.value) || 0 } }); }} className="nexdev-input nexdev-input-sm w-[64px] text-center" placeholder={t('admin.grade_placeholder')} />
                                </div>
                              </div>
                            ))
                          )}
                        </Card>

                        <AnimatePresence>
                          {formFloors.length > 0 && !formName.trim() && (
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                              <div className="nexdev-card flex items-center gap-2.5 px-3.5 py-2.5">
                                <FaTriangleExclamation className="text-white text-[12px] flex-shrink-0" />
                                <span className="text-[12px] text-nexdev-text">{t('admin.name_required')}</span>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* footer (chrome band) */}
                      <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-nexdev-line bg-nexdev-dark flex-shrink-0">
                        <button onClick={() => { setMode('view'); reset(); }} className="nexdev-btn">{t('admin.cancel')}</button>
                        <button onClick={save} disabled={!canSave} className="nexdev-btn-primary">
                          <FaFloppyDisk className="text-[13px]" /> {mode === 'create' ? t('admin.create_title') : t('admin.save_changes')}
                        </button>
                      </div>
                    </motion.div>
                  ) : el ? (
                    <motion.div key={contentKey} variants={tabSwap} initial="hidden" animate="show" exit="exit" className="flex-1 flex flex-col min-h-0">
                      <div className="flex-1 overflow-y-auto [scrollbar-gutter:stable] px-5 pt-5 pb-4 flex flex-col gap-3 min-h-0">
                        {/* title */}
                        <div className="px-1">
                          <div className="text-[16px] font-semibold text-white leading-tight truncate">{el.name}</div>
                          <div className="flex items-center gap-2 mt-1.5 text-[12px] text-nexdev-muted">
                            <span className="inline-flex items-center gap-1.5"><FaLayerGroup className="text-[10px]" /> {el.floors.length} {el.floors.length === 1 ? t('admin.floor_singular') : t('admin.floor_plural')}</span>
                            <span className="w-[3px] h-[3px] rounded-full bg-nexdev-border" />
                            {el.jobRequired
                              ? <span className="inline-flex items-center gap-1.5"><FaLock className="text-[10px]" /> {el.jobRequired.name} · {t('admin.grade_plus', el.jobRequired.minGrade)}</span>
                              : <span className="inline-flex items-center gap-1.5"><FaUnlock className="text-[10px]" /> {t('admin.public_access')}</span>}
                          </div>
                        </div>

                        {/* stats */}
                        <div className="grid grid-cols-3 gap-3">
                          <Stat icon={<FaLayerGroup />} label={t('admin.stat_floors')} value={el.floors.length} />
                          <Stat icon={<FaLock />} label={t('admin.stat_restricted')} value={el.floors.filter(f => !!f.jobRequired).length} />
                          <Stat icon={el.jobRequired ? <FaLock /> : <FaUnlock />} label={t('admin.stat_access')} value={el.jobRequired ? el.jobRequired.name : t('admin.public')} />
                        </div>

                        {/* floors */}
                        <div className="px-1 pt-1 text-[12px] font-medium text-nexdev-muted">{t('admin.floors_destinations')}</div>
                        <Card>
                          {el.floors.map((f, i) => (
                            <div key={i} className="min-h-[56px] flex items-center gap-3 py-2.5">
                              <div className="w-9 h-9 rounded-[6px] flex-shrink-0 flex items-center justify-center bg-nexdev-bg border border-nexdev-border">
                                <span className="text-[13px] font-semibold tabular-nums text-nexdev-muted">{i + 1}</span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-[14px] font-medium text-nexdev-text truncate leading-tight flex items-center gap-2">
                                  {f.label}
                                  {f.jobRequired && (
                                    <span className="h-5 px-1.5 rounded-[5px] bg-nexdev-bg border border-nexdev-border text-nexdev-muted inline-flex items-center gap-1 text-[10px] font-medium flex-shrink-0">
                                      <FaLock className="text-[7px]" />{f.jobRequired.name}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[12px] tabular-nums text-nexdev-muted mt-1 flex items-center gap-1.5 leading-tight">
                                  <FaLocationArrow className="text-[8px] flex-shrink-0" /> {fmt(f.coords, f.heading)}
                                </div>
                              </div>
                              <button onClick={() => tp(f.coords, f.heading)} title={t('admin.teleport_to_floor')}
                                className="nexdev-btn nexdev-btn-sm bg-nexdev-line hover:bg-nexdev-border flex-shrink-0">
                                <FaLocationArrow className="text-[10px]" /> {t('admin.teleport')}
                              </button>
                            </div>
                          ))}
                        </Card>
                      </div>

                      {/* footer (chrome band) */}
                      <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-nexdev-line bg-nexdev-dark flex-shrink-0">
                        {!confirmDel ? (
                          <>
                            <button onClick={() => setConfirmDel(true)} className="nexdev-btn-danger" title={t('admin.delete')}>
                              <FaTrash className="text-[12px]" /> {t('admin.delete')}
                            </button>
                            <div className="flex items-center gap-2">
                              <button onClick={() => el.floors[0] && tp(el.floors[0].coords, el.floors[0].heading)} className="nexdev-btn" title={t('admin.teleport_to_elevator')}>
                                <FaLocationArrow className="text-[12px]" /> {t('admin.teleport')}
                              </button>
                              <button onClick={startEdit} className="nexdev-btn-primary" title={t('admin.edit')}>
                                <FaPenToSquare className="text-[12px]" /> {t('admin.edit')}
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="nexdev-fade-in flex-1 flex items-center justify-between gap-3 min-w-0">
                            <span className="text-[13px] text-nexdev-text truncate">{t('admin.delete_confirm', el.name)}</span>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <button onClick={() => setConfirmDel(false)} className="nexdev-btn">{t('admin.cancel')}</button>
                              <button onClick={del} className="nexdev-btn-primary">{t('admin.confirm')}</button>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div key="empty" variants={tabSwap} initial="hidden" animate="show" exit="exit" className="flex-1 flex items-center justify-center">
                      <div className="text-center max-w-xs flex flex-col items-center">
                        <div className="w-12 h-12 rounded-[10px] flex items-center justify-center bg-nexdev-surface border border-nexdev-border text-nexdev-muted">
                          <FaElevator className="text-[18px]" />
                        </div>
                        <div className="text-[14px] font-semibold text-white mt-4">{t('admin.select_title')}</div>
                        <div className="text-[12px] text-nexdev-muted mt-1.5 leading-relaxed">{t('admin.select_hint_1')}<br />{t('admin.select_hint_2')}</div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>

          {/* toast */}
          <AnimatePresence>
            {toast && (
              <motion.div
                className="absolute left-1/2 -translate-x-1/2 bottom-10 flex items-center gap-2 px-4 py-2.5 rounded-[8px] bg-nexdev-surface border border-nexdev-border shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
                variants={toastIn} initial="hidden" animate="show" exit="exit"
              >
                {toast.ok ? <FaCircleCheck className="text-white text-[13px]" /> : <FaTriangleExclamation className="text-nexdev-danger text-[13px]" />}
                <span className="text-[13px] font-medium text-nexdev-text">{toast.msg}</span>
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
    <div className="nexdev-card px-3.5 py-3 flex items-center gap-3 min-w-0">
      <div className="w-9 h-9 rounded-[6px] flex-shrink-0 flex items-center justify-center bg-nexdev-bg border border-nexdev-border text-nexdev-muted text-[13px]">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-nexdev-muted leading-tight">{label}</div>
        <div className="text-[15px] font-semibold text-white tabular-nums truncate capitalize leading-tight mt-0.5">{value}</div>
      </div>
    </div>
  );
}
