/**
 * Privacy-safe error monitoring. Sends a small, fixed-shape event to Sentry when
 * NEXT_PUBLIC_SENTRY_DSN is set; does nothing otherwise.
 *
 * No Sentry SDK is loaded: this file builds the event itself, so there are no breadcrumbs, no
 * session replay, no console capture, no request bodies and no cookies. What can be sent:
 *   - an issue kind from the list below,
 *   - the same allowlisted fields as analytics (tool, engine, format, coarse size range, count),
 *   - the error's class name (TypeError, UserError...) and stack frames from Convero's own scripts.
 * Never sent: error messages (they can quote file names or file content), file names, file
 * contents, document metadata, URLs with query strings, or anything typed by the visitor.
 */
import { RELEASE } from "./build";
import { safeProps, type EventProps } from "./analytics";
import { isEmbedded, toParent } from "./embed";

export type IssueKind =
  /** An uncaught error or rejected promise in Convero's own code. */
  | "app_error"
  /** A conversion threw an unexpected error (a bug or a browser limit). */
  | "conversion_error"
  /** A conversion was refused with a message for the visitor, e.g. a damaged or protected file. */
  | "conversion_rejected"
  /** The device ran out of memory during a conversion. */
  | "out_of_memory"
  /** A tool's code (engine) could not be downloaded or started. */
  | "engine_load_failed"
  /** The image worker failed to start or crashed; the tool fell back to the main thread. */
  | "worker_crash"
  /** The image worker stopped responding and was stopped. */
  | "worker_timeout"
  /** A file was added that the tool cannot process. */
  | "unsupported_file"
  /** Building a ZIP for "Download all" failed. */
  | "download_failed"
  /** A deliberate test event, sent from the browser console to check the setup. */
  | "monitoring_test";

type Level = "error" | "warning" | "info";

const LEVEL: Record<IssueKind, Level> = {
  app_error: "error",
  conversion_error: "error",
  conversion_rejected: "warning",
  out_of_memory: "warning",
  engine_load_failed: "warning",
  worker_crash: "warning",
  worker_timeout: "warning",
  unsupported_file: "info",
  download_failed: "error",
  monitoring_test: "info",
};

/** Share of events kept, per level, to stay well inside the free plan's monthly quota. */
const SAMPLE: Record<Level, number> = { error: 1, warning: 0.5, info: 0.1 };
/** At most this many events per page load, and each kind+tool pair only once. */
const MAX_PER_PAGE = 8;

export const MONITORING_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() || null;

interface Dsn {
  key: string;
  url: string;
  raw: string;
}

function parseDsn(raw: string | null): Dsn | null {
  if (!raw) return null;
  const m = raw.match(/^https:\/\/([a-f0-9]+)@([a-z0-9.-]+)\/(\d+)$/i);
  if (!m) return null;
  return { key: m[1], url: `https://${m[2]}/api/${m[3]}/envelope/`, raw };
}

const dsn = parseDsn(MONITORING_DSN);
let sent = 0;
const seen = new Set<string>();

function uuid() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

interface Frame {
  function?: string;
  filename: string;
  lineno?: number;
  colno?: number;
  in_app: true;
}

/**
 * Stack frames from Convero's own scripts only, oldest first (Sentry's order). Frames from
 * extensions, ads or other origins are dropped, and query strings are removed from paths.
 */
