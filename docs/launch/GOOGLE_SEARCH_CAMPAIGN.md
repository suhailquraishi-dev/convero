# Google Search Ads experiment: ₹5,000

Status: plan only. No account, campaign, payment method or budget has been created or changed. Campaigns go live only after your approval.

## Goal and success measure

- Question to answer: does paid search bring visitors who complete a conversion and download the result, and at what cost?
- Primary conversion: "Download after conversion" (one per visit; a download started after a conversion completed in the same visit). Set-up steps: `docs/growth/MEASUREMENT.md`.
- Read-out after the budget is spent: cost per primary conversion, by ad group and country, compared with the same funnel for organic visits in GoatCounter (`funnel/google-ads/*` against `funnel/organic-search/*`).
- Not a goal: AdSense revenue from paid visitors. Do not judge the test on ad earnings.

## Budget

| Item | Amount |
|---|---|
| Total you pay | ₹5,000 |
| GST at 18% (charged by Google India on Ads purchases unless a GSTIN is given; confirm on your billing page) | about ₹763 |
| Media spend | about ₹4,237 |
| Duration | 21 days |
| Daily budgets | Campaign IN ₹150, Campaign EN ₹50 (₹200 a day; Google may spend up to 2x on a single day but not more than the monthly limit) |

Stop rule: pause any ad group that spends ₹600 with zero primary conversions. Pause everything if the cost per primary conversion is above ₹60 after ₹2,500 spent.

## Campaigns

Both: Search only (untick Display Network and Search Partners), manual CPC or Maximise clicks with a max CPC cap for the first week (no conversion data yet), then Maximise conversions only if 15 or more conversions arrive. Language English. Location option: "Presence: people in or regularly in your included locations". Ad schedule: all hours. Devices: all, check mobile share in week 1.

| Campaign | Locations | Daily | Max CPC cap (starting point) | Why |
|---|---|---|---|---|
| IN: Convero India | India | ₹150 | ₹8 | Most demand. Bing data (3 months) for "jpg to pdf": 880,931 searches in India against 63,525 in the US. Exam-form compress-to-KB searches are almost all Indian. |
| EN: Convero English | United States, United Kingdom, Canada, Australia | ₹50 | ₹25 | Tests the higher-cost markets you asked for. UK traffic sees Google's consent message (Consent Mode is set up in the code). EEA excluded for this test. |

CPC caps are starting guesses, not verified prices. Use Keyword Planner in the account (free) to see real bid ranges before launch and adjust.

## Ad groups, keywords and landing pages

Match types: exact `[ ]` and phrase `" "` only; no broad match in this test. Each ad group lands on the page that does exactly that job. Every landing page already exists, returns 200 and has the converter at the top.

| Ad group | Keywords | Landing page | Bing searches, 3 months (all countries) |
|---|---|---|---|
| JPG to PDF | [jpg to pdf], [image to pdf], [photo to pdf], [convert jpg to pdf], "jpg to pdf converter", [images to pdf], [picture to pdf] | `https://convero.online/images-to-pdf` | jpg to pdf 1,971,549; image to pdf 464,929 |
| Merge PDF | [merge pdf], [combine pdf], [pdf merger], [pdf merge], "merge pdf online", [merge pdf files] | `https://convero.online/merge-pdf` | merge pdf 1,934,839; pdf merger 577,746 |
| PDF to JPG | [pdf to jpg], [pdf to image], [convert pdf to jpg], "pdf to jpg converter" | `https://convero.online/pdf-to-jpg` | pdf to jpg 1,453,143 |
| Split PDF | [split pdf], [pdf splitter], [separate pdf pages], [extract pages from pdf] | `https://convero.online/split-pdf` | split pdf 528,502 |
| Compress to KB (IN only) | [compress image to 20kb], [compress image to 50kb], [compress image to 100kb], [compress image to 200kb], "photo size reduce to 20kb", "reduce image size to 50kb" | matching page: `/compress-image-to-20kb`, `-50kb`, `-100kb`, `-200kb` (one ad per keyword, final URL per keyword) | compress image to 100kb 3,788 (3,414 in India) |
| Resize and compress | [resize image], [compress image], [reduce image size], "resize photo" | `/resize-image` and `/compress-image` | resize image 179,316; compress image 74,368 |
| WebP and PNG to JPG | [webp to jpg], [png to jpg], [open webp file], [convert webp to jpg] | `/webp-to-jpg`, `/png-to-jpg` | png to jpg 151,766; webp to jpg 109,977 |

