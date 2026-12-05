# Performance report

Measured on 5 December 2026 against a local production build (`next start`, gzip on). Chromium 1243 on a Linux
cloud machine. This is **lab data, not field data**: real phones and networks will differ. Collect Core Web Vitals
from real users (Search Console, or the analytics provider) after launch.

## Page load, mobile emulation

Setup:

- 390 × 844 viewport, 4× CPU slowdown, 150 ms latency, 1.6 Mbps download.
- Median of 3 runs.
- "Ads loaded" means the AdSense script in `head` mode was allowed to load from Google.

| Page | Ads | FCP / LCP | CLS | Long-task blocking | JS (compressed) | All bytes |
|---|---|---|---|---|---|---|
| `/` | blocked | 880 ms | 0 | 172 ms | 218 KB | 305 KB |
| `/` | loaded | 872 ms | 0 | 314 ms | 509 KB | 625 KB |
| `/jpg-to-png` | blocked | 828 ms | 0 | 180 ms | 282 KB | 361 KB |
| `/jpg-to-png` | loaded | 828 ms | 0 | 367 ms | 572 KB | 680 KB |
| `/compress-image-to-100kb` | blocked | 864 ms | 0 | 173 ms | 282 KB | 369 KB |
| `/compress-image-to-100kb` | loaded | 920 ms | 0 | 369 ms | 579 KB | 695 KB |
| `/png-converter` | blocked | 864 ms | 0 | 246 ms | 218 KB | 352 KB |
| `/merge-pdf` | blocked | 840 ms | 0 | 246 ms | 448 KB | 530 KB |
| `/merge-pdf` | loaded | 904 ms | 0 | 424 ms | 737 KB | 848 KB |
| `/privacy` | blocked | 836 ms | 0 | 150 ms | 206 KB | 272 KB |
| `/privacy` | loaded | 888 ms | 0 | 348 ms | 496 KB | 591 KB |

Findings:

- **Load and layout stability are good everywhere.** LCP is under 1 s with this throttling, and CLS is 0.
- **The ad script is the biggest cost:** about 290 KB more JS and about 150 to 190 ms more main-thread blocking on every page, including policy pages, in `head` mode. That hurts responsiveness (INP) on slower phones.
  - Recommendation: switch to `NEXT_PUBLIC_ADSENSE_SCRIPT=auto` after approval, which loads it lazily and only on pages with an ad unit.
- **PDF tool pages preload pdf-lib and pdf.js when the browser is idle** (+166 KB), so the tool keeps working if the connection drops. This is intentional, and it happens after load.

## Bundles

| Item | Size (raw / gzip) | Loaded |
|---|---|---|
| All client JS chunks | 2.0 MB raw in total | Split per route and engine |
| pdf.js chunk | 436 KB / 130 KB | Only on PDF tools, lazily |
| pdf.js worker (`public/pdf.worker.min.mjs`) | 1.24 MB raw | Only when a PDF is rendered |
| Largest shared chunk | 394 KB / 163 KB | Framework |
| Sample files | 380 KB in total | Only when "Try with a sample file" is pressed |

Engines (image, PDF, pdf.js, ZIP, audio, data) are dynamic imports in `src/lib/engines/index.ts`. The homepage
doesn't download them until a file needs them. No animation or UI library was added.

## Conversion speed and memory

These are inputs made for this test. "cpu4x" is the same machine with a 4× CPU slowdown, a rough stand-in for a
mid-range phone. The heap is the page's JavaScript heap only. Image decoding happens in a worker, and canvas memory is
native, so neither is counted; treat these as lower bounds.

| Job | Input | Desktop | cpu4x | Peak JS heap |
|---|---|---|---|---|
| JPG to PNG | 24 MP photo (6000 × 4000) | 0.83 s | 0.96 s | 6 MB |
| Compress image | 24 MP photo | 0.83 s | 0.93 s | 7 MB |
| Resize to 1920 × 1080 | 24 MP photo | 0.34 s | 0.51 s | 6 MB |
| Merge PDF | 2 × 102 pages | 0.17 s | 0.61 s | 11 MB |
| PDF to JPG | 20 pages at 150 dpi | 4.5 s | 33.8 s | 13 MB |
| MP3 to WAV | 5 min stereo, 7 MB | 1.9 s | 2.9 s | 19 MB |

Findings:

- Image work stays off the main thread (Web Worker), so the page stays usable while it runs.
- PDF rendering is the slowest path on weak CPUs, about 1.7 s per page at 150 dpi with a 4× slowdown. It shows real per-page progress and can be cancelled. Suggest 100 dpi as the default on phones in a later round.

## Not measured

- Real devices: an iPhone (Safari) and a mid-range Android phone.
- INP in the field.
- Memory peaks for 80 MB images and 300 MB audio files, near the advertised limits.
- Firefox and WebKit performance. Only Chromium has the CDP metrics used here.
