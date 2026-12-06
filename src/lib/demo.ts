// Voorbeeldcollectie voor de demo-modus (als er nog geen Shopify-winkel gekoppeld is).
import type { Art, Product } from "./types";

const MATERIAL = "Die-cast metaal met kunststof details";

interface DemoInput {
  handle: string;
  title: string;
  scale: string;
  price: string;
  realLength: number;
  available: boolean;
  description: string;
  art: Art;
}

const INPUT: DemoInput[] = [
  {
    handle: "ferrari-250-gto-1962", title: "Ferrari 250 GTO (1962)", scale: "1:18", price: "94.95", realLength: 4.33, available: true,
    description: "De 250 GTO is een van de beroemdste raceauto's ooit: er werden er maar 36 gebouwd. Op 1:18 zie je elk detail, van de luchtinlaten in de neus tot de spaakvelgen.",
    art: { type: "gto", color: "#C1121F", number: "4" },
  },
  {
    handle: "porsche-911-carrera-rs-27-1973", title: "Porsche 911 Carrera RS 2.7 (1973)", scale: "1:43", price: "39.95", realLength: 4.15, available: true,
    description: "De lichtgewicht 911 met de eendenstaart-spoiler, in wit met rode Carrera-belettering. Het formaat waarin de meeste verzamelaars beginnen.",
    art: { type: "p911", color: "#F2F2F0", stripe: "#C1121F" },
  },
  {
    handle: "lancia-stratos-hf-rally", title: "Lancia Stratos HF rally", scale: "1:43", price: "42.95", realLength: 3.71, available: true,
    description: "De wigvormige Stratos won drie keer op rij het wereldkampioenschap rally (1974 tot 1976). In wit met groene en rode strepen, klaar voor de grindetappe op je plank.",
    art: { type: "stratos", color: "#F2F2F0", stripe: "#1E7B3C", stripe2: "#C1121F", number: "1" },
  },
  {
    handle: "ford-gt40-mk1-1968", title: "Ford GT40 Mk I (1968)", scale: "1:43", price: "44.95", realLength: 4.03, available: true,
    description: "In lichtblauw met oranje streep: de kleuren van de GT40 die in 1968 en 1969 de 24 uur van Le Mans won. Laag, breed en maar 1,03 meter hoog in het echt.",
    art: { type: "gt40", color: "#8DC8E8", stripe: "#F47B20", number: "9" },
  },
  {
    handle: "mercedes-benz-300-sl-1954", title: "Mercedes-Benz 300 SL (1954)", scale: "1:18", price: "89.95", realLength: 4.52, available: true,
    description: "De 'Gullwing' met de vleugeldeuren, in zilvergrijs. Een klassieker die op 1:18 op de bovenste plank thuishoort.",
    art: { type: "sl300", color: "#C3C8CF" },
  },
  {
    handle: "mercedes-benz-600-pullman-1964", title: "Mercedes-Benz 600 Pullman (1964)", scale: "1:24", price: "64.00", realLength: 6.24, available: true,
    description: "De verlengde Pullman van ruim zes meter, in diepzwart met drie zijruiten. Een stil pronkstuk voor de vitrine.",
    art: { type: "pullman", color: "#1B1D22" },
  },
  {
    handle: "porsche-911-rijkspolitie", title: "Porsche 911 Rijkspolitie", scale: "1:43", price: "46.00", realLength: 4.16, available: false,
    description: "In de uitvoering van de Nederlandse Rijkspolitie, die jarenlang met de 911 over de snelweg patrouilleerde. Met zwaailichten op het dak.",
    art: { type: "p911", color: "#F2F2F0", stripe: "#F47B20", lightbar: true },
  },
  {
    handle: "mini-cooper-s-1964", title: "Mini Cooper S (1964)", scale: "1:64", price: "14.95", realLength: 3.05, available: true,
    description: "De rode Mini met startnummer 37, naar de winnaar van de Rally van Monte Carlo in 1964. Klein, goedkoop en precies het model dat je er nog even bij pakt.",
    art: { type: "mini", color: "#B3121B", top: "#F5F5F2", number: "37" },
  },
  {
    handle: "daf-cf-bakwagen", title: "DAF CF bakwagen", scale: "1:87", price: "24.50", realLength: 9.5, available: true,
    description: "Bakwagen met witte cabine en een gesloten laadbak. Op 1:87 past hij precies bij H0-modelspoorbanen.",
    art: { type: "daf", color: "#F2F2F0", box: "#121212", stripe: "#D9381E", boxText: "Miniatuur Bolides" },
  },
];

export const DEMO_PRODUCTS: Product[] = INPUT.map((p, i) => ({
  id: `demo-${i + 1}`,
  variantId: `demo-${i + 1}`,
  currency: "EUR",
  image: "",
  imageAlt: p.title,
  material: MATERIAL,
  ...p,
}));

/** De auto in de schaal-showroom op de homepage. */
export const HERO = {
  realLength: 4.33,
  maxCm: 28,
  art: { type: "gto", color: "#C1121F", number: "4" } as Art,
  label: "Ferrari 250 GTO in rood met startnummer 4",
};
