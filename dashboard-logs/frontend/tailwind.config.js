/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#100B20",
        panel: "#19112B",
        card: "#241A38",
        purple: "#743B9E",
        neon: "#FF4FA3",
        blush: "#F8D7E9",
        sunset: "#FF784F",
        aqua: "#31D5D8",
        cloud: "#F8F5FA",
        muted: "#B9AFC8",
        success: "#40DCA0",
        danger: "#FF5268",
        warning: "#FFC857",
      },
      fontFamily: {
        display: ["Bebas Neue", "sans-serif"],
        accent: ["Montserrat", "sans-serif"],
        body: ["Inter", "sans-serif"],
        numeric: ["Orbitron", "sans-serif"],
      },
    },
  },
  plugins: [],
};
