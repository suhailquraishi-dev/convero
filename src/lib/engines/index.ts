import type { Settings, Tool } from "../registry";
import { UserError } from "../utils";
import type { IssueKind } from "../monitoring";
import type { RunContext, RunResult } from "./types";

/**
 * Single entry point for every conversion. Engines are lazy loaded so the
 * homepage does not download PDF or ZIP libraries until they are needed.
 */
export async function runTool(tool: Tool, files: File[], settings: Settings, ctx: RunContext): Promise<RunResult> {
  if (tool.status !== "available") throw new UserError(`${tool.title} is not available yet.`);
  for (const f of files) {
    if (f.size > tool.maxSizeMB * 1024 * 1024) {
      throw new UserError(`"${f.name}" is larger than the ${tool.maxSizeMB} MB limit for ${tool.title}.`);
    }
    if (f.size === 0) throw new UserError(`"${f.name}" is empty.`);
  }
  const merged = { ...settings, ...(tool.preset ?? {}) };
  // User choices win over presets for keys the tool exposes.
  for (const def of tool.settings) if (def.key in settings) merged[def.key] = settings[def.key];

  switch (tool.engine) {
    case "image":
      return (await import("./image")).runImage(tool, files, merged, ctx);
    case "pdf":
      return (await import("./pdf")).runPdf(tool, files, merged, ctx);
    case "pdfjs":
      return (await import("./pdfjs")).runPdfjs(tool, files, merged, ctx);
    case "data":
      return (await import("./data")).runData(tool, files, merged);
    case "zip":
      return (await import("./zip")).runZip(tool, files, merged, ctx);
    case "audio":
      return (await import("./audio")).runAudio(tool, files, merged, ctx);
    default:
      throw new UserError(`${tool.title} is not available yet.`);
  }
}

/**
 * Load a tool's engine ahead of use, so it also works if the connection drops
 * after the page has loaded. Called when the browser is idle on tool pages, and
 * as soon as the universal converter knows which tool a file needs.
 */
const warmed = new Set<string>();
export function warmEngine(tool: Tool | undefined) {
  if (!tool || tool.status !== "available" || warmed.has(tool.engine)) return;
  warmed.add(tool.engine);
  const loaders: Record<string, () => Promise<unknown>> = {
    image: () => import("./image"),
    pdf: () => import("./pdf").then((m) => m.warmPdf()),
    pdfjs: () => import("./pdfjs").then((m) => m.warmPdfjs()),
    data: () => import("./data"),
    zip: () => import("./zip").then((m) => m.warmZip()),
    audio: () => import("./audio"),
  };
  (loaders[tool.engine]?.() ?? Promise.resolve()).catch((e) => {
    warmed.delete(tool.engine);
    // Offline is expected and retried later; anything else means the engine itself is broken.
    if (typeof navigator === "undefined" || navigator.onLine) void import("../monitoring").then((m) => m.report("engine_load_failed", e, { engine: tool.engine, tool: tool.slug }));
  });
}

function isLoadFailure(e: unknown) {
  const text = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  return /ChunkLoadError|Loading chunk|dynamically imported module|Failed to fetch|NetworkError|importScripts/i.test(text);
}

/** Which monitoring issue a failed conversion is, or null for a cancel or an offline load failure. */
export function issueKind(e: unknown): IssueKind | null {
  if (e instanceof DOMException && e.name === "AbortError") return null;
  if (e instanceof UserError) return "conversion_rejected";
  if (isLoadFailure(e)) return typeof navigator !== "undefined" && !navigator.onLine ? null : "engine_load_failed";
  if (e instanceof RangeError || (e instanceof Error && /memory|allocation/i.test(e.message))) return "out_of_memory";
  return "conversion_error";
}

export function describeError(e: unknown): string {
  if (e instanceof UserError) return e.message;
  if (isLoadFailure(e) || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return "This tool had not finished loading when the connection dropped. Reconnect and try again; your files are still here.";
  }
  if (e instanceof DOMException && e.name === "AbortError") return "Cancelled.";
  if (e instanceof RangeError || (e instanceof Error && /memory|allocation/i.test(e.message))) {
    return "This device ran out of memory for this file. Try a smaller file or close other tabs.";
  }
  return "Something went wrong while converting this file. Try again, or try a different file.";
}
