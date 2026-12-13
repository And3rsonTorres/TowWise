import type { Config } from "tailwindcss";
const { heroui } = require("@heroui/react");

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: "rgb(var(--tw-surface) / <alpha-value>)",
          deep: "rgb(var(--tw-surface-deep) / <alpha-value>)",
          raised: "rgb(var(--tw-surface-raised) / <alpha-value>)",
        },
        edge: {
          DEFAULT: "rgb(var(--tw-edge) / <alpha-value>)",
          strong: "rgb(var(--tw-edge-strong) / <alpha-value>)",
        },
        ink: {
          DEFAULT: "rgb(var(--tw-ink) / <alpha-value>)",
          muted: "rgb(var(--tw-ink-muted) / <alpha-value>)",
          subtle: "rgb(var(--tw-ink-subtle) / <alpha-value>)",
        },
        accent: "rgb(var(--tw-accent) / <alpha-value>)",
        telemetry: {
          50: "#F0FDFA",
          100: "#CCFBF1",
          200: "#99F6E4",
          300: "#5EEAD4",
          400: "#2DD4BF",
          500: "#14B8A6",
          600: "#0D9488",
          700: "#0F766E",
          800: "#115E59",
          900: "#134E4A",
        },
        canvas: {
          DEFAULT: "rgb(var(--tw-canvas) / <alpha-value>)",
          950: "#070C17",
          900: "#0B1120",
          850: "#0F172A",
          800: "#162033",
        },
      },
      backgroundImage: {
        LightModeBG: "url('/assets/aiden-frazier-EKNVOn3zWUw-unsplash.jpg')",
        DarkModeBG: "url('/assets/eugene-chystiakov-Iib52-P3NO4-unsplash.jpg')",
      },
    },
  },
  darkMode: "class",
  plugins: [
    heroui({
      defaultTheme: "light",
      themes: {
        dark: {
          colors: {
            primary: {
              DEFAULT: "#14B8A6",
              foreground: "#042F2E",
            },
            warning: {
              DEFAULT: "#F97316",
              foreground: "#0F172A",
            },
            focus: "#2DD4BF",
          },
        },
        light: {
          colors: {
            primary: {
              DEFAULT: "#0F766E",
              foreground: "#FFFFFF",
            },
            warning: {
              DEFAULT: "#C2410C",
              foreground: "#FFFFFF",
            },
            danger: {
              DEFAULT: "#BE123C",
              foreground: "#FFFFFF",
            },
            success: {
              DEFAULT: "#047857",
              foreground: "#FFFFFF",
            },
            focus: "#0F766E",
          },
        },
      },
    }),
  ],
};

export default config;
