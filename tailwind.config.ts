import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Exact sampled palette
        mist: {
          50: "#F4F5F4",
          100: "#E8EAE9",
          200: "#D9DDDC", // Swatch 6 — Soft Mist
          300: "#C5CBC9",
        },
        sand: {
          100: "#EAE6D9",
          200: "#DDD8C4",
          300: "#CBC5AB", // Swatch 5 — Warm Sand
          400: "#B8B092",
        },
        taupe: {
          300: "#B5A391",
          400: "#A18D78",
          500: "#907B66", // Swatch 4 — Warm Taupe
          600: "#756250",
          700: "#5A4A3B",
        },
        espresso: {
          600: "#5C472E",
          700: "#473520",
          800: "#3A2B1A",
          900: "#2F2315", // Swatch 3 — Deep Espresso
        },
        charcoal: {
          600: "#4B4F4D",
          700: "#393C3B",
          800: "#2E302F",
          900: "#242625", // Swatch 2 — Charcoal
        },
        tealglass: {
          300: "#7D9DA2",
          400: "#5D8086",
          500: "#46676C", // Swatch 1 — Slate Teal
          600: "#395559",
          700: "#2C4347",
          800: "#213336",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "var(--font-cairo)", "system-ui", "sans-serif"],
        arabic: ["var(--font-cairo)", "var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
      },
      boxShadow: {
        glass:
          "0 10px 36px -6px rgba(36, 38, 37, 0.14), 0 2px 8px -2px rgba(47, 35, 21, 0.08), inset 0 1.5px 0 rgba(255, 255, 255, 0.78), inset 1px 0 0 rgba(255, 255, 255, 0.42), inset 0 -1px 0 rgba(144, 123, 102, 0.22)",
        "glass-hover":
          "0 20px 48px -10px rgba(70, 103, 108, 0.22), 0 6px 16px -4px rgba(47, 35, 21, 0.12), inset 0 1.5px 0 rgba(255, 255, 255, 0.92), inset 1px 0 0 rgba(255, 255, 255, 0.58), inset 0 -1px 0 rgba(70, 103, 108, 0.2)",
        "glass-btn":
          "0 8px 24px -6px rgba(36, 38, 37, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.28)",
        cloud:
          "0 16px 40px -8px rgba(70, 103, 108, 0.28), inset 0 1.5px 0 rgba(255, 255, 255, 0.85)",
      },
      keyframes: {
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        blink: {
          "0%, 92%, 100%": { transform: "scaleY(1)" },
          "95%": { transform: "scaleY(0.1)" },
        },
        fadeSlide: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0px)" },
        },
      },
      animation: {
        "float-slow": "floatSlow 4.5s ease-in-out infinite",
        "cloud-blink": "blink 5.5s ease-in-out infinite",
        "fade-slide": "fadeSlide 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards",
      },
    },
  },
  plugins: [],
};

export default config;
