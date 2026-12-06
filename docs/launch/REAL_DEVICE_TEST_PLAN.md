# Real-device test plan: Android and iPhone

Automated tests cover desktop Chromium, Firefox and WebKit plus emulated Pixel 7 and iPhone 15. Emulation does not cover real memory limits, the system share sheet, the photo library, iOS download handling or Samsung Internet. This plan covers those, on real phones, against production after the pull requests are merged.

Before you start, on each device: open `https://convero.online/internal` and press "Exclude this browser", so your tests are not counted.

## Devices (minimum set)

| # | Device | Browser | Why |
|---|---|---|---|
| A1 | Low-end Android, 2 to 3 GB RAM (e.g. Redmi A-series, Samsung Galaxy A0x) | Chrome | Memory warning, one job at a time, crash recovery |
| A2 | Mid-range Android (Samsung Galaxy A/S) | Samsung Internet | Second Android engine, its own download flow |
| A3 | Any Android | Chrome, then Firefox | Firefox reports no device memory |
| I1 | iPhone on the current iOS | Safari | Main iPhone path, Files app downloads |
| I2 | Older iPhone (iOS one or two versions back), or iPad | Safari | Older WebKit, larger screen |
| I3 | Any iPhone | Chrome for iOS | Same engine as Safari, different download and share UI |

## Test cases

Record Pass, Fail or Note for each device in the table at the end. For a failure, take a screenshot and note the file used (type and size only).

| # | Steps | Expected |
|---|---|---|
| 1 | Open `/` on mobile data. | Page and converter appear within a few seconds; no layout jump after load. |
| 2 | `/jpg-to-png`: Choose files, pick a photo from the gallery or Photos. | File appears with a preview; Convert works; the download is offered. |
| 3 | Download the result. Android: check Downloads. iPhone: the Safari download arrow, then Files. | File opens and is a valid PNG. |
| 4 | `/images-to-pdf` with 3 photos. Reorder, convert, download. | One PDF with 3 pages in the chosen order. |
| 5 | `/merge-pdf` with 2 PDFs from Files or Downloads. | One merged PDF. |
| 6 | `/compress-image-to-100kb` with a 3 to 5 MB camera photo. | Result at or under 100 KB. |
| 7 | `/resize-image`: open settings, change width. | Settings sheet sits in view, keyboard does not hide the field, Done closes it. |
| 8 | Format picker on a file: open and pick another format. | Sheet opens at the bottom of the visible screen and closes on choice. |
| 9 | "Remove all" after converting. | In-app dialog appears (not a browser popup); Remove all clears the list. |
| 10 | A1 only: a 40 MB or larger image or audio file. | Amber note: "This device has little memory..." appears before converting. Conversion either works, or fails with a clear message and the page stays usable. |
| 11 | Start a conversion of a large file, switch to another app for 30 s, come back. | Conversion finished or still running; no "not responding" notice unless it is truly stuck. |
| 12 | Turn on flight mode after the page loaded; convert a small image. | Works offline (engines already loaded) or shows a clear offline message. |
| 13 | Turn on flight mode, then reload a tool page. | Browser offline page, or the page with "The converter did not load" and a Reload converter button once back online. |
| 14 | Tool page: tap Share. | System share sheet opens with the clean page address (no settings or file names). Send it to yourself in WhatsApp; it opens the same tool. |
| 15 | Rotate the phone during a conversion. | Layout adapts; conversion continues. |
| 16 | Tap a link inside the converter (e.g. a "Next step" tool). | The whole page moves to the new tool, not just the converter box; files carry over where offered. |
| 17 | Browser back after moving to another tool. | Returns to the previous page normally. |
| 18 | `/json-formatter`: paste text from the clipboard, format, copy result. | Paste and copy both work. |
| 19 | `/trim-audio` with a voice note (m4a or ogg). | Waveform shows; trimmed WAV downloads and plays. |
| 20 | Accessibility: increase system font size to the largest, open `/jpg-to-png`. | Text grows, nothing overlaps or is cut off. |
| 21 | Use a UK or EU VPN (optional), open `/`. | Google's consent message appears before any ad loads. |

## Results

| Case | A1 | A2 | A3 | I1 | I2 | I3 |
|---|---|---|---|---|---|---|
| 1 to 21 | | | | | | |

Send the filled table (and screenshots of failures) back; failures become fixes before the Ads experiment starts.

## Known limits (not failures)

- Paste of files works when the converter has focus; on phones use Choose files.
- Safari and Firefox do not report device memory, so the low-memory note appears only in Chrome and Samsung Internet.
- iPhone saves downloads to Files (Downloads folder), not to Photos. Saving to Photos is a manual step from Files.
