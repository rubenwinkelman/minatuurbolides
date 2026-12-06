// Instellingen voor de hele site.
import { env } from "cloudflare:workers";
import { LIVE } from "./shopify";

const vars = env as unknown as Record<string, string | undefined>;

/**
 * Zoekmachines vragen de site niet op te nemen (meta robots "noindex").
 * Aan via SITE_NOINDEX = "true" in wrangler.jsonc (de demowebshop), en altijd zolang er
 * nog geen Shopify-winkel gekoppeld is: verzonnen demo-producten horen niet in Google.
 * Voor een echte winkel: SITE_NOINDEX op "false" zetten.
 */
export const NOINDEX = (vars.SITE_NOINDEX ?? "").trim().toLowerCase() === "true" || !LIVE;
