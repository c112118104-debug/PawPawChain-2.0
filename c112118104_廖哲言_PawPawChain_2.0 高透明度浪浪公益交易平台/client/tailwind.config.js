export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        background: "#fbf9f8",
        surface: "#fbf9f8",
        "surface-bright": "#fbf9f8",
        "surface-dim": "#dbd9d9",
        "surface-container-lowest": "#ffffff",
        "surface-container-low": "#f5f3f3",
        "surface-container": "#efeded",
        "surface-container-high": "#eae8e7",
        "surface-container-highest": "#e4e2e2",
        "surface-variant": "#e4e2e2",
        "on-background": "#1b1c1c",
        "on-surface": "#1b1c1c",
        "on-surface-variant": "#424841",
        outline: "#727970",
        "outline-variant": "#c2c8be",
        primary: "#436745",
        "on-primary": "#ffffff",
        "primary-container": "#a2c9a1",
        "on-primary-container": "#335536",
        "primary-fixed": "#c5edc3",
        "on-primary-fixed": "#002108",
        "on-primary-fixed-variant": "#2c4e2f",
        "primary-fixed-dim": "#a9d1a8",
        secondary: "#5f5f58",
        "secondary-container": "#e2e0d7",
        "on-secondary-container": "#64635c",
        "secondary-fixed": "#e5e2da",
        "secondary-fixed-dim": "#c9c6be",
        "on-secondary-fixed": "#1c1c17",
        "on-secondary-fixed-variant": "#474741",
        tertiary: "#466550",
        "tertiary-container": "#a5c7ad",
        "on-tertiary-container": "#36543f",
        "tertiary-fixed": "#c8ebd0",
        "on-tertiary-fixed-variant": "#2f4d39",
        error: "#ba1a1a",
        "error-container": "#ffdad6",
        ink: "#1b1c1c",
        leaf: "#436745",
        mint: "#c5edc3",
        coral: "#ba1a1a",
        sun: "#f39c12",
        paper: "#fbf9f8"
      },
      fontFamily: {
        sans: ["Inter", "Noto Sans TC", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Manrope", "Inter", "Noto Sans TC", "ui-sans-serif", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"]
      },
      boxShadow: {
        soft: "0 4px 20px rgba(0, 0, 0, 0.05)",
        lift: "0 8px 30px rgba(0, 0, 0, 0.08)"
      }
    }
  },
  plugins: []
};
