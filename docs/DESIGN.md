# Design system

Convero is a utility. The interface stays out of the way: white and neutral surfaces, strong black type, and Convero Red used only where it means something (the primary action, selection, focus, active navigation and the logo). Tokens live in `src/app/globals.css` under `@theme` and are used as Tailwind classes.

## Typeface

Geist, with Geist Mono for code, loaded with `next/font` (self-hosted, no layout shift). Manrope was used until Frontend Refinement Phase 2, which asked for Geist or Inter: Geist reads as a precise, product-grade utility face, has tabular figures, and its mono sibling keeps the JSON editor and previews in the same family. The wordmark is set in the same face, as before.

Numbers that change (sizes, percentages, counts, times) use `.tabular`. Sentence case everywhere; no uppercase labels.

| Token | Size / line height | Weight | Use |
| --- | --- | --- | --- |
| `text-hero` / `-md` / `-sm` | 68 / 52 / 40 px, 1.04 | 600 | Homepage H1 only |
| `text-display` / `-sm` | 52 / 34 px | 600 | Large page titles (unused today) |
| `text-h1` / `-sm` | 38 / 30 px | 600 | Page titles |
| `text-h2` / `-sm` | 26 / 22 px | 600 | Section titles |
| `text-title` | 21 px | 600 | Component titles (uploader, dialogs) |
| `text-h3` | 18 px | 600 | Card and group titles |
| `text-lead` / `-sm` | 18 / 17 px, 1.55 | 400 | The one line under a page title |
| `text-body` | 16 px / 1.5 | 400 | Body |
| `text-btn` | 15 px | 600 | Large buttons |
| `text-sm` | 14 px | 400 to 600 | Supporting text, controls |
| `text-meta` | 13 px | 400 to 600 | Metadata, hints, code |
| `text-xs` | 12 px | 400 to 600 | Keyboard keys, ad labels |

No arbitrary font sizes remain in components; the only fixed size is the wordmark's, which belongs to the logo lockup.

