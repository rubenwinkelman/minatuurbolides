// Tekent zij-aanzichten van schaalmodellen als SVG. Werkt op de server en in de browser.
// De auto rijdt naar rechts: rechts is de neus, links de achterkant. De grond ligt op y = 150.
import type { Art, CarType } from "./types";
import { esc } from "./format";

type Rim = "spoke" | "wire" | "fuchs" | "cap" | "steel";

interface Shape {
  body: string;
  windows: string[];
  wheels: number[];
  /** Straal van de banden. */
  r?: number;
  /** Hoogte van de wielnaven (standaard 128). */
  wy?: number;
  rim?: Rim;
  left: number;
  right: number;
  stripeY: number;
  lightY: number;
  /** Ronde koplamp: [x, y, straal]. Anders een kleine rechthoek. */
  lamp?: [number, number, number];
  numX: number | null;
  roof: [number, number];
  box?: { x: number; y: number; w: number; h: number };
  /** Dakpaneel dat een eigen kleur kan krijgen (art.top). */
  top?: string;
  /** Naden, roosters en chroom, bovenop de carrosserie. */
  details?: string;
}

// ---------- hulpjes voor details ----------
const seam = (d: string) =>
  `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`;
const chrome = (d: string, w = 2.6) =>
  `<path d="${d}" fill="none" stroke="#eef0f3" stroke-width="${w}" stroke-linecap="round"/>` +
  `<path d="${d}" fill="none" stroke="#8b939e" stroke-opacity=".5" stroke-width="${w / 3}" stroke-linecap="round" transform="translate(0 ${w / 3})"/>`;
const dark = (d: string, o = 0.75) => `<path d="${d}" fill="#111317" fill-opacity="${o}"/>`;
/** Chromen wenkbrauw boven een wielkast. */
const brow = (x: number, wy: number, r: number) =>
  chrome(`M${x - r - 8} ${wy - 2} Q${x} ${wy - r * 2 - 14} ${x + r + 8} ${wy - 2}`, 3);
const repeat = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");

