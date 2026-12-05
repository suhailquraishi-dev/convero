# Deployment verification

Checked on 5 December 2026.

## Why production shows the old version

Production (https://convero-amber.vercel.app) serves `main` at **5fe3288**. None of the later work has been merged into `main`:
- the search-first UX
- launch readiness
- the build identifier

All of it is on the branch `final-launch-readiness`, which is 9 commits ahead of `main`.

Production checks:

| Check | Result |
|---|---|
| `/version.json` | 404 |
| `/png-to-jpeg` (alias) | 404 |
| `/compress-image-to-100kb`, `/png-converter`, `/convert-to-png` | 404 |
| Sitemap | 64 URLs. The branch has 84 |
| Security headers (`nosniff`, CSP `frame-ancestors`) | Not sent |
| Every page in the production sitemap: status 200, one H1, unique title, self-referencing canonical, valid JSON-LD | PASS |
| Broken internal links | None |
| robots.txt, ads.txt, AdSense verification meta | Correct |

## Git state

| Item | Value |
|---|---|
| Working branch | `final-launch-readiness`, pushed, no uncommitted changes |
| Production branch | `main` at 5fe3288 |
| Other remote branches | Already merged into `main` |
| Pull requests | None open |

The branch contains all the search-first work (`claude/seo-intent`, 1d140e0).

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

## Test runs

### Local

Run on a local production build:
- **Full suite:** 279 passed, 0 failed, 18 skipped.
  - 16 of the skips are HTTP checks that run once, in Chromium.
  - The other two: Ogg in WebKit, and offline in WebKit.
- **Routes suite** on 5 browser projects: 93 passed.
- **Lint and typecheck:** pass.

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
