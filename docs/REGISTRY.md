# Conversion registry

Source: `src/lib/registry.ts`. Every page, list, search result and dropdown is generated from it.

## Tool fields

| Field | Meaning |
| --- | --- |
| `slug` | URL path (`/png-to-jpg`) and id |
| `title`, `description` | Page title, meta description, catalogue label |
| `action` | Short label in the universal converter dropdown (`JPG`, `Compress`) |
| `kind` | `convert` (changes format) or `edit` (same family). Groups the dropdown |
| `category` | `image`, `pdf`, `audio`, `video`, `document`, `developer`, `archive`, `font` |
| `inputs` | Accepted format ids from `formats.ts`; `any` accepts every file |
| `output` | Output format id, or `same` |
| `mode` | `each`: one job per file. `combine`: all files make one result (merge, images to PDF, ZIP) |
| `engine` | `image`, `pdf`, `pdfjs`, `audio`, `data`, `zip`, or `none` |
| `op` | Operation inside the engine (`merge`, `split`, `render`, ...) |
| `status` | `available` or `soon`. Only `available` tools get a page, appear in search and the sitemap, and can run |
| `preset` | Fixed settings (for example `{ format: "jpg" }` for PNG to JPG) |
| `settings` | Schema for the options UI: `range`, `number`, `select`, `toggle`, `text`, `color`. `showIf: { key, is | not }` hides a field based on another |
| `maxSizeMB` | Per-file limit, checked before running |
| `minFiles` | Minimum files for combine tools |
| `requires` | Browser capability the tool depends on (informational) |

## Engine contract

`src/lib/engines/index.ts` exposes `runTool(tool, files, settings, ctx)` which returns `{ outputs: { blob, name, format }[], note? }`.
`ctx` gives an `AbortSignal`, an `onProgress(fraction | null)` callback (null means indeterminate; percentages are never invented) and the detected formats.
Engines are lazy loaded, so PDF and ZIP libraries are only downloaded when needed.

### Image worker

`engines/image.ts` sends each image job to `engines/image.worker.ts`, a module Web Worker that decodes with `createImageBitmap`, draws on an `OffscreenCanvas` and encodes with `convertToBlob`. The drawing pipeline itself is in `engines/image-core.ts` and is shared with the fallback.

- One worker per job (the workspace runs at most two at once). Cancelling terminates the worker, so CPU work stops immediately.
- SVG can't be loaded inside a worker, so it is rasterised on the main thread and sent over as a transferable `ImageBitmap`.
- If the browser has no `OffscreenCanvas` 2D support, or the worker fails to load, the same pipeline runs on the main thread with a normal `<canvas>`.
- Images to PDF also uses the worker to prepare each page image.
Errors meant for users are thrown as `UserError`; anything else becomes a generic message from `describeError`.

A future server engine should implement the same contract (upload, create job, poll status, download) so the workspace does not change.

## Enabling a "soon" tool

1. Implement the operation in an engine.
2. Set `engine`, `op`, `settings` and `status: "available"`.
3. Test it with real files, including damaged and oversized ones, before shipping.
