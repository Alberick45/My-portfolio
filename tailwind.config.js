/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Warm graphite instead of the default blue-grey, and one orange accent instead of sky blue.
        white: 'rgb(var(--c-white) / <alpha-value>)',
        slate: {
          50: 'rgb(var(--c-50) / <alpha-value>)', 100: 'rgb(var(--c-100) / <alpha-value>)', 200: 'rgb(var(--c-200) / <alpha-value>)', 300: 'rgb(var(--c-300) / <alpha-value>)', 400: 'rgb(var(--c-400) / <alpha-value>)', 500: 'rgb(var(--c-500) / <alpha-value>)', 600: 'rgb(var(--c-600) / <alpha-value>)', 700: 'rgb(var(--c-700) / <alpha-value>)', 800: 'rgb(var(--c-800) / <alpha-value>)', 900: 'rgb(var(--c-900) / <alpha-value>)', 950: 'rgb(var(--c-950) / <alpha-value>)',
        },
        sky: {
          50: '#fff4ed', 100: '#ffe4d2', 200: '#ffc6a3', 300: '#ffa774', 400: '#ff8a55',
          500: '#f26a2a', 600: '#d4511a', 700: '#a83f15', 800: '#7d3014', 900: '#4a1d0c', 950: '#2a1008',
        },
      },
    },
  },
  plugins: [],
};
