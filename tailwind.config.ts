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
        // Issyk-Kul Deep Ocean Blue primary palette (trustworthy, humane, calm in light & dark modes)
        brand: {
          50: '#F0F9FF',
          100: '#E0F2FE',
          200: '#BAE6FD',
          300: '#7DD3FC',
          400: '#38BDF8',
          500: '#0284C7',
          600: '#0369A1',
          700: '#075985',
          800: '#0C4A6E',
          900: '#0B3954',
          950: '#082F49',
        },
        // Warm Sunlit Amber accent (kindness, energy, community warmth)
        accent: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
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
        card: '0 4px 20px -4px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.05)',
        'card-hover': '0 18px 36px -10px rgba(3, 105, 161, 0.20), 0 6px 14px -4px rgba(15, 23, 42, 0.08)',
        'btn-brand': '0 8px 20px -6px rgba(3, 105, 161, 0.50)',
        'btn-brand-hover': '0 12px 26px -6px rgba(2, 132, 199, 0.62)',
        soft: '0 2px 12px rgba(15, 23, 42, 0.06)',
      },
      borderRadius: {
        xl: '0.9rem',
        '2xl': '1.25rem',
      },
    },
  },
  plugins: [],
} satisfies Config;
