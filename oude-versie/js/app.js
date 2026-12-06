// Weergave, routing en interactie. Hash-routing, dus geen servercode nodig op Cloudflare Pages.
(function () {
  const app = document.getElementById("app");
  const drawer = document.getElementById("drawer");
  const drawerBody = document.getElementById("drawer-body");
  const countEl = document.getElementById("cart-count");
  const toastEl = document.getElementById("toast");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const SCALES = ["1:18", "1:24", "1:43", "1:64", "1:87"];
  const HERO = { type: "coupe", realLength: 4.4, maxCm: 28,
    art: { type: "coupe", color: "#D62828", stripe: "#F5F5F2", number: "7" } };

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const money = (a, c) => new Intl.NumberFormat("nl-NL", { style: "currency", currency: c || Shop.currency }).format(Number(a));
  const fmtCm = (n) => n.toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " cm";
  const fmtM = (n) => n.toLocaleString("nl-NL", { maximumFractionDigits: 1 }) + " meter";
  const scaleNum = (s) => (s ? Number(String(s).split(":")[1]) : null);
  const modelCm = (p) => (p.realLength && p.scale ? (p.realLength * 100) / scaleNum(p.scale) : null);

  let products = null;
  let filter = "alle";
  let heroScale = "1:18";
  let introPlayed = false;
  let lastFocus = null;

  async function loadProducts() {
    if (!products) products = await Shop.getProducts();
    return products;
  }

  function visual(p, cls) {
    if (p.art) return Cars.render(p.art, { label: p.title, className: cls || "" });
    if (p.image) return '<img class="' + (cls || "") + '" src="' + esc(p.image) + '" alt="' + esc(p.imageAlt || p.title) + '" loading="lazy">';
    return Cars.render({ type: "coupe", color: "#BFC5CE" }, { label: p.title, className: cls || "" });
  }

  // ---------- liniaal ----------
  function rulerHTML(maxCm, valueCm, id) {
    let ticks = "";
    for (let i = 0; i <= maxCm; i++) {
      const major = i % 5 === 0;
      ticks += '<span class="tick' + (major ? " major" : "") + '" style="left:' + (i / maxCm) * 100 + '%">' +
        (major ? "<em>" + i + "</em>" : "") + "</span>";
    }
    return '<div class="ruler" aria-hidden="true"><div class="ruler-band" id="' + id + '" style="width:' +
      (valueCm / maxCm) * 100 + '%"></div>' + ticks + '<span class="ruler-unit">cm</span></div>';
  }

  // Zet de auto zo neer dat de carrosserie precies op de liniaal past.
  function placeCar(slot, type, valueCm, maxCm) {
    const b = Cars.bounds(type);
    const width = (valueCm / maxCm) * 100 * (410 / (b.right - b.left));
    slot.style.width = width + "%";
    slot.style.marginLeft = -(b.left / 410) * width + "%";
  }

  // ---------- home ----------
  async function renderHome(scrollToCollection) {
    const heroCm = (HERO.realLength * 100) / scaleNum(heroScale);
    app.innerHTML =
      '<section class="hero">' +
        '<div class="hero-head">' +
          '<h1 class="hero-title"><span class="hl"><span>Elke auto,</span></span><span class="hl"><span>op elke schaal.</span></span></h1>' +
          '<div class="hero-side">' +
            "<p>Die-cast schaalmodellen van 1:18 tot 1:87. Kies een schaal en zie hoe lang het model op je plank staat.</p>" +
            '<a class="btn btn-signal" href="#/collectie">Bekijk de collectie</a>' +
          "</div>" +
        "</div>" +
        '<div class="stage">' +
          '<div class="stage-main">' +
            '<div class="stage-floor"><div class="car-slot" id="hero-car">' + Cars.render(HERO.art, { label: "Rode coupé met startnummer 7" }) + "</div></div>" +
            rulerHTML(HERO.maxCm, heroCm, "hero-band") +
          "</div>" +
          '<div class="stage-controls">' +
            '<p class="readout" aria-live="polite"><span class="readout-num" id="hero-len">' + fmtCm(heroCm) + "</span>" +
            '<span class="readout-label" id="hero-label">' + heroLabel() + "</span></p>" +
            '<div class="scales" role="group" aria-label="Kies een schaal">' +
              SCALES.map((s) => '<button type="button" class="scale-btn" data-action="hero-scale" data-scale="' + s + '" aria-pressed="' + (s === heroScale) + '">' + s + "</button>").join("") +
            "</div>" +
          "</div>" +
        "</div>" +
      "</section>" +
      '<section class="collection" id="collectie" aria-labelledby="collectie-title">' +
        '<div class="collection-head">' +
          '<h2 id="collectie-title">De collectie</h2>' +
          '<div class="filters" id="filters" role="group" aria-label="Filter op schaal"></div>' +
        "</div>" +
        '<div class="shelf" id="shelf"><p class="loading">Modellen worden geladen.</p></div>' +
      "</section>";

    const slot = document.getElementById("hero-car");
    placeCar(slot, HERO.type, heroCm, HERO.maxCm);

    if (!introPlayed && !reduceMotion) {
      document.querySelector(".hero").classList.add("intro");
      slot.classList.add("arrive");
    }
    introPlayed = true;

    try {
      await loadProducts();
      renderShelf();
    } catch (err) {
      document.getElementById("shelf").innerHTML = '<p class="error">De collectie kon niet worden geladen: ' + esc(err.message) + " Ververs de pagina om het opnieuw te proberen.</p>";
    }

    if (scrollToCollection) {
      document.getElementById("collectie").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    }
  }

  function heroLabel() {
    return "lang op schaal " + heroScale + ". Het origineel is " + fmtM(HERO.realLength) + ".";
  }

  function setHeroScale(scale) {
    heroScale = scale;
    const cmVal = (HERO.realLength * 100) / scaleNum(scale);
    placeCar(document.getElementById("hero-car"), HERO.type, cmVal, HERO.maxCm);
    document.getElementById("hero-band").style.width = (cmVal / HERO.maxCm) * 100 + "%";
    document.getElementById("hero-len").textContent = fmtCm(cmVal);
    document.getElementById("hero-label").textContent = heroLabel();
    document.querySelectorAll(".scale-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.scale === scale)));
  }

  function modelHTML(p) {
    return '<article class="model">' +
      '<a class="model-link" href="#/product/' + esc(encodeURIComponent(p.handle)) + '">' +
        '<div class="vitrine">' +
          (p.scale ? '<span class="watermark" aria-hidden="true">' + esc(p.scale) + "</span>" : "") +
          (p.available ? "" : '<span class="sticker">Uitverkocht</span>') +
          '<div class="vitrine-car">' + visual(p) + "</div>" +
        "</div>" +
        '<div class="ledge" aria-hidden="true"></div>' +
        '<h3 class="model-title">' + esc(p.title) + "</h3>" +
      "</a>" +
      '<div class="model-foot">' +
        '<span class="model-price">' + money(p.price, p.currency) + "</span>" +
        (p.scale ? '<span class="scale-tag">' + esc(p.scale) + "</span>" : "") +
        (p.available && p.variantId
          ? '<button type="button" class="add-btn" data-action="add" data-variant="' + esc(p.variantId) + '" aria-label="' + esc(p.title) + ' in winkelwagen">In winkelwagen</button>'
          : "") +
      "</div>" +
    "</article>";
  }

  function renderShelf() {
    const shelf = document.getElementById("shelf");
    const filters = document.getElementById("filters");
    if (!shelf) return;
    const present = SCALES.filter((s) => products.some((p) => p.scale === s));
    filters.innerHTML = ["alle"].concat(present).map((s) =>
      '<button type="button" class="chip" data-action="filter" data-scale="' + s + '" aria-pressed="' + (s === filter) + '">' +
      (s === "alle" ? "Alle schalen" : s) + "</button>").join("");
    const list = filter === "alle" ? products : products.filter((p) => p.scale === filter);
    shelf.innerHTML = list.length
      ? list.map(modelHTML).join("")
      : '<p class="empty">Er staan nog geen modellen op deze schaal in de collectie.</p>';
  }

  // ---------- productpagina ----------
  async function renderProduct(handle) {
    app.innerHTML = '<p class="loading page-pad">Model wordt geladen.</p>';
    const p = await Shop.getProduct(handle);
    if (!p) {
      app.innerHTML = '<section class="page-pad"><h1 class="page-title">Dit model bestaat niet (meer)</h1>' +
        '<p>Misschien is het uitverkocht of verplaatst.</p><a class="btn btn-ink" href="#/collectie">Naar de collectie</a></section>';
      return;
    }
    const len = modelCm(p);
    const maxCm = len ? Math.max(10, Math.ceil((len * 1.15) / 5) * 5) : 0;
    const type = p.art ? p.art.type : "coupe";
    const canBuy = p.available && p.variantId;

    const specs = [
      p.scale ? ["Schaal", p.scale] : null,
      len ? ["Lengte model", fmtCm(len)] : null,
      p.realLength ? ["Lengte origineel", fmtM(p.realLength)] : null,
      p.material ? ["Materiaal", p.material] : null,
      ["Voorraad", p.available ? "Op voorraad" : "Uitverkocht"]
    ].filter(Boolean);

    const others = (await loadProducts()).filter((x) => x.handle !== p.handle).slice(0, 4);

    app.innerHTML =
      '<section class="product">' +
        '<div class="product-stage">' +
          '<div class="stage-floor' + (len && p.art ? "" : " stage-floor-free") + '"><div class="car-slot" id="product-car">' + visual(p) + "</div></div>" +
          (len && p.art ? rulerHTML(maxCm, len, "product-band") : "") +
        "</div>" +
        '<div class="product-info">' +
          '<a class="back" href="#/collectie">Terug naar de collectie</a>' +
          '<h1 class="product-title">' + esc(p.title) + "</h1>" +
          '<p class="product-price">' + money(p.price, p.currency) + "</p>" +
          '<p class="product-desc">' + esc(p.description) + "</p>" +
          '<div class="buy">' +
            '<div class="stepper" role="group" aria-label="Aantal">' +
              '<button type="button" data-action="pq" data-d="-1" aria-label="Eén minder"' + (canBuy ? "" : " disabled") + ">&minus;</button>" +
              '<output id="pq" aria-live="polite">1</output>' +
              '<button type="button" data-action="pq" data-d="1" aria-label="Eén meer"' + (canBuy ? "" : " disabled") + ">+</button>" +
            "</div>" +
            (canBuy
              ? '<button type="button" class="btn btn-signal btn-wide" data-action="add" data-variant="' + esc(p.variantId) + '" data-qty-from="pq">In winkelwagen</button>'
              : '<button type="button" class="btn btn-wide" disabled>Uitverkocht</button>') +
          "</div>" +
          '<dl class="specs">' + specs.map((s) => "<div><dt>" + s[0] + "</dt><dd>" + esc(s[1]) + "</dd></div>").join("") + "</dl>" +
        "</div>" +
      "</section>" +
      (others.length
        ? '<section class="collection more"><div class="collection-head"><h2>Meer modellen</h2></div>' +
          '<div class="shelf">' + others.map(modelHTML).join("") + "</div></section>"
        : "");

    if (len && p.art) placeCar(document.getElementById("product-car"), type, len, maxCm);
    document.title = p.title + " | Miniatuur Bolides";
  }

  // ---------- winkelwagen-lade ----------
  async function renderDrawer() {
    drawerBody.innerHTML = '<p class="loading">Winkelwagen wordt geladen.</p>';
    let cart;
    try {
      cart = await Shop.getCart();
    } catch (err) {
      drawerBody.innerHTML = '<p class="error">De winkelwagen kon niet worden geladen: ' + esc(err.message) + "</p>";
      return;
    }
    setCount(cart.count);
    if (!cart.lines.length) {
      drawerBody.innerHTML =
        '<div class="drawer-empty"><p>Je winkelwagen is leeg. Kies een model uit de collectie.</p>' +
        '<a class="btn btn-ink" href="#/collectie" data-action="close-cart">Naar de collectie</a></div>';
      return;
    }
    drawerBody.innerHTML =
      '<ul class="lines">' + cart.lines.map((l) =>
        '<li class="line">' +
          '<div class="line-thumb">' + (l.art ? Cars.render(l.art, { label: l.title }) : (l.image ? '<img src="' + esc(l.image) + '" alt="">' : "")) + "</div>" +
          '<div class="line-main">' +
            '<p class="line-title">' + esc(l.title) + (l.scale ? ' <span class="scale-tag">' + esc(l.scale) + "</span>" : "") + "</p>" +
            '<div class="line-row">' +
              '<div class="stepper stepper-sm" role="group" aria-label="Aantal ' + esc(l.title) + '">' +
                '<button type="button" data-action="qty" data-id="' + esc(l.id) + '" data-qty="' + (l.qty - 1) + '" aria-label="Eén minder">&minus;</button>' +
                "<output>" + l.qty + "</output>" +
                '<button type="button" data-action="qty" data-id="' + esc(l.id) + '" data-qty="' + (l.qty + 1) + '" aria-label="Eén meer">+</button>' +
              "</div>" +
              '<span class="line-price">' + money(l.price, l.currency) + "</span>" +
            "</div>" +
            '<button type="button" class="text-btn" data-action="remove" data-id="' + esc(l.id) + '">Verwijderen</button>' +
          "</div>" +
        "</li>").join("") + "</ul>" +
      '<div class="drawer-foot">' +
        '<p class="subtotal"><span>Subtotaal</span><strong>' + money(cart.total, cart.currency) + "</strong></p>" +
        '<p class="drawer-note">Verzendkosten en btw zie je bij het afrekenen.</p>' +
        '<button type="button" class="btn btn-signal btn-wide" data-action="checkout">Afrekenen</button>' +
        (Shop.live ? "" : '<p class="drawer-note">Dit is de demo-modus. Afrekenen werkt zodra Shopify is gekoppeld in config.js.</p>') +
      "</div>";
  }

  function openDrawer() {
    if (!drawer.hidden) { renderDrawer(); return; }
    lastFocus = document.activeElement;
    drawer.hidden = false;
    requestAnimationFrame(() => drawer.classList.add("open"));
    document.body.classList.add("locked");
    renderDrawer();
    drawer.querySelector(".icon-btn").focus();
  }

  function closeDrawer() {
    if (drawer.hidden) return;
    drawer.classList.remove("open");
    document.body.classList.remove("locked");
    setTimeout(() => { drawer.hidden = true; }, reduceMotion ? 0 : 350);
    if (location.hash === "#/cart") history.replaceState(null, "", "#/");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  // ---------- algemeen ----------
  function setCount(n) {
    if (countEl.textContent !== String(n)) {
      countEl.textContent = n;
      countEl.classList.remove("bump");
      void countEl.offsetWidth;
      countEl.classList.add("bump");
    }
  }

  async function refreshCount() {
    try { setCount((await Shop.getCart()).count); } catch (e) { /* teller blijft staan */ }
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove("show"), 3200);
  }

  async function route() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    try {
      if (parts[0] === "product" && parts[1]) {
        await renderProduct(decodeURIComponent(parts[1]));
        window.scrollTo(0, 0);
      } else if (parts[0] === "cart") {
        if (!document.querySelector(".hero")) await renderHome(false);
        openDrawer();
      } else {
        document.title = "Miniatuur Bolides | Schaalmodellen van 1:18 tot 1:87";
        const onHome = Boolean(document.querySelector(".hero"));
        if (parts[0] === "collectie" && onHome) {
          document.getElementById("collectie").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
        } else {
          await renderHome(parts[0] === "collectie");
          if (parts[0] !== "collectie") window.scrollTo(0, 0);
        }
      }
    } catch (err) {
      app.innerHTML = '<section class="page-pad"><p class="error">Er ging iets mis: ' + esc(err.message) + "</p>" +
        '<a class="btn btn-ink" href="#/">Naar de homepage</a></section>';
    }
  }

  document.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const a = el.dataset.action;
    try {
      if (a === "hero-scale") setHeroScale(el.dataset.scale);
      else if (a === "filter") { filter = el.dataset.scale; renderShelf(); }
      else if (a === "pq") {
        const out = document.getElementById("pq");
        out.textContent = Math.max(1, Math.min(20, Number(out.textContent) + Number(el.dataset.d)));
      } else if (a === "add") {
        const qtyEl = el.dataset.qtyFrom ? document.getElementById(el.dataset.qtyFrom) : null;
        const qty = qtyEl ? Number(qtyEl.textContent) : 1;
        el.disabled = true;
        await Shop.addToCart(el.dataset.variant, qty);
        el.disabled = false;
        openDrawer();
        toast(qty > 1 ? qty + " stuks toegevoegd aan je winkelwagen" : "Toegevoegd aan je winkelwagen");
      } else if (a === "open-cart") openDrawer();
      else if (a === "close-cart") closeDrawer();
      else if (a === "qty") { await Shop.updateLine(el.dataset.id, Number(el.dataset.qty)); renderDrawer(); }
      else if (a === "remove") { await Shop.removeLine(el.dataset.id); renderDrawer(); }
      else if (a === "checkout") {
        const cart = await Shop.getCart();
        if (cart.checkoutUrl) location.href = cart.checkoutUrl;
        else toast("Afrekenen werkt pas als Shopify is gekoppeld.");
      }
    } catch (err) {
      if (el.disabled) el.disabled = false;
      toast("Dat lukte niet: " + err.message);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !drawer.hidden) closeDrawer();
    if (e.key === "Tab" && !drawer.hidden) {
      const f = drawer.querySelectorAll("a[href], button:not([disabled])");
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  window.addEventListener("hashchange", route);
  route();
  refreshCount();
})();
