# Original research plan

## Completed (6 December 2026)

| Study | Page | Data | Method |
|---|---|---|---|
| 1. Same image in PNG, JPG and WebP | `/guides/image-format-size-benchmark` | `research/image-benchmark-2026-12-06.json` (study1) | `scripts/benchmarks/image-benchmark.js` |
| 2. Quality setting against size and fidelity | `/guides/image-format-size-benchmark` | study2 | same |
| 3. Target-size compression: reached or not, quality used, time | `/guides/compress-image-to-file-size` | study3 | same, replicating `src/lib/engines/image-core.ts` |

Test environment: Chromium 156, 10-core Mac, canvas encoder. Test images are generated from fixed seeds (photo stand-in with grain, flat graphic, screenshot with text), 1920 × 1080 and 4000 × 3000. Fidelity is PSNR against the original pixels.

Unit test `research numbers match the recorded benchmark run` fails if any figure in a guide drifts from the JSON.

Known limitations, stated on the pages: one browser, synthetic images, PSNR is a rough proxy for what people see.

## Next studies (in order)

| Study | Why | Method | Effort |
|---|---|---|---|
| 4. Cross-browser encoders | Firefox and Safari encoders differ from Chromium; readers use all three | Run the same script in Firefox and Safari on the same machine, add columns | Small |
| 5. Real photographs | Synthetic grain overstates PNG size | Use 5 owner-taken photos released under CC BY in the repository (the owner must take them; no third-party images) | Small |
| 6. Phone performance | Device memory limits matter for local processing | Time 12 MP compression and a 100-page PDF merge on one mid-range Android phone and one iPhone, recorded by the owner | Medium |
| 7. PDF merge speed and memory | Supports the "merge without uploading" claim with numbers | Script that merges generated PDFs of 10, 100 and 500 pages and records time | Medium |
| 8. Metadata removal check | Prove EXIF and GPS are gone | Run a sample JPG with GPS through the tool, list remaining tags with an EXIF reader; publish before and after | Small |

## Rules

- Publish the script, the raw data and the date with every figure.
- No comparison with a competitor's output unless both were measured under the same conditions and the competitor's terms allow it.
- Update the page's `updated` date only when the numbers change.
