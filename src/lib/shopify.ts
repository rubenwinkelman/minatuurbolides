// Serverkant: praat met de Shopify Storefront API. Het token verlaat de server nooit.
// Zonder SHOPIFY_STORE_DOMAIN en SHOPIFY_STOREFRONT_TOKEN draait alles op demo-data.
import { env } from "cloudflare:workers";
import type { AstroCookies } from "astro";
import { DEMO_PRODUCTS } from "./demo";
import type { Cart, CartLine, Product } from "./types";

const vars = env as unknown as Record<string, string | undefined>;
const DOMAIN = (vars.SHOPIFY_STORE_DOMAIN ?? "").trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");
const TOKEN = (vars.SHOPIFY_STOREFRONT_TOKEN ?? "").trim();
const API_VERSION = (vars.SHOPIFY_API_VERSION ?? "").trim() || "2026-10";

export const LIVE = Boolean(DOMAIN && TOKEN);
const CURRENCY = "EUR";

const CART_COOKIE = "mb_cart";
const DEMO_COOKIE = "mb_demo_cart";
const COOKIE_OPTS = {
  path: "/",
  httpOnly: true,
  sameSite: "lax" as const,
  secure: import.meta.env.PROD,
  maxAge: 60 * 60 * 24 * 30,
};

// ---------- GraphQL ----------

