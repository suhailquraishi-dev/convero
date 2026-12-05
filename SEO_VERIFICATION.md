# SEO verification

Two environments were checked on 5 December 2026:

- **Live:** `https://convero-amber.vercel.app`, which serves `main`. Checked with `curl`.
- **Branch:** a local production build of `final-launch-readiness`. Checked by `tests/e2e/site.spec.ts` and by `curl`.

The branch's new pages, redirects and headers are **not live** until it is merged and deployed. Recheck the live
site after the merge, using the commands at the end of this file.

## Live site (main)

| Check | Result | Evidence |
|---|---|---|
| robots.txt | PASS | `Allow: /`, `Sitemap: https://convero-amber.vercel.app/sitemap.xml` |
| sitemap.xml | PASS | 64 URLs, absolute, on the vercel.app host |
| Canonical | PASS | `/jpg-to-png` has the canonical `https://convero-amber.vercel.app/jpg-to-png` |
| Title | PASS | "JPG to PNG online, free and private \| Convero" |
| Open Graph | PASS | `og:title` present |
| Structured data | PASS | JSON-LD present |
| Unknown and planned routes | PASS | `/nope`, `/heic-to-jpg` and `/tools/video` return 404 |
| ads.txt | PASS | `google.com, pub-9779361982539537, DIRECT, f08c47fec0942fa0` |
| AdSense verification meta | PASS | `google-adsense-account` = `ca-pub-9779361982539537` |
| HSTS | PASS | `strict-transport-security: max-age=63072000; includeSubDomains; preload` (from Vercel) |
| JPEG alias, presets, hubs, "convert to" pages | FAIL on live (expected) | 404 until this branch is deployed |
| Security headers (nosniff, referrer policy, frame-ancestors) | FAIL on live (expected) | Added in this branch |
| Staging indexation (preview deploys) | BLOCKED | No preview URL was available to check. In code, previews get `noindex` and a disallow-all robots.txt (`VERCEL_ENV !== "production"`) |

## Branch (local production build)

| Check | Result | Evidence |
|---|---|---|
| robots.txt and sitemap | PASS | 83 unique URLs |
| Every sitemap page returns 200 | PASS | 83/83 |
| One H1 per page | PASS | 83/83 |
| Unique titles | PASS | No duplicates |
| Meta description | PASS | 83/83 |
| Self-referencing canonical | PASS | 83/83 |
| Open Graph | PASS | 83/83 |
| JSON-LD parses (BreadcrumbList, WebApplication, FAQ) | PASS | |
| No `noindex` on production pages | PASS | |
| 25 aliases return 308 to a working page | PASS | |
| 404s: unknown, planned, unpublished sizes (`/compress-image-to-77kb`), same-format pairs (`/png-to-png`) | PASS | |
| No broken internal links (crawl from `/`) | PASS | |
| Every sitemap page reachable by HTML links from `/` | PASS after fix | Before: the 7 presets, 1 MB, and `/convert` had no inbound link |
| A query string never changes the canonical | PASS | `/resize-image?width=640&height=480` has the canonical `/resize-image` |
| Security headers | PASS | nosniff, strict-origin-when-cross-origin, a `frame-ancestors 'self'` CSP |
| Mobile crawlability | PASS | Same HTML at every width. No content hidden behind scripts: tool pages are static HTML with full text. No horizontal overflow from 320 to 1920 px |

## Content quality

- Each tool page has text specific to that tool: a format comparison (for pairs), "Good for", "Limitations", a how-to and an FAQ. It comes from `src/lib/format-facts.ts` and the engine actually used.
- Each preset page has its own note explaining the target or the size. Presets are a short, deliberate list, not generated from a grid.
- Hubs exist only where at least 3 working tools exist (no mp3 or csv hub).
- Copy corrected in earlier rounds, still accurate:
  - JPG to PNG cannot restore lost detail.
  - Lossless claims are limited to PNG and WAV.
  - Every "Convert" button now names the actual operation.

## Custom domain readiness

The code is ready, but the domain itself is blocked until one is bought.

- Every absolute URL comes from `NEXT_PUBLIC_SITE_URL`, falling back to Vercel's production host.
- Set `NEXT_PUBLIC_SITE_URL` to the new domain, and add the domain in Vercel, with the vercel.app host redirecting to it.
- Steps are in `OWNER_SETUP.md`.

## Search Console

Steps are in `OWNER_SETUP.md`. In short:

1. Add a Domain property and verify it with a DNS TXT record.
2. Submit `/sitemap.xml`.
3. Inspect `/jpg-to-png`, `/compress-image-to-100kb` and `/png-converter`.

## Recheck after deploying

```bash
curl -s https://YOUR-DOMAIN/sitemap.xml | grep -c "<loc>"
```

```bash
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" https://YOUR-DOMAIN/png-to-jpeg
```

```bash
curl -sI https://YOUR-DOMAIN/ | grep -iE "x-content-type|referrer-policy|content-security"
```

Expected:

- 83 sitemap URLs.
- `308 https://YOUR-DOMAIN/png-to-jpg`.
- Three header lines.
