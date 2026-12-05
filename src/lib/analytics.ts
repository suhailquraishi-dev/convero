/**
 * Privacy-conscious product events. Nothing is sent anywhere until a provider is connected:
 * set window.converoAnalytics = (name, props) => ... from an approved, lightweight script.
 * Only the fields typed below can be sent. File names, contents, paths and exact sizes are
 * never accepted: sizes go out as coarse ranges.
 */
export type EventName =
  | "tool_viewed"
  | "file_picker_opened"
  | "files_added"
  | "conversion_started"
  | "conversion_completed"
  | "conversion_failed"
  /** The download was started. Browsers do not report whether the file was saved. */
  | "download_initiated"
  | "next_action_selected"
  | "search_selected"
  | "search_no_result"
  | "tool_requested"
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

/**
 * The provider's name, e.g. "Plausible". Events are only sent when this is set, so the privacy
 * policy (which reads the same variable) always describes what actually happens.
 */
export const ANALYTICS_PROVIDER = process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER?.trim() || null;

/** Event names and fields, listed on the privacy page when analytics is on. */
export const ANALYTICS_EVENTS: EventName[] = [
  "tool_viewed", "file_picker_opened", "files_added", "conversion_started", "conversion_completed", "conversion_failed",
  "download_initiated", "next_action_selected", "search_selected", "search_no_result", "tool_requested", "sample_used",
];

export function track(name: EventName, props: EventProps = {}) {
  if (!ANALYTICS_PROVIDER || typeof window === "undefined" || !window.converoAnalytics) return;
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
