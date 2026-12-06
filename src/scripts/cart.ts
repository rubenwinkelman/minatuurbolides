// Winkelwagen in de browser: teller, inschuivende lade, aantallen en afrekenen.
import { renderCar } from "../lib/cars";
import { esc, money } from "../lib/format";
import type { Cart } from "../lib/types";

const drawer = document.getElementById("drawer") as HTMLElement;
const body = document.getElementById("drawer-body") as HTMLElement;
const countEl = document.getElementById("cart-count") as HTMLElement;
const toastEl = document.getElementById("toast") as HTMLElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let lastFocus: HTMLElement | null = null;
let toastTimer: number | undefined;

async function api(payload?: Record<string, unknown>): Promise<Cart> {
  const res = await fetch("/api/cart", payload
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
    : { headers: { Accept: "application/json" } });
  const data = await res.json().catch(() => ({ error: "Onverwacht antwoord van de server." }));
  if (!res.ok || data.error) throw new Error(data.error || `Status ${res.status}`);
  return data as Cart;
}

function setCount(n: number) {
  if (countEl.textContent === String(n)) return;
  countEl.textContent = String(n);
  countEl.classList.remove("bump");
  void countEl.offsetWidth;
  countEl.classList.add("bump");
}

function toast(msg: string) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("show"), 3200);
}

function render(cart: Cart) {
  setCount(cart.count);
  if (!cart.lines.length) {
    body.innerHTML =
      '<div class="drawer-empty"><p>Je winkelwagen is leeg. Kies een model uit de collectie.</p>' +
      '<a class="btn btn-ink" href="/#collectie" data-action="close-cart">Naar de collectie</a></div>';
    return;
  }
  body.innerHTML =
    '<ul class="lines">' +
    cart.lines.map((l) => {
      const thumb = l.art
        ? renderCar(l.art, { label: l.title })
        : l.image ? `<img src="${esc(l.image)}" alt="" loading="lazy">` : "";
      return '<li class="line">' +
        `<a class="line-thumb" href="/modellen/${esc(encodeURIComponent(l.handle))}" tabindex="-1" aria-hidden="true">${thumb}</a>` +
        '<div class="line-main">' +
          `<p class="line-title"><a href="/modellen/${esc(encodeURIComponent(l.handle))}">${esc(l.title)}</a>` +
          (l.scale ? ` <span class="scale-tag">${esc(l.scale)}</span>` : "") + "</p>" +
          '<div class="line-row">' +
            `<div class="stepper stepper-sm" role="group" aria-label="Aantal ${esc(l.title)}">` +
              `<button type="button" data-action="qty" data-id="${esc(l.id)}" data-qty="${l.qty - 1}" aria-label="Eén minder">&minus;</button>` +
              `<output>${l.qty}</output>` +
              `<button type="button" data-action="qty" data-id="${esc(l.id)}" data-qty="${l.qty + 1}" aria-label="Eén meer"${l.qty >= 99 ? " disabled" : ""}>+</button>` +
            "</div>" +
            `<span class="line-price">${money(l.price, l.currency)}</span>` +
          "</div>" +
          `<button type="button" class="text-btn" data-action="remove" data-id="${esc(l.id)}">Verwijderen</button>` +
        "</div>" +
      "</li>";
    }).join("") +
    "</ul>" +
    '<div class="drawer-foot">' +
      `<p class="subtotal"><span>Subtotaal</span><strong>${money(cart.total, cart.currency)}</strong></p>` +
      '<p class="drawer-note">Verzendkosten en btw zie je bij het afrekenen.</p>' +
      (cart.live ? "" :
        '<p class="demo-note"><strong>Dit is een demowebshop.</strong> Je kunt alles uitproberen, ' +
        "maar afrekenen staat uit: er wordt niets besteld of betaald.</p>") +
      '<button type="button" class="btn btn-signal btn-wide" data-action="checkout">Afrekenen</button>' +
    "</div>";
}

async function refresh() {
  body.innerHTML = '<p class="loading">Winkelwagen wordt geladen.</p>';
  try {
    render(await api());
  } catch (e) {
    body.innerHTML = `<p class="error">${esc((e as Error).message)}</p>`;
  }
}

function openDrawer(cart?: Cart) {
  if (drawer.hidden) {
    lastFocus = document.activeElement as HTMLElement | null;
    drawer.hidden = false;
    requestAnimationFrame(() => drawer.classList.add("open"));
    document.body.classList.add("locked");
    (drawer.querySelector(".icon-btn") as HTMLElement).focus();
  }
  if (cart) render(cart);
  else refresh();
}

function closeDrawer() {
  if (drawer.hidden) return;
  drawer.classList.remove("open");
  document.body.classList.remove("locked");
  window.setTimeout(() => { drawer.hidden = true; }, reduceMotion ? 0 : 350);
  lastFocus?.focus?.();
}

document.addEventListener("click", async (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  const btn = el instanceof HTMLButtonElement ? el : null;

  try {
    switch (action) {
      case "open-cart":
        openDrawer();
        break;
      case "close-cart":
        closeDrawer();
        break;
      case "pq": {
        const out = document.getElementById("pq");
        if (out) out.textContent = String(Math.max(1, Math.min(20, Number(out.textContent) + Number(el.dataset.d))));
        break;
      }
      case "add": {
        const qtyEl = el.dataset.qtyFrom ? document.getElementById(el.dataset.qtyFrom) : null;
        const qty = qtyEl ? Number(qtyEl.textContent) : 1;
        if (btn) btn.disabled = true;
        const cart = await api({ action: "add", variantId: el.dataset.variant, qty });
        openDrawer(cart);
        toast(qty > 1 ? `${qty} stuks toegevoegd aan je winkelwagen` : "Toegevoegd aan je winkelwagen");
        break;
      }
      case "qty":
        if (btn) btn.disabled = true;
        render(await api({ action: "update", lineId: el.dataset.id, qty: Number(el.dataset.qty) }));
        break;
      case "remove":
        if (btn) btn.disabled = true;
        render(await api({ action: "remove", lineId: el.dataset.id }));
        break;
      case "checkout": {
        if (btn) btn.disabled = true;
        const cart = await api();
        if (cart.checkoutUrl) {
          window.location.href = cart.checkoutUrl;
          return;
        }
        toast("Dit is een demo: afrekenen staat uit, er wordt niets besteld.");
        break;
      }
    }
  } catch (err) {
    toast(`Dat lukte niet: ${(err as Error).message}`);
  } finally {
    if (btn && btn.isConnected) btn.disabled = false;
  }
});

document.addEventListener("keydown", (e) => {
  if (drawer.hidden) return;
  if (e.key === "Escape") closeDrawer();
  if (e.key === "Tab") {
    const f = drawer.querySelectorAll<HTMLElement>("a[href]:not([tabindex='-1']), button:not([disabled])");
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

// teller bij het laden van de pagina
api().then((c) => setCount(c.count)).catch(() => {});
