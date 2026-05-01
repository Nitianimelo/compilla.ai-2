/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0A0A0B",
        surface0: "#0D0D0F",
        surface1: "#111114",
        surface2: "#18181C",
        surface3: "#202026",
        control: "#09090B",
        border: "rgba(255,255,255,0.09)",
        text: "#F4F4F5",
        secondary: "#A1A1AA",
        tertiary: "#85858F",
        muted: "#71717A",
        accent: "#6366F1",
        accentHover: "#4F46E5",
        success: "#10B981",
        warning: "#F59E0B",
        danger: "#EF4444"
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"]
      }
    },
  },
  plugins: [],
};
