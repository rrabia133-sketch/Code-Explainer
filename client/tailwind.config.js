/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        earth: {
          bg: '#faf9f5',
          panel: '#ffffff',
          border: 'rgba(143, 153, 137, 0.25)',
          sage: '#526649',
          terracotta: '#a65328',
          amber: '#9e7b1b',
          textMain: '#2c2a26',
          textMuted: '#78756e'
        }
      }
    },
  },
  plugins: [],
}
