# Programmatic SEO architecture

Date: 6 December 2026. This describes the system that already exists in the repository, the gates every new page must pass, and the review workflow. It does not add pages for every theoretical format pair.

## Sources of truth

| File | Role |
|---|---|
| `src/lib/registry.ts` | Every tool: slug, title, kind, category, inputs, output, engine, operation, status (`available` or `soon`), settings with defaults and limits, description, maximum size. Only `available` tools get pages. |
| `src/lib/landing.ts` | Presets (a real tool opened with settings filled in) and format hubs (all working tools for one format, only if there are at least 3). |
| `src/lib/aliases.ts` | Alternative names (JPEG, TIF, "combine pdf") that 308-redirect straight to one canonical page. |
| `src/lib/routes.ts` | The single list of top-level slugs used for routing, the sitemap and redirects. |
| `src/lib/guides.ts` | Guides and research articles, with links checked by tests. |
| `src/lib/format-facts.ts`, `src/lib/related.ts` | Format comparisons, limitations, use cases and related-tool groups generated per tool. |

`app/[slug]/page.tsx` renders tools, presets and hubs with `dynamicParams = false`, so any slug not in the list returns 404. Query strings (`?width=640`) set tool options but always canonicalise to the base page.

## Page families

| Family | Example | Count | How the page is configured |
|---|---|---|---|
| Pair converter | `/jpg-to-png` | 35: 19 image, 4 PDF (including images to PDF), 8 audio, 2 data, 2 archive | Input and output fixed by the tool; pair switcher to change either side |
| Destination converter | `/convert-to-png` | 4 | Any supported input, fixed output |
| Edit tool | `/compress-image`, `/merge-pdf` | 13 | Tool defaults |
| File-size preset | `/compress-image-to-100kb` | 6 (20, 50, 100, 200, 500 KB, 1 MB) | `targetKB` set; real result size shown; failure explained |
| Dimension preset | `/resize-image-to-1920x1080` | 2 | Width, height and cover fit set |
| Format hub | `/png-converter` | 8 | All working tools for the format, plus format facts |
| Guide | `/guides/jpg-vs-png` | 8 | Article linking to the tools it covers |

## Quality gates (all must be true before a new indexable URL is added)

1. The underlying tool works (status `available`, covered by e2e conversion tests).
2. The intent is distinct: no other page already serves it (check `KEYWORD_TO_URL_MAPPING.csv`).
3. The default configuration matches the search: `compress-image-to-100kb` really opens with 100 KB set (tested in `tests/e2e/routes.spec.ts`).
4. Title and H1 describe the task accurately.
5. Supporting text is specific to the task (notes, limitations).
6. Canonical is the page itself (e2e).
7. The page is linked from at least one other page (e2e crawl from the home page).
8. The output can be tested (e2e or a manual test recorded in the PR).
9. Errors and limits are handled and explained (for example, a target size that cannot be reached).
10. There is evidence of demand: a Bing or Search Console figure, or repeated autocomplete evidence, recorded in `KEYWORD_RESEARCH.csv`.

Automated today: 1, 3 (presets), 6, 7, plus uniqueness of titles, one H1, descriptions and valid JSON-LD on every sitemap page. Manual: 2, 4, 5, 8, 9, 10.

## Review workflow for a new route

1. Add a row to `KEYWORD_RESEARCH.csv` with the evidence.
2. Add the entry (preset in `landing.ts`, tool in `registry.ts`, guide in `guides.ts`).
3. Run `npm run check` and the e2e suite; open a pull request that states which gates were checked by hand.
4. After merge and deploy, run `node scripts/indexnow.mjs --submit /new-path` and request indexing for that one URL in Search Console.

## Candidates from the data (not built)

| Candidate | Evidence | Gate status | Decision |
|---|---|---|---|
| `compress-image-to-30kb`, `-10kb` | Only autocomplete evidence; Bing figures for 20 KB and 50 KB are around 500 per quarter | Gate 10 weak | Wait for Search Console queries |
| Passport photo sizes | Autocomplete shows many variants | Official sizes differ by country and change; gate 4 and 5 risk | Not without verified official sources per country |
| `pdf-to-jpg` with DPI presets | `pdf to jpg` 1.45 million Bing impressions | Existing page already covers it | Improve the existing page instead |
| PNG to ICO, favicon generator | `png to ico converter` 10,741 | Needs an ICO encoder | Later |
| HEIC to JPG | 180,271 | Needs a HEIC decoder (WebAssembly) | Later, high value; see roadmap |
| Compress PDF, PDF to Word, OCR | 1.09 million, 3.47 million, large | Need new engines | Later; do not create placeholder pages |
