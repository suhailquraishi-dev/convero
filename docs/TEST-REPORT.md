# Test report

Date: 4 December 2026. Browser: Chromium (Playwright), against `next dev`. Fixtures were generated for the run: a 1600 by 1000 PNG and JPG, an SVG without width or height, two text PDFs (3 and 2 pages), CSV with quotes and commas, JSON, a broken JSON, a 2 second stereo WAV, a ZIP with a folder, a TXT, and a PNG with a valid signature but corrupt data.

## Checks

| Check | Result |
| --- | --- |
| `tsc --noEmit` | Pass |
| `eslint` | Pass |
| `next build` (all 48 tool pages and 8 category pages prerendered) | Pass |
| Every sitemap URL returns 200; unknown path returns 404; `/compress` redirects | Pass |
| No console errors or page errors on `/`, `/tools`, `/tools/pdf`, `/merge-pdf`, `/png-to-jpg`, `/convert`, `/help` | Pass |
| No horizontal overflow at 320, 390, 768, 1024 and 1440 px | Pass |

## Conversions (output downloaded and verified by file signature or by parsing)

| Flow | Result |
| --- | --- |
| Universal converter, 11 mixed files at once | Detected each type; TXT marked Not supported with a ZIP hint |
| PNG to JPG | Valid JPG, 2.06 MB to 310 KB, before and after preview shown |
| JPG to PNG | Valid PNG, shown as "468% larger" (honest size reporting) |
| SVG (viewBox only) to PNG | Valid PNG rendered at 1024 px |
| PDF to JPG | 3 valid JPGs |
| CSV to JSON | Quotes, commas and escaped quotes parsed; numbers and booleans typed |
| JSON formatter | Valid formatted JSON |
| Extract ZIP | Both files, including one in a folder |
| Corrupt PNG | Failed with "could not be decoded"; other files unaffected |
| Invalid JSON | Failed with line and column of the error |
| Download all as ZIP | Valid ZIP |
| Merge PDF (3 + 2 pages) | One PDF with 5 pages |
| Split PDF | 3 single-page PDFs |
| Rotate PDF | Valid PDF |
| PDF to TXT | Text of every page with page markers |
| Images to PDF (JPG + SVG) | PDF with 2 pages |
| Compress image with 150 KB target on a noise image | Reported "target could not be reached, smallest is 518 KB" instead of pretending |
| Trim audio 0.5 s to 1.5 s, mono | WAV of exactly 88,244 bytes (1 s, 44.1 kHz, mono, 16-bit) |
| Resize image 50% | 1600 by 1000 became 800 by 500 |

## Known limitations

- Animated GIF input keeps only the first frame (the result says so).
- PDF to TXT reads the text layer only; scanned PDFs need OCR, which is not built.
- AVIF input, and audio inside MP4/MOV, depend on the browser's decoders. Unsupported cases show a specific error.
- WAV is the only audio output. MP3 and other encoders, video, office documents and fonts are marked Soon.
- Automated tests were run as a scripted Playwright session, not yet as a committed test suite. Adding Vitest unit tests for `detect.ts`, `data.ts` and page-range parsing, and a Playwright suite, is the next step.
- Not yet tested on real Safari or Firefox, or on low-memory phones.

## Image worker (added later the same day)

| Check | Result |
| --- | --- |
| A worker is created for each image job | Pass: 2 jobs created 2 workers |
| Output unchanged after the move | Pass: PNG to JPG and SVG to PNG gave byte-for-byte the same sizes as before |
| 6000 by 4000 PNG (20 MB) to JPG | Done in about 0.8 s; output 2.9 MB |
| Longest gap between frames while converting it | 50 ms with the worker, 83 ms with the worker disabled. Headless desktop Chromium already encodes off the main thread, so the gain shows most on slower phones and on target-size compression, which encodes many times |
| Fallback with `OffscreenCanvas` removed | Pass: same output from the main thread |
| Cancel during a target-size compression | Pass: status became Cancelled straight away |

## Redesign QA (branch `redesign`)

| Check | Result |
| --- | --- |
| `tsc --noEmit`, `eslint`, `next build` | Pass |
| Horizontal overflow on 12 pages at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px | None |
| axe-core (WCAG 2.0, 2.1, 2.2 A and AA, best practice) on 12 pages | 0 violations |
| axe on open states: Tools menu, search palette, file queue, format picker, results | 0 violations once animations settle; the picker's popover covering the next row's trigger is expected |
| Full conversion regression (both suites above) | Same results as before the redesign, no page errors |
| Search: "png to jpg", "jpeg webp", "shrink photo", "combine pdf", "unzip", ".mp3", "cut song", "beautify json" | The expected tool is first in every case |
| PDF thumbnails: clicking page 2 on Delete PDF pages | Page field becomes `1-2` |
| Trim waveform: start handle to 0.5 s | Start field becomes 0.5; end clamps to the real 2.0 s length |
| JSON paste, format, copy | Clipboard holds the formatted JSON |
| Compare slider on PNG to JPG | Before and after shown in place, operable by keyboard |

