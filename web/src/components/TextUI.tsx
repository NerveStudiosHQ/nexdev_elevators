import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNuiEvent } from '../utils/useNuiEvent';
import { FaElevator, FaLocationCrosshairs } from 'react-icons/fa6';

// Built-in replacement for ox_lib's textUI: owned by this resource's NUI, so
// no other resource can hide it or race it. Shown/hidden by the Lua client
// via `showTextUI` / `hideTextUI` messages (see Bridge.ShowTextUI).

interface TextUIData { text?: string; icon?: string }

// Icon names arrive from Config.Icons (FontAwesome identifiers).
const ICONS: Record<string, React.ReactNode> = {
  'elevator': <FaElevator />,
  'location-crosshairs': <FaLocationCrosshairs />,
};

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
    .filter(s => s.key || s.label);
}

export default function TextUI() {
  const [data, setData] = useState<TextUIData | null>(null);

  useNuiEvent<TextUIData>('showTextUI', (d) => setData(d?.text ? d : null));
  useNuiEvent('hideTextUI', () => setData(null));

  const segments = data?.text ? parse(data.text) : [];
  const icon = data?.icon ? ICONS[data.icon] : null;

  return (
    <AnimatePresence>
      {data && segments.length > 0 && (
        <motion.div
          key="textui"
          className="absolute bottom-16 left-1/2 z-40 pointer-events-none"
          initial={{ opacity: 0, y: 8, x: '-50%' }}
          animate={{ opacity: 1, y: 0, x: '-50%', transition: { duration: 0.18, ease: 'easeOut' } }}
          exit={{ opacity: 0, y: 8, x: '-50%', transition: { duration: 0.14, ease: 'easeIn' } }}
        >
          <div className="nexdev-badge flex items-center h-11 px-3 rounded-[10px]">
            {icon && <span className="relative mr-2.5 text-nexdev-muted text-[13px] flex-shrink-0">{icon}</span>}
            {segments.map((s, i) => (
              <div key={i} className="relative flex items-center">
                {i > 0 && <span className="w-px h-4 bg-white/10 mx-3" />}
                {s.key && (
                  <span className="nexdev-tile h-7 min-w-[28px] px-2 rounded-[6px] text-[12px] font-semibold leading-none">
                    {s.key}
                  </span>
                )}
                {s.label && (
                  <span className={`text-[13px] font-medium text-nexdev-text whitespace-nowrap ${s.key ? 'ml-2' : ''}`}>
                    {s.label}
                  </span>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
