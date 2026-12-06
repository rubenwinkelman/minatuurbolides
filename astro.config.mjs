// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  site: "https://bolides.rwinkelman.nl",
  // Alle pagina's worden per verzoek op Cloudflare Workers gemaakt, met actuele Shopify-data.
  output: "server",
  adapter: cloudflare(),
  // Geen Astro-werkbalk onderin beeld tijdens het ontwikkelen.
  devToolbar: { enabled: false },
});
