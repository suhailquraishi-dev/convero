# Convero: Google AdSense readiness

Status as of 5 December 2026, branch `claude/adsense-ready`. This is a preparation report, not a guarantee: only Google decides whether a site is approved, and nothing here claims full policy compliance.

Labels used below: **[verified]** means checked in this branch by running it; **[assumed]** means based on documentation or general knowledge and not tested here.

## Implemented (verified)

- **Publisher ID from env.** `NEXT_PUBLIC_ADSENSE_CLIENT`, falling back to the owner's ID `ca-pub-9779361982539537` (`src/lib/ads.ts`). [verified]
- **Verification meta tag.** `<meta name="google-adsense-account" content="ca-pub-9779361982539537">` is in the server-rendered `<head>` of every page, in every environment. [verified]
- **ads.txt.** Served by a route handler (`src/app/ads.txt/route.ts`), statically generated, `200 text/plain`, content `google.com, pub-9779361982539537, DIRECT, f08c47fec0942fa0`. The old static `public/ads.txt` was removed to avoid a conflict. [verified]
- **Ad script loading** (`src/lib/ads.ts`, `src/app/layout.tsx`, `src/components/AdUnit.tsx`):
  - Never in `next dev`, never on Vercel preview deploys (`VERCEL_ENV=preview`). Only on production deploys (`VERCEL_ENV=production`, or `NODE_ENV=production` when not on Vercel). [verified]
  - Default (`NEXT_PUBLIC_ADSENSE_SCRIPT` unset or `head`): a server-rendered `<script async src=".../adsbygoogle.js?client=...">` in the `<head>` of every production page, as Google's snippet asks. Chosen by the main session because the owner pasted the snippet for the head and review may look for it. Cost measured on the homepage: about 260 KB of JS and 170 ms of extra blocking time. [verified in head mode]
  - `NEXT_PUBLIC_ADSENSE_SCRIPT=auto` (recommended after approval): no head script; loaded with `next/script` `strategy="lazyOnload"` by an ad unit, only on pages that render one. Pages without a unit (for example `/about`, `/convert`) never load it. [verified]
  - `NEXT_PUBLIC_ADSENSE_SCRIPT=0`: kill switch, no script and no ad units anywhere. [assumed from code; not separately run]
  - Why the default is lazy: the main session measured the homepage (production build, 4x CPU slowdown, median of 5): with `adsbygoogle.js` in the head it ships 464 KB of JS with 284 ms Total Blocking Time; with Google ad domains blocked it is 203 KB and 113 ms. The script alone costs about 260 KB and 170 ms of blocking time, which hurts INP.
- **Ad units.** `AdSlot` renders a real `<ins class="adsbygoogle" data-ad-client data-ad-slot>` only when: production deploy, script not killed, `NEXT_PUBLIC_ADS=1`, a slot ID for that placement is set, and the route is on the allowlist. It pushes to `adsbygoogle` once on mount, reserves its height (`h-[100px] md:h-[90px]` home, `h-[250px] md:h-[90px]` tool pages) to avoid layout shift, and keeps the "Advertisement" label. With no slot ID it renders nothing. [verified with test slot IDs in a local production build; the test IDs are not committed]
- **Route allowlist.** One function, `isAdRoute` in `src/lib/ads.ts`, is the single source of truth. [verified]
- **Placement.** The two existing placements sit between content sections: on the homepage below the category list, and on tool pages below the explanatory content and related tools. Neither is beside the uploader, file list, format selectors, convert or download buttons, or navigation. [verified by reading the page code]
- **No file data to ads or analytics.** No code in `src` makes network requests (`fetch`, `XMLHttpRequest`, `sendBeacon`): searched and none found. There is no analytics. [verified]
- **Site URL.** `src/lib/site.ts`: `NEXT_PUBLIC_SITE_URL`, else `https://${VERCEL_PROJECT_PRODUCTION_URL}`, else localhost (local development only). Before this change, canonicals, sitemap, robots and Open Graph URLs would have pointed to `http://localhost:3000` on Vercel unless `NEXT_PUBLIC_SITE_URL` was set. A build with `VERCEL_PROJECT_PRODUCTION_URL=convero-amber.vercel.app` produced `https://convero-amber.vercel.app/...` canonicals, sitemap and robots. [verified] That Vercel sets `VERCEL_PROJECT_PRODUCTION_URL` at build time is [assumed] from Vercel's documentation of system environment variables.
- **Legal and trust pages**, all statically generated with canonical URLs, in the footer and sitemap: `/about`, `/contact`, `/privacy` (rewritten), `/terms` (audited and expanded), `/cookies`, `/security`, `/acceptable-use`. They describe only what is true: in-browser processing, no uploads, no server storage or retention, local storage holding recent and favourite tool slugs, and Google AdSense cookies when ads are shown. No company name, address, email, retention periods or certifications are invented. [verified]
- **Contact.** Uses `NEXT_PUBLIC_CONTACT_EMAIL` when set; otherwise points to the public GitHub issue tracker (`https://github.com/suhailquraishi-dev/convero` returned HTTP 200, so the repo is public; `/issues` returned 200) with a warning that issues are public. [verified]
- **Tool page content.** Each tool page now has, below the workspace, a format comparison table (single-input conversions), a "When to use" paragraph (multi-input tools), a "Good for" list and a "Limitations" list generated from `src/lib/format-facts.ts` and the engine actually used. Limitations are true of the engine (for example animated GIF read as one frame, metadata not copied, no OCR for PDF to text, no ID3 tags in WAV, encrypted ZIPs not supported). The tool stays above the fold. [verified]
- **Planned tools.** Tools with `status !== "available"` have no pages: `/heic-to-jpg`, `/wav-to-mp3` and `/tools/video` return 404. [verified]
- **Technical SEO.** `robots.txt` allows all and points to an absolute sitemap URL; `sitemap.xml` lists 64 URLs including all legal pages, live categories and available tools; unknown routes return 404; every page is static or SSG in the `next build` output. [verified]
- **Homepage canonical** added (it had none). [verified]

