# SEO and UX implementation report

Branch: `claude/seo-intent` (not merged to `main`, not deployed to production).
Date: 2026-12-05. Status words: **PASS** (tested and working), **FAIL** (tested and broken), **NOT TESTED**.
Every result below comes from a run on a local production build (`next build` and `next start`), with
Chromium driven by Playwright. Nothing here was measured on Vercel or on a real phone.

## 1. Everything implemented

Completed:

- **Search-intent routes**
  - 4 destination converters: `/convert-to-png`, `/convert-to-jpg`, `/convert-to-webp`, `/convert-to-wav`.
  - 8 format hubs: png, jpg, webp, svg, gif, pdf, wav and json, each as `/<format>-converter`.
  - 7 presets: compress to 20, 50, 100, 200 and 500 KB, and resize to 1920 × 1080 and 1080 × 1080.
- **Aliases:** 25 permanent (308) redirects for JPEG spellings and common task names.
- **Pair switcher:** "From" and "To" selectors and a reverse button on every pair converter. Files already added go along when the new tool accepts them; a toast names any file left behind.
- **Shareable settings:** a query string such as `?width=640&height=480&fit=stretch` fills in the tool's settings. Values are checked against each setting's min, max and options. Free text fields and values longer than 32 characters are ignored. The canonical URL always drops the query.
- **Sample files:** 22 original sample files (380 KB in total) in `public/samples`, with a "Try with a sample file" button on every tool that has a matching sample.
- **Search**
  - Fuzzy matching corrects typos by edit distance.
  - Phrase rewrites, for example "audio from video" and "make image smaller".
  - Size and number words are ignored.
  - When a tool is not available yet (for example "PDF to Word"), a plain note says so.
- **Related links:** each tool lists its reverse, next steps, other conversions from and to its formats, and the same category.
- **Technical SEO**
  - A title, description, canonical and Open Graph tags on every slug page.
  - BreadcrumbList JSON-LD on tool, preset and hub pages, and WebApplication JSON-LD on tools.
  - The sitemap has 83 URLs.
  - Vercel preview deploys get `noindex`, and robots.txt disallows everything on them.
- **Analytics hook:** `track()` sends events only when a provider sets `window.converoAnalytics`; without one it does nothing. Fields are allowlisted, and file sizes are sent as ranges only. Events: conversion success and failure, download, follow-up tool, sample used, search result chosen.

Partly done:

- **Homepage detection and recommendations:** these were already in place (drop zone detection, recents, favourites). They were not changed in this round.
- **Localization:** none yet. All copy is English, inline in the components and the registry.

Not done (recommendations):

- An optional "quick convert" mode.
- Per-preset images for Open Graph.
- A localization layer.

## 2. Existing functionality improved

- Tool titles now name the converter ("JPG to PNG Converter: free and private"). Descriptions add "(JPEG)" where it helps and "No uploads or sign-up.".
- Format lists on tool pages link to the format hubs.
- "Next step" suggestions skip a destination converter when a specific pair exists.
- The audio engine now decodes at the file's own sample rate. This is on `main` as well.

## 3. New routes

| Route | Kind |
|---|---|
| /convert-to-png, /convert-to-jpg, /convert-to-webp, /convert-to-wav | Destination tools |
| /png-converter, /jpg-converter, /webp-converter, /svg-converter, /gif-converter, /pdf-converter, /wav-converter, /json-converter | Format hubs |
| /compress-image-to-20kb, -50kb, -100kb, -200kb, -500kb | Presets |
| /resize-image-to-1920x1080, /resize-image-to-1080x1080 | Presets |

Hubs need at least 3 working tools, so mp3 and csv have no hub yet.

## 4. Aliases and redirects (all 308)

- **JPEG spellings:** png-to-jpeg, jpeg-to-png, jpeg-to-webp, webp-to-jpeg, svg-to-jpeg, gif-to-jpeg, bmp-to-jpeg, avif-to-jpeg, convert-to-jpeg, pdf-to-jpeg and jpeg-converter each redirect to the `jpg` form.
- **Task names:**

| Alias | Redirects to |
|---|---|
| pdf-to-txt | pdf-to-text |
| combine-pdf, join-pdf | merge-pdf |
| jpg-to-pdf, jpeg-to-pdf, png-to-pdf, image-to-pdf, photo-to-pdf | images-to-pdf |
| image-compressor | compress-image |
| image-resizer | resize-image |
| json-beautifier | json-formatter |
| unzip | extract-zip |
| cut-audio | trim-audio |
| remove-exif | remove-image-metadata |

Source: `src/lib/aliases.ts`. Aliases are generated only for slugs that exist, so a redirect never points at a 404.

## 5. Working tools

52 tools work: the 48 that existed before, plus the 4 destination converters. Planned tools still return 404, are not in the sitemap and are not linked.

## 6. Indexable canonical pages

There are 83 URLs in the sitemap: 67 slug pages (52 tools, 7 presets, 8 hubs), plus the home page, category pages and policy pages.

## 7. Architecture and key files

| File | Role |
|---|---|
| `src/lib/registry.ts` | Tools, `toolHeading`, `reverseTool`, `pairTools`, `settingsFromQuery` |
| `src/lib/landing.ts` | Presets and hubs |
| `src/lib/aliases.ts`, `src/lib/routes.ts` | Alias rules, and the list of slug pages used by pages, the sitemap and `next.config.ts` |
| `src/lib/related.ts` | Related link groups |
| `src/lib/samples.ts`, `public/samples/` | Sample files |
| `src/lib/analytics.ts` | Opt-in event hook |
| `src/components/PairSwitcher.tsx` | Format selectors |
| `src/app/[slug]/page.tsx` | Tool, preset and hub pages, metadata and JSON-LD |

