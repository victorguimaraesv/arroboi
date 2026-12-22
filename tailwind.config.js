/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        app: 'var(--bg-app)',
        surface: 'var(--bg-surface)',
        'surface-2': 'var(--bg-surface-2)',
        line: 'var(--border)',
        'line-strong': 'var(--border-strong)',
        ink: 'var(--text)',
        muted: 'var(--text-muted)',
        faint: 'var(--text-faint)',
        invert: 'var(--bg-invert)',
        'ink-invert': 'var(--text-invert)',
        // Vitrine comercial: contraste invertido automático por tema.
        'ad-surface': 'var(--ad-surface)',
        'ad-surface-2': 'var(--ad-surface-2)',
        'ad-line': 'var(--ad-border)',
        'ad-line-strong': 'var(--ad-border-strong)',
        'ad-ink': 'var(--ad-text)',
        'ad-muted': 'var(--ad-muted)',
        'ad-chip': 'var(--ad-chip)',
        'ad-chip-line': 'var(--ad-chip-line)',
        'ad-chip-ink': 'var(--ad-chip-text)',
        'ad-cta': 'var(--ad-cta)',
        'ad-cta-ink': 'var(--ad-cta-text)',
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 0 0 var(--border), 0 18px 40px -28px rgba(0,0,0,0.55)',
        float: '0 12px 30px -12px rgba(0,0,0,0.65)',
      },
      keyframes: {
        livePulse: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.35', transform: 'scale(0.82)' },
        },
        waveBar: {
          '0%, 100%': { transform: 'scaleY(0.35)' },
          '50%': { transform: 'scaleY(1)' },
        },
        slideUp: {
          from: { transform: 'translateY(12px)', opacity: '0' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        live: 'livePulse 1.6s ease-in-out infinite',
        wave: 'waveBar 1s ease-in-out infinite',
        'slide-up': 'slideUp 180ms ease-out',
      },
    },
  },
  plugins: [],
};