export function ownFrames(stack: string | undefined, origin: string): Frame[] {
  if (!stack) return [];
  const frames: Frame[] = [];
  for (const line of stack.split("\n").slice(0, 40)) {
    // Chrome: "    at fn (https://host/path.js:1:2)" or "    at https://host/path.js:1:2"
    // Firefox and Safari: "fn@https://host/path.js:1:2"
    const m = line.match(/^\s*at (?:(.+?) \()?(\S+?):(\d+):(\d+)\)?\s*$/) ?? line.match(/^\s*(?:(.*?)@)?(\S+?):(\d+):(\d+)\s*$/);
    if (!m) continue;
    const url = m[2];
    if (!url.startsWith(origin + "/")) continue;
    const fn = m[1]?.replace(/[^\w$.<>[\] ]/g, "").slice(0, 80) || undefined;
    frames.push({ function: fn, filename: url.slice(origin.length).split(/[?#]/)[0], lineno: Number(m[3]), colno: Number(m[4]), in_app: true });
  }
  return frames.reverse();
}

/** The error's name only (TypeError, RangeError, AbortError...). Messages are never sent. */
function errorType(e: unknown) {
  if (e instanceof Error || (typeof DOMException !== "undefined" && e instanceof DOMException)) {
    const name = (e as Error).name;
    return /^[A-Za-z]{1,40}$/.test(name) ? name : "Error";
  }
  return "NonError";
}

export interface ReportOptions {
  /** Send even when the sample would drop it (used for the console test). */
  force?: boolean;
}

/**
 * Report an issue. Safe to call anywhere: it never throws, never blocks, and returns false when
 * nothing was sent (no DSN, sampled out, over the per-page limit, or a duplicate).
 */
export function report(kind: IssueKind, error?: unknown, props: EventProps = {}, opts: ReportOptions = {}): boolean {
  try {
    if (!dsn || typeof window === "undefined") return false;
    const type = errorType(error);
    const frames = ownFrames(error instanceof Error ? error.stack : undefined, window.location.origin);
    // The converter iframe never contacts Sentry: it passes the cleaned report to the page.
    if (isEmbedded()) {
      toParent({ t: "report", kind, type, frames, props: safeProps(props), force: opts.force });
      return true;
    }
    return deliver(kind, type, frames, props, opts);
  } catch {
    // Monitoring must never break the tool.
    return false;
  }
}

/**
 * A report passed up from the converter iframe. Every field is checked again here, because the
 * page treats anything arriving by postMessage as untrusted.
 */
export function reportFromEmbed(m: { kind: unknown; type: unknown; frames: unknown; props: unknown; force?: unknown }): boolean {
  try {
    if (typeof m.kind !== "string" || !(m.kind in LEVEL)) return false;
    const type = typeof m.type === "string" && /^[A-Za-z]{1,40}$/.test(m.type) ? m.type : "Error";
    const frames: Frame[] = (Array.isArray(m.frames) ? m.frames : []).slice(0, 40).flatMap((f) => {
      const x = f as Partial<Frame>;
      if (typeof x.filename !== "string" || !/^\/[\w\-./]{0,200}$/.test(x.filename)) return [];
      const fn = typeof x.function === "string" ? x.function.replace(/[^\w$.<>[\] ]/g, "").slice(0, 80) || undefined : undefined;
      const num = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1e7 ? v : undefined);
      return [{ function: fn, filename: x.filename, lineno: num(x.lineno), colno: num(x.colno), in_app: true as const }];
    });
    return deliver(m.kind as IssueKind, type, frames, safeProps((m.props ?? {}) as EventProps), { force: m.force === true });
  } catch {
    return false;
  }
}

function deliver(kind: IssueKind, type: string, frames: Frame[], props: EventProps, opts: ReportOptions): boolean {
  if (!dsn || typeof fetch === "undefined") return false;
  const level = LEVEL[kind];
  const tags = safeProps(props);
  const key = `${kind}:${tags.tool ?? ""}:${type}`;
  if (!opts.force) {
    if (sent >= MAX_PER_PAGE || seen.has(key)) return false;
    if (Math.random() >= SAMPLE[level]) return false;
  }
  seen.add(key);
  sent++;

  const origin = window.location.origin;
  const id = uuid();
  const event = {
    event_id: id,
    timestamp: Date.now() / 1000,
    platform: "javascript",
    level,
    logger: "convero",
    release: `convero@${RELEASE.version}+${RELEASE.commit}`,
    environment: RELEASE.environment,
    // Path only: no query string or fragment.
    request: { url: origin + window.location.pathname, headers: { "User-Agent": navigator.userAgent } },
    tags: { kind, ...Object.fromEntries(Object.entries(tags).map(([k, v]) => [k, String(v)])) },
    // Grouped by kind, tool and error class, so one broken tool is one issue.
    fingerprint: kind === "app_error" ? ["{{ default }}"] : [kind, String(tags.tool ?? tags.engine ?? "-"), type],
    exception: {
      values: [
        {
          type,
          // A fixed label instead of the real message.
          value: kind.replace(/_/g, " "),
          ...(frames.length ? { stacktrace: { frames } } : {}),
          mechanism: { type: kind === "app_error" ? "onerror" : "generic", handled: kind !== "app_error" },
        },
      ],
    },
  };
  const body = `${JSON.stringify({ event_id: id, sent_at: new Date().toISOString(), dsn: dsn.raw })}\n{"type":"event"}\n${JSON.stringify(event)}`;
  fetch(`${dsn.url}?sentry_key=${dsn.key}&sentry_version=7&sentry_client=convero%2F1.0`, {
    method: "POST",
    body,
    // text/plain avoids a CORS preflight; credentials are never sent.
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    credentials: "omit",
    keepalive: true,
    referrerPolicy: "origin",
  }).catch(() => {});
  return true;
}

function isNoise(e: unknown) {
  if (typeof DOMException !== "undefined" && e instanceof DOMException && e.name === "AbortError") return true;
  return false;
}

/**
 * Capture uncaught errors from Convero's own scripts. Errors whose stack has no Convero frames
 * (browser extensions, ad scripts) are ignored. Returns a cleanup function.
 */
export function installGlobalHandlers() {
  if (!dsn || typeof window === "undefined") return () => {};
  const origin = window.location.origin;
  const onError = (ev: ErrorEvent) => {
    const e = ev.error;
    if (isNoise(e) || !(e instanceof Error) || !ownFrames(e.stack, origin).length) return;
    report("app_error", e);
  };
  const onRejection = (ev: PromiseRejectionEvent) => {
    const e = ev.reason;
    if (isNoise(e) || !(e instanceof Error) || !ownFrames(e.stack, origin).length) return;
    report("app_error", e);
  };
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  // For checking the setup from the browser console: converoMonitoringTest()
  (window as unknown as { converoMonitoringTest?: () => boolean }).converoMonitoringTest = () =>
    report("monitoring_test", new Error("test"), { tool: "monitoring-test" }, { force: true });
  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
  };
}
