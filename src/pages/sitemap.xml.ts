// sitemap.xml: de homepage en een productpagina per model, rechtstreeks uit Shopify (of de demo-collectie).
import type { APIRoute } from "astro";
import { getProducts } from "../lib/shopify";
import type { Product } from "../lib/types";

const xmlEsc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const GET: APIRoute = async ({ site, url }) => {
  const base = site ?? url;
  let products: Product[] = [];
  try {
    products = await getProducts();
  } catch {
    // Shopify even niet bereikbaar: dan in elk geval de homepage
  }

  const urls = [
    new URL("/", base).toString(),
    ...products.map((p) => new URL(`/modellen/${encodeURIComponent(p.handle)}`, base).toString()),
  ];

  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${xmlEsc(u)}</loc></url>`).join("\n") +
    "\n</urlset>\n";

  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
};
