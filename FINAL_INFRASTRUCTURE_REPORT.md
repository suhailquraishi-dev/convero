# Convero: final infrastructure report

Date: 6 December 2026. Branch: `infra/final-setup`. Production: https://convero.online (still serving commit `3a3a555` until this branch is merged and deployed).

Status key: **Done** = configured and verified. **Configured** = set up, verification still needs you. **Pending** = needs your sign-in, decision or approval.

## 1. Summary

| Area | Status | Notes |
|---|---|---|
| Business email (inbound) | Configured | Cloudflare Email Routing for hello@, support@, privacy@. Needs one real test mail from you |
| Contact email on the site | Configured | Vercel env vars set; live on the next production deploy |
| Error monitoring (Sentry) | Done | Test events received on the preview (CONVERO-WEB-1, CONVERO-WEB-2) |
| Analytics (GoatCounter) | Done | Pageview and the full conversion funnel received on the preview; no filenames sent |
| Uptime monitoring (UptimeRobot) | Done | 5 monitors, 5-minute checks, email alerts; test alert sent |
| Bing Webmaster Tools | Done | Site verified, sitemap submitted, 9 URLs submitted |
| Hosting and cost review | Done | Usage well under Hobby limits. Pro upgrade is a pending approval |
| AdSense consent message | Done | Published for convero.online on 6 Dec 2026 |
| Final QA | Done (automated) | 84 of 84 sitemap URLs pass. Real-device checklist below is manual |
| Account security | Pending | Findings and migration steps below. Nothing was changed |

## 2. Configurations

### 2.1 Email (Cloudflare Email Routing)

- Zone `convero.online`, Email Routing enabled.
- Routes: `hello@convero.online`, `support@convero.online`, `privacy@convero.online` forward to `work.suhailquraishi@gmail.com` (destination verified).
- DNS records added by Email Routing: MX `route1/route2/route3.mx.cloudflare.net`, SPF `v=spf1 include:_spf.mx.cloudflare.net ~all`, DKIM `cf2024-1._domainkey`.
- DMARC added: `_dmarc` TXT `v=DMARC1; p=none; adkim=r; aspf=r` (monitor only, so nothing is rejected while sending is set up).
- Existing records were kept: A `@` 216.198.79.1 (Vercel), CNAME `www` (Vercel), Google site verification TXT, Bing CNAME.

**Sending branded mail (outgoing).** Cloudflare Email Routing only receives. To reply as hello@convero.online from Gmail:

1. Pick an SMTP relay with a free tier that allows business use, for example Brevo, SMTP2GO or Resend (check current terms). Add `convero.online` there and add the DNS records it gives you (an extra DKIM record and, usually, an `include:` in the SPF record; keep one SPF record only, merging the includes).
2. In Gmail: Settings, Accounts and Import, "Send mail as", Add another email address, enter `hello@convero.online`, untick "Treat as an alias" if you want replies kept separate, and enter the relay's SMTP host, port 587, username and the relay's SMTP key. You type the key yourself.
3. Gmail sends a confirmation code to hello@, which arrives in the same inbox through the forwarding route.
4. After a few weeks of clean DMARC reports, raise DMARC to `p=quarantine`.

The site does not show any legal operator name or address. None was invented.

### 2.2 Error monitoring (Sentry)

- Org `convero`, project `convero-web` (US region), Developer (free) plan after the 14-day Business trial ends. No card added.
- No Sentry SDK. Convero's own reporter (`src/lib/monitoring.ts`) sends a fixed-shape event to the envelope endpoint.
- Sent: kind of problem, tool, engine, format, size range, error type name, stack frames from convero.online only (no query strings), page path without query, release `convero@<version>+<commit>`, environment, user agent.
- Never sent: error message text (it can quote file names or content), file names, file content, document metadata, typed text, session replay, cookies, IP (scrubbing on).
- Kinds tracked: `app_error`, `conversion_error`, `conversion_rejected`, `out_of_memory`, `engine_load_failed`, `worker_crash`, `worker_timeout`, `unsupported_file`, `download_failed`, `monitoring_test`.
- Sampling: errors 100%, warnings 50%, info 10%. At most 8 reports per page view, repeated kind and tool pairs are dropped.
- Project settings: key rate limit 100 events per hour, IP scrubbing on, data scrubber and default scrubbers on, inbound filters for browser extensions, legacy browsers, localhost and web crawlers. The ChunkLoadError filter is off so engine load failures are kept.
- Manual test: on any page, run `converoMonitoringTest()` in the browser console. It sends one `monitoring_test` event.

