// Datalaag: praat met de Shopify Storefront API (GraphQL) of, zonder configuratie, met demo-data.
(function () {
  const cfg = window.SHOP_CONFIG || {};
  const LIVE = Boolean(cfg.shopDomain && cfg.storefrontToken);
  const CART_KEY = "mb_cart_id";
  const DEMO_KEY = "mb_demo_cart";
  const currency = cfg.currency || "EUR";

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* opslag niet beschikbaar */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* idem */ } }
  };

  const MATERIAL = "Die-cast metaal met kunststof details";

  // realLength = lengte van de echte auto in meters, voor de liniaal.
  const DEMO_PRODUCTS = [
    { handle: "coupe-65-rood", title: "Coupé '65 rood", scale: "1:18", price: "89.95", realLength: 4.4, available: true,
      description: "Een klassieke Europese coupé uit de jaren zestig, in rood met witte streep. Op 1:18 groot genoeg om elk detail te zien: verchroomde velgen, getinte ramen en startnummer 7 op de portieren.",
      art: { type: "coupe", color: "#D62828", stripe: "#F5F5F2", number: "7" } },
    { handle: "gt-oranje-23", title: "GT oranje no. 23", scale: "1:43", price: "34.95", realLength: 4.5, available: true,
      description: "Lage sportwagen met lange motorkap, in fel oranje met zwarte streep en startnummer 23. Het formaat waarin de meeste verzamelaars beginnen.",
      art: { type: "sports", color: "#F77F00", stripe: "#15171C", number: "23" } },
    { handle: "rallywagen-4", title: "Rallywagen no. 4", scale: "1:43", price: "39.95", realLength: 4.2, available: true,
      description: "Rallyauto in wit met blauwe en rode strepen, achterspoiler en startnummer 4. Klaar voor de grindetappe op je plank.",
      art: { type: "sports", color: "#F2F2F0", stripe: "#1638C7", stripe2: "#D62828", number: "4", spoiler: true } },
    { handle: "bakwagen-groen", title: "Bakwagen groen", scale: "1:87", price: "24.50", realLength: 8.0, available: true,
      description: "Bakwagen met groene cabine en witte laadbak. Op 1:87 past hij precies bij H0-modelspoorbanen.",
      art: { type: "truck", color: "#2A9D8F", box: "#F2F2F0", stripe: "#FFC629", boxText: "Vrachtdienst" } },
    { handle: "politiewagen-retro", title: "Politiewagen retro", scale: "1:43", price: "42.00", realLength: 4.7, available: false,
      description: "Witte sedan met blauwe streep en zwaailichten op het dak, naar een surveillanceauto uit de jaren zeventig.",
      art: { type: "sedan", color: "#F2F2F0", stripe: "#1638C7", lightbar: true } },
    { handle: "limousine-zwart", title: "Limousine zwart", scale: "1:24", price: "59.00", realLength: 6.0, available: true,
      description: "Verlengde limousine in diepzwart met zilveren biesstreep en drie zijruiten. Een stil pronkstuk voor de bovenste plank.",
      art: { type: "limo", color: "#1B1D22", stripe: "#BFC5CE" } },
    { handle: "stadsauto-lichtblauw", title: "Stadsauto lichtblauw", scale: "1:64", price: "12.95", realLength: 3.6, available: true,
      description: "Compacte stadsauto in lichtblauw. Klein, goedkoop en precies het model dat je er nog even bij pakt.",
      art: { type: "compact", color: "#8ECAE6", stripe: "#F2F2F0" } },
    { handle: "racer-zilver-12", title: "Racer zilver no. 12", scale: "1:64", price: "14.95", realLength: 4.6, available: true,
      description: "Zilveren racer met rode streep en startnummer 12, in zakformaat.",
      art: { type: "sports", color: "#BFC5CE", stripe: "#D62828", number: "12" } }
  ].map((p, i) => Object.assign({
    id: "demo-" + (i + 1),
    variantId: "demo-" + (i + 1),
    currency: currency,
    image: "",
    imageAlt: p.title,
    material: MATERIAL
  }, p));

  async function gql(query, variables) {
    const res = await fetch("https://" + cfg.shopDomain + "/api/" + cfg.apiVersion + "/graphql.json", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": cfg.storefrontToken
      },
      body: JSON.stringify({ query: query, variables: variables || {} })
    });
    if (!res.ok) throw new Error("Shopify antwoordde met status " + res.status + ".");
    const json = await res.json();
    if (json.errors && json.errors.length) throw new Error(json.errors[0].message);
    return json.data;
  }

  const checkPayload = (payload) => {
    if (payload && payload.userErrors && payload.userErrors.length) {
      throw new Error(payload.userErrors[0].message);
    }
    return payload;
  };

  const PRODUCT_FIELDS =
    "id title handle description tags availableForSale featuredImage { url altText } " +
    "priceRange { minVariantPrice { amount currencyCode } } variants(first: 1) { edges { node { id } } }";

  function findScale(title, tags) {
    const hay = [title].concat(tags || []).join(" ");
    const m = hay.match(/1\s*:\s*(\d{1,3})/);
    return m ? "1:" + m[1] : null;
  }

  function normalizeProduct(p) {
    const variant = p.variants.edges[0] && p.variants.edges[0].node;
    return {
      id: p.id,
      handle: p.handle,
      title: p.title,
      description: p.description,
      price: p.priceRange.minVariantPrice.amount,
      currency: p.priceRange.minVariantPrice.currencyCode,
      image: p.featuredImage ? p.featuredImage.url : "",
      imageAlt: p.featuredImage ? p.featuredImage.altText || p.title : p.title,
      variantId: variant ? variant.id : null,
      available: p.availableForSale,
      scale: findScale(p.title, p.tags),
      realLength: null,
      material: null,
      art: null
    };
  }

  const CART_FIELDS =
    "id checkoutUrl totalQuantity cost { subtotalAmount { amount currencyCode } } " +
    "lines(first: 100) { edges { node { id quantity cost { totalAmount { amount currencyCode } } " +
    "merchandise { ... on ProductVariant { id title image { url altText } product { title handle } } } } } }";

  function normalizeCart(cart) {
    return {
      count: cart.totalQuantity,
      total: cart.cost.subtotalAmount.amount,
      currency: cart.cost.subtotalAmount.currencyCode,
      checkoutUrl: cart.checkoutUrl,
      lines: cart.lines.edges.map(function (e) {
        const n = e.node;
        const m = n.merchandise;
        const variantName = m.title && m.title !== "Default Title" ? " (" + m.title + ")" : "";
        return {
          id: n.id,
          qty: n.quantity,
          title: m.product.title + variantName,
          handle: m.product.handle,
          price: n.cost.totalAmount.amount,
          currency: n.cost.totalAmount.currencyCode,
          image: m.image ? m.image.url : "",
          art: null,
          scale: findScale(m.product.title)
        };
      })
    };
  }

  const emptyCart = () => ({ count: 0, total: "0.00", currency: currency, checkoutUrl: null, lines: [] });

  // ---- demo-modus: winkelwagen in localStorage ----
  const readDemo = () => { try { return JSON.parse(store.get(DEMO_KEY) || "[]"); } catch (e) { return []; } };
  const writeDemo = (items) => store.set(DEMO_KEY, JSON.stringify(items));

  function demoCart() {
    const lines = readDemo().map(function (it) {
      const p = DEMO_PRODUCTS.find((x) => x.variantId === it.variantId);
      if (!p) return null;
      return {
        id: it.variantId, qty: it.qty, title: p.title, handle: p.handle,
        price: (Number(p.price) * it.qty).toFixed(2), currency: currency,
        image: "", art: p.art, scale: p.scale
      };
    }).filter(Boolean);
    return {
      count: lines.reduce((s, l) => s + l.qty, 0),
      total: lines.reduce((s, l) => s + Number(l.price), 0).toFixed(2),
      currency: currency,
      checkoutUrl: null,
      lines: lines
    };
  }

  window.Shop = {
    live: LIVE,
    currency: currency,

    async getProducts() {
      if (!LIVE) return DEMO_PRODUCTS;
      const d = await gql("query { products(first: 48) { edges { node { " + PRODUCT_FIELDS + " } } } }");
      return d.products.edges.map((e) => normalizeProduct(e.node));
    },

    async getProduct(handle) {
      if (!LIVE) return DEMO_PRODUCTS.find((p) => p.handle === handle) || null;
      const d = await gql(
        "query ($handle: String!) { product(handle: $handle) { " + PRODUCT_FIELDS + " } }",
        { handle: handle }
      );
      return d.product ? normalizeProduct(d.product) : null;
    },

    async getCart() {
      if (!LIVE) return demoCart();
      const id = store.get(CART_KEY);
      if (!id) return emptyCart();
      const d = await gql("query ($id: ID!) { cart(id: $id) { " + CART_FIELDS + " } }", { id: id });
      if (!d.cart) {
        store.del(CART_KEY);
        return emptyCart();
      }
      return normalizeCart(d.cart);
    },

    async addToCart(variantId, qty) {
      qty = qty || 1;
      if (!LIVE) {
        const items = readDemo();
        const found = items.find((i) => i.variantId === variantId);
        if (found) found.qty += qty; else items.push({ variantId: variantId, qty: qty });
        writeDemo(items);
        return;
      }
      const lines = [{ merchandiseId: variantId, quantity: qty }];
      const id = store.get(CART_KEY);
      if (!id) {
        const d = await gql(
          "mutation ($lines: [CartLineInput!]!) { cartCreate(input: { lines: $lines }) { cart { id } userErrors { message } } }",
          { lines: lines }
        );
        store.set(CART_KEY, checkPayload(d.cartCreate).cart.id);
      } else {
        const d = await gql(
          "mutation ($id: ID!, $lines: [CartLineInput!]!) { cartLinesAdd(cartId: $id, lines: $lines) { cart { id } userErrors { message } } }",
          { id: id, lines: lines }
        );
        checkPayload(d.cartLinesAdd);
      }
    },

    async updateLine(lineId, qty) {
      if (qty <= 0) return this.removeLine(lineId);
      if (!LIVE) {
        const items = readDemo();
        const found = items.find((i) => i.variantId === lineId);
        if (found) found.qty = qty;
        writeDemo(items);
        return;
      }
      const d = await gql(
        "mutation ($id: ID!, $lines: [CartLineUpdateInput!]!) { cartLinesUpdate(cartId: $id, lines: $lines) { cart { id } userErrors { message } } }",
        { id: store.get(CART_KEY), lines: [{ id: lineId, quantity: qty }] }
      );
      checkPayload(d.cartLinesUpdate);
    },

    async removeLine(lineId) {
      if (!LIVE) {
        writeDemo(readDemo().filter((i) => i.variantId !== lineId));
        return;
      }
      const d = await gql(
        "mutation ($id: ID!, $ids: [ID!]!) { cartLinesRemove(cartId: $id, lineIds: $ids) { cart { id } userErrors { message } } }",
        { id: store.get(CART_KEY), ids: [lineId] }
      );
      checkPayload(d.cartLinesRemove);
    }
  };
})();