Use the final address, not an alias: `/images-to-pdf`, not `/jpg-to-pdf` (which redirects).

Start with three ad groups in IN (JPG to PDF, Merge PDF, Compress to KB) and two in EN (JPG to PDF, WebP and PNG to JPG). Add the others in week 2 if the first ones convert. PDF keywords are very competitive (large established tools); the compress-to-KB group is the most specific and likely the cheapest.

## Ad text (responsive search ads)

Every claim below is true today. Do not add claims about speed rankings, user numbers or "best".

Headlines (30 characters or fewer; pin 1 and 2 per ad group):

- JPG to PDF, Free and Private / Merge PDF Files Free / PDF to JPG in Your Browser / Compress Photo to 20 KB (per KB group) / Resize Images Free
- No Upload, No Sign-up
- Files Stay on Your Device
- Works in Your Browser
- Free, No Watermark
- Convert in Seconds

No tool adds a watermark (there is no watermark code). "Convert in Seconds" holds for typical files; drop it from the Merge PDF and Split PDF groups if large PDFs take longer on phones in the device tests.

Descriptions (90 characters or fewer):

- Convert, merge and compress files right in your browser. Nothing is uploaded.
- No sign-up and no watermark. Pick your files, convert, and download the result.
- Exact size for exam forms: compress a photo to 20, 50, 100 or 200 KB. (Compress to KB group only)

Assets: sitelinks to `/merge-pdf`, `/images-to-pdf`, `/compress-image`, `/security` ("How your files stay private"). Callouts: "No Sign-up", "Files Not Uploaded", "Free".

## Negative keywords (campaign level, phrase match)

Tools Convero does not offer, so the click cannot convert:

`pdf to word`, `word to pdf`, `pdf to excel`, `excel to pdf`, `ppt to pdf`, `pdf to ppt`, `compress pdf`, `reduce pdf size`, `pdf compressor`, `edit pdf`, `pdf editor`, `sign pdf`, `unlock pdf`, `protect pdf`, `pdf password`, `ocr`, `heic`, `video`, `mp4 to mp3`, `youtube`, `translate`, `pdf to text` (exists but off-topic for this test)

Wrong intent:

`download`, `software`, `app`, `apk`, `for pc`, `windows 10`, `offline installer`, `photoshop`, `python`, `java`, `javascript`, `code`, `api`, `library`, `github`, `tutorial`, `course`, `job`, `jobs`, `salary`

Competitor brands (do not bid on them):

`ilovepdf`, `smallpdf`, `adobe`, `acrobat`, `cloudconvert`, `convertio`, `canva`, `pdf24`, `sejda`, `tinypng`

Review the search terms report every 2 days and add new negatives.

## Before launch

1. Pull requests merged and production checked (cross-origin converter live).
2. Conversion action created and the two environment variables set (`docs/growth/MEASUREMENT.md`), production redeployed.
3. Tag Assistant check: one conversion after a download, none before.
4. Your own browsers marked at `/internal`.
5. Commercial hosting in place (see `OWNER_ACTIONS.md`): paid ads make the site commercial.
6. Campaigns created paused; you approve and enable them.

## After 21 days: report template

| Ad group | Country | Spend | Clicks | CPC | Primary conversions | Cost per conversion | GoatCounter 4-downloaded |
|---|---|---|---|---|---|---|---|
