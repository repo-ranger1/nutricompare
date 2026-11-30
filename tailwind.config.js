/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-primary)',
        'on-primary': 'var(--color-on-primary)',
        secondary: 'var(--color-secondary)',
        accent: 'var(--color-accent)',
        'on-accent': 'var(--color-on-accent)',
        background: 'var(--color-background)',
        foreground: 'var(--color-foreground)',
        card: 'var(--color-card)',
        'card-foreground': 'var(--color-card-foreground)',
        muted: 'var(--color-muted)',
        'muted-foreground': 'var(--color-muted-foreground)',
        border: 'var(--color-border)',
        destructive: 'var(--color-destructive)',
        ring: 'var(--color-ring)',
        flag: {
          green: 'var(--flag-green)',
          'green-bg': 'var(--flag-green-bg)',
          amber: 'var(--flag-amber)',
          'amber-bg': 'var(--flag-amber-bg)',
          red: 'var(--flag-red)',
          'red-bg': 'var(--flag-red-bg)',
        },
      },
      fontFamily: {
        heading: ['Figtree', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Noto Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      transitionDuration: {
        DEFAULT: '160ms', // flat-design: fast, clean 150-200ms transitions
      },
    },
  },
  plugins: [],
}
