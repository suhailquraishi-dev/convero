export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)} ${units[i]}`;
}

export function baseName(name: string) {
  const i = name.lastIndexOf(".");
  return i <= 0 ? name : name.slice(0, i);
}

export function safeFileName(name: string, fallback: string) {
  const cleaned = name.replace(/[\\/:*?"<>|]+/g, "").trim();
  return cleaned || fallback;
}

export class UserError extends Error {}

/**
 * Parses page ranges like "1-3, 5, 8-" into zero-based page indexes.
 * An empty string selects every page.
 */
export function parsePageRanges(input: string, pageCount: number): number[] {
  const text = input.trim();
  if (!text) return Array.from({ length: pageCount }, (_, i) => i);
  const result: number[] = [];
  for (const raw of text.split(",")) {
    const part = raw.trim();
    if (!part) continue;
    const m = part.match(/^(\d*)\s*-\s*(\d*)$/);
    let start: number;
    let end: number;
    if (m) {
      start = m[1] ? parseInt(m[1], 10) : 1;
      end = m[2] ? parseInt(m[2], 10) : pageCount;
    } else if (/^\d+$/.test(part)) {
      start = end = parseInt(part, 10);
    } else {
      throw new UserError(`"${part}" is not a valid page range. Use numbers like 1-3, 5.`);
    }
    if (start < 1 || end < 1 || start > pageCount || end > pageCount) {
      throw new UserError(`Page range "${part}" is outside this document, which has ${pageCount} page${pageCount === 1 ? "" : "s"}.`);
    }
    const step = start <= end ? 1 : -1;
    for (let p = start; p !== end + step; p += step) result.push(p - 1);
  }
  if (!result.length) throw new UserError("No pages selected.");
  return result;
}

/** Splits a range string into groups, used for "one file per range". */
export function parseRangeGroups(input: string, pageCount: number): number[][] {
  return input
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => parsePageRanges(p, pageCount));
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
}
