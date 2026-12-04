# Design system

Derived from the four supplied references: a deep ink hero with a cool aurora light (Kito), white rounded panels floating over it, pill-shaped buttons, a step list with connecting line (Nexpage), and a soft iridescent gradient used sparingly (pricing reference).

Tokens live in `src/app/globals.css` under `@theme` and are used as Tailwind classes (`bg-ink`, `text-fg-2`, `rounded-panel`, ...).

| Token | Value | Use |
| --- | --- | --- |
| Font | Geist Sans (Geist Mono for shortcuts) | One family, weights 400/500/600 |
| `ink`, `ink-2`, `ink-3` | #07090c, #0e1217, #161b22 | Hero, dark sections, footer |
| `canvas`, `surface`, `sunken` | #f4f5f7, #ffffff, #f1f2f4 | Page, panels, inset areas |
| `fg`, `fg-2`, `fg-3` | #0b0d10, #4b5260, #6b7280 | Text levels (all pass 4.5:1 on white) |
| `accent` | #2f6fde | Focus rings, progress, links |
| `success`, `danger`, `warn` | green, red, amber with `-soft` backgrounds | Status badges, always with an icon and text |
| `radius-panel/card/control` | 24 / 16 / 12 px | Panels, cards, inputs. Buttons are pills |
| Spacing | 4 px scale | Gaps 8/12/16/24, sections 64 to 80 |
| Width | 1200 px content, 1000 px workspace | 16 px mobile and 32 px desktop gutters |
| Controls | 40 to 48 px high | Primary buttons 48, row actions 40 |
| Motion | 150 to 220 ms | Fades and sheet entry only; disabled with reduced motion |

Type scale: hero 34/44/56 px at 1.1, H2 28 to 32 px, H3 18 px, body 16/24, labels 14, supporting 13.

Buttons: primary is black pill with white text on light surfaces; secondary is outlined pill; tertiary is text with a hover fill.
Icons: Lucide, stroke 1.75.

## Brand

The logo kit lives in `public/brand/`:

| File | Use |
| --- | --- |
| `logo-horizontal-reversed.svg` | Dark surfaces: site header and footer (`<Logo />`, the default) |
| `logo-horizontal-primary.svg` | Light surfaces (`<Logo tone="dark" />`), Open Graph image |
| `logo-horizontal-black.svg`, `logo-horizontal-white.svg` | Single-colour uses |
| `social-avatar.svg` | Source of the 180 px app icon (`src/app/apple-icon.png`) |

`src/app/icon.svg` (favicon) is the red icon from the primary lockup. `src/app/opengraph-image.png` is the primary lockup on white at 1200 by 630.

Kit rules: Convero Red `#E60023` is for the icon only, never body text. Ink is `#111111`. Keep clear space of a quarter of the icon height on every side, and never show the horizontal lockup narrower than 120 px (it renders at 136 px in the header).
