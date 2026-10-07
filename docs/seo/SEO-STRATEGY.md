# SEO Strategy — jupiterengg.co.in

Jupiter Engineering Solutions, Nashik. B2B manufacturer of graphite heat
exchangers, graphite components, shell & tube heat exchangers and process
equipment for pharma, chemical, chlor-alkali, refinery and petrochemical plants.

Companion files:
- [IMPLEMENTATION-ROADMAP.md](IMPLEMENTATION-ROADMAP.md): the step-by-step plan
- [SITE-STRUCTURE.md](SITE-STRUCTURE.md): URLs, titles, schema, internal links
- [CONTENT-CALENDAR.md](CONTENT-CALENDAR.md): what to write and when
- [COMPETITOR-ANALYSIS.md](COMPETITOR-ANALYSIS.md): who ranks today and why

Audit date: 2026-10-05, against the live site and branch `fix/lead-capture-deploy-seo`.

---

## 1. Where the site stands today

Live site is the React build (`/assets/index-CFmyvsrj.js`). HTTPS works and
http→https redirects with a 301. robots.txt and sitemap.xml are served. The
title, description, canonical and OG tags on `/` are good.

The problems, roughly in order of how much ranking they cost:

| # | Problem | Evidence | Impact |
|---|---------|----------|--------|
| 1 | **Only one URL exists.** Every page is React state, not a URL. About, Contact, Sustainability and all product content can't be indexed, linked or shared. | `App.tsx` `currentView` state; sitemap lists `/` only | Critical |
| 2 | **Raw HTML is an empty shell** (3.4 KB, `<div id="root"></div>`). Google renders JS, but Bing, ChatGPT/GPTBot, ClaudeBot, PerplexityBot and WhatsApp/LinkedIn previews don't, so to them the site is blank. | `curl https://jupiterengg.co.in/` | Critical |
| 3 | **No product pages.** Five product names exist only as marquee cards. Nothing targets "polyblock graphite heat exchanger", "graphite condenser", "graphite rupture disc" and so on. | `Cases.tsx` | Critical |
| 4 | **Navigation is `<button>`, not `<a href>`.** Crawlers follow links, not click handlers. | `Navbar.tsx`, `Footer.tsx` (`href="#"`) | High |
| 5 | **Home page has no `<h1>`.** The hero headline renders as a `<div>` through `SplitText`. | `Hero.tsx`, `SplitText.tsx` | High |
| 6 | **Address and phone are hidden.** NAP only appears inside the Imprint modal, which isn't in the DOM until clicked. Local SEO needs it visible on every page. | `Footer.tsx` | High |
| 7 | **Images are huge.** Team photos are 6.0 and 6.7 MB, the sustainability hero 7.4 MB, product PNGs 1.4–2.7 MB each, and the navbar logo is a 1.2 MB PNG shown at 28–48 px. | `public/assets/images/*` | High (Core Web Vitals, mobile) |
| 8 | **No favicon.** Google shows a generic globe next to the result. | No `rel="icon"` in `index.html` | Medium |
| 9 | **`www` returns 200 instead of redirecting.** The canonical tag helps, but it's still a duplicate host. | `curl https://www.jupiterengg.co.in/` → 200 | Medium |
| 10 | **Trust content needs verifying** (see section 4). Testimonials look like placeholders, some certifications are claimed without a source, and the founding year conflicts with IndiaMART. | `LanguageContext.tsx`, `Footer.tsx` | High (E-E-A-T, legal) |
| 11 | **Placeholder Blog/Resources** with made-up articles and "Download (1.8 MB)" links that go nowhere. | `PlaceholderPage.tsx` | Medium |
| 12 | **Intro delays content about 4–5 s** on every visit. The headline stays at opacity 0 until about 4.6 s, which pushes LCP out. | `IntroLoader.tsx`, `Hero.tsx` | Medium (decision needed) |
| 13 | **No analytics or Search Console** data in the repo. The cookie policy claims "anonymous traffic analysis" that doesn't exist. | `index.html` CSP, `Footer.tsx` | Medium |

What is already good: canonical, meta description, OG tags, `lang="en"`, a
mobile-responsive layout, HTTPS, a working lead form that posts to the site's
own `contact.php`, real client logos, real founder photos and a LinkedIn link.

## 2. Goals and KPIs

Business goal: more qualified enquiries (RFQs) from plant engineers and
procurement teams, pan-India.

