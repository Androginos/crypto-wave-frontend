/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        /* Cyber Carbon & Amber — Hedge Fund terminal paleti */
        bg: {
          DEFAULT: '#09090B',
          panel: '#18181B',
          subtle: '#1F1F23',
          hover: '#27272A',
        },
        border: {
          DEFAULT: '#27272A',
          subtle: '#1F1F23',
        },
        accent: {
          green: '#4ADE80',
          teal: '#2DD4BF',
          emerald: '#059669',
          red: '#7F1D1D',
          'red-soft': '#991B1B',
          amber: '#F59E0B',
          'amber-dim': '#D97706',
          yellow: '#CA8A04',
        },
        text: {
          primary: '#FAFAFA',
          secondary: '#A1A1AA',
          muted: '#71717A',
        },
        confluence: {
          elite: '#022C22',
          medium: '#042F2E',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Fira Code', 'Menlo', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'elite-glow': 'inset 3px 0 0 #4ADE80, 0 0 20px rgba(74,222,128,0.08)',
        'cross-al': '0 0 14px rgba(74,222,128,0.35)',
        'cross-sat': '0 0 14px rgba(127,29,29,0.45)',
      },
      keyframes: {
        flashGreen: {
          '0%':   { backgroundColor: 'rgba(74,222,128,0.18)' },
          '100%': { backgroundColor: 'rgba(2,44,34,0)' },
        },
        flashRed: {
          '0%':   { backgroundColor: 'rgba(127,29,29,0.25)' },
          '100%': { backgroundColor: 'rgba(24,24,27,0)' },
        },
        pulseDot: {
          '0%, 100%': { opacity: 1 },
          '50%':      { opacity: 0.35 },
        },
      },
      animation: {
        flashGreen: 'flashGreen 0.6s ease-out',
        flashRed:   'flashRed 0.6s ease-out',
        pulseDot:   'pulseDot 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
