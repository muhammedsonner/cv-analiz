/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#f6f2ea',
        primary: '#0f766e',
        secondary: '#d27030',
      },
    },
  },
  plugins: [],
}
