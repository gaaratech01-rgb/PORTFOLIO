import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        night: { DEFAULT: "#0B1F3A", 950: "#06132A", 900: "#0B1F3A", 800: "#12294B", 700: "#1A355D" },
        brand: { DEFAULT: "#2563EB", light: "#60A5FA", dark: "#1D4ED8" },
        paper: "#F8FAFC",
        slate: { DEFAULT: "#475569" },
        theme: {
          bg: "rgb(var(--bg) / <alpha-value>)",
          fg: "rgb(var(--fg) / <alpha-value>)",
          muted: "rgb(var(--muted) / <alpha-value>)",
          line: "rgb(var(--line) / <alpha-value>)",
          accent: "rgb(var(--accent) / <alpha-value>)",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      fontSize: {
        "giant": ["clamp(3.25rem, 11vw, 12.5rem)", { lineHeight: "0.9", letterSpacing: "-0.045em" }],
        "huge": ["clamp(2.75rem, 8vw, 8.5rem)", { lineHeight: "0.92", letterSpacing: "-0.04em" }],
        "big": ["clamp(2rem, 5vw, 4.75rem)", { lineHeight: "1", letterSpacing: "-0.03em" }],
        "manifesto": ["clamp(1.75rem, 4.2vw, 4rem)", { lineHeight: "1.08", letterSpacing: "-0.025em" }],
      },
      transitionTimingFunction: {
        expo: "cubic-bezier(0.16, 1, 0.3, 1)",
        "in-out-expo": "cubic-bezier(0.87, 0, 0.13, 1)",
      },
      keyframes: {
        "scroll-dot": {
          "0%": { transform: "translateY(0)", opacity: "0" },
          "30%": { opacity: "1" },
          "100%": { transform: "translateY(18px)", opacity: "0" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(1)", opacity: "0.6" },
          "100%": { transform: "scale(2.2)", opacity: "0" },
        },
        "spin-slow": { to: { transform: "rotate(360deg)" } },
      },
      animation: {
        "scroll-dot": "scroll-dot 1.8s cubic-bezier(0.16,1,0.3,1) infinite",
        "pulse-ring": "pulse-ring 2s cubic-bezier(0.16,1,0.3,1) infinite",
        "spin-slow": "spin-slow 14s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
