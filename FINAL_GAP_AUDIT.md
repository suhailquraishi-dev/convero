# Final gap audit

Branch `final-launch-readiness`, built on `claude/seo-intent`. Neither is merged to `main`, so the
live site (`main`) does not have this work yet. Date: 5 December 2026.

Status words:

- **Implemented and tested:** built, and a test passes.
- **Implemented, untested:** built, but no test covers it.
- **Partial:** part of the requirement is built.
- **Missing:** not built.
- **Blocked:** needs something outside the code, such as an account, a domain, a decision or a device.
- **Deferred:** left out on purpose, with the reason given.

Test evidence is in `CONVERSION_TEST_REPORT.md`.

## Tools reviewed

There are 52 working tools: the 48 described in earlier reports, plus 4 "convert to" tools (PNG, JPG, WebP, WAV).
Each was run in Chromium, Firefox and WebKit with a real file. The output was checked for its real type and,
depending on the tool, its pixel size, page count, sample rate, archive entries or parsed content.

- **Result:** 155 of 156 runs pass. The one skip is Ogg to WAV in WebKit (Safari can't decode Ogg Vorbis); the page already says this.
- **Planned tools:** 27 in `PLANNED_TOOLS` (HEIC, AVIF encoding, TIFF, PDF to Word, video, office formats, fonts and others). They have no page, return 404, are not in the sitemap and appear in search only as "not available yet".

## Gap matrix

### 1. Audit

| Requirement | Status | Notes |
|---|---|---|
| Repository, docs, registry, routing, deployment reviewed | Implemented and tested | This file |
| Every tool reviewed individually | Implemented and tested | 52 per-tool tests |
| Compared with the Search-First UX document and readiness plan | Implemented and tested | The rows below |

### 2. Search-first UX

| Requirement | Status | Notes |
|---|---|---|
| Landing pages open a preconfigured workspace | Implemented and tested | Presets fill their settings; tests check 20 KB, 100 KB and 1080 × 1080 |
| Input, output and operation clear before file selection | Implemented and tested | H1 such as "JPG to PNG Converter", From and To selectors, and the preset note ("The target is 20 KB.") |
| Input and output selectors | Implemented and tested | `PairSwitcher` |
| Reverse conversion | Implemented and tested | |
| URL updates when formats change | Implemented and tested | |
| JPG and JPEG aliases (308) | Implemented and tested | 25 aliases; each one is checked |
| Searchable action phrases | Implemented and tested | All 7 example queries from the brief |
| Output-first hubs | Implemented and tested | 4 "convert to" pages |
| Input-first hubs | Implemented and tested | 8 format hubs (`/png-converter` and others) |
| Target-size presets | Implemented and tested | 20 KB, 50 KB, 100 KB, 200 KB, 500 KB and 1 MB |
| Exact-dimension presets | Implemented and tested | 1920 × 1080 and 1080 × 1080 |
| Explicit batch conversion | Implemented and tested | "Convert 3 files to JPG", then download all as a ZIP |
| Shareable non-sensitive settings | Implemented and tested | Validated against each tool, and the canonical drops the query |
| Sample files | Implemented and tested | |
| Context-aware related tools | Implemented, untested | Generated from the registry; there is no dedicated assertion |
| Guides connected to converters | Partial | Each tool page has a how-to, FAQ and limitations; there are no standalone guide articles |
| No indexable pages for unsupported combinations or parameters | Implemented and tested | Unknown slugs and unlisted sizes return 404 |

### 3. Presets

| Requirement | Status | Notes |
|---|---|---|
| 50 KB, 100 KB, 200 KB, 500 KB and 1 MB, 1920 × 1080, 1080 × 1080 | Implemented and tested | The 1 MB preset is new; 20 KB was kept |
| Image to PNG, JPG and WebP | Implemented and tested | `/convert-to-png`, `/convert-to-jpg`, `/convert-to-webp` |
| Values visible and editable before conversion | Implemented and tested | Stated on the page before a file is chosen; the field is editable once a file is added |
| Output bytes and dimensions validated | Implemented and tested | The 20 KB preset output is measured at 20 KB or less; 1080 × 1080 is measured |
| A missed target is never shown as a success | Implemented and tested | **Fixed:** the badge now reads "Over target" in the warning colour, with a note giving the real size |
| No silent dimension or transparency changes | Implemented and tested | Images are never resized unless asked; JPG output fills transparency with a stated background |

### 4. Conversion journey

| Requirement | Status | Notes |
|---|---|---|
| Empty, drag-over, detection, unsupported and wrong-format states | Implemented and tested | Wrong-format and mislabelled-file tests |
| Output configuration and advanced settings | Implemented, untested | Existing |
| Batch queue | Implemented and tested | |
| Processing with real progress, or honest indeterminate progress | Implemented, untested | Existing |
| Cancellation | Implemented and tested | |
| Success, partial batch failure and failure | Implemented and tested | |
| Download, and download again | Implemented and tested | |
| Reset ("Clear all") | Implemented, untested | Existing |
| Leaving unfinished work | Implemented and tested | **Fixed:** in-app links now ask first (before, only closing the tab did) |
| Operation-specific button labels | Implemented and tested | **Fixed:** for example "Compress 2 images", "Extract audio to WAV", "Convert PDF to JPG images" |
| Keyboard, focus and error messages | Implemented and tested | Ctrl+K search and Enter, a focusable picker, axe checks |

### 5. Connected workflows

| Requirement | Status | Notes |
|---|---|---|
| Next actions after conversion, in memory | Implemented and tested | Convert, then compress, without uploading again; the URL stays clean |
| Images to PDF, files to ZIP | Implemented and tested | |
| No files, names or blob URLs in URLs or analytics | Implemented and tested | The handoff uses a random in-memory id; analytics fields are allowlisted |
| Reloads and new tabs | Implemented, untested | A reload clears the in-memory handoff (by design), and the target page opens empty |

### 6. Output experience

| Requirement | Status | Notes |
|---|---|---|
| Preview, sizes, reduction, format | Implemented and tested | Existing |
| Output dimensions | Implemented, untested | **New:** read from the output file |
| Copy to clipboard | Implemented, untested | **New:** PNG and text results; hidden where the browser can't do it |
| Rename output | Deferred | It would add a secondary action next to Download; files can be renamed when saving |
| Individual and batch download, download again, continue, convert another | Implemented and tested | |
| Visual comparison for compress and resize | Implemented, untested | Existing before and after slider |

### 7. Discovery

| Requirement | Status | Notes |
|---|---|---|
| The 7 example queries | Implemented and tested | Unit test |
| Presets ranked first | Implemented and tested | "Photo under 100KB" opens the 100 KB preset; other sizes open the tool with that setting |
| Keyboard and mobile | Implemented and tested | |
| Planned tools out of primary discovery | Implemented and tested | |
| Request a tool, no upload | Implemented and tested | **New:** mailto when a contact email is set, otherwise a GitHub issue form; the search text never goes to the public tracker |

### 8. New tools

| Requirement | Status | Notes |
|---|---|---|
| Candidate tools researched and prioritised | Partial | Feasibility, licence and size are below. Keyword demand is **blocked**: no reliable search-volume data was available here |
| Implemented | Deferred | Reliability came first. None are advertised or indexed |

| Candidate | Feasibility in browser | Library and licence (to verify) | Weight | Suggested priority |
|---|---|---|---|---|
| ICO generation | Easy: PNG frames in an ICO container | None needed | about 2 KB | 1 |
| Image to Base64, Base64 encode and decode | Easy | None | under 1 KB | 1 |
| PDF page reordering | Easy | pdf-lib (MIT, already used) | none extra | 1 |
| PDF watermark (text) | Easy | pdf-lib | none extra | 2 |
| JSON validation | Mostly there in the formatter | None | none | 2 |
| XML formatting | Easy | DOMParser | none | 2 |
| TIFF to JPG and PNG | Medium | UTIF.js (MIT) | about 30 KB | 2 |
| WAV and M4A to MP3 | Medium | lamejs (LGPL) | about 150 KB, loaded on demand | 2 |
| HEIC to JPG and PNG | Medium. Safari decodes it natively; others need a wasm decoder | libheif (LGPL); HEVC patent position should be checked | 1 to 2 MB wasm | 3 (high demand, heavy) |
| AVIF encoding | Medium | jSquash AVIF (Apache 2.0) | about 1 MB wasm | 3 |
| Font conversion (WOFF2) | Medium | woff2 wasm (MIT) | about 300 KB | 4 |
| PDF compression | Hard to do well without uploads; the good engines are AGPL (Ghostscript) or large | | | Deferred |
| Video and office conversion | Expensive engines, large memory | | | Deferred |

### 9. Memory and security

See `SECURITY_REVIEW.md`.

| Requirement | Status | Notes |
|---|---|---|
| Device-aware concurrency | Implemented, untested | **New:** 1 job on devices with 4 or fewer cores or 2 GB or less of memory, otherwise 2 |
| Aggregate batch limit | Implemented, untested | **New:** 2 GB in total and 100 files |
| Decoded pixel limit | Implemented and tested | 100 MP, and 16,384 px per side |
| PDF page limit | Implemented, untested | 500 rendered pages per run; 300 thumbnails |
| Audio duration and memory limits | Implemented, untested | Size limit per tool, plus a check on decoded length |
| Archive expansion limits and safe paths | Implemented and tested | **New:** 1 GB in total and 512 MB per entry; `..`, absolute paths and drive letters are removed |
| Malformed files | Implemented and tested | |
| Worker timeout and cancellation | Partial | **New:** a 90 s no-progress timeout for the image worker. Cancellation terminates it (tested). PDF and audio run on the main thread and are cancelled between steps |
| Blob URL and buffer cleanup | Implemented, untested | Revoked on reset, on unmount and when results are replaced |
| Error boundaries and recovery after a worker failure | Partial | A failed worker falls back to the main thread. There is no React error boundary around the workspace; the Next.js error page catches crashes |
| SVG and preview security | Implemented, untested (by review) | SVG is only rendered through `<img>`, where scripts do not run |
| Third-party script isolation | Blocked | Ads run in the same page as conversions. Isolating them needs a separate origin for the workspace; see `SECURITY_REVIEW.md` |
| No silent upload | Implemented and tested | Tests record no POST requests and no request bodies during conversions |

### 10. Technical SEO

See `SEO_VERIFICATION.md`.

| Requirement | Status | Notes |
|---|---|---|
| Verified in a local production build | Implemented and tested | All 83 sitemap URLs |
| Verified on the live site | Partial | The live site is `main`, without this branch. robots.txt, the sitemap (64 URLs), canonicals, ads.txt and 404s were checked there |
| Every page reachable through HTML links | Implemented and tested | **Fixed:** presets and `/convert` had no inbound links |
| Search Console instructions | Implemented, untested | `OWNER_SETUP.md` |
| Custom domain | Blocked | It needs to be bought and set up |

### 11. Analytics

| Requirement | Status | Notes |
|---|---|---|
| Events defined | Implemented, untested | 12 events, with download initiated (not completed) |
| Nothing sensitive collected | Implemented and tested | Allowlisted fields; file names and search words are never accepted |
| Privacy text updated before tracking | Implemented, untested | The privacy page switches its text on the same setting that enables sending |
| Consent handling | Partial | A provider must be cookieless, or be loaded only after consent |
| Failures never block conversions | Implemented, untested | `track` swallows errors |
| A provider configured | Blocked | It is the owner's choice |

### 12. AdSense and trust

| Requirement | Status | Notes |
|---|---|---|
| Publisher meta, ads.txt and production-only script | Implemented and tested | Checked on the live site |
| Kill switch | Implemented and tested | `NEXT_PUBLIC_ADSENSE_SCRIPT=0` was built and checked: no script, no units, no consent link |
| Route allowlist and placements | Implemented, untested | Existing (`src/lib/ads.ts`) |
| Layout shift | Implemented and tested | CLS 0 to 0.003 in local runs |
| Manage or withdraw consent | Implemented and tested | **New:** a footer link reopens Google's consent message, falling back to the cookie policy |
| Consent message published in AdSense | Blocked | Done in the AdSense dashboard |
| Contact and privacy email | Blocked | **New:** `NEXT_PUBLIC_PRIVACY_EMAIL` exists; the owner must supply real addresses |

### 13. Testing and CI

| Requirement | Status | Notes |
|---|---|---|
| Framework and commands | Implemented and tested | Playwright Test; `npm test`, `npm run test:e2e`, `npm run test:all` |
| Chromium, Firefox and WebKit | Implemented and tested | 275 passed, 16 skipped, 0 failed |
| Widths 320 to 1920 | Implemented and tested | |
| CI | Implemented, untested | The workflow is added; it has not run on GitHub yet |
| Failed builds cannot deploy | Blocked | Needs branch protection on GitHub (see `OWNER_SETUP.md`) |
| Real iOS and Android devices | Blocked | Needs devices |

### 14. Performance

| Requirement | Status | Notes |
|---|---|---|
| Measured | Implemented and tested | See `PERFORMANCE_REPORT.md` |
| Heavy engines lazy-loaded | Implemented and tested | |

### 15. Handover

| Requirement | Status | Notes |
|---|---|---|
| The seven documents | Implemented and tested | This set |
