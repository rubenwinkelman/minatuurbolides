// Winkelwagen-API voor de browser: GET leest de winkelwagen, POST wijzigt hem.
import type { APIRoute } from "astro";
import { addToCart, getCart, removeLine, updateLine } from "../../lib/shopify";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const message = (e: unknown) => (e instanceof Error ? e.message : "Onbekende fout.");

export const GET: APIRoute = async ({ cookies }) => {
  try {
    return json(await getCart(cookies));
  } catch (e) {
    return json({ error: `De winkelwagen kon niet worden geladen: ${message(e)}` }, 502);
  }
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const body = (await request.json().catch(() => null)) as
    | { action?: string; variantId?: unknown; lineId?: unknown; qty?: unknown }
    | null;
  if (!body || typeof body.action !== "string") return json({ error: "Ongeldig verzoek." }, 400);

  const qty = Number(body.qty ?? 1);
  if (!Number.isInteger(qty) || qty < 0 || qty > 99) return json({ error: "Kies een aantal tussen 0 en 99." }, 400);

  try {
    switch (body.action) {
      case "add":
        if (typeof body.variantId !== "string" || qty < 1) return json({ error: "Ongeldig product." }, 400);
        await addToCart(cookies, body.variantId, qty);
        break;
      case "update":
        if (typeof body.lineId !== "string") return json({ error: "Ongeldige regel." }, 400);
        await updateLine(cookies, body.lineId, qty);
        break;
      case "remove":
        if (typeof body.lineId !== "string") return json({ error: "Ongeldige regel." }, 400);
        await removeLine(cookies, body.lineId);
        break;
      default:
        return json({ error: "Onbekende actie." }, 400);
    }
    return json(await getCart(cookies));
  } catch (e) {
    return json({ error: message(e) }, 502);
  }
};
