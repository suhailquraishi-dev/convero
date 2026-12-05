# Conversion test report

Run on 5 December 2026, branch `final-launch-readiness`, against a local production build
(`npm run build`, then `next start`). Ad hosts were blocked in every browser test.

**Overall result: 275 passed, 0 failed, 16 skipped**, plus an EXIF stripping test added afterwards (3 passed, one per browser): 278 passed in total.

Browsers: Chromium (Playwright 1.63, build 1243), Firefox 155 and WebKit 26.6, all on Linux. Mobile runs are
emulation (Pixel 7, iPhone 15), not real devices.

## How to run

```bash
npm run build
```

```bash
npm test
```

```bash
npm run test:e2e
```

- `npm test` runs the unit tests, with no browser and no server.
- `npm run test:e2e` runs the browser tests and starts `next start` itself.
- `npm run test:all` runs everything.
- CI (`.github/workflows/ci.yml`) runs lint, type check, unit tests and the build, then each browser in parallel. It has not run on GitHub yet.

## Suites

| Suite | File | What it proves |
|---|---|---|
| Unit | `tests/unit/logic.spec.ts` | Registry integrity, aliases, presets, shared-setting validation, run labels, search phrases, archive name safety, audio header parsing |
| Conversions | `tests/e2e/conversions.spec.ts` | Each of the 52 tools runs on a real file. The downloaded output is checked for its real type and properties |
| Edge cases | `tests/e2e/edge-cases.spec.ts` | Corrupt, mislabelled, password-protected, transparent, animated and oversized inputs; size targets; mixed batches; cancelling; archives; offline; privacy; keyboard |
| Workflows | `tests/e2e/workflows.spec.ts` | Labels, convert then compress in memory, format switching, images to PDF, batch to ZIP, samples, leave guard, consent link, request a tool |
| Site | `tests/e2e/site.spec.ts` | Sitemap pages, metadata, canonicals, JSON-LD, redirects, 404s, broken links, crawlability, headers, 7 widths, axe accessibility |
| Mobile | `tests/e2e/mobile.spec.ts` | Convert on a phone, tap target size, search from the phone layout |

## Results by browser

| Project | Passed | Skipped | Failed |
|---|---|---|---|
| unit | 9 | 0 | 0 |
| chromium | 92 | 0 | 0 |
| firefox | 85 | 7 | 0 |
| webkit | 83 | 9 | 0 |
| mobile-chromium | 3 | 0 | 0 |
| mobile-webkit | 3 | 0 | 0 |

Skips:

- 14 are HTTP-only site checks, which run once, in Chromium.
- **Ogg to WAV in WebKit:** Safari cannot decode Ogg Vorbis. The tool page already says the browser must support the codec.
- **Offline in WebKit:** marked `fixme`, BLOCKED. Playwright's WebKit offline mode also blocks reading local files ("WebKit encountered an internal error"), which real Safari is not known to do. This needs a check on a real iPhone or Mac. The same test passes in Chromium and Firefox.

## Per-tool output checks (all PASS in Chromium, Firefox and WebKit, except Ogg in WebKit)

