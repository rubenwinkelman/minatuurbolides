/** Algemene vormen, plus silhouetten van echte auto's op ware verhoudingen. */
export type CarType =
  | "coupe" | "sports" | "sedan" | "limo" | "compact" | "truck"
  | "gto" | "p911" | "stratos" | "gt40" | "sl300" | "pullman" | "mini" | "daf";

/** Beschrijving van een getekende auto: carrosserievorm, kleuren en extra's. */
export interface Art {
  type: CarType;
  color: string;
  /** Andere kleur voor het dak (bijv. het witte dak van de Mini). */
  top?: string;
  stripe?: string;
  stripe2?: string;
  number?: string;
  spoiler?: boolean;
  lightbar?: boolean;
  box?: string;
  boxText?: string;
}

export interface Product {
  id: string;
  handle: string;
  title: string;
  description: string;
  price: string;
  currency: string;
  variantId: string | null;
  available: boolean;
  image: string;
  imageAlt: string;
  /** Bijvoorbeeld "1:43", of null als onbekend. */
  scale: string | null;
  /** Lengte van de echte auto in meters, voor de liniaal. */
  realLength: number | null;
  material: string | null;
  art: Art | null;
}

export interface CartLine {
  id: string;
  qty: number;
  title: string;
  handle: string;
  price: string;
  currency: string;
  image: string;
  art: Art | null;
  scale: string | null;
}

export interface Cart {
  live: boolean;
  count: number;
  total: string;
  currency: string;
  checkoutUrl: string | null;
  lines: CartLine[];
}
