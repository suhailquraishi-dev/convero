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
| Hero file movement | 950 ms | `cubic-bezier(.65,0,.35,1)` |

Apart from progress indicators, the hero animation is the only thing that moves on its own. `prefers-reduced-motion` turns all motion off; the hero then shows one still frame.

## Hero conversion animation

`src/components/hero/HeroConversionAnimation.tsx`, driven by `src/components/hero/scenes.ts`.

Files of several kinds arrive on the left, move into the Convero mark and come out converted on the right. Four scenes loop in about 12.6 s (three beats of 1.05 s each):

1. PNG, SVG, JPG become JPG, PNG, WebP (Convert)
2. Two PDFs become one (Merge)
3. A large JPG becomes a smaller JPG (Compress)
4. MP3 to WAV and CSV to JSON (Convert)

Rules:

- **Only real tools.** `validScenes()` drops any scene whose tool is not available in the registry and checks every input/output pair. HEIC and MP3 output never appear. Add scenes to `HERO_SCENES` (spare ones are in `EXTRA_SCENES`) as engines ship.
- **The mark is the official symbol**, never redrawn, never spun. It gets a short press (scale 0.88) and a ring that draws once as files enter.
- **Every held frame tells the truth.** A scene's inputs and outputs never share the stage with another scene's files; the first frame shows scene 1's inputs and outputs together so a still screenshot reads correctly.
- **No layout shift.** The box is a fixed 104 px (mobile) or 132 px (640 px and up) and is laid out with container query units, so the server HTML is already in position before JavaScript runs.
- **Pauses** when less than 20% is on screen, when the tab is hidden, and with the Pause button (outside the decorative region, keyboard reachable). Reduced motion: still frame, no button.
- **Hidden from assistive technology** (`aria-hidden`). The page has the same information as text (a visually hidden summary under the heading, plus metadata).

Explorations: three directions were built on a temporary page (removed before launch; see git history at c0f5b65): A, a mixed stream through the mark (chosen); B, one file at a time with labelled pairs (clear but too narrow to show range); C, batches (close to A but busier). A recording of the final loop is in `docs/media/hero-animation.mp4`.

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
