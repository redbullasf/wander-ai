import type { Config } from "tailwindcss";
const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50: "#fef3f0", 100: "#fde2da", 200: "#fbc5b5", 300: "#f79a82", 400: "#f2714f", 500: "#eb4a24", 600: "#d33518", 700: "#af2a14", 800: "#902517", 900: "#7a2318" },
        surface: { 50: "#fafaf9", 100: "#f5f5f4", 200: "#e7e5e4", 800: "#1c1917", 900: "#0f0e0d", 950: "#0a0908" },
      },
      fontFamily: { display: ["var(--font-display)"], body: ["var(--font-body)"] },
    },
  },
  plugins: [],
};
export default config;
