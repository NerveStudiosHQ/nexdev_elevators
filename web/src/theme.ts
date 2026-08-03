import { createTheme, alpha, type Theme } from '@mui/material/styles';

// ─────────────────────────────────────────────────────────────
// MUI theme for the elevator NUI.
//
// The palette is the house dark scale; everything that reads as "brand" is
// driven by `accent` (Config.Theme.AccentColor), which is passed in at runtime
// so the whole theme — buttons, ripples, focus rings, selected rows, progress
// bars — recolors from a single value.
//
// Typography is Nexa Book throughout (see index.css). It ships as a single
// weight, so hierarchy is built from SIZE, COLOR and LETTER-SPACING rather than
// bold — and every fontWeight is pinned to 400 so the browser never synthesizes
// a fake bold, which smears a Book-weight geometric face.
//
// Being geometric with a modest x-height, it also needs slightly larger sizes
// and a touch of positive tracking at small sizes to stay crisp.
// ─────────────────────────────────────────────────────────────

export const FONT = '"Nexa Book", "Segoe UI", system-ui, sans-serif';

/**
 * Nexa Book is a light single-weight face, so it renders thin and washes out
 * against a dark panel. `-webkit-text-stroke` outlines each glyph in its own
 * color, thickening the strokes evenly — the clean way to add weight when
 * there is no bold cut, and far better than letting the browser fake one
 * (synthetic bold blurs a geometric face at UI sizes).
 *
 * It is inherited, so setting it once on the root covers everything. Raise for
 * heavier text, drop to 0 to return to the raw face.
 */
export const TEXT_STROKE = '0.3px';
/** Small text needs proportionally less or it turns muddy. */
export const TEXT_STROKE_SMALL = '0.18px';

// Surface stack, darkest → lightest.
export const SURFACE = {
  well: '#0e0f11',
  chrome: '#141517',
  paper: '#1a1b1e',
  raised: '#212227',
  card: '#25262b',
  line: '#2c2e33',
  border: '#373a40',
};

function parseColor(color: string): [number, number, number] {
  let h = String(color ?? '').trim();
  if (h.startsWith('#')) {
    h = h.slice(1);
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    if (h.length === 6) {
      const [r, g, b] = [h.slice(0, 2), h.slice(2, 4), h.slice(4, 6)].map((p) => parseInt(p, 16));
      if (![r, g, b].some(Number.isNaN)) return [r, g, b];
    }
    return [255, 255, 255];
  }
  const parts = h.split(/[\s,]+/).map(Number);
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) return [parts[0], parts[1], parts[2]];
  return [255, 255, 255];
}

const toHex = (rgb: [number, number, number]) =>
  '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

// WCAG relative luminance — decides whether text on an accent fill is black.
function luminance([r, g, b]: [number, number, number]): number {
  const s = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
}

const mix = (rgb: [number, number, number], target: number, amount: number): [number, number, number] =>
  rgb.map((v) => v + (target - v) * amount) as [number, number, number];

/** Normalizes any accepted accent format to a hex string. */
export function normalizeAccent(color?: string | null): string {
  return toHex(parseColor(color || '#FFFFFF'));
}

