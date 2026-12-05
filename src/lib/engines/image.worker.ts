/// <reference lib="webworker" />
/**
 * Image Web Worker. Decoding, drawing and encoding all happen here on an
 * OffscreenCanvas so large images never block the page. One worker runs one
 * job; cancelling terminates the worker, which stops the work immediately.
 */
import type { Settings } from "../registry";
import { UserError } from "../utils";
import { decodeBitmap, offscreenEnv, pdfImage, processImage } from "./image-core";

export type WorkerRequest =
  | { op: "process"; file?: Blob; bitmap?: ImageBitmap; w?: number; h?: number; format: string | null; settings: Settings; formatSetting: string }
  | { op: "pdf-image"; file?: Blob; bitmap?: ImageBitmap; w?: number; h?: number; format: string | null };

export type WorkerResponse =
  | { type: "progress"; value: number | null }
  | { type: "done"; blob: Blob; format: string; note?: string; warning?: boolean }
  | { type: "pdf-image"; bytes: Uint8Array; kind: "png" | "jpg"; w: number; h: number }
  | { type: "error"; message: string; user: boolean };

const scope = self as unknown as DedicatedWorkerGlobalScope;
const post = (msg: WorkerResponse, transfer: Transferable[] = []) => scope.postMessage(msg, transfer);

scope.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const req = e.data;
  let bitmap = req.bitmap;
  try {
    // SVGs are rasterised on the main thread (workers can't load them) and arrive as a bitmap.
    if (!bitmap) bitmap = await decodeBitmap(req.file!, req.format);
    const w = req.w ?? bitmap.width;
    const h = req.h ?? bitmap.height;

    if (req.op === "process") {
      const res = await processImage(offscreenEnv, bitmap, w, h, req.settings, req.format, req.formatSetting, {
        onProgress: (value) => post({ type: "progress", value }),
        checkAborted: () => {},
      });
      post({ type: "done", ...res });
    } else {
      const original = req.format === "png" && req.file ? await req.file.arrayBuffer() : undefined;
      const res = await pdfImage(offscreenEnv, bitmap, w, h, req.format, original);
      post({ type: "pdf-image", ...res }, [res.bytes.buffer as ArrayBuffer]);
    }
  } catch (err) {
    const user = err instanceof UserError;
    const memory = err instanceof RangeError || (err instanceof Error && /memory|allocation/i.test(err.message));
    post({
      type: "error",
      user: user || memory,
      message: user
        ? (err as Error).message
        : memory
          ? "This device ran out of memory for this file. Try a smaller file or close other tabs."
          : "Something went wrong while converting this file. Try again, or try a different file.",
    });
  } finally {
    bitmap?.close();
  }
};
