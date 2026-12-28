/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        head: ['"Inter Tight"', '"IBM Plex Sans"', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ta: {
          bg: '#FFFFFF',
          surface: '#FFFFFF',
          'surface-alt': '#F4F7F8',
          ink: '#1E2D34',
          muted: '#586A73',
          border: '#E5EBEE',
          'input-border': '#C5D1D6',
          deep: '#033B40',
          'deep-ink': '#F2F9F9',
          'deep-muted': '#A9C7CA',
          mint: '#19C897',
          'mint-soft': '#E5F8F2',
          accent: '#033B40',
          'accent-hover': '#06535A',
          ok: '#14532D',
          'ok-bg': '#DCFCE7',
          warn: '#713F12',
          'warn-bg': '#FEF9C3',
          high: '#9A3412',
          'high-bg': '#FFEDD5',
          danger: '#991B1B',
          'danger-bg': '#FEE2E2',
        },
      },
      boxShadow: {
        'ta-card': '0 10px 28px -18px rgba(3, 59, 64, 0.16)',
      },
    },
  },
  plugins: [],
}