### 2.3 Analytics (GoatCounter)

- Site `convero` at https://convero.goatcounter.com, free hosted plan (allowed for small commercial sites).
- No GoatCounter script. `src/components/Telemetry.tsx` builds each count as one image request with `referrerPolicy=no-referrer`.
- Pageviews: path without query, page title, external referrer (origin and path) on the first page view only, campaign tags (`utm_source`, `utm_medium`, `utm_campaign`, `ref`), screen size. Headless automation is flagged (`b=153`) so GoatCounter drops it.
- Events are sent as `event_name/subject` with the remaining values in the title. Every value passes `safeProps` (`src/lib/analytics.ts`): slugs must match `^[a-z0-9][a-z0-9-]{0,47}$`, counts are integers 0 to 10000, size ranges come from a fixed list. Anything else is dropped.
- No cookies, nothing stored on the device, so no consent banner is needed for it. The privacy and cookie pages describe it.

### 2.4 Bing Webmaster Tools

- Verified with the CNAME record `da97f293363cdd32582d6635ddd96a3f` to `verify.bing.com`.
- Sitemap `https://convero.online/sitemap.xml` submitted (status "Processing" at submission).
- URL submission: 9 key URLs submitted. URL inspection showed `/jpg-to-png` as "Not discovered", which is normal before the first crawl.

### 2.5 Uptime monitoring (UptimeRobot)

Account: work.suhailquraishi@gmail.com. Plan: UptimeRobot Free (50 monitors, 5-minute checks; its terms allow commercial use). Better Stack's free tier was rejected because it is for personal use only.

Monitors created, all HTTP(s), 5-minute interval, checked from North America, email alerts for down and up to work.suhailquraishi@gmail.com:

| Name | URL | Current check (6 Dec) |
|---|---|---|
| Home | https://convero.online/ | 200 in 0.13 s |
| JPG to PNG | https://convero.online/jpg-to-png | 200 in 0.14 s |
| Image compressor | https://convero.online/compress-image | 200 in 0.12 s |
| PDF merge | https://convero.online/merge-pdf | 200 in 0.13 s |
| Version endpoint | https://convero.online/api/version | 200 in 1.0 s (cold function) |

Alert test: "Send test notifications" on the Home monitor was sent to the account email; confirm it arrived. For a full down and up test, add a temporary monitor for `https://convero.online/this-page-does-not-exist` (404), wait for the down email, then delete it. Keyword checks (for example `availableTools` on the version endpoint) and SSL expiry alerts need a paid plan.

### 2.6 Hosting (Vercel)

- Team `suhailquraishi-5594s-projects`, project `convero`, **Hobby** plan. Fluid compute on, function region `iad1`, 0.6 vCPU and 1 GB memory.
- Usage for 5 Nov to 5 Dec 2026 against Hobby limits:

| Resource | Used | Hobby limit | Share |
|---|---|---|---|
| Fast Data Transfer | 580 MB | 100 GB | 0.6% |
| Fast Origin Transfer | 134 MB | 10 GB | 1.3% |
| CDN Requests | 35.7K | 1,000,000 | 3.6% |
| Function Invocations | 5.9K | 1,000,000 | 0.6% |
| Active CPU | 7 min | 4 CPU-hrs | 2.9% |
| Provisioned Memory | 0.44 GB-hrs | 360 GB-hrs | 0.1% |
| Image transformations | 0 | 5,000 | 0% |

- Caching: tool pages are static and served from the CDN (`x-vercel-cache: HIT`, `cache-control: public, max-age=0, must-revalidate`). Conversion happens in the browser, so traffic growth costs bandwidth only, not compute. Engines are static assets with long-lived cache.
- Spend controls: Hobby cannot be billed. If a limit is exceeded, the feature pauses (usually for 30 days) instead of charging. Spend Management exists only on Pro.
- No servers, databases or file storage were added.

## 3. Dashboard links

