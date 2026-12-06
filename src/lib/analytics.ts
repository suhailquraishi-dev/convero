/**
 * Privacy-conscious product events. Nothing is sent anywhere until a provider is connected
 * (see components/Telemetry.tsx, which connects GoatCounter when NEXT_PUBLIC_GOATCOUNTER_URL is set).
 * Only the fields typed below can be sent, and string values must be short slugs such as
 * "png-to-jpg" or "webp". File names, contents, paths and exact sizes are never accepted:
 * sizes go out as coarse ranges.
 */
import { isEmbedded, toParent } from "./embed";
import { GOOGLE_ADS_ON } from "./google-ads";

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
  | "sample_used"
  /** The share button was used: the link was copied or the share sheet completed. */
  | "tool_shared";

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
 * The provider's name, e.g. "GoatCounter". Events are only sent when this is set, so the privacy
 * policy (which reads the same variable) always describes what actually happens.
 */
export const ANALYTICS_PROVIDER = process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER?.trim() || null;

/** Event names and fields, listed on the privacy page when analytics is on. */
export const ANALYTICS_EVENTS: EventName[] = [
  "tool_viewed", "file_picker_opened", "files_added", "conversion_started", "conversion_completed", "conversion_failed",
  "download_initiated", "next_action_selected", "search_selected", "search_no_result", "tool_requested", "sample_used", "tool_shared",
];

const SLUG = /^[a-z0-9][a-z0-9-]{0,47}$/;
const SIZES = new Set(["<1MB", "1-10MB", "10-50MB", "50-200MB", ">200MB"]);

/**
 * Keeps only allowlisted fields with safe values: slugs for names (lowercase letters, digits and
 * hyphens, so no file name with a dot or space can pass), small whole numbers for counts, and the
 * fixed size ranges. Anything else is dropped.
 */
export function safeProps(props: EventProps): EventProps {
  const safe: EventProps = {};
  for (const k of ["tool", "format", "engine", "preset"] as const) {
    const v = props[k];
    if (typeof v === "string" && SLUG.test(v)) safe[k] = v;
  }
  for (const k of ["count", "position", "queryLength"] as const) {
    const v = props[k];
    if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 10000) safe[k] = v;
  }
  if (props.sizeRange && SIZES.has(props.sizeRange)) safe.sizeRange = props.sizeRange;
  return safe;
}

export function track(name: EventName, props: EventProps = {}) {
  // Events also drive the Google Ads conversion (a download after a conversion), when that is set up.
  if ((!ANALYTICS_PROVIDER && !GOOGLE_ADS_ON) || typeof window === "undefined") return;
  if (!ANALYTICS_EVENTS.includes(name)) return;
  // The converter iframe never contacts an analytics host: it passes the cleaned event to the page.
  if (isEmbedded()) return toParent({ t: "track", name, props: safeProps(props) });
  if (!window.converoAnalytics) return;
  try {
    window.converoAnalytics(name, safeProps(props));
  } catch {
    // Analytics must never break the tool.
  }
}
