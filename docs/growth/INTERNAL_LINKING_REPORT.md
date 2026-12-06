# Internal linking report

Date: 6 December 2026. Data: `URL_AUDIT.csv` (production) and a local audit of the branch build.

## How links are generated

| Source | Links to | Code |
|---|---|---|
| Header Tools menu | Every working tool, grouped by category | `src/components/Header.tsx` |
| Footer | All tools, categories, popular tools, guides, help, about, contact, policies | `src/components/Footer.tsx` |
| Home | Popular tools, categories, all tools | `src/app/page.tsx` |
| Category pages | Every tool in the category | `ToolDirectory` |
| Tool pages | Reverse conversion, next steps for the result, other conversions from and to the same formats, same-category tools, format hubs, sibling presets, guides about the tool | `src/lib/related.ts`, `src/app/[slug]/page.tsx` |
| Hubs | Every tool that reads, writes or edits the format | `src/lib/landing.ts` |
| Guides | Tools named in the text and a "Tools for this" list | `src/lib/guides.ts` |
| Breadcrumbs | Tools, category, base tool for presets; Guides for articles | `PageIntro` |

Example for `/jpg-to-png`: reverse `/png-to-jpg`; next steps for the PNG (edit tools such as compress and resize); JPG to WebP; other formats to PNG; hubs for JPG and PNG; guide "JPG vs PNG".

## Measurements

| Metric | Production (84 URLs) | Branch build (93 URLs) |
|---|---|---|
| Pages with no inbound link from another sitemap page | 0 | 0 |
| Broken internal links (e2e crawl from home) | 0 | checked in CI |
| Sitemap pages unreachable from the home page | 0 | checked in CI |
| Guides index inbound links | n/a | 92 (footer on every page) |
| Inbound links to individual guides | n/a | 5 to 13 each |

## Changes on the branch

- Tool and preset pages now show a "Guides" section when a guide covers them (for example `/compress-image-to-100kb` links to the target-size study).
- The footer "Convero" column links to `/guides`.
- Category pages and the guides index now have breadcrumb markup matching the visible trail.

## Recommendations

1. Keep footer lists short; do not add keyword lists of every tool.
2. When a guide is added, add its tools to `tools: [...]`; the reverse link appears automatically.
3. Watch Search Console "Links" once data exists: the most-linked internal pages should be the highest-demand tools (`/images-to-pdf`, `/merge-pdf`, `/pdf-to-jpg`, `/png-to-jpg`). If they are not, add them to `POPULAR` in `src/lib/registry.ts`, which feeds the home page and footer.
4. `/images-to-pdf` serves the largest measured demand in the catalogue and should be in the home page's popular list (it is, as the seventh item).