| Service | Link |
|---|---|
| Vercel project | https://vercel.com/suhailquraishi-5594s-projects/convero |
| Vercel usage | https://vercel.com/suhailquraishi-5594s-projects/~/usage |
| Vercel env vars | https://vercel.com/suhailquraishi-5594s-projects/convero/settings/environment-variables |
| Cloudflare Email Routing | https://dash.cloudflare.com/4cab317cc2bce7932c4b5d64f6e16974/convero.online (Email, Email Routing) |
| Cloudflare DNS | https://dash.cloudflare.com/4cab317cc2bce7932c4b5d64f6e16974/convero.online/dns/records |
| Sentry issues | https://convero.sentry.io/issues/?project=4512550767362048 |
| GoatCounter | https://convero.goatcounter.com |
| UptimeRobot | https://dashboard.uptimerobot.com/monitors |
| Bing Webmaster Tools | https://www.bing.com/webmasters/home?siteUrl=https://convero.online/ |
| Google Search Console | https://search.google.com/search-console?resource_id=sc-domain:convero.online |
| AdSense | https://adsense.google.com/adsense/u/0/pub-9779361982539537/home |
| GitHub repo | https://github.com/suhailquraishi-dev/convero |

## 4. Environment variables (Vercel)

All are public `NEXT_PUBLIC_*` values; nothing secret is stored. Changes apply on the next deploy.

| Name | Value | Environments |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://convero.online` | Production |
| `NEXT_PUBLIC_CONTACT_EMAIL` | `hello@convero.online` | Production |
| `NEXT_PUBLIC_PRIVACY_EMAIL` | `privacy@convero.online` | Production |
| `NEXT_PUBLIC_SENTRY_DSN` | Sentry DSN for `convero-web` | Production, Preview |
| `NEXT_PUBLIC_ANALYTICS_PROVIDER` | `GoatCounter` | Production, Preview |
| `NEXT_PUBLIC_GOATCOUNTER_URL` | `https://convero.goatcounter.com/count` | Production, Preview |
| `NEXT_PUBLIC_ADS`, `NEXT_PUBLIC_ADSENSE_SLOT_*` | not set | Only after AdSense approval |
| `NEXT_PUBLIC_ADSENSE_SCRIPT` | not set (head during review) | Set `0` to switch the ad script off |

## 5. Monthly costs

| Item | Cost now | Notes |
|---|---|---|
| Vercel Hobby | $0 | Non-commercial use only (see pending approvals) |
| Cloudflare DNS and Email Routing | $0 | |
| Domain convero.online | Yearly renewal at Cloudflare Registrar | See Cloudflare billing for the exact renewal price |
| Sentry Developer | $0 | 5,000 errors a month; trial ends without charging |
| GoatCounter | $0 | Donation optional |
| UptimeRobot Free | $0 | |
| Bing, Search Console, AdSense | $0 | |
| **Total today** | **$0 a month plus the domain** | |
| After a Vercel Pro upgrade | $20 a month | Includes $20 usage credit; on-demand usage beyond it is billed, with Spend Management available |

## 6. Verified analytics events

Run on the preview `convero-git-infra-final-setup-suhailquraishi-5594s-projects.vercel.app` with a file named `secret-name-test.jpg` and an unsupported file named `passport-scan-private.txt`. Requests seen in the browser:

| Request | Result |
|---|---|
| Pageview `p=/jpg-to-png`, `q=?utm_source=infra-test`, `s=1470,956,2` | Sent, shown in the GoatCounter dashboard |
| `files_added` with `count=1` | Sent, shown in the dashboard |
| `conversion_started/jpg-to-png` with `format=jpg engine=image sizeRange=<1MB` | Sent |
| `conversion_completed/jpg-to-png` with the same values | Sent |
| `download_initiated/png` with `format=png count=1` | Sent |
| File name or content in any GoatCounter or Sentry request | **None found** |

After this test, `files_added` and `download_initiated` were changed to include the tool slug, so popular tools can be read across the whole funnel. Covered by the unit tests; recheck the dashboard after the merge deploy.

Automated checks: `tests/unit/telemetry.spec.ts` (allowlist, dropped file names, own-origin stack frames) and the e2e test "files never leave the browser" (no request body leaves except error reports, no telemetry request contains the sample file name or `%PDF`).

## 7. Monitoring tests

| Test | Result |
|---|---|
| `converoMonitoringTest()` on the preview | Received as CONVERO-WEB-1, level info, environment preview, release `convero@0.2.0+88a14ce`, one stack frame from `/_next/static/...` |
| Envelope POST from the command line | HTTP 200, received as CONVERO-WEB-2 |
| Error report payload inspected | No message text, no file name, no file content |
| Uptime monitors | All 5 reported Up after the first checks (Home 74 ms). Test notification sent to the account email |

The two test issues can be resolved in Sentry once you have seen them.

