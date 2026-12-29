import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Calm, modern Indigo-Cobalt primary palette (pleasant in both light and dark modes)
        brand: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
          950: '#1E1B4B',
        },
        accent: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          400: '#FB923C',
          500: '#F97316',
          600: '#EA580C',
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
        'card-hover': '0 18px 36px -10px rgba(79, 70, 229, 0.18), 0 6px 14px -4px rgba(15, 23, 42, 0.08)',
        'btn-brand': '0 8px 20px -6px rgba(79, 70, 229, 0.55)',
        'btn-brand-hover': '0 12px 26px -6px rgba(79, 70, 229, 0.68)',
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
