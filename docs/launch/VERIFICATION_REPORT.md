# Launch verification report

Date: 6 December 2026. Scope: the 12 launch priorities. Code is on five stacked branches (one pull request each), not yet merged; production still runs `main` at `e014ca6`. "Verified locally" means a production build served with the site on `localhost:3100` and the converter on `127.0.0.1:3100` (two origins, as in production with `convero.online` and `app.convero.online`), and the same build that CI tests.

| Branch | Contents |
|---|---|
| `isolate-converter-origin` | Priorities 4, 5, plus two fixes found in WebKit testing (below) |
| `analytics-attribution` | Priorities 1, 2, 3 |
| `robustness` | Priority 7 |
| `seo-share` | Priorities 8, 9 |
| `launch-docs` | Priorities 6, 10, 11, 12, the owner checklist and this report |

Test totals on the final local build: unit plus Chromium 154 passed, 0 failed; Firefox, mobile Chromium (Pixel 7) and mobile WebKit (iPhone 15) all passed; desktop WebKit 14 failed, all of which fail the same way on `main` on this Mac (details at the end). CI runs every project on Linux for each pull request, building site and converter on one origin (the workflow change for two origins needs a token scope this Mac does not have: `ci-two-origins.patch`, owner checklist section 2). A one-origin local build was also run: unit plus Chromium 153 passed after a test fix.

## 1. Separate production, preview and internal analytics: Resolved in code

- Counting happens only when all hold: production build (`VERCEL_ENV=production`), host exactly `convero.online`, browser not marked internal, not an automated browser (`countingAllowed`, `src/lib/attribution.ts`).
- Previews and the `vercel.app` address send nothing even though the GoatCounter variables are set for Preview.
- `/internal` (noindex) lets you exclude each of your browsers.
- Evidence: `tests/unit/attribution.spec.ts` (counting rules), `tests/e2e/measurement.spec.ts` ("a local build sends no statistics or ad measurement at all"; "/internal marks this browser as internal and is not indexed").
- Owner step: mark your browsers at `/internal` after merge.

## 2. Privacy-conscious attribution and per-visit funnels: Resolved in code

- Channel worked out once per visit from campaign tags, ad click id presence and referring host; kept in memory only (no cookie, no storage, no identifier).
- Funnel `landed > file-added > converted > downloaded` counted once per visit and only in order, sent as `funnel/<channel>/<n>-<stage>`.
- Nothing about files is sent: event fields are allowlisted slugs, small numbers and size ranges (`safeProps`).
- Evidence: unit tests for channels, funnel order and once-per-visit; `isolation.spec.ts` checks the page never receives the file name `private-holiday-2026.png` in any message from the converter.
- How to read it: `docs/growth/MEASUREMENT.md`.

## 3. Google Ads conversion tracking with consent: Resolved in code, off until you set two IDs

- Primary conversion: one per visit, when a download starts after a completed conversion in the same visit. No file, name, format or tool is sent.
- Consent Mode v2 defaults: denied in the EEA, UK and Switzerland until Google's consent message updates them; `ads_data_redaction` on; no remarketing (`allow_ad_personalization_signals: false`).
- The Google tag loads only on site pages in production on the canonical host, never in the converter, never for internal browsers.
- Evidence: unit test of the region list; e2e "no ad measurement in a local build".
- Not verifiable until you create the conversion action and set `NEXT_PUBLIC_GOOGLE_ADS_ID` and `NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL`; then Tag Assistant check (`OWNER_ACTIONS.md`, section 5).

## 4. Isolation of file processing from ads and measurement: Resolved, verified locally

- The converter runs on its own origin in an iframe. Ads, statistics and the Google tag run only on the page; the converter cannot load them (its CSP allows only its own origin) and the page cannot read the converter (cross-origin).
- Files passed between tools stay in the converter origin's IndexedDB for at most 2 minutes.
- Evidence (local build, curl):
  - `/embed/jpg-to-png` on the converter origin: `default-src 'self'; ... connect-src 'self' blob: data:; frame-src 'none'; form-action 'none'; ... frame-ancestors 'self' http://localhost:3100`, `X-Robots-Tag: noindex, nofollow`.
  - The site never serves the converter: `localhost:3100/embed/jpg-to-png` returns 307 to the converter origin; the converter origin serves nothing else: `127.0.0.1:3100/jpg-to-png` returns 307 to the site.
  - `isolation.spec.ts`: strict policy, no third-party host in it, no ad or analytics script in the converter HTML, page cannot read the frame, no file names in messages.
- Production: `app.convero.online` resolves and serves a valid certificate; `NEXT_PUBLIC_APP_ORIGIN` is set for Production. Cross-origin behaviour in production can only be checked after merge.

## 5. CSP strengthened without breaking engines: Resolved, verified locally

