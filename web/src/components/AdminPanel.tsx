import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNuiEvent } from '../utils/useNuiEvent';
import { fetchNui } from '../utils/fetchNui';
import {
  FaGear, FaXmark, FaPlus, FaTrash, FaPenToSquare, FaFloppyDisk,
  FaLocationCrosshairs, FaChevronLeft, FaElevator, FaBuilding,
  FaLock, FaTriangleExclamation,
} from 'react-icons/fa6';

interface FloorData { label: string; coords: { x: number; y: number; z: number }; heading: number; jobRequired?: { name: string; minGrade: number } | null; }
interface ElevatorData { name: string; jobRequired?: { name: string; minGrade: number } | null; floors: FloorData[]; }
type View = 'list' | 'create' | 'edit';
const EASE = [0.16, 1, 0.3, 1] as const;

/* ── shared styles ── */
const S = {
  font: "'Inter', system-ui, sans-serif" as const,
  mono: "'Roboto Mono', monospace" as const,
  panel: { background: '#111113', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, boxShadow: '0 20px 50px rgba(0,0,0,0.5)' } as const,
  divider: { width: '100%', height: 1, background: 'rgba(255,255,255,0.05)' } as const,
  sectionBorder: '1px solid rgba(255,255,255,0.06)' as const,
  iconBox: (size: number): React.CSSProperties => ({
    width: size, height: size, borderRadius: size > 28 ? 8 : 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', flexShrink: 0,
  }),
  btn: (bg: string, border: string, color: string): React.CSSProperties => ({
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
    height: 30, padding: '0 12px', borderRadius: 8, fontSize: 11, fontWeight: 600,
    background: bg, border: `1px solid ${border}`, color, cursor: 'pointer',
    fontFamily: "'Inter', sans-serif", transition: 'all 0.15s',
  }),
  input: (h = 32): React.CSSProperties => ({
    width: '100%', height: h, padding: '0 10px', fontSize: 12, borderRadius: 7,
    background: '#0a0a0c', border: '1px solid rgba(255,255,255,0.07)', color: '#fafafa',
    outline: 'none', fontFamily: "'Inter', sans-serif", transition: 'border-color 0.15s',
  }),
  smallInput: (h = 26): React.CSSProperties => ({
    width: '100%', height: h, padding: '0 8px', fontSize: 11, borderRadius: 5,
    background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', color: '#a1a1aa',
    outline: 'none', fontFamily: "'Inter', sans-serif", transition: 'border-color 0.15s',
  }),
  label: { fontSize: 10, fontWeight: 600, color: '#71717a', textTransform: 'uppercase' as const, letterSpacing: '0.05em', marginBottom: 4, display: 'block' },
};

function SmallBtn({ children, onClick, style }: { children: React.ReactNode; onClick: () => void; style?: React.CSSProperties }) {
  return (
    <button onClick={onClick} style={{
      width: 26, height: 26, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', cursor: 'pointer',
      transition: 'background 0.15s', flexShrink: 0, ...style,
    }}>{children}</button>
  );
}

