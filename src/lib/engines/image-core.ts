/**
 * Image pipeline shared by the Web Worker and the main-thread fallback.
 * Nothing here touches the DOM directly: canvases come from a CanvasEnv,
 * which is OffscreenCanvas inside the worker and <canvas> on the main thread.
 */
import { FORMATS } from "../formats";
import type { Settings } from "../registry";
import { formatBytes, UserError } from "../utils";
import { stripJpegMetadata } from "./jpeg-clean";

export const ENCODABLE = ["png", "jpg", "webp"];
const MAX_PIXELS = 100_000_000;
const MAX_SIDE = 16_384;

export type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type Ctx2D = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
export type Drawable = ImageBitmap | HTMLImageElement | AnyCanvas;

export interface CanvasEnv {
  create(w: number, h: number): AnyCanvas;
  encode(canvas: AnyCanvas, mime: string, quality: number): Promise<Blob | null>;
}

export const offscreenEnv: CanvasEnv = {
  create: (w, h) => new OffscreenCanvas(w, h),
  encode: (c, type, quality) => (c as OffscreenCanvas).convertToBlob({ type, quality }),
};

export const domEnv: CanvasEnv = {
  create: (w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  },
  encode: (c, type, quality) => new Promise((resolve) => (c as HTMLCanvasElement).toBlob(resolve, type, quality)),
};

export function makeCanvas(env: CanvasEnv, w: number, h: number) {
  w = Math.max(1, Math.round(w));
  h = Math.max(1, Math.round(h));
  if (w > MAX_SIDE || h > MAX_SIDE || w * h > MAX_PIXELS) {
    throw new UserError(`The output would be ${w} by ${h} pixels, which is more than a browser can safely handle. Choose a smaller size.`);
  }
  const c = env.create(w, h);
  const ctx = c.getContext("2d") as Ctx2D | null;
  if (!ctx) throw new UserError("Your browser could not create a drawing surface. Close other tabs and try again.");
  ctx.imageSmoothingQuality = "high";
  return { c, ctx };
}

export function release(c: AnyCanvas) {
  c.width = c.height = 0;
}

export async function encode(env: CanvasEnv, canvas: AnyCanvas, format: string, quality: number): Promise<Blob> {
  const mime = FORMATS[format].mime;
  if (format === "webp" && !(await canEncodeWebp(env))) return encodeWebpWasm(canvas, quality);
  const blob = await env.encode(canvas, mime, quality).catch(() => null);
  if (!blob) throw new UserError("Encoding failed. The image may be too large for this device.");
  if (blob.type !== mime) throw new UserError(`Your browser can't encode ${FORMATS[format].label}. Pick another output format.`);
  if (format === "jpg") return new Blob([stripJpegMetadata(new Uint8Array(await blob.arrayBuffer())) as BlobPart], { type: mime });
  return blob;
}

/**
 * Safari, and so every browser on iPhone and iPad, cannot make WebP from a canvas. There the
 * pixels go to libwebp compiled to WebAssembly (@jsquash/webp), loaded from this origin only
 * when needed. Nothing leaves the browser.
 */
async function encodeWebpWasm(canvas: AnyCanvas, quality: number): Promise<Blob> {
  const ctx = canvas.getContext("2d") as Ctx2D | null;
  if (!ctx) throw new UserError("Your browser could not create a drawing surface. Close other tabs and try again.");
  try {
    const { default: webp } = await import("@jsquash/webp/encode");
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const out = await webp(pixels, { quality: Math.round(Math.min(1, Math.max(0, quality)) * 100) });
    return new Blob([out], { type: "image/webp" });
  } catch {
    throw new UserError("Encoding failed. The image may be too large for this device.");
  }
}

let webpSupport: Promise<boolean> | null = null;
/** Whether the browser's own canvas can make WebP (Chrome, Edge, Firefox: yes; Safari: no). */
export function canEncodeWebp(env: CanvasEnv) {
  webpSupport ??= (async () => {
    try {
      const { c } = makeCanvas(env, 1, 1);
      const blob = await env.encode(c, "image/webp", 0.8);
      return blob?.type === "image/webp";
    } catch {
      return false;
    }
  })();
  return webpSupport;
}

