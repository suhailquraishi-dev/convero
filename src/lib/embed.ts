/**
 * The converter runs on its own origin (NEXT_PUBLIC_APP_ORIGIN, e.g. https://app.convero.online)
 * inside an iframe on the site's pages. Ads and measurement load only on the site's origin, so
 * their scripts cannot reach the converter's memory, files or results: the browser's same-origin
 * policy keeps them apart, and the converter's strict Content-Security-Policy lets it talk to no
 * other host.
 *
 * Page and converter talk only through postMessage, with the small messages typed below. No
 * file, file name or file content is ever sent to the page. When NEXT_PUBLIC_APP_ORIGIN is not
 * set (previews, local development) the converter is served from the site's own origin, still in
 * an iframe, so the code path is the same everywhere.
 */
import type { EventName, EventProps } from "./analytics";
import { SITE_URL } from "./site";

function origin(raw: string | undefined) {
  const v = raw?.trim();
  if (!v) return "";
  try {
    return new URL(v).origin;
  } catch {
    return "";
  }
}

/** The converter's origin, or "" for the site's own origin. */
export const APP_ORIGIN = origin(process.env.NEXT_PUBLIC_APP_ORIGIN);
/** The site's origin: the only page allowed to frame the converter, besides its own origin. */
export const SITE_ORIGIN = origin(SITE_URL);
export const EMBED_PATH = "/embed";

/** The iframe address for a tool page, or the universal converter when there is no tool. */
export function embedSrc(tool?: string) {
  return `${APP_ORIGIN}${EMBED_PATH}${tool ? `/${tool}` : ""}`;
}

/** Messages from the converter to the page. */
export type FromEmbed =
  | { t: "ready" }
  /** Answer to the page's "ping": the converter is alive. */
  | { t: "pong" }
  | { t: "height"; h: number }
  | { t: "state"; active: boolean; busy: boolean; unsaved: boolean }
  /** guard: ask before leaving unfinished work (a link was clicked); files carried along skip it. */
  | { t: "navigate"; href: string; guard?: boolean }
  | { t: "drag"; active: boolean }
  | { t: "modal"; kind: "dialog" | "sheet" | null }
  | { t: "palette" }
  | { t: "track"; name: EventName; props: EventProps }
  | { t: "report"; kind: string; type: string; frames: unknown[]; props: EventProps; force?: boolean };

/** Messages from the page to the converter. */
export type ToEmbed =
  | { t: "init"; search: string }
  | { t: "viewport"; top: number; height: number; bottom: number }
  | { t: "switch-tool"; slug: string }
  | { t: "dismiss" }
  /** Sent every few seconds; an answer that stops coming means the converter crashed or froze. */
  | { t: "ping" };

/** Every message carries this marker so unrelated postMessage traffic is ignored. */
export const MARK = "convero-embed-1";

/** A same-site path the converter may ask the page to open: one leading slash, no scheme or host. */
export function safePath(href: unknown): string | null {
  if (typeof href !== "string" || href.length > 300) return null;
  if (!/^\/(?![/\\])[A-Za-z0-9\-._~%/?=&+]*$/.test(href)) return null;
  if (href === EMBED_PATH || href.startsWith(`${EMBED_PATH}/`) || href.startsWith(`${EMBED_PATH}?`)) return null;
  return href;
}

/* ---------- Converter side (inside the iframe) ---------- */

let parentOrigin: string | null = null;
const queue: FromEmbed[] = [];
const listeners = new Set<(m: ToEmbed) => void>();
let searchResolve: (s: URLSearchParams) => void = () => {};
const searchPromise = new Promise<URLSearchParams>((r) => (searchResolve = r));

/** True inside the converter iframe. */
export function isEmbedded() {
  if (typeof window === "undefined") return false;
  return window.parent !== window && (location.pathname === EMBED_PATH || location.pathname.startsWith(`${EMBED_PATH}/`));
}

/** Origins allowed to host the converter: the site, and the converter's own origin. */
function allowedParents() {
  return [SITE_ORIGIN, location.origin].filter(Boolean);
}

/** Sends a message to the page. Queued until the page has introduced itself. */
export function toParent(msg: FromEmbed) {
  if (!isEmbedded()) return;
  if (!parentOrigin) {
    if (msg.t === "ready") for (const o of allowedParents()) window.parent.postMessage({ mark: MARK, ...msg }, o);
    else queue.push(msg);
    return;
  }
  window.parent.postMessage({ mark: MARK, ...msg }, parentOrigin);
}

/** Starts listening to the page. Call once, from the embed shell. */
export function connectToParent() {
  if (!isEmbedded()) return () => {};
  const onMessage = (e: MessageEvent) => {
    if (e.source !== window.parent || !allowedParents().includes(e.origin)) return;
    const m = e.data as ToEmbed & { mark?: string };
    if (!m || m.mark !== MARK) return;
    if (m.t === "init") {
      parentOrigin = e.origin;
      searchResolve(new URLSearchParams(typeof m.search === "string" ? m.search.slice(0, 2000) : ""));
      queue.splice(0).forEach(toParent);
    }
    listeners.forEach((l) => l(m));
  };
  window.addEventListener("message", onMessage);
  toParent({ t: "ready" });
  return () => window.removeEventListener("message", onMessage);
}

export function onParentMessage(fn: (m: ToEmbed) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/**
 * The page's query string (shared settings, "from" handoffs). Inside the iframe it arrives with
 * the page's first message; outside it is this window's own.
 */
export function pageSearch(): Promise<URLSearchParams> {
  if (!isEmbedded()) return Promise.resolve(new URLSearchParams(typeof window === "undefined" ? "" : location.search));
  return searchPromise;
}
