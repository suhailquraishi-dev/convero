# Structured data report

Date: 6 December 2026. Code: `src/lib/schema.ts`, `src/components/JsonLd.tsx`, page files. Tests: `tests/unit/seo.spec.ts`, `tests/e2e/site.spec.ts`.

## Before (production, commit 13142f2)

| Page type | Count | JSON-LD |
|---|---|---|
| Tools and presets | 60 | WebApplication, BreadcrumbList |
| Format hubs | 8 | BreadcrumbList |
| Home | 1 | FAQPage |
| Category, legal, help, /tools, /convert | 15 | none |
| Site entity (Organization, WebSite) | 0 | missing everywhere |

All blocks parsed as valid JSON. No ratings, reviews or prices other than free.

## After (this branch)

| Page type | JSON-LD | Notes |
|---|---|---|
| Home | One `@graph`: Organization, WebSite, FAQPage | Organization: name, URL, logo (`/apple-icon.png`), description, `sameAs` the public GitHub repository, email only when `NEXT_PUBLIC_CONTACT_EMAIL` is set. |
| Tools and presets | WebApplication (now with `publisher` pointing at the Organization `@id`, and `isAccessibleForFree: true`), BreadcrumbList | Offer of price 0 kept: the tools are free. |
| Guides | Article (headline, description, datePublished, dateModified, author and publisher are the Organization), BreadcrumbList | Dates are real and change only with real edits. Author is Convero, not a fictional person. |
| Guides index, category pages | BreadcrumbList | Matches the visible breadcrumb trail. |
| Hubs | BreadcrumbList (unchanged) | |

## Types considered and not used

| Type or property | Why not |
|---|---|
| AggregateRating, Review | Convero has no genuine ratings. Several competitors use them; copying would be fabrication. |
| SoftwareApplication with `downloadUrl`, install counts | Nothing is downloaded or installed. |
| FAQPage on tool pages | Google limits FAQ rich results to authoritative government and health sites, so there is no search benefit; the questions remain visible to people and to AI systems. The home page keeps its existing FAQPage. |
| HowTo | Google no longer shows HowTo rich results. Steps stay as plain HTML lists. |
| WebSite SearchAction (sitelinks search box) | Google retired the feature. |
| LocalBusiness, address, founding date, employees | Not applicable or not public. |

## Validation

| Check | Result |
|---|---|
| Every JSON-LD block parses (all sitemap pages) | PASS, e2e test `every sitemap page ... valid JSON-LD` |
| No banned properties (rating, review, address, award, foundingDate, numberOfEmployees) in site schema | PASS, unit test |
| Local audit of 93 pages on the branch build: schema types per page | PASS: 60 WebApplication+BreadcrumbList, 14 BreadcrumbList, 8 Article+BreadcrumbList, 1 Organization+WebSite+FAQPage, 10 none (legal pages, /tools, /convert) |
| Google Rich Results Test, production, 6 Dec 2026 | `/`: Organization valid. `/jpg-to-png`: Breadcrumbs and Software App valid; one optional warning, missing `aggregateRating`, kept on purpose (no genuine ratings). `/guides/jpg-vs-png`: Breadcrumbs and Article valid; optional warnings for a missing `image` and dates without a time zone, fixed in PR #7. The home FAQPage is not listed as a rich result, as expected (FAQ results are limited to government and health sites). |
| validator.schema.org | Not run; optional. |

## Eligibility, stated plainly

- BreadcrumbList: eligible for breadcrumb display in Google results.
- Article: may help Google understand dates and authorship; no special appearance is guaranteed.
- Organization: helps Google associate the logo and site name; not guaranteed.
- WebApplication: no rich result in Google for this type without ratings; it describes the product accurately for any system that reads it.
