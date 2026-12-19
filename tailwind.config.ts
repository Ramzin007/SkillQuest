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
        ink: "#0f1224",
        surface: "#141830",
        panel: "#191e3a",
        panelHover: "#212749",
        line: "#2d3560",
        lineStrong: "#3e4980",
        lime: {
          DEFAULT: "#9be931",
          dim: "#58cc02",
        },
        questBlue: "#29b6f6",
        questGold: "#ffc800",
        questOrange: "#ff9600",
        questViolet: "#c084fc",
        questCoral: "#ff5c72",
        mutedText: "#9aa5cb",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      borderRadius: {
        "2xl": "1.125rem",
        xl: "0.875rem",
        lg: "0.75rem",
        md: "0.625rem",
      },
      boxShadow: {
        glowLime: "0 4px 0 #3f9600, 0 10px 24px -10px rgba(88, 204, 2, 0.55)",
        tactile: "0 4px 0 rgba(11, 14, 28, 0.65)",
        card: "0 6px 24px -12px rgba(6, 8, 20, 0.7)",
      },
    },
  },
  plugins: [],
};

export default config;