## 8. Conversion and QA tests

| Check | Result |
|---|---|
| `npm run build` | Passed |
| Unit tests (`npm test`) | 12 passed, including 3 new telemetry tests |
| CI `checks` job on `infra/final-setup` | Passed |
| CI browser jobs (chromium, firefox, webkit, mobile): 52 tools, 8 presets, edge cases | All 4 passed on commit 88a14ce |
| Sitemap audit: 84 URLs | 84 of 84 return 200 without redirect, canonical equals the URL, no noindex |
| `robots.txt` | Allows all, points to the sitemap |
| `/api/version` | `availableTools: 52`, `presetLandingPages: 8` |
| Security headers | HSTS 2 years, CSP `frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'` |
| Preview deploys | `noindex, nofollow` |
| Real conversion on the preview | JPG to PNG completed and downloaded |

**Real-device checklist (manual, about an hour).** On an iPhone with Safari and an Android phone with Chrome:

1. Open https://convero.online, search "compress" and open Compress image.
2. Pick a photo from the camera roll, compress it, download it, and open the result.
3. Merge two PDFs from Files or Drive and open the result.
4. Convert an MP3 to WAV.
5. Turn on airplane mode after a page has loaded and convert another image (offline use).
6. Add a 100 MB or larger file to check the memory warning and that the tab stays alive.
7. Rotate the phone during a conversion; check the layout and that progress continues.
8. Try a password-protected PDF and a renamed non-image file; check the error messages.

## 9. AdSense readiness

