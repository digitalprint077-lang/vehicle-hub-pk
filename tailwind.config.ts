import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#15803D', dark: '#065F2E', accent: '#22C55E' },
        surface: 'var(--bg)',
        card: 'var(--card)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        line: 'var(--line)',
      },
      fontFamily: { sans: ['var(--font)'] },
      borderRadius: { card: 'var(--radius)' },
      boxShadow: { soft: 'var(--shadow)' },
    },
  },
  plugins: [],
};

export default config;