## Remaining items (5 December 2026)

| Check | Result |
| --- | --- |
| Merge PDF with a 3 page and a 2 page file | Rows show 3 and 2 pages with first page thumbnails; "5 pages in total" |
| Extract ZIP, select one file and download | That file alone; selecting two gives a valid ZIP |
| Crop 1600 by 1000 to 1:1, position moved by keyboard and by dragging | Keep switches to Custom position; output is 1000 by 1000 |
| JSON editor: valid input, Sort keys, invalid input | Live formatted output, sorted keys, error with line and column |
| CSV to JSON editor sample at 390 px | Valid output, no horizontal overflow |
| axe on merge, ZIP selection, crop and editor views, plus 14 pages | 0 violations |
| Overflow at 9 widths on 14 pages | None |
| Full regression | Pass. The test script now waits 0.5 s between downloads, because headless Chromium drops the 11th download when they are fired within milliseconds |

## Phase 3 (5 December 2026)

Everything below was run against the dev server on branch `redesign` with Playwright and Chromium. Nothing was tested on Safari, Firefox or real mobile devices.

| Check | Result |
| --- | --- |
| `tsc --noEmit`, `eslint`, `next build` | Pass |
| Overflow on 14 pages at 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 px | None |
| axe on 14 pages, plus Tools menu, palette, queue, picker and results states | 0 violations (states measured after animations settle) |
| Full conversion regression (both suites) and assist, editor and mobile checks | Pass, no page errors |
| Hero: cumulative layout shift over 7 s | 0.000006 |
| Hero: size | 288 by 104 at 320 px, 460 by 132 at 1024 px, 520 by 132 at 1440 px |
| Hero: reduced motion | Still frame, no animation, no pause button |
| Hero: Pause button, scrolled off screen | Paused in both cases; button label switches to Play |
| Hero: scenes | Only registry tools that are available; every pair checked by `validScenes()` |
| Search: "make image smaller" | Compress image, Resize image |
| Search: "remove location from photo", "merge pdfs", "shrink pictures", "excel to json" | Remove image metadata, Merge PDF, Compress image, CSV to JSON first |
| Search: "reduce pdf size" | No result (PDF compression is not offered, so nothing is suggested) |
| Continue: PNG to JPG result, Continue, Compress image | Lands on Compress image with the JPG ready, compresses 310 KB to 253 KB, no upload |
| Too large: 151 MB PNG in the universal converter | "Too large" badge and a plain message; other files unaffected |
| Long file name at 375 px | Middle truncation keeps "ion 3.png"; the full name is read by screen readers |
| `/tools/video` | 404, not in the sitemap |

A recording of the homepage animation is in `docs/media/hero-animation.mp4`.

Not tested: real memory exhaustion near the size limits (the limits are conservative estimates, not measured per device), touch gestures on real phones, and screen reader output beyond the accessibility tree.

## Phase 4: hero and upload (5 December 2026)

Run on the dev server with Playwright and Chromium only. No Safari, Firefox or real devices.

| Check | Result |
| --- | --- |
| `tsc --noEmit`, `eslint`, `next build` | Pass |
| Overflow on 14 pages at 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 px | None |
| axe on 14 pages and on menu, palette, queue, picker and results states | 0 violations |
| Full conversion regression (both suites), assist, editor, Continue and Too large checks | Pass, no page errors |
| Real drag and drop (DataTransfer events) on the homepage and Merge PDF | "Release to add files" while dragging; both files added on drop |
| Invalid drag (a TXT file over Merge PDF) | Amber state, "Merge PDF takes PDF files." |
| Animation timing, from screenshots every second over 40 s and a 77 s screencast | Inputs readable about 1.7 s, result held about 3.6 s, scenario every 9.6 s, smooth seam between rotations |
| Animation size | 600 by 152 at 768 px and up, 288 by 116 at 320 px |
| Layout shift over 7 s | 0.000006 |
| Reduced motion | Complete still frame, no motion, no pause button |
| Pause button, off screen, files in the workspace | Paused in each case; the animation folds away with files and returns when they are cleared |

Recordings: `docs/media/phase4/hero-animation-two-loops.mp4` (two full rotations), `hero-fold-1440.mp4`, `hero-fold-390.mp4`.

Not tested: frame rate on low-end phones, Safari's support for the individual `translate`, `rotate` and `scale` properties inside keyframes (supported since Safari 14.1, but not checked here), and touch devices.

## Hero v5: two-column hero, gate animation, uploader (5 December 2026, branch `claude/hero-v5`)

Playwright and Chromium only. Performance and network checks against `next start` (production build); the rest against `next dev`.

