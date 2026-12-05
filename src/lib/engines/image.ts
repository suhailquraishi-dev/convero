/**
 * Main-thread entry for the image engine. Work is sent to a Web Worker
 * (image.worker.ts) when the browser supports OffscreenCanvas; otherwise the
 * same pipeline runs here on a regular <canvas>.
 */
import { FORMATS } from "../formats";
import type { Settings, Tool } from "../registry";
import { report } from "../monitoring";
import { baseName, throwIfAborted, UserError } from "../utils";
import { decodeBitmap, domEnv, encode, makeCanvas as coreMakeCanvas, pdfImage, processImage, type AnyCanvas, type Drawable } from "./image-core";
import type { RunContext, RunResult } from "./types";
import type { WorkerRequest, WorkerResponse } from "./image.worker";

/* -------------------------- capability detection -------------------------- */

let workerSupport: boolean | null = null;
/** True when image work can run off the main thread. */
export function canUseImageWorker() {
  if (workerSupport === null) {
    try {
      workerSupport =
        typeof Worker !== "undefined" &&
        typeof OffscreenCanvas !== "undefined" &&
        "convertToBlob" in OffscreenCanvas.prototype &&
        !!new OffscreenCanvas(1, 1).getContext("2d");
    } catch {
      workerSupport = false;
    }
  }
  return workerSupport;
}

class WorkerUnavailable extends Error {}

/** Longest a worker may go without reporting progress before it is stopped. */
const WORKER_TIMEOUT_MS = 90_000;

/** Runs one request in a fresh worker. Aborting terminates the worker. */
function callWorker(req: WorkerRequest, signal: AbortSignal, onProgress: (v: number | null) => void, transfer: Transferable[] = []) {
  return new Promise<WorkerResponse>((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./image.worker.ts", import.meta.url), { type: "module" });
    } catch {
      reject(new WorkerUnavailable());
      return;
    }
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      worker.terminate();
      fn();
    };
    const onAbort = () => finish(() => reject(new DOMException("Cancelled", "AbortError")));
    // A stuck decoder or encoder must not hold the queue forever. The timer restarts on progress.
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        report("worker_timeout", undefined, { engine: "image", format: req.format ?? undefined });
        finish(() => reject(new UserError("This image took too long to process and was stopped. Try a smaller image.")));
      }, WORKER_TIMEOUT_MS);
    };
    if (signal.aborted) return onAbort();
    signal.addEventListener("abort", onAbort);

    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data;
      if (msg.type === "progress") {
        arm();
        onProgress(msg.value);
      }
      else if (msg.type === "error") finish(() => reject(msg.user ? new UserError(msg.message) : new Error(msg.message)));
      else finish(() => resolve(msg));
    };
    // A load failure (blocked script, old browser) means we fall back to the main thread.
    worker.onerror = (e) => {
      e.preventDefault();
      report("worker_crash", undefined, { engine: "image", format: req.format ?? undefined });
      finish(() => reject(new WorkerUnavailable()));
    };
    arm();
    worker.postMessage(req, transfer);
  });
}

/* ---------------------------------- SVG ---------------------------------- */

/** Workers can't load SVG, so vectors are rasterised here and sent over as a bitmap. */
async function rasteriseSvg(file: File): Promise<{ bitmap: ImageBitmap; w: number; h: number }> {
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
    w = Math.round(w * scale);
    h = Math.round(h * scale);
    const { c, ctx } = coreMakeCanvas(domEnv, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const bitmap = await createImageBitmap(c as HTMLCanvasElement);
    c.width = c.height = 0;
    return { bitmap, w, h };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function decodeOnMainThread(file: File, format: string | null): Promise<{ source: Drawable; w: number; h: number; close: () => void }> {
  if (format === "svg") {
    const { bitmap, w, h } = await rasteriseSvg(file);
    return { source: bitmap, w, h, close: () => bitmap.close() };
  }
  const bmp = await decodeBitmap(file, format);
  return { source: bmp, w: bmp.width, h: bmp.height, close: () => bmp.close() };
}

/** Builds the worker payload: a bitmap for SVG, the raw file for everything else. */
async function workerInput(file: File, format: string | null) {
  if (format === "svg") {
    const { bitmap, w, h } = await rasteriseSvg(file);
    return { payload: { bitmap, w, h }, transfer: [bitmap] as Transferable[] };
  }
  return { payload: { file }, transfer: [] as Transferable[] };
}

/* ------------------------------- public API ------------------------------- */

export async function runImage(tool: Tool, files: File[], settings: Settings, ctx: RunContext): Promise<RunResult> {
  const file = files[0];
  const input = ctx.formats[0];
  const formatSetting = String(settings.format ?? (tool.output === "same" ? "same" : tool.output));
  ctx.onProgress(null);

  let res: { blob: Blob; format: string; note?: string; warning?: boolean } | null = null;
  if (canUseImageWorker()) {
    try {
      const { payload, transfer } = await workerInput(file, input);
      const msg = await callWorker({ op: "process", format: input, settings, formatSetting, ...payload }, ctx.signal, ctx.onProgress, transfer);
      if (msg.type === "done") res = msg;
    } catch (e) {
      if (!(e instanceof WorkerUnavailable)) throw e;
      workerSupport = false;
    }
  }
  if (!res) {
    const { source, w, h, close } = await decodeOnMainThread(file, input);
    try {
      throwIfAborted(ctx.signal);
      res = await processImage(domEnv, source, w, h, settings, input, formatSetting, {
        onProgress: ctx.onProgress,
        checkAborted: () => throwIfAborted(ctx.signal),
      });
    } finally {
      close();
    }
  }

  const ext = FORMATS[res.format].extensions[0];
  const suffix = tool.kind === "edit" && input === res.format ? `-${tool.slug.split("-")[0]}` : "";
  return { outputs: [{ blob: res.blob, name: `${baseName(file.name)}${suffix}.${ext}`, format: res.format }], note: res.note, warning: res.warning };
}

/** Converts any decodable image to PNG or JPEG bytes for embedding in a PDF. */
export async function imageForPdf(file: File, format: string | null, signal: AbortSignal = new AbortController().signal) {
  if (canUseImageWorker()) {
    try {
      const { payload, transfer } = await workerInput(file, format);
      const msg = await callWorker({ op: "pdf-image", format, ...payload }, signal, () => {}, transfer);
      if (msg.type === "pdf-image") return msg;
    } catch (e) {
      if (!(e instanceof WorkerUnavailable)) throw e;
      workerSupport = false;
    }
  }
  const { source, w, h, close } = await decodeOnMainThread(file, format);
  try {
    const original = format === "png" ? await file.arrayBuffer() : undefined;
    return await pdfImage(domEnv, source, w, h, format, original);
  } finally {
    close();
  }
}

/* Main-thread canvas helpers used by the pdf.js renderer. */
export function makeCanvas(w: number, h: number) {
  const { c, ctx } = coreMakeCanvas(domEnv, w, h);
  return { c: c as HTMLCanvasElement, ctx: ctx as CanvasRenderingContext2D };
}

export function encodeCanvas(canvas: AnyCanvas, format: string, quality: number) {
  return encode(domEnv, canvas, format, quality);
}
