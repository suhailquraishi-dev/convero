# Manual actions for the owner

Things only you can do: they need your accounts, your identity, payment or a decision. I will never ask for passwords or codes. Tick each box when done. Order: top to bottom.

## 1. Account security (do first, about 1 hour)

- [ ] **Vercel**: turn on two-factor authentication (Account Settings, Authentication). It was off when checked during this work.
- [ ] **GitHub**: two-factor on; check Settings, Applications and Personal access tokens, remove any you do not use.
- [ ] **Google account** used for Search Console, AdSense and Ads: 2-Step Verification on, preferably with a passkey or security key; check the recovery phone and email.
- [ ] **Cloudflare**: two-factor on; check Members has only you.
- [ ] **Domain registrar** for `convero.online`: two-factor on, registrar lock on, auto-renew on with a valid card.
- [ ] **GoatCounter** and **Sentry**: two-factor on.
- [ ] Store all recovery codes in a password manager, not in email or the repository.
- [ ] Vercel, Project, Environment Variables: confirm no secret is in a `NEXT_PUBLIC_` variable (they are public by design). Today they hold only public IDs.

## 2. Merge and check (needs your approval per pull request)

- [ ] Review and approve, in order: converter isolation, measurement, robustness, SEO and sharing, launch docs.
- [ ] After each merge: production deploys; I check it and report. If anything breaks, Vercel Instant Rollback restores the previous deployment in one click (Deployments, the previous one, Promote / Instant Rollback).
- [ ] Vercel, Project, Domains: `app.convero.online` shows "Valid Configuration" (it showed "Invalid Configuration" right after it was added; the certificate and DNS already work).

- [ ] **CI in two-origin mode and the Google Ads check** (you chose to add the token scope). The token git uses on this Mac (saved in the macOS keychain) cannot change workflow files. On github.com: your photo, Settings, Developer settings, Personal access tokens. For a classic token tick `workflow`; for a fine-grained token give this repository "Workflows: Read and write". Keep the same token so nothing on this Mac changes, then tell me: I push the ready branch `ci-two-origins` and open its pull request. It makes CI build the site and converter on two origins, as in production, and run `npm run test:ads` on every pull request.

## 3. Commercial hosting (before ads earn money or campaigns start)

- [ ] Vercel's Hobby plan is for personal, non-commercial use. With AdSense ads and paid Google Ads, move the project to **Vercel Pro** ($20 a month; see `OPERATING_COSTS.md`). This is a purchase: your decision, your card.
- [ ] After upgrading: set a spend limit in Vercel (Settings, Billing, Spend Management) so usage beyond the included credit cannot surprise you.

## 4. Operator identity (needed for Google Ads, AdSense payments and trust)

The site does not currently say who runs it. Google Ads advertiser verification and AdSense payee details need a real person or business.

- [ ] Decide the operator: your name as an individual, or a business (sole proprietorship, LLP or company).
- [ ] Tell me the name, city and country to show (no street address needed) and I will add an "Operated by" line to About, Terms and Privacy in a small pull request.
- [ ] Optional: a GSTIN if you register for GST; giving it to Google Ads may change how GST is charged.
- [ ] Keep `NEXT_PUBLIC_CONTACT_EMAIL` and `NEXT_PUBLIC_PRIVACY_EMAIL` pointing to inboxes you read; send one test email to each.

## 5. Google Ads account and billing (no spending until you enable a campaign)

- [ ] Create the Google Ads account with the same Google account as AdSense and Search Console. Choose Expert mode and "create an account without a campaign" so nothing starts spending.
- [ ] Billing country India, currency INR, your payment method. Choose automatic or manual payments; note that 18% GST is added to Ads purchases in India.
- [ ] Complete advertiser verification when Google asks (it asks for the operator's identity documents; do this yourself).
- [ ] Link Search Console to Ads (Tools, Linked accounts).
- [ ] Create the conversion action "Download after conversion" exactly as in `docs/growth/MEASUREMENT.md`, then send me the `AW-` ID and the conversion label (these are public IDs, not secrets), or set them yourself in Vercel (Production only): `NEXT_PUBLIC_GOOGLE_ADS_ID`, `NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL`. Redeploy.
- [ ] Check with Google Tag Assistant: one conversion after convert and download, none before. The site side is already tested automatically (`npm run test:ads`, see `docs/growth/MEASUREMENT.md`); this step confirms Google receives it with your real IDs.
- [ ] Build the campaigns from `GOOGLE_SEARCH_CAMPAIGN.md` **paused**. Enable them only when you are ready; that is the moment money is spent.

## 6. Consent and privacy

- [ ] AdSense, Privacy and messaging: the European regulations message is published and Google consent mode is on; the US state regulations message is published (done earlier; recheck after the Ads tag goes live).
- [ ] Open the site through a UK or EU VPN once: the consent message must appear before ads load.

## 7. Statistics hygiene

- [ ] Open `https://convero.online/internal` on every browser and device you use and press "Exclude this browser".
- [ ] Optional: in Vercel, change the GoatCounter variables from "Production and Preview" to "Production" only. The code already ignores previews, so this is tidiness, not a fix.

## 8. Real devices and outreach

- [ ] Run `REAL_DEVICE_TEST_PLAN.md` on at least one low-memory Android phone and one iPhone; send me the results table.
- [ ] Approve and submit the first directory listings from `FIRST_20_DIRECTORIES_AND_BACKLINKS.md` under your own accounts.

## Later (not now)

- Subscriptions, accounts and new tools stay frozen.
- Search Console: check after about two weeks that Google has re-read the sitemap (93 URLs) and that pages show as indexed.
