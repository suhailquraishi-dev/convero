/**
 * Device limits. Browsers report memory only roughly (Chrome and Edge on Android and desktop,
 * navigator.deviceMemory in GB, capped at 8); Safari and Firefox report nothing, so a missing
 * value means "unknown", never "low".
 */
import type { Tool } from "./registry";

const MB = 1024 * 1024;

export function deviceMemoryGB(): number | null {
  if (typeof navigator === "undefined") return null;
  const m = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return typeof m === "number" && m > 0 ? m : null;
}

/** 2 GB of memory or less: one job at a time, smaller previews, a warning before large files. */
export function lowMemoryDevice() {
  const m = deviceMemoryGB();
  return m !== null && m <= 2;
}

/** Image previews are skipped above this size, so large photos are decoded only once, for the conversion. */
export function previewLimitBytes() {
  return lowMemoryDevice() ? 12 * MB : 40 * MB;
}

/**
 * A heads-up, not a block: on a low-memory device, a file over a quarter of the tool's limit
 * (and at least 20 MB) may fail. Returns null when there is nothing to say.
 */
export function memoryWarning(tool: Tool | undefined, size: number): string | null {
  if (!tool || !lowMemoryDevice()) return null;
  if (size < Math.max(20 * MB, (tool.maxSizeMB * MB) / 4)) return null;
  return "This device has little memory, so a file this large may not convert. If it fails, close other apps and tabs and try again, or use a smaller file.";
}