| Tools | Input | Checked |
|---|---|---|
| 19 image pairs (PNG, JPG, WebP, SVG, GIF, BMP, AVIF and ICO, each to PNG, JPG or WebP) | Sample of that format | Output magic bytes match the target. Pixel size equals the input (SVG is rasterised at 1024 px or more by design) |
| convert-to-png, convert-to-jpg, convert-to-webp | PNG 400 × 300 | Type and size |
| compress-image | PNG 400 × 300 | WebP output, smaller than the input, same size |
| resize-image | PNG 400 × 300 | 200 × 150 (default 50%) |
| crop-image | PNG 400 × 300 | 300 × 300 (default 1:1) |
| rotate-image | PNG 400 × 300 | 300 × 400 |
| flip-image | PNG | Same size |
| remove-image-metadata | JPG | JPG with no Exif segment |
| merge-pdf | 3-page and 2-page PDFs | 5 pages |
| split-pdf | 3-page PDF | First output is 1 page, named page-1 |
| extract-pdf-pages, delete-pdf-pages | 3-page PDF | 1 page, and 2 pages |
| rotate-pdf | PDF | Every page rotated 90° |
| images-to-pdf | 2 images | 2 pages |
| pdf-to-jpg, pdf-to-png | PDF | Image wider than 500 px (150 dpi) |
| pdf-to-text | PDF | Text extracted |
| mp3, ogg, flac, m4a, aac, mp4, webm, mov to WAV, and convert-to-wav | Sample | WAV, original sample rate kept (44.1 kHz, 22.05 kHz or 48 kHz), length 2 s ±0.1 s |
| trim-audio | MP3 | WAV at 44.1 kHz |
| json-formatter, csv-to-json, json-to-csv | Samples | JSON parses and is indented; quoted CSV fields kept ("New York, NY"); CSV header |
| create-zip, extract-zip | 2 files; sample archive | Entry names; extracted file |

Every conversion test also checks that there were no page errors and no POST requests.

## Edge cases (Chromium, Firefox and WebKit unless noted)

| Case | Result |
|---|---|
| Corrupt PNG | PASS: "could not be decoded", Failed badge |
| JPEG named `.png` | PASS: detected by its content, converted, 800 × 500 |
| MP3 dropped on PNG to JPG | PASS: marked Not supported |
| Password-protected PDF | PASS: "password protected" message |
| Corrupt PDF | PASS: Failed, no page error |
| Transparent PNG to JPG | PASS: corner pixel is white (above 240) |
| Animated GIF | PASS: first frame, with a note saying so |
| 20 KB preset | PASS: output 20 KB or less, "Target of 20 KB reached", Done |
| Impossible target (5 KB as PNG) | PASS: "Over target" badge with the real size. **This was the bug found:** it used to show "Done" |
| 16,000 × 16,000 resize | PASS: refused with a message |
| Mixed batch with one corrupt file | PASS: 1 Failed, 2 downloads, label "Convert 3 files to JPG" |
| Repeated conversion | PASS: identical output size |
| Cancelling a 300 dpi PDF render | PASS: Cancelled, no output |
| ZIP with `../`, absolute paths and drive letters | PASS: no `..` in the names |
| ZIP expanding to 600 MB | PASS: refused ("too much to unpack safely") |
| Corrupt ZIP, corrupt MP3 | PASS: messages |
| MP4 and WebM with no sound track | PASS: "no sound track". **This was the bug found:** WebKit hung on "Converting" forever |
| Truncated MP3 | PASS: converts the part that is there |
| Offline after load | PASS in Chromium and Firefox; WebKit BLOCKED (see above) |
| Files never leave the browser | PASS: no request bodies, no POSTs, no hosts other than the site (ads blocked) |
| Invalid URL parameters | PASS: ignored; defaults kept; canonical unchanged |
| Keyboard: Ctrl+K, type, Enter | PASS: "photo under 100kb" opens the 100 KB preset |
| JPEG with an EXIF block, through Remove metadata | PASS: the output has no Exif segment |

## Bugs found by these tests and fixed

1. A missed size target showed a green "Done".
2. A video with no sound hung forever in WebKit.
3. The per-file retry button still said "Convert".
4. The preset note repeated the size ("20 KB (20 KB)").
5. Switching format while a file was still being checked dropped that file.
6. Preset pages and `/convert` had no inbound links.
7. When file detection failed, the file was rejected instead of falling back to its extension.

## Not tested

- Real iOS Safari and Android Chrome devices; see `LAUNCH_CHECKLIST.md`.
- Files near each tool's size limit (80 to 300 MB), and low-memory phones.
- Screen readers, beyond the axe checks.
- The CI workflow on GitHub.
