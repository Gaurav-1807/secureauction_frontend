import type { Config } from 'tailwindcss';

/** Option E "Marketplace" tokens — see ../docs/09-design-system.md. */
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: 'rgb(var(--background) / <alpha-value>)',
        'surface-alt': 'rgb(var(--surface-alt) / <alpha-value>)',
        border: 'rgb(var(--border) / <alpha-value>)',
        foreground: 'rgb(var(--foreground) / <alpha-value>)',
        'muted-foreground': 'rgb(var(--muted-foreground) / <alpha-value>)',
        'muted-2': 'rgb(var(--muted-2) / <alpha-value>)',
        primary: {
          lighter: 'rgb(var(--primary-lighter) / <alpha-value>)',
          DEFAULT: 'rgb(var(--primary-default) / <alpha-value>)',
          dark: 'rgb(var(--primary-dark) / <alpha-value>)',
          foreground: 'rgb(var(--primary-foreground) / <alpha-value>)',
        },
        warning: {
          lighter: 'rgb(var(--warning-lighter) / <alpha-value>)',
          DEFAULT: 'rgb(var(--warning-default) / <alpha-value>)',
        },
        danger: {
          lighter: 'rgb(var(--danger-lighter) / <alpha-value>)',
          DEFAULT: 'rgb(var(--danger-default) / <alpha-value>)',
        },
        info: {
          lighter: 'rgb(var(--info-lighter) / <alpha-value>)',
          DEFAULT: 'rgb(var(--info-default) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--ink) / <alpha-value>)',
          surface: 'rgb(var(--ink-surface) / <alpha-value>)',
          'surface-2': 'rgb(var(--ink-surface-2) / <alpha-value>)',
          border: 'rgb(var(--ink-border) / <alpha-value>)',
          foreground: 'rgb(var(--ink-foreground) / <alpha-value>)',
          muted: 'rgb(var(--ink-muted) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['var(--font-dmsans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-playfair)', 'Georgia', 'serif'],
      },
      borderRadius: { DEFAULT: '0px', none: '0px', full: '9999px' },
    },
  },
  plugins: [],
};
export default config;
