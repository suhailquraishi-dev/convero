import { FORMATS } from "../formats";
import type { Settings, Tool } from "../registry";
import { baseName, formatBytes, throwIfAborted, UserError } from "../utils";
import type { RunContext, RunResult } from "./types";

const ENCODABLE = ["png", "jpg", "webp"];
const MAX_PIXELS = 100_000_000;
const MAX_SIDE = 16_384;

type Drawable = ImageBitmap | HTMLImageElement | HTMLCanvasElement;

let webpSupport: boolean | null = null;
export function canEncodeWebp() {
  if (webpSupport === null) {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    webpSupport = c.toDataURL("image/webp").startsWith("data:image/webp");
  }
  return webpSupport;
}

async function loadSvg(file: File): Promise<{ img: HTMLImageElement; w: number; h: number }> {
  const text = await file.text();
  const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode().catch(() => {
      throw new UserError("This SVG could not be read. It may be malformed or reference external files.");
    });
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    if (!w || !h) {
      const vb = text.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
      if (vb) {
        w = parseFloat(vb[1]);
        h = parseFloat(vb[2]);
      } else {
        w = h = 1024;
      }
    }
    // Small icons render blurry; rasterise vectors at a useful minimum size.
    const scale = Math.max(w, h) < 1024 ? 1024 / Math.max(w, h) : 1;
    return { img, w: Math.round(w * scale), h: Math.round(h * scale) };
  } finally {
    // The decoded image stays usable after the URL is revoked.
    URL.revokeObjectURL(url);
  }
}

export async function decodeImage(file: File, format: string | null): Promise<{ source: Drawable; w: number; h: number; close: () => void }> {
  if (format === "svg") {
    const { img, w, h } = await loadSvg(file);
    return { source: img, w, h, close: () => {} };
  }
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { source: bmp, w: bmp.width, h: bmp.height, close: () => bmp.close() };
  } catch {
    const label = format ? FORMATS[format]?.label ?? format.toUpperCase() : "this";
    throw new UserError(
      format === "avif" || format === "heic"
        ? `Your browser can't decode ${label} images. Try a recent Chrome, Edge, Firefox or Safari.`
        : `The ${label} file could not be decoded. It may be damaged or not really an image.`,
    );
  }
}

function makeCanvas(w: number, h: number) {
  if (w > MAX_SIDE || h > MAX_SIDE || w * h > MAX_PIXELS) {
    throw new UserError(`The output would be ${w} by ${h} pixels, which is more than a browser can safely handle. Choose a smaller size.`);
  }
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext("2d");
  if (!ctx) throw new UserError("Your browser could not create a drawing surface. Close other tabs and try again.");
  ctx.imageSmoothingQuality = "high";
  return { c, ctx };
}

function encode(canvas: HTMLCanvasElement, format: string, quality: number): Promise<Blob> {
  const mime = FORMATS[format].mime;
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new UserError("Encoding failed. The image may be too large for this device."));
        if (blob.type !== mime) return reject(new UserError(`Your browser can't encode ${FORMATS[format].label}. Pick another output format.`));
        resolve(blob);
      },
      mime,
      quality,
    );
  });
}

