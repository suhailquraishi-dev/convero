# GEO and AEO strategy

Date: 6 December 2026. GEO (generative engine optimisation) and AEO (answer engine optimisation) here mean one thing: make Convero's pages easy to understand, verify and quote, so that search engines and AI assistants have legitimate reasons to cite them. Nothing in this plan is a confirmed ranking factor. Google states its AI features use the normal Search index and normal SEO practice (https://developers.google.com/search/docs/appearance/ai-features).

## What is in place

| Element | Where | Status |
|---|---|---|
| Direct answers first | Each guide opens with a one-paragraph answer (`answer` field), then the detail | Done, 8 guides |
| Real questions on tool pages | Tool FAQs answer what people ask (uploads, size limit, transparency, JPG to PNG quality) and only where true for that tool | Existing |
| Limitations stated | Every tool page lists its limitations, generated from the engine's real behaviour (`toolLimitations`) | Existing |
| Original, citable data | Three benchmark studies with method, raw data and a public script | Done |
| Verifiable privacy claim | `/security` and the browser-vs-server guide explain how to check there are no uploads | Done |
| Consistent entity | Organization schema, same name, logo, domain and description everywhere; GitHub repository in `sameAs` | Done |
| Crawler access | Search and user-retrieval crawlers allowed explicitly | Done |
| llms.txt | Generated summary at `/llms.txt` | Experimental, done |
| No hidden instructions | No machine-only text, no prompt injection, no text hidden from people | Policy, checked |

## Question inventory (answered on the site today)

| Question | Answered at |
|---|---|
| How do I convert JPG to PNG? | `/jpg-to-png` (steps) |
| Does converting JPG to PNG improve quality? | `/jpg-to-png` FAQ, `/guides/jpg-vs-png` |
| How can I compress an image under 100 KB? | `/compress-image-to-100kb`, `/guides/compress-image-to-file-size` |
| Can I merge PDFs without uploading them? | `/merge-pdf`, `/guides/merge-pdf-without-uploading` |
| What is the difference between WebP and JPG? | `/guides/webp-vs-jpg`, `/webp-to-jpg` comparison table |
| How do I remove metadata from an image? | `/remove-image-metadata`, `/guides/remove-image-metadata` |
| How do I resize without stretching? | `/guides/resize-image-without-stretching` |
| Is browser-side conversion safe and how do I check? | `/security`, `/guides/browser-vs-server-file-conversion` |

## Next steps (evidence-led)

1. Run the 50-prompt benchmark (`AI_PROMPT_BENCHMARK.csv`) on each platform once, logged out where possible, and record exactly what is said. Repeat monthly under the same conditions.
2. Where an assistant describes Convero wrongly, fix the source: make the relevant page clearer. Do not write text aimed at the assistant.
3. Add guides only where the keyword data shows real questions (`KEYWORD_RESEARCH.csv`, intent "comparison" and "informational"): next candidates are "when to use SVG", "what is WebP" (served today by the WebP hub), and "how to open WebP and AVIF files" (Bing: `open webp file` about 76,000 and `open avif file` about 104,000 impressions in 3 months).
4. Earn mentions on sites that assistants already cite for these topics (see `BACKLINK_OPPORTUNITIES.csv`), with the benchmark as the reason to cite.
5. Watch Bing's AI Performance report (public preview) for Copilot citations once data appears.

## What not to do

- No pages written to manipulate assistants, no repeated FAQ blocks across pages, no claims of being "the best".
- No paid "guaranteed AI placement" services.
- No automated querying of assistants that breaks their terms.