- Ads stay inactive: `NEXT_PUBLIC_ADS` is not set, Auto ads stay off.
- Third-party script review: GoatCounter and Sentry run no third-party code (Convero's own code sends the requests). The only third-party script is Google's ad script, which loads in the head during review (`NEXT_PUBLIC_ADSENSE_SCRIPT` unset) for site verification and serves no ads while `NEXT_PUBLIC_ADS` is off. File contents never leave the tab, and the e2e privacy test confirms no request carries file data. Limitation: any script on the page, including Google's, can technically read what the page shows, such as file names in the file list and previews. Convero cannot prevent that inside one page; it is covered in the privacy policy wording and listed in section 13.
- **Consent message published (6 Dec 2026):** Privacy and messaging, European regulations, message "Convero EEA UK CH consent" for `convero.online`: site name "Convero", privacy policy `https://convero.online/privacy`, logo (the site icon), English. Buttons: Consent, **Do not consent (on for all 32 EEA, UK and Swiss countries)**, Manage options. Close (do not consent) off. "Optimise consent message" off, so every visitor gets the same standard message instead of a revenue-optimised variant. Status "Published". It only shows to visitors once ads are switched on.
- **US state regulations message published (6 Dec 2026):** "Convero US states opt-out" for `convero.online`, English, all current and future supported US states, opt-out on, ad partners left at the default (active partners), no restricted data processing per ad request. Google shows its own "Do Not Sell or Share My Personal Information" link to visitors in those states once ads run; a custom link is only possible in Ad Manager, so the site does not add one. The privacy and cookie pages describe the link.
- AdSense sites: `convero.online` and the old `convero-amber.vercel.app` are both listed, status "Getting ready". AdSense still shows ads.txt for convero.online as "Not found" because it has not re-crawled yet; `https://convero.online/ads.txt` returns 200 with the correct line (`google.com, pub-9779361982539537, DIRECT, f08c47fec0942fa0`). It updates on its own within a few days. The old vercel.app site can be deleted from AdSense once convero.online is approved.
- After approval: create two display ad units, set `NEXT_PUBLIC_ADSENSE_SLOT_HOME`, `NEXT_PUBLIC_ADSENSE_SLOT_TOOL`, `NEXT_PUBLIC_ADS=1` and `NEXT_PUBLIC_ADSENSE_SCRIPT=auto`, deploy to a preview, run the e2e privacy test and check the consent message from an EU VPN, then promote.

## 10. Account security

Nothing was changed. Findings:

| Account | Signed in as | Finding | Recommended step |
|---|---|---|---|
| Vercel | Personal account (verification codes go to suhail.quraishi@essentiallysports.com) | Sensitive actions send codes to the **employer** address; no 2FA enabled | Settings, Authentication: add work.suhailquraishi@gmail.com, make it primary, remove the employer address, then enable 2FA (authenticator app or passkey) |
| GitHub `suhailquraishi-dev` | Owner of the repo | Sudo codes went to the employer address | Settings, Emails: add and verify the personal address, set it as primary, remove the employer address; confirm 2FA and save recovery codes offline |
| Cloudflare | Personal | Holds the domain and DNS | Confirm 2FA is on and recovery codes are saved |
| Sentry, GoatCounter, UptimeRobot | work.suhailquraishi@gmail.com | New accounts | Turn on 2FA in each |
| Google (Search Console, AdSense) | AdSense owner is businesswithsuhail@gmail.com (work.suhailquraishi@gmail.com has no AdSense access) | Domain and payouts | Confirm 2-Step Verification and a recovery phone; optionally add work.suhailquraishi@gmail.com as an AdSense user |
| Bing Webmaster Tools | Microsoft account | | Confirm 2FA |

Why it matters: if you leave the employer, codes to that address stop and you could lose access to the domain's hosting and code.

## 11. Remaining manual actions

1. Confirm the UptimeRobot test alert email arrived (check spam), and turn on 2FA in UptimeRobot.
2. Send one email each to hello@, support@ and privacy@convero.online from another address and confirm they arrive; check Cloudflare Email Routing, Activity log.
3. Optional: set up branded sending (section 2.1).
4. Account security steps in section 10.
5. Real-device checklist in section 8.

## 12. Pending approvals

| Decision | Recommendation |
|---|---|
| Merge the PR for `infra/final-setup` into `main` (deploys monitoring, analytics, contact emails) | Approve after CI passes |
| Upgrade Vercel to Pro ($20 a month) | Needed before ads go live: Vercel's Hobby terms allow non-commercial use only, and a site earning ad revenue is commercial. Not needed while ads are off |
| Change account emails and 2FA (section 10) | Approve and do it yourself |

## 13. Security limitations

- GoatCounter and Sentry see the visitor's IP address and user agent when a request arrives (as any server does). GoatCounter does not store the IP; Sentry is set to scrub it.
- Error reports include the page path and user agent. Tool paths reveal which tool was used, not the file.
- Stack frames point to minified code; source maps are not uploaded, so reports are less readable but nothing extra is exposed.
- Sentry free plan: 30 days of retention, one user, no SLA. Rate limit 100 events an hour, so a large outage is sampled.
- UptimeRobot free checks every 5 minutes, so a short outage may be missed.
- Google's ad script runs in the page (head) during review and on ad pages after approval. It can technically read what the page shows, including file names in the list and image previews. Convero does not send file data to it, but cannot sandbox it. To remove this risk entirely, set `NEXT_PUBLIC_ADSENSE_SCRIPT=0` on tool pages after approval or keep ads to pages without the file workspace.
- Vercel Hobby has no spend controls and no WAF beyond basics; a traffic spike pauses features rather than billing.
- DMARC is `p=none` (monitor only) until outgoing mail is set up.

## 14. Rollback procedure

1. **Bad deploy:** Vercel, project `convero`, Deployments, choose the last good production deployment, then "Instant Rollback". Takes seconds, no rebuild.
2. **Code revert:** revert the merge commit on a new branch, open a PR, merge after checks. Never force push to `main`.
3. **Switch off analytics:** remove `NEXT_PUBLIC_ANALYTICS_PROVIDER` (or `NEXT_PUBLIC_GOATCOUNTER_URL`) and redeploy. The privacy page switches back automatically.
4. **Switch off error reports:** remove `NEXT_PUBLIC_SENTRY_DSN` and redeploy, or disable the client key in Sentry (Project, Client Keys) to stop it at once without a deploy.
5. **Switch off ads:** set `NEXT_PUBLIC_ADSENSE_SCRIPT=0` and remove `NEXT_PUBLIC_ADS`, then redeploy.
6. **Email:** disable a route in Cloudflare Email Routing; DNS records stay.

## 15. Launch readiness

| Gate | Status |
|---|---|
| Site live, HTTPS, canonical domain, sitemap, robots | Ready |
| Search engines (Google, Bing) | Ready |
| Error monitoring | Ready (live after merge) |
| Analytics and privacy disclosures | Ready (live after merge) |
| Contact emails | Ready after merge and one inbound test |
| Uptime alerts | Ready |
| Ads | Not active, by design. EU and US state messages are published; still needs AdSense approval, the Vercel Pro decision and a privacy retest |

**Verdict:** ready for a public launch without ads once the PR is merged. Ads come later, after the steps in sections 9 and 12.
