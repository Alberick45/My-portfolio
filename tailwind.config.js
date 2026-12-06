/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Warm graphite instead of the default blue-grey, and one orange accent instead of sky blue.
        slate: {
          50: '#f7f5f0', 100: '#ece8df', 200: '#d9d4c8', 300: '#bdb8ab', 400: '#948f84',
          500: '#716d64', 600: '#4f4c46', 700: '#383632', 800: '#26262a', 900: '#1b1c20', 950: '#121316',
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
