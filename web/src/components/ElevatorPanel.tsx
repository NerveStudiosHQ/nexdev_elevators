import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNuiEvent } from '../utils/useNuiEvent';
import { fetchNui } from '../utils/fetchNui';
import { applyAccent } from '../utils/theme';
import { setLocale, t } from '../utils/locale';
import { spring, staggerContainer, fadeUp } from '../utils/motion';
import { FaXmark, FaLock, FaChevronRight, FaArrowUp, FaArrowDown, FaElevator } from 'react-icons/fa6';

interface ElevatorFloor { id: number; label: string; locked: boolean; current: boolean; }
interface ElevatorData { id: string; name: string; currentFloor: number; floors: ElevatorFloor[]; accent?: string; locale?: unknown; }

const EASE = [0.16, 1, 0.3, 1] as const;

export default function ElevatorPanel() {
  const [visible, setVisible] = useState(false);
  const [data, setData] = useState<ElevatorData | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [moving, setMoving] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);

  useNuiEvent<ElevatorData>('openElevator', (d) => {
    applyAccent(d?.accent);
    setLocale(d?.locale);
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

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="elevator-menu"
          className="absolute inset-0 flex items-center justify-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {/* Plain dim backdrop + click-out */}
          <div className="absolute inset-0 bg-black/55" onMouseDown={(e) => e.target === e.currentTarget && close()} />

          {/* ── Panel ── */}
          <motion.div
            className="nex-glass nex-edge-light relative flex w-[480px] rounded-[20px] overflow-hidden"
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8, transition: { duration: 0.18, ease: 'easeIn' } }}
            transition={{ type: 'spring', stiffness: 320, damping: 30, mass: 0.9 }}
          >
            {/* ═══ SHAFT ═══ */}
            <div className="relative z-10 w-[70px] flex-shrink-0 bg-black/40 border-r border-nex-border flex flex-col items-center pt-6 pb-4">
              <div className="relative flex-1 w-full flex justify-center">
                {/* track line */}
                <div className="relative w-0.5 h-full rounded-full bg-white/[0.07]">
                  {/* travelled segment glows toward the target */}
                  {floors.map((_, i) => {
                    const topPct = total > 1 ? (1 - i / (total - 1)) * 100 : 50;
                    const active = i === tgtIdx;
                    const size = active ? 9 : 6;
                    return (
                      <div key={i}
                        className={`absolute rounded-full transition-all duration-500 ${
                          active ? 'bg-white' : i === curIdx ? 'bg-white/30' : 'bg-white/[0.10]'
                        }`}
                        style={{
                          top: `${topPct}%`, left: 1,
                          width: size, height: size,
                          marginTop: -size / 2, marginLeft: -size / 2,
                          boxShadow: active ? '0 0 12px rgb(var(--nex-accent-rgb) / 0.55)' : 'none',
                        }}
                      />
                    );
                  })}

                  {/* animated elevator car */}
                  {(() => {
                    const carTopPct = total > 1 ? (1 - tgtIdx / (total - 1)) * 100 : 50;
                    return (
                      <motion.div
                        className="absolute" style={{ left: 1, marginLeft: -14, marginTop: -18 }}
                        initial={false}
                        animate={{ top: `${carTopPct}%` }}
                        transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
                      >
                        <div
                          className={`w-7 h-9 rounded-md border border-white/20 flex items-center justify-center transition-all duration-500 ${moving ? 'animate-car-pulse' : ''}`}
                          style={{
                            background: 'linear-gradient(180deg, rgb(var(--nex-accent-rgb) / 0.22), rgb(var(--nex-accent-rgb) / 0.06))',
                            boxShadow: moving ? '0 0 16px rgb(var(--nex-accent-rgb) / 0.30)' : '0 3px 10px rgba(0,0,0,0.4)',
                          }}
                        >
                          <div className="flex gap-0.5 h-1/2">
                            <span className="w-px h-full rounded-sm bg-white/30" />
                            <span className="w-1" />
                            <span className="w-px h-full rounded-sm bg-white/30" />
                          </div>
                        </div>
                        {moving && (
                          <motion.div
                            className="absolute inset-0 rounded-md border border-white/30"
                            animate={{ opacity: [0.5, 0, 0.5], scale: [1, 1.35, 1] }}
                            transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
                          />
                        )}
                      </motion.div>
                    );
                  })()}
                </div>
              </div>
              <div className="h-[18px] flex items-center justify-center mt-2">
                <AnimatePresence>
                  {moving && selected !== null && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-white text-[10px]">
                      {tgtIdx > curIdx ? <FaArrowUp /> : <FaArrowDown />}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* ═══ RIGHT PANEL ═══ */}
            <div className="relative z-10 flex-1 flex flex-col min-w-0">

              {/* header */}
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-nex-border">
                <div className="flex items-center gap-2.5">
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0, rotate: -12 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    transition={spring}
                    className="w-[34px] h-[34px] rounded-[10px] bg-gradient-accent flex items-center justify-center shadow-glow-accent"
                  >
                    <FaElevator className="text-accent-fg text-[14px]" />
                  </motion.div>
                  <div>
                    <div className="text-[14px] font-semibold text-nex-bright leading-tight tracking-tight">{data.name}</div>
                    <div className="text-[11px] font-medium text-nex-muted leading-tight mt-0.5">{total} {total === 1 ? t('elevator.floor_singular') : t('elevator.floor_plural')}</div>
                  </div>
                </div>
                <motion.button
                  whileHover={{ rotate: 90 }} whileTap={{ scale: 0.9 }} transition={spring}
                  onClick={close} className="nex-btn-ghost p-2" title={t('elevator.close')}
                >
                  <FaXmark className="text-[12px]" />
                </motion.button>
              </div>

              {/* status bar */}
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-nex-border bg-gradient-active">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-[7px] h-[7px] rounded-full bg-white transition-all duration-300 ${moving ? 'animate-glow-pulse' : ''}`}
                    style={{ boxShadow: '0 0 9px rgb(var(--nex-accent-rgb) / 0.7)' }}
                  />
                  <span className="text-[11px] font-medium text-nex-muted">{moving ? t('elevator.in_transit') : t('elevator.current_floor')}</span>
                </div>
                <span className="text-[12px] font-semibold text-nex-bright tabular-nums">{floors[curIdx]?.label ?? '—'}</span>
              </div>

              {/* floor list */}
              <motion.div
                variants={staggerContainer(0.05, 0.05)} initial="hidden" animate="show"
                className="flex-1 overflow-y-auto px-2.5 pt-2.5 pb-3 max-h-[380px]"
              >
                {floors.map((floor, i) => {
                  const cur = floor.current;
                  const sel = selected === floor.id;
                  const hov = hovered === floor.id;
                  const off = floor.locked || cur || moving;

                  return (
                    <motion.button
                      key={floor.id} variants={fadeUp} disabled={off}
                      onClick={() => pick(floor)}
                      onMouseEnter={() => setHovered(floor.id)}
                      onMouseLeave={() => setHovered(null)}
                      whileHover={!off ? { y: -1 } : undefined}
                      whileTap={!off ? { scale: 0.99 } : undefined}
                      transition={spring}
                      className={`group relative w-full text-left flex items-center gap-3 px-2.5 py-2.5 rounded-nex mb-1 border transition-colors duration-200 ${
                        sel ? 'border-transparent'
                        : off ? 'border-transparent cursor-default'
                        : 'border-nex-border hover:border-nex-border-light bg-white/[0.012] hover:bg-white/[0.04] cursor-pointer'
                      }`}
                      style={{ opacity: floor.locked ? 0.4 : 1 }}
                    >
                      {sel && (
                        <motion.span
                          layoutId="floor-active"
                          transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                          className="absolute inset-0 rounded-nex border border-white/25"
                          style={{
                            background: 'linear-gradient(120deg, rgb(var(--nex-accent-rgb) / 0.16), rgb(var(--nex-accent-rgb) / 0.04))',
                            boxShadow: '0 0 0 1px rgb(var(--nex-accent-rgb) / 0.25), 0 10px 28px -14px rgb(var(--nex-accent-rgb) / 0.6)',
                          }}
                        />
                      )}

                      {/* number badge */}
                      <div className={`relative z-10 w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center border transition-all duration-200 ${
                        cur || sel ? 'bg-white/[0.10] border-white/20' : 'bg-white/[0.03] border-nex-border'
                      }`}>
                        <span className={`text-[12px] font-bold tabular-nums transition-colors duration-200 ${cur || sel ? 'text-nex-bright' : 'text-nex-muted'}`}>{i + 1}</span>
                      </div>

                      {/* text */}
                      <div className="relative z-10 flex-1 min-w-0">
                        <div className={`text-[13px] font-medium truncate leading-tight transition-colors ${cur || sel ? 'text-nex-bright' : 'text-nex-text'}`}>{floor.label}</div>
                        <div className="text-[11px] text-nex-muted leading-tight mt-0.5">
                          {cur ? t('elevator.you_are_here') : floor.locked ? t('elevator.restricted') : t('elevator.available')}
                        </div>
                      </div>

                      {/* right icon */}
                      <div className="relative z-10 w-9 flex-shrink-0 flex items-center justify-end">
                        {floor.locked ? (
                          <FaLock className="text-nex-subtle text-[10px]" />
                        ) : cur ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] bg-white/[0.08] border border-white/20">
                            <span className="w-[5px] h-[5px] rounded-full bg-white" />
                            <span className="text-[9px] font-bold text-nex-bright uppercase">{t('elevator.here')}</span>
                          </span>
                        ) : sel ? (
                          <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                            <FaElevator className="text-white text-[12px]" />
                          </motion.div>
                        ) : (
                          <FaChevronRight className={`text-[9px] transition-all duration-150 ${hov && !off ? 'text-nex-subtle translate-x-0.5' : 'text-nex-dim'}`} />
                        )}
                      </div>

                      {sel && (
                        <motion.span
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[18px] rounded-r-[3px] bg-white"
                          initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.15 }}
                        />
                      )}
                    </motion.button>
                  );
                })}
              </motion.div>
            </div>
          </motion.div>

          {/* ═══ TRANSIT OVERLAY ═══ */}
          <AnimatePresence>
            {moving && (
              <motion.div
                className="fixed inset-0 z-[55] flex items-center justify-center pointer-events-none"
                initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.4, delay: 0.3 } }} exit={{ opacity: 0, transition: { duration: 0.4 } }}
              >
                <div className="absolute inset-0 bg-black/[0.92]" />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: 'radial-gradient(ellipse 600px 500px at 50% 50%, rgb(var(--nex-accent-rgb) / 0.10), transparent 60%)' }}
                />
                <motion.div
                  className="relative flex flex-col items-center gap-3.5"
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.5 }}
                >
                  <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}>
                    <div className="w-[52px] h-[52px] rounded-[14px] bg-gradient-accent flex items-center justify-center shadow-glow-accent animate-glow-pulse">
                      <FaElevator className="text-accent-fg text-[20px]" />
                    </div>
                  </motion.div>
                  <div className="text-[13px] font-semibold text-nex-bright">{t('elevator.moving_to', floors.find(f => f.id === selected)?.label ?? '')}</div>
                  <div className="flex gap-1">
                    {[0, 1, 2].map(i => (
                      <motion.span key={i} className="w-1 h-1 rounded-full bg-white"
                        animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} />
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
