# Launch checklist

Statuses: DONE (verified), TODO (yours), BLOCKED (waiting on something). Details are in `OWNER_SETUP.md`.

## Before public launch

| # | Item | Status |
|---|---|---|
| 1 | Lint, type check, unit tests and production build pass | DONE |
| 2 | All 52 tools convert real files in Chromium, Firefox and WebKit | DONE (Ogg in Safari is unsupported by the browser, and stated) |
| 3 | Edge cases: corrupt, encrypted, oversized, archives, cancel, partial failure | DONE |
| 4 | No file data leaves the browser during conversions | DONE |
| 5 | SEO checks on all 83 pages (local build) | DONE |
| 6 | Accessibility: no serious or critical axe issues on key pages | DONE |
| 7 | Open a PR from `final-launch-readiness`, let CI run, review the preview, merge | TODO |
| 8 | Protect `main`: require PRs and passing CI | TODO |
| 9 | Recheck the live site after deploying (commands in `SEO_VERIFICATION.md`) | TODO |
| 10 | Real iPhone and Android pass, including offline | TODO |
| 11 | Contact email set (`NEXT_PUBLIC_CONTACT_EMAIL`) | BLOCKED: needs a real mailbox |
| 12 | Operator name and address on policy pages, if your jurisdiction requires them | BLOCKED: your decision |
| 13 | Custom domain, `NEXT_PUBLIC_SITE_URL`, vercel.app redirect | BLOCKED: needs a domain |
| 14 | Search Console verified and sitemap submitted | BLOCKED: needs the domain |

## Before enabling ads

| # | Item | Status |
|---|---|---|
| 1 | Verification meta tag, ads.txt and production-only script | DONE (checked live) |
| 2 | Kill switch (`NEXT_PUBLIC_ADSENSE_SCRIPT=0`) | DONE (tested) |
| 3 | Consent "Privacy and cookie choices" link in the footer | DONE |
| 4 | Consent message published in AdSense Privacy & messaging | TODO |
| 5 | Auto ads off | TODO (check in AdSense) |
| 6 | AdSense approval for the custom domain | BLOCKED |
| 7 | Vercel Pro (Hobby is non-commercial) | TODO, about $20 a month |
| 8 | After approval: set the slot IDs, `NEXT_PUBLIC_ADS=1`, `NEXT_PUBLIC_ADSENSE_SCRIPT=auto` | TODO |
| 9 | Decide on isolating processing from ad scripts (`SECURITY_REVIEW.md`) | TODO |

## Before turning on analytics

| # | Item | Status |
|---|---|---|
| 1 | Events defined, with no sensitive fields | DONE |
| 2 | Privacy page text switches with `NEXT_PUBLIC_ANALYTICS_PROVIDER` | DONE |
| 3 | Choose a provider (cookieless, or loaded after consent) and wire `window.converoAnalytics` | TODO |

## After the first 1,000 users

1. Read Search Console queries and the "search found nothing" counts (`search_no_result`, `tool_requested`), and build the top 2 or 3 missing tools from the priority list in `FINAL_GAP_AUDIT.md`. Likely candidates: image to ICO, PDF page reorder, Base64.
2. Add presets only where real queries show demand, for example other KB targets or passport photo sizes.
3. Check field Core Web Vitals. If INP is poor on phones, switch ads to `auto` mode sooner.
4. Lower the default PDF render resolution on phones (it is 1.7 s per page on a slow CPU at 150 dpi).
5. Look at the failure events by tool and format, and fix the top causes.
6. Consider a separate origin for the workspace (`SECURITY_REVIEW.md`, option 2).