| Check | Result |
| --- | --- |
| `tsc --noEmit`, `eslint`, `next build` | Pass |
| Overflow on 14 pages at 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 px | None |
| axe on 14 pages and on menu, palette, queue, picker and results states | 0 violations (the dimmed caption failed contrast at first; now only the illustration dims) |
| Conversion regression: both suites (image, PDF merge and split, images to PDF, compress, trim audio, resize, CSV and JSON), assist, editor, Continue, Too large | Pass, no page errors |
| Drag and drop with real file bytes (PNG and PDF) on the homepage | "Release to add your files" while dragging; both files added; animation paused and dimmed |
| Network during png-to-webp, merge-pdf, trim-audio, csv-to-json, pdf-to-jpg, create-zip, extract-zip | Only GETs for the site's own scripts, the PDF worker, `blob:` URLs and page prefetches. No POST, no request bodies |
| The same seven tools with the connection cut after the page loaded | All seven complete (before this branch, all seven failed: engines are loaded on demand) |
| Homepage offline: add a PNG and a PDF online, cut the connection, convert | Both complete |
| Layout shift over 7 s | 0.0006 |
| Pause button, off screen, files in the workspace, reduced motion | Paused in each case; reduced motion shows one complete still frame and no pause button |
| Animation size | 288 by 196 at 320 px, 720 by 248 at 768 px, 471 by 300 at 1024 px, 561 by 300 at 1440 px |
| "Choose files" bottom edge | 548 px at 1440 by 900 and 1280 by 720 (was 577 px), 571 px at 390 by 844 |

Performance, homepage, production build, 4x CPU slowdown, median of 5 runs:

| Metric | Before (main) | After |
| --- | --- | --- |
| LCP | 204 ms | 180 ms |
| CLS | 0.000006 | 0.0006 |
| Total blocking time | 107 ms | 106 ms |
| INP (click on the uploader) | 112 ms | 112 ms |
| JavaScript transferred | 198 KB | 200 KB |

These are local lab numbers, not field data. Raw runs: `docs/media/phase5/perf-*.json`.

Media in `docs/media/phase5/`: `before-*` (live site and its animation), `after-sequence.mp4` (one full 30 s loop), `after-desktop.mp4`, `after-mobile.mp4`, `sequence-frames.png` (a frame every 0.7 s), `state-*` (uploader states at 1440 and 390 px), `P1-*`, `P2-*` and `cmp-1280.png` (the two compositions).

Not tested: Safari and Firefox, real phones and touch input (the paste hint is hidden by a `pointer: coarse` media query, not checked on a device), frame rate on low-end hardware, and clipboard paste of files copied in a file manager (browser support varies; pasted images work in Chromium).

## Frontend refinement, phase 2 (5 December 2026, branch `claude/refine-p2`)

Playwright with Chromium only.

| Check | Result |
| --- | --- |
| `tsc --noEmit`, `eslint`, `next build` | Pass |
| Overflow on 14 pages at 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 px | None (the first run found the new one-line cards and the favourite button overflowing at 320 to 430 px; both fixed) |
| axe on 14 pages and on menu, palette, queue, picker and results states | 0 violations |
| Conversion regression: both suites, assist, editor, Continue, Too large, real drag and drop | Pass, no page errors. Test scripts now open "More options" before using advanced fields |
| Network during seven conversions (production build) | Only GETs for the site's own scripts, the PDF worker, `blob:` URLs and page prefetches. No POST, no request bodies |
| Favourites | Star on a tool page sets `aria-pressed`; the tool appears under Favourites in the palette, as a filter on `/tools`, and in "Your tools" on the homepage |
| Search phrases | "make my photo smaller" gives Compress image and Resize image; "extract audio from video" gives MP4, WebM and MOV to WAV; "join pdfs" gives Merge PDF; "iphone video sound" gives MOV to WAV; "make pdf smaller" says Compress PDF is planned and not available |
| Hero | Four scenes (PNG to JPG, MP3 to WAV, PDF to PNG, CSV to JSON), 6.0 s each, 24 s loop (`docs/media/refine2/hero-sequence-frames.png`) |

Performance, homepage, production build, 4x CPU slowdown, median of 5 runs:

| Metric | Hero v5 (main before) | Phase 2, ad domains blocked | Phase 2, with the AdSense script |
| --- | --- | --- | --- |
| LCP | 180 ms | 188 ms | 196 ms |
| CLS | 0.0006 | 0.0007 | 0.0007 |
| Total blocking time | 106 ms | 113 ms | 284 ms |
| INP | 112 ms | 120 ms | 128 ms |
| JavaScript | 200 KB | 203 KB | 464 KB |

The Phase 2 changes themselves cost about 3 KB. Google's ad script adds about 260 KB and 170 ms of blocking time; how and when it loads is handled in the AdSense readiness work.
