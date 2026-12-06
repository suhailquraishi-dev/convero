# Content cluster strategy

Date: 6 December 2026. Clusters are built from pages that exist and work. Demand figures are Bing impressions for 3 months (Sep to Dec 2026) from `research/bing-keyword-impressions-2026-12-06.tsv`; Google volumes are not available (Keyword Planner needs a Google Ads account, deferred as subscription related).

## Cluster 1: Image conversion (largest set of live pages)

- Hub pages: `/png-converter`, `/jpg-converter`, `/webp-converter`, `/svg-converter`, `/gif-converter`
- Tools: 19 pair converters, `/convert-to-png`, `/convert-to-jpg`, `/convert-to-webp`
- Guides: `/guides/jpg-vs-png`, `/guides/webp-vs-jpg`, `/guides/image-format-size-benchmark`
- Demand: `png to jpg` 151,766; `webp to png` 118,062; `webp to jpg` 109,977; `jpg to png` 100,079; `svg to png` 41,206; `avif to jpg` 29,074; `open webp file` 76,169; `open avif file` 104,068
- Next content: "How to open WebP and AVIF files" guide (answers the "open" queries and links to the converters); "When to use SVG instead of PNG".

## Cluster 2: Image size and dimensions

- Tools: `/compress-image`, `/resize-image`, `/crop-image`, 6 size presets, 2 dimension presets
- Guides: `/guides/compress-image-to-file-size`, `/guides/resize-image-without-stretching`
- Demand: `resize image` 179,316 (120,398 from India); `compress image` 74,368 (49,617 from India); `compress image to 100kb` 3,788 (3,414 from India); `crop image` 32,015
- Next content: an India-focused guide to application photo sizes only if official sources can be cited per exam; otherwise keep to the generic presets.

## Cluster 3: PDF

- Tools: merge, split, rotate, extract pages, delete pages, images to PDF, PDF to JPG, PDF to PNG, PDF to text
- Hub: `/pdf-converter`
- Guide: `/guides/merge-pdf-without-uploading`
- Demand: `jpg to pdf` 1,971,549; `merge pdf` 1,934,839; `pdf to jpg` 1,453,143; `split pdf` 528,502; `pdf to png` 168,437; `remove pages from pdf` 56,283; `rotate pdf` 49,045
- Gaps that need new engines: compress PDF (1,086,240), PDF to Word (3,472,738), OCR. Do not publish placeholder pages.

## Cluster 4: Privacy and how conversion works

- Pages: `/security`, `/privacy`, `/guides/browser-vs-server-file-conversion`, `/guides/remove-image-metadata`, `/remove-image-metadata`
- Demand: privacy phrasing ("without uploading") showed 0 Bing impressions, so this cluster supports trust and citations rather than traffic.

## Cluster 5: Audio, data and archives

- Tools: 8 audio to WAV converters, trim audio, JSON formatter, CSV to JSON, JSON to CSV, create ZIP, extract ZIP
- Demand: `json formatter` 278,813; `mp3 to wav` 35,867; `mp4 to wav` 14,371; `json to csv` 4,597; `create zip file` 1,914
- Next: improve `/json-formatter` page copy (largest demand in this cluster) before adding new tools.

## Linking rules

- Every guide links to the tools it describes (checked by test) and tools link back to guides about them.
- Hubs link to every tool for their format; tool pages link to the hubs of their formats.
- Do not link between unrelated clusters for the sake of links.
