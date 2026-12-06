# AI and search crawler policy

Date: 6 December 2026. Implemented in `src/lib/crawlers.ts` and `src/app/robots.ts`, tested in `tests/unit/seo.spec.ts` and `tests/e2e/site.spec.ts`.

## Decision

| Group | Crawlers | Policy | Why |
|---|---|---|---|
| Search indexing | Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot, DuckDuckBot, Applebot | Always allowed | These decide whether Convero can appear, with a link, in Google (including AI Overviews and AI Mode), Bing and Copilot, ChatGPT search, Claude search, Perplexity, DuckDuckGo and Apple suggestions. |
| User-requested retrieval | ChatGPT-User, Claude-User, Perplexity-User | Always allowed | They fetch a page only when a person asks an assistant about it. Blocking them stops assistants from reading Convero when users ask. |
| Model training | GPTBot, ClaudeBot, Google-Extended (control token), Applebot-Extended (control token), CCBot | **Owner decision.** Default: allowed (unchanged from before this branch). Set `CONVERO_AI_TRAINING_CRAWLERS=block` in Vercel to disallow them. | Training access is not required for AI search visibility according to each operator's documentation (below). It is a business and values choice, not an SEO requirement. |
| Everything else | `*` | Allowed | Includes AdSense's crawler (Mediapartners-Google), which must stay allowed for ads. |

Preview deployments keep `Disallow: /` for every crawler and send `noindex`. That is unchanged.

## Evidence (official sources, read 6 December 2026)

| Operator | Source | What it says |
|---|---|---|
| OpenAI | https://developers.openai.com/api/docs/bots (redirect target of platform.openai.com/docs/bots) | OAI-SearchBot surfaces sites in ChatGPT search; sites that opt out are not shown in ChatGPT search answers. GPTBot crawls content that may be used to train foundation models; disallowing it signals content should not be used for training. ChatGPT-User acts on user requests and "is not used to determine whether content may appear in Search". Published IP lists exist for each bot. Robots changes take about 24 hours to apply to search. |
| Anthropic | https://support.claude.com/en/articles/8896518 | Three bots. ClaudeBot collects content that could contribute to training; restricting it excludes future material from training. Claude-User fetches pages for user questions. Claude-SearchBot indexes to improve search results; disabling it may reduce visibility in Claude's search results. |
| Perplexity | https://docs.perplexity.ai/guides/bots | PerplexityBot surfaces and links sites in Perplexity search and "is not used to crawl content for AI foundation models". Perplexity-User supports user actions. IP list: https://www.perplexity.ai/perplexitybot.json |
| Google | https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers (updated 2026-12-04) and https://developers.google.com/search/docs/appearance/ai-features (updated 2026-12-02) | Google-Extended has no user agent of its own; it is a robots.txt control token. It does not affect Google Search. AI Overviews and AI Mode use the normal Search index, so a page must be indexed and eligible for a snippet, and the property must be included in "Search generative AI" in Search Console. |
| Microsoft | Bing Webmaster Tools home page notice (6 Dec 2026) | Bing now offers separate preferences for training and grounding, "without changing eligibility for Bing search results". Copilot citations appear in the new AI Performance report. |

Google's documentation on Google-Extended has historically also covered grounding in Gemini apps. If the owner chooses `block`, re-read Google's current wording first: blocking Google-Extended may reduce how Gemini apps (not Google Search) use Convero's pages.

## Verification done

- All crawler user agents above received HTTP 200 and the full page (130,121 bytes) from production `/jpg-to-png` on 6 December 2026. Vercel's firewall and Cloudflare (DNS only) do not block them.
- Google Search Console, Settings, AI controls: "Search generative AI: Include" for `sc-domain:convero.online`.
- No security exception is based on a user agent string. Nothing is allowed through a firewall because of a claimed bot name.

## Not done (needs the owner)

- Deciding the training policy. Recommendation: keep `allow` while the site is new and wants every mention it can get; revisit when there is content worth protecting (for example, original research). Either choice keeps search visibility.
- Bing's new training and grounding preferences are set in Bing Webmaster Tools, not robots.txt. Leave them at their defaults unless the owner decides otherwise.
- If the owner ever turns on Vercel's "AI bots" firewall rule or Cloudflare's "Block AI bots", search crawlers such as OAI-SearchBot and PerplexityBot may be blocked too. Do not turn these on without re-running the crawler check in `docs/growth/SEO_TEST_REPORT.md`.
