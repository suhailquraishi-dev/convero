# Final handover: SEO, AEO and GEO

Date: 6 December 2026. Branch: `seo-geo-growth-infrastructure`. Pull request: https://github.com/suhailquraishi-dev/convero/pull/4 (open, not merged). Production is unchanged at `13142f2`.

## A. Work completed

### Site changes (on the branch only)

| Change | Files |
|---|---|
| `/guides` index and 8 guides: JPG vs PNG; WebP vs JPG; compress an image to a specific size; PNG, JPG and WebP benchmark; browser-side vs server-side conversion; remove photo metadata; resize without stretching; merge PDFs without uploading | `src/lib/guides.ts`, `src/app/guides/page.tsx`, `src/app/guides/[slug]/page.tsx`, `src/components/GuideText.tsx` |
| Three original studies, measured in a browser with a public script; raw data committed | `scripts/benchmarks/image-benchmark.js`, `docs/growth/research/image-benchmark-2026-12-06.json` |
| Organization, WebSite and FAQPage graph on the home page; WebApplication gains `publisher` and `isAccessibleForFree`; Article and BreadcrumbList on guides; BreadcrumbList on category pages and the guides index | `src/lib/schema.ts`, `src/components/JsonLd.tsx`, `src/app/page.tsx`, `src/app/[slug]/page.tsx`, `src/app/tools/[category]/page.tsx` |
| Crawler policy: search and user-retrieval crawlers allowed by name; training crawlers allowed by default with an owner switch | `src/lib/crawlers.ts`, `src/app/robots.ts` |
| `/llms.txt` generated from the registry (experimental) | `src/lib/llms.ts`, `src/app/llms.txt/route.ts` |
| IndexNow key file and submission script with deduplication and a log; nothing submitted | `public/b588bcf9d86337222eca19cfaa06e0d3.txt`, `scripts/indexnow.mjs`, `docs/growth/indexnow-log.json` |
| Meta descriptions trimmed by whole sentence to about 160 characters (11 pages were longer) | `src/app/[slug]/page.tsx` |
| `/images-to-pdf` search title "JPG to PDF: combine images into one PDF, free" (H1 unchanged) | `src/app/[slug]/page.tsx` |
| Tool and preset pages link to guides about them; footer links to Guides | `src/app/[slug]/page.tsx`, `src/components/Footer.tsx` |
| Sitemap: guides with real `lastmod`; other pages without dates | `src/app/sitemap.ts` |
| Production URL audit script | `scripts/seo-audit.mjs` |
| Tests | `tests/unit/seo.spec.ts` (6 tests), `tests/e2e/site.spec.ts` (1 new test) |

No URL was moved, no existing page's design was changed, no dependency was added.

### Documents

All in `docs/growth/`: the 23 files the brief lists, plus `research/` (benchmark JSON, Bing keyword data, Google autocomplete data), `indexnow-log.json` and this report.

## B. Existing search status (6 December 2026)

| Item | Status |
|---|---|
| Search Console property | `sc-domain:convero.online`, verified owner businesswithsuhail@gmail.com |
| Sitemap | Submitted and read 6 Dec 2026, Success, 84 discovered |
| Indexed pages, impressions, clicks | Not available yet: "Processing data, please check again in a day or so" |
| Search generative AI (Search Console AI controls) | Include |
| Bing | Verified, sitemap submitted, reports processing (up to 48 hours); Keyword Research working |
| Bing AI Performance | No data yet |
| AI assistants | Not tested yet; 50 prompts ready |
| Crawlability | All 84 production URLs return 200 to Googlebot, Bingbot and AI crawler user agents |
| Ranking opportunities | Measured Bing demand: see section D and `KEYWORD_RESEARCH.csv` |

## C. SEO readiness matrix

