import { extensionOf, formatFromExtension } from "../formats";
import type { Settings, Tool } from "../registry";
import { safeFileName, throwIfAborted, UserError } from "../utils";
import type { Output, RunContext, RunResult } from "./types";

/** Total bytes an archive may expand to, and the most one entry may hold. Protects against ZIP bombs. */
export const MAX_EXPANDED_BYTES = 1024 * 1024 * 1024;
const MAX_ENTRY_BYTES = 512 * 1024 * 1024;

/**
 * Turns an entry path from an archive into a safe relative name: no absolute paths, drive letters,
 * "..", backslashes or control characters. Folders are kept as "a/b.txt" for grouping only;
 * downloads use the browser's own file name sanitising on top of this.
 */
export function safeEntryName(raw: string) {
  const parts = raw
    .replace(/\\/g, "/")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .split("/")
    .map((p) => p.trim().replace(/^[a-zA-Z]:$/, ""))
    .filter((p) => p && p !== "." && p !== "..");
  return parts.join("/") || "file";
}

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
    // Sizes from the archive's own directory. They can lie, so the real size is checked again below.
    const declared = (e: (typeof entries)[number]) => (e as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0;
    const total = entries.reduce((n, e) => n + declared(e), 0);
    if (total > MAX_EXPANDED_BYTES || entries.some((e) => declared(e) > MAX_ENTRY_BYTES)) {
      throw new UserError("This archive expands to more than 1 GB, which is too much to unpack safely in a browser.");
    }
    let expanded = 0;
    const outputs: Output[] = [];
    for (let i = 0; i < entries.length; i++) {
      throwIfAborted(ctx.signal);
      const e = entries[i];
      const blob = await e.async("blob");
      expanded += blob.size;
      if (blob.size > MAX_ENTRY_BYTES || expanded > MAX_EXPANDED_BYTES) {
        throw new UserError("This archive expands to more than 1 GB, which is too much to unpack safely in a browser.");
      }
      outputs.push({ blob, name: safeEntryName(e.name), format: formatFromExtension(extensionOf(e.name)) ?? "any" });
      ctx.onProgress((i + 1) / entries.length);
    }
    return { outputs };
  }
  throw new UserError("This archive operation is not available.");
}
