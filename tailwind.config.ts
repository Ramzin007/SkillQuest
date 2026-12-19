import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#090b0f",
        surface: "#0d1117",
        panel: "#10141b",
        panelHover: "#141922",
        line: "#202732",
        lineStrong: "#2d3645",
        lime: {
          DEFAULT: "#c6f36b",
          dim: "#a2cf4c",
        },
        mutedText: "#8a94a3",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      borderRadius: {
        xl: "0.875rem",
        lg: "0.625rem",
        md: "0.5rem",
      },
      boxShadow: {
        glowLime: "0 0 24px -8px rgba(198, 243, 107, 0.35)",
        card: "0 1px 0 rgba(255,255,255,0.02) inset, 0 8px 24px -16px rgba(0,0,0,0.8)",
      },
    },
  },
  plugins: [],
};

export default config;
