# Launch work: review summary

Date: 6 December 2026. Everything below is merged to `main` and live on `https://convero.online` (production build `b7d77a9`). Nothing was spent, no campaign was created, no paid plan was bought and nothing was submitted to directories.

## At a glance

| # | Priority | Status | Where to look |
|---|---|---|---|
| 1 | Separate production, preview and internal analytics | Done, live | `src/lib/attribution.ts`, `/internal` |
| 2 | Privacy-conscious attribution and per-visit funnels | Done, live | `src/components/Telemetry.tsx`, `docs/growth/MEASUREMENT.md` |
| 3 | Google Ads conversion tracking with consent | Done, switched off until you add two IDs | `src/lib/google-ads.ts` |
| 4 | Isolate file processing from ads and measurement | Done, live | converter on `app.convero.online` |
| 5 | Stronger CSP without breaking engines | Done, live | `next.config.ts` |
| 6 | Real-device testing for Android and iPhone | Plan ready, needs your phones | `REAL_DEVICE_TEST_PLAN.md` |
| 7 | Low memory, error screens, recovery | Done, live | `src/lib/device.ts`, `src/app/error.tsx` |
| 8 | Technical SEO and sitemap | Done, live | `src/proxy.ts`, `/sitemap.xml` |
| 9 | Simple sharing | Done, live | `src/components/ShareButton.tsx` |
| 10 | First 20 directories and backlinks | List ready, nothing submitted | `FIRST_20_DIRECTORIES_AND_BACKLINKS.md` |
| 11 | Google Search campaign plan | Plan ready, nothing created | `GOOGLE_SEARCH_CAMPAIGN.md` |
| 12 | Hosting and service pricing | Done | `OPERATING_COSTS.md` |
| | Manual actions checklist for you | Ready | `OWNER_ACTIONS.md` |

## Pull requests (all merged with your approval)

| PR | Merge commit | What it did |
|---|---|---|
| #8 Converter on its own origin | `5f74ff9` | Priorities 4 and 5 |
| #9 Measurement | `cea935f` | Priorities 1, 2 and 3 |
| #10 Robustness | `2e9c5f3` | Priority 7 |
| #11 SEO and sharing | `0ae5359` | Priorities 8 and 9 |
| #12 Launch docs | `b7d77a9` | Priorities 6, 10, 11, 12 and the owner checklist |

Every pull request passed all 12 CI checks before merging. No force pushes.

## What changed, in plain words

### Measurement (1, 2, 3)
- Visits are counted only on the live site at `convero.online`. Previews, the `vercel.app` address, local builds, automated test browsers and browsers you mark at `/internal` send nothing.
- Each visit gets a channel (Google Ads, organic search, AI assistant, social, email, referral, direct and so on) worked out from the link it arrived by. It is kept in memory only: no cookie, no stored ID.
- A funnel per visit: landed, added a file, converted, downloaded. Each step counts once per visit. Shows in GoatCounter as `funnel/<channel>/<step>`.
- Google Ads conversion = a download started after a completed conversion in the same visit, one per visit. Consent Mode v2 is set up (denied by default in the EEA, UK and Switzerland), remarketing is off. The Google tag stays off until you set `NEXT_PUBLIC_GOOGLE_ADS_ID` and `NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL`.
- No file contents, file names or other sensitive data are ever sent anywhere.

### Isolation and security (4, 5)
- The converter now runs on its own site, `app.convero.online`, inside a frame. Ads, statistics and the Google tag run only on the main pages and cannot see into the converter.
- The converter has a strict security policy: it can talk only to itself, and it is not indexed by search engines.
- Main pages got extra protections (no plugins, no foreign forms, no embedding by other sites, https upgrade). A full script allowlist was not added on main pages because Google's ad scripts come from many hosts and a wrong list would silently break ads; files never reach those pages.

### Robustness (7)
- Phones reporting 2 GB of memory or less get a warning before large files and smaller previews.
- Friendly error screens with "Try again" and "Reload", reported to monitoring.
- If the converter does not load in 15 seconds or stops responding for 30 seconds, a "Reload converter" button appears.

### SEO and sharing (8, 9)
- Addresses with capitals (for example `/JPG-to-PNG`) now redirect once to the lowercase page instead of showing a 404.
- Sitemap: 93 addresses, all lowercase, none of the converter or `/internal` pages.
- A Share button next to the favourite button on tool pages: phone share sheet on touch devices, copy link elsewhere. The link is clean (no settings or file names).

### Bugs found and fixed along the way
- Files disappeared when switching format in Safari private browsing. Fixed.
- The converter frame did not load in Safari on local test builds. Fixed (production was not affected).

## Checked on the live site after merging

- Converter security rules and noindex on `app.convero.online`: tests passed.
- Redirects both ways between the main site and the converter site: correct.
- No third-party scripts inside the converter: confirmed.
- Conversions: 26 tests passed against production (images, PDF and more).
- Recovery and isolation: 7 tests passed against production.
- SEO, share, recovery and isolation together: 22 tests passed against production.
- `/JPG-to-PNG`, `/Tools/Image`, `/Resize-Image?width=640&height=480` all return 308 to the lowercase page with the query kept.
- A real visit sent a pageview and funnel step to GoatCounter; no Google tag loaded (correct while it is off).
- `/internal` works and is not indexed.

## Known limits

- Desktop Safari on this Mac fails 14 tests about WebP and a few audio and image tools. They fail the same way on the old `main`, so they are not caused by this work. CI on Linux passes everything. The real-device plan covers real iPhones.
- CI builds the site and converter on one address because the GitHub token here cannot change workflow files. The two-address CI change is in `ci-two-origins.patch` for you to apply.
- Google needs about two weeks to re-read the sitemap. Check Search Console then.
- `VERIFICATION_REPORT.md` was written before the merges and still says "not yet merged". This summary is the up-to-date status.

## What only you can do (full list in `OWNER_ACTIONS.md`)

1. **Account security**: two-factor on Vercel (it was off), GitHub, Google, Cloudflare, domain registrar, GoatCounter and Sentry.
2. **Commercial hosting**: move Vercel from Hobby (non-commercial only) to Pro, $20 a month, before ads earn or campaigns start. Set a spend limit.
3. **Operator identity**: decide whether you or a business runs the site; send me the name, city and country and I will add an "Operated by" line.
4. **Google Ads**: create the account without a campaign, set up billing (18% GST applies in India), complete verification, create the "Download after conversion" action, and add the two IDs in Vercel.
5. **Consent**: confirm the EU and US state consent messages are published in AdSense; check once from a UK or EU VPN.
6. **Statistics**: open `https://convero.online/internal` on each of your browsers and phones and exclude them.
7. **CI**: apply `ci-two-origins.patch` (optional, recommended).
8. **Real devices and outreach**: run the device test plan on one low-memory Android phone and one iPhone; approve directory submissions.

## Costs (details in `OPERATING_COSTS.md`)

- Today: about $0 a month plus the domain.
- At launch: about ₹1,750 a month (Vercel Pro) plus the domain. Statistics, error monitoring and DNS stay free at this size.
- Ads test: ₹5,000 total including about ₹763 GST, over 21 days (India ₹150 a day, English markets ₹50 a day), with stop rules in the campaign plan.
