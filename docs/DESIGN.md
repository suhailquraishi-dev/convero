# Design system

Convero is a utility. The interface stays out of the way: white and neutral surfaces, strong black type, and Convero Red used only where it means something (the primary action, selection, focus, active navigation and the logo). Tokens live in `src/app/globals.css` under `@theme` and are used as Tailwind classes.

## Typeface

Manrope, one family, loaded with `next/font`. Compared against Geist and Inter:

- Geist is neat but narrow and technical; next to the wordmark's round letters it felt cold.
- Inter is the safest choice but reads generic at display sizes.
- Manrope has the same open, round geometry as the wordmark, stays legible at 13 px, and has tabular figures, which file sizes and percentages need.

Numbers that change (sizes, percentages, counts, times) use `.tabular`. Sentence case everywhere; no uppercase labels.

| Token | Size / line height | Weight | Use |
| --- | --- | --- | --- |
| `text-display` / `-sm` | 52 / 34 px | 700 | Homepage headline only |
| `text-h1` / `-sm` | 38 / 30 px | 600 | Page titles |
| `text-h2` / `-sm` | 26 / 22 px | 600 | Section titles |
| `text-h3` | 18 px | 600 | Component titles |
| `text-body` | 16 px / 1.5 | 400 | Body |
| `text-btn` | 15 px | 600 | Large buttons |
| `text-sm` | 14 px | 400 to 600 | Supporting text, controls |
| `text-meta` | 13 px | 400 to 600 | Metadata, hints |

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

One centred composition on a single axis, in this order:

1. Headline, "Your files. Transformed." (34 px mobile, 54 px desktop, 700, tracking -0.035em)
2. One supporting line: "Convert, compress and edit images, PDFs, audio and data. All in your browser." (15 to 16 px)
3. The conversion animation (600 by 152 px desktop, full width by 116 px mobile)
4. The drop zone, which is the primary action (max 840 px)
5. One trust line: Files stay on your device · No sign-up · N tools
6. Popular conversion shortcuts as small pills

The headline promises transformation, not universal compatibility; the supporting line names the families that work. A visually hidden paragraph states the tool count and that nothing is uploaded, for screen readers and search.

When files are added, the animation folds away (300 ms height and opacity) and pauses, so the workspace sits under the headline and nothing moves during work. Clearing the files brings it back.

## Hero conversion animation

`src/components/hero/HeroConversionAnimation.tsx`, driven by `src/components/hero/scenes.ts`. Direction A ("universal transformation") was chosen over B (files morphing in place) and C (a continuous one-at-a-time stream); see `docs/media/phase4/exploration-*.png`. B could not show operations that change the number of files and left the mark idle; C rarely showed a complete picture and read as a loading indicator when paused.

### Storyboard (one scenario, about 9.6 s)

| Time | Stage |
| --- | --- |
| 0 to 1.2 s | Inputs slide in from the left, 140 ms apart, while the previous result clears to the right |
| to 2.7 s | Hold: the incoming files are readable (about 1.7 s) |
| 2.7 s | Files travel to the mark one by one: 1.25 s each, 330 ms apart, on curves (X and Y are eased separately) |
| 3.95 s | Each file passes behind the white disc (masking); the ring starts to draw and the symbol gives one 0.9 press |
| +250 ms | Its output emerges from the mark and settles on the right (850 ms), on the same row as its input |
| to 9.3 s | Hold the finished result (about 3.6 s). Inputs stay as grey ghosts, so the still frame shows which file became which |
| 9.3 s | The result drifts out and fades (900 ms) while the next scenario's files arrive |

Scenarios rotate: Convert (PNG to JPG, MP3 to WAV, CSV to JSON), Compress (example sizes, labelled as an example), Merge (three PDFs into one), Bundle (three files into a ZIP). A full rotation takes about 38 s. Two more (PDF pages to JPG, ZIP extraction) are defined in `EXTRA_SCENES`.

### Rules

- **Only real tools.** `validScenes()` checks every input and output against the registry; a scenario whose tool is not available is dropped. HEIC and MP3 output never appear.
- **The official symbol**, never redrawn or spun. Its only motion is one short press per scenario; the ring around it is the progress of the scenario and stays drawn while the result holds.
- **Lanes** are dotted grey; a thin red line draws along each lane as its file travels. No glow, no particles, no pulsing.
- **One clock.** Every element's delay is computed from the scenario start, and scenario changes come from CSS clocks (`hx-next`, `hx-life`), so pausing freezes the whole story at once.
- **No layout shift.** Fixed height; positions use container query units, so the server HTML is already laid out. Measured CLS over 7 s: 0.000006.
- **Pauses** off screen, in hidden tabs, while the converter has files, and with the Pause button. Reduced motion shows the complete Convert scenario as a still frame (`docs/media/phase4/reduced-motion-frame.png`).
- **Hidden from assistive technology**; the page says the same in text.
- **Mobile** is its own composition: 40 px files (52 px from 440 px of width), a shorter caption ("Images, audio and data"), same story.

## Drop zone

A single white surface with a 1.5 px dashed border: no nested boxes. 208 to 220 px tall.

| Element | Spec |
| --- | --- |
| Icon | 40 px circle, red arrow on Convero Red subtle |
| Heading | "Drop your files here", 21 px, 600 |
| Button | "Choose files", 50 px high, 16 px text, 10 px radius, primary red |
| Hint | "or paste from your clipboard" in 14 px, then the accepted formats in a lighter tone |

| State | Treatment |
| --- | --- |
| Default | Dashed `line-strong` border, faint shadow |
| Hover | Border darkens; no scaling |
| Files held over the page | Red dashed border, red-tinted surface, 4 px soft red ring, "Release to add files", the arrow lifts twice |
| Files that cannot be used here (tool pages, judged from the MIME types the browser exposes) | Amber surface, block icon, "These files can't be used here" and what the tool takes. Unknown types count as valid; the real check runs on drop |
| Files added | The workspace replaces the zone in place; on the homepage the animation folds away |

Trust and privacy sit under the zone, not inside it.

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