export default function AdminPanel() {
  const [visible, setVisible] = useState(false);
  const [view, setView] = useState<View>('list');
  const [elevators, setElevators] = useState<ElevatorData[]>([]);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const [confirmDel, setConfirmDel] = useState<number | null>(null);
  const [formName, setFormName] = useState('');
  const [formJob, setFormJob] = useState('');
  const [formGrade, setFormGrade] = useState('0');
  const [formFloors, setFormFloors] = useState<FloorData[]>([]);

  useNuiEvent<ElevatorData[]>('openAdmin', (d) => { setElevators(d || []); if (!grabbing) { setView('list'); reset(); } setGrabbing(false); setVisible(true); });
  useNuiEvent('closeAdmin', () => { setVisible(false); setGrabbing(false); });
  useNuiEvent<{ success: boolean; message: string }>('adminResponse', (d) => { setToast({ msg: d.message, ok: d.success }); setTimeout(() => setToast(null), 3000); });
  useNuiEvent<ElevatorData[]>('adminSyncElevators', (d) => setElevators(d || []));
  useNuiEvent<{ x: number; y: number; z: number; heading: number }>('adminCoordsResult', (d) => {
    setFormFloors(p => [...p, { label: `Floor ${p.length + 1}`, coords: { x: d.x, y: d.y, z: d.z }, heading: d.heading, jobRequired: null }]);
  });

  const close = useCallback(() => { setVisible(false); setConfirmDel(null); setGrabbing(false); fetchNui('closeAdmin'); }, []);

  useEffect(() => {
    if (!visible) return;
    const fn = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.preventDefault(); if (view !== 'list') { setView('list'); reset(); } else close(); };
    window.addEventListener('keydown', fn); return () => window.removeEventListener('keydown', fn);
  }, [visible, view, close]);

  function reset() { setFormName(''); setFormJob(''); setFormGrade('0'); setFormFloors([]); setEditIndex(null); setConfirmDel(null); }
  function loadForm(i: number) { const e = elevators[i]; if (!e) return; setFormName(e.name); setFormJob(e.jobRequired?.name || ''); setFormGrade(String(e.jobRequired?.minGrade ?? 0)); setFormFloors([...e.floors]); setEditIndex(i); setView('edit'); }
  function save() {
    if (!formName.trim() || formFloors.length < 1) return;
    const p = { name: formName.trim(), jobRequired: formJob.trim() ? { name: formJob.trim(), minGrade: parseInt(formGrade) || 0 } : null, floors: formFloors };
    if (view === 'create') fetchNui('adminCreateElevator', p); else if (editIndex !== null) fetchNui('adminUpdateElevator', { id: editIndex + 1, data: p });
    setView('list'); reset();
  }
  function grab() { setGrabbing(true); setVisible(false); fetchNui('adminStartGrab'); }
  function updFloor(i: number, u: Partial<FloorData>) { setFormFloors(p => p.map((f, j) => j === i ? { ...f, ...u } : f)); }

  if (!visible) return null;

  return (
    <AnimatePresence>
      {visible && (
        <>
          <motion.div style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.55)' }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={close} />

          <motion.div style={{ position: 'fixed', zIndex: 50, top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }}
            initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1, transition: { duration: 0.3, ease: EASE } }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}>

            <div style={{ ...S.panel, width: 440, maxHeight: 540, display: 'flex', flexDirection: 'column', overflow: 'hidden', userSelect: 'none', fontFamily: S.font }}>

              {/* header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderBottom: S.sectionBorder }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {view !== 'list' && (
                    <SmallBtn onClick={() => { setView('list'); reset(); }}><FaChevronLeft style={{ color: '#71717a', fontSize: 9 }} /></SmallBtn>
                  )}
                  <div style={S.iconBox(34)}><FaGear style={{ color: '#a1a1aa', fontSize: 13 }} /></div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#fafafa', lineHeight: 1.2 }}>
                      {view === 'list' ? 'Elevator Manager' : view === 'create' ? 'Create Elevator' : 'Edit Elevator'}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 500, color: '#71717a', lineHeight: 1.2, marginTop: 2 }}>
                      {view === 'list' ? `${elevators.length} elevator${elevators.length !== 1 ? 's' : ''}` : view === 'create' ? 'Add a new elevator' : `Editing: ${formName || '...'}`}
                    </div>
                  </div>
                </div>
                <SmallBtn onClick={close}><FaXmark style={{ color: '#71717a', fontSize: 10 }} /></SmallBtn>
              </div>

              {/* body */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', maxHeight: 420 }}>
                <AnimatePresence mode="wait">

                  {/* ── LIST ── */}
                  {view === 'list' && (
                    <motion.div key="list" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 6 }} transition={{ duration: 0.2, ease: EASE }}>
                      {elevators.length === 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 0', gap: 8 }}>
                          <FaElevator style={{ color: '#3f3f46', fontSize: 22 }} />
                          <span style={{ fontSize: 12, color: '#71717a' }}>No elevators yet</span>
                        </div>
                      ) : elevators.map((e, i) => (
                        <motion.div key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03, ease: EASE }}
                          style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '10px 10px', borderRadius: 10, marginBottom: 4,
                            background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)',
                          }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                            <div style={S.iconBox(30)}><FaBuilding style={{ color: '#71717a', fontSize: 11 }} /></div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 500, color: '#d4d4d8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                                <span style={{ fontSize: 11, color: '#71717a' }}>{e.floors.length} floor{e.floors.length !== 1 ? 's' : ''}</span>
                                {e.jobRequired && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10, color: '#eab308' }}><FaLock style={{ fontSize: 8 }} />{e.jobRequired.name}</span>}
                              </div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                            <SmallBtn onClick={() => loadForm(i)}><FaPenToSquare style={{ color: '#a1a1aa', fontSize: 9 }} /></SmallBtn>
                            {confirmDel === i ? (
                              <div style={{ display: 'flex', gap: 3 }}>
                                <button onClick={() => { fetchNui('adminDeleteElevator', { id: i + 1 }); setConfirmDel(null); }} style={{ ...S.btn('rgba(239,68,68,0.12)', 'rgba(239,68,68,0.2)', '#ef4444'), height: 26, fontSize: 10, padding: '0 8px' }}>Yes</button>
                                <button onClick={() => setConfirmDel(null)} style={{ ...S.btn('rgba(255,255,255,0.04)', 'rgba(255,255,255,0.07)', '#71717a'), height: 26, fontSize: 10, padding: '0 8px' }}>No</button>
                              </div>
                            ) : (
                              <SmallBtn onClick={() => setConfirmDel(i)} style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.1)' }}><FaTrash style={{ color: '#ef4444', fontSize: 9 }} /></SmallBtn>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}

                  {/* ── FORM ── */}
                  {(view === 'create' || view === 'edit') && (
                    <motion.div key="form" initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }} transition={{ duration: 0.2, ease: EASE }}
                      style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '2px 2px' }}>

                      {/* name */}
                      <div>
                        <label style={S.label}>Elevator Name</label>
                        <input value={formName} onChange={e => setFormName(e.target.value)} placeholder="e.g. Los Santos Tower" style={S.input()} />
                      </div>

                      {/* job */}
                      <div>
                        <label style={S.label}>Job Restriction (optional)</label>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <div style={{ flex: 1 }}>
                            <input value={formJob} onChange={e => setFormJob(e.target.value)} placeholder="e.g. police" style={S.input()} />
                          </div>
                          <div style={{ width: 70 }}>
                            <input type="number" value={formGrade} onChange={e => setFormGrade(e.target.value)} placeholder="0" style={S.input()} />
                          </div>
                        </div>
                      </div>

                      <div style={S.divider} />

                      {/* floors */}
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                          <label style={{ ...S.label, marginBottom: 0 }}>Floors ({formFloors.length})</label>
                          <button onClick={grab} style={S.btn('rgba(255,255,255,0.05)', 'rgba(255,255,255,0.08)', '#d4d4d8')}>
                            <FaLocationCrosshairs style={{ fontSize: 10 }} /> Add Position
                          </button>
                        </div>

                        {formFloors.length === 0 ? (
                          <div style={{
                            display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '28px 0', gap: 6,
                            borderRadius: 10, background: 'rgba(255,255,255,0.015)', border: '1px dashed rgba(255,255,255,0.06)',
                          }}>
                            <FaLocationCrosshairs style={{ color: '#3f3f46', fontSize: 16 }} />
                            <span style={{ fontSize: 11, color: '#71717a' }}>No floors yet</span>
                            <span style={{ fontSize: 10, color: '#3f3f46' }}>Click "Add Position" then walk & press E</span>
                          </div>
                        ) : formFloors.map((fl, i) => (
                          <motion.div key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }}
                            style={{
                              borderRadius: 8, background: '#0a0a0c', border: '1px solid rgba(255,255,255,0.06)',
                              padding: '8px 10px', marginBottom: 6,
                            }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                              <div style={{ ...S.iconBox(22), marginTop: 2 }}>
                                <span style={{ fontSize: 9, fontWeight: 700, fontFamily: S.mono, color: '#71717a' }}>{i + 1}</span>
                              </div>
                              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <input type="text" value={fl.label} onChange={e => updFloor(i, { label: e.target.value })}
                                  style={S.smallInput()} placeholder="Floor name" />
                                <div style={{ fontSize: 9, fontFamily: S.mono, color: '#3f3f46', padding: '0 2px' }}>
                                  {fl.coords.x.toFixed(2)}, {fl.coords.y.toFixed(2)}, {fl.coords.z.toFixed(2)} | H:{fl.heading.toFixed(1)}
                                </div>
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <input type="text" value={fl.jobRequired?.name || ''}
                                    onChange={e => { const v = e.target.value.trim(); updFloor(i, { jobRequired: v ? { name: v, minGrade: fl.jobRequired?.minGrade ?? 0 } : null }); }}
                                    style={{ ...S.smallInput(), flex: 1 }} placeholder="Job (optional)" />
                                  <input type="number" value={fl.jobRequired?.minGrade ?? ''}
                                    onChange={e => { if (!fl.jobRequired?.name) return; updFloor(i, { jobRequired: { name: fl.jobRequired.name, minGrade: parseInt(e.target.value) || 0 } }); }}
                                    style={{ ...S.smallInput(), width: 50, flex: 'none' }} placeholder="Gr." />
                                </div>
                              </div>
                              <button onClick={() => setFormFloors(p => p.filter((_, j) => j !== i))} style={{
                                width: 22, height: 22, borderRadius: 5, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.1)', cursor: 'pointer', flexShrink: 0, marginTop: 2,
                              }}><FaXmark style={{ color: '#ef4444', fontSize: 8 }} /></button>
                            </div>
                          </motion.div>
                        ))}
                      </div>

                      {formFloors.length > 0 && !formName.trim() && (
                        <div style={{
                          display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 7,
                          background: 'rgba(234,179,8,0.06)', border: '1px solid rgba(234,179,8,0.12)',
                        }}>
                          <FaTriangleExclamation style={{ color: '#eab308', fontSize: 10, flexShrink: 0 }} />
                          <span style={{ fontSize: 11, color: '#eab308' }}>Enter a name to save.</span>
                        </div>
                      )}

                      <button onClick={save} disabled={!formName.trim() || formFloors.length < 1} style={{
                        ...S.btn('#fafafa', '#fafafa', '#09090b'), width: '100%',
                        opacity: (!formName.trim() || formFloors.length < 1) ? 0.4 : 1,
                        cursor: (!formName.trim() || formFloors.length < 1) ? 'not-allowed' : 'pointer',
                      }}>
                        <FaFloppyDisk style={{ fontSize: 11 }} /> {view === 'create' ? 'Create Elevator' : 'Save Changes'}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* footer */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 16px', borderTop: S.sectionBorder }}>
                {view === 'list' ? (
                  <button onClick={() => { reset(); setView('create'); }} style={S.btn('#fafafa', '#fafafa', '#09090b')}>
                    <FaPlus style={{ fontSize: 9 }} /> New Elevator
                  </button>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 9, fontFamily: S.mono, padding: '2px 5px', borderRadius: 4, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', color: '#52525b' }}>ESC</span>
                    <span style={{ fontSize: 10, color: '#3f3f46' }}>Back</span>
                  </div>
                )}
                <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.08)' }}>nex_elevators</span>
              </div>
            </div>

            <AnimatePresence>
              {toast && (
                <motion.div style={{
                  position: 'absolute', bottom: -40, left: '50%', transform: 'translateX(-50%)',
                  display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 8, whiteSpace: 'nowrap',
                  background: toast.ok ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)',
                  border: `1px solid ${toast.ok ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`,
                }} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}>
                  <span style={{ fontSize: 11, fontWeight: 500, color: toast.ok ? '#4ade80' : '#f87171' }}>{toast.msg}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
