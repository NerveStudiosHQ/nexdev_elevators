import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/index.css';
import App from '@/App';
import { isEnvBrowser } from '@/utils/misc';

// ── Resolution scaling ──────────────────────────────────────────────
// The UI is designed on a 1080p-tall logical canvas; the whole root is
// zoomed by (screen height / 1080) so every panel keeps the exact same
// on-screen proportion at 720p, 1080p, 1440p, 4K, ultrawide, etc.
// Width is derived from the aspect ratio so the canvas always fills the
// screen edge-to-edge. CEF supports the non-standard `zoom` natively.
const DESIGN_HEIGHT = 1080;
function applyUiScale() {
  const root = document.getElementById('root');
  if (!root) return;
  const s = window.innerHeight / DESIGN_HEIGHT;
  root.style.setProperty('zoom', String(s));
  root.style.height = `${DESIGN_HEIGHT}px`;
  root.style.width = `${Math.round(window.innerWidth / s)}px`;
}
applyUiScale();
window.addEventListener('resize', applyUiScale);

if (isEnvBrowser()) {
  // Dev-only vignette (same as the watermark's .browser-bg) so the panels are
  // visible outside the game; in FiveM the page stays transparent.
  document.getElementById('root')!.classList.add('browser-bg');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
