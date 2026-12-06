# SEO test report

Date: 6 December 2026. Branch `seo-geo-growth-infrastructure`, pull request https://github.com/suhailquraishi-dev/convero/pull/4.

## Automated tests

| Suite | Where it runs | What it checks |
|---|---|---|
| `tests/unit/seo.spec.ts` (new, 6 tests) | Locally and CI (`npm test`) | Guide slugs and titles unique; dates valid; descriptions within 170 characters; every guide link points at a published page; no long dashes in guides or llms.txt; every research number matches `research/image-benchmark-2026-12-06.json`; crawler policy (search crawlers always allowed, training crawlers blocked only with `block`, no overlap between groups); llms.txt lists every working tool and no planned tool; site schema has no ratings, reviews, addresses or awards |
| `tests/unit/logic.spec.ts` (existing) | Locally and CI | Unique slugs; planned tools never published; aliases point at published pages; presets use real settings; hubs have at least 3 tools |
| `tests/e2e/site.spec.ts` (existing, one test added) | CI against a production build | Every sitemap page: 200, one H1, unique title, description, self canonical, Open Graph, valid JSON-LD, no noindex. Aliases 308 to working pages. Unknown, planned and unsupported routes 404. No broken internal links; every sitemap page reachable from home. Query strings keep the canonical. Security headers. **New:** robots.txt names the crawler groups and does not disallow `/`; `/llms.txt` is plain text starting `# Convero`; the sitemap gives guides a `lastmod` and gives tool pages none; the IndexNow key file serves its key. |
| `tests/e2e/routes.spec.ts` (existing) | CI | Presets open with their settings applied; destination pages and hubs work |
| Layout and accessibility (existing) | CI, every browser | No horizontal overflow from 320 to 1920 px; no serious or critical axe violations on key pages |

## Results

| Run | Result |
|---|---|
| Local `npm run check` (lint, typecheck, 18 unit tests) | PASS, 18 of 18 |
| Local `npm run build` | PASS, 103 static pages |
| Local SEO audit of the branch build (93 URLs, `scripts/seo-audit.mjs`) | PASS, no issues after shortening one long title |
| CI on PR #4, commit `f0d019d` | PASS: all 11 checks succeeded (checks job on push and pull request; browsers chromium, firefox, webkit and mobile on both; Vercel preview) |
| Vercel preview checks (manual, 6 Dec 2026) | PASS: `/guides/jpg-vs-png` renders; `/images-to-pdf` title "JPG to PDF: combine images into one PDF, free \| Convero"; home JSON-LD has Organization, WebSite and FAQPage; `/llms.txt` 200 with 119 lines; IndexNow key file 200; sitemap 93 URLs; preset page links to its guide; build `0.2.0+f0d019d`; preview robots.txt `Disallow: /` and `noindex`, as intended for previews; benchmark guide has no horizontal overflow at 375 px |

## Production checks (6 Dec 2026, before merge)

| Check | Result |
|---|---|
| All 84 sitemap URLs | 200, self canonical, indexable, one H1, unique titles (`URL_AUDIT.csv`) |
| Crawler user agents (11) | All 200 with full HTML |
| HTTP to HTTPS, www to apex, trailing slash | Single 308 each |
| Unknown route `/nope` | 404 |
| Uppercase `/JPG-to-PNG` | 404 (documented, low priority) |

## Manual checks still needed (owner)

- Google Rich Results Test and validator.schema.org on 3 URLs after merge (they need a public, indexable URL).
- PageSpeed Insights on 6 pages.
