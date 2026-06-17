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
          bg: '#121210',
          panel: '#1e1e1a',
          border: 'rgba(143, 153, 137, 0.15)',
          sage: '#8fa382',
          terracotta: '#c87d55',
          amber: '#dcb865',
          textMain: '#f5f5f0',
          textMuted: '#a3a89e'
        }
      }
    },
  },
  plugins: [],
}
