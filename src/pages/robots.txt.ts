// robots.txt: alles mag gelezen worden (ook in de demo, anders ziet Google de noindex-tag niet),
// behalve de winkelwagen-API. Verwijst naar de sitemap.
import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site, url }) => {
  const sitemap = new URL("/sitemap.xml", site ?? url).toString();
  const body = ["User-agent: *", "Allow: /", "Disallow: /api/", "", `Sitemap: ${sitemap}`, ""].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
};