const TYPES: Record<CarType, Shape> = {
  // ---------- algemene vormen ----------
  coupe: {
    body: "M20 112 Q22 94 46 90 L108 84 Q138 52 186 48 L246 48 Q282 50 310 82 L372 90 Q392 94 394 110 L394 120 Q394 128 386 128 L28 128 Q20 128 20 120 Z",
    windows: ["M122 84 Q146 58 186 56 L210 56 L210 84 Z", "M218 56 L246 56 Q274 58 296 84 L218 84 Z"],
    wheels: [96, 318], left: 20, right: 394, stripeY: 100, lightY: 98, numX: 252, roof: [214, 48],
  },
  sports: {
    body: "M12 114 Q14 100 38 96 L140 86 Q174 60 218 58 L260 60 Q298 68 330 88 L384 94 Q398 98 398 112 L398 122 Q398 128 390 128 L20 128 Q12 128 12 122 Z",
    windows: ["M154 88 Q182 66 218 64 L256 66 Q284 72 308 88 Z"],
    wheels: [92, 328], left: 12, right: 398, stripeY: 103, lightY: 100, numX: 214, roof: [232, 58],
  },
  sedan: {
    body: "M16 112 Q18 96 40 92 L104 86 Q130 54 170 50 L264 50 Q300 54 324 86 L380 92 Q396 96 396 112 L396 122 Q396 128 388 128 L24 128 Q16 128 16 122 Z",
    windows: ["M116 86 Q138 58 170 57 L212 57 L212 86 Z", "M220 57 L262 57 Q292 60 310 86 L220 86 Z"],
    wheels: [90, 326], left: 16, right: 396, stripeY: 100, lightY: 98, numX: 216, roof: [216, 50],
  },
  limo: {
    body: "M6 112 Q8 96 30 92 L84 86 Q104 56 134 52 L300 52 Q330 56 348 86 L388 92 Q404 96 404 112 L404 122 Q404 128 396 128 L14 128 Q6 128 6 122 Z",
    windows: ["M96 86 Q114 60 136 59 L180 59 L180 86 Z", "M188 59 L250 59 L250 86 L188 86 Z", "M258 59 L298 59 Q324 62 336 86 L258 86 Z"],
    wheels: [70, 342], left: 6, right: 404, stripeY: 101, lightY: 98, numX: 216, roof: [216, 52],
  },
  compact: {
    body: "M44 116 Q46 98 64 94 L100 90 Q122 52 164 48 L246 48 Q286 50 316 88 L348 94 Q366 98 366 114 L366 122 Q366 128 358 128 L52 128 Q44 128 44 122 Z",
    windows: ["M114 90 Q132 58 164 56 L200 56 L200 90 Z", "M208 56 L244 56 Q276 58 300 90 L208 90 Z"],
    wheels: [110, 304], left: 44, right: 366, stripeY: 104, lightY: 100, numX: 205, roof: [205, 48],
  },
  truck: {
    body: "M262 128 L262 40 Q262 30 274 30 L350 30 Q374 30 384 56 L396 84 Q400 92 400 104 L400 120 Q400 128 392 128 Z",
    windows: ["M300 40 L348 40 Q364 42 372 62 L380 82 L300 82 Z"],
    wheels: [64, 118, 336], r: 20, left: 10, right: 400, stripeY: 96, lightY: 100, numX: null, roof: [330, 30],
    box: { x: 10, y: 14, w: 246, h: 98 },
  },

  // ---------- echte auto's, op ware verhoudingen ----------

  // Ferrari 250 GTO: 4,33 m lang, 1,21 m hoog, wielbasis 2,40 m. Lange lage neus, fastback met spoilerlipje.
  gto: {
    body: "M16 136 L12 118 Q10 100 16 93 L26 89 Q62 80 110 64 Q150 44 198 41 Q226 40 238 46 L272 80 Q302 82 332 85 Q372 89 392 99 Q405 108 402 122 Q400 135 388 136 Z",
    windows: ["M124 80 Q150 58 180 51 L184 80 Z", "M192 50 Q222 46 236 52 L262 80 L192 80 Z"],
    wheels: [94, 310], r: 28, wy: 122, rim: "wire",
    left: 10, right: 404, stripeY: 104, lightY: 98, lamp: [390, 98, 6], numX: 200, roof: [200, 41],
    details:
      seam("M188 82 L192 132") + seam("M262 84 L262 130") + seam("M30 92 Q40 96 44 106") +
      repeat(3, (i) => dark(`M${268 + i * 9} 98 q3 0 3 3 v12 q0 3 -3 3 q-3 0 -3 -3 v-12 q0 -3 3 -3 Z`, 0.8)) +
      dark("M356 90 q14 2 22 8 l-2 3 q-10 -5 -21 -7 Z", 0.5) +
      chrome("M200 96 L214 96", 2),
  },

  // Porsche 911 Carrera RS 2.7: 4,15 m lang, 1,32 m hoog, wielbasis 2,27 m. Fastback met ducktail, ronde koplampen.
  p911: {
    body: "M18 136 L12 122 Q10 108 16 102 L21 90 L48 92 Q86 66 128 40 Q168 26 208 26 Q236 27 248 34 L290 74 Q326 77 356 81 Q378 76 388 84 Q402 100 400 122 Q398 135 388 136 Z",
    windows: ["M126 74 Q160 42 204 35 L216 35 L216 74 Z", "M224 35 L242 37 Q262 54 280 74 L224 74 Z"],
    wheels: [109, 322], r: 28, wy: 122, rim: "fuchs",
    left: 10, right: 402, stripeY: 112, lightY: 96, lamp: [384, 86, 7], numX: 214, roof: [208, 26],
    details:
      seam("M220 78 L226 132") + seam("M282 78 L284 130") + seam("M24 100 L46 96") +
      chrome("M236 92 L250 92", 2) + chrome("M24 112 L36 112", 2) +
      repeat(5, (i) => dark(`M${60 + i * 9} ${70 - i * 4} l7 -3 l1 2 l-7 3 Z`, 0.45)),
  },

  // Lancia Stratos HF: 3,71 m lang, 1,11 m hoog, wielbasis 2,18 m. Wig met rondlopende voorruit.
  stratos: {
    body: "M16 136 L12 116 Q12 98 22 94 L60 90 Q100 70 140 44 Q160 34 190 33 Q210 33 220 38 Q270 70 330 92 Q380 104 398 112 Q405 118 401 128 Q397 136 386 136 Z",
    windows: ["M156 84 Q172 54 194 46 L212 46 Q232 58 250 84 Z"],
    wheels: [94, 323], r: 30, wy: 120, rim: "cap",
    left: 10, right: 404, stripeY: 104, lightY: 112, numX: 200, roof: [190, 33],
    details:
      seam("M146 88 L148 134") + seam("M258 88 L262 134") +
      repeat(7, (i) => seam(`M${66 + i * 10} ${88 - i * 4} l10 -2`)) +
      dark("M322 96 q24 5 46 12 l-1 3 q-22 -6 -46 -12 Z", 0.5),
  },

  // Ford GT40 Mk I: 4,03 m lang, 1,03 m hoog, wielbasis 2,42 m. Heel laag, lange achterkant met Kamm-staart.
  gt40: {
    body: "M14 136 L10 112 Q10 98 18 94 L60 86 Q110 74 150 56 Q170 50 196 50 Q214 50 226 56 Q262 76 300 86 Q350 94 390 104 Q404 110 402 124 Q400 136 388 136 Z",
    windows: ["M156 84 Q174 60 196 56 L212 56 Q234 66 250 84 Z"],
    wheels: [87, 322], r: 30, wy: 120, rim: "wire",
    left: 8, right: 404, stripeY: 100, lightY: 106, lamp: [388, 104, 6], numX: 200, roof: [196, 50],
    details:
      seam("M150 88 L156 134") + seam("M254 88 L258 134") + seam("M172 56 L178 86") +
      dark("M118 100 q16 -2 28 0 v10 q-14 -2 -28 0 Z", 0.7) +
      repeat(4, (i) => seam(`M${40 + i * 14} 90 l10 -1`)),
  },

  // Mercedes-Benz 300 SL: 4,52 m lang, 1,30 m hoog, wielbasis 2,40 m. Lange motorkap, chromen wenkbrauwen.
  sl300: {
    body: "M18 136 L14 120 Q12 104 22 98 Q60 90 100 70 Q130 44 170 40 Q196 38 210 42 L242 78 Q300 82 360 86 Q392 90 400 104 Q404 120 398 130 Q394 136 384 136 Z",
    windows: ["M110 78 Q132 50 168 46 L182 46 L182 78 Z", "M190 46 L206 47 L232 78 L190 78 Z"],
    wheels: [101, 307], r: 28, wy: 122, rim: "cap",
    left: 12, right: 404, stripeY: 104, lightY: 96, lamp: [392, 96, 6], numX: 200, roof: [175, 40],
    details:
      brow(101, 122, 28) + brow(307, 122, 28) +
      chrome("M252 100 L280 100", 2.2) + chrome("M252 107 L280 107", 2.2) +
      seam("M108 82 L114 130") + seam("M236 82 L240 130") + chrome("M140 120 L230 120", 1.6),
  },

  // Mercedes-Benz 600 Pullman: 6,24 m lang, 1,51 m hoog, wielbasis 3,90 m. Statige rechte lijnen, vier zijruiten.
  pullman: {
    body: "M14 136 L10 120 Q10 104 18 100 L22 92 L82 88 L104 60 Q108 56 116 56 L300 56 Q306 56 310 60 L332 86 L384 90 Q398 92 400 104 L402 124 Q402 136 390 136 Z",
    windows: ["M110 86 L118 62 L164 62 L164 86 Z", "M172 62 L224 62 L224 86 L172 86 Z", "M232 62 L282 62 L282 86 L232 86 Z", "M290 62 L302 62 L324 86 L290 86 Z"],
    wheels: [90, 334], r: 23, wy: 127, rim: "steel",
    left: 10, right: 402, stripeY: 101, lightY: 98, lamp: [396, 100, 5], numX: null, roof: [200, 56],
    details:
      chrome("M24 92 L392 92", 2) + chrome("M40 128 L370 128", 2) +
      seam("M168 92 L168 130") + seam("M228 92 L228 130") + seam("M286 92 L288 130") +
      chrome("M398 96 L398 120", 3) + chrome("M10 120 L18 120", 3),
  },

  // Mini Cooper S: 3,05 m lang, 1,35 m hoog, wielbasis 2,04 m. Kort en hoog, wieltjes van 10 inch, wit dak.
  mini: {
    body: "M60 136 Q53 134 53 122 L53 80 Q53 68 62 66 L72 26 Q76 15 90 15 L240 15 Q256 15 262 26 L290 64 Q326 66 346 70 Q358 73 359 88 L360 124 Q360 136 348 136 Z",
    windows: ["M78 62 L84 38 Q86 33 92 33 L160 33 L160 62 Z", "M168 33 L248 33 Q254 33 258 39 L274 62 L168 62 Z"],
    top: "M60 29 L70 29 L74 20 Q78 15 90 15 L240 15 Q254 15 260 22 L266 29 Z",
    wheels: [105, 309], r: 26, wy: 124, rim: "steel",
    left: 52, right: 360, stripeY: 96, lightY: 84, lamp: [352, 82, 7], numX: 214, roof: [167, 15],
    details:
      seam("M164 66 L164 130") + seam("M278 66 L282 128") +
      seam("M56 66 L356 70") +
      repeat(3, (i) => chrome(`M352 ${98 + i * 6} L360 ${98 + i * 6}`, 1.6)) +
      chrome("M54 122 L66 122", 3) + chrome("M350 126 L362 126", 3),
  },

  // DAF CF bakwagen: 9,5 m lang, ca. 3,6 m hoog. Cabine boven de vooras, gesloten laadbak.
  daf: {
    body: "M306 132 L306 34 Q306 26 314 26 L374 26 Q386 26 390 34 L398 64 L400 72 L400 124 Q400 132 392 132 Z",
    windows: ["M330 36 L374 36 L374 62 L330 62 Z", "M380 36 L386 36 Q390 38 392 44 L396 62 L380 62 Z"],
    wheels: [118, 343], r: 20, wy: 130, rim: "steel",
    left: 11, right: 400, stripeY: 96, lightY: 106, numX: null, roof: [350, 26],
    box: { x: 11, y: 4, w: 291, h: 106 },
    details:
      seam("M334 66 L334 128") + seam("M306 70 L398 70") +
      repeat(4, (i) => dark(`M392 ${78 + i * 7} h8 v3 h-8 Z`, 0.6)) +
      dark("M262 112 h36 v16 q0 4 -4 4 h-28 q-4 0 -4 -4 Z", 0.85) +
      chrome("M140 126 L320 126", 1.6) +
      dark("M318 108 h14 v24 h-14 Z", 0.5),
  },
};

