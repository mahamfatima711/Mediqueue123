/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        surface: "#F3F4F6",
        sidebar: "#1F2937",
        hairline: "#E5E7EB",
      },
      boxShadow: {
        card: "0 1px 3px rgba(17,24,39,0.07), 0 1px 2px rgba(17,24,39,0.05)",
        raised: "0 8px 24px rgba(17,24,39,0.12)",
      },
    },
  },
  plugins: [],
};
