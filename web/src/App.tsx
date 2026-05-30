import { useEffect } from 'react';
import ElevatorPanel from './components/ElevatorPanel';
import AdminPanel from './components/AdminPanel';
import { isEnvBrowser } from './utils/misc';
import DevPanel from './components/DevPanel';
import { fetchNui } from './utils/fetchNui';
import { useNuiEvent } from './utils/useNuiEvent';
import { applyAccent } from './utils/theme';

export default function App() {
  // Pull the configured accent once on load. The client `init` callback
  // replies with { accent } from Config.Theme.AccentColor, which recolors every
  // "white" element across both panels. Each open message also carries the
  // accent, so the theme stays correct even if init is missed.
  useEffect(() => {
    if (isEnvBrowser()) return;
    fetchNui<{ accent?: string }>('init')
      .then((cfg) => applyAccent(cfg?.accent))
      .catch(() => {});
  }, []);

  // Live theme pushes (e.g. on config reload) recolor without reopening.
  useNuiEvent<{ accent?: string }>('config', (d) => applyAccent(d?.accent));

  return (
    <>
      <ElevatorPanel />
      <AdminPanel />
      {isEnvBrowser() && <DevPanel />}
    </>
  );
}
