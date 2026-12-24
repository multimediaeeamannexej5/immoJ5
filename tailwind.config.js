/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // Tailles de lecture : 14 px au minimum, 16 px pour le texte courant
      fontSize: {
        xs:   ['0.875rem',     { lineHeight: '1.25rem' }],
        sm:   ['var(--fs-sm)', { lineHeight: '1.5rem' }],
        base: ['1.125rem',     { lineHeight: '1.75rem' }],
        lg:   ['1.25rem',      { lineHeight: '1.75rem' }],
        xl:   ['1.375rem',     { lineHeight: '1.875rem' }],
      },
      // En texte, ces couleurs changent avec le thème pour rester lisibles
      textColor: {
        accent: {
          DEFAULT: 'rgb(var(--accent-text-rgb) / <alpha-value>)',
          hover:   'rgb(var(--accent-text-rgb) / <alpha-value>)',
          light:   'rgb(var(--accent-text-rgb) / <alpha-value>)',
        },
        ...Object.fromEntries(
          ['emerald', 'yellow', 'red', 'orange', 'blue', 'sky', 'purple'].map(c => {
            const v = `rgb(var(--c-${c}) / <alpha-value>)`
            return [c, { 200: v, 300: v, 400: v, 500: v }]
          }),
        ),
      },
      colors: {
        // ── Accent themeable (CSS var: teal dark / rouge light) ──────────
        accent: {
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          hover:   'rgb(var(--accent-hover-rgb) / <alpha-value>)',
          light:   'rgb(var(--accent-light-rgb) / <alpha-value>)',
        },
        // ── Dark palette ──────────────────────────────────────────────────
        dark: {
          bg:     '#0A0B10',
          card:   '#14151E',
          border: '#252637',
          hover:  '#1E1F2E',
        },
      },
      animation: {
        'progress-fill': 'progress-fill 1.5s ease-out forwards',
        'fade-up':       'fade-up 0.6s ease-out forwards',
        'pulse-accent':  'pulse-accent 2s ease-in-out infinite',
      },
      keyframes: {
        'progress-fill': {
          '0%':   { width: '0%' },
          '100%': { width: 'var(--progress-width)' },
        },
        'fade-up': {
          '0%':   { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-accent': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgb(var(--accent-rgb) / 0.4)' },
          '50%':      { boxShadow: '0 0 0 8px rgb(var(--accent-rgb) / 0)' },
        },
      },
    },
  },
  plugins: [],
}
