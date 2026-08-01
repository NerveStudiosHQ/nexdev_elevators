import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNuiEvent } from '../utils/useNuiEvent';
import { fetchNui } from '../utils/fetchNui';
import { applyAccent } from '../utils/theme';
import { setLocale, t } from '../utils/locale';
import { EASE, panelIn, tabSwap, fadeIn } from '../utils/motion';
import { FaXmark, FaLock, FaChevronRight, FaArrowUp, FaArrowDown, FaElevator } from 'react-icons/fa6';

interface ElevatorFloor { id: number; label: string; locked: boolean; current: boolean; }
interface ElevatorData { id: string; name: string; currentFloor: number; floors: ElevatorFloor[]; accent?: string; locale?: unknown; }

export default function ElevatorPanel() {
  const [visible, setVisible] = useState(false);
  const [data, setData] = useState<ElevatorData | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [moving, setMoving] = useState(false);

  useNuiEvent<ElevatorData>('openElevator', (d) => {
    applyAccent(d?.accent);
    setLocale(d?.locale);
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
  const curIdx = floors.findIndex(f => f.current);
  const tgtIdx = selected !== null ? floors.findIndex(f => f.id === selected) : curIdx;
  const carTopPct = total > 1 ? (1 - tgtIdx / (total - 1)) * 100 : 50;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="elevator-menu"
          className="absolute inset-0 flex items-center justify-center p-6"
          variants={fadeIn} initial="hidden" animate="show" exit="exit"
        >
          {/* Dim backdrop (visual only — closing is X button / Escape) */}
          <div className="absolute inset-0 bg-black/55" />

          {/* ── Panel (fades out while in transit so only the vignette overlay shows) ── */}
          <motion.div
            className="nexdev-panel relative flex w-[480px] max-w-full overflow-hidden"
            variants={panelIn} initial="hidden" exit="exit"
            animate={moving
              ? { opacity: 0, scale: 0.98, y: 8, transition: { duration: 0.3, ease: 'easeIn', delay: 0.15 } }
              : 'show'}
          >
            {/* ═══ SHAFT (chrome band + recessed track well) ═══ */}
            <div className="w-[64px] flex-shrink-0 bg-nexdev-dark border-r border-nexdev-line flex flex-col items-center pt-5 pb-4">
              <div className="nexdev-inset relative flex-1 w-[22px] rounded-full border border-nexdev-line">
                {/* floor stop dots */}
                {floors.map((_, i) => {
                  const topPct = total > 1 ? (1 - i / (total - 1)) * 100 : 50;
                  const active = i === tgtIdx;
                  const size = active ? 7 : 5;
                  return (
                    <div key={i}
                      className={`absolute left-1/2 rounded-full transition-all duration-500 ${
                        active ? 'bg-white' : i === curIdx ? 'bg-white/40' : 'bg-nexdev-border'
                      }`}
                      style={{
                        top: `${topPct}%`,
                        width: size, height: size,
                        marginTop: -size / 2, marginLeft: -size / 2,
                        boxShadow: active ? '0 0 8px rgb(var(--nexdev-accent-rgb) / 0.6)' : 'none',
                      }}
                    />
                  );
                })}

                {/* travelling car */}
                <motion.div
                  className="absolute left-1/2"
                  style={{ marginLeft: -7, marginTop: -11 }}
                  initial={false}
                  animate={{ top: `${carTopPct}%` }}
                  transition={{ duration: 0.8, ease: EASE }}
                >
                  <div className="nexdev-tile w-[14px] h-[22px] rounded-[5px]">
                    <div className="flex gap-[3px]">
                      <span className="w-px h-[10px] rounded-full bg-black/30" />
                      <span className="w-px h-[10px] rounded-full bg-black/30" />
                    </div>
                  </div>
                  {moving && (
                    <div className="nexdev-blink absolute -inset-[3px] rounded-[7px] border border-white/40" />
                  )}
                </motion.div>
              </div>

              {/* direction arrow slot (fixed height so the track never jumps) */}
              <div className="h-[18px] mt-2.5 flex items-center justify-center">
                {moving && selected !== null && (
                  <div className="nexdev-fade-in nexdev-blink text-white text-[10px]">
                    {tgtIdx > curIdx ? <FaArrowUp /> : <FaArrowDown />}
                  </div>
                )}
              </div>
            </div>

            {/* ═══ RIGHT COLUMN ═══ */}
            <div className="flex-1 flex flex-col min-w-0">

              {/* header (chrome band) */}
              <div className="flex items-center justify-between gap-3 h-[56px] px-4 border-b border-nexdev-line bg-nexdev-dark flex-shrink-0">
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-white leading-tight truncate">{data.name}</div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-nexdev-muted leading-none">
                    <span
                      className="h-[5px] w-[5px] rounded-full flex-shrink-0 bg-white"
                      style={{ boxShadow: '0 0 6px rgb(var(--nexdev-accent-rgb) / 0.5)' }}
                    />
                    {total} {total === 1 ? t('elevator.floor_singular') : t('elevator.floor_plural')}
                  </div>
                </div>
                <div onClick={close} className="nexdev-icon-btn flex-shrink-0" title={t('elevator.close')}>
                  <FaXmark className="text-[14px]" />
                </div>
              </div>

              {/* status strip (recessed chrome inset on the body) */}
              <div className="mx-3 mt-3 h-10 px-3 rounded-[8px] bg-nexdev-dark border border-nexdev-line flex items-center justify-between gap-3 flex-shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-[6px] h-[6px] rounded-full flex-shrink-0 ${moving ? 'bg-white nexdev-blink' : 'bg-white/40'}`} />
                  <span className="text-[12px] font-medium text-nexdev-muted truncate">{moving ? t('elevator.in_transit') : t('elevator.current_floor')}</span>
                </div>
                <span className="text-[12px] font-semibold text-white tabular-nums truncate">{floors[curIdx]?.label ?? '—'}</span>
              </div>

              {/* floor list (raised cards on the body) */}
              <motion.div
                variants={tabSwap} initial="hidden" animate="show"
                className="flex-1 overflow-y-auto p-3 flex flex-col gap-1.5 max-h-[380px]"
              >
                {floors.map((floor, i) => {
                  const cur = floor.current;
                  const sel = selected === floor.id;
                  const off = floor.locked || cur || moving;

                  return (
                    <button
                      key={floor.id} disabled={off}
                      onClick={() => pick(floor)}
                      className={`group w-full text-left flex items-center gap-3 px-3 py-2 min-h-[52px] rounded-[8px] border transition-colors ${
                        sel ? 'bg-nexdev-line border-white/40'
                        : cur ? 'bg-nexdev-line border-nexdev-border'
                        : 'bg-nexdev-surface border-nexdev-border'
                      } ${!off ? 'hover:bg-nexdev-line cursor-pointer' : ''} ${floor.locked ? 'opacity-45' : ''}`}
                      style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)' }}
                    >
                      {/* number tile (dark inset, accent when active) */}
                      <div className={`w-9 h-9 rounded-[6px] flex-shrink-0 flex items-center justify-center ${
                        cur || sel ? 'nexdev-tile' : 'bg-nexdev-bg border border-nexdev-border'
                      }`}>
                        <span className={`text-[13px] font-semibold tabular-nums ${cur || sel ? '' : 'text-nexdev-muted'}`}>{i + 1}</span>
                      </div>

                      {/* text */}
                      <div className="flex-1 min-w-0">
                        <div className={`text-[14px] font-medium truncate leading-tight ${cur || sel ? 'text-white' : 'text-nexdev-text'}`}>{floor.label}</div>
                        <div className="text-[12px] text-nexdev-muted leading-tight mt-1">
                          {cur ? t('elevator.you_are_here') : floor.locked ? t('elevator.restricted') : t('elevator.available')}
                        </div>
                      </div>

                      {/* right slot */}
                      <div className="flex-shrink-0 flex items-center justify-end min-w-[20px]">
                        {floor.locked ? (
                          <FaLock className="text-nexdev-muted text-[11px]" />
                        ) : cur ? (
                          <span className="h-6 px-2 rounded-[6px] bg-nexdev-dark border border-nexdev-border inline-flex items-center gap-1.5">
                            <span className="w-[5px] h-[5px] rounded-full bg-white" style={{ boxShadow: '0 0 6px rgb(var(--nexdev-accent-rgb) / 0.5)' }} />
                            <span className="text-[11px] font-medium text-nexdev-text leading-none">{t('elevator.here')}</span>
                          </span>
                        ) : sel ? (
                          <FaElevator className="nexdev-fade-in text-white text-[13px]" />
                        ) : (
                          <FaChevronRight className="text-[10px] text-nexdev-muted opacity-0 group-hover:opacity-100 transition-all group-hover:translate-x-0.5" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </motion.div>
            </div>
          </motion.div>

          {/* ═══ TRANSIT OVERLAY ═══ */}
          <AnimatePresence>
            {moving && (
              <motion.div
                className="absolute inset-0 z-[55] flex items-center justify-center pointer-events-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 0.28, ease: EASE, delay: 0.3 } }}
                exit={{ opacity: 0, transition: { duration: 0.14, ease: 'easeIn' } }}
              >
                {/* fullscreen vignette — light center, darkened edges, no card */}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse 62% 52% at 50% 50%, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.4) 55%, rgba(0,0,0,0.72) 100%)',
                  }}
                />
                <motion.div
                  className="relative flex flex-col items-center"
                  variants={panelIn} initial="hidden" animate="show"
                  transition={{ delay: 0.4 }}
                >
                  <div className="nexdev-tile h-10 w-10 rounded-[10px]">
                    <FaElevator className="text-[16px]" />
                  </div>
                  <div
                    className="mt-3.5 text-[14px] font-semibold text-white"
                    style={{ textShadow: '0 2px 12px rgba(0,0,0,0.8)' }}
                  >
                    {t('elevator.moving_to', floors.find(f => f.id === selected)?.label ?? '')}
                  </div>
                  <div className="mt-3 flex items-center gap-1.5">
                    {[0, 1, 2].map(i => (
                      <span key={i} className="nexdev-blink w-[5px] h-[5px] rounded-full bg-white"
                        style={{ animationDelay: `${i * 0.2}s`, boxShadow: '0 1px 6px rgba(0,0,0,0.6)' }} />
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
