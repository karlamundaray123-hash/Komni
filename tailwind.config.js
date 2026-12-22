const c = (n) => `hsl(var(--${n}) / <alpha-value>)`;
const par = (n) => ({ DEFAULT: c(n), foreground: c(`${n}-foreground`) });

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, screens: { "2xl": "1400px" } },
    extend: {
      fontFamily: { sans: ["Figtree Variable", "ui-sans-serif", "system-ui", "sans-serif"] },
      colors: {
        background: c("background"), foreground: c("foreground"), border: c("border"), input: c("input"), ring: c("ring"),
        card: par("card"), primary: par("primary"), secondary: par("secondary"), muted: par("muted"),
        accent: par("accent"), destructive: par("destructive"),
      },
      borderRadius: { lg: "var(--radius)", md: "calc(var(--radius) - 2px)", sm: "calc(var(--radius) - 4px)" },
    },
  },
};
