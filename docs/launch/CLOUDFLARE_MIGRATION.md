# Moving Convero from Vercel to Cloudflare: feasibility report

Date: 6 December 2026. Branch: `cloudflare-migration` (built on `launch-blockers`, PR #14). Nothing was deployed to Cloudflare, no DNS record was changed, nothing was bought and the Vercel deployment is untouched.

## Verdict

**Feasible, and $0 a month for hosting at 10K, 100K and 1M monthly users (and very likely 2M).** Recommended setup: **Cloudflare Workers with static assets**, from a fully static Next.js build. Every page, script, image and engine is a static file. Cloudflare serves static files free, without limit and without running any code. A tiny Worker runs only for addresses with no file (unknown pages, addresses with capitals, wrong-host requests), which is a small fraction of traffic and far below the free daily limit.

Tested locally in Cloudflare's own runtime (wrangler 4.171.0 with workerd): the full browser suite, Google Ads, consent, analytics, converter isolation and every redirect behave as on Vercel. What is not yet proven: a real deployment on Cloudflare's network. That needs your Cloudflare login (see "Your decisions").

Not recommended:
- **Cloudflare Pages.** It still works, but Cloudflare's own docs now say to start new projects on Workers. Pages has no advantage here.
- **Running Next.js as a server on Workers (OpenNext or vinext).** It would send every page view through a Worker. The free plan allows 100,000 Worker requests a day (about 3M a month), so 1M users would need the paid plan, and Convero needs no server features.

## What the branch changes

The same code still builds and deploys on Vercel exactly as today, so either host can serve production and rolling back is instant.

| File | Change |
|---|---|
| `next.config.ts` | `STATIC_EXPORT=1` builds plain files (`out/`). Vercel builds are unchanged. Release environment and commit read from Vercel or Cloudflare build variables (`CONVERO_ENV`, `WORKERS_CI_BRANCH`, `WORKERS_CI_COMMIT_SHA`). |
| `src/lib/http-rules.ts` | Security headers, CSPs and redirects defined once, used by both hosts. |
| `scripts/cloudflare-assets.mjs` | Splits the build into two Workers, writes Cloudflare's `_headers`, `_redirects` and `wrangler.json`. |
| `cloudflare/worker.mjs` | The small Worker: lowercase redirect, converter-host redirects, 404 page. |
| `src/app/api/version/route.ts` | Now generated once per build (it only changes with a deploy); still never cached. |
| `src/app/robots.ts`, `layout.tsx`, `src/lib/ads.ts` | Read the host-neutral `DEPLOY_ENV` instead of `VERCEL_ENV`. |
| `package.json` | `wrangler` as a dev tool only (not shipped to visitors). |

Build commands: `STATIC_EXPORT=1 next build && node scripts/cloudflare-assets.mjs`, then `wrangler deploy` in `dist/cloudflare/site` and `dist/cloudflare/app`.

## Your checklist, item by item

| Item | Result | Evidence |
|---|---|---|
| All 52 conversion tools | Works | Full suite against local Cloudflare Workers: 387 passed in Chromium, Firefox, WebKit, mobile Chrome and mobile Safari. One known timing flake under full load ("request a tool"), 15 of 15 passes alone. |
| Separate converter origin | Kept | Two Workers: `convero-site` (convero.online) and `convero-app` (app.convero.online). The site has no converter files; `/embed` on the site goes to the converter host (307); any other address on the converter host goes to the site (307). Same as Vercel. |
| CSP and cross-origin security | Same headers, byte for byte | Strict converter policy, site policy, `X-Robots-Tag: noindex` on the converter, `nosniff`, referrer and permissions policies. Isolation tests pass (page cannot read the converter, no file names cross). |
| 93 SEO pages, redirects, metadata, structured data | Same | Same HTML files. 25 alias redirects 308, 3 shortcuts 307, capitals 308 to lowercase with query kept, unknown pages 404 with the 404 page. Sitemap, robots.txt, llms.txt, ads.txt, IndexNow key served as files. SEO tests pass. |
| Google AdSense and Google Ads | Works | AdSense is a script on the page and ads.txt a file: neither depends on the host. Google Ads end-to-end test passes on a Cloudflare build set up as production. |
| Analytics and conversion attribution | Works | GoatCounter funnel and channels tested on the Cloudflare build: counted once per visit, nothing about files sent, internal browsers excluded. |
| GitHub CI/CD and previews | Possible two ways | See "Deploying from GitHub". Preview builds tested: `robots.txt` blocks everything, pages are `noindex`, converter served from the same address under its own policy. |
| Route handlers and middleware | Replaced | Route handlers (`robots`, `sitemap`, `llms.txt`, `ads.txt`, `version.json`, `/api/version`) become files at build time. `src/proxy.ts` (lowercase redirect) is done by the Worker. Next.js headers and redirects become `_headers` and `_redirects`. |
| Free-tier limits and costs | $0 hosting | See "Costs". |
| Vercel-specific dependencies | Listed below | All replaced on the branch or have a Cloudflare equivalent. |
| Migration and rollback without downtime | Planned | See "Switching over". |

## Cloudflare terms and pricing (read 6 December 2026)

| Fact | Source |
|---|---|
| Static asset requests are "free and unlimited"; no charge for bandwidth or storage | developers.cloudflare.com/workers/platform/pricing (updated 3 Dec 2026), static-assets/billing-and-limitations |
| Workers Free: 100,000 Worker requests a day, 10 ms CPU per request | developers.cloudflare.com/workers/platform/limits (updated 25 Nov 2026) |
| Static assets: 20,000 files per version, 25 MiB per file (Convero: about 960 files, largest 1.3 MB) | same |
| Workers Paid, if ever needed: $5 a month, 10M requests included, then $0.30 per million | pricing page |
| No clause limiting free plans to personal or non-commercial use; nothing about ads. Free services have no liability or uptime commitment; Cloudflare may limit use that is an "undue burden" | Self-Serve Subscription Agreement (updated 12 Sep 2025), Developer Platform terms (updated 28 Sep 2026) |
| The old CDN clause against serving mostly non-HTML content does not appear in the current agreement | same |
| "For new static sites ... start with Cloudflare Workers" | developers.cloudflare.com/pages (updated 28 Nov 2026) |
| Workers Builds (Git deploys): 3,000 build minutes a month free, 1 build at a time, 20 min timeout | workers/ci-cd/builds/limits-and-pricing |
| Preview URLs are public by default (`noindex` on workers.dev); Cloudflare Access can require sign-in | workers/previews |
| Custom domains on Workers need no paid plan; certificates are automatic | workers/configuration/routing/custom-domains |
| Rollback to any of the last 100 versions, from the dashboard or `wrangler rollback` | workers/configuration/versions-and-deployments/rollbacks |

Vercel comparison: Hobby is non-commercial only; Pro is $20 a month (OPERATING_COSTS.md).

## Costs

Assumptions: 3 page views per user per month; about 25 file requests per page view without browser caching (pages, scripts, styles, images, engines; repeat visits need far fewer); Worker requests about 1% of page views (mistyped addresses, capitals, bots probing for files that do not exist).

| Monthly users | Page views | File requests (free) | Worker requests | Busiest day vs 100,000 a day | Hosting cost |
|---|---|---|---|---|---|
| 10,000 | 30,000 | up to 0.75M | about 300 | far below | $0 |
| 100,000 | 300,000 | up to 7.5M | about 3,000 | far below | $0 |
| 1,000,000 | 3M | up to 75M | about 30,000 | about 1,000 to 3,000 | $0 |
| 2,000,000 | 6M | up to 150M | about 60,000 | about 2,000 to 6,000 | $0 |

The daily Worker limit would only be reached with about 100 times more stray requests than expected (a bot attack, for instance). Even then pages, scripts and the converter keep working because they never touch the Worker: only 404 pages, capital-letter redirects and wrong-host redirects would show Cloudflare's error 1027 until midnight UTC. Cloudflare's free bot protection and rate limiting reduce that risk. The $5 plan removes it.

Other services, which do not change with the host:

| Service | 10K users | 100K users | 1M to 2M users |
|---|---|---|---|
| Cloudflare DNS | $0 | $0 | $0 |
| GoatCounter | $0 | $0 | **Risk.** Free for "reasonable public usage ... small-to-medium business"; "millions of pageviews/day isn't". 1M to 2M users is about 100,000 to 200,000 page views and events a day: probably acceptable but not guaranteed, and no paid plan is listed. Options then: donate, self-host GoatCounter, or move to Cloudflare Web Analytics (free, no cookies) for page views while keeping funnel events small. |
| Sentry Developer | $0 | $0 | $0 if errors stay under 5,000 a month; the Team plan is $26 a month otherwise. Sampling keeps it free. |
| Workers Builds (if used) | $0 | $0 | $0 (about 2 to 4 build minutes per push) |
| Domain renewal | registrar price | same | same |

## Vercel-specific dependencies and their replacements

| On Vercel | On Cloudflare |
|---|---|
| `VERCEL_ENV` (production, preview) | `DEPLOY_ENV` from `CONVERO_ENV`, or the Workers Builds branch (`main` is production) |
| `VERCEL_GIT_COMMIT_SHA` | `WORKERS_CI_COMMIT_SHA`, or git |
| `VERCEL_PROJECT_PRODUCTION_URL` | `NEXT_PUBLIC_SITE_URL` set explicitly (already set) |
| `Vercel-CDN-Cache-Control` | Removed; `CDN-Cache-Control` and `Cache-Control` remain |
| Next.js `headers()` and `redirects()` | `_headers` and `_redirects`, generated from the same rules |
| `src/proxy.ts` (lowercase) | `cloudflare/worker.mjs` |
| Host-based redirects (site and converter host) | Separate Workers plus the Worker's redirects |
| Environment variables stored in Vercel | Copy the `NEXT_PUBLIC_*` values (site URL, converter origin, GoatCounter, Sentry, AdSense, emails, Google Ads IDs) to Cloudflare build variables |
| Vercel Instant Rollback | Cloudflare version rollback, or remove the route (see below) |
| Vercel preview comments on pull requests | Workers Builds check on GitHub, or a GitHub Actions job |

Small differences found in testing:
- A trailing slash (`/jpg-to-png/`) redirects with 307 on Cloudflare instead of 308 on Vercel. No page links to such addresses; harmless for SEO.
- Cloudflare's `_redirects` accepts only https destinations, so redirects to the other host are done by the Worker (works on any address, including local tests).
- Pages are served with "revalidate" caching, scripts under `/_next/static` cached for a year, as on Vercel.
- Previews serve the converter from the same address as the page (as CI does today); only production uses two hosts.

## Deploying from GitHub

Two options, both free:

1. **Workers Builds** (Cloudflare's GitHub app): connect the repository to both Workers in the Cloudflare dashboard, with the build command above. Each push builds; branches other than `main` get preview URLs. Two Workers means two builds per push (about 4 minutes, well within 3,000 a month). No GitHub secret needed.
2. **GitHub Actions**: one build, deploying both Workers with `wrangler deploy`. Needs a Cloudflare API token (Workers edit only) stored as a GitHub secret, and the workflow scope on the token used on this Mac (you chose to add it).

Recommendation: option 2 once the workflow scope is added (one build, same CI that runs the tests, deploy only after tests pass); option 1 if you prefer not to store a Cloudflare token in GitHub.

## Switching over without downtime

1. **Merge the branch.** Vercel keeps serving production exactly as now (the Vercel build is unchanged; regression run below).
2. **Test deployment on workers.dev** (needs your approval and Cloudflare login): deploy `convero-site` and `convero-app` to their `*.workers.dev` addresses, built with those addresses as site and converter origins. Run the full browser suite against them. No DNS change.
3. **Cut over one host at a time, with a route.** Your domain's DNS is already on Cloudflare, currently pointing to Vercel (not proxied).
   - Check SSL/TLS mode is "Full (strict)".
   - Turn on the proxy (orange cloud) for `app.convero.online`. Traffic still reaches Vercel through Cloudflare.
   - Add the Worker route `app.convero.online/*` to `convero-app`. From that moment Cloudflare serves the converter; test.
   - Then the same for `convero.online/*` and `convero-site`.
   - `www.convero.online`: a free Redirect Rule to `https://convero.online`.
4. **Rollback in seconds:** delete the route. Requests go straight back to Vercel through the same proxied record. A bad Cloudflare deploy can also be rolled back to an earlier version in the dashboard.
5. **Keep Vercel running** for 2 to 4 weeks. Then, with your approval: optionally replace routes with Custom Domains, remove the Vercel project, and stop paying nothing for Vercel Hobby.

Each step above that changes DNS, routes or accounts waits for your approval.

## Test evidence

All local, in Cloudflare's runtime (workerd), site on `localhost:3100` and converter on `127.0.0.1:3101`:

- Full suite, production two-origin layout: 387 passed, 1 flake (passed 15 of 15 alone), 40 skipped by design.
- Production-like build (Google Ads test IDs, GoatCounter stubbed): Google Ads, consent, measurement and isolation, 10 of 10 passed. `robots.txt` open to crawlers; no `noindex`.
- Preview build: `robots.txt` disallows everything, pages `noindex`, converter on the same address with the converter policy; conversions and isolation 56 passed, 1 skipped.
- Routing: `/JPG-to-PNG` 308 to `/jpg-to-png`; `/Resize-Image?width=640` keeps the query; `/jpeg-to-png` 308; `/nope` 404; site `/embed/...` 307 to the converter host; converter host `/`, `/jpg-to-png` 307 to the site; converter host `/embed/nope` 404.
- Two problems found and fixed during testing: the converter's sample files must ship with the converter host; redirect codes aligned with Vercel (307).
- Vercel build from the same branch (normal `next build`, two origins): 387 passed, 0 failed, 41 skipped by design. Vercel production behaviour is unchanged, including `/api/version` never being cached.

## Your decisions

1. Approve a test deployment to `*.workers.dev`: you log in once with `npx wrangler login` in a terminal (I never handle your password), or create an API token limited to "Workers Scripts: Edit" for this account.
2. Choose CI: Workers Builds or GitHub Actions.
3. Later, separately: the DNS proxy and route switch, host by host; then removing Vercel.