| Area | Status | Evidence |
|---|---|---|
| Canonicals | PASS | 84 of 84 self canonical in production (`URL_AUDIT.csv`); e2e test on every sitemap page; query strings canonicalise to the base page |
| Indexability | PASS | No noindex in production; previews noindex and disallowed (e2e and `robots.ts`) |
| Sitemap | PASS | 84 valid URLs in production, Search Console "Success"; branch adds 9 guide URLs with real dates |
| robots.txt | PASS | Live, allows all; branch adds explicit crawler groups (unit and e2e tests) |
| Metadata | PASS | Unique titles and descriptions on all pages (e2e); 11 long descriptions fixed on the branch |
| Structured data | PASS (automated), Rich Results Test BLOCKED | All JSON-LD parses (e2e); no fabricated properties (unit). Google's test needs a public URL: owner action after merge or on the preview |
| Internal links | PASS | No orphan pages, no broken links, every sitemap page reachable from home (e2e crawl) |
| Mobile usability | PASS (lab) | e2e: no horizontal overflow at 320 to 1920 px widths, mobile Chromium and WebKit projects in CI |
| Performance | BLOCKED | No field data yet (new site); PageSpeed API quota exhausted and the web page did not finish in this session; transfer sizes measured (`PERFORMANCE_REPORT.md`) |
| Search-first UX | PASS | Presets open with settings applied (e2e `routes.spec.ts`); pair pages preselect input and output |
| Content quality | PASS | Guides tested for link validity and numbers against raw data (unit); written from real behaviour |
| Search Console | PASS (setup), data BLOCKED | Verified, sitemap read, AI features included; data processing |
| Bing | PASS (setup), data BLOCKED | Verified, sitemap submitted; reports processing |
| AI crawler access | PASS | All named crawlers got HTTP 200 in production; Search Console AI controls "Include" |
| Analytics | PASS | GoatCounter live (from the infrastructure work), no cookies, file names never sent (unit tests) |
| AI referral measurement | PASS (method), no data | Referrer domains listed in `AI_VISIBILITY_BASELINE.md`; nothing to measure yet |
| Regression testing | PASS | Unit tests run locally (18 passed); e2e runs in CI on every pull request; results in `SEO_TEST_REPORT.md` |

## D. Growth opportunities

### Top 20 existing pages to prioritise (by measured Bing demand, 3 months)

| # | Page | Primary query | Bing impressions |
|---|---|---|---|
| 1 | `/images-to-pdf` | jpg to pdf | 1,971,549 |
| 2 | `/merge-pdf` | merge pdf | 1,934,839 |
| 3 | `/pdf-to-jpg` | pdf to jpg | 1,453,143 |
| 4 | `/split-pdf` | split pdf | 528,502 |
| 5 | `/json-formatter` | json formatter | 278,813 |
| 6 | `/resize-image` | resize image | 179,316 |
| 7 | `/pdf-to-png` | pdf to png | 168,437 |
| 8 | `/png-to-jpg` | png to jpg | 151,766 |
| 9 | `/webp-to-png` | webp to png | 118,062 |
| 10 | `/webp-to-jpg` | webp to jpg | 109,977 |
| 11 | `/jpg-to-png` | jpg to png | 100,079 |
| 12 | `/compress-image` | compress image | 74,368 |
| 13 | `/delete-pdf-pages` | remove pages from pdf | 56,283 |
| 14 | `/rotate-pdf` | rotate pdf | 49,045 |
| 15 | `/svg-to-png` | svg to png | 41,206 |
| 16 | `/mp3-to-wav` | mp3 to wav | 35,867 |
| 17 | `/crop-image` | crop image | 32,015 |
| 18 | `/avif-to-jpg` | avif to jpg | 29,074 |
| 19 | `/png-to-webp` | png to webp | 18,920 |
| 20 | `/mp4-to-wav` | mp4 to wav | 14,371 |

### Top 20 potential new pages

| # | Page | Evidence | Needs |
|---|---|---|---|
| 1 | PDF to Word | 3,472,738 | New engine |
| 2 | Compress PDF | 1,086,240 | New engine (planned) |
| 3 | HEIC to JPG | 180,271 | HEIC decoder (planned) |
| 4 | Guide: how to open AVIF files | `open avif file` 104,068 | Content only |
| 5 | Guide: how to open WebP files | `open webp file` 76,169 | Content only |
| 6 | OCR / PDF to text from scans | `ocr pdf` 16,910 | New engine |
| 7 | JFIF to PNG | 12,302 | Check decoder support (JFIF is JPEG; likely an alias) |
| 8 | PNG to ICO | 10,741 | ICO encoder |
| 9 | JPG to SVG (tracing) | 13,475 | New engine (planned) |
| 10 | TIF to PNG | 1,510 | TIFF decoder (planned) |
| 11 | Guide: when to use SVG | autocomplete | Content only |
| 12 | Guide: image transparency | autocomplete ("transparent background") | Content only |
| 13 | Grayscale image | autocomplete | Small new image operation |
| 14 | Base64 encode and decode | autocomplete | Small new data tool |
| 15 | Guide: remove pages from a PDF | 56,283 | Content only, if Search Console confirms |
| 16 | Compress image to 30 KB | autocomplete | Preset, only with Search Console evidence |
| 17 | Guide: free alternatives to upload-based converters | autocomplete ("cloudconvert alternative") | Factual comparison only, no attacks |
| 18 | Spanish versions of top 5 tools | Bing Spanish variants (for example `convertir webp a jpg` 3,581) | Localisation process |
| 19 | Chinese versions | `svg转png` 15,741, `webp转png` 12,246 | Localisation process |
| 20 | Passport and exam photo sizes | autocomplete, India demand for KB sizes | Verified official sources per exam |

