# Performance report

Date: 6 December 2026. Production measured from Mumbai via curl (Vercel edge `bom1`).

## Field data (real users)

Not available. The site is new: Search Console's Core Web Vitals report says "Processing data", and there is no Chrome UX Report data for the origin yet. No claim of passing field metrics is made.

## Lab data

| Tool | Result |
|---|---|
| PageSpeed Insights API (no key) | BLOCKED: "Quota exceeded for quota metric 'Queries' and limit 'Queries per day'". The keyless API shares a daily quota. |
| PageSpeed Insights web page | BLOCKED during this session: the analysis did not finish in the browser pane. |
| Lighthouse CLI | Not run: installing it was not permitted in this session. |

Owner action: open https://pagespeed.web.dev/ and test `/`, `/jpg-to-png`, `/compress-image-to-100kb`, `/merge-pdf`, `/tools/image` and `/guides/jpg-vs-png` on mobile; record LCP, INP (or TBT in lab), CLS in the weekly report. Targets at the 75th percentile: LCP 2.5 s or less, INP 200 ms or less, CLS 0.1 or less.

## Measured transfer sizes (Brotli, production, 6 Dec 2026)

| Page | HTML | JavaScript on load | CSS | Time to first byte |
|---|---|---|---|---|
| `/` | 17.9 KB | 246.7 KB | 13.2 KB | 0.107 s |
| `/jpg-to-png` | 15.7 KB | 242.6 KB | 13.2 KB | 0.107 s |
| `/merge-pdf` | 12.8 KB | 242.6 KB | 13.2 KB | 0.105 s |
| `/compress-image-to-100kb` | 14.3 KB | 242.6 KB | 13.2 KB | 0.105 s |
| `/tools/image` | 9.3 KB | 213.4 KB | 13.2 KB | 0.103 s |

Observations:

- HTML is static and served from the edge cache (`x-vercel-cache: HIT`), so the first byte is fast.
- Conversion engines (image, PDF, pdf.js, audio, data, ZIP) are loaded with dynamic `import()` only when needed (`src/lib/engines/index.ts`), so a tool page does not download every engine.
- About 243 KB of compressed JavaScript loads on every tool page. It is the largest item and the main lever for mobile LCP and INP. It includes React, Next.js and the workspace UI.
- Fonts: one family (Manrope) via `next/font`, self-hosted with `display: swap`.
- Images: the hero illustration is SVG; there are no large raster images above the fold.

## Opportunities (not done on this branch; no design changes allowed)

1. Measure which client components contribute most to the 243 KB (Next.js bundle analyser in a separate branch) and defer the command palette and other below-the-fold widgets.
2. Check that the AdSense script, when it loads, does not delay interaction on tool pages (it is loaded by ad units, not in the head, outside the review period).
3. Add Vercel Speed Insights only if the owner accepts its cost on the Hobby plan; otherwise rely on Search Console field data once it appears.