Icons (lucide) use four sizes: 14 (inline with meta text and badges), 16 (buttons and body), 20 (large buttons, search fields), 24 (feature icons). File illustrations (`FileIcon`) use 24, 28, 32 and 34 px depending on the row height.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `brand` | #E60023 (hover #C8001F, active #A8001B) | Primary buttons, selection, focus ring, active nav underline, progress |
| `brand-subtle`, `brand-border` | #FFF1F3, #FFC9D1 | Selected chips and drop target |
| `ink` | #111111 | Type, dark sections (privacy block, footer), step numbers |
| `surface`, `sunken`, `pressed` | #FFFFFF, #F6F6F7, #ECECEE | Page, inset areas, pressed states |
| `fg`, `fg-2`, `fg-3` | #111111, #4F4F57, #6B6B73 | Text levels, all at least 4.5:1 on white |
| `line`, `line-strong` | #E7E7EA, #D0D0D6 | 1 px borders |
| `success`, `warn`, `danger`, `info` | green, amber, dark red, blue, each with `-soft` | Status only, always with an icon and words. `danger` (#B42318) is deliberately not the brand red |

File-format icons (`FileIcon`) use a colour per family (image orange, PDF red, audio violet, developer green, archive ochre, ...) so formats are recognisable at a glance without leaning on the brand colour.

## Layout and spacing

- 4 px spacing scale. Card padding 20 to 24 px, section spacing 64 px mobile and 80 px desktop.
- `container-page`: 1200 px max, gutters 16 / 24 / 32 px. Header, content and footer share it.
- Workspace up to 1040 px on tool pages, full container width on the homepage.
- Header 64 px, white, sticky.

## Components

| Component | Spec |
| --- | --- |
| `Button` (`src/components/ui/button.tsx`) | Variants primary (red), secondary (outlined), ghost, danger. Sizes lg 48, md 40, sm 32, icon 44, icon-sm 36. Radius 10 px |
| Inputs | 44 px high, 8 px radius, 1 px `line-strong` border, red focus ring |
| Cards | 12 px radius, 1 px border, no shadow |
| Upload area | 12 px radius dashed border inside a 16 px panel |
| Menus, popovers, dialogs, toasts | 12 to 16 px radius, the only elements with `shadow-pop` |
| `FormatPicker` | Searchable popover (bottom sheet under 640 px): recent picks, Convert to, Edit, with descriptions and keyboard support |
| `ToastProvider` | Polite live region, auto dismiss after 3.2 s |

One red primary action per view. In the workspace, Convert is primary until everything has run; then Download becomes primary and Convert steps back.

## Icons

Lucide, default stroke, at 14 to 16 px inline, 18 to 20 px in buttons and headers, 24 to 28 px for feature icons.

### File icon family (`FileIcon`)

One custom family for every file in the product: tool cards, the directory, search results, the format picker, queue rows, results and the hero animation. Each icon is the same document silhouette with:

- a soft drop edge and a folded corner tinted in the family colour,
- a small glyph for the family (mountain for images, text lines for PDF and documents, bars for audio, play for video, zipper for archives, `</>` for code, "Aa" for fonts),
- the extension on a band that overhangs the left edge, so the format is readable at 24 px.

Data files show their structure: a small table for CSV, braces for JSON. `stacked` draws two sheets behind the file, for results made from several files (a merged PDF, a ZIP).

| Family | Colour |
| --- | --- |
| Image | `#d9480f` |
| PDF | `#e60023` (red only here, by convention) |
| Audio | `#6d3fd6` |
| Video | `#1f5fd6` |
| Documents | `#1971c2` |
| Developer | `#0b7d56` |
| Archives | `#946200` |
| Fonts | `#3f3f46` |

Use at 24, 32, 40 or 48 px (or `size="100%"` inside a sized box). Icons are decorative and always sit beside the format name in text.

## Motion

| What | Duration | Easing |
| --- | --- | --- |
| Hover, colour | 120 ms | ease |
| Menus, popovers | 160 ms | ease-out |
| Dialogs, sheets, new queue rows | 200 ms | ease-out |
| Success ("Done" badge settles) | 220 ms | `cubic-bezier(.34,1.56,.64,1)` |
| Hero file travel | 1250 ms | X `cubic-bezier(.6,0,.25,1)`, Y `cubic-bezier(.35,0,.15,1)` |
| Hero output reveal | 850 ms | `cubic-bezier(.2,.7,.2,1)` |

Apart from progress indicators, the hero animation is the only thing that moves on its own. `prefers-reduced-motion` turns all motion off; the hero then shows one still frame.

## Homepage hero

Two columns on desktop (from 1024 px), inside the 1200 px page container:

| Area | Content |
| --- | --- |
| Left | Label "{N} tools. One workspace." (N comes from the registry), H1 "Any file. The right format.", one line of copy |
| Right | The conversion animation, 300 px tall |
| Below both, full width | The uploader (176 px target inside a 8 to 10 px surface), then the trust row |

Type: H1 40 px mobile, 52 px tablet, 68 px desktop, weight 600, tracking -0.04em, line height 1.04; on desktop it breaks after "Any file." Copy 17 px mobile, 18 px from tablet. No gradients, no cycling words.

Trust row: "No uploads · No sign-up · Processed on your device". All three were verified by watching network requests during conversions (no POST, no request bodies).

Mobile order: navigation, label, headline, copy, uploader, trust row, compact animation (196 px), then Popular tools.

At 1280 by 720 the "Choose files" button ends at 548 px, so the uploader is usable without scrolling on a laptop. Two compositions were compared (`docs/media/phase5/cmp-1280.png`): P1, uploader full width under both columns (chosen), and P2, uploader inside the left column. P2 squeezed the uploader into 360 px of width, which wraps its heading and would cramp the file list once files are added.

When files are added the hero does not move: the animation pauses and the illustration dims to 35 % (the caption stays legible), and the workspace grows in place.

## Hero conversion animation

`src/components/hero/HeroConversionAnimation.tsx`, scenes in `src/components/hero/scenes.ts`, illustrated files in `src/components/hero/FileObject.tsx`, keyframes (`hz-*`) in `globals.css`.

The idea: a file passes through a gate at the Convero engine. Left of the gate you see the original, right of it the result, so the change happens in front of you rather than behind a cover. Technically the input and output copies travel the same path inside two clip regions (0 to 50 % and 50 to 100 % of the width); the gate line is the seam.

### Scenes (all real, available tools; `validScenes()` drops any that is not)

| Scene | Tool | Before the gate | Result |
| --- | --- | --- | --- |
| PNG to WebP | png-to-webp | Image file with its thumbnail | Same thumbnail, WEBP band |
| Merge PDF | merge-pdf | Two fanned documents align into a stack | One stacked PDF |
| Trim audio | trim-audio | A selection appears on the waveform, the rest dims | Shorter waveform, WAV (trim-audio outputs WAV) |
| CSV to JSON | csv-to-json | Table with a header row | `[{ key: value }]` structure |

No sizes or percentages are shown, so nothing is invented.

### Timing (one scene; T = travel start: 1.3 s, merge 1.8 s, trim 2.0 s)

| Phase | Time | Duration | Easing |
| --- | --- | --- | --- |
| Appear | 0 | 500 ms | cubic-bezier(0.22, 1, 0.36, 1) |
| Recognition hold (merge align at 1.1 s, 600 ms; trim selection at 0.9 s, cut dims at 1.4 s) | 0.5 s to T | 0.8 to 1.5 s | same |
| Move to the engine | T | 1000 ms | cubic-bezier(0.45, 0, 0.55, 1) |
| Transform: crossing the gate | T + 1.0 s | 1200 ms | linear, so the seam moves evenly |
| Output settles | T + 2.2 s | 600 ms | cubic-bezier(0.22, 1, 0.36, 1) |
| Check badge | T + 2.9 s | 450 ms | cubic-bezier(0.22, 1, 0.36, 1) |
| Completed hold | to end minus 400 ms | 2.1 s | |
| Transition (fade while the next file appears) | | 400 ms | ease |

Scenes last 6.0 s (convert, restructure); merge and trim, kept for other pages, last 6.5 and 6.7 s. The homepage loop is 24 s.

Engine: the official mark on a white 52 to 68 px tile. While a file approaches and crosses, the tile gets a thin red outline, the gate line turns red and a 3 px bar inside the tile fills; the mark eases to 0.9 scale and back once. Files pass in front of the tile. No spin, bounce, particles or glow.

### Rules

- **One clock.** The progress segment under the caption is the scene clock: when its animation ends, the next scene mounts. Every other element gets its delay from the scene start, so nothing drifts and pausing the CSS (`data-paused`) freezes the whole story.
- **No restarts on re-render**: scenes are keyed, and state changes only on the clock.
- **No layout shift**: fixed height (196 / 248 / 300 px), positions in container query units. Measured CLS over 7 s: 0.0006.
- **Pauses** off screen, in hidden tabs, while the converter has files, and with the Pause button.
- **Reduced motion**: one complete still frame (PNG on the left, WebP with its check on the right), no pause button. `docs/media/phase5/state-reduced-1440.png`.
- **Hidden from assistive technology**; the page says the same in text.

## Uploader

A white surface (1 px border, soft shadow, 8 to 10 px padding) around a defined drop target (1.5 px dashed, 10 px radius). Horizontal from 768 px: icon tile, text, then the action; stacked and centred on mobile.

| Element | Spec |
| --- | --- |
| Icon | 56 px tile, white, red arrow |
| Heading | "Drop your files here", 21 px, 600 |
| Support | "Images, PDFs, audio and more." and a "Supported formats" disclosure, built from the inputs of the live tools, grouped by category. Tool pages show their own formats and size limit instead |
| Button | "Choose files", 52 px high, upload icon, primary red |
| Paste hint | "Or paste files from your clipboard" with the platform shortcut (Cmd V or Ctrl + V). Hidden on touch screens |

| State | Treatment |
| --- | --- |
| Default | Dashed `line-strong` border on a faint grey target |
| Hover | Border and fill darken slightly; no scaling |
| Files held over it | Red dashed border, red-tinted target, 4 px soft ring, "Release to add your files", the arrow lifts twice; the button hides without moving anything |
| Files a tool page cannot take | Amber target, block icon, "These files can't be used here" and what the tool takes |
| File added / several files | The file list replaces the target in place |
| Processing | Real per-file progress from the engines; nothing simulated |
| Completed | Results with real sizes; the header action becomes "Convert another file" |
| Error | Only the failing file shows its error; the others keep their results |

Trust and privacy sit under the uploader, not inside it.

## Brand assets

The logo kit lives in `public/brand/`:

| File | Use |
| --- | --- |
| `logo-horizontal-primary.svg` | Light surfaces: the header (`<Logo />`), Open Graph image |
| `logo-horizontal-reversed.svg` | Dark surfaces: the footer (`<Logo surface="dark" />`) |
| `logo-horizontal-black.svg`, `logo-horizontal-white.svg` | Single colour uses |
| `social-avatar.svg` | Source of the 180 px app icon (`src/app/apple-icon.png`) |

In the site header and footer, `<Logo />` draws the official symbol inline and sets the wordmark as live text in Manrope 700 (the hero headline face), 27 px, tracking -0.04em, 134 px wide. The SVG files above keep the outlined original wordmark.

`src/app/icon.svg` (favicon) is the red icon. `src/app/opengraph-image.png` is the primary lockup on white at 1200 by 630.

Kit rules: Convero Red is never used for body text. Keep clear space of a quarter of the icon height around the logo, and never show the horizontal lockup narrower than 120 px (it renders at 126 px in the header).


## Tool discovery

- **Search** (palette with Cmd K or Ctrl K, and the filter on `/tools`) understands formats, extensions, "x to y" pairs and everyday phrases ("make my photo smaller", "extract audio from video", "join pdfs", "iphone video sound").
- **Favourites**: a star on each tool page and on rows in `/tools`. Stored in local storage only. They appear first in the palette, as a filter on `/tools`, and in "Your tools" on the homepage.
- **Recently used** follows favourites in the palette and on the homepage.
- **Planned tools are never results.** When a query matches only a planned tool, search says so in plain words ("Compress PDF is planned but not available yet").

## Tool cards

One row: 32 px file icon, the tool name, and one line (the first sentence of the description, truncated). Cards are 64 px tall, 8 px apart. Category cards follow the same pattern.

## Options

Each option can be marked `advanced` in the registry. Basic options show directly; advanced ones (resize on conversions, sample rate and channels, trimming on audio conversions) sit under "More options", which names what is inside and opens on its own when one of them is already changed.

## Advertising slots

`src/components/AdSlot.tsx`. Google AdSense is loaded on every page (in the root layout) for site verification and ads. Convero's own slots stay off until `NEXT_PUBLIC_ADS=1`.

- Placements: between the category list and the privacy section on the homepage (`home-mid`), and between related tools and the FAQ on tool pages (`tool-content`). Never inside or next to the uploader, file list, convert or download controls.
- Each slot reserves its height (90 px desktop; 100 px or 250 px on mobile), so a late ad cannot shift the page.
- Always labelled "Advertisement".
- AdSense Auto ads, if switched on in the AdSense dashboard, choose their own positions and can ignore these rules; keep them off, or exclude the converter area there.
