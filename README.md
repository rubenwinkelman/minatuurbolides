# Miniatuur Bolides

Webshop op maat voor schaalmodellen. Gebouwd met **Astro 7** op **Cloudflare Workers**,
met **Shopify** als backend voor producten, winkelwagen en afrekenen.

## Snel starten

Je hebt Node.js 22.23.4 of nieuwer nodig.

```bash
npm install
npm run dev
```

Open daarna http://localhost:4321. Zonder Shopify-gegevens draait de winkel in demo-modus,
met negen voorbeeldmodellen van echte auto's en een werkende winkelwagen (alleen afrekenen staat uit).

## Structuur

```
src/
  pages/
    index.astro               homepage: schaal-showroom en collectie
    modellen/[handle].astro   productpagina per model, bijv. /modellen/lancia-stratos-hf-rally
    api/cart.ts               winkelwagen-API (GET lezen, POST wijzigen)
    404.astro
  components/
    ScaleShowroom.astro       de schaalkeuze met liniaal bovenaan de homepage
    ModelCard.astro           een model in de vitrinekast
    Ruler.astro               de liniaal in centimeters
  layouts/Base.astro          kop, winkelwagen-lade, voet, SEO-tags
  lib/
    shopify.ts                Shopify Storefront API (alleen op de server)
    demo.ts                   voorbeeldcollectie voor de demo-modus
    cars.ts                   tekent de auto's als SVG
    format.ts                 prijzen, centimeters, schalen
    types.ts
  scripts/cart.ts             winkelwagen in de browser
  styles/global.css
public/favicon.svg
wrangler.jsonc                Cloudflare-instellingen
```

## Shopify koppelen

1. Maak een Shopify-winkel aan en voeg producten toe.
2. Zet de schaal in de producttitel of als tag, bijv. `1:43`. Dan werken de schaalfilters en labels.
3. Installeer in Shopify het **Headless**-verkoopkanaal en maak een storefront aan.
   Kopieer de **openbare Storefront API-token**.
4. Lokaal testen: kopieer `.dev.vars.example` naar `.dev.vars` en vul domein en token in.
5. Live: zet het domein in `wrangler.jsonc` bij `SHOPIFY_STORE_DOMAIN`, en het token als geheim:

```bash
npx wrangler secret put SHOPIFY_STOREFRONT_TOKEN
```

Het token blijft op de server. De browser praat alleen met `/api/cart`, en afrekenen gaat via
de beveiligde checkout van Shopify. Betaalmethoden, verzending en btw stel je in Shopify in.

## Zoekmachines

- `robots.txt` en `sitemap.xml` worden automatisch gemaakt, met alle productpagina's.
- Productpagina's hebben Product-gegevens (JSON-LD), een eigen titel, beschrijving en canonical-adres.
- `SITE_NOINDEX` in `wrangler.jsonc` staat op `"true"`: dan vraagt de site Google de pagina's niet op te nemen.
  Dat is bedoeld voor de demowebshop. Zonder gekoppelde Shopify-winkel staat noindex altijd aan.
  Voor een echte winkel: zet `SITE_NOINDEX` op `"false"`.

## Uitrollen op Cloudflare

```bash
npx wrangler login
npm run deploy
```

Koppel daarna in het Cloudflare-dashboard het domein `bolides.rwinkelman.nl` aan de Worker
(Workers & Pages > miniatuurbolides > Settings > Domains & Routes).
Automatisch uitrollen bij elke `git push` kan via Workers Builds: koppel daar je Git-repository,
met build command `npm run build` en deploy command `npx wrangler deploy`.

## Ontwerp

- **Schaal-showroom:** kies 1:18 tot 1:87, de auto groeit of krimpt op een liniaal tot zijn echte lengte.
  Het inrijden van de auto speelt één keer per bezoek.
- **Vitrinekast:** de collectie staat op doorlopende planken, te filteren op schaal.
- **Overgang tussen pagina's:** bij het openen van een model zweeft de auto van de vitrine naar de
  productpagina (CSS view transitions; werkt in Chrome, Edge en Safari, andere browsers laden gewoon de pagina).
- **Winkelwagen:** schuift in vanaf rechts, met aantallen en subtotaal.
- **SEO:** elke productpagina heeft een eigen adres, titel, beschrijving en Product-gegevens (JSON-LD) voor Google.
- Lettertype Archivo (Google Fonts). Kleuren: achtergrond `#F7F7F5`, kaarten `#FFFFFF` met rand `#E5E5E0`, tekst `#121212`, subtekst `#5C5C58`, accent motorsport-rood `#D9381E`.

Producten uit Shopify tonen hun eigen productfoto. Gebruik foto's in zij-aanzicht met een lichte of
transparante achtergrond, dan passen ze het best in de vitrine. De getekende auto's en de liniaal op
de productpagina zijn er in de demo-modus. Voor echte producten kan de lengte van het origineel later
via een Shopify-metafield worden toegevoegd.
