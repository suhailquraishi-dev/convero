import type { Settings, Tool } from "../registry";
import { UserError } from "../utils";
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

export function describeError(e: unknown): string {
  if (e instanceof UserError) return e.message;
  if (e instanceof DOMException && e.name === "AbortError") return "Cancelled.";
  if (e instanceof RangeError || (e instanceof Error && /memory|allocation/i.test(e.message))) {
    return "This device ran out of memory for this file. Try a smaller file or close other tabs.";
  }
  return "Something went wrong while converting this file. Try again, or try a different file.";
}
