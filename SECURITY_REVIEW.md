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

## Headers (new in this branch)

| Header | Value |
|---|---|
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | camera, microphone, geolocation, USB, serial and HID all disabled |
| `Content-Security-Policy` | `frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'` |

**PASS** in the local build; not yet live.

- A strict `script-src` CSP was not added. AdSense loads scripts and frames from many Google hosts that change over time. A wrong list would break ads or consent without warning.
- HSTS comes from Vercel.

## Third-party scripts and file privacy

**Open concern, BLOCKED: this needs an architecture decision.**

- In production, the AdSense script (and Google's consent script, once configured) runs in the **same page and origin** as the converter.
- Any script in a page can, in principle, read what the page can: the file inputs, object URLs and the rendered previews.
- Nothing suggests Google's ad code does this. But it can't be technically ruled out, so the site must not claim that "third-party scripts cannot access your files".
- The current privacy and security pages say files are processed in the browser and never uploaded by Convero, which is true. Keep them that way.

Options, from cheapest to strongest:

1. **Keep ads off tool pages** (already possible with `NEXT_PUBLIC_ADSENSE_SCRIPT=auto` and placement rules) and show ads only on home and content pages. With `auto`, the script loads only on pages that render an ad unit. The default `head` mode loads it on every page, which was chosen for the AdSense review.
2. **A separate origin for processing:** serve the workspace from, for example, `app.yourdomain` with no third-party scripts, and keep ads on the main site. This is strong isolation at no extra cost on Vercel, but it is real engineering work (handoff, shared UI).
3. **A sandboxed iframe for the workspace:** a cross-origin iframe without third-party scripts, embedded in the tool pages. It is similar in strength to option 2, and harder for downloads and drag and drop.

Recommendation: after AdSense approval, switch to `NEXT_PUBLIC_ADSENSE_SCRIPT=auto` and keep Auto ads off. Then consider option 2 once traffic justifies it.

## Analytics

- `track()` sends nothing unless `NEXT_PUBLIC_ANALYTICS_PROVIDER` is set **and** a provider defines `window.converoAnalytics`.
- Fields are allowlisted: tool, format, engine, count, size range, query length, result position, preset. File names, contents, paths and search words can't be sent.
- Errors from a provider are swallowed.

**PASS** (by review and test).

## Not covered

- A penetration test, dependency audit beyond `npm audit` (0 vulnerabilities reported on install), and fuzzing of pdf.js, pdf-lib and JSZip with large malformed corpora.