async function gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(`https://${DOMAIN}/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`Shopify antwoordde met status ${res.status}.`);
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (json.errors?.length) throw new Error(json.errors[0].message);
  if (!json.data) throw new Error("Shopify gaf een leeg antwoord.");
  return json.data;
}

interface UserErrors { userErrors: { message: string }[] }
function check<P extends UserErrors>(payload: P): P {
  if (payload.userErrors?.length) throw new Error(payload.userErrors[0].message);
  return payload;
}

// ---------- producten ----------

const PRODUCT_FIELDS = `
  id title handle description tags availableForSale
  featuredImage { url altText }
  priceRange { minVariantPrice { amount currencyCode } }
  variants(first: 1) { edges { node { id } } }
`;

interface ShopifyProduct {
  id: string; title: string; handle: string; description: string; tags: string[];
  availableForSale: boolean;
  featuredImage: { url: string; altText: string | null } | null;
  priceRange: { minVariantPrice: { amount: string; currencyCode: string } };
  variants: { edges: { node: { id: string } }[] };
}

/** Haalt de schaal ("1:43") uit de titel of de tags van een product. */
export function findScale(title: string, tags: string[] = []): string | null {
  const m = [title, ...tags].join(" ").match(/1\s*:\s*(\d{1,3})/);
  return m ? `1:${m[1]}` : null;
}

function normalizeProduct(p: ShopifyProduct): Product {
  return {
    id: p.id,
    handle: p.handle,
    title: p.title,
    description: p.description,
    price: p.priceRange.minVariantPrice.amount,
    currency: p.priceRange.minVariantPrice.currencyCode,
    image: p.featuredImage?.url ?? "",
    imageAlt: p.featuredImage?.altText || p.title,
    variantId: p.variants.edges[0]?.node.id ?? null,
    available: p.availableForSale,
    scale: findScale(p.title, p.tags),
    realLength: null,
    material: null,
    art: null,
  };
}

export async function getProducts(): Promise<Product[]> {
  if (!LIVE) return DEMO_PRODUCTS;
  const d = await gql<{ products: { edges: { node: ShopifyProduct }[] } }>(
    `query { products(first: 60, sortKey: CREATED_AT, reverse: true) { edges { node { ${PRODUCT_FIELDS} } } } }`,
  );
  return d.products.edges.map((e) => normalizeProduct(e.node));
}

export async function getProduct(handle: string): Promise<Product | null> {
  if (!LIVE) return DEMO_PRODUCTS.find((p) => p.handle === handle) ?? null;
  const d = await gql<{ product: ShopifyProduct | null }>(
    `query ($handle: String!) { product(handle: $handle) { ${PRODUCT_FIELDS} } }`,
    { handle },
  );
  return d.product ? normalizeProduct(d.product) : null;
}

// ---------- winkelwagen ----------

const CART_FIELDS = `
  id checkoutUrl totalQuantity
  cost { subtotalAmount { amount currencyCode } }
  lines(first: 100) { edges { node {
    id quantity
    cost { totalAmount { amount currencyCode } }
    merchandise { ... on ProductVariant { id title image { url } product { title handle tags } } }
  } } }
`;

interface ShopifyCart {
  id: string; checkoutUrl: string; totalQuantity: number;
  cost: { subtotalAmount: { amount: string; currencyCode: string } };
  lines: { edges: { node: {
    id: string; quantity: number;
    cost: { totalAmount: { amount: string; currencyCode: string } };
    merchandise: { id: string; title: string; image: { url: string } | null; product: { title: string; handle: string; tags: string[] } };
  } }[] };
}

const emptyCart = (): Cart => ({ live: LIVE, count: 0, total: "0.00", currency: CURRENCY, checkoutUrl: null, lines: [] });

function normalizeCart(c: ShopifyCart): Cart {
  return {
    live: true,
    count: c.totalQuantity,
    total: c.cost.subtotalAmount.amount,
    currency: c.cost.subtotalAmount.currencyCode,
    checkoutUrl: c.checkoutUrl,
    lines: c.lines.edges.map(({ node: n }): CartLine => {
      const m = n.merchandise;
      const variant = m.title && m.title !== "Default Title" ? ` (${m.title})` : "";
      return {
        id: n.id,
        qty: n.quantity,
        title: m.product.title + variant,
        handle: m.product.handle,
        price: n.cost.totalAmount.amount,
        currency: n.cost.totalAmount.currencyCode,
        image: m.image?.url ?? "",
        art: null,
        scale: findScale(m.product.title, m.product.tags),
      };
    }),
  };
}

// demo-winkelwagen in een cookie: [{ v: variantId, q: aantal }]
function readDemo(cookies: AstroCookies): { v: string; q: number }[] {
  try {
    const raw = cookies.get(DEMO_COOKIE)?.json();
    if (!Array.isArray(raw)) return [];
    return raw.filter((i) =>
      i && typeof i.v === "string" && Number.isInteger(i.q) && i.q > 0 &&
      DEMO_PRODUCTS.some((p) => p.variantId === i.v));
  } catch {
    return [];
  }
}
const writeDemo = (cookies: AstroCookies, items: { v: string; q: number }[]) =>
  cookies.set(DEMO_COOKIE, JSON.stringify(items), COOKIE_OPTS);

function demoCart(items: { v: string; q: number }[]): Cart {
  const lines: CartLine[] = items.map((i) => {
    const p = DEMO_PRODUCTS.find((x) => x.variantId === i.v)!;
    return {
      id: i.v, qty: i.q, title: p.title, handle: p.handle,
      price: (Number(p.price) * i.q).toFixed(2), currency: CURRENCY,
      image: "", art: p.art, scale: p.scale,
    };
  });
  return {
    live: false,
    count: lines.reduce((s, l) => s + l.qty, 0),
    total: lines.reduce((s, l) => s + Number(l.price), 0).toFixed(2),
    currency: CURRENCY,
    checkoutUrl: null,
    lines,
  };
}

export async function getCart(cookies: AstroCookies): Promise<Cart> {
  if (!LIVE) return demoCart(readDemo(cookies));
  const id = cookies.get(CART_COOKIE)?.value;
  if (!id) return emptyCart();
  const d = await gql<{ cart: ShopifyCart | null }>(`query ($id: ID!) { cart(id: $id) { ${CART_FIELDS} } }`, { id });
  if (!d.cart) {
    cookies.delete(CART_COOKIE, { path: "/" });
    return emptyCart();
  }
  return normalizeCart(d.cart);
}

export async function addToCart(cookies: AstroCookies, variantId: string, qty: number): Promise<void> {
  if (!LIVE) {
    const items = readDemo(cookies);
    if (!DEMO_PRODUCTS.some((p) => p.variantId === variantId && p.available)) throw new Error("Dit model is niet beschikbaar.");
    const found = items.find((i) => i.v === variantId);
    if (found) found.q = Math.min(99, found.q + qty);
    else items.push({ v: variantId, q: qty });
    writeDemo(cookies, items);
    return;
  }
  const lines = [{ merchandiseId: variantId, quantity: qty }];
  const id = cookies.get(CART_COOKIE)?.value;
  if (id) {
    try {
      const d = await gql<{ cartLinesAdd: UserErrors & { cart: { id: string } | null } }>(
        `mutation ($id: ID!, $lines: [CartLineInput!]!) { cartLinesAdd(cartId: $id, lines: $lines) { cart { id } userErrors { message } } }`,
        { id, lines },
      );
      if (check(d.cartLinesAdd).cart) return;
    } catch {
      // Winkelwagen verlopen of onbekend: hieronder een nieuwe maken.
      // Lukt dat ook niet, dan geeft cartCreate de echte foutmelding.
    }
  }
  const d = await gql<{ cartCreate: UserErrors & { cart: { id: string } | null } }>(
    `mutation ($lines: [CartLineInput!]!) { cartCreate(input: { lines: $lines }) { cart { id } userErrors { message } } }`,
    { lines },
  );
  const cart = check(d.cartCreate).cart;
  if (!cart) throw new Error("De winkelwagen kon niet worden aangemaakt.");
  cookies.set(CART_COOKIE, cart.id, COOKIE_OPTS);
}

export async function updateLine(cookies: AstroCookies, lineId: string, qty: number): Promise<void> {
  if (qty <= 0) return removeLine(cookies, lineId);
  if (!LIVE) {
    const items = readDemo(cookies);
    const found = items.find((i) => i.v === lineId);
    if (found) found.q = Math.min(99, qty);
    writeDemo(cookies, items);
    return;
  }
  const id = cookies.get(CART_COOKIE)?.value;
  if (!id) return;
  const d = await gql<{ cartLinesUpdate: UserErrors }>(
    `mutation ($id: ID!, $lines: [CartLineUpdateInput!]!) { cartLinesUpdate(cartId: $id, lines: $lines) { cart { id } userErrors { message } } }`,
    { id, lines: [{ id: lineId, quantity: qty }] },
  );
  check(d.cartLinesUpdate);
}

export async function removeLine(cookies: AstroCookies, lineId: string): Promise<void> {
  if (!LIVE) {
    writeDemo(cookies, readDemo(cookies).filter((i) => i.v !== lineId));
    return;
  }
  const id = cookies.get(CART_COOKIE)?.value;
  if (!id) return;
  const d = await gql<{ cartLinesRemove: UserErrors }>(
    `mutation ($id: ID!, $ids: [ID!]!) { cartLinesRemove(cartId: $id, lineIds: $ids) { cart { id } userErrors { message } } }`,
    { id, ids: [lineId] },
  );
  check(d.cartLinesRemove);
}
