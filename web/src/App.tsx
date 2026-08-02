import { useEffect, useMemo, useState } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

import ElevatorPanel from '@/components/ElevatorPanel';
import AdminPanel from '@/components/AdminPanel';
import TextUI from '@/components/TextUI';
import DevPanel from '@/components/DevPanel';
import { isEnvBrowser } from '@/utils/misc';
import { fetchNui } from '@/utils/fetchNui';
import { useNuiEvent } from '@/utils/useNuiEvent';
import { setLocale } from '@/utils/locale';
import { buildTheme, normalizeAccent } from '@/theme';

export default function App() {
  // Config.Theme.AccentColor drives the whole MUI palette, so it lives here and
  // the theme is rebuilt whenever it changes. Every payload that can carry an
  // accent is listened to, so the color is right no matter which arrives first.
  const [accent, setAccent] = useState('#FFFFFF');
  const theme = useMemo(() => buildTheme(accent), [accent]);

  const apply = (d?: { accent?: string; locale?: unknown } | unknown) => {
    const payload = (Array.isArray(d) ? null : d) as { accent?: string; locale?: unknown } | null;
    if (payload?.accent) setAccent(normalizeAccent(payload.accent));
    if (payload?.locale) setLocale(payload.locale);
  };

  useEffect(() => {
    if (isEnvBrowser()) return;
    fetchNui<{ accent?: string; locale?: unknown }>('init').then(apply).catch(() => {});
  }, []);

  useNuiEvent('config', apply);
  useNuiEvent('openElevator', apply);
  useNuiEvent('openAdmin', apply);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ElevatorPanel />
      <AdminPanel />
      <TextUI />
      {isEnvBrowser() && <DevPanel />}
    </ThemeProvider>
  );
}
