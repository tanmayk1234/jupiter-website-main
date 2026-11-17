# Jupiter Engineering Solutions — website

Marketing site for Jupiter Engineering Solutions (Nashik, India): graphite and
shell & tube heat exchangers, pressure vessels and process equipment.
Live at https://jupiterengg.co.in.

Vite + React 19 + TypeScript, Tailwind 4, GSAP/ScrollTrigger, Lenis smooth
scroll, lottie-web (`src/components/ui/Lottie.tsx`). The enquiry form posts
to a small PHP endpoint.

## Run locally

```
npm install
npm run dev      # http://localhost:3000
```

Other scripts: `npm run build`, `npm run preview`, `npm run lint` (`tsc --noEmit`),
`npm run clean`.

The form needs PHP, so locally it falls back to offering a `mailto:` link.

## Structure

```
index.html                      entry + CSP + SEO meta
src/App.tsx                     view switcher (no router; views are local state)
src/components/sections/        IntroLoader, Hero, PainPoints, Cases, Services,
                                Testimonials, CTASection, OrderPage, AboutPage,
                                SustainabilityPage, PlaceholderPage
src/components/layout/          Navbar, Footer
src/components/providers/       LanguageContext (en/gu/te), LenisProvider
src/components/ui/              GridLine, icons, Lottie, SplitText, CustomCursor
public/assets/lottie/           intro + hero orbit animations (lottie JSON)
public/frames/, frames-mobile/  132 WebP frames scrubbed onto a canvas in Services
public/fonts/                   self-hosted Switzer (as served by Fontshare's CDN;
                                its licence forbids modifying them), EB Garamond
                                and Tiro Devanagari Hindi italic (Latin subsets)
public/contact.php              enquiry endpoint (SMTP)
contact-config.sample.php       template for the server-side mail credentials
docs/seo/                       SEO strategy and roadmap
```

### Start-up sequence

1. `IntroLoader`: fullscreen lottie over the page. Two seconds in it releases
   `heroStart`; on complete it fades out (12 s fallback if the lottie stalls).
2. `heroStart` starts the Hero orbit, headline and navbar animations.

## Enquiry form

`OrderPage` POSTs JSON to `/contact.php` on the same origin. The endpoint
checks a honeypot, rate-limits per IP, logs every enquiry above the web root,
and sends through authenticated SMTP (Google Workspace). Credentials live in
`jupiter-mail-config.php` one level above `public_html`, never in the repo; see
`contact-config.sample.php`.

## Known gaps

- Views are local state, so only `/` has a URL. Anything beyond the home page is
  invisible to search engines. Fix plan: `docs/seo/IMPLEMENTATION-ROADMAP.md`.

## Deploy

Hostinger web app (Vite preset): it runs `npm install` and `npm run build` and
serves `dist/`. Fallback: `npm run build` locally and upload the contents of
`dist/` to `public_html`.
