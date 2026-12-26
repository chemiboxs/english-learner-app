/** The values live in src/index.css, one block per color theme. */
const color = name => `rgb(var(--${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Nunito Variable', 'system-ui', 'sans-serif'],
      },
      screens: {
        // A phone with the keyboard open
        short: { raw: '(max-width: 767px) and (max-height: 620px)' },
      },
      colors: {
        page: color('page'),
        surface: color('surface'),
        field: color('field'),
        ink: color('ink'),
        muted: color('muted'),
        accent: color('accent'),
        'on-accent': color('on-accent'),
        // The top bar of a review
        bar: color('bar'),
        'on-bar': color('on-bar'),
        line: color('line'),
        edge: color('edge'),
        ok: color('ok'),
        'ok-ink': color('ok-ink'),
        warn: color('warn'),
        'warn-ink': color('warn-ink'),
        danger: color('danger'),
        scrim: color('scrim'),
      },
    },
  },
  plugins: [],
}
