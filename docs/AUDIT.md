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
