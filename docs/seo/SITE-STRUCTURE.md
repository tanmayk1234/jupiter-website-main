# Site Structure

All URLs end in a slash (`/about/`) so prerendered `dist/<path>/index.html`
files serve directly on Hostinger. Only build a page when the business
confirms the product and enough real content exists (600+ words for product
and service pages).

## URL map

```
/                                                Home
/products/                                       Products hub
  /products/polyblock-graphite-heat-exchanger/
  /products/block-type-graphite-heat-exchanger/
  /products/graphite-shell-and-tube-heat-exchanger/
  /products/round-block-graphite-heat-exchanger/     (if offered; else fold into block type)
  /products/graphite-condensers/                     (incl. PTFE-graphite)
  /products/graphite-components/                     (rupture discs, nozzles, multi-port distributors, columns, sleeves, blocks)
  /products/shell-and-tube-heat-exchangers/          (metallic: SS 316L, Hastelloy)
  /products/pressure-vessels/                        (only if they fabricate them)
/services/graphite-heat-exchanger-repair/        Repair, re-tubing, re-blocking, cleaning, onsite
/industries/                                     Phase 3, only with real case studies
  /industries/pharmaceutical/
  /industries/chemical-agrochemical/
  /industries/chlor-alkali/
  /industries/refinery-petrochemical/
/case-studies/<slug>/                            Phase 2+
/about/
/contact/                                        (current "order" view)
/sustainability/
/blog/<slug>/                                    Phase 3, once 3+ real posts exist
/privacy-policy/  /cookie-policy/  /imprint/
/404.html                                        (not in sitemap)
```

Phase 1 ships: `/`, `/products/`, `/about/`, `/contact/`, `/sustainability/`, legal pages.
Phase 2 adds product and service pages as content arrives.

## Per-page targets

Titles are kept to about 60 characters and descriptions to 120–160.

| URL | Primary keyword | Title | H1 |
|-----|-----------------|-------|----|
| `/` | graphite heat exchanger manufacturer | Graphite Heat Exchanger Manufacturer \| Jupiter Engineering | (keep the brand line, but put the keyword in the subtext, or use the H1 "Graphite Heat Exchangers & Process Equipment") |
| `/products/` | graphite process equipment | Graphite & Process Equipment Products \| Jupiter Engineering | Our Products |
| polyblock | polyblock graphite heat exchanger | Polyblock Graphite Heat Exchanger \| Jupiter Engineering | Polyblock Graphite Heat Exchanger |
| block type | block type graphite heat exchanger | Block Type Graphite Heat Exchanger \| Jupiter Engineering | Block Type Graphite Heat Exchanger |
| graphite S&T | graphite shell and tube heat exchanger | Graphite Shell & Tube Heat Exchanger \| Jupiter Engineering | Graphite Shell & Tube Heat Exchanger |
| condensers | graphite condenser | Graphite Condensers for Corrosive Vapours \| Jupiter | Graphite Condensers |
| components | graphite rupture disc / graphite nozzle | Graphite Rupture Discs, Nozzles & Distributors \| Jupiter | Graphite Components |
| metallic S&T | shell and tube heat exchanger manufacturer Nashik | Shell & Tube Heat Exchanger Manufacturer, Nashik \| Jupiter | Shell & Tube Heat Exchangers |
| pressure vessels | pressure vessel manufacturer Nashik | Pressure Vessel Manufacturer, Nashik \| Jupiter Engineering | Pressure Vessels |
| repair | graphite heat exchanger repair | Graphite Heat Exchanger Repair & Re-tubing \| Jupiter | Graphite Heat Exchanger Repair & Re-tubing |
| `/about/` | brand, founders | About Jupiter Engineering Solutions, Nashik | About Jupiter Engineering Solutions |
| `/contact/` | contact, RFQ | Contact Jupiter Engineering Solutions \| Nashik, India | Request a Quote |
| `/sustainability/` | brand | Sustainability at Jupiter Engineering Solutions | Engineering a greener industrial future |

The keywords are the obvious search terms for each product, not volume-checked.
Validate them with Google Keyword Planner and replace them with what GSC shows
after 4–6 weeks.

**Home H1 note:** "The Future Leader In All Things Graphite" is a brand line
with no search term in it. Either keep it as the H1 and make the visible
subtext start with "Graphite heat exchangers and process equipment,
manufactured in Nashik…", or make that phrase the H1 and the brand line a
styled tagline. The second option is stronger for SEO. It's a design call.

