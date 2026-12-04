# Convero

Browser-first file converter. Images, PDFs, audio and data files are converted on the user's device: no account, no uploads.

## Run it locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3000 |
| `npm run build` then `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |

`npm install` runs `scripts/copy-pdf-worker.mjs`, which copies the pdf.js worker into `public/` (it is git-ignored).

## What works today

48 tools run in the browser. 27 more are listed on the homepage and in `/tools` as **Soon** and cannot be used yet.

| Family | Ready |
| --- | --- |
| Image | PNG, JPG, WebP, SVG, GIF, BMP, AVIF, ICO to PNG/JPG/WebP; compress (quality or target size); resize; crop to ratio; rotate; flip; strip metadata |
| PDF | Merge, split, rotate, extract pages, delete pages, images to PDF, PDF to JPG/PNG, PDF to TXT |
| Audio | MP3, OGG, FLAC, M4A, AAC to WAV; soundtrack from MP4/WebM/MOV to WAV; trim |
| Developer | JSON formatter, CSV to JSON, JSON to CSV |
| Archives | Create ZIP, extract ZIP |

The homepage has the universal converter (drop any mix of files, choose an output per file or one for all, combine into a PDF or ZIP) plus the full catalogue of every conversion.

## Project structure

```
src/
  app/                  routes: /, /convert, /tools, /tools/[category], /[slug], /privacy, /terms, /help, sitemap, robots
  components/
    workspace/          Workspace (upload, queue, results), SettingsDialog, SettingsFields
    CommandPalette.tsx  Ctrl/Cmd+K tool search with recent tools
    ToolDirectory.tsx   searchable catalogue of every tool
    Header, Footer, Hero, Sections, Prose
  lib/
    formats.ts          format ids, labels, extensions, categories
    registry.ts         every tool: inputs, output, engine, settings schema, status
    detect.ts           file type detection from file signatures
    engines/            image (Web Worker + OffscreenCanvas), pdf (pdf-lib), pdfjs (render/text), audio (Web Audio + WAV), data, zip (JSZip)
public/brand/           logo kit (horizontal lockups, social avatar)
docs/
  REGISTRY.md           how the conversion registry works
  DESIGN.md             design tokens and rules
  TEST-REPORT.md        what was tested and known limitations
```

## Adding a tool

Add an entry to `src/lib/registry.ts`. Pages, the homepage catalogue, search, the universal converter dropdowns and the sitemap all read from the registry. See `docs/REGISTRY.md`.

## Not built yet (by design)

Server processing, accounts, pricing, payments and the API are P1/P2 in the PRD and need approval first. Nothing in the app uploads files.
