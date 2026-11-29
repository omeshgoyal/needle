/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        needle: {
          bg: '#111111',
          surface: '#1C1C1C',
          surfaceHover: '#252525',
          border: '#2C2C2C',
          accent: '#F28C45',
          accentHover: '#E07B34',
          accentMuted: 'rgba(242, 140, 69, 0.15)',
          text: '#F5F1EA',
          muted: '#A5A5A5',
          subtle: '#6B6B6B',
          card: '#181818',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'Menlo', 'monospace'],
      }
    },
  },
  plugins: [],
}
