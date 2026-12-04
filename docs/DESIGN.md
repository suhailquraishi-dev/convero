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

Lucide, default stroke, at 14 to 16 px inline, 18 to 20 px in buttons and headers, 24 to 28 px for feature icons. Format icons come from `FileIcon` at 24, 28, 32 or 40 px.

## Motion

Hover and colour changes 120 ms, menus and popovers 160 ms, dialogs and sheets 200 ms, new queue rows 200 ms. Nothing floats, loops or animates on its own except progress indicators. `prefers-reduced-motion` turns all of it off.

## Brand assets

The logo kit lives in `public/brand/`:

| File | Use |
| --- | --- |
| `logo-horizontal-primary.svg` | Light surfaces: the header (`<Logo />`), Open Graph image |
| `logo-horizontal-reversed.svg` | Dark surfaces: the footer (`<Logo surface="dark" />`) |
| `logo-horizontal-black.svg`, `logo-horizontal-white.svg` | Single colour uses |
| `social-avatar.svg` | Source of the 180 px app icon (`src/app/apple-icon.png`) |

`src/app/icon.svg` (favicon) is the red icon. `src/app/opengraph-image.png` is the primary lockup on white at 1200 by 630.

Kit rules: Convero Red is never used for body text. Keep clear space of a quarter of the icon height around the logo, and never show the horizontal lockup narrower than 120 px (it renders at 126 px in the header).