export const VIEW_WIDTH = 410;

export function bounds(type: CarType | undefined) {
  const t = TYPES[type ?? "coupe"] ?? TYPES.coupe;
  return { left: t.left, right: t.right };
}

/** Breedte en linkermarge (in %) zodat de carrosserie precies op de liniaal past. */
export function slotGeometry(type: CarType | undefined, valueCm: number, maxCm: number) {
  const b = bounds(type);
  const width = (valueCm / maxCm) * 100 * (VIEW_WIDTH / (b.right - b.left));
  return { width, marginLeft: -(b.left / VIEW_WIDTH) * width };
}

export function slotStyle(type: CarType | undefined, valueCm: number, maxCm: number) {
  const g = slotGeometry(type, valueCm, maxCm);
  return `width:${g.width.toFixed(3)}%;margin-left:${g.marginLeft.toFixed(3)}%`;
}

function rimArt(rim: Rim, r: number): string {
  const R = Math.round(r * 0.62);
  switch (rim) {
    case "wire": // spaakwielen met centrale knock-off
      return `<circle r="${R}" fill="#c9ced5"/>` +
        repeat(16, (i) => `<path d="M0 0 L${(R * Math.cos((i * Math.PI) / 8)).toFixed(1)} ${(R * Math.sin((i * Math.PI) / 8)).toFixed(1)}" stroke="#7d8591" stroke-width="1"/>`) +
        `<circle r="${R}" fill="none" stroke="#e9ecef" stroke-width="2.5"/>` +
        `<path d="M-6 0H6M0 -6V6" stroke="#f4f5f7" stroke-width="3" stroke-linecap="round"/><circle r="3" fill="#8b939e"/>`;
    case "fuchs": // vijf brede bladen, gepolijst
      return `<circle r="${R}" fill="#2a2d33"/>` +
        repeat(5, (i) => `<path d="M-4 -2 L-6 -${R - 2} Q0 -${R + 1} 6 -${R - 2} L4 -2 Z" fill="#dfe3e8" transform="rotate(${i * 72})"/>`) +
        `<circle r="${R}" fill="none" stroke="#f1f3f5" stroke-width="2.4"/><circle r="5" fill="#b9c0c9"/>`;
    case "cap": // gladde wieldop
      return `<circle r="${R}" fill="#d9dde2"/><circle r="${R - 4}" fill="none" stroke="#9aa2ad" stroke-width="1.5"/>` +
        `<circle r="${Math.round(R * 0.4)}" fill="#eef0f3" stroke="#9aa2ad" stroke-width="1"/>`;
    case "steel": // stalen velg met naafkap
      return `<circle r="${R}" fill="#b4bbc4"/>` +
        repeat(6, (i) => `<circle cx="${(R * 0.62 * Math.cos((i * Math.PI) / 3)).toFixed(1)}" cy="${(R * 0.62 * Math.sin((i * Math.PI) / 3)).toFixed(1)}" r="1.6" fill="#6b7480"/>`) +
        `<circle r="${Math.round(R * 0.45)}" fill="#e3e6ea" stroke="#8b939e" stroke-width="1"/>`;
    default: {
      const s = R - 1;
      const d = Math.round(s * 0.707 * 10) / 10;
      return `<circle r="${R}" fill="#d3d8de"/>` +
        `<path d="M0 -${s}V${s}M-${s} 0H${s}M-${d} -${d}L${d} ${d}M-${d} ${d}L${d} -${d}" stroke="#8b939e" stroke-width="2.4"/>` +
        `<circle r="${Math.round(R * 0.35)}" fill="#6b7480"/>`;
    }
  }
}