/** Decodes raster formats with createImageBitmap, which works in workers too. */
export async function decodeBitmap(blob: Blob, format: string | null) {
  try {
    return await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    const label = format ? (FORMATS[format]?.label ?? format.toUpperCase()) : "this";
    throw new UserError(
      format === "avif" || format === "heic"
        ? `Your browser can't decode ${label} images. Try a recent Chrome, Edge, Firefox or Safari.`
        : `The ${label} file could not be decoded. It may be damaged or not really an image.`,
    );
  }
}

export async function resolveTarget(env: CanvasEnv, setting: string | undefined, input: string | null): Promise<string> {
  if (setting && ENCODABLE.includes(setting)) return setting;
  if (setting === "auto") {
    if (input === "jpg") return "jpg";
    return "webp";
  }
  // "same" or missing: keep input when we can encode it.
  if (input && ENCODABLE.includes(input)) return input;
  return "png";
}

function ratio(value: string) {
  const [a, b] = value.split(":").map(Number);
  return a > 0 && b > 0 ? a / b : 1;
}

/** Draws the decoded image with rotation, flip, crop and resize applied. */
export function render(env: CanvasEnv, src: Drawable, w: number, h: number, s: Settings, target: string): AnyCanvas {
  const rotate = Number(s.rotate ?? 0) % 360;
  const flip = String(s.flip ?? "");
  const flipH = flip === "h" || flip === "both";
  const flipV = flip === "v" || flip === "both";

  // Step 1: orient (rotate and flip) into an intermediate canvas when needed.
  let oriented: Drawable = src;
  let ow = w;
  let oh = h;
  if (rotate || flipH || flipV) {
    const odd = rotate === 90 || rotate === 270;
    ow = odd ? h : w;
    oh = odd ? w : h;
    const { c, ctx } = makeCanvas(env, ow, oh);
    ctx.translate(ow / 2, oh / 2);
    ctx.rotate((rotate * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(src, -w / 2, -h / 2, w, h);
    oriented = c;
  }

  // Step 2: choose the source rectangle (crop) and destination size (resize).
  let sx = 0;
  let sy = 0;
  let sw = ow;
  let sh = oh;
  if (s.crop) {
    const r = ratio(String(s.crop));
    const anchor = String(s.anchor ?? "center");
    const custom = Math.min(100, Math.max(0, Number(s.position ?? 50))) / 100;
    const pos = (free: number) => (anchor === "start" ? 0 : anchor === "end" ? free : anchor === "custom" ? free * custom : free / 2);
    if (ow / oh > r) {
      sw = Math.round(oh * r);
      sx = Math.round(pos(ow - sw));
    } else {
      sh = Math.round(ow / r);
      sy = Math.round(pos(oh - sh));
    }
  }

  let dw = sw;
  let dh = sh;
  const resize = String(s.resize ?? "none");
  if (resize === "percent") {
    const p = Number(s.percent ?? 100) / 100;
    dw = sw * p;
    dh = sh * p;
  } else if (resize === "dimensions") {
    const bw = Number(s.width) || 0;
    const bh = Number(s.height) || 0;
    const fit = String(s.fit ?? "contain");
    if (!bw && !bh) throw new UserError("Enter a width, a height, or both.");
    if (!bw || !bh) {
      dw = bw || (sw * bh) / sh;
      dh = bh || (sh * bw) / sw;
    } else if (fit === "stretch") {
      dw = bw;
      dh = bh;
    } else if (fit === "contain") {
      const k = Math.min(bw / sw, bh / sh);
      dw = sw * k;
      dh = sh * k;
    } else {
      // cover: fill the box, then trim the overflow from the source evenly
      const r = bw / bh;
      if (sw / sh > r) {
        const nw = sh * r;
        sx += (sw - nw) / 2;
        sw = nw;
      } else {
        const nh = sw / r;
        sy += (sh - nh) / 2;
        sh = nh;
      }
      dw = bw;
      dh = bh;
    }
  }
  const maxSide = Number(s.maxSide) || 0;
  if (maxSide > 0 && Math.max(dw, dh) > maxSide) {
    const k = maxSide / Math.max(dw, dh);
    dw *= k;
    dh *= k;
  }

  const { c, ctx } = makeCanvas(env, dw, dh);
  if (target === "jpg") {
    ctx.fillStyle = String(s.background || "#ffffff");
    ctx.fillRect(0, 0, c.width, c.height);
  }
  ctx.drawImage(oriented, sx, sy, sw, sh, 0, 0, c.width, c.height);
  if (oriented !== src) release(oriented as AnyCanvas);
  return c;
}

export interface ProcessHooks {
  onProgress: (fraction: number | null) => void;
  checkAborted: () => void;
}

/** Renders and encodes one image, including the target-size search. */
export async function processImage(
  env: CanvasEnv,
  source: Drawable,
  w: number,
  h: number,
  settings: Settings,
  input: string | null,
  formatSetting: string,
  hooks: ProcessHooks,
): Promise<{ blob: Blob; format: string; note?: string; warning?: boolean }> {
  hooks.onProgress(null);
  const target = await resolveTarget(env, formatSetting, input);
  const canvas = render(env, source, w, h, settings, target);
  const notes: string[] = [];
  let warning = false;
  if (input === "gif") notes.push("Only the first frame of an animated GIF is kept.");

  try {
    const lossy = target === "jpg" || target === "webp";
    const q = Math.min(1, Math.max(0.01, Number(settings.quality ?? 90) / 100));
    let blob = await encode(env, canvas, target, q);

    const targetKB = Number(settings.targetKB) || 0;
    if (targetKB > 0) {
      const limit = targetKB * 1024;
      if (!lossy) {
        warning = blob.size > limit;
        notes.push(
          warning
            ? `A target size needs JPG or WebP output, so it was not applied to PNG. This PNG is ${formatBytes(blob.size)}, over the ${formatBytes(limit)} target.`
            : "A target size needs JPG or WebP output, so it was not applied to PNG.",
        );
      } else if (blob.size > limit) {
        // Binary search on quality for the largest quality that fits.
        let lo = 0.02;
        let hi = q;
        let best: Blob | null = null;
        for (let i = 0; i < 8; i++) {
          hooks.checkAborted();
          hooks.onProgress((i + 1) / 8);
          const mid = (lo + hi) / 2;
          const candidate = await encode(env, canvas, target, mid);
          if (candidate.size <= limit) {
            best = candidate;
            lo = mid;
          } else {
            hi = mid;
          }
        }
        blob = best ?? (await encode(env, canvas, target, 0.02));
      }
      if (lossy) {
        warning = blob.size > limit;
        notes.push(
          blob.size <= limit
            ? `Target of ${formatBytes(limit)} reached.`
            : `Target of ${formatBytes(limit)} could not be reached at this size. The smallest result is ${formatBytes(blob.size)}. Try reducing the longest side too.`,
        );
      }
    }
    hooks.checkAborted();
    return { blob, format: target, note: notes.join(" ") || undefined, warning };
  } finally {
    release(canvas);
  }
}

/** Prepares an image for embedding in a PDF: PNG kept as is, everything else redrawn. */
export async function pdfImage(env: CanvasEnv, source: Drawable, w: number, h: number, input: string | null, original?: ArrayBuffer) {
  if (input === "png" && original) return { bytes: new Uint8Array(original), kind: "png" as const, w, h };
  // JPGs are redrawn so camera orientation (EXIF) is applied to the pixels.
  const { c, ctx } = makeCanvas(env, w, h);
  ctx.drawImage(source, 0, 0, w, h);
  const kind = input === "jpg" ? ("jpg" as const) : ("png" as const);
  const blob = await encode(env, c, kind, 0.95);
  release(c);
  return { bytes: new Uint8Array(await blob.arrayBuffer()), kind, w, h };
}
