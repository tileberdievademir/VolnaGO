import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        editorial: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      colors: {
        // Refined Botanical Sage & Deep Pine-Jade palette (calm, editorial, never neon)
        brand: {
          50: '#F2F7F4',
          100: '#DFECE5',
          200: '#C1D9CD',
          300: '#95BFA9',
          400: '#6AA188',
          500: '#49866C',
          600: '#356C56',
          700: '#2A5745',
          800: '#234638',
          900: '#1D392E',
          950: '#10211B',
        },
        // Soft Champagne Gold accent (warm editorial complement to sage green)
        accent: {
          50: '#FBF8F1',
          100: '#F5ECD9',
          400: '#D8A95B',
          500: '#C28D3E',
          600: '#A5722B',
        },
        surface: {
          DEFAULT: 'var(--surface-card)',
          page: 'var(--surface-page)',
          muted: 'var(--surface-muted)',
          subtle: 'var(--surface-subtle)',
          border: 'var(--surface-border)',
        },
        ink: {
          DEFAULT: 'var(--ink-primary)',
          secondary: 'var(--ink-secondary)',
          muted: 'var(--ink-muted)',
        },
      },
      boxShadow: {
        card: '0 4px 20px -4px rgba(20, 33, 28, 0.07), 0 1px 3px rgba(20, 33, 28, 0.04)',
        'card-hover': '0 18px 36px -10px rgba(53, 108, 86, 0.18), 0 6px 14px -4px rgba(20, 33, 28, 0.07)',
        'btn-brand': '0 8px 20px -6px rgba(53, 108, 86, 0.42)',
        'btn-brand-hover': '0 12px 26px -6px rgba(42, 87, 69, 0.52)',
        soft: '0 2px 12px rgba(20, 33, 28, 0.05)',
      },
      borderRadius: {
        xl: '0.9rem',
        '2xl': '1.25rem',
      },
    },
  },
  plugins: [],
} satisfies Config;