function resolveTarget(setting: string | undefined, input: string | null): string {
  if (setting && ENCODABLE.includes(setting)) return setting;
  if (setting === "auto") {
    if (input === "jpg") return "jpg";
    return canEncodeWebp() ? "webp" : "jpg";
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
function render(src: Drawable, w: number, h: number, s: Settings, target: string) {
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
    const { c, ctx } = makeCanvas(ow, oh);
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
    const pos = (free: number) => (anchor === "start" ? 0 : anchor === "end" ? free : free / 2);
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
  dw = Math.max(1, Math.round(dw));
  dh = Math.max(1, Math.round(dh));

  const { c, ctx } = makeCanvas(dw, dh);
  if (target === "jpg") {
    ctx.fillStyle = String(s.background || "#ffffff");
    ctx.fillRect(0, 0, dw, dh);
  }
  ctx.drawImage(oriented, sx, sy, sw, sh, 0, 0, dw, dh);
  if (oriented instanceof HTMLCanvasElement) {
    oriented.width = oriented.height = 0;
  }
  return c;
}

export async function runImage(tool: Tool, files: File[], settings: Settings, ctx: RunContext): Promise<RunResult> {
  const file = files[0];
  const input = ctx.formats[0];
  ctx.onProgress(null);
  const target = resolveTarget(String(settings.format ?? (tool.output === "same" ? "same" : tool.output)), input);
  const { source, w, h, close } = await decodeImage(file, input);
  throwIfAborted(ctx.signal);

  const notes: string[] = [];
  let canvas: HTMLCanvasElement;
  try {
    canvas = render(source, w, h, settings, target);
  } finally {
    close();
  }
  if (input === "gif") notes.push("Only the first frame of an animated GIF is kept.");

  try {
    const lossy = target === "jpg" || target === "webp";
    const q = Math.min(1, Math.max(0.01, Number(settings.quality ?? 90) / 100));
    let blob = await encode(canvas, target, q);

    const targetKB = Number(settings.targetKB) || 0;
    if (targetKB > 0) {
      const limit = targetKB * 1024;
      if (!lossy) {
        notes.push("A target size needs JPG or WebP output, so it was not applied to PNG.");
      } else if (blob.size > limit) {
        // Binary search on quality for the largest quality that fits.
        let lo = 0.02;
        let hi = q;
        let best: Blob | null = null;
        for (let i = 0; i < 8; i++) {
          throwIfAborted(ctx.signal);
          ctx.onProgress((i + 1) / 8);
          const mid = (lo + hi) / 2;
          const candidate = await encode(canvas, target, mid);
          if (candidate.size <= limit) {
            best = candidate;
            lo = mid;
          } else {
            hi = mid;
          }
        }
        if (best) {
          blob = best;
        } else {
          blob = await encode(canvas, target, 0.02);
          notes.push(
            blob.size <= limit
              ? ""
              : `Target of ${formatBytes(limit)} could not be reached at this size. The smallest result is ${formatBytes(blob.size)}. Try reducing the longest side too.`,
          );
        }
      }
      if (blob.size <= limit && lossy) notes.push(`Target of ${formatBytes(limit)} reached.`);
    }

    throwIfAborted(ctx.signal);
    const ext = FORMATS[target].extensions[0];
    const suffix = tool.kind === "edit" && input === target ? `-${tool.slug.split("-")[0]}` : "";
    return {
      outputs: [{ blob, name: `${baseName(file.name)}${suffix}.${ext}`, format: target }],
      note: notes.filter(Boolean).join(" ") || undefined,
    };
  } finally {
    canvas.width = canvas.height = 0;
  }
}

/** Converts any decodable image to PNG or JPEG bytes for embedding in a PDF. */
export async function imageForPdf(file: File, format: string | null): Promise<{ bytes: Uint8Array; kind: "png" | "jpg"; w: number; h: number }> {
  if (format === "png") {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { w, h, close } = await decodeImage(file, format);
    close();
    return { bytes, kind: "png", w, h };
  }
  // JPGs are redrawn so camera orientation (EXIF) is applied to the pixels.
  const { source, w, h, close } = await decodeImage(file, format);
  try {
    const { c, ctx } = makeCanvas(w, h);
    ctx.drawImage(source, 0, 0, w, h);
    const kind = format === "jpg" ? "jpg" : "png";
    const blob = await encode(c, kind, 0.95);
    c.width = c.height = 0;
    return { bytes: new Uint8Array(await blob.arrayBuffer()), kind, w, h };
  } finally {
    close();
  }
}

export { encode as encodeCanvas, makeCanvas };
