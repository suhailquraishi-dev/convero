# Competitor research

Date: 6 December 2026. Evidence: public pages fetched on that date (title, meta description, JSON-LD types, hreflang count), and Bing Webmaster Tools' "top 10 URLs" for the query `jpg to png`. Nothing below copies competitor text or design. Where a fact could not be checked, it says so.

## Who ranks for a core query

Bing's top 10 for `jpg to png` (Bing Keyword Research, 6 Dec 2026): FreeConvert, jpg2png.com, iLoveIMG, Adobe Express, Canva (two pages), CloudConvert, Convertio, ilovepdf4.com, Zamzar. Every result is a dedicated single-conversion URL, not a home page. Brand queries are large: `convertio` about 329,000 and `cloudconvert` about 111,000 Bing impressions in 3 months, which shows how much of this market is navigational and loyal.

## The 15 competitors

| # | Site | URL pattern for a conversion | Page title seen | JSON-LD types seen | Languages (hreflang) | Processing model (public claim) | Notes |
|---|---|---|---|---|---|---|---|
| 1 | CloudConvert | `/jpg-to-png` | "JPG to PNG \| CloudConvert" | none in HTML | 0 in HTML | Upload to server | Very broad format coverage including video and office; API business. Minimal on-page text. |
| 2 | Convertio | `/jpeg-png/` | "JPG to PNG Converter, Online Tool, Convertio" | Product, AggregateRating | 20 | Upload to server | Uses rating markup; strong international footprint. |
| 3 | FreeConvert | `/jpg-to-png` | "JPG to PNG Converter - FreeConvert.com" | WebApplication, HowTo, BreadcrumbList, Organization, WebSite | 16 | Upload to server | Rich schema, long how-to content, many languages. |
| 4 | Online-Convert | `image.online-convert.com/convert-to-png` | "Convert image to PNG" | WebApplication, Offer, Organization | 11 | Upload to server | Destination-style pages ("convert to PNG") on subdomains by category. |
| 5 | Zamzar | `/convert/jpg-to-png/` | "JPG to PNG - Convert your JPG to PNG for Free Online" | WebApplication, WebPage, BreadcrumbList, Person | 6 | Upload to server | Long-established brand; format explainers on each page. |
| 6 | iLovePDF | `/merge_pdf` | "Merge PDF files online. Free service to merge PDF" | none in HTML | 0 in HTML | Upload to server | Dominant brand in PDF tasks; Bing shows heavy branded demand ("merge pdf i love pdf" about 68,000). |
| 7 | Smallpdf | `/merge-pdf` | "Merge PDF: Combine PDF Files with Free PDF Combiner" | FAQPage, HowTo, AggregateRating, BreadcrumbList | 0 in HTML | Upload to server | Freemium with task limits. |
| 8 | Adobe Acrobat Online | `/acrobat/online/merge-pdf.html` | not fetched (HTTP 403 to automated request) | not checked | not checked | Upload, account for some features | Brand authority. |
| 9 | TinyPNG | home page tool | "TinyPNG, Image Compressor: AVIF, JPEG XL, WebP, PNG, JPEG" | Organization, Offer, AggregateRating, payment specs | 0 | Upload to server | Compression specialist; paid tiers. |
| 10 | Squoosh | single-page app | "Squoosh" | none | 0 | In browser (WebAssembly codecs) | The closest in architecture: local processing. Almost no indexable text or per-conversion URLs. |
| 11 | PDF24 | `tools.pdf24.org/en/merge-pdf` | "Merge PDF - 100% free & online - PDF24" | WebApplication, AggregateRating, Organization | 0 in HTML | Upload (also a desktop app) | Free, very many PDF tools. |
| 12 | ImageResizer | home page tool | "Image Resizer \| Easily Resize Images Online for FREE" | none in HTML | 0 | Mostly in browser (stated on site, not verified) | Resize-focused. |
| 13 | 11zon | `/en/image-compressor/compress-image-to-100kb.php` was a 404 when fetched | n/a | n/a | n/a | not checked | Known for file-size presets; the guessed URL was wrong, so its current structure was not verified. |
| 14 | Ezgif | `/jpg-to-png` | "Web tool for converting JPG to PNG images" | WebApplication, Organization, PostalAddress | 0 | Upload to server | Strong in GIF and animation tools. |
| 15 | iLoveIMG | `/compress-image` | "Easily compress images at optimal quality in seconds." | none in HTML | 0 | Upload to server | Sister brand of iLovePDF. |
| + | Canva, Adobe Express | `/features/jpg-to-png-converter/` | not fetched (403) | not checked | not checked | Account-based design tools | Rank on brand authority with feature pages. |

## What competitors do well

- One clean URL per conversion, with the conversion in the title.
- Large, mature catalogues: video, office documents, OCR, HEIC, PDF compression and PDF to Word, all of which Convero does not offer yet.
- Many languages (Convertio 20, FreeConvert 16, Online-Convert 11).
- Strong brand demand and backlink profiles built over a decade.

## Gaps Convero can address honestly

| Opportunity | Evidence | Convero's legitimate angle | Demand | Feasibility | Competition | Value | Rank |
|---|---|---|---|---|---|---|---|
| Files never leave the device | Almost every top result uploads files; only Squoosh processes locally, and it has no per-task pages | Verified local processing with instructions to check it yourself (`/security`, `/guides/browser-vs-server-file-conversion`) | Indirect: "online converter without uploading" had 0 Bing impressions, so privacy is a differentiator, not a query | Live | Low | High | 1 |
| Exact-size presets that admit failure | Size queries are concentrated in India: `compress image to 100kb` 3,414 of 3,788 Bing impressions | Presets that show the real size and say when a target cannot be met, backed by a published benchmark | Medium | Live (6 presets) | Medium | High in India | 2 |
| Measured, reproducible format guidance | Competitor pages explain formats in generic text; none of those fetched published measurements | Benchmarks with a public script and raw data | Low to medium (`jpg vs png` family about 1,500 to 1,800 each on Bing) | Live (3 studies) | Medium | Medium, high for citations | 3 |
| JPG to PDF | 1.97 million Bing impressions in 3 months; Convero's page was titled "Images to PDF" | Local, no-upload JPG to PDF | Very high | Live; title changed on this branch | Very high | High | 4 |
| No account, no task limits, no watermarks | Smallpdf and others limit free tasks | State plainly; do not attack competitors | Indirect | Live | n/a | Medium | 5 |
| Rating markup | Convertio, Smallpdf, TinyPNG, PDF24 publish AggregateRating | Convero has no genuine ratings and must not copy this | n/a | Not applicable | n/a | n/a | Not to do |

## Not verified

AI citation patterns per competitor (needs the AI visibility benchmark to be run), backlink counts (no free tool with reliable data was used), and Canva and Adobe page details (403 to automated requests).
