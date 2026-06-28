import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        "tertiary-container": "#00703f",
        "on-secondary-fixed": "#261900",
        "on-secondary-container": "#6f5100",
        "outline": "#6f7a74",
        "inverse-surface": "#2e3132",
        "surface-bright": "#f8f9fa",
        "on-error": "#ffffff",
        "tertiary-fixed": "#9af6b8",
        "surface": "#f8f9fa",
        "surface-container-lowest": "#ffffff",
        "surface-tint": "#086b53",
        "on-secondary": "#ffffff",
        "primary-fixed-dim": "#84d6b9",
        "on-surface": "#191c1d",
        "on-error-container": "#93000a",
        "on-primary-fixed-variant": "#00513e",
        "inverse-on-surface": "#f0f1f2",
        "on-primary": "#ffffff",
        "surface-variant": "#e1e3e4",
        "secondary": "#795900",
        "tertiary-fixed-dim": "#7ed99e",
        "on-primary-fixed": "#002117",
        "background": "#f8f9fa",
        "on-tertiary-fixed": "#00210f",
        "surface-container": "#edeeef",
        "primary-container": "#0f6e56",
        "outline-variant": "#bec9c3",
        "primary": "#005440",
        "inverse-primary": "#84d6b9",
        "on-tertiary": "#ffffff",
        "surface-dim": "#d9dadb",
        "on-tertiary-fixed-variant": "#00522d",
        "secondary-fixed": "#ffdea0",
        "tertiary": "#00552f",
        "on-secondary-fixed-variant": "#5c4300",
        "on-primary-container": "#9aedcf",
        "secondary-container": "#fcc340",
        "on-surface-variant": "#3f4944",
        "surface-container-low": "#f3f4f5",
        "secondary-fixed-dim": "#f6be3b",
        "on-background": "#191c1d",
        "error": "#ba1a1a",
        "surface-container-highest": "#e1e3e4",
        "error-container": "#ffdad6",
        "surface-container-high": "#e7e8e9",
        "primary-fixed": "#a0f3d4",
        "on-tertiary-container": "#94f0b3"
      },
      borderRadius: {
        "DEFAULT": "0.25rem",
        "lg": "0.5rem",
        "xl": "0.75rem",
        "full": "9999px",
        "2xl": "1rem",
        "3xl": "1.5rem"
      },
      spacing: {
        "margin-tablet": "32px",
        "stack-gap": "16px",
        "margin-mobile": "16px",
        "container-padding": "20px",
        "base": "8px",
        "grid-gutter": "12px",
        "margin-desktop": "auto"
      },
      fontFamily: {
        "body-sm": ["Plus Jakarta Sans"],
        "body-lg": ["Plus Jakarta Sans"],
        "title-md": ["Plus Jakarta Sans"],
        "headline-lg-mobile": ["Plus Jakarta Sans"],
        "display-lg": ["Plus Jakarta Sans"],
        "label-md": ["Plus Jakarta Sans"],
        "headline-lg": ["Plus Jakarta Sans"]
      },
      fontSize: {
        "body-sm": ["14px", {"lineHeight": "20px", "fontWeight": "400"}],
        "body-lg": ["16px", {"lineHeight": "24px", "fontWeight": "400"}],
        "title-md": ["20px", {"lineHeight": "28px", "fontWeight": "600"}],
        "headline-lg-mobile": ["24px", {"lineHeight": "32px", "fontWeight": "700"}],
        "display-lg": ["40px", {"lineHeight": "48px", "fontWeight": "700"}],
        "label-md": ["12px", {"lineHeight": "16px", "letterSpacing": "0.5px", "fontWeight": "600"}],
        "headline-lg": ["32px", {"lineHeight": "40px", "fontWeight": "700"}]
      },
      animation: {
        "blob": "blob 7s infinite",
        "fade-in-up": "fadeInUp 0.5s ease-out forwards",
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
      keyframes: {
        blob: {
          "0%": { transform: "translate(0px, 0px) scale(1)" },
          "33%": { transform: "translate(30px, -50px) scale(1.1)" },
          "66%": { transform: "translate(-20px, 20px) scale(0.9)" },
          "100%": { transform: "translate(0px, 0px) scale(1)" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        }
      }
    }
  },
  plugins: [require("tailwindcss-animate")],
}

export default config;
