# Deployment verification

Checked on 5 December 2026.

## Is the latest work deployed?

**No.** Production serves an older commit of `main`. Every new route returns 404 there.

| Where | Commit | How it was established |
|---|---|---|
| Local working copy | Same as the branch head (see the end of this report) | `git rev-parse HEAD` |
| GitHub, `final-launch-readiness` | Same as local | `git rev-parse origin/final-launch-readiness` after `git fetch` |
| GitHub, `main` | **5fe3288** | `git rev-parse origin/main` |
| Vercel production (https://convero-amber.vercel.app) | **5fe3288** | See the inference below |
| Vercel preview of the branch | Branch head | Vercel commit status "Deployment has completed" on the branch head |

**How the production commit was inferred.** The Vercel API isn't reachable from this environment, so the production commit was not read from Vercel directly. It was inferred from three facts:
- Vercel's last production deployment status is on `main` at 5fe3288.
- Production sends no `convero-build` tag. That tag was added after 5fe3288.
- Every route added after 5fe3288 returns 404 on production.

Once this branch is merged, `/api/version` on production shows the deployed commit directly.

**Other production checks:**
- Production sitemap: 64 URLs. The branch has 84.
- Security headers: not sent on production.
- Existing pages: all valid (status 200, one H1, unique title, self-referencing canonical, valid JSON-LD), with no broken links.
- robots.txt, ads.txt and the AdSense verification meta: correct.

## `/api/version`

A public endpoint for checking what a deployment serves. It contains only these fields:

```json
{"version":"0.2.0","commit":"abc1234","builtAt":"2026-12-05T18:41:37.007Z","availableTools":52,"presetLandingPages":8}
```

| Field | Source |
|---|---|
| `version` | `package.json` |
| `commit` | `VERCEL_GIT_COMMIT_SHA` on Vercel, otherwise `git rev-parse` |
| `builtAt` | When `next build` ran (UTC) |
| `availableTools` | Count of available tools in the registry |
| `presetLandingPages` | Count of size and dimension presets |

**Caching.** The endpoint is rendered on every request (`dynamic = "force-dynamic"`). It sends `Cache-Control`, `CDN-Cache-Control` and `Vercel-CDN-Cache-Control: no-store, max-age=0`, so neither browsers nor Vercel's CDN store it.

**Testing.** It is covered by a test in `site.spec.ts`. That test checks:
- the exact set of fields
- the `no-store` header
- the two counts against the source data
- that it agrees with `/version.json`

**Not secret.** It holds nothing secret: no environment variables, no hostnames, no full SHA.

`/version.json` stays as it is. It is the static, cacheable identifier that the footer and the meta tag agree with.

## Feature by feature

What the columns mean:
- **Local:** verified on a local production build.
- **GitHub:** pushed to the branch.
- **Deployed:** live on https://convero-amber.vercel.app.

| Requirement | Local Status | GitHub Status | Deployed Status | Test Result | Remaining Action |
|---|---|---|---|---|---|
| 52 working tools, each verified on a real file | Implemented | On branch | Partial (the tools that existed before 5fe3288 are live) | PASS in Chromium, Firefox and WebKit (Ogg in WebKit skipped: Safari has no Ogg decoder) | Merge |
| "Convert to" pages (convert-to-png, -jpg, -webp, -wav) | Implemented | On branch | Not deployed (404) | PASS, each converts a real file (`routes.spec.ts`) | Merge |
| 8 format hubs (`/png-converter` and the others) | Implemented | On branch | Not deployed (404) | PASS: H1, links and converting a dropped file | Merge |
| 6 size presets (20 KB to 1 MB) | Implemented | On branch | Not deployed (404) | PASS: output within the target and shows "Done"; an impossible target shows "Over target" | Merge |
| 2 dimension presets (1920 × 1080, 1080 × 1080) | Implemented | On branch | Not deployed (404) | PASS: exact pixel size | Merge |
| 25 alias redirects (308) | Implemented | On branch | Not deployed (404) | PASS locally; FAIL on production, as expected | Merge |
| Natural-language search and Ctrl+K | Implemented | On branch | Partial (older search is live) | PASS: "photo under 100kb" opens the 100 KB preset | Merge |
| Pair switcher, convert then compress, batch to ZIP, images to PDF | Implemented | On branch | Not deployed | PASS (`workflows.spec.ts`, 5 browser projects) | Merge |
| Action labels ("Convert 3 files to JPG") | Implemented | On branch | Not deployed | PASS | Merge |
| Shareable settings, canonical URL unchanged | Implemented | On branch | Partial (canonical correct on live pages) | PASS locally and on production | Merge |
| Sample files | Implemented | On branch | Not deployed | PASS | Merge |
| Sitemap (84 URLs), robots.txt, canonicals, JSON-LD | Implemented | On branch | Old version (64 URLs) | PASS locally; production sitemap pages valid | Merge, then resubmit the sitemap in Search Console |
| 404 for unknown, planned and unsupported routes | Implemented | On branch | Deployed | PASS locally and on production | None |
| Security headers | Implemented | On branch | Not deployed | PASS locally; FAIL on production, as expected | Merge |
| ZIP path safety and 600 MB expansion limit | Implemented | On branch | Not deployed | PASS | Merge |
| Safer engines (no-sound video, detection fallback, size limits) | Implemented | On branch | Not deployed | PASS | Merge |
| Consent link (shown only when ads load) | Implemented | On branch | Not deployed | PASS | Merge |
| "Request a tool" | Implemented | On branch | Not deployed | PASS | Merge |
| No horizontal overflow (7 widths) and axe accessibility | Implemented | On branch | Deployed (current pages) | PASS locally and on production | None |
| Build identifier (`/version.json`, `convero-build` meta tag, footer `v0.2.0 (abc1234)`) | Implemented | On branch | Not deployed (404) | PASS locally | Merge, then check `/version.json` |
| CI (lint, typecheck, unit tests, build, 4 browser jobs) | Implemented | On branch | n/a | PASS: run 47554436844 on daa8bf8, all 5 jobs green | Runs again on the pull request |
| Offline use after load | Implemented | On branch | Deployed | PASS in Chromium and Firefox; BLOCKED in WebKit (emulation limit) | Check on a real iPhone or Mac |
| Brand SVG wordmarks redrawn in Manrope 700 | Not implemented | No | No | n/a | Still to do |
| Own domain, contact email, legal identity | Not implemented (needs the owner) | No | No | n/a | See `OWNER_SETUP.md` |

## Every new route

There are 47 new routes:
- 20 new pages
- 25 aliases
- 2 build endpoints

That is every URL in the branch sitemap that is missing from the production sitemap, plus the redirects and the endpoints.

The status codes below were requested with no redirect-following:
- **Local:** a local production build (`next start`).
- **Production:** https://convero-amber.vercel.app.

All 47 match the expected status locally. All 47 return 404 on production.

What each route does is verified in a real browser by `tests/e2e/routes.spec.ts` and `site.spec.ts`.

| Route | Type | Expected | Local | Production | Expected functionality |
|---|---|---|---|---|---|
| `/compress-image-to-20kb` | Preset | 200 | 200 | 404 | Compresses an image to 20 KB or less; says "Over target" if that cannot be reached |
| `/compress-image-to-50kb` | Preset | 200 | 200 | 404 | Compresses an image to 50 KB or less; says "Over target" if that cannot be reached |
| `/compress-image-to-100kb` | Preset | 200 | 200 | 404 | Compresses an image to 100 KB or less; says "Over target" if that cannot be reached |
| `/compress-image-to-200kb` | Preset | 200 | 200 | 404 | Compresses an image to 200 KB or less; says "Over target" if that cannot be reached |
| `/compress-image-to-500kb` | Preset | 200 | 200 | 404 | Compresses an image to 500 KB or less; says "Over target" if that cannot be reached |
| `/compress-image-to-1mb` | Preset | 200 | 200 | 404 | Compresses an image to 1 MB or less; says "Over target" if that cannot be reached |
| `/resize-image-to-1920x1080` | Preset | 200 | 200 | 404 | Resizes an image to exactly 1920 × 1080 px |
| `/resize-image-to-1080x1080` | Preset | 200 | 200 | 404 | Resizes an image to exactly 1080 × 1080 px |
| `/png-converter` | Format hub | 200 | 200 | 404 | Links every PNG tool; a dropped PNG file is converted by a suitable tool |
| `/jpg-converter` | Format hub | 200 | 200 | 404 | Links every JPG tool; a dropped JPG file is converted by a suitable tool |
| `/webp-converter` | Format hub | 200 | 200 | 404 | Links every WEBP tool; a dropped WEBP file is converted by a suitable tool |
| `/svg-converter` | Format hub | 200 | 200 | 404 | Links every SVG tool; a dropped SVG file is converted by a suitable tool |
| `/gif-converter` | Format hub | 200 | 200 | 404 | Links every GIF tool; a dropped GIF file is converted by a suitable tool |
| `/pdf-converter` | Format hub | 200 | 200 | 404 | Links every PDF tool; a dropped PDF file is converted by a suitable tool |
| `/wav-converter` | Format hub | 200 | 200 | 404 | Links every WAV tool; a dropped WAV file is converted by a suitable tool |
| `/json-converter` | Format hub | 200 | 200 | 404 | Links every JSON tool; a dropped JSON file is converted by a suitable tool |
| `/convert-to-png` | Convert to | 200 | 200 | 404 | Converts any supported file to PNG |
| `/convert-to-jpg` | Convert to | 200 | 200 | 404 | Converts any supported file to JPG |
| `/convert-to-webp` | Convert to | 200 | 200 | 404 | Converts any supported file to WEBP |
| `/convert-to-wav` | Convert to | 200 | 200 | 404 | Converts any supported file to WAV |
| `/png-to-jpeg` | Alias | 308 | 308 | 404 | Permanent redirect to /png-to-jpg |
| `/jpeg-to-png` | Alias | 308 | 308 | 404 | Permanent redirect to /jpg-to-png |
| `/jpeg-to-webp` | Alias | 308 | 308 | 404 | Permanent redirect to /jpg-to-webp |
| `/webp-to-jpeg` | Alias | 308 | 308 | 404 | Permanent redirect to /webp-to-jpg |
| `/svg-to-jpeg` | Alias | 308 | 308 | 404 | Permanent redirect to /svg-to-jpg |
| `/gif-to-jpeg` | Alias | 308 | 308 | 404 | Permanent redirect to /gif-to-jpg |
| `/bmp-to-jpeg` | Alias | 308 | 308 | 404 | Permanent redirect to /bmp-to-jpg |
| `/avif-to-jpeg` | Alias | 308 | 308 | 404 | Permanent redirect to /avif-to-jpg |
| `/convert-to-jpeg` | Alias | 308 | 308 | 404 | Permanent redirect to /convert-to-jpg |
| `/pdf-to-jpeg` | Alias | 308 | 308 | 404 | Permanent redirect to /pdf-to-jpg |
| `/jpeg-converter` | Alias | 308 | 308 | 404 | Permanent redirect to /jpg-converter |
| `/pdf-to-txt` | Alias | 308 | 308 | 404 | Permanent redirect to /pdf-to-text |
| `/combine-pdf` | Alias | 308 | 308 | 404 | Permanent redirect to /merge-pdf |
| `/join-pdf` | Alias | 308 | 308 | 404 | Permanent redirect to /merge-pdf |
| `/jpg-to-pdf` | Alias | 308 | 308 | 404 | Permanent redirect to /images-to-pdf |
| `/jpeg-to-pdf` | Alias | 308 | 308 | 404 | Permanent redirect to /images-to-pdf |
| `/png-to-pdf` | Alias | 308 | 308 | 404 | Permanent redirect to /images-to-pdf |
| `/image-to-pdf` | Alias | 308 | 308 | 404 | Permanent redirect to /images-to-pdf |
| `/photo-to-pdf` | Alias | 308 | 308 | 404 | Permanent redirect to /images-to-pdf |
| `/image-compressor` | Alias | 308 | 308 | 404 | Permanent redirect to /compress-image |
| `/image-resizer` | Alias | 308 | 308 | 404 | Permanent redirect to /resize-image |
| `/json-beautifier` | Alias | 308 | 308 | 404 | Permanent redirect to /json-formatter |
| `/unzip` | Alias | 308 | 308 | 404 | Permanent redirect to /extract-zip |
| `/cut-audio` | Alias | 308 | 308 | 404 | Permanent redirect to /trim-audio |
| `/remove-exif` | Alias | 308 | 308 | 404 | Permanent redirect to /remove-image-metadata |
| `/version.json` | Build | 200 | 200 | 404 | Static build identifier: version + commit + environment |
| `/api/version` | Build | 200 | 200 | 404 | Version, short commit, build time, tool count, preset count; never cached |

## Test runs

### Local

Run on 5 December 2026 against a local production build of this branch, using `npx playwright test`:
- **Result:** 340 passed, 0 failed, 20 skipped, out of 360 tests.
- **Projects:** unit, Chromium, Firefox, WebKit, mobile Chromium and mobile WebKit.
- **Skips:**
  - 18 are HTTP checks that run once, in Chromium.
  - The other two are Ogg in WebKit (Safari has no Ogg decoder) and offline mode in WebKit (a limit of the emulator).
- **`npm run lint`, `npm run typecheck` and `npm run build`:** pass.

### Against production

Command:

```bash
BASE_URL=https://convero-amber.vercel.app npx playwright test --project=chromium tests/e2e/site.spec.ts
```

Result: 5 passed and 5 failed.
- The failures are expected, because the new work is not live yet:
  - 64-URL sitemap
  - aliases
  - build identifier
  - security headers
  - `/convert` has no inbound link
- The passes:
  - every page is valid
  - 404s
  - canonical with a query string
  - no overflow
  - axe

## CI

GitHub Actions workflow `.github/workflows/ci.yml` runs on every push and pull request.

**Run 47554436844 on daa8bf8 passed. All five jobs succeeded:**

- checks (lint, typecheck, build, unit tests)
- Chromium
- Firefox
- WebKit
- mobile

The first two runs failed for setup reasons, now fixed:
- The type check needs `next typegen` first.
- Playwright starts `next start` even for the unit tests, so the build must come before them.

## Preview

Vercel builds a preview for every commit on the branch:

- Branch alias: https://convero-git-final-launch-r-ef6861-suhailquraishi-5594s-projects.vercel.app
- The preview is behind Vercel Authentication, so you need to be logged in to Vercel to open it. It was not opened from this environment.
- Once it is open, `/version.json` on the preview shows which commit it serves.

## To publish

1. Open a pull request from `final-launch-readiness` to `main`.
2. Wait for CI and the Vercel preview to pass.
3. Merge.
4. Check that https://convero-amber.vercel.app/version.json shows `0.2.0+<commit>`, using the commit merged into `main`.
5. Run the production check:

   ```bash
   BASE_URL=https://convero-amber.vercel.app npx playwright test --project=chromium tests/e2e/site.spec.ts
   ```

   All 10 tests should pass.
6. Resubmit the sitemap in Google Search Console.