| Metric | Baseline (Oct 2026) | 3 months | 6 months | 12 months |
|--------|--------------------|----------|----------|-----------|
| Indexed pages (GSC) | 1 | 15–20 | 25–35 | 40+ |
| Non-brand queries with impressions | ~0 (verify in GSC) | 50+ | 200+ | 500+ |
| Non-brand keywords in top 10 | ~0 | 5 | 15 | 30+ |
| Organic clicks / month | measure in week 1 | 2× baseline | 5× | 10× |
| Organic enquiries (form + calls) / month | measure in week 1 | first tracked | 5+ | 15+ |
| Core Web Vitals (mobile, field) | unknown | LCP < 2.5 s, CLS < 0.1, INP < 200 ms | pass | pass |
| Referring domains | verify (Bing WMT) | +10 (directories) | +25 | +50 |

These targets are estimates. No keyword-volume tool was connected for this
plan, so baselines must come from Google Search Console and Google Keyword
Planner in week 1. Reset the targets once 4–6 weeks of GSC data exist.

## 3. Strategy in one paragraph

The niche is small and the competition is weak. Most graphite-equipment makers
in India have thin websites and lean on IndiaMART. For "graphite heat exchanger
manufacturer" the SERP is mostly IndiaMART and directory pages (see the
competitor analysis). A fast, crawlable site with **one strong page per product
and service**, real technical depth (MOC, acid-service limits, sizes, design
codes, photos), real case studies and consistent business details across
IndiaMART, Google Business Profile and directories can rank for the long tail
within months and compete for head terms within a year. Treat IndiaMART as a
partner channel, not a competitor: keep the listing and link it to the site.

### Four pillars

1. **Crawlable foundation:** real URLs, prerendered HTML, sitemap, schema, fast images.
2. **Product and service depth:** a page for each thing they sell, written for engineers.
3. **Trust (E-E-A-T):** named experts, real projects, real certifications, visible address.
4. **Entity and local:** Google Business Profile, matching NAP everywhere, directory citations, a few quality backlinks.

## 4. Decisions only the business can make (block Phase 1 content)

1. **Founding year.** The site says "Established in 2018" and IndiaMART says 2022. Pick the true one and use it everywhere.
2. **Testimonials.** Names like "Dr. Rajesh Mehta, Chemie India" with 5 KB stock-style avatars read as placeholders. If they aren't real, attributable customers, remove them. Fake reviews break Google's policies and Indian consumer-protection rules, and they damage trust if a buyer checks. Replace them with real quotes, with permission, or with anonymised case studies.
3. **Certifications.** The privacy text cites "ISO 9001 and ASME Section VIII", one testimonial says "ASME-certified pressure vessels", and the imprint says only "Design & fabrication facility". Claim only what they hold, ideally with certificate numbers. "Designed to ASME Sec VIII Div 1" is not the same as holding an ASME U-stamp.
4. **Product list.** IndiaMART lists polyblock, block type, round-hole, graphite shell & tube, PTFE-graphite condensers, graphite sleeves, blocks, rupture discs, and repair/cleaning services. The site mentions shell & tube (metallic), pressure vessels and process equipment. Confirm what they actually make, because each confirmed item becomes a page.
5. **Intro animation.** Keep it on every visit, play once per session, or shorten it. Once per session is recommended: brand moment kept, repeat visitors and LCP spared.
6. **Gujarati/Telugu.** Keep as a UI toggle (recommended for now) or build indexable `/gu/` and `/te/` URLs later with human-reviewed translations. B2B engineering searches in India happen mostly in English. Check GSC queries before investing.
7. **Analytics.** GA4 (free, needs a cookie-policy update) or Search Console only.

## 5. Risks

| Risk | Mitigation |
|------|------------|
| Prerender breaks hydration or animations | Ship routes first (works client-side alone), then prerender behind a separate commit and test on a preview |
| Thin product pages (photo plus two lines) | Don't publish a page under ~600 words of real content; merge thin items into a hub page |
| Hostinger build environment differs from local | Prerender is plain Node (`react-dom/server`, no headless Chrome), so it runs inside Hostinger's `npm run build` |
| Duplicate content across IndiaMART and the site | Write fresh copy for the site and don't paste IndiaMART descriptions |
| Owner time for content | Engineer interviews (30 min each) turned into posts by the developer or a writer |
