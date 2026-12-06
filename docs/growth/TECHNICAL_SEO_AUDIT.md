# Technical SEO audit

Date: 6 December 2026. Production audited: https://convero.online at commit `13142f2` (main). Branch with fixes: `seo-geo-growth-infrastructure`.
URL-level results: `URL_AUDIT.csv` (84 production URLs), produced by `node scripts/seo-audit.mjs`, which anyone can re-run.

## 1. Official documentation reviewed

| Source | URL | Updated | Implication for Convero |
|---|---|---|---|
| Google: AI features and your website | https://developers.google.com/search/docs/appearance/ai-features | 2026-12-02 | AI Overviews and AI Mode use the normal index. No special markup, AI text files or llms.txt are needed ("Google Search itself doesn't use them"). The property must be included in "Search generative AI" in Search Console: confirmed included. |
| Google: common crawlers | https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers | 2026-12-04 | Google-Extended is a robots.txt token only and does not affect Search. |
| Google: spam policies | https://developers.google.com/search/docs/essentials/spam-policies | read, no date captured | Scaled content abuse and doorway pages rule out mass-generated thin pages. Presets and hubs stay a short reviewed list (see `PROGRAMMATIC_SEO_ARCHITECTURE.md`). |
| OpenAI bots | https://developers.openai.com/api/docs/bots | read 2026-12-06 | OAI-SearchBot for search; GPTBot for training; ChatGPT-User for user requests. |
| Anthropic bots | https://support.claude.com/en/articles/8896518 | read 2026-12-06 | Claude-SearchBot, Claude-User, ClaudeBot (training). |
| Perplexity bots | https://docs.perplexity.ai/guides/bots | read 2026-12-06 | PerplexityBot is not used for training. |
| IndexNow | https://www.indexnow.org/documentation | read 2026-12-06 | Key of 8 to 128 hex characters, hosted as a text file; up to 10,000 URLs per POST; HTTP 200 only means received. |
| llms.txt proposal | https://llmstxt.org/ | read 2026-12-06 | A proposal, not a standard. Implemented as an optional, generated file. |
| Next.js 16.5 docs | `node_modules/next/dist/docs/app/api-reference/file-conventions/metadata/robots.md`, `sitemap.md` | bundled with the installed version | Robots rules may list several user agents per group; sitemap entries take an optional `lastModified`. |

Confirmed requirements are marked as such above. Everything about llms.txt and "GEO" tactics is treated as experimental.

## 2. Findings on production (before this branch)

| Check | Result | Evidence |
|---|---|---|
| HTTP status of sitemap URLs | PASS: 84 of 84 return 200 | `URL_AUDIT.csv` |
| Self-referencing canonical | PASS: 84 of 84 | `URL_AUDIT.csv` |
| Indexable (no noindex) | PASS: 84 of 84 | `URL_AUDIT.csv` |
| One H1 per page | PASS: 84 of 84 | `URL_AUDIT.csv` |
| Unique titles | PASS: 84 unique | `URL_AUDIT.csv` |
| Meta descriptions present | PASS: 84 of 84 | `URL_AUDIT.csv` |
| Meta description length | 11 pages over 170 characters (destination converters, compress presets, jpg-to-png) | Fixed on the branch: whole sentences within about 160 characters |
| Open Graph title | PASS: 84 of 84 | `URL_AUDIT.csv` |
| Orphan pages | PASS: every sitemap page has inbound links from other sitemap pages | `URL_AUDIT.csv`, and the e2e crawl from the homepage |
| JSON-LD | Valid JSON on all pages. Tools: WebApplication and BreadcrumbList. Hubs: BreadcrumbList. Home: FAQPage only. No Organization or WebSite entity anywhere. Category pages had no breadcrumb markup. | Fixed on the branch |
| robots.txt | `User-Agent: * Allow: /` and the sitemap | No explicit AI crawler policy. Fixed on the branch |
| Crawler access | PASS: Googlebot, Bingbot, OAI-SearchBot, GPTBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User and CCBot user agents all received 200 | curl test, `AI_CRAWLER_POLICY.md` |
| HTTPS and host | PASS: `http://convero.online/` and `https://www.convero.online/` both 308 to `https://convero.online/` (one hop) | curl |
| Trailing slash | PASS: `/jpg-to-png/` 308 to `/jpg-to-png` | curl |
| Unknown routes | PASS: `/nope` returns 404; planned tools and arbitrary presets return 404 (e2e) | curl, `tests/e2e/site.spec.ts` |
| Uppercase URLs | `/JPG-to-PNG` returns 404 rather than redirecting | Low priority: rare in practice, and a redirect needs a proxy (middleware) on every request, which adds Vercel invocations. Left as is; documented. |
| Parameter URLs | PASS: `?width=640` keeps the canonical on `/resize-image` | e2e test |
| Server-rendered content | PASS: titles, headings, how-to steps, format tables, limitations, FAQs and related links are in the initial HTML; only the converter needs JavaScript | HTML fetched with curl |
| Caching | Static HTML from the Vercel edge (`x-vercel-cache: HIT`), `strict-transport-security` set | Headers |
| Sitemap lastmod | None set | Kept: adding build dates would claim every page changed on every deploy. Guides now carry real dates. |
| Production matches repository | PASS: `/api/version` and the `convero-build` meta tag report `0.2.0+13142f2`, the head of `main` | curl |

## 3. Changes made on the branch

| Area | Change | Files |
|---|---|---|
| Content | `/guides` index and 8 guides, 3 of them original measurements | `src/lib/guides.ts`, `src/app/guides/**` |
| Structured data | Organization and WebSite in one graph with the FAQ on the home page; WebApplication now names its publisher and `isAccessibleForFree`; Article and BreadcrumbList on guides; BreadcrumbList on category pages and the guides index | `src/lib/schema.ts`, `src/components/JsonLd.tsx`, pages |
| Crawlers | Explicit search and training crawler groups, owner switch for training | `src/lib/crawlers.ts`, `src/app/robots.ts` |
| llms.txt | Generated from the registry, guides, presets and hubs | `src/lib/llms.ts`, `src/app/llms.txt/route.ts` |
| IndexNow | Key file and a logged, deduplicating submission script, dry run by default | `public/b588bcf9d86337222eca19cfaa06e0d3.txt`, `scripts/indexnow.mjs`, `docs/growth/indexnow-log.json` |
| Metadata | Descriptions trimmed by whole sentence to about 160 characters | `src/app/[slug]/page.tsx` |
| Internal links | Tool and preset pages link to guides about them; footer links to Guides | `src/app/[slug]/page.tsx`, `src/components/Footer.tsx` |
| Sitemap | Guides with real `lastmod` | `src/app/sitemap.ts` |
| Tests | `tests/unit/seo.spec.ts` (6 tests) and a new e2e check | tests |
| Tooling | Production URL audit and the benchmark harness | `scripts/seo-audit.mjs`, `scripts/benchmarks/image-benchmark.js` |

After the change, a local audit of the 93 sitemap URLs found no issues other than one title of 69 characters, which was then shortened.

## 4. Not changed, on purpose

- No URL migrations: every existing route already works and is canonical.
- No new presets or hubs: the existing list passes the quality gates; new ones should follow evidence (see `KEYWORD_RESEARCH.csv`).
- No sitelinks search box markup: Google retired that feature.
- No FAQ markup on tool pages: FAQ rich results are limited to authoritative government and health sites, and the questions are visible anyway.
