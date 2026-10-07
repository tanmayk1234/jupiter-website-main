# Implementation Roadmap: step by step

Work top to bottom. Each step says **who** does it (Dev = developer, Owner =
Jupiter team) and how to **verify** it. Background and reasoning live in
[SEO-STRATEGY.md](SEO-STRATEGY.md).

---

## Phase 0: Measure first (day 1–3, no code)

**0.1 Google Search Console (Dev).** Add a **Domain property** for
`jupiterengg.co.in`, verified by a DNS TXT record in Hostinger DNS. A domain
property covers http/https/www in one place.
Verify: the property shows "Verified". Submit `https://jupiterengg.co.in/sitemap.xml`.

**0.2 Bing Webmaster Tools (Dev).** Sign in and use "Import from Google Search
Console". Bing's index feeds Copilot and ChatGPT search, so this matters more than its share of searches suggests.
Verify: the site appears and the sitemap shows as submitted.

**0.3 Baseline (Dev).** Run PageSpeed Insights on `/` (mobile and desktop) and
save the scores. Write down GSC impressions and clicks once data arrives
(usually 2–3 days).

**0.4 Google Business Profile (Owner).** Search Maps for "Jupiter Engineering
Solutions Nashik". Claim the profile if it exists, create it if not.
- Name: exactly "Jupiter Engineering Solutions" (no keyword stuffing)
- Primary category: the closest of "Heat exchanger supplier" or "Industrial equipment supplier"; secondary "Metal fabricator"
- Address: one spelling, used everywhere (decide "Vilholi" vs "Villholi")
- Website `https://jupiterengg.co.in/`, phone, hours, 10+ real photos (factory, crane, products, team)
Verify: the profile shows as verified (postcard or video verification).

**0.5 Fix IndiaMART (Owner).** Correct the founding year to match the site, add
the website link, and use the same address string.

**0.6 Answer the decisions** in SEO-STRATEGY section 4 (founding year,
testimonials, certifications, product list, intro, languages, analytics).
Content steps below wait on these answers.

---

## Phase 1: Technical foundation (weeks 1–4)

Steps 1.1–1.5 are quick wins that work on the current single-page setup, so ship them first.

### 1.1 Redirect www to the bare domain, add a 404 page (Dev, 30 min)

Create `public/.htaccess` (Vite copies it into `dist/`):

```apache
RewriteEngine On
RewriteCond %{HTTP_HOST} ^www\.jupiterengg\.co\.in$ [NC]
RewriteRule ^ https://jupiterengg.co.in%{REQUEST_URI} [R=301,L]
ErrorDocument 404 /404.html
```

Hostinger's web-app deploy replaces `public_html`, so this file must ship in the build.
Verify: `curl -I https://www.jupiterengg.co.in/` returns `301` with `location: https://jupiterengg.co.in/`.
If hPanel's own redirect setting conflicts, use only one of the two.

### 1.2 Favicon and share image (Dev, 1 h)

- Make a square icon from the gear logo: `favicon.svg`, `favicon-48.png` (Google wants a multiple of 48 px), `apple-touch-icon.png` (180 px).
- Make `og-image.jpg` at 1200×630, under 200 KB: logo, company name, a product photo.
- In `index.html`, add `<link rel="icon" ...>` tags and point `og:image` and `twitter:image` at the new file. That clears the ponytail note already there.

Verify: the favicon shows in the browser tab, and the LinkedIn Post Inspector shows the new card.

### 1.3 Compress images (Dev, 2 h). Biggest speed win

| File | Now | Target |
|------|-----|--------|
| `team/ravindra.png`, `team/viraj.png` | 6.0 / 6.7 MB | WebP, 400 px wide, ~40 KB |
| `sustainability/hero.png` | 7.4 MB | WebP, 1600 px, ~150 KB |
| `products/product-1..5.png` | 1.4–2.7 MB | WebP, 800 px, keep transparency, ~80 KB |
| `jupiter-logo.png` (navbar, 28–48 px) | 1.2 MB | 96 px PNG/WebP ~5 KB; keep a large master outside `public/` |
| `logos/clients/*` | 1.5 MB total | WebP at display size |

