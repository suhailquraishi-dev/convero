# Owner setup for SEO and growth

Everything below needs the owner (passwords, approvals, billing or publishing). Nothing here has been done for you unless marked done. Infrastructure setup (Vercel, Cloudflare, email, Sentry, GoatCounter, UptimeRobot, AdSense) is in the repository root `OWNER_SETUP.md` and `FINAL_INFRASTRUCTURE_REPORT.md`.

| # | Service | Dashboard | Steps | Permission needed | Env var (name only) | Cost | How to verify | Required? |
|---|---|---|---|---|---|---|---|---|
| 1 | GitHub | https://github.com/suhailquraishi-dev/convero/pulls | Review the pull request from `seo-geo-growth-infrastructure`, check the Vercel preview, merge if happy | Repo owner | none | Free | Production `/api/version` shows the new commit | Required to publish |
| 2 | Vercel | https://vercel.com/suhailquraishi-5594s-projects/convero/settings/environment-variables | Only if you decide to block AI training crawlers: add `CONVERO_AI_TRAINING_CRAWLERS` = `block` for Production, then redeploy | Project owner | `CONVERO_AI_TRAINING_CRAWLERS` | Free | `https://convero.online/robots.txt` shows `Disallow: /` under GPTBot | Optional (default allows) |
| 3 | IndexNow | none (script) | After the merge is live: `node scripts/indexnow.mjs` (dry run), then `node scripts/indexnow.mjs --submit`; commit `docs/growth/indexnow-log.json` | none | none | Free | Script prints `IndexNow answered HTTP 200` or 202; Bing, IndexNow page shows submissions | Recommended |
| 4 | Google Search Console | https://search.google.com/u/1/search-console?resource_id=sc-domain:convero.online | After the merge: URL Inspection on `https://convero.online/guides`, then Request indexing (once). Do not request indexing repeatedly. Check Pages and Performance weekly. | Owner (businesswithsuhail@) | none | Free | Inspection shows "URL is on Google" within days to weeks | Done 6 Dec 2026: `/guides` already "URL is on Google" (crawled 6 Dec 09:40), so no request was needed |
| 5 | Rich Results Test | https://search.google.com/test/rich-results | Test `/`, `/jpg-to-png`, `/guides/jpg-vs-png` on the preview or production URL | none | none | Free | No errors; Breadcrumb and Article detected | Done 6 Dec 2026, results in `STRUCTURED_DATA_REPORT.md` |
| 6 | Schema validator | https://validator.schema.org/ | Same three URLs | none | none | Free | No errors | Optional |
| 7 | PageSpeed Insights | https://pagespeed.web.dev/ | Test 6 pages on mobile (list in `PERFORMANCE_REPORT.md`) | none | none | Free | Record results in the weekly report | Done 6 Dec 2026 (98 to 100 on all 6), results in `PERFORMANCE_REPORT.md` |
| 8 | Bing Webmaster Tools | https://www.bing.com/webmasters/home?siteUrl=https://convero.online/ | Check Site Explorer and AI Performance weekly; keyword research is free and was used for this project | Signed in | none | Free | Reports populate after 48 hours | Recommended |
| 9 | Google Keyword Planner | https://ads.google.com/home/tools/keyword-planner/ | Deferred: needs a Google Ads account (billing setup). Bing data covers the gap for now | Owner | none | Free to use but requires an Ads account | n/a | Optional, later |
| 10 | Directory submissions | Product Hunt, AlternativeTo, Tiny Helpers, Web Tools Weekly (see `BACKLINK_OPPORTUNITIES.csv`) | Create listings yourself using the factual paragraph in `OUTREACH_TEMPLATES.md` | Your own accounts | none | Free | Listing live | Optional |
| 11 | Outreach | hello@convero.online | Approve and send personalised messages one at a time | Mailbox | none | Free | Status column in the CSV | Optional |
| 12 | Open-source licence | GitHub repository | Decide whether to add a licence (some privacy and open-source lists require one) | Repo owner | none | Free | `LICENSE` file present | Optional decision |
| 13 | AI prompt benchmark | ChatGPT, Perplexity, Google AI Mode, Copilot, Claude, Gemini | Monthly, run the 50 prompts and fill in `AI_PROMPT_BENCHMARK.csv` | Your own accounts | none | Free tiers suffice | CSV filled for the date | Recommended monthly |

Training crawler decision (item 2): see `AI_CRAWLER_POLICY.md`. Either choice keeps Convero eligible for search and AI answers.