## Assumptions

- AdSense accepts the `google-adsense-account` meta tag as a site ownership verification method (alongside the code snippet and ads.txt). [assumed, general knowledge]
- Google's "Privacy & messaging" consent message is a Google-certified CMP and works with the standard AdSense script without extra code. [assumed]
- Vercel provides `VERCEL_ENV` and `VERCEL_PROJECT_PRODUCTION_URL` at build time. [assumed]
- The policy pages linked by the owner (answers 7584263, 48182, 10502938, 7299563, 1346295) were reachable (HTTP 200) but were not read in full for this report; the guidance here relies on general knowledge of AdSense program policies, site eligibility and ads.txt.

## Needs manual review

- Read every policy page (`/privacy`, `/cookies`, `/terms`, `/acceptable-use`, `/security`, `/about`, `/contact`) and confirm it matches how you run the site. They are not legal advice. Depending on where you live, you may be required to name the operator (a person or business) and a postal or email contact. That was deliberately not invented.
- The "Last updated 5 December 2026" dates on policy pages: change them whenever the text changes.
- Tool page facts in `src/lib/format-facts.ts`: they were written carefully but are worth a skim by the owner.
- Whether `/help` should show ads. It is currently excluded.

## Policy compliance gaps still open

- **No custom domain.** The site is on `convero-amber.vercel.app`. See "Domain and DNS requirements": this is the most likely blocker.
- **No contact email.** Without `NEXT_PUBLIC_CONTACT_EMAIL`, support is via public GitHub issues only. Google reviewers and privacy laws generally expect a direct way to contact the site operator. Strongly recommended: REQUIRED before applying in practice.
- **No named operator** on the About or Privacy page (see above).
- **Content depth.** The site is a tool site with modest text. Pages now carry real, specific explanations, but "low value content" rejections are common for tool sites. Nothing more can be verified until Google reviews it.
- **Consent message not yet configured** in the AdSense dashboard (EEA, UK, Switzerland). It must be published before serving ads to those regions.
- **Vercel Hobby plan terms** may not allow a site that shows ads (see "Additional costs").

## Routes eligible for ads

Only when `NEXT_PUBLIC_ADS=1` and a slot ID is set for the placement:

| Route | Placement | Env var for slot |
| --- | --- | --- |
| `/` | `home-mid`, between the category list and the privacy section | `NEXT_PUBLIC_ADSENSE_SLOT_HOME` |
| `/{tool-slug}` for each available tool | `tool-content`, below the explanatory sections and related tools, above the FAQ | `NEXT_PUBLIC_ADSENSE_SLOT_TOOL` |
| `/tools`, `/tools/{live-category}` | Allowed by `isAdRoute`, but no unit is placed there today | none yet |

## Routes excluded from ads

`/convert` (the workspace), `/help`, `/about`, `/contact`, `/privacy`, `/terms`, `/cookies`, `/security`, `/acceptable-use`, every 404 and error page, unknown or planned tool slugs, and any future processing or download screen (not on the allowlist by default). Listed in `AD_EXCLUDED_ROUTES` in `src/lib/ads.ts`.

## Test results

What was actually run on this branch:

