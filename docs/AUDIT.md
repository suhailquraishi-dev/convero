# Design and UX audit

Audited 5 December 2026 against the live site (convero-amber.vercel.app, commit 9c61d2d) with Playwright at 320, 390, 768, 1024, 1440 and 1920 px, plus axe-core (WCAG 2.0/2.1/2.2 A and AA, best practice) on 12 pages. "Before" screenshots are kept outside the repo; the comparison is summarised in `docs/TEST-REPORT.md`.

Status key: **Fixed**, **Partly fixed**, **Open** with a reason. Updated 5 December 2026: every item is fixed.

## Brand

| # | Issue | Status |
| --- | --- | --- |
| B1 | Hero background is a blue aurora; the brand is Convero Red, Ink and White | Fixed: white surfaces, ink type, red only for primary actions, selection and brand marks |
| B2 | Blue accent (#2f6fde) used for focus, progress and sliders | Fixed: semantic tokens, brand red for focus/progress/selection |
| B3 | Iridescent pastel gradient on the upload icon and drag overlay is off-brand | Fixed: removed |
| B4 | Primary buttons are black pills; the brand has no red action colour in use | Fixed: red primary buttons, 10 px radius |
| B5 | Favicon, app icon and social image were added from the kit | Kept |

## Typography

| # | Issue | Status |
| --- | --- | --- |
| T1 | Geist is neutral but does not echo the wordmark's round geometric letters | Fixed: Manrope (compared with Geist and Inter, see DESIGN.md) |
| T2 | Font sizes are set ad hoc with arbitrary values (`text-[13px]`, `text-[15px]`, ...) in every component | Fixed: central type tokens (`text-display`, `text-h1`, ... `text-meta`) |
| T3 | Hero heading 56 px weight 500, long two-line headline; mobile heading wraps to 3 lines | Fixed: 52/34 px, weight 700, shorter copy |
| T4 | Uppercase tracking labels in footer and palette | Fixed: sentence case |
| T5 | Tiny 11 px "SOON" badges | Fixed: removed |

## Layout and spacing

| # | Issue | Status |
| --- | --- | --- |
| L1 | Hero copy, popular chips and a 64 px gradient fade push the uploader down; at 1440 by 900 the dropzone is only partly above the fold, on mobile it starts at 250 px after 6 rows of chips | Fixed: compact first fold, uploader starts within the first screen at every width |
| L2 | Uploader width (1000 px) does not align with the 1200 px header and content columns | Fixed: one container (1200 px max, 16/24/32 px gutters) shared by header, uploader, sections, footer |
| L3 | Sections are boxed cards inside cards (catalogue cards, dark "how it works" panel, FAQ card) | Fixed: open sections with dividers |
| L4 | Spacing values mix 10, 14, 18, 20 px; section gap 80 px everywhere | Fixed: 4 px scale; section spacing 64/80 |

## Components

| # | Issue | Status |
| --- | --- | --- |
| C1 | Every button, chip, filter, select and status is a pill | Fixed: buttons 10 px radius, inputs 8 px, cards 12 px, uploader 16 px, dialogs 16 px; pills kept only for status badges |
| C2 | Button sizes vary (36, 40, 44, 48 px) with no variants | Fixed: `Button` with primary, secondary, ghost, danger; sizes 48/40/32 and 44 px icon buttons |
| C3 | Output format is a native `<select>` with "JPG pages", "Strip metadata" mixed in; no search, no descriptions | Fixed: `FormatPicker` popover/bottom sheet with search, groups, descriptions, recent formats, keyboard support |
| C4 | Heavy shadows on cards that are not elevated | Fixed: shadows only on menus, dialogs, toasts |
| C5 | Icons mix stroke 1.75 and 2, sizes 13 to 22 px | Fixed: Lucide at stroke 1.75, sizes 16/20/24 |
| C6 | No toast feedback for downloads or copy | Fixed: toast region |

## Homepage and navigation

| # | Issue | Status |
| --- | --- | --- |
| H1 | Every conversion pair (75 tools) listed on the homepage, 27 of them "Soon" | Fixed: homepage shows popular tools and categories; full list on `/tools` |
| H2 | Eyebrow badge, "48 tools" marketing number, "Three steps, one workspace" dark panel | Fixed: replaced by plain sections (popular tools, categories, privacy, how it works, FAQ) |
| H3 | No Tools menu, only flat links; no recently used tools on the homepage | Fixed: Tools menu with categories, recent tools section |
| H4 | Search does not understand synonyms (shrink, combine, jpeg to png) | Fixed: synonym expansion |

## Workspace

| # | Issue | Status |
| --- | --- | --- |
| W1 | Only the button opens the file picker; drop works only on the panel | Fixed: whole dropzone is clickable and files can be dropped anywhere on the page |
| W2 | Retry is an unlabeled refresh icon | Fixed: "Try again" text button |
| W3 | Two black buttons compete in the footer (Download all and Convert) | Fixed: one red primary action at a time |
| W4 | Before and after preview are two static thumbnails | Fixed: comparison slider |
| W5 | Tool pages all use the same generic list | Fixed per tool family (see below) |

## Tool-specific gaps

| # | Issue | Status |
| --- | --- | --- |
| P1 | PDF tools take page numbers as text only, no thumbnails | Fixed: page thumbnails with click-to-select synced to the page field |
| P2 | Merge shows no page counts | Fixed: every PDF row shows its first page and page count; Merge shows the total pages in order |
| A1 | Audio tools have no playback, duration or waveform | Fixed: player, duration, waveform, start and end handles |
| D1 | JSON and CSV tools need a file; no paste, no output view | Fixed: Editor tab with input and output panels side by side, live result as you type, JSON highlighting, validation errors with line and column, sample data, open file, copy and download. The Files tab keeps batch conversion |
| Z1 | Extract ZIP lists files flat with no sizes or selection | Fixed: results grouped by folder with paths and sizes; select any files and download them as one ZIP |
| I1 | Resize has no aspect-ratio lock or presets; crop shows no boundary | Fixed: aspect lock, size presets and resulting dimensions for resize; crop shows the image with the kept area, draggable or moved with arrow keys, and the output size |

## Accessibility (axe-core)

| # | Issue | Status |
| --- | --- | --- |
| X1 | `color-contrast` (serious) on `/`, `/tools`, category pages: muted "Soon" chips | Fixed: chips removed; axe reports no violations on 12 pages |
| X2 | `region` (moderate) on every page: hero headline sits outside `<main>` | Fixed: every page renders inside one `<main>` (`PageShell`) |

## Not in scope

- Dark mode: the site has never had a theme switch, and the brief says not to add unnecessary features. Tokens are semantic so a dark theme can be added later.
- Accounts and pricing: not built, so no buttons for them.

## Phase 3 audit (5 December 2026)

Live site (main at cfa8d7d) checked again with Playwright at 9 widths and axe on 14 pages: no overflow and 0 violations, so this round was about design quality and honesty rather than defects. Before and after screenshots are in `docs/media/phase3/`.

| # | Issue | Status |
| --- | --- | --- |
| P3.1 | The hero was a headline beside a paragraph: nothing showed what the product does | **Fixed**: `HeroConversionAnimation` replaces the visible paragraph (kept as visually hidden text) |
| P3.2 | File icons were a plain page with a small label, hard to tell apart at 24 px | **Fixed**: new `FileIcon` family with family glyphs, tinted fold and an overhanging extension band |
| P3.3 | The directory mixed planned tools into category lists, and listed empty categories (Video, Documents, Fonts) in the filter | **Fixed**: lists show working tools only; planned tools are in a separate, unlinked "Coming later" section |
| P3.4 | `/tools/video`, `/tools/document` and `/tools/font` were thin pages with no working tools | **Fixed**: only categories with working tools are generated; the rest return 404 and are not in the sitemap |
| P3.5 | Category filter row scrolled sideways at around 900 px | **Fixed**: the row wraps |
| P3.6 | Search did not understand phrasing such as "make image smaller" or "remove location from photo" | **Fixed**: stop words, plural handling and either-or synonyms (smaller finds compress and resize) |
| P3.7 | A result could not be used in another tool without downloading and uploading it again | **Fixed**: "Continue" on every result lists the tools that accept it and hands the file over in memory |
| P3.8 | Files far beyond what a browser tab can hold failed late, with a generic error | **Fixed**: per-engine size limits checked when the file is added or its tool changes, with a "Too large" state and a plain explanation |
| P3.9 | Long file names lost their extension to the ellipsis | **Fixed**: names truncate in the middle and keep the end and extension |
| P3.10 | The output picker was cramped to "T…" at 375 px | **Fixed**: shows the format alone on narrow screens |
| P3.11 | Finished files gave no visual confirmation beyond a colour change | **Fixed**: the Done badge settles in 220 ms (off with reduced motion) |

Not changed on purpose: no ads or plans were added; HEIC and MP3 output remain planned and are not shown as available anywhere.

## Phase 4 audit: hero and upload (5 December 2026)

Reviewed on the rendered homepage (main at efab80b) with Playwright: a full loop of the animation frame by frame, and the drop zone in default, hover, drag, invalid drag, selected, processing and error states. Before and after screenshots and recordings are in `docs/media/phase4/`.

| # | Issue | Status |
| --- | --- | --- |
| P4.1 | The animation moved every 1.05 s; a result was visible for about a second before the next files arrived | **Fixed**: about 1.7 s to read the inputs, 3.6 s to read the result |
| P4.2 | Most frames showed half a story (inputs without outputs, or the reverse), and the mark sat between empty sides | **Fixed**: inputs leave grey ghosts, so every held frame shows both sides; the reduced-motion frame shows a complete scenario |
| P4.3 | No visible link between an input and its output | **Fixed**: each output settles on its input's row, lanes draw as files travel, and the caption names the conversions |
| P4.4 | Files moved together in straight lines with a springy overshoot | **Fixed**: staggered by 330 ms on curved paths, no overshoot |
| P4.5 | The animation showed only image conversions in most frames | **Fixed**: four scenarios (convert across images, audio and data; compress; merge; bundle) |
| P4.6 | Headline and animation sat side by side, and the uploader below them; three blocks rather than one composition | **Fixed**: one centred axis: headline, line, animation, drop zone, trust line, shortcuts |
| P4.7 | The drop zone was a dashed box inside a bordered card, with the privacy note inside it | **Fixed**: one surface; privacy moved to the trust line below |
| P4.8 | Valid and invalid drags looked identical ("Drop to add files" over a blurred page) | **Fixed**: red "Release to add files" on the zone itself; amber "These files can't be used here" on tool pages when no dragged type fits |
| P4.9 | The animation kept running while files were converting | **Fixed**: it folds away and pauses while the workspace has files |
| P4.10 | Tool pages advertised one size limit ("up to 80 MB") while the size check used another | **Fixed**: the check uses the advertised `maxSizeMB` |
| P4.11 | CSV and JSON icons used the same code glyph | **Fixed**: table glyph for CSV, braces for JSON; `stacked` variant for merged results |

Not changed: the rest of the site, any tool behaviour, ads or plans.

## Hero v5 audit (5 December 2026)

Findings on the live site before this branch (`docs/media/phase5/before-*`):

- The animation took 38 s per rotation with 52 px icons that showed no content; files vanished behind the disc, so the transformation itself was never visible, and the ring around the mark dominated.
- The "Choose files" button ended at 577 px on every viewport; on a 1280 by 720 laptop that is near the fold.
- The privacy section claimed offline use, but every tool failed once the connection dropped, because engines load on demand.

Changes: a two-column hero with the uploader below both columns; a 27.6 s, four-scene animation in which the file visibly changes as it crosses the engine gate; illustrated file objects with real content; an uploader with a defined target, formats disclosure, platform paste shortcut and a "Convert another file" action; engines warm up when a tool page idles or a file is added, so conversions keep working offline, and the offline claim now says exactly when that is true.

## Frontend refinement, phase 2 audit (5 December 2026)

Every route was captured at 1440 and 390 px (`docs/media/refine2/before-*`), and the code was scanned for one-off values.

Findings:

- Spacing: a 112 to 160 px gap between the hero and the first section on the homepage; tool pages left a large gap between the workspace and the supporting content.
- Tool pages: the workspace was capped at 1040 px inside a 1200 px container, leaving an empty strip on the right.
- Repetition: tool cards repeated two to three lines of description, so "Related tools" and "Popular tools" read as walls of near-identical text.
- Typography: nine arbitrary font sizes in components (hero, lead, uploader title, code, keyboard keys), and the display weight (700) differed from the hero (600).
- Colour: six raw hex colours in components (toast icons, JSON syntax colours).
- Icons: interface icons used seven sizes (13, 14, 15, 16, 18, 20, 24).
- Options: resize, sample rate, channels and trimming were always expanded on every conversion, even when most people never change them.
- Discovery: no favourites; a search that matched only a planned tool showed a bare "no match".
- Advertising: no prepared, layout-safe slots.

Changes are listed in `docs/DESIGN.md` (Typeface, Tool discovery, Tool cards, Options, Advertising slots).
