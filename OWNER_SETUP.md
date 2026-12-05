# Owner setup

Everything here needs your accounts, money or decisions, so none of it was done for you. Prices are typical list
prices as of late 2026; check them before buying.

## 1. Merge and deploy

1. Open a pull request from `final-launch-readiness` into `main`. It already contains `claude/seo-intent`, so there is no need to merge that branch separately.
2. Wait for the CI checks and the Vercel preview. The preview is not indexed.
3. Click through the preview: a tool, a preset, a hub, search (Ctrl+K), and a download on your phone.
4. Merge. Vercel deploys `main` to production.

## 2. Make failed builds impossible to deploy

1. GitHub: Settings, then Branches, then add a rule (ruleset) for `main`.
2. Require a pull request before merging.
3. Require status checks to pass, and select `checks` and each `browsers` job from the CI workflow. They appear after the first CI run.
4. Vercel already refuses to deploy a failing `next build`. With the rule above, code that fails lint, types or tests can't reach `main`.

## 3. Environment variables (Vercel: Project, then Settings, then Environment Variables)

Set these for **Production**. Add values to Preview only where noted.

| Variable | Required | Value | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yes, once you have a domain | `https://yourdomain.com` | Canonicals, sitemap, robots and Open Graph. Without it, the vercel.app host is used |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Strongly recommended | A mailbox you read | Shown on the Contact page; also receives tool requests |
| `NEXT_PUBLIC_PRIVACY_EMAIL` | Optional | e.g. `privacy@yourdomain.com` | For privacy, security and legal questions. Falls back to the contact email |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | No | `ca-pub-9779361982539537` | Already the default |
| `NEXT_PUBLIC_ADSENSE_SCRIPT` | No | unset (`head`) during review; `auto` after approval; `0` to switch ads off | Kill switch: set `0` and redeploy |
| `NEXT_PUBLIC_ADS` | Only after approval | `1` | Turns on the ad units |
| `NEXT_PUBLIC_ADSENSE_SLOT_HOME`, `NEXT_PUBLIC_ADSENSE_SLOT_TOOL` | Only after approval | Ad unit IDs from AdSense | Each placement renders only with its ID |
| `NEXT_PUBLIC_ANALYTICS_PROVIDER` | Only when analytics is set up | `GoatCounter` (set) | Turns on event sending **and** the analytics section of the privacy page |
| `NEXT_PUBLIC_GOATCOUNTER_URL` | With the provider | `https://convero.goatcounter.com/count` (set) | Counting endpoint. Must be an `https://<code>.goatcounter.com/count` URL; anything else turns counting off |
| `NEXT_PUBLIC_SENTRY_DSN` | Optional | The Sentry project DSN (set) | Turns on privacy-safe error reports and the Error reports section of the privacy page. Unset it and redeploy to switch reports off |

`VERCEL_ENV` and `VERCEL_PROJECT_PRODUCTION_URL` are set by Vercel. Nothing secret is needed: every variable above is public by design.

## 4. Domain and DNS (about $10 to $15 a year)

1. Buy a domain from any registrar (for example Cloudflare Registrar, Porkbun or Namecheap).
2. Vercel: Project, then Settings, then Domains, then add `yourdomain.com` and `www.yourdomain.com`. Create the DNS records Vercel shows (an A record for the apex, a CNAME for www).
3. Make one of them primary and have the other redirect to it. Also redirect `convero-amber.vercel.app` to the domain if Vercel offers it for your plan.
4. Set `NEXT_PUBLIC_SITE_URL` to the primary domain and redeploy.
5. Check: the sitemap, robots and canonical URLs now show the new domain (see `SEO_VERIFICATION.md`).
6. AdSense: add the new domain under Sites. `ads.txt` is served automatically.

## 5. Email (free to about $1 a month)

- **Cheapest:** forward `hello@` and `privacy@` to your existing inbox with Cloudflare Email Routing or ImprovMX (free tiers).
- **To send from the domain:** Zoho Mail or Google Workspace (paid).
- Put the addresses in `NEXT_PUBLIC_CONTACT_EMAIL` and `NEXT_PUBLIC_PRIVACY_EMAIL`. Never use an address you do not read.

## 6. Legal identity

- The policy pages do not name an operator. Depending on where you live and where your users are, the law may require a name (person or business) and a contact address on the About, Privacy or Terms pages.
- Decide what to publish, then edit `src/app/about/page.tsx`, `src/app/privacy/page.tsx` and `src/app/terms/page.tsx`. Update the "Last updated" dates when you do.
- This is not legal advice; ask someone qualified if unsure.

## 7. Google Search Console (free)

1. Go to search.google.com/search-console, then Add property, then **Domain**, and enter `yourdomain.com`.
2. Add the TXT record it gives you at your DNS provider, wait, then click Verify.
3. Sitemaps: submit `https://yourdomain.com/sitemap.xml`.
4. URL Inspection: test `/`, `/jpg-to-png`, `/compress-image-to-100kb` and `/png-converter`, and request indexing.
5. After 2 to 4 weeks, check Pages (indexing) and Core Web Vitals.

## 8. AdSense

1. Keep the current setup during review. The head script is on, and `NEXT_PUBLIC_ADS` is unset.
2. Privacy & messaging: create and publish a **European regulations** consent message (EEA, UK, Switzerland) and, if you want, a US state regulations message. The footer link "Privacy and cookie choices" reopens it.
3. Keep **Auto ads off**. Manual units keep ads away from the converter, policy pages and errors.
4. After approval:
   - create two display units;
   - set `NEXT_PUBLIC_ADSENSE_SLOT_HOME`, `NEXT_PUBLIC_ADSENSE_SLOT_TOOL`, `NEXT_PUBLIC_ADS=1` and `NEXT_PUBLIC_ADSENSE_SCRIPT=auto`;
   - redeploy.
5. **Hosting plan:** Vercel's Hobby plan is for non-commercial use. A site that shows ads is generally commercial, so plan on **Vercel Pro (about $20 a month)** before turning ads on. Check Vercel's current fair-use terms.

## 9. Analytics (optional; $0 to about $9 a month)

GoatCounter is built in (`src/components/Telemetry.tsx`): no third-party script is loaded, each count is one image request built by Convero's own code, and no cookies are set. Set `NEXT_PUBLIC_ANALYTICS_PROVIDER=GoatCounter` and `NEXT_PUBLIC_GOATCOUNTER_URL`, then redeploy. The privacy page then describes it automatically. Event values pass an allowlist (`safeProps` in `src/lib/analytics.ts`), so file names and free text are dropped. To switch to another provider later, define `window.converoAnalytics` for it instead and keep the allowlist.

## 10. Real-device testing (free, about an hour)

On an iPhone (Safari) and an Android phone (Chrome):

1. Convert a photo from the camera roll (HEIC on iPhone should show "not supported" plainly).
2. Compress it to 100 KB.
3. Merge two PDFs.
4. Turn on airplane mode after a tool page loads, and convert again.
5. Download, and open the file.

Note anything odd. Offline on iOS is the one result the automated tests could not confirm.