function wheel(x: number, wy: number, r: number, rim: Rim) {
  return `<g transform="translate(${x} ${wy})"><g class="spin">` +
    `<circle r="${r}" fill="#16181c"/>` +
    `<circle r="${r - 3}" fill="none" stroke="#2c3037" stroke-width="2"/>` +
    rimArt(rim, r) +
    `</g></g>`;
}

export function renderCar(art: Art, opts: { label?: string; className?: string } = {}): string {
  const t = TYPES[art.type] ?? TYPES.coupe;
  const id = "car" + Math.random().toString(36).slice(2, 9);
  const r = t.r ?? 22;
  const wy = t.wy ?? 128;
  const o: string[] = [];

  o.push(`<svg class="car ${esc(opts.className ?? "")}" viewBox="0 0 410 151" overflow="visible" role="img" aria-label="${esc(opts.label ?? "Schaalmodel")}" focusable="false">`);
  o.push(`<defs>` +
    `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset=".44" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>` +
    `<linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#6683a3"/><stop offset=".5" stop-color="#1b2633"/><stop offset="1" stop-color="#0f151d"/></linearGradient>` +
    `<clipPath id="${id}c"><path d="${t.body}"/></clipPath>` +
    `<filter id="${id}s" x="-10%" y="-300%" width="120%" height="700%"><feGaussianBlur stdDeviation="4"/></filter>` +
    `</defs>`);

  // schaduw op de vloer
  o.push(`<ellipse cx="${(t.left + t.right) / 2}" cy="${wy + r - 2}" rx="${(t.right - t.left) / 2}" ry="5" fill="#000" opacity=".4" filter="url(#${id}s)"/>`);

  // laadbak van de vrachtwagen
  if (t.box) {
    const b = t.box;
    o.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="4" fill="${esc(art.box ?? "#f2f2f0")}"/>`);
    o.push(`<rect x="${b.x}" y="${b.y + b.h - 36}" width="${b.w}" height="8" fill="${esc(art.stripe ?? art.color)}"/>`);
    o.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="4" fill="url(#${id}g)"/>`);
    if (art.boxText) {
      o.push(`<text x="${b.x + b.w / 2}" y="${b.y + b.h / 2 - 2}" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-weight="800" font-size="24" fill="${esc(art.color)}">${esc(art.boxText)}</text>`);
    }
    o.push(`<rect x="${b.x}" y="${b.y + b.h}" width="${t.right - b.x}" height="12" rx="2" fill="#2a2d33"/>`);
  }

  // carrosserie met strepen, dak, wielkasten en glans
  o.push(`<path d="${t.body}" fill="${esc(art.color)}"/>`);
  o.push(`<g clip-path="url(#${id}c)">`);
  if (t.top && art.top) o.push(`<path d="${t.top}" fill="${esc(art.top)}"/>`);
  if (art.stripe && !t.box) o.push(`<rect x="0" y="${t.stripeY}" width="410" height="7" fill="${esc(art.stripe)}"/>`);
  if (art.stripe2) o.push(`<rect x="0" y="${t.stripeY + 10}" width="410" height="5" fill="${esc(art.stripe2)}"/>`);
  t.wheels.forEach((x) => o.push(`<circle cx="${x}" cy="${wy}" r="${r + 5}" fill="#000" opacity=".5"/>`));
  o.push(`<path d="${t.body}" fill="url(#${id}g)"/>`);
  if (t.details) o.push(t.details);
  o.push(`</g>`);

  t.windows.forEach((w) => o.push(`<path d="${w}" fill="url(#${id}w)"/>`));

  // koplamp en achterlicht
  if (t.lamp) {
    const [lx, ly, lr] = t.lamp;
    o.push(`<circle cx="${lx}" cy="${ly}" r="${lr}" fill="#ffe9a8" stroke="#eef0f3" stroke-width="1.5"/>`);
  } else {
    o.push(`<rect x="${t.right - 9}" y="${t.lightY}" width="7" height="6" rx="2" fill="#ffe9a8"/>`);
  }
  if (!t.box) o.push(`<rect x="${t.left + 2}" y="${t.lightY}" width="6" height="6" rx="2" fill="#e04848"/>`);

  if (art.number && t.numX) {
    const cy = t.stripeY + 4;
    o.push(`<circle cx="${t.numX}" cy="${cy}" r="14" fill="#fff" stroke="#15171c" stroke-width="1.5"/>`);
    o.push(`<text x="${t.numX}" y="${cy + 6}" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-weight="900" font-size="${art.number.length > 1 ? 15 : 17}" fill="#15171c">${esc(art.number)}</text>`);
  }

  if (art.lightbar) {
    const [x, y] = t.roof;
    o.push(`<rect x="${x - 24}" y="${y - 3}" width="48" height="4" rx="1" fill="#2a2d33"/>`);
    o.push(`<rect x="${x - 22}" y="${y - 10}" width="22" height="8" rx="2" fill="#3a6df0"/>`);
    o.push(`<rect x="${x}" y="${y - 10}" width="22" height="8" rx="2" fill="#3a6df0"/>`);
  }

  if (art.spoiler) {
    const l = t.left;
    o.push(`<path d="M${l - 4} 98 L${l - 4} 80 L${l + 36} 80 L${l + 36} 87 L${l + 6} 87 L${l + 6} 98 Z" fill="${esc(art.stripe ?? "#15171c")}"/>`);
  }

  t.wheels.forEach((x) => o.push(wheel(x, wy, r, t.rim ?? "spoke")));
  o.push(`</svg>`);
  return o.join("");
}
