# AI visibility and search baseline

Date: 6 December 2026. The domain was registered and verified on 5 December 2026, one day before this baseline, so almost no data exists yet. That is recorded as a limitation, not as zero performance.

## Google Search Console (`sc-domain:convero.online`, owner: businesswithsuhail@gmail.com)

| Report | Value on 6 Dec 2026 |
|---|---|
| Performance (clicks, impressions, CTR, position) | "Processing data, please check again in a day or so" |
| Indexing (pages) | "Processing data" |
| Experience (Core Web Vitals) | "Processing data" |
| Enhancements | "Processing data" |
| Sitemaps | `https://convero.online/sitemap.xml`, submitted 6 Dec 2026, last read 6 Dec 2026, Success, 84 discovered pages |
| Settings, AI controls | Search generative AI: **Include** |
| Settings, robots.txt | "No robots.txt file" (not fetched yet; the file is live and returns 200) |
| Crawl stats | No data yet |
| Property added | 5 December 2026 |
| URL inspection | Not run (data still processing) |

## Bing Webmaster Tools

| Report | Value on 6 Dec 2026 |
|---|---|
| Home | "Your data and reports are being processed and it may take up to 48 hours" |
| Sitemap | Submitted earlier (see `FINAL_INFRASTRUCTURE_REPORT.md`) |
| Keyword Research | Works now and was used for this project: see `research/bing-keyword-impressions-2026-12-06.tsv` |
| AI Performance (Copilot citations, public preview) | No data yet |
| IndexNow | Not used yet; key and script ready on this branch |

## AI assistants

| Platform | Tested | Result |
|---|---|---|
| ChatGPT, Perplexity, Google AI Mode, Copilot, Claude, Gemini | Not tested | The 50 prompts are ready in `AI_PROMPT_BENCHMARK.csv`. A one-day-old domain is very unlikely to appear; run the first round after Search Console shows indexed pages, so the baseline is meaningful. |

## Analytics

GoatCounter (built in, `NEXT_PUBLIC_GOATCOUNTER_URL`) records page views and referrers without cookies. AI referrals can be read from its referrer list: chatgpt.com, chat.openai.com, perplexity.ai, copilot.microsoft.com, gemini.google.com, claude.ai. Many assistants strip referrers, so some AI traffic appears as direct. ChatGPT adds `utm_source=chatgpt.com` to many links it shows; check whether GoatCounter records it (it may drop query strings from paths) before relying on it. No AI referrals are expected or recorded yet.

## When to re-measure

- 13 December 2026: first Search Console and Bing numbers; fill in the weekly template.
- After indexing starts: first AI prompt round.
- Monthly after that.
