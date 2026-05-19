/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eefbf3",
          100: "#d5f5df",
          200: "#afebc1",
          300: "#7dd99b",
          400: "#48bd6f",
          500: "#249f53",
          600: "#177f41",
          700: "#146636",
          800: "#14512d",
          900: "#114326"
        }
      }
    }
  },
  plugins: []
};
