import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import icon from "astro-icon";

// https://astro.build/config
export default defineConfig({
  site: "https://esender.me",
  // Astro 7 defaults to "jsx", which drops line breaks between text and inline
  // tags ("at\n<a>Taktile</a>" renders as "atTaktile").
  compressHTML: true,
  // Both are below the world on Home.
  redirects: { "/about": "/#about", "/ideas": "/#all-ideas" },
  integrations: [icon()],
  vite: {
    plugins: [tailwindcss()],
    build: {
      // Vite targets "esnext" by default and skips vendor prefixes; Safari < 18
      // still needs -webkit-backdrop-filter.
      cssTarget: [
        "chrome111",
        "edge111",
        "firefox114",
        "safari16.4",
        "ios16.4",
      ],
    },
  },
});