- `npm run build`: success, 72 static pages, every route static (○) or SSG (●). [verified]
- `npx tsc --noEmit -p .`: no errors. [verified]
- `npx eslint src`: no errors or warnings. [verified]
- `next start -p 3300` (NODE_ENV=production, no Vercel env), curl:
  - 200 with content: `/`, `/about`, `/contact`, `/privacy`, `/terms`, `/cookies`, `/security`, `/acceptable-use`, `/help`, `/tools`, `/tools/image`, `/png-to-jpg`, `/mp3-to-wav`, `/merge-pdf`, `/json-to-csv`.
  - 404: `/nope`, `/heic-to-jpg`, `/wav-to-mp3`, `/tools/video`.
  - `/robots.txt` 200 text/plain, `/sitemap.xml` 200 application/xml (64 URLs), `/ads.txt` 200 text/plain with the line above.
  - Verification meta tag present; no ad script (ads off by default).
- Build with `VERCEL_ENV=production VERCEL_PROJECT_PRODUCTION_URL=convero-amber.vercel.app NEXT_PUBLIC_ADSENSE_SCRIPT=head`: async AdSense script in the server-rendered `<head>`; canonicals, sitemap and robots use `https://convero-amber.vercel.app`.
- Build with `VERCEL_ENV=preview NEXT_PUBLIC_ADSENSE_SCRIPT=head NEXT_PUBLIC_ADS=1` and test slot IDs: no script and no ad units on `/`, `/png-to-jpg`, `/about`.
- Build with `VERCEL_ENV=production NEXT_PUBLIC_ADS=1` and test slot IDs, in Playwright with Google ad domains blocked: `/` and `/png-to-jpg` render one `<ins class="adsbygoogle">` with the right client and slot, inject the lazy script and push once; `/about` and `/convert` render no unit and load no script; nothing in the head.
- `next dev -p 3301` with `NEXT_PUBLIC_ADSENSE_SCRIPT=head NEXT_PUBLIC_ADS=1`: no ad script, no units, meta tag present.
- Playwright at 390 px wide: no horizontal overflow on `/`, all seven legal pages, `/png-to-jpg`, `/mp3-to-wav`, `/json-to-csv`, `/merge-pdf`, `/create-zip` (one overflow from the new comparison table was found and fixed).
- Measured by the main session (not re-run here): homepage with the head script 464 KB JS and 284 ms TBT; with Google ad domains blocked 203 KB and 113 ms (production build, 4x CPU slowdown, median of 5).
- Not tested: real ads serving (needs approval and real slot IDs), the consent message, behaviour on the live Vercel deployment.

## Remaining external configuration

- Custom domain and DNS (below).
- Vercel environment variables (below), set for the Production environment only.
- AdSense: add site, verify, publish consent message, request review, then create ad units.
- Google Search Console property and sitemap.

## Environment variables required

| Name | Purpose | Example | Required or optional |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public origin for canonicals, sitemap, robots and Open Graph. Set once the custom domain is live. | `https://www.example.com` | Optional on Vercel (falls back to the production `vercel.app` URL); required once a custom domain exists |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Support email shown on the contact page | `support@example.com` | Strongly recommended before applying |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | AdSense publisher ID | `ca-pub-9779361982539537` | Optional (falls back to that ID) |
| `NEXT_PUBLIC_ADSENSE_SCRIPT` | How the script loads: unset or `auto` (lazy, only with ad units), `head` (head tag on every page), `0` (off everywhere) | `head` | Optional |
| `NEXT_PUBLIC_ADS` | Turns ad units on | `1` | Optional; set after approval |
| `NEXT_PUBLIC_ADSENSE_SLOT_HOME` | Ad unit slot ID for the homepage placement | `1234567890` (from your dashboard) | Required for the homepage unit |
| `NEXT_PUBLIC_ADSENSE_SLOT_TOOL` | Ad unit slot ID for the tool page placement | `1234567890` (from your dashboard) | Required for the tool page unit |

`NEXT_PUBLIC_*` values are baked in at build time: redeploy after changing them. `VERCEL_ENV` and `VERCEL_PROJECT_PRODUCTION_URL` are set by Vercel; do not set them yourself.

## AdSense dashboard setup steps

