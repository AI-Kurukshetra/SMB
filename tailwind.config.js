/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      colors: {
        canvas: "var(--canvas)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        moss: "var(--moss)",
        "moss-deep": "var(--moss-deep)",
      },
      boxShadow: {
        panel: "var(--shadow-panel)",
        soft: "var(--shadow-soft)",
        card: "var(--shadow-card)",
        md: "var(--shadow-md)",
        xs: "var(--shadow-xs)",
      },
      spacing: {
        "sidebar": "var(--sidebar-w)",
      },
    },
  },
  plugins: [],
};