- Converter: the strict policy above, including `'wasm-unsafe-eval'` for the engines and `worker-src 'self' blob:`.
- Site pages: `frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; upgrade-insecure-requests`. A full script allowlist on site pages was not added: AdSense and Google's consent message load scripts from many Google hosts, and a wrong list would break ads silently. Files never reach these pages, so the risk this leaves is small.
- Evidence: every conversion test (images, PDF, audio, ZIP, JSON) passes inside the strict converter policy.

## 6. Real-device testing: Prepared, not yet done

- Plan with 21 cases on 6 device and browser combinations: `REAL_DEVICE_TEST_PLAN.md`. Needs your phones; emulated Pixel 7 and iPhone 15 runs are part of the automated suite.

## 7. Low memory, error boundaries, recovery: Resolved, verified locally

- Warning before converting a large file on devices reporting 2 GB of memory or less; smaller previews there; one job at a time. Devices that report nothing are never treated as low.
- Error screens for site pages (`src/app/error.tsx`), the converter frame (`src/app/embed/error.tsx`) and the root layout (`src/app/global-error.tsx`), each reported to monitoring.
- The page offers "Reload converter" when the converter does not load in 15 s or stops answering a heartbeat for 30 s.
- Evidence: `tests/unit/device.spec.ts` (3 tests); `tests/e2e/recovery.spec.ts` (blocked converter shows the notice and recovers; a healthy converter never shows it after 60 s).

## 8. Technical SEO and sitemap: Resolved in code; Google re-read pending

- Fixed: addresses with capitals (`/JPG-to-PNG`) now 308 to the lowercase page instead of 404, keeping the query (`src/proxy.ts`, runs only for such paths). Evidence: `localhost:3100/JPG-to-PNG` returns 308 to `/jpg-to-png`; `site.spec.ts` test.
- Sitemap: 93 URLs; none under `/embed` or `/internal`; all lowercase; every URL 200, self-canonical, indexable (existing e2e test, passing).
- The converter pages are `noindex` on both header and meta; tool text stays on the indexed page.
- Open, not blockers: Google's re-read of the sitemap (check in Search Console in about two weeks); about 219 KiB of compressed script on a tool page (unchanged by this work); the optional `aggregateRating` warning (intentional).

## 9. Sharing: Resolved, verified locally

- A "Share" button beside the favourite toggle on tool pages. Touch devices get the system share sheet; others copy the clean page address. No settings, file names or tracking tags in the link. Counted as `tool_shared` with the tool slug only, and listed on the privacy page automatically.
- Evidence: `tests/e2e/share.spec.ts` (copied address has no query; share sheet receives the page address).

## 10. First 20 directories and backlinks: Prepared

- `FIRST_20_DIRECTORIES_AND_BACKLINKS.md`, from the 111-row research file. Nothing submitted.

## 11. Google Search campaign: Prepared, nothing created

- `GOOGLE_SEARCH_CAMPAIGN.md`: two campaigns (India; US, UK, Canada, Australia), 7 ad groups with landing pages that exist, Bing search volumes, ad text, negative keywords, stop rules, budget with GST. No account, campaign or payment was created.

## 12. Pricing and operating costs: Prepared

- `OPERATING_COSTS.md`, prices read from providers on 6 December 2026. Main finding: Vercel Hobby is for non-commercial use, so plan on Pro at $20 a month before ads earn or campaigns start.

## Bugs found and fixed during verification

- **Files lost when switching format in Safari private browsing.** WebKit in private mode (and in Playwright) refuses File and Blob values in IndexedDB, so files carried to another tool disappeared when the converter frame reloaded. The handoff now stores the bytes with name and type when that happens. Found by the WebKit "format switcher keeps the files" test; it passes now.
- **Converter frame never loaded in WebKit on a local http build.** `upgrade-insecure-requests` on the page made Safari upgrade the `http://127.0.0.1` frame to https (Chrome exempts loopback). The directive is now sent only when the site itself is https, so production keeps it.

## Owner actions

`OWNER_ACTIONS.md`: account security (Vercel two-factor was off), merges, commercial hosting, operator identity (the site does not yet say who runs it), Google Ads account and billing, consent check, `/internal`, real devices, submissions.

## Cross-browser

Final local run (macOS, Playwright WebKit 26.6, Firefox 155): Firefox, WebKit, mobile Chromium and mobile WebKit together, 217 passed, 30 skipped (by design: HTTP checks run once, Ogg in Safari), 15 failed, all desktop WebKit.

- 14 of the 15 also fail on `main` (`e014ca6`) in the same local WebKit: WebP output (this WebKit build cannot encode WebP), compress-image, remove-image-metadata, mov-to-wav and the workflows built on them. Checked by building `main` separately and running the same tests. They are not caused by this work. CI on Linux is the reference.
- 1 (request a tool from search) was flaky: passed 3 of 3 on rerun.
- WebKit testing found two real bugs, both fixed (see "Bugs found and fixed").
