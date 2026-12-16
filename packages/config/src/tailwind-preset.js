// Preset Tailwind NADFLIX: warna (burgundy, gold, dst.) memakai variabel CSS
// sehingga Dark/Light Mode tetap dikendalikan oleh styles/index.css di @nadflix/ui.
export default {
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        bg2: "var(--bg2)",
        card: "var(--card)",
        el: "var(--el)",
        ac: "var(--ac)",
        bur: "var(--bur)",
        gold: "var(--gold)",
        tx: "var(--tx)",
        tx2: "var(--tx2)",
        bd: "var(--bd)",
      },
      fontFamily: {
        display: ['"Playfair Display"', "serif"],
        sans: ["Manrope", "sans-serif"],
        mono: ['"DM Mono"', "monospace"],
      },
    },
  },
};