Convert once (for example `npx @squoosh/cli` or `npx sharp-cli`) and commit the
results. Add `width`/`height` and `loading="lazy" decoding="async"` to every
`<img>` below the first screen. Rename files to describe the content
(`polyblock-graphite-heat-exchanger.webp`, not `product-5.png`, and not
`cb9db2da-...-removebg-preview.png`).
Verify: total `public/assets` under 3 MB, and the PageSpeed mobile score goes up.

### 1.4 One `<h1>` per page, crawlable links (Dev, 2 h)

- `SplitText.tsx`: add an `as` prop (default `"div"`). `Hero.tsx` passes `as="h1"`. A `<div>` inside an `<h1>` is invalid, so don't wrap it.
- `Navbar.tsx` and `Footer.tsx`: turn every nav `<button>` and every `href="#"` into `<a href="/real-path/">` with an `onClick` that calls `navigate()` (step 1.6). Until routes exist, use `href="/#cases-section"` and similar.
- Rename the "Products" link target `#cases-section` to `#products`.

Verify: View Source/DevTools shows exactly one `<h1>` on each view, and Lighthouse SEO reports "Links are crawlable".

### 1.5 Visible business details in the footer (Dev, 30 min)

Add the address, both phone numbers (as `tel:` links) and the email (`mailto:`)
as plain text in the footer on every page, using the exact string from the
Google Business Profile. Keep the imprint text, but make it a page in step 1.8.
Verify: Ctrl+F for "422010" works on the rendered home page.

### 1.6 Real URLs (Dev, 1 day). The most important step

No router library needed: the History API covers it.

1. Create `src/routes.ts`: one table with `{ path, view, title, description, schema? }` for every page. Paths, titles and descriptions come from [SITE-STRUCTURE.md](SITE-STRUCTURE.md). This table is the single source for the router, the prerender, the sitemap and the meta tags.
2. In `App.tsx`, replace `currentView` state with `path` state initialised from `location.pathname`. `navigate(to)` calls `history.pushState`, sets `path` and scrolls to the top. A `popstate` listener handles Back/Forward. Unknown paths render a 404 view.
3. On path change, set `document.title` and the `meta[name=description]` / canonical / `og:*` content from the route entry.
4. Replace every `onViewChange("order")` call with `navigate("/contact/")` and so on (Hero, PainPoints, Services, Testimonials, CTASection, AboutPage, SustainabilityPage, Navbar, Footer).
5. Use trailing-slash URLs (`/about/`). Prerendered folders (`dist/about/index.html`) then serve directly on Hostinger with no rewrite rules, and `/about` redirects to `/about/` automatically.

Verify: every page loads directly when its URL is typed, Back/Forward work, the tab title changes, and refreshing on `/contact/` works locally (`vite preview`) and on the live site.

### 1.7 Prerender HTML at build time (Dev, 1–2 days)

So that crawlers which don't run JS, and link previews, see real content and per-page meta tags.

1. `src/entry-server.tsx`: `export const render = (url) => renderToString(<App initialPath={url} />)`.
2. `scripts/prerender.mjs`: read `dist/index.html`. For each route in `routes.ts`, put the rendered HTML inside `<div id="root">`, replace title/description/canonical/OG tags, add the route's JSON-LD, and write `dist/<path>/index.html`. Write `dist/sitemap.xml` from the same table, with `lastmod`. Write `dist/404.html`.
3. `package.json`: `"build": "vite build && vite build --ssr src/entry-server.tsx --outDir dist-ssr && node scripts/prerender.mjs"`. Add `dist-ssr/` to `.gitignore`. This is plain Node with no headless browser, so it runs inside Hostinger's own `npm run build`.
4. `main.tsx`: use `hydrateRoot` when `#root` already has children, otherwise `createRoot`.
5. SSR guards to add:
   - `LanguageContext.tsx` reads `localStorage` inside `useState`. Start with `"en"` and apply the saved language in `useEffect`, or hydration breaks.
   - The `#root:empty` black-flash rule in `index.html` stops matching once `#root` has content. Move the black background onto the IntroLoader markup, which already renders it.
   - Anything else that touches `window`/`document` during render (not in effects) needs a `typeof window` guard. All current libraries import fine under Node (checked: gsap, ScrollTrigger, lenis, split-type, lottie-web, lucide-react).