## 8. SEO configuration

- **Canonical:** `NEXT_PUBLIC_SITE_URL` plus the slug, with no query.
- **Titles:** tools use `<Heading>: free and private`, and hubs use "PNG converter: convert and edit PNG files".
- **robots:** indexable only when `VERCEL_ENV=production` (or when not on Vercel).
- **sitemap:** built from the same list as the pages, so they cannot drift apart.

## 9. Test results

| Test | Result |
|---|---|
| All 52 tools, end to end with sample files (convert, download, output type and size) | **PASS** 52/52 (49 in the batch run; the 3 dev tools in a separate run, after the batch script used the wrong button for editor mode) |
| No page errors during the tool run | **PASS** |
| Audio keeps 22050, 44100 and 48000 Hz | **PASS** |
| Alias redirects return 308 to the right target | **PASS** |
| New routes return 200; planned and unknown slugs return 404 | **PASS** |
| Titles, canonicals, H1 and breadcrumb JSON-LD | **PASS** |
| Pair switcher reflects the URL, carries files, supports back and reverse | **PASS** |
| Preset fills its settings (target 100 KB; 1920 × 1080 cover) | **PASS** |
| 20 KB preset result fits (a sample reached 9.15 KB) | **PASS** |
| Shared link `?resize=dimensions&width=640&height=480&fit=stretch` | **PASS** |
| Invalid shared values are ignored and defaults kept | **PASS** |
| Canonical drops the query string | **PASS** |
| Dev tools' "Try a sample" (json-formatter, csv-to-json, json-to-csv) | **PASS** |
| Search note for an unavailable tool ("pdf to word") | **PASS** |
| Hub page detects a dropped file and offers targets | **PASS** |
| No horizontal overflow at 320, 375, 768 and 1024 px | **PASS** |
| ESLint, TypeScript, production build | **PASS** |
| Real phones, Safari and Firefox | **NOT TESTED** |
| Offline use and very large files on this branch | **NOT TESTED** |
| Screen reader pass | **NOT TESTED** |
| Lighthouse or field Core Web Vitals | **NOT TESTED** |

Test scripts (in the session scratchpad, not committed): `alltools.js`, `seofeat.js`, `perf.js`.

## 10. Performance

These numbers are from a local production server on a 390 × 844 viewport, with no throttling and ad hosts blocked. They only show that nothing regressed badly; they are not field data.

| Page | LCP | CLS | Bytes (decoded) |
|---|---|---|---|
| / | 120 ms | 0.002 | 285 KB |
| /jpg-to-png | 104 ms | 0.003 | 337 KB |
| /compress-image-to-100kb | 104 ms | 0.003 | 391 KB |
| /png-converter | 104 ms | 0.002 | 568 KB |

Hubs are the heaviest page because they load the universal workspace.

## 11. Browser limitations

- **AVIF and HEIC:** decoding depends on the browser.
- **Audio:** the formats a browser can decode vary (for example, Firefox and Safari differ for AAC, Opus and FLAC in some containers).
- **Memory:** very large PDFs or audio files are limited by device memory.

These limits are unchanged by this branch.

## 12. Privacy

- Files never leave the browser.
- URLs only carry tool settings: never file names, contents or paths.
- Analytics events carry no file names and only size ranges, and send nothing unless a provider is installed.
- No referrer or search-query parsing.

## 13. Known issues and technical debt

- Hub pages ship the universal workspace, which makes them the heaviest pages.
- Presets and hubs share the generic Open Graph image.
- There is no mp3 or csv hub yet (too few tools).
- The test scripts live outside the repo; they could move into a `tests/e2e` folder.

## 14. Dependencies and costs

No new dependencies and no paid APIs. The sample files add 380 KB of static assets.

## 15. Manual configuration still needed

- Review and merge this branch.
- Submit the sitemap in Search Console.
- Choose an analytics provider, if any, and wire it to `window.converoAnalytics`.

## 16. Environment variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical origin. Set it to the final domain. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Contact address |
| `NEXT_PUBLIC_ADS`, `NEXT_PUBLIC_ADSENSE_CLIENT`, `NEXT_PUBLIC_ADSENSE_SCRIPT`, `NEXT_PUBLIC_ADSENSE_SLOT_HOME`, `NEXT_PUBLIC_ADSENSE_SLOT_TOOL` | Ads |
| `VERCEL_ENV` | Set by Vercel; it gates indexing. |

## 17. Custom domain and DNS

1. Add the domain in Vercel and create the DNS records Vercel shows (an A record or a CNAME).
2. Set `NEXT_PUBLIC_SITE_URL` to it and redeploy.
3. Redirect the `vercel.app` host to the domain so only one host is indexed.

## 18. Google Search Console

1. Add a Domain property and verify it with a DNS TXT record.
2. Submit `https://<domain>/sitemap.xml`.
3. Use URL Inspection on a tool, a preset and a hub.
4. Check the Page indexing report after a few weeks.

## 19. Analytics

Any provider that can be loaded with consent. It should define `window.converoAnalytics(name, props)`; the app already calls it with the allowlisted events. It should be privacy-friendly and cookieless, or it must go through the consent banner.

## 20. Deployment and rollback

- **Deploy:** open a pull request from `claude/seo-intent`, check the Vercel preview (it is noindexed), then merge to `main`.
- **Rollback:** revert the merge commit on `main`, or promote the previous deployment in Vercel. The redirects and new routes go with the revert.

## 21. Next priorities

1. Search Console data, then more presets only where there is real demand (for example more KB targets or passport sizes).
2. Committed e2e tests in CI.
3. Lighter hub pages.
4. mp3 and csv hubs once more tools exist.
5. Localization groundwork.
