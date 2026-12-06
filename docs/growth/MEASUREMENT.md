# Measurement: statistics, channels, funnels and Google Ads conversions

Code: `src/components/Telemetry.tsx`, `src/lib/attribution.ts`, `src/lib/google-ads.ts`, `src/lib/analytics.ts`. Tests: `tests/unit/attribution.spec.ts`, `tests/e2e/measurement.spec.ts`, `tests/e2e/isolation.spec.ts`.

## What is counted, and where

Nothing is counted unless all of these hold (`countingAllowed`):

| Rule | Why |
|---|---|
| Production build (`VERCEL_ENV=production`) | Previews and local builds never count. The GoatCounter variables can stay on Preview: they are ignored there. |
| Host is exactly the site host from `NEXT_PUBLIC_SITE_URL` (`convero.online`) | The `convero-amber.vercel.app` address does not count. |
| Browser not marked internal at `/internal` | Your own visits and tests. Set it once per browser and device. |
| Not an automated browser (`navigator.webdriver`) | Playwright, Lighthouse and similar. |

Counting runs on the site's pages only. The converter (`app.convero.online`) sends nothing itself: it passes cleaned events to the page.

## Reading GoatCounter

| Path pattern | Meaning |
|---|---|
| `/jpg-to-png` | Pageview. Referrer and campaign tags on the first pageview of a visit. |
| `conversion_completed/jpg-to-png` | Every event, with fields and `channel=` in the title. |
| `funnel/<channel>/1-landed` | Visits that arrived through this channel. Title: source, landing page, campaign. |
| `funnel/<channel>/2-file-added` | Of those visits, how many added a file (or used a sample). |
| `funnel/<channel>/3-converted` | How many completed at least one conversion. |
| `funnel/<channel>/4-downloaded` | How many started a download after a conversion. This is the primary acquisition event. |

Channels: `google-ads`, `paid-other`, `organic-search`, `ai-assistant`, `social`, `email`, `campaign`, `referral`, `direct`.

A visit is one tab from its first page until it is reloaded or closed. Nothing is stored, so a reload starts a new visit. Each funnel step counts once per visit. Conversion rate for a channel = `4-downloaded` / `1-landed` for the same channel and period.

How a channel is chosen (first match wins): Google Ads click id (`gclid`, `gbraid`, `wbraid`, `gad_source`) or `utm_medium=cpc` with `utm_source=google`; other paid `utm_medium`; email; social; referring host (AI assistants, search engines, social sites, then any other site as referral); a `utm_source` without referrer; otherwise direct.

Tag your own links: `?utm_source=<site>&utm_medium=<referral|social|email>&utm_campaign=<name>`. Google Ads auto-tagging adds `gclid` by itself.

## Google Ads conversion tracking

Off until both variables are set. When on, the Google tag loads on the site's pages only (never in the converter), in production on the canonical host, not for internal browsers.

| Setting | Value |
|---|---|
| Conversion | One per visit, sent when a download starts after a conversion completed in the same visit |
| Data sent | That the conversion happened, page address, Google's click details. No file, file name, format or tool. |
| Consent defaults | EEA, UK, Switzerland: all denied until Google's consent message updates them. Elsewhere: ad storage granted. |
| Remarketing | Off for this tag (`allow_ad_personalization_signals: false`) |
| Redaction | `ads_data_redaction` on, so click ids are removed from requests while ad storage is denied |

### Owner steps to switch it on (no spending involved)

1. Google Ads, Goals, Conversions, New conversion action, Website, set up manually: name "Download after conversion", category "Download", value "Don't use a value", count "One", click-through window 30 days, attribution "Data-driven".
2. Choose "Use Google tag" and copy the tag ID (`AW-…`) and the conversion label.
3. Vercel, Project, Environment Variables, Production only: `NEXT_PUBLIC_GOOGLE_ADS_ID` and `NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL`. Redeploy production.
4. AdSense, Privacy and messaging: confirm the European regulations message is published and that Google consent mode is on for it.
5. Check with Google Tag Assistant on `https://convero.online/jpg-to-png?gclid=test`: one `conversion` hit after converting and downloading, none before.
6. Campaigns stay paused until you approve a budget.

## Automated end-to-end check

`npm run test:ads` builds the site as production would be, with test IDs (`AW-123456789`), and runs `tests/e2e/google-ads.spec.ts` in Chromium. Google's tag and GoatCounter are replaced by empty responses, so nothing is sent to either. It checks:

- Consent defaults (EEA, UK, Switzerland fully denied, 32 regions, `wait_for_update`), redaction and `allow_ad_personalization_signals: false` are set before the tag is configured and before Google's script arrives.
- No conversion on landing, on adding a file or on converting; exactly one after the download; none for a second download in the same visit. The conversion carries only `send_to`.
- The funnel is attributed to `google-ads` with each step once, and no file name or click id is sent anywhere.
- The converter frame never has the tag; a browser marked at `/internal` loads nothing.

What it cannot check: that Google records the conversion and shows the consent message in the EEA. Those need the real IDs and the Tag Assistant step above.

## Checking it yourself

- `/internal` shows whether this browser is counted and why not.
- In production, the browser's Network tab shows `convero.goatcounter.com/count` requests (images). With Google Ads on, also `googletagmanager.com` and one `googleadservices.com` conversion request after a download.
- Inside the converter's frame, the Network tab shows requests to its own origin only.
