// Tekent zij-aanzichten van schaalmodellen als SVG, met eigen kleuren, strepen en startnummers.
(function () {
  let uid = 0;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const TYPES = {
    coupe: {
      body: "M20 112 Q22 94 46 90 L108 84 Q138 52 186 48 L246 48 Q282 50 310 82 L372 90 Q392 94 394 110 L394 120 Q394 128 386 128 L28 128 Q20 128 20 120 Z",
      windows: ["M122 84 Q146 58 186 56 L210 56 L210 84 Z", "M218 56 L246 56 Q274 58 296 84 L218 84 Z"],
      wheels: [96, 318], left: 20, right: 394, stripeY: 100, lightY: 98, numX: 252, roof: [214, 48]
    },
    sports: {
      body: "M12 114 Q14 100 38 96 L140 86 Q174 60 218 58 L260 60 Q298 68 330 88 L384 94 Q398 98 398 112 L398 122 Q398 128 390 128 L20 128 Q12 128 12 122 Z",
      windows: ["M154 88 Q182 66 218 64 L256 66 Q284 72 308 88 Z"],
      wheels: [92, 328], left: 12, right: 398, stripeY: 103, lightY: 100, numX: 214, roof: [232, 58]
    },
    sedan: {
      body: "M16 112 Q18 96 40 92 L104 86 Q130 54 170 50 L264 50 Q300 54 324 86 L380 92 Q396 96 396 112 L396 122 Q396 128 388 128 L24 128 Q16 128 16 122 Z",
      windows: ["M116 86 Q138 58 170 57 L212 57 L212 86 Z", "M220 57 L262 57 Q292 60 310 86 L220 86 Z"],
      wheels: [90, 326], left: 16, right: 396, stripeY: 100, lightY: 98, numX: 216, roof: [216, 50]
    },
    limo: {
      body: "M6 112 Q8 96 30 92 L84 86 Q104 56 134 52 L300 52 Q330 56 348 86 L388 92 Q404 96 404 112 L404 122 Q404 128 396 128 L14 128 Q6 128 6 122 Z",
      windows: ["M96 86 Q114 60 136 59 L180 59 L180 86 Z", "M188 59 L250 59 L250 86 L188 86 Z", "M258 59 L298 59 Q324 62 336 86 L258 86 Z"],
      wheels: [70, 342], left: 6, right: 404, stripeY: 101, lightY: 98, numX: 216, roof: [216, 52]
    },
    compact: {
      body: "M44 116 Q46 98 64 94 L100 90 Q122 52 164 48 L246 48 Q286 50 316 88 L348 94 Q366 98 366 114 L366 122 Q366 128 358 128 L52 128 Q44 128 44 122 Z",
      windows: ["M114 90 Q132 58 164 56 L200 56 L200 90 Z", "M208 56 L244 56 Q276 58 300 90 L208 90 Z"],
      wheels: [110, 304], left: 44, right: 366, stripeY: 104, lightY: 100, numX: 205, roof: [205, 48]
    },
    truck: {
      body: "M262 128 L262 40 Q262 30 274 30 L350 30 Q374 30 384 56 L396 84 Q400 92 400 104 L400 120 Q400 128 392 128 Z",
      windows: ["M300 40 L348 40 Q364 42 372 62 L380 82 L300 82 Z"],
      wheels: [64, 118, 336], r: 20, left: 10, right: 400, stripeY: 96, lightY: 100, numX: null, roof: [330, 30],
      box: { x: 10, y: 14, w: 246, h: 98 }
    }
  };

  function wheel(x, r) {
    const rim = Math.round(r * 0.6);
    const s = rim - 1;
    const d = Math.round(s * 0.707 * 10) / 10;
    return '<g transform="translate(' + x + ' 128)"><g class="spin">' +
      '<circle r="' + r + '" fill="#16181c"/>' +
      '<circle r="' + (r - 3) + '" fill="none" stroke="#2c3037" stroke-width="2"/>' +
      '<circle r="' + rim + '" fill="#d3d8de"/>' +
      '<path d="M0 -' + s + 'V' + s + 'M-' + s + ' 0H' + s + 'M-' + d + ' -' + d + 'L' + d + ' ' + d + 'M-' + d + ' ' + d + 'L' + d + ' -' + d + '" stroke="#8b939e" stroke-width="2.4"/>' +
      '<circle r="' + Math.round(rim * 0.35) + '" fill="#6b7480"/>' +
      '</g></g>';
  }

  function render(art, opts) {
    opts = opts || {};
    const t = TYPES[art.type] || TYPES.coupe;
    const id = "car" + (++uid);
    const r = t.r || 22;
    const o = [];

    o.push('<svg class="car ' + (opts.className || "") + '" viewBox="0 0 410 151" overflow="visible" role="img" aria-label="' + esc(opts.label || "Schaalmodel") + '" focusable="false">');
    o.push('<defs>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset=".44" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>' +
      '<linearGradient id="' + id + 'w" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#6683a3"/><stop offset=".5" stop-color="#1b2633"/><stop offset="1" stop-color="#0f151d"/></linearGradient>' +
      '<clipPath id="' + id + 'c"><path d="' + t.body + '"/></clipPath>' +
      '<filter id="' + id + 's" x="-10%" y="-300%" width="120%" height="700%"><feGaussianBlur stdDeviation="4"/></filter>' +
      '</defs>');

    // schaduw op de vloer
    o.push('<ellipse cx="' + (t.left + t.right) / 2 + '" cy="148" rx="' + (t.right - t.left) / 2 + '" ry="5" fill="#000" opacity=".4" filter="url(#' + id + 's)"/>');

    // laadbak van de vrachtwagen
    if (t.box) {
      const b = t.box;
      o.push('<rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" rx="4" fill="' + (art.box || "#f2f2f0") + '"/>');
      o.push('<rect x="' + b.x + '" y="' + (b.y + 62) + '" width="' + b.w + '" height="8" fill="' + (art.stripe || art.color) + '"/>');
      o.push('<rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" rx="4" fill="url(#' + id + 'g)"/>');
      if (art.boxText) {
        o.push('<text x="' + (b.x + b.w / 2) + '" y="' + (b.y + 50) + '" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-weight="800" font-size="24" fill="' + (art.color) + '">' + esc(art.boxText) + '</text>');
      }
      o.push('<rect x="10" y="110" width="390" height="12" rx="2" fill="#2a2d33"/>');
    }

    // carrosserie
    o.push('<path d="' + t.body + '" fill="' + art.color + '"/>');
    o.push('<g clip-path="url(#' + id + 'c)">');
    if (art.stripe && !t.box) o.push('<rect x="0" y="' + t.stripeY + '" width="410" height="7" fill="' + art.stripe + '"/>');
    if (art.stripe2) o.push('<rect x="0" y="' + (t.stripeY + 10) + '" width="410" height="5" fill="' + art.stripe2 + '"/>');
    t.wheels.forEach((x) => o.push('<circle cx="' + x + '" cy="128" r="' + (r + 5) + '" fill="#000" opacity=".5"/>'));
    o.push('<path d="' + t.body + '" fill="url(#' + id + 'g)"/>');
    o.push('</g>');

    // ramen met lichtreflectie
    t.windows.forEach((w) => o.push('<path d="' + w + '" fill="url(#' + id + 'w)"/>'));

    // lampen
    o.push('<rect x="' + (t.right - 9) + '" y="' + t.lightY + '" width="7" height="6" rx="2" fill="#ffe9a8"/>');
    if (!t.box) o.push('<rect x="' + (t.left + 2) + '" y="' + t.lightY + '" width="6" height="6" rx="2" fill="#e04848"/>');

    // startnummer
    if (art.number && t.numX) {
      const cy = t.stripeY + 4;
      o.push('<circle cx="' + t.numX + '" cy="' + cy + '" r="14" fill="#fff" stroke="#15171c" stroke-width="1.5"/>');
      o.push('<text x="' + t.numX + '" y="' + (cy + 6) + '" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-weight="900" font-size="17" fill="#15171c">' + esc(art.number) + '</text>');
    }

    // zwaailichten
    if (art.lightbar) {
      const x = t.roof[0], y = t.roof[1];
      o.push('<rect x="' + (x - 24) + '" y="' + (y - 3) + '" width="48" height="4" rx="1" fill="#2a2d33"/>');
      o.push('<rect x="' + (x - 22) + '" y="' + (y - 10) + '" width="22" height="8" rx="2" fill="#e63946"/>');
      o.push('<rect x="' + x + '" y="' + (y - 10) + '" width="22" height="8" rx="2" fill="#3a6df0"/>');
    }

    // achterspoiler
    if (art.spoiler) {
      const l = t.left;
      o.push('<path d="M' + (l - 4) + ' 98 L' + (l - 4) + ' 80 L' + (l + 36) + ' 80 L' + (l + 36) + ' 87 L' + (l + 6) + ' 87 L' + (l + 6) + ' 98 Z" fill="' + (art.stripe || "#15171c") + '"/>');
    }

    t.wheels.forEach((x) => o.push(wheel(x, r)));
    o.push('</svg>');
    return o.join("");
  }

  window.Cars = {
    render: render,
    bounds: (type) => {
      const t = TYPES[type] || TYPES.coupe;
      return { left: t.left, right: t.right };
    }
  };
})();