## Internal linking

```
Home ──► /products/ ──► each product ──► related products (2–3)
  │            │                    ├──► /services/graphite-heat-exchanger-repair/
  │            │                    ├──► relevant /industries/ page
  │            │                    └──► /contact/?product=<slug>
  ├──► /services/... ──► products it services
  ├──► /about/ ──► /sustainability/
  └──► /contact/
Blog post ──► 1–3 product/service pages (descriptive anchor text)
Every inner page: breadcrumb + footer (NAP, main links, legal)
```

- The Cases marquee cards should link to their product pages; keep the zoom as a secondary action.
- Footer links: Products, Repair Services, About, Contact, Sustainability, plus the legal pages.
- The nav "Others" dropdown can go once Blog/Resources are hidden. Use Products / Services / About / Contact.

## Schema

The values below are already known; replace the bracketed ones with real data.
Use one `@id` for the organisation and reference it from every other block.

### Home: Organization + WebSite

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://jupiterengg.co.in/#org",
      "name": "Jupiter Engineering Solutions",
      "url": "https://jupiterengg.co.in/",
      "logo": "https://jupiterengg.co.in/jupiter-logo.png",
      "foundingDate": "[confirmed year]",
      "email": "admin@jupiterengg.co.in",
      "telephone": "+91-8600031275",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Gat No. 20/5, Beside Caves County Resort, Mumbai–Agra Highway, Vilholi",
        "addressLocality": "Nashik",
        "addressRegion": "Maharashtra",
        "postalCode": "422010",
        "addressCountry": "IN"
      },
      "founder": [
        { "@type": "Person", "name": "Ravindra Mundada" },
        { "@type": "Person", "name": "Viraj Mundada" }
      ],
      "sameAs": [
        "https://www.linkedin.com/company/[slug]",
        "https://www.indiamart.com/jupiter-engineering-solutions/",
        "[Google Business Profile URL]"
      ]
    },
    {
      "@type": "WebSite",
      "@id": "https://jupiterengg.co.in/#website",
      "url": "https://jupiterengg.co.in/",
      "name": "Jupiter Engineering Solutions",
      "publisher": { "@id": "https://jupiterengg.co.in/#org" }
    }
  ]
}
```

### Contact: LocalBusiness

As above, plus `"@type": "LocalBusiness"`, `geo` (latitude/longitude from the
GBP pin), `openingHoursSpecification` and `hasMap` (GBP URL). It must match the
Google Business Profile exactly.

### Product page

```json
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Polyblock Graphite Heat Exchanger",
  "description": "[first paragraph of the page]",
  "image": ["https://jupiterengg.co.in/assets/images/products/polyblock-graphite-heat-exchanger.webp"],
  "brand": { "@id": "https://jupiterengg.co.in/#org" },
  "manufacturer": { "@id": "https://jupiterengg.co.in/#org" },
  "material": "Resin-impregnated graphite",
  "category": "Heat exchangers"
}
```

Leave out `offers`, `review` and `aggregateRating` unless they're real. With no
`offers`, Google won't show a product rich result, but the markup still helps
Google and AI systems understand the entity. Never invent ratings.

### Service page

`Service` with `serviceType`, `provider: {"@id": ".../#org"}` and `areaServed: "India"`.

### Every inner page: BreadcrumbList

```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://jupiterengg.co.in/" },
    { "@type": "ListItem", "position": 2, "name": "Products", "item": "https://jupiterengg.co.in/products/" },
    { "@type": "ListItem", "position": 3, "name": "Polyblock Graphite Heat Exchanger" }
  ]
}
```

### About: AboutPage + Person

A `Person` for each founder with `jobTitle`, `worksFor: {"@id": ".../#org"}` and
`sameAs` (LinkedIn). Pick one title per person and use it everywhere: the
footer says "Managing Director" / "Founder" and the imprint says "Partners".

### Blog post

`BlogPosting` with `author` (a Person with a bio page or LinkedIn link), `datePublished`, `dateModified` and `image`.

FAQ rich results are no longer shown for business sites. Use plain Q&A
headings on pages and skip `FAQPage` markup.

## Sitemap

Generated at build from `routes.ts`, with each page's real `lastmod`. Leave out
404, thank-you and legal pages (legal pages can be included; it does no harm).
Reference it in robots.txt, as is done now.
