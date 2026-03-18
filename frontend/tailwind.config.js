/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      screens: { xs: "375px" },
      minHeight: { "screen-dvh": "100dvh" },
      height: { "screen-dvh": "100dvh" },
    },
  },
  plugins: [],
};
