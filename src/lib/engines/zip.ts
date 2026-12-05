import { extensionOf, formatFromExtension } from "../formats";
import type { Settings, Tool } from "../registry";
import { safeFileName, throwIfAborted, UserError } from "../utils";
import type { Output, RunContext, RunResult } from "./types";

/** Load JSZip ahead of use (offline support). */
export async function warmZip() {
  await import("jszip");
}

export async function buildZip(items: { name: string; blob: Blob }[], level = 6, onProgress?: (f: number) => void) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const used = new Map<string, number>();
  for (const item of items) {
    let name = item.name;
    const n = used.get(name) ?? 0;
    used.set(name, n + 1);
    if (n) {
      const i = name.lastIndexOf(".");
      name = i > 0 ? `${name.slice(0, i)} (${n + 1})${name.slice(i)}` : `${name} (${n + 1})`;
    }
    zip.file(name, item.blob);
  }
  return zip.generateAsync(
    { type: "blob", compression: level > 0 ? "DEFLATE" : "STORE", compressionOptions: { level: Math.max(1, Math.min(9, level)) } },
    (meta) => onProgress?.(meta.percent / 100),
  );
}

export async function runZip(tool: Tool, files: File[], s: Settings, ctx: RunContext): Promise<RunResult> {
  if (tool.op === "create") {
    throwIfAborted(ctx.signal);
    const blob = await buildZip(
      files.map((f) => ({ name: f.name, blob: f })),
      Number(s.level ?? 6),
      (f) => ctx.onProgress(f),
    );
    return { outputs: [{ blob, name: `${safeFileName(String(s.name), "archive")}.zip`, format: "zip" }] };
  }

  if (tool.op === "extract") {
    const { default: JSZip } = await import("jszip");
    let zip;
    try {
      zip = await JSZip.loadAsync(files[0]);
    } catch {
      throw new UserError("This ZIP could not be opened. It may be damaged or encrypted.");
    }
    const entries = Object.values(zip.files).filter((e) => !e.dir && !e.name.startsWith("__MACOSX/"));
    if (!entries.length) throw new UserError("The archive is empty.");
    if (entries.length > 2000) throw new UserError("This archive has more than 2,000 files, which is too many to list here.");
    const outputs: Output[] = [];
    for (let i = 0; i < entries.length; i++) {
      throwIfAborted(ctx.signal);
      const e = entries[i];
      const blob = await e.async("blob");
      outputs.push({ blob, name: e.name, format: formatFromExtension(extensionOf(e.name)) ?? "any" });
      ctx.onProgress((i + 1) / entries.length);
    }
    return { outputs };
  }
  throw new UserError("This archive operation is not available.");
}
