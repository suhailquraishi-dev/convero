# Security review

Scope: file processing, limits, previews, third-party scripts and HTTP headers.
Branch `final-launch-readiness`, 5 December 2026. Status words: PASS (verified), FAIL, BLOCKED, and REVIEW (checked
by reading the code, not by a test).

## Processing model

- Every tool runs in the visitor's browser. No code in `src` sends file data anywhere. The only `fetch` loads the sample files from `/samples/`.
- Tests record every request during conversions:
  - no POST requests;
  - no request bodies;
  - no hosts other than the site (ad hosts blocked). **PASS**
- There is no server fallback. When a browser can't decode a format, the user gets a message, never an upload. **PASS** (corrupt and codec tests)

## Limits

| Limit | Value | Where | Status |
|---|---|---|---|
| Per-file size | 80 MB for images, up to 300 MB for audio and video, per tool | `registry.ts`, `engines/index.ts` | PASS (existing) |
| Files per batch | 100 | `Workspace.tsx` | REVIEW |
| Total batch size | 2 GB | `Workspace.tsx` (**new**) | REVIEW |
| Concurrent jobs | 1 on devices with 4 or fewer cores or 2 GB or less of memory, otherwise 2 | `Workspace.tsx` (**new**) | REVIEW |
| Decoded image | 100 megapixels, 16,384 px per side | `image-core.ts` | PASS (16,000² refused) |
| Rendered PDF pages | 500 per run; 300 thumbnails | `pdfjs.ts` | REVIEW |
| Decoded audio | Rejected when the output would be over about 1 GB of 16-bit PCM | `audio.ts` | REVIEW |
| Archive entries | 2,000 | `zip.ts` | REVIEW |
| Archive expansion | 1 GB in total, 512 MB per entry. The declared sizes are checked first, then the real ones | `zip.ts` (**new**) | PASS (a 600 MB entry is refused) |
| Image worker | Stopped after 90 s without progress | `image.ts` (**new**) | REVIEW |
| Audio decode | Stopped after 60 s | `audio.ts` (**new**) | REVIEW |
| Video without sound | Detected before decoding (MP4, MOV, M4A, WebM) | `audio-rate.ts` (**new**) | PASS (WebKit used to hang) |

## Archives

- Entry names are cleaned:
  - `..`, `.`, leading slashes and drive letters are removed;
  - backslashes become `/`;
  - control characters are dropped. **PASS** (unit test and browser test)
- Extracted files are only offered as downloads with the browser's own file-name sanitising. Nothing is written to disk by the site.
- Encrypted ZIPs are refused with a message.

## Malformed input

Corrupt PNG, PDF, ZIP and MP3, mislabelled files, password-protected PDFs and truncated audio all end in a clear
message or a valid partial result, never a page crash. **PASS**

## Memory cleanup

- Object URLs are revoked when results are replaced, on reset and on unmount; canvases are zeroed after use; workers are terminated after each job. **REVIEW**
- A browser memory error is turned into "This device ran out of memory for this file". **REVIEW**

## Previews

- **SVG:** rendered only through `<img>` and an off-screen image for rasterising. Scripts and external loads in an SVG do not run in an `<img>`. **REVIEW**
- **JSON-LD:** built from static registry data. `<` is now escaped as `<`, so a future tool name can't close the script tag. **REVIEW**
- **No HTML from files:** no file content is ever inserted as HTML; text previews use text nodes. **REVIEW**

## Headers

Site pages (everything except `/embed`):

| Header | Value |
|---|---|
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | camera, microphone, geolocation, USB, serial and HID all disabled |
| `Content-Security-Policy` | `frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; upgrade-insecure-requests` (the last directive only when the site is served over https) |

Site pages carry AdSense and measurement, which load from many Google hosts that change over time, so their policy does not list script hosts. A wrong list would break ads or consent without warning. Files are not handled on these pages any more (see below), so this is no longer a file-privacy risk.

Converter pages (`/embed`, served from `NEXT_PUBLIC_APP_ORIGIN`, production `https://app.convero.online`):

| Directive | Value | Why |
|---|---|---|
| `default-src` | `'self'` | Nothing from another host. |
| `script-src` | `'self' 'unsafe-inline' 'wasm-unsafe-eval'` | Next.js bootstrap is inline (static pages cannot carry nonces); WebAssembly for the PDF engine. No other host. |
| `connect-src` | `'self' blob: data:` | The converter can contact only its own origin, so even injected code could not send a file out. |
| `img-src`, `media-src` | `'self' blob: data:` | Previews of local files. |
| `worker-src` | `'self' blob:` | Image worker and pdf.js worker. |
| `frame-src` | `'none'` | |
| `form-action`, `base-uri` | `'none'` | |
| `object-src` | `'none'` | |
| `frame-ancestors` | `'self'` and the site origin | Only Convero's own pages can embed the converter. |

Also `X-Robots-Tag: noindex, nofollow` and the baseline headers above. Tested in `tests/e2e/isolation.spec.ts`: every origin in the converter policy is the site's own.

HSTS comes from Vercel.

## Third-party scripts and file privacy

**Resolved by architecture (option 2 below), December 2026.**

- The converter (the whole workspace: file inputs, previews, results, engines) runs from its own origin, `app.convero.online`, inside a cross-origin iframe on each tool page, the home page, format hubs and `/convert`. It looks identical.
- Ads (AdSense, Google's consent message) and measurement (GoatCounter pixels, Sentry reports, Google Ads tags when enabled) load only on the site origin. The browser's same-origin policy stops their code from reading the iframe's document, memory, object URLs or storage.
- The converter loads no third-party code and its CSP forbids connections to any other host.
- Page and converter talk only by `postMessage`, with a fixed set of small messages (`src/lib/embed.ts`): height, whether work is in progress, link navigation to a site path, drag state, dialog state, and analytics events and error reports already reduced to allowlisted fields. Both sides check the sender's window and origin. A test sends a file with a distinctive name and checks that no message reaching the page contains it.
- Moving files between tools ("Continue with", format switcher): files are written to IndexedDB on the converter's origin, read and deleted by the next tool page, and swept after two minutes. The page only sees a random 16-character id. The privacy and cookie policies say so.
- The site never serves `/embed` when the app origin is configured (redirect), and the app origin serves nothing but the converter (redirects to the site).

Earlier options considered: ads off tool pages only (weaker: the script still ran with the converter on other pages); a same-origin sandboxed iframe (blocks downloads). Remaining limits:

- Previews and local development have no app origin, so the converter is served from the site origin in the same iframe. Production must have `NEXT_PUBLIC_APP_ORIGIN` set.
- Paste from the clipboard works when the converter has focus (click it first). The page cannot forward pasted files without handling them itself, which would defeat the isolation.
- Browser extensions with permission to read all sites can still read both origins. This is stated on the security page.

## Analytics

- `track()` sends nothing unless `NEXT_PUBLIC_ANALYTICS_PROVIDER` is set **and** a provider defines `window.converoAnalytics`.
- Fields are allowlisted: tool, format, engine, count, size range, query length, result position, preset. File names, contents, paths and search words can't be sent.
- Errors from a provider are swallowed.

**PASS** (by review and test).

## Not covered

- A penetration test, dependency audit beyond `npm audit` (0 vulnerabilities reported on install), and fuzzing of pdf.js, pdf-lib and JSZip with large malformed corpora.
