import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNuiEvent } from '../utils/useNuiEvent';
import { fetchNui } from '../utils/fetchNui';
import { FaBuilding, FaXmark, FaLock, FaChevronRight, FaArrowUp, FaArrowDown, FaElevator } from 'react-icons/fa6';

interface ElevatorFloor { id: number; label: string; locked: boolean; current: boolean; }
interface ElevatorData { id: string; name: string; currentFloor: number; floors: ElevatorFloor[]; }

const EASE = [0.16, 1, 0.3, 1] as const;

export default function ElevatorPanel() {
  const [visible, setVisible] = useState(false);
  const [data, setData] = useState<ElevatorData | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [moving, setMoving] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);

  useNuiEvent<ElevatorData>('openElevator', (d) => {
    setData(d); setSelected(null); setMoving(false); setHovered(null); setVisible(true);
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
  const curIdx = floors.findIndex(f => f.current);
  const tgtIdx = selected !== null ? floors.findIndex(f => f.id === selected) : curIdx;
  const carPct = total > 1 ? (tgtIdx / (total - 1)) * 100 : 50;

  return (
    <AnimatePresence>
      {visible && (
        <>
          <motion.div style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.55)' }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={close} />

          <motion.div
            style={{ position: 'fixed', zIndex: 50, top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1, transition: { duration: 0.3, ease: EASE } }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
          >
            {/* outer shell */}
            <div style={{
              display: 'flex', width: 400, background: '#111113',
              border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14,
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)', overflow: 'hidden', userSelect: 'none',
              fontFamily: "'Inter', system-ui, sans-serif",
            }}>

              {/* ═══ SHAFT ═══ */}
              <div style={{
                width: 60, flexShrink: 0, background: '#0a0a0c',
                borderRight: '1px solid rgba(255,255,255,0.06)',
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                padding: '22px 0 16px',
              }}>
                <div style={{ position: 'relative', flex: 1, width: '100%', display: 'flex', justifyContent: 'center' }}>
                  {/* track line */}
                  <div style={{ position: 'relative', width: 2, height: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: 2 }}>
                    {/* floor node dots */}
                    {floors.map((_, i) => {
                      const topPct = total > 1 ? (1 - i / (total - 1)) * 100 : 50;
                      const active = i === tgtIdx;
                      const size = active ? 9 : 6;
                      return (
                        <div key={i} style={{
                          position: 'absolute',
                          top: `${topPct}%`,
                          left: 1,
                          marginTop: -size / 2,
                          marginLeft: -size / 2,
                          width: size, height: size,
                          borderRadius: '50%',
                          background: active ? '#ffffff' : i === curIdx ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)',
                          boxShadow: active ? '0 0 10px rgba(255,255,255,0.3)' : 'none',
                          transition: 'all 0.4s ease',
                        }} />
                      );
                    })}

                    {/* animated elevator car */}
                    {(() => {
                      const carTopPct = total > 1 ? (1 - tgtIdx / (total - 1)) * 100 : 50;
                      return (
                        <motion.div
                          style={{
                            position: 'absolute',
                            left: 1,
                            marginLeft: -14,
                            marginTop: -18,
                          }}
                          initial={false}
                          animate={{ top: `${carTopPct}%` }}
                          transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
                        >
                          <div style={{
                            width: 28, height: 36, borderRadius: 6,
                            background: 'linear-gradient(180deg, rgba(255,255,255,0.1), rgba(255,255,255,0.04))',
                            border: '1px solid rgba(255,255,255,0.12)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: moving ? '0 0 14px rgba(255,255,255,0.1)' : '0 3px 10px rgba(0,0,0,0.3)',
                            transition: 'box-shadow 0.4s ease',
                          }}>
                            <div style={{ display: 'flex', gap: 2, height: '50%' }}>
                              <span style={{ width: 1, height: '100%', background: 'rgba(255,255,255,0.15)', borderRadius: 1 }} />
                              <span style={{ width: 4 }} />
                              <span style={{ width: 1, height: '100%', background: 'rgba(255,255,255,0.15)', borderRadius: 1 }} />
                            </div>
                          </div>
                          {moving && (
                            <motion.div
                              style={{ position: 'absolute', inset: 0, borderRadius: 6, border: '1px solid rgba(255,255,255,0.2)' }}
                              animate={{ opacity: [0.5, 0, 0.5], scale: [1, 1.3, 1] }}
                              transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
                            />
                          )}
                        </motion.div>
                      );
                    })()}
                  </div>
                </div>
                <div style={{ height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
                  <AnimatePresence>
                    {moving && selected !== null && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ color: '#fff', fontSize: 10 }}>
                        {tgtIdx > curIdx ? <FaArrowUp /> : <FaArrowDown />}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* ═══ RIGHT PANEL ═══ */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>

                {/* header */}
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 34, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
                    }}>
                      <FaBuilding style={{ color: '#a1a1aa', fontSize: 13 }} />
                    </div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: '#fafafa', lineHeight: 1.2 }}>{data.name}</div>
                      <div style={{ fontSize: 11, fontWeight: 500, color: '#71717a', lineHeight: 1.2, marginTop: 2 }}>{total} {total === 1 ? 'Floor' : 'Floors'}</div>
                    </div>
                  </div>
                  <button onClick={close} style={{
                    width: 30, height: 30, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', cursor: 'pointer', color: '#71717a',
                  }}>
                    <FaXmark style={{ fontSize: 12 }} />
                  </button>
                </div>

                {/* status bar */}
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{
                      width: 7, height: 7, borderRadius: '50%',
                      background: moving ? '#eab308' : '#22c55e',
                      boxShadow: moving ? '0 0 8px rgba(234,179,8,0.5)' : '0 0 8px rgba(34,197,94,0.5)',
                      transition: 'all 0.3s',
                    }} />
                    <span style={{ fontSize: 11, fontWeight: 500, color: '#71717a' }}>{moving ? 'In Transit' : 'Current Floor'}</span>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#d4d4d8', fontFamily: "'Roboto Mono', monospace" }}>
                    {floors[curIdx]?.label ?? '—'}
                  </span>
                </div>

                {/* floor list */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '6px 8px', maxHeight: 300 }}>
                  {floors.map((floor, i) => {
                    const cur = floor.current;
                    const sel = selected === floor.id;
                    const hov = hovered === floor.id;
                    const off = floor.locked || cur || moving;

                    let bg = 'transparent';
                    if (sel) bg = 'rgba(255,255,255,0.06)';
                    else if (hov && !off) bg = 'rgba(255,255,255,0.03)';

                    return (
                      <motion.button key={floor.id} disabled={off}
                        onClick={() => pick(floor)}
                        onMouseEnter={() => setHovered(floor.id)}
                        onMouseLeave={() => setHovered(null)}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: floor.locked ? 0.35 : 1, x: 0 }}
                        transition={{ duration: 0.25, delay: i * 0.04, ease: EASE }}
                        style={{
                          position: 'relative', display: 'flex', alignItems: 'center', width: '100%',
                          textAlign: 'left', padding: '9px 10px', borderRadius: 10, marginBottom: 2,
                          background: bg,
                          border: sel ? '1px solid rgba(255,255,255,0.1)' : '1px solid transparent',
                          cursor: off ? 'default' : 'pointer',
                          opacity: floor.locked ? 0.35 : 1,
                        }}
                      >
                        {/* number badge */}
                        <div style={{
                          width: 32, height: 32, borderRadius: 8, flexShrink: 0, marginRight: 10,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: cur || sel ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)',
                          border: cur || sel ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(255,255,255,0.06)',
                          transition: 'all 0.2s',
                        }}>
                          <span style={{
                            fontSize: 12, fontWeight: 700, color: cur || sel ? '#fafafa' : '#71717a',
                            fontFamily: "'Roboto Mono', monospace", transition: 'color 0.2s',
                          }}>{i + 1}</span>
                        </div>

                        {/* text */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{
                            fontSize: 13, fontWeight: 500, color: cur || sel ? '#fafafa' : '#d4d4d8',
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                            lineHeight: 1.3, transition: 'color 0.15s',
                          }}>{floor.label}</div>
                          <div style={{ fontSize: 11, color: '#71717a', lineHeight: 1.3, marginTop: 2 }}>
                            {cur ? 'You are here' : floor.locked ? 'Restricted' : 'Available'}
                          </div>
                        </div>

                        {/* right icon */}
                        <div style={{ width: 36, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                          {floor.locked ? (
                            <FaLock style={{ color: '#ef4444', fontSize: 10 }} />
                          ) : cur ? (
                            <span style={{
                              display: 'inline-flex', alignItems: 'center', gap: 4,
                              padding: '2px 7px', borderRadius: 5,
                              background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.18)',
                            }}>
                              <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#22c55e' }} />
                              <span style={{ fontSize: 9, fontWeight: 700, color: '#22c55e', textTransform: 'uppercase' }}>Here</span>
                            </span>
                          ) : sel ? (
                            <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                              <FaElevator style={{ color: '#fafafa', fontSize: 12 }} />
                            </motion.div>
                          ) : (
                            <FaChevronRight style={{ fontSize: 9, color: hov && !off ? '#a1a1aa' : '#3f3f46', transition: 'color 0.15s' }} />
                          )}
                        </div>

                        {sel && (
                          <motion.span style={{
                            position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)',
                            width: 3, height: 18, borderRadius: '0 3px 3px 0', background: '#fafafa',
                          }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.15 }} />
                        )}
                      </motion.button>
                    );
                  })}
                </div>

                {/* footer */}
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '8px 16px', borderTop: '1px solid rgba(255,255,255,0.06)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{
                      fontSize: 9, fontFamily: "'Roboto Mono', monospace", padding: '2px 5px',
                      borderRadius: 4, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', color: '#52525b',
                    }}>ESC</span>
                    <span style={{ fontSize: 10, color: '#3f3f46' }}>Close</span>
                  </div>
                  <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.08)' }}>nex_elevators</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* ═══ TRANSIT OVERLAY ═══ */}
          <AnimatePresence>
            {moving && (
              <motion.div style={{ position: 'fixed', inset: 0, zIndex: 55, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}
                initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.4, delay: 0.3 } }} exit={{ opacity: 0, transition: { duration: 0.4 } }}>
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.92)' }} />
                <motion.div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.5 }}>
                  <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}>
                    <div style={{
                      width: 46, height: 46, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                    }}>
                      <FaElevator style={{ color: '#fafafa', fontSize: 18 }} />
                    </div>
                  </motion.div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: '#fafafa' }}>Moving to {floors.find(f => f.id === selected)?.label}</div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[0, 1, 2].map(i => (
                      <motion.span key={i} style={{ width: 4, height: 4, borderRadius: '50%', background: '#71717a' }}
                        animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} />
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </AnimatePresence>
  );
}
