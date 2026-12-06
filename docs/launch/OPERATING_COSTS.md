# Operating costs

Prices read from the providers' own pages on 6 December 2026, except where marked. Rupee figures use about ₹87 to the US dollar (approximate; your card's rate and any foreign-transaction fee will differ).

## What Convero uses today

| Service | Plan now | Price now | Source |
|---|---|---|---|
| Vercel (hosting) | Hobby | $0 | https://vercel.com/pricing |
| Cloudflare (DNS, email routing) | Free | $0; Free includes DNS | https://www.cloudflare.com/plans/ |
| GoatCounter (statistics) | Hosted, free | $0. "Offered for free for reasonable public usage"; small-to-medium business use is allowed. Donations optional. | https://www.goatcounter.com/ |
| Sentry (error monitoring) | Developer | $0: 1 user, 5,000 errors a month | https://sentry.io/pricing/ |
| GitHub (code, CI) | Free | $0 (public repository Actions minutes are free) | not rechecked |
| Google Search Console, Bing Webmaster Tools | | $0 | |
| Domain `convero.online` | | Renewal price set by your registrar; `.online` renewals are often much higher than the first year. Check the registrar's renewal price now. | not verified |

## What changes for launch

Vercel's terms limit Hobby to personal, non-commercial use (Terms of Service and fair use guidelines). A site that shows AdSense ads and runs paid Google Ads is commercial use. The safe position is to move the project to Pro before ads earn money or paid campaigns start.

| Vercel Pro (from https://vercel.com/pricing) | |
|---|---|
| Price | $20 a month, includes 1 developer seat and $20 of usage credit |
| Included | 1 TB Fast Data Transfer a month, 10M CDN requests a month |
| Overage | Fast Data Transfer from $0.15 per GB; CDN requests from $2 per 1M; function invocations $0.60 per 1M |
| Viewer seats | Unlimited, free |

Convero's pages are static and conversions run in visitors' browsers, so server usage per visitor is tiny. At 1,000 users a month (say 5,000 page views and 5 MB per visit including engines), transfer is about 25 GB: well inside the included amounts.

## Monthly estimate

| | Now (Hobby) | Launch (recommended) | At 10,000 users a month |
|---|---|---|---|
| Hosting | $0 | $20 (about ₹1,740) | $20 |
| DNS, email routing | $0 | $0 | $0 |
| Statistics | $0 | $0 (optional donation) | $0; above "reasonable" use, self-host or use a paid tool |
| Error monitoring | $0 | $0 | $0 unless errors exceed 5,000 a month; Team is $26 a month billed annually |
| Domain | registrar renewal ÷ 12 | same | same |
| Total recurring | about $0 plus domain | about ₹1,750 a month plus domain | about ₹1,750 a month plus domain |

One-off: Google Ads experiment ₹5,000 including about 18% GST (see `GOOGLE_SEARCH_CAMPAIGN.md`). GST on Google Ads in India is from Google's tax help page; the India section was read from a summary, not verbatim, so check it in your billing settings.

## Not needed now

No database, storage, server functions or paid analytics: files are never uploaded, so costs do not grow with file sizes. Supabase is not used.

## Sources

- https://vercel.com/pricing
- https://vercel.com/terms and https://vercel.com/docs/limits/fair-use-guidelines (Hobby: personal, non-commercial use)
- https://www.cloudflare.com/plans/
- https://www.goatcounter.com/
- https://sentry.io/pricing/
- https://support.google.com/google-ads/answer/2375370 (taxes by country)
