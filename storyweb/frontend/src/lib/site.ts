// The name, texts and colours of the site. Change them here only.
// Account emails take the name from SITE_NAME in .env.
export const SITE = {
  name: "Storyweb",
  title: "Storyweb — Short Stories in Many Languages",
  description:
    "Read short fiction about family, love and second chances on Storyweb. New stories in English, German and Chinese, each told in its own language.",
  tagline: "Short fiction about family, love and second chances, told in several languages.",
  colors: {
    brand: "#9b2c4a", // links and buttons
    brandLight: "#f0a6b8", // links on dark backgrounds
    gold: "#e2a63d", // small highlights
    night: "#2a1624", // header and footer
    blush: "#fbf1ee", // soft panels
  },
};

const { brand, brandLight, gold, night, blush } = SITE.colors;

// Read by globals.css.
export const SITE_COLORS = {
  "--brand": brand,
  "--brand-light": brandLight,
  "--gold": gold,
  "--night": night,
  "--blush": blush,
} as React.CSSProperties;
