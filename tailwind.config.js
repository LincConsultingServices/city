/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // The City design tokens — mapped to CSS variables in src/index.css so
        // buildings can theme via tokens (PRD §7.3, §8) without forking styles.
        ink: "rgb(var(--c-ink) / <alpha-value>)",
        // What dims the scene behind a dialog. The same as ink, unless a
        // building's theme says otherwise.
        scrim: "rgb(var(--c-scrim) / <alpha-value>)",
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        "surface-2": "rgb(var(--c-surface-2) / <alpha-value>)",
        line: "rgb(var(--c-line) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        text: "rgb(var(--c-text) / <alpha-value>)",
        gold: "rgb(var(--c-gold) / <alpha-value>)",
        coin: "rgb(var(--c-coin) / <alpha-value>)",
        accent: "rgb(var(--c-accent) / <alpha-value>)",
        success: "rgb(var(--c-success) / <alpha-value>)",
        danger: "rgb(var(--c-danger) / <alpha-value>)",
      },
      textColor: {
        // Gold as writing: the same as `gold` on dark, a readable one on light.
        gold: "rgb(var(--c-gold-text) / <alpha-value>)",
        title: "rgb(var(--c-title) / <alpha-value>)",
      },
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        body: ["Outfit", "system-ui", "sans-serif"],
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "pop-in": {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        // Somebody thinking: each dot lifts in turn (ui/Working.tsx).
        think: {
          "0%, 60%, 100%": { opacity: "0.35", transform: "translateY(0)" },
          "30%": { opacity: "1", transform: "translateY(-5px)" },
        },
        // A coin crossing the counter: --fly-x says how far, and which way.
        "coin-fly": {
          "0%": { opacity: "0", transform: "translate(0, 0) scale(0.7)" },
          "15%": { opacity: "1" },
          "50%": { transform: "translate(calc(var(--fly-x) * 0.5), -22px) scale(1)" },
          "85%": { opacity: "1" },
          "100%": { opacity: "0", transform: "translate(var(--fly-x), 0) scale(0.8)" },
        },
        // A receipt feeding out of the printer, top first.
        "print-out": {
          from: { clipPath: "inset(0 0 100% 0)", transform: "translateY(-6px)" },
          to: { clipPath: "inset(0 0 0 0)", transform: "translateY(0)" },
        },
        // The soft ring round where the next step is, in the bank's own UI.
        "soft-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgb(var(--c-gold) / 0.45)" },
          "50%": { boxShadow: "0 0 0 6px rgb(var(--c-gold) / 0)" },
        },
        "float-up": {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "20%": { opacity: "1" },
          "100%": { opacity: "0", transform: "translateY(-26px)" },
        },
        // The ATM's first-time guide: a ring round the part to use next, and
        // the little pointer above it.
        "coach-ring": {
          "0%, 100%": {
            boxShadow: "0 0 0 3px rgb(var(--c-gold) / 0.95), 0 0 0 6px rgb(var(--c-gold) / 0.35)",
          },
          "50%": {
            boxShadow: "0 0 0 3px rgb(var(--c-gold) / 0.95), 0 0 0 13px rgb(var(--c-gold) / 0)",
          },
        },
        "coach-bob": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-5px)" },
        },
        shake: {
          "0%, 100%": { transform: "translateX(0)" },
          "25%": { transform: "translateX(-6px)" },
          "75%": { transform: "translateX(6px)" },
        },
        twinkle: {
          "0%, 100%": { opacity: "0.35" },
          "50%": { opacity: "0.8" },
        },
        "drift-x": {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(46px)" },
        },
        // The waiting-room steam. Three wisps on staggered delays; each rises,
        // widens and fades, so the loop reads as a cup being watched rather than
        // a progress bar pretending to know how long the grader will take.
        steam: {
          "0%": { opacity: "0", transform: "translateY(0) scaleX(0.7)" },
          "25%": { opacity: "0.75" },
          "100%": { opacity: "0", transform: "translateY(-14px) scaleX(1.5)" },
        },
        // Skyline layers loop by sliding exactly one gradient period.
        "skyline-far": { to: { backgroundPosition: "-88px 0" } },
        "skyline-mid": { to: { backgroundPosition: "-72px 0" } },
        "skyline-near": { to: { backgroundPosition: "-60px 0" } },
      },
      animation: {
        think: "think 1.1s ease-in-out infinite",
        "fade-in": "fade-in 0.2s ease-out",
        "pop-in": "pop-in 0.22s cubic-bezier(0.34, 1.4, 0.64, 1)",
        "slide-up": "slide-up 0.25s ease-out",
        "float-up": "float-up 1.6s ease-out forwards",
        "coin-fly": "coin-fly 0.9s ease-in-out both",
        "print-out": "print-out 1.2s steps(12, end) both",
        "soft-pulse": "soft-pulse 2.4s ease-in-out infinite",
        "coach-ring": "coach-ring 1.2s ease-in-out infinite",
        "coach-bob": "coach-bob 1s ease-in-out infinite",
        shake: "shake 0.35s ease-in-out",
        twinkle: "twinkle 4s ease-in-out infinite",
        "drift-a": "drift-x 18s ease-in-out infinite alternate",
        "drift-b": "drift-x 26s ease-in-out infinite alternate",
        steam: "steam 2.4s ease-out infinite",
        "skyline-far": "skyline-far 80s linear infinite",
        "skyline-mid": "skyline-mid 45s linear infinite",
        "skyline-near": "skyline-near 25s linear infinite",
      },
    },
  },
  plugins: [],
};