1. **Sites, Add site**: enter the custom domain (not the `vercel.app` address; see below).
2. **Verify ownership**: choose the meta tag method. The tag is already on every page. If the dashboard only offers the code snippet, set `NEXT_PUBLIC_ADSENSE_SCRIPT=head` in Vercel Production, redeploy, and verify. You can remove it again after approval (it costs about 260 KB of JS and 170 ms of blocking time, measured).
3. **ads.txt**: already served at `/ads.txt`. The dashboard may take a few days to show it as found.
4. **Privacy & messaging**: create a European regulations (GDPR) consent message for the EEA, UK and Switzerland, link the privacy policy (`/privacy`), and publish it. This is Google's own certified CMP: no extra code is needed. Optionally also set up the US state regulations message.
5. **Request review** and wait.
6. **Auto ads**: keep Auto ads **off**. Convero's placements are chosen to stay away from the uploader and download buttons, and Auto ads can place ads anywhere, including inside or next to the converter, which risks accidental clicks (a policy issue). If you ever turn it on, use page exclusions and remove the converter area. Note that with the default lazy loading, Auto ads would only run on pages with a unit anyway.
7. **After approval, Ads, By ad unit**: create two display ad units (for example "Convero home" and "Convero tool page"). Copy each `data-ad-slot` number into `NEXT_PUBLIC_ADSENSE_SLOT_HOME` and `NEXT_PUBLIC_ADSENSE_SLOT_TOOL`, set `NEXT_PUBLIC_ADS=1`, and redeploy production.

## Google Search Console setup steps

1. Add a property. A **Domain property** (`example.com`) covers every subdomain and protocol and is verified with a DNS TXT record. A **URL-prefix property** (`https://www.example.com/`) can be verified with an HTML tag or file instead.
2. Verify. For a domain property, add the TXT record Google gives you at your DNS host (in Vercel: Domains, your domain, DNS records).
3. Sitemaps: submit `https://your-domain/sitemap.xml`.
4. Use URL Inspection on the homepage and one tool page to check they are indexable and the canonical matches.

## Domain and DNS requirements

**This is the most likely blocker.** AdSense asks for a site you own and control at the top level. `vercel.app` subdomains are generally not accepted as the site to add, because you do not control the root domain. [assumed from general knowledge; not verifiable here]

1. Buy a domain from any registrar.
2. In Vercel, Project, Settings, Domains, add it. Vercel shows the records to create, typically an `A` record for the apex pointing to Vercel's IP and a `CNAME` for `www` pointing to Vercel's DNS target (use the exact values Vercel shows), or move the domain's nameservers to Vercel.
3. Pick one primary host (apex or `www`) and redirect the other to it in Vercel.
4. Set `NEXT_PUBLIC_SITE_URL` to that primary origin and redeploy, so canonicals and the sitemap use it.
5. Add that domain in AdSense and Search Console.

## Additional costs

- **Domain registration**: a yearly fee that depends on the registrar and extension.
- **Vercel plan**: Vercel's Hobby plan is described by Vercel as for personal, non-commercial use. A site that shows ads may count as commercial use and need the Pro plan. Check Vercel's current fair use and plan terms; this was not verified here.
- AdSense, Search Console and Google's consent message have no fee.

## Exact remaining steps before submitting

1. Merge `claude/adsense-ready` and deploy to production.
2. Buy a custom domain, connect it in Vercel, and set `NEXT_PUBLIC_SITE_URL`. Redeploy.
3. Set `NEXT_PUBLIC_CONTACT_EMAIL` to an address you read. Redeploy.
4. Review the policy pages; add an operator name and contact if your jurisdiction requires it.
5. Check Vercel plan terms for ads on Hobby; upgrade if needed.
6. Check on the live domain: `/ads.txt`, `/robots.txt`, `/sitemap.xml`, the meta tag in the page source, and that the legal pages load.
7. Set up Search Console and submit the sitemap.
8. In AdSense: add the site, verify (meta tag, or `NEXT_PUBLIC_ADSENSE_SCRIPT=head` if required), publish the consent message, keep Auto ads off, request review.
9. After approval: create the two ad units, set the slot env vars and `NEXT_PUBLIC_ADS=1`, redeploy, and check that ads appear only on the allowed routes.

## Update, 5 December 2026 (branch `final-launch-readiness`)

- **Kill switch verified.** A build with `NEXT_PUBLIC_ADSENSE_SCRIPT=0` serves no AdSense script, no ad units and no consent link on `/`, `/jpg-to-png` and `/privacy`. The verification meta tag stays. [verified]
- **Consent choices.** A footer button, "Privacy and cookie choices", reopens Google's consent message (`googlefc.showRevocationMessage`). Where no message is loaded, it falls back to the cookie policy's "Your choices" section. It is shown only when the ad script can load. [verified fallback; the Google message itself needs the dashboard setup]
- **Privacy email.** `NEXT_PUBLIC_PRIVACY_EMAIL` (falls back to `NEXT_PUBLIC_CONTACT_EMAIL`) is shown on the Contact page for privacy, security and legal questions. No address is hardcoded.
- **Cost of head mode measured.** With mobile throttling, it adds about 290 KB of JS and about 150 to 190 ms of blocking time on every page, including policy pages. Use `auto` after approval. See `PERFORMANCE_REPORT.md`.
- **Script isolation.** Ads run in the same origin as the converter. See `SECURITY_REVIEW.md` for the options; do not claim that third-party scripts cannot access files.
