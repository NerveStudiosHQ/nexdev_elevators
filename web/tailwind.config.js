/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Accent plumbing (Config.Theme.AccentColor). Defaults to white so the
        // stock look is exactly the nexdev_watermark black-and-white system;
        // every text-white / bg-white / border-white utility follows this.
        white: 'rgb(var(--nexdev-accent-rgb, 255 255 255) / <alpha-value>)',
        // Readable foreground that sits ON an accent fill (primary buttons,
        // tiles). Black for light accents, white for dark — set at runtime.
        'accent-fg': 'rgb(var(--nexdev-accent-fg, 9 9 11) / <alpha-value>)',
        // Mantine dark scale, copied from nexdev_watermark:
        //   #1a1b1e body · #141517 dark.8 · #25262b dark.6 (surfaces/inputs)
        //   #2c2e33 dark.5 (dividers/hover) · #373a40 dark.4 (borders)
        //   #c1c2c5 text · #909296 dimmed · #ffffff accent
        nexdev: {
          bg: '#1a1b1e',
          dark: '#141517',
          surface: '#25262b',
          line: '#2c2e33',
          border: '#373a40',
          text: '#c1c2c5',
          muted: '#909296',
          danger: '#fa5252',
        },
      },
    },
  },
  plugins: [],
};
