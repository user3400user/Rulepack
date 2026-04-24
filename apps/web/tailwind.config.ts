import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Rulepack brand palette — dev-tool aesthetic, high contrast
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        border: 'hsl(var(--border))',
        // Score-specific colors — aligned to the viral share-card
        score: {
          critical: '#dc2626', // <40
          low: '#ea580c', // 40-60
          medium: '#ca8a04', // 60-80
          good: '#16a34a', // 80+
        },
        // Severity tokens — same palette as `score` but named by finding-severity
        // for use in result-page stripe bars, chips, and cross-cutting components.
        // Single source of truth so a future palette swap touches one file.
        severity: {
          critical: '#dc2626',
          high: '#ea580c',
          medium: '#ca8a04',
          low: '#60a5fa',
          info: '#71717a',
        },
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