Content clusters: `CONTENT_CLUSTER_STRATEGY.md`. Technical opportunities: reduce the 243 KB of JavaScript on tool pages; uppercase URL redirects (low). Outreach: `BACKLINK_OPPORTUNITIES.csv` (111 rows, each needs a specific article found before contact). AI visibility gaps: no assistant results yet; first round after indexing.

## E. Owner actions

See `OWNER_SETUP.md` in this folder for the full table (dashboard URLs, steps, permissions, env var names, cost, verification). The required ones:

1. Review PR #4 and its Vercel preview; merge when satisfied.
2. After the deploy: run `node scripts/indexnow.mjs --submit` once and commit the log.
3. In Search Console, request indexing for `https://convero.online/guides` once.
4. Run the Rich Results Test and PageSpeed Insights on the listed pages.
5. Decide the training-crawler policy (default keeps today's behaviour).

## F. Costs

| Item | Cost |
|---|---|
| Recurring infrastructure (unchanged by this work) | Domain renewal; Vercel Hobby (free, but its terms do not allow commercial use, so Vercel Pro at about $20 per month is needed before ads go live, as noted in `FINAL_INFRASTRUCTURE_REPORT.md`); Cloudflare, GoatCounter, Sentry, UptimeRobot free tiers |
| Additional SEO tools added by this work | None. Everything uses Search Console, Bing Webmaster Tools, Google autocomplete, IndexNow and scripts in the repository |
| Optional future tools | Google Ads account for Keyword Planner (free to use, needs billing set up); a paid SEO suite for backlink data (about $100 or more per month; not recommended yet); Vercel Speed Insights (paid add-on on some plans) |
| Estimated maintenance | About 30 minutes a week for the report; 1 to 2 hours a month for the AI prompt round; content as capacity allows |

## G. Deployment

| Item | Value |
|---|---|
| Branch | `seo-geo-growth-infrastructure` |
| Commits | `940a5ad` (site and tests), `f0d019d` (docs and JPG to PDF title), plus this report |
| Local checks | `npm run check` (lint, typecheck, 18 unit tests) passed; `npm run build` passed (103 static pages) |
| CI | All 11 checks passed on `f0d019d` (lint, typecheck, unit, e2e in Chromium, Firefox, WebKit and mobile, Vercel preview) |
| Preview | https://convero-git-seo-geo-growth-a6adf9-suhailquraishi-5594s-projects.vercel.app (verified 6 Dec 2026); previews are `noindex` and disallow all crawlers by design, so robots.txt there shows `Disallow: /` |
| Known limitations | Performance lab and field data not collected; Rich Results Test not run; AI assistants not tested; uppercase URLs 404 |

Production approval checklist:

- [ ] CI green on PR #4.
- [ ] Preview: open `/guides`, two guides, `/jpg-to-png` (Guides section at the bottom), `/images-to-pdf` (tab title), `/llms.txt`, and the IndexNow key file URL.
- [ ] Confirm the guide wording is acceptable to you (it speaks for Convero).
- [ ] Merge; check production `/api/version` shows the merge commit and `/robots.txt` lists the crawler groups.

Rollback: on GitHub, open the merged pull request and press "Revert", then merge the revert pull request; or in Vercel, Deployments, promote the previous production deployment (instant). No data migrations are involved.

## H. Weekly operating routine (about 45 minutes, Mondays)

1. **Search Console** (10 min): Performance, last 7 days; note clicks, impressions, top queries and pages; Pages report for new "not indexed" reasons. Request indexing only for genuinely new or substantially changed pages.
2. **Bing** (5 min): Search Performance, Site Explorer, AI Performance.
3. **AI visibility** (monthly, 1 to 2 hours): run the 50 prompts, fill in `AI_PROMPT_BENCHMARK.csv`. Weekly: check GoatCounter referrers for AI domains.
4. **Keyword opportunities** (5 min): queries with impressions at positions 8 to 30; add them to `KEYWORD_RESEARCH.csv`.
5. **Content** (as capacity allows): one item from `CONTENT_CALENDAR.md`.
6. **Outreach** (15 min): approve and send at most 2 or 3 personalised messages; log them.
7. **Conversion quality** (5 min): Sentry new issues; GoatCounter failure events by tool; UptimeRobot.
8. **Report** (5 min): fill in `WEEKLY_GROWTH_REPORT_TEMPLATE.md` and pick at most 3 priorities for next week.
9. **Development priorities**: decide the next engine from demand (HEIC, PDF compression or ICO) at day 60.