Verify:
- `curl -s https://jupiterengg.co.in/about/ | grep "<h1"` shows the About heading in the raw HTML.
- No hydration warnings in the console.
- Google's Rich Results Test, run on each URL, shows the rendered content.

### 1.8 Real legal pages, remove placeholders (Dev + Owner, half a day)

- Turn the Privacy, Imprint and Cookie modals into pages: `/privacy-policy/`, `/imprint/`, `/cookie-policy/`. Rewrite the cookie text so it describes only what the site actually does (only `site_lang` in localStorage today, plus GA4 if added in 1.10).
- Blog and Resources: hide them (remove from nav, no URL) until there is real content. Made-up articles and fake download sizes hurt trust.
- Testimonials and certifications: apply the Owner's answers from Phase 0.6.

### 1.9 Structured data (Dev, half a day)

Add JSON-LD through the route table (prerendered into each page). Templates are in [SITE-STRUCTURE.md](SITE-STRUCTURE.md#schema):
- every page: `BreadcrumbList` (except home)
- home: `Organization` + `WebSite`
- contact: `LocalBusiness` (with geo coordinates, opening hours, phones, matching GBP)
- about: `AboutPage` + `Person` for both founders (with LinkedIn `sameAs`)
- products: `Product` (no `offers`, no ratings unless they're real)
- services: `Service`

Verify: [Rich Results Test](https://search.google.com/test/rich-results) and [validator.schema.org](https://validator.schema.org) return zero errors on each template.

### 1.10 Analytics and lead tracking (Dev, 2 h)

If GA4 was chosen:
- Add gtag and widen the CSP in `index.html`: `script-src` + `https://www.googletagmanager.com`; `connect-src` + `https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com`; `img-src` + `https://*.google-analytics.com https://*.googletagmanager.com`.
- Fire `gtag('event','generate_lead')` where `OrderPage` sets status `"sent"`. Also track `tel:` and `mailto:` clicks. Mark `generate_lead` as a key event.
- Add a site-wide phone number and a WhatsApp click-to-chat button. Indian B2B buyers call, so give them a tracked way to do it.

Verify: GA4 Realtime shows a test submission as `generate_lead`.

### 1.11 Submit and request indexing (Dev, 15 min)

Resubmit the sitemap in GSC and Bing. Use "URL Inspection → Request indexing"
for the 5–10 most important URLs. Optional: add IndexNow (Bing/Yandex) by
pinging `https://api.indexnow.org/indexnow` after each deploy.

**End of Phase 1 checkpoint:** 8+ URLs indexed, zero schema errors, PageSpeed mobile 80+, `www` redirects.

---

## Phase 2: Content expansion (weeks 5–12)

### 2.1 Product pages (Owner supplies facts, Dev/writer builds)

One page per confirmed product. Order by business value (see
[SITE-STRUCTURE.md](SITE-STRUCTURE.md) and [CONTENT-CALENDAR.md](CONTENT-CALENDAR.md)).
Each page should have:
- an `<h1>` matching the main keyword ("Polyblock Graphite Heat Exchanger")
- 2–3 sentences answering "what is it and when do you use it" (the quotable summary AI search lifts)
- a specs table: graphite grade/impregnation (phenolic, PTFE, furan), heat transfer area range, design pressure/temperature, block sizes, nozzle standards
- typical services: HCl, H₂SO₄ dilution, H₃PO₄, chlorinated organics, with the concentration/temperature limits they actually work to
- a design-codes section (ASME, TEMA, DIN, HTRI-rated), stating only what's true
- 3–6 real photos with descriptive alt text, plus a GA drawing if they'll share one
- related service (repair/re-tubing), related industries, a CTA to `/contact/?product=<slug>` that pre-selects the form radio
- 600–1,200 words. Don't publish less; merge thin items into the hub page instead

### 2.2 Service page: `/services/graphite-heat-exchanger-repair/`

Repair, re-tubing, re-blocking, re-impregnation, cleaning, onsite pan-India
service. These searches carry high intent. Mention the 6,000 sq ft workshop and
35-ft EOT crane, turnaround times, and onsite coverage.

### 2.3 Contact page upgrade

Add an embedded Google Map (needs a CSP `frame-src https://www.google.com`),
the full address, both phones, email, working hours, GSTIN (a trust signal for
Indian B2B buyers) and directions from Nashik city / Mumbai–Agra Highway.

### 2.4 About page with real people

Founder bios with years of experience, previous companies and areas of
expertise. Add a factory/workshop section with photos and a list of machinery,
plus certifications with numbers. This is the main E-E-A-T page.

### 2.5 Case studies (2–3)

Problem → equipment → result, with numbers. Anonymise the client if needed
("Gujarat agrochemical plant, 33% HCl cooling"). These beat testimonials, both
for buyers and for AI citations.

### 2.6 Citations and directories (Owner, about 2 h a week)

Use the same name, address, phone and website on all of them:
IndiaMART (exists), TradeIndia, ExportersIndia, Justdial, enggpro.com (it ranks
for these queries), Kompass India, NIMA (Nashik Industries & Manufacturers
Association) member directory, LinkedIn company page, Facebook page, YouTube
channel. Keep a spreadsheet of URL, login and NAP used.

### 2.7 Reviews (Owner, ongoing)

Ask 5–10 real clients (the logo wall is a ready list) for a Google review.
Reply to every review. Never buy or script reviews.

### 2.8 Internal linking pass (Dev)

Home links to every product hub. Each product links to 2–3 related products,
the service page and contact. Breadcrumbs go on every inner page. Use anchor
text that describes the target ("graphite heat exchanger repair", not "click
here").

**End of Phase 2 checkpoint:** 15–20 indexed pages, GBP verified with 5+ reviews, 10+ citations, first non-brand impressions in GSC.

---

## Phase 3: Scale (weeks 13–24)

1. **Publish 2 technical articles a month** (topics in [CONTENT-CALENDAR.md](CONTENT-CALENDAR.md)). Author: a named engineer with a bio. Re-enable `/blog/` only once 3+ real posts exist.
2. **Industry pages:** `/industries/pharmaceutical/`, `/industries/chlor-alkali/` and similar, but only with real applications and case studies behind them.
3. **Link building:**
   - ask clients and partners for a supplier mention or case-study link
   - exhibitor listings at trade shows (ChemTech World Expo, CPHI India and similar)
   - technical articles in Chemical Engineering World or Chemical Industry Digest
   - NIMA and other association profiles
   - no paid link packages
4. **Performance pass:**
   - self-host Switzer, EB Garamond and Tiro fonts (drops two third-party origins, removes render-blocking CSS)
   - load the 7.1 MB Services frame sequence only when the section nears the viewport
   - apply the intro decision (once per session)
   - target: LCP < 2.5 s on mobile in field data
5. **GEO / AI search:**
   - open every product page with a 2–3 sentence definition
   - put facts in tables
   - keep the company entity (name, founders, address, founding year) identical on every profile
   - optional `/llms.txt` listing key pages
   - check how ChatGPT, Perplexity and Google AI Overviews answer "graphite heat exchanger manufacturer Nashik" each month
6. **Languages:** if GSC shows Gujarati/Telugu demand, add `/gu/` and `/te/` routes with `hreflang` and human-reviewed copy. Otherwise leave the toggle as it is.

---

## Phase 4: Authority (months 7–12)

1. **Original material:** an acid-service selection chart for graphite vs Hastelloy vs Tantalum, with the concentration/temperature limits the team works to. Engineers bookmark and link to this kind of page.
2. **Video:** a YouTube channel with fabrication and testing clips (hydro test, block machining). Embed the videos on product pages and add `VideoObject` schema.
3. **Downloads:** real brochure and datasheet PDFs on `/resources/`, each with an HTML summary page so the content is indexable.
4. **PR:** news on capacity expansions, big orders and certifications, sent to trade publications.
5. **Quarterly review:** GSC queries with impressions but low CTR get rewritten titles and descriptions. Pages ranked 8–20 get more depth and internal links.

---

## Ongoing checklist (monthly, 1 hour)

- GSC: coverage errors, new queries, pages losing clicks
- PageSpeed field data (CrUX) for `/` and the top product page
- GBP: new photos, one post, review replies
- One new citation or backlink
- Broken links and redirect check
