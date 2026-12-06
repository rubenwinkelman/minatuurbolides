import type { Product } from "./types";

export const SCALES = ["1:18", "1:24", "1:43", "1:64", "1:87"] as const;

export const money = (amount: string | number, currency = "EUR") =>
  new Intl.NumberFormat("nl-NL", { style: "currency", currency }).format(Number(amount));

export const fmtCm = (n: number) =>
  n.toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " cm";

export const fmtM = (n: number) =>
  n.toLocaleString("nl-NL", { maximumFractionDigits: 1 }) + " meter";

export const scaleNum = (s: string | null | undefined) => (s ? Number(String(s).split(":")[1]) : null);

/** Lengte van het schaalmodel in centimeters, of null als schaal of lengte onbekend is. */
export function modelCm(p: Pick<Product, "realLength" | "scale">): number | null {
  const n = scaleNum(p.scale);
  return p.realLength && n ? (p.realLength * 100) / n : null;
}

/** Bereik van de liniaal: ruim boven de modellengte, afgerond op 5 cm. */
export const rulerMax = (cm: number) => Math.max(10, Math.ceil((cm * 1.15) / 5) * 5);

export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

/** Vraagt een Shopify-afbeelding in de juiste breedte op via de CDN. */
export function sizedImage(url: string, width: number): string {
  if (!url) return url;
  try {
    const u = new URL(url);
    u.searchParams.set("width", String(width));
    return u.toString();
  } catch {
    return url;
  }
}
