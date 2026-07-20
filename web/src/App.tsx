import { useEffect } from 'react';
import ElevatorPanel from './components/ElevatorPanel';
import AdminPanel from './components/AdminPanel';
import TextUI from './components/TextUI';
import { isEnvBrowser } from './utils/misc';
import DevPanel from './components/DevPanel';
import { fetchNui } from './utils/fetchNui';
import { useNuiEvent } from './utils/useNuiEvent';
import { applyAccent } from './utils/theme';
import { setLocale } from './utils/locale';

export default function App() {
  // Pull the configured accent + locale once on load. The client `init`
  // callback replies with { accent, locale }: the accent (from
  // Config.Theme.AccentColor) recolors every "white" element across both
  // panels, and the locale carries the active UI strings. Each open message
  // also carries both, so they stay correct even if init is missed.
  useEffect(() => {
    if (isEnvBrowser()) return;
    fetchNui<{ accent?: string; locale?: unknown }>('init')
      .then((cfg) => {
        applyAccent(cfg?.accent);
        setLocale(cfg?.locale);
      })
      .catch(() => {});
  }, []);

  // Live theme pushes (e.g. on config reload) recolor without reopening.
  useNuiEvent<{ accent?: string }>('config', (d) => applyAccent(d?.accent));

  return (
    <>
      <ElevatorPanel />
      <AdminPanel />
      <TextUI />
      {isEnvBrowser() && <DevPanel />}
    </>
  );
}