export function buildTheme(accent: string): Theme {
  const rgb = parseColor(accent);
  const main = toHex(rgb);
  const light = toHex(mix(rgb, 255, 0.24));
  const dark = toHex(mix(rgb, 0, 0.26));
  const contrastText = luminance(rgb) > 0.45 ? '#09090b' : '#fafafa';

  const theme = createTheme({
    palette: {
      mode: 'dark',
      primary: { main, light, dark, contrastText },
      error: { main: '#fa5252', light: '#ff6b6b', dark: '#e03131', contrastText: '#fff' },
      success: { main: '#51cf66', dark: '#37b24d', contrastText: '#08130a' },
      warning: { main: '#fcc419', dark: '#f59f00', contrastText: '#191400' },
      background: { default: SURFACE.chrome, paper: SURFACE.paper },
      // Brighter than the old scale: a thin face needs more contrast to read,
      // and the previous secondary (#909296) was the main "barely visible" text.
      text: {
        primary: '#f2f4f7',
        secondary: '#adb2ba',
        disabled: alpha('#adb2ba', 0.62),
      },
      divider: SURFACE.line,
      action: {
        hover: alpha('#ffffff', 0.05),
        selected: alpha(main, 0.14),
        disabledOpacity: 0.4,
      },
    },

    shape: { borderRadius: 5 },

    typography: {
      fontFamily: FONT,
      // Single-weight face: never let MUI ask for 500/700 or the browser fakes it.
      fontWeightLight: 400,
      fontWeightRegular: 400,
      fontWeightMedium: 400,
      fontWeightBold: 400,

      h4: { letterSpacing: 'normal', fontSize: '1.34rem', lineHeight: 1.3 },
      h5: { letterSpacing: 'normal', fontSize: '1.14rem', lineHeight: 1.32 },
      h6: { letterSpacing: 'normal', fontSize: '1rem', lineHeight: 1.35 },
      subtitle1: { letterSpacing: 'normal', fontSize: '0.92rem', lineHeight: 1.4 },
      subtitle2: { letterSpacing: 'normal', fontSize: '0.84rem', lineHeight: 1.4 },
      button: { textTransform: 'none', letterSpacing: 'normal', fontSize: '0.85rem' },
      // Section labels. Plain sentence case, no tracking — they read as
      // labels through color (text.secondary) and size alone. Sized up from
      // the old caps treatment so they still hold their own without it.
      overline: {
        fontSize: '0.76rem',
        textTransform: 'none',
        letterSpacing: 'normal',
        lineHeight: 1.5,
      },
      body1: { letterSpacing: 'normal', fontSize: '0.87rem', lineHeight: 1.55 },
      body2: { letterSpacing: 'normal', fontSize: '0.81rem', lineHeight: 1.5 },
      caption: { letterSpacing: 'normal', fontSize: '0.775rem', lineHeight: 1.45 },
    },
  });

  // Portals must land inside #root: main.tsx applies a resolution `zoom` there,
  // and anything rendered to document.body would escape that scaling.
  const container = () => document.getElementById('root') as HTMLElement;

  return createTheme(theme, {
    components: {
      MuiPopper: { defaultProps: { container } },
      MuiPopover: { defaultProps: { container } },
      MuiModal: { defaultProps: { container } },

      MuiCssBaseline: {
        styleOverrides: {
          // CssBaseline paints body with palette.background.default, which
          // would make the NUI opaque and hide the game behind it.
          'html, body, #root': { backgroundColor: 'transparent' },
          // Inherited glyph weight for the single-weight face (see TEXT_STROKE).
          body: { WebkitTextStrokeWidth: TEXT_STROKE },
          // Caption/overline sizes get a lighter stroke so they stay legible.
          '.MuiTypography-caption, .MuiTypography-overline, .MuiFormHelperText-root': {
            WebkitTextStrokeWidth: TEXT_STROKE_SMALL,
          },
          '*::-webkit-scrollbar': { width: 6, height: 6 },
          '*::-webkit-scrollbar-track': { background: 'transparent' },
          '*::-webkit-scrollbar-thumb': {
            borderRadius: 2,
            background: alpha('#ffffff', 0.12),
            '&:hover': { background: alpha('#ffffff', 0.2) },
          },
        },
      },

      MuiPaper: {
        styleOverrides: {
          // MUI's dark mode lightens Paper with a translucent overlay per
          // elevation; the design wants flat surfaces with real shadows.
          root: { backgroundImage: 'none' },
          outlined: { borderColor: SURFACE.border, backgroundColor: SURFACE.card },
        },
      },

      MuiAppBar: {
        defaultProps: { elevation: 0, color: 'transparent' },
        styleOverrides: {
          root: {
            backgroundColor: SURFACE.chrome,
            borderBottom: `1px solid ${SURFACE.line}`,
            backgroundImage: 'none',
          },
        },
      },

      MuiToolbar: {
        styleOverrides: {
          root: { minHeight: 60, '@media (min-width:600px)': { minHeight: 60 } },
        },
      },

      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 5, paddingInline: 17 },
          sizeSmall: { paddingInline: 13, fontSize: '0.79rem', minHeight: 33 },
          sizeMedium: { minHeight: 39 },
          contained: {
            boxShadow: `0 2px 14px ${alpha(main, 0.28)}`,
            '&:hover': { boxShadow: `0 4px 20px ${alpha(main, 0.36)}` },
          },
          outlined: {
            borderColor: SURFACE.border,
            backgroundColor: SURFACE.card,
            color: theme.palette.text.primary,
            '&:hover': { borderColor: alpha(main, 0.5), backgroundColor: SURFACE.line },
          },
          text: { color: theme.palette.text.secondary, '&:hover': { color: theme.palette.text.primary } },
        },
      },

      MuiIconButton: {
        styleOverrides: {
          root: {
            borderRadius: 5,
            color: theme.palette.text.secondary,
            transition: 'background-color .15s, color .15s',
            '&:hover': { color: main, backgroundColor: alpha('#ffffff', 0.06) },
          },
        },
      },

      MuiChip: {
        styleOverrides: {
          root: { fontFamily: FONT, borderRadius: 4, fontWeight: 400 },
          sizeSmall: { height: 24, fontSize: '0.73rem' },
          label: { paddingInline: 10 },
          icon: { marginLeft: 9, marginRight: -3, color: 'inherit', opacity: 0.7 },
          deleteIcon: { marginRight: 6 },
          outlined: { borderColor: SURFACE.border, backgroundColor: alpha('#000', 0.25) },
          filledPrimary: { color: contrastText, fontFamily: FONT },
        },
      },

      MuiAvatar: {
        styleOverrides: {
          root: {
            borderRadius: 5,
            fontFamily: FONT,
            fontSize: '0.85rem',
            backgroundColor: SURFACE.raised,
            color: theme.palette.text.secondary,
            border: `1px solid ${SURFACE.border}`,
          },
        },
      },

      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 5,
            border: '1px solid transparent',
            transition: 'background-color .15s, border-color .15s',
            '&:hover': { backgroundColor: alpha('#ffffff', 0.045), borderColor: SURFACE.border },
            '&.Mui-selected': {
              backgroundColor: alpha(main, 0.13),
              borderColor: alpha(main, 0.42),
              '&:hover': { backgroundColor: alpha(main, 0.18) },
            },
            '&.Mui-disabled': { opacity: 0.42 },
          },
        },
      },

      MuiListItemText: {
        styleOverrides: {
          primary: { fontFamily: FONT, fontSize: '0.89rem' },
          secondary: { fontFamily: FONT, fontSize: '0.78rem', color: '#9ca1a8' },
        },
      },

      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 5,
            backgroundColor: SURFACE.card,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.045), inset 0 -1px 0 rgba(0,0,0,0.35)',
            fontFamily: FONT,
            fontSize: '0.86rem',
            '& .MuiOutlinedInput-notchedOutline': { borderColor: SURFACE.border },
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: alpha(main, 0.4) },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 1, borderColor: main },
          },
          input: { paddingBlock: 0, height: 40, boxSizing: 'border-box' },
        },
      },

      MuiInputLabel: {
        styleOverrides: {
          root: {
            fontFamily: FONT,
            fontSize: '0.86rem',
            color: theme.palette.text.secondary,
            '&.Mui-focused': { color: main },
            '&.MuiInputLabel-outlined.MuiInputLabel-sizeSmall:not(.MuiInputLabel-shrink)': {
              transform: 'translate(14px, 10px) scale(1)',
            },
          },
        },
      },

      MuiFormHelperText: {
        styleOverrides: { root: { fontFamily: FONT, fontSize: '0.74rem', marginLeft: 14, marginRight: 0, marginTop: 5 } },
      },

      MuiTooltip: {
        defaultProps: { arrow: true, enterDelay: 350 },
        styleOverrides: {
          tooltip: {
            fontFamily: FONT,
            fontSize: '0.775rem',
            backgroundColor: SURFACE.well,
            border: `1px solid ${SURFACE.border}`,
            padding: '5px 9px',
            borderRadius: 4,
          },
          arrow: { color: SURFACE.well, '&::before': { border: `1px solid ${SURFACE.border}` } },
        },
      },

      MuiDivider: { styleOverrides: { root: { borderColor: SURFACE.line } } },

      MuiLinearProgress: {
        styleOverrides: {
          root: { height: 3, borderRadius: 2, backgroundColor: alpha(main, 0.16) },
          bar: { borderRadius: 2 },
        },
      },

      MuiDialog: {
        defaultProps: { container },
        styleOverrides: {
          paper: {
            backgroundColor: SURFACE.paper,
            border: `1px solid ${SURFACE.border}`,
            borderRadius: 10,
            backgroundImage: 'none',
            boxShadow: '0 24px 70px rgba(0,0,0,.7)',
          },
        },
      },

      MuiDialogTitle: { styleOverrides: { root: { fontFamily: FONT, fontSize: '1.06rem', paddingBottom: 8 } } },

      MuiAlert: {
        styleOverrides: {
          root: { fontFamily: FONT, fontSize: '0.83rem', borderRadius: 5, alignItems: 'center' },
          standardSuccess: { backgroundColor: '#12261a', border: '1px solid #2b5133', color: '#8ce99a' },
          standardError: { backgroundColor: '#2a1416', border: '1px solid #5c2b2f', color: '#ffa8a8' },
        },
      },

      MuiTouchRipple: { styleOverrides: { child: { backgroundColor: alpha(main, 0.5) } } },
    },
  });
}
