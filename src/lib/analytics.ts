/**
 * Privacy-conscious product events. Nothing is sent anywhere until a provider is connected:
 * set window.converoAnalytics = (name, props) => ... from an approved, lightweight script.
 * Only the fields typed below can be sent. File names, contents, paths and exact sizes are
 * never accepted: sizes go out as coarse ranges.
 */
export type EventName =
  | "tool_viewed"
  | "search_selected"
  | "files_added"
  | "conversion_succeeded"
  | "conversion_failed"
  | "download"
  | "follow_up_opened"
  | "sample_used";

export interface EventProps {
  tool?: string;
  format?: string;
  engine?: string;
  count?: number;
  sizeRange?: "<1MB" | "1-10MB" | "10-50MB" | "50-200MB" | ">200MB";
  /** Search queries are not sent; only the length of the query and the position picked. */
  position?: number;
  queryLength?: number;
  preset?: string;
}

declare global {
  interface Window {
    converoAnalytics?: (name: EventName, props: EventProps) => void;
  }
}

export function sizeRange(bytes: number): EventProps["sizeRange"] {
  const mb = bytes / 1024 / 1024;
  return mb < 1 ? "<1MB" : mb < 10 ? "1-10MB" : mb < 50 ? "10-50MB" : mb < 200 ? "50-200MB" : ">200MB";
}

export function track(name: EventName, props: EventProps = {}) {
  if (typeof window === "undefined" || !window.converoAnalytics) return;
  const safe: EventProps = {};
  for (const k of ["tool", "format", "engine", "count", "sizeRange", "position", "queryLength", "preset"] as const) {
    if (props[k] !== undefined) (safe as Record<string, unknown>)[k] = props[k];
  }
  try {
    window.converoAnalytics(name, safe);
  } catch {
    // Analytics must never break the tool.
  }
}
